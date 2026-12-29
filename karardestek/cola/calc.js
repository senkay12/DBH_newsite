'use strict';
// Editable worked examples are separate from sales records.
const samples=[null];
function sample(labels,values,kind='share'){samples.push({labels:labels.split('|'),values,kind})}
sample('Satışlı nokta|Hedef nokta',[690,1000])
sample('Siparişli ziyaret|Satış ziyareti',[24,40])
sample('Toplam SKU satırı|Geçerli sipariş',[720,100],'div')
sample('Net satış|Katkı kârı|Saha saati',[48000,9600,8],'hour')
sample('Görüşme (dk)|Saha (dk)',[260,480])
sample('Ürünü satan nokta|Toplam nokta',[75,120])
sample('Satanların kategori cirosu|Tüm kategori cirosu',[82000,100000])
sample('WD (%)|ND (%)',[82,65],'div')
sample('SKU 1 WD|SKU 2 WD|SKU 3 WD',[82,63,48],'sum')
sample('Mevcut çift|Kontrol edilen çift',[90,100])
sample('Raftaki gözlem|Beklenen gözlem',[468,500])
sample('Rafta bulunurluk (%)',[93.6],'inverse')
sample('Eksiklerde talep|Toplam talep',[12000,100000])
sample('Marka genişliği (cm)|Kategori genişliği (cm)',[74,200])
sample('Satış payı (%)|Raf payı (%)',[44,37],'div')
sample('Satılabilir adet|Günlük satış',[160,32],'div')
sample('Geçen gün|Medyan gün',[13,6],'div')
sample('Model sabiti|Ağırlıklı özellik toplamı',[-2.1,1.5],'logistic')
sample('A kayıp riski (%)|A ciro riski öncesi tutar|B kayıp riski (%)|B ciro riski öncesi tutar',[80,100000,20,200000],'risk')
sample('Son 28 gün|Önceki 28 gün',[82000,100000],'index')
sample('Gerçekleşen|Tahmini potansiyel',[87000,125000],'percent')
sample('Ürünü alanlar|Aktif müşteriler',[44,110])
sample('A ve B birlikte|A alan|B alan|Toplam sepet',[30,50,40,100],'lift')
sample('SKU 1 adedi|SKU 2 adedi|SKU 3 adedi',[12,8,4],'entropy')
sample('Tekrar alan|Süresi dolan ilk alıcı',[42,60])
sample('Alımı kesilen SKU|Düzenli SKU',[2,15])
sample('Tamamlanan|Planlanan',[13,15])
sample('Tamamlanan ağırlık|Toplam ağırlık',[84,100])
sample('Katkı (₺)|Kilometre',[7600,95],'div')
sample('Gerçekleşen|Önerilen',[38,40],'div')
sample('Ziyaretli katkı|Ziyaretsiz katkı|Ek maliyet',[1400,900,150],'increment')
sample('Karşılanan miktar|Sipariş miktarı',[940,1000])
sample('Tam ve zamanında|Vadesi gelen sipariş',[96,100])
sample('Tam iptal|Toplam sipariş',[4,180])
sample('İade tutarı|Brüt satış',[3600,180000])
sample('Teslim saati¹|Kabul saati¹',[42,10],'hours')
sample('Dağıtım maliyeti|Başarılı teslimat',[24000,200],'div')
sample('Satılan mal maliyeti|Ortalama stok maliyeti',[300000,80000],'div')
sample('Eşleşen|Sayılan',[480,500])
sample('Riskli stok değeri|Toplam stok değeri',[4500,100000])
sample('Kullanılan kapasite|Mevcut kapasite',[780,1000],'percent')
sample('Gelen miktar|Satılan miktar',[10800,10000],'div')
sample('Alım büyümesi (%)|Satış büyümesi (%)',[16,7],'points')
sample('Net satış|Ürün maliyeti|Hizmet maliyeti|Diğer giderler',[150000,98000,13000,6000],'contribution')
sample('Hizmet maliyeti|Net satış',[13000,150000],'percent')
sample('Yatırım öncesi ek katkı|Yatırım tutarı',[36000,24000],'growth')
sample('Gerçekleşen|Beklenen',[144000,120000],'growth')
sample('Limit üstü iskonto|Brüt satış',[1750,100000])
sample('Mutlak hata toplamı|Gerçekleşen toplamı',[2500,30000],'percent')
sample('İşaretli hata toplamı|Gerçekleşen toplamı',[-1500,30000],'signed')
sample('Hedefi tutan senaryo|Toplam senaryo',[380,1000])
sample('Gözlenen|Ortalama|Standart sapma',[260,200,25],'z')
sample('Stoku aşan senaryo|Toplam senaryo',[140,500])
sample('Hacim %20|Sıklık %15|Çeşitlilik %15|Zorunlu ürün %15|Ödeme %10|Raf %10|Ziyaret %5|İade %5|Kârlılık %5',[55,70,81,84,100,90,89,94,70],'ohs')
sample('A potansiyeli|A satışı|B potansiyeli|B satışı',[75000,55000,40000,48000],'gap')
sample('A kazanım payı (%)|A kaybı|B kazanım payı (%)|B kaybı',[40,80000,25,60000],'risk')
sample('Eylemli katkı|Eylemsiz katkı|Ek maliyet',[1600,1000,120],'increment')
sample('Gerçekleşen|Beklenen',[114000,120000],'growth')
sample('Sıklık %25|Satır %20|Hacim %20|İade %15|Stoksuzluk %10|Dağılım %10',[60,40,55,30,65,20],'bdi')
sample('Sipariş net tutarı|Tekil sipariş',[50400,24],'div')
sample('Sipariş net tutarı|Satış ziyareti',[50400,40],'div')
sample('Seçili neden|Siparişsiz ziyaret',[6,16])
sample('Eklenen çift|Önerilen çift',[37,60])
sample('Sabit grup güncel hacmi|Sabit grup baz hacmi',[9600,10000],'growth')
sample('Sağlanan ağırlık|Uygulanabilir ağırlık',[83,100])
sample('Doğru konum|Denetlenen konum',[43,50])
sample('Doğru etiket|Zorunlu etiket',[75,80])
sample('İzinli ön yüz|Dolu ön yüz',[26,30])
sample('En büyük blok|Tüm marka yüzleri',[12,16])
sample('Tam uyum|Denetlenen kayıt',[54,90])
sample('Doğru teşhir|Denetlenen teşhir',[32,40])
sample('Uygun malzeme|Denetlenen malzeme',[65,80])
sample('Gerçek harcama|Onaylı bütçe',[109000,100000],'growth')
sample('Kanıtsız harcama|Belgeye tabi tutar',[9000,120000])
sample('Ürünü satanların cirosu|Tüm noktaların cirosu',[600000,1000000])
sample('Perakende satışı|ACV puanı',[450000,60],'div')
sample('Sıfır satışlı çift|İzlenen çift',[35,500])
sample('Satılan net adet|Başlangıç stoku|Dönem içi giriş',[630,400,500],'sell')
sample('Brüt kâr|Ortalama stok maliyeti',[85000,125000],'div')
sample('Açık bakiye|Kredili satış|Gün sayısı',[3000000,9000000,90],'dso')
sample('Vadesi geçen|Açık bakiye',[600000,3000000])
sample('Kredi riski|Tahsisli limit',[125000,200000],'percent')
sample('Tutulmayan söz|Vadesi dolan söz',[8,40])
sample('Blokajdaki tutar|Açık sipariş',[120000,800000])
function compute(kind,v){
 const [a,b,c,d]=v,err='Geçerli değer girin.',den='Payda sıfır. Hesaplanamaz.';
 if(!v.every(Number.isFinite))return err;
 const signed=['points','logistic','z','increment'].includes(kind);
 if(!signed&&v.some((x,i)=>x<0&&!(i===0&&['signed','growth','div','hour'].includes(kind))&&!(i===1&&kind==='hour')))return err;
 const fmt=x=>nf(x,2),weighted=w=>fmt(v.reduce((s,x,i)=>s+x*w[i],0)/100)+' / 100';
 if(['ohs','bdi','sum','inverse'].includes(kind)&&v.some(x=>x>100))return '0–100 arasında puan girin.';
 if(['share','div','index','growth','percent','signed','dso'].includes(kind)&&b<=0)return den;
 switch(kind){
 case 'share':return a>b?'Pay toplamı aşamaz.':pct(ratio(a,b));
 case 'percent':case 'signed':return pct(ratio(a,b));
 case 'index':return fmt(ratio(a,b));
 case 'growth':return pct(growth(a,b),true);
 case 'div':return fmt(a/b);
 case 'hour':return c?'Satış '+fmt(a/c)+' ₺/saat · Katkı '+fmt(b/c)+' ₺/saat':den;
 case 'sum':return fmt(a+b+c)+' puan';
 case 'inverse':return pct(100-a);
 case 'logistic':return pct(100/(1+Math.exp(-a-b)));
 case 'risk':return Math.max(a,c)>100?err:fmt((a*b+c*d)/100)+' ₺';
 case 'lift':return !b||!c||!d?den:a>Math.min(b,c)||b+c-a>d?err:'Destek '+pct(ratio(a,d))+' · Güven '+pct(ratio(a,b))+' · Lift '+fmt(a*d/b/c);
 case 'entropy':return a+b+c?fmt(-100*v.filter(Boolean).map(x=>x/(a+b+c)).reduce((s,p)=>s+p*Math.log2(p),0)/Math.log2(3)):den;
 case 'increment':return c<0?err:fmt(a-b-c)+' ₺';
 case 'hours':return a<b?err:fmt(a-b)+' saat';
 case 'points':return fmt(a-b)+' puan';
 case 'contribution':return fmt(a-b-c-d)+' ₺';
 case 'z':return c>0?fmt((a-b)/c):'Standart sapma pozitif olmalı.';
 case 'ohs':return weighted([20,15,15,15,10,10,5,5,5]);
 case 'bdi':return weighted([25,20,20,15,10,10]);
 case 'gap':return fmt(Math.max(a-b,0)+Math.max(c-d,0))+' ₺';
 case 'sell':return b+c>0?pct(ratio(a,b+c)):den;
 case 'dso':return c?fmt(a/b*c)+' gün':err;
 }
}
function calcOpen(el,i){
 if(!el.open||el.querySelector('.calc'))return;
 let s=samples[i];
 let info=i===36?'¹ Aynı başlangıçtan itibaren geçen saatler.':i===54?'0–100 arası olumlu bileşen puanları.':i===59?'0–100 arası bozulma puanları.':'';
 el.insertAdjacentHTML('beforeend',`<section class="calc"><b>Örnek hesaplama</b><small>Temsili girdileri değiştirin. ${info}</small><div class="two">${s.labels.map((l,j)=>`<label>${l}<input type="number" step="any" oninput="recompute(this.closest('details'),${i})" value="${s.values[j]}"></label>`).join('')}</div><output aria-live="polite">${compute(s.kind,s.values)}</output></section>`)
}
function recompute(el,i){el.querySelector('output').textContent=compute(samples[i].kind,Array.from(el.querySelectorAll('input'),x=>x.valueAsNumber))}

