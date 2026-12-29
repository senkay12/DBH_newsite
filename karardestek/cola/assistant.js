'use strict';
const prompts=[
 ['Sıradaki durakta ne satmalıyım?','Hangi müşterimi kaybedebilirim?','Kalan ziyaretlerim kaç tane?'],
 ['En düşük dönüşüm kimde?','Neden sipariş alamıyoruz?','Ekibim nerede?'],
 ['Soğutucu uyumu hangi ekipte düşük?','Rafta bulunurluk ne durumda?','Kayıp satış nerede?'],
 ['Hangi alanda teslimat aksıyor?','En çok hacim kaybeden alanlar','Geri kazanılabilir satış ne kadar?'],
 ['Ciro artarken hacim nerede düşüyor?','Ay sonu hedefi tutacak mı?','Dönüşüm 4 puan artarsa ne olur?'],
 ['Ciro artarken hacim kaybeden ülkeler','Türkiye ay sonunda hedefi tutturur mu?','Hangi ülkede kârlılık düşük?']
];
prompts.forEach(list=>list.push('Hangi aksiyon en fazla net katkı sağladı?'));
prompts.forEach(group=>group.unshift('Kontrol grubuna göre ek ciro ve net katkı ne kadar?'));
let chats={},context={},chatKey=''; 
function askBot(start=''){
 const active=location.hash.startsWith('#panel/');
 chatKey=active?p:'';
 const title=nameOf(chatKey);
 chats[chatKey]??=[];
 show('Satış Asistanı',`<div id="messages" role="log"></div><div id="suggestions"></div>
 <form class="chatbox" onsubmit="askNow(event)"><input id="question" placeholder="Satış, müşteri, hedef veya rota sorun…" autocomplete="off" aria-label="Asistana sor" maxlength="240" required><button class="btn primary">Sor</button></form>
 <div class="flex"><small>Yerel yapay zekâ · Temsili veriler</small><button class="text" onclick="clearChat()">Sohbeti temizle</button></div>`,'DBH · '+title,true);
 drawChat();if(start)queryBot(start)
}
function clearChat(){chats[chatKey]=[];delete context[chatKey];drawChat()}
function drawChat(){
 let k=chatKey,history=chats[k];
 $('#messages').innerHTML=history.length?history.map(({question,answer})=>`<div class="bubble mine">${esc(question)}</div><div class="bubble answer">${answer}</div>`).join(''):`<div class="bubble answer"><b>${nameOf(k)} için neyi inceleyelim?</b><p>Bir satış sorununu, müşteri riskini veya hedefi sorun. Ülke, ekip ve dönem de belirtebilirsiniz.</p></div>`;
 $('#suggestions').innerHTML=prompts[level(k)].map((s,i)=>`<button onclick="queryBot(prompts[${level(k)}][${i}])">${s}</button>`).join('');
 $('#messages').scrollTop=$('#messages').scrollHeight
}
function askNow(e){e.preventDefault();let q=$('#question').value.trim();if(q)queryBot(q)}
function queryBot(q){
 const answer=reply(q,chatKey,location.hash.startsWith('#panel/')?n:28);chats[chatKey].push({question:q,answer});chats[chatKey]=chats[chatKey].slice(-12);$('#question').value='';drawChat()
}
function namedKeys(text,k){
 let options=[];
 for(let i=0;i<12;i++)options.push(i.toString(16));
 for(let a of children('0'))options.push(a,...children(a));
 options.push(...children('000'),...children('0000'));
 const matched=options.filter(q=>new RegExp('(^| )'+cleanQuestion(nameOf(q))+'(de|da|nin|in|un|nun|yi|i|te|ta|yla|le|ye|ya)?( |$)').test(text));
 if(matched.some(x=>x.startsWith('0000')&&x.length===5)){
   let people=matched.filter(x=>x.startsWith('0000')&&x.length===5);
   return people.some(x=>!x.startsWith(k))?null:people
 }
 if(matched.length&&matched.some(x=>!x.startsWith(k)))return null;
 return matched.filter(x=>!matched.some(z=>z!==x&&z.startsWith(x)))
}
function reply(q,k,days){
 let text=cleanQuestion(q),names=namedKeys(text,k),last=context[k];
 const baseHint='Soruyu bir performans göstergesiyle birlikte yazın. Örneğin “Ay sonu hedefi tutacak mı?”';
 if(!names)return 'Bu birim seçili kapsamın dışında. İlgili rolü açın veya CEO ekranında sorun.';
 const follow=/^(peki|orada|onun|burada|bu ulke|bu bolge|bu ekip|ayni|o zaman|bunun|sadece|ya |son 7 gun$|son 28 gun$|bugun[ ?]*$)/.test(text);
 let focus=names[0]??(follow&&last?last.scope:k);
 let span=/bugun|gunluk/.test(text)?1:/7 gun|hafta/.test(text)?7:/28 gun/.test(text)?28:(follow&&last?last.span:days);
 if(/(90|30|14|60) gun|gecen yil|gecen ay|ocak|kasim/.test(text))return 'Bu demo bugün, son 7 gün ve son 28 gün için karşılaştırma yapabiliyor. Aralık kapanışı ayrıca hesaplanıyor.';
 const requestedStore=shops.findIndex(x=>text.includes(cleanQuestion(x)));
 if(requestedStore>=0&&'00000'.startsWith(k)&&'00000'.startsWith(focus))focus='00000';
 else if(requestedStore>=0)return 'Bu nokta seçili birimde bulunmuyor.';
 let cleaned=text;for(let id of names)cleaned=cleaned.replace(cleanQuestion(nameOf(id)),'');
 if(requestedStore>=0)cleaned=cleaned.replace(cleanQuestion(shops[requestedStore]),'');
 let {key}=inferIntent(cleaned);
 if(/artarsa|yukselse|azalsa|artsa|artirsak|olursa|duserse/.test(text)&&/sepet|donusum|ek ziyaret/.test(text))key='scenario';
 if(/ay son|kapanis|tuttur|tutacak|tutar mi/.test(text)&&key!=='scenario')key='forecast';
 if(/hacim|litre/.test(text)&&key!=='forecast')key='volume';
 if(/(kac koli|ne sat|siparis oner|ne oner)/.test(text))key='order';
 if(/siparissiz|neden siparis|ret neden/.test(text))key='rejection';
 if(/musteri kay|risk|kaybedebili/.test(text)&&key!=='forecast')key='risk';
 if(/kac gun|hangi saat|hava durumu|dolar kuru|bitcoin|futbol/.test(text)&&!text.includes('siparis'))key='unknown';
 if(/karli|marj|katki orani/.test(text)&&key!=='scenario')key='profit';
 if(/geri kazan|kayip satis|satis acigi|satis kayb/.test(text)&&key!=='forecast')key='gap';
 if(last&&((key==='unknown'&&(names.length||follow))||(follow&&cleaned.trim().match(/^(peki|ya|orada|ayni|bugun|son 7 gun|son 28 gun)$/))))key=last.key;
 if(key==='unknown'&&(requestedStore>=0||names.length))key=requestedStore>=0?'order':'summary';
 if(/aksiyon|ilave koli|eylem etkisi|ek ciro|gorevlerin katkisi/.test(text)&&key!=='scenario')key='effect';
 if(/kontrol grub|kontrollu etki|kontrole gore|kontrol noktala/.test(text))key='control';
 if(key==='unknown')return 'Bu soruyu satış modelindeki verilerle güvenilir biçimde yanıtlayamadım. '+baseHint;
 context[k]={key,scope:focus,span};
 if(key==='control')return ctrlBot(focus,span);
 if(key==='effect')return eAnswer(focus,span,text);
 let d=summary(focus,span),a=d.a,rows=children(focus).map(y=>summary(y,span)),tier=level(focus);
 let source=periods[span],body='',link='ozet',label='Paneli aç',action='',low=/dusuk|zayif|kotu|geride|basarisiz/.test(text);
 const ranked=(items,fn,asc)=>[...items].sort((a,b)=>(fn(a)-fn(b))*(asc?1:-1));
 const breakdown=(list,fn)=>list.slice(0,4).map(x=>'<button class="flex botrow" onclick="'+navstr(x.p,span)+'"><b>'+nameOf(x.p)+'</b><span>'+fn(x)+'</span></button>').join('');
 if(names.length>1){
  let items=names.map(x=>summary(x,span));
  body='<b>Seçilen birimler</b>'+breakdown(items,x=>cash(x.a.rev)+' · '+pct(x.vol,true)+' hacim · '+pct(x.margin)+' marj');focus=k
 }else if(key==='forecast'||key==='scenario'){
  let f=forecast(focus),base=scenario(f);source='Aralık 2026';link='tahmin';label='Simülasyonu aç';
  if(key==='forecast')body=`<b>${base.gap>0?'Hedef açığı '+cash(base.gap):'Hedefin '+cash(-base.gap)+' üzerinde kapanış'}</b><p>Baz tahmin ${cash(base.end)}, hedef ${cash(f.target)}. Hedef ${nf(base.probability*10)} / 1.000 denemede karşılandı. Orta %80 aralık ${cash(base.low)} – ${cash(base.high)}.</p>`;
  else{
   const written=['sifir','bir','iki','uc','dort','bes','alti','yedi','sekiz','dokuz','on'].findIndex(x=>text.split(' ').includes(x));
   const value=Number(normalize(q).replace(/(28|7) gün/g,'').match(/-?\d+(?:[,.]\d+)?/)?.[0]?.replace(',','.')??(written>=0?written:5));
   let sign=/azal|dus/.test(text)?-1:1,extra=text.includes('ek ziyaret')?clamp(Math.round(value),0,Math.max(1,Math.floor(f.remaining*.2))):0,cart=/sepet|siparis tutari/.test(text)?clamp(Math.round(value*sign*10)/10,-20,35):0,lift=cart||extra?0:clamp(Math.round(value*sign*10)/10,-10,Math.floor((1-f.sr)*1000)/10);
   action=`<button class="text" onclick="openPlan('${focus}',${span},${lift},${cart},${extra})">Simülasyonu aç</button>`;
   let plan=scenario(f,lift,cart,extra,120*extra);
   body=`<b>Net ek katkı ${cash(plan.profit)}</b><p>Kalan dönemde ${extra?extra+' ek ziyaret':cart?'sepet değişimi '+pct(cart,true):'dönüşüm farkı '+nf(lift,1)+' puan'} için kapanış ${cash(plan.end)} olur. Satış farkı ${cash(plan.delta)}. Ziyaret başına ek 120 ₺ dışında maliyet eklenmedi.</p>`
  }
 }else if(key==='volume'){
  const list=ranked(rows,x=>x.a.vol-x.b.vol,true),down=list.filter(x=>x.vol<0&&(!text.includes('ciro')||x.rev>0));
  body=`<b>Hacim ${pct(d.vol,true)} · Ciro ${pct(d.rev,true)}</b><p>Litre başına net gelir ${pct(growth(a.rev/a.vol,d.b.rev/d.b.vol),true)}, sipariş sayısı ${pct(growth(a.ord,d.b.ord),true)} değişti.</p>`+(rows.length?(down.length?'Litre kaybına göre '+(text.includes('ciro')?'cirosu artan ':'')+'birimler'+breakdown(down,x=>pct(x.vol,true)+' · '+short(x.a.vol-x.b.vol)+' L'):'Bu koşulda daralan alt birim yok.'):'');link='analiz';label='Nedenleri incele'
 }else if(['risk','gap'].includes(key)){
  const rad=radar(focus),mode=key==='risk'?'risk':text.includes('geri')?'recover':'gap';
  const top=ranked(rad.records.filter(x=>requestedStore<0?x[mode]>0:x.i===requestedStore),x=>x[mode],false).slice(0,3);
  source='Bugünkü rota';link='risk';label='Radarı aç';
  action=`<button class="text" onclick="openRadar('${focus}',${span},'${mode}')">Radarı aç</button>`;
  body=(key==='risk'?`<b>${nf(rad.high)} yüksek riskli nokta</b><p>Tüm rotada 30 günlük olasılık ağırlıklı risk ${cash(rad.totalRisk)}. En yüksek tutarlar</p>`:`<b>Satış açığı ${cash(rad.totalGap)}</b><p>Tahmini geri kazanım ${cash(rad.regain)}. Öncelikli noktalar</p>`)+top.map(x=>`<button class="flex botrow" onclick="riskDetail('${x.k}',${x.i})"><b>${outlet(x.k,x.i)}</b><span>${cash(x[mode])} · ${key==='risk'?pct(100*x.prob):x.reason}</span></button>`).join('');
 }else if(['lead','order'].includes(key)){
  let lead=requestedStore<0&&(tier||key==='lead')?leads(focus)[0]:null;
  let store=lead?.k||focus,st=lead?.v??(tier?null:route(focus).find(v=>requestedStore<0?!v.checked:requestedStore===v.i));
  if(!st)return 'Bu kapsamda uygun bekleyen öneri bulunmuyor.';
  const items=st.checked?st.qty:advice(demand(store,st)).map(v=>v.qty);
  source='Bugünkü rota';body=`<b>${outlet(store,st.i)} · ${cash(basketValue(items))}</b><p>${st.checked?'Kaydedilen sipariş':'Stok ve ikmale göre öneri'} · ${items.map((qty,j)=>qty?product(j)+' × '+qty+' koli':'').filter(Boolean).join(', ')||'Sipariş yok'}.</p>${lead?'Odak ürünün tahmini ek katkısı '+cash(lead.gain)+'.':''}`;
  action=`<button class="text" onclick="jumpStop('${store}',${st.i})">Ziyareti aç</button>`
 }else if(key==='route'){
  const day=series(focus)[0];source='Bugün';body=`<b>${nf(day.plan-day.calls)} durak bekliyor.</b><p>${nf(day.calls)} / ${nf(day.plan)} ziyaret tamamlandı. Sipariş alınan ziyaret sayısı ${nf(day.ord)}.</p>`;
  if(!tier){let v=route(focus).find(x=>!x.checked);if(v)body+='Sıradaki nokta '+outlet(focus,v.i)+'.'}
  link='harita';label='Haritayı aç'
 }else if(key==='rejection'){
  body='<b>'+nf(a.calls-a.ord)+' siparişsiz ziyaret</b><p>'+reasons.map((x,i)=>[x,a['rr'+i]]).sort((a,b)=>b[1]-a[1]).map(([x,j])=>x+' '+nf(j)).join(' · ')+'</p>';link='analiz';label='Neden analizi'
 }else if(key==='task'){
  const list=tasks.filter(t=>t.owner.startsWith(focus)&&t.state!==2);
  body='<b>'+list.length+' açık görev</b>'+list.slice(0,3).map(t=>'<p>'+nameOf(t.owner)+' · '+esc(t.text)+'</p>').join('');source='Tüm tarihler';link='gorev';label='Görevleri aç'
 }else if(['shelf','cooler','delivery','conversion','profit'].includes(key)){
  let f={shelf:'osa',cooler:'cool',delivery:'otif',conversion:'sr',profit:'margin'}[key],m=indicators(d)[f],ascending=!/iyi|yuksek/.test(text);
  body='<b>'+m.name+' '+m.val+'</b><p>'+m.note+' · Demo eşiği %'+limits[f]+'.</p>'+(tier?(ascending?'En düşük':'En yüksek')+' birimler'+breakdown(ranked(rows,x=>x[f],ascending),x=>pct(x[f])):'');link='analiz';label='Analizi aç'
 }else{
  body=`<b>${cash(a.rev)} net satış · ${pct(d.rev,true)}</b><p>Hedefin ${pct(d.goal)} kadarı gerçekleşti. Hacim ${pct(d.vol,true)}, katkı marjı ${pct(d.margin)}.</p>`;
  if(key==='summary'){let b=scenario(forecast(focus));body+='Ay sonu beklentisi '+cash(b.end)+'. '+(b.gap>0?'Açık '+cash(b.gap)+'.':'Hedefin üzerinde.') }
  else if(tier)body+=breakdown(ranked(rows,x=>x.a.rev,low),x=>cash(x.a.rev))
 }
 return body+'<div class="flex botfoot"><small>'+nameOf(focus)+' · '+source+'</small>'+(action||'<button class="text" onclick="'+navstr(focus,span,link)+'">'+label+'</button>')+'</div>'
}

