// Spending: every paid call is checked before it is made and recorded after.
import crypto from 'node:crypto';
import { P, readJSON, writeJSON, today, settings } from './util.mjs';

const SESSION = crypto.randomBytes(4).toString('hex');// one bridge process is one session
export function usage() {
  const u = readJSON(P.usage, { days: {}, sessions: {} });
  u.days[today()] ||= { openaiUsd: 0, claudeUsd: 0, inTok: 0, outTok: 0, reviews: 0, claudeRuns: 0 };
  u.sessions[SESSION] ||= { started: new Date().toISOString(), openaiUsd: 0, claudeUsd: 0 };
  return u;
}
export const sessionId = () => SESSION;
export const openaiCost = (inTok, outTok, c = settings()) => (inTok * c.inPrice + outTok * c.outPrice) / 1e6;

/* can an OpenAI request of about this size be made? Never without a key, a model, its prices and the owner's budget approval */
export function canReview(estInTok, estOutTok) {
  const c = settings(), u = usage(), d = u.days[today()], s = u.sessions[SESSION];
  if (!c.hasKey) return { ok: false, reason: 'OPENAI_API_KEY is not set.' };
  if (!c.model) return { ok: false, reason: 'OPENAI_MODEL is not set.' };
  if (!Number.isFinite(c.inPrice) || !Number.isFinite(c.outPrice)) return { ok: false, reason: 'The reviewer model\'s prices (OPENAI_INPUT_USD_PER_MTOK, OPENAI_OUTPUT_USD_PER_MTOK) are not set, so spending cannot be tracked.' };
  if (!c.approved) return { ok: false, reason: 'The owner has not approved a budget yet (BUDGET_APPROVED).' };
  const est = openaiCost(estInTok, estOutTok, c);
  if (d.openaiUsd + est > c.daily) return { ok: false, reason: `Daily OpenAI limit $${c.daily.toFixed(2)} would be passed ($${d.openaiUsd.toFixed(4)} spent today, about $${est.toFixed(4)} for this review).`, budget: true };
  if (s.openaiUsd + est > c.session) return { ok: false, reason: `Session OpenAI limit $${c.session.toFixed(2)} would be passed ($${s.openaiUsd.toFixed(4)} spent this session).`, budget: true };
  return { ok: true, est };
}
export function canRunClaude() {
  const c = settings(), d = usage().days[today()];
  if (d.claudeUsd >= c.claudeDaily) return { ok: false, reason: `Daily Claude Code limit $${c.claudeDaily.toFixed(2)} reached ($${d.claudeUsd.toFixed(2)} reported today).`, budget: true };
  return { ok: true, perRun: Math.min(c.claudeRun, c.claudeDaily - d.claudeUsd) };
}
export function spend(kind, { usd = 0, inTok = 0, outTok = 0 }) {
  const u = usage(), d = u.days[today()], s = u.sessions[SESSION];
  if (kind === 'openai') { d.openaiUsd += usd; s.openaiUsd += usd; d.inTok += inTok; d.outTok += outTok; d.reviews++; }
  else { d.claudeUsd += usd; s.claudeUsd += usd; d.claudeRuns++; }
  writeJSON(P.usage, u);
}
