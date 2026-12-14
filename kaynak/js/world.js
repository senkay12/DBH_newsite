// Dünya: OSM yollarından ağ ve 3B şehir. Koordinat: x doğu, y kuzey (metre). Three.js: X=x, Z=-y.
import * as THREE from 'three';
import { mergeGeometries } from '../lib/BufferGeometryUtils.js';
import { ROADS, FEATURES } from './data.js';

export const CLS = { // genişlik (m), öncelik
  P: { w: 13, lvl: 5, name: 'Bulvar' }, S: { w: 11, lvl: 4 }, T: { w: 9.5, lvl: 4, name: 'Cadde' },
  U: { w: 7.5, lvl: 3 }, R: { w: 6.5, lvl: 2 }, L: { w: 5, lvl: 1 }, V: { w: 4.5, lvl: 1 }
};
export function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) / 4294967296); }; }
const dec = s => { const p = []; let x = 0, y = 0; for (const t of s.split(' ')) { const [a, b] = t.split(',').map(Number); x += a; y += b; p.push([x, y]); } return p; };

// ---------- yol verisi ----------
export const WAYS = ROADS.w.map((w, i) => {
  const [meta, nk, s] = w.split('|'); const c = meta[0], ow = meta[1], lanes = +meta.slice(2) || 0;
  let pts = dec(s); if (ow === '-') pts = pts.reverse();
  const base = CLS[c] || CLS.R; let width = base.w;
  if (ow !== '0' && c === 'P') width = lanes >= 3 ? 11 : 8.5; // çift yollu bulvarın tek yönü
  else if (ow !== '0') width = Math.max(4.5, width * 0.75);
  return { i, c, oneway: ow !== '0', lanes, name: nk === '' ? '' : ROADS.n[+nk], pts, w: width, lvl: base.lvl };
});

// ---------- graf ----------
const key = (x, y) => Math.round(x) + ',' + Math.round(y);
export const NODES = []; const nodeIx = new Map();
function nodeOf(x, y) { const k = key(x, y); let n = nodeIx.get(k); if (n === undefined) { n = NODES.length; nodeIx.set(k, n); NODES.push({ x, y, out: [], deg: 0, maxW: 0 }); } return n; }
export const EDGES = [];
for (const w of WAYS) {
  let prev = nodeOf(...w.pts[0]);
  for (let k = 1; k < w.pts.length; k++) {
    const cur = nodeOf(...w.pts[k]); if (cur === prev) continue;
    const a = NODES[prev], b = NODES[cur], len = Math.hypot(b.x - a.x, b.y - a.y);
    const e = { a: prev, b: cur, w, len, id: EDGES.length }; EDGES.push(e);
    a.out.push({ to: cur, e, fwd: true }); if (!w.oneway) b.out.push({ to: prev, e, fwd: false });
    else b.inOnly = (b.inOnly || 0) + 1;
    a.deg++; b.deg++; a.maxW = Math.max(a.maxW, w.w); b.maxW = Math.max(b.maxW, w.w); prev = cur;
  }
}
// segment ızgarası (en yakın yol sorgusu)
const GS = 25; const grid = new Map();
const gk = (cx, cy) => cx + ':' + cy;
for (const e of EDGES) {
  const a = NODES[e.a], b = NODES[e.b], r = e.w.w / 2 + 4;
  const x0 = Math.floor((Math.min(a.x, b.x) - r) / GS), x1 = Math.floor((Math.max(a.x, b.x) + r) / GS);
  const y0 = Math.floor((Math.min(a.y, b.y) - r) / GS), y1 = Math.floor((Math.max(a.y, b.y) + r) / GS);
  for (let i = x0; i <= x1; i++) for (let j = y0; j <= y1; j++) { const k = gk(i, j); (grid.get(k) || grid.set(k, []).get(k)).push(e); }
}
function segDist(px, py, a, b) { const dx = b.x - a.x, dy = b.y - a.y, L2 = dx * dx + dy * dy || 1; let t = ((px - a.x) * dx + (py - a.y) * dy) / L2; t = Math.max(0, Math.min(1, t)); const qx = a.x + t * dx, qy = a.y + t * dy; return { d: Math.hypot(px - qx, py - qy), t, qx, qy }; }
export function nearestEdge(x, y, maxR = 60) {
  let best = null; const cx = Math.floor(x / GS), cy = Math.floor(y / GS), R = Math.ceil(maxR / GS);
  for (let i = -R; i <= R; i++) for (let j = -R; j <= R; j++) { const L = grid.get(gk(cx + i, cy + j)); if (!L) continue;
    for (const e of L) { const s = segDist(x, y, NODES[e.a], NODES[e.b]); if (!best || s.d < best.d) best = { ...s, e }; } }
  return best;
}
// yola göre "serbestlik": nokta herhangi bir yolun kaplamasına girer mi
export function roadClear(x, y, margin) {
  const cx = Math.floor(x / GS), cy = Math.floor(y / GS);
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const L = grid.get(gk(cx + i, cy + j)); if (!L) continue;
    for (const e of L) { if (segDist(x, y, NODES[e.a], NODES[e.b]).d < e.w.w / 2 + margin) return false; } }
  return true;
}
export function nearestNode(x, y) { const ne = nearestEdge(x, y, 200); if (!ne) return 0; return ne.t < 0.5 ? ne.e.a : ne.e.b; }
export function streetName(x, y) { const ne = nearestEdge(x, y, 80); if (!ne) return 'Çağlayan'; if (ne.e.w.name) return ne.e.w.name;
  for (const k of [ne.e.a, ne.e.b]) for (const o of NODES[k].out) if (o.e.w.name) return o.e.w.name; return 'Çağlayan'; }

// Dijkstra (tek yön kurallarına uyar)
export function route(from, to) {
  const N = NODES.length, dist = new Float64Array(N).fill(Infinity), prev = new Int32Array(N).fill(-1); dist[from] = 0;
  const heap = [[0, from]]; const push = (d, n) => { heap.push([d, n]); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
  const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { let l = 2 * i + 1, r = l + 1, m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
  while (heap.length) { const [d, n] = pop(); if (d > dist[n]) continue; if (n === to) break;
    for (const o of NODES[n].out) { const nd = d + o.e.len * (o.e.w.c === 'V' ? 1.6 : 1); if (nd < dist[o.to]) { dist[o.to] = nd; prev[o.to] = n; push(nd, o.to); } } }
  if (!isFinite(dist[to])) return null; const path = []; for (let n = to; n !== -1; n = prev[n]) path.push(n); return { nodes: path.reverse(), len: dist[to] };
}

// ---------- kara poligonu (kıyı çizgisi) ----------
const coast = FEATURES.filter(f => f.startsWith('coastline')).map(f => dec(f.split('|')[1]));
function chainCoast() { const segs = coast.slice(); let start = segs.reduce((a, b) => a[0][0] < b[0][0] ? a : b); const out = [...start]; segs.splice(segs.indexOf(start), 1);
  let guard = 20; while (segs.length && guard--) { const end = out[out.length - 1]; const nx = segs.find(s => Math.hypot(s[0][0] - end[0], s[0][1] - end[1]) < 3); if (!nx) break; out.push(...nx.slice(1)); segs.splice(segs.indexOf(nx), 1); } return out; }
export const COAST = chainCoast();
export const LAND = [...COAST, [3200, COAST[COAST.length - 1][1]], [3200, 3200], [-3200, 3200], [-3200, COAST[0][1]]];
export function onLand(x, y) { let ins = false; const P = LAND; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, yi] = P[i], [xj, yj] = P[j]; if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)) ins = !ins; } return ins; }
export const PARKS = FEATURES.filter(f => f.startsWith('park')).map(f => dec(f.split('|')[1]));

// ---------- dokular ----------
function canvasTex(w, h, draw, repeat = true) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; } t.anisotropy = 4; return t; }
function noise(g, w, h, a, col, n) { const r = rng(7); for (let i = 0; i < n; i++) { g.fillStyle = col; g.globalAlpha = a * r(); g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2); } g.globalAlpha = 1; }
export const TEX = {};
function makeTextures() {
  TEX.asphalt = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#4a4d52'; g.fillRect(0, 0, w, h); noise(g, w, h, .35, '#2c2e31', 4000); noise(g, w, h, .25, '#6b6e73', 2500); });
  TEX.walk = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#d4d1ca'; g.fillRect(0, 0, w, h); g.strokeStyle = '#b3afa6'; g.lineWidth = 2; for (let i = 0; i <= w; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(w, i); g.stroke(); } noise(g, w, h, .2, '#8f8878', 600); });
  TEX.grass = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#7f9e57'; g.fillRect(0, 0, w, h); noise(g, w, h, .5, '#5f8040', 1800); noise(g, w, h, .3, '#a3bd6f', 900); });
  TEX.ground = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#b9b38f'; g.fillRect(0, 0, w, h); noise(g, w, h, .45, '#8f9a62', 5000); noise(g, w, h, .35, '#cfc3a3', 2500); noise(g, w, h, .3, '#7d8a50', 1200); });
  // cephe: 1 kat x 1 pencere aralığı (3 m x 3.4 m)
  TEX.facade = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#5b6e80'; g.fillRect(28, 26, 72, 70); g.fillStyle = '#7d93a8'; g.fillRect(32, 30, 64, 30);
    g.fillStyle = '#e9e3d8'; g.fillRect(24, 96, 80, 8); g.fillStyle = '#d6cfc2'; g.fillRect(0, 122, w, 6);
    g.fillStyle = '#c8c0b2'; g.fillRect(62, 26, 4, 70); });
  TEX.shop = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.fillStyle = '#3c4a57'; g.fillRect(8, 30, 112, 98); g.fillStyle = '#93a9bb'; g.fillRect(12, 34, 104, 60); g.fillStyle = '#6d7f8f'; g.fillRect(60, 34, 4, 94); g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, 22); });
}

// ---------- yardımcılar ----------
function ribbon(pts, half, yv, uvScale = 0.1) { // polyline boyunca şerit
  const pos = [], uv = [], idx = []; let acc = 0;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i], a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    let dx = b[0] - a[0], dy = b[1] - a[1]; const L = Math.hypot(dx, dy) || 1; dx /= L; dy /= L;
    let nx = -dy, ny = dx; // sol normal
    if (i > 0 && i < pts.length - 1) { // miter
      const d1x = p[0] - a[0], d1y = p[1] - a[1], l1 = Math.hypot(d1x, d1y) || 1; const m = (-d1y / l1) * nx + (d1x / l1) * ny; const s = 1 / Math.max(0.5, m); nx *= s; ny *= s; }
    if (i > 0) acc += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]);
    pos.push(p[0] + nx * half, yv, -(p[1] + ny * half), p[0] - nx * half, yv, -(p[1] - ny * half)); uv.push(0, acc * uvScale, 1, acc * uvScale);
    if (i > 0) { const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
function disc(x, y, r, yv) { const g = new THREE.CircleGeometry(r, 20); g.rotateX(-Math.PI / 2); g.translate(x, yv, -y); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * r * .2, uv.getY(i) * r * .2); return g; }
function shapeGeom(poly, yv) { const s = new THREE.Shape(poly.map(p => new THREE.Vector2(p[0], p[1]))); const g = new THREE.ShapeGeometry(s); g.rotateX(-Math.PI / 2); g.translate(0, yv, 0);
  const pos = g.attributes.position; const uv = new Float32Array(pos.count * 2); for (let i = 0; i < pos.count; i++) { uv[i * 2] = pos.getX(i) * 0.08; uv[i * 2 + 1] = pos.getZ(i) * 0.08; } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g; }
function colorize(g, col) { const c = new THREE.Color(col); const n = g.attributes.position.count; const a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; }
// kutu: UV metre ölçeğinde (cephe dokusu kat/pencere ritmi)
function boxM(w, h, d, uw = 3, uh = 3.4) { const g = new THREE.BoxGeometry(w, h, d); const uv = g.attributes.uv, n = g.attributes.normal;
  for (let i = 0; i < uv.count; i++) { const nx = Math.abs(n.getX(i)), ny = Math.abs(n.getY(i)); const sx = nx > .5 ? d : w; const sy = ny > .5 ? d : h; uv.setXY(i, uv.getX(i) * sx / uw, uv.getY(i) * sy / uh); } return g; }

// ---------- bina yerleşimi ----------
export const SOLIDS = []; // çarpışma: {x,y,hw,hd,ang}
const solidGrid = new Map(); const SG = 20;
export function addSolid(s) { SOLIDS.push(s); const r = Math.hypot(s.hw, s.hd); for (let i = Math.floor((s.x - r) / SG); i <= Math.floor((s.x + r) / SG); i++) for (let j = Math.floor((s.y - r) / SG); j <= Math.floor((s.y + r) / SG); j++) { const k = i + ':' + j; (solidGrid.get(k) || solidGrid.set(k, []).get(k)).push(s); } }
export function solidsNear(x, y) { const out = new Set(); const cx = Math.floor(x / SG), cy = Math.floor(y / SG); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const L = solidGrid.get((cx + i) + ':' + (cy + j)); if (L) L.forEach(s => out.add(s)); } return out; }
function overlaps(x, y, hw, hd, ang) { // kaba: daire testi
  const r = Math.min(hw, hd) * 0.95; for (const s of solidsNear(x, y)) { if (Math.hypot(s.x - x, s.y - y) < r + Math.min(s.hw, s.hd) * 0.95 + 1.2) return true; } return false; }

const PLASTER = ['#f2ece1', '#efe2cb', '#e9d7c1', '#f5f0e7', '#ebe3d4', '#f0dac6', '#e3e7e6', '#efe8d6', '#f3e4d2', '#e6dccb', '#f7f3ea', '#e8e0d0'];
const AWN = ['#b8443a', '#2f6f9f', '#3f7d4e', '#c9892e', '#6c4f8a', '#2a5b73'];

export function buildWorld(scene, customers, opts = {}) {
  makeTextures();
  const R = rng(20261214);
  const matAsph = new THREE.MeshStandardMaterial({ map: TEX.asphalt, roughness: .95 });
  const matWalk = new THREE.MeshStandardMaterial({ map: TEX.walk, roughness: 1 });
  const matLine = new THREE.MeshBasicMaterial({ color: 0xf2f2ee });
  const matYellow = new THREE.MeshBasicMaterial({ color: 0xf2c230 });

  // deniz + kara
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000), new THREE.MeshStandardMaterial({ color: 0x2c7fa8, roughness: .25, metalness: .1 }));
  sea.rotation.x = -Math.PI / 2; sea.position.y = -0.6; scene.add(sea);
  const land = new THREE.Mesh(shapeGeom(LAND, 0), new THREE.MeshStandardMaterial({ map: TEX.ground, roughness: 1 })); land.receiveShadow = true; scene.add(land);
  // kıyı falezi (Lara yalıyarları)
  const cliffG = []; for (let i = 1; i < COAST.length; i++) { const a = COAST[i - 1], b = COAST[i]; const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < .5) continue; const g = new THREE.PlaneGeometry(L, 8); g.translate(0, -2.6, 0); g.rotateY(-Math.atan2(b[1] - a[1], b[0] - a[0])); g.translate((a[0] + b[0]) / 2, 0, -(a[1] + b[1]) / 2); cliffG.push(g); }
  scene.add(new THREE.Mesh(mergeGeometries(cliffG), new THREE.MeshStandardMaterial({ color: 0xb59b7a, roughness: 1, side: THREE.DoubleSide })));
  // parklar
  const parkG = PARKS.filter(p => p.length > 3).map(p => shapeGeom(p, 0.03));
  if (parkG.length) { const m = new THREE.Mesh(mergeGeometries(parkG), new THREE.MeshStandardMaterial({ map: TEX.grass, roughness: 1 })); m.receiveShadow = true; scene.add(m); }

  // yollar
  const walkG = [], roadG = [], lineG = [], yelG = [];
  for (const w of WAYS) {
    const lv = w.lvl * 0.004;
    if (w.c !== 'V') walkG.push(ribbon(w.pts, w.w / 2 + 2.6, 0.05 + lv * .5));
    roadG.push(ribbon(w.pts, w.w / 2, 0.09 + lv));
    // şerit çizgileri: iki yönlü ana yollarda kesik orta çizgi
    if (!w.oneway && 'PTSU'.includes(w.c)) {
      let acc = 0; for (let i = 1; i < w.pts.length; i++) { const a = w.pts[i - 1], b = w.pts[i]; const L = Math.hypot(b[0] - a[0], b[1] - a[1]); const ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L;
        for (let s = (3 - acc % 9 + 9) % 9; s < L; s += 9) { const e = Math.min(L, s + 3); const g = new THREE.PlaneGeometry(e - s, .16); g.rotateX(-Math.PI / 2); g.rotateY(Math.atan2(uy, ux)); g.translate(a[0] + ux * (s + e) / 2, 0.12 + lv, -(a[1] + uy * (s + e) / 2)); lineG.push(g); }
        acc += L; }
    }
    if (w.oneway && w.c === 'P') { // bulvar: sağ kenar çizgisi
      const off = w.pts.map((p, i) => p); const g = ribbon(off, w.w / 2 - .35, 0.121 + lv); const g2 = ribbon(off, w.w / 2 - .5, 0.122 + lv); // ince kenar yerine şerit ayırıcı
      const mid = []; let acc = 0; for (let i = 1; i < w.pts.length; i++) { const a = w.pts[i - 1], b = w.pts[i]; const L = Math.hypot(b[0] - a[0], b[1] - a[1]); const ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L;
        for (let s = (3 - acc % 9 + 9) % 9; s < L; s += 9) { const e = Math.min(L, s + 3); const pg = new THREE.PlaneGeometry(e - s, .15); pg.rotateX(-Math.PI / 2); pg.rotateY(Math.atan2(uy, ux)); pg.translate(a[0] + ux * (s + e) / 2, 0.12 + lv, -(a[1] + uy * (s + e) / 2)); mid.push(pg); } acc += L; }
      lineG.push(...mid); g.dispose(); g2.dispose();
    }
  }
  for (const n of NODES) if (n.deg >= 3) { roadG.push(disc(n.x, n.y, n.maxW / 2 + .4, 0.105)); walkG.push(disc(n.x, n.y, n.maxW / 2 + 2.8, 0.06)); }
  const walk = new THREE.Mesh(mergeGeometries(walkG), matWalk); walk.receiveShadow = true; scene.add(walk);
  const road = new THREE.Mesh(mergeGeometries(roadG), matAsph); road.receiveShadow = true; scene.add(road);
  if (lineG.length) scene.add(new THREE.Mesh(mergeGeometries(lineG), matLine));
  // yaya geçitleri: büyük kavşaklarda
  const zebra = [];
  for (const n of NODES) if (n.deg >= 3 && n.maxW >= 9) for (const o of [...n.out]) { const b = NODES[o.to]; const L = Math.hypot(b.x - n.x, b.y - n.y); if (L < 18) continue; const ux = (b.x - n.x) / L, uy = (b.y - n.y) / L; const w = o.e.w.w; for (let k = -w / 2 + .6; k < w / 2 - .4; k += 1.1) { const g = new THREE.PlaneGeometry(.55, 3); g.rotateX(-Math.PI / 2); g.rotateY(Math.atan2(uy, ux) + Math.PI / 2 - Math.PI / 2); const cx = n.x + ux * (n.maxW / 2 + 3) - uy * k, cy = n.y + uy * (n.maxW / 2 + 3) + ux * k; g.translate(cx, 0.125, -cy); zebra.push(g); } }
  if (zebra.length) scene.add(new THREE.Mesh(mergeGeometries(zebra), matLine));

  // ---------- müşteri dükkanları (önce yer ayır) ----------
  const shops = [];
  for (const c of customers) {
    const ne = nearestEdge(c.x, c.y, 120); if (!ne) continue; const a = NODES[ne.e.a], b = NODES[ne.e.b];
    let ux = b.x - a.x, uy = b.y - a.y; const L = Math.hypot(ux, uy); ux /= L; uy /= L;
    let nx = -uy, ny = ux; if ((c.x - ne.qx) * nx + (c.y - ne.qy) * ny < 0) { nx = -nx; ny = -ny; }
    const setback = ne.e.w.w / 2 + 3.2; const fw = 11, fd = 12;
    const sx = ne.qx + nx * (setback + fd / 2), sy = ne.qy + ny * (setback + fd / 2);
    const ang = Math.atan2(uy, ux);
    c.door = { x: ne.qx + nx * (setback - .2), y: ne.qy + ny * (setback - .2) }; c.curb = { x: ne.qx + nx * (ne.e.w.w / 2 - 1.4), y: ne.qy + ny * (ne.e.w.w / 2 - 1.4) };
    c.shop = { x: sx, y: sy, ang, nx, ny, fw, fd, edge: ne.e };
    addSolid({ x: sx, y: sy, hw: fw / 2, hd: fd / 2, ang, shop: c.id }); shops.push(c);
  }

  // ---------- binalar ----------
  const facG = [], roofG = [], shopG = [], awnG = [], balG = [], solarG = [], tankG = [];
  const tryBuilding = (cx, cy, ang, fw, fd, floors, shopFront, col) => {
    if (!onLand(cx, cy)) return false;
    const ca = Math.cos(ang), sa = Math.sin(ang);
    const corners = [[-fw / 2, -fd / 2], [fw / 2, -fd / 2], [fw / 2, fd / 2], [-fw / 2, fd / 2], [0, 0], [-fw / 2, 0], [fw / 2, 0], [0, fd / 2], [0, -fd / 2]];
    for (const [u, v] of corners) { const px = cx + u * ca - v * sa, py = cy + u * sa + v * ca; if (!roadClear(px, py, 2.2) || !onLand(px, py)) return false; }
    if (overlaps(cx, cy, fw / 2, fd / 2, ang)) return false;
    addSolid({ x: cx, y: cy, hw: fw / 2, hd: fd / 2, ang });
    const H = floors * 3.1 + (shopFront ? 1.2 : 0.4);
    const place = (g, ox, oy, oz) => { g.rotateY(ang); g.translate(cx + ox, oy, -cy + oz); return g; };
    const base = shopFront ? 4.2 : 0;
    const g = boxM(fw, H - base, fd); g.translate(0, base + (H - base) / 2, 0); facG.push(colorize(place(g, 0, 0, 0), col));
    if (shopFront) { const s = boxM(fw, base, fd, 4.5, 4.4); s.translate(0, base / 2, 0); shopG.push(colorize(place(s, 0, 0, 0), '#f1efe9'));
      const aw = new THREE.BoxGeometry(fw * .92, .18, 1.6); aw.rotateX(-.25); aw.translate(0, base - .4, fd / 2 + .7); awnG.push(colorize(place(aw, 0, 0, 0), AWN[Math.floor(R() * AWN.length)])); }
    // çatı (parapet) + güneş enerjili su ısıtıcısı
    const rf = new THREE.BoxGeometry(fw + .3, .5, fd + .3); rf.translate(0, H + .25, 0); roofG.push(colorize(place(rf, 0, 0, 0), '#cfc6b6'));
    if (R() < .7) { const n = 1 + Math.floor(R() * 3); for (let k = 0; k < n; k++) { const off = (k - (n - 1) / 2) * 2.4;
      const p = new THREE.BoxGeometry(2, .08, 1.3); p.rotateX(-.6); p.translate(off, H + 1.2, .6); solarG.push(place(p, 0, 0, 0));
      const t = new THREE.CylinderGeometry(.32, .32, 1.9, 8); t.rotateZ(Math.PI / 2); t.translate(off, H + 1.75, -.2); tankG.push(place(t, 0, 0, 0)); } }
    // balkonlar (ön ve arka cephe)
    for (let f = (shopFront ? 1 : 0); f < floors; f++) { if (R() < .25) continue; const by = base + (f - (shopFront ? 1 : 0)) * 3.1 + .2 + (shopFront ? 0 : 0.4);
      for (const side of [-1, 1]) { const bw = fw * (.45 + R() * .35); const bx = (R() - .5) * (fw - bw); const bg = new THREE.BoxGeometry(bw, .18, 1.2); bg.translate(bx, by + 3.1, side * (fd / 2 + .6)); balG.push(colorize(place(bg, 0, 0, 0), '#efece6'));
        const rail = new THREE.BoxGeometry(bw, .9, .06); rail.translate(bx, by + 3.6, side * (fd / 2 + 1.18)); balG.push(colorize(place(rail, 0, 0, 0), R() < .5 ? '#8fa0aa' : '#efece6')); } }
    return true;
  };
  for (const w of WAYS) {
    if (w.c === 'V') continue;
    const mainSt = 'PTS'.includes(w.c);
    for (const side of [1, -1]) {
      let acc = 0, next = R() * 6;
      for (let i = 1; i < w.pts.length; i++) { const a = w.pts[i - 1], b = w.pts[i]; const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 1) continue; const ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L; const nx = -uy * side, ny = ux * side;
        while (next < acc + L) { const t = next - acc; const fw = 12 + R() * 10, fd = 12 + R() * 8; const floors = mainSt ? 5 + Math.floor(R() * 4) : 3 + Math.floor(R() * 4);
          const set = w.w / 2 + 3.0 + fd / 2 + R() * 1.5; const px = a[0] + ux * t + nx * set, py = a[1] + uy * t + ny * set;
          const ang = Math.atan2(uy, ux) + (side < 0 ? Math.PI : 0);
          const ok = tryBuilding(px, py, ang, fw, fd, floors, mainSt || R() < .25, PLASTER[Math.floor(R() * PLASTER.length)]);
          next += ok ? fw + 1.5 + R() * 3 : 4; }
        acc += L; }
    }
  }
  // ikinci sıra (blok içleri)
  for (const w of WAYS) { if (w.c === 'V' || w.c === 'P') continue; for (const side of [1, -1]) { let acc = 0, next = 8; for (let i = 1; i < w.pts.length; i++) { const a = w.pts[i - 1], b = w.pts[i]; const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 1) continue; const ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L; const nx = -uy * side, ny = ux * side;
    while (next < acc + L) { const t = next - acc; const fw = 14 + R() * 8, fd = 12 + R() * 6; const set = w.w / 2 + 3 + 22 + fd / 2 + R() * 4; tryBuilding(a[0] + ux * t + nx * set, a[1] + uy * t + ny * set, Math.atan2(uy, ux), fw, fd, 4 + Math.floor(R() * 4), false, PLASTER[Math.floor(R() * PLASTER.length)]); next += fw + 3; } acc += L; } } }

  const matFac = new THREE.MeshStandardMaterial({ map: TEX.facade, vertexColors: true, roughness: .9 });
  const matShop = new THREE.MeshStandardMaterial({ map: TEX.shop, vertexColors: true, roughness: .7 });
  const matPlain = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9 });
  const add = (arr, mat, cast = true) => { if (!arr.length) return; for (let i = 0; i < arr.length; i += 400) { const m = new THREE.Mesh(mergeGeometries(arr.slice(i, i + 400)), mat); m.castShadow = cast; m.receiveShadow = true; scene.add(m); } };
  add(facG, matFac); add(shopG, matShop); add(roofG, matPlain); add(awnG, matPlain); add(balG, matPlain, false);
  add(solarG, new THREE.MeshStandardMaterial({ color: 0x223a5e, roughness: .3, metalness: .4 }), false);
  add(tankG, new THREE.MeshStandardMaterial({ color: 0xdedede, roughness: .5, metalness: .3 }), false);

  // ---------- müşteri dükkanı modelleri ----------
  const shopObjs = {};
  for (const c of shops) shopObjs[c.id] = buildShop(scene, c, R);

  // ---------- ağaçlar: palmiye (bulvar), narenciye/çınar (sokak) ----------
  const palmPos = [], treePos = [];
  for (const w of WAYS) { if (w.c === 'V') continue; const palm = w.c === 'P' || w.c === 'T'; const step = palm ? 14 : 22; let acc = 0, next = R() * step;
    for (let i = 1; i < w.pts.length; i++) { const a = w.pts[i - 1], b = w.pts[i]; const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 1) continue; const ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L;
      while (next < acc + L) { const t = next - acc; for (const side of (w.oneway && w.c === 'P' ? [1] : [1, -1])) { const off = w.w / 2 + 1.6; const px = a[0] + ux * t - uy * off * side, py = a[1] + uy * t + ux * off * side;
          if (roadClear(px, py, .4) && onLand(px, py) && !overlaps(px, py, .6, .6, 0)) (palm ? palmPos : treePos).push([px, py, R()]); }
        next += step * (0.7 + R() * .6); }
      acc += L; } }
  for (const p of PARKS) { if (p.length < 4) continue; let mnx = 1e9, mny = 1e9, mxx = -1e9, mxy = -1e9; for (const q of p) { mnx = Math.min(mnx, q[0]); mny = Math.min(mny, q[1]); mxx = Math.max(mxx, q[0]); mxy = Math.max(mxy, q[1]); }
    const n = Math.min(60, Math.floor((mxx - mnx) * (mxy - mny) / 250)); for (let k = 0; k < n; k++) { const x = mnx + R() * (mxx - mnx), y = mny + R() * (mxy - mny); let ins = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { if (((p[i][1] > y) !== (p[j][1] > y)) && (x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0])) ins = !ins; } if (ins && roadClear(x, y, 1)) treePos.push([x, y, R()]); } }
  instTrees(scene, palmPos, treePos);
  palmPos.concat(treePos).forEach(p => addSolid({ x: p[0], y: p[1], hw: .35, hd: .35, ang: 0, tree: true }));

  // sokak lambaları (bulvar)
  const lamp = [];
  for (const w of WAYS) { if (w.c !== 'P' && w.c !== 'T') continue; let acc = 0, next = 10; for (let i = 1; i < w.pts.length; i++) { const a = w.pts[i - 1], b = w.pts[i]; const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 1) continue; const ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L;
    while (next < acc + L) { const t = next - acc; const off = w.w / 2 + .6; const px = a[0] + ux * t + uy * off, py = a[1] + uy * t - ux * off; if (roadClear(px, py, .2)) { const g = new THREE.CylinderGeometry(.08, .12, 8, 6); g.translate(px, 4, -py); lamp.push(g); const arm = new THREE.BoxGeometry(1.6, .12, .25); arm.rotateY(Math.atan2(uy, ux) + Math.PI / 2); arm.translate(px - uy * .7, 7.9, -(py + ux * .7)); lamp.push(arm); } next += 32; } acc += L; } }
  if (lamp.length) add(lamp, new THREE.MeshStandardMaterial({ color: 0x6d747a, roughness: .6, metalness: .5 }), false);

  return { shopObjs };
}

function instTrees(scene, palms, trees) {
  const dummy = new THREE.Object3D();
  const mk = (geo, mat, arr, f) => { const m = new THREE.InstancedMesh(geo, mat, arr.length); arr.forEach((p, i) => { f(p, dummy); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); }); m.castShadow = true; scene.add(m); return m; };
  if (palms.length) {
    const trunk = new THREE.CylinderGeometry(.18, .3, 8, 7); trunk.translate(0, 4, 0);
    mk(trunk, new THREE.MeshStandardMaterial({ color: 0x8a6d4e, roughness: 1 }), palms, (p, d) => { d.position.set(p[0], 0, -p[1]); d.rotation.set((p[2] - .5) * .12, p[2] * 6, (p[2] - .5) * .1); d.scale.setScalar(.85 + p[2] * .4); });
    const fronds = []; for (let k = 0; k < 7; k++) { const f = new THREE.ConeGeometry(.5, 4.2, 4); f.scale(1, 1, .25); f.rotateZ(-Math.PI / 2 + .5); f.translate(1.8, 7.6, 0); f.rotateY(k / 7 * Math.PI * 2); fronds.push(f); }
    mk(mergeGeometries(fronds), new THREE.MeshStandardMaterial({ color: 0x4f7a34, roughness: .9 }), palms, (p, d) => { d.position.set(p[0], 0, -p[1]); d.rotation.set(0, p[2] * 6, 0); d.scale.setScalar(.85 + p[2] * .4); });
  }
  if (trees.length) {
    const trunk = new THREE.CylinderGeometry(.14, .22, 2.4, 6); trunk.translate(0, 1.2, 0);
    mk(trunk, new THREE.MeshStandardMaterial({ color: 0x6e5440, roughness: 1 }), trees, (p, d) => { d.position.set(p[0], 0, -p[1]); d.rotation.set(0, 0, 0); d.scale.setScalar(.8 + p[2] * .6); });
    const crown = new THREE.IcosahedronGeometry(1.8, 0); crown.translate(0, 3.6, 0);
    mk(crown, new THREE.MeshStandardMaterial({ color: 0x5d8a3c, roughness: .95, flatShading: true }), trees, (p, d) => { d.position.set(p[0], 0, -p[1]); d.rotation.set(p[2], p[2] * 4, 0); d.scale.set(.8 + p[2] * .6, .7 + p[2] * .7, .8 + p[2] * .6); });
  }
}

const CH_COL = { 'Market': '#1f6fb2', 'Kafe / Restoran': '#b5532b', 'Tekel / Premium': '#3a3a48', 'Otel': '#2f7f6a', 'Kurum / Ofis': '#5b6b7d' };
function signTex(name, channel) { return canvasTex(512, 96, (g, w, h) => { g.fillStyle = CH_COL[channel] || '#1f6fb2'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffffff'; g.font = 'bold 46px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; let s = name.toLocaleUpperCase('tr'); while (g.measureText(s).width > w - 30) { g.font = 'bold ' + (parseInt(g.font.split(' ')[1]) - 2) + 'px system-ui'; } g.fillText(s, w / 2, h / 2 + 2); }, false); }
function buildShop(scene, c, R) {
  const s = c.shop, grp = new THREE.Group(); grp.position.set(s.x, 0, -s.y); grp.rotation.y = Math.atan2(s.nx, -s.ny);
  // grubun yerel -Z yönü yola bakar
  const floors = c.channel === 'Otel' ? 5 : 3 + Math.floor(R() * 2); const H = floors * 3.1 + 4.2;
  const body = new THREE.Mesh(boxM(s.fw, H - 4.2, s.fd), new THREE.MeshStandardMaterial({ map: TEX.facade, color: PLASTER[Math.floor(R() * PLASTER.length)], roughness: .9 })); body.position.y = 4.2 + (H - 4.2) / 2; body.castShadow = true; body.receiveShadow = true; grp.add(body);
  const shop = new THREE.Mesh(boxM(s.fw, 4.2, s.fd, 4.5, 4.4), new THREE.MeshStandardMaterial({ map: TEX.shop, color: 0xf4f1ea, roughness: .6 })); shop.position.y = 2.1; shop.castShadow = true; grp.add(shop);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(s.fw + .3, .5, s.fd + .3), new THREE.MeshStandardMaterial({ color: 0xcfc6b6 })); roof.position.y = H + .25; grp.add(roof);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(s.fw * .9, 1.6), new THREE.MeshBasicMaterial({ map: signTex(c.name, c.channel) })); sign.position.set(0, 4.95, -s.fd / 2 - .06); sign.rotation.y = Math.PI; grp.add(sign);
  const awn = new THREE.Mesh(new THREE.BoxGeometry(s.fw * .9, .16, 1.8), new THREE.MeshStandardMaterial({ color: 0x0b62a8 })); awn.position.set(0, 3.85, -s.fd / 2 - .85); awn.rotation.x = -.22; grp.add(awn);
  // kapı önünde içecek dolabı (Dalga mavisi)
  const cooler = new THREE.Mesh(new THREE.BoxGeometry(.9, 2, .7), new THREE.MeshStandardMaterial({ color: 0x0b62a8, roughness: .4 })); cooler.position.set(s.fw * .32, 1, -s.fd / 2 - .5); grp.add(cooler);
  // işaret direği (rota durağı)
  const beacon = new THREE.Group(); beacon.position.set(0, 0, -s.fd / 2 - 3);
  const ring = new THREE.Mesh(new THREE.RingGeometry(2.6, 3.2, 32), new THREE.MeshBasicMaterial({ color: 0x0b8ff0, transparent: true, opacity: .85, side: THREE.DoubleSide })); ring.rotation.x = -Math.PI / 2; ring.position.y = .2; beacon.add(ring);
  const pinTex = canvasTex(128, 128, () => { }, false);
  const pin = new THREE.Sprite(new THREE.SpriteMaterial({ map: pinTex, depthTest: false })); pin.scale.set(3.2, 3.2, 1); pin.position.y = 14; pin.renderOrder = 10; beacon.add(pin);
  grp.add(beacon); scene.add(grp);
  const setPin = (num, col) => { const cv = pinTex.image, g = cv.getContext('2d'); g.clearRect(0, 0, 128, 128); g.fillStyle = col; g.beginPath(); g.arc(64, 54, 46, 0, Math.PI * 2); g.fill(); g.beginPath(); g.moveTo(34, 86); g.lineTo(64, 126); g.lineTo(94, 86); g.fill(); g.fillStyle = '#fff'; g.font = 'bold 44px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(num, 64, 56); pinTex.needsUpdate = true; ring.material.color.set(col); };
  return { grp, beacon, ring, pin, setPin };
}
