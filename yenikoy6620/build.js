// Geometri üretimi: duvar, döşeme, doğrama, merdiven, mobilya, çatı, peyzaj
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { TYPES, STAIRS, FINISH, LEVELS, PARCEL, TREES, SKYL, vaultZ } from './data.js';

export const X = x => (x - 784) / 100, Z = y => (y - 575) / 100;
const rnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(4242);

/* ---------- dokular ---------- */
function tex(w, h, draw, rep = 1) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / rep, 1 / rep); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const noise = (g, w, h, n, a, dark = 0) => { for (let i = 0; i < n; i++) { const v = dark ? 0 : rnd() > .5 ? 255 : 0; g.fillStyle = `rgba(${v},${v},${v},${rnd() * a})`; const s = 1 + rnd() * 2; g.fillRect(rnd() * w, rnd() * h, s, s); } };
const planks = (cols, W, gap, seam = .35) => (g, w, h) => {
  const n = Math.round(h / W);
  for (let i = 0; i < n; i++) {
    let x = -rnd() * w * .5;
    while (x < w) {
      const L = w * (.45 + rnd() * .3), c = cols[Math.floor(rnd() * cols.length)]; g.fillStyle = c; g.fillRect(x, i * W, L, W);
      for (let k = 0; k < 9; k++) { g.strokeStyle = `rgba(60,35,15,${.03 + rnd() * .09})`; g.lineWidth = .6 + rnd(); g.beginPath(); const y = i * W + rnd() * W; g.moveTo(x, y); g.bezierCurveTo(x + L * .3, y + rnd() * 6 - 3, x + L * .6, y + rnd() * 6 - 3, x + L, y); g.stroke(); }
      g.fillStyle = `rgba(35,20,10,${seam})`; g.fillRect(x, i * W, gap, W); x += L;
    }
    g.fillStyle = `rgba(35,20,10,${seam})`; g.fillRect(0, i * W, w, gap);
  }
};
const tiles = (base, n, joint, vein) => (g, w, h) => {
  g.fillStyle = base; g.fillRect(0, 0, w, h); noise(g, w, h, 5000, .035);
  for (let k = 0; k < vein; k++) { g.strokeStyle = `rgba(110,100,90,${.04 + rnd() * .1})`; g.lineWidth = .5 + rnd() * 2; g.beginPath(); let x = rnd() * w, y = rnd() * h; g.moveTo(x, y); for (let i = 0; i < 6; i++) { x += rnd() * 90 - 25; y += rnd() * 90 - 25; g.lineTo(x, y); } g.stroke(); }
  g.fillStyle = joint; for (let i = 0; i < n; i++) { g.fillRect(i * w / n, 0, 2, h); g.fillRect(0, i * h / n, w, 2); }
};
const M = {};
export function materials() {
  const std = o => new THREE.MeshStandardMaterial(o);
  const V = { vertexColors: true };
  M.wall = std({ ...V, color: 0xf0eadf, roughness: .93 });
  M.cap = std({ color: 0x2b3133, roughness: .9 });
  M.white = std({ color: 0xf2ede3, roughness: .95 });
  M.slab = std({ color: 0xe9e4da, roughness: .9 });
  M.wood = std({ map: tex(1024, 512, planks(['#b98c5f', '#c0956a', '#ad8157', '#c79d72', '#b48860'], 64, 1.5), 1.9), roughness: .5 });
  M.tile = std({ color: 0xe2ddd4, map: tex(512, 512, tiles('#dcd8d0', 2, 'rgba(120,115,105,.5)', 14), 1.2), roughness: .3 });
  M.stone = std({ color: 0xd6cdbf, map: tex(512, 512, tiles('#cfc7ba', 1, 'rgba(110,100,90,.45)', 26), .9), roughness: .28 });
  M.deck = std({ map: tex(512, 512, planks(['#a58468', '#9c7a5e', '#ae8e72'], 42.67, 3, .6), 1.5), roughness: .7 });
  M.oak = std({ ...V, map: tex(512, 512, planks(['#efe6da', '#e9dfd1', '#f3ebe0'], 128, 0, .08), .9), roughness: .55 });
  M.clad = std({ map: tex(512, 512, planks(['#b06a45', '#a8623f', '#b8734d', '#a15b39'], 36.57, 3, .55), 1.4), roughness: .7 });
  M.mat = std({ ...V, roughness: .88 });
  M.gloss = std({ ...V, roughness: .22 });
  M.metal = std({ ...V, roughness: .38, metalness: .85 });
  M.lamp = std({ color: 0xfff1d8, emissive: 0xffc98a, emissiveIntensity: .35, roughness: .6 });
  M.glass = std({ color: 0xa9c4c9, roughness: .06, metalness: .1, transparent: true, opacity: .2, depthWrite: false });
  M.rail = std({ color: 0xbcd6d6, roughness: .05, metalness: .1, transparent: true, opacity: .26, depthWrite: false, side: THREE.DoubleSide });
  M.screen = std({ color: 0x0c0f11, roughness: .12, metalness: .3 });
  M.mirror = std({ color: 0xdfe7e8, roughness: .04, metalness: 1 });
  M.leaf = std({ ...V, map: leafTex(), alphaTest: .45, side: THREE.DoubleSide, roughness: .8 });
  M.grass = std({ map: tex(512, 512, (g, w, h) => { g.fillStyle = '#7f9a55'; g.fillRect(0, 0, w, h); for (let i = 0; i < 26000; i++) { g.fillStyle = `hsla(${78 + rnd() * 26},${30 + rnd() * 22}%,${28 + rnd() * 26}%,.55)`; g.fillRect(rnd() * w, rnd() * h, 1.4, 2 + rnd() * 5); } }, 2.6), roughness: 1 });
  M.paver = std({ map: tex(512, 512, (g, w, h) => { g.fillStyle = '#a39d92'; g.fillRect(0, 0, w, h); for (let r = 0; r < 8; r++) for (let c = -1; c < 4; c++) { const l = 196 + rnd() * 22; g.fillStyle = `rgb(${l},${l - 6},${l - 16})`; g.fillRect(c * 128 + (r % 2) * 64 + 2, r * 64 + 2, 124, 60); } noise(g, w, h, 6000, .06); }, 1.6), roughness: .9 });
  M.asphalt = std({ map: tex(512, 512, (g, w, h) => { g.fillStyle = '#5b5d5e'; g.fillRect(0, 0, w, h); noise(g, w, h, 16000, .12); }, 3), roughness: .97 });
  M.roof = std({ color: 0x4d5558, roughness: .5, metalness: .35, side: THREE.DoubleSide });
  M.plaster = std({ color: 0xf6f4ef, roughness: .95, side: THREE.DoubleSide });
  M.water = std({ color: 0x4f98a0, roughness: .05, metalness: .2 });
  return M;
}
function leafTex() {
  const t = tex(256, 256, (g, w, h) => { for (let i = 0; i < 62; i++) { const a = rnd() * 6.28, r = Math.sqrt(rnd()) * 100, L = 78 + rnd() * 22; g.save(); g.translate(128 + Math.cos(a) * r, 128 + Math.sin(a) * r); g.rotate(rnd() * 6.28); g.fillStyle = `hsl(0,0%,${L}%)`; g.beginPath(); g.ellipse(0, 0, 17, 6.5, 0, 0, 7); g.fill(); g.restore(); } });
  return t;
}

/* ---------- birleştirici ---------- */
const UVW = { wood: 1, tile: 1, stone: 1, deck: 1, oak: 1, clad: 1, grass: 1, paver: 1, asphalt: 1 };
const col = new THREE.Color();
const cache = {};
const rbox = (w, h, d, r) => { const k = [w, h, d, r].map(v => v.toFixed(3)).join(); return cache[k] ||= new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01)); };
const boxG = new THREE.BoxGeometry(1, 1, 1);
const cylG = {}; const cyl = (n, t) => cylG[n + '_' + t] ||= new THREE.CylinderGeometry(t, 1, 1, n);
export class Batch {
  constructor(up) { this.up = up; this.b = {}; this.solids = []; this.foot = []; this.m = new THREE.Matrix4(); this.flip = 1; }
  hi() { if (this.up) { this.up.m.copy(this.m); this.up.flip = this.flip; return this.up; } return this; }
  // yerleştirme: plan cm, derece, taban yüksekliği
  at(x, y, rot = 0, h = 0, mirror = false) { this.flip = mirror ? -1 : 1; if (mirror) { x = 1568 - x; rot = -rot; } this.m.makeRotationY(rot * Math.PI / 180).setPosition(X(x), h, Z(y)); return this; }
  geo(g, k, c, m) {
    const B = this.b[k] ||= { p: [], n: [], u: [], c: [] }, G = g.index ? g.toNonIndexed() : g, p = G.attributes.position, n = G.attributes.normal, u = G.attributes.uv, vc = G.attributes.color;
    const nm = new THREE.Matrix3().getNormalMatrix(m), v = new THREE.Vector3(), w = new THREE.Vector3(); col.set(c ?? 0xffffff); const s = UVW[k];
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(m); w.fromBufferAttribute(n, i).applyMatrix3(nm).normalize();
      B.p.push(v.x, v.y, v.z); B.n.push(w.x, w.y, w.z);
      if (s) { const ax = Math.abs(w.x), ay = Math.abs(w.y), az = Math.abs(w.z); ay > ax && ay > az ? B.u.push(v.x, v.z) : ax > az ? B.u.push(v.z, v.y) : B.u.push(v.x, v.y); } else B.u.push(u ? u.getX(i) : 0, u ? u.getY(i) : 0);
      vc ? B.c.push(vc.getX(i) * col.r, vc.getY(i) * col.g, vc.getZ(i) * col.b) : B.c.push(col.r, col.g, col.b);
    }
  }
  // yerel parça: merkez x,z; alt kot y; m cinsinden
  box(x, y, z, w, h, d, k = 'mat', c, r = 0, ry = 0, rx = 0) {
    const l = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry * this.flip, 0)).setPosition(x * this.flip, y + h / 2, z);
    if (!r) l.scale(new THREE.Vector3(w, h, d)); this.geo(r ? rbox(w, h, d, r) : boxG, k, c, l.premultiply(this.m)); return this;
  }
  cyl(x, y, z, r, h, k = 'mat', c, top = 1, n = 16) { const l = new THREE.Matrix4().setPosition(x * this.flip, y + h / 2, z).scale(new THREE.Vector3(r, h, r)); this.geo(cyl(n, top), k, c, l.premultiply(this.m)); return this; }
  ground(w, d, x = 0, z = 0) { const v = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([a, b]) => new THREE.Vector3((x + a) * this.flip, 0, z + b).applyMatrix4(this.m)); this.foot.push([Math.min(...v.map(p => p.x)), Math.min(...v.map(p => p.z)), Math.max(...v.map(p => p.x)), Math.max(...v.map(p => p.z))]); return this; }
  solid(w, d, h = 1, x = 0, z = 0) { this.ground(w, d, x, z); this.solids.push([...this.foot.at(-1), 0, h]); return this; }
  mesh(opts = {}) {
    const g = new THREE.Group();
    for (const k in this.b) {
      const B = this.b[k], q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(B.p, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(B.n, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(B.u, 2)); if (M[k].vertexColors) q.setAttribute('color', new THREE.Float32BufferAttribute(B.c, 3));
      const me = new THREE.Mesh(q, M[k]), gl = k === 'glass' || k === 'rail'; me.castShadow = !gl && opts.cast !== false; me.receiveShadow = !gl && k !== 'leaf'; if (gl) me.renderOrder = 5; me.name = k; g.add(me);
    }
    return g;
  }
}
// duvar kutusu: tabanda ve tavanda yumuşak karartma
function wallBox(B, r, z0, z1, top, k = 'wall') {
  if (z1 - z0 < .01) return;
  const w = (r[2] - r[0]) / 100, d = (r[3] - r[1]) / 100, H = z1 - z0, ys = [0]; if (H > .7) ys.push(.3, H - .3); ys.push(H);
  const sh = y => 1 - .2 * Math.exp(-(y + z0) / .16) - (top ? .13 * Math.exp(-(top - y - z0) / .2) : 0);
  const P = [], N = [], C = [], U = [], q = (a, b, c, e, n) => { for (const v of [a, b, c, a, c, e]) { P.push(...v); N.push(...n); U.push(0, 0); const s = n[1] ? 1 : sh(v[1]); C.push(s, s, s * .995); } };
  const x0 = X(r[0]), x1 = x0 + w, a0 = Z(r[1]), a1 = a0 + d;
  for (let i = 0; i + 1 < ys.length; i++) { const a = ys[i], b = ys[i + 1]; q([x0, a, a1], [x1, a, a1], [x1, b, a1], [x0, b, a1], [0, 0, 1]); q([x1, a, a0], [x0, a, a0], [x0, b, a0], [x1, b, a0], [0, 0, -1]); q([x1, a, a1], [x1, a, a0], [x1, b, a0], [x1, b, a1], [1, 0, 0]); q([x0, a, a0], [x0, a, a1], [x0, b, a1], [x0, b, a0], [-1, 0, 0]); }
  q([x0, 0, a0], [x1, 0, a0], [x1, 0, a1], [x0, 0, a1], [0, -1, 0]); if (top !== null) q([x0, H, a1], [x1, H, a1], [x1, H, a0], [x0, H, a0], [0, 1, 0]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  B.geo(g, k, 0xffffff, new THREE.Matrix4().setPosition(0, z0, 0));
}
const plate = (B, r, z0, z1, k, c) => { B.m.identity(); B.flip = 1; B.box(X((r[0] + r[2]) / 2), z0, Z((r[1] + r[3]) / 2), (r[2] - r[0]) / 100, z1 - z0, (r[3] - r[1]) / 100, k, c); };

/* ---------- kat kabuğu ---------- */
const DARK = 0x2f3638, DOOR = 0xc79b72;
export function shell(type, cut) {
  const T = TYPES[type], lv = LEVELS.find(l => l.type === type), full = lv.h - .32, B = new Batch(), solids = [];
  const topAt = x => type !== 'A' ? full : vaultZ(x) - 18.1 - .1;
  const wall = (r, z0, z1) => {
    const coreA = type === 'A' && r[0] >= 569 && r[2] <= 999 && r[3] <= 700;
    if (type === 'A' && !coreA && r[2] - r[0] > 15) { for (let x = r[0]; x < r[2] - .1; x += 10) { const e = Math.min(r[2], x + 10); piece([x, r[1], e, r[3]], z0, z1 ?? Math.max(topAt(x), topAt(e)) + .02); } }
    else piece(r, z0, z1 ?? (coreA ? 4 : topAt((r[0] + r[2]) / 2) + .03));
  };
  const piece = (r, z0, z1) => { const e = cut ? Math.min(cut, z1) : z1; if (e <= z0) return; wallBox(B, r, z0, e, cut ? 0 : z1); if (cut && z1 > cut) plate(B, r, e, e + .012, 'cap'); solids.push([X(r[0]), Z(r[1]), X(r[2]), Z(r[3]), z0, z1]); };
  T.walls.forEach(r => wall(r, 0));
  for (const o of T.open) {
    const [x0, y0, x1, y1, s0, h0, kind] = o, sill = s0 / 100, head = Math.min(h0 / 100, full - .02), r = [x0, y0, x1, y1], alongX = x1 - x0 > y1 - y0, L = (alongX ? x1 - x0 : y1 - y0) / 100, cx = X((x0 + x1) / 2), cz = Z((y0 + y1) / 2), W = (alongX ? y1 - y0 : x1 - x0) / 100;
    if (sill > 0) wall(r, 0, sill); wall(r, head);
    const T0 = Math.min(head, cut || 99);
    B.flip = 1; B.m.makeRotationY(alongX ? 0 : Math.PI / 2).setPosition(cx, 0, cz);
    // yerel eksen: x boyunca L. Dikeyde +x yerel -> -z dünya
    const fr = (x, y, w, h, z = 0, d = .06, k = 'metal', c = DARK) => { const e = Math.min(y + h, T0); if (e > y) B.box(x, y, z, w, e - y, d, k, c); };
    const gl = (x, y, w, h, z = 0) => { const e = Math.min(y + h, T0); if (e > y) B.box(x, y, z, w, e - y, .012, 'glass'); };
    const sol = (a, b, z0, z1) => { const q = v => alongX ? [X(x0) + L * v, 0] : [0, Z(y0) + L * v]; solids.push(alongX ? [q(a)[0], cz - .05, q(b)[0], cz + .05, z0, z1] : [cx - .05, q(a)[1], cx + .05, q(b)[1], z0, z1]); };
    if (kind === 'win' || kind === 'vit' || kind === 'fslide') {
      const n = Math.max(1, Math.round(L / (kind === 'vit' ? 1.4 : .95))); fr(0, sill, L, .05); fr(0, head - .05, L, .05);
      for (let i = 0; i <= n; i++) fr(-L / 2 + .025 + (L - .05) * i / n, sill, .05, head - sill);
      gl(0, sill, L, head - sill); if (sill && !cut) B.box(0, sill - .02, 0, L + .04, .03, W + .08, 'gloss', 0xeeeae2); sol(0, 1, 0, 3);
    } else if (kind === 'slide') {
      const n = 2, half = L / n, op = o[7] ? 1 : 0; fr(0, 0, L, .02, 0, .14); fr(0, head - .05, L, .05, 0, .14); fr(-L / 2 + .025, 0, .05, head, 0, .14); fr(L / 2 - .025, 0, .05, head, 0, .14);
      // op: koordinatı küçük olan yarı (0) mı büyük olan yarı (1) mı açık
      const sg = (alongX ? 1 : -1) * (op ? -1 : 1), c = sg * half / 2;
      for (const z of [-.03, .03]) { fr(c - half / 2 + .03, 0, .05, head, z, .04); fr(c + half / 2 - .03, 0, .05, head, z, .04); fr(c, 0, half, .06, z, .04); fr(c, head - .1, half, .06, z, .04); gl(c, .06, half - .1, head - .16, z); }
      op ? sol(0, .5, 0, 3) : sol(.5, 1, 0, 3);
    } else if (kind === 'door' || kind === 'lift' || kind === 'gdoor') {
      const cc = kind === 'door' ? 0xf0ebe2 : DARK, k = kind === 'door' ? 'mat' : 'metal';
      fr(-L / 2 + .02, 0, .04, head, 0, W + .04, k, cc); fr(L / 2 - .02, 0, .04, head, 0, W + .04, k, cc); fr(0, head - .04, L, .04, 0, W + .04, k, cc);
      if (kind === 'gdoor') { // camlı giriş: kanatlar içeri açık
        const inn = y0 < 300 ? 1 : -1; for (const s of [-1, 1]) { const px = s * (L / 2 - .05); const e = Math.min(head - .05, T0); B.box(px, .02, inn * L / 4, .05, e, L / 2 - .05, 'glass'); B.box(px, .02, inn * (L / 2 - .06), .05, e, .05, 'metal', DARK); B.box(px, .95, inn * (L / 2 - .12), .1, .5, .03, 'metal', 0xc8a26a); }
      }
      if (kind === 'lift') { B.box(-L / 4 - .27, 0, 0, L / 2 - .1, Math.min(head, T0), .04, 'metal', 0xb9bcbc); B.box(L / 4 + .27, 0, 0, L / 2 - .1, Math.min(head, T0), .04, 'metal', 0xb9bcbc); }
      if (kind === 'door') { // açık kanat
        const [hx, hy, dir] = [o[7], o[8], o[9]], D = L - .06, v = { L: [-1, 0], R: [1, 0], U: [0, -1], D: [0, 1] }[dir], e = Math.min(head - .05, T0), en = h0 === 215, dx = Math.abs(v[0]) ? D : .045, dz = Math.abs(v[1]) ? D : .045;
        B.m.identity(); B.box(X(hx) + v[0] * D / 2, .01, Z(hy) + v[1] * D / 2, dx, e, dz, 'oak', en ? 0x8a5a3a : DOOR); if (T0 > 1.05) for (const s of [-1, 1]) B.box(X(hx) + v[0] * (D - .08) + (v[0] ? 0 : s * .05), 1, Z(hy) + v[1] * (D - .08) + (v[1] ? 0 : s * .05), v[0] ? .12 : .02, .02, v[1] ? .12 : .02, 'metal', 0x55585a);
      }
    }
  }
  // cam korkuluk, çiçeklik, CNC ayırıcı
  for (const r of T.rails) {
    const ax = Math.abs(r[2] - r[0]) > Math.abs(r[3] - r[1]), q = ax ? [r[0], r[1] - 1, r[2], r[1] + 1] : [r[0] - 1, r[1], r[0] + 1, r[3]]; plate(B, q, .06, 1.06, 'rail'); const t = ax ? [r[0], r[1] - 2.5, r[2], r[1] + 2.5] : [r[0] - 2.5, r[1], r[0] + 2.5, r[3]]; plate(B, t, 1.06, 1.1, 'metal', DARK); plate(B, t, 0, .07, 'metal', DARK);
    solids.push([X(t[0]), Z(t[1]), X(t[2]), Z(t[3]), 0, 1.1]);
  }
  for (const r of T.planters) { plate(B, r, 0, .42, 'mat', 0x6b6a63); solids.push([X(r[0]), Z(r[1]), X(r[2]), Z(r[3]), 0, 1]); shrubs(B, r, .42, .3); }
  for (const r of T.screens) { const n = Math.floor((r[2] - r[0]) / 11); for (let i = 0; i <= n; i++) { const x = r[0] + i * (r[2] - r[0]) / n; plate(B, [x - 2, r[1] - 2, x + 2, r[1] + 4], 0, Math.min(full, cut || 99), 'oak', 0xa9623c); } solids.push([X(r[0]), Z(r[1]) - .05, X(r[2]), Z(r[3]) + .05, 0, 3]); }
  // kaplamalar
  if (!cut) {
    const cl = (r) => plate(B, r, type === 'G' ? 0 : -.3, full, 'clad');
    if (type === 'T') for (const m of [0, 1]) { const f = r => m ? [1568 - r[2], r[1], 1568 - r[0], r[3]] : r; cl(f([-74, 312, -71, 450])); cl(f([-74, 570, -71, 713])); plate(B, f([-74, 450, -71, 570]), -.3, .88, 'clad'); plate(B, f([-74, 450, -71, 570]), 2.41, full, 'clad'); cl(f([-74, 312, 9, 315])); cl(f([-74, 710, -11, 713])); }
    if (type === 'T' || type === 'F') { cl([726, 1165, 842, 1168]); cl([573, -18, 818, -15]); }
    if (type === 'G') { cl([610, 1165, 628, 1168]); cl([940, 1165, 958, 1168]); cl([573, -18, 818, -15]); }
  }
  for (const s of STAIRS[type]) stair(B, s, cut, solids);
  return { group: B.mesh(), solids };
}
export const treads = {}; // tip -> [{poly,h}]
function stair(B, s, cut, solids) {
  const n = s.e.length, st = s.h / n;
  for (let i = 0; i < n; i++) {
    const a = s.e[i], b = s.e[i + 1]; if (!b) break; const top = (i + 1) * st, k = s.wood ? 'oak' : 'stone', c = s.wood ? 0x9a6a45 : undefined;
    const P = [[a[0], a[1]], [a[2], a[3]], [b[2], b[3]], [b[0], b[1]]]; const thick = s.wood ? .06 : Math.min(top, .3);
    prism(B, P, top - thick, top, k, c);
    if (i % 1 === 0 && !s.wood) { }
  }
  // korkuluk
  const inn = s.e.map((e, i) => [X(e[0]), (i + 1) * st, Z(e[1])]);
  for (let i = 0; i + 1 < n; i++) { const p = inn[i], q = inn[i + 1], a = new THREE.Vector3(p[0], p[1] + .92, p[2]), b = new THREE.Vector3(q[0], q[1] + .92, q[2]), d = a.distanceTo(b); if (d < .03 || d > 1.8) continue;
    const m = new THREE.Matrix4().lookAt(a, b, new THREE.Vector3(0, 1, 0)).setPosition(a.clone().add(b).multiplyScalar(.5)).scale(new THREE.Vector3(.045, .045, d + .02)); B.geo(boxG, 'oak', 0x8a5a3a, m); B.m.identity(); B.flip = 1; const k = Math.max(1, Math.round(d / .13)); for (let j = 0; j < k; j++) { const t = j / k; B.box(a.x + (b.x - a.x) * t, p[1] - .02, a.z + (b.z - a.z) * t, .016, .94 + (b.y - a.y) * t, .016, 'metal', DARK); } }
}
export const treadList = type => STAIRS[type].flatMap(s => s.e.slice(0, -1).map((a, i) => { const b = s.e[i + 1]; return { p: [[X(a[0]), Z(a[1])], [X(a[2]), Z(a[3])], [X(b[2]), Z(b[3])], [X(b[0]), Z(b[1])]], h: (i + 1) * s.h / s.e.length }; }));
function prism(B, P, z0, z1, k, c) {
  let ar = 0; P.forEach((p, i) => { const q = P[(i + 1) % P.length]; ar += p[0] * q[1] - q[0] * p[1]; }); if (ar < 0) P = [...P].reverse();
  const s = new THREE.Shape(P.map(p => new THREE.Vector2(X(p[0]), -Z(p[1])))); const g = new THREE.ExtrudeGeometry(s, { depth: z1 - z0, bevelEnabled: false }); B.geo(g, k, c, new THREE.Matrix4().makeRotationX(-Math.PI / 2).setPosition(0, z0, 0));
}
export function slab(type) {
  const T = TYPES[type], th = type === 'G' ? .5 : .32, s = new THREE.Shape(T.slab.map(p => new THREE.Vector2(X(p[0]), -Z(p[1])))); T.holes.forEach(h => s.holes.push(new THREE.Path([[h[0], h[1]], [h[2], h[1]], [h[2], h[3]], [h[0], h[3]]].map(p => new THREE.Vector2(X(p[0]), -Z(p[1]))))));
  const g = new THREE.ExtrudeGeometry(s, { depth: th, bevelEnabled: false }); g.rotateX(-Math.PI / 2); g.translate(0, -th, 0); const m = new THREE.Mesh(g, M.white); m.castShadow = m.receiveShadow = true; return m;
}
/* zemin kaplaması + mobilya ve duvar dibine düşen yumuşak gölge */
export function floors(type, foot) {
  const B = new Batch(); FINISH[type].forEach(r => r.r.forEach(q => plate(B, q, -.02, .008, r.f)));
  const g = B.mesh({ cast: false }), W = 914, H = 700, x0 = -130, y0 = -140, S = 2, a = new Float32Array(W * H), T = TYPES[type];
  const fill = (r, v) => { for (let j = Math.max(0, Math.round((r[1] - y0) / S)); j < Math.min(H, (r[3] - y0) / S); j++) for (let i = Math.max(0, Math.round((r[0] - x0) / S)); i < Math.min(W, (r[2] - x0) / S); i++) a[j * W + i] = Math.max(a[j * W + i], v); };
  T.walls.forEach(r => fill(r, .75)); foot.forEach(f => fill([f[0] * 100 + 784, f[1] * 100 + 575, f[2] * 100 + 784, f[3] * 100 + 575], 1));
  const blur = R => { const t = new Float32Array(W * H); for (let j = 0; j < H; j++) { let s = 0; for (let i = -R; i < W; i++) { if (i + R < W) s += a[j * W + i + R]; if (i - R - 1 >= 0) s -= a[j * W + i - R - 1]; if (i >= 0) t[j * W + i] = s / (2 * R + 1); } } for (let i = 0; i < W; i++) { let s = 0; for (let j = -R; j < H; j++) { if (j + R < H) s += t[(j + R) * W + i]; if (j - R - 1 >= 0) s -= t[(j - R - 1) * W + i]; if (j >= 0) a[j * W + i] = s / (2 * R + 1); } } };
  blur(7); blur(6); blur(4);
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), I = x.createImageData(W, H), keep = new Uint8Array(W * H);
  FINISH[type].forEach(r => r.r.forEach(q => { for (let j = Math.max(0, Math.round((q[1] - y0) / S)); j < (q[3] - y0) / S; j++) for (let i = Math.max(0, Math.round((q[0] - x0) / S)); i < (q[2] - x0) / S; i++) keep[j * W + i] = 1; }));
  for (let i = 0; i < W * H; i++) { I.data[i * 4] = 30; I.data[i * 4 + 1] = 20; I.data[i * 4 + 2] = 12; I.data[i * 4 + 3] = keep[i] ? Math.min(150, a[i] * 185) : 0; } x.putImageData(I, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const p = new THREE.Mesh(new THREE.PlaneGeometry(W * S / 100, H * S / 100).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
  p.position.set(X(x0) + W * S / 200, .012, Z(y0) + H * S / 200); p.renderOrder = 1; g.add(p); return g;
}

/* ---------- mobilya ---------- */
const PAL = [{ sofa: 0xd9cfc0, acc: 0xb4532f, bed: 0x53665c, rug: 0xd8cfbf, kit: 0x4c5b55, art: 0xc98256 }, { sofa: 0x7d8a86, acc: 0xc99a4a, bed: 0x9b5a3c, rug: 0xc9c1b2, kit: 0xe5dfd3, art: 0x4a6a70 }];
export function plant(B, x, z, h = 1.1, y = 0) { B.cyl(x, y, z, .14, .32, 'mat', 0x4a4d4b, 1.25); const o = new THREE.Vector3(); for (let i = 0; i < 22; i++) { const a = rnd() * 6.28, t = .35 + rnd() * .65, r = .08 + rnd() * .26 * h; o.set(x * B.flip + Math.cos(a) * r, y + .3 + t * h * .75, z + Math.sin(a) * r); leafCard(B, o, .34 * h, new THREE.Vector3(Math.cos(a), .6, Math.sin(a)), i % 3 ? 0x4c7a45 : 0x6a9455); } }
const quad = new THREE.PlaneGeometry(1, 1);
function leafCard(B, p, s, n, c) { const g = quad.clone(), N = n.clone().normalize(), a = g.attributes.normal; for (let i = 0; i < 4; i++) a.setXYZ(i, 0, 0, 1); const e = new THREE.Euler(rnd() * 6, rnd() * 6, rnd() * 6), m = new THREE.Matrix4().makeRotationFromEuler(e).setPosition(p).scale(new THREE.Vector3(s, s, s)); const G = g.toNonIndexed(); const im = new THREE.Matrix3().getNormalMatrix(m.clone().premultiply(B.m)).invert(), w = N.clone().transformDirection(B.m).applyMatrix3(im); for (let i = 0; i < 6; i++) G.attributes.normal.setXYZ(i, w.x, w.y, w.z); B.geo(G, 'leaf', c, m.premultiply(B.m)); }
function shrubs(B, r, y, h, c = [0x5d8248, 0x7a9a56, 0x4d7040]) { B.m.identity(); B.flip = 1; const w = (r[2] - r[0]) / 100, d = (r[3] - r[1]) / 100, n = Math.ceil(w * d * 26 + 4); for (let i = 0; i < n; i++) leafCard(B, new THREE.Vector3(X(r[0]) + rnd() * w, y + rnd() * h, Z(r[1]) + rnd() * d), h * 1.35, new THREE.Vector3(rnd() - .5, 1, rnd() - .5), c[i % c.length]); }
const F = {
  bed(B, p, w = 1.6, l = 2.0) { B.solid(w, l, .5, 0, l / 2 + .05).box(0, .0, .05, w + .3, 1.12, .09, 'mat', p.bed, .03).box(0, .08, l / 2 + .08, w, .24, l, 'oak', 0xa87c56).box(0, .3, l / 2 + .08, w - .04, .22, l - .04, 'mat', 0xf4f0e8, .07).box(0, .36, l * .64, w + .04, .2, l * .68, 'mat', 0xe9e2d5, .06).box(0, .4, l * .83, w + .06, .18, l * .3, 'mat', p.bed, .05); for (const s of w > 1.2 ? [-1, 1] : [0]) B.box(s * w * .24, .5, .38, w > 1.2 ? .66 : .6, .16, .42, 'mat', 0xffffff, .07, 0, -.25).box(s * w * .2, .53, .62, .42, .14, .3, 'mat', p.acc, .06, 0, -.35); },
  night(B, p) { B.ground(.45, .4, 0, .22).box(0, .12, .22, .45, .36, .38, 'oak', 0xa87c56, .02).cyl(0, .48, .22, .05, .2, 'metal', 0xb08a58).cyl(0, .66, .22, .12, .2, 'lamp', 0, .75); },
  sofa(B, p, w = 1.9, ch = 0) { B.solid(w, .88, .8, 0, .44).box(0, .1, .46, w, .3, .84, 'mat', p.sofa, .07).box(0, .3, .13, w, .5, .24, 'mat', p.sofa, .09); for (const s of [-1, 1]) B.box(s * (w / 2 - .09), .12, .46, .18, .5, .84, 'mat', p.sofa, .07); const n = Math.round((w - .36) / .72), q = (w - .38) / n; for (let i = 0; i < n; i++) { const x = -w / 2 + .19 + q * (i + .5); B.box(x, .38, .54, q - .015, .15, .66, 'mat', p.sofa, .06).box(x, .5, .28, q - .03, .36, .17, 'mat', p.sofa, .07, 0, -.16); } B.box(-w * .3, .54, .42, .4, .36, .13, 'mat', p.acc, .06, .2, -.3).box(w * .28, .54, .42, .38, .34, .13, 'mat', 0xf1e9dc, .06, -.2, -.3); if (ch) { const x = ch * (w / 2 - .4); B.solid(.8, 1.0, .5, x, 1.3).box(x, .1, 1.3, .8, .3, .95, 'mat', p.sofa, .07).box(x, .38, 1.3, .78, .15, .95, 'mat', p.sofa, .06); } for (const s of [-1, 1]) for (const z of [.12, .8]) B.cyl(s * (w / 2 - .12), 0, z, .02, .11, 'metal', DARK, 1, 8); },
  arm(B, p) { B.ground(.75, .75, 0, .4).box(0, .14, .42, .72, .26, .7, 'mat', p.acc, .09).box(0, .32, .12, .72, .5, .18, 'mat', p.acc, .08, 0, -.14).box(0, .36, .46, .54, .14, .56, 'mat', p.acc, .06); for (const s of [-1, 1]) B.box(s * .32, .3, .42, .11, .3, .66, 'mat', p.acc, .05).cyl(s * .28, 0, .15, .018, .16, 'metal', DARK, 1, 8).cyl(s * .28, 0, .7, .018, .16, 'metal', DARK, 1, 8); },
  coffee(B) { B.ground(.8, .8).cyl(0, .34, 0, .4, .04, 'oak', 0x9a6a45, 1, 28).cyl(0, 0, 0, .09, .34, 'metal', DARK, 1).cyl(0, 0, 0, .24, .02, 'metal', DARK, 1).box(.08, .38, .06, .26, .03, .19, 'mat', 0xb4532f, 0, .3).cyl(-.14, .38, -.08, .06, .12, 'gloss', 0xe7dfd1, .7); },
  rug(B, p, w, d) { B.box(0, .008, 0, w, .012, d, 'mat', p.rug).box(0, .009, 0, w - .16, .013, d - .16, 'mat', 0xece4d6).box(0, .01, 0, w - .22, .0135, d - .22, 'mat', p.rug); },
  tv(B, p, w = 1.5) { B.solid(w, .36, .5, 0, .19).box(0, .14, .19, w, .32, .34, 'oak', 0xa87c56, .01).box(0, .2, .365, .01, .24, .005, 'mat', DARK).box(0, .85, .04, 1.25, .72, .045, 'screen').box(0, .6, .02, w + .2, 1.3, .02, 'oak', 0x9a6a45).cyl(-w * .4, .46, .2, .06, .2, 'gloss', 0x4a6a70, .6); },
  table(B, p, l = 1.4, n = 2, w = .8) { B.solid(w, l, .75).box(0, .71, 0, w, .04, l, 'oak', 0xa87c56, .015); for (const s of [-1, 1]) for (const t of [-1, 1]) B.box(s * (w / 2 - .08), 0, t * (l / 2 - .1), .05, .71, .05, 'metal', DARK); for (let i = 0; i < n; i++) for (const s of [-1, 1]) chair(B, p, s * (w / 2 + .2), (i - (n - 1) / 2) * (l / n), s > 0 ? -1 : 1); B.cyl(0, .75, 0, .1, .16, 'gloss', 0xf1ece2, .55); const o = new THREE.Vector3(); for (let i = 0; i < 6; i++) { o.set(rnd() * .2 - .1, 1.0 + rnd() * .12, rnd() * .2 - .1); leafCard(B, o, .22, new THREE.Vector3(0, 1, 0), 0x7f9d62); } for (let i = 0; i < n; i++) for (const s of [-1, 1]) B.cyl(s * (w / 2 - .18), .75, (i - (n - 1) / 2) * (l / n), .12, .014, 'gloss', 0xfaf7f0, 1, 20); },
  pendant(B, p, H) { B = B.hi(); B.cyl(0, 1.85, 0, .2, .22, 'metal', p.acc, .35, 24).cyl(0, 1.84, 0, .15, .02, 'lamp', 0, 1, 20).cyl(0, 2.05, 0, .006, H - 2.05, 'metal', DARK, 1, 6); },
  ceil(B, p, H) { B = B.hi(); B.cyl(0, H - .06, 0, .2, .055, 'lamp', 0, 1, 24); },
  counter(B, p, w, hob, sink, up = 1, H = 2.4) { const D = .6; B.solid(w, D, .9, 0, D / 2).box(0, .1, D / 2 - .01, w, .76, D - .03, 'mat', p.kit).box(0, 0, D / 2 - .05, w, .1, D - .1, 'mat', DARK).box(0, .86, D / 2, w + .01, .035, D + .01, 'gloss', 0xf2eee6).box(0, .895, .012, w, .55, .02, 'tile'); const n = Math.round(w / .5); for (let i = 1; i < n; i++) B.box(-w / 2 + w * i / n, .12, D - .024, .006, .7, .004, 'mat', DARK); B.box(0, .8, D - .02, w, .012, .008, 'metal', 0xb08a58); if (hob != null) { B.box(hob, .896, D / 2, .56, .008, .5, 'screen'); for (const [a, b] of [[-.14, -.12], [.14, -.12], [-.14, .12], [.14, .12]]) B.cyl(hob + a, .904, D / 2 + b, .075, .003, 'metal', 0x6b6e70, 1, 20); B.box(hob, .3, D - .02, .56, .48, .008, 'screen'); if (up) B.box(hob, 1.55, .17, .58, .55, .32, 'metal', 0x9b9e9f, .01); } if (sink != null) B.box(sink, .88, D / 2, .52, .018, .4, 'metal', 0xb9bcbc).box(sink, .897, D / 2, .46, .003, .34, 'metal', 0x7d8182).cyl(sink, .89, .1, .014, .3, 'metal', 0xc9cccc, 1, 10).box(sink, 1.18, .19, .024, .02, .2, 'metal', 0xc9cccc); if (up) { const f = (a, b) => { if (b - a > .15) { B.box((a + b) / 2, 1.5, .17, b - a - .01, .72, .33, 'oak', 0xc4a27e, .008); } }; hob != null ? (f(-w / 2, hob - .29), f(hob + .29, w / 2)) : f(-w / 2, w / 2); B.box(0, 1.485, .2, w - .1, .01, .02, 'lamp'); } B.cyl(w / 2 - .18, .895, .2, .07, .16, 'gloss', 0xb4532f, .8); },
  fridge(B) { B.solid(.62, .62, 1.9, 0, .33).box(0, .02, .33, .62, 1.88, .62, 'metal', 0xc3c6c6, .02).box(0, .75, .645, .62, .008, .005, 'mat', DARK).box(.24, .95, .66, .02, .6, .025, 'metal', 0x777b7c); },
  ward(B, p, w, d = .58, h = 2.35, c = 0xe9e1d3) { B.solid(w, d, h, 0, d / 2).box(0, .06, d / 2, w, h - .06, d, 'oak', c, .006).box(0, 0, d / 2 - .03, w, .06, d - .06, 'mat', DARK); const n = Math.max(2, Math.round(w / .5)); for (let i = 1; i < n; i++) B.box(-w / 2 + w * i / n, .08, d + .001, .006, h - .1, .004, 'mat', DARK); for (let i = 0; i < n; i += 2) B.box(-w / 2 + w * (i + 1) / n - .035, 1, d + .015, .012, .4, .02, 'metal', 0xb08a58); },
  dress(B, p, w = .8) { B.solid(w, .4, .8, 0, .2).box(0, .12, .2, w, .66, .38, 'oak', 0xb98d66, .01); for (const y of [.34, .56]) B.box(0, y, .392, w - .02, .006, .004, 'mat', DARK); B.box(0, 1.0, .02, .55, .8, .025, 'mirror'); },
  desk(B, p, w = 1.2) { B.ground(w, .55, 0, .28).box(0, .72, .28, w, .035, .55, 'oak', 0xc4a27e); for (const s of [-1, 1]) B.box(s * (w / 2 - .04), 0, .28, .04, .72, .48, 'mat', 0xf2eee6); B.box(-.2, .755, .28, .34, .015, .24, 'metal', 0x9b9e9f).box(-.2, .76, .15, .34, .22, .012, 'screen', 0, 0, 0, -.2); chair(B, p, 0, .72, 0, 1); B.cyl(w / 2 - .15, .755, .2, .06, .02, 'metal', DARK).cyl(w / 2 - .15, .77, .2, .012, .36, 'metal', DARK, 1, 8).cyl(w / 2 - .15, 1.08, .2, .1, .12, 'lamp', 0, .6); },
  wc(B) { B.ground(.4, .6, 0, .3).box(0, .36, .05, .5, .8, .1, 'gloss', 0xf4f1ea).box(0, .14, .34, .37, .28, .5, 'gloss', 0xffffff, .12).box(0, .41, .35, .38, .035, .48, 'gloss', 0xffffff, .015).box(0, .95, .106, .2, .12, .01, 'metal', 0xc9cccc); },
  basin(B, p, w = .6) { B.ground(w, .46, 0, .23).box(0, .42, .23, w, .4, .44, 'oak', 0xa87c56, .01).box(0, .82, .23, w + .02, .05, .46, 'gloss', 0xffffff, .015).box(0, .866, .25, w * .62, .006, .26, 'gloss', 0xdfe2e0, .002).cyl(0, .87, .07, .014, .2, 'metal', 0xb08a58, 1, 10).box(0, 1.05, .14, .022, .02, .15, 'metal', 0xb08a58).cyl(0, 1.5, .03, w * .5, .001, 'mirror').box(0, 1.15, .018, w, .85, .02, 'mirror').box(0, 2.02, .04, w, .03, .05, 'lamp'); },
  shower(B, p, w = .9, d = .9, sx = 1) { B.ground(w, d).box(0, 0, 0, w, .05, d, 'gloss', 0xf4f2ec, .01).box(-sx * (w / 2 - .01), .05, 0, .012, 1.95, d, 'glass').box(0, .05, d / 2 - .01, w * .55, 1.95, .012, 'glass').cyl(sx * (w / 2 - .05), .9, -d / 4, .012, 1.2, 'metal', 0xb08a58, 1, 8).cyl(sx * (w / 2 - .26), 2.08, -d / 4, .13, .02, 'metal', 0xb08a58, 1, 24).box(sx * (w / 2 - .15), 2.1, -d / 4, .22, .018, .018, 'metal', 0xb08a58); },
  washer(B) { B.solid(.6, .58, .85, 0, .3).box(0, 0, .3, .6, .85, .58, 'gloss', 0xf5f4f0, .015).cyl(0, .2, .3, .01, .01, 'metal'); const l = new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(0, .42, .595).scale(new THREE.Vector3(.18, .02, .18)); B.geo(cyl(24, 1), 'screen', 0, l.premultiply(B.m)); B.box(0, 1.35, .17, .6, .7, .32, 'oak', 0xc4a27e, .008); },
  art(B, p, w = .9, h = .65) { B.box(0, 1.3, .02, w, h, .03, 'mat', 0x3a3f40).box(0, 1.32, .034, w - .04, h - .04, .006, 'mat', 0xf3ecdf).box(-w * .14, 1.32 + h * .14, .038, w * .4, h * .55, .003, 'mat', p.art).box(w * .16, 1.32 + h * .3, .04, w * .32, h * .4, .003, 'mat', p.acc).cyl(0, 0, 0, .001, .001); },
  curtain(B, p, w, H = 2.7, side = 2) { B.box(0, H - .04, .06, w, .03, .03, 'metal', DARK); for (const s of side === 2 ? [-1, 1] : [side]) for (let i = 0; i < 7; i++) B.box(s * (w / 2 - .04 - i * .055), .03, .06 + (i % 2 ? .02 : -.02), .062, H - .07, .05, 'mat', 0xe6dccb, .02); },
  lounge(B, p) { B.ground(.65, .7, 0, .35).box(0, .3, .36, .6, .1, .6, 'mat', 0xe9e1d3, .04).box(0, .4, .1, .6, .42, .1, 'mat', 0xe9e1d3, .04, 0, -.2); for (const s of [-1, 1]) B.box(s * .31, 0, .1, .035, .6, .035, 'oak', 0x9a6a45).box(s * .31, 0, .62, .035, .56, .035, 'oak', 0x9a6a45).box(s * .31, .55, .36, .05, .03, .64, 'oak', 0x9a6a45); },
  side(B) { B.ground(.45, .45).cyl(0, .42, 0, .23, .025, 'oak', 0xa87c56, 1, 24).cyl(0, 0, 0, .02, .42, 'metal', DARK, 1, 8).cyl(0, 0, 0, .15, .015, 'metal', DARK).cyl(.06, .445, 0, .035, .08, 'gloss', 0xffffff, 1.1); },
  low(B, p, w = 1.6) { B.solid(w, .4, .7, 0, .2).box(0, .06, .2, w, .62, .38, 'oak', 0xe9e1d3, .006).box(0, .68, .2, w + .02, .03, .4, 'oak', 0xa87c56); const n = Math.max(2, Math.round(w / .55)); for (let i = 1; i < n; i++) B.box(-w / 2 + w * i / n, .08, .392, .006, .58, .004, 'mat', DARK); for (let i = 0; i < n; i++) if (i % 2 === 0) for (let j = 0; j < 5; j++) B.box(-w / 2 + (i + .3) * w / n + j * .045, .71, .18, .035, .2 + rnd() * .07, .18, 'mat', [0xb4532f, 0xe5dccb, 0x53665c, 0xc99a4a, 0x4a6a70][j]); B.cyl(w / 2 - .2, .71, .2, .07, .15, 'gloss', 0xf1ece2, .6); },
  shelf(B, p, w = 1.6) { B.solid(w, .4, 2, 0, .2); for (const s of [-1, 0, 1]) B.box(s * (w / 2 - .02), 0, .2, .03, 2, .38, 'metal', DARK); for (const y of [.15, .65, 1.15, 1.65]) { B.box(0, y, .2, w, .03, .38, 'oak', 0xc4a27e); for (let i = 0; i < 4; i++) B.box(-w / 2 + .22 + i * (w - .44) / 3, y + .03, .2, .3, .2 + rnd() * .14, .28, 'mat', [0xb98d66, 0xe5dccb, 0x7d8a86, 0xb4532f][Math.floor(rnd() * 4)], .01); } },
  bar(B, p, w = 2.4) { B.solid(w, .65, 1.1, 0, .33).box(0, 0, .33, w, 1.04, .6, 'clad').box(0, 1.04, .33, w + .1, .05, .72, 'stone').box(-w * .25, 1.09, .3, .6, .42, .4, 'metal', 0x9b9e9f, .03).box(w * .25, 1.09, .33, .8, .3, .42, 'glass'); },
  cafe(B, p) { B.ground(.7, .7).cyl(0, .72, 0, .35, .03, 'oak', 0xa87c56, 1, 28).cyl(0, 0, 0, .025, .72, 'metal', DARK, 1, 8).cyl(0, 0, 0, .22, .02, 'metal', DARK, 1, 20).cyl(.08, .75, .05, .04, .07, 'gloss', 0xffffff, 1.1); chair(B, p, -.52, 0, 1); chair(B, p, .52, 0, -1); },
};
function chair(B, p, x, z, s, back = 0) { const c = 0xe5dccb; B.ground(.42, .42, x, z).box(x, .42, z, .44, .06, .44, 'mat', c, .025); if (back) B.box(x, .48, z + .2, .42, .42, .04, 'mat', c, .018); else B.box(x + -s * .2, .48, z, .04, .42, .42, 'mat', c, .018); for (const a of [-1, 1]) for (const b of [-1, 1]) B.box(x + a * .18, 0, z + b * .18, .025, .42, .025, 'oak', 0x9a6a45); }

function apt(B, m, H) { // tipik daire (sol), m: ayna
  const p = PAL[m ? 0 : 1], f = (k, x, y, r, ...a) => { B.at(x, y, r, 0, m); F[k](B, p, ...a); };
  // yatak
  f('rug', 283, 170, 0, 2.3, 1.7); f('bed', 283, 7, 0); f('night', 178, 5, 0); f('night', 385, 5, 0); f('dress', 187, 318, 180, .62); f('curtain', 150, 160, 90, 3); f('ceil', 283, 180, 0, H); f('art', 403, 210, -90, .8, .6);
  // ebeveyn banyo
  f('wc', 443, 107, 0); f('shower', 520, 153, 0, .92, .9, 1); f('basin', 567, 226, -90, .42); f('ceil', 470, 200, 0, H);
  // çocuk
  f('rug', 85, 525, 0, 1.5, 1.4); f('bed', 207, 388, -90, .95, 1.95); f('desk', -39, 510, 90, 1.25); f('ward', 125, 689, 180, 1.55); f('art', 60, 337, 0, .8, .55); f('ceil', 85, 510, 0, H);
  // banyo
  f('basin', 380, 337, 0, .55); f('wc', 440, 337, 0); f('shower', 520, 382, 0, .95, .92, 1); f('washer', 567, 484, -90); f('ceil', 450, 430, 0, H);
  // antre
  f('ward', 451, 531, 0, 2.25, .36, 2.4); f('rug', 430, 632, 0, 1.6, .7); f('ceil', 420, 630, 0, H); f('ceil', 280, 520, 0, H); f('art', 226, 480, 90, .5, .7);
  // salon-mutfak
  f('fridge', 135, 743, 90); f('counter', 135, 877, 90, 2.02, .45, -.45); f('table', 470, 1040, 0, 1.35, 2, .75); B.at(470, 1040, 0, 0, m); F.pendant(B, p, H);
  f('sofa', 567, 855, -90, 1.85); f('rug', 455, 855, 0, 1.5, 1.8); f('coffee', 432, 850, 0); f('tv', 445, 712, 0, 1.3); f('curtain', 469, 1140, 180, 1.9); f('art', 567, 1040, -90, .9, .6); f('ceil', 330, 850, 0, H); B.at(552, 965, 0, 0, m); plant(B, 0, 0, 1.2);
  // balkon
  f('lounge', 90, 1010, 0); f('lounge', 250, 1012, 0); f('side', 170, 1050, 0); B.at(66, 1130, 0, 0, m); plant(B, 0, 0, 1.3); B.at(325, 1140, 0, 0, m); plant(B, 0, 0, .8);
  f('side', 90, 60, 0); B.at(100, 290, 0, 0, m); plant(B, 0, 0, .9);
  // tesisat odası: depo düzeni
  f('shelf', 591, 860, 90, 1.7); f('washer', 612, 1112, 180); f('ceil', 681, 900, 0, H);
}
function dup(B, m, H) {
  const p = PAL[m ? 1 : 0], f = (k, x, y, r, ...a) => { B.at(x, y, r, 0, m); F[k](B, p, ...a); };
  f('rug', 285, 170, 0, 2.3, 1.7); f('bed', 285, 7, 0); f('night', 180, 5, 0); f('night', 387, 5, 0); f('ward', 225, 319, 180, 1.4, .45); f('curtain', 150, 160, 90, 3); f('ceil', 283, 180, 0, H);
  f('shower', 462, 123, 0, .9, .9, -1); f('wc', 541, 104, 0); f('basin', 416, 215, 90, .5); f('ceil', 480, 200, 0, H);
  f('counter', 567, 485, -90, 1.7, .4, -.35); f('fridge', 567, 368, -90); f('table', 345, 505, 0, 1.4, 2, .8); B.at(345, 505, 0, 0, m); F.pendant(B, p, H);
  f('sofa', 145, 632, 180, 1.9, -1); f('rug', 140, 490, 0, 2.0, 1.6); f('coffee', 112, 478, 0); f('tv', 120, 337, 0, 1.5); f('curtain', 31, 505, 90, 2.6); f('ward', 415, 689, 180, 1.0, .35, 2.3); f('ceil', 250, 620, 0, H); f('art', 238, 337, 0, .7, .6);
  B.at(50, 360, 0, 0, m); plant(B, 0, 0, 1.3); f('lounge', 75, 975, 180); B.at(52, 760, 0, 0, m); plant(B, 0, 0, 1); f('side', 90, 60, 0); B.at(100, 290, 0, 0, m); plant(B, 0, 0, .9); B.at(-25, 640, 0, 0, m); plant(B, 0, 0, .9);
}
function dup8(B, H) {
  const p = PAL[0], f = (k, x, y, r, ...a) => { B.at(x, y, r); F[k](B, p, ...a); };
  f('counter', 500, 711, 0, 2.2, -.7, .3); f('fridge', 644, 711, 0); f('ward', 735, 711, 0, .95, .35, 2.3); f('sofa', 560, 1138, 180, 2.4); f('rug', 520, 990, 0, 2.4, 1.6); f('coffee', 530, 985, 0); f('tv', 371, 930, 90, 1.5); f('arm', 672, 975, -90); f('table', 760, 865, 90, 1.1, 2, .7); B.at(760, 865, 0); F.pendant(B, p, H); f('curtain', 469, 1140, 180, 1.9); f('ceil', 520, 880, 0, H); B.at(395, 1115, 0); plant(B, 0, 0, 1.3);
  f('bed', 1090, 871, 0, 1.5, 1.95); f('night', 990, 871, 0); f('night', 1178, 871, 0); f('rug', 1080, 1020, 0, 2.1, 1.5); f('ward', 916, 1060, 90, 1.5, .5); f('curtain', 1099, 1140, 180, 1.9); f('ceil', 1060, 1000, 0, H);
  f('basin', 952, 711, 0, .5); f('washer', 1022, 711, 0); f('wc', 1097, 711, 0); f('shower', 1155, 815, 0, .82, .86, 1); f('ceil', 1020, 790, 0, H);
  for (const m of [0, 1]) { const g = (k, x, y, r, ...a) => { B.at(x, y, r, 0, m); F[k](B, p, ...a); }; g('lounge', 130, 1012, 0); g('lounge', 250, 1012, 0); g('side', 190, 1050, 0); B.at(66, 1125, 0, 0, m); plant(B, 0, 0, 1.3); }
}
export function furniture(type) {
  const B = new Batch(new Batch()), lv = LEVELS.find(l => l.type === type), H = lv.h - .32;
  const lob = (x, y) => { B.at(x, y); F.ceil(B, PAL[0], H); };
  if (type === 'T') { apt(B, 0, H); apt(B, 1, H); }
  if (type === 'F') { dup(B, 0, H); dup(B, 1, H); dup8(B, H); }
  if (type === 'T' || type === 'F') { lob(895, 130); lob(780, 630); lob(912, 420); B.at(950, 30); plant(B, 0, 0, 1.3); B.at(976, 200, -90); F.art(B, PAL[0], .8, .8); }
  if (type === 'A') {
    for (const m of [0, 1]) { const p = PAL[m], f = (k, x, y, r, ...a) => { B.at(x, y, r, 0, m); F[k](B, p, ...a); }; f('rug', 440, 555, 0, 2.2, 1.7); f('bed', 455, 432, 0, 1.4, 1.95); f('night', 362, 432, 0); f('night', 547, 432, 0); f('ward', 468, 689, 180, 1.8, .42, 2.1);
      // çatı stüdyosu (öneri)
      f('rug', 335, 165, 0, 2.6, 2.1); f('sofa', 345, 8, 0, 2.3, m ? 1 : -1); f('coffee', 385, 170, 0); f('arm', 205, 250, 135); f('tv', 445, 408, 180, 1.5); f('desk', 567, 135, -90, 1.3); f('low', 126, 210, 90, 3.6); f('pendant', 385, 170, 0, 3.35); f('side', 175, 335, 0); B.at(545, 372, 0, 0, m); plant(B, 0, 0, 1.6); B.at(160, 40, 0, 0, m); plant(B, 0, 0, .9); f('art', 545, 7, 0, .55, .75);
      // köşeler (öneri, Daire 8)
      f('low', 126, 1072, 90, 1.35); f('rug', 240, 1075, 0, 1.6, 1.1); f('arm', 232, 1003, 0); f('side', 300, 1040, 0); B.at(180, 1030, 0, 0, m); plant(B, 0, 0, 1);
      f('lounge', 205, 510, -90); f('lounge', 205, 590, -90); f('side', 130, 550, 0); B.at(20, 490, 0, 0, m); plant(B, 0, 0, 1.2); B.at(20, 610, 0, 0, m); plant(B, 0, 0, 1); }
    const p = PAL[0], f = (k, x, y, r, ...a) => { B.at(x, y, r); F[k](B, p, ...a); }; f('bed', 480, 811, 0, 1.4, 1.95); f('night', 387, 811, 0); f('night', 573, 811, 0); f('rug', 490, 950, 0, 2.2, 1.8); f('ward', 687, 1000, -90, 1.5, .42, 2.3); f('dress', 645, 811, 0, .7);
    // çatı çalışma odası (öneri)
    f('desk', 1030, 711, 0, 1.7); f('sofa', 1050, 1143, 180, 2.0); f('rug', 1085, 1000, 0, 1.7, 2.1); f('coffee', 1050, 1010, 0); f('tv', 921, 1010, 90, 1.4); f('shelf', 1197, 940, -90, 1.1); f('pendant', 1050, 1010, 0, 3.55); f('pendant', 1030, 745, 0, 3.55); f('shelf', 371, 750, 90, .7); f('ward', 610, 711, 0, 3, .3, 2.3); B.at(1172, 850); plant(B, 0, 0, 1.7); f('art', 850, 711, 0, .6, .8);
    f('curtain', 469, 1080, 180, 1.9, 2.3); f('lounge', 430, 1112, 0); f('lounge', 610, 1112, 0); f('side', 520, 1140, 0);
    B.at(690, 140); B.box(0, 0, 0, 1.5, .9, .8, 'metal', 0x6c7274, .03).cyl(0, .9, 0, .35, .4, 'metal', 0x9b9e9f, 1); B.solid(1.5, .8); B.at(700, 688, 180); F.shelf(B, p, 1.6);
  }
  if (type === 'G') {
    const p = PAL[0], f = (k, x, y, r, ...a) => { B.at(x, y, r); F[k](B, p, ...a); };
    // Dükkan 10: kafe düzeni
    f('counter', 286, 191, 0, 2.4, .7, -.5); f('bar', 300, 400, 0, 2.6); for (const [x, y] of [[235, 640], [235, 800], [235, 930], [440, 660], [440, 830], [690, 690], [690, 840]]) f('cafe', x, y, 0); for (const x of [215, 300, 385]) { B.at(x, 430, 0); F.pendant(B, p, H); } for (const [x, y] of [[440, 660], [440, 830], [235, 800], [690, 760]]) { B.at(x, y, 0); F.pendant(B, p, H); } f('art', 772, 800, -90, 1.6, 1); B.at(60, 370); plant(B, 0, 0, 1.7); B.at(60, 640); plant(B, 0, 0, 1.6); f('wc', 487, 7, 0); f('basin', 567, 130, -90, .5);
    // Dükkan 11: ofis / satış ofisi düzeni
    const q = PAL[1], h = (k, x, y, r, ...a) => { B.at(x, y, r, 0, 1); F[k](B, q, ...a); }; h('counter', 286, 191, 0, 2.4, null, -.5); h('desk', 260, 480, 0, 1.6); h('desk', 440, 480, 0, 1.6); h('sofa', 300, 960, 180, 2.1); h('rug', 300, 820, 0, 2.6, 1.8); h('coffee', 300, 830, 0); h('arm', 175, 800, 90); h('shelf', 772, 760, -90, 2); h('shelf', 772, 980, -90, 1.6); h('table', 480, 760, 0, 1.8, 3, .9); B.at(60, 370, 0, 0, 1); plant(B, 0, 0, 1.7); h('wc', 487, 7, 0); h('basin', 567, 130, -90, .5); for (const [x, y] of [[480, 760], [260, 500], [440, 500]]) { B.at(x, y, 0, 0, 1); F.pendant(B, q, H); }
    for (const m of [0, 1]) { for (const [x, y] of [[250, 1080], [420, 1080]]) { B.at(x, y, 0, 0, m); F.cafe(B, p); } B.at(75, 760, 0, 0, m); plant(B, 0, 0, 1.6); B.at(75, 930, 0, 0, m); plant(B, 0, 0, 1.4); B.at(75, 100, 0, 0, m); F.lounge(B, p); B.at(280, 60, 0, 0, m); F.lounge(B, p); B.at(350, 40, 0, 0, m); plant(B, 0, 0, 1.2); }
    B.at(977, 200, -90); F.art(B, p, 1.1, 1.1); B.at(945, 40); plant(B, 0, 0, 1.5); lob(895, 150); lob(910, 400);
    B.at(822, 60, 90); B.box(0, 1.2, .02, .6, .5, .08, 'metal', DARK, .01);
  }
  return B;
}

/* ---------- çatı ---------- */
export function roof() {
  const B = new Batch(), y0 = 18.1, core = [569, -15, 999, 700], cut = [[-111, 465, 223, 635], [1345, 465, 1679, 635], [369, 1095, 689, 1300], ...SKYL];
  const xs = []; for (let x = -41; x <= 1609.1; x += 16.5) xs.push(x); [223, 243, 1325, 1345, 349, 369, 689, 569, 999, ...SKYL.flatMap(r => [r[0], r[2]])].forEach(v => xs.push(v)); xs.sort((a, b) => a - b); const ys = [...new Set([-65, -15, 465, 635, 700, 1095, 1165, 1215, ...SKYL.flatMap(r => [r[1], r[3]])])].sort((a, b) => a - b); const inn = (x, y, r) => x > r[0] && x < r[2] && y > r[1] && y < r[3];
  const up = { p: [], n: [] }, P = [], N = [];
  for (let i = 0; i + 1 < xs.length; i++) for (let j = 0; j + 1 < ys.length; j++) { const a = xs[i], b = xs[i + 1], c = ys[j], d = ys[j + 1], mx = (a + b) / 2, my = (c + d) / 2; if (b - a < .5 || inn(mx, my, core) || cut.some(r => inn(mx, my, r)) || inn(mx, my, [594, -70, 974, -15]) || inn(mx, my, [698, 1165, 899, 1220])) continue; const nr = x => { const t = (x - 784) / 1105; return [t, Math.sqrt(1 - t * t), 0]; }; const V = (x, y) => [X(x), vaultZ(x), Z(y)]; for (const [x, y] of [[a, c], [a, d], [b, d], [a, c], [b, d], [b, c]]) { P.push(...V(x, y)); N.push(...nr(x)); } }
  const mk = (off, mat) => { const q = P.slice(); for (let i = 1; i < q.length; i += 3) q[i] += off; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(q, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(q.length / 3 * 2).fill(0), 2)); const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; return m; };
  const g = new THREE.Group(); g.add(mk(.0, M.roof), mk(-.16, M.plaster));
  // kenet çizgileri
  for (let y = -40; y < 1210; y += 60) for (let i = 0; i + 1 < xs.length; i++) { const a = xs[i], b = xs[i + 1], mx = (a + b) / 2; if (b - a < 1 || inn(mx, y, core) || cut.some(r => inn(mx, y, r)) || inn(mx, y, [594, -70, 974, -15]) || inn(mx, y, [698, 1165, 899, 1220])) continue; const A = new THREE.Vector3(X(a), vaultZ(a) + .02, Z(y)), C = new THREE.Vector3(X(b), vaultZ(b) + .02, Z(y)); B.geo(boxG, 'metal', 0x3d4447, new THREE.Matrix4().lookAt(A, C, new THREE.Vector3(0, 1, 0)).setPosition(A.clone().add(C).multiplyScalar(.5)).scale(new THREE.Vector3(.03, .05, A.distanceTo(C) + .01))); }
  // çatı pencereleri: eğime oturan kasa + cam
  for (const [x0, y0, x1, y1] of SKYL) { const at = (xa, xb, y, off) => { const A = new THREE.Vector3(X(xa), vaultZ(xa) + off, Z(y)), C = new THREE.Vector3(X(xb), vaultZ(xb) + off, Z(y)); return new THREE.Matrix4().lookAt(A, C, new THREE.Vector3(0, 1, 0)).setPosition(A.clone().add(C).multiplyScalar(.5)); }, L = Math.hypot((x1 - x0) / 100, vaultZ(x1) - vaultZ(x0)), W = (y1 - y0) / 100, ym = (y0 + y1) / 2;
    for (const y of [y0, y1]) { B.geo(boxG, 'metal', DARK, at(x0, x1, y, .02).scale(new THREE.Vector3(.07, .12, L + .07))); B.geo(boxG, 'white', 0, at(x0, x1, y, -.12).scale(new THREE.Vector3(.05, .18, L + .05))); }
    for (const x of [x0, x1]) { const m = at(x0, x1, ym, 0), e = new THREE.Matrix4().makeTranslation(0, 0, (x === x0 ? 1 : -1) * L / 2); B.geo(boxG, 'metal', DARK, m.clone().multiply(e).multiply(new THREE.Matrix4().makeTranslation(0, .02, 0)).scale(new THREE.Vector3(W, .12, .07))); B.geo(boxG, 'white', 0, m.clone().multiply(e).multiply(new THREE.Matrix4().makeTranslation(0, -.12, 0)).scale(new THREE.Vector3(W, .18, .05))); }
    B.geo(boxG, 'glass', 0, at(x0, x1, ym, .03).scale(new THREE.Vector3(W, .012, L))); }
  // çekirdek kule, parapetler
  plate(B, [559, -25, 1009, 710], 22.1, 22.35, 'white'); plate(B, [569, 690, 999, 710], 18.1, 22.1, 'white');
  const o = TYPES.A.slab; for (let i = 0; i < o.length; i++) { const a = o[i], b = o[(i + 1) % o.length], cx = (a[0] + b[0]) / 2, cy = (a[1] + b[1]) / 2; if ((a[1] === -15 && b[1] === -15) || (a[1] === 1165 && b[1] === 1165)) continue; const t = 10; plate(B, [Math.min(a[0], b[0]) - (a[0] === b[0] ? (cx > 784 ? t : 0) : 0), Math.min(a[1], b[1]) - (a[1] === b[1] ? (cy > 575 ? t : 0) : 0), Math.max(a[0], b[0]) + (a[0] === b[0] ? (cx > 784 ? 0 : t) : 0), Math.max(a[1], b[1]) + (a[1] === b[1] ? (cy > 575 ? 0 : t) : 0)], y0 - .32, y0 + .6, 'white'); }
  // teras yan duvarları üstü, bacalar, güneş enerjisi
  for (const m of [0, 1]) { const x = m ? 1568 - 360 : 360; plate(B, [x - 18, 702, x + 18, 738], 20.5, 22.9, 'white'); plate(B, [x - 24, 696, x + 24, 744], 22.9, 22.98, 'metal', DARK); }
  for (const y of [90, 480]) for (let i = 0; i < 3; i++) { B.at(680 + i * 105, y, 0, 22.35); B.box(0, .35, 0, .98, .05, 1.7, 'screen', 0, 0, 0, .42).box(0, 0, -.6, .05, .75, .05, 'metal', 0x9b9e9f).box(0, .92, -.8, .98, .34, .34, 'metal', 0xd0d3d3, .12); }
  g.add(B.mesh()); return g;
}

/* ---------- peyzaj (öneri) ---------- */
export function site() {
  const B = new Batch(), G = new THREE.Group(), P = PARCEL, solids = [], floors = [];
  const flat = (r, k, h = .02) => { plate(B, r, h - .3, h, k); };
  const big = new THREE.Mesh(new THREE.CircleGeometry(260, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x9fa67c, roughness: 1 })); big.position.y = -.12; big.receiveShadow = true; G.add(big);
  flat([-9000, 1880, 10800, 3600], 'asphalt', -.08); flat([-9000, P.y1 + 12, 10800, 1880], 'paver', .0); flat([-9000, 3600, 10800, 3800], 'paver', 0); for (let x = -8800; x < 10700; x += 620) plate(B, [x, 2734, x + 300, 2746], -.08, -.07, 'mat', 0xf1eee6);
  // zeminler
  flat([P.x0, -1095, -170, P.y1], 'paver', .02); flat([-170, -1095, 1000, -200], 'paver', .02); flat([-170, -200, 1048, -15], 'paver', .02); flat([-170, -15, 9, 1165], 'grass', .03); flat([-170, 1165, 1660, P.y1], 'paver', .02); flat([1000, -1095, P.x1, -200], 'grass', .03); flat([1048, -200, P.x1, -15], 'grass', .03); flat([1559, -15, P.x1, 1165], 'grass', .03); flat([1660, 1165, P.x1, P.y1], 'grass', .03);
  // giriş yolu yeşil adası, ön bahçe yatakları
  const bed = (r, h = .35, c) => { plate(B, r, 0, .22, 'mat', 0x8d877b); shrubs(B, r, .24, h, c); solids.push([X(r[0]), Z(r[1]), X(r[2]), Z(r[3]), 0, .7]); };
  const lav = [0x8a7bb0, 0x9c8dc0, 0x6f8a56], bou = [0xb8436f, 0xc9577f, 0x567d44];
  bed([-150, 1230, -30, 1600], .4, lav); bed([1010, 1300, 1560, 1360], .4, lav); bed([60, 1540, 540, 1600], .45, bou); bed([1010, 1540, 1560, 1600], .45, bou); bed([-168, -170, -60, -20], .4, lav); bed([1120, -90, 1520, -30], .5, bou);
  // otopark çizgileri + araçlar
  const wl = r => plate(B, r, .02, .032, 'mat', 0xf7f5ee); for (let i = 0; i < 4; i++) { wl([-670, -1035 + i * 250 - 5, -170, -1035 + i * 250 + 5]); wl([447, -1035 + i * 250 - 5, 947, -1035 + i * 250 + 5]); }
  car(B, -420, -910, 90, 0xe8e5de, solids); car(B, -420, -410, 90, 0x7f2f22, solids); car(B, 700, -660, -90, 0x3f5257, solids); B.at(980, -910, 0); B.box(0, 0, 0, .22, 1.35, .22, 'gloss', 0xf4f2ec, .05).box(0, .95, .115, .14, .2, .01, 'screen'); solids.push([X(960), Z(-930), X(1000), Z(-890), 0, 1.3]);
  // çevre duvarı + çit
  const w = (r, h, hed) => { plate(B, r, 0, h, 'white'); plate(B, [r[0] - 3, r[1] - 3, r[2] + 3, r[3] + 3], h, h + .05, 'stone'); solids.push([X(r[0]), Z(r[1]), X(r[2]), Z(r[3]), 0, 2]); if (hed) shrubs(B, hed, .5, 1.1); };
  w([P.x0, P.y0, P.x1, P.y0 + 20], 1, [P.x0 + 30, P.y0 + 22, P.x1 - 20, P.y0 + 48]); w([P.x1 - 20, P.y0, P.x1, P.y1], 1, [P.x1 - 48, P.y0 + 30, P.x1 - 22, P.y1 - 30]); w([P.x0, P.y0, P.x0 + 20, P.y1], 1); for (const r of [[P.x0, P.y1 - 20, -640, P.y1], [-180, P.y1 - 20, -20, P.y1], [1560, P.y1 - 20, P.x1, P.y1]]) w(r, .5);
  // rampa + giriş basamağı
  ramp(B, 13, 718, -135, -15, .5); plate(B, [718, -135, 999, -15], 0, .5, 'stone'); plate(B, [999, -135, 1023, -15], 0, .33, 'stone'); plate(B, [1023, -135, 1048, -15], 0, .17, 'stone'); for (const [a, b] of [[13, 718]]) for (let x = a; x <= b; x += 47) { const h = (x - a) / (b - a) * .5; plate(B, [x - 1.5, -135, x + 1.5, -132], h, h + .95, 'metal', DARK); } B.geo(boxG, 'metal', DARK, new THREE.Matrix4().makeRotationZ(Math.atan(.5 / 7.05)).setPosition(X(365), 1.2, Z(-133.5)).scale(new THREE.Vector3(7.07, .04, .05))); solids.push([X(13), Z(-137), X(999), Z(-132), 0, 1.5]);
  plate(B, [569, 1165, 999, 1195], 0, .33, 'stone'); plate(B, [569, 1195, 999, 1225], 0, .17, 'stone'); for (const r of [[9, 1165, 569, 1200], [999, 1165, 1559, 1200]]) { plate(B, r, 0, .25, 'stone'); floors.push({ r: [X(r[0]), Z(r[1]), X(r[2]), Z(r[3])], h: .25 }); } plate(B, [718, -135, 999, -18], 4.28, 4.42, 'white'); plate(B, [715, -138, 1002, -132], 4.2, 4.5, 'metal', DARK);
  floors.push({ r: [X(718), Z(-135), X(999), Z(-15)], h: .5 }, { r: [X(999), Z(-135), X(1023), Z(-15)], h: .33 }, { r: [X(1023), Z(-135), X(1048), Z(-15)], h: .17 }, { r: [X(13), Z(-135), X(718), Z(-15)], f: x => Math.max(0, Math.min(.5, (x - X(13)) / 7.05 * .5)) }, { r: [X(569), Z(1165), X(999), Z(1195)], h: .33 }, { r: [X(569), Z(1195), X(999), Z(1225)], h: .17 });
  // güneydoğu bahçe: pergola, yürüme taşları, ateş çukuru, oyun köşesi
  B.at(1500, -640); for (const a of [-1, 1]) for (const b of [-1, 1]) B.box(a * 1.7, 0, b * 1.4, .13, 2.5, .13, 'oak', 0xa9623c); for (const b of [-1, 1]) B.box(0, 2.5, b * 1.4, 4, .18, .1, 'oak', 0xa9623c); for (let i = 0; i < 13; i++) B.box(-1.9 + i * .317, 2.68, 0, .05, .12, 3.4, 'oak', 0xb8734d); B.box(0, 0, 0, 4, .07, 3.4, 'deck'); floors.push({ r: [X(1300), Z(-810), X(1700), Z(-470)], h: .07 });
  B.at(1500, -790, 0, .07); F.sofa(B, PAL[0], 2.4); B.at(1345, -640, 90, .07); F.arm(B, PAL[0]); B.at(1655, -640, -90, .07); F.arm(B, PAL[0]); B.at(1500, -640, 0, .07); F.coffee(B, PAL[0]); B.foot = []; solids.push([X(1380), Z(-790), X(1620), Z(-705), 0, 1]);
  for (let i = 0; i < 9; i++) plate(B, [1065 + i * 26 + 0, -265 - i * 30, 1065 + i * 26 + 62, -235 - i * 30], 0, .05, 'stone'); for (let i = 0; i < 13; i++) plate(B, [1700, -130 + i * 95, 1770, -80 + i * 95], 0, .05, 'stone');
  B.at(1200, -900); B.cyl(0, 0, 0, 1.25, .06, 'mat', 0xd9c79c, 1, 32); for (const s of [-1, 1]) B.box(s * .9, 0, .15, .07, 2, .07, 'oak', 0xa9623c); B.box(0, 1.95, .15, 1.9, .07, .07, 'oak', 0xa9623c).box(0, .45, .15, .5, .04, .22, 'oak', 0xb4532f).box(-.22, .47, .15, .012, 1.5, .012, 'metal', DARK).box(.22, .47, .15, .012, 1.5, .012, 'metal', DARK);
  // bahçe aydınlatmaları
  for (const [x, y] of [[1080, -330], [1290, -430], [1735, 160], [1735, 640], [1735, 1100], [-100, -190], [-100, 1210], [1000, 1480], [560, 1480], [-120, -560]]) { B.at(x, y); B.cyl(0, 0, 0, .05, .6, 'metal', DARK, 1, 10).cyl(0, .6, 0, .055, .1, 'lamp', 0, 1, 12); }
  G.add(B.mesh());
  // ağaçlar
  const T = new Batch(); const inB = (x, y) => (x > -100 && x < 1690 && y > -160 && y < 1240); const list = TREES.map(([x, y, k]) => { x = Math.min(P.x1 - 70, Math.max(P.x0 + 60, x)); y = Math.min(P.y1 - 60, Math.max(P.y0 + 80, y)); if (x > 1040 && x < 1770 && y > -1010 && y < -150) { x = 1850; y -= 60; } if (inB(x, y)) x = 1800; return [x, y, k]; });
  list.push([-430, 1400, 3], [-560, 60, 4], [-560, 420, 4], [-560, 780, 4], [120, 1450, 3], [760, 1500, 0], [1260, 1450, 3], [-90, 330, 4], [-90, 800, 4], [230, -900, 0]);
  for (const [x, y, k] of list) { if (x === -430 || x === -560) { tree(T, -100 - (x === -430 ? 0 : 20), y, k); } else tree(T, x, y, k); solids.push([X(x) - .15, Z(y) - .15, X(x) + .15, Z(y) + .15, 0, 2]); }
  for (let i = 0; i < 15; i++) tree(T, -8200 + i * 1250, 1800, 1, .9); for (let i = 0; i < 15; i++) tree(T, -7600 + i * 1250, 3700, 1, .95); for (let i = 0; i < 26; i++) { const a = Math.PI + rnd() * Math.PI, r = 3200 + rnd() * 5200; tree(T, 700 + Math.cos(a) * r, 0 + Math.sin(a) * r - 900, i % 3 ? 1 : 4, 1 + rnd() * .5); }
  G.add(T.mesh());
  // komşu yapılar: nötr kütleler
  const N = new Batch(); for (const [x, y, w2, d, h] of [[-2600, 300, 1500, 1200, 13], [4000, 200, 1500, 1300, 10], [700, -3600, 1700, 1100, 9], [3600, -3600, 1300, 1200, 13], [-2300, -3500, 1400, 1100, 9], [-1400, 4700, 1700, 1200, 13], [1700, 4800, 1500, 1200, 10], [4600, 4700, 1500, 1200, 16], [-5000, 500, 1500, 1200, 10], [6600, 100, 1600, 1200, 13]]) { plate(N, [x, y, x + w2, y + d], 0, h, 'white'); for (let f = 1; f * 3.2 < h; f++) plate(N, [x - 12, y - 12, x + w2 + 12, y + d + 12], f * 3.2 - .1, f * 3.2 + .1, 'mat', 0xd5d0c5); }
  const nb = N.mesh(); G.add(nb);
  return { group: G, solids, floors };
}
function ramp(B, x0, x1, y0, y1, h) { const s = new THREE.Shape([[X(x0), 0], [X(x1), 0], [X(x1), h]].map(p => new THREE.Vector2(...p))); B.geo(new THREE.ExtrudeGeometry(s, { depth: (y1 - y0) / 100, bevelEnabled: false }), 'stone', undefined, new THREE.Matrix4().setPosition(0, 0, Z(y0))); }
function car(B, x, y, r, c, solids) {
  B.at(x, y, r); const s = new THREE.Shape(); s.moveTo(-2.15, .38); s.lineTo(-2.15, .75); s.quadraticCurveTo(-2.1, .92, -1.5, .98); s.quadraticCurveTo(-.95, 1.46, -.3, 1.48); s.lineTo(.75, 1.46); s.quadraticCurveTo(1.45, 1.36, 1.85, 1.0); s.quadraticCurveTo(2.18, .95, 2.18, .7); s.lineTo(2.18, .38); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 1.6, bevelSize: .08, bevelThickness: .08, bevelSegments: 3, curveSegments: 10 }); const R = new THREE.Matrix4().makeRotationY(Math.PI / 2); B.geo(g, 'gloss', c, new THREE.Matrix4().setPosition(0, -.1, -.8).premultiply(R).premultiply(B.m));
  const w = new THREE.Shape(); w.moveTo(-1.32, .98); w.quadraticCurveTo(-.9, 1.36, -.3, 1.38); w.lineTo(.7, 1.36); w.quadraticCurveTo(1.25, 1.28, 1.55, 1.0); w.closePath(); B.geo(new THREE.ExtrudeGeometry(w, { depth: 1.79, bevelEnabled: false }), 'screen', 0, new THREE.Matrix4().setPosition(0, -.08, -.895).premultiply(R).premultiply(B.m));
  for (const a of [-1.35, 1.38]) for (const b of [-.78, .78]) for (const [rr, k, cc, t] of [[.33, 'mat', 0x1d2021, .22], [.2, 'metal', 0xb9bcbc, .235]]) B.geo(cyl(20, 1), k, cc, new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(a, .33, b).scale(new THREE.Vector3(rr, t, rr)).premultiply(R).premultiply(B.m));
  const l = r % 180 ? [2.2, .95] : [.95, 2.2]; solids.push([X(x) - l[0], Z(y) - l[1], X(x) + l[0], Z(y) + l[1], 0, 1.5]);
}
// 0 narenciye, 1 zeytin / çınar, 2 geniş gölge ağacı, 3 palmiye, 4 servi
function tree(B, x, y, k, s = 1) {
  B.m.identity().setPosition(X(x), 0, Z(y)); B.flip = 1; const v = new THREE.Vector3(), n = new THREE.Vector3();
  if (k === 3) { const h = 5.2 + rnd(); B.cyl(0, 0, 0, .19, h, 'mat', 0x8a745a, .7, 10); for (let i = 0; i < 22; i++) { const a = i * 2.4, e = i < 14 ? .25 : -.35, L = 1.7; for (let j = 1; j < 6; j++) { const t = j / 5; v.set(Math.cos(a) * t * L, h + e * t * 1.6 + .5 * t - 1.1 * t * t, Math.sin(a) * t * L); leafCard(B, v, .62 * (1.1 - t * .4), n.set(Math.cos(a) * .4, 1, Math.sin(a) * .4), i % 2 ? 0x6b8c4c : 0x58793f); } } return; }
  if (k === 4) { const h = 5 + rnd() * 1.5; B.cyl(0, 0, 0, .09, .8, 'mat', 0x6d5a45); for (let i = 0; i < 90; i++) { const t = rnd(), a = rnd() * 6.28, r = .55 * Math.pow(1 - t, .6) * Math.min(1, t * 9 + .35); v.set(Math.cos(a) * r, .4 + t * h, Math.sin(a) * r); leafCard(B, v, .75, n.set(Math.cos(a), .4, Math.sin(a)), i % 3 ? 0x3f5f3c : 0x4f7146); } return; }
  const [h, R, c, N] = k === 0 ? [1.9, 1.05, [0x4f7a3a, 0x628c46, 0x426b33], 80] : k === 1 ? [2.7, 1.45, [0x7f9168, 0x93a37b, 0x6b7f56], 105] : [3.3, 1.95, [0x67894a, 0x7c9c58, 0x55773e], 150];
  const H = h * s, Q = R * s; B.cyl(0, 0, 0, .13 * s, H, 'mat', 0x7a6650, .65, 9);
  for (let i = 0; i < N; i++) { const a = rnd() * 6.28, u = rnd() * 2 - 1, r = Math.cbrt(.35 + .65 * rnd()), q = Math.sqrt(1 - u * u); n.set(Math.cos(a) * q, u, Math.sin(a) * q); const lump = 1 + .16 * Math.sin(a * 3 + u * 4); v.set(n.x * Q * r * lump, H + Q * .55 + u * Q * .8 * r, n.z * Q * r * lump); leafCard(B, v, .95 * Math.sqrt(Q), n.clone().setY(n.y + .35), c[i % 3]); }
  if (k === 0) for (let i = 0; i < 16; i++) { const a = rnd() * 6.28, u = rnd() * 1.4 - .8, q = Math.sqrt(1 - u * u) * Q * 1.02; B.cyl(Math.cos(a) * q, H + Q * .5 + u * Q * .75, Math.sin(a) * q, .055, .1, 'gloss', 0xe58a2b, .9, 8); }
}
export { M };
