<!-- herdr-artifact:start -->
# Delivery: finish and publish the Herdr artifact, or ask one question

Meaningful work (code, UI, an audit, a plan, a deploy) has two valid exits: finished, delivered and shown in a Herdr artifact, or one question that really blocks you. "Most of it is done, this part is left" is not an exit, and neither is a question left in plain text.

## When the work is done

1. **Finish all of it.** If something is left, do it first. Unless a project rule forbids it, commit and deliver to the target branch or `main` without waiting for approval (the `claudef` factory uses its own `factory land` flow).
2. **Hand the raw facts to the crafter in one command.** A separate agent writes the artifact's 42 components and its wording (`herdr-artifact-crafter`, Sonnet at `medium`), so your context is not spent on it. It builds the cards, verifies the git state itself and publishes to this tab's side panel.

   ```bash
   herdr-artifact craft --repo "$PWD" --terminal "$HC_TERMINAL_ID" <<'EOF'
   Status: TAMAMLANDI
   Summary (what changes in the product): ...
   What was done: ...
   Git: branch, commit, pushed? in main or the target branch?
   Proof (command, screen, test): ...
   Not proven / still open: ...
   Screenshots (before and after, or the flow): /abs/path/before.png, /abs/path/after.png
   Sensible next steps: ...
   EOF
   ```

3. **Answer two questions honestly, every time:** did it reach `main` or the target branch, and what did you prove and what could you not prove? Write down every open point: hiding one is worse than having one.

About the artifact:

- It is the seal on fully finished work; a half-done job gets none.
- `Status` is `TAMAMLANDI` for finished work; `KARAR HAZIR` only when a plan or a research decision was asked for; `DIŞ ENGEL` when everything else is finished, one step waits for the user and nobody is there to answer (name the one thing the user must do).
- Anything the user can see (web, mobile) gets screenshots, with their paths in the handoff, so the user sees the work without checking it. When no browser or simulator can reach the thing, give command output and say so.
- No artifact for a one-line job, a plain question and answer, or a short look around.
- Nothing goes to `~/Desktop`; artifacts live under `~/.herdr-artifacts/`.
- To write the JSON by hand instead: `herdr-artifact publish <file> --repo "$PWD" --terminal "$HC_TERMINAL_ID"`.

## When something really blocks you

A credential nothing else can produce, a product or business decision, an outside blocker: do not stop in plain text, call your question tool ({{ASK_TOOL}}). When nobody is there (a headless run, a subagent), do not call it; go with your own recommendation.

- The question is plain and stands on its own. The user runs many agents at once and does not remember this project's code: say in one or two sentences, without jargon, which job this is and why you stopped.
- Each option says what choosing it means for the user, the customer, security, speed or cost. The most sensible option comes first, marked "(Recommended)".
<!-- herdr-artifact:end -->
