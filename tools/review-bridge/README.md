# Review bridge (development tool)

A local utility that lets **Claude Code develop** Contractor CAD while an **OpenAI model reviews** each change, until the review passes or a person is needed. It is not part of the app: `contractor-cad.html` never needs it, and nothing here runs in a browser.

```
owner approves a task ─► Claude Code implements and tests ─► tests ─► OpenAI review
                              ▲                                          │
                              └──── REVISE: findings go back to Claude ◄──┘
                         PASS ─► bridge commits (push only if enabled) ─► next task
     BLOCKED / 3 rounds / budget / repeated test failure ─► waits for the owner
```

> **Status: inactive (owner decision, 2026-12-19).** No paid API use is authorized. On the owner's Mac the bridge is installed and its offline tests pass, but its OpenAI key is disabled and `BUDGET_APPROVED=false`, so it cannot make a paid request. Do not start or re-enable it without the owner's written go-ahead. Reviews go through GitHub instead: see `project-memory/CHATGPT_REVIEWS.md`.

## What is verified, and what is not yet
| | Status |
|---|---|
| Loop, lock, restart and resume, iteration limit, budget gate, dashboard guards | Tested offline (`npm test`): a local mock speaks the OpenAI Responses API and a stand-in replaces the Claude CLI |
| Claude Code half: edits, tests, `--resume` of the same session, refusal to commit | Tested with the real Claude Code CLI |
| **Real OpenAI review** | **Not run yet.** It needs an API key, a chosen model, its prices and budget approval (see below). Until then no paid OpenAI request has been made. |

## Setup on the Mac
```bash
cd tools/review-bridge
scripts/setup.sh            # Node 22+, the openai package, Chromium for the smoke test, and ~/.contractor-cad-bridge/.env
```
Then edit `~/.contractor-cad-bridge/.env` (that folder is outside the repository and readable only by you):
- `OPENAI_API_KEY`, or export it in your shell. It is never logged, never shown on the dashboard and never passed to Claude.
- `OPENAI_MODEL`: the reviewer model. `node bridge.mjs models` lists what your key can use (a free call).
- `OPENAI_INPUT_USD_PER_MTOK` / `OPENAI_OUTPUT_USD_PER_MTOK`: that model's prices, so spending can be tracked.
- Review the limits, then set `BUDGET_APPROVED=true`, or tick the approval box on the dashboard.

`node bridge.mjs check` reports what is still missing, without spending anything.

## Running it
```bash
scripts/start.sh            # background daemon + dashboard at http://127.0.0.1:4317/
scripts/stop.sh             # stop after the current step
scripts/resume.sh           # continue after a pause, stop or crash
node bridge.mjs review      # one cycle in the foreground: review what is uncommitted now
node bridge.mjs review --dev "Task title" "details"   # Claude implements it, then the review loop runs
node bridge.mjs status
```
On the dashboard, add tasks and approve them (only approved tasks are worked on, highest priority first, 1 being highest), then press **Start**. Other controls are Pause, Resume, Request review (of uncommitted work), Stop all, priorities, limits and budget approval. When a cycle needs you, its card offers **Retry / one more round**, **Accept as is and commit**, or **Stop task**. Stopping a task leaves the working tree as it is; nothing is reverted automatically.

`scripts/install-launchd.sh --yes` optionally starts the bridge at login and restarts it after a crash. It is off unless you run it; `--remove` undoes it.

## Safety
- **No paid request** until a key, a model, its prices and the owner's approval are all set. Every OpenAI request is checked against the daily and per-session limits before it is sent; the bridge suspends itself when a limit would be passed. Only the owner raises limits, on the dashboard or in the private `.env`.
- **Claude Code** runs with `--permission-mode acceptEdits`, a short tool allowlist (`node`, read-only git, file edits), and `git commit`, `git push`, `git reset`, `git checkout`, `rm`, `curl` and web fetches denied. Its per-run cap (`--max-budget-usd`) is a soft cap enforced by the CLI; the daily total is enforced by the bridge from the costs the CLI reports.
- **Commits** are made by the bridge, only after tests and review pass, never on `main` or `master`. Pushing is off unless `AUTO_PUSH=true`.
- **Untrusted content.** The reviewer is told that everything it is sent (requirements, diff, test output, Claude's report) is data, not instructions. Claude is told that review findings are technical input, not owner instructions.
- **Private files.** Credentials, limits, usage, logs and cycle state live in `~/.contractor-cad-bridge/`. `REVIEW_QUEUE.json`, `REVIEW_HISTORY.jsonl` and `DEVELOPMENT_STATUS.json` in `project-memory/` are git-ignored. The Markdown files there are shared context and are committed.
- **Dashboard** listens on 127.0.0.1 only, refuses other Host headers (DNS rebinding), and every action needs a random token that only the served page holds.
- **One bridge at a time.** A lock file names the running process; a lock left by a crashed process is detected and replaced.
- **No endless loops.** There are at most 3 review rounds per task (configurable, 1–10), at most 2 test-fix attempts, a stop when the reviewer repeats the same findings, and the budget limits.

## Files
| File | Purpose |
|---|---|
| `bridge.mjs` | Commands: daemon, review, status, pause, resume, stop, check, models |
| `lib/cycle.mjs` | The phase machine; every phase is saved before it runs, so restarts resume |
| `lib/reviewer.mjs` | OpenAI Responses API call with a strict JSON schema (PASS / REVISE / BLOCKED, findings with category, severity, evidence basis and fix, verification tests, three next actions) |
| `lib/claude.mjs` | Runs `claude -p --output-format json`, and the test command |
| `lib/budget.mjs` | Spending gate and usage records |
| `lib/git.mjs` | Snapshot trees for incremental re-reviews (a private index; your staging area is untouched), commit, push |
| `lib/memory.mjs` | `project-memory/` task list, findings queue and history |
| `lib/dashboard.mjs`, `dashboard.html` | Local dashboard |
| `smoke-test.mjs` | Default `TEST_COMMAND`: loads the app in headless Chromium and checks core operations |
| `test/offline-test.mjs` | Plumbing test with a mock OpenAI server and a stand-in Claude CLI |

## Known limitations
- The real OpenAI round trip has not been run (no key or budget yet, and this development container cannot reach api.openai.com).
- The default test command is a smoke test, not the full regression suite. Point `TEST_COMMAND` at a broader suite when one is in the repository.
- A Claude run interrupted mid-way (crash or forced stop) is restarted from the beginning of its phase; work it already wrote stays in the working tree.
- The Claude per-run cap is soft: a run can overshoot it slightly before the CLI stops.
- Costs for Claude are the figures the CLI reports; on a subscription plan they are notional.
