// Shared project memory in project-memory/: the Markdown files are committed, the JSON files are local working state.
import fs from 'node:fs';
import crypto from 'node:crypto';
import { P, readJSON, writeJSON, appendJSONL, tailJSONL } from './util.mjs';

export function ensureMemory() {
  if (!fs.existsSync(P.queue)) writeJSON(P.queue, { items: [] });
  if (!fs.existsSync(P.status)) writeJSON(P.status, { tasks: [], approvals: [], completed: [], updatedAt: new Date().toISOString() });
  if (!fs.existsSync(P.history)) fs.writeFileSync(P.history, '');
}
export const status = () => readJSON(P.status, { tasks: [], approvals: [], completed: [] });
export function saveStatus(s) { s.updatedAt = new Date().toISOString(); writeJSON(P.status, s); }
export const queue = () => readJSON(P.queue, { items: [] });
export const history = n => tailJSONL(P.history, n);
export function record(entry) { appendJSONL(P.history, { at: new Date().toISOString(), ...entry }); }

/* the next task: approved, not done, highest priority (1 is highest), then oldest */
export function nextTask() {
  const s = status();
  return s.tasks.filter(t => t.approved && t.state !== 'done' && t.state !== 'rejected').sort((a, b) => (a.priority ?? 99) - (b.priority ?? 99) || String(a.added).localeCompare(String(b.added)))[0] || null;
}
export function setTask(id, patch) { const s = status(); const t = s.tasks.find(q => q.id === id); if (t) Object.assign(t, patch); saveStatus(s); return t; }
export function addTask({ title, detail = '', priority = 5, approved = false, source = 'owner' }) {
  const s = status(); const t = { id: 't' + crypto.randomBytes(4).toString('hex'), title: String(title).slice(0, 200), detail: String(detail).slice(0, 4000), priority, approved, state: 'pending', source, added: new Date().toISOString() };
  s.tasks.push(t); saveStatus(s); return t;
}

/* review findings become queue items; one finding keeps its id across rounds when its text matches */
const fid = f => 'f' + crypto.createHash('sha1').update((f.category || '') + '|' + (f.title || f.description || '')).digest('hex').slice(0, 10);
export function queueFindings(taskId, review) {
  const q = queue(), now = new Date().toISOString(), seen = new Set();
  for (const f of review.findings || []) {
    const id = fid(f); seen.add(id); const old = q.items.find(i => i.id === id);
    if (old) Object.assign(old, f, { state: 'open', task: taskId, lastSeen: now });
    else q.items.push({ id, task: taskId, ...f, state: 'open', firstSeen: now, lastSeen: now });
  }
  // a finding the reviewer no longer raises on this task is resolved
  for (const i of q.items) if (i.task === taskId && i.state === 'open' && !seen.has(i.id)) { i.state = 'resolved'; i.resolvedAt = now; }
  writeJSON(P.queue, q); return q;
}
