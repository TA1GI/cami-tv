/**
 * CAMI TV — settings-manager.js
 * Tüm ayarlar localStorage üzerinde saklanır.
 * İnternet bağlantısı gerektirmez.
 */

const SettingsManager = (() => {

  const STORAGE_KEY = 'cami_tv_settings';

  // Varsayılan ayarlar
  const DEFAULTS = {
    // Cami bilgileri
    camiAdi: 'Cami TV',
    logoModu: 'varsayilan', // varsayilan | gizli | ozel
    camiLogo: '',           // ozel logo dosya yolu / base64 / url

    // Konum (ilk kurulumda doldurulur)
    il: '',
    ilce: '',
    ilceId: 0,

    // Görünüm
    tema: 'emerald',   // default | emerald | navy | purple | light | turquoise | ocean | sky | ice | rose | olive | auto
    dil: 'tr',        // tr | ar | en
    yaziBoyu: 'normal',    // small | normal | large | xlarge
    ekranYonu: 'auto',      // auto | landscape | portrait

    // İçerik toggle'ları
    gosterAyet: true,
    gosterHadis: true,
    gosterSabah: true,
    gosterEsma: true,
    gosterDua: true,
    gosterCamiBilgi: false,
    camiBilgiMetin: [], // Artık dizi
    gosterImsakiye: true,
    gosterHavaDurumu: true,  // internet varsa otomatik gösterilir
    gosterKible: true,
    gosterTickerBant: true,
    tickerHiz: 45,            // piksel / saniye kayma hızı (20 - 120, varsayılan: 45 px/sn)
    gosterHicriTarih: true,
    gosterCemaat: false,
    gosterAfis: true,

    // Cuma Yardımı
    gosterCumaYardimi: false,
    cumaYardimBaslangicDk: 15,
    cumaYardimBitisDk: 45,
    cumaYardimGorunum: 'tam-ekran', // tam-ekran | sol-panel | orta-panel | sag-panel
    cumaYardimMetinler: { tr: '', ar: '', en: '' },

    // İçerik Düzenleyici (telefon → TV senkron)
    customContent: {
      custom: { ayetler: [], hadisler: [], dualar: [], esmaulhusna: [] },
      disabled: { ayetler: [], hadisler: [], dualar: [], esmaulhusna: [] },
    },

    // İçerik bazlı ayarlar (her biri için süre ve yazı boyutu)
    icerikAyarlari: {
      ayet: { sure: 30, yaziBoyu: 100 },
      hadis: { sure: 30, yaziBoyu: 100 },
      esma: { sure: 15, yaziBoyu: 100 },
      dua: { sure: 30, yaziBoyu: 100 },
      camibilgi: { sure: 25, yaziBoyu: 100 },
      imsakiye: { sure: 45, yaziBoyu: 100 },
      duyuru: { sure: 25, yaziBoyu: 100 },
      afis: { sure: 30, yaziBoyu: 100 },
    },

    // Ezan ekranı
    sabahImsagaGore: false, // Sabah ezanını imsaka göre hesaba kat (varsayılan: kapalı)
    ezanOnceDk: 15,       // kaç dakika önce açılsın
    cemaatOffsets: {         // her vakit için cemaat dakikası (dk sonra)
      imsak: 0,
      sabah: 0,
      gunes: 0,
      ogle: 15,
      ikindi: 15,
      aksam: 15,
      yatsi: 30,
    },
    ezanSesi: false,         // ezan sesi oynatılsın mı

    // Güç yönetimi
    gucMod: 'prayer',        // always | fixed | prayer | hybrid
    // Sabit saat modu
    gucAcisSaati: '05:30',
    gucKapanisSaati: '23:00',
    // Namaz vakti bazlı mod
    gucPrayerOffsets: {
      imsak: { aktif: false, onceDk: 30, sonraDk: 20 },
      sabah: { aktif: true, onceDk: 30, sonraDk: 60 },
      gunes: { aktif: false, onceDk: 0, sonraDk: 0 },
      ogle: { aktif: true, onceDk: 30, sonraDk: 45 },
      ikindi: { aktif: true, onceDk: 30, sonraDk: 40 },
      aksam: { aktif: true, onceDk: 25, sonraDk: 35 },
      yatsi: { aktif: true, onceDk: 30, sonraDk: 50 },
      cuma: { aktif: true, onceDk: 60, sonraDk: 60 },
      bayram: { aktif: true, onceDk: 60, sonraDk: 90 },
    },
    // Parlaklık
    gucAktifParlaklik: 100,  // %
    gucPasifParlaklik: 0,    // % (CSS tam karartma)

    // ESP32 entegrasyonu — varsayılan: KAPALI
    esp32Aktif: false,
    esp32Ip: '',
    esp32Vakit: false,  // vakitleri ESP32'den al
    esp32Sicaklik: true,   // sıcaklık/nem al (aktifse)
    esp32Cihazlar: false,  // cihaz durumları widget'ı

    // Arkaplan Resim
    arkaplanResim: '',          // base64 data URI
    arkaplanOpaklık: 15,        // 0-50 (yüzde)
    arkaplanBulaniklik: 0,      // 0-20 px

    // Duyurular (gelişmiş)
    duyurular: [
      {
        id: 1,
        tip: 'normal',
        metin: 'Camimizde lütfen cep telefonlarımızı sessize alalım veya kapatalım.',
        metinAr: '',
        metinEn: '',
        gorunum: 'sadece-ticker',
        tamEkranModu: 'surekli',
        zamanBaslangic: '',
        zamanBitis: '',
        gunler: [],
        tekrar: 'kalici',
        tarihBaslangic: '',
        tarihBitis: '',
        tarihEkle: '2026-01-01T00:00:00.000Z',
        sureDk: 0,
        sureSaniye: 0,
        aktif: true,
      },
      {
        id: 2,
        tip: 'normal',
        metin: 'Saflarımızı sık ve düzgün tutalım; zira safların düzgünlüğü namazın kemalindendir.',
        metinAr: '',
        metinEn: '',
        gorunum: 'sadece-ticker',
        tamEkranModu: 'surekli',
        zamanBaslangic: '',
        zamanBitis: '',
        gunler: [],
        tekrar: 'kalici',
        tarihBaslangic: '',
        tarihBitis: '',
        tarihEkle: '2026-01-01T00:00:00.000Z',
        sureDk: 0,
        sureSaniye: 0,
        aktif: true,
      }
    ],
    // Afişler (Diyanet / Cami İlan Panosu)
    afisler: [],
    // Her afiş: { id, baslik, resim, fileName, gorunum, tamEkranModu, rozetGoster, zamanBaslangic, zamanBitis, gunler, tarihBaslangic, tarihBitis, tarihEkle, sureSaniye, aktif }
  };

  // ──────────────────────────────────────────────────────
  // Yükle / Kaydet
  // ──────────────────────────────────────────────────────

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      let result = structuredClone(DEFAULTS);
      if (raw) {
        result = deepMerge(result, JSON.parse(raw));

        // Geri uyumluluk: Eski camiBilgiMetin string ise diziye çevir
        if (typeof result.camiBilgiMetin === 'string') {
          result.camiBilgiMetin = result.camiBilgiMetin.trim() ? [result.camiBilgiMetin] : [];
        } else if (!Array.isArray(result.camiBilgiMetin)) {
          result.camiBilgiMetin = [];
        }

        // Geri uyumluluk: Duyurularda tamEkranModu ve sureSaniye alanı yoksa varsayılanı ata
        if (Array.isArray(result.duyurular)) {
          if (result.duyurular.length === 0) {
            result.duyurular = structuredClone(DEFAULTS.duyurular);
          } else {
            result.duyurular = result.duyurular.map(d => ({
              ...d,
              tamEkranModu: d?.tamEkranModu || 'surekli',
              sureSaniye: d?.sureSaniye || 0,
            }));
          }
        } else {
          result.duyurular = structuredClone(DEFAULTS.duyurular);
        }

        if (!result.logoModu) {
          result.logoModu = result.camiLogo ? 'ozel' : 'varsayilan';
        }
        if (!Array.isArray(result.afisler)) {
          result.afisler = [];
        } else {
          result.afisler = result.afisler.map(a => {
            let g = a?.gorunum || 'carousel';
            if (g === 'tam-ekran') {
              g = a?.tamEkranModu === 'surekli' ? 'tam-ekran-surekli' : 'tam-ekran-sirali';
            }
            return {
              ...a,
              gorunum: g,
              karartmaEngelle: !!a?.karartmaEngelle,
            };
          });
        }
      }

      // Ayarları Android SharedPreferences katmanına yedekle (Telefondan ilk girişte görünebilmesi için)
      if (window.AndroidBridge && typeof AndroidBridge.syncSettings === 'function') {
        AndroidBridge.syncSettings(JSON.stringify(result));
      }
      return result;
    } catch (e) {
      console.warn('[Settings] Yükleme hatası, varsayılanlar kullanılıyor:', e);
      return structuredClone(DEFAULTS);
    }
  }

  function save(settings) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));

      // Ayarları Android SharedPreferences katmanına senkronize et
      if (window.AndroidBridge && typeof AndroidBridge.syncSettings === 'function') {
        AndroidBridge.syncSettings(JSON.stringify(settings));
      }

      return true;
    } catch (e) {
      console.error('[Settings] Kaydetme hatası:', e);
      return false;
    }
  }

  // ──────────────────────────────────────────────────────
  // Derin birleştirme yardımcısı
  // ──────────────────────────────────────────────────────
  function deepMerge(target, source) {
    for (const key in source) {
      if (source[key] !== null && typeof source[key] === 'object' && !Array.isArray(source[key])) {
        if (!target[key] || typeof target[key] !== 'object') target[key] = {};
        deepMerge(target[key], source[key]);
      } else {
        target[key] = source[key];
      }
    }
    return target;
  }

  // ──────────────────────────────────────────────────────
  // Konum kurulu mu?
  // ──────────────────────────────────────────────────────
  function isSetupComplete() {
    const s = load();
    return s.il !== '' && s.ilce !== '' && s.ilceId !== 0;
  }

  // ──────────────────────────────────────────────────────
  // Duyuru yönetimi
  // ──────────────────────────────────────────────────────
  function addDuyuru(duyuruData) {
    const s = load();
    const yeni = {
      id: Date.now(),
      tip: duyuruData.tip || 'normal',       // normal | acil | cenaze
      metin: duyuruData.metin || '',
      metinAr: duyuruData.metinAr || '',      // Arapça metin
      metinEn: duyuruData.metinEn || '',      // İngilizce metin
      gorunum: duyuruData.gorunum || 'carousel', // tam-ekran | carousel | sadece-ticker
      tamEkranModu: duyuruData.tamEkranModu || 'surekli', // surekli | sirali
      zamanBaslangic: duyuruData.zamanBaslangic || '', // HH:mm
      zamanBitis: duyuruData.zamanBitis || '',     // HH:mm
      gunler: duyuruData.gunler || [],        // [0-6] boş = her gün
      tekrar: duyuruData.tekrar || 'kalici',  // tek-sefer | gunluk | haftalik | kalici
      tarihBaslangic: duyuruData.tarihBaslangic || '', // YYYY-MM-DD
      tarihBitis: duyuruData.tarihBitis || '',     // YYYY-MM-DD
      tarihEkle: new Date().toISOString(),
      sureDk: duyuruData.sureDk || 0,         // 0 = kalıcı
      sureSaniye: parseInt(duyuruData.sureSaniye) || 0, // 0 = varsayılan slayt süresi
      aktif: true,
    };
    s.duyurular.push(yeni);
    save(s);
    return yeni;
  }

  function updateDuyuru(id, duyuruData) {
    const s = load();
    const idx = s.duyurular.findIndex(d => d.id === id);
    if (idx !== -1) {
      s.duyurular[idx] = {
        ...s.duyurular[idx],
        ...duyuruData,
        tamEkranModu: duyuruData.tamEkranModu || s.duyurular[idx].tamEkranModu || 'surekli',
        sureSaniye: duyuruData.sureSaniye !== undefined ? (parseInt(duyuruData.sureSaniye) || 0) : (s.duyurular[idx].sureSaniye || 0),
      };
      save(s);
      return s.duyurular[idx];
    }
    return null;
  }

  function removeDuyuru(id) {
    const s = load();
    s.duyurular = s.duyurular.filter(d => d.id !== id);
    save(s);
  }

  function _getScheduleContext() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return {
      nowMs: now.getTime(),
      todayDay: now.getDay(), // 0=Pazar, 5=Cuma
      currentTimeMin: now.getHours() * 60 + now.getMinutes(),
      todayStr: `${y}-${m}-${d}`,
    };
  }

  function _isScheduledItemActive(item, ctx) {
    if (!item || !item.aktif) return false;

    if (item.sureDk && item.sureDk > 0 && item.tarihEkle) {
      const eklenme = new Date(item.tarihEkle).getTime();
      if ((ctx.nowMs - eklenme) >= (item.sureDk * 60 * 1000)) return false;
    }

    if (item.tarihBaslangic && ctx.todayStr < item.tarihBaslangic) return false;
    if (item.tarihBitis && ctx.todayStr > item.tarihBitis) return false;

    if (item.gunler && item.gunler.length > 0 && !item.gunler.includes(ctx.todayDay)) {
      return false;
    }

    if (item.zamanBaslangic) {
      const [bH, bM] = item.zamanBaslangic.split(':').map(Number);
      if (ctx.currentTimeMin < (bH * 60 + bM)) return false;
    }
    if (item.zamanBitis) {
      const [sH, sM] = item.zamanBitis.split(':').map(Number);
      if (ctx.currentTimeMin > (sH * 60 + sM)) return false;
    }

    if (item.tekrar === 'tek-sefer' && item.tarihEkle) {
      const eklenmeStr = new Date(item.tarihEkle).toISOString().split('T')[0];
      if (ctx.todayStr > eklenmeStr) return false;
    }

    return true;
  }

  function getAktifDuyurular() {
    const s = load();
    const ctx = _getScheduleContext();
    return s.duyurular.filter(d => _isScheduledItemActive(d, ctx));
  }

  // ──────────────────────────────────────────────────────
  // Afiş (İlan Panosu) yönetimi
  // ──────────────────────────────────────────────────────
  function addAfis(afisData) {
    const s = load();
    if (!Array.isArray(s.afisler)) s.afisler = [];
    const yeni = {
      id: Date.now() + Math.floor(Math.random() * 1000),
      baslik: afisData.baslik || 'Cami Afişi',
      resim: afisData.resim || '',
      fileName: afisData.fileName || '',
      gorunum: afisData.gorunum || 'carousel', // carousel | sag-sabit | tam-ekran-sirali | tam-ekran-surekli
      rozetGoster: !!afisData.rozetGoster,
      karartmaEngelle: !!afisData.karartmaEngelle,
      gunler: afisData.gunler || [],
      zamanBaslangic: afisData.zamanBaslangic || '',
      zamanBitis: afisData.zamanBitis || '',
      tarihBaslangic: afisData.tarihBaslangic || '',
      tarihBitis: afisData.tarihBitis || '',
      tarihEkle: new Date().toISOString(),
      sureSaniye: parseInt(afisData.sureSaniye) || 0,
      aktif: afisData.aktif !== undefined ? !!afisData.aktif : true,
    };
    s.afisler.push(yeni);
    save(s);
    return yeni;
  }

  function updateAfis(id, afisData) {
    const s = load();
    if (!Array.isArray(s.afisler)) return null;
    const idx = s.afisler.findIndex(a => a.id === id);
    if (idx !== -1) {
      s.afisler[idx] = {
        ...s.afisler[idx],
        ...afisData,
        sureSaniye: afisData.sureSaniye !== undefined ? (parseInt(afisData.sureSaniye) || 0) : (s.afisler[idx].sureSaniye || 0),
      };
      save(s);
      return s.afisler[idx];
    }
    return null;
  }

  function removeAfis(id) {
    const s = load();
    if (!Array.isArray(s.afisler)) return null;
    const target = s.afisler.find(a => a.id === id) || null;
    s.afisler = s.afisler.filter(a => a.id !== id);
    save(s);
    return target;
  }

  function getAktifAfisler() {
    const s = load();
    if (!s.gosterAfis || !Array.isArray(s.afisler)) return [];
    const ctx = _getScheduleContext();
    return s.afisler.filter(a => a.resim && _isScheduledItemActive(a, ctx));
  }

  // ──────────────────────────────────────────────────────
  // Public API
  // ──────────────────────────────────────────────────────
  return {
    load,
    save,
    isSetupComplete,
    defaults: DEFAULTS,
    addDuyuru,
    updateDuyuru,
    removeDuyuru,
    getAktifDuyurular,
    addAfis,
    updateAfis,
    removeAfis,
    getAktifAfisler,
    // Tek bir ayarı hızlıca güncelle
    set(key, value) {
      const s = load();
      s[key] = value;
      save(s);
    },
    get(key) {
      return load()[key];
    },
  };

})();

// Global erişim
window.SettingsManager = SettingsManager;
