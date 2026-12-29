'use strict';
const $=s=>document.querySelector(s);
const sym={
 book:'M12 6Q8 3 2 5v15q6-2 10 1 4-3 10-1V5q-6-2-10 1v15',
 grid:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
 list:'M8 5h13M8 12h13M8 19h13M3 5h.1M3 12h.1M3 19h.1',
 check:'M4 12l5 5L20 6',close:'M6 6l12 12M18 6L6 18',star:'M12 2l3 6.5 7 1-5 5 .9 7L12 18l-6 3.5 1-7-5-5 7-1Z',
 info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 11v5M12 7.5v.1',
 cal:'M3 7q0-2 2-2h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2zM7 3v4m10-4v4M3 10h18M7 14h.5m4 0h.5m4 0h.5M7 17h.5m4 0h.5',
 search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15.5 15.5 21 21',
 pin:'M20 10q0 5-8 12-8-7-8-12a8 8 0 1 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 task:'M8 5H5v16h14V5h-3M9 3h6v4H9zM8.5 14l2.5 2.5 5-5',
 graph:'M3 20V4M3 20h18M7 15l4-5 4 3 6-8', target:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 12h.01',
 bolt:'M14 2 4 14h7l-1 8 10-12h-7z',more:'M7 10l5 5 5-5',plus:'M12 5v14M5 12h14',down:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',clock:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',
 tune:'M3 7h5m4 0h9M3 17h10m4 0h4M8 5h4v4H8zM13 15h4v4h-4z',bars:'M5 20v-6M12 20V4M19 20V9',
 user:'M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21v-2q0-5 8-5t8 5v2'
};
const ic=(k,size=19)=>'<svg width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" aria-hidden="true"><path d="'+sym[k]+'"/></svg>';
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const logo='<svg viewBox="0 0 44 44" width="41" height="41"><circle cx="22" cy="22" r="22" fill="#e5081b"/><path fill="#fff" d="M19.4 6.5h5.2l.6 2h-.6c0 8 3.8 8.1 3.8 14.1 0 3.3-1.1 5.4-1.1 8 0 1.7.9 3.7.5 5.6-.4 1.7-11.2 1.7-11.6 0-.4-1.9.5-3.9.5-5.6 0-2.6-1.1-4.7-1.1-8 0-6 3.8-6.1 3.8-14.1h-.6z"/><path d="M6 25c13-11 21 7 32-5-12 18-19-1-32 5" fill="white"/><path d="M15.6 21c4-1 9 3 12.8 3.1v3c-5.1-.3-8.6-5-12.8-4.5" fill="#e5081b"/></svg>';
const picture=i=>'<span aria-hidden="true" class="pic" style="background-position:'+i%3*50+'% '+(i<3?0:100)+'%"></span>';
const nf=(x,d=0)=>Number.isFinite(x)?x.toLocaleString('tr-TR',{maximumFractionDigits:d,minimumFractionDigits:d}):'—';
const pct=(x,sign=false)=>Number.isFinite(x)?(x<0?'−':sign&&x>0?'+':'')+'%'+nf(Math.abs(x),1):'—';
const short=(x,d=1)=>{let n=Math.abs(x);return n>=1e9?nf(x/1e9,2)+' milyar':n>=1e6?nf(x/1e6,d)+' mn':n>=1e5?nf(x/1e3,d)+' bin':nf(x)};
const cash=x=>short(x)+' ₺',tone=(v,goal=0)=>v>=goal?'good':'bad';
let p='',r=5,n=28,tab='ozet',opps=[],metric='rev',layout=read('layout',0),data,rows,stops,sortBy='scope',filter='all',timeout;
const modal=$('dialog');
function notice(s){let t=$('#toast');(modal.open?modal:document.body).appendChild(t);t.textContent=s;t.className='show';clearTimeout(timeout);timeout=setTimeout(()=>t.className='',3000)}
function show(title,html,sub='',wide=false){
 if(modal.contains($('#toast')))document.body.appendChild($('#toast'));modal.className=wide?'wide':'';modal.innerHTML='<div class="modalhead flex"><div>'+(sub?'<div class="over">'+sub+'</div>':'')+'<h2>'+title+'</h2></div><button class="icon" aria-label="Kapat" onclick="modal.close()">'+ic('close',22)+'</button></div><div class="mbody">'+html+'</div>';if(!modal.open)modal.showModal();modal.scrollTop=0
}
modal.addEventListener('click',e=>{let a=modal.getBoundingClientRect();if(e.target===modal&&(e.clientX<a.left||e.clientX>a.right||e.clientY<a.top||e.clientY>a.bottom))modal.close()});
function nav(q,days,sect='ozet'){modal.close();let next='panel/'+q+'/'+(days||(level(q)<2?1:28))+'/'+sect;if(location.hash==='#'+next)render(true);else location.hash=next}
function home(){modal.close();location.hash='roller'}
const navstr=(q,d,t)=>"nav('"+q+"',"+(d||0)+",'"+(t||'ozet')+"')";
function fave(i){star=star===i?-1:i;save('star',star);landing();notice(star<0?'Favori kaldırıldı':roles[i]+' ilk sıraya alındı')}
function about(){
 show('Demo hakkında',`<p>CCI’nin 12 ülkesini örnek alan bu demo, 29 Aralık 2026 tarihli temsili satış verileriyle çalışır. Kişiler, rotalar, organizasyon ve hedefler kurgusaldır.</p>
 <h3>Bir satışın izini sürün</h3><p>CEO ekranında ülkelerden Türkiye’yi seçin. Akdeniz, Antalya ve Muratpaşa üzerinden Ece Yılmaz’ın rotasına inin. Güneş Market ziyaretini kaydedip üst düzeylerdeki değişimi izleyin.</p>
 <h3>Kontrol gruplu etki</h3><p>Etki sekmesinde aksiyon alan noktalarla benzer kontrol noktalarını karşılaştırın. Pilot verisi menüsünde örnek veri ve şirketinizin pilot CSV dosyasını yükleme seçeneği bulunur.</p><button class="text" onclick="ctrlHelp()">Eşleşme ve hesaplama</button><h3>Ham aksiyon farkı</h3><p>Akıllı sipariş kaydında uygulanan aksiyonu ve ek maliyeti belirtin. Şef kontrolünden sonra sonucun altı düzeye yansımasını Aksiyon etkisi ekranından izleyin.</p><button class="text" onclick="eHelp()">Etki hesabını incele</button><h3>Hesaplama kapsamı</h3><p>Net satış, geçerli saha siparişlerinin indirim sonrası vergi hariç değeridir. Örnek modelde sipariş ve satış aynı anda gerçekleşir. Hacim litre, tutarlar sabit kurla TL karşılığıdır. Karşılaştırma, 28 gün önceki eş günlerle yapılır. Son gün kısmi, hedef tam gündür.</p>
 <p>Görevler ve ziyaretler bu tarayıcıda saklanır. Sistem dışına talep veya sipariş iletilmez. Rol seçimi erişim yetkisi sağlamaz.</p>
 <h3>DBH Sales Intelligence Platform · V2.2</h3><p>Harita altlığı Natural Earth ve QGIS verilerinden genelleştirildi. Noktalar, sokaklar, ekip hareketleri ve stoklar simülasyondur. Konum takibi yapılmaz. Tahmin ve risk modellerinin sonuçları ticari kullanım öncesinde gerçek verilerle doğrulanmalıdır.</p><p>Asistan Türkçe örnek sorulardan öğrenen yerel bir sınıflandırıcı kullanır. Yanıtları seçilen kapsamın KPI hesaplarından derler. Harici bir dil modeline veri gönderilmez.</p><h3>Dayanaklar</h3><p>DBH FMCG saha satış ve dağıtım performansı, 2. sürüm, s. 3–26. <a href="https://www.cci.com.tr/sss" target="_blank" rel="noopener">CCI ülkeleri ve markaları</a> · <a href="https://trailhead.salesforce.com/content/learn/modules/retail-execution-in-consumer-goods-cloud/plan-and-manage-store-visits" target="_blank" rel="noopener">Salesforce mağaza ziyareti örneği</a>.</p>
 <button class="btn outline" onclick="resetAsk()">Demo kayıtlarını sıfırla</button>`,'SAHA360 · V2.2')
}
function resetAsk(){show('Demo kayıtları silinsin mi?','<p>Bu tarayıcıda eklediğiniz ziyaretler, görevler ve asistan konuşmaları silinecek.</p><div class="actions"><button class="btn outline" onclick="modal.close()">Vazgeç</button><button class="btn primary" onclick="resetAll()">Sıfırla</button></div>')}
function resetAll(){ctrlPilot=null;ctrlState.source="demo";ctrlClear();ctrlDefaults();eReset();visits={};tasks=[];chats={};context={};save('visits',visits);save('tasks',tasks);cache.clear();invalidate();modal.close();render();notice('Demo sıfırlandı')}
const groups=['Saha satışı','Dağılım','Raf ve stok','Müşteri','Portföy','Rota','Teslimat','Distribütör','Kârlılık','Tahmin','Karar modelleri','Siparişler','Mağaza','Promosyon','Perakende','Finans'];
const normalize=s=>String(s).toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('ı','i');
function dictionary(){
 show('KPI Sözlüğü',`<div class="search">${ic('search')}<input type="search" id="term" placeholder="Ad, kod veya KPI numarası ara" aria-label="KPI ara" oninput="findKPIs()"></div><select aria-label="KPI kategorisi" id="group" onchange="findKPIs()"><option value="">Tüm kategoriler</option>${groups.map((g,i)=>'<option value="'+(i<11?i+5:i+10)+'">'+g+'</option>').join('')}</select><div id="results"></div>`,'DBH  /  84 GÖSTERGE',true);findKPIs()
}
function findKPIs(){
 let term=normalize($('#term').value.trim()),g=$('#group').value;
 let items=KPI.map((k,i)=>[k,i]).slice(1).filter(([k,i])=>(!g||k[4]==g)&&normalize(k[0]+' '+k[1]+' '+String(i).padStart(2,'0')).includes(term));
 $('#results').innerHTML='<p class="muted">'+items.length+' gösterge</p>'+items.map(([k,i])=>`<details ontoggle="calcOpen(this,${i})" ${items.length===1?'open':''}><summary><span class="num">${String(i).padStart(2,'0')}</span>${k[0]}${ic('more')}</summary><div class="formula">${k[2]}</div><p>${k[3]}</p><p class="muted">${k[1]} · s. ${k[4]}</p></details>`).join('')+(items.length?'':'<p>Başka bir ad veya kategori deneyin.</p>')
}

const specifics=['Rota','Ekip','Ekipler','Alanlar','Bölgeler','Ülkeler'];
const headings=['Günlük rotam','Satış ekibi','Saha ekipleri','Satış alanları','Bölgeler','Ülkeler'];
const periods={1:'Bugün',7:'7 gün',28:'28 gün'};
window.addEventListener('storage',e=>{if(e.key==='cci4visits'||e.key==='cci4tasks'){visits=read('visits',{});tasks=read('tasks',[]);cache.clear();invalidate();ctrlClear();if(!modal.open)render()}})
window.addEventListener('hashchange',()=>render(true));
const mininote=()=>'<div class="muted footnote">Değişimler 28 gün önceki eş günlere göre hesaplanır. Hedefler tam günü kapsar. Tutarlar sabit kurla TL karşılığıdır.</div>';
const keys=[['sales','rc','sr','aov'],['sales','sr','lpo','rc'],['sales','osa','cool','sr'],['sales','vol','otif','margin'],['sales','vol','margin','sr'],['sales','vol','margin','goal']];
function indicators(d){
 let {a,b}=d;
 const item=(name,val,note,color,id,formula,calc,idea)=>({name,val,note,color,id,formula,calc,idea});
 return {
 sales:item('Net satış',cash(a.rev),pct(d.rev,true)+' değişim',tone(d.rev),0,'Geçerli siparişlerin net tutarları toplamı',nf(a.rev)+' ₺ · Baz '+nf(b.rev)+' ₺','Hedef '+nf(a.goal)+' ₺. '+(a.rev>=a.goal?'Hedef aşıldı.':'Kalan satış '+nf(a.goal-a.rev)+' ₺.')),
 goal:item('Hedef gerçekleşme',pct(d.goal),'Hedef '+cash(a.goal),tone(d.goal,100),0,'100 × net satış / tam dönem hedefi',nf(a.rev)+' / '+nf(a.goal)+' ₺','Her ülkenin hedefi kendi alt birimlerinin toplamıdır.'),
 vol:item('Hacim değişimi',pct(d.vol,true),short(a.vol)+' litre',tone(d.vol),0,'100 × (güncel litre / baz litre − 1)',nf(a.vol,2)+' L / '+nf(b.vol,2)+' L','Fiyat ve ambalaj karmasının etkisini anlamak için litre başına net geliri inceleyin.'),
 rc:item('Rota uyumu',pct(d.rc),nf(a.calls)+' / '+nf(a.plan)+' ziyaret',tone(d.rc,90),27,'',nf(a.calls)+' / '+nf(a.plan),'Tamamlanmamış '+nf(a.plan-a.calls)+' ziyaret var.'),
 sr:item('Sipariş dönüşümü',pct(d.sr),nf(a.ord)+' siparişli ziyaret',tone(d.sr,80),2,'',nf(a.ord)+' / '+nf(a.calls),'Demo hedefi %80. Önce sipariş alınamayan ziyaretlerin nedenlerine bakın.'),
 aov:item('Ort. sipariş',cash(d.aov),nf(a.ord)+' sipariş',tone(d.aov-b.rev/b.ord),60,'',nf(a.rev)+' ₺ / '+nf(a.ord),'Her başarılı ziyarette bir geçerli sipariş bulunur.'),
 lpo:item('Sipariş başına SKU',nf(d.lpo,2),nf(a.lines)+' ürün satırı',tone(d.lpo,4),3,'',nf(a.lines)+' / '+nf(a.ord),'SKU, her farklı ürün ve ambalaj bileşimidir.'),
 osa:item('Rafta bulunurluk',pct(d.osa),nf(a.expect-a.shelf)+' eksik gözlem',tone(d.osa,95),11,'',nf(a.shelf)+' / '+nf(a.expect),'Her satış ziyaretinde altı listeli ürün kontrol edilir.'),
 cool:item('Soğutucu uyumu',pct(d.cool),nf(a.faces)+' dolu ön yüz',tone(d.cool,95),68,'',nf(a.cold)+' / '+nf(a.faces),'Her noktada 10 dolu ön yüz denetlenir.'),
 otif:item('Tam ve zamanında',pct(d.otif),nf(a.due-a.full)+' aksayan teslimat',tone(d.otif,95),33,'',nf(a.full)+' / '+nf(a.due),'Teslim süresi dolan siparişler, bugünkü yeni siparişlerden ayrı izlenir.'),
 margin:item('Katkı marjı',pct(d.margin),cash(a.profit)+' katkı',tone(d.margin,22),44,'100 × toplam katkı kârı / net satış',nf(a.profit)+' / '+nf(a.rev)+' ₺','Model, net gelirden ürün, hizmet ve doğrudan ticari maliyetlerin düşülmesiyle elde edilen temsili katkıyı kullanır.'),
 value:item('Ziyaret başına satış',cash(a.rev/a.calls),nf(a.calls)+' satış ziyareti',tone(a.rev/a.calls-b.rev/b.calls),61,'',nf(a.rev)+' ₺ / '+nf(a.calls),'Sipariş alınamayan ziyaretler paydaya dahildir.'),
 accept:item('Öneri kabulü',pct(ratio(a.accepted,a.offer)),nf(a.offer)+' öneri',tone(ratio(a.accepted,a.offer),55),63,'',nf(a.accepted)+' / '+nf(a.offer),'Kontrol edilen her noktada bir ürün önerilir.')
 }
}
function cards(list){
 const all=indicators(data);
 return '<div class="metrics">'+list.map(k=>{let m=all[k];return `<button class="panel metric" onclick="explain('${k}')"><span class="flex">${m.name}${ic('info',16)}</span><b>${m.val}</b><small class="${k==='sales'?m.color:''}">${m.note}</small></button>`}).join('')+'</div>'
}
function explain(k,i=-1){
 let m=indicators(i<0?data:picks()[i].x)[k],ref=KPI[m.id];
 show(m.name,`<div class="big">${m.val}</div><div class="formula">${m.formula||ref[2]}<hr>${m.calc}</div><p>${m.idea}</p>${ref?'<h3>'+ref[0]+'</h3><p>'+ref[2]+'</p><p class="muted">'+ref[3]+'</p>':''}<button class="btn outline" onclick="dictionary()">${ic('book')} KPI Sözlüğü</button>`,m.id?'DBH · KPI '+m.id:'SATIŞ ANALİZİ')
}
const choice=(id,label,options,handler)=>`<select id="${id}" aria-label="${label}" onchange="${handler}">${options.map(([key,name])=>'<option value="'+key+'">'+name+'</option>').join('')}</select>`;
function chart(){
 let {a,b,seq,old}=data;$('#metric').value=metric;
 let money=metric==='rev',value=x=>money?cash(x):short(x)+(metric==='vol'?' L':'');
 let gap=a.goal-a.rev;
 if(n===1){
 let v=a[metric],base=b[metric],budget=money?a.goal:metric==='ord'?a.plan*.8:Math.round(a.goal/(b.rev/b.vol));
 $('#chart').innerHTML=`<div class="big">${pct(ratio(v,budget))}</div><div class="flex"><b>${value(v)}</b><small>${money?'Hedef':'Referans'} ${value(budget)}</small></div><div class="meter"><i style="width:${Math.min(ratio(v,budget),100)}%"></i></div>
 <div class="flex"><small>28 gün önce</small><b>${value(base)}</b></div><div class="meter old"><i style="width:${Math.min(ratio(base,budget),100)}%"></i></div>
 <div class="muted">${money?(gap>0?(a.plan>a.calls?'Hedef için kalan ziyaret başına '+cash(gap/(a.plan-a.calls))+' gerekli.':'Hedef açığı '+cash(gap)+'.'):'Günlük hedef '+cash(-gap)+' aşıldı.'):metric==='ord'?'Referans, planlanan ziyaretlerin %80’idir.':'Referans, satış hedefinin baz litre fiyatına bölümüdür.'}</div>`;return
 }
 let high=Math.max(...seq.concat(old).map(v=>v[metric]))*1.12;
 let X=i=>14+i*572/(n-1),Y=x=>153-139*x/high;
 const line=items=>items.map((v,i)=>(i?'L':'M')+X(i)+' '+Y(v[metric])).join(' ');
 $('#chart').innerHTML=`<div class="legend"><span>Bu dönem</span><span>Baz dönem</span><b class="${tone(data.a[metric]-data.b[metric])}">${pct(growth(a[metric],b[metric]),true)}</b></div>
 <div class="chartframe"><div class="scale"><span>${short(high)}</span><span>${short(high*2/3)}</span><span>${short(high/3)}</span><span>0</span></div><div class="graph"><svg viewBox="0 0 600 162" preserveAspectRatio="none" role="img" aria-label="Günlük ${$('#metric').selectedOptions[0].text} karşılaştırması"><defs><linearGradient id="fill" x2="0" y2="1"><stop stop-color="#e61930" stop-opacity=".17"/><stop offset="1" stop-color="#e61930" stop-opacity="0"/></linearGradient></defs>
 ${[14,60,106,153].map(y=>'<path d="M14 '+y+'H586" stroke="#e5e7eb" stroke-dasharray="4 4"/>').join('')}
 <path d="${line(seq)} L586 153H14Z" fill="url(#fill)"/><path d="${line(old)}" stroke="#97a3b5" stroke-width="2.5" stroke-dasharray="5 5" fill="none"/><path d="${line(seq)}" stroke="#e00d20" stroke-linecap="round" stroke-linejoin="round" stroke-width="3" fill="none"/>
 ${seq.map((v,i)=>`<circle cx="${X(i)}" cy="${Y(v[metric])}" r="4" stroke="white" stroke-width="1.5" fill="#e00d20"/>`).join('')}</svg><div class="touch">${seq.map((v,i)=>`<button aria-label="${30-n+i} Aralık, ${value(v[metric])}" onpointerenter="plotDay(${i})" onfocus="plotDay(${i})" onclick="plotDay(${i})"></button>`).join('')}</div></div>
 </div><div class="flex ticks">${arr(5,i=>'<span>'+Math.round(30-n+(n-1)*i/4)+' Ara</span>').join('')}</div><div class="muted" id="plotday"></div>`;plotDay(n-1)
}
function plotDay(i){const v=o=>nf(o[i][metric])+(metric==='rev'?' ₺':metric==='vol'?' L':' sipariş');$('#plotday').innerHTML='<b>'+(30-n+i)+' Ara</b> · '+v(data.seq)+' &nbsp; / &nbsp; Baz '+v(data.old)}
function picks(){
 if(!r)return [];
 const candidates=[
 ['sr',80,'Sipariş dönüşümü','Siparişsiz ziyaret nedenlerini incele ve ilk üç noktaya dönüş planla.'],
 ['osa',95,'Rafta bulunurluk','Eksik ürünleri depoda kontrol et. Gerekirse ikmal talebi aç.'],
 ['cool',95,'Soğutucu uyumu','İzinsiz ürün yüzlerini belirle ve soğutucu dizilimini tekrar denetle.'],
 ['otif',95,'Tam teslimat','Eksik veya geç teslimatları depo ve taşıma nedenlerine ayır.'],
 ['vol',0,'Hacim değişimi','Hacim düşüşünü sipariş sayısı ve sepet hacmine ayır. Öncelikli ekibi belirle.'],
 ['margin',22,'Katkı marjı','Ürün karmasını, iskonto ve dağıtım giderlerini birlikte incele.'],
 ['rc',90,'Rota uyumu','Kalan yüksek öncelikli ziyaretlerin saatlerini yeniden planla.']
 ];
 return [[],[0,6,1],[1,2,0],[3,4,0],[4,5,3],[4,5,0]][r].map(j=>{
 let [k,g,label,action]=candidates[j];
 let sorted=[...rows].sort((x,y)=>k==='vol'?(x.a.vol-x.b.vol)-(y.a.vol-y.b.vol):x[k]-y[k]),x=sorted[0];
 return {x,k,g,label,action,status:x[k]<g}
 })
}
function priorities(){
 if(!r){
 let v=stops.find(v=>!v.checked);
 return v?`<h2>${outlet(p,v.i)}</h2><p>${product(v.sku)} · <b>${Math.max(0,v.need-v.stock)} koli</b> öneri</p><div class="muted">Son sipariş ${v.age} gün önce. Olağan aralık ${v.cycle} gün. ${v.stock?'Stoku doğrulayın.':'Raf ve depo stokunu kontrol edin.'}</div><button class="btn primary" onclick="visit(${v.i})">Ziyareti aç</button>`:'<p>Planlanan ziyaretlerin tamamı kaydedildi.</p><button class="btn outline" onclick="nav(p,1,\'detay\')">Rotayı incele</button>'
 }
 return picks().map(({x,k,g,label,status},i)=>`<button class="pick" onclick="decision(${i})"><span><b>${nameOf(x.p)}</b><small>${label}</small></span><span class="badge ${status?'bad':'good'}">${pct(x[k],k==='vol')}</span></button>`).join('')
}
function decision(i){
 const {x,k,g,label,action,status}=picks()[i];
 let gap=x.a.vol-x.b.vol;
 show(nameOf(x.p)+' · '+label,`<div class="big ${status?'bad':'good'}">${pct(x[k],k==='vol')}</div><p>${k==='vol'?'Baz döneme göre fark '+nf(gap)+' litre. Net satış değişimi '+pct(x.rev,true)+'.':'Demo hedefi %'+g+'. Hedeften fark '+nf(x[k]-g,1)+' puan.'}</p>
 <h3>${status?'Önerilen müdahale':'İzleme'}</h3><p>${status?action:'Bu ölçütte eşik karşılandı. '+(k==='vol'?'En düşük mutlak hacim farkı burada.':'Bu birim en düşük orana sahip.')}</p>
 <div class="actions"><button class="btn primary" onclick="newTask(${i})">Görev oluştur</button><button class="btn outline" onclick="${navstr(x.p,n)}">Alt birimi aç</button><button class="btn ghost" onclick="explain('${k}',${i})">Hesaplama</button></div>`,roles[r-1])
}

const cols=[[],['rc','sr','lpo'],['osa','cool','sr'],['vol','otif','margin'],['vol','sr','margin'],['vol','margin','otif']];
const titles={scope:'Birim',rev:'Net satış',goal:'Hedefe oran',rc:'Rota',sr:'Dönüşüm',osa:'Raf',cool:'Soğutucu',vol:'Hacim farkı',margin:'Katkı %',otif:'Tam teslimat',lpo:'SKU / Sip.'};
const limits={goal:100,rc:90,sr:80,osa:95,cool:95,vol:0,margin:22,otif:95,lpo:4};
function listing(brief=false){
 let title=r?headings[r]:(brief?'Bugünkü rota':'Bugünkü ziyaretler');
 return `<section class="panel listing"><div class="flex"><h3>${title}</h3>${brief?`<button class="text" onclick="${navstr(p,n,'detay')}">Listeyi aç (${r?rows.length:15})</button>`:r?`<button class="btn outline" onclick="exportCSV()">${ic('down',16)} CSV indir</button>`:`<button class="btn outline" onclick="newTask()">${ic('plus',17)} Görev</button>`}</div>
 ${!brief?`<div class="controls">${r?choice('sort','Sıralama',[['scope','Varsayılan sıra'],['rev','En yüksek satış'],['goal','Hedeften en uzak'],...cols[r].map(k=>[k,'En düşük · '+titles[k]])],'sortBy=this.value;refreshRows()'):choice('filter','Ziyaret durumu',[['all','Tüm noktalar'],['open','Bekleyen'],['ok','Siparişli'],['no','Siparişsiz']],'filter=this.value;refreshRows()')}<span class="muted">${r?'Bir satır seçerek '+roles[r-1]+' ekranını açın.':'29 Aralık · Kayıtlar günlük rotaya aittir.'}</span></div>`:''}
 <div id="rows">${tableRows(brief)}</div></section>`
}
function refreshRows(){$('#rows').innerHTML=tableRows(false)}
function sortedRows(){
 let a=rows.slice();if(sortBy==='rev')a.sort((a,b)=>b.a.rev-a.a.rev);else if(sortBy!=='scope')a.sort((a,b)=>a[sortBy]-b[sortBy]);return a
}
function tableRows(brief){
 if(!r){
 let subset=brief?stops.filter(x=>!x.checked).concat(stops.filter(x=>x.checked)).slice(0,4):stops.filter(v=>filter==='all'||(filter==='open'?!v.checked:filter==='ok'?v.lines:v.checked&&!v.lines));
 return subset.map(v=>`<button class="stop" onclick="visit(${v.i})"><span class="counter">${String(v.i+1).padStart(2,'0')}</span><span><b>${outlet(p,v.i)}</b><small>${v.checked?v.lines?v.lines+' SKU · '+nf(v.liters,1)+' L':reasons[v.why]:product(v.sku)+' · '+focusQty(p,v)+' koli öneri'}</small></span><span class="badge ${v.checked?v.lines?'good':'bad':'waiting'}">${v.checked?v.lines?cash(v.revenue):'Siparişsiz':'Bekliyor'}</span></button>`).join('')||'<p class="empty">Bu durumda ziyaret yok.</p>'
 }
 let fields=cols[r];
 let ordered=sortedRows().slice(0,brief?5:undefined);
 return `<div class="line thead"><span>${['','Temsilci','Ekip','Alan','Bölge','Ülke'][r]}</span><span>Net satış</span><span>Hedefe oran</span>${fields.map(k=>'<span>'+titles[k]+'</span>').join('')}</div>`+ordered.map(x=>`<button class="line" onclick="${navstr(x.p,n)}"><b>${nameOf(x.p)}</b><span>${cash(x.a.rev)}</span><span class="${tone(x.goal,100)}"><small>Hedef</small>${pct(x.goal)}</span>${fields.map(k=>`<span class="${tone(x[k],limits[k])}"><small>${titles[k]}</small>${k==='lpo'?nf(x[k],2):pct(x[k],k==='vol')}</span>`).join('')}</button>`).join('')
}
function exportCSV(){
 let fields=['goal',...cols[r]],csv=[['Kapsam','Dönem','Birim','Net satış (TL)','Hedef (TL)','Hacim (L)','Katkı (TL)',...fields.map(k=>titles[k])],...sortedRows().map(x=>[nameOf(p),(30-n)+'–29 Aralık 2026',nameOf(x.p),x.a.rev,x.a.goal,x.a.vol.toFixed(2).replace('.',','),x.a.profit,...fields.map(k=>x[k].toFixed(2).replace('.',','))])].map(row=>row.join(';')).join('\r\n');
 let a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8;'}));a.download='Saha360_'+nameOf(p)+'_'+n+'gun.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
function analysis(){
 let {a,b}=data;
 const factors=v=>[v.ord,v.lines/v.ord,v.vol/v.lines,v.rev/v.vol],base=factors(b),now=factors(a);
 const steps=base.map((v,i)=>{let next=base.map((w,j)=>j<i?now[j]:w);return next.reduce((a,b)=>a*b,1)*(now[i]/v-1)});
 const max=Math.max(1,...steps.map(Math.abs));
 let no=a.calls-a.ord;
 const reasonsBox=`<section class="panel padded"><h3>Siparişsiz ziyaretler</h3><p>${nf(a.calls)} ziyaretin ${nf(no)} tanesinde sipariş alınamadı.</p>${reasons.map((reason,i)=>{let v=a['rr'+i],share=no?ratio(v,no):0;return `<div class="flex reason"><span>${reason}</span><b>${nf(v)} · ${pct(share)}</b></div><div class="meter"><i style="width:${share}%"></i></div>`}).join('')}<small>KPI 62 · Her ziyarette tek ana neden seçilir.</small></section>`;
 const bridge=`<section class="panel padded"><h3>Ciro değişiminin kaynakları</h3><p>Baz ${cash(b.rev)} · Güncel ${cash(a.rev)}</p>${steps.map((v,i)=>`<div class="flex reason"><span>${['Sipariş sayısı','Sipariş başına SKU','SKU başına litre','Fiyat ve ürün karması'][i]}</span><b class="${tone(v)}">${v>0?'+':''}${cash(v)}</b></div><div class="meter splitbar"><i class="${tone(v)}" style="width:${Math.abs(v)*50/max}%"></i></div>`).join('')}<div class="flex reason"><b>Net fark</b><b>${cash(a.rev-b.rev)}</b></div><p class="muted">Bileşenler sırayla değiştirilir. Müşteri sayısı ve sıklık, sipariş sayısında birleşir. Fiyat ve karma etkisi litre başına gelirle ölçülür.</p></section>`;
 return cards(r<2?['value','accept','osa','cool']:['lpo','aov','value','accept'])+`<div class="split">${r>1?bridge:reasonsBox}
 <section class="panel padded sim"><h3>${ic('tune')} Satış senaryosu</h3><label>Ek dönüşüm <b id="liftText"></b><input id="lift" type="range" min="0" max="${Math.min(20,Math.floor((100-data.sr)*10)/10)}" step="0.1" value="3" oninput="recalc()"></label>
 <label>Sipariş tutarı değişimi <b id="basketText"></b><input type="range" id="cart" min="-15" max="20" value="4" oninput="recalc()"></label>
 <label>Ek maliyet (₺)<input type="number" min="0" step="1" id="cost" value="${Math.round(a.rev*.003)}" oninput="recalc()"></label>
 <div id="projection"></div><small>Ziyaret sayısı ve katkı marjı sabit kabul edilir. Simülasyon kayıtları değiştirmez.</small></section>
 ${r>1?reasonsBox:bridge}
 <section class="panel padded"><h3>Uygulama kalitesi</h3>${['osa','cool','otif','sr','rc','accept'].map(k=>`<button class="pick" onclick="explain('${k}')"><span>${indicators(data)[k].name}</span><b>${indicators(data)[k].val}</b></button>`).join('')}</section></div>`+mininote()
}
function recalc(){
 let {a,sr,aov}=data,lift=+$('#lift').value,change=+$('#cart').value,c=+$('#cost').value;
 $('#liftText').textContent='+'+nf(lift,1)+' puan';$('#basketText').textContent=pct(change,true);
 let proj=a.calls*Math.min((sr+lift)/100,1)*aov*(1+change/100),profit=(proj-a.rev)*data.margin/100-c;
 $('#projection').innerHTML=c<0?'Maliyet sıfır veya pozitif olmalı.':`<div class="formula">Beklenen satış <b>${cash(proj)}</b><br>Net ek katkı <b class="${tone(profit)}">${cash(profit)}</b></div><p class="muted">KPI 57 · Ek satış × katkı marjı − ek maliyet</p>`
}

const related=()=>tasks.filter(t=>t.owner.startsWith(p)||t.from===p);
const states=['Açık','Kontrol bekliyor','Doğrulandı'];
function taskView(){
 let items=related().sort((a,b)=>a.state-b.state);
 return `<section class="panel padded tasks"><div class="flex"><h3>Görev takibi</h3><button class="btn primary" onclick="newTask()">${ic('plus',16)} Yeni görev</button></div>
 <p class="muted">Bu birime ve alt ekiplerine atanan görevler · Tüm tarihler</p><button class="text" onclick="${navstr(p,n,'etki')}">Aksiyon sonuçlarını aç ›</button>
 ${items.map(t=>`<article><div class="flex"><span class="badge ${['waiting','','good'][t.state]}">${states[t.state]}</span><small>Son gün ${esc(t.date)}</small></div><h3>${esc(t.text)}</h3><p>${parents(t.owner).map(nameOf).join(' / ')}${t.place?' · '+esc(t.place):''}</p>
 ${t.evidence?'<p><b>Sonuç</b> · '+esc(t.evidence)+'</p>':''}${t.proof?'<p><b>Kontrol</b> · '+esc(t.proof)+'</p>':''}
 ${eTaskLine(t)}<div class="actions">${eTaskButton(t)}${t.state<2?`<button class="btn outline" onclick="finish(${t.id})">${t.result?(t.state?(p===t.owner?'Şef kontrolüne geç':'Kontrol et'):'Düzelt'):t.state?'Kontrol et':'Sonuç gir'}</button>`:''}<button class="btn ghost" onclick="${navstr(t.owner,n)}">Sorumlu ekranı</button>${!r&&t.stop>=0?`<button class="btn outline" onclick="visit(${t.stop})">Noktayı aç</button>`:""}</div></article>`).join('')||'<div class="empty"><h3>Açık görev yok</h3><p>Önceliklerden birini seçin veya yeni bir görev oluşturun.</p></div>'}</section>`
}
function newTask(i=-1,j=-1){
 let q=i>=0?picks()[i]:null,person=q?.x.p??p;
 let place=j>=0?outlet(p,j):'';
 show('Görev oluştur',`<form onsubmit="assign(event,${j})">
 <label>Sorumlu<select name="owner">${[p,...children(p)].map(k=>`<option value="${k}" ${person===k?'selected':''}>${nameOf(k)} · ${roles[level(k)]}</option>`).join('')}</select></label>
 ${eTaskType(q?q.action:place?'raf':'')}<label>Son gün<input type="date" name="date" value="2026-12-30" min="2026-12-29" required></label>
 <label>Görev ve başarı ölçütü<textarea name="actionText" maxlength="400" required rows="4" placeholder="Yapılacak işlemi ve kontrol ölçütünü yazın.">${q?q.label+' · '+pct(q.x[q.k])+' / Hedef %'+q.g+'. '+q.action:place?product(stops[j].sku)+' için raf ve depo sayımını doğrula.':''}</textarea></label>
 <button class="btn primary full">Görevi kaydet</button></form>`,place||nameOf(p))
}
function assign(e,j){
 e.preventDefault();let f=e.target,text=f.actionText.value.trim();if(!text)return notice('Görev açıklaması gerekli.');
 if(j>=0&&eOpen(f.owner.value,j))return notice('Bu noktada açık bir görev var.');
 tasks.unshift({id:Date.now(),from:p,...eTaskFields(f,f.owner.value,j,text),owner:f.owner.value,stop:j,place:j>=0?outlet(f.owner.value,j):'',date:f.date.value.split('-').reverse().join('.'),text,state:0});
 save('tasks',tasks);modal.close();if(tab==='gorev')render();else nav(p,n,'gorev');notice('Görev demo listesine eklendi.')
}
function finish(id){
 let t=tasks.find(x=>x.id===id);if(t.result)return eReview(id);show(t.state?'Görev kontrolü':'Sonucu kaydet',`<p>${esc(t.text)}</p><form onsubmit="finalize(event,${id})"><label>${t.state?'Yeniden kontrol bulgusu':'Saha sonucu · Yalnızca not, satış etkisine dahil edilmez'}<textarea rows="3" maxlength="300" name="note" required></textarea></label><div class="actions"><button class="btn primary">${t.state?'Doğrula ve kapat':'Kontrole gönder'}</button>${t.state?'<button class="btn outline" value="return">Yeniden aç</button>':''}</div></form>`,nameOf(t.owner))
}
function finalize(e,id){e.preventDefault();let t=tasks.find(x=>x.id===id),note=e.target.note.value.trim();if(t.result)return eReview(id);if(!note)return notice('Sonuç açıklaması gerekli.');if(t.state===0){t.evidence=note;t.proof='';t.state=1}else{t.proof=note;t.state=e.submitter?.value==='return'?0:2}save('tasks',tasks);render();notice('Görev güncellendi.')}

function offerBar(){
 if(!opps.length)return '';
 const list=opps.slice(0,10),gain=list.reduce((a,x)=>a+x.gain,0);
 return `<button class="panel opp" onclick="opportunityList()"><span class="target">${ic('target',24)}</span><span><strong>Bugünün satış fırsatları</strong><small>${list.length===1?'1 noktada':'İlk '+list.length+' noktada'} tahmini net ek katkı <b class="good">${cash(gain)}</b></small></span><span class="text">Fırsatları incele</span></button>`
}
function opportunityList(){
 show('Satış fırsatları',`<p>Bugünkü rotalarda henüz ziyaret edilmemiş ${nf(opps.length)} noktada beklenen ek katkı pozitif. ${opps.length>10?'En yüksek 10 fırsat gösteriliyor.':''}</p>
 <p class="muted">Raf ve depo kontrolüyle desteklenen sipariş önerisinin olağan ziyarete göre tahmini getirisi. Her nokta bir kez sayılır.</p>
 ${opps.slice(0,10).map(({k,v,gain},i)=>`<button class="pick" onclick="leadDetail(${i})"><span><b>${outlet(k,v.i)}</b><small>${nameOf(k[0])} · ${nameOf(k)} · ${product(v.sku)}</small></span><b class="good">${cash(gain)}</b></button>`).join('')}`,'KPI 57 · '+nameOf(p),true)
}
function leadDetail(i){
 let {v,k,gain,margin,uplift,cost,delta,pid}=opps[i],place=outlet(k,v.i);
 const exists=tasks.some(t=>t.owner===k&&t.place===place&&t.state<2);
 show(place,`<small>${parents(k).slice(1).map(nameOf).join(' / ')}</small><h3>${product(v.sku)} · ${v.need-v.stock} koli öneri</h3>
 <p>Beklenen ihtiyaç ${v.need} koli, stok ${v.stock} koli. Son sipariş ${v.age} gün önce. Olağan aralık ${v.cycle} gün.</p>
 <div class="formula">Öneri tutarı <b>${cash(v.value)}</b><br>Ek sipariş olasılığı <b>${nf(uplift*100)} puan</b><br>Beklenen ek satış <b>${cash(delta)}</b><hr>${nf(delta,2)} ₺ × ${pct(margin*100)} katkı − ${cost} ₺ maliyet<br><b class="good">Net ek katkı ${cash(gain)}</b></div>
 <details><summary>Varsayımlar ${ic('more')}</summary><p>KPI 17 · Gecikme endeksi ${nf(pid,2)}. Bu demo, endeks 1,20 altında 10, 1,20’den itibaren 18, 1,50’den itibaren 28, 2’den itibaren 35 puan ek sipariş olasılığı varsayar. Stok sıfırsa 5 puan eklenir.</p><p>Bu etki bir pilotla ölçülmedi. KPI 57 için olağan ziyarete ek kontrolün maliyeti 60 ₺ kabul edilir. Hesapta yuvarlanmamış marj kullanılır.</p></details>
 <div class="actions">${!r?`<button class="btn primary" onclick="visit(${v.i})">Ziyareti aç</button>`:exists?`<button class="btn primary" onclick="${navstr(k,1,'gorev')}">Görevleri aç</button>`:`<button class="btn primary" onclick="targetTask(${i})">Temsilciye görev ver</button>`}
 <button class="btn outline" onclick="opportunityList()">Listeye dön</button></div>`,'BUGÜN · KPI 17 / 57')
}
function targetTask(i){
 let {k,v}=opps[i];
 show('Görev oluştur',`<form onsubmit="assign(event,${v.i})">
 <label>Sorumlu<select name="owner"><option value="${k}">${nameOf(k)} · ${nameOf(k.slice(0,4))}</option></select></label>
 ${eTaskType('raf')}<label>Son gün<input name="date" type="date" min="2026-12-29" value="2026-12-29" required></label><label>Görev ve başarı ölçütü<textarea name="actionText" maxlength="400" required rows="4">${product(v.sku)} için raf ve depoyu kontrol et. ${v.need-v.stock} kolilik öneriyi stok durumuna göre güncelle. Alınan siparişi veya ret nedenini kaydet.</textarea></label><button class="btn primary full">Görevi kaydet</button></form>`,outlet(k,v.i))
}

