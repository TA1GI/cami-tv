# Değişiklik Günlüğü

## v1.0.29 (2027-01-01)
### Hicri Bayram Günü Tam Eşleşmesi & Boşluklu İlçe Dosya Adı Düzeltmesi
- **Tam Gün Hicri Bayram Eşleşmesi (`getDaysToUpcomingBayram`):** `1 Şevval` ve `10 Zilhicce` kontrolleri tam kelime/satır başı eşleşmesine (`/^1\s+Şevval\b/`, `/^10\s+Zilhicce\b/`) çekilerek `11 Şevval` ve `21 Şevval` günlerinin yanlış eşleşmesi giderildi.
- **Boşluklu & Özel Karakterli İlçe Adları (`convertToFilename`):** `19 Mayıs` ve `Karadeniz Ereğli` gibi boşluklu ilçe adları ile küçük `i` harfi dönüşümü düzeltildi (`19MAYIS`, `KARADENIZEREGLI`).
- **Bayram Güncelleme Penceresi:** Bayram verisi periyodik kontrol penceresi bayrama `7` gün kala çalışacak şekilde genişletildi.
- **Sürüm Güncellemesi:** Tüm sürüm sabitleri (`build.gradle` versionCode: 32, versionName: `1.0.29`, `ScreenBridge.kt`, `settings.html`, `sw.js`) `1.0.29` olarak senkronize edildi.

## v1.0.28 (2026-12-21)
### Diyanet & Cami Afiş Panosu (Resim + PDF) ve Sol Üst Logo Yönetimi
- **Sağ Panel & Tam Ekran Afiş Panosu (`🖼️ Afişler`):** Diyanet ve cami duyuru afişlerini telefondan QR ayarlar arayüzüyle yükleyip TV'de gösterme özelliği eklendi.
- **Otomatik PDF & Resim Desteği:** Yüklenen `JPG / PNG / WebP` görsellerin yanı sıra `PDF` dosyaları da Android yerleşik `PdfRenderer` ile otomatik yüksek çözünürlüklü görsellere çevrilip çevrimdışı depolanır (çok sayfalı PDF desteği dahil).
- **Esnek Gösterim & Zamanlama:** Her afiş için `Sağ Panel (Döngüde)`, `Sağ Panel (Sabit)`, `Tam Ekran (Döngüde)` ve `Tam Ekran (Sabit)` modları ile koşullu özel süre/gün/saat/tarih aralığı ve isteğe bağlı **"Aktifken ekran kararmasını durdur"** seçeneği eklendi.
- **Sol Üst Logo Kontrolü:** Ekranın sol üst köşesindeki uygulama logosu artık **Varsayılan (Cami TV)**, **Logoyu Gizle** veya **Özel Logo Yükle** şeklinde özelleştirilebiliyor.
- **Sürüm Güncellemesi:** Tüm sürüm sabitleri (`build.gradle` versionCode: 31, versionName: `1.0.28`, `ScreenBridge.kt`, `settings.html`, `sw.js`) `1.0.28` olarak senkronize edildi.

## v1.0.27 (2026-12-13)
### Android TV Kalite Yönergeleri Uyumu (Banner ve Yuvarlak Simge Düzeltmesi)
- **Tam Boyutlu TV Banner (`drawable-xhdpi/banner.png`):** Şeffaf/XML katmanlı eski `banner.xml` kaldırılarak Android TV kalite yönergelerine uygun, opak (`RGB`), tam boyutlu `320×180` piksel `banner.png` oluşturuldu.
- **Uyarlanabilir (Adaptive) ve Dairesel Simge (`mipmap-anydpi-v26`):** Google TV ve Android TV başlatıcılarındaki dairesel kırpma sorununu gidermek için uyarlanabilir simge mimarisi (`ic_launcher_background`, `ic_launcher_foreground`) ve güvenli alan (`66dp`) içinde ortalanmış dairesel madalyon ikon seti eklendi.
- **Sürüm Güncellemesi:** Tüm sürüm sabitleri (`build.gradle` versionCode: 30, versionName: `1.0.27`, `ScreenBridge.kt`, `settings.html`, `sw.js`) `1.0.27` olarak senkronize edildi.

## v1.0.26 (2026-11-25)
### Günün Duası Türkçe Anlamı (Meali) Entegrasyonu
- **Dua Slaytında Türkçe Anlam (Meal):** Günün duası slaytına Arapça metin ve Türkçe okunuşunun ardından tam ve net Türkçe meali (`slide.data.anlam`) eklendi.
- **İçerik Düzenleyici İyileştirmesi:** İçerik Düzenleyici (Content Editor) listesinde duaların Türkçe anlamının görünürlüğü sağlandı.
- **Sürüm Güncellemesi:** Tüm sürüm sabitleri (`build.gradle` versionCode: 29, versionName: `1.0.26`, `ScreenBridge.kt`, `settings.html`, `sw.js`) `1.0.26` olarak senkronize edildi.

## v1.0.25 (2026-11-24)
### Kayan Yazı Hız Slider'ı, Bağımsız Duyuru Modalı ve Sürüm Senkronizasyonu
- **Kayan Yazı Hız Slider'ı (`px/sn`):** Alt kayan yazı bandı için fiziksel hız slider'ı eklendi (20-120 px/sn, varsayılan: 45 px/sn).
- **Alt Panel Otomatik Gizleme:** Alt kayan yazı bandı kapatıldığında bağlı hız ayar paneli otomatik olarak gizlenir.
- **Ayrı Duyuru Düzenleme Modalı:** Duyuru düzenleme işlemi sayfa içi karmaşadan ayrılarak bağımsız modal penceresine taşındı.
- **Sürüm Senkronizasyonu:** Tüm sürüm numaraları (`versionCode: 28`, `versionName: "1.0.25"`) senkronize edildi ve başlık sürümü `AndroidBridge.getVersion()` köprüsüne bağlandı.

## v1.0.24 (2026-11-24)
### Kayan Yazı Hız Slider'ı, Alt Panel Gizleme ve Ayrı Duyuru Düzenleme Modalı
- **Kayan Yazı Hız Slider'ı (`px/sn`):** Kayan yazı hız ayarı süre bazlı sabit seçeneklerden çıkarılarak diğer ayarlar gibi slider (`range`) formatına dönüştürüldü (20 - 120 px/sn, varsayılan: 45 px/sn). Metin uzunluğu ne olursa olsun fiziksel hız sabit kalarak TV'de en pürüzsüz kayma sağlandı.
- **Alt Kayan Yazı Bandı Kapalıyken Ayarları Gizleme:** Alt Kayan Yazı Bandı kapalı olduğunda, hız slider'ı ve ilgili alt panel otomatik olarak gizlendi (`#sub-ticker`).
- **Ayrı Duyuru Düzenleme Modalı (`duyuru-modal`):** Duyurular listesinde "Düzenle" (✏️) butonuna basıldığında sayfanın altına kayıp formun değişmesi yerine, doğrudan ekranın ortasında açılan bağımsız ve şık bir düzenleme modalı (`#duyuru-edit-modal-backdrop`) geliştirildi. Yeni duyuru ekleme formu ile düzenleme akışı tamamen birbirinden ayrıldı.
- **Sürüm Güncellemesi:** Tüm sürüm sabitleri (`build.gradle` versionCode: 27, versionName: `1.0.24`, `ScreenBridge.kt`, `sw.js`) `1.0.24` olarak senkronize edildi.

## v1.0.23 (2026-11-24)
### Kayan Yazı Akıcılık & Hız Ayarı, Düzenlenebilir Varsayılan Duyurular ve Slayt Süresi Kontrolü
- **TV Kayan Yazı Donanım Hızlandırması & 60fps Akıcılık:** Televizyon panellerinde göz yoran ve titremeye (judder/stutter) sebep olan CSS marquee hareketi, GPU donanım hızlandırma katmanı (`translate3d`, `will-change: transform`, `backface-visibility: hidden`, `contain: paint`) ile optimize edildi. Çizim işlemi TV CPU'sundan GPU Compositor iş parçacığına taşınarak 60fps yağ gibi akıcı hale getirildi.
- **Kayan Yazı Hızı Ayarı:** Ayarlar menüsüne "Kayan Yazı Hızı" seçeneği eklendi (Çok Yavaş [60s], Yavaş [Önerilen - 45s], Normal [32s], Hızlı [20s]). TV panelleri için önerilen "Yavaş" hızı varsayılan yapılarak göz yorulması engellendi.
- **Düzenlenebilir Varsayılan Cami Adabı Duyuruları:** Varsayılan cami hatırlatma ve adabı metinleri ("Camimizde lütfen cep telefonlarımızı sessize alalım veya kapatalım.", "Saflarımızı sık ve düzgün tutalım...") Ayarlar -> Duyurular listesine düzenlenebilir ve silinebilir duyuru olarak eklendi.
- **Duyuru Slayt Gösterim Süresi:** Duyuru ekleme ve düzenleme formuna "Slayt Süresi (sn)" alanı eklendi (`sureSaniye`). Genel duyuru slayt süresi 25 saniye olarak belirlendi; istenirse her slayt duyurusuna özel süre tanımlanabiliyor.
- **Sabah Namazı İmsak Ayarı:** Kullanıcı talebi doğrultusunda "Sabah Namazı İmsaka Göre" seçeneği varsayılan olarak kapalı (`false`) yapıldı.
- **Sürüm Güncellemesi:** Tüm sürüm sabitleri (`build.gradle` versionCode: 26, versionName: `1.0.23`, `ScreenBridge.kt`, `sw.js`) `1.0.23` olarak senkronize edildi.

## v1.0.22 (2026-11-24)
### Evrensel TV Seçim Modalı (TvSelectModal), Akıllı Varsayılanlar ve Arama Geliştirmeleri
- **Evrensel TV Seçim Modalı (`TvSelectModal`):** Atmaca, Sunny, Hi-Level, AOSP ve Google sertifikalı olmayan Android TV WebView bileşenlerinde HTML `<select>` etiketlerinin yerel işletim sistemi seçim pencerelerini açmaması/çökmesi sorunu tamamen giderildi. Kumanda D-Pad yön tuşları (Yukarı/Aşağı), OK (Enter) ve Geri (Back) tuşları ile %100 uyumlu, yüksek kontrastlı ve modern bir TV seçim modal penceresi geliştirildi.
- **TV Modal Tekil Odak & Koyu Tasarım:** Kumanda ile gezinirken önceden seçilmiş eleman ile o anki odak birbirinden netleştirildi; çift seçili görünümü engellendi. İlk kurulum ekranındaki il/ilçe tetikleyicileri koyu ve şık tema arka planına kavuşturuldu.
- **Türkçe Karakter Toleranslı Arama:** İl, ilçe ve içerik arama kutularında büyük/küçük harf ve Türkçe karakter hassasiyeti (İ/i/ı/I, ş/s, ç/c vb.) giderildi; "istanbul" yazıldığında "İstanbul" anında bulunuyor.
- **Akıllı Cami Varsayılan Ayarları:** Varsayılan tema "Zümrüt Yeşili", hava durumu "Açık", güç modu "Namaz Vakti Bazlı" (%100 aktif / %0 pasif karartma), sabah namazı "İmsaka Göre" olarak güncellendi. Ayet (30s), Hadis (30s), Dua (30s), Esma (15s), İmsakiye (45s) süreleri cemaatin okuma hızına göre optimize edildi.
- **Varsayılan Cami Hatırlatma Bandı:** Alt kayan yazı bandı varsayılan metinleri cami adabına uygun olarak güncellendi ("Lütfen camimizde cep telefonlarınızı sessize alınız...", "Saflarınızı sık ve düzgün tutunuz...").
- **TV Kumandası Geri (Back) Tuşu Yalıtımı:** `MainActivity.kt` ve `ScreenBridge.kt` seviyesinde TV modalının açık olma durumu dinlenerek, Geri tuşuna basıldığında ayarlar sayfasından veya uygulamadan çıkmadan yalnızca modal penceresinin kapanması sağlandı.
- **Ağ ve Wi-Fi Kanal Kararlılığı:** Cami içi 2.4 GHz frekansında komşu kanallarla çakışmayı ve paket kaybını önleyecek optimizasyonlar yapılarak TV yerel web sunucusu yanıt süresi milisaniye seviyesine indirildi.
- **Sürüm Güncellemesi:** Tüm sürüm sabitleri (`build.gradle` versionCode: 25, versionName: `1.0.22`, `ScreenBridge.kt`, `sw.js`) `1.0.22` olarak güncellendi.

## v1.0.21 (2026-11-18)
### Android 15 & Google Play Uyumluluk Onarımı
- **Android 15 Açılış Kilitlenmesi Giderildi:** Android 15 (API 35+) ile gelen `BOOT_COMPLETED` üzerinden kısıtlı ön plan hizmeti başlatma yasağı (`ForegroundServiceStartNotAllowedException: FGS type mediaPlayback not allowed to start from BOOT_COMPLETED!`) tamamen çözüldü. `BootReceiver.kt` içerisinden doğrudan servis başlatma çağrısı kaldırıldı; açılış akışı `MainActivity` üzerinden yürütülecek şekilde optimize edildi.
- **Ön Plan Servis İzinleri Temizlendi (Google Play Politikası):** Medya oynatıcısı olmayan uygulamaların `FOREGROUND_SERVICE_MEDIA_PLAYBACK` iznini kullanması Google Play politikalarına aykırı olduğundan, bu izin ve `FOREGROUND_SERVICE` izni `AndroidManifest.xml` dosyasından kaldırıldı.
- **KeepAwakeService Sadeleştirildi:** TV'nin ve CPU'nun uykuya geçmesini engelleyen `PARTIAL_WAKE_LOCK` ve 30 dakikalık TV uyku sayacı sıfırlama mekanizması (`resetVendorSleepSettings()`) korunarak servis standart arka plan servisine dönüştürüldü. TV ekranında lüzumsuz bildirim çubuğu uyarısı çıkması engellendi.
- **Sürüm Güncellemesi:** Tüm sürüm sabitleri (`build.gradle` versionCode: 24, versionName: `1.0.21`, `ScreenBridge.kt`, `settings.html`, `sw.js`) `1.0.21` olarak senkronize edildi.

## v1.0.20 (2026-11-09)
### Terminoloji İyileştirmeleri, Ayarlar Düzeni ve Görünürlük Optimizasyonu
- **Sade ve Tam Türkçe Tema İsimleri:** Ayarlar menüsündeki tema seçenekleri alt çizgi, bölü işareti veya teknik terimlerden arındırılarak temiz Türkçe adlara kavuşturuldu (Koyu Yeşil, Altın Sarısı, Zümrüt Yeşili, Kûfi Kahve, Lacivert, Gece Moru, Turkuaz, Okyanus Mavisi, Gökyüzü Mavisi, Buz Mavisi, Gül Kurusu, Zeytin Yeşili, Açık Beyaz, Otomatik).
- **Sabah Namazı & İmsak Düzeni:** "Sabah Namazı İmsaka Göre" ayarı, doğrudan "Sabah Vaktini Göster" ayarının hemen altına alındı. Ayrıca "Sabah Vaktini Göster" kapalıyken imsak ayarı otomatik gizlenerek gereksiz kalabalık engellendi.
- **Alt Kayan Yazı Bandı (Ticker) İyileştirmesi:** "Alt Ticker Bandı" ibaresi "Alt Kayan Yazı Bandı" olarak güncellendi ve konumu Cuma Yardımı'nın hemen altına, Duyurular bölümünün hemen üstüne yerleştirildi. Duyuru biçimindeki "Sadece Ticker" da "Sadece Kayan Yazı" olarak yenilendi.
- **Cemaat ve Kâmet Terminolojisi:** "Cemaat Dakikaları" ibaresi cami kültürüne uygun şekilde "Kâmet / Cemaat Başlama Süresi (Ezandan kaç dk sonra)" olarak güncellendi.
- **Güç Yönetimi & Akıllı Mod:** Güç yönetimi seçeneklerindeki teknik ve belirsiz "Karma" terimi "Akıllı Mod (Sabit Saat + Namaz Vakti)" olarak netleştirildi.
- **İçerik Düzenleyici İyileştirmesi:** `content-editor.html` filtrelerindeki "Sunucudan Gelenler" seçeneği "Merkezi Arşiv Verileri" olarak güncellendi.
- **Cihaz ESP32 Entegrasyonu Bölümü:** Kart, ayarlar sayfasının en altında Tehlikeli Bölge'nin hemen üstüne taşınarak daha az kullanılan bir alana konumlandırıldı.
- **Sürüm Güncellemesi:** Tüm sürüm sabitleri (`build.gradle` versionCode: 23, versionName: `1.0.20`, `ScreenBridge.kt`, `settings.html`, `sw.js`) `1.0.20` olarak senkronize edildi.

## v1.0.19 (2026-11-09)
### TV Kumanda Deneyimi, Otomatik Kayıt (Auto-Save) ve TV Arkaplan Dosya Seçici
- **Otomatik Kayıt (Auto-Save) Sistemi:** Ayarlar sayfasında seçim yapıldığında (tema, dil, ekran yönü, hava durumu vb.) veya metin girildiğinde (600ms debounce / alandan çıkış) ayarlar anında otomatik kaydedilir. Kullanıcıların sayfa sonuna inip "Kaydet" butonunu arama zorunluluğu ortadan kaldırıldı; ekranın sağ üstünde şık bir *"✓ Kaydedildi"* bildirim rozeti eklendi. Manuel kaydetme butonu da korunmuştur.
- **TV Kumandası (D-Pad) İçin Yerel İl/İlçe Seçim Modalleri:** Televizyonda `SearchableSelect` yerine Android OS'un yerel tekli seçim diyaloğu (`<select>`) tetiklenerek çift imleç, sayfa kayma ve geri tuşu çakışmaları tamamen çözüldü. Kumandadan Geri tuşuna basıldığında ayarlar sayfasından çıkmadan sadece seçim diyaloğu kapatılır.
- **Mobil/Web Görünümünde Arama Kutusu Korundu:** TV dışı cihazlarda (telefon/bilgisayar) il ve ilçe seçimlerindeki hızlı arama (`🔍 Ara...`) kutusu eksiksiz korunarak çalışmaya devam ediyor.
- **TV Üzerinden Doğrudan Arkaplan Resmi Seçebilme:** Android `WebChromeClient` dosya seçici (`onShowFileChooser`) entegre edilerek TV üzerinde takılı USB bellek veya dosya yöneticilerinden resim seçebilme özelliği aktif hale getirildi.
- **Sürüm Güncellemesi:** Tüm sürüm sabitleri (`build.gradle` versionCode: 22, versionName: `1.0.19`, `ScreenBridge.kt`, `settings.html`, `sw.js`) `1.0.19` olarak senkronize edildi.

## v1.0.18 (2026-11-07)
### Android TV & TV Box Tam Donanım Uyumluluğu
- **Android TV Cihaz Filtresi İyileştirmesi:** `AndroidManifest.xml` dosyasından televizyonlarda bulunmayan yerçekimi/ivmeölçer sensörü (`screenOrientation="sensor"`) kaldırıldı.
- **Opsiyonel Donanım Beyanları:** Dokunmatik ekran (`touchscreen`), ivmeölçer (`sensor.accelerometer`), kamera (`camera`), telefon (`telephony`), faketouch, dikey ekran gibi mobil donanımların tümü `required="false"` olarak ayarlandı. Böylece Xiaomi Mi Box, Android TV Box, ADT-3 ve Smart TV cihazları Google Play tarafından %100 uyumlu olarak tanındı.
- **Sürüm Güncellemesi:** Tüm sürüm sabitleri (`build.gradle` versionCode: 21, versionName: `1.0.18`, `ScreenBridge.kt`, `settings.html`, `sw.js`) `1.0.18` olarak senkronize edildi.

## v1.0.17 (2026-11-07)
### İçerik Düzenleyici Çevrimdışı Veri Entegrasyonu ve Sürüm Güncellemesi
- **İçerik Düzenleyici Çevrimdışı Veri Bağlantısı:** `content-editor.html` sayfasına yerleşik veri kütüphanesi (`content-data.js`) script referansı eklendi. Böylece hem Android WebView (file:// protokolü) hem de yerel telefon web sunucusunda ayet, hadis, dua ve Esmâ-ül Hüsnâ listelerinin boş görünmesi sorunu giderildi.
- **Service Worker Önbellek Genişletmesi:** `sw.js` içine `content-editor.html`, `content-editor.css`, `content-data.js` ve `content-editor.js` dahil edilerek çevrimdışı önbellek güçlendirildi.
- **Sürüm Güncellemesi:** Tüm sürüm sabitleri (`build.gradle` versionCode: 20, versionName: `1.0.17`, `ScreenBridge.kt`, `settings.html`, `sw.js`) `1.0.17` olarak senkronize edildi.

## v1.0.16 (2026-11-02)
### 2 Yıllık Kesintisiz Veri, Akıllı Güncelleme ve Google Play Hazırlığı
- **2 Yıllık (730 Günlük) Kesintisiz Vakit Mimarisi:** Diyanet İşleri Başkanlığı'nın 2 yıllık vakit tablolarıyla tam uyumlu çalışan akıllı periyodik güncelleme motoru (`checkPeriodicUpdate`) entegre edildi. Yılbaşı geçişlerinde veya 1 Ocak tarihlerinde yaşanabilecek olası veri kesintileri tamamen önlendi.
- **Otomatik Bayram Namazı Güncellemesi:** Ramazan ve Kurban bayramlarına 4 gün veya daha az kala gece botu tarafından güncellenen `bayram_namazi.json` dosyasını otomatik çekme mekanizması kuruldu.
- **Kiosk TV Yaşam Döngüsü & Sıfır Kesintili Canlı Yenileme (Hot Refresh):** Aylarca açık kalan Kiosk TV'ler için 24 saatlik periyodik kontrol döngüsü başlatıldı. Güncelleme anında sayfa yeniden yüklenmez (`location.reload()` iptal edildi), canlı ekran kesintisiz şekilde bellekte tazelenir.
- **Ayarlar Ekranında Veri Durumu:** Kapsanan yıllar, kalan veri gün sayısı ve son kontrol zamanı göstergesi ile *"Vakitleri ve Bayramı Şimdi Güncelle"* butonu eklendi.
- **Sürüm Güncellemesi & Play Store Uyumluluğu:** Tüm sürüm sabitleri (`build.gradle` versionCode: 19, versionName: `1.0.16`, `ScreenBridge.kt`, `settings.html`) senkronize edildi. Google Play 2026 gereksinimleri doğrultusunda `compileSdk 36`, `targetSdk 36` ve `minSdk 24` (Android 14+ tam uyum) yapılandırıldı. Kiosk başlatma akışı standartlaştırıldı.

## v1.0.15 (2026-05-26)
### Kurban Bayramı Namazı Desteği
- **Kurban Bayramı Vakti Gösterimi:** `data-manager.js`'deki `getBayramWakti()` fonksiyonu, Ramazan Bayramı'nın yanı sıra Kurban Bayramı namazı saatini de destekleyecek şekilde yeniden yazıldı. `bayram_namazi.json` içindeki `kurban` ve `kurban_tarih` alanları artık okunuyor.
- **Akıllı Bayram Seçimi:** Fonksiyon, hem Ramazan hem Kurban Bayramı için kalan günü hesaplayarak ikisinden hangisi daha yakınsa (0-2 gün) otomatik olarak onu ekranda gösteriyor.
- **Senkronizasyon:** `android/app/src/main/assets/web/` dizini, ana `web/` diziniyle tam senkronize edildi. Artık iki kopya arasında sürüm farkı kalmadı.
- **Sürüm Güncellemesi:** Tüm sürüm sabitleri (`build.gradle`, `MainActivity.kt`, `ScreenBridge.kt`, `settings.html`) `1.0.15` olarak güncellendi.

## v1.0.14 (2026-04-20)
### Metin ve Arkaplan Düzeltmeleri
- **Arkaplan Resmi Düzeltmesi:** Arayüz üzerinden yüklenen özel arkaplan resimleri, cihazlarda hafıza taşıması yaratmaması için base64 JSON yerine dosya sistemine kalıcı kaydedilerek `file://` servis altyapısına bağlandı. Ayrıca `z-index` düzeltmeleri ile arkada beliren gereksiz İslami filigran desenleri otomatik gizlendi.
- **Metinsel Güncellemeler (İmsakiye):** "Haftalık İmsakiye" tabiri uygulamadan kaldırıldı; çünkü gösterilen tablolar artık sürelere (15 gün, 30 gün vb.) bağımlılıktan kurtarıldı. Artık menülerde salt "İmsakiye" olarak adlandırılmakta.
- **Sürüm Güncellemesi:** Tümüyle testlenerek sürüm bağımlılıkları `1.0.14` olarak senkronize edildi.

## v1.0.13 (2026-04-18)
### Yeni Tema, Duyuru ve Arayüz Geliştirmeleri
- **Yeni Tema Paketi:** `base.css` içine Turkuvaz, Okyanus, Gökyüzü, Buz Mavisi, Gül ve Zeytin temaları eklendi.
- **Gelişmiş Arka Plan Kontrolü:** Ayarlara resim yükleme, opaklık ve blur yönetimi eklendi; yüklenen görseller canvas ile optimize edilerek performans korunuyor.
- **Modern Duyuru Motoru:** Duyurular için TR/AR/EN çok dilli metin, zaman/tarih/gün bazlı planlama, düzenleme (edit) ve gelişmiş görünüm seçenekleri getirildi.
- **Tam Ekran Gösterim Modları:** `tamEkranModu` ile `surekli` ve `sirali` akışı ayrıldı; sürekli modda carousel sadece tam ekran duyurular arasında dönüyor.
- **Hava Durumu Entegrasyonu:** `weather-manager.js` ile Open-Meteo geocoding + sıcaklık akışı eklendi; çevrimdışı senaryolarda hata toleranslı çalışma sağlandı.

## v1.0.12 (2026-03-19)
### Dinamik "Akıcı (Fluid)" Arayüz Mimarisi
- **Kusursuz Oransal Ölçeklenme:** Tüm bilgi kutuları (İftar/Sahur, Ezan, Bayram) artık geri sayım dairesiyle aynı matematiksel mantıkta (`aspect-ratio` + `container-type: inline-size`) çalışıyor. 
- **Esnek (Flex) Sıkışma Sistemi:** Ekran yüksekliği azaldığında veya yeni bir bildirim eklendiğinde, hiçbir öğe diğerinin üstüne çıkmıyor. Dev geri sayım dairesi "şok emici" (`flex: 8`) olarak görev yapıyor; diğer kutular (`flex: 2` ve `3`) ile tam bir uyum içinde ekranı paylaşıyorlar.
- **Dinamik Metin Boyutlandırma:** Daralma esnasında kutuların genişlikleri orantılı olarak küçülüyor; içlerindeki metinler (`cqi` birimi sayesinde) otomatik ve milimetrik olarak küçülüyor.
- **Statik Media Sorgularının İptali:** Düşük çözünürlükler için yazılan katı (`@media max-height`) kurallar silindi. Yeni Flexbox sistemi 1080p'den 540p'ye kadar tüm çözünürlüklerde arayüzü organik olarak ölçekliyor.
- **Ezan Bildirimi Çakışması Giderildi:** Axen TV gibi cihazlarda ezan okunduğunda bildirimin geri sayım dairesiyle üst üste binmesi %100 engellendi.
- **Ezan State Geçişi Hatası Düzeltildi:** Vakit "Yaklaştı" durumundan "Okunuyor" durumuna geçerken anahtarın (`key`) aynı kalması nedeniyle ekrandaki yazının güncellenmemesi (`app.js`) sorunu giderildi; artık `_lastEzanKey` kontrolüne `isEzanTime` drumu da dahil edildi.

## v1.0.11 (2026-03-19)
### Bayram Namazı Vakti Özelliği
- **Bayram Namazı Bilgi Kutusu:** Bayrama 2 gün kala ekranda otomatik olarak bayram namazı saati ve tarihi gösteren altın renkli bilgi kutusu eklendi.
- **Dinamik Başlık:** Kalan güne göre "Bayram Namazı (2 gün)", "Yarın Bayram Namazı" veya "Bugün Bayram Namazı" şeklinde otomatik güncellenen başlık.
- **Ramazan ile Uyum:** Ramazan banner'ı (Sahur/İftar geri sayımı) ile aynı anda görüntülenebilir, çakışma yok.
- **Yıl Bağımsız:** Kod tarih tabanlı çalışır; GitHub'daki `bayram_namazi.json` güncellendiği sürece her yıl otomatik çalışır.

### Responsive Tasarım İyileştirmeleri
- **CSS Container Queries:** Geri sayım dairesi içindeki yazı ve rakamlar artık `cqi` birimiyle dairenin boyutuna göre otomatik ölçeklenir. Ekran büyüklüğü fark etmeksizin metin her zaman daireye sığar.
- **Düşük Çözünürlük Desteği:** Mi Box (960×540) ve benzeri düşük çözünürlüklü cihazlar için 2 kademeli `@media (max-height)` responsive kuralları eklendi:
  - **≤700px:** Orta panel sıkıştırılır, bayram kutusu tek satıra geçer.
  - **≤550px:** Tüm kutular (sahur, bayram, ezan) agresif şekilde kompakt hale gelir.
- Büyük ekranlardaki (1080p+) mevcut tasarıma hiç dokunulmadı.

### `getBayramWakti()` Düzeltmesi
- **Veri Yapısı Düzeltmesi:** `data-manager.js`'deki `getBayramWakti()` fonksiyonu, `bayram_namazi.json`'ın gerçek veri yapısına (ilçe ID ile anahtarlı obje) uygun hale getirildi.
- **Tarih Parse:** Türkçe tarih formatı ("20 Mart 2026 Cuma") doğru parse ediliyor.

### Değiştirilen Dosyalar
- `data-manager.js` — `getBayramWakti()` fonksiyonu yeniden yazıldı
- `display-manager.js` — `updateBayramBanner()` fonksiyonu eklendi
- `app.js` — `tick()` içinde bayram banner hook eklendi
- `index.html` — `#ls-bayram-info` HTML elementi eklendi
- `landscape.css` — Bayram kutusu stilleri, Container Queries ve responsive `@media` blokları eklendi

## v1.0.10 (2026-03-16)
- **Kumanda Kısayolu:** Kumandadan '0' tuşuna 3 kez üst üste basıldığında doğrudan Ayarlar sayfasının açılması sağlandı.
- **Geri Tuşu Geliştirmesi:** Uygulamadan çıkarken çıkan "Tekrar basın" uyarısı platform bağımsız (WebView tabanlı) yeni bir Toast mesajı yapısına geçirildi.
- **Açılışta Otomatik Başlatma (Boot) Çözümleri:**
  - Android 14+ cihazlardaki Background Activity Launch (BAL) kısıtlamaları, Full-Screen Intent Notification kullanılarak bypass edildi.
  - Uygulamadan çıkıldığında `stopped=true` durumuna düşmesini önlemek için uygulamayı kapatmak yerine arka plana atan (`moveTaskToBack`) yeni bir mantığa geçildi.
  - Hikeen TV Kurulum Scripti: Hotel modunda uyanamayan sorunlu TV'ler için `tools/hikeen_tv_setup.bat` dosyası eklendi.
- **Çevrimdışı (Offline) Saat:** Cihaz internetsiz açıldığında, donanımsal saati olmasa bile geri sayıma devam edebilmesi için son bilinen tarihe geri dönebilen çok katmanlı (localStorage + `tv_scan_rtc.txt`) fallback yapısı kuruldu.
- **Zaman Dilimi ve Uyku Engelleme:**
  - Akıllı TV'lerin yanlış zaman diliminde uyanması ihtimaline karşı sistem saati `Europe/Istanbul` olarak düzeltildi.
  - Cami TV açıkken TV'nin sistem tarafından zorla uyku moduna geçirilmesini engellemek için arka planda sürekli çalışan `KeepAwakeService` eklendi.

## v1.0.9 (2026-03-07)
### Cuma Yardımı Overlay Sistemi
- **Cuma Vakti Otomatik Overlay:** Cuma namazı öncesi ve sonrası otomatik devreye giren yardım/bağış duyuru ekranı eklendi.
- **4 Görünüm Modu:** Tam ekran, Sadece Sol Panel, Sadece Orta Panel, Sadece Sağ Panel seçenekleriyle esnek gösterim.
- **Çok Dilli Metin Rotasyonu:** Türkçe, Arapça ve İngilizce metinler 8 saniye aralıkla otomatik döndürülüyor.
- **Zamanlama Ayarları:** Başlangıç (varsayılan 15dk önce) ve bitiş (varsayılan 45dk sonra) dakikaları ayarlanabilir.
- **Ayarlar Entegrasyonu:** Toggle ile açılıp kapanan alt panel; tüm ayarlar telefon → TV senkronize.

### İçerik Düzenleyici (Yeni Sayfa)
- **Yeni Sayfa:** `content-editor.html` — Ayet, Hadis, Dua ve Esmâ-ül Hüsnâ içeriklerini yönetmek için 4 sekmeli arayüz.
- **İçerik CRUD:** Yeni içerik ekleme, var olanı düzenleme (modal), silme ve aktif/pasif yapma.
- **Sekmeye Özel Form:** Her içerik türünün JSON yapısına uygun alanlar (Arapça metin RTL, Türkçe meal, referans, başlık, anlam).
- **Arama & Filtreleme:** Metin araması, Tümü / Aktif / Pasif / Kendi Eklediğim / Sunucudan Gelen filtreleri.
- **Toplu Yönetim:** Tümünü Seç, Seçilenleri Pasif Yap, Seçilenleri Sil.
- **Telefon → TV Senkron:** SettingsManager + `/api/save` pipeline üzerinden değişiklikler anında TV'ye gönderiliyor.
- **Carousel Entegrasyonu:** `carousel-manager.js`'e `_mergeContent()` fonksiyonu eklendi; özel içerikler orijinal verilerle birleştiriliyor, pasif yapılanlar otomatik çıkarılıyor.

### Ayarlar Sayfası İyileştirmeleri
- **İçerik Düzenleyici Butonu:** İçerik Gösterimi bölümüne "✏️ İçerik Düzenleyici" bağlantısı eklendi.
- **Yeni Cami Bilgisi Butonu:** Tasarıma uyumlu modern görünüm verildi.
- **Metin Alanı Boyutu:** Cami bilgisi metin alanı genişletildi.

### Değiştirilen Dosyalar
- `settings-manager.js` — `customContent` ve `cumaYardımı` ayar alanları
- `settings.js` — Cuma Yardımı init/save mantığı
- `settings.html` — Cuma Yardımı paneli + İçerik Düzenleyici linki
- `carousel-manager.js` — `_mergeContent()` ile özel içerik birleştirme
- `display-manager.js` — `updateCumaYardimi()` overlay mantığı
- `app.js` — `tick()` içinde Cuma Yardımı hook
- `index.html` — Cuma overlay HTML elementi
- `landscape.css` — Cuma overlay stilleri (4 mod)
- `settings.css` — Buton ve metin alanı iyileştirmeleri
- `i18n.js` — Cuma Yardımı çeviri anahtarları
- **YENİ:** `content-editor.html`, `css/content-editor.css`, `js/content-editor.js`

## v1.0.8 (2026-03-06)
### Ayarlar & Kullanıcı Deneyimi İyileştirmesi
- **Sağ Panel Yazı Boyutu:** Ayet, hadis, esma, dua ve cami bilgileri için bağımsız yazı boyutu ayarı eklendi (%85-%250 arası slider, imsakiye hariç).
- **Ayarlar Sıralaması:** İçerik Gösterimi bölümü mantıksal sıraya göre yeniden düzenlendi.
- **İçerik Geçiş Süresi:** "Carousel Süresi" ifadesi daha anlaşılır hale getirildi.
- **Ezan Okunuyor Süresi:** 10 dakikadan 1 dakikaya indirildi.

## v1.0.7 (2026-03-06)
### Yazı Tipi & İçerik İyileştirmesi
- **Şeyh Hamdullah Mushaf Fontu:** Arapça metinler artık geleneksel hat sanatına uygun, çok daha okunaklı Mushaf fontuyla gösteriliyor.
- **Hadis Veritabanı Düzeltmesi:** Hadis kartlarındaki `undefined` hatası giderildi; Arapça hat, Türkçe çeviri ve kaynak referansları kusursuz çalışıyor.
- **3 Yeni Ramazan Ayeti:** Bakara 185, Bakara 183 ve Kadir Suresi (tam metin) içerik akışına eklendi.
- Gereksiz geliştirme scriptleri (`fix_fonts.js`, `update-i18n.js`) projeden temizlendi.

## v1.0.6 (2026-03-06)
### Yeni İçerikler & Veri İyileştirmeleri
- **Ayet ve Hadis Veritabanı Genişletildi:** Sahadan toplanan PDF dokümanlarından yapay zeka tarafından ayıklanan 13 Hadis ve 3 Kuran-ı Kerim Ayeti; tamamen orijinal Arapça hat metinleri, şematik çevirileri ve kaynak referanslarıyla birlikte Diyanet TV formatında akış sistemine dahil edildi.
- JS arayüzündeki Hadis kartlarının görsel mimarisi, Tıpkı Ayet kartlarında olduğu gibi "Kusursuz Arapça Hat" tipografisini destekleyecek şekilde baştan kodlandı.

## v1.0.5 (2026-03-06)
### İyileştirmeler & Kullanıcı Deneyimi
- **Kişiselleştirilmiş Güncelleme Ekranı:** Arayüz deneyimi geliştirildi. Uygulama bir yeni sürüm algıladığında artık izinsiz indirme başlatıp televizyon ekranını (namaz duyurularını) doğrudan kapatmıyor. Bunun yerine Android TV kumandanızdaki "Yön Tuşları (D-Pad)" ile kolaylıkla ilerleyebileceğiniz ve üzerine gelindiğinde yeşile dönerek tıklandığını hissettiren "Güncelleme Var" sağ üst köşe onayı eklendi.



## v1.0.2 (2026-03-06)
### Kritik OTA Onarımı
- **Android İmza (Keystore) Eşleşme Düzeltmesi:** GitHub Actions sunucularında APK üretilirken her defasında farklı bir geçici şifre ile mühürlenmesi sorunu giderildi. Uygulamanın OTA otomatik kurulumları esnasında "Uygulama Yüklenemedi" (App not installed) hatası almasını engellemek için projeye kalıcı ve sabit bir `cami-tv.keystore` anahtarı dâhil edildi. Bundan sonraki tüm güncellemeler tek bir imza ile çıkarak sorunsuz bir şekilde birbiri üzerine yazılabilecektir.


## v1.0.1 (2026-03-06)
### Yeni Özellikler & Düzeltmeler
- **Çoklu Dil Desteği:** TR, EN, AR dilleri sisteme entegre edildi, çevirileri tamamlandı. (i18n)
- **Yeni Tasarım İkonlar:** Eski imsak ve namaz ikonları uyumlu 2px çizgi tabanlı SVG ikon setiyle değiştirildi.
- **Sabah Vaktini Gizleme:** Ayarlar menüsüne "Sabah" satırını gizleme seçeneği eklendi.
- **Genişletilmiş İmsakiye:** Sağ paneldeki İmsakiye listesi 15 günden tam 30 güne uzatıldı.
- **Cami Bilgileri:** Ana ekrana alt duyuru olarak "Cami Bilgileri" paneli eklendi.
- **TV Ayarları:** Ayarlar ve Kurulum ekranları için TV üzerinden taranabilen, telefondan anında değişen **QR Code** yönetim sistemi kuruldu.
- **Tema Düzeltmeleri:** Çalışmayan "Lacivert" (Navy) ve "Gece Moru" (Purple) temalarındaki CSS eksikleri onarıldı, tasarımlar yenilendi.
- **Görünüm İyileştirmeleri:** Android TV ikon logoları eklendi, scrollbar (kaydırma çubukları) temizlendi ve ekran büyültme işlemleri `container queries` ile dinamik (Auto-Fit) hale getirildi.


## v1.0.0 (2026-03-02)
### İlk Sürüm
- Namaz vakitleri (Diyanet verileri, GitHub üzerinden)
- Ayet, Hadis, Esmaül Hüsna, Dua carousel
- 15 günlük imsakiye
- Ezan ekranı + geri sayım halkası
- Ramazan modu + banner
- Çoklu tema (Yeşil, Altın, Zümrüt, Açık)
- Landscape/Portrait ekran desteği
- TV kumandası D-Pad desteği
- Cemaatle namaz saatleri
- GitHub'dan 24 saatte bir içerik güncelleme
- OTA APK güncelleme
- Güç yönetimi (sabit saat / namaz vakti bazlı)
- ESP32 entegrasyonu (opsiyonel)
