'use strict';
// Natural Earth geometry. Routes below area level are illustrative, not road navigation.
const codes='TR PK KZ IQ UZ AZ KG BD JO TJ TM SY'.split(' ');
const centers=[[34.6,39],[69,30],[67,48],[43.6,33.5],[64,41],[47.4,40.4],[74.7,41.6],[90,24],[36.7,31],[70.8,38.7],[59,39],[38,35.2]];
const turk=[[32.3,36.9],[28.4,40.4],[28.9,38.5],[34.5,39.4],[36.2,41.1],[41.8,39.5],[39.7,37.4]];
const cities=[
 [[30.71,36.89],[35.32,37],[34.63,36.8],[36.16,36.2]],
 [[28.97,41.01],[29.06,40.19],[29.93,40.77],[26.56,41.68]],
 [[27.14,38.42],[27.84,37.84],[28.36,37.21],[29.09,37.77]],
 [[32.86,39.93],[32.49,37.87],[35.48,38.72],[30.52,39.77]],
 [[36.33,41.28],[39.72,41],[37.88,40.98],[40.52,41.02]],
 [[41.27,39.9],[43.38,38.5],[38.31,38.35],[39.22,38.67]],
 [[37.38,37.06],[40.73,37.31],[40.22,37.91],[38.8,37.16]]];
const bounds=[[25,35,45,43],[60.5,23.5,78,37.5],[46,40,88,56],[38,29,49,38],[55,37,73,46],[44.5,38,51,42],[69,39,81,43.5],[87,20.5,93,27],[34.7,29,39.7,33.6],[67,36.5,75,41.5],[52,35,67,43.5],[35,32,43,38]];
const foreign=[[],[[71.5,30.2],[73.1,33.7],[67,24.9],[66.9,30.2],[74.3,31.5]],[[71.4,51.1],[69.2,54],[76.9,43.2],[51.9,47.1]],[[44.36,33.3],[43.1,36.3],[47.8,30.5],[41.9,33.4]],[[66.9,39.6],[59.6,42.5],[67.3,37.2],[64.4,39.8]],[[49.85,40.4],[46.36,40.7],[48.85,38.75]],[[74.6,42.86],[72.8,40.5]],[[90.4,23.8],[89.25,25.74],[91.82,22.36],[89.5,22.85]],[[35.9,31.95],[36,32.56]],[[68.8,38.6],[69.6,40.3]],[[58.4,37.96],[60,41.8]],[[36.3,33.5],[37.15,36.2]]];
const anta=[[30.72,36.88],[30.64,36.87],[30.69,36.94],[30.79,36.86]];
function position(k){
 const c=country(k);
 if(k.length===1)return centers[c];
 if(k.length===2)return (c?foreign[c]:turk)[k[1]];
 if(k.length===3&&!c)return cities[k[1]][k[2]];
 if(k.length===4&&k.startsWith('000'))return anta[k[3]];
 const a=position(k.slice(0,-1)),d=+k.at(-1),rad=k.length===3?.07:.026;
 return [a[0]+[-1,0,1,.4][d]*rad,a[1]+[0,.8,-.25,-.8][d]*rad]
}
let mapState=null,mapObserver,animation,paused=false;
const liveTag=()=>'<span class="live"><i></i>Simülasyon</span>';
const mapMarkup=(mini=false)=>`<div class="geomap ${mini?'mini':''}" id="geo"><canvas aria-label="Saha haritası"></canvas><div class="pins"></div><div class="zoom"><button onclick="zoomMap(1.32)" aria-label="Yakınlaştır">+</button><button onclick="zoomMap(.76)" aria-label="Uzaklaştır">−</button><button onclick="zoomMap(0)" aria-label="Görünümü sıfırla">${ic('target',17)}</button></div><div class="credit">${r<2?'Temsili sokak ve rota':'Natural Earth · Temsili konumlar'}</div></div>`;
function mapScreen(){
 const a=series(p)[0],f=r?['Hedefe oran','Hacim değişimi','Rota uyumu']:['Ziyaret durumu','Müşteri riski','Stok uyarısı'];
 return `<div class="panel padded atlas"><div class="flex maptools"><div><h3>${['Rota ve duraklar','Ekip konumları','Saha ekipleri','Satış alanları','Bölge haritası','Operasyon ülkeleri'][r]}</h3><small>${nf(a.calls)} / ${nf(a.plan)} ziyaret · ${nf(a.ord)} sipariş · Bugün</small></div><div class="actions">${liveTag()}${choice('layer','Harita katmanı',f.map((v,i)=>[i,v]),'setLayer(+this.value)')}</div></div>
 <div class="mapgrid"><div>${mapMarkup()}<div class="flex legendmap"><div id="key"></div><button id="stream" class="text" onclick="toggleMap()">${paused?'Akışı başlat':'Akışı durdur'}</button></div><p class="muted" id="heartbeat"></p></div><div class="mapaside"><div id="selected"></div><div id="pointlist"></div></div></div></div><p class="muted">Harita 29 Aralık saha kesitini gösterir. Konum akışı simüledir. Yeni ziyaret kaydı sonrası durumlar ve rota güncellenir. Bir birimi seçerek alt düzeye inin.</p>`
}
function setupMap(mini=false){
 const root=$('#geo');if(!root)return;
 let layer=r>=4?1:r?2:0;
 if(mini&&r>=4)layer=1;
 if($('#layer'))$('#layer').value=layer;
 let points=r?children(p).map((k,i)=>({k,i,name:nameOf(k),val:summary(k,1),compare:summary(k,28),xy:r>1?position(k):null})):stops.map(v=>({v,i:v.i,name:outlet(p,v.i)}));
 let box=[21,18,97,57];
 if(r===4)box=bounds[country(p)];
 if(r===3||r===2){
  let xs=points.map(x=>x.xy[0]),ys=points.map(x=>x.xy[1]);
  let left=Math.min(...xs),bottom=Math.min(...ys),span=Math.max(.04,Math.max(...xs)-left,Math.max(...ys)-bottom);
  box=[left-span*.22,bottom-span*.2,Math.max(...xs)+span*.22,Math.max(...ys)+span*.2]
 }
 let focus=r?0:Math.max(0,stops.findIndex(x=>!x.checked));
 mapState={root,mini,zoom:1,pan:[0,0],layer,points,box,focus,ms:0,last:Date.now()};
 if(r===2)points.forEach(x=>x.team=children(x.k).map(y=>({name:nameOf(y),val:summary(y,1),compare:summary(y,28)})));
 if(r===1)points.forEach(x=>{let a=route(x.k);x.from=Math.max(0,a.findLastIndex(v=>v.checked));x.to=a.findIndex(v=>!v.checked)});
 const moving=ev=>{let s=mapState;if(!s||!s.drag)return;const [x,y,a,b]=s.drag; s.pan=[a+ev.clientX-x,b+ev.clientY-y];drawMap()};
 if(!mini)root.onpointerdown=ev=>{if(!ev.target.closest('button')){root.setPointerCapture(ev.pointerId);mapState.drag=[ev.clientX,ev.clientY,...mapState.pan]}};
 root.onpointermove=moving;root.onpointerup=root.onlostpointercapture=()=>{if(mapState)mapState.drag=null};
 mapObserver=new ResizeObserver(()=>drawMap());mapObserver.observe(root);drawMap();mapDetails();mapTick();
 animation=setInterval(mapTick,1000)
}
function stopMap(){clearInterval(animation);mapObserver?.disconnect();mapState=null}
function setLayer(l){mapState.layer=l;drawMap();mapDetails()}
function toggleMap(){paused=!paused;$('#stream').textContent=paused?'Akışı başlat':'Akışı durdur';mapTick()}
function mapTick(){
 const m=mapState;if(!m)return;
 const now=Date.now();if(!paused)m.ms+=now-m.last;m.last=now;
 if(r<2&&!paused)drawMap();
 if($('#heartbeat')){
 let a=series(p)[0];let tm=new Date(Date.UTC(2026,11,29,14,12)+m.ms).toISOString().slice(11,19);
 $('#heartbeat').textContent=(paused?'Durduruldu':'Konum simülasyonu')+' · '+tm+' · '+nf(a.plan-a.calls)+' bekleyen durak'
 }
}
function zoomMap(k){
 let m=mapState,old=m.zoom;m.zoom=k?clamp(old*k,.8,12):1;m.pan=m.pan.map(v=>k?v*m.zoom/old:0);drawMap()
}
function mapInfo(x){
 const l=mapState.layer;
 if(r){
  const v=[x.val.goal,x.compare.vol,x.val.rc][l];
  return [pct(v,l===1),v>=[100,0,80][l]?'green':v>=[75,-5,60][l]?'gold':'red']
 }
 const v=x.v;
 if(l===0)return v.checked?(v.lines?['Siparişli','green']:['Siparişsiz','red']):['Bekliyor','gold'];
 if(l===1){const risk=riskAt(p,v);return [pct(100*risk.prob),risk.prob>=.6?'red':risk.prob>=.3?'gold':'green']}
 return [v.stock+' koli',v.stock===0?'red':v.stock<v.need?'gold':'green']
}
const mapColors={red:'#dc1733',green:'#008269',gold:'#bc6604'};
function drawMap(){
 let m=mapState;if(!m||!m.root.isConnected)return;
 let {root,points,box,zoom,pan}=m,canvas=root.querySelector('canvas'),ctx=canvas.getContext('2d'),w=root.clientWidth,h=root.clientHeight,dpr=Math.min(devicePixelRatio||1,2);
 if(!w||!h)return;
 canvas.width=w*dpr;canvas.height=h*dpr;ctx.scale(dpr,dpr);pan[0]=clamp(pan[0],-w*zoom*.48,w*zoom*.48);pan[1]=clamp(pan[1],-h*zoom*.48,h*zoom*.48);
 const px=(x,y)=>[w/2+x*zoom+pan[0],h/2+y*zoom+pan[1]];
 const [l,b,rt,t]=box,cx=(l+rt)/2,cy=(b+t)/2,cos=Math.cos(cy*Math.PI/180),unit=Math.min((w-38)/((rt-l)*cos),(h-44)/(t-b));
 let project=([x,y])=>px((x-cx)*unit*cos,(cy-y)*unit);
 function path(coords,color,line,thick=1){
  ctx.beginPath();coords.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));if(color){ctx.fillStyle=color;ctx.fill('evenodd')}if(line){ctx.lineWidth=thick;ctx.strokeStyle=line;ctx.stroke()}
 }
 if(r>=2){
  ctx.fillStyle='#d6e8f3';ctx.fillRect(0,0,w,h);
  for(let [code,state,rings] of polygons){
   if(state&&(r===5||p[0]!=='0'))continue;
   let idx=codes.indexOf(code),choosen=r===5&&idx!==-1;
   const fill=choosen?({green:'#87d6be',gold:'#f9d7a1',red:'#f7a5b0'}[mapInfo(points[idx])[1]]):codes[country(p)]===code?'#d0e1d7':'#eff0e8';
   ctx.beginPath();
   for(let ring of rings)ring.forEach((xy,i)=>{const [x,y]=project(xy);if(!i)ctx.moveTo(x,y);else ctx.lineTo(x,y)});
   ctx.fillStyle=fill;ctx.fill('evenodd');ctx.strokeStyle=state?'#fff9':choosen?'#fff':'#c7d0cc';ctx.lineWidth=state?.7:1.15;ctx.stroke()
  }
  points.forEach(x=>x.pos=project(x.xy));
  if(r===2)for(let x of points){
   const [cx,cy]=x.pos,color=mapColors[mapInfo(x)[1]];
   let radius=Math.min(w,h)*.135*Math.min(zoom,1.8);
   ctx.beginPath();ctx.arc(cx,cy,radius,0,2*Math.PI);
   ctx.fillStyle=color+'15';ctx.fill();ctx.strokeStyle=color+'60';ctx.setLineDash([4,3]);ctx.stroke();ctx.setLineDash([])
  }
 }else{
  ctx.fillStyle='#e9ede9';ctx.fillRect(0,0,w,h);
  const u=(w-95)/4,v=(h-114)/2,rand1=rand(761);
  const street=(i,j)=>px((i-2)*u+Math.sin(j*1.5+i)*u*.15-12,(j-1)*v+Math.cos(i+j)*14);
  for(let i=-4;i<9;i++)for(let j=-3;j<6;j++){
   let a=street(i,j),d=street(i+1,j),e=street(i+1,j+1),f=street(i,j+1);
   const tile=[a,d,e,f,a];path(tile,rand1()<.15?'#cde6ce':'#edeae2','#fff',10*zoom);
   for(let z=1;z<=3;z++){let interp=(a,b)=>a.map((x,j)=>x+(b[j]-x)*z/4);path([interp(a,d),interp(f,e)],null,'#fff',2*zoom)}
   path([a.map((x,j)=>(x+f[j])/2),d.map((x,j)=>(x+e[j])/2)],null,'#fff',2.5*zoom)
  }
  let marker=(a,b,fraction)=>a.map((v,j)=>v+(b[j]-v)*fraction);
  const pos=i=>street(Math.floor(i/5)%2?4-i%5:i%5,Math.floor(i/5));
  if(!r){
   points.forEach(x=>x.pos=pos(x.i));
   for(let i=1;i<15;i++){if(!stops[i].checked)ctx.setLineDash([7,5]);path([pos(i-1),pos(i)],null,stops[i].checked?'#326bba':'#677b98',3);ctx.setLineDash([])}
   const end=stops.findIndex(x=>!x.checked),start=stops.findLastIndex(x=>x.checked);
   if(end!==-1&&start>=0){let [x,y]=marker(pos(start),pos(end),.52+.23*Math.sin(m.ms/7000));ctx.beginPath();ctx.arc(x,y,8,0,Math.PI*2);ctx.fillStyle='#2175de';ctx.fill();ctx.strokeStyle='white';ctx.lineWidth=3;ctx.stroke()}
  }else points.forEach((x,i)=>{
    const start=street(i%3*1.7,.28+Math.floor(i/3)*1.5),end=street(i%3*1.7+.9,.13+Math.floor(i/3)*1.5);
    path([start,end],null,'#7991af',2);
    x.pos=marker(start,end,x.to<0?1:.5+.4*Math.sin(m.ms/13000+i))
  })
 }
 let taken=[];
 const label=(x,i)=>{
   let [a,b]=x.pos;
   let title=r===5?codes[i]:r===1?(x.name.startsWith('Temsilci ')?'T'+(i+1):x.name.split(' ')[0]):x.name;
   if(!r)title=String(i+1);
   if(r===4&&w<480&&zoom<1.3&&p==='0')title=['Akdeniz','Marmara','Ege','İç And.','Karadeniz','Doğu And.','G.Doğu'][i];
   let size=r?Math.max(r===2?86:32,String(title).length*7.4+21):30,px=a,py=b;
   if(r&&a>=-2&&b>=-2&&a<=w+2&&b<=h+2){
    px=clamp(a,size/2+5,w-size/2-5);py=clamp(b,18,h-23);
    let score=1e6;
    for(let dx of [0,42,-42,84,-84,128,-128])for(let dy of [0,35,-35,54,-54,70,-70,105,-105,140,-140]){
     let u=clamp(a+dx,size/2+5,w-size/2-5),v=clamp(b+dy,r===2?28:18,h-(u>w-197?50:28));
     if(!m.mini&&u<size/2+52&&v<142)continue;
     let cost=Math.hypot(u-a,v-b);
     if(cost>=score||taken.some(([xx,yy,ss])=>Math.abs(xx-u)<(size+ss)/2+4&&Math.abs(yy-v)<(r===2?52:33)))continue;
     score=cost;px=u;py=v
    }
   }
   if(r&&Math.hypot(px-a,py-b)>2)path([[a,b],[px,py]],null,'#64748b',1.4);
   taken.push([px,py,size]);let [val,color]=mapInfo(x);
   if(r===2)title+='<span class="teamdots">'+x.team.map(y=>{let [score,tone]=mapInfo(y);return '<i style="background:'+mapColors[tone]+'" title="'+y.name+' · '+score+'"></i>'}).join('')+'</span>';
   return `<button class="mpin ${color} ${!r?'round':''} ${m.focus===i?'selected':''}" aria-label="${x.name} ${val}" title="${x.name} · ${val}" style="left:${px}px;top:${py}px" onclick="selectPoint(${i})">${title}</button>`
 };
 let pinLayer=root.querySelector('.pins');
 const html=points.map(label).join('');
 if(!r&&pinLayer.children.length===points.length&&m.same===m.layer+'-'+m.focus){
  points.forEach((x,i)=>{let b=pinLayer.children[i];b.style.left=x.pos[0]+'px';b.style.top=x.pos[1]+'px'})
 }else if(r===1&&pinLayer.children.length===points.length&&m.same===m.layer+'-'+m.focus){
  taken.forEach(([x,y],i)=>{let b=pinLayer.children[i];b.style.left=x+'px';b.style.top=y+'px'})
 }else pinLayer.innerHTML=html;
 m.same=m.layer+'-'+m.focus
}
function selectPoint(i){
 const m=mapState,x=m.points[i];
 if(m.mini)return r?nav(x.k,n):visit(i);
 m.focus=i;drawMap();mapDetails()
}
function mapDetails(){
 const m=mapState;if(!m||m.mini)return;let x=m.points[m.focus],[text,color]=mapInfo(x);
 const desc=r?['Bugünkü satış hedefi · %75 ve %100 eşikleri','28 günlük hacim · −%5 ve %0 eşikleri','Bugünkü rota · %60 ve %80 eşikleri'][m.layer]:['Siparişsiz · Bekliyor · Siparişli','Risk · %60 ve üzeri yüksek, %30 altı düşük','Stok yok · Yetersiz · Yeterli'][m.layer];
 $('#key').innerHTML='<span class="swatches"><i></i><i></i><i></i></span>'+desc+(r===2?'<br>Her işaret bir temsilcinin performansını gösterir.':'');
 let detail='';
 if(r){
  detail=`<small>Bugün ${cash(x.val.a.rev)} · ${nf(x.val.a.calls)} / ${nf(x.val.a.plan)} ziyaret</small>${r===1?'<small>'+(x.to<0?'Rota tamamlandı':'Sırada '+outlet(x.k,x.to))+'</small>':''}<div class="actions"><button class="btn primary" onclick="${navstr(x.k,1,'harita')}">${r===1?'Rotayı aç':specifics[r-1]+' haritası'}</button><button class="btn outline" onclick="${navstr(x.k,n)}">Panel</button></div>`
 }else detail=`<small>${product(x.v.sku)} · ${x.v.checked?cash(x.v.revenue):focusQty(p,x.v)+' koli öneri'}</small><div class="actions"><button class="btn primary" onclick="visit(${x.i})">${x.v.checked?'Kaydı gör':'Ziyareti aç'}</button><button class="btn outline" onclick="riskDetail('${p}',${x.i})">Analiz</button></div>`;
 $('#selected').innerHTML=`<div class="flex"><b>${x.name}</b><span class="mapvalue ${color}">${text}</span></div>${detail}`;
 $('#pointlist').innerHTML=m.points.map((v,i)=>`<button class="flex ${m.focus===i?'picked':''}" onclick="selectPoint(${i})"><span>${r===5?codes[i]:i+1} · ${v.name}</span><b class="mapvalue ${mapInfo(v)[1]}">${mapInfo(v)[0]}</b></button>`).join('')
}

