// Cloudflare Worker + R2 share host for Herdr Artifacts (ui-sdk.dev sepia HTML + assets).
// Endpoints:
//   POST   /api/publish          (Bearer HERDR_SHARE_TOKEN) -> { ok, token, url, ttl, expires_at }
//   DELETE /api/artifact/:token  (Bearer HERDR_SHARE_TOKEN) -> { ok, deleted }
//   GET    /a/:token             -> HTML (X-Robots-Tag: noindex, nofollow)
//   GET    /a/:token/*           -> Asset from R2

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
  ".mp4": "video/mp4",
  ".json": "application/json; charset=utf-8"
};

function mimeOf(p) {
  const m = String(p || "").toLowerCase().match(/\.[a-z0-9]+$/);
  return (m && MIME[m[0]]) || "application/octet-stream";
}

function timingSafeEqual(a, b) {
  const ea = new TextEncoder().encode(String(a || ""));
  const eb = new TextEncoder().encode(String(b || ""));
  if (ea.length !== eb.length) return false;
  let diff = 0;
  for (let i = 0; i < ea.length; i++) diff |= ea[i] ^ eb[i];
  return diff === 0;
}

function isAuthorized(req, env) {
  const expected = env.HERDR_SHARE_TOKEN;
  if (!expected) return false;
  const auth = req.headers.get("Authorization") || "";
  if (!auth.startsWith("Bearer ")) return false;
  return timingSafeEqual(auth.slice(7).trim(), expected);
}

function randomToken() {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function decodeBase64(b64) {
  try {
    const clean = String(b64 || "").replace(/\s+/g, "");
    if (!clean) return null;
    const bin = atob(clean);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  } catch {
    return null;
  }
}

async function deletePrefixAll(bucket, prefix) {
  let cursor;
  const keys = [];
  do {
    const page = await bucket.list({ prefix, cursor });
    cursor = page.truncated ? page.cursor : undefined;
    for (const o of page.objects) keys.push(o.key);
  } while (cursor);
  for (let i = 0; i < keys.length; i += 1000) {
    await bucket.delete(keys.slice(i, i + 1000));
  }
  return keys.length;
}

function jsonResp(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "X-Robots-Tag": "noindex, nofollow"
    }
  });
}

function safeAssetRel(rel) {
  const clean = String(rel || "").replace(/^\/+/, "").replace(/\\/g, "/");
  if (!clean || clean.includes("..") || clean.startsWith("meta.json")) return null;
  return clean;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const { pathname } = url;

    if (pathname === "/health") {
      return jsonResp({ ok: true, service: "herdr-artifacts-share" });
    }

    // Authenticated publish
    if (request.method === "POST" && pathname === "/api/publish") {
      if (!isAuthorized(request, env)) return jsonResp({ ok: false, error: "Unauthorized" }, 401);
      let body;
      try {
        body = await request.json();
      } catch {
        return jsonResp({ ok: false, error: "Invalid JSON" }, 400);
      }
      const html = typeof body?.html === "string" ? body.html : "";
      if (!html || html.length > 5_000_000) {
        return jsonResp({ ok: false, error: "Missing or oversized html" }, 400);
      }

      const token = randomToken();
      const ttl = body.ttl === "permanent" ? "permanent" : "30d";
      const createdAt = new Date().toISOString();
      const expiresAt = ttl === "permanent" ? null : new Date(Date.now() + 30 * 86400 * 1000).toISOString();

      const meta = {
        id: body.id || token,
        title: String(body.title || "Herdr Artifact").slice(0, 120),
        created_at: createdAt,
        expires_at: expiresAt,
        ttl
      };

      await env.ARTIFACTS_BUCKET.put(`a/${token}/meta.json`, JSON.stringify(meta), {
        httpMetadata: { contentType: "application/json; charset=utf-8" }
      });
      await env.ARTIFACTS_BUCKET.put(`a/${token}/index.html`, html, {
        httpMetadata: { contentType: "text/html; charset=utf-8" }
      });

      const assets = Array.isArray(body.assets) ? body.assets : [];
      let uploadedAssets = 0;
      let skippedAssets = 0;
      for (const a of assets.slice(0, 80)) {
        const rel = safeAssetRel(a?.path);
        if (!rel || typeof a?.data_b64 !== "string") { skippedAssets++; continue; }
        const bytes = decodeBase64(a.data_b64);
        if (!bytes || bytes.byteLength === 0 || bytes.byteLength > 15_000_000) { skippedAssets++; continue; }
        try {
          await env.ARTIFACTS_BUCKET.put(`a/${token}/${rel}`, bytes, {
            httpMetadata: { contentType: mimeOf(rel) }
          });
          uploadedAssets++;
        } catch {
          skippedAssets++;
        }
      }

      const shareUrl = `${url.origin}/a/${token}/`;
      return jsonResp({ ok: true, token, url: shareUrl, ttl, expires_at: expiresAt, assets: uploadedAssets, skipped_assets: skippedAssets });
    }

    // Authenticated delete (paginated across all R2 keys for this artifact)
    if (request.method === "DELETE" && pathname.startsWith("/api/artifact/")) {
      if (!isAuthorized(request, env)) return jsonResp({ ok: false, error: "Unauthorized" }, 401);
      const token = pathname.slice("/api/artifact/".length).replace(/[^a-f0-9]/gi, "");
      if (!token) return jsonResp({ ok: false, error: "Missing token" }, 400);
      const deleted = await deletePrefixAll(env.ARTIFACTS_BUCKET, `a/${token}/`);
      return jsonResp({ ok: true, deleted });
    }

    // Public read via unguessable 128-bit token
    if (request.method === "GET" || request.method === "HEAD") {
      const m = pathname.match(/^\/a\/([a-f0-9]{16,64})(?:\/(.*))?$/i);
      if (m) {
        const token = m[1];
        const sub = m[2] || "";
        // Redirect /a/<token> to /a/<token>/ so relative asset paths (media/...) resolve cleanly!
        if (!pathname.includes(`/a/${token}/`) && !sub) {
          return Response.redirect(`${url.origin}/a/${token}/`, 301);
        }

        const metaObj = await env.ARTIFACTS_BUCKET.get(`a/${token}/meta.json`);
        if (!metaObj) return new Response("Artifact bulunamadı.", { status: 404, headers: { "X-Robots-Tag": "noindex, nofollow" } });
        const meta = await metaObj.json().catch(() => null);
        if (meta?.expires_at && Date.parse(meta.expires_at) < Date.now()) {
          return new Response(
            `<!doctype html><html lang="tr"><meta charset="utf-8"><body style="font-family:Georgia,serif;background:#f4efe6;color:#1c1915;display:grid;place-items:center;min-height:100vh;margin:0"><div style="max-width:440px;padding:24px"><h2>Bu paylaşım bağlantısının süresi doldu</h2><p style="color:#72685b">Bağlantı 30 günlük saklama süresini tamamladığı için kaldırıldı.</p></div></body></html>`,
            { status: 410, headers: { "Content-Type": "text/html; charset=utf-8", "X-Robots-Tag": "noindex, nofollow" } }
          );
        }

        const key = sub ? `a/${token}/${safeAssetRel(sub) || "index.html"}` : `a/${token}/index.html`;
        const obj = await env.ARTIFACTS_BUCKET.get(key);
        if (!obj) return new Response("Dosya bulunamadı.", { status: 404, headers: { "X-Robots-Tag": "noindex, nofollow" } });

        const headers = new Headers();
        headers.set("Content-Type", obj.httpMetadata?.contentType || mimeOf(key));
        headers.set("X-Content-Type-Options", "nosniff");
        headers.set("X-Frame-Options", "SAMEORIGIN");
        headers.set("X-Robots-Tag", "noindex, nofollow");
        headers.set("Referrer-Policy", "no-referrer");
        headers.set("Cache-Control", sub ? "public, max-age=86400" : "private, max-age=60");
        return new Response(request.method === "HEAD" ? null : obj.body, { status: 200, headers });
      }
    }

    return new Response("Herdr Artifacts Share", { status: 404, headers: { "X-Robots-Tag": "noindex, nofollow" } });
  },

  async scheduled(_event, env) {
    let cursor;
    const now = Date.now();
    do {
      const page = await env.ARTIFACTS_BUCKET.list({ prefix: "a/", cursor });
      cursor = page.truncated ? page.cursor : undefined;
      for (const obj of page.objects) {
        if (!obj.key.endsWith("/meta.json")) continue;
        const data = await env.ARTIFACTS_BUCKET.get(obj.key);
        if (!data) continue;
        const meta = await data.json().catch(() => null);
        if (meta?.expires_at && Date.parse(meta.expires_at) < now) {
          const prefix = obj.key.slice(0, obj.key.lastIndexOf("/") + 1);
          await deletePrefixAll(env.ARTIFACTS_BUCKET, prefix);
        }
      }
    } while (cursor);
  }
};
