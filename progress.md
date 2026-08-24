# Cevaba Dikkat — Proje Günlüğü

Bu dosya, uygulamadaki her düzenleme grubunda güncellenir.

## 2026-08-22 — Başlangıç: Backend çekirdeği

- FastAPI servis iskeleti ve CORS yapılandırması eklendi.
- Değerlendirme, terim, cevap ve sonuç uç noktaları oluşturuldu; ilk sürümde veri yerel bellek içinde tutulur.
- Türkçe için değiştirilebilir bir normalizasyon/lemma + n-gram katmanı eklendi. Şimdilik hafif, deterministik ek normalizasyonu kullanır; Zemberek entegrasyonu için modül ayrık tutuldu.
- BERTurk attention, kritik %50 token seçimi, batch masking ve log-uzayında geometrik ortalama servis olarak eklendi.
- Model yüklenemediğinde uygulamanın arayüz akışını test edebilmek için açıkça `demo` olarak işaretlenen, BERTurk sonucu olmayan deterministik önizleme modu eklendi.
- Terminoloji, bağlamsal ve final skorlar sırasıyla `T`, `C`, `S = 0.30T + 0.70C` olarak hesaplanır.
- Temel lemma + n-gram davranışı için iki test eklendi.

## 2026-08-22 — React + Tailwind arayüzü

- Vite/React/Tailwind yapılandırması eklendi.
- Akademik ve sakin görsel dilde tek sayfalık öğretmen akışı oluşturuldu: değerlendirme bilgileri, terim rubriği, öğrenci cevapları, analiz tetikleme ve sıralı sonuç tablosu.
- Öğrenci detay paneli; T/C/S skorları, bulunan/bulunmayan terimler, attention/masking tablosu ve yöntemin yorum sınırını gösterir.
- Frontend API istemcisi FastAPI uç noktalarına bağlandı; API ulaşılamama ve analiz hataları görünür durum mesajıyla ele alınıyor.
- BERTurk çalıştığında ve önizleme modunda arayüzde farklı durum etiketleri gösterilir; önizleme sonuçları BERTurk sonucu gibi sunulmaz.

## 2026-08-22 — Derleme düzeltmesi

- Frontend bağımlılıkları yüklendi ve `package-lock.json` oluşturuldu.
- Tailwind marka renkleri yerleşik ton paletini gölgeliyordu; marka varsayılanı korunurken `teal-*` ve `amber-*` tonlarının kullanılabilmesi sağlandı.
- Dinamik üretilen Tailwind sınıfı sabit sınıf seçimine dönüştürüldü; üretim CSS derlemesinde stilin atlanması önlendi.

## 2026-08-22 — Terminoloji testi düzeltmesi

- Testler `alanın` ve `akımın` biçimlerinde hafif lemma yaklaşımının iyelik/hal son ekini yanlış bıraktığını ortaya çıkardı.
- Normalizasyon kuralı güncellendi; `-ın/-in/-un/-ün` kaldırılırken kökün sonundaki `n` artık yanlışlıkla silinmiyor.

## 2026-08-22 — Doğrulama ve kullanım notları

- Frontend üretim derlemesi `npm run build` ile başarılı tamamlandı.
- Terminoloji testleri `2 passed` sonucu verdi.
- FastAPI uçtan uca akışı; değerlendirme oluşturma, terim/cevap ekleme, analiz ve sonuç şeması için kontrollü önizleme modunda başarıyla test edildi.
- BERTurk'ün ilk indirme işlemi ağ koşullarına bağlı ve uzun sürdüğünden, testte kasıtlı olarak atlandı. Gerçek backend çalışma yolunda model bir kez yüklenip cache'lenir.
- `README.md` eklendi: kurulum, çalıştırma, puanlama, doğrulama komutları ve v1 lemma sınırlaması dokümante edildi.

## 2026-08-22 — Yerel API erişimi

- İnceleme sırasında 8000 portunda FastAPI sürecinin çalışmadığı doğrulandı; bu durum arayüzdeki “FastAPI sunucusunu başlatın” mesajına neden oluyordu.
- `127.0.0.1:5173` üzerinden açılan Vite arayüzü için de CORS izni eklendi; artık hem `localhost` hem `127.0.0.1` yerel adresleri desteklenir.
- Eksik `pip`, FastAPI ve Uvicorn paketleri proje içindeki `backend/.venv` ortamına kuruldu.
- API, bu ortam üzerinden otomatik yeniden yüklemeyle `http://127.0.0.1:8000` adresinde başlatıldı; `/api/health` uç noktası `200 OK` doğrulaması verdi.

## 2026-08-22 — BERTurk model ortamı

- Sanal ortamda eksik olan CPU-uyumlu PyTorch (`2.13.0+cpu`), Transformers ve NumPy paketleri kuruldu. NVIDIA/CUDA bağımlılıklarını indiren genel PyPI paketi yerine Intel grafik donanımına uygun CPU paketi kullanıldı.
- BERTurk ağırlıkları başarıyla indirildi ve model yüklemesi doğrulandı.
- Transformers'ın varsayılan SDPA attention uygulaması attention matrislerini döndürmediği için model yükleme ayarı `attn_implementation="eager"` olarak güncellendi. Bu, attention-guided kritik token seçimi için gereklidir.
- Gerçek BERTurk analiz fonksiyonu ve çalışan FastAPI sunucusu üzerinden HTTP tabanlı uçtan uca değerlendirme başarıyla doğrulandı; `/api/health` artık `model_mode: berturk` döndürüyor.
- `requirements.txt` CPU-only PyTorch sürümüne sabitlendi; yeni ortamlar gereksiz CUDA paketleri indirmeden aynı kurulumu tekrar edebilir.

## 2026-08-22 — Bilgi mimarisi ve sayfa tasarımı

- Üst menüye Değerlendirme, Hesaplama ve Hakkında bağlantıları eklendi; sayfa içi bölümler sabit navbar üzerinden erişilebilir hâle getirildi.
- “Hesaplama” bölümü, T/C/S bileşenlerini ve formülleri ayrı bir metodoloji alanında açıklar.
- “Hakkında” bölümü; projenin amacını, kullanım sınırlarını ve tasarım ilkesini içerir.
- Yan paneldeki “Sistem nasıl çalışır?” kutusu kaldırıldı; öğrenci analiz detayı korunarak sadeleştirildi.

## 2026-08-22 — Sayfa yolları

- React Router eklendi; navbar artık sayfa içi bağlantı yerine gerçek uygulama yollarına yönlendirir.
- Değerlendirme `/`, hesaplama metodolojisi `/hesaplama`, proje açıklaması `/hakkinda` yoluna taşındı.

## 2026-08-22 — Hakkında sayfası birleştirmesi

- Hesaplama ve Hakkında içerikleri tek `/hakkinda` sayfasında birleştirildi.
- Navbar sadeleştirildi; yalnızca Değerlendirme ve Hakkında bağlantıları gösterilir.
- Eski `/hesaplama` yolu, kaydedilmiş bağlantıların bozulmaması için `/hakkinda` adresine yönlendirilir.

## 2026-08-22 — Navbar sadeleştirmesi

- Navbar sayfa bağlantıları yatay ekran merkezine sabitlendi.
- “BERTurk hazır / Yerel çalışma modu” durum rozeti üst çubuktan kaldırıldı.

## 2026-08-22 — C katmanı kritik-token ağırlığı

- Noktalama ve bağımsız anlam taşımayan WordPiece devam tokenları kritik-token adaylarından çıkarıldı; yüksek olasılıklı `.` tokenının C skorunu yapay biçimde yükseltmesi önlendi.
- Tüm sözcüksel adaylar tek maskeli batch içinde değerlendiriliyor. Kritik %50 seçiminde attention ile düşük gerçek-token olasılığından türetilen surprisal sinyali birleştirildi.
- Seçilen tokenların geometrik ortalaması artık attention-surprisal ağırlıklıdır; düşük olasılıklı ve bağlamda merkezi tokenlar daha yüksek etki oluşturur.
- Öğrenci detay tablosuna C ağırlığı eklendi.

## 2026-08-22 — Yüklem-adayı düzeltmesi

- Surprisal ağırlığının konu terimlerini gereğinden fazla cezalandırdığı gözlemlendi ve kaldırıldı.
- Kritik token setine Türkçe cümlelerdeki son sözcüksel token zorunlu “yüklem adayı” olarak eklendi; bu token iki kat C ağırlığıyla değerlendirilir.
- Böylece yalnızca yüklemi değişen doğru/ters ilişki cümlelerinde ilişki taşıyan tokenın C skoruna doğrudan etki etmesi sağlandı. Noktalama filtresi korunur.

## 2026-08-22 — C hesaplamasının sadeleştirilmesi

- Yüklem adayı zorunluluğu ve ek C ağırlığı kaldırıldı.
- C yeniden sade v1 mantığıyla hesaplanır: noktalama dışındaki sözcüksel tokenlarda attention Top-%50 seçimi ve seçilen tokenların eşit ağırlıklı geometrik ortalaması.
- Sonuç detayındaki rol ve C ağırlığı sütunları kaldırıldı; attention sırası, attention skoru ve gerçek token olasılığı gösterilmeye devam eder.

## 2026-08-22 — Soru-bağlamlı C analizi

- BERTurk girdisi yalnızca öğrenci cevabı olmaktan çıkarıldı: model artık `[Soru] [SEP] [Öğrenci cevabı]` çift metin girdisiyle çalışır.
- Attention ve maskeleme adayları yalnızca öğrenci cevabına ait tokenlardan seçilir; soru tokenları puanlanmaz fakat model bağlamını etkiler.
- Böylece C, cevabın sorudan bağımsız dilsel olasılığını değil, soru bağlamındaki masked-token olasılığını kullanır.

## Sıradaki düzenleme

- Zemberek veya eşdeğer tam morfolojik analiz bağdaştırıcısını eklemek ve uzman puanlarıyla deneysel kalibrasyon yapmak.

## 2026-08-22 — NLI tabanlı altyapı: yapılandırma ve giriş modeli

- Yeni yerel analiz zinciri için MLM, kabul-edilebilirlik ve NLI model ayarları eklendi. Eşikler ortam değişkenlerinden ayarlanabilir ve cümle yalnızca iki kalite denetimi de düşükse elenir.
- Değerlendirme şemasına zorunlu `correct_answer` (doğru cevap) alanı eklendi; bu değer NLI öncülü olarak kullanılacak.
- Öğrenci yanıtlarını korumacı biçimde cümlelere bölme ve kısa bağlam-bağımlı devam cümlelerini saptama yardımcıları eklendi.
- Terminoloji hesaplama fonksiyonuna dokunulmadı; formül mevcut toplam ağırlık / bulunan ağırlık mantığıyla korunuyor.

## 2026-08-22 — NLI tabanlı altyapı: eski attention servisi kaldırıldı

- Attention seçimi, kritik token tablosu ve attention-guided C hesabını taşıyan eski model servisi kaldırıldı. Bir sonraki düzenleme grubunda yerine cümle kalitesi ve NLI servisleri eklenecek.

## 2026-08-22 — NLI tabanlı altyapı: model servisleri

- Attention’dan bağımsız MLM servisi, her sözcüksel tokenı sırayla maskeleyip olasılıkların geometrik ortalamasını hesaplar; attention matrisi okunmaz.
- Kabul-edilebilirlik servisi soru–cümle çiftini ikili modelde denetler. Model kartında etiket eşlemesi bulunmadığı için kabul edilebilir sınıf indeksi açık ve ortam değişkeniyle değiştirilebilir yapılandırma olarak tutulur.
- Türkçe NLI servisi doğru cevap–öğrenci cümlesi çiftinden doğrulama, nötr ve çelişki olasılıklarını üretir. Etiket indeksleri varsayılmadan model yapılandırmasından okunur.
- Tüm modeller tembel yüklenir; indirme/yükleme sorunu yaşanırsa ilgili sinyal sonucu bozmadan açık bir notla atlanır.

## 2026-08-22 — NLI tabanlı altyapı: değerlendirme akışı

- Sağlık ucu artık üç modelin adını ve yüklenme durumunu ayrı ayrı döndürür.
- Değerlendirme ucu, her öğrenci yanıtını cümle düzeyinde kalite denetiminden geçirir ve elenmeyen cümleleri öğretmenin doğru cevabıyla NLI karşılaştırmasına sokar.
- En güçlü çelişki, en güçlü doğrulama yerine baskın uygulanır. NLI etkisi imzalıdır; final formülü `0.30T + 0.70×NLI etkisi` ile hesaplanır ve kullanıcı puanı 0–100 aralığına sınırlandırılır.
- Terminoloji skoru mevcut hesaplamayla yanıtın tamamında ayrı olarak hesaplanmaya devam eder.

## 2026-08-22 — NLI tabanlı altyapı: eski arayüz ayrıntısı kaldırıldı

- Attention, kritik token ve maskeli-token olasılığına dayalı eski sonuç arayüzü kaldırıldı. Yerine doğru cevap, cümle kalitesi ve NLI ilişkisini görünür kılan arayüz getirilecek.

## 2026-08-22 — NLI tabanlı altyapı: değerlendirme ve Hakkında arayüzü

- Değerlendirme formuna öğretmenin yazacağı zorunlu “doğru cevap” alanı eklendi; açıklama bu metnin NLI öncülü olduğunu açıklar.
- Sonuç paneli attention/token tablosu yerine öğrenci cümlesi, MLM yüzdesi, kabul-edilebilirlik yüzdesi, NLI etiketi, sınıf olasılıkları ve imzalı NLI etkisini gösterir.
- Terminoloji alanı ve `T = bulunan ağırlık / toplam ağırlık × 100` açıklaması korunarak sonuç tablosunda NLI etkisi ayrı gösterildi.
- `/hakkinda` sayfası önce Cevaba Dikkat’in amacı, öğretmenin rolü ve sınırlarıyla başlar; yöntem/matematik bölümü ikinci sıraya taşındı ve üç model katmanına göre güncellendi.

## 2026-08-23 — NLI akış testi

- Bağımsız `unittest` senaryosu eklendi. Gerçek model indirmeden doğru, nötr, çelişkili ve kalite kapısında elenen cevapların ayrı etki oluşturduğunu denetler.

## 2026-08-23 — NLI altyapısı doğrulama ve dokümantasyon

- Backend modülleri derlendi; cümle-bazlı NLI akışının `unittest` senaryosu başarıyla geçti.
- FastAPI sağlık ucu yerel olarak doğrulandı ve üç modelin adını/yüklenme durumunu döndürüyor.
- Frontend üretim derlemesi `npm run build` ile başarılı tamamlandı.
- `README.md`; üç yerel model, doğru cevap alanı, yeni puanlama formülü ve `unittest` doğrulama komutuyla güncellendi.

## 2026-08-23 — Sonuç ayrıntısı düzenlemesi: eski sıkışık panel kaldırıldı

- Sağ kenardaki dar öğrenci analizi paneli ve eski NLI kuralı kutusu kaldırıldı. Sonuç ayrıntısı, sıralamanın altında tam genişlikte yeniden kurulacak.

## 2026-08-23 — Sonuç ayrıntısı düzenlemesi: tam genişlik ve grafik

- Öğrenci analizi, sonuç sıralamasının hemen altına tam genişlikte taşındı; sağ kenar paneli kaldırıldığı için puan kartları ve cevap metinleri ferah alan kullanır.
- “Çelişki varsa…” metni ve NLI kuralı kutusu kaldırıldı. Öğrenci cevabı ile öğretmenin doğru cevabı korunarak yan yana gösterilir.
- Terminoloji ayrıntısı tam genişlikli ayrı bölüme taşındı; bulunan ve bulunmayan terimler daha geniş okunur biçimde ayrıldı.
- Her öğrenci cümlesinin doğrulama, nötr ve çelişki olasılıklarını gösteren yatay çubuk grafikler eklendi. Cümle kalite/NLI tablosu bu grafiğin altında tam genişlikte yer alır.

## 2026-08-23 — Öğrenci analizi ferahlatması

- Öğrenci analizi üst bölümünden formül, katsayı ve ölçek dili çıkarıldı; teknik formüller yalnızca Hakkında/Yöntem sayfasında tutuldu.
- Cevap kartları, puan kartları ve terminoloji bölümü daha geniş iç boşluk ve daha açık açıklamalarla düzenlendi. Ayrıntı alanı artık değerlendirme sonucunu okumaya, yöntem sayfası ise matematiği incelemeye ayrılmış durumda.

## 2026-08-23 — Öğrenci analizi hiyerarşisi

- Ayrıntı bölümleri arasındaki dikey boşluk belirgin biçimde artırıldı; öğrenci ve doğru cevap yan yana yerine alt alta yerleştirildi.
- NLI grafik kartları iki sütunlu sıkışık düzenden tek sütunlu, geniş çubuk düzenine taşındı.
- Tekrarlayan yoğun tablo kaldırıldı; cümle kalite/NLI bilgileri her cümle için geniş, okunabilir kartlara dönüştürüldü.

## 2026-08-23 — Kalite kapısında sıralama dışı bırakma

- Bir öğrenci yanıtında kalite kapısında elenen cümle bulunursa final puan doğrudan `0` yapılır.
- Bu yanıtlar puan sıralamasına katılmaz; API sonucu `excluded_from_ranking` ve açıklayıcı neden alanıyla işaretlenerek en sona ayrılır.
- Bu davranış, anlamsız cümle içeren bir yanıtın terim puanıyla sıralamada yer almasını engeller.

## 2026-08-23 — Sıralama dışı arayüzü

- Sonuç tablosunda kalite kapısında elenen yanıtlar sıra numarası almıyor, `Sıralama dışı` rozetiyle en sonda gösteriliyor.
- Ayrıntı görünümünde bu durum ve nedeni görünür; böylece yanıt öğretmen tarafından incelenebilir ama sıralama puanını etkilemez.

## 2026-08-23 — Sonuç ekranı görsel yeniden tasarımı

- Yoğun sonuç tablosu kaldırılarak öğrenciler; sıra, final puanı, terminoloji ve NLI etkisini açıkça ayıran seçilebilir kartlara dönüştürüldü.
- Sıralanan ve kalite kapısında elenen cevaplar iki ayrı görsel gruba ayrıldı; seçim durumu belirginleştirildi.
- Seçili öğrenci için koyu renkli tek bir puan özeti oluşturuldu; cevap karşılaştırması, terminoloji ve cümle analizi bağımsız geniş bölümlere taşındı.
- Aynı cümleyi iki kez gösteren ayrı NLI grafiği ve ayrıntı listesi birleştirildi. Kalite sinyalleri, NLI etkisi ve olasılık çubukları artık her cümle için tek kartta okunuyor.
