'use strict';
// Supervised nearest-neighbour Turkish intent classification with TF-IDF features and cosine similarity.
// The corpus stays on the device. Monetary values come exclusively from engine.js and model.js.
const examples={
 forecast:'ay sonu tahmini|ay sonu kapanış öngörüsü|hedef tutacak mı|hedefi yakalama olasılığı kaç|ay sonunda ne kadar açık kalır|hedefe ulaşmak için ne lazım|hedefe ulaşma şansımız nedir|hedefi tutturur muyuz|bu ayı nasıl kapatırız|ay sonunda satış kaç olur|aylık hedef gerçekleşecek mi|ay sonu açığı|hedefe ne kadar kaldı|kapanış tahminini göster|aralık kapanışı',
 volume:'ciro artıyor ama hacim azalıyor|ciro artarken hacmin düştüğü bölgeleri sırala|hacim düşüşü hangi ülkede en yüksek|hacim kaybedenler hangileri|hacim neden düşüyor|litre bazında düşüş|hacim büyümesi|fiyat ürün karması etkisi|fiziksel satış hacmi|hacim değişimi|hacim kaybı nerede|hacim',
 gap:'satış kaybı nerede|en fazla kayıp satış|kaçan satışlar|satış açığı olan müşteriler|kayıp satış radarını aç|ne kadar satış kaçırıyoruz|geri kazanılabilir satış fırsatı|görünmeyen satış kaybı|kayıp tutarı|potansiyel satış açığı|satış açığı',
 risk:'kaybetme riski olan müşteriler|riskli müşteriler kimler|müşteri kaybı riski|hangi noktaları kaybediyoruz|ciro riski nedir|risk altındaki satışlar|müşteri kayıp olasılığı|kimin siparişi gecikmiş|beni en çok endişelendiren müşteri hangisi|en riskli noktaları sırala|müşterileri kaybediyor muyuz|riskler',
 lead:'en yüksek ek katkıyı hangi müşteriden alırız|öncelikli satış fırsatları|fırsat nerede|ek satış için nereye gideyim|en yüksek getirili noktalar|hangi mağazaları ziyaret etmeliyim|en iyi fırsatları bul|hangi müşteriler öncelikli|satış fırsatlarını göster|ek ziyaret getirisi|önceliklerim neler|önce kime gitmeliyim',
 order:'ne satmalıyım|kaç koli önermeliyim|sipariş önerisi hazırla|hangi ürünü satayım|stok ne durumda|müşteriye ne önereyim|sipariş hazırla|siparişi göster|akıllı sipariş|koli önerisi|ürün tavsiyesi|kaç koli almalı|ürün stokları',
 route:'rotamı göster|haritayı aç|ekip nerede|kim nerede|sıradaki durak hangisi|kaç ziyaretim kaldı|kaç nokta kaldı|bugün kaç ziyaret yaptık|atlanan ziyaretler|rota uyumu|saha ekibini izle|canlı harita|ziyaret sayısı|sırada hangi müşteri var|hangi noktadayım',
 rejection:'neden sipariş alamıyoruz|siparişsiz ziyaret nedenleri|ret nedenlerini göster|neden satış yapılamadı|reddedilen sipariş|müşteri neden almadı|satışsız ziyaretler|sipariş alınamayan noktalar',
 conversion:'dönüşüm oranı nedir|sipariş dönüşümünü göster|en düşük dönüşüm hangi ekipte|ziyaret verimliliği|dönüşümü düşük temsilciler|kaç sipariş aldık|sipariş sayımız kaç|dönüşüm|siparişe dönüşme oranı',
 shelf:'rafta eksik ürünler|raf bulunurluğu kaç|raf eksikleri|stoksuzluk hangi ekipte|rafta yokluk|rafta bulunurluk|raf performansı',
 cooler:'soğutucu performansı|soğutucu uyumu hangi ekipte düşük|dolaplarda yabancı ürün|soğutucuda izinli ürün payı|soğutucu analizi|dolap verimliliği',
 delivery:'teslimat kalitesi|zamanında tam teslimat|eksik teslim edilen siparişler|lojistik sorunu|hangi distribütör teslimat aksatıyor|otif|teslimatlar',
 profit:'katkı kârı ne kadar|karlılık ne durumda|en iyi marj|ülkeleri katkıya göre sırala|brüt kâr marjı|ne kadar kazandık|kâr marjı|katkı oranı nedir',
 scenario:'dönüşüm üç puan artarsa ne olur|sipariş tutarı yüzde on artsa ne kazanırız|sepet yüzde beş artarsa etkisi|dönüşüm artışı senaryosu|müdahale simülasyonu|satış senaryosunu hesapla|sepet büyürse ne olur|ek ziyaret yapsak ne kazanırız',
 task:'açık görevlerimi göster|kaç görev var|bekleyen işlerim|görev listem|kimde açık iş var|görev atamak istiyorum|kontrol bekleyen görevler',
 sales:'net satış kaç lira|ciro ne kadar|satış hedefi ne durumda|bölgesel satış performansı|satışlar nasıl|en çok satan ülke|en düşük satışlı bölge|en başarısız ekip|en iyi satış elemanı|satışları karşılaştır|ciro büyümesi|bugünkü satışım|toplam ciro|ciromuz kaç|satış|ciro',
 summary:'durum özeti|yönetici özeti hazırla|bugünün özetini ver|nasıl gidiyoruz|ekibimi özetle|performansımı özetle|genel durum|bana özet çıkar|ne yapmalıyım|hangi konuya odaklanmalıyım|bugün ne yapayım|özet'
};
const cleanQuestion=t=>normalize(t).replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();
function learnIntents(){
 const docs=[],df=new Map();
 function features(s){
  let bag=new Map(),tokens=cleanQuestion(s).split(' ').filter(x=>x.length>=3&&!['olan','bir','kac','ne','bugun','icin','hangi','kadar','nasil','goster','sadece','gune','gun','son','onu','neden','durumda','nedir','fazla'].includes(x));
  for(let a of tokens){
   let w='^'+a+'$';
   for(let n of [3,4])for(let i=0;i+n<=w.length;i++){let gram=w.slice(i,i+n);bag.set(gram,1)}
   bag.set('w:'+a,1.6)
  }
  return bag
 }
 for(let [key,list] of Object.entries(examples))for(let x of list.split('|')){
  let bag=features(x);for(let g of bag.keys())df.set(g,(df.get(g)||0)+1);docs.push({key,bag})
 }
 function tfidf(bag){
  let norm=0;
  for(let [g,x] of bag){let f=x*(Math.log((docs.length+1)/((df.get(g)||0)+1))+1);bag.set(g,f);norm+=f*f}
  for(let [g,x] of bag)bag.set(g,x/Math.sqrt(norm||1));
  return bag
 }
 docs.forEach(x=>tfidf(x.bag));
 return s=>{
  let q=tfidf(features(s));
  let neighbours=docs.map(x=>{let score=0;for(let [g,b] of x.bag)score+=b*(q.get(g)||0);return [x.key,score]}).sort((a,b)=>b[1]-a[1]).slice(0,7);
  let votes={};for(let [key,score] of neighbours)votes[key]=(votes[key]||0)+score**3;
  let ranked=Object.keys(votes).sort((a,b)=>votes[b]-votes[a]);
  return {key:neighbours[0][1]>.185?ranked[0]:'unknown',score:neighbours[0][1]}
 }
}
const inferIntent=learnIntents();

