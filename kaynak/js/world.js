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
const fixName = n => n.replace(/^Barinaklar/, 'Barınaklar').replace(/^(\d+)\.\s*Sokak/, '$1 Sokak').trim();
export const WAYS = ROADS.w.map((w, i) => {
  const [meta, nk, s] = w.split('|'); const c = meta[0], ow = meta[1], lanes = +meta.slice(2) || 0;
  let pts = dec(s); if (ow === '-') pts = pts.reverse();
  const base = CLS[c] || CLS.R; let width = base.w;
  if (ow !== '0' && c === 'P') width = lanes >= 3 ? 11 : 8.5; // çift yollu bulvarın tek yönü
  else if (ow !== '0') width = Math.max(4.5, width * 0.75);
  return { i, c, oneway: ow !== '0', lanes, name: nk === '' ? '' : fixName(ROADS.n[+nk]), pts, w: width, lvl: base.lvl };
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
// ORM tuvali: G = pürüzlülük, B = metalik (three.js roughnessMap/metalnessMap kanalları)
function ormTex(w, h, draw) { const t = canvasTex(w, h, draw); t.colorSpace = THREE.NoColorSpace; return t; }
function grad(g, x, y, w, h, c1, c2) { const gr = g.createLinearGradient(x, y, x, y + h); gr.addColorStop(0, c1); gr.addColorStop(1, c2); g.fillStyle = gr; g.fillRect(x, y, w, h); }
function glass(g, x, y, w, h, dark) { grad(g, x, y, w, h, dark ? '#6f8ea6' : '#a9c4d8', dark ? '#25333f' : '#3e5568');
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.globalAlpha = .18; g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(x + w * .15, y); g.lineTo(x + w * .45, y); g.lineTo(x + w * .05, y + h); g.lineTo(x - w * .25, y + h); g.fill(); g.restore(); g.globalAlpha = 1; }
function plaster(g, w, h) { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); noise(g, w, h, .10, '#8d8679', 900); noise(g, w, h, .08, '#ffffff', 500); }
function makeTextures() {
  TEX.asphalt = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#45484d'; g.fillRect(0, 0, w, h);
    noise(g, w, h, .45, '#2a2c30', 14000); noise(g, w, h, .35, '#6e7176', 9000); noise(g, w, h, .25, '#55585e', 6000);
    g.globalAlpha = .16; g.fillStyle = '#1f2125'; g.fillRect(w * .18, 0, w * .13, h); g.fillRect(w * .69, 0, w * .13, h); // tekerlek izleri
    const r = rng(11); g.globalAlpha = .22; for (let i = 0; i < 7; i++) { g.fillStyle = r() < .5 ? '#2b2d31' : '#575a60'; g.beginPath(); g.ellipse(r() * w, r() * h, 18 + r() * 50, 10 + r() * 30, r() * 3, 0, 7); g.fill(); } // yama
    g.globalAlpha = .35; g.strokeStyle = '#26282b'; g.lineWidth = 1.2; for (let i = 0; i < 5; i++) { g.beginPath(); let x = r() * w, y = r() * h; g.moveTo(x, y); for (let k = 0; k < 8; k++) { x += (r() - .5) * 40; y += r() * 30; g.lineTo(x, y); } g.stroke(); } g.globalAlpha = 1; });
  TEX.asphaltR = ormTex(64, 64, (g, w, h) => { g.fillStyle = 'rgb(0,235,0)'; g.fillRect(0, 0, w, h); noise(g, w, h, .5, 'rgb(0,190,0)', 400); });
  // kilit taşı kaldırım (UV metre ölçekli: 1 karo = 2 m)
  TEX.walk = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#b9b5ad'; g.fillRect(0, 0, w, h); const r = rng(5); const bw = 32, bh = 16;
    for (let y = 0; y < h; y += bh) for (let x = -(y / bh % 2) * bw / 2; x < w; x += bw) { const v = 190 + Math.floor(r() * 34), tint = r() < .12; g.fillStyle = tint ? `rgb(${v - 30},${v - 62},${v - 70})` : `rgb(${v},${v - 4},${v - 12})`; g.fillRect(x + 1, y + 1, bw - 2, bh - 2); }
    noise(g, w, h, .25, '#6f6a60', 1400); });
  TEX.curb = canvasTex(64, 64, (g, w, h) => { g.fillStyle = '#d8d5ce'; g.fillRect(0, 0, w, h); noise(g, w, h, .3, '#9e998f', 300); g.fillStyle = '#a8a39a'; for (let y = 0; y < h; y += 32) g.fillRect(0, y, w, 2); });
  TEX.grass = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#76984f'; g.fillRect(0, 0, w, h); noise(g, w, h, .5, '#58783a', 7000); noise(g, w, h, .35, '#9fbb68', 4000); noise(g, w, h, .2, '#c9c08a', 900); });
  TEX.ground = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#9c9a7c'; g.fillRect(0, 0, w, h); noise(g, w, h, .45, '#8a955d', 16000); noise(g, w, h, .35, '#cfc4a2', 9000); noise(g, w, h, .3, '#77854b', 5000); noise(g, w, h, .25, '#9b8f73', 3000); });
  // cepheler: 2 pencere aralığı (6 m x 3.4 m); 3 farklı apartman tipi
  const W2 = 512, H2 = 256, bay = 256;
  const FAC = [
    (g, o) => { const x = o + 66, y = 66, w = 124, h = 116; glass(g, x, y, w, h); g.fillStyle = '#e8e5de'; g.fillRect(x - 4, y - 20, w + 8, 20); // panjur kutusu
      const sh = o ? .55 : .25; g.fillStyle = '#ece9e2'; g.fillRect(x, y, w, h * sh); g.fillStyle = '#cfcbc2'; for (let k = 0; k < h * sh; k += 6) g.fillRect(x, y + k, w, 1);
      g.strokeStyle = '#f7f7f5'; g.lineWidth = 7; g.strokeRect(x, y, w, h); g.fillStyle = '#f7f7f5'; g.fillRect(x + w / 2 - 3, y, 6, h); g.fillStyle = '#ddd6c9'; g.fillRect(x - 10, y + h + 3, w + 20, 9); },
    (g, o) => { const x = o + 78, y = 28, w = 100, h = 216; glass(g, x, y, w, h, true); g.fillStyle = '#efeee9'; if (o) for (let k = x + 4; k < x + w * .6; k += 7) g.fillRect(k, y, 4, h); // dikey perde
      g.strokeStyle = '#f4f4f2'; g.lineWidth = 7; g.strokeRect(x, y, w, h); g.fillStyle = '#f4f4f2'; g.fillRect(x, y + h * .42, w, 6); g.fillStyle = '#e8e5de'; g.fillRect(x - 6, y - 16, w + 12, 16); },
    (g, o) => { const x = o + 18, y = 54, w = 220, h = 150; glass(g, x, y, w, h, true); g.strokeStyle = '#3a3e43'; g.lineWidth = 8; g.strokeRect(x, y, w, h); g.fillStyle = '#3a3e43'; g.fillRect(x + w * .38, y, 6, h); g.fillRect(x + w * .7, y, 6, h);
      g.fillStyle = '#d9d3c7'; g.fillRect(0, 224, bay, 32); }];
  TEX.fac = FAC.map(f => canvasTex(W2, H2, g => { plaster(g, W2, H2); f(g, 0); f(g, bay); g.fillStyle = '#e6dfd2'; g.fillRect(0, H2 - 8, W2, 8); }));
  // ORM: duvar mat, cam parlak ve hafif metalik (ortam yansıması)
  const ormDraw = f => ormTex(W2 / 2, H2 / 2, g => { g.scale(.5, .5); g.fillStyle = 'rgb(0,232,0)'; g.fillRect(0, 0, W2, H2); const gl = g.fillRect.bind(g);
    const cv = document.createElement('canvas'); cv.width = W2; cv.height = H2; const c = cv.getContext('2d'); f(c, 0); f(c, bay); const d = c.getImageData(0, 0, W2, H2).data;
    const out = g.getImageData(0, 0, W2 / 2, H2 / 2); for (let y = 0; y < H2 / 2; y++) for (let x = 0; x < W2 / 2; x++) { const i = ((y * 2) * W2 + x * 2) * 4; const r = d[i], gg = d[i + 1], b = d[i + 2], a = d[i + 3]; const o = (y * W2 / 2 + x) * 4;
      if (a > 0 && b > r + 18) { out.data[o + 1] = 28; out.data[o + 2] = 150; } else { out.data[o + 1] = 232; out.data[o + 2] = 0; } out.data[o + 3] = 255; } g.putImageData(out, 0, 0); });
  TEX.facR = FAC.map(ormDraw);
  TEX.facade = TEX.fac[0]; TEX.facadeR = TEX.facR[0];
  // dükkân cephesi (4.5 m x 4.4 m): tabela bandı (renklenir), vitrin, kapı
  const shopDraw = (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, 54); g.fillStyle = '#2f3439'; g.fillRect(0, 54, w, 8);
    glass(g, 10, 62, w - 20, 172, true); g.fillStyle = '#2f3439'; g.fillRect(0, 62, 10, 194); g.fillRect(w - 10, 62, 10, 194); g.fillRect(w * .5 - 5, 62, 10, 172); g.fillRect(w * .62, 62, 8, 172);
    g.fillStyle = '#7d848a'; g.fillRect(0, 234, w, 22); g.fillStyle = '#e8e8e8'; g.fillRect(w * .52, 150, 3, 26); };
  TEX.shop = canvasTex(256, 256, shopDraw);
  TEX.shopR = ormTex(128, 128, g => { g.fillStyle = 'rgb(0,232,0)'; g.fillRect(0, 0, 128, 128); g.fillStyle = 'rgb(0,30,150)'; g.fillRect(5, 31, 118, 86); g.fillStyle = 'rgb(0,90,180)'; g.fillRect(0, 27, 128, 4); });
}

// ---------- yardımcılar ----------
function ribbon(pts, half, yv, uvScale = 0.1, uMetric = false) { // polyline boyunca şerit
  const pos = [], uv = [], idx = []; let acc = 0;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i], a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    let dx = b[0] - a[0], dy = b[1] - a[1]; const L = Math.hypot(dx, dy) || 1; dx /= L; dy /= L;
    let nx = -dy, ny = dx; // sol normal
    if (i > 0 && i < pts.length - 1) { // miter
      const d1x = p[0] - a[0], d1y = p[1] - a[1], l1 = Math.hypot(d1x, d1y) || 1; const m = (-d1y / l1) * nx + (d1x / l1) * ny; const s = 1 / Math.max(0.5, m); nx *= s; ny *= s; }
    if (i > 0) acc += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]);
    pos.push(p[0] + nx * half, yv, -(p[1] + ny * half), p[0] - nx * half, yv, -(p[1] - ny * half)); uv.push(0, acc * uvScale, uMetric ? 2 * half * uvScale : 1, acc * uvScale);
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

function offsetPts(pts, d) { const out = []; for (let i = 0; i < pts.length; i++) { const p = pts[i], a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    let dx = b[0] - a[0], dy = b[1] - a[1]; const L = Math.hypot(dx, dy) || 1; dx /= L; dy /= L; let nx = -dy, ny = dx;
    if (i > 0 && i < pts.length - 1) { const d1x = p[0] - a[0], d1y = p[1] - a[1], l1 = Math.hypot(d1x, d1y) || 1; const m = (-d1y / l1) * nx + (d1x / l1) * ny; const s = 1 / Math.max(0.5, m); nx *= s; ny *= s; }
    out.push([p[0] + nx * d, p[1] + ny * d]); } return out; }
function wall(pts, y0, y1) { const pos = [], idx = []; for (let i = 0; i < pts.length; i++) { const p = pts[i]; pos.push(p[0], y0, -p[1], p[0], y1, -p[1]); if (i > 0) { const k = i * 2; idx.push(k - 2, k, k - 1, k - 1, k, k + 1, k - 2, k - 1, k, k - 1, k + 1, k); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const n = pos.length / 3; g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(n * 2), 2)); return g; }
// kavşak yakınlarını kes (bordür ve kenar çizgisi kavşağı kesmesin)
let JGRID = null;
function junctionGrid() { if (JGRID) return JGRID; JGRID = new Map(); for (const n of NODES) if (n.deg >= 3) { const k = Math.floor(n.x / 40) + ':' + Math.floor(n.y / 40); if (!JGRID.has(k)) JGRID.set(k, []); JGRID.get(k).push(n); } return JGRID; }
function nearJunction(x, y, pad) { const G = junctionGrid(), cx = Math.floor(x / 40), cy = Math.floor(y / 40); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const L = G.get((cx + i) + ':' + (cy + j)); if (L) for (const n of L) if (Math.hypot(n.x - x, n.y - y) < n.maxW / 2 + pad) return true; } return false; }
function clipRuns(pts, pad, step = 2) { const dense = []; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i]; const L = Math.hypot(b[0] - a[0], b[1] - a[1]); const n = Math.max(1, Math.ceil(L / step)); for (let k = (i > 1 ? 1 : 0); k <= n; k++) dense.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); }
  const runs = []; let cur = []; for (const p of dense) { if (nearJunction(p[0], p[1], pad)) { if (cur.length > 1) runs.push(cur); cur = []; } else cur.push(p); } if (cur.length > 1) runs.push(cur); return runs; }
function colorizeAO(g, col, h0 = 0) { colorize(g, col); const pos = g.attributes.position, c = g.attributes.color; for (let i = 0; i < pos.count; i++) { const f = .74 + .26 * Math.min(1, (pos.getY(i) - h0) / 14); c.setXYZ(i, c.getX(i) * f, c.getY(i) * f, c.getZ(i) * f); } return g; }

// ---------- bina yerleşimi ----------
let DETAIL = 2; const SIGNC = ['#f3f1ec', '#fff0b8', '#d6e8f8', '#f9d6cc', '#dcefd2', '#f4f4f4', '#ffe1b0'];
export const SOLIDS = []; // çarpışma: {x,y,hw,hd,ang}
const solidGrid = new Map(); const SG = 20;
export function addSolid(s) { SOLIDS.push(s); const r = Math.hypot(s.hw, s.hd); for (let i = Math.floor((s.x - r) / SG); i <= Math.floor((s.x + r) / SG); i++) for (let j = Math.floor((s.y - r) / SG); j <= Math.floor((s.y + r) / SG); j++) { const k = i + ':' + j; (solidGrid.get(k) || solidGrid.set(k, []).get(k)).push(s); } }
export function solidsNear(x, y) { const out = new Set(); const cx = Math.floor(x / SG), cy = Math.floor(y / SG); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const L = solidGrid.get((cx + i) + ':' + (cy + j)); if (L) L.forEach(s => out.add(s)); } return out; }
function overlaps(x, y, hw, hd, ang) { // kaba: daire testi
  const r = Math.min(hw, hd) * 0.95; for (const s of solidsNear(x, y)) { if (Math.hypot(s.x - x, s.y - y) < r + Math.min(s.hw, s.hd) * 0.95 + 1.2) return true; } return false; }

const PLASTER = ['#f2ece1', '#efe2cb', '#e9d7c1', '#f5f0e7', '#ebe3d4', '#f0dac6', '#e3e7e6', '#efe8d6', '#f3e4d2', '#e6dccb', '#f7f3ea', '#e8e0d0'];
const AWN = ['#b8443a', '#2f6f9f', '#3f7d4e', '#c9892e', '#6c4f8a', '#2a5b73'];

export function buildWorld(scene, customers, opts = {}) {
  DETAIL = opts.detail ?? 2;
  makeTextures();
  const R = rng(20261214);
  const matAsph = new THREE.MeshStandardMaterial({ map: TEX.asphalt, roughnessMap: TEX.asphaltR, roughness: 1, envMapIntensity: .6 });
  const matWalk = new THREE.MeshStandardMaterial({ map: TEX.walk, roughness: .95, envMapIntensity: .5 });
  const matCurb = new THREE.MeshStandardMaterial({ map: TEX.curb, roughness: .9 });
  const matLine = new THREE.MeshBasicMaterial({ color: 0xf2f2ee });
  const matYellow = new THREE.MeshBasicMaterial({ color: 0xf2c230 });

  // deniz + kara
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000), new THREE.MeshStandardMaterial({ color: 0x1d6a92, roughness: .08, metalness: .15, envMapIntensity: 1.1 }));
  sea.rotation.x = -Math.PI / 2; sea.position.y = -0.6; scene.add(sea);
  const land = new THREE.Mesh(shapeGeom(LAND, 0), new THREE.MeshStandardMaterial({ map: TEX.ground, roughness: 1 })); land.receiveShadow = true; scene.add(land);
  // kıyı falezi (Lara yalıyarları)
  const cliffG = []; for (let i = 1; i < COAST.length; i++) { const a = COAST[i - 1], b = COAST[i]; const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < .5) continue; const g = new THREE.PlaneGeometry(L, 8); g.translate(0, -2.6, 0); g.rotateY(-Math.atan2(b[1] - a[1], b[0] - a[0])); g.translate((a[0] + b[0]) / 2, 0, -(a[1] + b[1]) / 2); cliffG.push(g); }
  scene.add(new THREE.Mesh(mergeGeometries(cliffG), new THREE.MeshStandardMaterial({ color: 0xb59b7a, roughness: 1, side: THREE.DoubleSide })));
  // parklar
  const parkG = PARKS.filter(p => p.length > 3).map(p => shapeGeom(p, 0.03));
  if (parkG.length) { const m = new THREE.Mesh(mergeGeometries(parkG), new THREE.MeshStandardMaterial({ map: TEX.grass, roughness: 1 })); m.receiveShadow = true; scene.add(m); }

  // yollar
  const walkG = [], roadG = [], lineG = [], yelG = [], curbG = [], edgeG = [];
  for (const w of WAYS) {
    const lv = w.lvl * 0.004;
    if (w.c !== 'V') { walkG.push(ribbon(w.pts, w.w / 2 + 2.6, 0.05 + lv * .5, .5, true));
      for (const sd of [1, -1]) for (const run of clipRuns(offsetPts(w.pts, sd * (w.w / 2 + .14)), 2.6, 5)) { curbG.push(ribbon(run, .16, 0.2 + lv, .5)); curbG.push(wall(offsetPts(run, -sd * .16), 0.08 + lv, 0.2 + lv)); } }
    if ('PTS'.includes(w.c)) for (const sd of [1, -1]) for (const run of clipRuns(offsetPts(w.pts, sd * (w.w / 2 - .4)), 1.5, 6)) edgeG.push(ribbon(run, .07, 0.118 + lv));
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
  if (edgeG.length) scene.add(new THREE.Mesh(mergeGeometries(edgeG), matLine));
  if (curbG.length) { const cm = new THREE.Mesh(mergeGeometries(curbG), matCurb); cm.receiveShadow = true; scene.add(cm); }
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
  const facG = [[], [], []], roofG = [], shopG = [], awnG = [], balG = [], solarG = [], tankG = [], acG = [];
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
    const fv = floors >= 7 ? 2 : Math.floor(R() * 2.6); const g = boxM(fw, H - base, fd, 6, 3.4); g.translate(0, base + (H - base) / 2, 0); facG[fv].push(colorizeAO(place(g, 0, 0, 0), col, base));
    const pl = new THREE.BoxGeometry(fw + .14, .6, fd + .14); pl.translate(0, .3, 0); if (!shopFront) roofG.push(colorize(place(pl, 0, 0, 0), '#9d978c'));
    if (DETAIL) { const nAc = 1 + Math.floor(R() * (DETAIL > 1 ? 5 : 2)); for (let k = 0; k < nAc; k++) { const f = (shopFront ? 1 : 0) + Math.floor(R() * Math.max(1, floors - (shopFront ? 1 : 0))); const side = R() < .5 ? 1 : -1; const ax = (Math.floor(R() * Math.max(1, Math.floor(fw / 3))) + .5) * 3 - fw / 2 + .9;
      const ac = new THREE.BoxGeometry(.82, .56, .3); ac.translate(Math.min(fw / 2 - .5, ax), base + (f - (shopFront ? 1 : 0)) * 3.1 + .55 + (shopFront ? 0 : .4), side * (fd / 2 + .16)); acG.push(colorize(place(ac, 0, 0, 0), '#ecece8')); } }
    if (shopFront) { const s = boxM(fw, base, fd, 4.5, 4.4); s.translate(0, base / 2, 0); shopG.push(colorize(place(s, 0, 0, 0), SIGNC[Math.floor(R() * SIGNC.length)]));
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

  const matFac = TEX.fac.map((t, i) => new THREE.MeshStandardMaterial({ map: t, roughnessMap: TEX.facR[i], metalnessMap: TEX.facR[i], metalness: 1, roughness: 1, vertexColors: true }));
  const matShop = new THREE.MeshStandardMaterial({ map: TEX.shop, roughnessMap: TEX.shopR, metalnessMap: TEX.shopR, metalness: 1, roughness: 1, vertexColors: true });
  const matPlain = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9 });
  const add = (arr, mat, cast = true) => { if (!arr.length) return; for (let i = 0; i < arr.length; i += 400) { const m = new THREE.Mesh(mergeGeometries(arr.slice(i, i + 400)), mat); m.castShadow = cast; m.receiveShadow = true; scene.add(m); } };
  facG.forEach((a, i) => add(a, matFac[i])); add(acG, matPlain, false); add(shopG, matShop); add(roofG, matPlain); add(awnG, matPlain); add(balG, matPlain, false);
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

  // ---------- sokak levhaları (kavşak köşelerinde mavi levha) ----------
  buildSigns(scene);

  // sokak lambaları (bulvar)
  const lamp = [];
  for (const w of WAYS) { if (w.c !== 'P' && w.c !== 'T') continue; let acc = 0, next = 10; for (let i = 1; i < w.pts.length; i++) { const a = w.pts[i - 1], b = w.pts[i]; const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 1) continue; const ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L;
    while (next < acc + L) { const t = next - acc; const off = w.w / 2 + .6; const px = a[0] + ux * t + uy * off, py = a[1] + uy * t - ux * off; if (roadClear(px, py, .2)) { const g = new THREE.CylinderGeometry(.08, .12, 8, 6); g.translate(px, 4, -py); lamp.push(g); const arm = new THREE.BoxGeometry(1.6, .12, .25); arm.rotateY(Math.atan2(uy, ux) + Math.PI / 2); arm.translate(px - uy * .7, 7.9, -(py + ux * .7)); lamp.push(arm); } next += 32; } acc += L; } }
  if (lamp.length) add(lamp, new THREE.MeshStandardMaterial({ color: 0x6d747a, roughness: .6, metalness: .5 }), false);

  return { shopObjs };
}

const TREEMESH = [];
// yalnız aracın çevresindeki ağaçları çiz (6.000+ ağacın hepsini her karede çizmemek için)
export function cullTrees(cx, cy, R) { const R2 = R * R; for (const t of TREEMESH) { const a = t.m.instanceMatrix.array; let k = 0; for (let i = 0; i < t.pos.length; i++) { const dx = t.pos[i][0] - cx, dy = t.pos[i][1] - cy; if (dx * dx + dy * dy < R2) { a.set(t.all.subarray(i * 16, i * 16 + 16), k * 16); k++; } } t.m.count = k; t.m.instanceMatrix.needsUpdate = true; } }
function instTrees(scene, palms, trees) {
  const dummy = new THREE.Object3D();
  const mk = (geo, mat, arr, f) => { const m = new THREE.InstancedMesh(geo, mat, arr.length); const all = new Float32Array(arr.length * 16); arr.forEach((p, i) => { f(p, dummy); dummy.updateMatrix(); dummy.matrix.toArray(all, i * 16); }); m.instanceMatrix.array.set(all); m.castShadow = true; m.frustumCulled = false; scene.add(m); TREEMESH.push({ m, all, pos: arr }); return m; };
  if (palms.length) {
    const trunk = new THREE.CylinderGeometry(.18, .3, 8, 7); trunk.translate(0, 4, 0);
    mk(trunk, new THREE.MeshStandardMaterial({ color: 0x8a6d4e, roughness: 1 }), palms, (p, d) => { d.position.set(p[0], 0, -p[1]); d.rotation.set((p[2] - .5) * .12, p[2] * 6, (p[2] - .5) * .1); d.scale.setScalar(.85 + p[2] * .4); });
    const fronds = []; for (let k = 0; k < 7; k++) { const f = new THREE.ConeGeometry(.55, 4.6, 4, 2); f.scale(1, 1, .22); const fp = f.attributes.position; for (let i = 0; i < fp.count; i++) { const y = fp.getY(i); fp.setX(i, fp.getX(i) + (y + 2.3) * (y + 2.3) * -.035); } f.rotateZ(-Math.PI / 2 + .45); f.translate(1.9, 7.6, 0); f.rotateY(k / 7 * Math.PI * 2); fronds.push(f); }
    mk(mergeGeometries(fronds), new THREE.MeshStandardMaterial({ color: 0x4f7a34, roughness: .9 }), palms, (p, d) => { d.position.set(p[0], 0, -p[1]); d.rotation.set(0, p[2] * 6, 0); d.scale.setScalar(.85 + p[2] * .4); });
  }
  if (trees.length) {
    const trunk = new THREE.CylinderGeometry(.14, .22, 2.4, 6); trunk.translate(0, 1.2, 0);
    mk(trunk, new THREE.MeshStandardMaterial({ color: 0x6e5440, roughness: 1 }), trees, (p, d) => { d.position.set(p[0], 0, -p[1]); d.rotation.set(0, 0, 0); d.scale.setScalar(.8 + p[2] * .6); });
    const parts = []; const cr = rng(3); for (const [x, y, z, r] of [[0, 3.7, 0, 1.65], [.95, 3.3, .3, 1.2], [-.85, 3.4, -.45, 1.25], [.15, 4.55, -.2, 1.2]]) { const g = new THREE.IcosahedronGeometry(r, 0); const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) { const k = 1 + (cr() - .5) * .22; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); } g.translate(x, y, z); const sh = .82 + cr() * .3; colorize(g, new THREE.Color(0x5d8a3c).multiplyScalar(sh)); parts.push(g); }
    const crown = mergeGeometries(parts); crown.computeVertexNormals();
    mk(crown, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, flatShading: true }), trees, (p, d) => { d.position.set(p[0], 0, -p[1]); d.rotation.set(p[2], p[2] * 4, 0); d.scale.set(.8 + p[2] * .6, .7 + p[2] * .7, .8 + p[2] * .6); });
  }
}

const CH_COL = { 'Market': '#1f6fb2', 'Kafe / Restoran': '#b5532b', 'Tekel / Premium': '#3a3a48', 'Otel': '#2f7f6a', 'Kurum / Ofis': '#5b6b7d' };
function signTex(name, channel) { return canvasTex(512, 96, (g, w, h) => { g.fillStyle = CH_COL[channel] || '#1f6fb2'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffffff'; g.font = 'bold 46px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; let s = name.toLocaleUpperCase('tr'); while (g.measureText(s).width > w - 30) { g.font = 'bold ' + (parseInt(g.font.split(' ')[1]) - 2) + 'px system-ui'; } g.fillText(s, w / 2, h / 2 + 2); }, false); }
function buildShop(scene, c, R) {
  const s = c.shop, grp = new THREE.Group(); grp.position.set(s.x, 0, -s.y); grp.rotation.y = Math.atan2(s.nx, -s.ny);
  // grubun yerel -Z yönü yola bakar
  const floors = c.channel === 'Otel' ? 5 : 3 + Math.floor(R() * 2); const H = floors * 3.1 + 4.2;
  const body = new THREE.Mesh(boxM(s.fw, H - 4.2, s.fd, 6, 3.4), new THREE.MeshStandardMaterial({ map: TEX.facade, roughnessMap: TEX.facadeR, metalnessMap: TEX.facadeR, metalness: 1, color: PLASTER[Math.floor(R() * PLASTER.length)], roughness: .9 })); body.position.y = 4.2 + (H - 4.2) / 2; body.castShadow = true; body.receiveShadow = true; grp.add(body);
  const shop = new THREE.Mesh(boxM(s.fw, 4.2, s.fd, 4.5, 4.4), new THREE.MeshStandardMaterial({ map: TEX.shop, roughnessMap: TEX.shopR, metalnessMap: TEX.shopR, metalness: 1, color: 0xf4f1ea, roughness: 1 })); shop.position.y = 2.1; shop.castShadow = true; grp.add(shop);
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

export const abbrev = n => n.replace(/\s+Caddesi$/i, ' Cad.').replace(/\s+Sokağı$|\s+Sokak$/i, ' Sk.').replace(/\s+Bulvarı$/i, ' Blv.').toLocaleUpperCase('tr');
function buildSigns(scene) {
  const names = [...new Set(WAYS.map(w => w.name).filter(Boolean))]; if (!names.length) return;
  const COLS = 4, CW = 256, CH = 56, rows = Math.ceil(names.length / COLS);
  const cv = document.createElement('canvas'); cv.width = COLS * CW; cv.height = rows * CH; const g = cv.getContext('2d');
  names.forEach((n, i) => { const x = (i % COLS) * CW, y = Math.floor(i / COLS) * CH; g.fillStyle = '#1550a8'; g.fillRect(x, y, CW, CH); g.strokeStyle = '#ffffff'; g.lineWidth = 3; g.strokeRect(x + 4, y + 4, CW - 8, CH - 8);
    const t = abbrev(n); let fs = 30; g.font = `800 ${fs}px system-ui, sans-serif`; while (g.measureText(t).width > CW - 24 && fs > 14) { fs--; g.font = `800 ${fs}px system-ui, sans-serif`; }
    g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x + CW / 2, y + CH / 2 + 1); });
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; tex.generateMipmaps = true;
  const idx = new Map(names.map((n, i) => [n, i]));
  const plates = [], posts = []; const PW = 2.3, PH = .5, Y = 3.1;
  const quad = (cx, cy, ang, i, back) => { const q = new THREE.PlaneGeometry(PW, PH); const u0 = (i % COLS) / COLS, u1 = u0 + 1 / COLS, v1 = 1 - Math.floor(i / COLS) / rows, v0 = v1 - 1 / rows;
    const uv = q.attributes.uv; for (let k = 0; k < uv.count; k++) { const u = uv.getX(k) ? u1 : u0; uv.setXY(k, u, uv.getY(k) ? v1 : v0); }
    if (back) q.rotateY(Math.PI); q.translate(0, 0, back ? -.012 : .012); q.rotateY(ang); q.translate(cx, Y, -cy); return q; };
  const seen = new Set();
  for (let ni = 0; ni < NODES.length; ni++) { const n = NODES[ni]; if (n.deg < 3) continue; const done = new Set();
    const inc = EDGES_AT[ni] || []; for (const { e, fwd } of inc) { const nm = e.w.name; if (!nm || done.has(nm)) continue;
      const B = NODES[fwd ? e.b : e.a]; const L = Math.hypot(B.x - n.x, B.y - n.y); if (L < 12) continue; const ux = (B.x - n.x) / L, uy = (B.y - n.y) / L;
      // köşe: kavşaktan biraz içeride, yolun sağ kaldırımında
      const along = n.maxW / 2 + 2.2, side = e.w.w / 2 + 1.0; const px = n.x + ux * along + uy * side, py = n.y + uy * along - ux * side;
      if (!roadClear(px, py, .5) || !onLand(px, py)) continue;
      const key = nm + ':' + Math.round(px / 25) + ':' + Math.round(py / 25); if (seen.has(key)) continue; seen.add(key); done.add(nm);
      const ang = Math.atan2(uy, ux); // levha yola paralel
      plates.push(quad(px, py, ang, idx.get(nm), false), quad(px, py, ang, idx.get(nm), true));
      SIGNPOS.push([px, py, ang, nm]); const post = new THREE.CylinderGeometry(.06, .07, Y + PH / 2, 6); post.translate(px, (Y + PH / 2) / 2, -py); posts.push(post);
      const cap = new THREE.BoxGeometry(PW + .06, PH + .06, .02); cap.rotateY(ang); cap.translate(px, Y, -py); posts.push(cap); } }
  if (!plates.length) return;
  const pm = new THREE.Mesh(mergeGeometries(plates), new THREE.MeshStandardMaterial({ map: tex, roughness: .45, metalness: .1, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: .18 })); scene.add(pm);
  const sm = new THREE.Mesh(mergeGeometries(posts), new THREE.MeshStandardMaterial({ color: 0x6c7379, roughness: .5, metalness: .6 })); sm.castShadow = true; scene.add(sm);
  SIGN_COUNT = plates.length / 2;
}
export let SIGN_COUNT = 0; export const SIGNPOS = [];
const EDGES_AT = []; for (const e of EDGES) { (EDGES_AT[e.a] ||= []).push({ e, fwd: true }); (EDGES_AT[e.b] ||= []).push({ e, fwd: false }); }
