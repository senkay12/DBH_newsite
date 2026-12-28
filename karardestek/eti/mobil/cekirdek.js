// Ortak hesap ve kayıt katmanı. Görünüm uyg.js içinde.
const D = DATA, K = KPI, $ = i => document.getElementById(i), n = K.n, mn = v => n(v / 1e6, Math.abs(v) < 1e7 ? 2 : 1) + ' mn TL', tl = v => Math.abs(v) >= 1e6 ? mn(v) : Math.abs(v) >= 1e4 ? n(v / 1000) + ' bin TL' : n(v) + ' TL', sg = (v, d) => !isFinite(v) ? 'satış yok' : (v < 0 ? '−\u2060' : '+') + '%' + n(Math.abs(v), d == null ? 1 : d);
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'), q = k => K.by[k];
const SEAT = [
  { h: 'ulke-muduru', t: 'Ülke müdürü', kid: 'bölge', k: [51, 64, 44, 7, 46, 55], what: 'Bütçeyi ve önceliği bölgeler arasında dağıt' },
  { h: 'bolge-muduru', t: 'Bölge müdürü', kid: 'alan', k: [51, 64, 19, 13, 70, 81], what: 'Büyümenin kaynağını bul, alanları yönlendir' },
  { h: 'alan-satis-muduru', t: 'Alan satış müdürü', kid: 'ekip', k: [54, 13, 28, 33, 84, 40], what: 'Ekip, stok ve krediyi aynı masada topla' },
  { h: 'satis-sefi', t: 'Satış şefi', kid: 'satış elemanı', k: [2, 61, 62, 28, 13, 3], what: 'Günün ziyaretlerini ve koçluğu yönet' },
  { h: 'satis-elemani', t: 'Satış elemanı', kid: 'nokta', k: [2, 3, 10, 60, 13, 81], what: 'Sıradaki noktada doğru sepeti kur' }];
const S = { l: -1, i: 0, tab: 'bugun', user: null, f: { c: -1, p: -1, k: -1 }, now: 640, play: true, tasks: [], rej: {}, pick: {}, sen: {}, sel: -1, ac: -1, lay: 'hacim', boy: 'c', olc: 'buyume', yol: [], ara: '', st: '2', son: { 0: 0, 1: 2, 2: 6, 3: 19, 4: 97 } };
try { const o = JSON.parse(localStorage.getItem('eti-mobil') || 'null'); if (o) Object.assign(S, { tasks: o.tasks || [], rej: o.rej || {}, son: o.son || S.son, user: o.user || null }); } catch (e) {}
const save = () => { try { localStorage.setItem('eti-mobil', JSON.stringify({ tasks: S.tasks, rej: S.rej, son: S.son, user: S.user })); } catch (e) {} };
const node = () => [S.l, S.i];
const who = (l, i) => l === 5 ? D.name[i] : D.PEOPLE[l][i], up = (l, i) => l === 5 ? i / 32 | 0 : i / D.KID[l - 1] | 0;
const saat = m => String(m / 60 | 0).padStart(2, '0') + '.' + String(m % 60).padStart(2, '0');

const VR = Array.from({ length: 225 }, () => []); D.V.forEach(v => VR[v.r].push(v)); const VT = D.V.slice().sort((a, b) => a.t - b.t);
const reps = (l, i) => { const m = D.PER[l] / 32; return [i * m, i * m + m]; };
const val = v => v.sv != null ? v.sv : v.v, done = v => v.sv != null || v.t <= S.now;
function live(l, i) { const [a, b] = reps(l, i); let r = 0, c = 0, s = 0; for (let k = a; k < b; k++) for (const v of VR[k]) if (done(v)) { c++; const x = val(v); if (x) { r += x; s++; } } return { r, c, s, all: (b - a) * 10 }; }

K.LV.fn = (l, i) => l > 4 ? { r: 0, f: 0 } : { r: live(l, i).r, f: Math.min(1, Math.max(0, (S.now - 540) / 540)) };
const X = (s, l) => `<svg viewBox="0 0 ${s}" role="img" aria-label="${l}">`;
const T = (x, y, s, z = 14, w = 600, a = 'start', f = 'currentColor', e = '') => `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-size="${z}" font-weight="${w}" text-anchor="${a}" fill="${f}" ${e}>${s}</text>`;
const bsk = new Map();
function basket(o) { if (bsk.has(o)) return bsk.get(o); const L = [], c = D.ch[o], sz = D.F.vol[o] / Math.max(1, D.agg(5, o).sA.reduce((a, b) => a + b, 0)) || 2, od = Math.max(1, D.F.ord[o]);
  for (let s = 0; s < D.S; s++) { const i = o * D.S + s, k = D.SKU[s], fit = k.pop * D.FIT[c][k.c], qty = Math.max(1, Math.round((D.Q[i] || D.PQ[i] || sz) / od)); if (D.ST[i] === 2) L.push({ s, p: 5 + fit, w: 'Rafta yok, arka depoyu kontrol et', q: qty }); else if (D.PQ[i] && !D.Q[i]) L.push({ s, p: 4 + fit, w: 'Kasımda alıyordu, aralıkta kesildi', q: qty }); else if (!D.Q[i] && fit > .6) L.push({ s, p: 3 + fit, w: 'Kanalın zorunlu listesinde', q: qty }); else if (D.Q[i]) L.push({ s, p: 1 + D.Q[i] * k.price / 1e5, w: 'Olağan tekrar sipariş', q: qty }); }
  const R = L.sort((a, b) => b.p - a.p).slice(0, 5).map(e => ({ n: D.SKU[e.s].n + ', ' + e.q + ' koli', w: e.w, v: e.q * D.SKU[e.s].price })); bsk.set(o, R); return R; }

const bridge = (a0, f0, l0, q0, p0, a1, f1, l1, q1, p1) => { const b = [a0 * f0 * l0 * q0 * p0]; b.push(a1 * f0 * l0 * q0 * p0 - b[0]); b.push(a1 * f1 * l0 * q0 * p0 - a1 * f0 * l0 * q0 * p0); b.push(a1 * f1 * l1 * q0 * p0 - a1 * f1 * l0 * q0 * p0); b.push(a1 * f1 * l1 * q1 * p0 - a1 * f1 * l1 * q0 * p0); b.push(a1 * f1 * l1 * q1 * p1 - a1 * f1 * l1 * q1 * p0); return b; };
const brOf = A => bridge(A.pactive, A.pord / A.pactive, A.plines / A.pord, A.pvol / A.plines, A.prev / A.pvol, A.active, A.ord / A.active, A.lines / A.ord, A.vol / A.lines, A.rev / A.vol);
function finding(A, l, i) { const g = (A.rev / A.prev - 1) * 100, v = (A.vol / A.pvol - 1) * 100;
  if (l === 0) { const w = [0, 1, 2, 3, 4].map(r => { const B = D.agg(1, r, S.f); return [r, B.vol - B.pvol]; }).sort((a, b) => a[1] - b[1])[0]; return [`${g > 1 ? 'Ciro %' + n(g, 1) + ' arttı' : g < -1 ? 'Ciro %' + n(-g, 1) + ' düştü' : 'Ciro yerinde sayıyor'}, hacim %${n(Math.abs(v), 1)} ${v < 0 ? 'düştü' : 'arttı'}`, `Hacim kaybının en büyük kaynağı ${D.REG[w[0]]}, ${n(-w[1])} koli.`]; }
  if (l === 1) { const b = brOf(A), nm = ['', 'müşteri sayısı', 'sipariş sıklığı', 'ürün çeşitliliği', 'satır adedi', 'birim fiyat'], w = [1, 2, 3, 4].sort((x, y) => b[x] - b[y])[0]; return [`${D.REG[i]} bölgesini ${nm[w]} aşağı çekiyor`, `${tl(-b[w])} kayıp. Fiyat etkisi ${tl(b[5])}, hacim ${sg(v)}.`]; }
  if (l === 2) return [`${S.bad} nokta acil ilgi bekliyor`, `${D.AREA[i]} alanında 480 noktanın %${n(S.bad / 4.8)} kadarı 50 puanın altında. Hacim ${sg(v)}.`];
  if (l === 3) { const L = Array.from({ length: 5 }, (_, r) => i * 5 + r).map(r => [r, q(2).fn(D.agg(4, r))]).sort((a, b) => a[1] - b[1])[0]; return [`${who(4, L[0]).split(' ')[0]} ziyaretlerin %${n(L[1])} kadarında sipariş alıyor`, `Ekip ortalaması %${n(q(2).fn(A))}. Bugün önce onun siparişsiz ziyaretlerine bak.`]; }
  const T0 = D.target(4, i), lv = live(4, i).r, rem = Math.max(0, T0 - A.rev - lv); return [rem ? `Hedefe ${tl(rem)} kaldı` : 'Ay hedefini geçtin', `Bugün dahil 3 iş günü var, günde ${tl(rem / 3)} gerekir. Geçen 24 günün ortalaması ${tl(A.rev / 24)}.`]; }

const altinda = (t, l, i) => { let L = t.L, k = t.i; if (L < l) return false; while (L > l) { k = up(L, k); L--; } return k === i; };
const kay = new Map();
function kayip(L, i) { const k = [L, i, S.f.c, S.f.p, S.f.k].join('|'); if (kay.has(k)) return kay.get(k); let s = 0; if (L === 5) { if (S.f.k < 0 || D.ch[i] === S.f.k) for (let x = 0; x < D.S; x++) if ((S.f.c < 0 || D.SKU[x].c === S.f.c) && (S.f.p < 0 || D.SKU[x].p === S.f.p)) s += D.PQ[i * D.S + x] - D.Q[i * D.S + x]; s = Math.max(0, s); } else for (let k2 = i * D.KID[L]; k2 < (i + 1) * D.KID[L]; k2++) s += kayip(L + 1, k2); if (kay.size > 60000) kay.clear(); kay.set(k, s); return s; }
const up2 = (t, L, l, i) => { let a = t.L, k = t.i; while (a > L) { k = up(a, k); a--; } return a === L && up(L, k) === i ? k : -1; };

const cls = s => s === 2 ? 'bad' : s === 1 ? 'mid' : s === 0 ? 'ok' : 'mute', ad = s => s === 2 ? 'müdahale' : s === 1 ? 'izle' : s === 0 ? 'hedefte' : 'izlenir';
const TT = (L, i) => L === 5 ? D.name[i] + ' (' + D.CH[D.ch[i]].toLocaleLowerCase('tr') + ')' : L === 4 ? who(4, i) : L === 3 ? D.placeName(3, i) + ', ' + who(3, i) : D.placeName(L, i);
const kids = t => S.tasks.filter(e => e.par === t.id), prog = t => { const c = kids(t); return t.done ? 1 : c.length ? c.reduce((a, e) => a + prog(e), 0) / c.length : 0; };
const LEV = { price: ['Birim fiyat', -8, 12, '%', (A, x) => ({ v: -1.35 * x / 100, p: x / 100 })], osa: ['Rafta bulunurluk', 0, 5, 'puan', (A, x) => ({ v: x * .0055, c: x * A.missOut * 14 })], wd: ['Ağırlıklı dağılım', 0, 8, 'puan', (A, x) => ({ v: x * .0062, c: x * A.n * 9 })], promo: ['Promosyon bütçesi', -50, 50, '%', (A, x) => ({ v: x / 100 * .034 * (x > 0 ? .8 : 1), c: A.pAct * x / 100 })], sr: ['Siparişe dönüşme', 0, 12, 'puan', (A, x) => ({ v: x / 100 * .62, c: x * A.visS * .9 })], lpo: ['Sipariş başına çeşit', 0, 2, 'SKU', (A, x) => ({ v: x / (A.lines / A.ord) * .42, c: x * A.ord * 6 })], wrc: ['Ağırlıklı rota uyumu', 0, 10, 'puan', (A, x) => ({ v: x / 100 * .5, c: x * A.visP * 1.5 })], save: ['Riskli müşteriyi koruma', 0, 60, '%', (A, x) => ({ v: A.rarHi * x / 100 / A.rev, c: A.nHi * 150 * x / 40 })], disc: ['Yetki aşan iskontoyu azaltma', 0, 100, '%', (A, x) => ({ v: 0, c: -A.leak * x / 100 })] };
const LV = [['price', 'promo', 'wd'], ['save', 'wd', 'disc'], ['osa', 'wrc', 'save'], ['sr', 'wrc', 'lpo'], ['sr', 'lpo', 'osa']];
const OLC = { buyume: ['Hacim değişimi', A => A.pvol ? (A.vol / A.pvol - 1) * 100 : null, v => sg(v), v => v < -8 ? 2 : v < -2 ? 1 : 0, 'Kırmızı kutuda koli satışı %8’den fazla geriledi.'], ciro: ['Ciro payı', A => A.rev, null, null, 'Koyu kutu, cironun yoğunlaştığı yer.'], wd: ['Ağırlıklı dağılım', A => K.wd(A), v => '%' + n(v), v => v < 40 ? 2 : v < 60 ? 1 : 0, 'Kırmızı kutuda ürün, cironun %40’ından azını yapan noktalarda var.'], oos: ['Rafta yokluk', A => A.obs ? 100 * A.missN / A.obs : null, v => '%' + n(v, 1), v => v > 7 ? 2 : v > 4 ? 1 : 0, 'Kırmızı kutuda her 100 üründen 7’den fazlası rafta yok.'], msl: ['Zorunlu ürün uyumu', A => A.must ? 100 * A.mustHave / A.must : null, v => '%' + n(v), v => v < 65 ? 2 : v < 80 ? 1 : 0, 'Zorunlu listede olmayan kutular boş kalır.'], lsi: ['Kaybedilen ürün', A => A.reg ? 100 * A.lost / A.reg : null, v => '%' + n(v, 1), v => v > 10 ? 2 : v > 6 ? 1 : 0, 'Alımı kesilen düzenli ürünlerin payı.'] };
const WHY = ['Stok yok', 'Fiyat', 'Kapalı', 'Kredi', 'Rakip', 'Kodlanmamış'], WC = ['#c3260f', '#f08a24', '#8a7a6e', '#6b2f80', '#d9ae00', '#c9bcb0'];
