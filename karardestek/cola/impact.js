'use strict';
// A single measured receipt belongs to one action and one leaf. Parents only aggregate.
const effectTypes=['Akıllı sipariş','Raf tamamlama','Soğutucu düzeni','Müşteri geri kazanımı','Ek ziyaret','Teslimat düzeltme'];
const effectUnit=['Nokta','Temsilci','Ekip','Alan','Bölge','Ülke'];
const effectSource=['Ürün bazlı sipariş önerisini uygula.','Raf açığını gider ve siparişi kaydet.','Soğutucudaki ürün dizilimini düzelt.','Siparişi geciken müşteriye yeniden teklif yap.','Ek ziyaretle siparişi tamamla.','Eksik teslimatı gider ve yeni siparişi kontrol et.'];
const eSign=(v,d=0)=>(v>0?'+':v<0?'−':'')+nf(Math.abs(v),d);
const eQty=v=>eSign(v,Number.isInteger(v)?0:v*2%1===0?1:2);
const eTL=(v,exact=false)=>(v>0?'+':v<0?'−':'')+(exact?nf(Math.abs(v),2)+' ₺':cash(Math.abs(v)));
const eMoney=v=>nf(v,2)+' ₺';
const eShortMoney=v=>eTL(v,Math.abs(v)<10000&&!Number.isInteger(v));
const eClass=v=>v===0?'muted':tone(v);
const eRound=x=>Math.sign(x)*Math.round(Math.abs(x)*100+1e-7)/100;
const eReceipt=(k,i,day=29)=>'S'+day+'-'+k.toUpperCase()+'-'+String(i+1).padStart(2,'0');
const eName=(k,i)=>outlet(k,i)+' · '+nameOf(k);
const eDay=d=>String(d).padStart(2,'0')+' Ara';
const eCost=[60,45,70,85,120,90];
const eKind=(s='')=>/teslimat|sevkiyat/iu.test(s)?5:/soğutucu|dolap/iu.test(s)?2:/raf|depo/iu.test(s)?1:/ek ziyaret/iu.test(s)?4:/müşteri|blokaj|itiraz|tekrar/iu.test(s)?3:0;
function eBenchmark(k,i,day=29){
 // Demo proxy for four comparable orders. It never reads the new outcome.
 const pr=profile(k),u=rand(pr.s*44369+(i+1)*331+day*1451);
 const level=(5+u()*6)*pr.scale;
 const history=arr(4,()=>{let qty=Math.round(level*(.7+u()*.6));return {qty,rev:qty*(488+Math.round(u()*188))}});
 return {history,bq:sum(history,x=>x.qty)/4,br:sum(history,x=>x.rev)/4,rate:eRound(pr.margin*100)}
}
function eResult(base,qty,rev,cost,rate=base.rate){
 const boxes=qty-base.bq,sales=eRound(rev-base.br);
 const gross=eRound((rev*rate-base.br*base.rate)/100);
 return {qty,rev,cost,rate,base,boxes,sales,gross,net:eRound(gross-cost)}
}
const sampleLedger=new Map();
function eSeed(k){
 if(sampleLedger.has(k))return sampleLedger.get(k);
 const pr=profile(k),u=rand(pr.s*123911),today=route(k),result=[];
 const dates=[29,29,27,25,23,19,14,9,3];
 for(let j=0;j<dates.length;j++){
  const day=dates[j],i=j===0?0:j===1?(k==='00000'?2:1):Math.floor(u()*15);
  const type=(j+pr.s-1)%6,base=eBenchmark(k,i,day),cost=eCost[type]+Math.floor(u()*4)*5;
  const qty=day===29?boxCount(today[i].qty):Math.max(0,Math.round(base.bq+([4,3,1,4,2,1][type]+u()*7-3.5)));
  const rev=day===29?today[i].revenue:qty*(505+Math.round(u()*175));
  result.push({id:eReceipt(k,i,day),k,i,day,type,seed:true,verified:true,text:effectSource[type],...eResult(base,qty,rev,cost)})
 }
 sampleLedger.set(k,result);
 return result
}
function eRows(key,span){
 const out=[],ids=new Set();
 function addRow(row){if(row.day>29-span&&!ids.has(row.id)){ids.add(row.id);out.push(row)}}
 inScope(key,k=>eSeed(k).forEach(addRow));
 for(let t of tasks)if(t.result&&t.owner.startsWith(key)&&t.stop>=0&&level(t.owner)===0){
  addRow({...t.result,k:t.owner,i:t.stop,day:29,type:t.kind,task:t.id,text:t.text,verified:t.state===2,review:t.state})
 }
 return out
}
function eSum(list){
 const a={count:0,qty:0,rev:0,bq:0,br:0,boxes:0,sales:0,cost:0,gross:0,net:0,win:0,loss:0};
 for(let x of list){
  if(!x.verified)continue;
  a.count++;a.qty+=x.qty;a.rev+=x.rev;a.bq+=x.base.bq;a.br+=x.base.br;
  a.cost+=x.cost;a.gross+=x.gross;
  if(x.net>0)a.win++;if(x.net<0)a.loss++
 }
 a.boxes=a.qty-a.bq;a.sales=eRound(a.rev-a.br);a.gross=eRound(a.gross);a.cost=eRound(a.cost);a.net=eRound(a.gross-a.cost);return a
}
function eGroup(list,group,scope){
 let units=new Map();
 for(let x of list){
  if(!x.verified)continue;
  let key=group==='type'?String(x.type):scope.length===5?String(x.i):x.k.slice(0,scope.length+1);
  if(!units.has(key))units.set(key,[]);
  units.get(key).push(x)
 }
 return Array.from(units,([key,v])=>({key,label:group==='type'?effectTypes[+key]:scope.length===5?outlet(scope,+key):nameOf(key),...eSum(v)}))
}
const eOpen=(k,i)=>tasks.find(t=>t.owner===k&&t.stop===i&&t.state===0&&!t.result);
function eOptions(selected,none=false){
 return (none?'<option value="-1">Uygulanmadı · ölçme</option>':'')+effectTypes.map((x,i)=>'<option value="'+i+'" '+(i===selected?'selected':'')+'>'+x+'</option>').join('')
}
function eTaskType(text='',fallback){
 return '<label>Aksiyon türü<select name="actType">'+eOptions(fallback??eKind(text))+'</select></label>'
}
function eVisitForm(v){
 const t=eOpen(p,v.i),type=t?.kind??(t?eKind(t.text):0);
 const b=t?.baseline||eBenchmark(p,v.i);
 return `<div class="measure"><div class="flex"><b>${ic('impact',18)} Aksiyon etkisi</b><button class="text" type="button" onclick="eToggleHelp()">Nasıl ölçülür?</button></div>
  ${t?'<p>'+esc(t.text)+'</p>':''}
  <small>Olağan sipariş · ${nf(b.bq,2)} koli / ${eMoney(b.br)}</small>
  <p id="visitMethod" hidden>Son dört benzer ziyaretin temsili ortalaması referans alınır. Her sipariş yalnızca bir aksiyona bağlanır. Sipariş alınmazsa gerçekleşen sıfırdır. Maliyet sahadaki ek harcamadır.</p>
  <div class="emeasurefields"><label>Uygulanan aksiyon<select id="vType" onchange="eVisitType()">${eOptions(type,true)}</select></label>
  <label>Ek maliyet (₺)<input id="vCost" type="number" min="0" step=".01" max="10000000" inputmode="decimal" required value="${eCost[type]}" oninput="totalOrder()"></label></div>
  <div id="vImpact"></div><small id="vMessage">Sipariş ve maliyet kontrol onayından sonra etki toplamına girer.</small></div>`
}
function eToggleHelp(){let el=$('#visitMethod');el.hidden=!el.hidden}
function eVisitType(){
 const type=+$('#vType').value;$('#vCost').disabled=type<0;$('#vCost').value=eCost[type]??0;totalOrder()
}
function eSnapshot(i,qty){
 let t=eOpen(p,i),b=t?.baseline||eBenchmark(p,i);
 return {...eResult(b,boxCount(qty),basketValue(qty),+$('#vCost').value),id:eReceipt(p,i)}
}
function eVisitPreview(qty){
 if(!$('#vImpact'))return;
 const active=+$('#vType').value>=0;
 $('#vMessage').hidden=!active;
 $('#vImpact').innerHTML=!active?'':!$('#vCost').checkValidity()?'<small>Ek maliyeti kontrol edin.</small>':eTriplet(eSnapshot(visitIndex,qty))
}
function eTriplet(x){
 return `<div class="etriple">${[['İlave koli',eQty(x.boxes),x.boxes],['Ek ciro',eShortMoney(x.sales),x.sales],['Net katkı',eShortMoney(x.net),x.net]].map(([title,value,raw])=>`<span><small>${title}</small><b class="${eClass(raw)}">${value}</b></span>`).join('')}</div>`
}
function eLinkVisit(i,qty){
 let kind=+$('#vType').value;if(kind<0)return null;
 let result=eSnapshot(i,qty);
 if(tasks.some(t=>t.result?.id===result.id))return null;
 let t=eOpen(p,i);
 if(!t){t={id:Date.now(),from:p,owner:p,stop:i,place:outlet(p,i),date:'29.12.2026',text:effectSource[kind]};tasks.unshift(t)}
 Object.assign(t,{kind,result,baseline:result.base,evidence:(result.qty?'Sipariş kaydı':'Siparişsiz ziyaret')+' · '+result.id,proof:'',state:1});
 save('tasks',tasks);return t
}
function eTaskFields(form,k,i,text){
 const kind=form.elements.actType?+form.elements.actType.value:eKind(text);
 return {kind,baseline:i>=0&&level(k)===0?eBenchmark(k,i):null}
}
function eTaskLine(t){
 const x=t.result;
 if(x)return `<button class="elink" onclick="eTaskDetail(${t.id})"><div class="flex"><b>${effectTypes[t.kind]}</b><span class="text">Etki detayı ›</span></div>${eTriplet(x)}<small>${t.state===2?'Onaylandı · Toplamlara dahil':'Onaylanana kadar toplam dışı'} · ${esc(x.id)}</small></button>`;
 let connected=tasks.filter(a=>a.parentId===t.id),closed=connected.filter(a=>a.state===2&&a.result);
 const total=eSum(closed.map(t=>({...t.result,verified:true})));
 return (t.kind!=null?'<small>'+effectTypes[t.kind]+'</small>':'')+(connected.length?`<p>${connected.length} bağlı aksiyon · ${total.count} onay · ${eQty(total.boxes)} koli · ${eTL(total.sales)} ciro · ${eTL(total.net)} net katkı</p>`:'')
}
function eTaskButton(t){
 if(t.result)return '';
 if(t.stop>=0&&t.owner.length===5){
  if(!route(t.owner)[t.stop].checked&&t.state===0)return `<button class="btn primary" onclick="jumpStop('${t.owner}',${t.stop})">Siparişle ölç</button>`;
  if(t.state===0)return `<button class="btn outline" onclick="eFollow(${t.id})">Takip sonucunu ölç</button>`;
 }else if(t.state===0)return `<button class="btn outline" onclick="eStart(${t.id})">Noktaya bağla</button>`;
 return ''
}
function eTaskDetail(id){
 const t=tasks.find(x=>x.id===id);
 if(!t?.result)return;
 eDetail({...t.result,k:t.owner,i:t.stop,day:29,type:t.kind,task:t.id,text:t.text,verified:t.state===2,review:t.state})
}


// A follow-up is a later, separate receipt. The preceding sale cannot be attributed retroactively.
function eFollow(id){
 const t=tasks.find(x=>x.id===id),b=t.baseline||eBenchmark(t.owner,t.stop),kind=t.kind??eKind(t.text);
 show('Takip sonucu',`<p>${esc(t.text)}</p><p class="muted">Önceki ziyareti saymadan yalnızca takipteki yeni sonucu girin. Bu kayıt satış defterine tekrar eklenmez.</p>
 <form id="eFollowForm" onsubmit="eSaveFollow(event,${id})">
 ${eTaskType(t.text,kind)}
 <div class="formula"><b>Referans</b> · ${nf(b.bq,2)} koli · ${eMoney(b.br)}<br>Dört benzer ziyaret · Marj ${pct(b.rate)}</div>
 <label>Yeni belge veya takip numarası<input name="receipt" autocomplete="off" maxlength="36" required pattern="[A-Za-z0-9][A-Za-z0-9_\\-]{2,35}" title="En az 3 karakter. Harf, rakam, tire veya alt çizgi." placeholder="Örn. TAKIP-018"></label>
 <div class="two"><label>Gerçekleşen koli<input name="qty" type="number" inputmode="numeric" required min="0" max="99999"></label><label>Net ciro (₺)<input name="rev" type="number" inputmode="decimal" required min="0" step=".01" max="1000000000"></label>
 <label>Katkı marjı (%)<input name="rate" type="number" inputmode="decimal" required min="-100" max="100" step=".01" value="${b.rate}"></label><label>Ek maliyet (₺)<input name="cost" type="number" inputmode="decimal" required min="0" step=".01" max="10000000" value="${eCost[kind]}"></label></div>
 <label>Saha sonucu<textarea name="note" required rows="2" maxlength="300"></textarea></label><div id="followDelta"></div>
 <button class="btn primary full">Kontrole gönder</button></form>`,eName(t.owner,t.stop));
 const f=$('#eFollowForm');f.oninput=()=>$('#followDelta').innerHTML=f.qty.value&&f.rev.value?eTriplet(eResult(b,+f.qty.value,+f.rev.value,+f.cost.value,+f.rate.value)):''
}
function eSaveFollow(e,id){
 e.preventDefault();const t=tasks.find(x=>x.id===id),f=e.target;
 if(!t||t.result||t.state!==0)return notice('Görev güncellendi. Tekrar açın.');
 const ref=f.receipt.value.trim().toUpperCase();
 if(/^S\d{2}-[0-9A-B]{5}-\d{2}$/.test(ref)||tasks.some(x=>x.result?.id===ref))return notice('Belge numarası başka bir kayda ait.');
 if(!f.note.value.trim())return notice('Takip açıklaması gerekli.');
 if(!+f.qty.value&&+f.rev.value)return notice('Sıfır koli için ciro sıfır olmalıdır.');
 const b=t.baseline||eBenchmark(t.owner,t.stop);
 t.kind=+f.actType.value;t.baseline=b;t.result={...eResult(b,+f.qty.value,+f.rev.value,+f.cost.value,+f.rate.value),id:ref,manual:true};
 t.state=1;t.proof='';t.evidence=f.note.value.trim();save('tasks',tasks);render();eTaskDetail(t.id)
}
function eReview(id){
 let t=tasks.find(x=>x.id===id),x=t.result;
 if(t.state===2)return eTaskDetail(id);
 if(t.state===1&&p===t.owner){eReviewJump=id;nav(p.slice(0,-1),n,'etki');return}
 const revise=t.state===0;
 show(revise?'Ölçümü düzelt':'Sonuç kontrolü',`<p>${esc(t.text)}</p><small>${eName(t.owner,t.stop)} · ${esc(x.id)}</small>
 ${eTriplet(x)}<div class="readout">${eFormula(x)}</div>
 <p>${esc(t.evidence||'')}</p>${t.proof?'<p>Kontrol notu · '+esc(t.proof)+'</p>':''}
 <form onsubmit="eDecide(event,${id},${t.state})">
 ${revise?eTaskType(t.text,t.kind)+`<label>Düzeltilen ek maliyet (₺)<input name="cost" required type="number" min="0" max="10000000" step=".01" value="${x.cost}"></label>`+(x.manual?`<div class="two"><label>Koli<input name="qty" required type="number" min="0" max="99999" value="${x.qty}"></label><label>Ciro (₺)<input name="rev" required type="number" min="0" max="1000000000" step=".01" value="${x.rev}"></label></div><label>Katkı marjı (%)<input type="number" name="rate" required min="-100" max="100" step=".01" value="${x.rate}"></label>`:''):''}
 <label>${revise?'Düzeltme':'Kontrol'} notu<textarea name="note" required rows="2" maxlength="300" placeholder="${revise?'Yapılan düzeltmeyi belirtin':'Belge ve ek maliyet kontrolü'}"></textarea></label>
 <div class="actions"><button class="btn primary">${revise?'Tekrar kontrole gönder':'Onayla ve toplama ekle'}</button>${revise?'':'<button class="btn outline" value="return">Düzeltmeye gönder</button>'}</div></form>`,nameOf(p)+' · '+roles[r])
}
let eReviewJump=null;
function eDecide(e,id,state){
 e.preventDefault();const f=e.target,t=tasks.find(a=>a.id===id),note=f.note.value.trim();
 if(!t||t.state!==state||!t.result||state===2)return notice('Bu görev değişti. Tekrar açın.');
 if(!t.owner.startsWith(p)||state===1&&p===t.owner)return notice('Kontrol için üst birime geçin.');
 if(!note)return notice('Not girin.');
 if(state===0){
  const x=t.result,qty=x.manual?+f.qty.value:x.qty,rev=x.manual?+f.rev.value:x.rev;
  if(!qty&&rev)return notice('Sıfır koli için ciro sıfır olmalıdır.');
  t.kind=+f.actType.value;
  Object.assign(x,eResult(x.base,qty,rev,+f.cost.value,x.manual?+f.rate.value:x.rate));
  t.state=1;t.evidence=note;t.proof=''
 }else{
  t.proof=note;t.state=e.submitter?.value==='return'?0:2;t.reviewer=p
 }
 save('tasks',tasks);
 if(t.state===2){eReset();nav(p,n,'etki');notice('Onaylandı. Tüm üst birimlerin sonuçları güncellendi.')}
 else{render(true);notice(t.state?'Kontrole gönderildi.':'Düzeltme bekleniyor.')}
}
let ePlanning;
function eStart(parent=0){
 const t=parent?tasks.find(x=>x.id===parent):null,k=t?.owner??p;
 ePlanning={parent,k};
 show('Aksiyonu planla',`<p class="muted">${parent?'Üst görev · '+esc(t.text):'Bekleyen bir ziyarete aksiyon atayın. Ek satış, bu noktaya kaydedilen siparişten ölçülür.'}</p>
 <form id="startAct" onsubmit="eAssign(event)">
 ${eTaskType(t?.text,t?.kind??0)}<div id="unitPicker"></div><div id="baselineBox"></div>
 <label>Uygulama notu<textarea name="extra" maxlength="220" rows="2" placeholder="İsteğe bağlı"></textarea></label>
 <button class="btn primary full" id="planNow">Aksiyonu ata</button></form>`,nameOf(k));
 ePick(k)
}
function ePick(k){
 let from=ePlanning.k;let q=k.padEnd(5,'0');
 ePlanning.owner=q;
 const options=route(q).filter(v=>!v.checked&&!eOpen(q,v.i));
 $('#unitPicker').innerHTML='<div class="epick">'+parents(q).slice(from.length,-1).map(a=>`<label>${effectUnit[level(a)]}<select onchange="ePick(this.value)">${children(a).map(b=>`<option value="${b}" ${q.startsWith(b)?'selected':''}>${nameOf(b)}</option>`).join('')}</select></label>`).join('')+'</div>'+
 (options.length?`<label>Satış noktası${choice('eStop','Satış noktası',options.map(v=>[v.i,outlet(q,v.i)+' · '+product(v.sku)]),'eShowBase()')}</label>`:'<p>Bu rotada boş ziyaret kalmadı. Görevleri veya başka bir ekibi kontrol edin.</p>');
 $('#planNow').disabled=!options.length;
 if(options.length)eShowBase();else $('#baselineBox').innerHTML=''
}
function eShowBase(){
 let b=eBenchmark(ePlanning.owner,+$('#eStop').value);
 $('#baselineBox').innerHTML=`<div class="formula">Dört benzer ziyaretin ortalaması<br><b>${nf(b.bq,2)} koli · ${eMoney(b.br)}</b><br>Bu referans atama anında sabitlenir.</div>`
}
function eAssign(e){
 e.preventDefault();
 if(!$('#eStop'))return;
 const f=e.target,k=ePlanning.owner,i=+$('#eStop').value,kind=+f.actType.value;
 if(eOpen(k,i)||route(k)[i].checked||!k.startsWith(p))return notice('Bu nokta başka bir aksiyona bağlandı.');
 const t={id:Date.now(),from:p,owner:k,stop:i,kind,place:outlet(k,i),date:'29.12.2026',text:[effectSource[kind],f.extra.value.trim()].filter(Boolean).join(' '),state:0,baseline:eBenchmark(k,i),parentId:ePlanning.parent};
 tasks.unshift(t);save('tasks',tasks);eReset();render();
 show('Aksiyon atandı',`<p>${esc(t.text)}</p><p>${subLabel(k)} · ${t.place}</p><div class="actions"><button class="btn primary" onclick="jumpStop('${k}',${i})">Ziyareti aç</button><button class="btn outline" onclick="${navstr(k,1,'gorev')}">Göreve git</button></div>`,effectTypes[kind])
}


// Shared dashboard, always rebuilt from the selected path and period.
let eView={},eCurrent=[],eFiltered=[],eLog=[];
const eColumns={net:'Net katkı',boxes:'İlave koli',sales:'Ek ciro'};
function eReset(){eView={scope:p,span:n,type:'',unit:'',sign:'',source:'',search:'',group:'type',by:'net',page:0,queue:false,sort:'date'}}
function eSummary(){
 const list=eRows(p,n),a=eSum(list),q=list.filter(x=>!x.verified).length;
 return `<button class="panel esummary" onclick="${navstr(p,n,'etki')}">
 <span class="esignal">${ic('impact',23)}</span><span><strong>Ham aksiyon farkı</strong><small>${nf(a.count)} onaylı · ${periods[n]}${q?' · '+q+' bekliyor':''}</small></span>
 <span><small>İlave koli</small><b>${eQty(a.boxes)}</b></span><span><small>Ek ciro</small><b>${eShortMoney(a.sales)}</b></span><span><small>Net katkı</small><b class="${eClass(a.net)}">${eShortMoney(a.net)}</b></span><span class="text">Ham sonuçlar</span></button><button class="ctgoto" onclick="${navstr(p,n,'kontrol')}">${ic('impact',18)} Kontrol grubuyla karşılaştır</button>`
}
function eSelector(id,title,values,value,handler){
 return `<select id="${id}" aria-label="${title}" onchange="${handler}">${values.map(([k,s])=>`<option value="${k}" ${String(k)===String(value)?'selected':''}>${s}</option>`).join('')}</select>`
}
function eDashboard(){
 if(eKeep&&eKeep.scope===p){eView=eKeep;eKeep=null}
 if(eView.scope!==p||eView.span!==n)eReset();
 eCurrent=eRows(p,n);
 const options=r?children(p).map(q=>[q,nameOf(q)]):arr(15,i=>[i,outlet(p,i)]);
 return `${ctrlMode()}<div class="effects">
 <div class="flex ehead"><div><h2>Ham aksiyon farkı</h2><small>${nameOf(p)} · ${periods[n]} · Temsili siparişler</small></div>
 <div><button class="text" onclick="eHelp()">${ic('info',16)} Yöntem</button><button class="btn primary" onclick="eStart()">${ic('plus',16)} Aksiyon ata</button></div></div>
 <div class="efilters">
 ${eSelector('effKind','Aksiyon türü',[['','Tüm aksiyonlar'],...effectTypes.map((s,i)=>[i,s])],eView.type,"eChange('type',this.value)")}
 ${eSelector('effUnit',effectUnit[r],[['',r?'Tüm alt birimler':'Tüm noktalar'],...options],eView.unit,"eChange('unit',this.value)")}
 ${eSelector('effSign','Net katkı durumu',[['','Tüm sonuçlar'],['win','Pozitif katkı'],['loss','Negatif katkı'],['same','Sıfır katkı']],eView.sign,"eChange('sign',this.value)")}
 ${eSelector('effSource','Kayıt kaynağı',[['','Tüm kayıtlar'],['field','Saha girişleri'],['demo','Örnek veriler']],eView.source,"eChange('source',this.value)")}
 <button class="text" onclick="eReset();eRefresh()">Filtreleri sıfırla</button></div>
 <div id="effectBody">${eContent()}</div></div>`
}
function eChange(field,value){
 eView[field]=value;eView.page=0;eView.search='';eView.queue=false;
 eRefresh()
}
function eRefresh(){if(tab==='etki')$('#view').innerHTML=eDashboard()}
function eContent(){
 const f=eView;
 const list=eFiltered=eCurrent.filter(x=>(!f.source||(f.source==='demo'?x.seed:!x.seed))&&(!f.type||x.type===+f.type)&&(!f.unit||(r?x.k.startsWith(f.unit):x.i===+f.unit))&&(!f.sign||(f.sign==='win'?x.net>0:f.sign==='loss'?x.net<0:x.net===0)));
 const a=eSum(list),pending=list.filter(x=>!x.verified),review=pending.length;
 const waiting=f.source==='demo'||f.sign?0:tasks.filter(t=>t.owner.startsWith(p)&&t.state===0&&!t.result&&t.stop>=0&&(!f.type||t.kind===+f.type)&&(!f.unit||(r?t.owner.startsWith(f.unit):t.stop===+f.unit))).length;
 const count=a.count,disabled=!count?'disabled':'';
 const b=a.count?eQty(a.boxes):'—',s=a.count?eShortMoney(a.sales):'—',c=a.count?eShortMoney(a.net):'—';
 return `<div class="metrics">
 ${stat('İlave koli',b,nf(a.qty)+' gerçekleşen · '+nf(a.bq,a.bq%1?2:0)+' baz',eClass(a.boxes))}
 ${stat('Ek ciro',s,'Referans '+(a.br<10000&&a.br%1?eMoney(a.br):cash(a.br)),eClass(a.sales))}
 ${stat('Net katkı',c,cash(a.cost)+' ek maliyet sonrası',eClass(a.net))}
 ${stat('Onaylı aksiyon',nf(count),nf(a.win)+' pozitif · '+nf(a.loss)+' negatif'+(count>a.win+a.loss?' · '+nf(count-a.win-a.loss)+' nötr':''))}
 </div>
 <div class="flex enote"><small>Her sonuç, o noktanın dört benzer ziyaretiyle karşılaştırılır. Kontrol düzeltmesi uygulanmadı.</small>
 <div class="equeue">${waiting?`<button class="text" onclick="${navstr(p,n,'gorev')}">${waiting} ölçüm bekliyor</button>`:''}<button class="eqbadge ${review?'due':''}" onclick="eQueue()" ${review?'':'disabled'}>${review} kontrol bekliyor ${review?'↓':''}</button></div></div>
 ${count?`<div class="egrid">
 <section class="panel padded eranking">
 <div class="flex"><h3>${r?['','Ekip sonuçları','Alan sonuçları','Bölge sonuçları','Ülke sonuçları','Grup sonuçları'][r]:'Satış noktalarım'}</h3>
 ${eSelector('effSort','Sıralama ölçüsü',Object.entries(eColumns),f.by,"eChange('by',this.value)")}</div>
 <div class="toggle egroup">${[['type','Aksiyon türü'],['scope',effectUnit[r]]].map(([key,label])=>`<button aria-pressed="${key===f.group}" class="${key===f.group?'on':''}" onclick="eChange('group','${key}')">${label}</button>`).join('')}</div>
 ${eRank(list)}
 </section>
 <section class="panel padded eaccount">
 <div class="flex"><h3>Net katkı hesabı</h3><button class="text" onclick="eHelp()">Ayrıntı</button></div>
 ${eFormula(a,true)}
 <div class="eresult"><small>Onaylı aksiyon başına net katkı</small><b class="${eClass(a.net)}">${eTL(a.net/count,true)}</b>
 <div class="ewins"><i style="width:${100*a.win/count}%"></i><i style="width:${100*a.loss/count}%"></i></div>
 <small>${pct(ratio(a.win,count))} pozitif katkı · ${nf(count-a.win-a.loss)} başa baş</small></div>
 </section></div>`:'<div class="panel padded empty">Bu seçimde onaylanmış aksiyon yok. Filtreleri değiştirebilir veya kontrol bekleyen kayıtları inceleyebilirsiniz.</div>'}
 <section class="panel padded ejournal" id="eJournal">
 <div class="flex"><h3>Aksiyon kayıtları</h3><button class="btn outline" onclick="eCSV()" ${f.queue?'disabled':disabled}>${ic('down',16)} CSV indir</button></div>
 <div class="elogcontrols"><div class="toggle"><button class="${f.queue?'':'on'}" onclick="eQueue(false)">Onaylı (${nf(count)})</button><button class="${f.queue?'on':''}" onclick="eQueue()">Bekleyen (${nf(review)})</button></div>
 <input type="search" aria-label="Kayıtlarda ara" placeholder="Nokta, temsilci, belge ara" value="${esc(f.search)}" oninput="eView.search=this.value;ePage(0)">
 ${eSelector('eLogSort','Kayıt sırası',[['date','En yeni'],['net','En yüksek katkı'],['loss','En düşük katkı'],['boxes','En fazla ilave koli'],['sales','En fazla ek ciro']],f.sort,'eView.sort=this.value;ePage(0)')}</div>
 <div id="eLedger">${eLedger()}</div></section>`
}
function eRank(list){
 const f=eView,by=f.by;
 const group=eGroup(list,f.group,p).sort((a,b)=>b[by]-a[by]);
 const high=Math.max(...group.map(x=>x[by]),0),low=Math.min(...group.map(x=>x[by]),0);
 const distance=high-low||1,axis=-100*low/distance;
 const measures=['boxes','sales','net'];
 return `<div class="eranks"><div class="erow ecols"><span>${f.group==='type'?'Aksiyon':effectUnit[r]}</span>${measures.map(key=>`<span class="${key===by?'echosen':''}">${eColumns[key]}${by===key?' ↓':''}</span>`).join('')}</div>${group.map(x=>{
  let v=x[by],percent=Math.abs(v)/distance*100;
  return `<button class="erow" onclick="eDrill('${x.key}')"><span class="erowtitle"><b>${x.label}</b><small>${nf(x.count)} aksiyon</small></span>
  ${measures.map(key=>`<span class="${key===by?'epicked ':''}${key==='net'||key===by?eClass(x[key]):''}"><small>${eColumns[key]}</small>${key==='boxes'?eQty(x[key]):eShortMoney(x[key])}</span>`).join('')}
  <span class="ebar" style="--axis:${axis}%"><i style="left:${v>=0?axis:axis-percent}%;width:${percent}%;background:${v>=0?'#068665':'#df3445'}"></i></span></button>`
 }).join('')}</div>
 <small>${f.group==='scope'&&r?'Alt birimin sonuçlarını açmak':'Kayıtları süzmek'} için bir satır seçin.</small>`
}
let eKeep=null;
function eDrill(key){
 if(eView.group==='scope'&&r){
  eKeep={...eView,scope:key,unit:'',page:0,search:'',queue:false};nav(key,n,'etki')
 }else{
  eChange(eView.group==='scope'?'unit':'type',key);
  $('#eJournal').scrollIntoView({block:'start'})
 }
}
function eFormula(x,total=false){
 const gross=x.gross,base=total?x.br:x.base.br;
 const line=(title,text,cls='')=>`<div><span>${title}</span><b class="${cls}">${text}</b></div>`;
 return `<div class="ecalc">
 ${line('Gerçekleşen ciro',eMoney(x.rev))}
 ${line('Referans ciro',eMoney(base))}
 ${line('Ek ciro',eTL(x.sales,true),eClass(x.sales))}
 ${!total?line('Marj · baz / gerçekleşen','%'+nf(x.base.rate,2)+' / %'+nf(x.rate,2)):''}
 ${line('Brüt katkı farkı',eTL(gross,true))}
 ${line('Ek maliyet',eMoney(x.cost))}
 ${line('Net katkı',eTL(x.net,true),eClass(x.net))}</div>`
}
function eQueue(on=true){
 eView.queue=on;eView.page=0;eView.search='';eRefresh();$('#eJournal').scrollIntoView({block:'start'})
}
function eLedger(){
 const f=eView,q=normalize(f.search.trim());
 eLog=eFiltered.filter(x=>x.verified!==f.queue&&(!q||normalize([eName(x.k,x.i),x.id,effectTypes[x.type],x.text].join(' ')).includes(q)))
 .sort((a,b)=>f.sort==='date'?b.day-a.day||Number(!!b.task)-Number(!!a.task)||((b.task||0)-(a.task||0)):f.sort==='loss'?a.net-b.net:b[f.sort]-a[f.sort]);
 f.page=Math.min(f.page,Math.max(0,Math.ceil(eLog.length/8)-1));const start=8*f.page,a=eSum(eLog);
 return `<small>${nf(eLog.length)} kayıt · ${f.queue?'Kontrol edilmeden toplama eklenmez':eQty(a.boxes)+' koli · '+eShortMoney(a.sales)+' ciro · '+eShortMoney(a.net)+' net'}</small>
 <div class="elogrow elabel"><span>Nokta / aksiyon</span><span>İlave koli</span><span>Ek ciro</span><span>Net katkı</span></div>
 ${eLog.slice(start,start+8).map((x,i)=>`<button class="elogrow" onclick="eDetail(eLog[${start+i}])">
 <span><b>${outlet(x.k,x.i)} · ${effectTypes[x.type]}</b><small>${eDay(x.day)} · ${r?nameOf(x.k)+' · ':''}${esc(x.id)}${x.seed?' · Örnek':x.verified?' · Onaylı':x.review?' · Kontrolde':' · Düzeltme'}</small></span>
 <span><small>İlave koli</small>${eQty(x.boxes)}</span><span><small>Ek ciro</small>${eShortMoney(x.sales)}</span><span class="${eClass(x.net)}"><small>Net katkı</small>${eShortMoney(x.net)} ›</span></button>`).join('')||'<p class="empty">Eşleşen kayıt bulunamadı.</p>'}
 <div class="flex pages"><button class="btn outline" onclick="ePage(${f.page-1},true)" ${start?'':'disabled'}>Önceki</button><small>${f.page+1} / ${nf(Math.max(1,Math.ceil(eLog.length/8)))}</small>
 <button class="btn outline" onclick="ePage(${f.page+1},true)" ${start+8>=eLog.length?'disabled':''}>Sonraki</button></div>`
}
function ePage(page,top=false){
 eView.page=page;$('#eLedger').innerHTML=eLedger();if(top)$('#eJournal').scrollIntoView({block:'start'})
}

function eDetail(x){
 const t=x.task&&tasks.find(a=>a.id===x.task),b=x.base;
 const source=x.seed?'Örnek kayıt':x.manual?'Takip belgesi':'Ziyaret kaydı';
 const order=x.day===29&&!x.manual?route(x.k)[x.i]:null;
 const label=x.verified?'Onaylı':x.review?'Kontrol bekliyor':'Düzeltme bekliyor';
 show(outlet(x.k,x.i),`<div class="flex"><span class="badge ${x.verified?'good':'waiting'}">${label}</span><small>${source} · ${esc(x.id)}</small></div>
 <p>${esc(x.text)}</p><small>${subLabel(x.k)}</small>
 ${eTriplet(x)}
 ${x.verified?`<button class="text" onclick="ctrlLocate('${x.k}',${x.day},'${esc(x.id)}')">Kontrol eşleşmesini gör</button>`:''}
 ${order?.suggested?`<p class="muted">Önerilen sepet · ${boxCount(order.suggested)} koli / ${eMoney(basketValue(order.suggested))}</p>`:''}
 <div class="ecompare"><span>Gerçekleşen<b>${nf(x.qty)} koli</b></span><span>Referans<b>${nf(b.bq,2)} koli</b></span><span>İlave<b>${eQty(x.boxes)} koli</b></span></div>
 ${eFormula(x)}
 <details><summary>Referans alınan dört ziyaret ${ic('more')}</summary><p class="muted">Aynı satış noktasının benzer ziyaretlerinden oluşturulan temsili siparişler. Sıfır siparişler dahildir.</p>
 ${b.history.map((h,i)=>`<div class="flex sku"><span>${i+1}. ziyaret</span><span>${h.qty} koli</span><b>${eMoney(h.rev)}</b></div>`).join('')}</details>
 ${t?.evidence?'<p><b>Saha sonucu</b> · '+esc(t.evidence)+'</p>':''}
 ${t?.proof?'<p><b>'+nameOf(t.reviewer)+' kontrolü</b> · '+esc(t.proof)+'</p>':''}
 <div class="actions">
 ${!x.verified?`<button class="btn primary" onclick="eReview(${x.task})">${x.review?(p===x.k?'Şef kontrolüne geç':'Kontrol et'):'Düzelt'}</button>`:''}
 ${x.day===29&&!x.manual?`<button class="btn outline" onclick="jumpStop('${x.k}',${x.i})">Ziyaret kaydı</button>`:''}
 ${r?`<button class="btn outline" onclick="${navstr(x.k,n,'etki')}">Temsilci sonuçları</button>`:''}
 <button class="text" onclick="eHelp()">Ölçüm yöntemi</button></div>`,effectTypes[x.type]+' · '+eDay(x.day)+' 2026',true)
}
function eHelp(){
 show('Ham fark nasıl ölçülür?',`<p>Bir satış noktasında aksiyon sonrası tek bir sipariş veya siparişsiz ziyaret izlenir. Farkın tamamı aksiyondan kaynaklanmayabilir. Kampanya, mevsim, stok ve fiyat değişimleri de sonucu etkiler.</p>
 <div class="formula"><b>İlave koli</b> = Gerçekleşen koli − Referans koli<br><b>Ek ciro</b> = Net ciro − Referans ciro<br><b>Net katkı</b> = Gerçekleşen ciro × gerçekleşen katkı marjı − referans ciro × referans katkı marjı − ek maliyet</div>
 <h3>Referans ve maliyet</h3><p>Referans, aynı noktanın dört benzer ziyaretindeki koli ve ciro ortalamasıdır. Bu nedenle ilave koli kesirli olabilir. Farklı ambalajlar kendi fiziksel kolileriyle sayılır. İade ve indirimler net ciroya yansıtılmış kabul edilir. Ek maliyete yalnızca marja dahil olmayan ilave giderleri girin.</p>
 <h3>Onay ve kapsam</h3><p>Bir belge tek aksiyona bağlanır. Toplamlara yalnızca onaylı kayıtlar girer. Siparişsiz sonuçlar ve negatif katkılar korunur. Birimlerden yukarı doğru, kayıtların kuruşa yuvarlanmış net katkıları toplanır. Ana görevler ikinci kez sayılmaz.</p>
 <p>Filtreler işlem tarihine göre çalışır. CSV, seçili filtreler ve aramaya uyan onaylı kayıtları içerir. Bekleyen ölçümler onaydan sonra aktarılır. Satış toplamları zaten siparişi içerir. Ek ciroyu toplam satışa tekrar eklemeyin.</p>
 <h3>Demo sınırları</h3><p>Geçmiş karşılaştırmalar, marjlar, varsayılan ek maliyetler ve örnek aksiyonlar temsili verilerdir. Yeni ziyaretler bu tarayıcıdaki kayıtları kullanır. Takip belgeleri elle girilir. Gerçek etkiyi sınamak için benzer noktalarda kontrol grubuyla pilot gerekir.</p>`,'DBH · Ölçüm yöntemi',true)
}
function eCSVText(records){
 const fmt=v=>v.toFixed(2).replace('.',',');
 const lines=[['Tarih','Belge','Ülke','Bölge','Alan','Ekip','Temsilci','Nokta','Aksiyon türü','Görev','Kaynak','Koli','Referans koli','İlave koli','Ciro TL','Referans TL','Ek ciro TL','Marj %','Referans marj %','Brüt katkı farkı TL','Ek maliyet TL','Net katkı TL','Kontrol eden birim']];
 for(let x of records)lines.push([x.day+'.12.2026',x.id,...parents(x.k).slice(1).map(nameOf),outlet(x.k,x.i),effectTypes[x.type],x.text,x.seed?'Örnek':x.manual?'Takip':'Ziyaret',x.qty,...[x.base.bq,x.boxes,x.rev,x.base.br,x.sales,x.rate,x.base.rate,x.gross,x.cost,x.net].map(fmt),x.seed?'Demo':nameOf(tasks.find(t=>t.id===x.task).reviewer)]);
 const quote=s=>'"'+String(s).replaceAll('"','""')+'"';
 const csv=lines.map(row=>row.map((v,i)=>quote(i<=10&&/^\s*[=+@-]/.test(v)?"'"+v:v)).join(';')).join('\r\n');
 return csv
}
function eCSV(){
 const records=eLog.filter(x=>x.verified);
 if(!records.length)return notice('Dışa aktarılabilecek onaylı sonuç yok.');
 const csv=eCSVText(records);
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8;'}));a.download='DBH_Aksiyon_Etkisi_'+nameOf(p)+'_'+n+'gun.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500)
}
function eAnswer(k,span,text){
 const list=eRows(k,span),total=eSum(list),by=/koli/.test(text)?'boxes':/ciro/.test(text)?'sales':'net';
 const rank=eGroup(list,'type',k).sort((a,b)=>/dusuk|zarar|kayip/.test(text)?a[by]-b[by]:b[by]-a[by]);
 return `<b>${nameOf(k)} · ${periods[span]} · ${nf(total.count)} onaylı</b>${eTriplet(total)}
 <p>${eColumns[by]} sıralaması · İlk 3</p>
 ${rank.slice(0,3).map(x=>`<div class="flex botrow"><b>${x.label}</b><span>${by==='boxes'?eQty(x.boxes)+' koli':eShortMoney(x[by])}</span></div>`).join('')}
 <small>Referans ziyaretlere göre ölçülen fark. Nedensellik kanıtlanmadı.</small><br><button class="text" onclick="eReset();${navstr(k,span,'etki')}">Aksiyon etkisini aç</button>`
}

function eVisitBacklink(k,i){
 const t=tasks.find(x=>x.owner===k&&x.stop===i&&x.result?.id===eReceipt(k,i));
 const seed=eSeed(k).some(x=>x.id===eReceipt(k,i));
 if(!t&&!seed)return '';
 return `<button class="btn outline full" onclick="${t?'eTaskDetail('+t.id+')':'eSeedDetail('+i+')'}">Aksiyon etkisini gör</button>`
}
function eSeedDetail(i){eDetail(eSeed(p).find(x=>x.id===eReceipt(p,i)))}

