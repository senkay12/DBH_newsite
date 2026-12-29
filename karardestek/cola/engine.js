'use strict';
// The 29 December snapshot is intentionally a partial day. Shares are never added.
const sum=(xs,f=x=>x)=>xs.reduce((s,x)=>s+f(x),0);
const clamp=(x,a,b)=>Math.min(b,Math.max(x,a));
const lineValue=(j,q)=>q*skus[j][2]*skus[j][3];
const basketValue=qty=>qty.reduce((s,q,j)=>s+lineValue(j,q),0);
const boxCount=qs=>qs.reduce((s,v)=>s+v,0);
const inScope=(q,f)=>{if(q.length===5)f(q);else for(let k of children(q))inScope(k,f)};
const subLabel=(k,min=1)=>parents(k).slice(min).map(nameOf).join(' / ');
const numberOfReps=q=>level(q)===0?1:sum(children(q),numberOfReps);
function demand(k,v){
 const random=rand((profile(k).s+85)*16871+(v.i+1)*37297);
 const supplyDays=v.cycle,temperature=k.startsWith('000')?19:12+Math.floor(random()*16);
 const items=skus.map((sku,j)=>{
  const focus=j===v.sku;
  const sold=focus?Math.round((v.need-.6)*28/supplyDays):Math.floor(3+random()*24);
  const stock=focus?v.stock:Math.floor(random()*7);
  const inbound=focus?0:Math.floor(random()*2);
  const promo=focus?false:random()<.14;
  const capacity=Math.max(8,focus?v.need+3:5+Math.floor(random()*7));
  return {j,sold,stock,inbound,promo,capacity}
 });
 const budget=k==='00000'&&v.i===10?18000:Math.max(lineValue(v.sku,v.need),Math.round((7500+random()*12500)/100)*100);
 return {items,supplyDays,temperature,budget,focus:v.sku}
}
function advice(d,days=d.supplyDays,temp=d.temperature,event=0,stocks=d.items.map(x=>x.stock)){
 const weather=clamp(1+(temp-20)*.012,.82,1.32);
 let balance=d.budget;
 const plan=d.items.map((x,j)=>{
  const speed=x.sold/28, daily=speed*(x.promo?1.15:1)*weather*(1+event/100);
  const units=stocks[j]+x.inbound;
  const target=Math.min(x.capacity,Math.ceil((days+.5)*daily));
  const need=Math.max(0,target-units);
  return {...x,stock:stocks[j],daily,need,target,qty:0}
 });
 const order=[...plan].sort((a,b)=>(b.j===d.focus)-(a.j===d.focus)||(a.stock+a.inbound)/a.daily-(b.stock+b.inbound)/b.daily);
 for(const x of order){x.qty=Math.min(x.need,Math.floor(balance/lineValue(x.j,1)));balance-=lineValue(x.j,x.qty)}
 return plan
}
// One row per unique point. Completed visit gaps and open recommendations are disjoint.
let radarCache,runCache=new Map();
function invalidate(){radarCache=null;runCache.clear()}
function riskAt(k,v,prof=profile(k)){
 let u=rand((prof.s*157+(v.i+1)*79)*7381);
 const base=Math.round(4000*prof.scale+u()*4600),drop=Math.round((u()*.8-.26-prof.effect)*100);
 const missed=Math.floor(u()*3),delay=v.lines?0:v.age/v.cycle;
 const z=-2.9+1.15*clamp(delay-1,-1,3)+.033*drop+.38*missed+(v.checked&&!v.lines?.65:0)-(v.lines?.9:0);
 const prob=1/(1+Math.exp(-z)),exposure=Math.round(base*30/v.cycle);
 const expected=Math.round(base*(1+prof.effect*.25));
 const gap=v.checked?Math.max(0,expected-v.revenue):0;
 const reason=!v.checked?'Ziyaret bekliyor':!v.lines?reasons[v.why]:!gap?'Açık yok':v.shelf<6?'Raf eksiği':v.cold<9?'Soğutucu uyumu':'Küçük sepet';
 const recover=gap*({'Stok yeterli':.05,'Fiyat itirazı':.22,'Yetkili yok':.5,'Kredi blokajı':.1,'Raf eksiği':.46,'Soğutucu uyumu':.26,'Küçük sepet':.32}[reason]||0);
 return {k,i:v.i,sku:v.sku,checked:v.checked,rev:v.revenue,reason,delay,drop,missed,prob,base,expected,gap,recover,risk:prob*exposure,exposure};
}
function radar(k){
 if(radarCache&&k===radarCache.key)return radarCache;
 let records=[],high=0,totalRisk=0,totalGap=0,regain=0,active=0;
 inScope(k,key=>{
  let prof=profile(key);
  for(let v of route(key)){
   const rec=riskAt(key,v,prof);
   totalGap+=rec.gap;regain+=rec.recover;totalRisk+=rec.risk;
   if(rec.prob>=.6)high++;if(v.checked)active++;records.push(rec)
  }
 });
 return radarCache={key:k,records,high,totalRisk,totalGap,regain,active}
}
function forecast(k){
 if(runCache.has(k))return runCache.get(k);
 let daily=series(k),today=daily[0],past=daily.slice(1,22),hist=past.reduce(add,zero());
 // The base period uses a cut at the same hour for 1 Dec. Reconstruct that day separately.
 let start=monthStart(k),actual=sum(daily.slice(0,28),v=>v.rev)+start.rev;
 let remaining=today.plan-today.calls+2*hist.calls/21;
 let target=sum(daily.slice(0,28),x=>x.goal)+start.goal+2*today.goal;
 const sr=hist.ord/hist.calls,aov=hist.rev/hist.ord,margin=hist.profit/hist.rev;
 const planned=today.plan*2+today.plan-today.calls;
 let next=remaining*sr*aov;
 const draws=[],random=rand(31279);
 // Resample empirical visit values in two full days plus the remainder of today.
 for(let i=0;i<1000;i++){
   const draw=()=>{const a=past[Math.floor(random()*past.length)];return a.rev/a.calls};
   const amount=draw()*(today.plan-today.calls)+(draw()+draw())*hist.calls/21;
   draws.push(amount*(1+(random()+random()-1)*.35))
 }
 draws.sort((x,y)=>x-y);
 const mean=sum(draws)/draws.length,weights=draws.map(x=>x/mean);
 let ae=0,observed=0;
 for(let day=1;day<=7;day++){
  const prior=sum(daily.slice(day+1,day+15),x=>x.rev)/14;
  ae+=Math.abs(daily[day].rev-prior);observed+=daily[day].rev
 }
 const f={actual,remaining,planned,target,sr,aov,margin,weights,next,wape:ratio(ae,observed),start};
 runCache.set(k,f);return f
}
function monthStart(k){
 // Historical reference is cut at the same time as today. Generate the full day from the same base plus the afternoon.
 let rev=0,goal=0;
 inScope(k,q=>{
  let prof=profile(q),first=historyDay(prof,28);
  rev+=Math.round(first.rev+(15-first.calls)*prof.rate*5100*prof.scale);goal+=first.goal
 });
 return {rev,goal}
}
function scenario(f,lift=0,cart=0,extra=0,cost=0){
 const future=(f.remaining+extra)*clamp(f.sr+lift/100,0,1)*f.aov*(1+cart/100);
 const end=f.actual+future,profit=(future-f.next)*f.margin-cost;
 const probability=f.weights.filter(w=>f.actual+future*w>=f.target).length/10;
 return {end,profit,probability,low:f.actual+future*f.weights[99],high:f.actual+future*f.weights[899],gap:f.target-end,delta:future-f.next}
}

function focusQty(k,v){return advice(demand(k,v))[v.sku].qty}
