'use strict';
let basket,visitIndex,proposed,pendingPlan,pendingMode;
function openPlan(key,days,...params){pendingPlan=params;nav(key,days,'tahmin')}
function openRadar(key,days,mode){pendingMode=mode;nav(key,days,'risk')}
const unitMark=j=>'<span class="brand b'+j+'">'+['C','Z','F','S','C','F'][j]+'</span>';
const stat=(name,value,sub='',cls='')=>`<div class="panel metric stat"><span>${name}</span><b class="${cls}">${value}</b><small>${sub}</small></div>`;
const formField=(id,label,value,min,max,change='suggest()')=>`<label>${label}<input type="number" inputmode="numeric" min="${min}" max="${max}" required id="${id}" value="${value}" oninput="${change}"></label>`;
function visit(i){
 let v=stops[i];visitIndex=i;
 if(v.checked){
  show(outlet(p,i),`<span class="badge ${v.lines?'good':'bad'}">${v.lines?'Sipariş · '+cash(v.revenue):'Siparişsiz · '+reasons[v.why]}</span><p>Rafta ${v.shelf}/6 ürün · Soğutucuda ${v.cold}/10 izinli ön yüz</p>
  ${v.qty.map((q,j)=>q?`<div class="sku flex"><span>${product(j)}<small>${q} koli · ${skus[j][2]*q} adet${v.suggested?' · Öneri '+v.suggested[j]+' koli':''}</small></span><b>${cash(lineValue(j,q))}</b></div>`:'').join('')}
  ${v.counts?`<details><summary>Stok sayımı ve öneriler</summary><p>İkmal ${v.inputs[0]} gün · ${v.inputs[1]} °C · Etkinlik %${v.inputs[2]}</p>${v.counts.map((c,j)=>'<div class="sku flex"><span>'+product(j)+'<small>Stok '+c+' · Öneri '+v.suggested[j]+' koli</small></span><b>'+v.qty[j]+' koli</b></div>').join('')}</details>`:''}
  ${eVisitBacklink(p,i)}${v.note?'<p>Temsilci notu · '+esc(v.note)+'</p>':''}<div class="actions"><button class="btn outline" onclick="riskDetail('${p}',${i})">Nokta analizi</button><button class="btn outline" onclick="newTask(-1,${i})">Görev ekle</button></div>`,nameOf(p)+' · Durak '+(i+1));return
 }
 basket=demand(p,v);
 show(outlet(p,i),`<form id="visitForm" onsubmit="recordVisit(event,${i})">
 <div class="flex"><h3 style="margin:0">${ic('spark')} Akıllı sipariş</h3><button class="text" type="button" onclick="orderExplain()">Nasıl çalışır?</button></div>
 <div id="orderHelp" hidden class="formula">Son 28 günlük örnek satış hızı, kampanyada 1,15 ile çarpılır. Sıcaklık etkisi 20 °C üstünde derece başına +%1,2 ve altında −%1,2’dir. Etki %82–132 ile sınırlıdır. Etkinlik artışı eklenir. İkmal süresine yarım günlük tampon eklenip ihtiyaç yukarı yuvarlanır ve nokta kapasitesiyle sınırlanır. Stok ve yoldaki miktar düşülür. Öncelik odak üründe, ardından stoku daha erken tükenecek üründedir. Öneri bütçeyi aşmaz.</div>
 <p class="muted">Son sipariş ${v.age} gün önce · Olağan aralık ${v.cycle} gün · Gecikme ${nf(v.age/v.cycle,2)}×</p>
 <div class="three">${formField('days','İkmal (gün)',basket.supplyDays,1,30)}${formField('temp','Hava (°C)',basket.temperature,-30,50)}${formField('eventLift','Etkinlik (%)',0,0,100)}</div>
 <section id="basket"><div class="flex"><b>Ürünler · koli</b><button class="text" type="button" onclick="suggest(true)">Öneriyi uygula</button></div>
 <div class="skurow skuhead"><span>Ürün</span><span>Stok</span><span>Öneri</span><span>Sipariş</span></div>
 ${basket.items.map((x,j)=>`<div class="skurow"><div><b>${product(j)}</b>${v.sku===j?' <em>Odak</em>':''}<small>${lineValue(j,1)} ₺ / koli${x.promo?' · Kampanya':''}</small></div><input aria-label="${product(j)} stok" type="number" inputmode="numeric" required min="0" max="999" id="stock${j}" value="${x.stock}" oninput="suggest()"><button type="button" class="text" title="Bu ürüne öneriyi uygula" id="rec${j}" onclick="acceptSKU(${j})"></button><input aria-label="${product(j)} sipariş" type="number" inputmode="numeric" required min="0" max="200" id="q${j}" oninput="this.dataset.manual=1;totalOrder()"><small id="logic${j}"></small></div>`).join('')}
 <p class="muted">Stok değişince elle düzenlenmemiş satırlar yenilenir. Öneri miktarına dokunarak satıra uygulayabilirsiniz.</p></section>
 <div class="two">${formField('shelf','Rafta (0–6)',v.shelf,0,6,'')}${formField('cold','İzinli yüz (0–10)',v.cold,0,10,'')}</div>
 <label>Ziyaret sonucu<select id="outcome" onchange="totalOrder()"><option value="-1">Sipariş alındı</option>${reasons.map((x,z)=>'<option value="'+z+'">Sipariş yok · '+x+'</option>').join('')}</select></label>
 <label id="manualReason" hidden>Öneriden sapma nedeni<select id="orderNote"><option value="">Seçin</option><option>Müşteri tercihi</option><option>Depo kapasitesi</option><option>Bütçe kısıtı</option><option>Fiyat değişimi</option><option>Yerel talep</option></select></label>
 ${eVisitForm(v)}<div class="checkout"><div id="receipt"></div><button class="btn primary" type="submit">Ziyareti kaydet</button></div></form>
 <button class="btn outline full" onclick="newTask(-1,${i})">Noktaya görev ekle</button>`,nameOf(p)+' · Durak '+(i+1),true);
 suggest(true)
}
function orderExplain(){let x=$('#orderHelp');x.hidden=!x.hidden}
const boxVal=(s,min,max)=>clamp(+$(s).value||0,min,max);
const qtyNow=()=>skus.map((s,j)=>boxVal('#q'+j,0,200));
function suggest(force=false){
 proposed=advice(basket,boxVal('#days',1,30),boxVal('#temp',-30,50),boxVal('#eventLift',0,100),skus.map((s,j)=>boxVal('#stock'+j,0,999)));
 proposed.forEach((x,j)=>{
  let q=$('#q'+j);if(force||!q.dataset.manual){q.value=x.qty;delete q.dataset.manual}
  $('#rec'+j).textContent=x.qty;
  $('#logic'+j).textContent='28 günde '+x.sold+' koli · Düzeltilmiş hız '+nf(x.daily,2)+'/gün · Hedef '+x.target+' · Yolda '+x.inbound+(x.qty<x.need?' · Bütçe sınırı':'')
 });
 totalOrder()
}
function acceptSKU(j){const q=$('#q'+j);q.value=proposed[j].qty;delete q.dataset.manual;totalOrder()}
function totalOrder(){
 const no=+$('#outcome').value>=0,q=qtyNow(),price=basketValue(q),change=!no&&proposed.some((x,j)=>x.qty!==q[j]);
 eVisitPreview(no?skus.map(()=>0):q);$('#basket').hidden=no;$('#basket').querySelectorAll('input').forEach(x=>x.disabled=no);
 $('#manualReason').hidden=!change;$('#orderNote').required=change;
 $('#receipt').innerHTML=no?'<b>Siparişsiz ziyaret</b>':`<b class="${price>basket.budget?'bad':''}">${boxCount(q)} koli · ${cash(price)}</b><small>Bütçe ${cash(basket.budget)}</small>`;
}
function recordVisit(e,i){
 e.preventDefault();const why=+$('#outcome').value,qty=why<0?qtyNow():skus.map(()=>0);
 if(why<0&&!qty.some(Boolean))return notice('Ürün ekleyin veya siparişsiz ziyaret nedeni seçin.');
 if(basketValue(qty)>basket.budget)return notice('Nokta bütçesi aşıldı. Miktarı azaltın.');
 if(route(p)[i].checked){render();return notice('Ziyaret zaten kaydedilmiş.')}
 visits[p+'_'+i]={checked:true,shelf:+$('#shelf').value,cold:+$('#cold').value,qty,why,suggested:proposed.map(x=>x.qty),stock:proposed[basket.focus].stock,counts:proposed.map(x=>x.stock),inputs:[$('#days').value,$('#temp').value,$('#eventLift').value],note:$('#manualReason').hidden?'':$('#orderNote').value};
 const measured=eLinkVisit(i,qty);save('visits',visits);parents(p).forEach(k=>cache.delete(k));invalidate();modal.close();filter='all';render(true);if(measured)eTaskDetail(measured.id);else notice('Ziyaret kaydedildi. Satış, risk ve tahmin güncellendi.')
}
function jumpStop(q,i){
 if(p===q&&r===0&&location.hash.startsWith('#panel/'))return visit(i);
 nextStop={q,i};nav(q,1,'detay')
}
function planTask(owner,description,stop=-1,kind){
 let existing=stop>=0&&tasks.find(t=>t.owner===owner&&t.stop===stop&&t.state<2);
 if(existing)return show('Bu noktada açık görev var','<p>'+esc(existing.text)+'</p><button class="btn primary" onclick="'+navstr(owner,1,'gorev')+'">Görevleri aç</button>',outlet(owner,stop));
 show('Görev oluştur',`<form onsubmit="assign(event,${stop})"><label>Sorumlu<select name="owner">${(stop>=0?[owner]:[...new Set([owner,p,...children(p)])]).map(k=>`<option value="${k}">${nameOf(k)} · ${roles[level(k)]}</option>`).join('')}</select></label>
 ${eTaskType(description,kind)}<label>Son gün<input name="date" type="date" required min="2026-12-29" value="2026-12-29"></label><label>Görev ve başarı ölçütü<textarea name="actionText" rows="4" maxlength="400" required>${esc(description)}</textarea></label><button class="btn primary full">Görevi kaydet</button></form>`,stop>=0?outlet(owner,stop):subLabel(owner,0))
}
let radarMode='risk',radarPage=0,radarRows=[];
const riskTitles={risk:'Müşteri riski',gap:'Kayıp satış',recover:'Geri kazanım'};
function riskScreen(){
 const a=radar(p);
 return `<div class="metrics">${stat('Yüksek riskli nokta',nf(a.high),'Kayıp olasılığı ≥ %60','bad')}${stat('Risk altındaki ciro',cash(a.totalRisk),'Gelecek 30 gün · KPI 19')}${stat('Tahmini satış açığı',cash(a.totalGap),nf(a.active)+' ziyaret · Bugün')}${stat('Geri kazanılabilir',cash(a.regain),'Bugünkü açığın '+pct(ratio(a.regain,a.totalGap))+' kadarı','good')}</div>
 <section class="panel padded radar"><div class="flex"><h3>Satış ve müşteri kaybı</h3><button onclick="riskMethod()" class="text">Hesaplama</button></div>
 <div class="mode">${Object.entries(riskTitles).map(([k,v])=>`<button class="${radarMode===k?'on':''}" onclick="changeMode('${k}')">${v}</button>`).join('')}</div>
 <div class="filterrow"><div class="search">${ic('search')}<input id="rs" type="search" placeholder="Nokta veya temsilci ara" aria-label="Nokta veya temsilci ara" oninput="riskList(0)"></div>
 ${!r?choice('branch','Odak ürün',[['','Tüm ürünler'],...skus.map((sku,i)=>[i,product(i)])],'riskList(0)'):choice('branch','Birim',[['','Tüm birimler'],...children(p).map(x=>[x,nameOf(x)])],'riskList(0)')}
 ${choice('severity','Risk düzeyi',[['','Tüm riskler'],['2','Yüksek ≥ %60'],['1','Orta %30–60'],['0','Düşük < %30']],'riskList(0)')}
 ${choice('reason','Satış sinyali',[['','Tüm sinyaller'],...['Ziyaret bekliyor',...reasons,'Raf eksiği','Soğutucu uyumu','Küçük sepet','Açık yok'].map(x=>[x,x])],'riskList(0)')}</div>
 <div id="riskList"></div></section><p class="muted">Bu ekran güncel rota kesitini kullanır. Müşteri risk tutarı ile bugünkü satış açığı farklı dönemlere aittir. Tahmini nedenler sahada doğrulanmalıdır.</p>`
}
function changeMode(k){
 const keep=['rs','branch','severity','reason'].map(id=>[id,$('#'+id).value]);
 radarMode=k;$('#view').innerHTML=riskScreen();for(let [id,v] of keep)$('#'+id).value=v; riskList(0)
}
const riskColor=x=>x.prob>=.6?'bad':x.prob>=.3?'waiting':'good';
const riskButton=x=>`<button class="pick riskline" onclick="riskDetail('${x.k}',${x.i})"><span><b>${outlet(x.k,x.i)}</b><small>${nameOf(x.k)} · ${x.reason}</small></span><span class="badge ${riskColor(x)}">${pct(x.prob*100)}</span><span><b>${cash(x[radarMode])}</b><small>${['Risk tutarı','Açık','Geri kazanım'][['risk','gap','recover'].indexOf(radarMode)]}</small></span></button>`;
function riskList(page){
 const term=normalize($('#rs').value),branch=$('#branch').value,sev=$('#severity').value,reason=$('#reason').value;
 radarRows=radar(p).records.filter(x=>x[radarMode]>0&&(!branch||(r?x.k.startsWith(branch):x.sku===+branch))&&(!sev||+sev===(x.prob>=.6?2:x.prob>=.3?1:0))&&(!reason||x.reason===reason)&&(!term||normalize(outlet(x.k,x.i)+' '+nameOf(x.k)).includes(term))).sort((a,b)=>b[radarMode]-a[radarMode]);
 const cnt=radarRows.length;radarPage=page;
 $('#riskList').innerHTML=`<p class="muted">${nf(cnt)} nokta · ${cash(sum(radarRows,x=>x[radarMode]))} · ${radarMode==='risk'?'30 günlük risk tutarına':'Bugünkü tutara'} göre sıralı</p>
 ${radarRows.slice(page*10,page*10+10).map(riskButton).join('')||'<p>Bu filtrelerle eşleşen nokta yok.</p>'}
 <div class="flex pages"><button class="btn outline" ${!page?'disabled':''} onclick="riskList(${page-1});scrollTo(0,0)">Önceki</button><small>${page+1} / ${Math.max(1,Math.ceil(cnt/10))}</small><button class="btn outline" ${(page+1)*10>=cnt?'disabled':''} onclick="riskList(${page+1});scrollTo(0,0)">Sonraki</button></div>`
}
function riskMethod(){
 show('Risk ve kayıp hesabı',`<h3>KPI 17 · Sipariş gecikmesi</h3><p>Son siparişten itibaren geçen gün / olağan sipariş aralığı. Bugün sipariş alınmışsa sıfırlanır.</p><h3>KPI 18 ve 19 · Müşteri kaybı</h3><p>Örnek lojistik modelde z = −2,9 + 1,15 × sınırla(gecikme − 1, −1, 3) + 0,033 × hacim düşüş yüzdesi + 0,38 × geçmiş siparişsiz ziyaret. Bugün sipariş alınmazsa 0,65 eklenir. Alınırsa 0,9 düşülür.</p><p>Olasılık = 1 / (1 + exp(−z)). Risk tutarı, bu olasılıkla olağan sepet × 30 / alış aralığının çarpımıdır. Katsayılar örnektir, CCI verileriyle kalibre edilmemiştir.</p><h3>KPI 55 ve 56 · Satış açığı</h3><p>Tamamlanan ziyaretlerde beklenen sepet ile alınan sipariş arasındaki pozitif farklar toplanır. Beklenti, temsili olağan sepetin bölge eğilimiyle düzeltilmiş değeridir. Geri kazanım payı stok yeterliyse %5, blokajda %10, fiyat itirazında %22, yetkili yoksa %50, raf eksiğinde %46, soğutucu uyumsuzluğunda %26 ve küçük sepette %32 varsayılır.</p>`,'Model varsayımları',true)
}
function riskAction(x){
 return ({'Stok yeterli':'Stoku say ve sonraki alım gününü teyit et.','Fiyat itirazı':'İtiraza konu ambalajı ve teklif edilen fiyatı kaydet.','Yetkili yok':'Yetkiliden randevu alıp yeniden ziyaret et.','Kredi blokajı':'Finans incelemesi talep et. Blokaj sonucunu kaydet.','Raf eksiği':'Depo ve raf sayımını karşılaştırıp eksikleri gider.','Soğutucu uyumu':'İzinli ürünlerin dolu ön yüz payını tekrar ölç.','Küçük sepet':'Eksik ürünleri ve düşük miktarın nedenini doğrula.','Ziyaret bekliyor':'Stoku doğrula ve sipariş önerisini müşteriyle değerlendir.','Açık yok':'Tekrar sipariş gününü doğrula.'})[x.reason]
}
function riskTask(k,i){
 let x=riskAt(k,route(k)[i]);planTask(k,riskAction(x)+' Odak ürün '+product(x.sku)+'. Sonucu ve sipariş tutarını bildir.',i,3)
}
function riskDetail(k,i){
 let v=route(k)[i],x=riskAt(k,v);
 show(outlet(k,i),`<small>${subLabel(k)}</small><div class="formula"><b class="${riskColor(x)}">${pct(x.prob*100)} kayıp olasılığı</b> · ${cash(x.risk)} riskte<br>30 günlük tahmini ciro ${cash(x.exposure)}</div>
 <div class="readout">${[['Gecikme endeksi',nf(x.delay,2)+'×'],['28 günlük hacim değişimi',pct(-x.drop,true)],['Geçmiş siparişsiz ziyaret',x.missed+' / 3'],['Tahmini sepet',cash(x.expected)],['Alınan sipariş',v.checked?cash(x.rev):'Bekliyor'],['Satış açığı',v.checked?cash(x.gap):'Henüz ölçülmedi'],['Geri kazanım',v.checked?cash(x.recover):'Henüz ölçülmedi']].map(([l,y])=>'<div class="flex"><span>'+l+'</span><b>'+y+'</b></div>').join('')}</div>
 <h3>${x.reason}</h3><p>${riskAction(x)}</p><div class="actions"><button class="btn primary" onclick="jumpStop('${k}',${i})">${v.checked?'Ziyareti gör':'Akıllı sipariş'}</button><button class="btn outline" onclick="riskTask('${k}',${i})">Görev oluştur</button><button class="text" onclick="riskMethod()">Hesaplama</button></div>`,'Nokta analizi',true)
}


const chance=x=>x===0?'0 / 1.000':x===100?'1.000 / 1.000':pct(x);
function forecastScreen(){
 const f=forecast(p),b=scenario(f),more=Math.max(1,Math.floor(f.remaining*.2));
 const slider=(id,title,min,max,step)=>`<label>${title} <b id="${id}Val"></b><input type="range" id="${id}" min="${min}" max="${max}" value="0" step="${step}" oninput="project()"></label>`;
 return `<div class="metrics">${stat('Ay başından bugüne',cash(f.actual),pct(ratio(f.actual,f.target))+' gerçekleşti')}${stat('Aralık hedefi',cash(f.target),'31 Aralık kapanışı')}${stat('Baz tahmin',cash(b.end),b.gap>0?cash(b.gap)+' açık':cash(-b.gap)+' hedef üstü',tone(-b.gap))}${stat('Hedefi tutturma',chance(b.probability),'1.000 senaryo · KPI 51')}</div>
 <div class="split forecast"><section class="panel padded sim"><div class="flex"><h3>Müdahale planı</h3><button class="text" onclick="resetForecast()">Sıfırla</button></div>
 <p class="muted">Kalan ${nf(f.remaining)} beklenen ziyaret · ${pct(f.sr*100)} dönüşüm · ${cash(f.aov)} ortalama sepet</p>
 ${slider('cv','Dönüşüm farkı (puan)',-10,Math.floor((1-f.sr)*1000)/10,.1)}${slider('bs','Sepet değişimi (%)',-20,35,.1)}${slider('extra','Ek ziyaret',0,more,1)}
 ${formField('cost2','Diğer ek maliyet (₺)',0,0,1e12,'project()')}
 <small>Ek ziyaret başına 120 ₺ maliyet ayrıca düşülür. Geçmiş satışlar sabit kalır.</small>
 </section><section class="panel padded"><h3>31 Aralık projeksiyonu</h3><div id="scenario"></div>
 <div class="actions"><button class="btn primary" onclick="scenarioTask()">Planı göreve çevir</button><button class="text" onclick="forecastHelp()">Yöntem</button></div></section></div>
 <section class="panel padded"><h3>${r?'Hedefe göre kapanış':'Bugünden ay sonuna'}</h3>
 ${r?rows.map(x=>({x,s:scenario(forecast(x.p))})).sort((a,b)=>b.s.gap-a.s.gap).map(({x,s})=>`<button class="pick" onclick="${navstr(x.p,n,'tahmin')}"><span><b>${nameOf(x.p)}</b><small>Baz tahmin ${cash(s.end)}</small></span><b class="${tone(-s.gap)}">${cash(Math.abs(s.gap))} ${s.gap>0?'açık':'fazla'}</b></button>`).join(''):`<p>${nf(Math.max(0,f.target-f.actual)/f.remaining)} ₺ / ziyaret gerekli. Güncel beklenti ${cash(f.next/f.remaining)} / ziyaret.</p><button class="btn outline" onclick="nav(p,1,'detay')">Kalan ziyaretlere bak</button>`}</section>`
}
function resetForecast(){for(let i of ['cv','bs','extra','cost2'])$('#'+i).value=0;project()}
function settings(){return ['cv','bs','extra','cost2'].map(i=>$('#'+i).valueAsNumber)}
function project(){
 let [cv,bs,extra,cost]=settings();
 $('#cvVal').textContent=nf(cv,1);$('#bsVal').textContent=pct(bs,true);$('#extraVal').textContent=nf(extra);
 if(!$('#cost2').checkValidity())return $('#scenario').textContent='Geçerli bir maliyet girin.';
 let f=forecast(p),s=scenario(f,cv,bs,extra,cost+120*extra),base=scenario(f);
 const bar=(l,x,c)=>`<div class="flex"><span>${l}</span><b>${pct(ratio(x,f.target))}</b></div><div class="meter compare"><i style="width:${Math.min(100,ratio(x,f.target)/1.12)}%;background:${c}"></i></div>`;
 $('#scenario').innerHTML=`<div class="big">${cash(s.end)}</div><small>Orta %80 aralık · ${cash(s.low)} – ${cash(s.high)}</small>${bar('Baz',base.end,'#94a3b8')}${bar('Plan',s.end,s.gap>0?'#de1226':'#008464')}
 <div class="readout">${[['Hedefe ulaşma',chance(s.probability)], [s.gap>0?'Kalan açık':'Hedef üstü',cash(Math.abs(s.gap))],['Satış farkı',cash(s.delta)],['Ek maliyet',cash(cost+extra*120)],['Net ek katkı','<span class="'+tone(s.profit)+'">'+cash(s.profit)+'</span>']].map(x=>'<div class="flex"><span>'+x[0]+'</span><b>'+x[1]+'</b></div>').join('')}</div>`
}
function scenarioTask(){
 if(!$('#cost2').reportValidity())return;
 const [c,b,e,m]=settings(),s=scenario(forecast(p),c,b,e,m+e*120);
 planTask(p,'31 Aralık kapanışını '+cash(s.end)+' düzeyine taşımak için planı değerlendir. Dönüşüm farkı '+nf(c,1)+' puan, sepet değişimi '+pct(b,true)+', ek ziyaret '+nf(e)+', toplam ek maliyet '+cash(m+e*120)+'. Tahmini net ek katkı '+cash(s.profit)+'. Gerçekleşen katkıyı raporla.')
}
function forecastHelp(){
 const f=forecast(p);
 show('Tahmin nasıl hesaplanıyor?',`<p>1–29 Aralık siparişlerine bugünün kalan ziyaretleri ile 30–31 Aralık için beklenen satış eklenir. 1 Aralık kaydı karşılaştırmada kısmi olduğundan günün ikinci bölümü modellenir. Gelecek iki günün hedefi bugünkü günlük hedeftir.</p><div class="formula">${cash(f.actual)} + ${nf(f.remaining,1)} ziyaret × ${pct(f.sr*100)} dönüşüm × ${cash(f.aov)} sepet</div>
 <p>Son 21 tam günün ziyaret başına satışından 1.000 kez yeniden örnekleme yapılır. Yıl sonu belirsizliği için ±%35 sınırında üçgen dağılımlı bir talep etkisi varsayılır. Orta %80 aralık simülasyonun 10. ve 90. yüzdelikleridir. 0 veya 1.000 başarılı deneme kesinlik ifade etmez.</p>
 <p>Son 7 tam günün her biri için önceki 14 günlük ortalamayla yapılan geriye dönük kontrolün WAPE değeri ${pct(f.wape)}. Bu, referans tahminin hatasıdır. Ay sonu modeli henüz gerçek kapanışlarla sınanmadı.</p>
 <p>Net katkı farkı son 21 günün ${pct(f.margin*100)} marjıyla hesaplanır. Ek ziyaret kapasitesi %20 ile sınırlıdır. Her düzey kendi verisinden tahmin üretir.</p>`,'KPI 49 / 51 / 57',true)
}

