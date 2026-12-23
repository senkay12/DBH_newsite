# Resort Yönetim Kokpiti — araştırma ve model notları

23 Aralık 2026 · Antalya resort ve resort grupları için tasarım dayanağı

Bu çalışma, sekiz uluslararası referansın kamuya açık resmî ürün dokümanlarını ve muhasebe kaynaklarını karşılaştırır. Ürünlerin ücretli ortamlarında bağımsız performans testi yapılmadı; “dünyanın en iyisi” sıralaması değildir. Aşağıdaki doğrulanmış özellikler kaynakların kendi açıklamalarıdır. “Önerimiz” bölümleri ise bu simülatör için tasarım ve hesaplama önerileridir; ticari ürünlerin algoritmalarının kopyası veya doğrulanmış eşdeğeri değildir.

## 1. Sekiz referanstan alınan karar ilkeleri

| Referans | Resmî kaynakta doğrulanan yaklaşım | Bu simülatör için önerimiz | Sınır / ihtiyaç |
|---|---|---|---|
| **STR / CoStar** | Doluluk, ADR, RevPAR ve rekabet grubu kıyaslaması. ADR oda gelirini satılan oda-geceye, RevPAR mevcut oda-geceye böler. | Fiyat ve doluluk etkisini ayrı gösteren KPI seti; MPI/ARI/RGI; aynı dönemde aynı ürün tanımını kıyaslama. | Gerçek rekabet verisi lisanslı veri kaynağı veya kullanıcı girdisi gerektirir. Paket fiyatı ile oda-only ADR karşılaştırılmaz. [Kaynak](https://www.costar.com/en-gb/gbr/products/str-benchmark/resources/faqs) |
| **HFTP / USALI 12** | All-inclusive işletmeler için ayrı paket geliri ve oda, F&B, eğlence gider tabloları; paket dışı gelirler için ayrı yapı. | Her şey dahil geliri bir kez say; dahil hizmetleri gelir olarak ikinci kez ekleme. Paket dışı spa, premium içecek ve benzeri satışları ayrı tut. | Bu yönetim modeli tam USALI hesap planı, denetim veya uygunluk sertifikası değildir. [Kaynak](https://www.hftp.org/downloads/documents/usali/usali12_presentation.pdf) |
| **HotStats** | Gelir kıyasının ötesinde tam işletme kâr-zarar görünümü, TRevPAR, GOPPAR, departman giderleri ve işçilik ölçümleri. | CEO ana ekranında ciro kadar GOP, GOP marjı ve gelirden kâra dönüşümü öne çıkar; oda başına gelir ile oda başına kârı birlikte göster. | Basitleştirilmiş maliyet varsayımları gerçek büyük defterin yerini tutmaz. [Kaynak](https://www.hotstats.com/blog/hotel-revenue-benchmarking-vs-profit-benchmarking) |
| **Lighthouse** | Portföy düzeyinde bütçe, tahmin, rezervasyon pickup/pace ve ticari performansın birlikte görünmesi; sapma ve fırsat tespiti. | Baz plan, alternatif senaryo ve bütçe arasındaki farkı görünür kıl; yöneticiye önce müdahale gerektiren otelleri göster. | Gerçek pickup/pace için farklı tarihlerde alınmış rezervasyon anlık görüntüleri gerekir. Elle girilen doluluk pickup değildir. [Kaynak](https://www.mylighthouse.com/platform/performance) |
| **Oracle OPERA** | Tesis/tarih filtreleri, oda tipi kırılımı, finansal görünüm; 7 ve 30 günlük pickup; ekrandan ayrıntıya inme. | Grup → tesis → dönem akışı; finansal köprü ve ortak veri sözlüğü; her rakamın kaynağını ve kapsamını açıklama. | OPERA entegrasyonu kurulmadan canlı PMS verisi veya rezervasyon ayrıntısı varmış gibi gösterilmemeli. [Kaynak](https://docs.oracle.com/en/industries/hospitality/opera-reporting-analytics/ugrna/c_dashboards.htm) |
| **Duetto** | Oda tipi, segment ve kanallara göre fiyatlama; portföy tahmini; grup talebinin bireysel talebi yerinden etme etkisiyle değerlendirilmesi. | Kanal maliyetleri ve fiyat/doluluk senaryolarını birlikte modelle; grup veya tur operatörü anlaşmasını net katkıyla değerlendir. | Fiyat artırmanın doluluğu nasıl değiştireceği veriden kalibre edilmeden “optimum fiyat” iddiası kurulamaz. [Kaynak](https://www.duettocloud.com/en-us/multi-property-groups) |
| **IDeaS G3** | Talep, fiyat ve envanter değişikliklerinin uygulamadan önce what-if analizi; senaryoların KPI etkilerini karşılaştırma. | Senaryo kopyalama, yan yana karşılaştırma, iki değişkenli duyarlılık matrisi; sonuçların hangi varsayımla değiştiğini gösterme. | Statik varsayım simülasyonu; öğrenilmiş talep modeli, LOS optimizasyonu veya otomatik fiyat dağıtımı değildir. [Kaynak](https://cdn.mediavalet.com/usil/ideas/zn2WNPKQQUyRhojJrFc92w/jZBQROwp5UuwbKwiFPZSfA/Original/G3%20RMS%20User%20Interaction%20Tools%20Datasheet%20EE.pdf) |
| **Mews BI** | Tesis ve grup filtresiyle gelir, doluluk, ADR, RevPAR, segment ve trend görünümü; son güncellenme zamanını gösterme. | Tüm grup ve tek tesis için aynı hesap mantığı; karşılaştırılabilir portföy tablosu; veri güncelliği etiketi. | Doküman iki saatlik güncelleme periyodu bildirir; bu simülatör ise yalnızca girilen veya içe aktarılan veri kadar günceldir. [Kaynak](https://help.mews.com/s/article/The-Multiproperty-dashboard-in-Mews-Business-Intelligence) |

## 2. Antalya resort modelinde kritik muhasebe ayrımları

**Paket satışını doğru tanımlama.** Fiyatın oda-gece başına mı, kişi-gece başına mı olduğu zorunlu seçim olmalı. Örneğin 200 EUR oda-gece ile 100 EUR kişi-gece yalnızca ortalama iki ücretli kişi varsayımında aynı gelir üretir. Çocuk, ücretsiz konaklayan ve personel misafir maliyetleri ücretli kişi sayısıyla otomatik olarak eşitlenmemeli.

**All-inclusive çift sayımı önleme.** Paket içindeki yemek, içecek ve eğlence için maliyet ayrı izlenir; aynı hizmetler toplam gelire yeniden eklenmez. HFTP'nin açıklamasında paket geliri bütün olarak ele alınır, paket kârı ilişkili gider bileşenleri düşülerek değerlendirilir. [HFTP uygulama sunumu](https://www.hftp.org/downloads/documents/annual-convention/ac24-pres-usali02.pdf)

**Oda gelirinin tahsisi.** Yönetim analizi için paketin oda payı tahmin edilebilir; bu pay açıkça bir varsayım olarak etiketlenir. Böyle bir tahsis kullanılırsa kalan paket geliri departmanlar arasında dağıtılır fakat toplam paket geliri değişmez. Paket ADR ile oda payı ADR aynı isimle gösterilmemeli. Rekabet setinde muhasebe kapsamı bilinmiyorsa RGI gösterimine “karşılaştırılabilirlik doğrulanmadı” notu eklenmeli.

**Brüt/net kanal fiyatı.** Tur operatörü sözleşmesindeki net oda fiyatından tekrar komisyon düşülmez. Brüt fiyat için komisyon, ödeme maliyeti ve diğer satış giderleri ayrı hesaplanır. İndirim, vergi ve komisyon kapsamı tek sözlükle tanımlanmalı. “Net katkı” muhasebe anlamındaki net dönem kârıyla karıştırılmamalı.

**GOP, EBITDA ve nakit birbirinden farklıdır.** GOP; işletme gelirleri eksi departman ve dağıtılmamış işletme giderleridir. Yönetim ücretleri ve ilgili işletme dışı gider/gelirler ayrı köprüyle EBITDA'ya bağlanmalıdır. Faiz, amortisman ve gelir vergisi EBITDA'dan sonra gelir; CAPEX ise nakit akışında ayrıca yer alır. Kira uygulaması ve IFRS 16 kapsamı seçilen muhasebe politikasıyla eşleştirilmeden evrensel bir EBITDA uyumu iddia edilmez. HFTP'nin işletmeci/sahip özet tabloları bu ayrımı destekler. [HFTP özet tablo kaynağı](https://www.hftp.org/downloads/documents/usali/resources/usali11_resources_collection.pdf)

## 3. Açık formül sözlüğü — önerilen simülasyon mantığı

Tanımlar: `A` mevcut satılabilir oda-gece, `S` satılan oda-gece, `G` hizmet verilen kişi-gece, `Rroom` karşılaştırılabilir oda geliri, `Rtotal` toplam işletme geliri. Oranlar hesaplamada 0–1, ekranda yüzde olarak tutulur. Gelir ve giderler aynı dönem, para birimi ve vergi kapsamındadır.

| Ölçü | Formül / hesaplama kuralı |
|---|---|
| Satılabilir kapasite | Günlük kullanılabilir oda sayılarının toplamı. Basit senaryoda oda sayısı × açık gün; oda dışı envanter veya kapanma ayrıca ele alınır. |
| Satılan oda-gece | `S = A × doluluk` |
| Kişi-gece | `G = S × oda başına ortalama hizmet verilen kişi` |
| Paket geliri | Oda bazında `S × paket oda fiyatı`; kişi bazında ücretli kişi-gece × kişi fiyatı. |
| Toplam gelir | Paket/oda geliri + yalnızca paket dışı gelirler. |
| Doluluk | `ΣS / ΣA` |
| ADR | `ΣRroom / ΣS` |
| RevPAR | `ΣRroom / ΣA` |
| TRevPAR | `ΣRtotal / ΣA` |
| GOPPAR | `ΣGOP / ΣA` |
| GOP marjı | `ΣGOP / ΣRtotal` |
| Birim değişken katkı | Satılan oda-gece başına gelir − o satışa bağlı dağıtım ve hizmet maliyetleri. |
| Başabaş doluluğu | Sabit işletme giderleri / (`A × birim değişken katkı`). Katkı ≤ 0 ise sonlu başabaş yok; sonuç > %100 ise mevcut kapasitede erişilemez. |
| Flow-through | `(GOP_senaryo − GOP_baz) / (R_senaryo − R_baz)`. Gelir farkı sıfır veya çok küçükse oran yerine tutar göster. Gelir azalırken yorumun değiştiğini belirt. |
| MPI / ARI / RGI | Sırasıyla tesis doluluk / rakip doluluk; tesis ADR / rakip ADR; tesis RevPAR / rakip RevPAR; her biri × 100. |

ADR ve RevPAR tanımları [CoStar sözlüğüne](https://www.costar.com/en-gb/gbr/products/str-benchmark/resources/glossary) dayanır. Diğer satırlar modelde kullanılacak açık aritmetik ve uygulama kurallarıdır. Grup göstergeleri otel oranlarının basit ortalaması değildir: önce tutarlar ve oda-geceler toplanır, sonra bölünür. Farklı para birimindeki gelirler önceden ortak para birimine çevrilir. Sıfır paydada sonuç sıfır değil “hesaplanamıyor” olmalıdır.

Başabaş hesabı sabit fiyat/kanal karması ve doğrusal değişken maliyet varsayımına dayanır. Personel vardiyası, açılacak blok veya kapasite eşiğinde sıçrayan giderler varsa parça parça hesaplama gerekir. Yıllık sabit giderler, yalnızca açık gün sayısıyla yanlışlıkla küçültülmemelidir; kapalı sezon giderleri de modele girer.

## 4. Kur, enflasyon ve yatırım kararları

**Kur etkisi:** EUR gelirli, TRY maliyetli bir otelde EUR/TRY değişimi sadece raporun para simgesini değiştirmez. Yerel maliyetin EUR eşdeğeri `TRY maliyet / TRY başına EUR değil, EUR başına TRY kuru` olarak hesaplanır; açık yazımla `TRY maliyet / (1 EUR'nun TRY karşılığı)`. TRY maliyet enflasyonu ayrıca uygulanır. EUR bağlantılı giderler TRY maliyetlerle aynı kura duyarlı değildir. Bu nedenle maliyetlerin yerel para payı açık bir varsayım olmalı. Gerçek nakit kur farkı, tahsilat tarihi ve hedge ayrı veri gerektirir.

**Kur dönemi:** Baz yıl ve senaryo yılını sabit kurla karşılaştırmak operasyonel değişimi; dönem kurlarıyla karşılaştırmak raporlanan sonucu gösterir. Bu iki görünüm karıştırılmamalı. Güncel kurla geçmiş tüm yılları yeniden çevirme, muhasebe kâr-zarar çevrimiyle aynı işlem değildir.

**NPV:** `NPV = −ilk yatırım + Σ[CF_t / (1+r)^t]`. İlk yatırım `t=0` ise bir yıl iskonto edilmez. Nakit akımı ve iskonto oranı aynı para birimi, nominal/reel yaklaşım ve vergi kapsamını kullanmalı. İlk yatırımın ayrı işlenmesi ve dönem sonu nakit akımları [Microsoft NPV dokümantasyonunda](https://support.microsoft.com/en-us/excel/functions/npv-function) da açıklanır.

Basit “ek GOP × süre” yatırım getirisi değildir. Yatırım değerlendirmesinde ek CAPEX, bakım yatırımı, işletme sermayesi, vergi ve tahsilat gecikmesi gerekebilir. Bunlar girilmiyorsa sonuç **vergi öncesi basitleştirilmiş proje NPV'si** olarak adlandırılmalı. Kira veya tüm oteli satın alma değeri hesaplanıyormuş gibi sunulmamalı. Sabit yıllık fayda ve kalıntı değeri sıfır gibi tercihler kullanıcıya görünür olmalı. Basit geri ödeme, pozitif yıllık net nakit faydası varsa yatırım / fayda; aksi halde “geri ödeme yok” şeklinde gösterilmeli.

## 5. CEO karar ekranının uygulanabilir kapsamı

İlk sürümde önerilen karar zinciri: **portföy seç → baz durumu gör → fiyat/doluluk/kanal/maliyet/kur varsayımını değiştir → GOP ve başabaş etkisini karşılaştır → senaryoyu adlandır ve dışa aktar**. Ana görünümde en fazla birkaç ana KPI, yanında değişimin nedeni ve en çok etkilenen tesis olmalı. Ayrıntılı varsayımlar ikinci katmanda açılmalı.

Örnek kararlar: “Fiyatı %5 artırmak için ne kadar doluluk kaybına dayanabiliriz?”, “Doğrudan kanal payı artınca dağıtım tasarrufu ne olur?”, “Yerel maliyet enflasyonu ve kur birlikte değişirse hangi tesis başabaşın altına düşer?”, “Yenileme yatırımı varsayılan ek nakit akımıyla hangi koşulda değer yaratır?”

Kural temelli uyarılar hesaplanan eşikleri açıklamalı; “AI önerisi” veya garanti getiri dili kullanılmamalı. Talep elastikiyeti tarihsel veriyle tahmin edilmediği sürece fiyat ve doluluk bağımsız senaryo girdileridir. Bir duyarlılık matrisindeki en yüksek kâr hücresi, pazarda gerçekleşebilir bir optimum olduğunun kanıtı değildir.

## 6. Gerçek işletme kullanımına geçişte veri gereksinimi

| Veri | Kaynak | Sağladığı karar |
|---|---|---|
| Günlük envanter, satış, iptal, oda tipi, konaklama ve rezervasyon tarihi | PMS | Gerçek doluluk, pickup, pace ve ileri rezervasyon görünümü |
| Kanal ve sözleşme bazında brüt/net fiyat, komisyon, tahsilat | CRS/channel manager ve sözleşmeler | Kanal kârlılığı, operatör koşulları, dağıtım giderleri |
| Hesap planı, gider merkezi, bordro, enerji, satın alma | Muhasebe/ERP ve operasyon kayıtları | GOP/EBITDA mutabakatı ve maliyet tahmini |
| Nakit, alacak yaşlandırması, borç ve CAPEX | Finans sistemi | Likidite, borç servisi, gerçek serbest nakit akımı |
| Tanımı doğrulanmış rekabet grubu verisi | Lisanslı benchmark sağlayıcısı | MPI/ARI/RGI ve pazar payı yorumu |

Demo tesisler, demo kurlar ve pazar varsayımları gerçek Antalya piyasa verisi olarak sunulmamalı. Entegrasyonlar kurulana kadar sistem bir **karar simülatörüdür**. Yetkilendirme, değişiklik geçmişi, veri mutabakatı ve senaryo onay akışı üretim sürümünün ayrıca tasarlanacak parçalarıdır.
