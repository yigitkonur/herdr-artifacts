<!-- herdr-artifact:start -->
# Delivery & Binary Exit Contract (Finish + Publish Artifact, or Ask the Blocking Question)

Every meaningful task (code, UI, audit, plan, deploy) has only **two valid exits**. Never stop half-way with passive text saying *"almost done, X is left"*:

1. **Finish Gate → Herdr Artifact (`herdr-artifact publish`):**
   - Finish the work completely, verify it live, and deliver to the target branch/`main` without asking unnecessary permission unless project rules forbid it.
   - **An artifact is the seal of finished work** — never emit an artifact for half-done work (`KARAR HAZIR` is only for requested plans/research).
   - Read `~/.agents/skills/herdr-artifact/SKILL.md`, pick **3–6 blocks** from the 28-component catalog, write concise scannable `artifact.json` (zero walls of text, bold-lead `Topic: outcome` bullets, honest `proof_matrix` + `unverified_gaps`, and 5–10 non-technical `next_actions_picker` items), and run `herdr-artifact publish <path>`. *(Skip for trivial 1-line edits and pure Q&A.)*

2. **Blocked → Use Your Native Question Tool (`{{ASK_TOOL}}`):**
   - If a real blocker stops you from reaching a finished artifact (missing credentials, product decision, external boundary), invoke `{{ASK_TOOL}}` (skip in headless/unattended workers):
   - Write in plain, jargon-free, **100% self-contained** language assuming the user is supervising 25 parallel agents with zero warm context.
   - Explain the **business/user impact** and what happens under each option ("if you pick this → outcome / trade-off"), putting `(Recommended)` first.
<!-- herdr-artifact:end -->
