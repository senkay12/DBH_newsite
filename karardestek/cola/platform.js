'use strict';
Object.assign(sym,{
 impact:'M3 3v18h18M7 16l4-5 3 2 6-8m-6 0h6v6',
 spark:'M10 3c0 6-3 9-8 9 5 0 8 3 8 9 0-6 3-9 8-9-5 0-8-3-8-9ZM19 2v6m-3-3h6M19 17v5m-2.5-2.5h5',
 map:'M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3zM9 2v17m6-14v17',
 radar:'M22 12a10 10 0 1 1-10-10M18 12a6 6 0 1 1-6-6M12 12l8-8M10.5 12a1.5 1.5 0 1 0 3 0 1.5 1.5 0 1 0-3 0',
 truck:'M2 17V5h12v12H8m-6 0h2M14 8h4l4 5v4h-2m-6 0h2M8 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0M20 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
 cart:'M2 4h3l3 12h11l3-9H6M9 20h.5m8 0h.5',
 dots:'M5 12h.5m6.5 0h.5m6 0h.5'
});
const titles2=['Günlük satış planı','Ekip takibi','Mağaza uygulamaları','Dağıtım ve satış','Ülke performansı','Grup performansı'];
const scopeTitle=['Muratpaşa','Muratpaşa','Antalya','Akdeniz','Türkiye','12 ülke'];
const panels=['Rota ve akıllı sipariş','Ziyaret ve dönüşüm','Raf ve soğutucu','Dağıtım ve teslimat','Büyüme ve hedefler','Pazarlar ve kârlılık'];
const roleScope=['Ece Yılmaz','6 temsilci','4 saha ekibi','4 satış alanı','7 bölge','CCI Grubu'];
const appName='DBH Sales Intelligence Platform';
const tabs=()=>[['ozet','Genel bakış','grid'],['detay',specifics[r],r?'list':'cart'],['harita','Harita','map'],['risk','Risk radarı','radar'],['etki','Aksiyon etkisi','impact'],['tahmin','Ay sonu','target'],['analiz',r>1?'Büyüme analizi':'Verimlilik','graph'],['gorev','Görevler','task']];
let nextStop,collapsed=false;
const dbh='<svg width="37" height="37" viewBox="0 0 42 42" aria-hidden="true"><rect width="42" height="42" fill="#dc0921" rx="12"/><path fill="white" d="M8 26l6-5v10l-6 4zM18 18l6-5v15l-6 4zM28 10l6-5v19l-6 4z"/></svg>';
function frame(panel=false){
 document.body.className=panel?'dashboard':'start';
 $('header').innerHTML=`<div class="wrap flex"><button class="logo" onclick="home()" aria-label="DBH Sales Intelligence Platform · Rol seçimi">${dbh}<b>DBH</b><span>Sales Intelligence Platform</span></button>
 <div class="right flex">${panel?'<button class="btn ghost" onclick="home()">'+ic('grid',17)+' Roller</button>':''}<button class="btn ghost" aria-label="KPI Sözlüğü" title="KPI Sözlüğü" onclick="dictionary()">${ic('book',19)} <span>KPI<span class="desk"> Sözlüğü</span></span></button>
 <button class="btn botbtn" onclick="askBot()" aria-label="Satış Asistanı">${ic('spark',19)}<span><span class="desk">Satış </span>Asistanı</span><b>AI</b></button>
 <button class="icon help" onclick="about()" aria-label="Demo hakkında">${ic('info',21)}</button></div></div>`;
 $('footer').innerHTML='<span><b>DBH</b> Sales Intelligence Platform · v2.2</span><button onclick="about()">Demo verileri · Yöntem ve ayarlar '+ic('info',15)+'</button>'
}
function landing(){
 frame();document.title=appName+' · Saha360';
 $('main').innerHTML=`<section class="hero"><div class="over"><i></i>COCA-COLA İÇECEK</div><h1>Saha<span class="red">360</span><small>v2.2</small></h1><p>Saha izleme ve karar destek merkezi</p><div class="date">${ic('cal',17)} 29 Aralık 2026, Salı <button class="demotag" onclick="about()">Demo</button></div></section>
 ${ctrlState.source==='pilot'?'<div class="ctnotice">CSV pilotu açık. Seçilen rolün pilot sonuçları gösterilir. <button class="text" onclick="ctrlDiscard()">Pilotu kaldır</button></div>':''}
 <div class="picker flex"><h2>Rolünüzü seçin</h2>
 <div class="toggle">${['grid','list'].map((k,j)=>`<button class="icon ${j===layout?'on':''}" aria-pressed="${j===layout}" onclick="layout=${j};save('layout',layout);landing()" title="${j?'Liste':'Kart'} görünümü" aria-label="${j?'Liste':'Kart'} görünümü">${ic(k,18)}</button>`).join('')}</div></div>
 <section class="cards ${layout?'list':''}">${[0,1,2,3,4,5].sort((a,b)=>(b===star)-(a===star)).map(i=>`<article class="role"><button class="open" onclick="${ctrlState.source==='pilot'?navstr(def(i),28,'kontrol'):navstr(def(i))}">${picture(i)}<span><strong>${roles[i]}</strong><small>${panels[i]}</small></span><span class="unit">${ic(i===5?'map':'pin',15)} ${scopeTitle[i]} <span>· ${roleScope[i]}</span></span></button><button class="icon star ${star===i?'lit':''}" onclick="fave(${i})" aria-pressed="${star===i}" title="Bu rolü başa sabitle" aria-label="${roles[i]} favori">${ic('star',19)}</button></article>`).join('')}</section><button class="panel ctlift" onclick="${navstr('',28,'kontrol')}"><span>${ic('impact',23)}</span><span><b>Kontrol gruplu etki</b><small>Benzer noktalarda ilave koli, ciro ve net katkı</small></span><strong>Grup sonuçları</strong></button>`
}
function render(top=false){
 stopMap();if(modal.open)modal.close();
 let [page,key,d,t]=location.hash.slice(1).split('/');
 if(top)window.scrollTo(0,0);
 if(page!=='panel'||!key&&key!==''||!valid(key)||![1,7,28].includes(+d))return landing();
 p=key;r=level(p);n=+d;tab=t==='kontrol'||tabs().some(x=>x[0]===t)?t:'ozet';ctrlBusy++;
 if(top){sortBy='scope';metric='rev';filter='all';radarMode=pendingMode||'risk';pendingMode=null}
 data=summary(p,n);rows=children(p).map(q=>summary(q,n));stops=r?[]:route(p);
 if(tab==='ozet')opps=leads(p);
 frame(true);document.title=roles[r]+' · '+nameOf(p)+' · '+appName;
 const pending=related().filter(x=>x.state!==2).length;
 const periodAllowed=['ozet','analiz','detay','etki','kontrol'].includes(tab)&&!(tab==='detay'&&!r);
 $('main').innerHTML=`
 <nav aria-label="Organizasyon">${parents(p).map(q=>`<button onclick="${navstr(q,n,['harita','etki','kontrol'].includes(tab)?tab:'ozet')}">${nameOf(q)}</button>`).join('<span>/</span>')}</nav>
 <div class="identity flex"><div class="flex">${picture(r)}<div><h1>${roles[r]}</h1><div class="muted">${nameOf(p)} · ${titles2[r]}</div></div></div>
 <div class="when">${periodAllowed?'<div class="toggle">'+[1,7,28].map(i=>`<button class="${n===i?'on':''}" onclick="${navstr(p,i,tab)}">${tab==='kontrol'&&ctrlState.source==='pilot'&&i===1?'Son gün':periods[i]}</button>`).join('')+'</div>':''}<small>${tab==='kontrol'&&ctrlState.source==='pilot'?ctrlNice(ctrlKeyEnd())+' · CSV':(periodAllowed&&n>1?(30-n)+'–':'')+'29 Aralık 2026'} · <button class="demotag" onclick="about()">Demo</button></small></div></div>
 <div class="tabs">${tabs().map(([key,name,i])=>`<button class="${tab===key||tab==='kontrol'&&key==='etki'?'active':''}" onclick="${navstr(p,n,key==='etki'?'kontrol':key)}" >${ic(i,18)}<span>${name}</span>${key==='gorev'&&pending?'<em>'+pending+'</em>':''}</button>`).join('')}</div>
 ${ctrlState.source==='pilot'&&tab!=='kontrol'?`<div class="ctnotice">Bu ekranda demo verilerini görüyorsunuz. Pilotun ham ve düzeltilmiş sonuçları kontrol gruplu etki ekranındadır. <button class="text" onclick="${navstr(p,n,'kontrol')}">Pilota dön</button></div>`:''}
 <div id="view"></div>
 <div class="bottomnav">${[0,1,2,3,4,5].map(i=>{let [key,name,icon]=tabs()[i],more=i===5;return `<button class="${(!more&&(tab===key||tab==='kontrol'&&key==='etki'))||more&&['gorev','analiz','tahmin'].includes(tab)?'active':''}" onclick="${more?'moreMenu()':navstr(p,n,key==='etki'?'kontrol':key)}">${ic(more?'dots':icon,20)}${['Özet',specifics[r],'Harita','Risk','Etki','Diğer'][i]}${more&&pending?'<em>'+pending+'</em>':''}</button>`}).join('')}</div>`;
 $('#view').innerHTML=({ozet:overview,detay:()=>listing(),analiz:analysis,gorev:taskView,harita:mapScreen,risk:riskScreen,tahmin:forecastScreen,etki:eDashboard,kontrol:ctrlDashboard})[tab]();
 if($('#chart'))chart();if($('#projection'))recalc();if($('#geo'))setupMap(tab==='ozet');if(tab==='risk')riskList(0);if(tab==='tahmin'){
  if(pendingPlan){['cv','bs','extra'].forEach((id,i)=>$('#'+id).value=pendingPlan[i]);pendingPlan=null}
  project()
 }
 requestAnimationFrame(()=>{if($('nav'))$('nav').scrollLeft=9999});
 if(eReviewJump&&tab==='etki'){const id=eReviewJump;eReviewJump=null;eReview(id)}
 if(nextStop&&nextStop.q===p&&r===0){let i=nextStop.i;nextStop=null;visit(i)}
}
function moreMenu(){
 show('Diğer ekranlar',tabs().slice(5).map(([key,name,icon])=>`<button class="pick" onclick="${navstr(p,n,key)}"><b>${ic(icon)} ${name}</b>${key==='gorev'?related().filter(x=>x.state!==2).length+' açık':''}</button>`).join('')+'<button class="pick" onclick="customize()">Göstergelerimi seç</button><button class="pick" onclick="about()">Demo ve ayarlar</button><button class="pick" onclick="home()">Rol değiştir</button>',roles[r])
}
const selectKeys=()=>read('metrics'+r,keys[r]);
function customize(){
 let selected=selectKeys();const all=indicators(data);
 show('Göstergelerimi seç',`<form onsubmit="setMetrics(event)"><p>Dört gösterge seçin. Bu tercih ${roles[r]} rolü için saklanır.</p><div class="two customize">${Object.keys(all).map(key=>`<label><input type="checkbox" name="kpi" value="${key}" ${selected.includes(key)?'checked':''}> ${all[key].name}</label>`).join('')}</div><div class="actions"><button class="btn primary">Kaydet</button><button type="button" class="btn outline" onclick="save('metrics'+r,keys[r]);nav(p,n)">Varsayılana dön</button></div></form>`,roles[r])
}
function setMetrics(e){e.preventDefault();let values=new FormData(e.target).getAll('kpi');if(values.length!==4)return notice('Tam 4 gösterge seçin.');save('metrics'+r,values);nav(p,n)}
const sectionTitle=(title,action,cta)=>`<div class="flex sec"><h3>${title}</h3><button class="text" onclick="${action}">${cta}</button></div>`;
function overview(){
 const plot=`<section class="panel padded plot"><div class="flex"><h3>${n===1?'Günlük hedef':'Satış eğilimi'}</h3>${choice('metric','Grafik ölçüsü',[['rev','Net satış'],['vol','Hacim (L)'],['ord','Sipariş']],'metric=this.value;chart()')}</div><div id="chart"></div></section>`;
 const priority=`<section class="panel padded priorities"><h3>${ic('bolt',20)} Karar öncelikleri</h3>${priorities()}</section>`;
 return `<div class="flex subrow"><span>${['Sahada bugün','Ekibin satış ritmi','Uygulama göstergeleri','Bölge göstergeleri','Türkiye'===nameOf(p)?'Türkiye satışları':'Ülke satışları','Grup göstergeleri'][r]}</span><button class="text" onclick="customize()">${ic('tune',16)} Özelleştir</button></div>`+cards(selectKeys())+
 [repHome,chiefHome,areaHome,regionHome,countryHome,ceoHome][r]()+eSummary()+offerBar()+
 `<div class="split">${plot}${r?priority:forecastCard()}</div>`+listing(true)+mininote()
}
function forecastCard(){
 let f=forecast(p),b=scenario(f);
 return `<section class="panel padded closing">${sectionTitle('Ay sonu görünümü',navstr(p,n,'tahmin'),'Simüle et')}<div class="big">${cash(b.end)}</div><small>Baz tahmin · Hedef ${cash(f.target)}</small>
 <div class="meter"><i style="width:${Math.min(100,ratio(b.end,f.target))}%;background:${b.gap>0?'#e51a32':'#008264'}"></i></div><p class="${tone(-b.gap)}"><b>${cash(Math.abs(b.gap))} ${b.gap>0?'hedef açığı':'hedef üstü'}</b></p>
 <small>${nf(b.probability*10)} / 1.000 senaryoda hedef karşılandı.</small><button class="btn outline full" onclick="askBot('Ay sonunda hedefi tutturur muyuz?')">${ic('spark',17)} Asistana sor</button></section>`
}
function miniMap(title){return `<section class="panel padded mapcard">${sectionTitle(title,navstr(p,n,'harita'),'Haritayı aç')}${mapMarkup(true)}<small>${r>=4?'28 günlük hacim değişimi · Yeşil büyüme, turuncu ve kırmızı düşüş.':r?'Bugünkü rota uyumu · Konumlar simülasyondur.':'Bugün · Yeşil siparişli, kırmızı siparişsiz, turuncu bekleyen.'}</small></section>`}
function repHome(){
 let v=stops.find(v=>!v.checked),h='';
 if(v){
  const offer=advice(demand(p,v)),boxes=offer.map(x=>x.qty),pid=v.age/v.cycle;
  h=`<section class="panel padded nextvisit">${sectionTitle('Sıradaki ziyaret',navstr(p,1,'detay'),'Tüm rota')}
  <div class="flex"><h2>${outlet(p,v.i)}</h2><span class="badge ${pid>=1.5?'bad':'good'}">Durak ${v.i+1}/15</span></div>
  <p class="muted">Son alış ${v.age} gün önce · Normal aralık ${v.cycle} gün</p>
  <div class="flex basketfocus">${unitMark(v.sku)}<span><b>${product(v.sku)}</b><small>Stok ${v.stock} · Öneri ${boxes[v.sku]} koli</small></span><b>${cash(lineValue(v.sku,boxes[v.sku]))}</b></div>
  <div class="flex totalnext"><span>${boxCount(boxes)} koli · ${boxes.filter(Boolean).length} ürün</span><b>${cash(basketValue(boxes))}</b></div><button class="btn primary full" onclick="visit(${v.i})">${ic('cart')} Akıllı siparişi aç</button></section>`
 }else h='<section class="panel padded"><h3>Günlük rota tamamlandı</h3><p>15 durak kaydedildi. Sipariş alınamayan noktalar için takip planlayın.</p><button class="btn primary" onclick="nav(p,1,\'risk\')">Riskleri incele</button></section>';
 return '<div class="split rep">'+h+miniMap('Bugünkü rota')+'</div>'
}
function chiefHome(){
 const ordered=rows.slice().sort((a,b)=>a.sr-b.sr);
 return `<div class="split"><section class="panel padded coaching">${sectionTitle('Koçluk önceliği',navstr(p,n,'detay'),'Ekibi aç')}
 <small>Dönüşümü en düşük temsilciden başlayarak</small>
 ${ordered.map(x=>`<button onclick="coach('${x.p}')" class="coachrow"><b>${nameOf(x.p)}</b><div class="meter"><i style="width:${x.sr}%;background:${x.sr>=80?'#008264':'#dd1c34'}"></i></div><b>${pct(x.sr)}</b><small>${x.a.calls-x.a.ord} siparişsiz</small></button>`).join('')}</section>${miniMap('Ekip konumları')}</div>`
}
function coach(k){
 let a=summary(k,n).a,best=[0,1,2,3].sort((i,j)=>a['rr'+j]-a['rr'+i])[0],msg='Siparişsiz ziyaretleri incele. '+reasons[best]+' nedeniyle kapanan noktaları tekrar kontrol et.';
 show(nameOf(k),`<p>${a.calls} ziyaret · ${a.ord} sipariş · ${pct(ratio(a.ord,a.calls))} dönüşüm</p><div class="readout">${reasons.map((s,i)=>'<div class="flex"><span>'+s+'</span><b>'+a['rr'+i]+'</b></div>').join('')}</div><div class="actions"><button class="btn primary" onclick="planTask('${k}','${msg}')">Takip görevi ver</button><button class="btn outline" onclick="${navstr(k,1,'harita')}">Rotayı gör</button></div>`,'Saha koçluğu')
}
function areaHome(){
 let pairs=rows.map(x=>{let a=series(x.p)[0];return {...x,a0:a}});
 const worst=[...pairs].sort((a,b)=>a.osa+a.cool-b.osa-b.cool)[0];
 return `<div class="split"><section class="panel padded">${sectionTitle('Mağaza uygulama matrisi',navstr(p,n,'detay'),'Tüm ekipler')}<div class="matrix"><b>Ekip</b><b>Raf</b><b>Dolap</b><b>Dönüşüm</b>${pairs.map(x=>`<button onclick="${navstr(x.p,n)}">${nameOf(x.p)}</button>${['osa','cool','sr'].map(k=>`<button class="cell ${x[k]>=limits[k]?'pass':x[k]>=limits[k]-5?'amber':'fail'}" onclick="inspectTeam('${x.p}','${k}')">${pct(x[k])}</button>`).join('')}`).join('')}</div><small>Hücreyi seçerek ekip için denetim başlatın.</small></section>
 <section class="panel padded">${sectionTitle('Denetim önceliği',navstr(p,1,'harita'),'Harita')}<h2>${nameOf(worst.p)}</h2><p>Raf ve soğutucu uyumunun ortalaması bu ekipte en düşük.</p><div class="readout"><div class="flex"><span>Bugün eksik ürün gözlemi</span><b>${worst.a0.expect-worst.a0.shelf}</b></div><div class="flex"><span>İzinsiz ön yüz</span><b>${worst.a0.faces-worst.a0.cold}</b></div></div><button class="btn primary full" onclick="inspectTeam('${worst.p}','${worst.osa<worst.cool?'osa':'cool'}')">Denetimi planla</button></section></div>`
}
function inspectTeam(k,f){
 let x=summary(k,n),m=indicators(x)[f],msg=m.name+' için %'+limits[f]+' hedefine göre eksikleri denetle. Sonucu tekrar ölç ve bildir.';
 show(nameOf(k)+' · '+m.name,`<div class="big">${m.val}</div><p>${m.calc} · Hedef %${limits[f]}</p><p>${m.idea}</p><button class="btn primary" onclick="planTask('${k}','${msg}')">Şefe görev ver</button>`,periods[n])
}
function regionHome(){
 let list=[...rows].sort((a,b)=>b.a.due-b.a.full-a.a.due+a.a.full),missing=data.a.due-data.a.full;
 return `<div class="split"><section class="panel padded">${sectionTitle('Dağıtım performansı',navstr(p,n,'detay'),'Alanlar')}<small>Geciken veya eksik teslimat sayısına göre</small>
 ${list.map(x=>`<button class="pick" onclick="logistics('${x.p}')"><span><b>${nameOf(x.p)}</b><small>${nf(x.a.due-x.a.full)} aksama · ${nf(x.a.due)} sipariş</small></span><span class="badge ${tone(x.otif,95)}">OTIF ${pct(x.otif)}</span></button>`).join('')}</section>
 <section class="panel padded">${sectionTitle('Teslimat açığı',navstr(p,1,'harita'),'Harita')}<div class="big">${nf(missing)} sipariş</div><p>Aksayan siparişlerin ${pct(ratio(list[0].a.due-list[0].a.full,missing))} kadarı ${nameOf(list[0].p)} alanında.</p><p class="muted">Bu siparişlerin ciro etkisi teslimat kayıtlarıyla doğrulanmalı.</p><button class="btn primary full" onclick="logistics('${list[0].p}')">Öncelikli alanı incele</button></section></div>`
}
function logistics(k){
 const a=summary(k,n).a;
 show(nameOf(k)+' · Teslimat',`<p>${nf(a.due)} siparişin ${nf(a.full)} adedi tam ve zamanında teslim edildi. %95 eşiği için ${nf(Math.max(0,Math.ceil(a.due*.95)-a.full))} ilave başarılı teslimat gerekliydi.</p><div class="actions"><button class="btn primary" onclick="planTask('${k}','Aksayan ${a.due-a.full} siparişi depo ve sevkiyat nedenlerine ayır. Düzeltme planı sun.')">Görevlendir</button><button class="btn outline" onclick="${navstr(k,n)}">Alanı aç</button></div>`,'KPI 33 · OTIF')
}
function countryHome(){
 return `<div class="split"><section class="panel padded">${sectionTitle('Ciro ve hacim ayrışması',navstr(p,n,'analiz'),'Kaynakları incele')}<div class="paired"><small>Bölge</small><small>Ciro</small><small>Hacim</small>${[...rows].sort((a,b)=>a.vol-b.vol).map(x=>`<button onclick="${navstr(x.p,n)}">${nameOf(x.p)}</button>${[x.rev,x.vol].map(v=>`<div class="${tone(v)}"><i style="width:${Math.min(Math.abs(v)*2.2,100)}%"></i>${pct(v,true)}</div>`).join('')}`).join('')}</div><small>Baz dönemle değişim · Bölge adına dokunarak açın.</small></section>${forecastCard()}</div>`
}
function ceoHome(){
 return '<div class="split">'+miniMap('12 ülkede hacim')+forecastCard()+'</div>'
}
render()

