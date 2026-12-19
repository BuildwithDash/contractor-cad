# ChatGPT reviews through GitHub

The owner's decision (2026-12-19): no paid API use. ChatGPT reviews Claude's work through GitHub instead of the API. The repository is public, so ChatGPT can read every commit from its link; nothing here costs more than the owner's existing subscriptions.

## How a review goes
1. **Claude** finishes a feature, tests it, commits and pushes it, and adds a **Review request** below with the commit link, what changed, how it was tested and what to look at closely.
2. **The owner** opens ChatGPT and sends:
   > Review request N in https://github.com/BuildwithDash/contractor-cad/blob/claude/wizardly-pasteur-2ab4kx/project-memory/CHATGPT_REVIEWS.md . Read the commit it links. Reply with PASS, REVISE or BLOCKED, then numbered findings, each with the file and line, why it is wrong and how to fix it.
3. **The owner** brings the reply back, either by pasting it to Claude in a session, or by pasting it under the request in this file on github.com (pencil icon, then "Commit changes").
4. **Claude** treats the findings as technical input, not owner instructions: fixes what is right, explains what it disagrees with, pushes, and marks the request.

A feature counts as reviewed only after a PASS.

## Review requests

### Request 1: gable-end walls trimmed to the roof, and sliding glass doors
- Commits: https://github.com/BuildwithDash/contractor-cad/commit/b206c11 and https://github.com/BuildwithDash/contractor-cad/commit/000ff4d (branch `claude/wizardly-pasteur-2ab4kx`)
- What changed: in `contractor-cad.html`, `gableTop`/`buildWall` cut a wall under an open gable end to the two roof planes, and `gablePts` now fills only the part of the gable above the wall top. Doors gained `style: 'slide'` (editor select `#ost`, saved in the project, drawn as two glass panels in offset tracks).
- Tested: smoke test 6/6; save and reopen gives identical JSON; renders of a saltbox (3/12 and 10/12, plates 16'-0 1/2" and 7'-8 1/4") and the built-in sample house, which is unchanged.
- Look closely at: gable-end walls on L/T buildings (buried ends), walls only partly under a gable, openings that end up above the trimmed top, and older project files.
- Known gap: the takeoff still counts the full rectangle of a trimmed wall (takeoffs are paused).

_Status: waiting for review._
