// Kaldırım yayaları: InstancedMesh (gövde, baş, saç, bacaklar, kollar), oyuncunun çevresinde geri dönüşümlü.
import * as THREE from 'three';
import { NODES, EDGES, rng } from './world.js';

const SHIRT = [0xe9e6df, 0x2f4f7f, 0xb33a3a, 0x3a6b4a, 0xf0c24b, 0x6b4a8a, 0x1f1f22, 0xd9825b, 0x8fb3d9, 0xffffff, 0x9a8f7a, 0x4a4a4f];
const PANTS = [0x2b3a55, 0x1f2023, 0x55493d, 0x8c8577, 0x3d4a5c, 0xc9c1ae, 0x26303d];
const SKIN = [0xf1cba5, 0xe0ac7e, 0xc68a5e, 0xa86c45, 0xf5d6b8];
const HAIR = [0x1d1612, 0x3b2a1e, 0x5a4330, 0x9a8a78, 0x2a2420, 0xbfa078];

export class Pedestrians {
  constructor(scene, n, hq) {
    this.n = n; this.R = rng(77); this.list = []; this.adj = NODES.map(() => []);
    for (const e of EDGES) { if (e.w.c === 'V' || e.len < 4) continue; this.adj[e.a].push({ e, fwd: true }); this.adj[e.b].push({ e, fwd: false }); }
    this.edges = EDGES.filter(e => e.w.c !== 'V' && e.len > 10); const WC = { P: 4, T: 4, S: 3, U: 2, R: 1.2, L: .8 }; this.cum = []; let acc = 0; for (const e of this.edges) { acc += (WC[e.w.c] || .5) * Math.min(e.len, 100); this.cum.push(acc); }
    const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .85 });
    const mk = (geo) => { const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; m.castShadow = hq; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(m); return m; };
    const torso = new THREE.CapsuleGeometry(.19, .42, 3, 10); torso.scale(1, 1, .62); torso.translate(0, 1.22, 0);
    const head = new THREE.SphereGeometry(.115, 12, 10); head.scale(1, 1.1, 1); head.translate(0, 1.71, 0);
    const hair = new THREE.SphereGeometry(.122, 12, 8, 0, Math.PI * 2, 0, Math.PI * .55); hair.translate(0, 1.73, -.01);
    const leg = new THREE.CapsuleGeometry(.075, .72, 3, 8); leg.translate(0, -.44, 0);
    const arm = new THREE.CapsuleGeometry(.055, .5, 3, 8); arm.translate(0, -.3, 0);
    this.m = { torso: mk(torso), head: mk(head), hair: mk(hair), legL: mk(leg), legR: mk(leg.clone()), armL: mk(arm), armR: mk(arm.clone()) };
    this.o = new THREE.Object3D(); this.base = new THREE.Matrix4(); this.part = new THREE.Matrix4(); this.tmp = new THREE.Matrix4();
    const c = new THREE.Color(), pick = a => a[Math.floor(this.R() * a.length)];
    for (let i = 0; i < n; i++) { const shirt = pick(SHIRT), pants = pick(PANTS), skin = pick(SKIN), hairc = pick(HAIR);
      this.m.torso.setColorAt(i, c.set(shirt)); this.m.armL.setColorAt(i, c.set(shirt)); this.m.armR.setColorAt(i, c.set(shirt));
      this.m.legL.setColorAt(i, c.set(pants)); this.m.legR.setColorAt(i, c.set(pants)); this.m.head.setColorAt(i, c.set(skin)); this.m.hair.setColorAt(i, c.set(hairc));
      this.list.push({ i, e: null, fwd: true, t: 0, side: 1, v: 1.2, sp: .95 + this.R() * .6, ph: this.R() * 6, x: 0, y: 0, h: 0, rx: 0, ry: 0, scale: .9 + this.R() * .2, wait: 0 }); }
    for (const m of Object.values(this.m)) m.instanceColor.needsUpdate = true;
  }
  spawn(p, cx, cy, near) { const R = this.R; for (let k = 0; k < 300; k++) { const r = R() * this.cum[this.cum.length - 1]; let lo = 0, hi = this.cum.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (this.cum[m] < r) lo = m + 1; else hi = m; } const e = this.edges[lo]; const A = NODES[e.a], B = NODES[e.b];
      const mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2, d = Math.hypot(mx - cx, my - cy); if (d > (near ? 170 : 190) || d < (near ? 8 : 60)) continue;
      Object.assign(p, { e, fwd: R() < .5, t: R() * e.len, side: R() < .5 ? 1 : -1, wait: 0 }); this.pose(p); p.rx = p.x; p.ry = p.y; return true; }
    return false; }
  pose(p) { const A = NODES[p.fwd ? p.e.a : p.e.b], B = NODES[p.fwd ? p.e.b : p.e.a]; const L = p.e.len, ux = (B.x - A.x) / L, uy = (B.y - A.y) / L; const off = p.e.w.w / 2 + 2.05;
    p.x = A.x + ux * p.t + uy * off * p.side; p.y = A.y + uy * p.t - ux * off * p.side; p.h = Math.atan2(uy, ux); }
  init(cx, cy) { for (const p of this.list) this.spawn(p, cx, cy, true); }
  // car: {x,y,h,v}; dönüş: çarpma hızı (0 = yok)
  step(dt, car) { let hit = 0; const fx = Math.cos(car.h), fy = Math.sin(car.h);
    for (const p of this.list) { if (!p.e) { this.spawn(p, car.x, car.y, false); continue; }
      if (Math.hypot(p.x - car.x, p.y - car.y) > 700) { this.spawn(p, car.x, car.y, true); continue; }
      if (Math.hypot(p.x - car.x, p.y - car.y) > 210) { if (!this.spawn(p, car.x, car.y, false)) p.e = null; continue; }
      // araç kaldırıma çıktıysa ve yakınsa: dur
      const dx = p.x - car.x, dy = p.y - car.y; const f = dx * fx + dy * fy, s = Math.abs(-dx * fy + dy * fx);
      if (f > -2.6 && f < 2.6 + Math.abs(car.v) * .8 && s < 1.6) { p.wait = .8; if (f > -2.4 && f < 2.4 && s < 1.15 && Math.abs(car.v) > 1.2) { hit = Math.max(hit, Math.abs(car.v)); p.side = -p.side; } }
      if (p.wait > 0) { p.wait -= dt; p.v = Math.max(0, p.v - dt * 4); } else p.v += (p.sp - p.v) * Math.min(1, dt * 2);
      p.t += p.v * dt;
      if (p.t > p.e.len) { p.t -= p.e.len; const node = p.fwd ? p.e.b : p.e.a; const opts = this.adj[node].filter(o => o.e !== p.e); const o = opts.length ? opts[Math.floor(this.R() * opts.length)] : { e: p.e, fwd: !p.fwd }; p.e = o.e; p.fwd = o.fwd; if (p.t > p.e.len) p.t = 0; }
      this.pose(p); const k = Math.min(1, dt * 5); p.rx += (p.x - p.rx) * k; p.ry += (p.y - p.ry) * k; p.ph += p.v * dt * 3.2; }
    return hit; }
  render() { const o = this.o, M = this.m, b = this.base, q = this.part, t = this.tmp; const Z = new THREE.Matrix4().makeScale(0, 0, 0);
    for (const p of this.list) { const i = p.i; if (!p.e) { for (const m of Object.values(M)) m.setMatrixAt(i, Z); continue; }
      const sw = Math.sin(p.ph) * Math.min(1, p.v) * .55, bob = Math.abs(Math.cos(p.ph)) * .035 * Math.min(1, p.v);
      o.position.set(p.rx, bob, -p.ry); o.rotation.set(0, p.h - Math.PI / 2, 0); o.scale.setScalar(p.scale); o.updateMatrix(); b.copy(o.matrix);
      M.torso.setMatrixAt(i, b); M.head.setMatrixAt(i, b); M.hair.setMatrixAt(i, b);
      const limb = (m, x, y, ang) => { q.makeTranslation(x, y, 0); t.makeRotationX(ang); q.multiply(t); m.setMatrixAt(i, t.multiplyMatrices(b, q)); };
      limb(M.legL, -.1, .93, sw); limb(M.legR, .1, .93, -sw); limb(M.armL, -.25, 1.47, -sw * .8); limb(M.armR, .25, 1.47, sw * .8); }
    for (const m of Object.values(M)) m.instanceMatrix.needsUpdate = true; }
}
