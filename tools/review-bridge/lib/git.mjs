// Git: snapshots of the working tree for incremental reviews, and commit and push after a passing review.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { REPO, P } from './util.mjs';

export const git = (args, opts = {}) => execFileSync('git', args, { cwd: REPO, encoding: 'utf8', maxBuffer: 64 << 20, stdio: ['ignore', 'pipe', 'pipe'], ...opts }).trim();
export const head = () => git(['rev-parse', 'HEAD']);
export const branch = () => git(['rev-parse', '--abbrev-ref', 'HEAD']);
/* a tree object of the whole working tree (tracked and untracked, minus ignored files), made with a private index so the real one is untouched */
export function snapshot() {
  const env = { ...process.env, GIT_INDEX_FILE: P.index };
  try { fs.rmSync(P.index, { force: true }); } catch {}
  git(['read-tree', 'HEAD'], { env }); git(['add', '-A'], { env });
  return git(['write-tree'], { env });
}
export function diff(from, to, context = 20) { return git(['diff', '--no-color', '-U' + context, from, to]); }
export function diffStat(from, to) { return git(['diff', '--stat', from, to]); }
export function changedFiles(from, to) { return git(['diff', '--name-only', from, to]).split('\n').filter(Boolean); }
export function syncStatus() {
  try {
    const b = branch(); let up = '';
    try { up = git(['rev-parse', '--abbrev-ref', '@{upstream}']); } catch {}
    const ahead = up ? +git(['rev-list', '--count', up + '..HEAD']) : null, behind = up ? +git(['rev-list', '--count', 'HEAD..' + up]) : null;
    const dirty = git(['status', '--porcelain']).split('\n').filter(Boolean).length;
    return { branch: b, upstream: up || null, ahead, behind, dirty, head: head().slice(0, 9), lastCommit: git(['log', '-1', '--format=%s (%cr)']) };
  } catch (e) { return { error: String(e.message).split('\n')[0] }; }
}
const PROTECTED = /^(main|master)$/;
export function commitAll(message, wantBranch) {
  const b = branch();
  if (wantBranch && b !== wantBranch) throw new Error(`the checkout is on ${b}, not ${wantBranch}`);
  if (PROTECTED.test(b)) throw new Error(`the bridge does not commit to ${b}. Check out a working branch first`);
  git(['add', '-A']);
  if (!git(['status', '--porcelain'])) return null;
  git(['commit', '-q', '-F', '-'], { input: message, stdio: ['pipe', 'pipe', 'pipe'] });
  return head();
}
export function push() {
  const b = branch(); if (PROTECTED.test(b)) throw new Error(`the bridge does not push to ${b}`);
  return git(['push', '-q', '-u', 'origin', b]);
}
