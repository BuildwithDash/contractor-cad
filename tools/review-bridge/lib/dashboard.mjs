// Local dashboard: 127.0.0.1 only, Host-header checked, and every action needs a token that only the served page holds.
import http from 'node:http';
import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';
import { BRIDGE_DIR, P, readJSON, writeJSON, settings, tailJSONL, log, today } from './util.mjs';
import * as mem from './memory.mjs';
import { state, ownerRetry, ownerAbandon, ownerAcceptAnyway } from './cycle.mjs';
import { usage, sessionId } from './budget.mjs';
import { syncStatus } from './git.mjs';

export const control = () => readJSON(P.control, { run: false, paused: false, stop: false, reviewNow: false });
export const setControl = patch => { const c = { ...control(), ...patch }; writeJSON(P.control, c); return c; };

export function snapshot() {
  const c = settings(), s = state(), st = mem.status(), q = mem.queue(), u = usage(), d = u.days[today()], ses = u.sessions[sessionId()];
  const tasks = st.tasks || [], done = tasks.filter(t => t.state === 'done').length;
  return {
    state: { ...s, fixPrompt: undefined, lastTests: s.lastTests && { ...s.lastTests, output: (s.lastTests.output || '').slice(-3000) } },
    control: control(), tasks, completed: (st.completed || []).slice(0, 20),
    roadmapPct: tasks.length ? Math.round(100 * done / tasks.length) : 0,
    openFindings: q.items.filter(i => i.state === 'open'),
    history: tailJSONL(P.history, 25).map(h => h.review ? { ...h, review: { status: h.review.status, summary: h.review.summary, findings: h.review.findings.length, next_actions: h.review.next_actions } } : h),
    git: syncStatus(),
    usage: { today: d, session: ses },
    config: { model: c.model || null, keySet: c.hasKey, pricesSet: Number.isFinite(c.inPrice) && Number.isFinite(c.outPrice), approved: c.approved, daily: c.daily, session: c.session, claudeRun: c.claudeRun, claudeDaily: c.claudeDaily, maxIter: c.maxIter, autoCommit: c.autoCommit, autoPush: c.autoPush, test: c.test },
  };
}

const LIMIT_KEYS = { daily: [0, 1000], session: [0, 1000], claudeRun: [0, 200], claudeDaily: [0, 1000], maxIter: [1, 10] };
function act(a, b) {
  switch (a) {
    case 'start': return setControl({ run: true, paused: false, stop: false });
    case 'pause': return setControl({ paused: true });
    case 'resume': return setControl({ paused: false, run: true });
    case 'stop': return setControl({ run: false, stop: true });
    case 'review': return setControl({ reviewNow: true });
    case 'retry': return ownerRetry();
    case 'accept': return ownerAcceptAnyway();
    case 'abandon': return ownerAbandon();
    case 'add': if (!b.title) throw new Error('title required'); return mem.addTask({ title: b.title, detail: b.detail || '', priority: +b.priority || 5, approved: !!b.approved });
    case 'approve': return mem.setTask(b.id, { approved: true, state: 'pending' });
    case 'reject': return mem.setTask(b.id, { approved: false, state: 'rejected' });
    case 'priority': return mem.setTask(b.id, { priority: Math.max(1, Math.min(99, Math.round(+b.priority) || 5)) });
    case 'limits': {
      // the owner is the only one who raises limits or approves spending; this page is the owner's
      const lim = readJSON(P.limits, {});
      for (const [k, [lo, hi]] of Object.entries(LIMIT_KEYS)) if (b[k] !== undefined && b[k] !== '') { const n = +b[k]; if (!Number.isFinite(n) || n < lo || n > hi) throw new Error(`${k} must be between ${lo} and ${hi}`); lim[k] = n; }
      if (b.budgetApproved !== undefined) lim.budgetApproved = b.budgetApproved === true || b.budgetApproved === 'true';
      lim.changedAt = new Date().toISOString(); writeJSON(P.limits, lim); log('owner changed limits', lim); return lim;
    }
    default: throw new Error('unknown action');
  }
}

export function startDashboard(port = settings().port) {
  const token = crypto.randomBytes(24).toString('hex');
  const page = fs.readFileSync(path.join(BRIDGE_DIR, 'dashboard.html'), 'utf8').replace('__TOKEN__', token);
  const hosts = new Set([`127.0.0.1:${port}`, `localhost:${port}`]);
  const srv = http.createServer((req, res) => {
    const send = (code, body, type = 'application/json') => { res.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-store', 'X-Frame-Options': 'DENY', 'Content-Security-Policy': "default-src 'self'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'", 'Referrer-Policy': 'no-referrer' }); res.end(typeof body === 'string' ? body : JSON.stringify(body)); };
    // DNS-rebinding guard: only requests addressed to this machine's loopback name are served
    if (!hosts.has(req.headers.host || '')) return send(403, { error: 'forbidden host' });
    if (req.method === 'GET' && (req.url === '/' || req.url === '/index.html')) return send(200, page, 'text/html; charset=utf-8');
    if (req.method === 'GET' && req.url === '/api/state') return send(200, snapshot());
    if (req.method === 'POST' && req.url.startsWith('/api/')) {
      const tok = req.headers['x-bridge-token'] || '';
      if (tok.length !== token.length || !crypto.timingSafeEqual(Buffer.from(tok), Buffer.from(token))) return send(403, { error: 'bad token' });
      if (req.headers.origin && !hosts.has(req.headers.origin.replace(/^https?:\/\//, ''))) return send(403, { error: 'bad origin' });
      let body = ''; req.on('data', d => { body += d; if (body.length > 1e5) req.destroy(); });
      req.on('end', () => { try { const b = body ? JSON.parse(body) : {}; send(200, { ok: true, result: act(req.url.slice(5), b) }); } catch (e) { send(400, { error: e.message }); } });
      return;
    }
    send(404, { error: 'not found' });
  });
  srv.listen(port, '127.0.0.1', () => log(`dashboard: http://127.0.0.1:${port}/`));
  return srv;
}
