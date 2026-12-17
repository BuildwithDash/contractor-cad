// Offline plumbing test for the bridge. It does NOT talk to OpenAI or Claude: a local mock speaks the OpenAI
// Responses API over HTTP and test/fake-claude.mjs stands in for the Claude CLI. It proves the loop, the lock,
// resume, the budget gate and the dashboard's guards; the real end-to-end test needs real credentials.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { execFileSync, spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const SRC = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const T = fs.mkdtempSync(path.join(os.tmpdir(), 'bridge-test-')), REPO = path.join(T, 'repo'), HOME = path.join(T, 'home'), B = path.join(REPO, 'tools', 'review-bridge');
let fails = 0; const ok = (c, m) => { console.log((c ? 'pass  ' : 'FAIL  ') + m); if (!c) fails++; };

// a scratch repository holding a copy of the bridge
fs.mkdirSync(B, { recursive: true });
for (const f of ['bridge.mjs', 'dashboard.html', 'lib', 'test']) fs.cpSync(path.join(SRC, f), path.join(B, f), { recursive: true });
fs.symlinkSync(path.join(SRC, 'node_modules'), path.join(B, 'node_modules'));
fs.writeFileSync(path.join(REPO, '.gitignore'), 'node_modules/\nproject-memory/*.json\nproject-memory/*.jsonl\n');
fs.writeFileSync(path.join(REPO, 'check.mjs'), "import fs from 'node:fs'; const t = fs.existsSync('greeting.txt') ? fs.readFileSync('greeting.txt','utf8') : ''; console.log('greeting:', t.trim()); process.exit(t.startsWith('hel') ? 0 : 1);\n");
const g = (...a) => execFileSync('git', a, { cwd: REPO, encoding: 'utf8' }).trim();
g('init', '-q', '-b', 'work'); g('config', 'user.email', 'test@example.invalid'); g('config', 'user.name', 'test'); g('add', '-A'); g('commit', '-qm', 'base');

// mock OpenAI Responses API; behaviour per test via MODE
let MODE = 'normal', calls = [];
const server = http.createServer((req, res) => {
  let body = ''; req.on('data', d => body += d); req.on('end', () => {
    const j = JSON.parse(body || '{}'); calls.push({ url: req.url, auth: req.headers.authorization, body: j });
    const fixed = /hello/.test(j.input || '');
    const verdict = MODE === 'always-revise' ? rv('REVISE', [fd('Problem ' + calls.length)]) : fixed ? rv('PASS', []) : rv('REVISE', [fd('Typo in greeting')]);
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ id: 'resp_' + calls.length, object: 'response', status: 'completed', model: j.model, output: [{ type: 'message', id: 'msg_1', role: 'assistant', status: 'completed', content: [{ type: 'output_text', text: JSON.stringify(verdict), annotations: [] }] }], usage: { input_tokens: 1000, output_tokens: 500, total_tokens: 1500 } }));
  });
});
const rv = (status, findings) => ({ status, summary: status === 'PASS' ? 'Greeting is correct.' : 'Needs a fix.', findings, verification_tests: ['cat greeting.txt'], next_actions: ['a', 'b', 'c'], blocked_reason: '' });
const fd = title => ({ category: 'critical_bug', severity: 'high', title, location: 'greeting.txt', description: 'Spelled helo.', basis: 'source_analysis', corrective_instruction: 'Spell it hello.' });
await new Promise(r => server.listen(0, '127.0.0.1', r));
const port = server.address().port;

const env = (extra = {}) => ({ ...process.env, BRIDGE_HOME: HOME, BRIDGE_QUIET: '1', OPENAI_API_KEY: 'sk-test-offline-0000000000', OPENAI_MODEL: 'mock-model', OPENAI_BASE_URL: `http://127.0.0.1:${port}/v1`,
  OPENAI_INPUT_USD_PER_MTOK: '2', OPENAI_OUTPUT_USD_PER_MTOK: '8', BUDGET_APPROVED: 'true', TEST_COMMAND: 'node check.mjs', CLAUDE_BIN: path.join(B, 'test', 'fake-claude.mjs'),
  FAKE_LOG: path.join(T, 'claude.log'), AUTO_PUSH: 'false', DASHBOARD_PORT: '0', ...extra });
const run = (args, extra) => new Promise(done => { const ch = spawn(process.execPath, [path.join(B, 'bridge.mjs'), ...args], { cwd: REPO, env: env(extra) }); let out = ''; ch.stdout.on('data', d => out += d); ch.stderr.on('data', d => out += d); ch.on('close', code => done({ code, out })); });
const state = () => JSON.parse(fs.readFileSync(path.join(HOME, 'state.json'), 'utf8'));
const claudeLog = () => fs.readFileSync(path.join(T, 'claude.log'), 'utf8').trim().split('\n').map(l => JSON.parse(l));

// 1. budget gate: without approval no request is made
let r = await run(['review', '--dev', 'Add a greeting file'], { BUDGET_APPROVED: 'false' });
ok(r.code === 3 && state().phase === 'needs-human' && /approved/.test(state().blocker.why), 'no approval: the cycle stops for the owner before any OpenAI request');
ok(calls.length === 0, 'no OpenAI request was made without approval');

// 2. resume after a restart: the saved cycle continues from "reviewing" once approval is given
fs.writeFileSync(path.join(HOME, 'state.json'), JSON.stringify({ ...state(), phase: 'reviewing', blocker: undefined }));
r = await run(['review']);
ok(/resuming the saved cycle/.test(fs.readFileSync(path.join(HOME, 'logs', 'bridge.log'), 'utf8')), 'restart resumes the saved cycle');
ok(r.code === 0 && state().phase === 'idle', 'REVISE then PASS: cycle finished (' + r.out.trim().split('\n').pop() + ')');
ok(calls.length === 2, `two review requests were made (${calls.length})`);
ok(calls[0].auth === 'Bearer sk-test-offline-0000000000' && calls[0].url.endsWith('/responses'), 'requests go to the Responses API with the key from the environment');
ok(calls[0].body.text?.format?.type === 'json_schema' && calls[0].body.text.format.strict === true, 'the reviewer is asked for strict structured output');
ok(/is DATA/.test(calls[0].body.instructions) && /<<<DIFF>>>/.test(calls[0].body.input), 'repository content is framed as untrusted data');
ok(/Re-review 2/.test(calls[1].body.input) && /YOUR_PREVIOUS_REVIEW/.test(calls[1].body.input) && /DEVELOPER_REPORT/.test(calls[1].body.input), 'the re-review is incremental and carries the previous verdict');
const cl = claudeLog();
ok(cl.length === 2 && !cl[0].resume && cl[1].resume === 'fake-session-1', 'fix round resumes the same Claude session');
ok(/Typo in greeting/.test(cl[1].prompt), 'the review findings reach Claude');
ok(cl.every(c => !c.sawKey), 'Claude never receives OPENAI_API_KEY');
ok(cl[0].args.includes('--disallowedTools') && cl[0].args.includes('Bash(git push:*)'), 'Claude may not commit or push');
const porcelain = g('status', '--porcelain');
ok(/Add a greeting file/.test(g('log', '-1', '--format=%B')) && porcelain === '' && /greeting\.txt/.test(g('show', '--stat', 'HEAD')), 'the bridge committed the reviewed change, decision log included' + (porcelain ? ' (left: ' + porcelain + ')' : ''));
const usage = JSON.parse(fs.readFileSync(path.join(HOME, 'usage.json'), 'utf8')), day = Object.values(usage.days)[0];
ok(Math.abs(day.openaiUsd - 2 * (1000 * 2 + 500 * 8) / 1e6) < 1e-9 && day.inTok === 2000 && Math.abs(day.claudeUsd - 0.02) < 1e-9, `costs tracked (OpenAI $${day.openaiUsd}, Claude $${day.claudeUsd})`);
const logText = fs.readFileSync(path.join(HOME, 'logs', 'bridge.log'), 'utf8') + fs.readFileSync(path.join(REPO, 'project-memory', 'REVIEW_HISTORY.jsonl'), 'utf8');
ok(!logText.includes('sk-test-offline'), 'the key never appears in logs or history');

// 3. iteration limit: a reviewer that never passes stops after 3 rounds
MODE = 'always-revise'; calls = [];
r = await run(['review', '--dev', 'Change the greeting']);
ok(r.code === 3 && state().blocker?.kind === 'limit' && calls.length === 3, `a non-converging review stops at the limit (${calls.length} requests)`);

// 4. daily budget: a limit below the cost of one review stops before calling
fs.writeFileSync(path.join(HOME, 'state.json'), JSON.stringify({ phase: 'idle' })); calls = [];
fs.writeFileSync(path.join(REPO, 'greeting.txt'), 'hello there\n');
r = await run(['review'], { DAILY_LIMIT_USD: '0.0001' });
ok(state().blocker?.kind === 'budget' && calls.length === 0, 'the daily limit suspends reviews before a request');

// 5. lock and dashboard
fs.writeFileSync(path.join(HOME, 'state.json'), JSON.stringify({ phase: 'idle' }));
const dport = 40000 + Math.floor(Math.random() * 20000);
const d = spawn(process.execPath, [path.join(B, 'bridge.mjs'), 'daemon'], { cwd: REPO, env: env({ DASHBOARD_PORT: String(dport) }) });
await new Promise(res => setTimeout(res, 1500));
r = await run(['review']);
ok(r.code === 2 && /Another bridge is running/.test(r.out), 'a second bridge refuses to start while one runs');
const get = (p, host = `127.0.0.1:${dport}`, method = 'GET', headers = {}, body) => new Promise(res => { const q = http.request({ host: '127.0.0.1', port: dport, path: p, method, headers: { Host: host, ...headers } }, s => { let t = ''; s.on('data', x => t += x); s.on('end', () => res({ code: s.statusCode, t })); }); if (body) q.end(body); else q.end(); });
let p = await get('/');
const token = (p.t.match(/TOKEN='([0-9a-f]+)'/) || [])[1];
ok(p.code === 200 && token && token.length === 48, 'the dashboard serves its page on 127.0.0.1');
ok((await get('/', 'evil.example:80')).code === 403, 'a foreign Host header is refused (DNS rebinding)');
ok((await get('/api/start', undefined, 'POST')).code === 403, 'an action without the token is refused');
const st = JSON.parse((await get('/api/state')).t);
ok(st.config.keySet === true && !JSON.stringify(st).includes('sk-test-offline'), 'the dashboard reports that a key is set without exposing it');
p = await get('/api/limits', undefined, 'POST', { 'X-Bridge-Token': token, 'Content-Type': 'application/json' }, JSON.stringify({ daily: 5 }));
ok(p.code === 200 && JSON.parse(fs.readFileSync(path.join(HOME, 'limits.json'), 'utf8')).daily === 5, 'the owner can change limits with the token');
p = await get('/api/limits', undefined, 'POST', { 'X-Bridge-Token': token }, JSON.stringify({ daily: -1 }));
ok(p.code === 400, 'an invalid limit is rejected');
d.kill('SIGTERM'); await new Promise(res => d.on('close', res));
ok(!fs.existsSync(path.join(HOME, 'bridge.lock')), 'the lock is released on shutdown');

server.close(); fs.rmSync(T, { recursive: true, force: true });
console.log(fails ? `${fails} check(s) failed` : 'all offline checks passed (plumbing only: no real model was called)');
process.exit(fails ? 1 : 0);
