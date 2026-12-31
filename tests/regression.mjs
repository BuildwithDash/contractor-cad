// Regression tests for contractor-cad.html, run in headless Chromium through the page's window.__cad test hook.
// Run: node tests/regression.mjs   (exit code 0 means every check passed)
// Environment: CHROMIUM_PATH to use a particular browser; CDN_MODULES=/path/to/node_modules to serve three.js from disk
// when the CDN is unreachable (npm install three@0.128.0 there).
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL, fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const req = createRequire(import.meta.url);
let chromium;
for (const p of [path.join(ROOT, 'tools/review-bridge'), process.cwd(), '/usr/lib/node_modules', '/usr/local/lib/node_modules', '/opt/node22/lib/node_modules']) {
  try { ({ chromium } = req(req.resolve('playwright', { paths: [p] }))); break; } catch {}
}
if (!chromium) { console.log('FAIL: Playwright is not installed. Run: (cd tools/review-bridge && npm install && npx playwright install chromium)'); process.exit(1); }

const results = [];
const check = (ok, name, info = '') => { results.push(!!ok); console.log(`${ok ? 'pass' : 'FAIL'}  ${name}${info ? ' — ' + info : ''}`); };
const near = (a, b, tol = 1 / 192) => Math.abs(a - b) <= tol; // 1/16 in in feet

const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
const page = await (await browser.newContext({ viewport: { width: 1280, height: 800 } })).newPage();
const errors = [];
page.on('pageerror', e => errors.push(e.message));
page.on('console', m => m.type() === 'error' && errors.push(m.text()));
if (process.env.CDN_MODULES) await page.route('**/cdn.jsdelivr.net/**', r => {
  const m = r.request().url().split('?')[0].match(/npm\/((?:@[^/]+\/)?[^@/]+)@[^/]+\/(.*)$/), f = m && path.join(process.env.CDN_MODULES, m[1], m[2]);
  if (!f || !fs.existsSync(f)) return r.fulfill({ status: 404, body: '' });
  r.fulfill({ body: fs.readFileSync(f), contentType: f.endsWith('.wasm') ? 'application/wasm' : 'text/javascript', headers: { 'Access-Control-Allow-Origin': '*' } });
});
await page.route('**/fonts.googleapis.com/**', r => r.fulfill({ body: '', contentType: 'text/css' }));
await page.goto(pathToFileURL(path.join(ROOT, 'contractor-cad.html')).href);
await page.waitForFunction(() => window.__cad, null, { timeout: 30000 });

// a fresh 30 x 20 ft sample house before each group of checks
const sample = () => page.evaluate(() => { document.getElementById('sample').click(); });

// ---- associative dimensions and rooms ----
await sample();
let r = await page.evaluate(() => {
  const c = window.__cad, S = c.S, L = S.levels[0];
  // dimensions: corner to corner along the south wall, and a point along the wall to the far corner
  L.dl.length = 0;
  L.dl.push({ a: [0, 0], b: [30, 0], off: 2 }, { a: [10, 0], b: [30, 20], off: 2 }, { a: [5, 5], b: [8, 5], off: 1 });
  c.rebuild();
  // move the east wall 2'-3 1/16" east, as a drag does: the wall and the ends of the walls that meet it
  const dx = 2 + 3 / 12 + 1 / 192, E = S.walls.find(w => w.a[0] === 30 && w.b[0] === 30);
  S.walls.forEach(w => ['a', 'b'].forEach(k => { if (w[k][0] === 30) w[k][0] += dx; }));
  c.rebuild();
  const bed = S.rooms.find(m => m.name === 'Bedroom'), liv = S.rooms.find(m => m.name === 'Living');
  return { dx, d0: L.dl[0], d1: L.dl[1], d2: L.dl[2], bedX: Math.max(...bed.pts.map(p => p[0])), livX: Math.max(...liv.pts.map(p => p[0])), E: !!E };
});
check(near(r.d0.b[0], 30 + r.dx) && near(r.d0.a[0], 0), 'a dimension between wall corners follows a moved wall', `now ${(r.d0.b[0] - r.d0.a[0]).toFixed(4)} ft`);
check(near(r.d1.a[0], 10) && near(r.d1.b[0], 30 + r.dx), 'a point along a stretched wall keeps its distance from the fixed end; the far corner follows');
check(near(r.d2.a[0], 5) && near(r.d2.b[0], 8), 'a dimension not touching any wall stays where it was');
check(near(r.bedX, 30 + r.dx) && near(r.livX, 18), 'room corners at the moved corners follow; other rooms are untouched', `bedroom east edge ${r.bedX.toFixed(4)}`);

r = await page.evaluate(() => {
  const c = window.__cad, S = c.S, L = S.levels[0];
  // translate the whole south wall 1 ft south together with its corners: a point along it keeps its fraction
  L.dl.length = 0; L.dl.push({ a: [15, 0], b: [15, 20], off: 2 }); c.rebuild();
  S.walls.forEach(w => ['a', 'b'].forEach(k => { if (w[k][1] === 0) w[k][1] -= 1; }));
  c.rebuild();
  const j = c.toJSON(); c.fromJSON(JSON.parse(JSON.stringify(j)));
  return { a: L.dl[0].a, after: c.S.levels[0].dl[0].a };
});
check(near(r.a[1], -1), 'a point along a wall moves with the wall when the whole wall moves');
check(near(r.after[0], r.a[0]) && near(r.after[1], r.a[1]), 'followed dimensions save and reopen unchanged');

r = await page.evaluate(() => {
  const c = window.__cad, S = c.S, L = S.levels[0];
  // a corner shared by two walls where only one of them moves away: the dimension stays put (the walls disagree)
  document.getElementById('sample').click();
  L.dl.length = 0; S.levels[0].dl.push({ a: [0, 0], b: [0, 20], off: 2 }); c.rebuild();
  const w = S.walls.find(q => q.a[0] === 0 && q.a[1] === 0 && q.b[0] === 30); w.a[0] = 1; c.rebuild();
  return S.levels[0].dl[0].a;
});
check(near(r[0], 0) && near(r[1], 0), 'a point stays when the walls that met there move apart');

// ---- T-junctions ----
r = await page.evaluate(() => {
  const c = window.__cad, S = c.S;
  document.getElementById('sample').click();
  // move only the south wall 1'-0 1/2" south, with the corner ends of the walls that meet it end to end (as a drag does)
  const d = 1 + .5 / 12, south = S.walls.find(w => w.a[1] === 0 && w.b[1] === 0);
  const part = S.walls.find(w => w.a[0] === 18 && w.b[0] === 18), door = part.o[0], doorZ = part.a[1] + door.x;
  south.a[1] -= d; south.b[1] -= d;
  S.walls.forEach(w => { if (w !== south && w !== part) ['a', 'b'].forEach(k => { if (w[k][1] === 0 && (w[k][0] === 0 || w[k][0] === 30)) w[k][1] -= d; }); });
  c.rebuild();
  const liv = S.rooms.find(m => m.name === 'Living');
  return { a: part.a, b: part.b, doorZ, doorNow: part.a[1] + part.o[0].x, livMinZ: Math.min(...liv.pts.map(p => p[1])), d };
});
check(near(r.a[0], 18) && near(r.a[1], -r.d) && near(r.b[1], 20), 'a wall meeting a moved wall at a T stretches to stay attached', `partition now from z=${r.a[1].toFixed(4)}`);
check(near(r.doorNow, r.doorZ), 'its door stays where it was in the building', `door center z ${r.doorNow.toFixed(4)}`);
check(near(r.livMinZ, -r.d), 'rooms follow the moved wall and the T corner');

r = await page.evaluate(() => {
  const c = window.__cad, S = c.S;
  document.getElementById('sample').click();
  // sliding the south wall along its own length leaves the T wall where it is
  const south = S.walls.find(w => w.a[1] === 0 && w.b[1] === 0), part = S.walls.find(w => w.a[0] === 18 && w.b[0] === 18);
  south.a[0] += 2; south.b[0] += 2; c.rebuild();
  return part.a;
});
check(near(r[0], 18) && near(r[1], 0), 'sliding a wall along its length does not move a T wall that still meets it');

// ---- wall joins ----
r = await page.evaluate(() => {
  const c = window.__cad, S = c.S;
  document.getElementById('sample').click();
  const south = S.walls.find(w => w.a[1] === 0 && w.b[1] === 0 && w.a[0] === 0), part = S.walls.find(w => w.a[0] === 18 && w.b[0] === 18);
  const t = c.wallT(south), E = c.wallEnds(south), P = c.wallEnds(part), pt = c.wallT(part);
  // a straight run split in two: the pieces meet flush
  S.walls.push({ ...south, a: [30, 0], b: [40, 0], o: [] }); const E2 = c.wallEnds(S.walls[S.walls.length - 1]);
  S.walls.pop();
  // a 2x4 wall meeting a 2x6 wall at a corner: faces meet the matching faces of the other wall
  const thin = { ...S.walls.find(w => w.a[0] === 30 && w.a[1] === 0), t: 4.5 / 12 };
  return { t, E, P, pt, len: 30, E2 };
});
// sample walls run clockwise in plan (x right, z down), so the local +z face of the south wall is the inside (z > 0)
check(near(r.E.a[0], -r.t / 2) && near(r.E.a[1], r.t / 2), 'an L corner is mitred: the outer face runs to the outside corner, the inner face stops at the inside corner', `start faces at ${(r.E.a[0] * 12).toFixed(3)}" and ${(r.E.a[1] * 12).toFixed(3)}"`);
check(near(r.E.b[0], 30 + r.t / 2) && near(r.E.b[1], 30 - r.t / 2), 'the other end of the wall is mitred the same way');
check(near(r.P.a[0], r.t / 2) && near(r.P.a[1], r.t / 2) && near(r.P.b[0], 20 - r.t / 2), 'a wall ending at a T stops at the near face of the wall it meets', `partition starts ${(r.P.a[0] * 12).toFixed(3)}" from the centerline`);

r = await page.evaluate(() => {
  const c = window.__cad, S = c.S;
  // straight continuation: split the south wall at x = 12 into two pieces
  document.getElementById('sample').click();
  const south = S.walls.find(w => w.a[1] === 0 && w.b[1] === 0 && w.a[0] === 0);
  const B = { ...south, a: [12, 0], b: [30, 0], o: [] }; south.b = [12, 0]; south.o = []; S.walls.push(B); c.rebuild();
  const t = c.wallT(south);
  // different thickness at a corner: make the east wall 4 1/2 in thick
  const east = S.walls.find(w => w.a[0] === 30 && w.a[1] === 0 && w.b[0] === 30); east.t = 4.5 / 12; c.rebuild();
  return { e1: c.wallEnds(south).b, e2: c.wallEnds(B).a, cb: c.wallEnds(B).b, t, te: c.wallT(east) };
});
check(near(r.e1[0], 12) && near(r.e1[1], 12) && near(r.e2[0], 0) && near(r.e2[1], 0), 'walls continuing in a straight line meet flush, without overlapping');
// wall ends are measured from each wall's own start: the second piece starts at x = 12, so its far end is at 18
check(near(r.cb[0], 18 + r.te / 2) && near(r.cb[1], 18 - r.te / 2), 'walls of different thickness meet face to face at a corner', `outer face runs ${((r.cb[0] - 18) * 12).toFixed(3)}" past the corner, inner stops ${((18 - r.cb[1]) * 12).toFixed(3)}" short (east wall ${(r.te * 12).toFixed(3)}" thick)`);

// ---- real roof openings ----
r = await page.evaluate(() => {
  const c = window.__cad, S = c.S;
  document.getElementById('sample').click();
  // 30 x 20 ft gable, ridge along x at z = 10; a 2 x 4 ft skylight on the north slope and a chimney on the south slope
  S.roof.items = [{ kind: 'sky', x: 10, z: 5, w: 2, l: 4 }, { kind: 'chim', x: 22, z: 15, w: 2, d: 2, top: null, mat: 'brick' }];
  c.rebuild();
  const ray = new THREE.Raycaster(), hitsRoof = (x, z) => { ray.set(new THREE.Vector3(x, 60, z), new THREE.Vector3(0, -1, 0)); return ray.intersectObjects(c.root.children, true).some(h => h.object.userData.roof); };
  const s0 = c.rs()[0];
  return { sky: hitsRoof(10, 5), skyEdge: hitsRoof(10, 5 + 2.2), beside: hitsRoof(13, 5), chim: hitsRoof(22, 15), holes: c.roofHoles(s0, s0.e1, s0.vr).length + c.roofHoles(s0, s0.e2, s0.vr).length };
});
check(!r.sky && !r.chim && r.holes === 2, 'the roof is cut open under a skylight and around a chimney', `${r.holes} openings`);
check(r.skyEdge && r.beside, 'the roof is still there next to the openings');
r = await page.evaluate(() => { const c = window.__cad; const a = JSON.stringify(c.toJSON()); c.fromJSON(JSON.parse(a)); return a === JSON.stringify(c.toJSON()); });
check(r, 'a project with skylights and a chimney saves and reopens identically');

// ---- finish floors around openings ----
r = await page.evaluate(() => {
  const c = window.__cad, S = c.S;
  document.getElementById('sample').click();
  document.getElementById('lvadd').click(); // second level, made the active one
  const L = S.levels[S.lv];
  if (!L.walls.length) S.levels[0].walls.forEach(w => L.walls.push({ ...w, a: w.a.slice(), b: w.b.slice(), o: [] }));
  L.rooms = [{ name: 'Upper', floor: 'hardwood', pts: [[0, 0], [30, 0], [30, 20], [0, 20]] }];
  L.holes = [{ pts: [[5, 5], [9, 5], [9, 9], [5, 9]] }];
  c.rebuild();
  const ray = new THREE.Raycaster(), floorAt = (x, z) => { ray.set(new THREE.Vector3(x, 80, z), new THREE.Vector3(0, -1, 0)); return ray.intersectObjects(c.root.children, true).some(h => h.object.userData.ri !== undefined); };
  const ceil = +(document.getElementById('to').textContent.match(/Ceiling drywall, ½ in \(\d+ sheets; (\d+) sq ft/) || [])[1], rooms0 = S.levels[0].rooms.reduce((a, q) => a + Math.abs(c.parea(c.rnet(q))), 0);
  const T = document.getElementById('to').textContent, m = (T.match(/Upper: (\d+) sq ft net hardwood \(less (\d+) sq ft open to below\)/) || []).slice(1).map(Number);
  return { lv: S.lv, hole: floorAt(7, 7), beside: floorAt(12, 7), m, net: Math.round(Math.abs(c.parea(c.rnet(L.rooms[0]))) - 16), ceil, ceilExp: Math.round(rooms0 - 16 + Math.abs(c.parea(c.rnet(L.rooms[0])))) };
});
check(r.lv > 0 && !r.hole && r.beside && r.m[1] === 16 && r.m[0] === r.net && Math.abs(r.ceil - r.ceilExp) <= 1, 'an upper room\'s finish floor is cut where the floor is open to below; its flooring and the ceiling below are counted less the opening', JSON.stringify([r.m, r.ceil, r.ceilExp]));
r = await page.evaluate(() => {
  const c = window.__cad, S = c.S, sq = (a, b) => [[a, a], [b, a], [b, b], [a, b]], L6 = [[0, 0], [10, 0], [10, 4], [4, 4], [4, 10], [0, 10]];
  const unit = [c.polyAnd(sq(0, 10), sq(5, 15)), c.polyAnd(L6, sq(2, 8)), c.polyAnd(L6.slice().reverse(), sq(2, 8)), c.polyAnd(sq(2, 8), L6), c.polyAnd(sq(0, 1), sq(5, 6))];
  // an opening across the line between two upper rooms is split between them
  const L = S.levels[S.lv]; L.rooms = [{ name: 'West', floor: 'hardwood', pts: [[0, 0], [15, 0], [15, 20], [0, 20]] }, { name: 'East', floor: 'hardwood', pts: [[15, 0], [30, 0], [30, 20], [15, 20]] }];
  L.holes = [{ pts: [[13, 5], [17, 5], [17, 9], [13, 9]] }]; c.rebuild();
  const T = document.getElementById('to').textContent, less = ['West', 'East'].map(n => +(T.match(new RegExp(n + ': \\d+ sq ft net hardwood \\(less (\\d+) sq ft open to below\\)')) || [])[1]);
  const ray = new THREE.Raycaster(), floorAt = (x, z) => { ray.set(new THREE.Vector3(x, 80, z), new THREE.Vector3(0, -1, 0)); return ray.intersectObjects(c.root.children, true).some(h => h.object.userData.ri !== undefined); };
  // the 3D floor of each room: its top face area and which way it faces
  const faces = []; c.root.traverse(o => { if (o.isMesh && o.userData.ri !== undefined && !o.geometry.index) { const p = o.geometry.attributes.position.array, n = o.geometry.attributes.normal.array; let a = 0;
    for (let k = 0; k < p.length; k += 9) a += Math.abs((p[k + 3] - p[k]) * (p[k + 8] - p[k + 2]) - (p[k + 6] - p[k]) * (p[k + 5] - p[k + 2])) / 2; faces.push({ a, up: n.every((v, k) => k % 3 !== 1 || v > .99) }); } });
  return { unit, less, cut: L.rooms.map(m => c.floorCut(m, S.lv)), holeW: floorAt(14, 7), holeE: floorAt(16, 7), beside: floorAt(12, 7) && floorAt(18, 7), faces, want: L.rooms.map(m => Math.abs(c.parea(c.rnet(m))) - 8) };
});
check([25, 20, 20, 20, 0].every((v, k) => Math.abs(r.unit[k] - v) < 1e-9) && r.cut.every(v => Math.abs(v - 8) < 1e-9) && r.less.every(v => v === 8) && !r.holeW && !r.holeE && r.beside && r.faces.length === 2 && r.faces.every((f, k) => f.up && Math.abs(f.a - r.want[k]) < 1e-2), 'an opening that crosses rooms is cut out of each room\'s 3D floor and deducted from each by the part inside it (overlap areas of concave polygons by hand)', JSON.stringify(r));

// ---- stair handrails and guards ----
r = await page.evaluate(() => {
  const c = window.__cad, S = c.S;
  document.getElementById('sample').click();
  document.getElementById('lvadd').click();
  S.lv = 0;
  const st = { x: 5, z: 10, dir: 0, w: 3, tread: 10, maxr: 7.75, rl: 'rail', rr: 'guard', rht: 36 };
  S.levels[0].stairs = [st]; c.rebuild();
  const G = c.stairGeo(0, st), meshes = [];
  c.root.traverse(o => { if (o.isMesh && o.userData.rail) meshes.push(o); });
  const rail = meshes.find(o => o.userData.rail === 'handrail'), bal = meshes.filter(o => o.userData.rail === 'baluster');
  const u1 = (G.n - 1) * G.t, nose = u => G.rh + u * G.rh / G.t, expect = (nose(0) + nose(u1)) / 2 + 3;
  // clear gaps between balusters along the slope, measured horizontally between neighbours on the same tread line
  const xs = bal.map(o => (o.position.x - st.x) * G.d[0] + (o.position.z - st.z) * G.d[1]).sort((a, b) => a - b), gaps = xs.slice(1).map((x, i) => (x - xs[i]) * 12 - 1.5);
  const j = JSON.stringify(c.toJSON()); c.fromJSON(JSON.parse(j));
  const back = c.S.levels[0].stairs[0];
  return { n: G.n, railY: rail && rail.position.y, expect, balusters: bal.length, maxGap: Math.max(...gaps), back: { rl: back.rl, rr: back.rr, rht: back.rht }, same: j === JSON.stringify(c.toJSON()) };
});
check(r.n > 2 && Math.abs(r.railY - r.expect) < 1e-6, 'the handrail runs 36" plumb above the nosing line', `${r.n} risers`);
check(r.balusters > 0 && r.maxGap < 4, 'guard balusters leave less than 4" clear', `${r.balusters} balusters, widest gap ${r.maxGap.toFixed(2)}"`);
check(r.back.rl === 'rail' && r.back.rr === 'guard' && r.back.rht === 36 && r.same, 'handrail and guard settings save and reopen unchanged');

// ---- L-shaped stairs with a landing ----
r = await page.evaluate(() => {
  const c = window.__cad, S = c.S;
  document.getElementById('sample').click();
  document.getElementById('lvadd').click();
  S.lv = 0;
  const base = { x: 5, z: 10, dir: 0, w: 3, tread: 10, maxr: 7.75 };
  const straight = { ...base }, L = { ...base, turn: 'r', at: 7, rr: 'guard' };
  S.levels[0].stairs = [straight]; c.rebuild();
  const Gs = c.stairGeo(0, straight), footS = JSON.stringify(Gs.foot);
  S.levels[0].stairs = [L]; c.rebuild();
  const G = c.stairGeo(0, L);
  const area = P => Math.abs(P.reduce((a, p, i) => { const q = P[(i + 1) % P.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0) / 2);
  const f1 = (G.k1 - 1) * G.t, f2 = (G.n - 1 - G.k1) * G.t, expectArea = (f1 + L.w) * L.w + f2 * L.w;
  // highest tread top in each flight, and the landing top
  const steps = []; c.root.traverse(o => { if (o.isMesh && o.geometry && o.geometry.type === 'BoxGeometry' && !o.userData.rail) { const p = o.position, xs = G.foot.map(q => q[0]), zs = G.foot.map(q => q[1]); if (p.x > Math.min(...xs) && p.x < Math.max(...xs) && p.z > Math.min(...zs) && p.z < Math.max(...zs) && p.y * 2 < G.rise) steps.push(p.y * 2); } });
  const tops = steps.filter(y => y > 0.02).map(y => +y.toFixed(6)), top = Math.max(...tops);
  // the second flight runs to the walker's right: its last tread lies on the +ac side of the first flight
  const last = G.flights[1].P(G.flights[1].m * G.t - G.t / 2, 0), side = (last[0] - L.x) * G.ac[0] + (last[1] - L.z) * G.ac[1];
  const j = JSON.stringify(c.toJSON()); c.fromJSON(JSON.parse(j));
  const back = c.S.levels[0].stairs[0];
  return { nS: Gs.n, n: G.n, footS, footStraight: JSON.stringify(c.stairGeo(0, { ...base }).foot), treads: G.treads, k1: G.k1, landH: G.landH, rh: G.rh, area: area(G.foot), expectArea,
    top, expectTop: (G.n - 1) * G.rh, side, back: { turn: back.turn, at: back.at }, same: j === JSON.stringify(c.toJSON()), guards: c.root.children.length };
});
check(r.n === r.nS && r.treads === r.n - 2 && r.footS === r.footStraight, 'an L stair keeps the riser count; straight stairs are unchanged', `${r.n} risers, ${r.treads} treads`);
check(r.k1 === 7 && Math.abs(r.landH - 7 * r.rh) < 1e-9, 'the landing sits at the height of the risers below it', `landing ${(r.landH * 12).toFixed(3)}"`);
check(Math.abs(r.area - r.expectArea) < 1e-9, 'the stairwell footprint covers both flights and the landing', `${r.area.toFixed(3)} sq ft`);
check(Math.abs(r.top - r.expectTop) < 1e-6 && r.side > 3, 'the top tread is one riser below the floor above, on the turned side', `top ${(r.top * 12).toFixed(3)}"`);
check(r.back.turn === 'r' && r.back.at === 7 && r.same, 'L stair settings save and reopen unchanged');

// ---- U stairs ----
r = await page.evaluate(() => {
  const c = window.__cad, S = c.S;
  document.getElementById('sample').click();
  document.getElementById('lvadd').click();
  S.lv = 0;
  const U = { x: 5, z: 4, dir: 0, w: 3, tread: 10, maxr: 7.75, turn: 'ul' };
  S.levels[0].stairs = [U]; c.rebuild();
  const G = c.stairGeo(0, U), area = P => Math.abs(P.reduce((a, p, i) => { const q = P[(i + 1) % P.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0) / 2);
  const f1 = (G.k1 - 1) * G.t, f2 = (G.n - 1 - G.k1) * G.t;
  // stairwell: the first lane to the far side of the landing, plus the second lane as far back as its flight runs
  const expectArea = (f1 + U.w) * U.w + (U.w + f2) * U.w;
  const F2 = G.flights[1], dot = G.d[0] * F2.d[0] + G.d[1] * F2.d[1];
  // the second flight's last tread: beside the first flight (one stair width over, to the left), back toward the start
  const last = F2.P(F2.m * G.t - G.t / 2, 0), side = (last[0] - U.x) * G.ac[0] + (last[1] - U.z) * G.ac[1], along = (last[0] - U.x) * G.d[0] + (last[1] - U.z) * G.d[1];
  const L = G.land, lw = Math.hypot(L[2][0] - L[1][0], L[2][1] - L[1][1]), ld = Math.hypot(L[1][0] - L[0][0], L[1][1] - L[0][1]);
  const take = document.getElementById('to').textContent.includes('landing (U stair)');
  const j = JSON.stringify(c.toJSON()); c.fromJSON(JSON.parse(j)); const back = c.S.levels[0].stairs[0];
  return { n: G.n, treads: G.treads, area: area(G.foot), expectArea, dot, side, along, alongExp: f1 - f2 + G.t / 2, lw, ld, take, back: back.turn, same: j === JSON.stringify(c.toJSON()), landH: G.landH, k1: G.k1, rh: G.rh };
});
check(r.treads === r.n - 2 && Math.abs(r.dot + 1) < 1e-9 && Math.abs(r.side + 3) < 1e-9 && Math.abs(r.along - r.alongExp) < 1e-9, 'a U stair turns back: the second flight runs the other way beside the first', `${r.n} risers, second flight ${r.side} ft to the side`);
check(Math.abs(r.lw - 6) < 1e-9 && Math.abs(r.ld - 3) < 1e-9 && Math.abs(r.landH - r.k1 * r.rh) < 1e-9 && Math.abs(r.area - r.expectArea) < 1e-9, 'the U landing is as wide as both flights and the stairwell covers them', `landing ${r.lw} × ${r.ld} ft, well ${r.area.toFixed(3)} sq ft`);
check(r.take && r.back === 'ul' && r.same, 'U stairs appear in the takeoff and save and reopen unchanged');

// ---- guards around stairwells and floor openings ----
r = await page.evaluate(() => {
  const c = window.__cad, S = c.S;
  document.getElementById('sample').click();
  document.getElementById('lvadd').click();
  const up = S.levels[1];
  S.levels[0].walls.forEach(w => up.walls.push({ ...w, a: w.a.slice(), b: w.b.slice(), o: [] }));
  up.holes = [{ pts: [[20, 5], [24, 5], [24, 9], [20, 9]] }];
  const st = { x: 8, z: 4, dir: 0, w: 3, tread: 10, maxr: 7.75 };
  S.levels[0].stairs = [st];
  const count = () => { const n = {}; c.root.traverse(o => { if (o.userData.rail && o.userData.rail.startsWith('well')) n[o.userData.rail] = (n[o.userData.rail] || 0) + 1; }); return n; };
  c.rebuild(); const off = count();
  up.gd = true; c.rebuild(); const on = count();
  const G = c.stairGeo(0, st), rails = []; c.root.traverse(o => { if (o.userData.rail === 'wellrail') rails.push(o); });
  // the arrival edge is at u = run: no guard rail centre should lie across it
  const arrival = rails.filter(o => { const p = o.position, u = (p.x - st.x) * G.d[0] + (p.z - st.z) * G.d[1], v = (p.x - st.x) * G.ac[0] + (p.z - st.z) * G.ac[1]; return Math.abs(u - G.run) < .3 && Math.abs(v) < st.w / 2; }).length;
  const bal = []; c.root.traverse(o => { if (o.userData.rail === 'wellbaluster') bal.push(o); });
  const railTop = Math.max(...rails.map(o => o.position.y + 1.25 / 12)); // group-local heights
  // the takeoff prices the same edges: the hole's 4 × 4 ft perimeter plus the stairwell's two long sides and its start end
  const gT = (document.getElementById('to').textContent.match(/Guards at floor openings, 36 in \(([^)]+)\)/) || [])[1], gWant = 16 + 2 * G.run + st.w;
  // posts: the hole's 4 corners shared; the stairwell's 3 guarded edges meet at 2 corners and end at the arrival edge's 2 corners
  const posts = []; c.root.traverse(o => { if (o.userData.rail === 'wellpost') posts.push([o.position.x, o.position.z]); });
  const holeCorner = posts.some(p => Math.abs(p[0] - (24 + 1.75 / 12)) < 1e-6 && Math.abs(p[1] - (9 + 1.75 / 12)) < 1e-6);
  const j = JSON.stringify(c.toJSON()); c.fromJSON(JSON.parse(j));
  return { off: Object.keys(off).length, rails: on.wellrail || 0, posts: on.wellpost || 0, holeCorner, arrival, railTop, back: c.S.levels[1].gd === true, base: c.S.levels[0].gd, same: j === JSON.stringify(c.toJSON()), gT, gWant: c.fmt(gWant) };
});
// hole: 4 edges; straight stairwell: 4 edges less the arrival edge = 3 (an edge on a wall would also be skipped)
check(r.off === 0 && r.rails === 7 && r.arrival === 0 && r.posts === 8 && r.holeCorner, 'guards go around a floor opening and a stairwell, leaving the stair\'s arrival edge open, with one post at each corner', `${r.rails} guard runs, ${r.posts} posts`);
check(r.gT && r.gT === r.gWant, 'opening guards are in the takeoff by length', `${r.gT} (hand ${r.gWant})`);
check(Math.abs(r.railTop - 3) < 1e-6, 'opening guards are 36" high', `${(r.railTop * 12).toFixed(3)}"`);
check(r.back && r.base === undefined && r.same, 'the guard setting saves and reopens unchanged');

// ---- shed roofs ----
r = await page.evaluate(() => {
  const c = window.__cad, S = c.S, out = {};
  document.getElementById('sample').click();
  S.roof.type = 'shed'; S.roof.sec = {}; c.rebuild();
  let s = c.rs()[0], q = c.rcalc();
  const hw = Math.max(...S.walls.map(w => w.h)), T = s.T, run = s.w2 - s.w1, p = s.p1;
  const area = P => Math.abs(P.reduce((a, pt, i) => { const n = P[(i + 1) % P.length]; return a + pt[0] * n[1] - n[0] * pt[1]; }, 0) / 2);
  out.a = { shed: s.shed, along: s.along, p, pitch: S.pitch, rise: s.H2 - s.H1, expRise: run * p, run, top: c.secH(s, 15, 10), expTop: s.ye1 + (10 - s.e1) * p,
    ridge: q.ridge, eave: q.eave, high: q.high, len: s.u1 - s.u0, area: q.area, expArea: (s.u1 - s.u0) * (s.e2 - s.e1) * Math.hypot(1, p),
    gable: q.gable, expGable: 2 * run * ((s.H1 - hw) + (s.H2 - hw)) / 2, T };
  // walls of two heights and no pitch of its own: the pitch sets the rafters on both walls
  const south = S.walls.find(w => w.a[1] === 20 && w.b[1] === 20); south.h = hw + 4; c.rebuild(); s = c.rs()[0];
  out.b = { p: s.p1, exp: 4 / (s.w2 - s.w1), H2: s.H2, want: hw + 4 };
  // set the north side high and save
  S.roof.sec[0] = { high: 1 }; c.rebuild(); s = c.rs()[0]; out.c = { shed: s.shed, top: c.secH(s, 15, s.e1 + 1e-6) > c.secH(s, 15, s.e2 - 1e-6) };
  const j = JSON.stringify(c.toJSON()); c.fromJSON(JSON.parse(j)); out.c.same = j === JSON.stringify(c.toJSON()); out.c.back = c.S.roof.type === 'shed' && c.S.roof.sec[0] && c.S.roof.sec[0].high === 1;
  return out;
});
check(r.a.shed === 2 && near(r.a.rise, r.a.expRise) && near(r.a.top, r.a.expTop) && Math.abs(r.a.p * 12 - r.a.pitch) < 1e-9, 'a shed roof is one plane at the set pitch, rising across the short side', `${r.a.pitch}/12 over ${(r.a.run).toFixed(3)} ft rises ${(r.a.rise * 12).toFixed(3)}"`);
check(r.a.ridge === 0 && near(r.a.eave, r.a.len, .05) && near(r.a.high, r.a.len, .05) && Math.abs(r.a.area - r.a.expArea) < 0.05, 'shed roof quantities: one eave, one high edge, no ridge, sloped area', `${r.a.area.toFixed(2)} sq ft`);
check(Math.abs(r.a.gable - r.a.expGable) < 1e-6, 'shed end walls fill the trapezoid under the rafters', `${r.a.gable.toFixed(2)} sq ft`);
check(near(r.b.p, r.b.exp, 1e-9) && near(r.b.H2, r.b.want), 'with walls of two heights a shed takes the pitch that bears on both', `${(r.b.p * 12).toFixed(3)}/12`);
check(r.c.shed === 1 && r.c.top && r.c.same && r.c.back, 'the high side can be switched and saves and reopens unchanged');

// a lean-to on the south side of the sample house slopes away from it
r = await page.evaluate(() => {
  const c = window.__cad, S = c.S;
  document.getElementById('sample').click();
  S.roof.type = 'gable'; S.roof.sec = {};
  const w0 = S.walls[0], mk = (a, b) => ({ ...w0, a, b, o: [] });
  S.walls.push(mk([5, 20], [5, 28]), mk([5, 28], [25, 28]), mk([25, 28], [25, 20]));
  c.rebuild(); const n = c.rs().length, k = c.rs()[1] && c.rs()[1].k;
  S.roof.sec[k] = { type: 'shed' }; c.rebuild();
  const s = c.rs().find(q => q.k === k), q = c.rcalc();
  return { n, note: s.note, shed: s.shed, lean: s.lean, along: s.along, flush: Math.abs(s.e1 - s.w1) < 1e-9, head: q.head, len: s.u1 - s.u0, below: s.yt <= c.rs()[0].ye1 + (s.w1 - c.rs()[0].e1) * c.rs()[0].p1 + 1e-6 };
});
check(/into its eave/.test(r.note), 'a lean-to whose walls are as tall as the house is flagged as running into its eave');
check(r.n === 2 && r.shed === 1 && r.lean && r.flush && near(r.head, r.len), 'a shed on an addition leans on the house: high side against it, flashed, no overhang there', `${r.head.toFixed(2)} ft against the wall`);

// ---- walls whose top follows the roof, and vaulted ceilings ----
r = await page.evaluate(() => {
  const c = window.__cad, S = c.S;
  document.getElementById('sample').click();
  // the sample's gable ridge runs along x at z = 10
  S.roof.type = 'gable'; S.roof.sec = {};
  const w0 = S.walls[0], mk = (a, b, h) => ({ ...w0, a, b, h, o: [], rt: true });
  const knee = mk([4, 3], [26, 3], 30), cross = mk([15, 1], [15, 19], 30), low = mk([4, 6], [12, 6], 4);
  S.walls.push(knee, cross, low); c.rebuild(); c.setGclip();
  const s = c.rs()[0], top = w => { const k = S.walls.indexOf(w); let y = -Infinity; c.root.traverse(o => { if (o.isMesh && o.userData.wi === k && o.geometry.attributes.position) { o.geometry.computeBoundingBox(); y = Math.max(y, o.geometry.boundingBox.max.y); } }); return y; };
  const under = z => s.ye1 + (z - s.e1) * s.p1 - 7.25 / 12;
  const tops = { knee: top(knee), cross: top(cross), low: top(low) };
  const room = { name: 'Great room', floor: 'hardwood', pts: [[1, 1], [29, 1], [29, 19], [1, 19]], vault: true, ch: 12 };
  S.rooms = [room]; c.rebuild(); c.setGclip();
  const atRidge = c.ceilAt(room, 15, 10, 8), atEdge = c.ceilAt(room, 15, 2, 8);
  delete room.ch; const open = c.ceilAt(room, 15, 10, 8);
  room.ch = 12; const j = JSON.stringify(c.toJSON()); c.fromJSON(JSON.parse(j));
  const back = c.S.rooms[0], bw = c.S.walls.filter(w => w.rt).length;
  return { knee: tops.knee, kneeExp: under(3), cross: tops.cross, crossExp: s.yt - 7.25 / 12, low: tops.low, atRidge, atEdge, edgeExp: under(2), open, openExp: s.yt - 7.25 / 12,
    back: back.vault === true && back.ch === 12, bw, same: j === JSON.stringify(c.toJSON()) };
});
check(near(r.knee, r.kneeExp), 'a knee wall parallel to the eave is cut to the rafter underside', `top ${(r.knee * 12).toFixed(3)}" (expected ${(r.kneeExp * 12).toFixed(3)}")`);
check(near(r.cross, r.crossExp), 'a wall across the ridge peaks exactly at the underside of the ridge', `peak ${(r.cross * 12).toFixed(3)}"`);
check(near(r.low, 4), 'a wall lower than the roof keeps its own height');
check(near(r.open, r.openExp) && near(r.atRidge, 12) && near(r.atEdge, r.edgeExp), 'a vaulted ceiling follows the rafters, capped by its own height when it has one', `open vault ${(r.open * 12).toFixed(2)}" at the ridge (expected ${(r.openExp * 12).toFixed(2)}"), capped ${(r.atRidge*12).toFixed(2)}", edge ${(r.atEdge*12).toFixed(2)}" vs ${(r.edgeExp*12).toFixed(2)}"`);
check(r.back && r.bw === 3 && r.same, 'vaulted ceilings and roof-following walls save and reopen unchanged');

// ---- dormers ----
r = await page.evaluate(() => {
  const c = window.__cad, S = c.S, out = {};
  document.getElementById('sample').click(); S.roof.type = 'gable'; S.roof.sec = {}; S.roof.items = []; const pitch0 = S.pitch; S.pitch = 12; c.rebuild();
  // 30 x 20 gable at 12/12, ridge along x at z = 10; a 5 ft gable dormer at 8/12 whose front stands 3 ft up the north slope
  let s = c.rs()[0]; const V = s.w1 + 3, Y0 = s.ye1 + (V - s.e1) * s.p1, F = 7.25 / 12;
  S.roof.dorm = [{ x: 15, z: V, w: 5, fh: Y0 - F + 4.5, p: 8, style: 'gable' }]; c.rebuild(); s = c.rs()[0];
  let P = c.dp()[0];
  const ray = new THREE.Raycaster(), hit = (x, z, k) => { ray.set(new THREE.Vector3(x, 80, z), new THREE.Vector3(0, -1, 0)); const h = ray.intersectObjects(c.root.children, true).filter(x => x.object.isMesh && x.object.visible)[0]; return h ? (h.object.userData.di !== undefined ? 'dormer' : h.object.userData.roof ? 'roof' : 'other') : 'none'; };
  const yr = (Y0 - F + 4.5) + F + 2.5 * 8 / 12, te = (yr - Y0) / s.p1;
  out.g = { err: P.err, te: P.te, teExp: te, yr: P.yr, yrExp: yr, holes: c.roofHoles(s, s.e1, s.vr).length, onDormer: hit(15, V + 1), beside: hit(10, V + 1), behind: hit(15, V + te + .5), holeA: P.err ? -1 : Math.abs(P.hole.reduce((a, p, i) => { const q = P.hole[(i + 1) % P.hole.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0) / 2) };
  // area of the hole: rectangle to the cheek line plus the triangle to the ridge end
  out.g.holeExp = P.err ? 0 : 5 * P.tc + 5 * (P.te - P.tc) / 2;
  const roofA = c.rcalc().area; out.g.takeoff = (document.getElementById('to') || document.body).textContent.includes('Dormers (1)');
  // a shed dormer at 2/12
  S.roof.dorm[0].style = 'shed'; S.roof.dorm[0].p = 2; c.rebuild(); s = c.rs()[0]; P = c.dp()[0];
  out.sh = { err: P.err, te: P.te, teExp: (S.roof.dorm[0].fh + F - Y0) / (s.p1 - 2 / 12) };
  // too steep for a shed, and too tall: refused with a reason
  S.roof.dorm[0].p = 12; c.rebuild(); out.steep = c.dp()[0].err || '';
  S.roof.dorm[0].p = 2; S.roof.dorm[0].fh += 20; c.rebuild(); out.tall = c.dp()[0].err || ''; S.roof.dorm[0].fh -= 20; c.rebuild();
  const j = JSON.stringify(c.toJSON()); c.fromJSON(JSON.parse(j)); out.same = j === JSON.stringify(c.toJSON()); out.back = c.S.roof.dorm.length === 1 && c.S.roof.dorm[0].style === 'shed';
  S.pitch = pitch0;
  return out;
});
check(!r.g.err && near(r.g.te, r.g.teExp) && near(r.g.yr, r.g.yrExp), 'a gable dormer\'s ridge runs back until it meets the main roof', `${(r.g.te * 12).toFixed(3)}" up the slope, ridge ${(r.g.yr * 12).toFixed(3)}"`);
check(r.g.holes === 1 && r.g.onDormer === 'dormer' && r.g.beside === 'roof' && r.g.behind === 'roof', 'the main roof is cut under the dormer and left whole beside and behind it', `${r.g.onDormer}/${r.g.beside}/${r.g.behind}`);
check(Math.abs(r.g.holeA - r.g.holeExp) < 1e-6 && r.g.takeoff, 'the dormer opening is the area between its cheek walls and valleys, and the takeoff lists it', `${r.g.holeA.toFixed(2)} sq ft`);
check(!r.sh.err && near(r.sh.te, r.sh.teExp), 'a shed dormer\'s flatter roof runs back until it meets the main roof', `${(r.sh.te * 12).toFixed(3)}"`);
check(/flatter/.test(r.steep) && /ridge/.test(r.tall), 'dormers that cannot be built as asked are refused with a reason');
check(r.same && r.back, 'dormers save and reopen unchanged');

// ---- foundations ----
r = await page.evaluate(() => {
  const c = window.__cad, S = c.S, out = {};
  document.getElementById('sample').click();
  // the sample is 30 x 20 ft on the wall centerlines; find its outer face from the outline
  const t = 1 / 12, sel = document.getElementById('fdt'); sel.value = 'crawl'; sel.dispatchEvent(new Event('change'));
  const f = S.fdn, P = c.plan().outlines[0], area = P => Math.abs(P.reduce((a, p, i) => { const q = P[(i + 1) % P.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0) / 2);
  const FC = c.fdn(), O = c.slabPoly(P), xs = O.map(p => p[0]), zs = O.map(p => p[1]), W = Math.max(...xs) - Math.min(...xs), D = Math.max(...zs) - Math.min(...zs);
  // a rectangle W x D: wall ring = W*D - (W-2wt)(D-2wt); footing ring centered under it; heights from the defaults
  const wallH = (f.rev + f.frost - f.fth) - f.ff, ringW = W * D - (W - 2 * f.wt) * (D - 2 * f.wt), c0 = f.wt / 2, cl = 2 * (W - 2 * c0 + D - 2 * c0);
  out.crawl = { wall: FC.wall, wallExp: ringW * wallH, foot: FC.foot, footExp: cl * f.fw * f.fth, slab: FC.slab, ground: c.groundY(), rev: f.rev };
  const fm = []; c.root.traverse(o => { if (o.userData.fdn) { o.geometry.computeBoundingBox(); fm.push([o.userData.fdn, o.geometry.boundingBox.min.y, o.geometry.boundingBox.max.y]); } });
  out.crawl.meshes = fm;
  sel.value = 'basement'; sel.dispatchEvent(new Event('change')); const B = c.fdn(), ins = (W - 2 * f.wt) * (D - 2 * f.wt);
  out.base = { slab: B.slab, slabExp: ins * f.st, wall: B.wall, wallExp: ringW * f.bh, frostOk: B.frostOk };
  sel.value = 'slab'; sel.dispatchEvent(new Event('change')); const Sl = c.fdn();
  out.slab = { slab: Sl.slab, slabExp: W * D * f.st, bolts: Sl.bolts, boltsExp: Math.ceil(2 * (W + D) / 6) + 4, take: document.getElementById('to').textContent.includes('Slab on grade: concrete') };
  const j = JSON.stringify(c.toJSON()); c.fromJSON(JSON.parse(j)); out.same = j === JSON.stringify(c.toJSON()); out.back = c.S.fdn && c.S.fdn.type === 'slab';
  document.getElementById('sample').click(); out.cleared = c.S.fdn === null && c.groundY() === -.3;
  return out;
});
check(Math.abs(r.crawl.wall - r.crawl.wallExp) < 1e-6 && Math.abs(r.crawl.foot - r.crawl.footExp) < 1e-6 && r.crawl.slab === 0, 'crawlspace walls and footing volumes match the outline', `walls ${(r.crawl.wall / 27).toFixed(2)} cu yd, footing ${(r.crawl.foot / 27).toFixed(2)} cu yd`);
check(near(r.crawl.ground, -r.crawl.rev) && r.crawl.meshes.filter(m => m[0] !== 'rim').length === 2 && r.crawl.meshes.some(m => m[0] === 'footing' && near(m[1], -(r.crawl.rev + 42 / 12))), 'the footing bottom sits at the frost depth below grade, and grade drops to show the foundation', JSON.stringify(r.crawl.meshes.map(m => [m[0], +(m[1] * 12).toFixed(2), +(m[2] * 12).toFixed(2)])));
check(Math.abs(r.base.slab - r.base.slabExp) < 1e-6 && Math.abs(r.base.wall - r.base.wallExp) < 1e-6 && r.base.frostOk, 'a basement has full-height walls and a slab inside them', `slab ${(r.base.slab / 27).toFixed(2)} cu yd`);
check(Math.abs(r.slab.slab - r.slab.slabExp) < 1e-6 && r.slab.bolts === r.slab.boltsExp && r.slab.take, 'a slab on grade covers the outline, with anchor bolts at 6 ft on center and the takeoff listing it', `${r.slab.bolts} bolts`);
check(r.same && r.back && r.cleared, 'the foundation saves and reopens unchanged, and the sample starts without one');

// ---- decks ----
r = await page.evaluate(() => {
  const c = window.__cad, S = c.S, out = {};
  document.getElementById('sample').click();
  const O = c.slabPoly(c.plan().outlines[0]), zs = Math.max(...O.map(p => p[1]));
  // a 12 x 10 ft deck against the south wall, 1 in below the floor
  S.decks = [{ x0: 5, z0: zs, x1: 17, z1: zs + 10, top: -1 / 12, joist: '2x10', sp: 16, boards: 'pt', dir: '', guard: '' }]; c.rebuild();
  let D = c.deckGeo(S.decks[0]);
  out.a = { ledger: D.ledger, along: D.along, joists: D.js.length, posts: D.posts.length, guard: D.guard, beams: D.bAt.length, gap: (D.js[1] - D.js[0]) * 12 };
  // on a tall basement the deck is 4 ft above grade and gets a guard on its three open sides
  const sel = document.getElementById('fdt'); sel.value = 'basement'; sel.dispatchEvent(new Event('change')); S.fdn.rev = 4; c.rebuild();
  D = c.deckGeo(S.decks[0]); const q = c.deckCalc()[0];
  out.b = { hag: D.hag, guard: D.guard, guardL: q.guardL, postBelow: D.beamBot > D.grade, take: document.getElementById('to').textContent.includes('Guard, 36 in (32 ft)') };
  let n = 0; c.root.traverse(o => { if (o.userData.part === 'post' && o.userData.dk === 0) { o.geometry.computeBoundingBox(); n++; out.b.postBottom = o.position.y + o.geometry.boundingBox.min.y; } }); out.b.postMeshes = n; out.b.grade = D.grade;
  // freestanding
  S.decks.push({ x0: 40, z0: 0, x1: 52, z1: 10, top: -2, joist: '2x8', sp: 16, boards: 'comp', dir: '', guard: '' }); c.rebuild();
  const F = c.deckGeo(S.decks[1]); out.c = { ledger: F.ledger, beams: F.bAt.length, along: F.along };
  const j = JSON.stringify(c.toJSON()); c.fromJSON(JSON.parse(j)); out.same = j === JSON.stringify(c.toJSON()); out.back = c.S.decks.length === 2 && c.S.decks[1].boards === 'comp';
  return out;
});
check(r.a.ledger === 'z0' && r.a.along === 'z' && r.a.joists === 10 && r.a.posts === 3 && r.a.beams === 1 && !r.a.guard && r.a.gap <= 16, 'a deck against the house hangs from a ledger, joists at 16 in or less to one beam on posts at most 8 ft apart', `${r.a.joists} joists ${r.a.gap.toFixed(2)}" apart, ${r.a.posts} posts`);
check(r.b.guard && Math.abs(r.b.guardL - 32) < 1e-6 && r.b.postBelow && r.b.take && r.b.postMeshes === 3 && Math.abs(r.b.postBottom - r.b.grade) < 1e-4, 'a deck over 30 in above grade gets a guard on its open sides; posts reach grade', `${(r.b.hag * 12).toFixed(1)}" above grade, ${r.b.guardL} ft of guard`);
check(r.c.ledger === null && r.c.beams === 2, 'a deck away from the house is freestanding, with a beam at each end');
check(r.same && r.back, 'decks save and reopen unchanged');

// ---- framing view ----
r = await page.evaluate(() => {
  const c = window.__cad, S = c.S, out = {};
  document.getElementById('sample').click(); S.roof.type = 'gable'; S.roof.sec = {}; c.rebuild();
  const w = S.walls[0], M = c.wallFraming(w), len = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]), T = 1.5 / 12;
  const ops = w.o.map(o => ({ x0: o.x - o.w / 2, x1: o.x + o.w / 2, y0: o.sill, y1: o.sill + o.h, w: o.w, type: o.type }));
  out.inside = M.every(m => m.x0 >= -1e-9 && m.x1 <= len + 1e-9 && m.y0 >= -1e-9 && m.y1 <= w.h + 1e-9);
  out.clear = M.filter(m => m.k !== 'header' && m.k !== 'sill' && m.k !== 'plate').every(m => !ops.some(q => m.x1 > q.x0 + 1e-6 && m.x0 < q.x1 - 1e-6 && m.y1 > q.y0 + 1e-6 && m.y0 < q.y1 - 1e-6));
  out.headers = ops.map(q => { const h = M.find(m => m.k === 'header' && Math.abs(m.y0 - q.y1) < 1e-9 && m.x0 < q.x0 && m.x1 > q.x1); return h ? +(((h.y1 - h.y0) * 12).toFixed(3)) : null; });
  out.headerExp = ops.map(q => c.headerD(q.w + 2 * T));
  out.jacks = ops.every(q => M.filter(m => m.k === 'jack' && Math.abs(m.y1 - q.y1) < 1e-9).length >= 2);
  out.sill = ops.filter(q => q.y0 > T).every(q => M.some(m => m.k === 'sill' && Math.abs(m.y1 - q.y0) < 1e-9));
  out.plates = M.filter(m => m.k === 'plate').length;
  const xs = M.filter(m => ['stud', 'king', 'jack'].includes(m.k)).map(m => (m.x0 + m.x1) / 2).sort((a, b) => a - b);
  // the widest gap between full-height or opening-side members, ignoring the openings themselves
  out.maxGap = Math.max(...xs.slice(1).map((x, i) => ops.some(q => xs[i] <= q.x0 && x >= q.x1) ? 0 : x - xs[i])) * 12;
  document.getElementById('frm').checked = true; document.getElementById('frm').dispatchEvent(new Event('change'));
  let st = 0, raf = 0, ridge = 0, roofMesh = 0; c.root.traverse(o => { if (o.userData.frame === 'stud') st++; if (o.userData.frame === 'rafter') raf++; if (o.userData.frame === 'ridge') ridge++; if (o.userData.roof) roofMesh++; });
  out.view = { st, raf, ridge, roofMesh };
  document.getElementById('frm').checked = false; document.getElementById('frm').dispatchEvent(new Event('change'));
  let back = 0; c.root.traverse(o => { if (o.userData.frame) back++; }); out.off = back;
  return out;
});
check(r.inside && r.clear && r.plates === 3, 'wall framing stays inside the wall, keeps rough openings clear, with a bottom plate and double top plate');
check(JSON.stringify(r.headers) === JSON.stringify(r.headerExp) && r.jacks && r.sill, 'each opening has a header on its jacks at the rough opening top, and windows a rough sill', `headers ${r.headers.join('", ')}"`);
check(r.maxGap <= 16 + 1e-6, 'studs are no more than 16 in apart on center', `widest ${r.maxGap.toFixed(3)}"`);
check(r.view.st > 0 && r.view.raf > 0 && r.view.ridge === 1 && r.view.roofMesh === 0 && r.off === 0, 'the framing view shows studs, rafters and a ridge board in place of finished walls and roof, and turns off cleanly', `${r.view.st} studs, ${r.view.raf} rafters`);

// ---- wall lengths on centerline, finished faces and framing ----
r = await page.evaluate(() => {
  const c = window.__cad, S = c.S;
  document.getElementById('sample').click();
  // south wall (0,0)-(30,0): 2x6 with stucco, mitred to the east and west walls of the same build
  const w = S.walls[0], T = c.wallT(w), out = {};
  ['center', 'out', 'in', 'fout', 'fin'].forEach(k => out[k] = c.wallLenAt(w, k));
  out.T = T;
  const sel = document.getElementById('dref'); sel.value = 'out'; sel.dispatchEvent(new Event('change'));
  out.label = [...document.querySelectorAll('#labels .lbl')].map(e => e.textContent).includes(c.fmt(out.out));
  const j = JSON.stringify(c.toJSON()); c.fromJSON(JSON.parse(j)); out.back = c.S.dref === 'out';
  sel.value = 'center'; sel.dispatchEvent(new Event('change'));
  return out;
});
{ const ext = (7 / 16 + 7 / 8) / 12, int = 0.5 / 12; // OSB plus 7/8 in stucco outside, 1/2 in drywall inside (the app's assembly)
  check(near(r.center, 30) && near(r.out, 30 + r.T) && near(r.in, 30 - r.T), 'a wall mitred at both corners measures its thickness longer outside and shorter inside', `outside ${(r.out * 12).toFixed(3)}", inside ${(r.in * 12).toFixed(3)}"`);
  check(near(r.fout, 30 + r.T - 2 * ext, 1 / 96) && near(r.fin, 30 - r.T + 2 * int, 1 / 96), 'framing faces measure inside the finish layers', `framing outside ${(r.fout * 12).toFixed(3)}", inside ${(r.fin * 12).toFixed(3)}"`);
  check(r.label && r.back, 'wall labels follow the chosen reference, which saves with the project'); }

// ---- porches ----
r = await page.evaluate(() => {
  const c = window.__cad, S = c.S, out = {};
  document.getElementById('sample').click();
  const O = c.slabPoly(c.plan().outlines[0]), zs = Math.max(...O.map(p => p[1]));
  S.decks = [{ x0: 5, z0: zs, x1: 21, z1: zs + 8, top: -1 / 12, joist: '2x10', sp: 16, boards: 'pt', dir: '', guard: '', roof: 'shed', rp: 3, ph: 8, screen: true }]; c.rebuild();
  const k = S.decks[0], D = c.deckGeo(k), P = c.porchGeo(k, D);
  // posts on the three open edges at most 8 ft apart: 16 ft front = 3 posts, 8 ft sides = 2 each, corners shared = 5
  out.posts = P.posts.length; out.rise = P.yHigh - P.yLow; out.riseExp = 8 * 3 / 12;
  out.areaExp = (8 + 1) * (16 + 2) * Math.hypot(1, 3 / 12); out.area = P.area;
  let roof = 0, scr = 0; c.root.traverse(o => { if (o.userData.part === 'porchroof') roof++; if (o.userData.part === 'screen') scr++; });
  out.roof = roof; out.scr = scr; out.take = document.getElementById('to').textContent.includes('Porch roof, shed at 3/12');
  const j = JSON.stringify(c.toJSON()); c.fromJSON(JSON.parse(j)); out.same = j === JSON.stringify(c.toJSON()); out.back = c.S.decks[0].roof === 'shed' && c.S.decks[0].screen === true;
  return out;
});
check(r.posts === 5 && near(r.rise, r.riseExp) && Math.abs(r.area - r.areaExp) < 1e-6, 'a porch roof rises toward the house at its pitch on posts at most 8 ft apart', `${r.posts} posts, rises ${(r.rise * 12).toFixed(2)}", ${r.area.toFixed(1)} sq ft`);
check(r.roof === 1 && r.scr === 4 && r.take && r.same && r.back, 'screened porch: roof, screens between posts, takeoff, and save and reopen', `${r.scr} screen panels`);

// ---- dimensions snapped to wall faces ----
r = await page.evaluate(() => {
  const c = window.__cad, S = c.S, out = {};
  document.getElementById('sample').click();
  const W = S.walls, west = W.find(w => w.a[0] === 0 && w.b[0] === 0), east = W.find(w => w.a[0] === 30 && w.b[0] === 30);
  // the inside face of each exterior wall is on the side away from the exterior
  const inF = w => Math.abs(c.refPt(w, { f: 'p', x: 5 })[0] - 15) < Math.abs(c.refPt(w, { f: 'n', x: 5 })[0] - 15) ? 'p' : 'n';
  const fw = inF(west), fe = inF(east), t = c.wallT(west);
  out.inFaceX = [c.refPt(west, { f: fw, x: 5 })[0], c.refPt(east, { f: fe, x: 5 })[0]];
  const d = { a: [0, 0], b: [0, 0], off: 2, ra: { w: west, f: fw, x: 10 }, rb: { w: east, f: fe, x: 10 } }; S.levels[0].dl.push(d); c.rebuild();
  out.len = Math.hypot(d.b[0] - d.a[0], d.b[1] - d.a[1]); out.lenExp = 30 - t;
  // framing faces: 1/2 in drywall in from the finished face on each side
  const d2 = { a: [0, 0], b: [0, 0], off: 3, ra: { w: west, f: 'f' + fw, x: 10 }, rb: { w: east, f: 'f' + fe, x: 10 } }; S.levels[0].dl.push(d2); c.rebuild();
  out.frm = Math.hypot(d2.b[0] - d2.a[0], d2.b[1] - d2.a[1]); out.frmExp = 30 - t + 2 * 0.5 / 12;
  // move the east wall 2 ft east, with the ends of the walls that meet it: the dimension follows the face
  const mv = q => { if (Math.abs(q[0] - 30) < 1e-9) q[0] = 32; }; W.forEach(w => { mv(w.a); mv(w.b); }); c.rebuild();
  out.moved = Math.hypot(d.b[0] - d.a[0], d.b[1] - d.a[1]);
  // a thinner wall (2x4) moves its inside face out by 1 in
  const before = Math.hypot(d.b[0] - d.a[0], d.b[1] - d.a[1]); east.frame = '2x4'; c.rebuild(); const tE = c.wallT(east);
  out.thin = Math.hypot(d.b[0] - d.a[0], d.b[1] - d.a[1]) - before; out.thinExp = (t - tE) / 2;
  const j = JSON.stringify(c.toJSON()); c.fromJSON(JSON.parse(j)); out.same = j === JSON.stringify(c.toJSON());
  const D = c.S.levels[0].dl; out.back = D.length === 2 && D[0].ra && D[0].ra.w === c.S.walls.find(w => w.a[0] === 0 && w.b[0] === 0) && D[0].rb.f === fe;
  // deleting the wall drops the reference and keeps the point where it was
  const e2 = c.S.walls.find(w => w.a[0] === 32 && w.b[0] === 32), keepB = D[0].b.slice(); c.S.walls.splice(c.S.walls.indexOf(e2), 1); c.rebuild();
  out.dropped = !D[0].rb && D[0].b[0] === keepB[0] && D[0].b[1] === keepB[1];
  return out;
});
check(Math.abs(r.len - r.lenExp) < 1e-9 && Math.abs(r.frm - r.frmExp) < 1e-9, 'dimensions to the inside finished faces and to the framing of two walls measure the clear width', `finished ${(r.len * 12).toFixed(3)}" (expected ${(r.lenExp * 12).toFixed(3)}"), framing ${(r.frm * 12).toFixed(3)}"`);
check(near(r.moved, r.lenExp + 2) && near(r.thin, r.thinExp), 'a dimension on a wall face follows the wall when it moves and when its thickness changes', `after the move ${(r.moved * 12).toFixed(3)}", thinner wall adds ${(r.thin * 12).toFixed(3)}"`);
check(r.same && r.back && r.dropped, 'face references save and reopen; deleting the wall leaves the end where it was');

// ---- dimensions snapped to door and window edges ----
r = await page.evaluate(() => {
  const c = window.__cad, S = c.S, out = {}; document.getElementById('sample').click();
  const w = S.walls.find(v => v.o.some(o => o.type === 'window')), o = w.o.find(q => q.type === 'window'), west = S.walls.find(v => v.a[0] === 0 && v.b[0] === 0) || S.walls[3];
  // the dimension tool snaps to a jamb when the pointer comes near it (plan view, pointer 1 in off)
  document.getElementById('top').click(); document.querySelector('[data-t="dim"]').click();
  const cv = document.querySelector('canvas'), R = cv.getBoundingClientRect(), jp = c.refPt(w, { f: 'p', o, k: 'l' });
  const v = new c.cam.position.constructor(jp[0] + 1 / 12, 0, jp[1] + 1 / 12).project(c.cam);
  cv.dispatchEvent(new PointerEvent('pointermove', { clientX: R.left + (v.x + 1) / 2 * R.width, clientY: R.top + (1 - v.y) / 2 * R.height, bubbles: true }));
  out.snap = S.cur && Math.hypot(S.cur[0] - jp[0], S.cur[1] - jp[1]); dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); document.querySelector('[data-t="wall"]').click(); document.getElementById('p3d').click();
  // jamb to jamb on the outside face measures the rough opening width; the centerline sits halfway
  const d = { a: [0, 0], b: [0, 0], off: 2, ra: { w, f: 'p', o, k: 'l' }, rb: { w, f: 'p', o, k: 'r' } }; S.levels[0].dl.push(d); c.rebuild();
  out.ro = Math.hypot(d.b[0] - d.a[0], d.b[1] - d.a[1]); out.roExp = o.w;
  const cpt = c.refPt(w, { f: 'p', o, k: 'c' }), mid = [(d.a[0] + d.b[0]) / 2, (d.a[1] + d.b[1]) / 2]; out.cen = Math.hypot(cpt[0] - mid[0], cpt[1] - mid[1]);
  // move the window 1'-6" along its wall: both ends follow
  const a0 = d.a.slice(); o.x += 1.5; c.rebuild(); out.moved = Math.hypot(d.a[0] - a0[0], d.a[1] - a0[1]);
  // save and reopen: the reference names the opening by its place in the wall's list
  const j = JSON.stringify(c.toJSON()); out.saved = /"opening":\d+,"at":"l"/.test(j); c.fromJSON(JSON.parse(j)); out.same = j === JSON.stringify(c.toJSON());
  const D = c.S.levels[0].dl[0], w2 = c.S.levels[0].walls.find(v => v === D.ra.w); out.back = !!D.ra.o && w2.o.includes(D.ra.o) && D.ra.k === 'l';
  // removing the window drops the references and keeps the points
  const keep = D.a.slice(); w2.o.splice(w2.o.indexOf(D.ra.o), 1); c.rebuild(); out.dropped = !D.ra && !D.rb && D.a[0] === keep[0] && D.a[1] === keep[1];
  return out;
});
check(r.snap < 1e-9 && Math.abs(r.ro - r.roExp) < 1e-9 && r.cen < 1e-9 && Math.abs(r.moved - 1.5) < 1e-9, 'a dimension snapped to a window\'s jambs measures its rough opening and follows the window when it moves', `${(r.ro * 12).toFixed(3)}" jamb to jamb`);
check(r.saved && r.same && r.back && r.dropped, 'opening references save and reopen; removing the opening leaves the ends where they were');
// clicking with the dimension tool near a face corner snaps to it
r = await page.evaluate(async () => {
  const c = window.__cad, S = c.S; document.getElementById('sample').click();
  document.querySelector('[data-t="dim"]').click();
  const west = S.walls.find(w => w.a[0] === 0 && w.b[0] === 0), east = S.walls.find(w => w.a[0] === 30 && w.b[0] === 30);
  const cv = document.querySelector('canvas'), R = cv.getBoundingClientRect();
  const scr = (x, z) => { const v = new c.cam.position.constructor(x, 0, z).project(c.cam); return [R.left + (v.x + 1) / 2 * R.width, R.top + (1 - v.y) / 2 * R.height]; };
  const fire = (x, z) => { const [cx, cy] = scr(x, z); for (const t of ['pointermove', 'pointerdown', 'pointerup']) cv.dispatchEvent(new PointerEvent(t, { clientX: cx, clientY: cy, button: 0, bubbles: true })); cv.dispatchEvent(new MouseEvent('click', { clientX: cx, clientY: cy, button: 0, bubbles: true })); };
  // aim a little off the outside corner of the west wall's south end, then a point beside the east wall's inside face
  const A = c.refPt(west, { f: 'p', e: west.b[1] > west.a[1] ? 'b' : 'a' }), Ain = c.refPt(east, { f: 'p', x: 8 }), Bin = c.refPt(east, { f: 'n', x: 8 });
  const inside = Math.abs(Ain[0] - 15) < Math.abs(Bin[0] - 15) ? Ain : Bin;
  fire(A[0] + .05, A[1] - .05); fire(inside[0] - .08, inside[1] + .02);
  const D = S.levels[0].dl, d = D[D.length - 1];
  return { n: D.length, a: d && d.a, A, b: d && d.b, inside, ra: !!(d && d.ra), rb: !!(d && d.rb), rbF: d && d.rb && d.rb.f };
});
check(r.n === 1 && r.ra && r.rb && near(r.a[0], r.A[0]) && near(r.a[1], r.A[1]) && near(r.b[0], r.inside[0]), 'clicking near a wall corner or face with the dimension tool snaps to the face', JSON.stringify(r));

// ---- wall layers on the plan ----
r = await page.evaluate(() => {
  const c = window.__cad, S = c.S, out = {};
  document.getElementById('sample').click();
  const w = S.walls.find(q => q.a[1] === 0 && q.b[1] === 0) || S.walls[0], len = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]);
  const L = c.wallLayers(w, len), P = L.geometry.attributes.position, zs = new Set();
  for (let i = 0; i < P.count; i += 2) if (Math.abs(P.getZ(i) - P.getZ(i + 1)) < 1e-9) zs.add(+(P.getZ(i) * 12).toFixed(4));
  const t = c.wallT(w) * 12, s = c.extSide(w);
  // expected, in inches from the centerline: both faces of the 5 1/2 in studs, and the line between 7/8 in stucco and 7/16 in OSB
  const ext = s * (t / 2 - 0.875), fp = c.faceZ(w, 'fp') * 12, fn = c.faceZ(w, 'fn') * 12;
  out.zs = [...zs].sort((a, b) => a - b); out.exp = [fp, fn, ext].map(v => +v.toFixed(4)).sort((a, b) => a - b); out.stud = Math.abs(fp - fn);
  // the zigzag fills the cavity
  let zig = 0; for (let i = 0; i < P.count; i += 2) if (Math.abs(P.getZ(i) - P.getZ(i + 1)) > 1e-6) zig++; out.zig = zig;
  // an interior 2x4 wall: two framing lines, no insulation
  const iw = S.walls.find(q => !c.extSide(q)); if (iw) { const Q = c.wallLayers(iw, Math.hypot(iw.b[0] - iw.a[0], iw.b[1] - iw.a[1])).geometry.attributes.position; let z = 0; for (let i = 0; i < Q.count; i += 2) if (Math.abs(Q.getZ(i) - Q.getZ(i + 1)) > 1e-6) z++; out.intZig = z; }
  let n = 0; c.root.traverse(o => { if (o.userData.layers) n++; }); out.drawn = n;
  const cb = document.getElementById('lyr'); cb.checked = false; cb.dispatchEvent(new Event('change')); let m = 0; c.root.traverse(o => { if (o.userData.layers) m++; }); out.off = m;
  const j = JSON.stringify(c.toJSON()); c.fromJSON(JSON.parse(j)); out.saved = c.toJSON().settings.wallLayers === false && !document.getElementById('lyr').checked;
  cb.checked = true; cb.dispatchEvent(new Event('change'));
  return out;
});
check(r.zs.length === 3 && r.zs.every((z, i) => Math.abs(z - r.exp[i]) < 1e-3) && Math.abs(r.stud - 5.5) < 1e-9 && r.zig > 10 && r.intZig === 0, 'plan wall layers: lines at both faces of the studs and between finish and sheathing, insulation in exterior walls only', `${JSON.stringify(r.zs)} vs ${JSON.stringify(r.exp)} in from the centerline, ${r.zig} insulation strokes, interior ${r.intZig}`);
check(r.drawn >= 5 && r.off === 0 && r.saved, 'wall layers draw for every wall, turn off, and the setting saves');

// ---- door and window schedule ----
r = await page.evaluate(() => {
  const c = window.__cad, S = c.S, out = {};
  document.getElementById('sample').click();
  let R = c.openSchedule(); const all = S.walls.flatMap(w => w.o);
  out.n = R.length; out.all = all.length; out.marks = R.map(q => q.mark);
  out.doors = R.filter(q => q.mark[0] === 'D').length; out.dExp = all.filter(o => o.type === 'door').length;
  out.sizes = R.every(q => q.uw === q.o.uw && q.w === q.o.w && Math.abs(q.head - (q.o.sill + q.o.h)) < 1e-12);
  out.unique = new Set(out.marks).size === out.marks.length;
  // a demolished window leaves the schedule and the rest renumber
  const win = all.find(o => o.type === 'window'); win.scope = 'demo'; c.rebuild(); R = c.openSchedule();
  out.afterDemo = R.length; out.wMarks = R.filter(q => q.mark[0] === 'W').map(q => q.mark);
  let m = 0; document.querySelectorAll('#labels .lbl.mark').forEach(() => m++); out.labels = m;
  out.html = c.schedHTML(); delete win.scope; c.rebuild();
  return out;
});
check(r.n === r.all && r.doors === r.dExp && r.sizes && r.unique, 'the door and window schedule lists every opening with a unique mark, its unit and rough-opening sizes and head height', r.marks.join(' '));
check(r.afterDemo === r.n - 1 && r.wMarks.join() === r.wMarks.map((_, i) => 'W' + (i + 1)).join() && r.labels === r.afterDemo && r.html.includes('Door and window schedule') && r.html.includes('Generic'), 'demolished openings leave the schedule, marks stay in sequence, and each mark is labelled on the plan', `${r.labels} marks on the plan`);

// ---- exterior elevations ----
r = await page.evaluate(() => {
  const c = window.__cad, S = c.S, out = {};
  document.getElementById('sample').click(); S.roof.type = 'gable'; c.rebuild();
  const t = c.wallT(S.walls[0]), sh = c.elevShot('south'), V = c.cam.position.constructor;
  // the outside faces of the east and west walls, projected through the elevation camera, are 30 ft plus one wall thickness apart
  c.elevCam('south', 1800 / 1000); const cam = c.ecam;
  const px = x => (new V(x, 4, 20 + t / 2).project(cam).x + 1) / 2 * 1800;
  out.width = (px(30 + t / 2) - px(-t / 2)) / sh.ppf; out.widthExp = 30 + t;
  // heights are at the same scale: the eave and the ridge of the east elevation
  const se = c.elevShot('east'); c.elevCam('east', 1.8); const py = y => (1 - new V(30 + t / 2, y, 10).project(c.ecam).y) / 2 * 1000;
  out.h8 = (py(0) - py(8)) / se.ppf;
  out.bar = sh.bar; out.barPx = sh.bar * sh.ppf; out.cw = sh.cv.width; out.url = sh.url.startsWith('data:image/jpeg');
  out.views = ['north', 'south', 'east', 'west'].every(d => c.elevShot(d));
  return out;
});
check(Math.abs(r.width - r.widthExp) < 1 / 192 && Math.abs(r.h8 - 8) < 1 / 192, 'elevations are orthographic at one scale: 30 ft between wall centerlines plus a wall thickness across, 8 ft up', `${(r.width * 12).toFixed(3)}" across (expected ${(r.widthExp * 12).toFixed(3)}"), ${(r.h8 * 12).toFixed(3)}" up`);
check(r.url && r.views && r.barPx >= r.cw / 6, 'all four elevations render, each with a scale bar of a round length', `${r.bar} ft bar`);

// ---- building section ----
r = await page.evaluate(() => {
  const c = window.__cad, S = c.S, out = {};
  document.getElementById('sample').click(); S.roof.type = 'gable'; c.rebuild();
  const t = c.wallT(S.walls[0]);
  // a north-south cut at x = 12 crosses the north and south walls square: each cut is one wall thickness wide and 8 ft tall
  let P = c.cutParts({ axis: 'x', at: 12 });
  const bb = Q => { const u = Q.map(p => p[0]), y = Q.map(p => p[1]); return { u0: Math.min(...u), u1: Math.max(...u), y0: Math.min(...y), y1: Math.max(...y) }; };
  const walls = P.map(bb).filter(b => b.y0 === 0 && b.y1 === 8);
  out.walls = walls.map(b => +(b.u1 - b.u0).toFixed(9)); out.t = +t.toFixed(9); out.at = walls.map(b => (b.u0 + b.u1) / 2).sort((a, b) => a - b);
  // the roof: its top reaches the ridge height at the cut, and the slab is the fascia depth thick everywhere
  const R = c.houseRoof(), ridge = Math.max(...R.secs.map(q => c.secH(q, 12, 10)));
  const roof = P.filter(Q => Q.length > 4)[0], n = roof.length / 2;
  out.ridge = ridge; out.roofTop = Math.max(...roof.map(p => p[1])); out.thick = roof.slice(0, n).every((p, i) => Math.abs(p[1] - roof[roof.length - 1 - i][1] - 7.25 / 12) < 1e-9);
  // the floor slab runs between the outside faces of the walls
  const fl = P.map(bb).find(b => b.y1 === 0 && b.y0 < 0); out.floor = fl && fl.u1 - fl.u0;
  // a cut through the middle of a window leaves the wall below its sill and above its head
  const w = S.walls.find(q => q.o.some(o => o.type === 'window') && q.a[1] === q.b[1]), o = w.o.find(o => o.type === 'window'), len = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]);
  const x = w.a[0] + (w.b[0] - w.a[0]) / len * o.x; P = c.cutParts({ axis: 'x', at: x });
  const zw = w.a[1], pieces = P.map(bb).filter(b => b.u0 < zw && b.u1 > zw && b.y0 >= 0 && b.y1 <= 8 + 1e-9);
  out.pieces = pieces.map(b => [b.y0, b.y1]).sort((a, b) => a[0] - b[0]); out.sill = o.sill; out.head = o.sill + o.h;
  // the setting saves
  const sel = document.getElementById('secax'); sel.value = 'z'; sel.dispatchEvent(new Event('change'));
  out.def = S.sec && S.sec.axis === 'z' && Math.abs(S.sec.at - 10) < 1; const j = JSON.stringify(c.toJSON()); c.fromJSON(JSON.parse(j));
  out.saved = c.S.sec && c.S.sec.axis === 'z' && j === JSON.stringify(c.toJSON());
  let a = 0; document.querySelectorAll('#labels .lbl.mark').forEach(e => { if (e.textContent === 'A') a++; }); out.marks = a;
  sel.value = ''; sel.dispatchEvent(new Event('change'));
  return out;
});
check(r.walls.length === 2 && r.walls.every(w => Math.abs(w - r.t) < 1e-9) && Math.abs(r.at[0]) < 1e-9 && Math.abs(r.at[1] - 20) < 1e-9 && Math.abs(r.floor - (20 + r.t)) < 1e-9, 'a building section cuts the walls it crosses at their thickness and the floor between their outside faces', `walls ${r.walls.map(w => (w * 12).toFixed(3)).join('", ')}" wide`);
check(Math.abs(r.roofTop - r.ridge) < 1e-9 && r.thick, 'the section shows the roof slab at its real profile up to the ridge', `ridge top ${(r.roofTop * 12).toFixed(3)}"`);
check(r.pieces.length === 2 && Math.abs(r.pieces[0][1] - r.sill) < 1e-9 && Math.abs(r.pieces[1][0] - r.head) < 1e-9, 'a section through a window cuts the wall below the sill and above the head only', JSON.stringify(r.pieces));
check(r.def && r.saved && r.marks === 2, 'the section line defaults to the middle of the building, is marked A on the plan, and saves');

// ---- DXF export ----
r = await page.evaluate(() => {
  const c = window.__cad, S = c.S, out = {};
  document.getElementById('sample').click();
  S.levels[0].dl.push({ a: [0, -3], b: [30, -3], off: -1 }); c.rebuild();
  const txt = c.toDXF(), t = txt.split('\r\n'), ents = []; let cur = null, sec = '';
  for (let i = 0; i + 1 < t.length; i += 2) { const k = +t[i], v = t[i + 1]; if (k === 0 && v === 'SECTION') { sec = t[i + 3]; continue; } if (sec !== 'ENTITIES') continue; if (k === 0) { cur = { type: v, g: {} }; ents.push(cur); } else if (cur) (cur.g[k] = cur.g[k] || []).push(v); }
  const on = l => ents.filter(e => e.g[8] && e.g[8][0] === l), lines = l => on(l).filter(e => e.type === 'LINE').map(e => [+e.g[10], +e.g[20], +e.g[11], +e.g[21]]);
  const W = lines('A-WALL'), tw = c.wallT(S.walls[0]) * 12, corner = [-tw / 2, tw / 2];
  // the two outside faces at the northwest corner meet exactly at the outside corner (mitred), in inches with y up the plan
  out.atCorner = W.filter(l => [[l[0], l[1]], [l[2], l[3]]].some(p => Math.abs(p[0] - corner[0]) < 1e-3 && Math.abs(p[1] - corner[1]) < 1e-3)).length;
  // per wall: each face broken at k openings gives k+1 runs, plus two jambs per opening; no end lines where walls meet
  out.walls = W.length; out.wallsExp = S.walls.reduce((a, w) => a + 4 * w.o.length + 2, 0);
  out.patt = lines('A-WALL-PATT').length > 0; out.insl = lines('A-WALL-INSL').length > 10; out.cntr = lines('A-WALL-CNTR').length === S.walls.length;
  out.marks = on('A-ANNO-SYMB').map(e => e.g[1][0]).sort(); out.dimText = on('A-ANNO-DIMS').some(e => e.type === 'TEXT' && e.g[1][0] === c.fmt(30));
  out.eof = t[t.length - 2] === 'EOF' && txt.split('\r\n').length % 2 === 1;
  return out;
});
check(r.atCorner === 2 && r.walls === r.wallsExp, 'DXF walls: faces meet at mitred corners, break at openings, and have no end lines where walls join', `${r.walls} wall lines (expected ${r.wallsExp})`);
check(r.patt && r.insl && r.cntr && r.marks.length === 7 && r.marks.includes('D1') && r.dimText && r.eof, 'DXF export carries wall layers, insulation, centerlines, door and window marks and placed dimensions', r.marks.join(' '));

// ---- opening heads and marks on elevations ----
r = await page.evaluate(() => {
  const c = window.__cad, S = c.S; document.getElementById('sample').click(); S.roof.type = 'gable'; c.rebuild();
  const dirs = ['north', 'south', 'east', 'west'], M = dirs.map(d => c.elevMarks(d)), sch = c.openSchedule();
  const ext = sch.filter(q => S.levels[q.lv].walls.indexOf(q.wall) >= 0 && (S.lv = q.lv, true) && c.extSide(q.wall));
  const seen = M.flatMap(m => m.opens.map(q => q.mark)).sort(), want = ext.map(q => q.mark).sort();
  const east = M[2], headOk = M.every(m => m.opens.every(q => m.heads.some(h => Math.abs(h.head - (q.o.sill + q.o.h)) < 1e-9)) && m.heads.every((h, i, A) => A.findIndex(k => Math.abs(k.head - h.head) < 1 / 192) === i));
  // the east window seen from the east: its plan point lies on the east wall (x = 30)
  const e = east.opens[0], shot = c.elevShot('east');
  return { seen, want, east: east.opens.map(q => q.mark), ex: e && e.p.x, headOk, img: !!shot && shot.url.length > 1000, h: east.heads.map(h => h.head) };
});
check(JSON.stringify(r.seen) === JSON.stringify(r.want) && r.want.length > 0, 'each outside door and window appears on exactly one elevation, with its schedule mark', r.seen.join(' '));
check(r.east.length === 1 && Math.abs(r.ex - 30) < 1e-9 && r.headOk && r.img, 'opening heads are marked once per height, above the level floor', `east ${r.east} heads ${r.h.map(h => (h * 12).toFixed(2) + '"')}`);

// ---- level marks and dimensions on elevations ----
r = await page.evaluate(() => {
  const c = window.__cad, S = c.S; document.getElementById('sample').click(); S.roof.type = 'gable'; c.rebuild();
  const t = c.wallT(S.walls[0]), R = c.houseRoof(), ridge = Math.max(...R.secs.map(q => c.secH(q, 15, 10))), m = c.elevMarks('south'), e = c.elevMarks('east');
  return { labels: m.levels.map(x => x.label + ' ' + x.y.toFixed(4)), ridge, top: m.levels[m.levels.length - 1].y, ws: m.width[2], we: e.width[2], t };
});
check(r.labels[0] === 'Floor 0.0000' && r.labels[1] === 'Top of plate 8.0000' && Math.abs(r.top - r.ridge) < 1e-9, 'elevations mark the floor, the top of plate and the ridge', r.labels.join(', '));
check(Math.abs(r.ws - (30 + r.t)) < 1e-9 && Math.abs(r.we - (20 + r.t)) < 1e-9, 'elevations dimension the building\'s outside width from that side', `${(r.ws * 12).toFixed(3)}" south, ${(r.we * 12).toFixed(3)}" east`);

// ---- exterior dimension strings ----
r = await page.evaluate(() => {
  const c = window.__cad, S = c.S, out = {}; document.getElementById('sample').click();
  const t = c.wallT(S.walls[0]), D = c.dimStrings(), south = D.find(q => q.w.a[1] === 20 && q.w.b[1] === 20) || D.find(q => Math.abs(q.face[0][1] - (20 + t / 2)) < 1e-9);
  out.n = D.filter(q => !q.interior && !q.overall).length;
  // overall strings: one per side, the building's outside size, 6 ft outside the outermost face
  const O = D.filter(q => q.overall); out.no = O.length; out.ov = O.map(q => q.text[0].len).sort((a, b) => a - b); out.ovExp = [20 + t, 20 + t, 30 + t, 30 + t];
  out.ovOff = O.every(q => Math.abs(Math.abs((q.line[0][0] - q.face[0][0]) * q.n[0] + (q.line[0][1] - q.face[0][1]) * q.n[1]) - 6) < 1e-9); out.ext = S.walls.filter(w => c.extSide(w)).length;
  // interior: across the 2x4 partition at x = 18, inside finished face to partition face on each side
  const I = D.filter(q => q.interior), pw = S.walls.find(w => !c.extSide(w)), ti = c.wallT(pw); out.ni = I.length; out.il = I[0] && I[0].text.map(x => x.len).sort((a, b) => a - b);
  out.ilExp = [12 - t / 2 - ti / 2, 18 - t / 2 - ti / 2]; out.idxf = c.toDXF().includes(c.fmt(out.ilExp[1]));
  const w = south.w, ops = w.o.map(o => o.x).sort((a, b) => a - b), L = south.text.map(x => x.len);
  out.sum = L.reduce((a, b) => a + b, 0); out.sumExp = 30 + t; out.segs = L.length; out.segsExp = w.o.length + 1;
  // the first segment runs from the outside corner to the first opening's centerline
  const fromA = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]); out.first = L[0]; out.firstExp = ops[0] + t / 2;
  out.offset = Math.abs(south.line[0][1] - south.face[0][1]); out.dxf = c.toDXF().includes(c.fmt(L[0]));
  document.getElementById('top').click(); let lines = 0; c.root.traverse(o => { if (o.userData.strings && o.visible) lines++; }); out.lines = lines;
  const cb = document.getElementById('dstr'); cb.checked = false; cb.dispatchEvent(new Event('change')); let off = 0; c.root.traverse(o => { if (o.userData.strings) off++; }); out.off = off;
  out.saved = c.toJSON().settings.dimensionStrings === false; cb.checked = true; cb.dispatchEvent(new Event('change')); document.getElementById('p3d').click();
  return out;
});
check(r.no === 4 && r.ov.every((v, i) => Math.abs(v - r.ovExp[i]) < 1e-9) && r.ovOff, 'an overall dimension string on each side gives the building\'s outside size, 6 ft outside the face', JSON.stringify(r.ov.map(v => (v * 12).toFixed(3) + '"')));
check(r.n === r.ext && Math.abs(r.sum - r.sumExp) < 1e-9 && r.segs === r.segsExp && Math.abs(r.first - r.firstExp) < 1e-9 && Math.abs(r.offset - 3) < 1e-9, 'exterior dimension strings run corner to corner through each opening centerline, 3 ft outside the wall', `south wall: ${r.segs} segments adding to ${(r.sum * 12).toFixed(3)}"`);
check(r.dxf && r.lines === 1 && r.off === 0 && r.saved, 'dimension strings show in plan view and the DXF, and can be turned off');
check(r.ni === 1 && r.il && r.il.every((v, i) => Math.abs(v - r.ilExp[i]) < 1e-9) && r.idxf, 'an interior string gives the room clear widths on both sides of a partition, finished face to finished face', r.il && r.il.map(v => (v * 12).toFixed(4) + '"').join(' | '));

// ---- wall tool snaps: midpoints and points along walls ----
r = await page.evaluate(() => {
  const c = window.__cad, S = c.S, out = {}; document.getElementById('sample').click();
  document.querySelector('[data-t="wall"]').click();
  const cv = document.querySelector('canvas'), R = cv.getBoundingClientRect();
  const scr = (x, z) => { const v = new c.cam.position.constructor(x, 0, z).project(c.cam); return [R.left + (v.x + 1) / 2 * R.width, R.top + (1 - v.y) / 2 * R.height]; };
  const fire = (x, z) => { const [cx, cy] = scr(x, z); for (const t of ['pointermove', 'pointerdown', 'pointerup']) cv.dispatchEvent(new PointerEvent(t, { clientX: cx, clientY: cy, button: 0, bubbles: true })); cv.dispatchEvent(new MouseEvent('click', { clientX: cx, clientY: cy, button: 0, bubbles: true })); };
  const esc = () => dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
  const n0 = S.walls.length;
  // near the middle of the north wall (0,0)-(30,0), then straight down: a partition starting at the midpoint
  fire(15.08, 0.06); out.k1 = S.snapK; fire(15, 12); esc();
  const w1 = S.walls[n0]; out.a1 = w1 && w1.a.slice();
  // near a point along the north wall: the distance along it rounds to 1/16 in
  fire(7.27, 0.07); out.k2 = S.snapK; fire(7.27, 6); esc();
  const w2 = S.walls[n0 + 1]; out.a2 = w2 && w2.a.slice();
  // the new wall meets the north wall at a T: its end stops at the north wall's inside face
  const E = c.wallEnds(w1), t = c.wallT(S.walls.find(w => w.a[1] === 0 && w.b[1] === 0));
  out.stop = Math.min(...E.a.map(Math.abs)); out.half = t / 2;
  document.querySelector('[data-t="orbit"]') && document.querySelector('[data-t="orbit"]').click();
  return out;
});
check(r.k1 === 'midpoint' && r.a1 && Math.abs(r.a1[0] - 15) < 1e-9 && Math.abs(r.a1[1]) < 1e-9 && Math.abs(r.stop - r.half) < 1e-9, 'the wall tool snaps to a wall\'s midpoint, and a wall started there meets it at a T', JSON.stringify(r.a1));
check(r.k2 === 'on a wall' && r.a2 && Math.abs(r.a2[0] - 87.25 / 12) < 1e-9 && Math.abs(r.a2[1]) < 1e-9, 'the wall tool snaps to a point along a wall, rounded to 1/16 in', JSON.stringify(r.a2));

// ---- extend and trim ----
r = await page.evaluate(() => {
  const c = window.__cad, S = c.S, out = {}; document.getElementById('sample').click();
  const nw = (a, b) => ({ a, b, o: [], h: 8, frame: '2x4', int: 'drywall', ext: 'none', t: null, flip: false });
  const w = nw([5, 8], [12, 8]), x = nw([20, 5], [35, 5]); S.walls.push(w, x); c.rebuild();
  S.wsel = w; document.getElementById('swxb').click(); out.b = w.b.slice(); document.getElementById('swxa').click(); out.a = w.a.slice();
  S.wsel = x; document.getElementById('swtb').click(); out.t = x.b.slice();
  out.corner = c.wallReach(S.walls[0], 'a', false).err || '';
  out.none = c.wallReach(x, 'b', true).err || '';
  return out;
});
check(JSON.stringify(r.b) === '[18,8]' && JSON.stringify(r.a) === '[0,8]', 'extend runs a free wall end to the next wall centerline ahead', `${JSON.stringify(r.a)} to ${JSON.stringify(r.b)}`);
check(JSON.stringify(r.t) === '[30,5]' && /corner/.test(r.corner) && /does not cross/.test(r.none), 'trim pulls a wall end back to the wall it crosses; shared corners are left alone', JSON.stringify(r.t));

// ---- offset walls ----
r = await page.evaluate(() => {
  const c = window.__cad, S = c.S, out = {}; document.getElementById('sample').click();
  const north = S.walls.find(w => w.a[1] === 0 && w.b[1] === 0), t = c.wallT(north);
  S.wsel = north; c.setWall(north); const sel = document.getElementById('swos'); const n0 = S.walls.length;
  const cw = c.wallOffset(north, 10, north.b[0] > north.a[0] ? 'p' : 'm', 'clear');
  out.z = cw.a[1]; out.zExp = 10 + t; out.clear = (cw.a[1] - c.wallT(cw) / 2) - (north.a[1] + t / 2);
  out.noOps = cw.o.length === 0; out.same = cw.frame === north.frame && cw.ext === north.ext && cw.h === north.h;
  const cc = c.wallOffset(north, 10, north.b[0] > north.a[0] ? 'p' : 'm', 'center'); out.zc = cc.a[1];
  // the button adds the copy and selects it
  document.getElementById('swod').value = "10'"; document.getElementById('swor').value = 'clear';
  const opts = [...sel.options].map(o => o.textContent); out.opts = opts; sel.value = [...sel.options].find(o => o.textContent === 'south').value;
  document.getElementById('swof').click(); out.added = S.walls.length === n0 + 1 && S.wsel === S.walls[n0] && Math.abs(S.walls[n0].a[1] - (10 + t)) < 1e-9;
  return out;
});
check(Math.abs(r.z - r.zExp) < 1e-9 && Math.abs(r.clear - 10) < 1e-9 && Math.abs(r.zc - 10) < 1e-9 && r.noOps && r.same, 'an offset copy sits 10 ft clear (face to face) or 10 ft on centers, with the same assembly and no openings', `clear ${(r.clear * 12).toFixed(3)}"`);
check(r.opts.includes('south') && r.opts.includes('north') && r.added, 'the offset sides are named by compass direction and the copy is selected', r.opts.join('/'));

// ---- drawing set: sheets, scales, title block ----
r = await page.evaluate(async () => {
  const c = window.__cad, S = c.S, out = {};
  document.getElementById('sample').click(); S.roof.type = 'gable'; c.rebuild();
  // the plan prints at a known scale: the house's outside width in the plan picture is 30 ft plus one wall thickness
  const t = c.wallT(S.walls[0]), q = c.planShot();
  out.wft = q.wft; out.hft = q.hft;
  // the scale picked is the largest whose printed size fits the drawing area: on Letter and on 11 x 17
  const exp = A => [.5, 3 / 8, .25, 3 / 16, 1 / 8, 3 / 32, 1 / 16].find(k => q.wft * k * 25.4 <= A.w && q.hft * k * 25.4 <= A.h);
  const A = c.sheetArea(); out.scale = c.fitScale(q.wft, q.hft, A)[0]; out.scaleExp = exp(A);
  S.proj = { paper: 'tabloid' }; const A2 = c.sheetArea(); out.scaleT = c.fitScale(q.wft, q.hft, A2)[1]; out.scaleTExp = exp(A2); S.proj = null;
  out.big = c.fitScale(200, 120, A)[1];
  // title block fields save with the project
  const set = (id, v) => { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event('change')); };
  set('pjn', 'Sample addition'); set('pja', '12 Main St'); set('pjp', 'tabloid');
  const j = JSON.stringify(c.toJSON()); c.fromJSON(JSON.parse(j)); out.proj = c.toJSON().settings.project; out.same = j === JSON.stringify(c.toJSON());
  out.tab = c.sheetArea().pw;
  // printing builds one sheet per level plan, the elevations, and the 3D view, each with a title block
  window.print = () => {}; document.getElementById('lvadd').click(); c.S.lv = 0; c.rebuild();
  document.getElementById('prsheet').click(); await new Promise(r => setTimeout(r, 200));
  const sh = document.getElementById('sheet'), pgs = [...sh.querySelectorAll('section.pg')];
  out.pages = pgs.length; out.tbs = sh.querySelectorAll('table.tb').length; out.tbText = pgs[0] && pgs[0].querySelector('table.tb').textContent;
  // the first plan image is sized in mm for its scale
  const img = pgs[0].querySelector('img'); out.imgW = parseFloat(img.style.width); out.pageScale = pgs[0].querySelector('table.tb').textContent.match(/(\d+\/\d+)" = 1'-0"/);
  out.lvAfter = c.S.lv; set('pjp', 'letter'); set('pjn', ''); set('pja', '');
  return out;
});
check(r.scale === r.scaleExp && r.scaleT === '1/4" = 1\'-0"' && r.scaleTExp === .25 && r.big === '1/16" = 1\'-0"', 'drawings print at the largest standard scale that fits the sheet', `sample plan ${r.wft.toFixed(1)} × ${r.hft.toFixed(1)} ft: ${r.scale * 1} in/ft on Letter, ${r.scaleT} on 11 × 17`);
check(r.proj && r.proj.name === 'Sample addition' && r.proj.paper === 'tabloid' && r.same && Math.abs(r.tab - 431.8) < 1e-9, 'title block fields and paper size save with the project');
check(r.pages >= 3 && r.tbs === r.pages && /Sample addition/.test(r.tbText) && /A1 of/.test(r.tbText) && r.pageScale && r.lvAfter === 0, 'the drawing set has a sheet per drawing, each with a numbered title block and its scale', `${r.pages} sheets`);

// ---- porch roof tie-in ----
r = await page.evaluate(() => {
  const c = window.__cad, S = c.S, out = {};
  document.getElementById('sample').click(); S.roof.type = 'gable'; c.rebuild();
  const O = c.slabPoly(c.plan().outlines[0]), zs = Math.max(...O.map(p => p[1]));
  // 7'-6" posts and a 2/12 porch roof reach the south wall above the house rafters, so the porch roof runs on up the house roof
  S.decks = [{ x0: 5, z0: zs, x1: 21, z1: zs + 8, top: -1 / 12, joist: '2x10', sp: 16, boards: 'pt', dir: '', guard: '', roof: 'shed', rp: 2, ph: 7.5 }]; c.rebuild();
  const k = S.decks[0], D = c.deckGeo(k), P = c.porchGeo(k, D), R = c.houseRoof(), F = 7.25 / 12;
  const top = (u, v) => Math.max(...R.secs.map(q => c.secH(q, ...D.P(u, v))));
  const yT = u => P.ye + F + Math.abs(u - P.uL) * P.p;
  out.tie = P.tie; out.gap = Math.max(...P.ends.map(([v, e]) => Math.abs(top(e, v) - yT(e))));
  // the house roof is a plane parallel to the porch edge here, so the tie-in line is straight: every strip ends at the same place
  const e0 = P.ends[0][1]; out.straight = P.ends.every(([, e]) => Math.abs(e - e0) < 1e-6); out.inside = e0 < D.z0;
  // expected: porch top and house top meet where their rise rates close the gap at the wall
  const gapW = yT(P.uH) - top(P.uH, 10), d = gapW / (0.5 - P.p); out.d = d; out.dGot = P.uH - e0;
  out.area = P.area; out.areaExp = (P.uL - e0) * (16 + 2) * Math.hypot(1, P.p);
  out.tieL = P.tieL; out.take = document.getElementById('to').textContent.includes('Porch roof tie-in to the house roof');
  let n = 0; c.root.traverse(o => { if (o.userData.part === 'porchroof') n++; }); out.mesh = n;
  // the earlier 8 ft posts at 3/12 would pass over the ridge before meeting the roof, so that one is flagged and not tied in
  k.rp = 3; k.ph = 8; c.rebuild(); out.noTie = !c.porchGeo(k, c.deckGeo(k)).tie;
  return out;
});
check(r.tie && r.gap < 1 / 192 && r.straight && r.inside && Math.abs(r.d - r.dGot) < 1 / 192, 'a porch roof that reaches the wall above the house rafters carries on and meets the house roof surface', `meets ${(r.dGot * 12).toFixed(2)}" inside the wall line (expected ${(r.d * 12).toFixed(2)}"), off by ${(r.gap * 12).toFixed(4)}"`);
check(Math.abs(r.area - r.areaExp) < 1e-6 && Math.abs(r.tieL - 18) < 1e-6 && r.take && r.mesh === 1 && r.noTie, 'porch tie-in: roof area to the tie-in line, valley length, takeoff row; a porch too high to tie in is not tied', `${r.area.toFixed(1)} sq ft, ${r.tieL} ft of valley`);

// ---- deck stairs ----
r = await page.evaluate(() => {
  const c = window.__cad, S = c.S, out = {};
  document.getElementById('sample').click();
  const O = c.slabPoly(c.plan().outlines[0]), zs = Math.max(...O.map(p => p[1]));
  // deck 4 ft above grade (basement reveal), stair off the south edge, 3 ft wide, centered
  const sel = document.getElementById('fdt'); sel.value = 'basement'; sel.dispatchEvent(new Event('change')); S.fdn.rev = 4; S.fdn.rev = 4;
  S.decks = [{ x0: 5, z0: zs, x1: 17, z1: zs + 10, top: -1 / 12, joist: '2x10', sp: 16, boards: 'pt', dir: '', guard: '', st: { edge: 'z1', w: 3 } }]; c.rebuild();
  const k = S.decks[0], D = c.deckGeo(k), T = D.st, rise = D.top - D.grade;
  out.nr = T.nr; out.nrExp = Math.ceil(rise / (7.75 / 12) - 1e-9); out.rh = T.rh; out.sum = T.rh * T.nr; out.rise = rise; out.run = T.run;
  // the south guard is split around the stair: 12 ft edge less 3 ft stair = 9 ft of guard there
  out.southGuard = D.guardEdges.filter(e => e[0] === 'z1').reduce((a, [, p, q]) => a + Math.hypot(q[0] - p[0], q[1] - p[1]), 0);
  let tr = [], st = 0, rl = 0; c.root.traverse(o => { if (o.userData.dk !== 0) return; if (o.userData.part === 'tread') { o.geometry.computeBoundingBox(); tr.push(o.position.y + o.geometry.boundingBox.max.y); } if (o.userData.part === 'stringer') st++; if (o.userData.rail === 'stairrail') rl++; });
  tr.sort((a, b) => b - a); out.treads = tr.length; out.lowTread = tr[tr.length - 1]; out.grade = D.grade; out.st = st; out.rl = rl;
  out.take = document.getElementById('to').textContent.includes('Stairs to grade: ' + T.nr + ' risers');
  // a stair against the house edge is refused
  S.decks[0].st.edge = 'z0'; c.rebuild(); out.ledgerNone = c.deckGeo(S.decks[0]).st === null; S.decks[0].st.edge = 'z1'; S.decks[0].st.c = 2; c.rebuild();
  const j = JSON.stringify(c.toJSON()); c.fromJSON(JSON.parse(j)); out.same = j === JSON.stringify(c.toJSON()); out.back = c.S.decks[0].st && c.S.decks[0].st.edge === 'z1' && c.S.decks[0].st.c === 2;
  // over 151 in of rise (IRC R311.7.3) the panel says a landing is needed; at 4 ft it does not
  out.lowFlag = c.deckGeo(c.S.decks[0]).st.landing; c.S.ksel = c.S.decks[0]; c.showDeck(); out.lowMsg = /R311\.7\.3/.test(document.getElementById('dki').textContent);
  c.S.fdn.rev = 13; c.rebuild(); const D2 = c.deckGeo(c.S.decks[0]); out.hiFlag = D2.st.landing; out.hiRise = D2.st.rise; c.showDeck(); out.hiMsg = /R311\.7\.3/.test(document.getElementById('dki').textContent); c.S.ksel = null;
  { const T = D2.st, top = D2.top; let land = [], lp = 0, st = 0, tr = 0, lg = 0; c.root.traverse(o => { if (o.userData.dk !== 0) return; const p = o.userData.part;
      if (p === 'landing') { o.geometry.computeBoundingBox(); const b = o.geometry.boundingBox; land.push({ y: o.position.y + b.max.y, dx: b.max.x - b.min.x, dz: b.max.z - b.min.z, z: o.position.z }); }
      if (p === 'landpost') lp++; if (p === 'stringer') st++; if (p === 'tread') tr++; if (o.userData.rail === 'landguard') lg++; });
    const fr = T.flights.map(F => F.n * T.rh), lastZ = D2.z1 + T.run; // the stair runs south (+z) off the z1 edge
    out.L = { lands: T.lands, fr: fr.map(v => +(v * 12).toFixed(2)), land, lp, st, tr, lg, nr: T.nr, rh: T.rh, top, grade: D2.grade, run: T.run, z1: D2.z1,
      take: /Stairs to grade: \d+ risers.*1 landing 3 ft deep on 4 6×6 posts/.test(document.getElementById('to').textContent), msg: /landing 3 ft deep is drawn part way down/.test(document.getElementById('dki').textContent) }; } c.S.fdn.rev = 4; c.rebuild();
  return out;
});
check(r.nr === r.nrExp && r.rh <= 7.75 / 12 + 1e-9 && near(r.sum, r.rise) && near(r.run, (r.nr - 1) * 10 / 12), 'deck stairs have equal risers no taller than 7 3/4 in that add up to the height above grade, with 10 in treads', `${r.nr} risers at ${(r.rh * 12).toFixed(3)}", run ${(r.run * 12).toFixed(1)}"`);
check(!r.lowFlag && !r.lowMsg && r.hiFlag && r.hiMsg, 'a deck stair rising more than 12\'-7" is flagged as needing a landing (IRC R311.7.3)', `${(r.hiRise * 12).toFixed(1)}" rise flagged`);
{ const L = r.L, ld = L.land[0], k = L.lands[0];
  check(L.lands.length === 1 && L.fr.every(v => v <= 151 + 1e-6) && L.land.length === 1 && near(ld.y, L.top - k * L.rh) && near(ld.dz, 3) && near(ld.dx, 3) && L.lp === 4 && L.lg === 2 && L.tr === L.nr - 2 && L.st % 2 === 0 && L.st >= 6 && near(L.run, (L.nr - 2) * 10 / 12 + 3) && L.take && L.msg,
    'a deck stair rising more than 12\'-7" gets a 3 ft landing part way down on four posts, splitting it into flights of 151 in or less, each with its own stringers', JSON.stringify({ lands: L.lands, flights: L.fr, nr: L.nr, landing: ld, run: +(L.run * 12).toFixed(2) })); }
check(r.treads === r.nr - 1 && near(r.lowTread - r.grade, r.rh) && r.st >= 3 && r.rl === 2 && near(r.southGuard, 9) && r.take, 'deck stairs: treads, stringers and handrails are drawn, the guard opens for the stair, and the takeoff lists it', `${r.treads} treads, ${r.st} stringers, ${r.southGuard} ft of guard on that edge`);
check(r.ledgerNone && r.same && r.back, 'no stair against the house; deck stairs save and reopen unchanged');

// ---- turning and straightening a PDF page ----
{
  // a one-page PDF drawn tilted 2 degrees counterclockwise: a 6 x 4 in rectangle with a cross wall, as on a crooked scan
  const th = 2 * Math.PI / 180, cs = Math.cos(th).toFixed(6), sn = Math.sin(th).toFixed(6);
  const body = `q ${cs} ${sn} ${-sn} ${cs} 306 396 cm 4 w 0 0 0 RG -216 -144 432 288 re S -216 0 m 216 0 l S 0 -144 m 0 144 l S Q`;
  const objs = ['<< /Type /Catalog /Pages 2 0 R >>', '<< /Type /Pages /Kids [3 0 R] /Count 1 >>', '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R >>', `<< /Length ${body.length} >>\nstream\n${body}\nendstream`];
  let pdf = '%PDF-1.4\n'; const offs = []; objs.forEach((o, i) => { offs.push(pdf.length); pdf += `${i + 1} 0 obj\n${o}\nendobj\n`; });
  const xref = pdf.length; pdf += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n` + offs.map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('') + `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  await page.evaluate(() => document.getElementById('sample').click());
  await page.setInputFiles('#fpdf', { name: 'tilt.pdf', mimeType: 'application/pdf', buffer: Buffer.from(pdf, 'latin1') });
  let ok = true; try { await page.waitForFunction(() => window.__cad.UL.page === 1 && window.__cad.UL.canvas, null, { timeout: 30000 }); } catch { ok = false; }
  if (!ok) check(false, 'a PDF page can be turned and straightened', 'the PDF did not open (PDF.js not reachable?)');
  else {
    r = await page.evaluate(async () => {
      const U = window.__cad.UL, out = { w0: U.ptW, h0: U.ptH };
      const turn = async (want) => { document.getElementById('pdfrot').click(); await new Promise(f => { const t = setInterval(() => { if ((U.rot || 0) === want && U.canvas) { clearInterval(t); f(); } }, 50); setTimeout(() => { clearInterval(t); f(); }, 10000); }); await new Promise(f => setTimeout(f, 200)); };
      await turn(90); out.r90 = U.rot; out.w90 = U.ptW; out.h90 = U.ptH;
      await turn(180); await turn(270); await turn(0);
      out.back = (U.rot || 0) === 0 && Math.abs(U.ptW - out.w0) < 1e-6;
      // Straighten: a tilted scan is squared automatically, from its linework
      const c0 = U.canvas; document.getElementById('pdfstr').click(); await new Promise(f => { const t = setInterval(() => { if (U.skew && U.canvas !== c0) { clearInterval(t); f(); } }, 50); setTimeout(() => { clearInterval(t); f(); }, 15000); });
      await new Promise(f => setTimeout(f, 200)); out.str = U.skew; out.saved = window.__cad.toJSON().drawing.pages[1].skew; out.left = window.__cad.ulSkew(U.canvas);
      // clicking Straighten again does not turn the page again: it waits for two points along a line instead
      const before = U.skew; document.getElementById('pdfstr').click(); await new Promise(f => setTimeout(f, 1500)); out.again = U.skew === before && window.__cad.S.tool === 'ulstr'; window.__cad.S.tool = 'wall';
      // tag the page: the tag shows on its thumbnail, saves, and keeps wall recognition off pages that are not plans
      const tg = document.getElementById('pdftag'); tg.value = 'elev'; tg.dispatchEvent(new Event('change'));
      out.thumb = document.querySelector('#pdfpages button .ptag').textContent; out.tagSaved = window.__cad.toJSON().drawing.pages[1].tag;
      U.cal = true; document.getElementById('pdfdet').click(); out.refused = /tagged Elevation/.test(document.getElementById('status').textContent);
      const j = JSON.stringify(window.__cad.toJSON()); window.__cad.fromJSON(JSON.parse(j)); out.tagBack = JSON.stringify(window.__cad.toJSON()) === j && window.__cad.UL.saved.pages[1].tag === 'elev';
      tg.value = 'plan'; tg.dispatchEvent(new Event('change')); out.plan = window.__cad.toJSON().drawing.pages[1].tag;
      return out;
    });
    check(r.r90 === 90 && Math.abs(r.w90 - r.h0) < 1e-6 && Math.abs(r.h90 - r.w0) < 1e-6 && r.back, 'a PDF page turns a quarter turn (width and height swap at the same scale) and back', `${r.w0.toFixed(0)} × ${r.h0.toFixed(0)} pt, turned ${r.w90.toFixed(0)} × ${r.h90.toFixed(0)} pt`);
    check(r.thumb === 'Elevation' && r.tagSaved === 'elev' && r.refused && r.tagBack && r.plan === 'plan', 'a page can be tagged (shown on its thumbnail, saved with the project); wall recognition refuses pages tagged other than floor plan', r.thumb);
    check(Math.abs(Math.abs(r.str) - 2) <= 0.06 && Math.abs(r.left) <= 0.06 && r.saved === r.str && r.again, 'Straighten finds a 2° tilt and turns the page square; the turn saves with the page', `turned ${r.str}° clockwise, ${r.left}° left`);
  }
}

// ---- dimension chains on a PDF page ----
r = await page.evaluate(() => {
  const c = window.__cad, D = (v, a, b) => ({ v, m: { a, b, len: Math.hypot(b[0] - a[0], b[1] - a[1]) } });
  // across: 10' + 15' + 10' under a 35' overall (adds up); down: 12' + 8'-6" beside a 20'-0" overall (off by 6 in); a loose 4'
  const h = [D(10, [0, 100], [200, 100]), D(15, [201, 101], [500, 101]), D(10, [500, 100], [700, 99]), D(35, [1, 60], [700, 60])];
  const v = [D(12, [50, 0], [50, 300]), D(8.5, [50, 300], [51, 500]), D(20, [20, 0], [20, 500])], loose = D(4, [800, 800], [880, 800]);
  const C = c.dimChains([...h, ...v, loose], 1000);
  const H = C.find(q => q.dir === 'h'), V = C.find(q => q.dir === 'v');
  // the list on the Drawing panel says which chain does not add up (needs a page open: the PDF test above leaves one)
  let note = '', marked = 0;
  if (c.UL.canvas) { const T = (t, a, b) => ({ text: t, box: { x0: a[0], y0: a[1] - 10, x1: b[0], y1: a[1] }, up: false, conf: 90, m: { a, b, len: Math.hypot(b[0] - a[0], b[1] - a[1]) } });
    c.setDims([T("12'-0\"", [50, 0], [50, 300]), T("8'-6\"", [50, 300], [50, 500]), T("20'-0\"", [20, 0], [20, 500])]);
    note = document.getElementById('dimn').textContent; marked = [...document.querySelectorAll('#dimlist .bad')].filter(e => /chain adds to 20'-6"/.test(e.textContent)).length;
    document.getElementById('dimclose').click(); }
  return { n: C.length, hOk: H && H.ok && H.parts.length === 3 && H.overall === h[3] && Math.abs(H.sum - 35) < 1e-9, vBad: V && !V.ok && Math.abs(V.sum - 20.5) < 1e-9 && V.overall === v[2], note, marked, open: !!c.UL.canvas };
});
check(r.n === 2 && r.hOk && r.vBad && (!r.open || (/1 chain checked against its overall: 1 does not add up/.test(r.note) && r.marked === 3)), 'written dimension chains are checked against the overall dimension that spans them', `${r.n} chains; across adds up, down is 6 in over; ${r.open ? r.marked + " entries marked in the list" : "list not checked (no page open)"}`);

// ---- reading written dimensions ----
r = await page.evaluate(() => {
  const P = window.__cad.dimParse, cases = [["12'-6 1/2\"", 12 + 6.5 / 12], ["12\u2019\u20136\u00bd\u201d", 12 + 6.5 / 12], ["12'-6-1/2\"", 12 + 6.5 / 12], ["1O'-O\"", 10], ["8'-0\"", 8],
    ["6-1/2\"", 6.5 / 12], ["3'-4\u215d\"", 3 + 4.625 / 12], ["5\u2032 3\u20448\u2033", 5 + .375 / 12], ["14' 11 15/16\"", 14 + 11.9375 / 12], ["BEDROOM", null], ["12", null], ["7'-13\"", null]];
  return cases.map(([t, v]) => { const g = P(t); return { t, ok: v === null ? g === null : g !== null && Math.abs(g - v) < 1e-9, g }; });
});
check(r.every(q => q.ok), 'written dimensions read with typographic marks, dashes, single-character and slash fractions, hyphenated inch fractions and O for zero', r.filter(q => !q.ok).map(q => q.t + ' → ' + q.g).join('; ') || `${r.length} cases`);

// ---- walls checked against written dimensions on the page ----
r = await page.evaluate(() => {
  const c = window.__cad, U = c.UL, S = c.S; if (!U.canvas) return { open: false };
  document.getElementById('sample').click(); const t = c.wallT(S.walls[0]), f = U.ftPerPt * U.ptW / U.canvas.width, px = (x, z) => [(x - U.x) / f, (z - U.z) / f];
  const T = (text, A, B) => { const a = px(...A), b = px(...B); return { text, box: { x0: Math.min(a[0], b[0]), y0: Math.min(a[1], b[1]) - 8, x1: Math.max(a[0], b[0]), y1: Math.min(a[1], b[1]) }, up: false, conf: 90, m: { a, b, len: Math.hypot(b[0] - a[0], b[1] - a[1]) } }; };
  // the north wall dimensioned outside face to outside face, as built (30'-7 5/16"); the west wall written 20'-6" outside to outside, 1 5/16 in less than modeled
  c.setDims([T("30'-7 5/16\"", [-t / 2, -3], [30 + t / 2, -3]), T("20'-6\"", [-3, -t / 2], [-3, 20 + t / 2])]);
  const R = c.wallDims(), north = R.find(q => q.w.a[1] === 0 && q.w.b[1] === 0), west = R.find(q => q.w.a[0] === 0 && q.w.b[0] === 0);
  const out = { open: true, nOk: north.d && north.ok, wBad: west.d && !west.ok && Math.abs(west.modeled - (20 + t)) < 1e-9, none: R.filter(q => !q.d).length, note: document.querySelector('#dimwl .note').textContent };
  // take the written figure: the west wall becomes 20'-6" outside to outside
  [...document.querySelectorAll('#dimwl button')].find(b => /^Use /.test(b.textContent)).click();
  const w2 = c.wallDims().find(q => q.w === west.w); out.after = w2.modeled; out.fixed = w2.ok; document.getElementById('dimclose').click(); return out;
});
if (r.open) check(r.nOk && r.wBad && r.none === 3 && Math.abs(r.after - 20.5) < 1e-9 && r.fixed, 'traced walls are checked against the written dimensions on the page; a wall that differs can take the written length', r.note);
else check(false, 'traced walls are checked against the written dimensions on the page', 'no page open');

// ---- angled walls in PDF recognition ----
{
  // a plan at 1/4" = 1'-0" (18 pt per ft): a 12 ft wall across, then a 45 degree bay wall 8 ft long running down from its end;
  // each wall is two lines 6 in (9 pt) apart
  const L = (x0, y0, x1, y1) => `${x0.toFixed(3)} ${y0.toFixed(3)} m ${x1.toFixed(3)} ${y1.toFixed(3)} l S`, k = Math.SQRT1_2, e = [316 + 144 * k, 600 - 144 * k], o = 4.5 * k;
  // a 3 ft window in the bay wall, 2'-6" from its top end: a glazing line down the middle of the wall and a jamb line across at each side
  const at = f => [316 + 18 * f * k, 600 - 18 * f * k], g0 = at(2.5), g1 = at(5.5);
  const body = ['1.5 w 0 0 0 RG', L(100, 604.5, 316, 604.5), L(100, 595.5, 316, 595.5), L(316 + o, 600 + o, e[0] + o, e[1] + o), L(316 - o, 600 - o, e[0] - o, e[1] - o),
    L(g0[0], g0[1], g1[0], g1[1]), L(g0[0] - o, g0[1] - o, g0[0] + o, g0[1] + o), L(g1[0] - o, g1[1] - o, g1[0] + o, g1[1] + o)].join(' ');
  const objs = ['<< /Type /Catalog /Pages 2 0 R >>', '<< /Type /Pages /Kids [3 0 R] /Count 1 >>', '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R >>', `<< /Length ${body.length} >>\nstream\n${body}\nendstream`];
  let pdf = '%PDF-1.4\n'; const offs = []; objs.forEach((q, i) => { offs.push(pdf.length); pdf += `${i + 1} 0 obj\n${q}\nendobj\n`; });
  const xref = pdf.length; pdf += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n` + offs.map(q => String(q).padStart(10, '0') + ' 00000 n \n').join('') + `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  await page.setInputFiles('#fpdf', { name: 'bay.pdf', mimeType: 'application/pdf', buffer: Buffer.from(pdf, 'latin1') });
  let ok = true; try { await page.waitForFunction(() => window.__cad.UL.name === 'bay.pdf' && window.__cad.UL.page === 1 && window.__cad.UL.canvas, null, { timeout: 30000 }); } catch { ok = false; }
  if (!ok) check(false, 'angled walls are recognized on a PDF plan', 'the PDF did not open');
  else {
    r = await page.evaluate(() => {
      const c = window.__cad, U = c.UL; U.ftPerPt = 1 / 18; U.cal = true; const R = c.detectWalls(), W = R.list;
      const ang = W.filter(w => w.px.ang), sq = W.filter(w => !w.px.ang && w.len > 10);
      const a = ang[0], h = sq[0], dir = a && Math.atan2(a.b[1] - a.a[1], a.b[0] - a.a[0]) * 180 / Math.PI;
      // the bay wall's top end meets the square wall's centerline end
      const meet = a && h && Math.min(...[a.a, a.b].flatMap(p => [h.a, h.b].map(q => Math.hypot(p[0] - q[0], p[1] - q[1]))));
      const win = R.ops.find(q => q.u && q.kind === 'window');
      return { n: ang.length, dir, len: a && a.len, t: a && a.t, th: h && h.t, hl: h && h.len, meet, likely: a && a.likely, win: win && win.w, winAt: win && a && Math.hypot(win.c[0] - (a.a[0] + (a.b[0] - a.a[0]) * 4 / a.len), win.c[1] - (a.a[1] + (a.b[1] - a.a[1]) * 4 / a.len)) };
    });
    // accept everything through the panel: the bay wall keeps its angle and gets its window
    await page.evaluate(() => { const c = window.__cad; c.S.walls.splice(0); c.rebuild(); document.getElementById('pdfdet').click(); });
    await page.waitForFunction(() => window.__cad.prop() && window.__cad.prop().list.length, null, { timeout: 30000 });
    const r2 = await page.evaluate(() => { const c = window.__cad, P = c.prop(); P.list.forEach(q => q.on = true); P.ops.forEach(q => q.on = true); document.getElementById('propok').click();
      const w = c.S.walls.find(q => Math.abs(Math.abs(q.b[0] - q.a[0]) - Math.abs(q.b[1] - q.a[1])) < 1e-6 && Math.hypot(q.b[0] - q.a[0], q.b[1] - q.a[1]) > 4);
      return { added: !!w, len: w && Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]), ow: w && w.o.length === 1 ? w.o[0].w : null }; });
    r.added = r2.added; r.alen = r2.len; r.ow = r2.ow;
    check(r.n === 1 && Math.abs(Math.abs(r.dir) % 90 - 45) < 0.5 && Math.abs(r.len - 8) < 0.35 && Math.abs(r.t - r.th) < 1 / 12, 'a 45° wall on a PDF plan is proposed at its angle, length and thickness', r.n ? `${r.dir.toFixed(2)}°, ${(r.len * 12).toFixed(1)}" long, ${(r.t * 12).toFixed(2)}" thick (square wall ${(r.th * 12).toFixed(2)}")` : 'none found');
    check(r.n === 1 && r.meet < 1 / 12, 'the angled wall meets the square wall at the corner', r.n ? `ends ${(r.meet * 12).toFixed(2)}" apart` : '');
    check(Math.abs(r.win - 3) < 0.15 && r.winAt < 0.15 && r.added && Math.abs(r.alen - r.len) < 1 / 16 && Math.abs(r.ow - 3) < 0.15, 'a window in an angled wall is found, and the wall and window are added at the wall\'s angle', `window ${r.win && (r.win * 12).toFixed(1)}" wide, ${r.winAt && (r.winAt * 12).toFixed(1)}" from where drawn; added wall ${r.alen && (r.alen * 12).toFixed(1)}" with a ${r.ow && (r.ow * 12).toFixed(1)}" opening`);
  }
}

// ---- walls at an angle that is not one of the common ones (37 degrees) ----
{
  const th = 37 * Math.PI / 180, cs = Math.cos(th), sn = Math.sin(th), L = (x0, y0, x1, y1) => `${x0.toFixed(3)} ${y0.toFixed(3)} m ${x1.toFixed(3)} ${y1.toFixed(3)} l S`;
  const e = [316 + 144 * cs, 600 - 144 * sn], ox = 4.5 * sn, oy = 4.5 * cs; // 8 ft at 18 pt per ft, the two lines 6 in apart
  const body = ['1.5 w 0 0 0 RG', L(100, 604.5, 316, 604.5), L(100, 595.5, 316, 595.5), L(316 + ox, 600 + oy, e[0] + ox, e[1] + oy), L(316 - ox, 600 - oy, e[0] - ox, e[1] - oy)].join(' ');
  const objs = ['<< /Type /Catalog /Pages 2 0 R >>', '<< /Type /Pages /Kids [3 0 R] /Count 1 >>', '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R >>', `<< /Length ${body.length} >>\nstream\n${body}\nendstream`];
  let pdf = '%PDF-1.4\n'; const offs = []; objs.forEach((q, i) => { offs.push(pdf.length); pdf += `${i + 1} 0 obj\n${q}\nendobj\n`; });
  const xref = pdf.length; pdf += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n` + offs.map(q => String(q).padStart(10, '0') + ' 00000 n \n').join('') + `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  await page.setInputFiles('#fpdf', { name: 'bay37.pdf', mimeType: 'application/pdf', buffer: Buffer.from(pdf, 'latin1') });
  let ok = true; try { await page.waitForFunction(() => window.__cad.UL.name === 'bay37.pdf' && window.__cad.UL.page === 1 && window.__cad.UL.canvas, null, { timeout: 30000 }); } catch { ok = false; }
  if (!ok) check(false, 'a wall at an uncommon angle is recognized on a PDF plan', 'the PDF did not open');
  else {
    r = await page.evaluate(() => {
      const c = window.__cad, U = c.UL; U.ftPerPt = 1 / 18; U.cal = true; const R = c.detectWalls(), W = R.list, ang = W.filter(w => w.px.ang), sq = W.filter(w => !w.px.ang && w.len > 10);
      const a = ang[0], h = sq[0], dir = a && Math.atan2(a.b[1] - a.a[1], a.b[0] - a.a[0]) * 180 / Math.PI;
      const meet = a && h && Math.min(...[a.a, a.b].flatMap(p => [h.a, h.b].map(q => Math.hypot(p[0] - q[0], p[1] - q[1]))));
      return { n: ang.length, dir, len: a && a.len, t: a && a.t, th: h && h.t, meet, deg: a && a.px.ang, likely: a && a.likely, all: ang.map(w => [w.px.ang, +w.len.toFixed(2), w.likely]) };
    });
    check(r.n === 1 && Math.abs(Math.abs(r.dir) % 180 - 37) < 0.5 && Math.abs(r.len - 8) < 0.35 && Math.abs(r.t - r.th) < 1 / 12 && r.meet < 1 / 12 && r.likely,
      'a wall at an angle that is not one of the common ones (37°) is found from the page\'s edge directions, at its angle, length and thickness, meeting the square wall', r.n ? `${JSON.stringify(r.all)} found; ${r.dir.toFixed(2)}° (searched at ${r.deg}°), ${(r.len * 12).toFixed(1)}" long, ${(r.t * 12).toFixed(2)}" thick, ends ${(r.meet * 12).toFixed(2)}" apart` : 'none found');
  }
}

// ---- chimney crickets ----
r = await page.evaluate(() => {
  const c = window.__cad, S = c.S; document.getElementById('sample').click(); S.roof.type = 'gable';
  // a 3 ft wide chimney on the north slope (ridge along x at z = 10): upslope is +z, so the cricket sits behind its z = 5 face
  S.roof.items = [{ kind: 'chim', x: 10, z: 4, w: 3, d: 2, top: null, mat: 'brick' }, { kind: 'chim', x: 22, z: 15, w: 2, d: 2, top: null, mat: 'brick' }]; c.rebuild();
  const P = c.pens(), K = P[0].crk, s0 = c.rs()[0], p = s0.p1, at = (x, z) => c.secH(s0, x, z);
  let mesh = 0; c.root.traverse(o => { if (o.userData.cricket) mesh++; });
  return { cr: P[0].cricket, narrow: !P[1].cricket && !P[1].crk, ridge: K && K.ridge, h: K && K.h, hExp: 1.5 * p, r1: K && K.R1[1] - at(10, 5), r2: K && K.R2[1] - at(10, 6.5), r2z: K && K.R2[2], a: K && K.A[1] - at(8.5, 5), mesh, area: K && K.area };
});
check(r.cr && r.narrow && Math.abs(r.ridge - 1.5) < 1e-9 && Math.abs(r.h - r.hExp) < 1e-9 && Math.abs(r.r1 - r.hExp) < 1e-6 && Math.abs(r.r2) < 1e-6 && Math.abs(r.r2z - 6.5) < 1e-9 && Math.abs(r.a) < 1e-6 && r.mesh === 1,
  'a chimney wider than 30" gets a cricket at the roof pitch: level ridge half the chimney width long, meeting the roof at its end', `ridge ${(r.ridge * 12).toFixed(2)}", ${(r.h * 12).toFixed(3)}" high at the chimney, ${r.area && r.area.toFixed(2)} sq ft`);

// ---- scope for stairs ----
r = await page.evaluate(() => {
  const c = window.__cad, S = c.S; document.getElementById('sample').click(); document.getElementById('lvadd').click(); S.lv = 0;
  const st = { x: 5, z: 10, dir: 0, w: 3, tread: 10, maxr: 7.75 }; S.levels[0].stairs = [st]; c.rebuild();
  const T = () => document.getElementById('to').textContent, meshes = () => { let n = 0; c.root.traverse(o => { if (o.isMesh && o.userData.si === 0) n++; }); return n; };
  const out = { newPriced: /Stair from/.test(T()), m0: meshes() };
  st.scope = 'existing'; c.rebuild(); out.exist = !/Stair from/.test(T()) && /Existing to remain, not priced[^]*1 stair/.test(T());
  st.scope = 'demo'; c.rebuild(); out.demo = /Remove 1 stair/.test(T()) && !/Stair from/.test(T());
  S.phase = 'after'; c.rebuild(); out.afterHidden = meshes() === 0; S.phase = 'all'; c.rebuild(); out.allShown = meshes() > 0;
  const j = JSON.stringify(c.toJSON()); out.saved = /"scope":"demo"/.test(j); c.fromJSON(JSON.parse(j)); out.back = c.S.levels[0].stairs[0].scope === 'demo' && JSON.stringify(c.toJSON()) === j;
  return out;
});
check(r.newPriced && r.m0 > 0 && r.exist && r.demo && r.afterHidden && r.allShown && r.saved && r.back, 'stairs carry a scope: only new stairs are priced, existing ones are listed, demolished ones priced as removal and hidden in the after view; saved with the project', JSON.stringify(r));

// ---- scope for roof sections ----
r = await page.evaluate(() => {
  const c = window.__cad, S = c.S; document.getElementById('sample').click(); S.roof.type = 'gable'; c.rebuild();
  // the roof section panel opens (its function was shadowed by the building section's until this change)
  document.getElementById('rsec').click(); const panel = !document.getElementById('secp').hidden && /^Roof section/.test(document.getElementById('sech').textContent); document.getElementById('secdone').click();
  // an L: the 30 x 20 house with a 12 x 10 wing to the south at its east end
  const proto = JSON.parse(JSON.stringify(S.walls[0])); proto.o = []; const P = [[0, 0], [30, 0], [30, 30], [18, 30], [18, 20], [0, 20]];
  S.levels[0].walls = P.map((p, i) => Object.assign(JSON.parse(JSON.stringify(proto)), { a: p.slice(), b: P[(i + 1) % P.length].slice() })); S.levels[0].rooms = []; c.rebuild();
  const RS = c.rs(), out = { n: RS.length, panel }; if (RS.length < 2) return out;
  const all = c.roofCalc(RS), parts = RS.map(q => c.roofCalc(RS, new Set([q])));
  out.sumA = parts.reduce((a, q) => a + q.area, 0) - all.area; out.sumE = parts.reduce((a, q) => a + q.eave, 0) - all.eave; out.sumV = parts.reduce((a, q) => a + q.valley, 0) - all.valley;
  // mark the main house's section existing: only the wing is priced as new roofing
  const big = RS.reduce((m, q) => (q.r.x1 - q.r.x0) * (q.r.z1 - q.r.z0) > (m.r.x1 - m.r.x0) * (m.r.z1 - m.r.z0) ? q : m); S.roof.cur = big.k;
  const sel = document.getElementById('ssc'); sel.value = 'existing'; sel.dispatchEvent(new Event('change'));
  const T = document.getElementById('to').textContent, wing = parts[RS.indexOf(RS.find(q => q !== big))];
  out.label = /Roof surface \(1 of 2 sections, new work\)/.test(T); out.area = (T.match(/new work\)(\d+) sq ft/) || [])[1]; out.areaExp = Math.round(wing.area); out.kept = /Existing to remain, not priced[^]*1 roof section/.test(T);
  const j = JSON.stringify(c.toJSON()); c.fromJSON(JSON.parse(j)); out.back = JSON.stringify(c.toJSON()) === j && /"scope":"existing"/.test(j);
  document.getElementById('secdone').click(); return out;
});
check(r.n === 2 && r.panel && Math.abs(r.sumA) < 1e-6 && Math.abs(r.sumE) < 1e-6 && Math.abs(r.sumV) < 1e-6, 'roof quantities split by section add back up to the whole roof; the roof section panel opens', `area ${r.sumA}, eaves ${r.sumE}, valleys ${r.sumV}`);
check(r.label && +r.area === r.areaExp && r.kept && r.back, 'a roof section marked existing is left out of the new roofing and listed as existing; saved with the project', `new roof ${r.area} sq ft (wing alone ${r.areaExp})`);

// ---- scope for floor framing ----
r = await page.evaluate(() => {
  const c = window.__cad, S = c.S; document.getElementById('sample').click(); document.getElementById('lvadd').click(); document.getElementById('lvcopy').click(); c.rebuild();
  const T = () => document.getElementById('to').textContent, out = { priced: /floor framing, /.test(T()) && /subfloor \(/.test(T()) };
  const sel = document.getElementById('lvfs'); sel.value = 'existing'; sel.dispatchEvent(new Event('change'));
  out.kept = !/floor framing, /.test(T()) && /Existing to remain, not priced[^]*1 floor framing level/.test(T());
  const j = JSON.stringify(c.toJSON()); c.fromJSON(JSON.parse(j)); out.back = c.S.levels[1].fs === 'existing' && JSON.stringify(c.toJSON()) === j;
  return out;
});
check(r.priced && r.kept && r.back, 'an upper level\'s floor framing and subfloor can be marked existing: listed, not priced, and saved', JSON.stringify(r));

// ---- rails around stair landings ----
r = await page.evaluate(() => {
  const c = window.__cad, S = c.S; document.getElementById('sample').click(); document.getElementById('lvadd').click(); S.lv = 0;
  const run = st => { S.levels[0].stairs = [st]; c.rebuild(); const G = c.stairGeo(0, st), M = []; c.root.traverse(o => { if (o.isMesh && o.userData.rail && o.userData.rail.startsWith('land')) M.push(o); }); return { G, M }; };
  const out = {};
  // L turning left, guard on the right (the outside of the turn): from the first flight's guard end to the far corner, then to the second flight
  { const st = { x: 5, z: 10, dir: 0, w: 3, tread: 10, maxr: 7.75, turn: 'l', at: 7, rr: 'guard' }, { G, M } = run(st), [F1, F2] = G.flights, v = 1.5 - 1.75 / 12, H = 3;
    const A = F1.P(F1.m * G.t, v), C = F2.P(0, v), rails = M.filter(o => o.userData.rail === 'landrail'), mid = (p, q, y) => [(p[0] + q[0]) / 2, y, (p[1] + q[1]) / 2];
    const B = [A[0] + G.d[0] * ((C[0] - A[0]) * G.d[0] + (C[1] - A[1]) * G.d[1]), A[1] + G.d[1] * ((C[0] - A[0]) * G.d[0] + (C[1] - A[1]) * G.d[1])];
    const want = [mid(A, B, G.landH + H), mid(B, C, G.landH + H)], has = p => rails.some(o => { const q = o.getWorldPosition(new o.position.constructor()); return Math.hypot(q.x - p[0], q.y - p[1], q.z - p[2]) < 1e-6; });
    const need = [[A, B], [B, C]].reduce((n, [p, q]) => n + Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) * 12 / 5.375) - 1, 0);
    out.L = { need, rails: rails.length, at: want.every(has), newels: M.filter(o => o.userData.rail === 'landnewel').length, bal: M.filter(o => o.userData.rail === 'landbaluster').length };
    // the inside of the turn (left) gets nothing, and a stair without a turn has no landing rail
    out.inside = run({ ...st, rr: undefined, rl: 'guard' }).M.length; out.straight = run({ ...st, turn: undefined }).M.length; }
  // U turning left, guard on the right: around both far corners
  { const { M } = run({ x: 5, z: 6, dir: 0, w: 3, tread: 10, maxr: 7.75, turn: 'ul', at: 7, rr: 'guard' }); out.U = { rails: M.filter(o => o.userData.rail === 'landrail').length, newels: M.filter(o => o.userData.rail === 'landnewel').length }; }
  return out;
});
check(r.L.rails === 3 && r.L.at && r.L.newels === 1 && r.L.bal === r.L.need && r.inside === 0 && r.straight === 0 && r.U.rails === 4 && r.U.newels === 2, 'the guard on the outside of a turn runs on around the landing to the next flight (L: one corner, U: two)', JSON.stringify(r));

// ---- countertop runs ----
r = await page.evaluate(() => {
  const c = window.__cad, S = c.S; document.getElementById('sample').click();
  // along the north wall, facing south: base 2 ft, sink base 3 ft, dishwasher 2 ft side by side, then a gap, then a 2 ft base
  const mk = (t, x, w) => ({ t, x, z: 1.5, r: 0, w, d: 2, h: 34.5 / 12, m: 0, ...(t === 'dw' ? {} : { fin: 'white' }), top: 'quartz' });
  S.levels[0].fx = [mk('base', 2, 2), mk('sinkbase', 4.5, 3), mk('dw', 7, 2), mk('base', 12, 2)]; c.rebuild();
  const R = c.ctRuns(S.levels[0].fx), big = R.find(q => q.items.length === 3);
  let tops = 0, runTop = null; c.root.traverse(o => { if (o.userData.ctrun) { tops++; runTop = o; } });
  const T = document.getElementById('to').textContent;
  // a different top or facing breaks the run
  S.levels[0].fx[2].top = 'laminate'; const split = c.ctRuns(S.levels[0].fx).length;
  return { runs: R.length, len: big && big.len, depth: big && big.depth, tops, w: runTop && runTop.geometry.parameters.width, x: runTop && runTop.position.x, row: /Quartz countertop \(18\.8 sq ft; 2 runs 7'-0", 2'-0"\)/.test(T), T: (T.match(/Quartz countertop[^$]*?\)/) || [''])[0], split };
});
check(r.runs === 2 && Math.abs(r.len - 7) < 1e-9 && Math.abs(r.depth - 25 / 12) < 1e-9 && r.tops === 1 && Math.abs(r.w - 7) < 1e-9 && Math.abs(r.x - 4.5) < 1e-9 && r.row && r.split === 3, 'cabinets and a dishwasher side by side share one countertop; the takeoff lists the runs', r.T);

// ---- corner and filler cabinets ----
r = await page.evaluate(() => {
  const c = window.__cad, S = c.S; document.getElementById('sample').click();
  // a corner cabinet in the northwest corner (3 x 3 ft), then a 3 in filler and a 2 ft base along the north wall
  const mk = (t, x, z, w, d) => ({ t, x, z, r: 0, w, d, h: 34.5 / 12, m: 0, fin: 'white', top: 'quartz' }), t0 = c.wallT(S.walls[0]) / 2;
  S.levels[0].fx = [mk('corner', t0 + 1.5, t0 + 1.5, 3, 3), mk('filler', t0 + 3.125, t0 + 1, .25, 2), mk('base', t0 + 4.25, t0 + 1, 2, 2)]; c.rebuild();
  const R = c.ctRuns(S.levels[0].fx), T = document.getElementById('to').textContent;
  let doors = 0; c.root.traverse(o => { if (o.isMesh && o.userData.fi === 1 && Math.abs(o.geometry.parameters.depth - .06) < 1e-9) doors++; });
  return { runs: R.map(q => q.items.length).sort().join(','), base: /Base cabinets \(2'-3"\)/.test(T), corner: /Corner base cabinets/.test(T), fillerDoors: doors, opts: [...document.querySelectorAll('#fxt option')].map(o => o.value).filter(v => v === 'corner' || v === 'filler').length };
});
check(r.runs === '1,2' && r.base && r.corner && r.fillerDoors === 0 && r.opts === 2, 'corner base cabinets and filler strips: the filler joins the run beside it (no doors), the deeper corner cabinet keeps its own top; both are in the takeoff', JSON.stringify(r));

// ---- interior doors and baseboard ----
r = await page.evaluate(() => {
  const c = window.__cad, S = c.S; document.getElementById('sample').click();
  const T = document.getElementById('to').textContent, ext = S.walls.find(w => c.extSide(w)), part = S.walls.find(w => !c.extSide(w)), t = c.wallT(ext), ti = c.wallT(part);
  const doors = S.walls.flatMap(w => w.o.filter(o => o.type === 'door').map(o => ({ w: o.w, ex: !!c.extSide(w) })));
  // two rooms either side of the partition at x = 18, inside finished faces
  const h = 20 - t, per = 2 * (18 - t / 2 - ti / 2 + h) + 2 * (12 - t / 2 - ti / 2 + h), net = per - doors.reduce((a, d) => a + d.w * (d.ex ? 1 : 2), 0);
  const got = +(T.match(/Baseboard \((\d+) ft/) || [])[1];
  return { rooms: S.levels[0].rooms.length, ex: doors.filter(d => d.ex).length, int: doors.filter(d => !d.ex).length, rowE: /Exterior doors \(1\)/.test(T), rowI: /Interior doors, prehung, generic \(1\)/.test(T), got, net };
});
check(r.rooms === 2 && r.ex === 1 && r.int === 1 && r.rowE && r.rowI && r.got >= Math.round(r.net) && r.got <= Math.round(r.net * 1.25), 'doors in interior walls are priced as interior doors; baseboard runs the room perimeters less the doors', `baseboard ${r.got} ft ordered for ${r.net.toFixed(2)} ft net`);

// ---- hip ends at their own pitch ----
r = await page.evaluate(() => {
  const c = window.__cad, S = c.S; document.getElementById('sample').click(); S.roof.type = 'hip'; S.roof.sec = {}; c.rebuild();
  const before = c.rs()[0], A0 = c.roofCalc(c.rs()).area;
  S.roof.cur = before.k; c.rebuild(); const sel = document.getElementById('sp2'); sel.value = '12'; sel.dispatchEvent(new Event('change'));
  const s = c.rs()[0], R = c.roofCalc(c.rs()), B = s.B, L = B * s.p / s.pe, tot = (s.u1 - s.u0) * (s.e2 - s.e1);
  const want = 2 * B * L * Math.hypot(1, s.pe) + (tot - 2 * B * L) * Math.hypot(1, s.p);
  const x = s.along === 'x', h = (u, v) => c.secH(s, x ? u : v, x ? v : u);
  const info = document.getElementById('seci').textContent, saved = JSON.parse(JSON.stringify(c.toJSON ? c.toJSON() : {})).roof;
  document.getElementById('secdone').click();
  return { pe: s.pe * 12, p: s.p * 12, endOver: (s.ru0 - s.T / 2 - s.u0) * 12, wantOver: s.o * 12 / 2, areaErr: Math.abs(R.area - want) / want, area: R.area, want, A0,
    hip: R.hip, wantHip: 4 * Math.hypot(B, L, B * s.p), eaveEnd: Math.abs(h(s.u0, s.cv) - s.ye1), ridgeEnd: Math.abs(h(s.r0, s.vr) - s.yt), level: Math.abs(h(s.u0 + 1e-9, s.e1) - h(s.u0 + 3, s.e1)), info, saved: saved && JSON.stringify(saved.sections) };
});
check(r.pe === 12 && r.p === 6 && Math.abs(r.endOver - r.wantOver) < 1e-6 && r.areaErr < 0.002 && Math.abs(r.hip - r.wantHip) < 1e-6 && r.eaveEnd < 1e-9 && r.ridgeEnd < 1e-9 && r.level < 1e-9 && /ends 12\/12/.test(r.info) && /"pitche":12/.test(r.saved),
  'hip ends take their own pitch: level fascia with a shorter end overhang, ends meet the ridge, area and hip lengths match hand figures', `area ${r.area.toFixed(2)} vs ${r.want.toFixed(2)} sq ft (6/12 all round ${r.A0.toFixed(2)}), hips ${r.hip.toFixed(3)} ft, end overhang ${r.endOver.toFixed(3)}"`);

// ---- attic rooms: floor area by headroom ----
r = await page.evaluate(() => {
  const c = window.__cad, S = c.S; document.getElementById('sample').click(); S.roof.type = 'gable'; S.roof.sec = {};
  S.walls.forEach(w => { w.h = 3; }); const m = S.rooms[0]; m.vault = true; c.rebuild();
  const s = c.rs()[0], P = c.rnet(m), xs = P.map(p => p[0]), zs = P.map(p => p[1]), X = Math.max(...xs) - Math.min(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
  // rafter underside rises from each eave toward the ridge at z = 10: solve for the line where it reaches h
  const under = z => (z <= s.vr ? s.ye1 + (z - s.e1) * s.p1 : s.ye2 + (s.e2 - z) * s.p2) - 7.25 / 12;
  const band = h => { const a = s.e1 + (h + 7.25 / 12 - s.ye1) / s.p1, b = s.e2 - (h + 7.25 / 12 - s.ye2) / s.p2; return Math.max(0, Math.min(b, z1) - Math.max(a, z0)) * X; };
  const hd = c.headroom(m);
  S.rsel = m; const cb = document.getElementById('rmvt'); cb.checked = true; cb.dispatchEvent(new Event('change')); const note = document.getElementById('rmci').textContent; S.rsel = null;
  // a room that is not vaulted, or a full-height level, reports nothing
  delete m.vault; const none = c.headroom(m) === null; m.vault = true; S.walls.forEach(w => { w.h = 8; }); c.rebuild(); const tall = c.headroom(m);
  return { a5: hd.a5, w5: band(5), a7: hd.a7, w7: band(7), area: hd.area, lo: hd.lo, loExp: under(z0), none, tallLo: tall && tall.lo, note };
});
check(Math.abs(r.a5 - r.w5) < 0.01 * r.w5 && Math.abs(r.a7 - r.w7) < 0.01 * r.w7 && near(r.lo, r.loExp, 0.25 * 0.5) && r.none && r.tallLo >= 7 && /sq ft has 5' or more/.test(r.note) && /R304\.3/.test(r.note),
  'an attic room reports its floor area with 5 ft and 7 ft headroom under the rafters (IRC R304.3/R305.1 figures)', `5' ${r.a5.toFixed(1)} sq ft (hand ${r.w5.toFixed(1)}), 7' ${r.a7.toFixed(1)} (hand ${r.w7.toFixed(1)}) of ${r.area.toFixed(1)}; lowest ${(r.lo * 12).toFixed(1)}"`);

// ---- fireplaces: hearth extension from the firebox opening ----
r = await page.evaluate(() => {
  const c = window.__cad, S = c.S; document.getElementById('sample').click();
  const f = c.newFx('fireplace', 9, 2, 0); S.levels[0].fx.push(f); S.fsel = f; c.rebuild(); c.showFx();
  const ext = (k) => { let b = null; c.root.traverse(o => { if (o.userData.hearth) { o.geometry.computeBoundingBox(); const bb = o.geometry.boundingBox; b = { w: bb.max.x - bb.min.x, d: bb.max.z - bb.min.z, t: bb.max.y - bb.min.y }; } }); return b; };
  const big = ext(), info1 = document.getElementById('fxi').textContent, T = document.getElementById('to').textContent;
  const w = document.getElementById('fxopw'); w.value = '30"'; w.dispatchEvent(new Event('change')); const hh = document.getElementById('fxoph'); hh.value = '24"'; hh.dispatchEvent(new Event('change'));
  const small = ext(), info2 = document.getElementById('fxi').textContent;
  const j = JSON.stringify(c.toJSON()); c.fromJSON(JSON.parse(j)); const back = c.S.levels[0].fx.find(q => q.t === 'fireplace'); S.fsel = null;
  return { big, small, info1, info2, row: /Masonry fireplace allowance \(1\)/.test(T) && /Hearth extensions[^)]*5'-0" × 1'-8"/.test(T), back: back && back.ow === 2.5 && back.oh === 2 };
});
check(near(r.big.w, 5) && near(r.big.d, 20 / 12) && near(r.big.t, 2 / 12) && near(r.small.w, 2.5 + 16 / 12) && near(r.small.d, 16 / 12) && /R1001\.10/.test(r.info1) && /5\.0 sq ft/.test(r.info2) && r.row && r.back,
  'a fireplace draws its hearth extension from the opening size (20" × 12" sides at 6 sq ft and over, else 16" × 8") and is priced as an allowance; opening saved', JSON.stringify({ big: r.big, small: r.small }));

// ---- ceiling drywall ----
r = await page.evaluate(() => {
  const c = window.__cad, S = c.S; document.getElementById('sample').click(); S.roof.type = 'gable'; S.roof.sec = {}; c.rebuild();
  const T0 = document.getElementById('to').textContent;
  const A = S.rooms.reduce((a, m) => a + Math.abs(c.parea(c.rnet(m))), 0), m = S.rooms[0], Am = Math.abs(c.parea(c.rnet(m)));
  const flat = (T0.match(/Ceiling drywall, ½ in \((\d+) sheets; (\d+) sq ft\)/) || []).slice(1).map(Number);
  S.walls.forEach(w => { w.h = 3; }); m.vault = true; c.rebuild(); const T1 = document.getElementById('to').textContent;
  const vault = (T1.match(/Ceiling drywall, ½ in \((\d+) sheets; (\d+) sq ft, (\d+) of it sloped under vaults\)/) || []).slice(1).map(Number);
  const ins = +(T1.match(/Ceiling insulation under the roof, generic \((\d+) sq ft\)/) || [])[1];
  const paint = +(T0.match(/Interior paint, walls and ceilings \((\d+) sq ft\)/) || [])[1], wallsP = S.rooms.reduce((a, q) => { const P = c.rnet(q); return a + P.reduce((t, p, i) => { const n = P[(i + 1) % P.length]; return t + Math.hypot(n[0] - p[0], n[1] - p[1]); }, 0) * 8; }, 0);
  return { A, Am, flat, vault, other: A - Am, ins, paint, paintExp: Math.round(wallsP + A) };
});
check(r.flat[1] === Math.round(r.A) && r.flat[0] === Math.ceil(r.A / 32 * 1.1) && Math.abs(r.vault[2] - r.Am * Math.hypot(1, .5)) <= 2 && Math.abs(r.vault[1] - (r.vault[2] + r.other)) <= 1 && r.ins === r.vault[1] && Math.abs(r.paint - r.paintExp) <= 1,
  'ceiling drywall and top-level ceiling insulation: flat ceilings by room area, a vault by its sloped area (6/12: × 1.118)', JSON.stringify(r));

// ---- walls that follow the roof are counted by their real area ----
r = await page.evaluate(() => {
  const c = window.__cad, S = c.S; document.getElementById('sample').click(); S.roof.type = 'gable'; S.roof.sec = {};
  const w0 = S.walls.find(w => !c.extSide(w)), cross = { ...w0, a: [15, 1], b: [15, 19], h: 30, o: [], rt: true }; S.walls.push(cross); c.rebuild();
  const s = c.rs()[0], F = 7.25 / 12, half = (z0, z1) => (z1 - z0) * (s.ye1 - F + ((z0 + z1) / 2 - s.e1) * s.p1); // rafter underside is linear each side of the ridge
  const far = (z0, z1) => (z1 - z0) * (s.ye2 - F + (s.e2 - (z0 + z1) / 2) * s.p2), want = half(1, s.vr) + far(s.vr, 19), got = c.wallGross(cross, 0), plain = c.wallGross(w0, 0);
  const T1 = document.getElementById('to').textContent; delete cross.rt; c.rebuild(); const T2 = document.getElementById('to').textContent;
  const sheets = T => +(T.match(/½ in drywall \((\d+) sheets\)/) || [])[1];
  return { got, want, plain, plainExp: c.wlen(w0) * w0.h, s1: sheets(T1), s2: sheets(T2) };
});
check(Math.abs(r.got - r.want) < 0.05 && Math.abs(r.plain - r.plainExp) < 1e-9 && r.s1 < r.s2, 'a wall whose top follows the roof is counted by the area under the rafters, not its full height', `${r.got.toFixed(2)} sq ft (hand ${r.want.toFixed(2)}); drywall ${r.s1} sheets against ${r.s2} at full height`);

// ---- skylight shafts ----
r = await page.evaluate(() => {
  const c = window.__cad, S = c.S; document.getElementById('sample').click(); S.roof.type = 'gable'; S.roof.sec = {};
  // a 2 x 4 ft skylight (4 ft up the slope) on the 6/12 north slope over the flat 8 ft ceiling of the Living room
  const ceilSq = () => { const T = document.getElementById('to').textContent; return [+(T.match(/Ceiling insulation under the roof, generic \((\d+) sq ft/) || [])[1], +(T.match(/Ceiling drywall, ½ in \(\d+ sheets; (\d+) sq ft/) || [])[1]]; };
  S.roof.items = []; c.rebuild(); const before = ceilSq();
  S.roof.items = [{ kind: 'sky', x: 10, z: 5, w: 2, l: 4 }]; c.rebuild(); const after = ceilSq(), noted = /skylight openings deducted/.test(document.getElementById('to').textContent);
  const s = c.rs()[0], P = c.pens()[0], it = S.roof.items[0], sh = c.skyShaft(it, P), run = 4 / Math.hypot(1, .5), F = 7.25 / 12, ceil = Math.min(...S.walls.map(w => w.h));
  const h = z => s.ye1 + (z - s.e1) * s.p1 - F - ceil, h0 = h(5 - run / 2), h1 = h(5 + run / 2);
  const want = 2 * (h0 + h1) / 2 * 2 + run * h0 + run * h1; // the two 2 ft sides are trapezoids, the up- and downslope sides rectangles
  const T = document.getElementById('to').textContent, row = /Skylight shafts, plumb \(1; (\d+) sq ft of drywall/.test(T);
  S.rooms[0].vault = true; c.rebuild(); const none = c.skyShaft(it, c.pens()[0]) === null;
  return { area: sh && sh.area, want, row, none, h0, h1, before, after, plan: sh && sh.plan, noted };
});
check(r.area && Math.abs(r.area - r.want) < 1e-6 && r.row && r.none && r.noted && [0, 1].every(k => Math.abs(r.before[k] - r.after[k] - r.plan) <= 1), 'a skylight over a flat ceiling gets a plumb shaft from the ceiling to the rafters, counted as drywall, and its ceiling opening is deducted from ceiling drywall and insulation; none under a vault', `${r.area && r.area.toFixed(2)} sq ft (hand ${r.want.toFixed(2)}), shaft ${(r.h0 * 12).toFixed(1)}" to ${(r.h1 * 12).toFixed(1)}" deep; ceiling ${r.before} → ${r.after} sq ft (opening ${r.plan && r.plan.toFixed(2)})`);

// ---- dormer front windows ----
r = await page.evaluate(() => {
  const c = window.__cad, S = c.S; document.getElementById('sample').click(); S.roof.type = 'gable'; S.roof.sec = {}; S.roof.items = []; const pitch0 = S.pitch; S.pitch = 12; c.rebuild();
  let s = c.rs()[0]; const V = s.w1 + 3, Y0 = s.ye1 + (V - s.e1) * s.p1, F = 7.25 / 12, d = { x: 15, z: V, w: 5, fh: Y0 - F + 4.5, p: 8, style: 'gable' };
  S.roof.dorm = [d]; c.rebuild(); const wallsNo = c.dp()[0].walls, win0 = (document.getElementById('to').textContent.match(/Windows(\d+)/) || [])[1];
  d.ww = 2.5; d.wh = 2.5; c.rebuild(); const P = c.dp()[0], T = document.getElementById('to').textContent;
  let glass = 0; c.root.traverse(o => { if (o.isMesh && o.userData.di === 0 && o.material && o.material.transparent) glass++; });
  const out = { win: P.win, sill: P.win && P.win.sill, sillExp: 4.5 - F - .75 - 2.5, cut: wallsNo - P.walls, row: /Dormer windows, generic \(30" × 30" RO\)/.test(T), n0: +win0, n1: +(T.match(/Windows(\d+)/) || [])[1], glass };
  const j = JSON.stringify(c.toJSON()); c.fromJSON(JSON.parse(j)); out.back = c.S.roof.dorm[0].ww === 2.5 && c.S.roof.dorm[0].wh === 2.5;
  const sq = c.openSchedule().find(q => q.dormer); out.sched = sq && sq.mark === 'W6' && sq.uw === null && Math.abs(sq.w - 2.5) < 1e-9 && /Window \(dormer\)/.test(c.schedHTML());
  out.elev = ['north', 'south', 'east', 'west'].filter(k => c.elevMarks(k).opens.some(q => q.mark === 'W6' && Math.abs(q.y1 - P.win.y1) < 1e-9));
  out.schedSill = sq && Math.abs(sq.sill - P.win.y0) < 1e-9; // one storey on the ground: the roof level's floor is at 0
  const d2 = c.S.roof.dorm[0]; d2.wh = 3; c.rebuild(); out.low = c.dp()[0].winErr; d2.wh = 2.5; d2.ww = 4.5; c.rebuild(); out.wide = c.dp()[0].winErr;
  c.S.pitch = pitch0; return out;
});
check(r.win && Math.abs(r.sill - r.sillExp) < 1e-9 && Math.abs(r.cut - 6.25) < 1e-9 && r.row && r.n1 === r.n0 + 1 && r.glass >= 1 && r.back && /sill/.test(r.low || '') && /wider/.test(r.wide || '') && r.sched && r.schedSill && r.elev.length === 1 && r.elev[0] === 'north',
  'a dormer can have a front window: head 9 in below the plate, refused when its sill is under 6 in above the roof or it leaves under 6 in each side; counted, priced, in the schedule and marked on the one elevation it faces, saved', JSON.stringify({ sill: r.sill && (r.sill * 12).toFixed(3), n: [r.n0, r.n1], elev: r.elev }));

// ---- opening dimensions to rough-opening edges ----
r = await page.evaluate(() => {
  const c = window.__cad, S = c.S; document.getElementById('sample').click();
  const cb = document.getElementById('dsro'), D0 = c.dimStrings().filter(q => !q.interior && !q.overall), w = D0.find(q => q.w.o.length).w;
  cb.checked = true; cb.dispatchEvent(new Event('change'));
  const q = c.dimStrings().find(x => !x.interior && !x.overall && x.w === w), L = q.text.map(x => x.len), o = w.o.slice().sort((a, b) => a.x - b.x)[0];
  const saved = c.toJSON().settings.openingDimensions; cb.checked = false; cb.dispatchEvent(new Event('change'));
  return { segs: L.length, segsExp: 2 * w.o.length + 1, roW: L[1], roExp: o.w, sum: L.reduce((a, b) => a + b, 0), sum0: D0.find(x => x.w === w).text.reduce((a, b) => a + b.len, 0), saved, after: c.dimStrings().find(x => !x.interior && !x.overall && x.w === w).text.length };
});
check(r.segs === r.segsExp && Math.abs(r.roW - r.roExp) < 1e-9 && Math.abs(r.sum - r.sum0) < 1e-9 && r.saved === 'edges' && r.after === r.segsExp - (r.segsExp - 1) / 2,
  'openings can be dimensioned to their rough-opening edges: each opening reads its RO width and the string still adds up', `${r.segs} segments, first opening ${(r.roW * 12).toFixed(3)}"`);

// ---- three or more walls at one point ----
r = await page.evaluate(() => {
  const c = window.__cad, S = c.S; document.getElementById('sample').click();
  // split the south wall (z = 0) at x = 18, where the partition already meets it, so three walls share that point
  const south = S.walls.find(w => w.a[1] === 0 && w.b[1] === 0), part = S.walls.find(w => w.a[0] === 18 && w.b[0] === 18), t = c.wallT(south);
  const [x0, x1] = [south.a[0], south.b[0]], s1 = { ...south, b: [18, 0], o: [] }, s2 = { ...south, a: [18, 0], b: [x1, 0], o: [] };
  S.walls.splice(S.walls.indexOf(south), 1, s1, s2); const pEnd = part.a[1] === 0 ? 'a' : 'b';
  const E1 = c.wallEnds(s1), E2 = c.wallEnds(s2), P = c.wallEnds(part);
  // a + junction: a 2x4 wall carrying the partition's line on outside the house makes a fourth wall at the point
  const out4 = { ...part, a: [18, 0], b: [18, -6], o: [] }; S.walls.push(out4); const P4 = c.wallEnds(part), Q4 = c.wallEnds(out4), F1 = c.wallEnds(s1);
  return { t, e1: E1.b, e2: E2.a, len1: 18, p: P[pEnd], p4: P4[pEnd], q4: Q4.a, f1: F1.b, plen: c.wlen(part), pEnd };
});
const pAt = r.pEnd === 'a' ? r.t / 2 : r.plen - r.t / 2;
check(near(r.e1[0], 18) && near(r.e1[1], 18) && near(r.e2[0], 0) && near(r.e2[1], 0) && near(r.p[0], pAt) && near(r.p[1], pAt),
  'three walls at one point: the straight pair runs through flush and the third butts into its face', `partition end ${(r.p[0] * 12).toFixed(3)}" from its start`);
check(near(r.f1[0], 18) && near(r.p4[0], pAt) && near(r.q4[0], r.t / 2),
  'a + junction: the thicker (exterior) pair runs through and both partitions butt into it');

// ---- U stair with a gap between the flights ----
r = await page.evaluate(() => {
  const c = window.__cad, S = c.S; document.getElementById('sample').click(); document.getElementById('lvadd').click(); S.lv = 0;
  const U = { x: 5, z: 4, dir: 0, w: 3, tread: 10, maxr: 7.75, turn: 'ul', rl: 'guard', gap: 0.5 }; S.levels[0].stairs = [U]; c.rebuild();
  const G = c.stairGeo(0, U), F2 = G.flights[1], area = P => Math.abs(P.reduce((a, p, i) => { const q = P[(i + 1) % P.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0) / 2);
  const last = F2.P(F2.m * G.t - G.t / 2, 0), side = (last[0] - U.x) * G.ac[0] + (last[1] - U.z) * G.ac[1];
  const f1 = (G.k1 - 1) * G.t, f2 = (G.n - 1 - G.k1) * G.t, expectArea = (f1 + U.w) * U.w + (U.w + f2) * (U.w + U.gap);
  const L = G.land, lw = Math.hypot(L[2][0] - L[1][0], L[2][1] - L[1][1]); let gr = 0, gb = 0; c.root.traverse(o => { if (o.userData.rail === 'gaprail') gr++; if (o.userData.rail === 'gapbaluster') gb++; });
  const j = JSON.stringify(c.toJSON()); c.fromJSON(JSON.parse(j)); const back = c.S.levels[0].stairs[0].gap;
  return { side, sideExp: -(U.w + U.gap), area: area(G.foot), expectArea, lw, lwExp: 2 * U.w + U.gap, gr, gb, back };
});
check(Math.abs(r.side - r.sideExp) < 1e-9 && Math.abs(r.area - r.expectArea) < 1e-9 && Math.abs(r.lw - r.lwExp) < 1e-9 && r.gr === 1 && r.gb >= 1 && r.back === 0.5,
  'a U stair can have a gap between its flights: the second flight moves over, the landing and stairwell widen, a guard crosses the gap at the landing; saved', JSON.stringify(r));

// ---- hip framing: hip, king and jack rafters ----
r = await page.evaluate(() => {
  const c = window.__cad, S = c.S; document.getElementById('sample').click(); S.roof.type = 'hip'; S.roof.sec = {}; c.rebuild();
  const cb = document.getElementById('frm'); cb.checked = true; cb.dispatchEvent(new Event('change'));
  const s = c.rs()[0], M = { hip: [], hipking: [], hipjack: [] }; c.root.traverse(o => { if (M[o.userData.frame]) M[o.userData.frame].push(o); });
  // a hip runs from an eave corner to the ridge end: plan legs B and B (45° at equal pitch), rise B·p
  const B = s.vr - s.e1, hipL = Math.hypot(B, s.r0 - s.u0, B * s.p1), lens = M.hip.map(o => o.userData.len);
  // every jack's top lands on a hip line: plan distance from the hip line under 1/16 in
  const bad = []; const onHip = M.hipjack.every(o => { const e = new THREE.Vector3(o.userData.len / 2, 0, 0).applyQuaternion(o.quaternion).add(o.position), f = o.position.clone().multiplyScalar(2).sub(e), top = e.y > f.y ? e : f;
    const u = s.along === 'x' ? top.x : top.z, v = s.along === 'x' ? top.z : top.x, du = Math.min(Math.abs(u - s.u0), Math.abs(s.u1 - u)), dv = Math.min(Math.abs(v - s.e1), Math.abs(s.e2 - v)); const ok = Math.abs(du - dv) < 1 / 192 + .01; if (!ok && bad.length < 3) bad.push([u, v, du, dv, s.u0, s.u1, s.e1, s.e2]); return ok; });
  cb.checked = false; cb.dispatchEvent(new Event('change'));
  return { hips: M.hip.length, king: M.hipking.length, jacks: M.hipjack.length, hipErr: Math.max(...lens.map(l => Math.abs(l - hipL))), hipL, onHip, bad };
});
check(r.hips === 4 && r.king === 2 && r.jacks > 20 && r.hipErr < 1e-6 && r.onHip, 'the framing view draws hip rafters corner to ridge, king commons and jack rafters that land on the hips', JSON.stringify(r));

// ---- ceiling joists in the framing view ----
r = await page.evaluate(() => {
  const c = window.__cad, S = c.S; document.getElementById('sample').click(); S.roof.type = 'gable'; S.roof.sec = {}; c.rebuild();
  const cb = document.getElementById('frm'), on = () => { cb.checked = true; cb.dispatchEvent(new Event('change')); }, off = () => { cb.checked = false; cb.dispatchEvent(new Event('change')); };
  const J = () => { const A = []; c.root.traverse(o => { if (o.userData.frame === 'cjoist') A.push(o); }); return A; };
  on(); const all = J(), s = c.rs()[0], top = Math.min(...all.map(o => o.position.y)), span = Math.max(...all.map(o => o.geometry.parameters.width)); off();
  // vault the Living room (x 0..18): joists stop there
  S.rooms[0].vault = true; on(); const some = J(), inLiving = some.filter(o => o.position.x > .5 && o.position.x < 17.5).length; // the end joist on the gable wall's plate stays off(); delete S.rooms[0].vault;
  return { n: all.length, plateY: top - 7.25 / 24, H: s.H1, span, spanExp: s.w2 - s.w1, n2: some.length, inLiving };
});
check(r.n >= 20 && Math.abs(r.plateY - r.H) < 1e-6 && Math.abs(r.span - r.spanExp) < 1e-6 && r.n2 > 0 && r.n2 < r.n && r.inLiving === 0,
  'the framing view draws ceiling joists on the plates across the building, parallel to the rafters, and none over a vaulted room', JSON.stringify(r));

// ---- floor joists in the framing view ----
r = await page.evaluate(() => {
  const c = window.__cad, S = c.S; document.getElementById('sample').click(); document.getElementById('lvadd').click();
  const up = S.levels[1]; S.levels[0].walls.forEach(w => up.walls.push({ ...w, a: w.a.slice(), b: w.b.slice(), o: [] })); up.holes = [{ pts: [[20, 5], [24, 5], [24, 9], [20, 9]] }];
  const cb = document.getElementById('frm'); cb.checked = true; cb.dispatchEvent(new Event('change'));
  const J = [], R = []; c.root.traverse(o => { if (o.userData.frame === 'fjoist') J.push(o); if (o.userData.frame === 'rim') R.push(o); });
  let tr = 0, hd = 0; c.root.traverse(o => { if (o.userData.frame === 'trimmer') tr++; if (o.userData.frame === 'fheader') hd++; });
  const w = new THREE.Vector3(), inHole = J.filter(o => { o.getWorldPosition(w); const p = o.geometry.parameters, half = p.width / 2; return w.x > 20.1 && w.x < 23.9 && Math.abs(w.z - 7) < 2 - .1 && p.depth > p.width; }).length;
  const dz = J.map(o => o.geometry.parameters.height)[0], top = (() => { const o = J[0]; o.getWorldPosition(w); return w.y + dz / 2; })();
  cb.checked = false; cb.dispatchEvent(new Event('change'));
  return { n: J.length, rims: R.length, depth: dz, depthExp: up.fd - .75 / 12, top, topExp: up.elev - .75 / 12, runsZ: J.every(o => o.geometry.parameters.depth > o.geometry.parameters.width), inHole, tr, hd };
});
check(r.n > 20 && r.rims === 2 && Math.abs(r.depth - r.depthExp) < 1e-9 && Math.abs(r.top - r.topExp) < 1e-6 && r.runsZ && r.inHole === 0 && r.tr >= 4 && r.hd >= 4,
  'the framing view draws an upper floor\'s joists at 16 in across its shorter span, under the subfloor, stopping at openings framed with doubled trimmers and headers, with rim joists', JSON.stringify(r));

// ---- gable-end studs in the framing view ----
r = await page.evaluate(() => {
  const c = window.__cad, S = c.S; document.getElementById('sample').click(); S.roof.type = 'gable'; S.roof.sec = {}; c.rebuild();
  const cb = document.getElementById('frm'); cb.checked = true; cb.dispatchEvent(new Event('change'));
  const G = []; c.root.traverse(o => { if (o.userData.frame === 'gstud') G.push(o); }); const s = c.rs()[0];
  // the tallest gable stud stands under the ridge: from the plate to the rafter underside there
  const tall = Math.max(...G.map(o => o.userData.len)), tallExp = s.yt - 7.25 / 12 - s.H1, ends = new Set(G.map(o => Math.round(o.position.x))).size;
  const fit = G.every(o => { const top = o.position.y + o.userData.len / 2; return Math.abs(top - (c.secH(s, o.position.x, o.position.z) - 7.25 / 12)) < 1e-6; });
  cb.checked = false; cb.dispatchEvent(new Event('change')); S.roof.type = 'hip'; c.rebuild(); cb.checked = true; cb.dispatchEvent(new Event('change'));
  let hip = 0; c.root.traverse(o => { if (o.userData.frame === 'gstud') hip++; }); cb.checked = false; cb.dispatchEvent(new Event('change'));
  return { n: G.length, ends, tall, tallExp, fit, hip };
});
check(r.n >= 24 && r.ends === 2 && r.tall <= r.tallExp + 1e-9 && r.tall > r.tallExp - 1 && r.fit && r.hip === 0, 'the framing view stands gable-end studs on each end wall\'s plate up to the rafter underside (none on a hip roof)', JSON.stringify(r));

// ---- valley rafters in the framing view ----
r = await page.evaluate(() => {
  const c = window.__cad, S = c.S; document.getElementById('sample').click(); S.roof.type = 'gable'; S.roof.sec = {};
  // the L house: 30 x 20 with a 12 x 10 wing to the south at its east end
  const proto = JSON.parse(JSON.stringify(S.walls[0])); proto.o = []; const P = [[0, 0], [30, 0], [30, 30], [18, 30], [18, 20], [0, 20]];
  S.levels[0].walls = P.map((p, i) => Object.assign(JSON.parse(JSON.stringify(proto)), { a: p.slice(), b: P[(i + 1) % P.length].slice() })); S.levels[0].rooms = []; c.rebuild();
  const cb = document.getElementById('frm'); cb.checked = true; cb.dispatchEvent(new Event('change'));
  const V = []; c.root.traverse(o => { if (o.userData.frame === 'valley') V.push(o); }); const RS = c.rs();
  const ends = V.map(o => { const e = new THREE.Vector3(o.userData.len / 2, 0, 0).applyQuaternion(o.quaternion), a = o.position.clone().add(e), b = o.position.clone().sub(e); return a.y > b.y ? [b, a] : [a, b]; });
  // both ends of each valley lie on the main roof's rafter line (its surface less the fascia depth used for rafter centerlines)
  const top = (x, z) => Math.max(...RS.map(s => c.secH(s, x, z))), F = 7.25 / 12;
  const err = Math.max(...ends.flat().map(p => Math.abs(p.y + F / 2 - top(p.x, p.z))));
  const tot = c.rcalc().valley, sum = V.reduce((a, o) => a + o.userData.len, 0);
  cb.checked = false; cb.dispatchEvent(new Event('change'));
  return { n: V.length, err, sum, tot };
});
check(r.n === 2 && r.err < 0.02 && Math.abs(r.sum - r.tot) < 0.5, 'the framing view draws a valley rafter each side where a wing\'s roof ties into the main roof, along the valley line', JSON.stringify(r));

// ---- stud counts from the framing layout ----
r = await page.evaluate(() => {
  const c = window.__cad, S = c.S; document.getElementById('sample').click(); S.roof = null; c.rebuild();
  // a plain 30 ft wall: studs every 16 in from the start (0, 16, ... 352 in = 23 studs) plus the end stud = 24
  const plain = { ...S.walls[0], a: [0, 40], b: [30, 40], o: [] }, n30 = c.studCount(plain, 0).n;
  const T = document.getElementById('to').textContent, got = [...T.matchAll(/2×(\d) studs \((\d+), from the framing layout\)/g)].reduce((a, m) => a + +m[2], 0);
  const backers = S.walls.reduce((a, w) => a + c.wallFraming(w).filter(m => m.k === 'backer').length, 0), want = S.walls.reduce((a, w) => a + c.studCount(w, 0).n, 0), hdr = /Door and window headers, doubled \((\d+) ft/.test(T);
  return { n30, got, want, hdr, backers };
});
check(r.n30 === 24 && r.got === r.want && r.hdr && r.backers === 8, 'the takeoff counts studs from the framing layout (a plain 30 ft wall: 24; one backing stud at each of 4 corners, two at each of 2 T\'s) and lists the door and window headers', JSON.stringify(r));

// ---- reading a foundation plan's walls: footings, extension and dimension lines, closely spaced windows ----
{
  // 1/4" = 1'-0" (18 pt per ft), a 30 x 20 ft outline of 8 in walls drawn as filled pieces with heavy outlines. Around them, what a real
  // foundation plan has: dashed footings 4 in outside and inside each face, a thin extension line along the top wall's face running past both
  // corners, and two dimension lines 6 in apart broken by their labels (12'-0", 18'-0", 30'-0"). In the top wall, three 28 1/2 in windows with
  // 6 in of wall between them (the pieces are shorter than a foot) and a 6 ft sliding door drawn as two offset panels
  const X0 = 126, Y0 = 126, F = 18, W = 30 * F, H = 20 * F, T = 12, o = [];
  const piece = (x, y, w, h) => o.push(`0.85 g 0 0 0 RG 1.1 w ${x} ${y} ${w} ${h} re B`), thin = (x0, y0, x1, y1, w = .5) => o.push(`${w} w 0 0 0 RG ${x0} ${y0} m ${x1} ${y1} l S`);
  piece(X0, Y0, W, T); piece(X0, Y0, T, H); piece(X0 + W - T, Y0, T, H);
  const yt = Y0 + H - T, win = 28.5 / 12 * F, mul = .5 * F, seg = []; let x = X0;
  const put = w => { piece(x, yt, w, T); x += w; }, gap = (w, k) => { seg.push([x, x + w, k]); x += w; };
  put(4 * F); gap(win, 'w'); put(mul); gap(win, 'w'); put(mul); gap(win, 'w'); put(4 * F); gap(6 * F, 's'); put(X0 + W - x);
  seg.forEach(([a, b, k]) => { if (k === 'w') [yt, yt + T, yt + T / 2 - 1.5, yt + T / 2 + 1.5].forEach(y => thin(a, y, b, y, .65)); else { const l = (b - a) * .6; thin(a, yt + T / 2 + 2, a + l, yt + T / 2 + 2, .65); thin(b - l, yt + T / 2 - 2, b, yt + T / 2 - 2, .65); } });
  thin(X0 - 30, Y0 + H, X0 + W + 30, Y0 + H, .45);
  o.push('[6 3] 0 d'); thin(X0 - 6, Y0 - 6, X0 + W + 6, Y0 - 6, .45); thin(X0 - 6, Y0 + H + 6, X0 + W + 6, Y0 + H + 6, .45); thin(X0 - 6, Y0 - 6, X0 - 6, Y0 + H + 6, .45); thin(X0 + W + 6, Y0 - 6, X0 + W + 6, Y0 + H + 6, .45);
  thin(X0 + T + 6, Y0 + T + 6, X0 + W - T - 6, Y0 + T + 6, .45); thin(X0 + T + 6, Y0 + T + 6, X0 + T + 6, Y0 + H - T - 6, .45); thin(X0 + W - T - 6, Y0 + T + 6, X0 + W - T - 6, Y0 + H - T - 6, .45); o.push('[] 0 d');
  const dl = (y, parts) => { let x = X0; parts.forEach(([ft, lab]) => { const w = ft * F, m = x + w / 2; thin(x, y, m - 16, y, .45); thin(m + 16, y, x + w, y, .45); thin(x - 3, y - 3, x + 3, y + 3, .45); thin(x + w - 3, y - 3, x + w + 3, y + 3, .45);
    o.push(`BT /F1 7 Tf ${m - 12} ${y - 2.5} Td (${lab}) Tj ET`); x += w; }); };
  dl(Y0 - 40, [[12, "12'-0\""], [18, "18'-0\""]]); dl(Y0 - 49, [[30, "30'-0\""]]);
  const body = o.join('\n'), objs = ['<< /Type /Catalog /Pages 2 0 R >>', '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 792 612] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>', `<< /Length ${body.length} >>\nstream\n${body}\nendstream`, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'];
  let pdf = '%PDF-1.4\n'; const offs = []; objs.forEach((q, i) => { offs.push(pdf.length); pdf += `${i + 1} 0 obj\n${q}\nendobj\n`; });
  const xref = pdf.length; pdf += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n` + offs.map(q => String(q).padStart(10, '0') + ' 00000 n \n').join('') + `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  await page.evaluate(() => { const c = window.__cad; c.S.walls.splice(0); c.rebuild(); });
  await page.setInputFiles('#fpdf', { name: 'fdn.pdf', mimeType: 'application/pdf', buffer: Buffer.from(pdf, 'latin1') });
  let ok = true; try { await page.waitForFunction(() => window.__cad.UL.name === 'fdn.pdf' && window.__cad.UL.page === 1 && window.__cad.UL.canvas && window.__cad.UL.vec, null, { timeout: 30000 }); } catch { ok = false; }
  if (!ok) check(false, 'a foundation plan\'s walls are read past its footings, extension and dimension lines', 'the PDF did not open');
  else {
    await page.evaluate(() => { const U = window.__cad.UL; U.ftPerPt = 1 / 18; U.cal = true; document.getElementById('pdfdet').click(); });
    await page.waitForFunction(() => window.__cad.prop() && window.__cad.prop().list.length, null, { timeout: 30000 });
    r = await page.evaluate(() => { const P = window.__cad.prop(), L = P.list.filter(w => w.likely);
      return { t: L.map(w => w.t * 12), tot: L.reduce((a, w) => a + w.len, 0), dimL: P.list.filter(w => w.dim && w.likely).length, dims: P.list.filter(w => w.dim).length,
        win: P.ops.filter(q => q.kind === 'window').map(q => [q.w * 12, q.on]), sl: P.ops.filter(q => q.style === 'sliding').map(q => q.w * 12), pocket: P.ops.filter(q => q.style === 'pocket').length }; });
    // centerline: 2 x 29'-4" + 2 x 19'-4" = 97'-4", less three 28 1/2" windows and the 6 ft door = 84'-2 3/8"
    const want = 2 * (29 + 1 / 3) + 2 * (19 + 1 / 3) - 3 * 28.5 / 12 - 6;
    check(r.t.length >= 6 && r.t.every(t => Math.abs(t - 8) < .6), 'on a foundation plan every preselected wall is the 8 in wall, not a 4 in pair of a wall face and its dashed footing', r.t.map(t => t.toFixed(1)).join(', '));
    check(Math.abs(r.tot - want) < .1, 'the preselected walls are the whole outline less its openings, including the 6 in pieces between closely spaced windows', `${r.tot.toFixed(3)} ft, expected ${want.toFixed(3)}`);
    check(r.dims >= 2 && r.dimL === 0, 'dimension lines broken by their labels are recognized and never preselected', `${r.dims} dimension-line pairs, ${r.dimL} preselected`);
    check(r.win.length === 3 && r.win.every(([w, on]) => Math.abs(w - 28.5) < .6 && on), 'three 28 1/2 in windows are found between the short pieces of wall', JSON.stringify(r.win));
    check(r.sl.length === 1 && Math.abs(r.sl[0] - 72) < .6 && !r.pocket, 'a sliding door is a 6 ft sliding door, and an extension line along the wall face does not make a pocket door', JSON.stringify(r));
  }
}

// ---- a path that pdf.js splits across operations ----
{
  // pdf.js can hand one path over as several constructPath operations (a lone moveTo, then its lines and closePath, when the operator list is
  // cut into chunks between them, as on a real foundation plan). The rectangle's four sides must come out, not three sides and a diagonal
  r = await page.evaluate(async () => {
    const c = window.__cad, L = window.pdfjsLib, O = L.OPS, ops = [[O.setLineWidth, [1.1]], [O.constructPath, [[O.moveTo], [132.5, 141.64]]],
      [O.constructPath, [[O.lineTo, O.lineTo, O.lineTo, O.closePath], [132.5, 91, 120.5, 91, 120.5, 141.64]]], [O.eoFillStroke, []]];
    const fake = { getOperatorList: async () => ({ fnArray: ops.map(q => q[0]), argsArray: ops.map(q => q[1]) }) };
    const V = await c.pdfVec(fake, { transform: [1, 0, 0, 1, 0, 0], width: 612, height: 792 });
    return V.segs.map(q => q.slice(0, 4));
  });
  const side = (x0, y0, x1, y1) => r.some(q => (Math.abs(q[0] - x0) + Math.abs(q[1] - y0) + Math.abs(q[2] - x1) + Math.abs(q[3] - y1)) < .01);
  check(r.length === 4 && side(132.5, 141.64, 132.5, 91) && side(120.5, 141.64, 132.5, 141.64) && r.every(q => Math.abs(q[0] - q[2]) < .01 || Math.abs(q[1] - q[3]) < .01),
    'a rectangle that pdf.js splits into a moveTo and then its lines keeps all four sides, with no diagonal', JSON.stringify(r));
}

// ---- flattening a photographed sheet ----
{
  // a 36 x 28 ft rectangle (with a partition at 12 ft) drawn through a perspective, as a phone photo of a sheet would show it.
  // PDF can't draw perspective, so the corners are mapped point by point and joined with straight lines (straight lines stay straight)
  const C = [[150, 640], [470, 680], [500, 170], [110, 220]];   // PDF points (y up) of the rectangle's corners 0,0 / 36,0 / 36,28 / 0,28
  const H = (() => { const src = [[0, 0], [36, 0], [36, 28], [0, 28]], A = [], b = []; for (let i = 0; i < 4; i++) { const [x, y] = src[i], [u, v] = C[i]; A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]); b.push(u); A.push([0, 0, 0, x, y, 1, -v * x, -v * y]); b.push(v); }
    for (let c = 0; c < 8; c++) { let p = c; for (let r = c + 1; r < 8; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r; [A[c], A[p]] = [A[p], A[c]]; [b[c], b[p]] = [b[p], b[c]]; for (let r = 0; r < 8; r++) if (r !== c) { const f = A[r][c] / A[c][c]; for (let k = c; k < 8; k++) A[r][k] -= f * A[c][k]; b[r] -= f * b[c]; } }
    return b.map((v, i) => v / A[i][i]).concat(1); })();
  const M = (x, y) => { const w = H[6] * x + H[7] * y + 1; return [((H[0] * x + H[1] * y + H[2]) / w).toFixed(2), ((H[3] * x + H[4] * y + H[5]) / w).toFixed(2)]; };
  const seg = (a, b) => `${M(...a).join(' ')} m ${M(...b).join(' ')} l S`;
  const body = `3 w 0 0 0 RG ${seg([0, 0], [36, 0])} ${seg([36, 0], [36, 28])} ${seg([36, 28], [0, 28])} ${seg([0, 28], [0, 0])} ${seg([12, 0], [12, 10])} ${seg([0, 10], [12, 10])}`;
  const objs = ['<< /Type /Catalog /Pages 2 0 R >>', '<< /Type /Pages /Kids [3 0 R] /Count 1 >>', '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R >>', `<< /Length ${body.length} >>\nstream\n${body}\nendstream`];
  let pdf = '%PDF-1.4\n'; const offs = []; objs.forEach((o, i) => { offs.push(pdf.length); pdf += `${i + 1} 0 obj\n${o}\nendobj\n`; });
  const xref = pdf.length; pdf += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n` + offs.map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('') + `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  await page.evaluate(() => document.getElementById('sample').click());
  await page.setInputFiles('#fpdf', { name: 'photo.pdf', mimeType: 'application/pdf', buffer: Buffer.from(pdf, 'latin1') });
  let ok = true; try { await page.waitForFunction(() => window.__cad.UL.name === 'photo.pdf' && window.__cad.UL.page === 1 && window.__cad.UL.canvas && window.__cad.UL.vec, null, { timeout: 30000 }); } catch { ok = false; }
  if (!ok) check(false, 'a photographed sheet can be flattened', 'the PDF did not open (PDF.js not reachable?)');
  else {
    // corners in page fractions (page y runs down), picked clockwise on screen; then the other way round
    const F = C.map(([x, y]) => [x / 612, 1 - y / 792]);
    const run = async (order, w, h) => {
      await page.evaluate(() => document.getElementById('pdfflat').click()); await page.waitForFunction(() => !window.__cad.UL.flat && !window.__cad.UL.fbusy && window.__cad.S.tool === 'ulflat', null, { timeout: 30000 });
      const A = await page.evaluate(([F, w, h]) => { const U = window.__cad.UL; U.fq = F.map(([fx, fy]) => [U.x + fx * U.ptW * U.ftPerPt, U.z + fy * U.ptH * U.ftPerPt]); const a = U.fq[0].slice();
        document.getElementById('pdfpwx').value = w; document.getElementById('pdfpwy').value = h; document.getElementById('pdfpgo').click(); return a; }, [order.map(i => F[i]), w, h]);
      await page.waitForFunction(() => window.__cad.UL.flat, null, { timeout: 30000 }); await page.waitForTimeout(200);
      // the flattened page read at paper points (feet from the first corner picked, x along the rectangle's clockwise side: the app puts either picking order in that frame)
      return page.evaluate(([A, sw]) => { const U = window.__cad.UL, c = U.canvas, g = c.getContext('2d'), k = c.width / (U.ptW * U.ftPerPt);
        const dk = ([x, y]) => { if (sw) [x, y] = [y, x]; const d = g.getImageData(Math.round((A[0] + x - U.x) * k), Math.round((A[1] + y - U.z) * k), 1, 1).data; return d[0] < 128; };
        return { on: [[18, 0], [36, 14], [18, 28], [0, 20], [12, 5], [6, 10]].map(dk), off: [[18, 14], [14, 5], [6, 12], [30, 6], [2, 2]].map(dk), cal: U.cal, P: U.saved.pages[1].persp }; }, [A, false]);
    };
    // PDF corners C go counterclockwise on screen (y flips), so 0,3,2,1 is clockwise there
    const a = await run([0, 1, 2, 3], "36'", "28'"), b = await run([0, 3, 2, 1], "28'", "36'");
    const j = await page.evaluate(() => { const c = window.__cad, d = c.toJSON(); return JSON.stringify(d.drawing.pages[1].persp); });
    check(a.cal && a.on.every(Boolean) && !a.off.some(Boolean) && b.on.every(Boolean) && !b.off.some(Boolean) && j && JSON.parse(j).w > 0,
      'a sheet photographed at an angle is flattened from four picked corners and the rectangle\'s written size: lines land at their paper positions within an inch, in either picking order, calibrated and saved with the project', JSON.stringify({ a, b }));
    await page.evaluate(() => document.getElementById('pdfflatx').click()); await page.waitForFunction(() => !window.__cad.UL.flat, null, { timeout: 30000 });
    r = await page.evaluate(() => !window.__cad.UL.cal && !window.__cad.UL.saved.pages[1].persp);
    check(r, 'Undo flatten shows the page as photographed again, uncalibrated');
  }
}

// ---- render quality and the drawing set's paper, scale and sheets ----
{
  await page.evaluate(() => document.getElementById('sample').click());
  r = await page.evaluate(async () => {
    const $ = id => document.getElementById(id), out = {}, vw = $('view').getBoundingClientRect().width;
    $('ptq').value = 'draft'; $('ptgo').click(); await new Promise(f => setTimeout(f, 300));
    out.draft = $('pt').width === Math.max(1, Math.round(vw * Math.min(.5, 640 / vw))) && / of 32 samples/.test($('ptn').textContent); $('ptclose').click();
    $('ptq').value = 'final'; $('ptgo').click(); await new Promise(f => setTimeout(f, 300));
    out.final = $('pt').width === Math.max(1, Math.round(vw * Math.min(2, 3200 / vw))) && / of 4096 samples/.test($('ptn').textContent); $('ptclose').click(); $('ptq').value = 'std';
    const c = window.__cad, sc = c.ptScene(); out.gloss = sc.mats.some(m => m.rough < .5) && sc.mats.some(m => m.metal > .5);
    const il = $('ilights'); if (!il.checked) il.click(); await new Promise(f => setTimeout(f, 100));
    let n = 0; c.root.traverseVisible(o => { if (o.isPointLight) n++; }); out.lights = [c.ptScene().lights.length, n]; if (il.checked) il.click();
    return out;
  });
  check(r.draft && r.final && r.gloss && r.lights[0] > 0 && r.lights[0] === r.lights[1], 'path-traced render quality: Draft at half size (32 samples), Final at twice the size (4096); glossy and metal materials and the room lights reach the tracer', JSON.stringify(r));
  r = await page.evaluate(async () => {
    const $ = id => document.getElementById(id), out = {}; window.print = () => { window.__pr = (window.__pr || 0) + 1; };
    const pick = (id, v) => { $(id).value = v; $(id).dispatchEvent(new Event('change')); };
    const run = async () => { window.__pr = 0; $('prsheet').click(); for (let i = 0; i < 400 && !window.__pr; i++) await new Promise(f => setTimeout(f, 50)); const sh = $('sheet');
      return { css: (sh.querySelector('style') || {}).textContent || '', pages: [...sh.querySelectorAll('section.pg .tb')].map(t => t.textContent), sched: !!sh.querySelector('table.sched'), tk: !!sh.querySelector('table.tk'), w: (sh.querySelector('section.pg img') || {}).naturalWidth }; };
    pick('pjp', 'archd'); pick('pjs', '2'); let a = await run(); out.archd = /914\.4mm 609\.6mm/.test(a.css); out.quarter = a.pages.filter(t => /Plan,/.test(t)).every(t => /Scale1\/4" = 1'-0"/.test(t)) && a.w > 1800;
    pick('pjp', 'letter'); pick('pjs', '0'); a = await run(); out.fallback = a.pages.filter(t => /Plan,/.test(t)).every(t => !/Scale1\/2"/.test(t)) && /not fit at 1\/2" = 1'-0"/.test($('status').textContent);
    pick('pjs', ''); document.querySelectorAll('#pjsh input').forEach(i => { i.checked = i.dataset.sh === 'plan'; }); $('pjsh').dispatchEvent(new Event('change'));
    a = await run(); out.only = a.pages.length > 0 && a.pages.every(t => /Plan,/.test(t)) && !a.sched && !a.tk;
    const c = window.__cad, d = c.toJSON(); c.fromJSON(JSON.parse(JSON.stringify(d))); out.saved = JSON.stringify(c.S.proj);
    document.querySelectorAll('#pjsh input').forEach(i => { i.checked = true; }); $('pjsh').dispatchEvent(new Event('change')); pick('pjp', 'letter'); $('sheet').textContent = '';
    return out;
  });
  check(r.archd && r.quarter && r.fallback && r.only && r.saved === '{"sheets":["plan"]}', 'drawing set: ARCH D paper at a chosen 1/4" = 1\'-0" (rendered sharp enough), a drawing too big for the chosen scale falls back to the largest that fits and says so, only the chosen sheets print, and the choice saves with the project', JSON.stringify(r));
}

// ---- source checks ----
{
  // two function declarations with one name: the later silently replaces the earlier (this hid the roof section panel once)
  const src = fs.readFileSync(path.join(ROOT, 'contractor-cad.html'), 'utf8'), names = [...src.matchAll(/\bfunction\s+([A-Za-z_$][\w$]*)\s*\(/g)].map(m => m[1]);
  const dup = [...new Set(names.filter((n, i) => names.indexOf(n) !== i))];
  // regex lookbehind does not parse in Safari before 16.4 (older iPads), and one would stop the whole page
  const lookbehind = /\(\?<[=!]/.test(src);
  check(!dup.length && !lookbehind, 'no function is declared twice, and no regular expression uses lookbehind (older iPad Safari)', dup.join(', ') || `${names.length} functions`);
}

// ---- general ----
r = await page.evaluate(() => { const c = window.__cad; document.getElementById('sample').click(); const a = JSON.stringify(c.toJSON()); c.fromJSON(JSON.parse(a)); const b = JSON.stringify(c.toJSON()); let i = 0; while (i < a.length && a[i] === b[i]) i++; return a === b || a.slice(Math.max(0, i - 80), i + 60) + ' ||| ' + b.slice(Math.max(0, i - 80), i + 60); });
check(r === true, 'sample project saves and reopens identically', r === true ? '' : r);
check(errors.length === 0, 'no page or console errors', errors.slice(0, 3).join(' | '));

await browser.close();
const failed = results.filter(x => !x).length;
console.log(failed ? `${failed} of ${results.length} checks failed` : `all ${results.length} checks passed`);
process.exit(failed ? 1 : 0);
