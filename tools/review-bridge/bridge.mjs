#!/usr/bin/env node
// Contractor CAD review bridge. Usage: node bridge.mjs <daemon|review|status|pause|resume|stop|check|models>
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { P, HOME, ensureDirs, settings, log, sleep, readJSON } from './lib/util.mjs';
import * as mem from './lib/memory.mjs';
import { state, begin, step } from './lib/cycle.mjs';
import { control, setControl, startDashboard, snapshot } from './lib/dashboard.mjs';
import * as G from './lib/git.mjs';

ensureDirs(); mem.ensureMemory();
const cmd = process.argv[2] || 'help';

/* one bridge at a time: the lock names the process; a lock whose process is gone is stale and is taken over */
function lock() {
  for (let i = 0; i < 2; i++) {
    try { const fd = fs.openSync(P.lock, 'wx', 0o600); fs.writeSync(fd, JSON.stringify({ pid: process.pid, at: new Date().toISOString(), cmd })); fs.closeSync(fd); break; }
    catch (e) {
      if (e.code !== 'EEXIST') throw e;
      const l = readJSON(P.lock, {}); let alive = false;
      try { process.kill(l.pid, 0); alive = true; } catch (k) { alive = k.code === 'EPERM'; }
      if (alive) { console.error(`Another bridge is running (pid ${l.pid}, started ${l.at}). Stop it first: node bridge.mjs stop`); process.exit(2); }
      log(`removing a stale lock left by pid ${l.pid}`); fs.rmSync(P.lock, { force: true });
    }
  }
  const release = () => { try { if (readJSON(P.lock, {}).pid === process.pid) fs.rmSync(P.lock); } catch {} };
  process.on('exit', release);
  for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => { log(`received ${sig}; the cycle resumes from its saved phase on the next start`); release(); process.exit(0); });
}

/* run cycle steps until the cycle ends, stops for the owner, or the owner pauses or stops the bridge */
async function drive({ daemon }) {
  for (;;) {
    const ctl = control();
    if (ctl.stop) { setControl({ stop: false, run: false }); log('stopped by the owner'); return; }
    let s = state();
    if (ctl.paused) { if (!daemon) return log('paused'); await sleep(2000); continue; }
    if (s.phase === 'needs-human') { if (!daemon) return log('waiting for the owner: ' + s.blocker?.why); await sleep(3000); continue; }
    if (s.phase === 'idle') {
      if (!daemon) return;
      if (ctl.reviewNow) { setControl({ reviewNow: false }); if (G.syncStatus().dirty) begin({ id: null, title: 'Review of uncommitted changes', detail: 'Changes made outside the bridge.' }, 'review'); else log('review requested, but there are no uncommitted changes'); continue; }
      const t = ctl.run && mem.nextTask();
      if (t) { begin(t); continue; }
      await sleep(5000); continue;
    }
    if (daemon && !ctl.run && s.mode !== 'review') { await sleep(2000); continue; }
    try { await step(); } catch (e) { log('step failed: ' + (e.stack || e)); const st = state(); st.resumePhase = st.phase; st.phase = 'needs-human'; st.blocker = { kind: 'error', why: 'Internal error: ' + e.message }; fs.writeFileSync(P.state, JSON.stringify(st, null, 2)); if (!daemon) return; }
  }
}

function check() {
  const c = settings(), out = [], ok = (b, m) => out.push(`${b ? 'ok  ' : 'MISSING'}  ${m}`);
  ok(+process.versions.node.split('.')[0] >= 22, `Node ${process.versions.node} (22 or newer)`);
  try { execFileSync(c.claudeBin, ['--version'], { stdio: 'pipe' }); ok(true, `Claude Code CLI (${c.claudeBin})`); } catch { ok(false, `Claude Code CLI (${c.claudeBin}); install it and sign in`); }
  try { ok(true, `git branch ${G.branch()}`); } catch { ok(false, 'git repository'); }
  ok(fs.existsSync(new URL('./node_modules/openai/package.json', import.meta.url)), 'openai package (run setup.sh)');
  ok(c.hasKey, 'OPENAI_API_KEY in the environment or ' + P.env);
  ok(!!c.model, 'OPENAI_MODEL');
  ok(Number.isFinite(c.inPrice) && Number.isFinite(c.outPrice), 'OPENAI_INPUT_USD_PER_MTOK and OPENAI_OUTPUT_USD_PER_MTOK (from the model\'s pricing page)');
  ok(c.approved, `budget approved by the owner (OpenAI $${c.daily}/day, $${c.session}/session; Claude $${c.claudeRun}/run, $${c.claudeDaily}/day)`);
  if (fs.existsSync(P.env)) { const m = fs.statSync(P.env).mode & 0o777; ok(!(m & 0o077), `${P.env} readable only by you (mode ${m.toString(8)})`); }
  console.log(`Bridge home: ${HOME}\n` + out.join('\n'));
  return out.every(l => l.startsWith('ok'));
}

switch (cmd) {
  case 'daemon': lock(); setControl({ stop: false }); startDashboard(); log('bridge started'); await drive({ daemon: true }); process.exit(0);
  case 'review': {
    // review what is uncommitted now; with --dev "title", have Claude develop that task first
    lock(); setControl({ stop: false, paused: false });
    if (state().phase === 'idle') {
      const i = process.argv.indexOf('--dev');
      if (i > 0) begin({ id: null, title: process.argv[i + 1] || 'Task', detail: process.argv[i + 2] || '' });
      else begin({ id: null, title: process.argv[3] || 'Review of uncommitted changes', detail: process.argv[4] || '' }, 'review');
    } else log('resuming the saved cycle at phase ' + state().phase);
    await drive({ daemon: false }); const s = state();
    console.log(s.phase === 'idle' ? `Finished: ${JSON.stringify(s.last)}` : `Stopped at ${s.phase}: ${s.blocker?.why || ''}`);
    process.exit(s.phase === 'idle' ? 0 : 3);
  }
  case 'status': { const d = snapshot(); console.log(JSON.stringify({ phase: d.state.phase, task: d.state.task?.title, iteration: d.state.iteration, blocker: d.state.blocker, lastReview: d.state.lastReview && { status: d.state.lastReview.status, summary: d.state.lastReview.summary }, control: d.control, usage: d.usage, config: d.config, git: d.git }, null, 2)); break; }
  case 'pause': setControl({ paused: true }); console.log('paused after the current step'); break;
  case 'resume': setControl({ paused: false, run: true, stop: false }); console.log('resumed'); break;
  case 'stop': setControl({ stop: true, run: false }); console.log('stopping after the current step'); break;
  case 'check': process.exit(check() ? 0 : 1);
  case 'models': { const { listModels } = await import('./lib/reviewer.mjs'); if (!settings().hasKey) { console.error('OPENAI_API_KEY is not set'); process.exit(1); } console.log((await listModels()).join('\n')); break; }
  default: console.log('usage: node bridge.mjs <daemon|review [title]|review --dev "task"|status|pause|resume|stop|check|models>');
}
