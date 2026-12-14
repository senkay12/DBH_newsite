// Araç modelleri: parçalar malzeme gruplarına ayrılır (boya, cam, koyu plastik, krom, far, stop, plaka).
// Oyuncu aracı ayrı Mesh'lerle, trafik ise tip başına InstancedMesh ile çizilir (az draw call).
import * as THREE from 'three';
import { mergeGeometries } from '../lib/BufferGeometryUtils.js';

export const CATS = ['paint', 'glass', 'dark', 'chrome', 'light', 'tail', 'plate'];

// tip tanımları: uzunluk boyunca yan profil, kabin profili, genişlik
const TYPES = {
  sedan: { half: .88, wb: [1.38, -1.40], wr: .33,
    body: [[2.30, .34], [2.34, .58], [2.22, .78], [1.55, .88], [.92, .97], [-1.15, 1.0], [-1.95, .99], [-2.28, .88], [-2.34, .62], [-2.30, .34]],
    cabin: [[.95, .97], [.30, 1.44], [-.55, 1.42], [-1.22, .99]], roof: [-.5, .27, 1.44], bpil: -.12 },
  hatch: { half: .86, wb: [1.25, -1.22], wr: .32,
    body: [[2.0, .34], [2.04, .58], [1.92, .78], [1.3, .88], [.72, .97], [-1.55, 1.02], [-1.92, .98], [-2.0, .62], [-1.98, .34]],
    cabin: [[.75, .97], [.12, 1.46], [-1.5, 1.44], [-1.85, 1.0]], roof: [-1.45, .1, 1.46], bpil: -.45 },
  van: { half: .92, wb: [1.42, -1.38], wr: .33,
    body: [[2.15, .36], [2.2, .62], [2.08, .86], [1.45, 1.0], [1.0, 1.08], [-2.12, 1.1], [-2.18, .7], [-2.15, .36]],
    cabin: [[1.02, 1.07], [.28, 1.8], [-2.05, 1.84], [-2.13, 1.12]], roof: [-2.05, .25, 1.84], bpil: -.2, panel: true },
};
TYPES.taxi = { ...TYPES.sedan, taxi: true };

function sideShape(pts, wb, wr) { // alt kenarda tekerlek kemerleri olan yan profil
  const sh = new THREE.Shape(); const first = pts[0]; sh.moveTo(first[0], first[1]);
  for (let i = 1; i < pts.length; i++) sh.lineTo(pts[i][0], pts[i][1]);
  const by = pts[pts.length - 1][1], ar = wr + .09, cy = wr;
  const arch = x => { sh.lineTo(x - ar, by); sh.absarc(x, cy, ar, Math.PI - Math.asin(Math.min(1, (by - cy) / ar)), Math.asin(Math.min(1, (by - cy) / ar)), true); };
  arch(wb[1]); arch(wb[0]); sh.lineTo(first[0], first[1]); return sh;
}
function taper(g, half, topY, endX0, endX1) { // kabin daralması + plan görünüşünde köşe yuvarlatma
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); let z = p.getZ(i);
    const s1 = 1 - Math.max(0, Math.min(1, (y - topY) / .25)) * .05; const ax = Math.abs(x); const t = Math.max(0, Math.min(1, (ax - endX0) / (endX1 - endX0))); const s2 = 1 - t * t * .14;
    z *= s1 * s2; p.setZ(i, z); }
  g.computeVertexNormals(); return g;
}
const box = (w, h, d, x, y, z) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); return g; };

// Bir aracı parça listeleri olarak üretir. withWheels=false: tekerlekler ayrı döndürülmek için dışarıda bırakılır.
export function vehicleParts(type = 'sedan', withWheels = true) {
  const T = TYPES[type]; const P = Object.fromEntries(CATS.map(c => [c, []]));
  const front = T.body[0][0], rear = T.body[T.body.length - 1][0], H = T.half;
  const bg = new THREE.ExtrudeGeometry(sideShape(T.body, T.wb, T.wr), { depth: H * 2 - .16, bevelEnabled: true, bevelSize: .08, bevelThickness: .08, bevelSegments: 3, curveSegments: 10 });
  bg.translate(0, 0, -(H - .08)); P.paint.push(taper(bg, H, .8, Math.min(front, -rear) - .55, Math.max(front, -rear) + .05));
  // kabin (cam) + tavan + direkler
  const cs = new THREE.Shape(); T.cabin.forEach((p, i) => i ? cs.lineTo(p[0], p[1]) : cs.moveTo(p[0], p[1]));
  const cg = new THREE.ExtrudeGeometry(cs, { depth: (H - .06) * 2, bevelEnabled: false }); cg.translate(0, 0, -(H - .06));
  { const p = cg.attributes.position; const y0 = T.cabin[0][1], y1 = T.roof[2]; for (let i = 0; i < p.count; i++) { const t = (p.getY(i) - y0) / (y1 - y0); p.setZ(i, p.getZ(i) * (1 - Math.max(0, t) * .14)); } cg.computeVertexNormals(); }
  P.glass.push(cg);
  const [r0, r1, ry] = T.roof; const rw = (H - .06) * 2 * .86;
  P.paint.push(box(r1 - r0 + .08, .07, rw + .04, (r0 + r1) / 2, ry + .02, 0));
  for (const s of [1, -1]) { P.paint.push(box(.12, ry - T.cabin[0][1], .05, T.bpil, (ry + T.cabin[0][1]) / 2, s * (rw / 2 + .06)));
    P.dark.push(box(Math.abs(T.cabin[0][0] - T.cabin[3][0]) - .1, .05, .03, (T.cabin[0][0] + T.cabin[3][0]) / 2, T.cabin[0][1] + .02, s * (H - .01))); // cam alt fitili
    P.paint.push(box(.2, .12, .14, T.cabin[0][0] - .12, T.cabin[0][1] + .1, s * (H + .06))); // ayna
    P.dark.push(box(.16, .03, .02, .25, .82, s * (H + .005)), box(.16, .03, .02, -.75, .84, s * (H + .005))); } // kapı kolları
  if (T.panel) { // hafif ticari: arka yan camlar kapalı panel
    for (const s of [1, -1]) P.paint.push(box(1.7, .6, .02, -1.05, 1.42, s * (rw / 2 + .04))); }
  // ön/arka: tampon, ızgara, farlar, stoplar, plakalar
  P.dark.push(box(.18, .2, H * 2 - .1, front - .02, .42, 0), box(.18, .2, H * 2 - .1, rear + .02, .44, 0));
  P.dark.push(box(.06, .17, .75, front + .06, .63, 0)); P.chrome.push(box(.065, .03, .78, front + .065, .72, 0));
  for (const s of [1, -1]) { P.light.push(box(.08, .12, .36, front - .04, .73, s * (H - .26))); P.tail.push(box(.08, .16, .34, rear + .02, .80, s * (H - .24))); }
  P.plate.push(box(.02, .12, .52, front + .1, .44, 0), box(.02, .12, .52, rear - .08, .6, 0));
  if (T.taxi) P.light.push(box(.32, .16, .62, -.12, ry + .14, 0));
  // tekerlekler
  const wheels = [];
  for (const x of T.wb) for (const s of [1, -1]) {
    const tire = new THREE.CylinderGeometry(T.wr, T.wr, .23, 20); tire.rotateX(Math.PI / 2);
    const rim = new THREE.CylinderGeometry(T.wr * .62, T.wr * .62, .02, 16); rim.rotateX(Math.PI / 2); rim.translate(0, 0, s * .118);
    const hub = new THREE.CylinderGeometry(T.wr * .16, T.wr * .16, .03, 8); hub.rotateX(Math.PI / 2); hub.translate(0, 0, s * .13);
    wheels.push({ x, z: s * (H - .14), tire, rim, hub });
    if (withWheels) { const m = new THREE.Matrix4().makeTranslation(x, T.wr, s * (H - .14)); P.dark.push(tire.clone().applyMatrix4(m)); P.chrome.push(rim.clone().applyMatrix4(m), hub.clone().applyMatrix4(m)); }
  }
  for (const c of CATS) P[c] = P[c].map(g => { const n = g.index ? g.toNonIndexed() : g; for (const a of Object.keys(n.attributes)) if (a !== 'position' && a !== 'normal') n.deleteAttribute(a); return n; });
  return { P, wheels, half: H, wr: T.wr, front, rear };
}

export function vehicleMaterials(hq) {
  const paint = hq ? new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .32, metalness: .35, clearcoat: 1, clearcoatRoughness: .08 })
    : new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .3, metalness: .4 });
  return {
    paint,
    glass: new THREE.MeshStandardMaterial({ color: 0x18222b, roughness: .05, metalness: .85, envMapIntensity: 1.3 }),
    dark: new THREE.MeshStandardMaterial({ color: 0x1b1c1e, roughness: .75, metalness: .1 }),
    chrome: new THREE.MeshStandardMaterial({ color: 0xc9cdd2, roughness: .22, metalness: 1 }),
    light: new THREE.MeshStandardMaterial({ color: 0xfff6dc, emissive: 0xfff0c8, emissiveIntensity: .6, roughness: .15 }),
    tail: new THREE.MeshStandardMaterial({ color: 0x8a1212, emissive: 0xff1a1a, emissiveIntensity: .25, roughness: .25 }),
    plate: new THREE.MeshStandardMaterial({ color: 0xf2f2f0, roughness: .5 }),
  };
}

// Plaka: TR tipi (mavi şerit + "TR")
export function plateTexture(text) { const c = document.createElement('canvas'); c.width = 256; c.height = 60; const g = c.getContext('2d');
  g.fillStyle = '#f7f7f5'; g.fillRect(0, 0, 256, 60); g.fillStyle = '#1f4bb5'; g.fillRect(0, 0, 30, 60); g.fillStyle = '#fff'; g.font = 'bold 15px system-ui'; g.textAlign = 'center'; g.fillText('TR', 15, 50);
  g.fillStyle = '#111'; g.font = 'bold 40px system-ui'; g.fillText(text, 143, 45); g.strokeStyle = '#222'; g.lineWidth = 3; g.strokeRect(1.5, 1.5, 253, 57);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }

// Oyuncu aracı: parçalar ayrı Mesh, tekerlekler dönebilir grup
export function playerCar(hq, bodyColor = 0xf6f7f8) {
  const { P, wheels, half, wr, front, rear } = vehicleParts('sedan', false); const M = vehicleMaterials(hq); M.paint.color.set(bodyColor);
  M.tail = M.tail.clone(); const g = new THREE.Group();
  for (const c of CATS) { if (!P[c].length) continue; const m = new THREE.Mesh(mergeGeometries(P[c]), M[c]); m.castShadow = c === 'paint' || c === 'glass' || c === 'dark'; m.receiveShadow = c === 'paint'; g.add(m); }
  g.wheels = []; for (const w of wheels) { const wg = new THREE.Group(); wg.position.set(w.x, wr, w.z); const t = new THREE.Mesh(w.tire, M.dark); t.castShadow = true; wg.add(t, new THREE.Mesh(w.rim, M.chrome), new THREE.Mesh(w.hub, M.chrome));
    // jant kolları
    for (let k = 0; k < 5; k++) { const sp = new THREE.Mesh(new THREE.BoxGeometry(.05, wr * 1.1, .02), M.chrome); sp.rotation.z = k / 5 * Math.PI; sp.position.z = Math.sign(w.z) * .125; wg.add(sp); }
    g.add(wg); g.wheels.push(wg); }
  g.tailMat = M.tail;
  const pt = plateTexture('07 DL 2026'); const pm = new THREE.MeshStandardMaterial({ map: pt, roughness: .45 });
  for (const [x, y, ry] of [[front + .115, .44, Math.PI / 2], [rear - .095, .6, -Math.PI / 2]]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(.52, .12), pm); p.position.set(x, y, 0); p.rotation.y = ry; g.add(p); }
  // firma giydirmesi: kapı şeridi + logo
  const c = document.createElement('canvas'); c.width = 1024; c.height = 160; const x = c.getContext('2d');
  x.fillStyle = '#0b62a8'; x.fillRect(0, 70, 1024, 30); x.fillStyle = '#ffb703'; x.fillRect(0, 104, 1024, 8);
  x.fillStyle = '#0b62a8'; x.font = 'bold 54px system-ui'; x.fillText('Rıhtım Dağıtım', 260, 56); x.font = '600 30px system-ui'; x.fillStyle = '#ffffff'; x.fillText('Dalga İçecek yetkili distribütörü · XMobile', 250, 95);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const mat = new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: .3, metalness: .2, polygonOffset: true, polygonOffsetFactor: -2 });
  for (const s of [1, -1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(3.7, .58), mat); p.position.set(-.1, .66, s * (half + .005)); if (s < 0) { p.rotation.y = Math.PI; } g.add(p); }
  return g;
}

// Trafik: tip başına InstancedMesh seti (tüm kategoriler aynı instanceMatrix'i paylaşır)
export class TrafficFleet {
  constructor(scene, hq, counts) {
    this.M = vehicleMaterials(hq); this.M.paint = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .3, metalness: .4 }); this.sets = {};
    for (const [type, n] of Object.entries(counts)) { if (!n) continue; const { P } = vehicleParts(type, true); let first = null; const meshes = [];
      for (const c of CATS) { if (!P[c].length) continue; const m = new THREE.InstancedMesh(mergeGeometries(P[c]), this.M[c], n); m.frustumCulled = false; m.castShadow = c !== 'light' && c !== 'tail' && c !== 'plate' && hq;
        if (!first) { first = m; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); } else m.instanceMatrix = first.instanceMatrix;
        scene.add(m); meshes.push(m); if (c === 'paint') this.paintOf = Object.assign(this.paintOf || {}, { [type]: m }); }
      const z = new THREE.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < n; i++) first.setMatrixAt(i, z);
      this.sets[type] = { n, used: 0, first, meshes }; }
    this.tmp = new THREE.Object3D();
  }
  alloc(type, color) { const s = this.sets[type]; if (!s || s.used >= s.n) return null; const i = s.used++; this.paintOf[type].setColorAt(i, new THREE.Color(color)); this.paintOf[type].instanceColor.needsUpdate = true; return { type, i }; }
  place(slot, x, y, h) { const s = this.sets[slot.type]; const o = this.tmp; o.position.set(x, 0, -y); o.rotation.set(0, h, 0); o.updateMatrix(); s.first.setMatrixAt(slot.i, o.matrix); }
  commit() { for (const s of Object.values(this.sets)) s.first.instanceMatrix.needsUpdate = true; }
}
