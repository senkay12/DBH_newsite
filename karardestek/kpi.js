// 84 gösterge: numara, ad, birim, yön, hedef, formül, hesap. Formüller DBH FMCG KPI Raporu v2'den.
// Oranlar her düzeyde toplam pay / toplam payda ile yeniden hesaplanır. Hedefler örnektir.
const KPI = (() => {
  const D = DATA, S = D.S, pc = (a, b) => b ? 100 * a / b : null, dv = (a, b) => b ? a / b : null, sm = (A, fn) => { let t = 0; for (let s = 0; s < S; s++) if (A.on[s] || (A.onS && A.onS[s])) t += fn(s); return t; };
  const nd = A => sm(A, s => A.sA[s]) / A.n / A.nS * 100, wd = A => sm(A, s => A.sW[s]) / A.catT / A.nS * 100, acv = A => sm(A, s => A.sAll[s]) / A.allT / A.nS * 100;
  const cc = A => A.rev - A.cogs - (A.filtered ? A.serv * A.rev / A.revAll : A.serv) - (A.filtered ? A.rev * .055 : A.trade);
  const nat = () => { const N = D.agg(0, 0); return N.rev / N.prev; };
  const phi = x => { const t = 1 / (1 + .2316419 * Math.abs(x)), d = .3989423 * Math.exp(-x * x / 2), p = d * t * (.3193815 + t * (-.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return x > 0 ? 1 - p : p; };
  // Ay sonu benzetimi: kalan 3 iş günü, 10.000 senaryo
  const tapC = new Map();
  const LV = { fn: () => ({ r: 0, f: 0 }) };
  function sim(lvl, id, extra) { const lv = LV.fn(lvl, id), add = lv.r, fr = 1 - lv.f, key = [lvl, id, Math.round(add / 1000), Math.round(fr * 60), Math.round((extra || 0) / 1000)].join('|'); if (tapC.has(key)) return tapC.get(key); const A = D.agg(lvl, id), T = D.target(lvl, id), n = D.PER[lvl] / 32, m = A.rev / 24 * 1.09, sd = m * (.085 + .24 / Math.sqrt(n)); let x = 123457 + id * 77 + lvl; const u = () => (x = (x * 16807) % 2147483647) / 2147483647, out = new Float64Array(10000); let hit = 0, tot = 0; for (let i = 0; i < 10000; i++) { let v = A.rev + add + (extra || 0); const c = Math.sqrt(-2 * Math.log(u())) * Math.cos(6.2831853 * u()) * sd * .6; for (let d = 0; d < 3; d++) v += (d ? 1 : fr) * Math.max(0, m + c + Math.sqrt(-2 * Math.log(u())) * Math.cos(6.2831853 * u()) * sd * .8); if (v >= T) hit++; tot += v; out[i] = v; } out.sort(); const R = { p: hit / 100, mean: tot / 10000, out, T, lo: out[1000], hi: out[9000] }; if (tapC.size > 400) tapC.clear(); tapC.set(key, R); return R; }
  const zs = A => { if (A.lvl === 5) return null; const w = D.weeks(A.lvl, A.id), h = w.slice(0, 12), m = h.reduce((a, b) => a + b, 0) / 12, sd = Math.sqrt(h.reduce((a, b) => a + (b - m) ** 2, 0) / 11); return sd ? (w[12] - m) / sd : null; };
  const L = [], G = ['Saha satış', 'Dağılım', 'Raf ve stok', 'Müşteri riski', 'Portföy', 'Rota', 'Teslimat', 'Distribütör', 'Kârlılık ve promosyon', 'Tahmin', 'Karar modelleri', 'Sipariş değeri', 'Mağaza standardı', 'Kampanya uygulaması', 'Satış hızı', 'Kredi ve tahsilat'];
  const k = (no, g, n, u, d, t, form, fn, act, all) => L.push({ no, g, n, u, d, t, form, fn, act, all });
  const P = '%', X = 'x', TL = 'TL', MN = 'mn', NUM = '';
  k(1, 0, 'Etkin kapsama', P, 1, 93, 'Net satış yapılan tekil nokta / hedef nokta', A => pc(A.active, A.n), 'Ziyaret edilmeyen ile satılmayan noktaları ayır');
  k(2, 0, 'Ziyaretin siparişe dönüşmesi', P, 1, 80, 'Siparişli satış ziyareti / gerçekleşen satış ziyareti', A => pc(A.strike, A.visS), 'Sipariş alınamama nedenlerini incele', 1);
  k(3, 0, 'Sipariş başına ürün çeşidi', NUM + '1', 1, 7, 'Siparişlerdeki farklı SKU toplamı / sipariş', A => dv(A.lines, A.ord), 'Eksik kategoriyi sepete öner');
  k(4, 0, 'Saha saati başına satış', TL, 1, 7200, 'Net satış / saha saati', A => dv(A.rev, A.hours), 'Bekleme ve seyahat süresini azalt');
  k(5, 0, 'Verimli görüşme süresi', P, 1, 50, 'Doğrulanmış görüşme süresi / saha süresi', A => pc(A.talk, A.hours), 'Bekletilen noktaların saatini değiştir', 1);
  k(6, 1, 'Sayısal dağılım', P, 1, 55, 'SKU başına satan nokta / nokta, SKU ortalaması (şirket içi)', nd, 'Erişimi düşük kanalı aç');
  k(7, 1, 'Ağırlıklı dağılım', P, 1, 62, 'Satan noktaların kategori cirosu / evren, SKU ortalaması', wd, 'Eksik yüksek hacimli noktaları sırala');
  k(8, 1, 'Dağılım kalite endeksi', X, 1, 1.05, 'Ağırlıklı / sayısal dağılım', A => dv(wd(A), nd(A)), 'Büyük mağazalara öncelik ver');
  k(9, 1, 'Toplam dağılım puanı', NUM, 1, 1650, 'Bütün SKU ağırlıklı dağılımlarının toplamı', A => wd(A) * A.nS, 'Dağılımı dar SKU seç');
  k(10, 1, 'Zorunlu ürün listesine uyum', P, 1, 85, 'Mevcut zorunlu nokta-SKU / kontrol edilen zorunlu çift', A => pc(A.mustHave, A.must), 'Eksik zorunlu ürünü sipariş et');
  k(11, 2, 'Rafta bulunurluk', P, 1, 96, 'Rafta bulunan gözlem / beklenen gözlem', A => pc(A.shelf, A.obs), 'Önce arka depoyu kontrol et');
  k(12, 2, 'Rafta yokluk', P, -1, 4, '100 − rafta bulunurluk', A => 100 - pc(A.shelf, A.obs), 'Rafı tamamla');
  k(13, 2, 'Talep ağırlıklı raf yokluğu', P, -1, 4, 'Eksiklerin talep değeri / toplam talep değeri', A => pc(A.demMiss, A.dem), 'En yüksek talepli 10 ürünü tamamla');
  k(14, 2, 'Raf payı', P, 1, 24, 'Markanın raf yüzü / kategorinin raf yüzü', A => pc(A.face, A.faceCat), 'Satış payı yüksek noktada ek yüz iste', 1);
  k(15, 2, 'Raf verimlilik endeksi', X, 1, 1.1, 'Kategori satış payı / kategori raf payı', A => dv(pc(A.revAll || A.rev, A.catT), pc(A.face, A.faceCat)), 'Endeksi yüksek noktada rafı genişlet', 1);
  k(16, 2, 'Stok yeterlilik günü', 'gün', 0, [6, 11], 'Noktadaki stok / günlük satış', A => dv(A.pstock, (A.filtered ? A.sthS : A.vol) / 28), 'Teslimat gününe göre ikmal et', 1);
  k(17, 3, 'Sipariş gecikme endeksi', X, -1, 1.2, 'Son siparişten geçen gün / sipariş aralığı medyanı, ortalama', A => dv(A.pid, A.n), '2,00 ve üzerini şef inceler', 1);
  k(18, 3, 'Müşteri kayıp olasılığı', P, -1, 10, 'Lojistik model: gecikme, hacim, ürün kaybı', A => pc(A.churn, A.n), 'Riskli noktayı bu hafta ara', 1);
  k(19, 3, 'Risk altındaki ciro', MN, -1, null, 'Kayıp olasılığı × 30 günde eksilecek ciro', A => A.rar / 1e6, 'Korunabilir katkıya göre sırala', 1);
  k(20, 3, 'Müşteri satış ivmesi', NUM, 1, 100, '100 × son 28 gün / önceki 28 gün, hacim', A => pc(A.vol, A.pvol), 'Daralan kanal ve SKU\'yu bul');
  k(21, 3, 'Potansiyeli kullanma oranı', P, 1, 85, 'Gerçekleşen / tahmini potansiyel', A => pc(A.revAll || A.rev, A.pot), 'Benzer noktalarla farkı kapat', 1);
  k(22, 4, 'Ürün penetrasyonu', P, 1, 58, 'SKU alan / aktif müşteri, SKU ortalaması', A => A.active ? sm(A, s => A.sA[s]) / A.active / A.nS * 100 : null, 'Aktif sayısı daralıyor mu, kontrol et');
  k(23, 4, 'Çapraz satış ilişkisi (lift)', X, 1, 1.2, 'Güven / P(B); sepet = 28 günlük nokta sepeti', A => A.lvl === 5 ? null : D.lift(A.lvl, A.id).l, 'En güçlü çifti mobil öneriye koy', 1);
  k(24, 4, 'Portföy çeşitliliği', NUM, 1, 90, 'Shannon entropisi, 0-100', A => { const T = sm(A, s => A.sQ[s] * D.SKU[s].price); if (!T || A.nS < 2) return null; return -100 * sm(A, s => { const q = A.sQ[s] * D.SKU[s].price / T; return q ? q * Math.log2(q) : 0; }) / Math.log2(A.nS); }, 'Tek ürüne bağımlılığı azalt');
  k(25, 4, 'Yeni ürün tekrar sipariş', P, 1, 65, '30 günde tekrar alan / izleme süresi dolan ilk alıcı', A => pc(A.nr, A.nf), 'Tekrar almayanlara neden sor', 1);
  k(26, 4, 'Kaybedilen ürün çeşitliliği', P, -1, 6, 'Alımı kesilen düzenli SKU / önceki düzenli SKU', A => pc(A.lost, A.reg), 'Kesilen ürünü ziyarette gündeme al');
  k(27, 5, 'Rota uyumu', P, 1, 92, 'Tamamlanan planlı ziyaret / planlı ziyaret', A => pc(A.visD, A.visP), 'Atlanan ziyareti telafi et', 1);
  k(28, 5, 'Ağırlıklı rota uyumu', P, 1, 92, 'Tamamlanan ziyaret ağırlığı / plan ağırlığı', A => pc(A.wD, A.wP), 'Kritik noktayı atlama', 1);
  k(29, 5, 'Kilometre başına katkı', TL, 1, 270, 'Rota katkı kârı / rota kilometresi', A => dv(cc(A.filtered ? D.agg(A.lvl, A.id, { c: -1, p: -1, k: A.f.k }) : A), A.km), 'Rotayı yoğunlaştır', 1);
  k(30, 5, 'Ziyaret sıklığının plana oranı', X, 0, [.9, 1.1], 'Gerçekleşen / modelin önerdiği ziyaret', A => dv(A.visS, A.visM), 'Etkisini ölçmeden frekansı azaltma', 1);
  k(31, 5, 'Ek ziyaretin beklenen değeri', TL, 1, 100, 'Ziyaretli − ziyaretsiz katkı − ziyaret maliyeti', A => dv(A.evv, A.evvN), 'Pozitif değerli noktaya git', 1);
  k(32, 6, 'Miktar karşılama', P, 1, 98, 'Karşılanan miktar / sipariş miktarı', A => pc(A.qFill, A.qOrd), 'Eksik satırın nedenini araştır', 1);
  k(33, 6, 'Zamanında tam teslimat (OTIF)', P, 1, 95, 'Süresinde tam teslim / süresi dolan sipariş', A => pc(A.otif, A.due), 'Eksik veya geç siparişi incele', 1);
  k(34, 6, 'Sipariş iptal oranı', P, -1, 3, 'Tamamı iptal edilen / toplam sipariş', A => pc(A.canc, A.ord), 'Kredi ve stok nedenini ayır', 1);
  k(35, 6, 'İade oranı', P, -1, 2.5, 'İade tutarı / brüt satış', A => pc(A.ret, A.gross), 'Hasar ve SKT nedenini ayır', 1);
  k(36, 6, 'Teslim süresi', 'saat', -1, 24, 'Tam teslimat − siparişin kabulü, ortalama', A => dv(A.lead, A.ord), 'Açık siparişleri kontrol et', 1);
  k(37, 6, 'Teslimat başına maliyet', TL, -1, 120, 'Dağıtım maliyeti / başarılı teslimat', A => dv(A.dCost, A.deliv), 'Küçük siparişleri birleştir', 1);
  k(38, 7, 'Stok devir hızı', X, 1, 1.5, 'Satılan malın maliyeti / ortalama stok, 28 gün', A => dv(A.filtered ? D.agg(A.lvl, A.id, { c: -1, p: -1, k: A.f.k }).cogs : A.cogs, A.stockC), 'Yavaş stoğu azalt', 1);
  k(39, 7, 'Stok kayıt doğruluğu', P, 1, 97, 'Eşleşen kayıt / sayılan kayıt', A => pc(A.recOk, A.recN), 'Farkı büyük SKU\'yu say', 1);
  k(40, 7, 'Son kullanma tarihi riski', P, -1, 2.5, 'Süresinde satılamayacak stok / toplam stok değeri', A => pc(A.expV, A.stockC), 'Transfer veya kontrollü indirim', 1);
  k(41, 7, 'Araç kapasitesi kullanımı', P, 1, 85, 'Kullanılan / kullanılabilir hacim', A => pc(A.capU, A.cap), 'Bekleyen siparişi sefere ekle', 1);
  k(42, 7, 'Giriş / ikincil satış oranı', X, 0, [.95, 1.08], 'Üreticiden giriş / noktalara satış', A => dv(A.sin, A.filtered ? A.sthS : A.vol), 'Stok birikimini doğrula', 1);
  k(43, 7, 'Giriş ve çıkış büyümesi farkı', 'puan', 0, [-5, 5], 'Alım büyümesi − satış büyümesi', A => { const B = A.filtered ? D.agg(A.lvl, A.id, { c: -1, p: -1, k: A.f.k }) : A; return A.sinP && B.pvol ? 100 * (A.sin / A.sinP - B.vol / B.pvol) : null; }, 'Ay sonu yüklemesini incele', 1);
  k(44, 8, 'Müşteri katkı kârı', MN, 1, null, 'Net satış − ürün − hizmet − ticari gider', A => cc(A) / 1e6, 'Yüksek hizmet maliyetini azalt');
  k(45, 8, 'Hizmet maliyetinin satışa oranı', P, -1, 7, 'Hizmet maliyeti / net satış', A => pc(A.serv, A.revAll || A.rev), 'Sipariş alt sınırını değerlendir', 1);
  k(46, 8, 'Promosyon getirisi', P, 1, 40, '(İlave katkı − yatırım) / yatırım', A => A.pInv ? 100 * (A.pInc - A.pInv) / A.pInv : null, 'Önce uygulama eksiğine bak', 1);
  k(47, 8, 'Promosyonun satış etkisi', P, 1, 20, '(Gerçekleşen − beklenen) / beklenen', A => A.pBase ? 100 * (A.pReal / A.pBase - 1) : null, 'Öne çekilen alımı kontrol et', 1);
  k(48, 8, 'Yetki aşan iskonto', P, -1, .15, 'Limit üstü iskonto / brüt satış', A => pc(A.leak, A.gross), 'Onaysız istisnaları kapat', 1);
  k(49, 9, 'Tahmin hatası (WAPE)', P, -1, 15, 'Σ|gerçekleşen − tahmin| / Σ gerçekleşen', A => pc(A.err, A.filtered ? A.sthS : A.vol), 'Sapması büyük SKU\'yu düzelt', 1);
  k(50, 9, 'Tahmin yanlılığı', P, 0, [-3, 3], 'Σ(tahmin − gerçekleşen) / Σ gerçekleşen', A => pc(A.bias, A.filtered ? A.sthS : A.vol), 'Tek yönlü hatayı gider', 1);
  k(51, 9, 'Hedefe ulaşma olasılığı', P, 1, 85, 'Hedefi tutan senaryo / 10.000 ay sonu senaryosu', A => A.lvl === 5 ? null : sim(A.lvl, A.id).p, 'Ay sonu açığının nedenini bul', 1);
  k(52, 9, 'Olağan dışı satış sapması', 'z', 0, [-1.5, 2.5], '(Son hafta − ortalama) / standart sapma', zs, 'Sapmanın kaynağını incele', 1);
  k(53, 9, 'Stok tükenme riski', P, -1, 10, 'Stoku aşan talep senaryosu / senaryo, ortalama', A => pc(A.psr, A.n), 'Teslimatı öne çek', 1);
  k(54, 10, 'Nokta sağlık puanı (OHS)', NUM, 1, 78, 'Dokuz bileşenin ağırlıklı puanı', A => dv(A.ohs, A.n), 'En çok gerileyen bileşeni düzelt', 1);
  k(55, 10, 'Satış potansiyeli açığı', MN, -1, null, 'Σ maks(0, potansiyel − gerçekleşen)', A => A.og / 1e6, 'En büyük açığı olan noktaya git', 1);
  k(56, 10, 'Geri kazanılabilir satış kaybı', MN, -1, null, 'Σ kayıp × geri kazanılabilir pay', A => A.rls / 1e6, 'Raf ve risk kaybını ayır', 1);
  k(57, 10, 'En yüksek getirili müdahale', 'binTL', 1, null, 'Aksiyonlu − aksiyonsuz katkı − ek maliyet', A => A.lvl === 5 ? null : DSS.total(A.lvl, A.id) / 1000, 'Karar masasındaki ilk kararı onayla', 1);
  k(58, 10, 'Beklenene göre performans', P, 1, 0, '(Gerçekleşen − beklenen) / beklenen', A => { const r = A.revAll || A.rev, p = A.filtered ? D.agg(A.lvl, A.id, { c: -1, p: -1, k: A.f.k }).prev : A.prev; return p ? 100 * (r / (p * nat()) - 1) : null; }, 'Tek başına prim hesabında kullanma', 1);
  k(59, 10, 'Ticari bozulma endeksi (BDI)', NUM, -1, 25, 'Altı bozulma bileşeninin ağırlıklı puanı', A => dv(A.bdi, A.n), 'Sıklık ve çeşitlilik düşüşüne bak', 1);
  k(60, 11, 'Ortalama net sipariş değeri', TL, 1, 6500, 'Net sipariş tutarı / tekil sipariş', A => dv(A.rev, A.ord), 'Sepete ürün ekle');
  k(61, 11, 'Ziyaret başına sipariş değeri', TL, 1, 5000, 'Ziyarete bağlı sipariş / satış ziyareti', A => dv(A.visVal, A.visS), 'Siparişsiz ziyareti azalt', 1);
  k(62, 11, 'Siparişsiz ziyarette ilk neden', P, -1, 30, 'Seçili neden / siparişsiz ziyaret', A => { const T = A.why.reduce((a, b) => a + b, 0); return T ? 100 * Math.max(...A.why) / T : null; }, 'Nedene göre doğru ekibi görevlendir', 1);
  k(63, 11, 'Öneri kabul oranı', P, 1, 28, 'Siparişe eklenen / gösterilen öneri', A => pc(A.acc, A.shown), 'Öneri listesini kanala göre ayarla', 1);
  k(64, 11, 'Aynı noktalarda hacim', P, 1, 2, 'Sabit nokta grubunun hacim değişimi', A => A.lflB ? 100 * (A.lflC / A.lflB - 1) : null, 'Gerileyen müşteri grubunu ayır');
  k(65, 12, 'Mağaza standardı (Perfect Store)', P, 1, 80, 'Sağlanan / uygulanabilir kriter ağırlığı', A => pc(A.pfN, A.pfD), 'Eksik kriteri ziyarette kapat', 1);
  k(66, 12, 'Planograma uyum', P, 1, 85, 'Doğru konum / denetlenen raf yeri', A => pc(A.plN, A.plD), 'Yanlış konumdaki ürünü taşı', 1);
  k(67, 12, 'Fiyat etiketi doğruluğu', P, 1, 95, 'Doğru etiket / denetlenen etiket yeri', A => pc(A.prcN, A.prcD), 'Eksik etiketi tamamla', 1);
  k(68, 12, 'Soğutucuda izinli ürün', P, 1, 90, 'İzinli dolu yüz / dolu yüz', A => pc(A.coolOk, A.coolFill), 'Doluluğu ayrıca kontrol et', 1);
  k(69, 12, 'Marka blok bütünlüğü', P, 1, 80, 'En büyük kesintisiz blok / marka yüzleri', A => pc(A.blkN, A.blkD), 'Araya giren ürünü çıkar', 1);
  k(70, 13, 'Kampanyaya tam uyum', P, 1, 80, 'Bütün koşulları sağlayan / denetlenen mağaza', A => pc(A.prOk, A.prAud), 'Eksikleri kampanya bitmeden kapat', 1);
  k(71, 13, 'İkincil teşhir gerçekleşmesi', P, 1, 85, 'Kurulan / planlı ek teşhir', A => pc(A.sdD, A.sdP), 'Kurulmayan teşhiri tamamla', 1);
  k(72, 13, 'Tanıtım malzemesi uyumu', P, 1, 85, 'Güncel malzeme / planlı malzeme', A => pc(A.pmD, A.pmP), 'Eski malzemeyi kaldır', 1);
  k(73, 13, 'Promosyon bütçesinden sapma', P, -1, 3, '(Harcama − bütçe) / bütçe', A => A.pBud ? 100 * (A.pAct / A.pBud - 1) : null, 'Bütçesiz gideri ayır', 1);
  k(74, 13, 'Kanıtı eksik harcama', P, -1, 8, 'Kanıtı eksik / belgeye tabi harcama', A => pc(A.evMiss, A.evDue), 'Kanıtı iste, kesin kayıp sayma', 1);
  k(75, 14, 'Mağaza cirosuna göre dağılım (ACV)', P, 1, 60, 'Satan mağazaların toplam cirosu / evren', acv, 'Büyük mağazalardaki boşluğu kapat');
  k(76, 14, 'Dağılım puanı başına satış', 'binTL', 1, null, 'Satış / ACV puanı', A => dv(A.rev / 1000, acv(A) * A.nS), 'Yeni noktaların hızını izle');
  k(77, 14, 'Listeli üründe sıfır satış', P, -1, 4, 'Satışı sıfır çift / izlenen çift', A => pc(A.z0, A.z0d), 'Şüpheli noktada rafı doğrula', 1);
  k(78, 14, 'Satışa dönüşen stok', P, 1, 72, 'Satılan / (dönem başı + giriş)', A => pc(A.sthS, A.sthA), 'Fazla dağıtımı incele', 1);
  k(79, 14, 'Stok yatırımının getirisi (GMROI)', X, 1, .95, 'Brüt kâr / ortalama stok maliyeti', A => { const B = A.filtered ? D.agg(A.lvl, A.id, { c: -1, p: -1, k: A.f.k }) : A; return dv(B.rev - B.cogs, B.stockC); }, 'Düşük marjlı yavaş stoğu azalt', 1);
  k(80, 15, 'Alacakların tahsil süresi (DSO)', 'gün', -1, 32, 'Açık alacak / kredili satış × gün', A => dv(A.rec * 28, A.revAll || A.rev), 'Sözleşme vadesiyle kıyasla', 1);
  k(81, 15, 'Vadesi geçmiş alacak', P, -1, 10, 'Vadesi geçmiş / açık bakiye', A => pc(A.od, A.rec), 'En yüksek gecikmeden başla', 1);
  k(82, 15, 'Kredi limiti kullanımı', P, -1, 75, 'Kredi riski / tahsisli limit', A => pc(A.risk, A.limit), 'Limiti dolan müşteriyi finansa bildir', 1);
  k(83, 15, 'Tutulmayan ödeme sözü', P, -1, 20, 'Tutulmayan / vadesi dolan söz', A => pc(A.promX, A.prom), 'Tahsilat sırasını değiştir', 1);
  k(84, 15, 'Kredi blokajındaki sipariş', P, -1, 5, 'Kredi nedeniyle bekleyen / açık sipariş', A => pc(A.block, A.open), 'Finans incelemesine öncelik ver', 1);
  const by = {}; L.forEach(q => { by[q.no] = q; });
  const st = (q, v) => { if (v == null || q.t == null) return -1; if (q.d === 0) { const [a, b] = q.t, w = (b - a) * .25; return v >= a && v <= b ? 0 : v >= a - w && v <= b + w ? 1 : 2; } if (q.d > 0) return v >= q.t ? 0 : v >= q.t - Math.max(Math.abs(q.t) * .07, .6) ? 1 : 2; return v <= q.t ? 0 : v <= q.t + Math.max(Math.abs(q.t) * .25, .05) ? 1 : 2; };
  const gap = (q, v) => { if (v == null || q.t == null) return -9; if (q.d === 0) { const [a, b] = q.t; return v < a ? (a - v) / (b - a) : v > b ? (v - b) / (b - a) : -1; } return q.d * (q.t - v) / Math.max(Math.abs(q.t), 1); };
  const n = (v, d) => v.toLocaleString('tr-TR', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 });
  const fm = (q, v) => { if (v == null || !isFinite(v)) return 'hesaplanamadı'; const u = q.u; if (v < 0) { const z = fm(q, -v); return /^[%]?[0,]+( |$)/.test(z) ? z : '−\u2060' + z; } return u === '%' ? v < .05 ? '%0' : '%' + n(v, v < 10 ? (v < 1 && v > 0 ? 2 : 1) : 0) : u === 'x' ? n(v, 2) : u === 'TL' ? n(v) + ' TL' : u === 'mn' && Math.abs(v) < 1 ? n(v * 1000, v < .01 ? 1 : 0) + ' bin TL' : u === 'mn' ? n(v, Math.abs(v) < 10 ? 2 : 1) + ' mn TL' : u === 'binTL' ? n(v, v < 10 ? 1 : 0) + ' bin TL' : u === 'gün' ? n(v, 1) + ' gün' : u === 'saat' ? n(v, 1) + ' saat' : u === 'puan' ? n(v, 1) + ' puan' : u === 'z' ? n(v, 2) : u === '1' ? n(v, 1) : n(v); };
  const tg = q => q.t == null ? 'izlenir' : q.d === 0 ? fm(q, q.t[0]) + ' ile ' + fm(q, q.t[1]) : (q.d < 0 ? 'en çok ' : 'en az ') + fm(q, q.t);
  return { L, G, by, st, gap, fm, tg, n, sim, LV, cc, wd, nd, phi };
})();

// Karar motoru: her alt birim için seçenekleri aynı ufukta (30 gün) ve katkı olarak karşılaştırır.
const DSS = (() => {
  const D = DATA, M = .36;
  const T = {
    oos: { t: 'Rafı tamamla', w: A => `${KPI.n(A.missN)} eksik nokta-ürün`, k: [13, 11, 77], inc: A => A.demMiss * 30 * .35 * M, cost: A => A.missOut * 120, c: 78, how: 'Önce arka depo, sonra ikmal talebi. Sonraki ziyarette rafı doğrula.' },
    churn: { t: 'Kayıp riskindeki müşteriyi geri kazan', w: A => `${KPI.n(A.nHi)} riskli nokta`, k: [17, 18, 19], inc: A => A.rarHi * .3 * M, cost: A => A.nHi * 150, c: 64, how: 'Gecikme endeksi 1,50 üstünü ara, 2,00 üstünü şefle ziyaret et.' },
    gap: { t: 'Zorunlu ürün eksiğini kapat', w: A => `${KPI.n(A.must - A.mustHave)} eksik nokta-ürün`, k: [10, 7, 3], inc: A => A.mustMissVal * .15 * M, cost: A => (A.must - A.mustHave) * 28, c: 71, how: 'Kanal listesindeki eksik ürünü ilk siparişe ekle, 30 gün tekrar alımı izle.' },
    promo: { t: 'Kampanya uygulamasını düzelt', w: A => `${KPI.n(A.prAud - A.prOk)} uyumsuz mağaza`, k: [70, 71, 46], inc: A => A.prLoss * .8, cost: A => (A.prAud - A.prOk) * 90, c: 69, how: 'Fiyat, tarih, ürün ve teşhiri ayrı kontrol et. Getiriyi bütün hedef mağazalarda ölç.' },
    credit: { t: 'Kredi blokajını önceliklendir', w: A => `${KPI.n(A.block / 1000)} bin TL bekleyen sipariş`, k: [84, 82, 81], inc: A => A.block * .65 * M, cost: A => A.block * .06, c: 60, how: 'Listeyi katkı ve sevk saatine göre finansa ilet. Kredi kararını finans verir.' },
    overdue: { t: 'Gecikmiş alacağı tahsil et', w: A => `${KPI.n(A.od / 1000)} bin TL vadesi geçmiş`, k: [81, 80, 83], inc: A => A.od * .5 * .045, cost: A => A.nOd * 45, c: 74, how: 'En yüksek ve en eski bakiyeden başla, ödeme sözünü tarih ve tutarla kaydet.' },
    disc: { t: 'Yetki aşan iskontoyu durdur', w: A => `${KPI.n(A.leak / 1000)} bin TL limit üstü iskonto`, k: [48, 44, 45], inc: A => A.leak * .6, cost: () => 1500, c: 82, how: 'Onaysız istisnaları satır bazında kapat, onaylı kampanyayı ayrı tut.' },
    route: { t: 'Atlanan kritik ziyaretleri telafi et', w: A => `${KPI.n(A.skipN)} atlanan ziyaret`, k: [28, 27, 31], inc: A => A.skipVal * .22 * M, cost: A => A.skipN * 55, c: 66, how: 'Ağırlığı yüksek noktayı yarınki rotaya al, zorunlu ziyareti koru.' },
    expiry: { t: 'Tarihi yaklaşan stoku eritme planı', w: A => `${KPI.n(A.expV / 1000)} bin TL riskli stok`, k: [40, 38, 16], inc: A => A.expV * .45, cost: A => A.expV * .14, c: 72, how: 'Önce hızlı satan noktaya transfer, sonra kontrollü indirim.' }
  };
  const ALLOW = [['promo', 'gap', 'expiry', 'churn', 'disc'], ['churn', 'gap', 'promo', 'disc', 'credit'], ['oos', 'credit', 'overdue', 'expiry', 'churn', 'route'], ['route', 'oos', 'churn', 'gap', 'overdue'], ['oos', 'churn', 'gap', 'overdue']];
  const c0 = new Map();
  function forNode(lvl, id) { // lvl: karar veren koltuk; seçenekler alt birimler için
    const key = lvl + '|' + id; if (c0.has(key)) return c0.get(key);
    const L = lvl + 1, a = lvl === 4 ? id * 32 : id * D.KID[lvl], n = D.KID[lvl], R = [];
    for (let i = a; i < a + n; i++) { const A = D.agg(L, i), ops = ALLOW[lvl].map(t => { const q = T[t], inc = q.inc(A), cost = q.cost(A); return { t, inc, cost, v: inc - cost }; }).sort((x, y) => y.v - x.v); if (ops[0].v > 0) R.push({ L, i, ops, v: ops[0].v }); }
    R.sort((x, y) => y.v - x.v); c0.set(key, R); return R;
  }
  const total = (lvl, id) => forNode(lvl, id).reduce((s, r) => s + r.v, 0);
  return { T, forNode, total, ALLOW };
})();
