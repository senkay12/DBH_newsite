'use strict';
const ctrlMetrics={boxes:'İlave koli',sales:'Ek ciro',net:'Net katkı'};
const ctrlSigned=(v,key,detail=false)=>key==='boxes'?eQty(v):detail?eTL(v,true):eShortMoney(v);
const ctrlLabels={demo:'Demo + saha',field:'Saha girişleri',pilot:'CSV pilotu'};
const ctrlKeyEnd=()=>ctrlState.source==='pilot'&&ctrlPilot?ctrlPilot.end:ctrlNow;
const ctrlRange=(span=n)=>span===1?ctrlNice(ctrlKeyEnd()):ctrlNice(ctrlKeyEnd()-span+1)+' – '+ctrlNice(ctrlKeyEnd());
const ctrlMode=()=>`<div class="ctmode" aria-label="Etki ölçümü">
 <button class="${tab==='kontrol'?'selected':''}" aria-pressed="${tab==='kontrol'}" onclick="${navstr(p,n,'kontrol')}">${ic('impact',17)} Kontrol gruplu</button>
 <button class="${tab==='etki'?'selected':''}" aria-pressed="${tab==='etki'}" onclick="${navstr(p,n,'etki')}">${ctrlState.source==='pilot'?'Ham demo':'Ham sonuçlar'}</button></div>`;
let ctrlLast='',ctrlBusy=0,ctrlActive=[],ctrlUnitRows=[],ctrlCompare='sales',ctrlSelected;
function ctrlDefaults(){Object.assign(ctrlState,{type:'',unit:'',group:'type',metric:'sales',search:'',status:'',page:0})}
function ctrlDashboard(){
 if(ctrlLast!==p){ctrlState.unit='';ctrlLast=p}
 Object.assign(ctrlState,{page:0,search:'',status:''});
 if(ctrlState.source!=='pilot'&&p.length<2){
  const teams=[];const collect=k=>k.length===4?teams.push(k):children(k).forEach(collect);collect(p);
  const work=teams.filter(k=>!ctrlMemo.has(k+'|'+ctrlState.limit));
  if(work.length>8){
   let index=0;const token=++ctrlBusy,key=p,limit=ctrlState.limit;
   const run=()=>{
    if(token!==ctrlBusy||tab!=='kontrol'||key!==p||!$('#ctrlLoad')||limit!==ctrlState.limit)return;
    const at=performance.now();
    do{ctrlDemoTeam(work[index++],limit)}while(index<work.length&&performance.now()-at<32);
    $('#ctrlLoad').value=index;$('#ctProgress').textContent=nf(index)+' / '+nf(work.length)+' ekip';
    if(index===work.length)$('#view').innerHTML=ctrlBoard();else requestAnimationFrame(run)
   };
   requestAnimationFrame(run);
   return ctrlMode()+`<section class="panel padded ctload"><h3>Benzer noktalar eşleştiriliyor</h3><progress id="ctrlLoad" max="${work.length}" value="0"></progress><small id="ctProgress">Ekipler hazırlanıyor</small></section>`
  }
 }
 return ctrlBoard()
}
function ctrlUpdate(key,value){
 if(key==='source'&&value==='upload'){ctrlImport();$('#ctSource').value=ctrlState.source;return}
 if(key==='source')ctrlDefaults();
 ctrlState[key]=key==='limit'?+value:value;
 if(key==='limit'&&ctrlState.source!=='pilot')ctrlClear();
 ctrlBusy++;
 if(key==='source'){render();return}
 $('#view').innerHTML=ctrlDashboard()
}
function ctrlBoard(){
 const f=ctrlState,imported=f.source==='pilot';
 ctrlActive=ctrlPairs(p,n);
 ctrlDisplay=ctrlActive.filter(x=>(!f.type||x.a.type===+f.type)&&(!f.unit||x.a.k.startsWith(f.unit)));
 const t=ctrlTotal(ctrlDisplay),m=t.count;
 const opts=Object.entries(ctrlLabels).filter(([k])=>k!=='pilot'||ctrlPilot);
 if(!ctrlPilot)opts.push(['upload','CSV yükle…']);
 const select=(id,title,pairs,key)=>eSelector(id,title,pairs,f[key],"ctrlUpdate('"+key+"',this.value)");
 return `<div class="ct">
 <div class="cttop">${ctrlMode()}<div class="cttools"><button class="text" onclick="ctrlHelp()">${ic('info',16)} Yöntem</button><button class="btn outline" onclick="ctrlImport()">Pilot verisi</button></div></div>
 <div class="ctfilters">
 ${select('ctSource','Veri kaynağı',opts,'source')}
 ${select('ctType','Aksiyon türü',[['','Tüm aksiyonlar'],...ctrlKinds.map((v,i)=>[i,v])],'type')}
 ${r?select('ctUnit',effectUnit[r],[['','Tüm alt birimler'],...children(p).map(k=>[k,nameOf(k)])],'unit'):''}
 ${select('ctLimit','Baz değer fark sınırı',[['15','Baz farkı ≤ %15'],['25','Baz farkı ≤ %25'],['35','Baz farkı ≤ %35']],'limit')}
 <button class="text" onclick="ctrlDefaults();ctrlUpdate('limit',25)">Sıfırla</button>
 </div>
 <div class="cttitle"><h2>Kontrole göre tahmini etki</h2><small>${imported?esc(ctrlPilot.title)+' · '+ctrlRange():f.source==='field'?'Onaylı girişler · Temsili kontroller':'Demo · Temsili kontrol noktaları'}</small></div>
 <div class="metrics ctmetrics">
 ${stat('İlave koli',m?eQty(t.boxes):'—',m?eQty(t.rawBoxes)+' koli ham fark':'Eşleşme yok',eClass(t.boxes))}
 ${stat('Ek ciro',m?eShortMoney(t.sales):'—',m?eShortMoney(t.rawSales)+' ham fark':'Eşleşme yok',eClass(t.sales))}
 ${stat('Net katkı',m?eShortMoney(t.net):'—',m?cash(t.cost)+' maliyet sonrası':'Eşleşme yok',eClass(t.net))}
 <button class="panel metric stat ctcoverage" onclick="ctrlState.search='';ctrlJump('miss')"><span>Eşleşme oranı</span><b>${t.total?pct(t.cover):'—'}</b><small>${nf(m)} / ${nf(t.total)} aksiyon · ${nf(t.unmatched)} hariç</small></button>
 </div>
 ${m?ctrlPanel(t)+ctrlRanking():`<div class="panel padded ctempty"><h3>${t.total?'Benzer kontrol bulunamadı':'Bu seçimde onaylı aksiyon yok'}</h3><p>${t.total?'Eşleşmeyen kayıtların nedenlerini aşağıda inceleyin. Sonuçlar sıfır olarak kabul edilmedi.':imported?'Başka bir birim veya dönem seçin. Pilot dosyası demo kayıtlarıyla birleştirilmez.':'Filtreleri kontrol edin. Yeni saha girişi için önce aksiyonu uygulayın ve sonucu onaylayın.'}</p>
 <div class="actions"><button class="btn outline" onclick="ctrlDefaults();ctrlUpdate('limit',25)">Filtreleri temizle</button>${imported?`<button class="btn primary" onclick="ctrlDefaults();${navstr('',28,'kontrol')}">Grup pilotu</button>`:'<button class="btn primary" onclick="eStart()">Aksiyon ata</button>'}</div></div>`}
 ${t.unmatched?`<div class="ctnotice ctspend"><b>Eşleşmeyen ${nf(t.unmatched)} aksiyonun maliyeti ${eMoney(t.excludedCost)}</b> Bu harcama ve bu noktalardaki satış farkı, eşleşen çiftlerin net katkısına dahil edilmedi. <button class="text" onclick="ctrlState.search='';ctrlJump('miss')">Kayıtları incele</button></div>`:''}
 ${ctrlJournal()}</div>`
}
function ctrlPanel(t){
 return `<div class="ctpanels">
 <section class="panel padded ctbridge"><div class="flex"><h3>Satış değişimi</h3><div class="toggle">${[['sales','Ciro'],['boxes','Koli']].map(([key,label])=>`<button class="${ctrlCompare===key?'on':''}" aria-pressed="${ctrlCompare===key}" onclick="ctrlCompare='${key}';$('#view').innerHTML=ctrlBoard()">${label}</button>`).join('')}</div></div>
 ${ctrlChart(t)}</section>
 <section class="panel padded ctprofit"><div class="flex"><h3>Net katkı hesabı</h3><button class="text" onclick="ctrlHelp()">Formül</button></div>
 ${ctrlProfit(t)}</section></div>
 <div class="ctquality"><span>${nf(t.count)} çift · ${nf(t.points)} aksiyon noktası · ${nf(t.controls)} kontrol noktası</span><span>Ortalama baz farkı ${pct(t.gap/t.count)} · Ön eğilim farkı ${nf(t.trend/t.count,1)} puan</span></div>
 <small class="ctnote">${t.count<10?'Az sayıda eşleşme var. Tek tek kayıtları inceleyin. ':''}Yalnızca eşleşen işlemler toplama girer. Gözlemsel fark, tek başına nedenselliği kanıtlamaz.</small>`
}
function ctrlChart(t){
 const qty=ctrlCompare==='boxes',key=ctrlCompare;
 const rows=qty?[[t.abq,t.aq,t.rawBoxes],[t.bbq,t.bq,t.refBoxes]]:[[t.abr,t.ar,t.rawSales],[t.bbr,t.br,t.refSales]];
 const max=Math.max(...rows.flatMap(row=>row.slice(0,2)),1);
 const number=v=>qty?nf(v,v%1?2:0):cash(v);
 return `<div class="ctlegend"><span><i></i>Baz dönem</span><span><i></i>Son dönem</span></div>
 ${rows.map(([old,newer,diff],idx)=>`<div class="ctbarrow"><div class="flex"><b>${idx?'Kontrol grubu':'Aksiyon grubu'}</b><b>${ctrlSigned(diff,key)}</b></div>
 ${[old,newer].map(v=>`<div class="ctbar"><span><i style="width:${100*v/max}%"></i></span><span>${number(v)}</span></div>`).join('')}</div>`).join('')}
 <div class="ctanswer flex"><b>${qty?'İlave koli':'Ek ciro'}</b><b class="${eClass(t[key])}">${ctrlSigned(t[key],key,true)}</b></div>`
}
function ctrlProfit(t){
 return `<div class="ctcalc">
 ${[['Aksiyon grubunda brüt katkı farkı',eTL(t.rawGross,true)],['Kontrol grubunda brüt katkı farkı',eTL(t.refGross,true)],['Düzeltilmiş brüt katkı',eTL(t.gross,true)],['Ek aksiyon maliyeti',eMoney(t.cost)]].map(([name,value])=>`<div class="flex"><span>${name}</span><b>${value}</b></div>`).join('')}</div>
 <div class="ctanswer flex"><b>Net katkı</b><b class="${eClass(t.net)}">${eTL(t.net,true)}</b></div>`
}
function ctrlRanking(){
 const f=ctrlState;
 ctrlUnitRows=ctrlGroup(ctrlDisplay,p,f.group).sort((a,b)=>Number(!!b.count)-Number(!!a.count)||b[f.metric]-a[f.metric]);
 const columns=['boxes','sales','net'];
 return `<section class="panel padded ctrank"><div class="ctrowhead"><h3>${['Nokta sonuçları','Temsilci sonuçları','Ekip sonuçları','Alan sonuçları','Bölge sonuçları','Ülke sonuçları'][r]}</h3>
 <div class="toggle"><button class="${f.group==='type'?'on':''}" onclick="ctrlUpdate('group','type')">Aksiyon türü</button><button class="${f.group==='unit'?'on':''}" onclick="ctrlUpdate('group','unit')">${effectUnit[r]}</button></div>
 ${eSelector('ctSort','Sıralama ölçütü',Object.entries(ctrlMetrics),f.metric,"ctrlUpdate('metric',this.value)")}</div>
 <div class="ctline cthead"><span>${f.group==='type'?'Aksiyon':effectUnit[r]}</span><span>Çift / toplam</span>${columns.map(k=>`<span>${ctrlMetrics[k]}${k===f.metric?' ↓':''}</span>`).join('')}</div>
 ${ctrlUnitRows.map((row,i)=>`<button class="ctline" onclick="ctrlDown(${i})"><b>${esc(row.label)}</b><span>${nf(row.count)} / ${nf(row.total)}</span>
 ${columns.map(k=>`<span class="${row.count?eClass(row[k]):'muted'}"><small>${ctrlMetrics[k]}</small>${row.count?ctrlSigned(row[k],k):'—'}</span>`).join('')}</button>`).join('')}
 <small>${f.group==='unit'&&r?'Alt birimin kontrol gruplu sonuçları için bir satır seçin.':'Eşleşmeleri incelemek için bir satır seçin.'}</small></section>`
}
function ctrlDown(i){
 const row=ctrlUnitRows[i];
 if(ctrlState.group==='unit'&&r){nav(row.key,n,'kontrol');return}
 if(ctrlState.group==='type'){ctrlUpdate('type',row.key)}
 else ctrlState.search=row.label;
 ctrlJump('')
}
function ctrlJournal(){
 const f=ctrlState;
 return `<section class="panel padded ctjournal" id="ctJournal">
 <div class="flex"><h3>Nokta eşleşmeleri</h3><button class="btn outline" onclick="ctrlExport()">${ic('down',16)} CSV indir</button></div>
 <div class="ctfind"><input type="search" id="ctFind" aria-label="Nokta veya temsilci ara" placeholder="Nokta veya temsilci ara" value="${esc(f.search)}" oninput="ctrlState.search=this.value;ctrlPage(0)">
 ${eSelector('ctStatus','Eşleşme durumu',[['','Tüm kayıtlar'],['yes','Eşleşen'],['miss','Eşleşmeyen'],['loss','Negatif katkı']],f.status,"ctrlState.status=this.value;ctrlPage(0)")}</div>
 <div id="ctLog">${ctrlTable()}</div></section>`
}
function ctrlJump(status){ctrlState.status=status;$('#ctStatus').value=status;$('#ctFind').value=ctrlState.search;ctrlPage(0);$('#ctJournal').scrollIntoView({block:'start'})}
function ctrlPage(i,go=false){ctrlState.page=i;$('#ctLog').innerHTML=ctrlTable();if(go)$('#ctJournal').scrollIntoView({block:'start'})}
function ctrlBName(x){if(!x.b)return 'Eşleşmedi';return r===0&&x.b.k!==p?'Aynı ekipteki kontrol':x.b.name}
function ctrlTable(){
 const f=ctrlState,query=normalize(f.search.trim());
 ctrlLog=ctrlDisplay.filter(x=>(!f.status||(f.status==='yes'?x.b:f.status==='loss'?x.b&&x.net<0:!x.b))&&(!query||normalize([x.a.name,nameOf(x.a.k),ctrlBName(x),x.a.id,ctrlKinds[x.a.type]].join(' ')).includes(query)))
 .sort((x,y)=>y.a.date-x.a.date||Number(!!y.a.local)-Number(!!x.a.local));
 f.page=Math.min(f.page,Math.max(0,Math.ceil(ctrlLog.length/8)-1));
 const start=f.page*8,len=ctrlLog.length;
 return `<small>${nf(len)} işlem · İndirme bu listedeki tüm sayfaları içerir.</small>
 ${ctrlLog.slice(start,start+8).map((x,i)=>`<button class="ctlogrow" onclick="ctrlPairInfo(ctrlLog[${start+i}])">
 <span><b>${esc(x.a.name)}</b><small>${ctrlNice(x.a.date)} · ${ctrlKinds[x.a.type]} · ${nameOf(x.a.k)}</small></span>
 <span><small>Kontrol</small>${esc(ctrlBName(x))}</span>
 <span class="${x.b?eClass(x.net):'muted'}"><small>Net katkı</small>${x.b?eTL(x.net,true):'—'}</span></button>`).join('')||'<p class="muted">Bu filtrelerle eşleşen kayıt yok.</p>'}
 <div class="flex pages"><button class="btn outline" onclick="ctrlPage(${f.page-1},true)" ${start?'':'disabled'}>Önceki</button><small>${f.page+1} / ${nf(Math.max(1,Math.ceil(len/8)))}</small><button class="btn outline" onclick="ctrlPage(${f.page+1},true)" ${start+8>=len?'disabled':''}>Sonraki</button></div>`
}
function ctrlExport(){
 if(!ctrlLog.length)return notice('İndirilecek kayıt bulunamadı.');
 ctrlDownload('DBH_Kontrol_'+(p||'Grup')+'_'+ctrlDate(ctrlKeyEnd())+'.csv',ctrlReport(ctrlLog,r===0?p:null))
}
function ctrlPairInfo(x){
 const {a,b}=x;
 const cells=(name,fn)=>`<div><span>${name}</span><b>${fn(a,x.raw)}</b><b>${b?fn(b,x.ref):'—'}</b></div>`;
 show(esc(a.name),`<small>${subLabel(a.k)} · ${ctrlNice(a.date)}</small><p>${esc(a.channel)} · Kampanya ${esc(a.promo)}</p>
 ${b?`<div class="ctmatch"><small>Kontrol noktası</small><b>${esc(ctrlBName(x))}</b><small>Baz farkı ${pct(x.gap)} · Ön eğilim farkı ${nf(x.trend,1)} puan</small></div>`:`<div class="formula"><b>Toplama dahil edilmedi</b><p>${x.reason}. Ek maliyet ${eMoney(a.cost)}.</p></div>`}
 <div class="ctpair"><div><span>Ölçü</span><b>Aksiyon</b><b>Kontrol</b></div>
 ${cells('Ön eğilim',v=>pct(v.trend,true))}${cells('Baz koli',v=>nf(v.bq,2))}${cells('Son koli',v=>nf(v.qty,2))}${cells('Koli farkı',(v,d)=>eQty(d.boxes))}
 ${cells('Baz ciro',v=>eMoney(v.br))}${cells('Son ciro',v=>eMoney(v.rev))}${cells('Ciro farkı',(v,d)=>eTL(d.sales,true))}
 ${cells('Baz marj',v=>'%'+nf(v.brate,2))}${cells('Son marj',v=>'%'+nf(v.rate,2))}${cells('Katkı farkı',(v,d)=>eTL(d.gross,true))}</div>
 ${b?eTriplet(x)+ctrlProfit(ctrlTotal([x])):''}
 <div class="actions">${a.original?`<button class="btn outline" onclick="eDetail(ctrlSelected.a.original)">Aksiyon kaydı</button>`:''}<button class="text" onclick="ctrlHelp()">Yöntem</button></div>`,ctrlKinds[a.type],true);
 ctrlSelected=x
}
function ctrlBot(k,days){
 const t=ctrlTotal(ctrlPairs(k,days));
 return `<b>${nameOf(k)} · ${ctrlRange(days)}</b><p>${nf(t.count)} eşleşme · ${nf(t.unmatched)} hariç · ${ctrlLabels[ctrlState.source]}.</p>${t.count?eTriplet(t):'Uygun kontrol çifti yok.'}<small>Kontrole göre tahmin · Tüm aksiyonlar</small><button class="text" onclick="ctrlDefaults();${navstr(k,days,'kontrol')}">Kontrol grubunu aç</button>`
}
function ctrlHelp(){
 show('Kontrol gruplu etki',`<p>Bir noktadaki satış değişiminin ne kadarı, aksiyon almayan benzer bir noktada da görüldü? Önce iki noktanın kendi baz dönemlerine göre değişimi hesaplanır.</p>
 <div class="formula"><b>İlave koli ve ciro</b><br>(Aksiyon sonrası − aksiyon bazı) − (kontrol sonrası − kontrol bazı)<hr>
 <b>Net katkı</b><br>Aksiyonun brüt katkı değişimi − kontrolün brüt katkı değişimi − aksiyonun ek maliyeti</div>
 <p>Brüt katkı her dönem için net ciro × o dönemin marjıdır. Örneğin satışınız 6, kontrol noktasının satışı 2 koli artarsa tahmini ilave satış 4 kolidir. Negatif ve sıfır sonuçlar korunur.</p>
 <h3>Benzer nokta seçimi</h3>
 <p>Aynı ekip, işlem günü, kanal ve kampanya koşulu aranır. Baz koli ve ciro farkları ayrı ayrı aksiyon noktasının bazına göre en çok %${ctrlState.limit} olabilir. Önceki satış eğilimleri arasındaki fark 20 puanı aşamaz. Baz farkı iki oranın büyüğüdür.</p>
 <p>Aksiyonlar sabit belge sırasıyla işlenir. Koli, ciro ve eğilim farkları toplamı en küçük uygun kontrol seçilir. Eşleşme son satışa veya kâra bakmadan yapılır. Aynı kontrol aynı gün bir kez kullanılır. Dönem, rol ve aksiyon filtreleri mevcut çiftleri süzer.</p>
 <h3>Ölçüm kapsamı</h3>
 <p>Her çift aksiyonu uygulayan temsilciye yazılır. Etki hesapları yalnızca eşleşen, onaylı kayıtları toplar. Eşleşmeyenler ayrıca listelenir. Çift adedi işlem sayısıdır. Farklı günlerde aynı nokta bulunabilir. Temsilci ekranında diğer temsilcinin kontrol noktası adı gizlenir.</p>
 <p>Demoda dört benzer ziyaretin ortalaması bazdır. İlk iki ve son iki ziyaret arasındaki koli değişimi ön eğilimdir. Kontroller 28 günlük pencerede aksiyon veya açık görev almamış noktalardan seçilir. Geçmiş örnekler ve eşleşme özellikleri kurgusaldır. Bugünkü kontroller tamamlanmış rota kayıtlarından gelir.</p>
 <p>CSV pilotunda önceki iki eşit dönemin koli değişimleri karşılaştırılır. Bu dosya demo verilerinden ayrı hesaplanır. Tüm tutarlar TL, hacim fiziksel kolidir. Kuruş yuvarlaması işlem düzeyindedir.</p>
 <h3>Nasıl yorumlanmalı?</h3>
 <p>Bu yöntem, aksiyon olmasaydı grupların benzer seyredeceğini varsayar. Özellikle düşük eşleşme oranında sonucu tüm ağa genellemeyin. Eşleşme sınırlarını sonuçları görmeden belirleyin. Tercihen aksiyon ve kontrol gruplarını pilot öncesinde rastgele atayın. Promosyon, stok ve takvim etkilerini kontrol edin.</p>
 <p>Bu hesap, eşleşen noktalarda uygulanan aksiyonların tahmini etkisini ölçer. DBH platformunun toplam etkisini sınamak için benzer ekiplerin bir bölümüne önerileri rastgele açın. Diğer ekipler mevcut işleyişini sürdürsün. Öneriyi uygulamayanlar dahil tüm ekipleri ilk atandıkları grupta değerlendirin. Bu ayrı deney, uygulama ve lisans maliyetlerini de hesaba katmalıdır.</p>
 `,'DBH · Farkların farkı',true)
}
function ctrlImport(){
 show('Pilot verisi',`<p>Gerçek veriyi incelemek için eşit uzunlukta dönemler kullanın. Her noktayı tek satıra yazın. Son dönemde satış yoksa son koli ve son ciroya 0 girin.</p>
 <div class="ctimport">
 <button class="btn outline" onclick="ctrlDownload('DBH_Pilot_Ornegi.csv',ctrlExample)">${ic('down',17)} Örnek CSV</button>
 <button class="btn outline" onclick="ctrlDownload('DBH_Temsilci_Kodlari.csv',ctrlUnits())">${ic('down',17)} Temsilci kodları</button></div>
 <details><summary>CSV hazırlama kuralları ${ic('more')}</summary>
 <p>UTF-8, noktalı virgül, şablonla aynı 15 sütun. Tarih son dönemin bitiş günüdür. En fazla 28 günlük kesit yükleyin. Her noktaya benzersiz, anonim bir kod verin. Temsilci kodunu demo organizasyonundaki karşılığına eşleyin. Örneğin T00000, Ece Yılmaz’dır.</p>
 <p><b>A</b> aksiyon grubudur. Aksiyon alanına şu adlardan birini yazın. ${ctrlKinds.join(', ')}.</p>
 <p><b>K</b> kontrol grubudur. Aksiyon adını boş, ek maliyeti 0 bırakın. Tüm gözlem döneminde aksiyon almayan noktaları kullanın. Kampanya yoksa Yok yazın.</p>
 <p>Eski koli, bazdan önceki dönemin satışıdır. Baz ve son dönemin koli, net ciro ve katkı marjlarını girin. Eski koli, baz koli ve baz ciro pozitif olmalı. Marjı % işareti olmadan yüzde olarak, tutarları TL olarak yazın. Binlik ayırıcı kullanmayın.</p></details>
 <label>CSV dosyanızı seçin<input id="ctFile" type="file" accept=".csv,text/csv" onchange="ctrlReadFile(this)"></label>
 <div id="ctError" role="alert" class="bad"></div>
 <button class="btn primary full" onclick="ctrlUse(ctrlExample,'Örnek pilot')">7 noktalı örneği çalıştır</button>
 <small class="ctnote">Veri yalnızca bu sekmede işlenir. Yenileme veya sekmeyi kapatma pilotu temizler. Bu ekrandaki tüm roller demo amaçlıdır. Kişisel bilgi içeren bir dosya kullanmayın.</small>
 ${ctrlPilot?'<button class="text" onclick="ctrlDiscard()">Yüklü pilotu kaldır</button>':''}`,'Kontrol gruplu ölçüm',true)
}
function ctrlDiscard(){
 ctrlPilot=null;ctrlState.source='demo';ctrlDefaults();chats={};context={};render()
}
async function ctrlReadFile(el){
 const file=el.files?.[0];if(!file)return;
 try{
  const text=await file.text();
  if(el.isConnected)ctrlUse(text,'İçe aktarılan pilot')
 }catch{if(el.isConnected)$('#ctError').textContent='Dosya okunamadı. UTF-8 CSV dosyası seçin.'}
}
function ctrlUse(source,title){
 try{
  const trial=ctrlParse(source);
  ctrlPilot={...trial,title};ctrlState.source='pilot';ctrlDefaults();ctrlState.limit=25;
  chats={};context={};
  const included=trial.actions.some(x=>x.k.startsWith(p));
  nav(included?p:'',28,'kontrol');
  notice(nf(trial.actions.length)+' aksiyon ve '+nf(trial.controls.length)+' kontrol yüklendi.'+(included?'':' Grup ekranı açıldı.'))
 }catch(err){$('#ctError').textContent=err.message;$('#ctFile').value=''}
}

function ctrlLocate(k,day,id){
 const match=ctrlPairs(k,28,'demo').find(x=>x.a.date===ctrlNow-29+day&&x.a.id===id);
 if(match)ctrlPairInfo(match);else notice('Bu işlem için onaylı eşleşme yok.')
}
