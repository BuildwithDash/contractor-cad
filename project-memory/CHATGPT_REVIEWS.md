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

_None yet._
