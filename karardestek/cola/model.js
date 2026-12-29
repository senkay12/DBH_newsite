'use strict';
const roles=['Satış Elemanı','Saha Satış Şefi','Alan Satış Müdürü','Bölge Müdürü','Ülke Müdürü','CEO'];
const descriptions=['Günlük rota, ziyaretler ve siparişler','Ekip performansı ve saha öncelikleri','Satış noktaları, raf ve soğutucu takibi','Alan karşılaştırması ve dağıtım kalitesi','Bölgesel büyüme ve kârlılık','12 ülkede satış ve stratejik fırsatlar'];
const markets=['Türkiye','Pakistan','Kazakistan','Irak','Özbekistan','Azerbaycan','Kırgızistan','Bangladeş','Ürdün','Tacikistan','Türkmenistan','Suriye'];
const regions=['Akdeniz','Marmara','Ege','İç Anadolu','Karadeniz','Doğu Anadolu','Güneydoğu'];
const areas=['Antalya|Adana|Mersin|Hatay','İstanbul|Bursa|Kocaeli|Edirne','İzmir|Aydın|Muğla|Denizli','Ankara|Konya|Kayseri|Eskişehir','Samsun|Trabzon|Ordu|Rize','Erzurum|Van|Malatya|Elazığ','Gaziantep|Mardin|Diyarbakır|Şanlıurfa'].map(x=>x.split('|'));
const teams=['Muratpaşa','Konyaaltı','Kepez','Lara'];
const people=['Ece Yılmaz','Can Demir','Mert Aydın','Selin Kaya','Bora Ergin','Derya Yalçın'];
const shops=['Akdeniz Market','Deniz Büfe','Çınar Gıda','Park Kafe','Yıldız Market','Köşe Büfe','Ada Market','Nar Gıda','Liman Kafe','Kent Market','Güneş Market','Sahil Büfe','Mavi Kafe','Bahar Market','Palmiye Gıda'];
const skus=[['Coca-Cola',330,24,32],['Coca-Cola Zero',330,24,32],['Fanta',1000,12,41],['Sprite',1000,12,40],['Coca-Cola',2500,6,69],['Fanta',330,24,31]];
const reasons=['Stok yeterli','Fiyat itirazı','Yetkili yok','Kredi blokajı'];
const arr=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));
const def=r=>'0'.repeat(5-r), level=p=>5-p.length;
const scope=p=>['CCI Grubu',markets[+p[0]],p[0]==='0'?regions[p[1]]:['Merkez','Kuzey','Güney','Batı','Doğu'][p[1]],p[0]==='0'?areas[p[1]]?.[p[2]]:'Alan '+(+p[2]+1),p.startsWith('000')?teams[p[3]]:'Ekip '+(+p[3]+1),p.startsWith('0000')?people[p[4]]:'Temsilci '+p.toUpperCase()][p.length];
// Single-character domain key per level. A/B are market indices 10 and 11.
const country=p=>parseInt(p[0],16);
const nameOf=p=>p.length===1?markets[country(p)]:scope(p);
const count=p=>[12,[7,5,4,4,4,3,2,4,2,2,2,2][country(p)],p[0]==='0'?4:3,p[0]==='0'?4:3,6,0][p.length];
const children=p=>arr(count(p),i=>p+i.toString(16));
const parents=p=>arr(p.length+1,i=>p.slice(0,i));
const valid=p=>/^[0-9ab]{0,5}$/.test(p)&&parents(p).slice(1).every(x=>parseInt(x.at(-1),16)<count(x.slice(0,-1)));
const outlet=(p,i)=>p==='00000'?shops[i]:'Nokta '+p.toUpperCase()+'–'+String(i+1).padStart(2,'0');
const product=j=>skus[j][0]+' '+(skus[j][1]<1000?skus[j][1]+' ml':String(skus[j][1]/1000).replace('.',',')+' L');
const read=(k,f)=>{try{return JSON.parse(localStorage.getItem('cci4'+k))??f}catch{return f}};
let visits=read('visits',{}),tasks=read('tasks',[]),star=read('star',-1);
function save(k,x){if(k==='visits'||k==='tasks')ctrlClear();try{localStorage.setItem('cci4'+k,JSON.stringify(x))}catch{notice('Bu tarayıcıda değişiklikler yalnızca oturum boyunca korunur.')}}
function rand(s){let v=(s^3266599)>>>0;return ()=>{v=(Math.imul(v,1664525)+1013904223)>>>0;v^=v>>>11;return (v>>>0)/4294967296}}
const effects=[-.04,.08,-.10,-.015,.13,.04,-.03,.06,-.08,.11,.015,-.05];
function profile(p){
 const s=parseInt(p,16)+1,r=rand(s*997);
 const effect=effects[country(p)]+(p[0]==='0'?[-.095,.07,-.04,.04,-.02,.09,.005][p[1]]:0)+(r()-.5)*.22;
 return {s,effect,price:.9+r()*.22,rate:.69+r()*.20,scale:.76+r()*.58,margin:.17+r()*.1}
}
function route(p){
 const {s,effect,rate}=profile(p),r=rand(s*761),done=p==='00000'?10:8+Math.floor(r()*5);
 return arr(15,i=>{
  let sku=(i+2)%6,checked=i<done,ok=p==='00000'?![2,6,8].includes(i):r()<rate+effect*.4;
  let qty=arr(6,j=>checked&&ok&&r()>.32?1+Math.floor(r()*4):0);
  if(checked&&ok&&!qty.some(Boolean))qty[0]=3;
  let v={i,sku,checked,qty,why:checked&&!ok?(p==='00000'?(i===8?1:0):Math.floor(r()*4)):-1,
   shelf:6-Math.floor(r()*1.36),cold:10-Math.floor(r()*3),age:3+Math.floor(r()*9),cycle:5+Math.floor(r()*3),stock:Math.floor(r()*5),need:3+Math.floor(r()*6)};
  if(p!=='00000'){
   const store=rand((s*7919+i*3571)*417);v.sku=Math.floor(store()*6);v.need=3+Math.round((.2+store()**3)*14*768/(skus[v.sku][2]*skus[v.sku][3]));v.cycle=3+Math.floor(store()*6);v.age=2+Math.floor(store()*14);v.stock=Math.floor(store()*v.need);
  }
  if(p==='00000'&&i===10) Object.assign(v,{sku:1,shelf:5,age:13,cycle:6,stock:0,need:8});
  if(p==='00000'&&i===11) Object.assign(v,{sku:0,age:9,cycle:6,stock:2,need:7});
  Object.assign(v,visits[p+'_'+i]);
  v.revenue=v.qty.reduce((a,q,j)=>a+q*skus[j][2]*skus[j][3],0);
  v.liters=v.qty.reduce((a,q,j)=>a+q*skus[j][2]*skus[j][1]/1000,0);
  v.lines=v.qty.filter(Boolean).length;
  v.value=Math.max(0,v.need-v.stock)*skus[v.sku][2]*skus[v.sku][3];
  return v
 })
}
const fields='plan calls ord lines vol rev goal profit shelf expect cold faces full due offer accepted rr0 rr1 rr2 rr3'.split(' ');
const zero=()=>Object.fromEntries(fields.map(k=>[k,0]));
function add(a,b){for(const k of fields)a[k]+=b[k];return a}
function today(p,prof){
 let a=zero();a.plan=15;a.goal=Math.round(66000*prof.scale/500)*500;
 for(let v of route(p))if(v.checked){
  a.calls++;a.rev+=v.revenue;a.vol+=v.liters;a.lines+=v.lines;
  if(v.lines)a.ord++;else a['rr'+v.why]++;
  a.shelf+=v.shelf;a.expect+=6;a.cold+=v.cold;a.faces+=10;
  a.offer++;a.accepted+=+(v.qty[v.sku]>0)
 }
 a.profit=Math.round(a.rev*prof.margin);const ship=rand(prof.s*351119+2053);
 a.due=8+Math.floor(ship()*8);
 const service=Math.min(.985,Math.max(.72,.927+prof.effect*.31-(p.startsWith('001')?.065:0)));
 for(let j=0;j<a.due;j++)if(ship()<service)a.full++;
 return a
}
function historyDay(prof,d){
 const prior=d>=28,t=d%28,r=rand(prof.s*83483+d*1697),trend=prior?0:prof.effect;
 const demand=1+.09*Math.sin((t+1)*1.9)+.045*Math.cos(t*.8)+[.01,.03,-.09,.08,.035,-.04,0][t%7];
 const plan=15,calls=t===0?9+Math.floor(r()*3):13+Math.floor(r()*3),ord=Math.min(calls,Math.round(calls*(prof.rate+(r()-.5)*.31+trend*.36)));
 const lines=Math.round(ord*(4.1+(r()-.5)*1.1+trend*.95));
 const vol=Math.round(lines*31.5*prof.scale*demand*(.85+r()*.3)*(1+trend*.35));
 const rev=Math.round(vol*(prior?39:46)*prof.price*(.93+r()*.14));
 const goal=Math.round(66000*prof.scale*(1+.05*Math.cos(t*.9))/500)*500;
 let a={plan,calls,ord,lines,vol,rev,goal,profit:Math.round(rev*(prof.margin+(prior?.009:trend*.12))),
 shelf:Math.min(calls*6,Math.round(calls*6*(.917+trend*.27+(r()-.5)*.14))),expect:calls*6,
 cold:Math.min(calls*10,Math.round(calls*10*(.9+trend*.27+(r()-.5)*.18))),faces:calls*10,
 full:Math.min(12,Math.round(11.3+trend*3+(r()-.5)*2.1)),due:12,offer:calls,accepted:Math.round(ord*(.5+r()*.4)),rr0:0,rr1:0,rr2:0,rr3:0};
 for(let j=ord;j<calls;j++)a['rr'+Math.floor(r()*4)]++;return a
}
const cache=new Map();
function series(p){
 if(cache.has(p))return cache.get(p);
 let days=arr(56,()=>zero());
 if(p.length===5){let pr=profile(p);days=arr(56,i=>i?historyDay(pr,i):today(p,pr))}
 else for(let child of children(p)){
  if(child.length===5){
   const pr=profile(child);
   for(let i=0;i<56;i++)add(days[i],i?historyDay(pr,i):today(child,pr))
  }else series(child).forEach((a,i)=>add(days[i],a))
 }
 cache.set(p,days);return days
}
const ratio=(n,d)=>d?100*n/d:NaN;
const growth=(a,b)=>ratio(a-b,b);
function summary(p,n){
 const seq=series(p),total=i=>seq.slice(i,i+n).reduce(add,zero());
 let a=total(0),b=total(28);
 return {p,a,b,seq:seq.slice(0,n).reverse(),old:seq.slice(28,28+n).reverse(),goal:ratio(a.rev,a.goal),rev:growth(a.rev,b.rev),vol:growth(a.vol,b.vol),rc:ratio(a.calls,a.plan),sr:ratio(a.ord,a.calls),osa:ratio(a.shelf,a.expect),cool:ratio(a.cold,a.faces),otif:ratio(a.full,a.due),margin:ratio(a.profit,a.rev),lpo:a.lines/a.ord,aov:a.rev/a.ord}
}

// Prioritize one stock gap per pending store. These assumptions are illustrative.
function leads(q){
 const values=[];
 function walk(k){
  if(k.length<5){children(k).forEach(walk);return}
  const margin=profile(k).margin;
  for(const v of route(k)){
    if(v.checked)continue;
    const packs=focusQty(k,v);if(!packs)continue;v.need=v.stock+packs;v.value=lineValue(v.sku,packs);
    const pid=v.age/v.cycle, uplift=(pid>=2?.35:pid>=1.5?.28:pid>=1.2?.18:.10)+(v.stock===0?.05:0);
    const cost=60,delta=v.value*uplift, gain=delta*margin-cost;
    if(gain>0)values.push({k,v,pid,margin,uplift,cost,delta,gain})
  }
 }
 walk(q);
 return values.sort((a,b)=>b.gain-a.gain)
}

