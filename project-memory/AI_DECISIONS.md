# AI decisions log

Design decisions and completed reviews, newest last. The bridge appends a line when a task passes review.

- 2026-12-17 — **Review bridge design.** Claude Code is driven through its CLI (`claude -p --output-format json`), the reviewer through the official `openai` SDK's Responses API with a strict JSON schema. State, credentials, limits and logs live in `~/.contractor-cad-bridge/`, outside the repository. The bridge, not Claude, commits, and only after tests and review pass; pushing is off by default and never goes to main or master. No paid request is made until a key, a model, its prices and the owner's budget approval are all set.
- 2026-12-17 — **Reviewer evidence.** The reviewer marks each finding as coming from reading the source or from the supplied test output; it never claims to have run the app.
- 2026-12-19 — **No paid API use (owner decision).** Development runs on the owner's Claude Pro subscription only; Claude extra usage stays off and work pauses at the subscription's usage limit. The review bridge is kept in the repository but inactive: its OpenAI key is disabled in the owner's private settings and `BUDGET_APPROVED=false`. ChatGPT reviews pushed commits through GitHub instead (`project-memory/CHATGPT_REVIEWS.md`). The real OpenAI round trip was never run.
