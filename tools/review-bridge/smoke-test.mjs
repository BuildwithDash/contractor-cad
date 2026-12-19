// Smoke test for contractor-cad.html in headless Chromium (Playwright). Exit code 0 means every check passed.
// Not a full regression suite: it proves the page loads without errors and that core model operations still work.
// Set CDN_MODULES=/path/to/node_modules to serve three.js from disk when the CDN is unreachable.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { REPO } from './lib/util.mjs';

const req = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = req('playwright')); } catch { try { ({ chromium } = req(req.resolve('playwright', { paths: [process.cwd(), '/usr/lib/node_modules', '/usr/local/lib/node_modules', '/opt/node22/lib/node_modules'] }))); } catch {} }
if (!chromium) { console.log('FAIL: Playwright is not installed. Run: (cd tools/review-bridge && npm install playwright && npx playwright install chromium)'); process.exit(1); }

const results = []; const check = (ok, name, info = '') => { results.push(ok); console.log(`${ok ? 'pass' : 'FAIL'}  ${name}${info ? ' — ' + info : ''}`); };
const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
try {
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 800 } })).newPage();
  const errors = []; page.on('pageerror', e => errors.push(e.message)); page.on('console', m => m.type() === 'error' && errors.push(m.text()));
  if (process.env.CDN_MODULES) await page.route('**/cdn.jsdelivr.net/**', r => {
    const m = r.request().url().split('?')[0].match(/npm\/((?:@[^/]+\/)?[^@/]+)@[^/]+\/(.*)$/), f = m && path.join(process.env.CDN_MODULES, m[1], m[2]);
    if (!f || !fs.existsSync(f)) return r.fulfill({ status: 404, body: '' });
    r.fulfill({ body: fs.readFileSync(f), contentType: f.endsWith('.wasm') ? 'application/wasm' : 'text/javascript', headers: { 'Access-Control-Allow-Origin': '*' } });
  });
  await page.route('**/fonts.googleapis.com/**', r => r.fulfill({ body: '', contentType: 'text/css' }));
  await page.goto(pathToFileURL(path.join(REPO, 'contractor-cad.html')).href);
  await page.waitForFunction(() => window.__cad, null, { timeout: 30000 }).catch(() => {});
  const r = await page.evaluate(() => {
    const c = window.__cad; if (!c) return { hook: false };
    const out = { hook: true, walls: c.S.walls.length, rooms: c.S.rooms.length };
    const j = c.toJSON(); c.fromJSON(JSON.parse(JSON.stringify(j))); out.roundTrip = JSON.stringify(c.toJSON()) === JSON.stringify(j);
    out.parse = [c.parseLen("12' 6 1/2\""), c.parseLen('3\'-0 1/16"')]; out.fmt = c.fmt(12.5);
    const rc = c.rcalc(); out.roofArea = rc && (rc.area ?? rc.total ?? null);
    return out;
  });
  check(r.hook, 'page loads and exposes the test hook');
  if (r.hook) {
    check(r.walls > 0, 'sample or saved project has walls', `${r.walls} walls, ${r.rooms} rooms`);
    check(r.roundTrip, 'project JSON round trip is lossless');
    check(Math.abs(r.parse[0] - 12.541667) < 1e-4 && Math.abs(r.parse[1] - (3 + 1 / 192)) < 1e-6, 'imperial parsing to 1/16"', JSON.stringify(r.parse));
    check(typeof r.fmt === 'string' && r.fmt.includes("12'"), 'length formatting', r.fmt);
  }
  check(errors.length === 0, 'no page or console errors', errors.slice(0, 5).join(' | '));
} finally { await browser.close(); }
const failed = results.filter(x => !x).length;
console.log(failed ? `${failed} of ${results.length} checks failed` : `all ${results.length} checks passed`);
process.exit(failed ? 1 : 0);
