// Oyun ↔ XMobile köprüsü: "Saha satış mobil uygulama planı" demosu (xmobile.html) telefonda birebir çalışır; iletişim postMessage ile.

const $ = s => document.querySelector(s);
let G, API, frame, ready = false, snap = null, gpsT = null, since = Date.now();
const SUM = { gpsOut: 0, visits: [] };
const post = m => { if (frame && frame.contentWindow) frame.contentWindow.postMessage(Object.assign({ xmc: 1 }, m), '*'); };
const tl0 = n => Math.round(n || 0).toLocaleString('tr-TR') + ' ₺';
const distTo = c => Math.round(Math.hypot((c.door?.x ?? c.x) - G.car.x, (c.door?.y ?? c.y) - G.car.y));
const byId = id => G.customers.find(c => c.id === id) || G.others.find(c => c.id === id);

function sendGps() { const d = {}; [...G.customers, ...G.others].forEach(c => d[c.id] = distTo(c)); post({ cmd: 'gps', d }); }
function onState(s) {
  { const ph = document.getElementById('phone'); if (ph) { const full = !!s.visit; ph.classList.toggle('full', full); document.body.classList.toggle('xmfull', full); if (full && !G.phoneOpen) XM.open(); } }
  const prev = snap; snap = s;
  // durumlar → 3B pinler
  G.customers.forEach(c => { const st = s.st[c.id]; c.status = st === 'visited_sale' ? 'sale' : st === 'visited_nosale' ? 'nosale' : 'planned'; });
  API.refreshPins();
  // ziyaret başladı
  if (s.visit && (!prev || prev.visit !== s.visit)) { const c = byId(s.visit); if (c) { const d = distTo(c); const pk = API.parkingCheck();
      if (d > 150) { SUM.gpsOut++; API.flash(`GPS: ${c.name} konumuna ${d} m uzaktasınız (sınır 150 m)`, 'bad'); }
      if (!pk.ok) { G.pen.park++; API.flash(`Hatalı park: ${pk.txt}`, 'bad'); }
      SUM.visits.push({ id: c.id, start: G.clock, dist: d }); } }
  // ziyaret bitti → sıradaki durağa navigasyon
  if (prev && prev.visit && !s.visit) { const v = SUM.visits[SUM.visits.length - 1]; if (v) v.end = G.clock;
    const nx = G.customers.find(c => c.status === 'planned'); API.setTarget(nx || null); if (nx) API.flash(`Sıradaki durak: ${nx.seq}. ${nx.name}`, 'info'); API.refreshPins(); }
  // uygulamada müşteri seçilince navigasyonu ona çevir
  if (!s.visit && s.sel && (!prev || prev.sel !== s.sel)) { const c = G.customers.find(x => x.id === s.sel); if (c && c !== G.target) { API.setTarget(c); API.refreshPins(); } }
}
addEventListener('message', e => { const d = e.data; if (!d || !d.xmb) return; if (frame && e.source !== frame.contentWindow) return;
  if (d.ev === 'ready') { ready = true; const addr = {}; [...G.customers, ...G.others].forEach(c => addr[c.id] = c.addr.toLocaleUpperCase('tr'));
    post({ cmd: 'boot', since, today: G.customers.map(c => c.id), addr }); sendGps(); }
  if (d.ev === 'state') onState(d.s);
  if (d.ev === 'esc') XM.close();
});

export const XM = {
  init(g, api) { G = g; API = api;
    frame = document.createElement('iframe'); frame.id = 'xm-frame'; frame.title = 'XMobile'; frame.setAttribute('allow', 'camera; microphone; geolocation');
    frame.src = 'xmobile.html'; $('#xm-host').appendChild(frame);
    $('#xm-close').addEventListener('click', () => XM.close());
    setInterval(() => { if (G.phoneOpen && ready) sendGps(); }, 1000);
    $('#sumBtn')?.addEventListener('click', () => XM.summary());
    $('#nextBtn')?.addEventListener('click', () => { const c = G.customers.find(c => c.status === 'planned' && c !== G.target) || G.customers.find(c => c.status === 'planned'); if (c) { API.setTarget(c); API.refreshPins(); API.flash(`Navigasyon: ${c.seq}. ${c.name}`, 'info'); } });
  },
  boot() { since = Date.now(); const c = G.customers[0]; API.setTarget(c); API.refreshPins(); API.flash(`İlk durak: ${c.name} · mavi çizgiyi izleyin`, 'info'); },
  open() { G.phoneOpen = true; $('#phone').classList.add('show'); if (ready) { sendGps(); post({ cmd: 'show' }); } },
  close() { G.phoneOpen = false; $('#phone').classList.remove('show'); try { frame.blur(); } catch (e) { } window.focus(); },
  toggle() { G.phoneOpen ? this.close() : this.open(); },
  openCustomer(c, arrived) { this.open(); if (ready) { sendGps(); post({ cmd: 'select', id: c.id }); } if (arrived && !(snap && snap.visit)) API.flash('XMobile\'da ▶ ile ziyareti başlatın', 'info'); },
  get visitCust() { return snap && snap.visit ? byId(snap.visit) : null; },
  event() { },
  ciroText() { return tl0(snap ? snap.ciro : 0); },
  dayEnd(auto) { if (auto) API.flash('Saat 18:00 — mesai bitti. XMobile\'da Gün Sonu yapın.', 'info'); this.summary(); },
  summary() {
    const s = snap || { ciro: 0, coll: 0, slips: 0 }; const sale = G.customers.filter(c => c.status === 'sale').length, nos = G.customers.filter(c => c.status === 'nosale').length;
    const rows = [['Ziyaret edilen', `${sale + nos} / ${G.customers.length}`], ['Satışlı ziyaret', sale], ['Satışsız ziyaret', nos], ['Satış (XMobile fişleri)', tl0(s.ciro)], ['Tahsilat', tl0(s.coll)],
      ['GPS dışı (150 m) ziyaret', SUM.gpsOut], ['Hız ihlali', G.pen.speed], ['Tek yöne ters giriş', G.pen.wrong], ['Çarpma', G.pen.crash], ['Hatalı park', G.pen.park], ['Araç hasarı', '%' + G.car.dmg]];
    const disc = Math.max(0, 100 - G.pen.speed * 5 - G.pen.wrong * 8 - G.pen.crash * 4 - G.pen.park * 6 - SUM.gpsOut * 6 - Math.round(G.car.dmg / 4));
    $('#sum').innerHTML = `<div class="box"><h2>Gün özeti · ${String(Math.floor(G.clock / 60)).padStart(2, '0')}:${String(Math.floor(G.clock % 60)).padStart(2, '0')}</h2><table>${rows.map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td></tr>`).join('')}</table>
      <div class="dsc">Sürüş ve saha disiplini: <b>${disc}/100</b></div><p>Satış, tahsilat, anket ve prim ayrıntısı XMobile'daki <b>Gün Sonu</b> ve <b>Primim</b> ekranlarında.</p>
      <div class="row"><button data-k="close">Kapat</button><button class="y" data-k="new">Yeni gün</button></div></div>`;
    $('#sum').classList.add('show');
    $('#sum [data-k=close]').onclick = () => $('#sum').classList.remove('show'); $('#sum [data-k=new]').onclick = () => location.reload();
  }
};
