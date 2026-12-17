#!/usr/bin/env node
// Stand-in for the Claude Code CLI in the offline test only. It edits greeting.txt the way a developer would.
import fs from 'node:fs';
let prompt = ''; for await (const d of process.stdin) prompt += d;
const args = process.argv.slice(2), resume = args.includes('--resume') ? args[args.indexOf('--resume') + 1] : null;
fs.appendFileSync(process.env.FAKE_LOG, JSON.stringify({ args, resume, prompt, sawKey: !!process.env.OPENAI_API_KEY }) + '\n');
if (/reviewer returned/.test(prompt)) fs.writeFileSync('greeting.txt', 'hello ' + Date.now() + '\n');
else fs.writeFileSync('greeting.txt', 'helo\n');
console.log(JSON.stringify({ type: 'result', subtype: 'success', is_error: false, result: 'Edited greeting.txt and ran the test.', session_id: resume || 'fake-session-1', total_cost_usd: 0.01 }));
