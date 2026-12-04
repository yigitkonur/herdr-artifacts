<!-- herdr-artifact:start -->
# Delivery & Binary Exit Contract (Finish + Herdr Artifact, or Ask the Blocking Question)

Every meaningful task (code, UI, audit, plan, deploy) has ONLY **two valid exits**. Never stop half-done saying *"most of it is done, just X remains"*:

1. **Finish Gate → `herdr-artifact craft`:**
   - Finish thoroughly, verify live, and unless a project rule forbids it, commit and land on target branch/`main` without stalling for unnecessary approval (`claudef` factory keeps its own `factory land` flow).
   - **An artifact seals finished work only** (`KARAR HAZIR` is only for decision/plan deliverables).
   - Keep your own context clean: once done, pipe raw ground-truth facts (what shipped, user/product impact, live proofs, **unverified gaps**, screenshot paths if any, next actions) directly to the dedicated Sonnet Medium crafter:
     `herdr-artifact craft --repo "$PWD" --terminal "$HC_TERMINAL_ID" <<'EOF' ... EOF`
   - The crafter runs a 2-pass human-voice/anti-AI-slop check, selects from the 42-component catalog (or `custom_html`), verifies git state, and publishes straight to the originating Herdr tab (`$HC_TERMINAL_ID`). Never dump folders/HTML to `~/Desktop`. *(Skip for trivial 1-line edits or plain Q&A.)*

2. **Blocked → Use Your Interactive Question Tool (`{{ASK_TOOL}}`):**
   - If a real gap blocks completion (missing credential, product decision, external gate), never stall in plain text — call `{{ASK_TOOL}}` (skip in unattended/headless runs).
   - Keep it self-contained (assume the user manages 25 parallel agents), jargon-free, explain business/product impact and "what happens if I choose this?" for each option, and put `(Recommended)` first.
<!-- herdr-artifact:end -->
