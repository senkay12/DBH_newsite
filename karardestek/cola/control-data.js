'use strict';
// Matched before/after estimates. All calculations are per receipt before aggregation.
// The outcome and cost are deliberately absent from the matching variables.
const ctrlKinds=effectTypes;
const ctrlDay=86400000, ctrlDate=t=>new Date(t*ctrlDay).toISOString().slice(0,10);
const ctrlNow=Date.UTC(2026,11,29)/ctrlDay;
const ctrlNice=d=>ctrlDate(d).split('-').reverse().join('.');
const ctrlState={source:'demo',limit:25,type:'',unit:'',group:'type',metric:'sales',search:'',status:'',page:0};
let ctrlPilot=null,ctrlMemo=new Map(),ctrlDisplay=[],ctrlLog=[];
function ctrlClear(){ctrlMemo.clear()}
function ctrlTrend(prev,base){return 100*(base-prev)/prev}
function ctrlDelta(a){
 const boxes=eRound(a.qty-a.bq),sales=eRound(a.rev-a.br),gross=eRound((a.rev*a.rate-a.br*a.brate)/100);
 return {boxes,sales,gross}
}
function ctrlPair(a,b,reason=''){
 const raw=ctrlDelta(a);
 if(!b)return {a,b:null,reason,raw};
 const ref=ctrlDelta(b);
 const boxes=eRound(raw.boxes-ref.boxes),sales=eRound(raw.sales-ref.sales),gross=eRound(raw.gross-ref.gross),net=eRound(gross-a.cost);
 return {a,b,raw,ref,boxes,sales,gross,net,trend:Math.abs(a.trend-b.trend),gap:Math.max(Math.abs(b.bq/a.bq-1),Math.abs(b.br/a.br-1))*100}
}
const ctrlKey=x=>[x.date,x.k.slice(0,4),x.channel,x.promo].join('|');
function ctrlMatch(treated,pool,limit){
 // Stable one-to-one nearest-neighbour matching. Recompute only when the cohort or caliper changes.
 const buckets=new Map(),tol=limit/100;
 for(const c of pool){
  const key=ctrlKey(c);
  if(!buckets.has(key))buckets.set(key,[]);
  buckets.get(key).push(c)
 }
 const order=(x,y)=>x.id<y.id?-1:x.id>y.id?1:0;
 const used=new Set(),outputs=[];
 for(const a of [...treated].sort(order)){
  const candidates=buckets.get(ctrlKey(a))||[];
  let winner=null,best=Infinity,available=false,within=false;
  for(const b of candidates){
   if(a.point===b.point)continue;
   available=true;
   const q=Math.abs(b.bq/a.bq-1),rev=Math.abs(b.br/a.br-1),trend=Math.abs(b.trend-a.trend)/100;
   if(q>tol+1e-10||rev>tol+1e-10||trend>.2+1e-10)continue;
   within=true;
   if(used.has(b.point))continue;
   const score=q+rev+trend;
   if(score<best||score===best&&b.id<winner.id){best=score;winner=b}
  }
  if(winner)used.add(winner.point);
  outputs.push(ctrlPair(a,winner,!available?'Aynı gün, ekip, kanal ve kampanyada kontrol yok':!within?'Baz satış veya ön eğilim sınırı aşıldı':'Uygun kontrol başka bir noktaya ayrıldı'))
 }
 return outputs
}
function ctrlTotal(pairs){
 const t={count:0,total:pairs.length,excludedCost:0,cost:0,boxes:0,sales:0,gross:0,net:0,rawBoxes:0,rawSales:0,rawGross:0,refBoxes:0,refSales:0,refGross:0,aq:0,ar:0,abq:0,abr:0,bq:0,br:0,bbq:0,bbr:0,gap:0,trend:0,positive:0};
 const stores=new Set(),controls=new Set();
 for(const row of pairs){
  if(!row.b){t.excludedCost+=row.a.cost;continue}
  const {a,b,raw,ref}=row;t.count++;stores.add(a.point);controls.add(b.point);
  t.cost+=a.cost;t.gap+=row.gap;t.trend+=row.trend;if(row.net>0)t.positive++;
  t.aq+=a.qty;t.ar+=a.rev;t.abq+=a.bq;t.abr+=a.br;t.bq+=b.qty;t.br+=b.rev;t.bbq+=b.bq;t.bbr+=b.br;
  t.rawBoxes+=raw.boxes;t.rawSales+=raw.sales;t.rawGross+=raw.gross;
  t.refBoxes+=ref.boxes;t.refSales+=ref.sales;t.refGross+=ref.gross;
  for(const key of ['boxes','sales','gross','net'])t[key]+=row[key]
 }
 for(const key of Object.keys(t))t[key]=eRound(t[key]);
 t.points=stores.size;t.controls=controls.size;t.unmatched=t.total-t.count;
 t.cover=t.total?t.count*100/t.total:null;
 return t
}
function ctrlGroup(pairs,scope,group){
 const groups=new Map();
 for(let pair of pairs){
  const a=pair.a,key=group==='type'?String(a.type):scope.length===5?a.point:a.k.slice(0,scope.length+1);
  if(!groups.has(key))groups.set(key,[]);groups.get(key).push(pair)
 }
 return [...groups].map(([key,rows])=>({key,label:group==='type'?ctrlKinds[+key]:scope.length===5?rows[0].a.name:nameOf(key),...ctrlTotal(rows)}))
}
// Demo controls use only outlets without any recorded treatment over the full demo window.
// Matching is performed within team and day before applying any dashboard filters.
function ctrlDemoPoint(k,i,day,base){
 const point=k+'-'+i,profileSeed=parseInt(k,16)*127+i*313;
 const channel=k==='00000'?(/Kafe/.test(outlet(k,i))?'Kafe':/Büfe/.test(outlet(k,i))?'Büfe':'Market'):['Market','Market','Büfe','Kafe'][profileSeed%4];
 const promo=(profileSeed*37+day)%7===0?'Yerel':'Yok';
 const prev=(base.history[0].qty+base.history[1].qty)/2,recent=(base.history[2].qty+base.history[3].qty)/2;
 return {k,i,name:outlet(k,i),point,date:ctrlNow-29+day,channel,promo,bq:base.bq,br:base.br,brate:base.rate,trend:ctrlTrend(prev,recent)}
}
function ctrlDemoTeam(team,limit){
 const memo=team+'|'+limit;
 if(ctrlMemo.has(memo))return ctrlMemo.get(memo);
 const blocked=new Set(),batches=new Map(),result=[];
 for(const a of eRows(team,28)){
  blocked.add(a.k+'-'+a.i);
  if(!a.verified)continue;
  if(!batches.has(a.day))batches.set(a.day,[]);
  batches.get(a.day).push({...ctrlDemoPoint(a.k,a.i,a.day,a.base),id:a.id,qty:a.qty,rev:a.rev,rate:a.rate,cost:a.cost,type:a.type,original:a,local:!a.seed})
 }
 for(const t of tasks)if(t.owner.startsWith(team)&&t.stop>=0)blocked.add(t.owner+'-'+t.stop);
 const eligible=[];
 for(const k of children(team)){
  const stops=route(k);
  for(const v of stops)if(!blocked.has(k+'-'+v.i)&&!visits[k+'_'+v.i])eligible.push({k,v})
 }
 for(const [day,treated] of batches){
  const pool=[];
  for(const {k,v} of eligible){
   if(day===29&&!v.checked)continue;
   const i=v.i,b=eBenchmark(k,i,day),seed=profile(k).s*8219+i*151+day*867,u=rand(seed);
   const qty=day===29?boxCount(v.qty):Math.max(0,Math.round(b.bq*(1.02+.09*Math.sin(day*.4))+(u()-.5)*5));
   const rev=day===29?v.revenue:Math.round(qty*b.br/b.bq*(.96+u()*.15));
   pool.push({...ctrlDemoPoint(k,i,day,b),id:eReceipt(k,i,day),qty,rev,rate:b.rate,cost:0})
  }
  const counts=new Map();
  for(const x of treated)counts.set(x.point,(counts.get(x.point)||0)+1);
  const singles=treated.filter(x=>counts.get(x.point)===1);
  result.push(...ctrlMatch(singles,pool,limit));
  for(const x of treated)if(counts.get(x.point)>1)result.push(ctrlPair(x,null,'Aynı gün ve noktada birden fazla aksiyon var'))
 }
 ctrlMemo.set(memo,result);return result
}
function ctrlPairs(scope,days,source=ctrlState.source,limit=ctrlState.limit){
 const from=(source==='pilot'&&ctrlPilot?ctrlPilot.end:ctrlNow)-days;
 if(source==='pilot'&&ctrlPilot){
  if(!ctrlPilot.matches.has(limit))ctrlPilot.matches.set(limit,ctrlMatch(ctrlPilot.actions,ctrlPilot.controls,limit));
  return ctrlPilot.matches.get(limit).filter(x=>x.a.k.startsWith(scope)&&x.a.date>from)
 }
 const out=[];
 function walk(k){
  if(k.length<4){children(k).forEach(walk);return}
  for(const x of ctrlDemoTeam(k.slice(0,4),limit))if(x.a.k.startsWith(scope)&&x.a.date>from&&(source!=='field'||x.a.local))out.push(x)
 }
 walk(scope);return out
}
const ctrlHeader='tarih;temsilci_kodu;nokta_id;kanal;kampanya;grup;aksiyon;eski_koli;baz_koli;baz_ciro;baz_marj;son_koli;son_ciro;son_marj;ek_maliyet';
const ctrlExample=ctrlHeader+`
2026-12-29;T00000;AM01;Market;Yok;A;Akıllı sipariş;9;10;6000;20;16;9600;20;100
2026-12-29;T00001;KM01;Market;Yok;K;;9;10;6000;20;12;7200;20;0
2026-12-29;T00002;AB02;Büfe;Yok;A;Raf tamamlama;5;5;2500;22;7;3500;22;100
2026-12-29;T00003;KB02;Büfe;Yok;K;;5;5;2550;22;8;4050;22;0
2026-12-29;T00004;AK03;Kafe;Yok;A;Ek ziyaret;4;4;2500;25;6;3750;25;120
2026-12-29;T00010;AM04;Market;Yok;A;Soğutucu düzeni;9;9;4500;20;11;5500;20;70
2026-12-29;T00011;KM04;Market;Yok;K;;10;10;5000;20;11;5500;20;0`;
function ctrlReadLine(line){
 const a=[];let word='',quote=false;
 for(let i=0;i<line.length;i++){
  let c=line[i];if(c==='"'){if(quote&&line[i+1]==='"'){word+='"';i++}else quote=!quote}
  else if(!quote&&c===';'){a.push(word.trim());word=''}else word+=c
 }
 if(quote)throw Error('Kapanmamış tırnak işareti.');
 a.push(word.trim());return a
}
function ctrlParse(source){
 const lines=source.replace(/^\uFEFF/,'').trim().split(/\r?\n/);
 if(ctrlReadLine(lines[0]).join(';')!==ctrlHeader)throw Error('Başlık şablonla aynı olmalı. UTF-8 ve noktalı virgül kullanın.');
 const unique=new Set(),actions=[],controls=[];let end=-Infinity,start=Infinity;
 for(let i=1;i<lines.length;i++){
  if(!lines[i].trim())continue;
  try{
   const cells=ctrlReadLine(lines[i]);
   if(cells.length!==15)throw Error('15 sütun bekleniyor.');
   const [date,owner,id,chan,promo,group,action]=cells;
   const k=owner.replace(/^T/i,'').toLowerCase(),time=Date.parse(date+'T00:00:00Z')/ctrlDay;
   if(!Number.isFinite(time)||ctrlDate(time)!==date||!/^20\d\d-\d\d-\d\d$/.test(date))throw Error('Tarih YYYY-AA-GG biçiminde olmalı.');
   if(k.length!==5||!valid(k))throw Error('Temsilci kodunu eşleştirme listesinden seçin.');
   if(!id||!chan||!promo||[id,chan,promo].some(x=>x.length>80||/[|\u0000-\u001f]/.test(x)))throw Error('Nokta kodu, kanal ve kampanya zorunludur. Kampanya yoksa Yok yazın.');
   const point=id.toLocaleUpperCase('tr');
   if(unique.has(point))throw Error('Her satış noktası pilotta yalnız bir kez bulunabilir.');
   unique.add(point);
   const type=ctrlKinds.findIndex(x=>normalize(x)===normalize(action));
   if(group!=='A'&&group!=='K'||group==='A'&&type<0||group==='K'&&action)throw Error('A için listeden aksiyon adı girin. K için aksiyon boş olmalı.');
   const numeric=(index,min,max=1e9)=>{
    const raw=cells[index];
    if(!/^-?\d+(?:[,.]\d{1,2})?$/.test(raw))throw Error(ctrlHeader.split(';')[index]+' sayısal olmalı. En çok iki ondalık kullanın.');
    const value=Number(raw.replace(',','.'));
    if(value<min||value>max)throw Error(ctrlHeader.split(';')[index]+' sınır dışında.');return value
   };
   const old=numeric(7,.01),bq=numeric(8,.01),br=numeric(9,.01),brate=numeric(10,-100,100),qty=numeric(11,0),rev=numeric(12,0),rate=numeric(13,-100,100),cost=numeric(14,0);
   if(group==='K'&&cost!==0)throw Error('Kontrolün ek maliyeti sıfır olmalı.');
   if(!qty&&rev)throw Error('Sıfır koliyle pozitif ciro girilemez.');
   end=Math.max(end,time);start=Math.min(start,time);
   const x={id,point,name:id,k,channel:chan.toLocaleLowerCase('tr'),promo:promo.toLocaleLowerCase('tr'),type,qty,rev,rate,cost,bq,br,brate,date:time,trend:ctrlTrend(old,bq),imported:true};
   (group==='A'?actions:controls).push(x)
  }catch(err){throw Error('Satır '+(i+1)+' · '+err.message)}
 }
 if(!actions.length||!controls.length)throw Error('En az bir aksiyon ve bir kontrol noktası gerekli.');
 if(end-start>=28)throw Error('Bu pilot için en fazla 28 ardışık günlük bir kesit yükleyin.');
 return {actions,controls,start,end,matches:new Map()}
}
function ctrlEscape(value){
 let s=String(value);
 if(typeof value==='string'&&/^\s*[=+\-@]/.test(s))s="'"+s;
 if(typeof value==='number')s=s.replace('.',',');
 return '"'+s.replaceAll('"','""')+'"'
}
const ctrlCSV=rows=>rows.map(row=>row.map(ctrlEscape).join(';')).join('\r\n');
function ctrlUnits(){
 const rows=[['temsilci_kodu','ülke','bölge','alan','ekip','temsilci']];
 inScope('',k=>rows.push(['T'+k.toUpperCase(),...parents(k).slice(1).map(nameOf)]));
 return ctrlCSV(rows)
}
function ctrlDownload(name,csv){
 const a=document.createElement('a');a.download=name;
 a.href=URL.createObjectURL(new Blob(['\uFEFF'+csv],{type:'text/csv;charset=utf-8'}));
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
}
function ctrlReport(list,restricted=null){
 const meta=['Kayıt','Son gün','Temsilci kodu','Ülke','Bölge','Alan','Ekip','Temsilci','Aksiyon','Nokta','Kanal','Kampanya','Kontrol noktası','Durum','Baz fark sınırı %'];
 const fields=['Baz koli','Son koli','Baz ciro','Son ciro','Baz marj %','Son marj %','Ön eğilim %'];
 const lines=[[...meta,...fields.map(x=>'A '+x),...fields.map(x=>'K '+x),'Ham koli','Kontrol koli değişimi','İlave koli','Ham ciro farkı','Kontrol ciro değişimi','Ek ciro','Ham brüt katkı farkı','Kontrol katkı değişimi','Ek maliyet','Net katkı']];
 const row=v=>[v.bq,v.qty,v.br,v.rev,v.brate,v.rate,eRound(v.trend)];
 for(let x of list){
  const {a,b}=x;
  lines.push([a.imported?'CSV':a.local?'Saha girişi / demo kontrol':'Demo',ctrlDate(a.date),'T'+a.k.toUpperCase(),...parents(a.k).slice(1).map(nameOf),ctrlKinds[a.type],a.name,a.channel,a.promo,b&&restricted&&b.k!==restricted?'Aynı ekipteki kontrol':(b?.name??''),x.reason||'Eşleşti',ctrlState.limit,...row(a),...(b?row(b):Array(7).fill('')),x.raw.boxes,x.ref?.boxes??'',x.boxes??'',x.raw.sales,x.ref?.sales??'',x.sales??'',x.raw.gross,x.ref?.gross??'',a.cost,x.net??''])
 }
 return ctrlCSV(lines)
}
