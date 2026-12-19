// Shared paths, settings, logging and file helpers for the review bridge.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

export const BRIDGE_DIR = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
export const REPO = path.resolve(BRIDGE_DIR, '..', '..');
export const MEMORY = path.join(REPO, 'project-memory');
// Private state lives outside the repository: credentials, limits, logs, the lock and the cycle state.
export const HOME = process.env.BRIDGE_HOME || path.join(os.homedir(), '.contractor-cad-bridge');
export const P = {
  env: path.join(HOME, '.env'), state: path.join(HOME, 'state.json'), control: path.join(HOME, 'control.json'),
  usage: path.join(HOME, 'usage.json'), limits: path.join(HOME, 'limits.json'), lock: path.join(HOME, 'bridge.lock'),
  log: path.join(HOME, 'logs', 'bridge.log'), index: path.join(HOME, 'review.index'), pid: path.join(HOME, 'bridge.pid'),
  context: path.join(MEMORY, 'PROJECT_CONTEXT.md'), roadmap: path.join(MEMORY, 'DEVELOPMENT_ROADMAP.md'), decisions: path.join(MEMORY, 'AI_DECISIONS.md'),
  queue: path.join(MEMORY, 'REVIEW_QUEUE.json'), history: path.join(MEMORY, 'REVIEW_HISTORY.jsonl'), status: path.join(MEMORY, 'DEVELOPMENT_STATUS.json'),
};

export function ensureDirs() {
  fs.mkdirSync(path.join(HOME, 'logs'), { recursive: true, mode: 0o700 });
  fs.mkdirSync(MEMORY, { recursive: true });
}

/* settings: the private .env first, then the real environment wins */
export function loadEnv() {
  const out = {};
  if (fs.existsSync(P.env)) {
    for (const line of fs.readFileSync(P.env, 'utf8').split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
      if (m && !line.trim().startsWith('#')) out[m[1]] = m[2].replace(/^(['"])(.*)\1$/, '$2');
    }
  }
  for (const k of Object.keys(out)) if (process.env[k] === undefined || process.env[k] === '') process.env[k] = out[k];
  return process.env;
}
const num = (v, d) => { const n = parseFloat(v); return Number.isFinite(n) ? n : d; };
export function settings() {
  const e = loadEnv(), lim = readJSON(P.limits, {});
  return {
    model: (e.OPENAI_MODEL || '').trim(), baseURL: (e.OPENAI_BASE_URL || '').trim() || undefined,
    inPrice: num(e.OPENAI_INPUT_USD_PER_MTOK, NaN), outPrice: num(e.OPENAI_OUTPUT_USD_PER_MTOK, NaN),
    hasKey: !!(e.OPENAI_API_KEY || '').trim(),
    // the dashboard's owner setting wins over the .env file
    approved: lim.budgetApproved !== undefined ? lim.budgetApproved === true : String(e.BUDGET_APPROVED).toLowerCase() === 'true',
    daily: num(lim.daily ?? e.DAILY_LIMIT_USD, 2), session: num(lim.session ?? e.SESSION_LIMIT_USD, 1),
    claudeRun: num(lim.claudeRun ?? e.CLAUDE_RUN_LIMIT_USD, 3), claudeDaily: num(lim.claudeDaily ?? e.CLAUDE_DAILY_LIMIT_USD, 15),
    maxIter: Math.max(1, Math.min(10, Math.round(num(lim.maxIter ?? e.MAX_REVIEW_ITERATIONS, 3)))), maxChars: num(e.MAX_REVIEW_CHARS, 120000),
    test: (e.TEST_COMMAND ?? 'node tools/review-bridge/smoke-test.mjs').trim(),
    autoCommit: String(e.AUTO_COMMIT ?? 'true').toLowerCase() === 'true', autoPush: String(e.AUTO_PUSH ?? 'false').toLowerCase() === 'true',
    branch: (e.GIT_BRANCH || '').trim(), port: Math.round(num(e.DASHBOARD_PORT, 4317)),
    claudeBin: (e.CLAUDE_BIN || 'claude').trim(), claudeModel: (e.CLAUDE_MODEL || '').trim(),
  };
}

/* logs never carry credentials */
const SECRET = /(sk-[A-Za-z0-9_-]{8,}|OPENAI_API_KEY\s*=\s*\S+|Bearer\s+[A-Za-z0-9._-]+)/g;
export const redact = s => String(s).replace(SECRET, '[redacted]');
export function log(...a) {
  const line = new Date().toISOString() + ' ' + redact(a.map(x => typeof x === 'string' ? x : JSON.stringify(x)).join(' '));
  try { fs.mkdirSync(path.dirname(P.log), { recursive: true }); fs.appendFileSync(P.log, line + '\n'); } catch {}
  if (!process.env.BRIDGE_QUIET) console.log(line);
}

export function readJSON(f, d) { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return d; } }
// write to a temporary file, then rename: a crash never leaves half a file
export function writeJSON(f, v) { const t = f + '.' + process.pid + '.tmp'; fs.writeFileSync(t, JSON.stringify(v, null, 2) + '\n'); fs.renameSync(t, f); }
export function appendJSONL(f, v) { fs.appendFileSync(f, JSON.stringify(v) + '\n'); }
export function tailJSONL(f, n) { try { return fs.readFileSync(f, 'utf8').trim().split('\n').filter(Boolean).slice(-n).map(l => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean); } catch { return []; } }
export const sleep = ms => new Promise(r => setTimeout(r, ms));
export const today = () => new Date().toISOString().slice(0, 10);
export const clip = (s, n) => (s = String(s ?? '')).length > n ? s.slice(0, n) + `\n…[${s.length - n} more characters not shown]` : s;
