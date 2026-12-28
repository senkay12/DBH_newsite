// Benzetim verisi: 5 bölge > 15 alan > 45 şef > 225 satış elemanı > 7.200 nokta, 30 ürün.
// Dönem: 1-28 Aralık 2026 (24 iş günü). Karşılaştırma: 3-30 Kasım 2026. Bütün sayılar rastlantısaldır.
const DATA = (() => {
  let seed = 21261207;
  const U = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const Z = () => Math.sqrt(-2 * Math.log(1 - U())) * Math.cos(6.2831853 * U()), LN = (m, s) => Math.exp(m + s * Z()), cl = (v, a, b) => v < a ? a : v > b ? b : v;
  const bin = (n, p) => { let k = 0; for (let i = 0; i < n; i++) if (U() < p) k++; return k; }, pick = a => a[Math.floor(U() * a.length)];

  const CAT = ['Bisküvi', 'Kek', 'Kraker', 'Çikolata', 'Gofret', 'Kurabiye', 'Yulaf ve bar', 'Cips ve patlak'], CATC = ['#d98a1f', '#6b3216', '#e2571e', '#a3142b', '#b98a5a', '#8d6b3f', '#6f8f2e', '#e0b000'];
  const PACK = ['Tekli', 'Standart', 'Aile boyu', 'Çoklu paket'];
  // ad, kategori, ambalaj, koli fiyatı TL, 28 günlük taban koli, yaygınlık, yeni ürün
  const SKU = [['Burçak Klasik 131 g', 0, 1, 430, 3.6, .92], ['Burçak Sütlü Çikolatalı 114 g', 0, 1, 490, 2.4, .74], ['Burçak Yulaflı 125 g', 0, 1, 450, 1.5, .5], ['Burçak Klasik 3×131 g', 0, 3, 640, 1.7, .5], ['Tutku 100 g', 0, 1, 460, 2.6, .8], ['Benimo Lokmalık 80 g', 0, 1, 420, 1.6, .55], ['Cin Portakallı 25 g', 0, 0, 240, 2.6, .76], ['Cin Portakallı 325 g', 0, 2, 720, 1, .34], ['Cicibebe 1000 g', 0, 2, 980, .9, .32], ['Form Kepekli 40 g', 0, 0, 330, 1.3, .46],
    ['Browni Intense 50 g', 1, 0, 560, 3.4, .88], ['Browni Intense Mini 160 g', 1, 2, 830, 1.3, .4], ['Browni Intense 3×50 g', 1, 3, 790, 1.1, .3, 1], ['Popkek Muzlu 60 g', 1, 0, 390, 2.6, .76], ['Topkek Meyveli 40 g', 1, 0, 340, 2.7, .8],
    ['Crax Sade 40 g', 2, 0, 330, 3.1, .86], ['Crax Baharatlı 80 g', 2, 1, 420, 2.1, .66], ['Crax Peynirli 175 g', 2, 2, 640, 1.2, .4], ['Pizza Kraker 38 g', 2, 0, 310, 1.5, .5],
    ['Canga Yer Fıstıklı 45 g', 3, 0, 620, 2.5, .72], ['Canga Antep Fıstıklı 40 g', 3, 0, 760, 1.2, .28, 1], ['Sütlü Kare Çikolata 65 g', 3, 1, 880, 1.6, .54], ['Petito Ayıcık 8 g', 3, 0, 410, 1.9, .62],
    ['Hoşbeş Fındıklı 142 g', 4, 1, 460, 2, .62], ['Hoşbeş Bitter 142 g', 4, 1, 480, 1.1, .38], ['Burçak Kurabi Fındıklı 198 g', 5, 2, 690, 1.1, .38],
    ['Lifalif Yulaf Bar 35 g', 6, 0, 520, 1.2, .38], ['Lifalif Yulaf Ezmesi 500 g', 6, 2, 710, .9, .28], ['Gong Pops Acı Peynirli 80 g', 7, 1, 450, 1.4, .46], ['Burçak Tahıl Cipsi 40 g', 7, 0, 390, 1.1, .3, 1]].map(a => ({ n: a[0], c: a[1], p: a[2], price: a[3], rate: a[4], pop: a[5], isNew: !!a[6] }));
  const S = SKU.length, CH = ['Bakkal', 'Market zinciri', 'Kantin', 'Otel ve kafe', 'Akaryakıt'];
  // kanal x kategori uygunluğu
  const FIT = [[1.05, 1, 1.05, .95, 1, .8, .5, .9], [1.15, 1.05, 1.05, 1.15, 1.1, 1.4, 1.7, 1.15], [.7, 1.35, 1.2, 1.2, .9, .4, .7, 1.1], [.6, 1.1, .6, .9, .6, 1, 1, .6], [.7, 1.2, 1.25, 1.35, .9, .6, 1.2, 1.2]];
  const REG = ['Marmara', 'Ege', 'Güney', 'İç Anadolu', 'Kuzey ve Doğu'], AREA = ['İstanbul Avrupa', 'İstanbul Anadolu', 'Bursa', 'İzmir', 'Muğla', 'Kütahya', 'Antalya', 'Adana', 'Gaziantep', 'Ankara', 'Konya', 'Kayseri', 'Samsun', 'Trabzon', 'Diyarbakır'];
  const F1 = 'Ayşe Murat Selin Kerem Deniz Burak Elif Onur Zeynep Emre Ceren Hakan Derya Volkan Gizem Serkan Merve Tolga Ebru Ufuk Pınar Cem Esin Barış Nazlı Okan Seda Umut Yasemin Koray'.split(' '), F2 = 'Yılmaz Kaya Demir Çelik Şahin Yıldız Aydın Öztürk Arslan Doğan Kılıç Aslan Çetin Kara Koç Kurt Özkan Şimşek Polat Erdem'.split(' ');
  const used = new Set(), person = () => { for (;;) { const n = pick(F1) + ' ' + pick(F2); if (!used.has(n)) { used.add(n); return n; } } };
  const NN = [1, 5, 15, 45, 225], PER = [7200, 1440, 480, 160, 32], KID = [5, 3, 3, 5, 32], O = 7200, NR = 225;
  const PEOPLE = NN.map(n => Array.from({ length: n }, person));
  const O1 = 'Yıldız Umut Çınar Deniz Bereket Lale Özgür Güneş Işık Ada Pınar Doğa Kaya Ece Nehir Toros Defne Mavi Sahil Köşk Vadi Zirve Akasya Meltem Yakamoz Çağdaş Uğur Şen Nur Kardelen Başak Papatya'.split(' '), O2 = [['Bakkal', 'Gıda', 'Büfe'], ['Market', 'AVM Market', 'Süpermarket'], ['Okul Kantini', 'Kampüs Kantini'], ['Otel', 'Kafe', 'Restoran'], ['Petrol', 'İstasyon']];

  const F = {}; // nokta başına toplanabilir alanlar
  const fld = 'rev prev vol pvol active pactive ord pord lines plines visP visD visS strike visVal hours talk km visCost catT allT must mustHave obs on dem demMiss missN missOut mustMissVal face faceCat pstock churn rar rarHi nHi pot og reg lost shown acc lflB lflC pfN pfD plN plD prcN prcD coolOk coolFill coolCap blkN blkD prPlan prAud prOk prLoss sdP sdD pmP pmD pBud pAct evDue evMiss due otif qOrd qFill canc ret gross lead deliv dCost cogs serv trade leak pInv pInc pBase pReal err bias stockC recN recOk expV cap capU sin sinP rec od od1 od2 od3 od4 limit risk prom promX open block wP wD skipVal skipN visM evv evvN nf nr z0 z0d sthS sthA psr ohs bdi pid rls n nOd'.split(' ');
  for (const f of fld) F[f] = new Float64Array(O);
  const RS = Array.from({ length: 6 }, () => new Float32Array(O)); // siparişsiz ziyaret nedenleri
  const Q = new Float32Array(O * S), PQ = new Float32Array(O * S), ST = new Uint8Array(O * S); // 1 rafta 2 eksik 0 listede yok
  const ch = new Uint8Array(O), name = new Array(O), dSince = new Float32Array(O), med = new Float32Array(O);
  const PG = 1.045; // fiyat geçişi
  const eR = Array.from({ length: 5 }, () => .035 * Z()), eA = Array.from({ length: 15 }, () => .05 * Z()), eC = Array.from({ length: 45 }, () => .04 * Z()), eP = Array.from({ length: NR }, () => .07 * Z());
  const cT = [-.06, .05, .01, .08, -.1, -.03, .06, -.02], rcT = Array.from({ length: 5 }, () => CAT.map(() => .06 * Z()));

  for (let o = 0; o < O; o++) {
    const r = o / 32 | 0, c = r / 5 | 0, a = c / 3 | 0, g = a / 3 | 0, u = U(), k = u < .46 ? 0 : u < .66 ? 1 : u < .78 ? 2 : u < .92 ? 3 : 4; ch[o] = k;
    name[o] = pick(O1) + ' ' + pick(O2[k]);
    const eff = eR[g] + eA[a] + eC[c] + eP[r], q = cl(.64 + eff + .16 * Z(), .08, .98), size = LN(0, .5) * [.8, 2.5, 1.1, 1.3, 1][k], gone = U() < .035 * (1.6 - q), tr = LN(-.012 + (q - .64) * .42, .15);
    let rev = 0, prev = 0, vol = 0, pvol = 0, act = 0, pact = 0, must = 0, have = 0, on = 0, obs = 0, dem = 0, dmiss = 0, miss = 0, mmv = 0, lost = 0, cogs = 0, nf = 0, nr = 0, z0 = 0;
    for (let s = 0; s < S; s++) {
      const K = SKU[s], fit = FIT[k][K.c], base = size * K.rate * (.6 + .4 * fit), p = cl(K.pop * fit * (.5 + .72 * q) * Math.pow(size, .12), 0, .985), i = o * S + s, isMust = K.pop * fit > .6; let y = 0, x = 0;
      if (U() < p) y = base * LN(0, .34);
      if (y && !gone) x = U() < .065 * (1.5 - q) ? 0 : y * tr * LN(cT[K.c] + rcT[g][K.c], .2); else if (!y && !gone && U() < (K.isNew ? .1 : .035) * q) x = base * LN(-.3, .3);
      y = Math.round(y * 10) / 10; x = Math.round(x * 10) / 10; PQ[i] = y; Q[i] = x; pvol += y; vol += x; prev += y * K.price / PG; rev += x * K.price;
      if (y) pact++; if (x) act++; if (y && !x) lost++; cogs += x * K.price * (.6 + .03 * (K.c === 3) - .03 * (K.c === 2));
      if (isMust) { must++; if (x) have++; else mmv += base * K.price * .7; }
      if (x) { const m = U() < .02 + .115 * (1 - q); ST[i] = m ? 2 : 1; obs++; dem += x * K.price / 28; if (m) { miss++; dmiss += x * K.price / 28; } else on++; if (K.isNew) { nf++; if (U() < .38 + .4 * q) nr++; } if (U() < (m ? .5 : .018)) z0++; }
    }
    const w = (f, v) => { F[f][o] = v; }, big = size > 1.7, vP = big ? 8 : 4, vD = bin(vP, .74 + .23 * q), ex = bin(2, .12), vS = vD + ex, sP = act ? cl(.42 + .52 * q, .1, .97) : 0, st = act ? Math.max(1, bin(vS, sP)) : 0, vs2 = Math.max(vS, st), dig = act ? bin(2, .14) : 0, od = st + dig, pod = pact ? Math.max(1, Math.round((st + dig) * LN(.03 - (q - .64) * .3, .18))) : 0;
    w('n', 1); w('rev', rev); w('prev', prev); w('vol', vol); w('pvol', pvol); w('active', act ? 1 : 0); w('pactive', pact ? 1 : 0); w('ord', od); w('pord', pod); w('cogs', cogs);
    const lp = act ? cl(act * (.42 + .12 * U()), 1, act) : 0; w('lines', lp * od); w('plines', pact ? cl(pact * .5, 1, pact) * pod : 0);
    w('visP', vP); w('visD', vD); w('visS', vs2); w('strike', st); w('visVal', od ? rev * st / od : 0); w('wP', vP * size); w('wD', cl(vD - (big && U() < .3 ? 1 : 0), 0, vP) * size);
    const no = vs2 - st, sk = vP - vD; for (let e = 0; e < no; e++) { const t = U() + (miss ? -.12 : 0); RS[t < .2 ? 0 : t < .4 ? 1 : t < .55 ? 2 : t < .66 ? 3 : t < .9 ? 4 : 5][o]++; }
    w('skipN', sk); w('skipVal', od ? sk * rev / vP * .8 : 0); const hr = vs2 * (.62 + .2 * U()); w('hours', hr); w('talk', hr * cl(.36 + .2 * q + .05 * Z(), .15, .8)); w('km', vs2 * LN(1.55 + (g === 4 || g === 3 ? .25 : 0), .3)); w('visCost', vs2 * 150);
    w('visM', big ? 7.2 : cl(3 + 2 * size, 2, 8)); const cat = rev / (.16 + .16 * q) * LN(0, .2) + 1500 * size; w('catT', cat); w('allT', cat * [22, 34, 14, 26, 18][k] * LN(0, .25));
    w('must', must); w('mustHave', have); w('mustMissVal', mmv); w('obs', obs); w('on', on); w('dem', dem); w('demMiss', dmiss); w('missN', miss); w('missOut', miss ? 1 : 0);
    const fc = 18 + Math.round(30 * size); w('faceCat', fc); w('face', cl(fc * (.13 + .13 * q + .02 * Z()), 0, fc)); w('pstock', vol / 28 * LN(2.05, .35));
    const mi = 28 / Math.max(1, pod), ds = act ? mi * LN(-.42 + (1 - q) * .45, .42) : mi * (1.8 + 2.5 * U()), pid = ds / mi; med[o] = mi; dSince[o] = ds; w('pid', pid);
    const vg = pvol ? vol / pvol : 1, lr = pact ? lost / pact : 0, z = -3.5 + 1.25 * Math.max(0, pid - .8) + 2.6 * Math.max(0, 1 - vg) + 1.6 * lr + (miss ? .25 : 0), pc = 1 / (1 + Math.exp(-z)), at = Math.max(rev, prev * .8) * 30 / 28;
    w('churn', pc); w('rar', pc * at); if (pc >= .3) { w('rarHi', pc * at); w('nHi', 1); }
    const pot = Math.max(rev, prev) / cl(.6 + .42 * q + .05 * Z(), .4, 1.04); w('pot', pot); w('og', Math.max(0, pot - rev)); w('reg', pact); w('lost', lost); w('rls', dmiss * 28 * .35 + pc * at * .15);
    const sh = 3 * vs2; w('shown', sh); w('acc', bin(sh, .1 + .24 * q)); if (pact) { w('lflB', pvol); w('lflC', vol); } w('nf', nf); w('nr', nr); w('z0', z0); w('z0d', obs);
    const cr = p => cl(p + .06 * Z(), 0, 1); w('pfD', 100); w('pfN', 100 * cr(.45 + .45 * q)); w('plD', act * 2); w('plN', bin(act * 2, cl(.55 + .4 * q, 0, .98))); w('prcD', act); w('prcN', bin(act, cl(.72 + .26 * q, 0, .99)));
    if (k !== 1 || U() < .5) { const cap = big ? 40 : 24, fl = Math.round(cap * cl(.4 + .5 * q + .08 * Z(), .1, 1)); w('coolCap', cap); w('coolFill', fl); w('coolOk', bin(fl, cl(.68 + .28 * q, 0, .98))); } const bf = Math.max(1, Math.round(F.face[o])); w('blkD', bf); w('blkN', Math.max(1, Math.round(bf * cl(.5 + .4 * q + .08 * Z(), .2, 1))));
    const pr = U() < .42; if (pr) { const au = U() < .8, ok = au && U() < .4 + .45 * q; w('prPlan', 1); w('prAud', au ? 1 : 0); w('prOk', ok ? 1 : 0); if (au && !ok) w('prLoss', rev * .15 * .36); const sd = U() < .5 ? 1 : 0; w('sdP', sd); w('sdD', sd && U() < .45 + .45 * q ? 1 : 0); w('pmP', 4); w('pmD', bin(4, .5 + .4 * q)); const b = rev * .045 + 120, ac = b * LN(.02 - (q - .64) * .15, .16); w('pBud', b); w('pAct', ac); w('evDue', ac * .9); w('evMiss', U() < .22 - .12 * q ? ac * .9 : 0); const bs = rev / (1.13 + .14 * q); w('pBase', bs); w('pReal', rev); w('pInv', ac); w('pInc', (rev - bs) * .36 * (.72 + .3 * q)); }
    const gr = rev * 1.09; w('gross', gr); w('due', od); w('otif', bin(od, cl(.84 + .15 * q, 0, .99))); w('qOrd', vol * 1.035); w('qFill', vol * 1.035 * cl(.93 + .065 * q + .01 * Z(), .8, 1)); w('canc', bin(od, .035)); w('ret', gr * cl(.012 + .03 * (1 - q) + .008 * Z(), 0, .12)); w('lead', od * LN(3.1 + .3 * (1 - q), .2)); w('deliv', od); w('dCost', od * (95 + 18 * size));
    w('serv', vs2 * 150 + od * (95 + 18 * size) + rev * .018); w('trade', rev * .055); w('leak', U() < .16 ? gr * .022 * (1.5 - q) * U() : 0); const fe = LN(0, .17); w('err', Math.abs(vol - vol * fe)); w('bias', vol * fe - vol);
    w('stockC', cogs * LN(-.42, .22)); w('recN', act); w('recOk', bin(act, .955)); w('expV', F.stockC[o] * cl(.012 + .05 * (1 - q) + .015 * Z(), 0, .2)); w('cap', vol * 1.24 + 1); w('capU', vol); w('sin', vol * LN(.03 + .05 * (.64 - q), .08)); w('sinP', pvol * LN(.0, .05)); w('sthS', vol); w('sthA', vol + vol * cl(.3 + .35 * (1 - q), .1, 1));
    const rc = rev * cl(.9 + .65 * (1 - q) + .15 * Z(), .2, 2.4), os = U() < .28 + .4 * (1 - q) ? cl(.12 + .6 * (1 - q) * U() * 1.6, 0, .9) : 0, ov = rc * os; w('rec', rc); w('od', ov); w('nOd', ov > 0 ? 1 : 0); const e1 = .55 * q + .25; w('od1', ov * e1); w('od2', ov * (1 - e1) * .55); w('od3', ov * (1 - e1) * .27); w('od4', ov * (1 - e1) * .18); const li = rev * 1.9 + 4000; w('limit', li); w('risk', Math.min(li * 1.15, rc + rev * .12)); const pm = os ? 1 + bin(2, .4) : 0; w('prom', pm); w('promX', bin(pm, .16 + .3 * (1 - q))); const op = rev * .11 * LN(0, .4); w('open', op); w('block', os > .3 && U() < .55 ? op : 0);
    w('evv', cl(rev / Math.max(1, vs2) * .32 * .55 * (1.25 - q) - 150, -150, 4000)); w('evvN', 1); w('psr', cl(.04 + .55 * (F.pstock[o] < vol / 28 * 5 ? 1 : 0) * U() + .1 * (1 - q), 0, 1));
    const c1 = (v, l, h) => 100 * cl((v - l) / (h - l), 0, 1), fr = pod ? od / pod : 1, vr = pact ? act / pact : 1, rt = gr ? F.ret[o] / gr : 0, mg = rev ? (rev - cogs - F.serv[o] - F.trade[o]) / rev : 0;
    w('ohs', .2 * c1(vg, .55, 1.15) + .15 * c1(fr, .5, 1.1) + .15 * c1(vr, .6, 1.02) + .15 * (must ? 100 * have / must : 100) + .1 * 100 * (1 - os) + .1 * (obs ? c1(on / obs, .7, 1) : 0) + .05 * c1(vD / vP, .4, 1) + .05 * (100 - c1(rt, 0, .06)) + .05 * c1(mg, -.05, .3));
    w('bdi', .25 * (100 - c1(fr, .4, 1.05)) + .2 * (100 - c1(vr, .5, 1.02)) + .2 * (100 - c1(vg, .5, 1.05)) + .15 * c1(rt, .01, .07) + .1 * (obs ? 100 - c1(on / obs, .7, 1) : 100) + .1 * c1(lr, 0, .35));
  }

  // Satış elemanı bazında hedef ve 13 haftalık seri
  const tgt = new Float64Array(NR), wk = new Float64Array(NR * 13);
  for (let r = 0; r < NR; r++) {
    let a = 0, b = 0; for (let o = r * 32; o < r * 32 + 32; o++) { a += F.rev[o]; b += F.prev[o]; }
    tgt[r] = Math.round((b * PG * 1.015 * .3 + a * .7) / 24 * 27 * LN(-.0165, .045) / 1000) * 1000;
    const put = (i0, n, T) => { const v = Array.from({ length: n }, () => LN(0, .07)), s = v.reduce((x, y) => x + y, 0); v.forEach((x, i) => { wk[r * 13 + i0 + i] = T * x / s; }); }; put(0, 5, b * 5 / 4 * .985); put(5, 4, b); put(9, 4, a);
  }
  // Bugün, 29 Aralık Salı: satış elemanı başına 10 ziyaret
  const V = []; for (let r = 0; r < NR; r++) { const L = Array.from({ length: 32 }, (_, i) => r * 32 + i).sort((a, b) => F.rev[b] * (.3 + F.pid[b]) - F.rev[a] * (.3 + F.pid[a])), T = L.filter((_, i) => i % 3 === r % 3).slice(0, 10).sort((a, b) => a - b); let t = 540 + 12 * U(); T.forEach(o => { t += 14 + 14 * U(); const p = F.visS[o] ? F.strike[o] / F.visS[o] : .2, ok = U() < p; V.push({ r, o, t: Math.round(t), v: ok ? Math.round(F.rev[o] / Math.max(1, F.ord[o]) * LN(.1, .22) / 10) * 10 : 0, why: ok ? -1 : Math.floor(U() * 5) }); t += 20 + 14 * U(); }); }

  for (let r = 0; r < NR; r++) { let m = 0, t = 0; for (let o = r * 32; o < r * 32 + 32; o++) m += F.rev[o]; const L = V.slice(r * 10, r * 10 + 10); L.forEach(v => { t += v.v; }); const k = m / 24 * LN(.07, .16) / (t || 1); if (k < 1) L.forEach(v => { v.v = Math.round(v.v * k / 10) * 10; }); }
  const cache = new Map();
  // a..b arası noktaları toplar; f = {c: kategori|-1, p: ambalaj|-1}
  function agg(lvl, id, f) {
    const fc = f ? f.c : -1, fp = f ? f.p : -1, fk = f && f.k != null ? f.k : -1, key = lvl + '|' + id + '|' + fc + '|' + fp + '|' + fk; let A = cache.get(key); if (A) return A;
    const a = lvl === 5 ? id : id * PER[lvl], b = lvl === 5 ? id + 1 : a + PER[lvl]; A = { lvl, id, a, b, f: { c: fc, p: fp, k: fk } };
    for (const k of fld) { let s = 0; const X = F[k]; for (let o = a; o < b; o++) if (fk < 0 || ch[o] === fk) s += X[o]; A[k] = s; }
    A.why = RS.map(X => { let s = 0; for (let o = a; o < b; o++) if (fk < 0 || ch[o] === fk) s += X[o]; return s; });
    const on = SKU.map(k => (fc < 0 || k.c === fc) && (fp < 0 || k.p === fp)), z = () => new Float64Array(S); A.on = on; A.sA = z(); A.sPA = z(); A.sW = z(); A.sAll = z(); A.sQ = z(); A.sP = z(); A.sM = z(); A.sD = z(); A.nS = on.filter(Boolean).length;
    let act = 0, pact = 0, ln = 0, pln = 0;
    for (let o = a; o < b; o++) { if (fk >= 0 && ch[o] !== fk) continue; let x = 0, y = 0; for (let s = 0, i = o * S; s < S; s++, i++) { if (!on[s]) continue; const q = Q[i], p = PQ[i]; if (q) { A.sA[s]++; A.sW[s] += F.catT[o]; A.sAll[s] += F.allT[o]; A.sQ[s] += q; x++; if (ST[i] === 2) { A.sM[s]++; A.sD[s] += q * SKU[s].price / 28; } } if (p) { A.sPA[s]++; A.sP[s] += p; y++; } } if (x) act++; if (y) pact++; if (fc >= 0 || fp >= 0) { const T = F.active[o] ? F.lines[o] : 0; let tot = 0; for (let s = 0, i = o * S; s < S; s++, i++) if (Q[i]) tot++; ln += tot ? T * x / tot : 0; } }
    if (fc >= 0 || fp >= 0) { // ürün süzgeci yalnızca ürün kırılımı olan alanları değiştirir
      A.revAll = A.rev; A.rev = A.prev = A.vol = A.pvol = A.obs = A.on2 = A.demMiss = A.dem = A.missN = A.cogs = 0; let must = 0, have = 0, lost = 0, reg = 0;
      for (let s = 0; s < S; s++) if (on[s]) { A.vol += A.sQ[s]; A.pvol += A.sP[s]; A.rev += A.sQ[s] * SKU[s].price; A.prev += A.sP[s] * SKU[s].price / PG; A.obs += A.sA[s]; A.missN += A.sM[s]; A.demMiss += A.sD[s]; A.dem += A.sQ[s] * SKU[s].price / 28; A.cogs += A.sQ[s] * SKU[s].price * .6; }
      for (let o = a; o < b; o++) if (fk < 0 || ch[o] === fk) for (let s = 0, i = o * S; s < S; s++, i++) if (on[s]) { if (SKU[s].pop * FIT[ch[o]][SKU[s].c] > .6) { must++; if (Q[i]) have++; } if (PQ[i]) { reg++; if (!Q[i]) lost++; } }
      A.must = must; A.mustHave = have; A.lost = lost; A.reg = reg; A.active = act; A.pactive = pact; A.lines = ln; A.lflB = A.pvol; A.lflC = A.vol; delete A.on2; A.on = on; A.shelf = A.obs - A.missN; A.filtered = true;
    } else { A.onS = on; A.shelf = A.obs - A.missN; }
    if (cache.size > 900) cache.clear(); cache.set(key, A); return A;
  }
  const cacheL = new Map();
  function lift(lvl, id) { const key = lvl + '|' + id; if (cacheL.has(key)) return cacheL.get(key); const a = lvl === 5 ? id : id * PER[lvl], b = lvl === 5 ? id + 1 : a + PER[lvl], n = b - a, one = new Float64Array(S), two = new Float64Array(S * S); for (let o = a; o < b; o++) { const L = []; for (let s = 0; s < S; s++) if (Q[o * S + s]) { L.push(s); one[s]++; } for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) two[L[i] * S + L[j]]++; } let best = { l: 0 }; for (let i = 0; i < S; i++) for (let j = i + 1; j < S; j++) { const c = two[i * S + j]; if (c / n < .08) continue; const l = c * n / (one[i] * one[j]); if (l > best.l) best = { l, i, j, sup: c / n, conf: c / one[i] }; } cacheL.set(key, best); return best; }
  const target = (lvl, id) => { const n = PER[lvl] / 32; let s = 0; for (let r = id * n; r < id * n + n; r++) s += tgt[r]; return s; };
  const weeks = (lvl, id) => { const n = PER[lvl] / 32, w = new Array(13).fill(0); for (let r = id * n; r < id * n + n; r++) for (let i = 0; i < 13; i++) w[i] += wk[r * 13 + i]; return w; };
  const placeName = (lvl, id) => lvl === 0 ? 'Türkiye' : lvl === 1 ? REG[id] : lvl === 2 ? AREA[id] : lvl === 3 ? AREA[id / 3 | 0] + ' ' + (id % 3 + 1) + '. ekip' : lvl === 4 ? PEOPLE[4][id] : name[id];
  return { CAT, CATC, PACK, SKU, S, CH, FIT, REG, AREA, NN, PER, KID, PEOPLE, F, Q, PQ, ST, ch, name, dSince, med, V, tgt, agg, lift, target, weeks, placeName, PG };
})();
