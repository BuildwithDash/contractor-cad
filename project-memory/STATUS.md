# Development status

Kept current with every milestone so the owner and ChatGPT can review each update. Newest milestone first. The full feature list is the Roadmap in `README.md`; known bugs and limitations are listed there too.

## Tests
- `node tests/regression.mjs`: model regression checks in headless Chromium (Playwright). Last run: all passed.
- `node tools/review-bridge/smoke-test.mjs`: page loads, sample project, JSON round trip, 1/16" parsing. Last run: 6/6.
- Only Chromium is automated. Safari/WebKit and real iPads are untested (WebKit is not installed in the development container).

## Milestones
| Date | Milestone | State | Commit |
|---|---|---|---|
| 2026-12-19 | Mitred wall corners, flush runs, T walls stopping at the face | Done, tested | this commit |
| 2026-12-19 | Walls at T-junctions follow a moved wall | Done, tested | a720199 |
| 2026-12-19 | Associative dimensions and rooms (follow moved, stretched or turned walls) | Done, tested | 2ea5dd8 |
| 2026-12-19 | Sliding glass patio doors | Done, tested; ChatGPT review pending | 000ff4d |
| 2026-12-19 | Gable-end walls trimmed to the roof line | Done, tested; ChatGPT review pending | b206c11 |

## Partly done
- Wall joins: three or more walls meeting at one point keep square ends; siding courses do not line up across corners.
- Associative dimensions: ends on a wall face (not the centerline), at an opening or at a fixture do not follow.

## Blocked
- Manufacturer data (Andersen and others), CC0 textures and HDRIs: the development session's network cannot reach andersenwindows.com, polyhaven.com or ambientcg.com. A cloud environment named `contractor-cad` that allows them exists; work on these needs a session started on it. No product data will be entered from memory.

## Next, in order (Phase 1)
1. Roof cut open under skylights and around chimneys.
2. Finish floors cut around stairwells and open-to-below.
3. Stair landings, railings and guards.
4. Shed roofs, then dormers, vaulted ceilings and knee walls.
5. Foundations, footings, decks and porches.
6. Framing view (studs, plates, headers, joists, rafters).
