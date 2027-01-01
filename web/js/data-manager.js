/**
 * CAMI TV — data-manager.js
 * Offline-first veri katmanı.
 * Öncelik: IndexedDB (indirilen vakit dosyası) → ESP32 API (opsiyonel)
 *
 * İlk kurulum: il/ilçe seçilince GitHub'dan 2 dosya paralel indirilir:
 *   1) Vakit JSON  → ta1gi.github.io/namaz_vakitleri/{DOSYAADI}_{ID}.json
 *   2) Bayram JSON → ta1gi.github.io/namaz_vakitleri/bayram_namazi.json
 */

const DataManager = (() => {

    const DB_NAME = 'cami_tv_db';
    const DB_VERSION = 1;
    const BASE_URL = 'https://ta1gi.github.io/namaz_vakitleri/';

    let _db = null;
    let _prayerData = null;  // Yıllık vakit dizisi (cache)
    let _bayramData = null;  // Bayram vakitleri (cache)

    // ──────────────────────────────────────────────────────
    // IndexedDB Başlatma
    // ──────────────────────────────────────────────────────
    function initDB() {
        return new Promise((resolve, reject) => {
            const req = indexedDB.open(DB_NAME, DB_VERSION);

            req.onupgradeneeded = (e) => {
                const db = e.target.result;
                // Vakit verisi deposu
                if (!db.objectStoreNames.contains('prayer_times')) {
                    db.createObjectStore('prayer_times');
                }
                // Bayram namazı deposu
                if (!db.objectStoreNames.contains('bayram_times')) {
                    db.createObjectStore('bayram_times');
                }
                // Genel key-value deposu (meta vb.)
                if (!db.objectStoreNames.contains('meta')) {
                    db.createObjectStore('meta');
                }
            };

            req.onsuccess = (e) => {
                _db = e.target.result;
                resolve(_db);
            };

            req.onerror = (e) => {
                console.error('[DataManager] IndexedDB açılamadı:', e.target.error);
                reject(e.target.error);
            };
        });
    }

    // ──────────────────────────────────────────────────────
    // IndexedDB Okuma / Yazma Yardımcıları
    // ──────────────────────────────────────────────────────
    function dbGet(store, key) {
        return new Promise((resolve, reject) => {
            const tx = _db.transaction(store, 'readonly');
            const req = tx.objectStore(store).get(key);
            req.onsuccess = () => resolve(req.result);
            req.onerror = () => reject(req.error);
        });
    }

    function dbPut(store, key, value) {
        return new Promise((resolve, reject) => {
            const tx = _db.transaction(store, 'readwrite');
            const req = tx.objectStore(store).put(value, key);
            req.onsuccess = () => resolve();
            req.onerror = () => reject(req.error);
        });
    }

    // ──────────────────────────────────────────────────────
    // Veritabanı ve Önbellekleri Temizle
    // ──────────────────────────────────────────────────────
    async function clearAllData() {
        try {
            if (!_db) await initDB();

            // Veritabanı temizliği (Transaction içinde await yasaktır, deadlock engellendi)
            await new Promise((resolve, reject) => {
                const tx = _db.transaction(['prayer_times', 'bayram_times', 'meta'], 'readwrite');
                tx.objectStore('prayer_times').clear();
                tx.objectStore('bayram_times').clear();
                tx.objectStore('meta').clear();

                tx.oncomplete = () => resolve();
                tx.onerror = () => reject(tx.error);
            });

            // Tarayıcı önbelleği (Caches) temizliği veritabanından bağımsız yapılıyor
            if ('caches' in window) {
                const keys = await caches.keys();
                for (let k of keys) {
                    await caches.delete(k);
                }
            }
            return true;
        } catch (e) {
            console.warn('[DataManager] Temizleme hatası:', e);
            return false;
        }
    }


    // ──────────────────────────────────────────────────────
    // İlçe adından dosya adı üretimi
    // Ana projedeki convertToFilename() mantığının aynısı
    // ──────────────────────────────────────────────────────
    function convertToFilename(ilce) {
        return ilce
            .replace(/Ç/g, 'C').replace(/ç/g, 'C')
            .replace(/Ğ/g, 'G').replace(/ğ/g, 'G')
            .replace(/İ/g, 'I').replace(/ı/g, 'I').replace(/i/g, 'I')
            .replace(/Ö/g, 'O').replace(/ö/g, 'O')
            .replace(/Ş/g, 'S').replace(/ş/g, 'S')
            .replace(/Ü/g, 'U').replace(/ü/g, 'U')
            .replace(/[^A-Za-z0-9]/g, '')
            .toUpperCase();
    }

    // ──────────────────────────────────────────────────────
    // İlk Kurulum: Vakit + Bayram Dosyalarını İndir
    // Geri çağrı: onProgress(mesaj) — ilerleme mesajları
    // ──────────────────────────────────────────────────────
    async function downloadAndSetup(il, ilce, ilceId, onProgress) {
        const filename = convertToFilename(ilce);
        const vakitUrl = `${BASE_URL}${filename}_${ilceId}.json`;
        const bayramUrl = `${BASE_URL}bayram_namazi.json`;

        onProgress?.('Namaz vakitleri indiriliyor...');

        // Paralel indirme
        const [vakitRes, bayramRes] = await Promise.allSettled([
            fetch(vakitUrl),
            fetch(bayramUrl),
        ]);

        // Vakit dosyası — zorunlu
        if (vakitRes.status !== 'fulfilled' || !vakitRes.value.ok) {
            throw new Error(`Vakit dosyası indirilemedi: ${vakitUrl}`);
        }
        onProgress?.('Vakit verisi alındı, kaydediliyor...');
        const vakitJson = await vakitRes.value.json();
        const now = Date.now();
        await dbPut('prayer_times', 'data', vakitJson);
        await dbPut('meta', 'prayer_year', new Date().getFullYear());
        await dbPut('meta', 'prayer_ilce_id', ilceId);
        await dbPut('meta', 'prayer_ilce', ilce);
        await dbPut('meta', 'prayer_il', il);
        await dbPut('meta', 'last_prayer_update_check', now);
        await dbPut('meta', 'last_prayer_update_success', now);

        // Bayram dosyası — opsiyonel (başarısız olsa devam et)
        let bayramJson = null;
        if (bayramRes.status === 'fulfilled' && bayramRes.value.ok) {
            onProgress?.('Bayram namazı verisi kaydediliyor...');
            bayramJson = await bayramRes.value.json();
            await dbPut('bayram_times', 'data', bayramJson);
            await dbPut('meta', 'last_bayram_update_check', now);
            await dbPut('meta', 'last_bayram_update_success', now);
        } else {
            console.warn('[DataManager] Bayram namazı verisi indirilemedi (opsiyonel).');
        }

        _prayerData = vakitJson;
        _bayramData = bayramJson;

        onProgress?.('Kurulum tamamlandı!');
        return true;
    }

    // ──────────────────────────────────────────────────────
    // Uygulama Başlatma — Mevcut veriyi yükle
    // ──────────────────────────────────────────────────────
    async function loadFromDB() {
        _prayerData = await dbGet('prayer_times', 'data');
        _bayramData = await dbGet('bayram_times', 'data');
        return !!_prayerData;
    }

    // ──────────────────────────────────────────────────────
    // Bugünün vakitlerini bul
    // Veri yapısı: [{miladiTarih, imsak, gunes, ogle, ikindi, aksam, yatsi, ...}]
    //
    // 3 katmanlı arama:
    //   1. Tam tarih eşleşmesi (normal durum)
    //   2. localStorage'daki son bilinen doğru tarih (RTC'siz TV fallback)
    //   3. Verideki en yakın tarih (son çare)
    //
    // Normal TV'lerde katman 1 her zaman çalışır, diğerleri hiç tetiklenmez.
    // RTC'siz TV'lerde (reboot sonrası saat sıfırlanınca) katman 2 devreye girer
    // ve en son doğru çalıştığı günün vakitlerini gösterir.
    // ──────────────────────────────────────────────────────

    // Türkçe ay/gün adları (modül genelinde kullanılır)
    const _aylar = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran',
        'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
    const _gunler = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];

    // Tarih string'ini Date objesine çevirme yardımcısı
    const _aylarMap = {};
    _aylar.forEach((a, i) => _aylarMap[a] = i);

    function _parseMiladiDate(str) {
        if (!str) return null;
        // Format: "14 Mart 2026 Cumartesi"
        const parts = str.split(' ');
        if (parts.length < 3) return null;
        const d = parseInt(parts[0]);
        const m = _aylarMap[parts[1]];
        const y = parseInt(parts[2]);
        if (isNaN(d) || m === undefined || isNaN(y)) return null;
        return new Date(y, m, d);
    }

    function getTodayPrayerTimes() {
        if (!_prayerData || _prayerData.length === 0) return null;

        const now = new Date();
        const day = String(now.getDate()).padStart(2, '0');
        const month = now.getMonth() + 1;
        const year = now.getFullYear();
        const todayStr = `${day} ${_aylar[month - 1]} ${year} ${_gunler[now.getDay()]}`;

        // ── Katman 1: Tam eşleşme ──────────────────────
        const exact = _prayerData.find(d => d.miladiTarih === todayStr);
        if (exact) {
            // Doğru tarihi kaydet (RTC'siz TV'ler için sigorta)
            try { localStorage.setItem('lastKnownPrayerDate', todayStr); } catch (e) { /* ignore */ }
            return exact;
        }

        // ── Katman 2: Son bilinen doğru tarih ──────────
        // Sistem saati yanlış olabilir — daha önce kaydedilmiş doğru tarihi dene
        console.warn('[DataManager] Bugünün vakti bulunamadı (' + todayStr + '). Son bilinen tarih kontrol ediliyor...');

        try {
            const lastKnown = localStorage.getItem('lastKnownPrayerDate');
            if (lastKnown) {
                const saved = _prayerData.find(d => d.miladiTarih === lastKnown);
                if (saved) {
                    console.warn('[DataManager] Son bilinen tarih kullanılıyor → ' + saved.miladiTarih);
                    return saved;
                }
            }
        } catch (e) { /* localStorage erişilemezse devam et */ }

        // ── Katman 3: En yakın tarih (son çare) ────────
        console.warn('[DataManager] Son bilinen tarih de bulunamadı. En yakın tarih aranıyor...');

        const nowMs = now.getTime();
        let closest = null;
        let closestDiff = Infinity;

        for (const entry of _prayerData) {
            const entryDate = _parseMiladiDate(entry.miladiTarih);
            if (!entryDate) continue;
            const diff = Math.abs(entryDate.getTime() - nowMs);
            if (diff < closestDiff) {
                closestDiff = diff;
                closest = entry;
            }
        }

        if (closest) {
            console.warn('[DataManager] Fallback: En yakın tarih kullanılıyor → ' + closest.miladiTarih);
        }
        return closest;
    }

    // ──────────────────────────────────────────────────────
    // Yarının imsak vaktini bul
    // ──────────────────────────────────────────────────────
    function getTomorrowImsak() {
        if (!_prayerData) return null;

        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        const day = String(tomorrow.getDate()).padStart(2, '0');
        const month = tomorrow.getMonth() + 1;
        const year = tomorrow.getFullYear();
        const aylar = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran',
            'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
        const gunler = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];

        const str = `${day} ${aylar[month - 1]} ${year} ${gunler[tomorrow.getDay()]}`;
        const entry = _prayerData.find(d => d.miladiTarih === str);
        return entry ? entry.imsak : null;
    }

    // ──────────────────────────────────────────────────────
    // Bu haftanın 7 günlük verisini al
    // ──────────────────────────────────────────────────────
    function getWeekPrayerTimes() {
        if (!_prayerData) return [];
        const aylar = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran',
            'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
        const gunler = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
        const result = [];

        for (let i = 0; i < 30; i++) {
            const d = new Date();
            d.setDate(d.getDate() + i);
            const str = `${String(d.getDate()).padStart(2, '0')} ${aylar[d.getMonth()]} ${d.getFullYear()} ${gunler[d.getDay()]}`;
            const entry = _prayerData.find(x => x.miladiTarih === str);
            if (entry) result.push(entry);
        }
        return result;
    }


    // ──────────────────────────────────────────────────────
    // Bayram namazı vakti — günün il/ilçesine göre
    // oncesiGun: bayramdan kaç gün önce gösterilmeye başlasın (varsayılan 2)
    // JSON yapısı: { "ilceId": { "ramazan": "07:23", "tarih": "20 Mart 2026 Cuma" }, ... }
    // Dönüş: { saat, tarih, kalanGun } veya null
    // ──────────────────────────────────────────────────────
    function getBayramWakti(ilceId, oncesiGun = 2) {
        if (!_bayramData) return null;

        const idStr = String(ilceId);
        const entry = _bayramData[idStr];
        if (!entry) return null;

        // Bugünün başlangıcı (saat 00:00)
        const now = new Date();
        const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());

        let closestBayram = null;
        let minKalanGun = Infinity;

        // --- Ramazan Bayramı Kontrolü ---
        if (entry.ramazan && entry.tarih) {
            const rDate = _parseMiladiDate(entry.tarih);
            if (rDate) {
                const rStart = new Date(rDate.getFullYear(), rDate.getMonth(), rDate.getDate());
                const rKalanGun = Math.round((rStart - todayStart) / (1000 * 60 * 60 * 24));
                
                if (rKalanGun >= 0 && rKalanGun <= oncesiGun) {
                    if (rKalanGun < minKalanGun) {
                        minKalanGun = rKalanGun;
                        closestBayram = { saat: entry.ramazan, tarih: entry.tarih, kalanGun: rKalanGun };
                    }
                }
            }
        }

        // --- Kurban Bayramı Kontrolü ---
        if (entry.kurban && entry.kurban_tarih) {
            const kDate = _parseMiladiDate(entry.kurban_tarih);
            if (kDate) {
                const kStart = new Date(kDate.getFullYear(), kDate.getMonth(), kDate.getDate());
                const kKalanGun = Math.round((kStart - todayStart) / (1000 * 60 * 60 * 24));
                
                if (kKalanGun >= 0 && kKalanGun <= oncesiGun) {
                    if (kKalanGun < minKalanGun) {
                        minKalanGun = kKalanGun;
                        closestBayram = { saat: entry.kurban, tarih: entry.kurban_tarih, kalanGun: kKalanGun };
                    }
                }
            }
        }

        return closestBayram;
    }

    // ──────────────────────────────────────────────────────
    // Veri Kapsamı ve Durum Bilgisi Yardımcıları
    // ──────────────────────────────────────────────────────
    function getRemainingDays() {
        if (!_prayerData || _prayerData.length === 0) return 0;
        const lastEntry = _prayerData[_prayerData.length - 1];
        const lastDate = _parseMiladiDate(lastEntry.miladiTarih);
        if (!lastDate) return 0;
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        return Math.max(0, Math.round((lastDate - today) / (1000 * 60 * 60 * 24)));
    }

    function getDaysToUpcomingBayram() {
        if (!_prayerData || _prayerData.length === 0) return null;
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        for (const entry of _prayerData) {
            const hicri = (entry.hicriTarih || '').trim();
            // Tam gün eşleşmesi: 1 Şevval (Ramazan) veya 10 Zilhicce (Kurban) — 11/21 Şevval çakışmasını önler
            const isRamazanBayrami = /^1\s+Şevval\b/.test(hicri);
            const isKurbanBayrami = /^10\s+Zilhicce\b/.test(hicri);
            if (isRamazanBayrami || isKurbanBayrami) {
                const bayramDate = _parseMiladiDate(entry.miladiTarih);
                if (bayramDate && bayramDate >= today) {
                    const diffDays = Math.round((bayramDate - today) / (1000 * 60 * 60 * 24));
                    return {
                        tip: isRamazanBayrami ? 'ramazan' : 'kurban',
                        tarih: entry.miladiTarih,
                        kalanGun: diffDays
                    };
                }
            }
        }
        return null;
    }

    function getDataCoverageYears() {
        if (!_prayerData || _prayerData.length === 0) return null;
        const first = _parseMiladiDate(_prayerData[0].miladiTarih);
        const last = _parseMiladiDate(_prayerData[_prayerData.length - 1].miladiTarih);
        if (!first || !last) return null;
        const y1 = first.getFullYear();
        const y2 = last.getFullYear();
        return y1 === y2 ? `${y1}` : `${y1} - ${y2}`;
    }

    async function getDataStatus() {
        const remainingDays = getRemainingDays();
        const coverageYears = getDataCoverageYears();
        const bayramInfo = getDaysToUpcomingBayram();
        let lastPrayerCheck = 0;
        let lastPrayerSuccess = 0;
        let lastBayramSuccess = 0;
        try {
            lastPrayerCheck = (await dbGet('meta', 'last_prayer_update_check')) || 0;
            lastPrayerSuccess = (await dbGet('meta', 'last_prayer_update_success')) || 0;
            lastBayramSuccess = (await dbGet('meta', 'last_bayram_update_success')) || 0;
        } catch (e) {
            console.warn('[DataManager] Meta okuma hatası:', e);
        }
        const totalEntries = _prayerData ? _prayerData.length : 0;

        return {
            totalEntries,
            remainingDays,
            coverageYears,
            bayramInfo,
            lastPrayerCheck,
            lastPrayerSuccess,
            lastBayramSuccess
        };
    }

    // ──────────────────────────────────────────────────────
    // Akıllı Periyodik Güncelleme Kontrolü (Arka plan / Kiosk TV)
    // ──────────────────────────────────────────────────────
    async function checkPeriodicUpdate(ilce, ilceId, force = false) {
        if (!navigator.onLine) {
            return { updated: false, reason: 'offline', remainingDays: getRemainingDays() };
        }

        const now = Date.now();
        let lastCheck = 0;
        let lastBayramCheck = 0;
        try {
            lastCheck = (await dbGet('meta', 'last_prayer_update_check')) || 0;
            lastBayramCheck = (await dbGet('meta', 'last_bayram_update_check')) || 0;
        } catch (e) {
            console.warn('[DataManager] Meta okunamadı, devam ediliyor:', e);
        }

        const thirtyDaysMs = 30 * 24 * 60 * 60 * 1000;
        const oneDayMs = 24 * 60 * 60 * 1000;

        const remainingDays = getRemainingDays();
        const bayramInfo = getDaysToUpcomingBayram();

        // Bayram güncelleme şartı: Bayrama 7 gün veya daha az var ve son 24 saatte bayram verisi çekilmemişse (veya force)
        const shouldUpdateBayram = force || (bayramInfo && bayramInfo.kalanGun <= 7 && (now - lastBayramCheck > oneDayMs));

        // Vakit güncelleme şartı: 30 gün dolmuşsa VEYA eldeki veri < 365 gün kalmışsa (Ekim tamponu) VEYA force
        const shouldUpdatePrayer = force || (now - lastCheck > thirtyDaysMs) || (remainingDays < 365);

        if (!shouldUpdatePrayer && !shouldUpdateBayram) {
            return { updated: false, reason: 'up-to-date', remainingDays };
        }

        const filename = convertToFilename(ilce);
        const vakitUrl = `${BASE_URL}${filename}_${ilceId}.json`;
        const bayramUrl = `${BASE_URL}bayram_namazi.json`;

        let prayerUpdated = false;
        let bayramUpdated = false;

        // Vakit Güncellemesi
        if (shouldUpdatePrayer) {
            try {
                console.log('[DataManager] Vakit güncellemesi başlatılıyor:', vakitUrl);
                const res = await fetch(vakitUrl, { cache: 'no-cache' });
                if (res.ok) {
                    const data = await res.json();
                    if (Array.isArray(data) && data.length > 0) {
                        await dbPut('prayer_times', 'data', data);
                        await dbPut('meta', 'last_prayer_update_check', now);
                        await dbPut('meta', 'last_prayer_update_success', now);
                        await dbPut('meta', 'prayer_year', new Date().getFullYear());
                        _prayerData = data;
                        prayerUpdated = true;
                        console.log('[DataManager] Vakit verileri başarıyla güncellendi. Toplam gün:', data.length);
                    }
                } else {
                    console.warn('[DataManager] Vakit sunucu yanıtı başarısız:', res.status);
                    await dbPut('meta', 'last_prayer_update_check', now);
                }
            } catch (e) {
                console.warn('[DataManager] Vakit güncelleme hatası:', e);
            }
        }

        // Bayram Güncellemesi
        if (shouldUpdateBayram) {
            try {
                console.log('[DataManager] Bayram verisi güncellemesi başlatılıyor:', bayramUrl);
                const bRes = await fetch(bayramUrl, { cache: 'no-cache' });
                if (bRes.ok) {
                    const bData = await bRes.json();
                    if (bData && typeof bData === 'object') {
                        await dbPut('bayram_times', 'data', bData);
                        await dbPut('meta', 'last_bayram_update_check', now);
                        await dbPut('meta', 'last_bayram_update_success', now);
                        _bayramData = bData;
                        bayramUpdated = true;
                        console.log('[DataManager] Bayram namazı verileri güncellendi.');
                    }
                } else {
                    console.warn('[DataManager] Bayram sunucu yanıtı başarısız:', bRes.status);
                    await dbPut('meta', 'last_bayram_update_check', now);
                }
            } catch (e) {
                console.warn('[DataManager] Bayram güncelleme hatası:', e);
            }
        }

        return {
            updated: prayerUpdated || bayramUpdated,
            prayerUpdated,
            bayramUpdated,
            remainingDays: getRemainingDays()
        };
    }

    // Geriye dönük uyumluluk için eski fonksiyon
    async function checkYearUpdate(ilce, ilceId) {
        const res = await checkPeriodicUpdate(ilce, ilceId, false);
        return res.updated;
    }

    // ──────────────────────────────────────────────────────
    // ESP32'den veri al (opsiyonel — SettingsManager'dan kontrol edilir)
    // ──────────────────────────────────────────────────────
    async function fetchFromESP32(ip, timeout = 3000) {
        if (!ip) return null;
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), timeout);
        try {
            const res = await fetch(`http://${ip}/api/tv/data`, { signal: controller.signal });
            clearTimeout(timer);
            if (!res.ok) return null;
            return await res.json();
        } catch (e) {
            clearTimeout(timer);
            return null; // Sessizce başarısız
        }
    }

    // ──────────────────────────────────────────────────────
    // İçerik dosyalarını yükle (ayet, hadis vb.)
    // Bu dosyalar uygulamayla birlikte gelir — her zaman mevcut
    // ──────────────────────────────────────────────────────
    const _contentCache = {};

    async function loadContent(type) {
        // type: ayetler | hadisler | esmaulhusna | dualar
        if (_contentCache[type]) return _contentCache[type];

        // Önce gömülü veriyi dene (WebView / offline Android için CORS hatasını aşar)
        const globalVar = type.toUpperCase() + '_DATA';
        if (window[globalVar] && Array.isArray(window[globalVar])) {
            _contentCache[type] = window[globalVar];
            return window[globalVar];
        }

        try {
            const res = await fetch(`data/${type}.json`);
            if (!res.ok) throw new Error(`${type}.json yüklenemedi`);
            const data = await res.json();
            _contentCache[type] = data;
            return data;
        } catch (e) {
            console.error('[DataManager] İçerik yüklenemedi:', type, e);
            return [];
        }
    }

    // Konum listesini yükle
    async function loadLocations() {
        // Önce gömülü veriyi dene (WebView / offline için)
        if (window.LOCATIONS_DATA && typeof window.LOCATIONS_DATA === 'object') {
            return window.LOCATIONS_DATA;
        }
        // Geri dönüş: fetch ile yükle (tarayıcı ortamı)
        return loadContent('locations');
    }


    // ──────────────────────────────────────────────────────
    // GitHub'dan İçerik Güncelle (E3)
    // 24 saatte bir çalışır — internet yoksa sessizce atlar
    // ──────────────────────────────────────────────────────
    const CONTENT_TYPES = ['ayetler', 'hadisler', 'esmaulhusna', 'dualar'];
    const CONTENT_GH_BASE = 'https://ta1gi.github.io/cami-tv/web/data/';
    const CONTENT_REFRESH_INTERVAL_MS = 24 * 60 * 60 * 1000; // 24 saat

    async function refreshContentFromGitHub() {
        if (!navigator.onLine) {
            console.log('[DataManager] Çevrimdışı — içerik güncellemesi atlandı.');
            return;
        }

        console.log('[DataManager] GitHub içerik güncellemesi başlıyor...');
        let updatedCount = 0;

        for (const type of CONTENT_TYPES) {
            try {
                const res = await fetch(`${CONTENT_GH_BASE}${type}.json`, {
                    cache: 'no-store'
                });
                if (!res.ok) continue;
                const data = await res.json();
                if (!Array.isArray(data) || data.length === 0) continue;

                // IndexedDB meta store'a kaydet
                await dbPut('meta', `content_${type}`, data);
                // Bellek önbelleğini güncelle
                _contentCache[type] = data;
                // Global değişkeni de güncelle (carousel-manager hemen kullanır)
                window[type.toUpperCase() + '_DATA'] = data;
                updatedCount++;
            } catch (e) {
                console.warn(`[DataManager] ${type} güncellenemedi:`, e.message);
            }
        }

        if (updatedCount > 0) {
            await dbPut('meta', 'content_last_refresh', Date.now());
            console.log(`[DataManager] ${updatedCount} içerik güncellendi.`);
        }
    }

    async function scheduleContentRefresh() {
        // Son güncellemeden bu yana 24 saat geçtiyse hemen güncelle
        if (!_db) return;
        const lastRefresh = await dbGet('meta', 'content_last_refresh') || 0;
        const elapsed = Date.now() - lastRefresh;
        if (elapsed >= CONTENT_REFRESH_INTERVAL_MS) {
            refreshContentFromGitHub(); // await yok — arka planda çalışsın
        }
        // Her 24 saatte bir tekrarla
        setInterval(refreshContentFromGitHub, CONTENT_REFRESH_INTERVAL_MS);
    }

    // loadContent'i IndexedDB content önbelleğini de kontrol edecek şekilde güncelle
    async function loadContentEnhanced(type) {
        if (_contentCache[type]) return _contentCache[type];

        // 1) IndexedDB'den dene (GitHub'dan daha önce indirilmişse)
        if (_db) {
            try {
                const cached = await dbGet('meta', `content_${type}`);
                if (cached && Array.isArray(cached) && cached.length > 0) {
                    _contentCache[type] = cached;
                    return cached;
                }
            } catch (_) { }
        }

        // 2) Gömülü window.* değişkeni
        const globalVar = type.toUpperCase() + '_DATA';
        if (window[globalVar] && Array.isArray(window[globalVar])) {
            _contentCache[type] = window[globalVar];
            return window[globalVar];
        }

        // 3) Yerel dosyadan (tarayıcı ortamı)
        try {
            const res = await fetch(`data/${type}.json`);
            if (!res.ok) throw new Error(`${type}.json yüklenemedi`);
            const data = await res.json();
            _contentCache[type] = data;
            return data;
        } catch (e) {
            console.error('[DataManager] İçerik yüklenemedi:', type, e);
            return [];
        }
    }

    // ──────────────────────────────────────────────────────
    // Public API
    // ──────────────────────────────────────────────────────
    return {
        initDB,
        loadFromDB,
        downloadAndSetup,
        getTodayPrayerTimes,
        getTomorrowImsak,
        getWeekPrayerTimes,
        getBayramWakti,
        getRemainingDays,
        getDaysToUpcomingBayram,
        getDataCoverageYears,
        getDataStatus,
        checkPeriodicUpdate,
        checkYearUpdate,
        fetchFromESP32,
        loadContent: loadContentEnhanced,
        loadLocations,
        convertToFilename,
        clearAllData,
        refreshContentFromGitHub,
        scheduleContentRefresh,
    };

})();

window.DataManager = DataManager;
