// The development cycle. Every phase is written to state.json before it runs, so a restart resumes where it stopped.
//   developing -> testing -> reviewing -> (fixing -> testing -> reviewing)* -> committing -> idle
//   any phase  -> needs-human  (BLOCKED, iteration limit, budget, repeated test failure, missing configuration)
import fs from 'node:fs';
import { P, readJSON, writeJSON, settings, log, clip } from './util.mjs';
import * as mem from './memory.mjs';
import { runClaude, runTests } from './claude.mjs';
import { review } from './reviewer.mjs';
import * as G from './git.mjs';

export const IDLE = { phase: 'idle' };
export const state = () => readJSON(P.state, IDLE);
const save = s => { s.updatedAt = new Date().toISOString(); writeJSON(P.state, s); return s; };
const MAX_TEST_FIXES = 2;

function human(s, why, kind = 'decision') {
  if (s.phase !== 'needs-human') s.resumePhase = s.phase;
  s.phase = 'needs-human'; s.blocker = { kind, why, at: new Date().toISOString() };
  log('needs owner: ' + why); mem.record({ type: 'needs-human', task: s.task?.id, why });
  if (s.task?.id) mem.setTask(s.task.id, { state: 'needs-human' });
  return save(s);
}

/* start a task: mode "develop" has Claude implement it; mode "review" reviews changes already in the working tree */
export function begin(task, mode = 'develop') {
  const s = { phase: mode === 'review' ? 'testing' : 'developing', mode, task, iteration: 0, testFixes: 0,
    baseHead: G.head(), baseTree: mode === 'review' ? G.git(['rev-parse', 'HEAD^{tree}']) : G.snapshot(), startedAt: new Date().toISOString(), claude: [] };
  if (task.id) mem.setTask(task.id, { state: 'in-progress' });
  mem.record({ type: 'start', task: task.id, title: task.title, mode });
  log(`start ${mode}: ${task.title}`);
  return save(s);
}

const devPrompt = t => `Task: ${t.title}\n\n${t.detail || ''}\n\nImplement this in the repository, test it, and update README.md where the roadmap or limitations change.`;
function fixPrompt(s) {
  const v = s.lastReview;
  const items = v.findings.filter(f => f.severity !== 'low' || v.status !== 'PASS').map((f, i) => `${i + 1}. [${f.severity} ${f.category}] ${f.title} (${f.location})\n   ${f.description}\n   Suggested fix: ${f.corrective_instruction}`).join('\n');
  return `The independent reviewer returned ${v.status} for the task "${s.task.title}" (review ${s.iteration}).\n\nSummary: ${v.summary}\n\nFindings:\n${items || '(none)'}\n\nVerification the reviewer asks for:\n${v.verification_tests.map(t => '- ' + t).join('\n')}\n\nFix the valid findings and test them. Where you disagree with a finding, explain why in your reply instead of changing code.`;
}

async function claudeStep(s, prompt, next) {
  const r = await runClaude(prompt, { resume: s.claudeSession });
  s.claude.push({ at: new Date().toISOString(), ok: r.ok, usd: r.usd || 0, summary: clip(r.result || r.reason, 3000) });
  mem.record({ type: 'claude', task: s.task.id, ok: r.ok, usd: r.usd, summary: clip(r.result || r.reason, 3000) });
  if (r.session) s.claudeSession = r.session;
  if (!r.ok) return human(s, r.reason, r.budget ? 'budget' : r.fatal ? 'config' : 'error');
  s.phase = next; return save(s);
}

/* run one phase and return the new state */
export async function step() {
  const s = state(), c = settings();
  switch (s.phase) {
    case 'developing':
      return claudeStep(s, s.claudeSession ? 'You were interrupted. Finish the task and test it.\n\n' + devPrompt(s.task) : devPrompt(s.task), 'testing');
    case 'fixing':
      return claudeStep(s, s.fixPrompt, 'testing');
    case 'testing': {
      const t = await runTests();
      s.lastTests = { command: t.command, code: t.code, at: t.at, output: clip(t.output, 8000) };
      mem.record({ type: 'tests', task: s.task.id, code: t.code, command: t.command });
      if (t.code === 0) { s.phase = 'reviewing'; return save(s); }
      if (++s.testFixes > MAX_TEST_FIXES) return human(s, `The tests still fail after ${MAX_TEST_FIXES} attempts to fix them.`, 'error');
      s.fixPrompt = `The tests failed (exit code ${t.code}) before review. Fix the cause, not the test, then run them again.\n\nCommand: ${t.command}\n\n${clip(t.output, 8000)}`;
      s.phase = 'fixing'; return save(s);
    }
    case 'reviewing': {
      if (s.iteration >= c.maxIter) return human(s, `The review limit of ${c.maxIter} rounds was reached without a PASS. Decide whether to allow another round, take over, or drop the task.`, 'limit');
      const now = G.snapshot(), first = !s.reviewedTree;
      const from = first ? s.baseTree : s.reviewedTree;
      const diff = G.diff(from, now, 25);
      if (!diff.trim()) {
        if (first) return human(s, 'There are no changes to review.', 'error');
      }
      const r = await review({ task: s.task, iteration: s.iteration + 1, diff, diffStat: G.diffStat(from, now), fullStat: G.diffStat(s.baseTree, now), tests: s.lastTests, previous: s.lastReview, developer: s.claude.at(-1)?.summary });
      if (!r.ok) return human(s, r.reason, r.budget ? 'budget' : (/not set|not approved/.test(r.reason) ? 'config' : 'error'));
      s.iteration++; s.reviewedTree = now; const v = r.verdict;
      const prevIds = (s.lastReview?.findings || []).map(f => f.title).sort().join('|');
      s.lastReview = v; s.reviewUsage = r.usage;
      mem.queueFindings(s.task.id, v);
      mem.record({ type: 'review', task: s.task.id, iteration: s.iteration, status: v.status, model: r.model, usage: r.usage, review: v });
      log(`review ${s.iteration}: ${v.status} with ${v.findings.length} findings ($${r.usage.usd.toFixed(4)})`);
      if (v.status === 'PASS') { s.phase = 'committing'; return save(s); }
      if (v.status === 'BLOCKED') return human(s, 'The reviewer needs the owner: ' + (v.blocked_reason || v.summary), 'decision');
      s.fixPrompt = fixPrompt(s); s.testFixes = 0; s.phase = 'fixing';// a retry after either stop below goes back to fixing
      if (s.iteration > 1 && prevIds && prevIds === v.findings.map(f => f.title).sort().join('|')) return human(s, 'The reviewer raised the same findings twice in a row; the loop is not converging.', 'limit');
      if (s.iteration >= c.maxIter) return human(s, `The reviewer still asks for revisions after ${s.iteration} rounds (the limit). Allow one more round, accept the work as it is, or stop the task.`, 'limit');
      return save(s);
    }
    case 'committing': {
      const v = s.lastReview; let sha = null, pushed = false, note = '';
      // the decision log goes into the same commit as the work it describes
      fs.appendFileSync(P.decisions, `\n- ${new Date().toISOString().slice(0, 10)} — **${s.task.title}**: review PASS after ${s.iteration} round(s) by ${c.model}. ${v.summary.replace(/\s+/g, ' ').slice(0, 400)}\n`);
      if (c.autoCommit) {
        const msg = `${s.task.title}\n\nReviewed by ${settings().model} through the review bridge: PASS after ${s.iteration} round(s).\n${v.summary}\n\nCo-Authored-By: Claude <noreply@anthropic.com>\n`;
        try { sha = G.commitAll(msg, c.branch || undefined); } catch (e) { return human(s, 'Commit refused: ' + e.message, 'config'); }
        if (sha && c.autoPush) { try { G.push(); pushed = true; } catch (e) { note = 'push failed: ' + String(e.message).split('\n')[0]; } }
      }
      const st = mem.status(); st.completed.unshift({ task: s.task.title, id: s.task.id, commit: sha, pushed, rounds: s.iteration, at: new Date().toISOString() }); st.completed = st.completed.slice(0, 200); mem.saveStatus(st);
      if (s.task.id) mem.setTask(s.task.id, { state: 'done', commit: sha });
      mem.record({ type: 'done', task: s.task.id, commit: sha, pushed, note });
      log(`done: ${s.task.title}${sha ? ' ' + sha.slice(0, 9) : ' (not committed: AUTO_COMMIT is off or nothing changed)'}${pushed ? ', pushed' : ''}${note ? ', ' + note : ''}`);
      return save({ phase: 'idle', last: { task: s.task.title, commit: sha, pushed, note, at: new Date().toISOString() } });
    }
    default: return s;
  }
}

/* owner decisions for a cycle that needs them */
export function ownerRetry() {
  const s = state(); if (s.phase !== 'needs-human') return s; const c = settings();
  if (s.blocker?.kind === 'limit') s.iteration = Math.min(s.iteration, c.maxIter - 1);// allow exactly one more review round
  s.phase = s.resumePhase || 'testing'; s.testFixes = 0; delete s.blocker; delete s.resumePhase;
  if (s.task?.id) mem.setTask(s.task.id, { state: 'in-progress' }); mem.record({ type: 'owner-retry', task: s.task?.id }); log('owner: retry from ' + s.phase); return save(s);
}
export function ownerAbandon() { const s = state(); if (s.task?.id) mem.setTask(s.task.id, { state: 'stopped' }); mem.record({ type: 'owner-abandon', task: s.task?.id }); log('owner stopped the task; the working tree is left as it is'); return save({ phase: 'idle', last: { task: s.task?.title, abandoned: true, at: new Date().toISOString() } }); }
export function ownerAcceptAnyway() { const s = state(); if (s.phase !== 'needs-human' || !s.lastReview) return s; mem.record({ type: 'owner-accept', task: s.task?.id }); s.phase = 'committing'; delete s.blocker; return save(s); }
