# Development roadmap

The authoritative feature roadmap, with what is done, partly done and not started, is the **Roadmap** section of `README.md`. This file records how work moves through the review bridge.

## How a task moves
1. The owner adds or approves a task on the bridge dashboard (tasks proposed by an AI wait for approval).
2. The bridge picks the approved task with the highest priority (1 is highest).
3. Claude Code implements it and runs the tests. A failing test goes back to Claude before any review.
4. The OpenAI reviewer reviews the diff, the test output and Claude's report.
5. REVISE goes back to Claude with the findings; re-reviews only see what changed since the last round.
6. PASS: the bridge commits (and pushes only if `AUTO_PUSH=true`, never to main). BLOCKED, the round limit (3 by default) or a budget limit stops the cycle until the owner decides.
7. A feature counts as complete only after its tests pass and the review passes.

## Open work, in order
1. Asymmetric roofs (pitch per side, eave heights, ridge offset): written, awaiting full regression and review.
2. Skylights and chimneys.
3. Interiors and presentation rendering (environment lighting, glass, materials, walkthrough, high-resolution export).
4. Takeoffs that separate existing, demolition, new and out-of-scope items.
5. Project management: undo/redo for every edit, selection, move/rotate/duplicate, editable prices.
6. Verified product library framework.
