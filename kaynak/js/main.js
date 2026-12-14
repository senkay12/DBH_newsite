import * as THREE from 'three';
import { mergeGeometries } from '../lib/BufferGeometryUtils.js';
import { CUSTOMERS } from './data.js';
import { buildWorld, cullTrees, SIGNPOS, WAYS, NODES, EDGES, nearestEdge, nearestNode, route, solidsNear, onLand, rng, streetName, COAST, PARKS } from './world.js';
import { XM } from './xmb.js';
import { Sky } from '../lib/Sky.js';
import { playerCar, TrafficFleet } from './vehicles.js';
import { Pedestrians } from './peds.js';

const $ = s => document.querySelector(s);
const params = new URLSearchParams(location.search);
const LOW = params.has('low') || (matchMedia('(pointer:coarse)').matches && Math.min(screen.width, screen.height) < 500);

// ---------- oyun durumu ----------
export const G = {
  clock: 8 * 60 + 30, // dakika
  dayEnd: 18 * 60,
  car: { x: 0, y: 0, h: 0, v: 0, steer: 0, dmg: 0, speedT: 0, wrongT: 0 },
  pen: { speed: 0, wrong: 0, crash: 0, park: 0 },
  target: null, paused: true, phoneOpen: false, camMode: 0, started: false,
  customers: CUSTOMERS.filter(c => c.today).sort((a, b) => a.order - b.order),
  others: CUSTOMERS.filter(c => !c.today),
  log: [], toast: null
};
G.customers.forEach((c, i) => { c.seq = i + 1; c.status = 'planned'; c.addr = ''; });

// ---------- sahne ----------
const HQ = !LOW;
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, HQ ? 2 : 1.5));
renderer.setSize(innerWidth, innerHeight); renderer.shadowMap.enabled = true; renderer.shadowMap.type = HQ ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = .92;
$('#world').appendChild(renderer.domElement);
const scene = new THREE.Scene();
// fiziksel gökyüzü (Preetham) + ondan üretilen ortam ışığı (yansımalar için)
const SUN_DIR = new THREE.Vector3().setFromSphericalCoords(1, THREE.MathUtils.degToRad(90 - 46), THREE.MathUtils.degToRad(38));
const sky = new Sky(); sky.scale.setScalar(2000); const su = sky.material.uniforms;
su.turbidity.value = 4.5; su.rayleigh.value = 1.25; su.mieCoefficient.value = .004; su.mieDirectionalG.value = .78; su.sunPosition.value.copy(SUN_DIR);
scene.add(sky);
{ const pm = new THREE.PMREMGenerator(renderer); const envScene = new THREE.Scene(); const s2 = new Sky(); s2.scale.setScalar(1000); s2.material.uniforms.sunPosition.value.copy(SUN_DIR);
  for (const k of ['turbidity', 'rayleigh', 'mieCoefficient', 'mieDirectionalG']) s2.material.uniforms[k].value = su[k].value;
  envScene.add(s2); const gnd = new THREE.Mesh(new THREE.CircleGeometry(900, 24), new THREE.MeshBasicMaterial({ color: 0x6f6a5c })); gnd.rotation.x = -Math.PI / 2; gnd.position.y = -40; envScene.add(gnd);
  scene.environment = pm.fromScene(envScene, .02).texture; scene.environmentIntensity = .09; pm.dispose(); }
scene.fog = new THREE.Fog(0xbcd3e3, 220, HQ ? 1100 : 650);
const camera = new THREE.PerspectiveCamera(58, innerWidth / innerHeight, 0.4, 2600);
const hemi = new THREE.HemisphereLight(0xcfe4ff, 0x9c8f78, .35); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff0d6, 3.2); sun.castShadow = true; const SH = HQ ? 90 : 55; sun.shadow.mapSize.set(HQ ? 2048 : 1024, HQ ? 2048 : 1024);
Object.assign(sun.shadow.camera, { left: -SH, right: SH, top: SH, bottom: -SH, near: 10, far: 450 }); sun.shadow.bias = -0.0003; sun.shadow.normalBias = .04; scene.add(sun, sun.target);
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });

const W = buildWorld(scene, [...G.customers, ...G.others.filter(c => Math.abs(c.x) < 1400 && Math.abs(c.y) < 1400)], { detail: HQ ? 2 : 1 });
G.customers.forEach(c => { c.addr = streetName(c.door?.x ?? c.x, c.door?.y ?? c.y) + ', Çağlayan Mah., Muratpaşa'; });
G.others.forEach(c => { c.addr = streetName(c.x, c.y) + ', Çağlayan Mah., Muratpaşa'; const o = W.shopObjs[c.id]; if (o) { o.beacon.visible = false; } });

// depo (Rıhtım Dağıtım) — bölgenin batısında servis yolu
const DEPOT = (() => { const n = NODES[nearestNode(-1010, -430)]; return { x: n.x, y: n.y }; })();
{ const g = new THREE.Group(); g.position.set(DEPOT.x - 26, 0, -(DEPOT.y + 8));
  const hall = new THREE.Mesh(new THREE.BoxGeometry(34, 9, 20), new THREE.MeshStandardMaterial({ color: 0xdfe3e6, roughness: .8 })); hall.position.y = 4.5; hall.castShadow = true; g.add(hall);
  const band = new THREE.Mesh(new THREE.BoxGeometry(34.2, 1.6, 20.2), new THREE.MeshStandardMaterial({ color: 0x0b62a8 })); band.position.y = 8.2; g.add(band);
  const c = document.createElement('canvas'); c.width = 512; c.height = 64; const x = c.getContext('2d'); x.fillStyle = '#0b62a8'; x.fillRect(0, 0, 512, 64); x.fillStyle = '#fff'; x.font = 'bold 40px system-ui'; x.textAlign = 'center'; x.fillText('RIHTIM DAĞITIM · Dalga İçecek', 256, 46);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Mesh(new THREE.PlaneGeometry(30, 3.6), new THREE.MeshBasicMaterial({ map: t })); s.position.set(0, 8.2, 10.15); g.add(s);
  scene.add(g); }

// ---------- araç ----------
const carObj = playerCar(HQ); scene.add(carObj);
const carShadow = new THREE.Mesh(new THREE.PlaneGeometry(4.9, 2.2), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: .32, depthWrite: false, map: (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 4, 32, 32, 32); gr.addColorStop(0, '#fff'); gr.addColorStop(1, '#000'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); return t; })(), alphaTest: 0 })); carShadow.material.alphaMap = carShadow.material.map; carShadow.material.map = null; carShadow.material.color.set(0); carShadow.rotation.x = -Math.PI / 2; scene.add(carShadow);

// başlangıç: depo önü, yola paralel
{ const ne = nearestEdge(DEPOT.x, DEPOT.y, 100); const a = NODES[ne.e.a], b = NODES[ne.e.b]; Object.assign(G.car, { x: ne.qx, y: ne.qy, h: Math.atan2(b.y - a.y, b.x - a.x) }); }

// ---------- trafik ----------
const NPC = []; const NCOL = [0xe8e8e8, 0x2b2f36, 0x9aa3ad, 0x7a1f1f, 0x1f3f7a, 0xf4f4f4, 0xb8b8b0, 0x30503a, 0xffffff, 0x5a5a60, 0x8a6f4f, 0x3f6f9a];
const TR = rng(42);
const busy = EDGES.filter(e => e.w.c !== 'V' && e.len > 8);
const NCOUNT = HQ ? { sedan: 20, hatch: 16, van: 12, taxi: 8 } : { sedan: 11, hatch: 9, van: 6, taxi: 4 };
const WCLS = { P: 5, T: 4, S: 3, U: 2, R: 1, L: .6 }; const busyW = []; { let acc = 0; for (const e of busy) { acc += (WCLS[e.w.c] || .5) * Math.min(e.len, 120); busyW.push(acc); } }
const pickBusy = () => { const r = TR() * busyW[busyW.length - 1]; let lo = 0, hi = busyW.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (busyW[m] < r) lo = m + 1; else hi = m; } return busy[lo]; };
const FLEET = new TrafficFleet(scene, HQ, NCOUNT);
for (const [type, n] of Object.entries(NCOUNT)) for (let k = 0; k < n; k++) { const slot = FLEET.alloc(type, type === 'taxi' ? 0xf2c31b : type === 'van' && TR() < .6 ? 0xf3f3f1 : NCOL[Math.floor(TR() * NCOL.length)]);
  const e = busy[Math.floor(TR() * busy.length)]; NPC.push({ e, fwd: !e.w.oneway ? TR() < .5 : true, t: TR() * e.len, v: 0, vmax: (type === 'van' ? 7.5 : 8.5) + TR() * 4.5, slot, x: 0, y: 0, h: 0, rh: 0 }); }
// trafik oyuncunun çevresinde tutulur: uzaklaşan araç görüş alanı dışında yeniden konumlanır
function npcRespawn(n, init) { const c = G.car, fx = Math.cos(c.h), fy = Math.sin(c.h);
  for (let k = 0; k < 400; k++) { const e = pickBusy(); const A = NODES[e.a], B = NODES[e.b]; const mx = (A.x + B.x) / 2 - c.x, my = (A.y + B.y) / 2 - c.y; const d = Math.hypot(mx, my);
    if (d > 270 || d < (init ? 20 : 90)) continue; if (!init && d < 200 && (mx * fx + my * fy) / d > .25) continue;
    if (NPC.some(o => o !== n && Math.hypot(o.x - (A.x + B.x) / 2, o.y - (A.y + B.y) / 2) < 12)) continue;
    n.e = e; n.fwd = e.w.oneway ? true : TR() < .5; n.t = e.len / 2; n.v = n.vmax * .6; npcPose(n); n.rh = n.h; return; } }
function npcPose(n) { const A = NODES[n.fwd ? n.e.a : n.e.b], B = NODES[n.fwd ? n.e.b : n.e.a]; const L = n.e.len, ux = (B.x - A.x) / L, uy = (B.y - A.y) / L;
  const off = n.e.w.oneway ? (n.e.w.w > 8 ? n.e.w.w / 4 : 0) : n.e.w.w / 4; n.x = A.x + ux * n.t + uy * off; n.y = A.y + uy * n.t - ux * off; n.h = Math.atan2(uy, ux); }
function npcStep(n, dt) {
  // önündeki araç
  let lim = n.vmax; const fx = Math.cos(n.h), fy = Math.sin(n.h);
  const check = (x, y) => { const dx = x - n.x, dy = y - n.y, f = dx * fx + dy * fy, s = Math.abs(-dx * fy + dy * fx); if (f > 0 && f < 12 && s < 2.4) lim = Math.min(lim, Math.max(0, (f - 5) * 1.2)); };
  check(G.car.x, G.car.y); for (const o of NPC) if (o !== n && Math.abs(o.x - n.x) < 14 && Math.abs(o.y - n.y) < 14) check(o.x, o.y);
  n.v += Math.max(-8 * dt, Math.min(2.5 * dt, lim - n.v)); n.t += n.v * dt;
  while (n.t > n.e.len) { n.t -= n.e.len; const node = n.fwd ? n.e.b : n.e.a; const prevE = n.e; let opts = NODES[node].out.filter(o => o.e !== prevE && o.e.w.c !== 'V'); if (!opts.length) opts = NODES[node].out;
    if (!opts.length) { n.fwd = !n.fwd; n.t = 0; break; } const o = opts[Math.floor(TR() * opts.length)]; n.e = o.e; n.fwd = o.fwd; }
  npcPose(n); let d = n.h - n.rh; d = Math.atan2(Math.sin(d), Math.cos(d)); n.rh += d * Math.min(1, dt * 8);
}

// ---------- navigasyon ----------
const navMat = new THREE.MeshBasicMaterial({ color: 0x19b6ff, transparent: true, opacity: .55, depthWrite: false });
let navMesh = null, navPts = null, navTimer = 0;
export function setTarget(c) { G.target = c; navTimer = 0; updateNav(true); }
function updateNav(force) {
  if (navMesh) { scene.remove(navMesh); navMesh.geometry.dispose(); navMesh = null; navPts = null; }
  const c = G.target; if (!c || !c.curb) return;
  const from = nearestNode(G.car.x + Math.cos(G.car.h) * 6, G.car.y + Math.sin(G.car.h) * 6), to = nearestNode(c.curb.x, c.curb.y);
  const r = route(from, to); if (!r) return;
  navPts = [[G.car.x, G.car.y], ...r.nodes.map(n => [NODES[n].x, NODES[n].y]), [c.curb.x, c.curb.y]];
  const segs = []; for (let i = 1; i < navPts.length; i++) { const a = navPts[i - 1], b = navPts[i]; const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < .5) continue; const g = new THREE.PlaneGeometry(L, 1.6); g.rotateX(-Math.PI / 2); g.rotateY(Math.atan2(b[1] - a[1], b[0] - a[0])); g.translate((a[0] + b[0]) / 2, .22, -(a[1] + b[1]) / 2); segs.push(g); }
  if (segs.length) { navMesh = new THREE.Mesh(mergeGeometries(segs), navMat); navMesh.renderOrder = 2; scene.add(navMesh); }
  G.navLen = r.len;
}
function navDeviation() { if (!navPts) return 0; let best = 1e9; for (let i = 1; i < navPts.length; i++) { const a = navPts[i - 1], b = navPts[i]; const dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy || 1; let t = ((G.car.x - a[0]) * dx + (G.car.y - a[1]) * dy) / L2; t = Math.max(0, Math.min(1, t)); best = Math.min(best, Math.hypot(G.car.x - a[0] - t * dx, G.car.y - a[1] - t * dy)); } return best; }

// ---------- mini harita ----------
const MM = { s: 0.55, cv: document.createElement('canvas') };
{ let mnx = 1e9, mny = 1e9, mxx = -1e9, mxy = -1e9; for (const n of NODES) { mnx = Math.min(mnx, n.x); mny = Math.min(mny, n.y); mxx = Math.max(mxx, n.x); mxy = Math.max(mxy, n.y); }
  MM.x0 = mnx - 60; MM.y1 = mxy + 60; MM.cv.width = Math.ceil((mxx - mnx + 120) * MM.s); MM.cv.height = Math.ceil((mxy - mny + 120) * MM.s);
  const g = MM.cv.getContext('2d'); g.fillStyle = '#2b6d8f'; g.fillRect(0, 0, MM.cv.width, MM.cv.height);
  const P = (x, y) => [(x - MM.x0) * MM.s, (MM.y1 - y) * MM.s];
  g.fillStyle = '#e7e1d3'; g.beginPath(); const land = [...COAST, [5000, COAST[COAST.length - 1][1]], [5000, 5000], [-5000, 5000], [-5000, COAST[0][1]]]; land.forEach((p, i) => { const q = P(...p); i ? g.lineTo(...q) : g.moveTo(...q); }); g.fill();
  g.fillStyle = '#b9d199'; for (const p of PARKS) { g.beginPath(); p.forEach((q, i) => { const r = P(...q); i ? g.lineTo(...r) : g.moveTo(...r); }); g.fill(); }
  g.lineCap = 'round'; g.lineJoin = 'round';
  for (const pass of [0, 1]) for (const w of WAYS) { g.strokeStyle = pass ? (w.c === 'P' ? '#ffd57a' : '#ffffff') : '#c3baa7'; g.lineWidth = Math.max(1.5, w.w * MM.s) + (pass ? 0 : 2); g.beginPath(); w.pts.forEach((p, i) => { const q = P(...p); i ? g.lineTo(...q) : g.moveTo(...q); }); g.stroke(); } }
const mmc = $('#mm'), mmx = mmc.getContext('2d');
function drawMinimap() {
  const S = mmc.width, R = S / 2, sc = MM.s * 1.0; mmx.save(); mmx.clearRect(0, 0, S, S); mmx.beginPath(); mmx.arc(R, R, R, 0, Math.PI * 2); mmx.clip();
  mmx.translate(R, R); mmx.rotate(G.car.h - Math.PI / 2); const cx = (G.car.x - MM.x0) * MM.s, cy = (MM.y1 - G.car.y) * MM.s; mmx.scale(sc / MM.s * 1.6, sc / MM.s * 1.6); mmx.drawImage(MM.cv, -cx, -cy);
  const P = (x, y) => [(x - MM.x0) * MM.s - cx, (MM.y1 - y) * MM.s - cy];
  if (navPts) { mmx.strokeStyle = '#0a9bf0'; mmx.lineWidth = 3; mmx.beginPath(); navPts.forEach((p, i) => { const q = P(...p); i ? mmx.lineTo(...q) : mmx.moveTo(...q); }); mmx.stroke(); }
  for (const c of G.customers) { const q = P(c.door?.x ?? c.x, c.door?.y ?? c.y); mmx.fillStyle = c === G.target ? '#0a9bf0' : c.status === 'planned' ? '#1f3550' : c.status === 'sale' ? '#17a34a' : '#e08a00'; mmx.beginPath(); mmx.arc(q[0], q[1], c === G.target ? 4.5 : 3, 0, 7); mmx.fill(); }
  const d = P(DEPOT.x, DEPOT.y); mmx.fillStyle = '#ffb703'; mmx.fillRect(d[0] - 3, d[1] - 3, 6, 6);
  mmx.restore(); mmx.fillStyle = '#ffb703'; mmx.beginPath(); mmx.moveTo(R, R - 9); mmx.lineTo(R + 6, R + 7); mmx.lineTo(R, R + 3); mmx.lineTo(R - 6, R + 7); mmx.fill();
  mmx.strokeStyle = '#ffffff55'; mmx.lineWidth = 2; mmx.beginPath(); mmx.arc(R, R, R - 1, 0, 7); mmx.stroke();
  mmx.fillStyle = '#fff'; mmx.font = 'bold 11px system-ui'; mmx.textAlign = 'center'; const nrot = -(G.car.h - Math.PI / 2); mmx.fillText('K', R + Math.sin(nrot) * (R - 10), R - Math.cos(nrot) * (R - 10) + 4);
}

// ---------- giriş ----------
const keys = {}; const DRIVE = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
addEventListener('keydown', e => { if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT') return; keys[e.code] = true;
  if (DRIVE.includes(e.code)) { e.preventDefault(); if (G.started) { if (XM.visitCust) { flash(`Ziyaret sürüyor (${XM.visitCust.name}): XMobile'da ■ Bitir`, 'info'); XM.open(); } else if (G.phoneOpen) XM.close(); } }
  if (e.code === 'KeyP' || e.code === 'Tab') { e.preventDefault(); XM.toggle(); }
  if (e.code === 'KeyC') G.camMode = (G.camMode + 1) % 3;
  if (e.code === 'KeyE') tryArrive(); if (e.code === 'KeyG') XM.summary(); if (e.code === 'Escape' && G.phoneOpen) XM.close();
  if (e.code === 'KeyN') nextTarget();
});
addEventListener('keyup', e => keys[e.code] = false);
const touch = { x: 0, y: 0 };
// Sol başparmak joystick'i: ekranın sol yarısında nereye dokunulursa orada belirir (yüzen joystick)
(() => {
  const zone = document.getElementById('joy'), base = document.getElementById('joyBase'), knob = document.getElementById('joyKnob');
  if (!zone) return; const R = 56; let id = null, cx = 0, cy = 0;
  const set = (x, y) => { let dx = x - cx, dy = y - cy; const d = Math.hypot(dx, dy); if (d > R) { dx *= R / d; dy *= R / d; }
    knob.style.transform = `translate(${dx}px,${dy}px)`; const dz = v => Math.abs(v) < .14 ? 0 : (v - Math.sign(v) * .14) / .86;
    touch.x = dz(dx / R); touch.y = dz(-dy / R); };
  zone.addEventListener('pointerdown', e => { if (id !== null) return; e.preventDefault(); zone.querySelector('.hint')?.remove(); id = e.pointerId; zone.setPointerCapture(id);
    cx = e.clientX; cy = e.clientY; base.style.left = cx + 'px'; base.style.top = cy + 'px'; base.classList.add('on'); set(cx, cy);
    if (XM.visitCust) { flash(`Ziyaret sürüyor: XMobile'da ■ Bitir`, 'info'); XM.open(); } else if (G.phoneOpen) XM.close(); });
  zone.addEventListener('pointermove', e => { if (e.pointerId === id) { e.preventDefault(); set(e.clientX, e.clientY); } });
  const end = e => { if (e.pointerId !== id) return; id = null; touch.x = touch.y = 0; base.classList.remove('on'); knob.style.transform = ''; };
  zone.addEventListener('pointerup', end); zone.addEventListener('pointercancel', end); zone.addEventListener('lostpointercapture', end);
})();

// ---------- sürüş fiziği ----------
const SPEED_LIMIT = 50; // km/s, yerleşim yeri
function physics(dt) {
  const c = G.car; const inp = { t: 0, b: 0, s: 0 };
  if (!G.phoneOpen && !G.paused && !XM.visitCust) {
    inp.t = Math.max((keys.KeyW || keys.ArrowUp) ? 1 : 0, Math.max(0, touch.y)); inp.b = Math.max((keys.KeyS || keys.ArrowDown) ? 1 : 0, Math.max(0, -touch.y));
    const ks = ((keys.KeyA || keys.ArrowLeft) ? 1 : 0) - ((keys.KeyD || keys.ArrowRight) ? 1 : 0); inp.s = ks || -touch.x;
    if (keys.Space) inp.hb = 1;
  }
  const vmax = 24;
  if (inp.t) c.v += (c.v < 0 ? 7 : 3.4 * (1 - Math.max(0, c.v) / (vmax * (.35 + .65 * inp.t)))) * inp.t * dt;
  if (inp.b) { if (c.v > .3) c.v -= 8.5 * inp.b * dt; else c.v = Math.max(-4.5, c.v - 2.2 * inp.b * dt); }
  if (inp.hb) c.v -= Math.sign(c.v) * Math.min(Math.abs(c.v), 10 * dt);
  c.v -= c.v * .045 * dt + Math.sign(c.v) * Math.min(Math.abs(c.v), (inp.t || inp.b ? .15 : .9) * dt);
  const maxSt = .58 / (1 + Math.abs(c.v) * .07); c.steer += (inp.s * maxSt - c.steer) * Math.min(1, dt * 7);
  c.h += c.v / 2.65 * Math.tan(c.steer) * dt;
  const nx = c.x + Math.cos(c.h) * c.v * dt, ny = c.y + Math.sin(c.h) * c.v * dt;
  c.x = nx; c.y = ny;
  // çarpışma: arabayı 3 daire ile temsil et
  let hit = 0; const fx = Math.cos(c.h), fy = Math.sin(c.h);
  for (const k of [-1.45, 0, 1.45]) { const px = c.x + fx * k, py = c.y + fy * k, r = .95;
    for (const s of solidsNear(px, py)) { const ca = Math.cos(s.ang), sa = Math.sin(s.ang); const lx = (px - s.x) * ca + (py - s.y) * sa, ly = -(px - s.x) * sa + (py - s.y) * ca;
      const qx = Math.max(-s.hw, Math.min(s.hw, lx)), qy = Math.max(-s.hd, Math.min(s.hd, ly)); let dx = lx - qx, dy = ly - qy, d = Math.hypot(dx, dy);
      if (d < r) { if (d < 1e-4) { dx = 0; dy = 1; d = 0; } const push = (r - d) / (d || 1); const wx = (dx * ca - dy * sa) * (d ? push : r), wy = (dx * sa + dy * ca) * (d ? push : r); c.x += wx; c.y += wy; hit = Math.max(hit, Math.abs(c.v)); } }
    for (const n of NPC) { const dx = px - n.x, dy = py - n.y, d = Math.hypot(dx, dy); if (d < 2.1 && d > 0) { c.x += dx / d * (2.1 - d); c.y += dy / d * (2.1 - d); hit = Math.max(hit, Math.abs(c.v - n.v * Math.cos(n.h - c.h))); n.v = 0; } }
  }
  if (!onLand(c.x, c.y)) { c.x -= fx * c.v * dt * 2; c.y -= fy * c.v * dt * 2; hit = Math.max(hit, Math.abs(c.v)); }
  if (hit > 0) { if (hit > 3.5 && !c.hitCool) { c.dmg = Math.min(100, c.dmg + Math.round(hit * 1.6)); G.pen.crash++; c.hitCool = 1.2; flash(`Çarpma! Hasar %${c.dmg}`, 'bad'); XM.event('crash', hit); } c.v *= -.18; }
  c.hitCool = Math.max(0, (c.hitCool || 0) - dt);
  // hız sınırı
  const kmh = Math.abs(c.v) * 3.6; if (kmh > SPEED_LIMIT + 5) { c.speedT += dt; if (c.speedT > 3) { c.speedT = -6; G.pen.speed++; flash(`Hız ihlali: ${Math.round(kmh)} km/s (sınır ${SPEED_LIMIT})`, 'bad'); XM.event('speed'); } } else c.speedT = Math.max(0, c.speedT - dt);
  // tek yön kuralı
  const ne = nearestEdge(c.x, c.y, 15); c.onEdge = ne;
  if (ne && ne.e.w.oneway && ne.d < ne.e.w.w / 2 && c.v > 2) { const A = NODES[ne.e.a], B = NODES[ne.e.b]; const dir = (B.x - A.x) * fx + (B.y - A.y) * fy; if (dir < 0) { c.wrongT += dt; if (c.wrongT > 2.5) { c.wrongT = -8; G.pen.wrong++; flash('Tek yön yola ters girdiniz', 'bad'); XM.event('wrong'); } } else c.wrongT = Math.max(0, c.wrongT - dt); }
  return inp;
}

// ---------- varış / park ----------
export function nearCustomer() { let best = null; for (const c of G.customers) { if (!c.door) continue; const d = Math.hypot(c.door.x - G.car.x, c.door.y - G.car.y); if (!best || d < best.d) best = { c, d }; } return best; }
export function parkingCheck() { // ana yolda çift sıra park mı?
  const ne = G.car.onEdge; if (!ne) return { ok: true, txt: 'Yol dışı park' }; const w = ne.e.w; const edgeDist = w.w / 2 - ne.d;
  if ('PTS'.includes(w.c) && edgeDist > 2.2) return { ok: false, txt: `${w.name || 'Ana yol'} üzerinde şeride park` };
  return { ok: true, txt: 'Kaldırım kenarı' };
}
function tryArrive() { const n = nearCustomer(); if (!n || n.d > 45) { flash('Yakında rota müşterisi yok (45 m)', 'info'); return; } if (Math.abs(G.car.v) > .6) { flash('Önce aracı durdurun', 'info'); return; } XM.openCustomer(n.c, true); }
function nextTarget() { const c = G.customers.find(c => c.status === 'planned' && c !== G.target) || null; if (c) { setTarget(c); flash(`Navigasyon: ${c.seq}. ${c.name}`, 'info'); } }

// ---------- HUD ----------
let flashT = 0; export function flash(t, kind = 'info') { const el = $('#flash'); el.textContent = t; el.className = 'show ' + kind; flashT = 3.2; }
const fmtClock = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(Math.floor(m % 60)).padStart(2, '0');
function hud() {
  const c = G.car, kmh = Math.round(Math.abs(c.v) * 3.6);
  $('#spd b').textContent = kmh; $('#spd').classList.toggle('over', kmh > SPEED_LIMIT + 5);
  { const ne = c.onEdge; const nm = ne && ne.d < ne.e.w.w / 2 + 4 ? (ne.e.w.name || 'İsimsiz sokak') : ''; if (nm !== hud.st) { hud.st = nm; $('#street').textContent = nm; $('#street').style.display = nm ? '' : 'none'; } }
  $('#clock').textContent = fmtClock(G.clock); $('#dmg').textContent = '%' + c.dmg;
  const done = G.customers.filter(x => x.status !== 'planned').length; $('#prog').textContent = `${done}/${G.customers.length}`;
  $('#ciro').textContent = XM.ciroText();
  const t = G.target; const n = nearCustomer();
  if (t) { const d = Math.hypot((t.door?.x ?? t.x) - c.x, (t.door?.y ?? t.y) - c.y); $('#tgt').innerHTML = `<small>HEDEF ${t.seq}/${G.customers.length}</small><b>${t.name}</b><span>${d < 1000 ? Math.round(d) + ' m' : (d / 1000).toFixed(1) + ' km'} · ${t.addr.split(',')[0]}</span>`; }
  else $('#tgt').innerHTML = `<small>HEDEF</small><b>Seçilmedi</b><span>Telefondan Rota'yı açın (P)</span>`;
  const near = n && n.d < 45 && !G.phoneOpen; $('#arrive').classList.toggle('show', !!near && Math.abs(c.v) < .6); if (near) $('#arrive').innerHTML = `<b>${n.c.name}</b> · ${Math.round(n.d)} m<br><span>Ziyarete başla <kbd>E</kbd></span>`;
  if (flashT > 0 && (flashT -= 1 / 60) <= 0) $('#flash').className = '';
}
$('#arrive').addEventListener('click', tryArrive); $('#phoneBtn').addEventListener('click', () => XM.toggle()); $('#camBtn').addEventListener('click', () => G.camMode = (G.camMode + 1) % 3);

// ---------- kamera ----------
const camPos = new THREE.Vector3(), camLook = new THREE.Vector3();
function updateCamera(dt, first) {
  const c = G.car, fx = Math.cos(c.h), fy = Math.sin(c.h);
  let pos, look;
  if (G.camMode === 0) { const back = 9.5 + Math.abs(c.v) * .12; pos = new THREE.Vector3(c.x - fx * back, 4.4, -(c.y - fy * back)); look = new THREE.Vector3(c.x + fx * 6, 1.3, -(c.y + fy * 6)); }
  else if (G.camMode === 1) { pos = new THREE.Vector3(c.x - fx * 20, 22, -(c.y - fy * 20)); look = new THREE.Vector3(c.x + fx * 10, 0, -(c.y + fy * 10)); }
  else { pos = new THREE.Vector3(c.x + fx * .2, 1.25, -(c.y + fy * .2)); look = new THREE.Vector3(c.x + fx * 20, 1.1, -(c.y + fy * 20)); }
  if (G.phoneOpen && XM.visitCust) { const s = XM.visitCust.shop; if (s) { pos = new THREE.Vector3(s.x - s.nx * (s.fd / 2 + 19) + Math.cos(s.ang) * 4, 9, -(s.y - s.ny * (s.fd / 2 + 19) + Math.sin(s.ang) * 4)); look = new THREE.Vector3(s.x - s.nx * s.fd / 2, 3, -(s.y - s.ny * s.fd / 2)); } }
  if (!(G.phoneOpen && XM.visitCust) && G.camMode !== 2) { // kamera duvar içine girmesin
    const sx = c.x, sy = c.y, ex = pos.x, ey = -pos.z; let tm = 1;
    for (let t = .12; t <= 1.0001; t += .04) { const px = sx + (ex - sx) * t, py = sy + (ey - sy) * t; let hit = false;
      for (const s of solidsNear(px, py)) { if (s.tree) continue; const ca = Math.cos(s.ang), sa = Math.sin(s.ang); const lx = (px - s.x) * ca + (py - s.y) * sa, ly = -(px - s.x) * sa + (py - s.y) * ca; if (Math.abs(lx) < s.hw + .8 && Math.abs(ly) < s.hd + .8) { hit = true; break; } }
      if (hit) { tm = Math.max(.12, t - .06); break; } }
    if (tm < 1) { pos.set(sx + (ex - sx) * tm, pos.y + (1 - tm) * 5, -(sy + (ey - sy) * tm)); }
  }
  const k = first ? 1 : 1 - Math.exp(-dt * (G.camMode === 2 ? 20 : 5)); camPos.lerp(pos, k); camLook.lerp(look, k); if (first) { camPos.copy(pos); camLook.copy(look); }
  camera.position.copy(camPos); camera.lookAt(camLook); if (window.__cam) { camera.position.set(...window.__cam[0]); camera.lookAt(...window.__cam[1]); }
  { const tx = Math.round(c.x / 2) * 2, ty = Math.round(c.y / 2) * 2; sun.target.position.set(tx, 0, -ty); sun.position.set(tx + SUN_DIR.x * 260, SUN_DIR.y * 260, -ty + SUN_DIR.z * 260); }
}

// ---------- döngü ----------
let treeT = 0, treeAt = [1e9, 1e9];
let last = performance.now(), t0 = 0, firstCam = true, fpsAcc = 0, fpsN = 0, lowered = 0;
function frame(now) {
  const dtR = Math.min(.25, (now - last) / 1000); last = now; const steps = Math.ceil(dtR / .034), dt = dtR / steps; t0 += dtR;
  fpsAcc += dtR; fpsN++; if (fpsAcc > 4) { const fps = fpsN / fpsAcc; fpsAcc = 0; fpsN = 0; if (fps < 22 && lowered < 2 && !params.has('hq')) { lowered++; if (lowered === 1) { renderer.setPixelRatio(1); sun.shadow.mapSize.set(1024, 1024); sun.shadow.map?.dispose(); sun.shadow.map = null; scene.fog.far = 500; } else { renderer.shadowMap.enabled = false; sun.castShadow = false; scene.traverse(o => { if (o.material) o.material.needsUpdate = true; }); } flash('Grafik kalitesi düşürüldü (düşük kare hızı)', 'info'); } }
  if (!G.paused) {
    let inp; for (let i = 0; i < steps; i++) { inp = physics(dt); for (const n of NPC) npcStep(n, dt); }
    if (G.started) G.clock += dtR * 6 / 60;
    if (G.clock >= G.dayEnd && !G.dayOver) { G.dayOver = true; XM.dayEnd(true); }
    carObj.position.set(G.car.x, 0, -G.car.y); carObj.rotation.y = G.car.h; carShadow.position.set(G.car.x, .13, -G.car.y); carShadow.rotation.z = G.car.h;
    carObj.wheels.forEach((w, i) => { w.rotation.z -= G.car.v * dtR / .33; if (i < 2) w.rotation.y = G.car.steer; });
    carObj.tailMat.emissiveIntensity = inp.b ? 2.4 : .25;
    for (const n of NPC) { if (!n.e || Math.hypot(n.x - G.car.x, n.y - G.car.y) > 310) npcRespawn(n, Math.hypot(n.x - G.car.x, n.y - G.car.y) > 900); FLEET.place(n.slot, n.x, n.y, n.rh); } FLEET.commit();
    const ph = PEDS.step(dtR, G.car); if (ph > 0 && !G.car.pedCool) { G.car.pedCool = 3; G.pen.crash++; G.car.v *= .2; flash('Kaldırımda yayaya çarptınız! Kaldırıma çıkmayın', 'bad'); XM.event && XM.event('crash', ph); } G.car.pedCool = Math.max(0, (G.car.pedCool || 0) - dtR); PEDS.render();
    if ((treeT -= dtR) < 0 || Math.hypot(G.car.x - treeAt[0], G.car.y - treeAt[1]) > 60) { treeT = 1; treeAt = [G.car.x, G.car.y]; cullTrees(G.car.x, G.car.y, HQ ? 520 : 320); }
    if (G.target && (navTimer -= dtR) < 0) { navTimer = 1.2; if (!navPts || navDeviation() > 22) updateNav(); }
    if (G.target && navMesh) navMat.opacity = .4 + Math.sin(t0 * 4) * .15;
  }
  for (const c of G.customers) { const o = W.shopObjs[c.id]; if (o) { o.beacon.visible = c.status === 'planned' || c === G.target; o.ring.rotation.z = t0; o.pin.position.y = 14 + Math.sin(t0 * 2 + c.seq) * .6; } }
  updateCamera(dtR, firstCam); firstCam = false;
  renderer.render(scene, camera); drawMinimap(); hud();
  requestAnimationFrame(frame);
}
for (const n of NPC) npcRespawn(n, true);
cullTrees(G.car.x, G.car.y, HQ ? 520 : 320);
for (const n of NPC) FLEET.place(n.slot, n.x, n.y, n.rh); FLEET.commit();
const PEDS = new Pedestrians(scene, HQ ? 160 : 70, HQ); PEDS.init(G.car.x, G.car.y); PEDS.render();
G.customers.forEach(c => { const o = W.shopObjs[c.id]; if (o) o.setPin(c.seq, '#0b62a8'); });
export function refreshPins() { G.customers.forEach(c => { const o = W.shopObjs[c.id]; if (o) o.setPin(c.seq, c === G.target ? '#0a9bf0' : c.status === 'planned' ? '#0b62a8' : c.status === 'sale' ? '#17a34a' : '#e08a00'); }); }
XM.init(G, { setTarget, flash, nearCustomer, parkingCheck, refreshPins, DEPOT, streetName });
requestAnimationFrame(frame);

// başlangıç ekranı
$('#startBtn').addEventListener('click', e => { e.currentTarget.blur(); $('#intro').classList.add('hide'); G.paused = false; G.started = true; XM.boot(); });
window.__G = G; window.__R = { renderer, sun, scene, camera, NPC, SIGNPOS }; // test kancaları
window.__sim = (sec, k = {}) => { Object.assign(keys, k); const n = Math.round(sec * 30); for (let i = 0; i < n; i++) { physics(1 / 30); for (const m of NPC) npcStep(m, 1 / 30); } for (const q in k) keys[q] = false; return { x: G.car.x, y: G.car.y, v: G.car.v, dmg: G.car.dmg }; };
window.__tp = c => { const ne = nearestEdge(c.curb.x, c.curb.y, 60); const a = NODES[ne.e.a], b = NODES[ne.e.b]; Object.assign(G.car, { x: c.curb.x, y: c.curb.y, h: Math.atan2(b.y - a.y, b.x - a.x), v: 0 }); physics(0.001); };
