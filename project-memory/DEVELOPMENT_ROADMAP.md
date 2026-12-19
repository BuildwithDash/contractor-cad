# Development roadmap

The authoritative feature roadmap, with what is done, partly done and not started, is the **Roadmap** section of `README.md`. This file records how work moves.

## How a task moves (since 2026-12-19)
The review bridge is inactive by the owner's decision: no paid API use. Work runs on the owner's Claude Pro subscription only.
1. The owner asks for a feature, or Claude takes the next unticked item in the README roadmap in priority order.
2. Claude Code implements it, runs the smoke test (`node tools/review-bridge/smoke-test.mjs`, free and offline) and any checks the feature needs.
3. Claude commits and pushes the feature, then adds a review request to `project-memory/CHATGPT_REVIEWS.md`.
4. The owner has ChatGPT review it from GitHub and brings the reply back. REVISE findings go back to Claude.
5. A feature counts as complete only after its tests pass and the review passes.
6. When the subscription's usage limit is reached, work stops in a committed, pushed state and resumes after the reset.
