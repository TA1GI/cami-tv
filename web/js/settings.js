/**
 * CAMI TV — settings.js
 * Ayarlar sayfası form mantığı.
 */

function initSettingsPage() {

    const settings = SettingsManager.load();
    let isDirty = false;

    // Sayfa açılışında kayıtlı dili uygula
    if (typeof I18n !== 'undefined') {
        I18n.setLanguage(settings.dil || 'tr');
    }

    // ──────────────────────────────────────────────────────
    // Tema uygula (ayarlar sayfasına da)
    // ──────────────────────────────────────────────────────
    const root = document.documentElement;
    if (settings.tema && settings.tema !== 'default' && settings.tema !== 'auto') {
        root.setAttribute('data-theme', settings.tema);
    }

    // Sürüm bilgisini göster
    const versionEl = document.querySelector('.settings-header .version');
    if (versionEl) {
        if (window.AndroidBridge && typeof AndroidBridge.getVersion === 'function') {
            try {
                const appVer = AndroidBridge.getVersion();
                if (appVer) versionEl.textContent = 'v' + appVer;
            } catch (e) {}
        } else {
            versionEl.textContent = 'v1.0.28';
        }
    }

    // ──────────────────────────────────────────────────────
    // FORM → SETTINGS Eşleme
    // ──────────────────────────────────────────────────────

    // Cami bilgileri
    const camiAdiEl = document.getElementById('s-cami-adi');
    camiAdiEl.value = settings.camiAdi || '';

    // Konum Seçimi (SearchableSelect)
    const ilContainer = document.getElementById('settings-il-container');
    const ilceContainer = document.getElementById('settings-ilce-container');
    let _locations = {};

    const ilSS = new SearchableSelect({
        container: ilContainer,
        placeholder: '— İl seçin —',
        onSelect: (value) => {
            ilceSS.setValue('', '');
            ilceSS.setDisabled(!value);
            if (!value || !_locations[value]) {
                ilceSS.setPlaceholder('— Önce il seçin —');
                ilceSS.setOptions([]);
            } else {
                ilceSS.setPlaceholder('— İlçe seçin —');
                const ilceOpts = Object.entries(_locations[value])
                    .map(([ilce, id]) => ({ value: `${ilce}::${id}`, label: ilce }))
                    .sort((a, b) => a.label.localeCompare(b.label, 'tr'));
                ilceSS.setOptions(ilceOpts);
            }
            markDirty();
        }
    });

    const ilceSS = new SearchableSelect({
        container: ilceContainer,
        placeholder: '— Önce il seçin —',
        disabled: true,
        onSelect: () => markDirty()
    });

    // Lokasyonları yükle
    DataManager.loadLocations().then(locations => {
        _locations = locations;
        const ilOpts = Object.keys(locations).sort((a, b) => a.localeCompare(b, 'tr'))
            .map(il => ({ value: il, label: il }));
        ilSS.setOptions(ilOpts);

        // Mevcut seçimi doldur
        if (settings.il && settings.ilce) {
            ilSS.setValue(settings.il, settings.il);
            const ilceOpts = Object.entries(locations[settings.il])
                .map(([ilce, id]) => ({ value: `${ilce}::${id}`, label: ilce }))
                .sort((a, b) => a.label.localeCompare(b.label, 'tr'));
            ilceSS.setOptions(ilceOpts);
            ilceSS.setDisabled(false);
            ilceSS.setValue(`${settings.ilce}::${settings.ilceId}`, settings.ilce);
        }
    });

    // ──────────────────────────────────────────────────────
    // VAKİT VE VERİ DURUMU KARTI
    // ──────────────────────────────────────────────────────
    async function updateDataStatusDisplay() {
        const yearsEl = document.getElementById('data-status-years');
        const remainingEl = document.getElementById('data-status-remaining');
        const lastCheckEl = document.getElementById('data-status-last-check');

        if (!yearsEl || !remainingEl || !lastCheckEl) return;

        try {
            await DataManager.initDB();
            await DataManager.loadFromDB();
            const status = await DataManager.getDataStatus();

            yearsEl.textContent = status.coverageYears || 'Yüklenmedi';
            remainingEl.textContent = status.remainingDays > 0 ? `${status.remainingDays} Gün` : 'Veri Yok';

            const lastTimestamp = status.lastPrayerSuccess || status.lastPrayerCheck || 0;
            if (lastTimestamp > 0) {
                const dt = new Date(lastTimestamp);
                const day = String(dt.getDate()).padStart(2, '0');
                const month = String(dt.getMonth() + 1).padStart(2, '0');
                const hour = String(dt.getHours()).padStart(2, '0');
                const min = String(dt.getMinutes()).padStart(2, '0');
                lastCheckEl.textContent = `${day}.${month}.${dt.getFullYear()} ${hour}:${min}`;
            } else {
                lastCheckEl.textContent = 'Henüz yapılmadı';
            }
        } catch (e) {
            console.warn('[Settings] Veri durumu okuma hatası:', e);
        }
    }

    const btnManualSync = document.getElementById('btn-manual-sync');
    const syncMsg = document.getElementById('manual-sync-msg');
    const syncIcon = document.getElementById('manual-sync-icon');

    if (btnManualSync) {
        btnManualSync.addEventListener('click', async () => {
            const s = SettingsManager.load();
            if (!s.ilce || !s.ilceId) {
                if (syncMsg) {
                    syncMsg.style.color = '#f87171';
                    syncMsg.textContent = 'Önce il ve ilçe seçip kaydedin.';
                }
                return;
            }

            if (!navigator.onLine) {
                if (syncMsg) {
                    syncMsg.style.color = '#f87171';
                    syncMsg.textContent = 'İnternet bağlantısı yok!';
                }
                return;
            }

            btnManualSync.disabled = true;
            btnManualSync.style.opacity = '0.7';
            if (syncIcon) syncIcon.textContent = '⏳';
            if (syncMsg) {
                syncMsg.style.color = 'var(--text-secondary)';
                syncMsg.textContent = 'Vakitler ve bayram verileri indiriliyor...';
            }

            try {
                const result = await DataManager.checkPeriodicUpdate(s.ilce, s.ilceId, true);
                if (result.updated) {
                    if (syncMsg) {
                        syncMsg.style.color = '#4ade80';
                        syncMsg.textContent = '✓ Vakitler ve bayram verileri başarıyla güncellendi!';
                    }
                } else {
                    if (syncMsg) {
                        syncMsg.style.color = '#38bdf8';
                        syncMsg.textContent = 'Tüm veriler zaten en güncel durumda.';
                    }
                }
                await updateDataStatusDisplay();
            } catch (err) {
                if (syncMsg) {
                    syncMsg.style.color = '#f87171';
                    syncMsg.textContent = 'Güncelleme sırasında hata oluştu: ' + (err.message || err);
                }
            } finally {
                btnManualSync.disabled = false;
                btnManualSync.style.opacity = '1';
                if (syncIcon) syncIcon.textContent = '🔄';
            }
        });
    }

    // İlk açılışta veri durumunu yükle
    updateDataStatusDisplay();

    // Görünüm
    setVal('s-tema', settings.tema);
    document.getElementById('s-tema')?.addEventListener('change', (e) => {
        const theme = e.target.value;
        if (theme && theme !== 'default' && theme !== 'auto') {
            root.setAttribute('data-theme', theme);
        } else {
            root.removeAttribute('data-theme');
        }
    });
    setVal('s-ekran-yonu', settings.ekranYonu);
    setVal('s-yazi-boyu', settings.yaziBoyu);

    if (document.getElementById('s-dil')) {
        setVal('s-dil', settings.dil || 'tr');
        document.getElementById('s-dil').addEventListener('change', (e) => {
            if (window.I18n) window.I18n.setLanguage(e.target.value);
            markDirty(0);
        });
    }

    // Hava Durumu
    setCheck('s-goster-hava', settings.gosterHavaDurumu);

    // ──────────────────────────────────────────────────────
    // UYGULAMA LOGOSU (SOL ÜST)
    // ──────────────────────────────────────────────────────
    function resolveMediaUrl(url) {
        if (!url) return '';
        if (url.startsWith('/data/') || url.startsWith('/storage/')) {
            return 'file://' + url;
        }
        return url;
    }

    const logoModuEl = document.getElementById('s-logo-modu');
    const logoOzelAyarlari = document.getElementById('logo-ozel-ayarlari');
    const logoOnizleme = document.getElementById('logo-onizleme');
    const btnLogoSec = document.getElementById('btn-logo-sec');
    const logoDosya = document.getElementById('s-logo-dosya');
    const btnLogoKaldir = document.getElementById('btn-logo-kaldir');

    function updateLogoSectionVisibility() {
        const isOzel = logoModuEl?.value === 'ozel';
        if (logoOzelAyarlari) logoOzelAyarlari.style.display = isOzel ? 'block' : 'none';
    }

    if (logoModuEl) {
        setVal('s-logo-modu', settings.logoModu || (settings.camiLogo ? 'ozel' : 'varsayilan'));
        updateLogoSectionVisibility();
        logoModuEl.addEventListener('change', () => {
            updateLogoSectionVisibility();
            markDirty();
        });
    }

    if (settings.camiLogo && logoOnizleme) {
        logoOnizleme.style.backgroundImage = `url(${resolveMediaUrl(settings.camiLogo)})`;
    }

    if (btnLogoSec) {
        btnLogoSec.addEventListener('click', () => logoDosya?.click());
    }

    if (logoDosya) {
        logoDosya.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = (ev) => {
                const img = new Image();
                img.onload = () => {
                    const maxDim = 256;
                    const ratio = Math.min(maxDim / img.width, maxDim / img.height, 1);
                    const w = Math.max(1, Math.round(img.width * ratio));
                    const h = Math.max(1, Math.round(img.height * ratio));
                    const canvas = document.createElement('canvas');
                    canvas.width = w;
                    canvas.height = h;
                    canvas.getContext('2d').drawImage(img, 0, 0, w, h);
                    const dataUrl = canvas.toDataURL('image/png');
                    settings.camiLogo = dataUrl;
                    if (logoModuEl) logoModuEl.value = 'ozel';
                    if (logoOnizleme) logoOnizleme.style.backgroundImage = `url(${dataUrl})`;
                    updateLogoSectionVisibility();
                    markDirty();
                };
                img.src = ev.target.result;
            };
            reader.readAsDataURL(file);
        });
    }

    if (btnLogoKaldir) {
        btnLogoKaldir.addEventListener('click', () => {
            settings.camiLogo = '';
            if (logoOnizleme) logoOnizleme.style.backgroundImage = '';
            if (logoModuEl) logoModuEl.value = 'varsayilan';
            updateLogoSectionVisibility();
            markDirty();
        });
    }

    // ──────────────────────────────────────────────────────
    // ARKAPLAN RESİM
    // ──────────────────────────────────────────────────────
    const btnArkaplanSec = document.getElementById('btn-arkaplan-sec');
    const arkaplanDosya = document.getElementById('s-arkaplan-dosya');
    const arkaplanAyarlari = document.getElementById('arkaplan-ayarlari');
    const arkaplanOnizleme = document.getElementById('arkaplan-onizleme');
    const btnArkaplanKaldir = document.getElementById('btn-arkaplan-kaldir');
    const arkaplanOpaklik = document.getElementById('s-arkaplan-opaklik');
    const arkaplanOpaklikVal = document.getElementById('s-arkaplan-opaklik-val');
    const arkaplanBlur = document.getElementById('s-arkaplan-blur');
    const arkaplanBlurVal = document.getElementById('s-arkaplan-blur-val');

    // Mevcut resmi yükle
    if (settings.arkaplanResim && settings.arkaplanResim.length > 0) {
        if (arkaplanAyarlari) arkaplanAyarlari.style.display = 'block';
        if (arkaplanOnizleme) {
            arkaplanOnizleme.style.backgroundImage = `url(${resolveMediaUrl(settings.arkaplanResim)})`;
        }
    }
    if (arkaplanOpaklik) {
        arkaplanOpaklik.value = settings.arkaplanOpaklık || 15;
        arkaplanOpaklikVal.textContent = '%' + (settings.arkaplanOpaklık || 15);
        arkaplanOpaklik.addEventListener('input', () => {
            arkaplanOpaklikVal.textContent = '%' + arkaplanOpaklik.value;
            markDirty();
        });
    }
    if (arkaplanBlur) {
        arkaplanBlur.value = settings.arkaplanBulaniklik || 0;
        arkaplanBlurVal.textContent = (settings.arkaplanBulaniklik || 0) + 'px';
        arkaplanBlur.addEventListener('input', () => {
            arkaplanBlurVal.textContent = arkaplanBlur.value + 'px';
            markDirty();
        });
    }

    if (btnArkaplanSec) {
        btnArkaplanSec.addEventListener('click', () => arkaplanDosya?.click());
    }

    if (arkaplanDosya) {
        arkaplanDosya.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (!file) return;

            const reader = new FileReader();
            reader.onload = (ev) => {
                // Canvas ile küçült (max 1920x1080, %70 kalite)
                const img = new Image();
                img.onload = () => {
                    const canvas = document.createElement('canvas');
                    let w = img.width;
                    let h = img.height;
                    const maxW = 1920, maxH = 1080;
                    if (w > maxW || h > maxH) {
                        const ratio = Math.min(maxW / w, maxH / h);
                        w = Math.round(w * ratio);
                        h = Math.round(h * ratio);
                    }
                    canvas.width = w;
                    canvas.height = h;
                    const ctx = canvas.getContext('2d');
                    ctx.drawImage(img, 0, 0, w, h);
                    const dataUrl = canvas.toDataURL('image/jpeg', 0.7);

                    settings.arkaplanResim = dataUrl;
                    if (arkaplanOnizleme) arkaplanOnizleme.style.backgroundImage = `url(${dataUrl})`;
                    if (arkaplanAyarlari) arkaplanAyarlari.style.display = 'block';
                    markDirty();
                };
                img.src = ev.target.result;
            };
            reader.readAsDataURL(file);
        });
    }

    if (btnArkaplanKaldir) {
        btnArkaplanKaldir.addEventListener('click', () => {
            settings.arkaplanResim = '';
            if (arkaplanOnizleme) arkaplanOnizleme.style.backgroundImage = '';
            if (arkaplanAyarlari) arkaplanAyarlari.style.display = 'none';
            markDirty();
        });
    }

    // ──────────────────────────────────────────────────────
    // İÇERİK TOGGLE + ALT AYARLAR (per-content)
    // ──────────────────────────────────────────────────────
    const CONTENT_TYPES = [
        { key: 'ayet', toggleId: 's-goster-ayet', settingKey: 'gosterAyet' },
        { key: 'hadis', toggleId: 's-goster-hadis', settingKey: 'gosterHadis' },
        { key: 'esma', toggleId: 's-goster-esma', settingKey: 'gosterEsma' },
        { key: 'dua', toggleId: 's-goster-dua', settingKey: 'gosterDua' },
        { key: 'imsakiye', toggleId: 's-goster-imsakiye', settingKey: 'gosterImsakiye' },
        { key: 'camibilgi', toggleId: 's-goster-camibilgi', settingKey: 'gosterCamiBilgi' },
        { key: 'afis', toggleId: 's-goster-afis', settingKey: 'gosterAfis' },
    ];

    const ia = settings.icerikAyarlari || {};

    CONTENT_TYPES.forEach(ct => {
        const toggle = document.getElementById(ct.toggleId);
        const subPanel = document.getElementById('sub-' + ct.key);
        const sureSlider = document.getElementById('s-sure-' + ct.key);
        const sureVal = document.getElementById('s-sure-' + ct.key + '-val');
        const yaziSlider = document.getElementById('s-yazi-' + ct.key);
        const yaziVal = document.getElementById('s-yazi-' + ct.key + '-val');

        // Toggle durumunu yükle
        if (toggle) setCheck(ct.toggleId, settings[ct.settingKey]);

        // Alt panel ayarlarını yükle
        const cfg = ia[ct.key] || {};
        const sure = cfg.sure ?? 15;
        const yazi = cfg.yaziBoyu ?? 100;

        if (sureSlider) {
            sureSlider.value = sure;
            sureVal.textContent = sure + 's';
            sureSlider.addEventListener('input', () => {
                sureVal.textContent = sureSlider.value + 's';
                markDirty();
            });
        }
        if (yaziSlider) {
            yaziSlider.value = yazi;
            yaziVal.textContent = '%' + yazi;
            yaziSlider.addEventListener('input', () => {
                yaziVal.textContent = '%' + yaziSlider.value;
                markDirty();
            });
        }

        // Alt paneli toggle durumuna göre göster/gizle
        function updateSubPanel() {
            if (subPanel) subPanel.style.display = toggle?.checked ? 'block' : 'none';
        }
        updateSubPanel();

        if (toggle) {
            toggle.addEventListener('change', () => {
                updateSubPanel();
                markDirty();
            });
        }
    });

    // ──────────────────────────────────────────────────────
    // Cami Bilgi Listesi (Dinamik Çoklu Metin)
    // ──────────────────────────────────────────────────────
    const camiBilgiListEl = document.getElementById('s-camibilgi-list');
    const btnAddCamiBilgi = document.getElementById('btn-add-camibilgi');
    let currentCamiBilgi = Array.isArray(settings.camiBilgiMetin) ? [...settings.camiBilgiMetin] : [];

    function renderCamiBilgiList() {
        if (!camiBilgiListEl) return;
        camiBilgiListEl.innerHTML = '';

        if (currentCamiBilgi.length === 0) {
            // Eğer boşsa, en az 1 tane boş kutu gösterelim
            currentCamiBilgi.push('');
        }

        currentCamiBilgi.forEach((metin, index) => {
            const itemDiv = document.createElement('div');
            itemDiv.className = 'camibilgi-item';

            const textarea = document.createElement('textarea');
            textarea.className = 'form-input camibilgi-input';
            textarea.rows = 3;
            textarea.placeholder = I18n.get('camibilgi_placeholder') || 'Caminizin adı, adresi, vakıf bilgileri vb.';
            textarea.value = metin;
            textarea.style.cssText = 'width: 100%; border-radius: var(--radius-sm); border: 1px solid var(--border); background: var(--bg-card); color: var(--text-primary); padding: 10px; font-family: inherit; resize: vertical;';

            textarea.addEventListener('input', (e) => {
                currentCamiBilgi[index] = e.target.value;
                markDirty();
            });

            const btnDel = document.createElement('button');
            btnDel.className = 'btn-danger-small';
            btnDel.innerHTML = '🗑️';
            btnDel.title = 'Sil';
            btnDel.onclick = () => {
                // Son kutuyu siliyorsa içini boşalt, tamamen yok etme
                if (currentCamiBilgi.length === 1) {
                    currentCamiBilgi[0] = '';
                } else {
                    currentCamiBilgi.splice(index, 1);
                }
                renderCamiBilgiList();
                markDirty();
            };

            const headerWrapper = document.createElement('div');
            headerWrapper.style.display = 'flex';
            headerWrapper.style.justifyContent = 'space-between';
            headerWrapper.style.alignItems = 'center';
            headerWrapper.style.marginBottom = '5px';

            const titleLabel = document.createElement('label');
            titleLabel.style.fontSize = '0.8rem';
            titleLabel.style.color = 'var(--accent)';
            titleLabel.innerText = `Slayt ${index + 1}`;

            headerWrapper.appendChild(titleLabel);
            headerWrapper.appendChild(btnDel);

            itemDiv.appendChild(headerWrapper);
            itemDiv.appendChild(textarea);
            camiBilgiListEl.appendChild(itemDiv);
        });
    }

    if (btnAddCamiBilgi) {
        btnAddCamiBilgi.addEventListener('click', () => {
            currentCamiBilgi.push('');
            renderCamiBilgiList();
            markDirty();
        });
    }

    // İlk render
    renderCamiBilgiList();

    setCheck('s-goster-sabah', settings.gosterSabah);
    setCheck('s-sabah-imsaga-gore', settings.sabahImsagaGore);

    const sabahToggle = document.getElementById('s-goster-sabah');
    const sabahImsakRow = document.getElementById('row-sabah-imsaga-gore');
    function updateSabahImsakVisibility() {
        if (sabahImsakRow) {
            sabahImsakRow.style.display = sabahToggle?.checked ? '' : 'none';
        }
    }
    updateSabahImsakVisibility();
    if (sabahToggle) {
        sabahToggle.addEventListener('change', () => {
            updateSabahImsakVisibility();
        });
    }

    setCheck('s-goster-ticker', settings.gosterTickerBant);
    const subTicker = document.getElementById('sub-ticker');
    const tickerToggle = document.getElementById('s-goster-ticker');
    const tickerHizSlider = document.getElementById('s-ticker-hiz');
    const tickerHizVal = document.getElementById('s-ticker-hiz-val');

    function updateTickerSubPanel() {
        if (subTicker) subTicker.style.display = tickerToggle?.checked ? 'block' : 'none';
    }
    updateTickerSubPanel();
    if (tickerToggle) {
        tickerToggle.addEventListener('change', () => {
            updateTickerSubPanel();
            markDirty();
        });
    }

    let speedVal = parseInt(settings.tickerHiz);
    if (isNaN(speedVal) || speedVal < 15) {
        const speedMap = { 'cok-yavas': 30, 'yavas': 45, 'normal': 65, 'hizli': 90 };
        speedVal = speedMap[settings.tickerHiz] || 45;
    }
    if (tickerHizSlider) {
        tickerHizSlider.value = speedVal;
        if (tickerHizVal) tickerHizVal.textContent = speedVal + ' px/sn';
        tickerHizSlider.addEventListener('input', () => {
            if (tickerHizVal) tickerHizVal.textContent = tickerHizSlider.value + ' px/sn';
            markDirty();
        });
    }
    setCheck('s-goster-hicri', settings.gosterHicriTarih);

    // ── Cuma Yardımı ──────────────────────────────────────
    setCheck('s-goster-cuma-yardimi', settings.gosterCumaYardimi);
    const cumaYardimSubPanel = document.getElementById('sub-cuma-yardimi');
    const cumaYardimToggle = document.getElementById('s-goster-cuma-yardimi');
    function updateCumaYardimPanel() {
        if (cumaYardimSubPanel) cumaYardimSubPanel.style.display = cumaYardimToggle?.checked ? 'block' : 'none';
    }
    updateCumaYardimPanel();
    if (cumaYardimToggle) cumaYardimToggle.addEventListener('change', () => { updateCumaYardimPanel(); markDirty(); });

    const baslangicEl = document.getElementById('s-cuma-yardim-baslangic');
    const bitisEl = document.getElementById('s-cuma-yardim-bitis');
    if (baslangicEl) { baslangicEl.value = settings.cumaYardimBaslangicDk ?? 15; baslangicEl.addEventListener('input', markDirty); }
    if (bitisEl) { bitisEl.value = settings.cumaYardimBitisDk ?? 45; bitisEl.addEventListener('input', markDirty); }
    setVal('s-cuma-yardim-gorunum', settings.cumaYardimGorunum || 'tam-ekran');

    const cumaMetinler = settings.cumaYardimMetinler || {};
    const cumaMetinTr = document.getElementById('s-cuma-metin-tr');
    const cumaMetinAr = document.getElementById('s-cuma-metin-ar');
    const cumaMetinEn = document.getElementById('s-cuma-metin-en');
    if (cumaMetinTr) { cumaMetinTr.value = cumaMetinler.tr || ''; cumaMetinTr.addEventListener('input', markDirty); }
    if (cumaMetinAr) { cumaMetinAr.value = cumaMetinler.ar || ''; cumaMetinAr.addEventListener('input', markDirty); }
    if (cumaMetinEn) { cumaMetinEn.value = cumaMetinler.en || ''; cumaMetinEn.addEventListener('input', markDirty); }

    // Ezan
    const ezanSlider = document.getElementById('s-ezan-once');
    const ezanVal = document.getElementById('s-ezan-once-val');
    ezanSlider.value = settings.ezanOnceDk;
    ezanVal.textContent = settings.ezanOnceDk + 'dk';
    ezanSlider.addEventListener('input', () => {
        ezanVal.textContent = ezanSlider.value + 'dk';
        markDirty();
    });
    setCheck('s-goster-cemaat', settings.gosterCemaat);
    // Cemaat panel: toggle'a göre göster/gizle
    const cemaatPanel = document.getElementById('cemaat-offsets-panel');
    const cemaatToggle = document.getElementById('s-goster-cemaat');
    function updateCemaatPanel() {
        if (cemaatPanel) cemaatPanel.style.display = cemaatToggle?.checked ? 'block' : 'none';
    }
    updateCemaatPanel();
    if (cemaatToggle) cemaatToggle.addEventListener('change', () => { updateCemaatPanel(); markDirty(); });

    // Cemaat offset değerlerini yükle
    const cO = settings.cemaatOffsets || {};
    ['imsak', 'sabah', 'ogle', 'ikindi', 'aksam', 'yatsi'].forEach(k => {
        const el = document.getElementById('co-' + k);
        if (el) el.value = cO[k] ?? (k === 'ogle' || k === 'ikindi' || k === 'aksam' ? 15 : k === 'yatsi' ? 30 : 0);
    });

    // Auto Boot (Android/TV Kiosk)
    const autoBootBtn = document.getElementById('s-auto-boot');
    if (autoBootBtn) {
        if (window.AndroidBridge && typeof AndroidBridge.getAutoBoot === 'function') {
            // TV WebView'ından açılmış — native değeri oku
            autoBootBtn.checked = AndroidBridge.getAutoBoot();
        } else {
            // Telefondan açılmış — settings JSON'dan oku (varsayılan: true)
            autoBootBtn.checked = settings.autoBoot !== undefined ? settings.autoBoot : true;
        }
        autoBootBtn.addEventListener('change', markDirty);
    }

    // ──────────────────────────────────────────────────────
    // KIOSK / MİMARİ — TELEFONDAN KURULUM (Ayarlar Sayfası İçi)
    // ──────────────────────────────────────────────────────
    const qrView = document.getElementById('settings-qr-view');
    const formView = document.getElementById('settings-form-view');

    // Sadece Android üzerinde (TV'de) ve ağ IP'si varken QR formunu varsayılan olarak göster
    if (window.AndroidBridge && typeof AndroidBridge.getLocalIPAddress === 'function' && qrView && formView) {
        const bridgeIp = AndroidBridge.getLocalIPAddress();
        if (bridgeIp && bridgeIp !== "0.0.0.0") {
            qrView.style.display = 'flex';
            formView.style.display = 'none';

            const qrUrl = `http://${bridgeIp}:8090/settings.html`;
            const urlTextElement = document.getElementById('settings-main-qr-url');
            if (urlTextElement) urlTextElement.textContent = qrUrl;

            const qrContainer = document.getElementById('settings-main-qr-container');
            if (qrContainer) {
                qrContainer.innerHTML = '';
                try {
                    new QRCode(qrContainer, {
                        text: qrUrl,
                        width: 250,
                        height: 250,
                        colorDark: "#000000",
                        colorLight: "#ffffff",
                        correctLevel: QRCode.CorrectLevel.H
                    });
                } catch (e) {
                    console.error("QR Code Error:", e);
                    qrView.style.display = 'none';
                    formView.style.display = 'block';
                }
            }

            const qrPinHint = document.getElementById('tv-qr-pin-hint');
            if (qrPinHint) {
                const isDefault = window.AndroidBridge && typeof AndroidBridge.isDefaultPin === 'function' ? AndroidBridge.isDefaultPin() : true;
                qrPinHint.style.display = isDefault ? 'block' : 'none';
            }

            // Kumandayla devam et butonu eylemi
            const btnContinue = document.getElementById('btn-settings-continue-tv');
            if (btnContinue) {
                btnContinue.onclick = () => {
                    qrView.style.display = 'none';
                    formView.style.display = 'block';
                    setTimeout(() => {
                        const firstFocusable = formView.querySelector('a.btn-back, input, select, button, .ss-trigger');
                        if (firstFocusable) firstFocusable.focus();
                    }, 50);
                };
                // Kumanda ile kolayca basılabilmesi için butona otomatik odaklan
                setTimeout(() => btnContinue.focus(), 150);
            }
        } else {
            // IP Yoksa doğrudan formu göster
            if (qrView) qrView.style.display = 'none';
            if (formView) formView.style.display = 'block';
        }
    } else {
        // TV dışındaki bir cihazdan (PC, Telefon tarayıcısı vb.) giriliyorsa formu göster
        if (qrView) qrView.style.display = 'none';
        if (formView) formView.style.display = 'block';
    }

    // Güç yönetimi
    setVal('s-guc-mod', settings.gucMod);
    document.getElementById('s-guc-acis').value = settings.gucAcisSaati;
    document.getElementById('s-guc-kapanis').value = settings.gucKapanisSaati;
    updateGucBlocks(settings.gucMod);

    document.getElementById('s-guc-mod').addEventListener('change', (e) => {
        updateGucBlocks(e.target.value);
        markDirty();
    });

    // Parlaklık
    initRange('s-parlaklik-aktif', settings.gucAktifParlaklik, '%');
    initRange('s-parlaklik-pasif', settings.gucPasifParlaklik, '%');

    // Vakit offset tablosu
    buildOffsetTable(settings.gucPrayerOffsets);

    // ESP32
    setCheck('s-esp32-aktif', settings.esp32Aktif);
    document.getElementById('s-esp32-ip').value = settings.esp32Ip || '';
    setCheck('s-esp32-sicaklik', settings.esp32Sicaklik);
    updateEsp32Block(settings.esp32Aktif);
    document.getElementById('s-esp32-aktif').addEventListener('change', (e) => {
        updateEsp32Block(e.target.checked);
        markDirty();
    });

    // Duyurular
    renderDuyurular();

    let editDuyuruId = null;
    const duyuruGorunumEl = document.getElementById('s-duyuru-gorunum');
    const duyuruTamEkranModuWrapEl = document.getElementById('s-duyuru-tam-ekran-modu-wrap');
    const duyuruTamEkranModuEl = document.getElementById('s-duyuru-tam-ekran-modu');

    function updateTamEkranModuVisibility() {
        const isTamEkran = duyuruGorunumEl?.value === 'tam-ekran';
        const isTickerOnly = duyuruGorunumEl?.value === 'sadece-ticker';
        if (duyuruTamEkranModuWrapEl) {
            duyuruTamEkranModuWrapEl.style.display = isTamEkran ? 'block' : 'none';
        }
        if (!isTamEkran && duyuruTamEkranModuEl) {
            duyuruTamEkranModuEl.value = 'surekli';
        }
        const slaytSureWrap = document.getElementById('s-duyuru-slayt-sure-wrap');
        if (slaytSureWrap) {
            slaytSureWrap.style.display = isTickerOnly ? 'none' : 'block';
        }
    }

    if (duyuruGorunumEl) {
        duyuruGorunumEl.addEventListener('change', () => {
            updateTamEkranModuVisibility();
            markDirty();
        });
    }
    updateTamEkranModuVisibility();

    // Gelişmiş duyuru ekleme (Yeni Duyuru)
    document.getElementById('s-duyuru-ekle')?.addEventListener('click', () => {
        const metinEl = document.getElementById('s-duyuru-metin');
        const metin = metinEl?.value?.trim();
        if (!metin) { alert('Lütfen en az Türkçe metin girin.'); return; }

        // Gün seçimlerini topla
        const gunler = [];
        document.querySelectorAll('#s-duyuru-gunler input[type=checkbox]:checked').forEach(cb => {
            gunler.push(parseInt(cb.value));
        });

        const duyuruData = {
            metin: metin,
            metinAr: document.getElementById('s-duyuru-metin-ar')?.value?.trim() || '',
            metinEn: document.getElementById('s-duyuru-metin-en')?.value?.trim() || '',
            tip: document.getElementById('s-duyuru-tip')?.value || 'normal',
            gorunum: document.getElementById('s-duyuru-gorunum')?.value || 'carousel',
            tamEkranModu: document.getElementById('s-duyuru-tam-ekran-modu')?.value || 'surekli',
            tekrar: document.getElementById('s-duyuru-tekrar')?.value || 'kalici',
            gunler: gunler,
            zamanBaslangic: document.getElementById('s-duyuru-zaman-baslangic')?.value || '',
            zamanBitis: document.getElementById('s-duyuru-zaman-bitis')?.value || '',
            tarihBaslangic: document.getElementById('s-duyuru-tarih-baslangic')?.value || '',
            tarihBitis: document.getElementById('s-duyuru-tarih-bitis')?.value || '',
            sureSaniye: parseInt(document.getElementById('s-duyuru-slayt-sure')?.value) || 0,
        };

        SettingsManager.addDuyuru(duyuruData);

        // Formu temizle
        if (metinEl) metinEl.value = '';
        const metinArEl = document.getElementById('s-duyuru-metin-ar');
        const metinEnEl = document.getElementById('s-duyuru-metin-en');
        if (metinArEl) metinArEl.value = '';
        if (metinEnEl) metinEnEl.value = '';
        document.querySelectorAll('#s-duyuru-gunler input[type=checkbox]').forEach(cb => cb.checked = false);
        const zamanBas = document.getElementById('s-duyuru-zaman-baslangic');
        const zamanBit = document.getElementById('s-duyuru-zaman-bitis');
        const tarihBas = document.getElementById('s-duyuru-tarih-baslangic');
        const tarihBit = document.getElementById('s-duyuru-tarih-bitis');
        if (zamanBas) zamanBas.value = '';
        if (zamanBit) zamanBit.value = '';
        if (tarihBas) tarihBas.value = '';
        if (tarihBit) tarihBit.value = '';
        const tipEl = document.getElementById('s-duyuru-tip');
        const gorunumEl = document.getElementById('s-duyuru-gorunum');
        const tekrarEl = document.getElementById('s-duyuru-tekrar');
        const slaytSureEl = document.getElementById('s-duyuru-slayt-sure');
        if (tipEl) tipEl.value = 'normal';
        if (gorunumEl) gorunumEl.value = 'carousel';
        if (tekrarEl) tekrarEl.value = 'kalici';
        if (slaytSureEl) slaytSureEl.value = '';
        if (duyuruTamEkranModuEl) duyuruTamEkranModuEl.value = 'surekli';
        updateTamEkranModuVisibility();

        renderDuyurular();
        markDirty(200);
    });

    // ─── Ayrı Duyuru Düzenleme Modalı Fonksiyonları ───
    function openDuyuruModal(d) {
        editDuyuruId = d.id;
        document.getElementById('m-duyuru-metin').value = d.metin || '';
        document.getElementById('m-duyuru-metin-ar').value = d.metinAr || '';
        document.getElementById('m-duyuru-metin-en').value = d.metinEn || '';
        document.getElementById('m-duyuru-tip').value = d.tip || 'normal';
        document.getElementById('m-duyuru-gorunum').value = d.gorunum || 'carousel';
        const mTamEkranEl = document.getElementById('m-duyuru-tam-ekran-modu');
        if (mTamEkranEl) mTamEkranEl.value = d.tamEkranModu || 'surekli';
        const mSlaytSureEl = document.getElementById('m-duyuru-slayt-sure');
        if (mSlaytSureEl) mSlaytSureEl.value = d.sureSaniye || '';
        document.getElementById('m-duyuru-tekrar').value = d.tekrar || 'kalici';
        document.getElementById('m-duyuru-zaman-baslangic').value = d.zamanBaslangic || '';
        document.getElementById('m-duyuru-zaman-bitis').value = d.zamanBitis || '';
        document.getElementById('m-duyuru-tarih-baslangic').value = d.tarihBaslangic || '';
        document.getElementById('m-duyuru-tarih-bitis').value = d.tarihBitis || '';

        document.querySelectorAll('#m-duyuru-gunler input[type=checkbox]').forEach(cb => {
            const val = parseInt(cb.value);
            cb.checked = d.gunler && d.gunler.includes(val);
        });

        updateModalTamEkranModuVisibility();
        const modal = document.getElementById('duyuru-edit-modal-backdrop');
        if (modal) modal.style.display = 'flex';
        if (window.AndroidBridge && typeof AndroidBridge.setModalOpen === 'function') {
            AndroidBridge.setModalOpen(true);
        }
    }

    function closeDuyuruModal() {
        const modal = document.getElementById('duyuru-edit-modal-backdrop');
        if (modal) modal.style.display = 'none';
        editDuyuruId = null;
        if (window.AndroidBridge && typeof AndroidBridge.setModalOpen === 'function') {
            AndroidBridge.setModalOpen(false);
        }
    }

    function updateModalTamEkranModuVisibility() {
        const mGorunumEl = document.getElementById('m-duyuru-gorunum');
        const isTamEkran = mGorunumEl?.value === 'tam-ekran';
        const isTickerOnly = mGorunumEl?.value === 'sadece-ticker';
        const mTamEkranWrap = document.getElementById('m-duyuru-tam-ekran-modu-wrap');
        if (mTamEkranWrap) mTamEkranWrap.style.display = isTamEkran ? 'block' : 'none';
        const mSlaytSureWrap = document.getElementById('m-duyuru-slayt-sure-wrap');
        if (mSlaytSureWrap) mSlaytSureWrap.style.display = isTickerOnly ? 'none' : 'block';
    }

    document.getElementById('m-duyuru-gorunum')?.addEventListener('change', updateModalTamEkranModuVisibility);
    document.getElementById('m-duyuru-btn-close')?.addEventListener('click', closeDuyuruModal);
    document.getElementById('m-duyuru-btn-cancel')?.addEventListener('click', closeDuyuruModal);
    document.getElementById('duyuru-edit-modal-backdrop')?.addEventListener('click', (e) => {
        if (e.target.id === 'duyuru-edit-modal-backdrop') closeDuyuruModal();
    });

    // Modal Kaydet Butonu
    document.getElementById('m-duyuru-btn-save')?.addEventListener('click', () => {
        if (editDuyuruId === null) return;
        const metin = document.getElementById('m-duyuru-metin')?.value?.trim();
        if (!metin) { alert('Lütfen en az Türkçe metin girin.'); return; }

        const gunler = [];
        document.querySelectorAll('#m-duyuru-gunler input[type=checkbox]:checked').forEach(cb => {
            gunler.push(parseInt(cb.value));
        });

        const duyuruData = {
            metin: metin,
            metinAr: document.getElementById('m-duyuru-metin-ar')?.value?.trim() || '',
            metinEn: document.getElementById('m-duyuru-metin-en')?.value?.trim() || '',
            tip: document.getElementById('m-duyuru-tip')?.value || 'normal',
            gorunum: document.getElementById('m-duyuru-gorunum')?.value || 'carousel',
            tamEkranModu: document.getElementById('m-duyuru-tam-ekran-modu')?.value || 'surekli',
            tekrar: document.getElementById('m-duyuru-tekrar')?.value || 'kalici',
            gunler: gunler,
            zamanBaslangic: document.getElementById('m-duyuru-zaman-baslangic')?.value || '',
            zamanBitis: document.getElementById('m-duyuru-zaman-bitis')?.value || '',
            tarihBaslangic: document.getElementById('m-duyuru-tarih-baslangic')?.value || '',
            tarihBitis: document.getElementById('m-duyuru-tarih-bitis')?.value || '',
            sureSaniye: parseInt(document.getElementById('m-duyuru-slayt-sure')?.value) || 0,
        };

        SettingsManager.updateDuyuru(editDuyuruId, duyuruData);
        closeDuyuruModal();
        renderDuyurular();
        markDirty(200);
    });

    // ──────────────────────────────────────────────────────
    // DİYANET & CAMİ AFİŞLERİ YÖNETİMİ
    // ──────────────────────────────────────────────────────
    let selectedAfisFile = null;
    let editAfisId = null;

    const afisDosyaEl = document.getElementById('s-afis-dosya');
    const btnAfisDosyaSec = document.getElementById('btn-afis-dosya-sec');
    const afisDosyaAdiEl = document.getElementById('s-afis-dosya-adi');
    const afisPdfWrapEl = document.getElementById('s-afis-pdf-allpages-wrap');
    const afisGorunumEl = document.getElementById('s-afis-gorunum');
    const afisSureWrapEl = document.getElementById('s-afis-sure-wrap');
    const afisZamanOzelEl = document.getElementById('s-afis-zaman-ozel');
    const afisZamanPanelEl = document.getElementById('s-afis-zaman-panel');
    const afisStatusEl = document.getElementById('s-afis-upload-status');

    function collectCheckedDays(containerSelector) {
        const days = [];
        document.querySelectorAll(`${containerSelector} input[type=checkbox]:checked`).forEach(cb => {
            days.push(parseInt(cb.value));
        });
        return days;
    }

    function updateAfisModeVisibility(gorunumSelect, sureWrapEl) {
        const gorunum = gorunumSelect?.value || 'carousel';
        const hideSure = (gorunum === 'sag-sabit' || gorunum === 'tam-ekran-surekli');
        if (sureWrapEl) sureWrapEl.style.display = hideSure ? 'none' : 'flex';
    }

    function updateAfisZamanVisibility(checkEl, panelEl, displayMode = 'block') {
        if (!panelEl) return;
        panelEl.style.display = checkEl?.checked ? displayMode : 'none';
    }

    function bindAfisSureSlider(sliderId, valId) {
        const slider = document.getElementById(sliderId);
        const valEl = document.getElementById(valId);
        if (!slider || !valEl) return null;
        const update = () => {
            const v = parseInt(slider.value) || 0;
            valEl.textContent = v > 0 ? `${v}s` : 'Genel';
        };
        slider.addEventListener('input', update);
        update();
        return update;
    }

    const syncAddAfisSureLabel = bindAfisSureSlider('s-afis-sure', 's-afis-sure-val');
    const syncModalAfisSureLabel = bindAfisSureSlider('m-afis-sure', 'm-afis-sure-val');

    if (afisGorunumEl) {
        const syncAddMode = () => updateAfisModeVisibility(afisGorunumEl, afisSureWrapEl);
        afisGorunumEl.addEventListener('change', syncAddMode);
        syncAddMode();
    }

    if (afisZamanOzelEl) {
        afisZamanOzelEl.addEventListener('change', () => updateAfisZamanVisibility(afisZamanOzelEl, afisZamanPanelEl, 'block'));
        updateAfisZamanVisibility(afisZamanOzelEl, afisZamanPanelEl, 'block');
    }

    if (btnAfisDosyaSec) {
        btnAfisDosyaSec.addEventListener('click', () => afisDosyaEl?.click());
    }

    if (afisDosyaEl) {
        afisDosyaEl.addEventListener('change', (e) => {
            const file = e.target.files?.[0] || null;
            selectedAfisFile = file;
            if (!file) {
                if (afisDosyaAdiEl) afisDosyaAdiEl.textContent = 'Dosya seçilmedi (JPG, PNG, PDF)';
                if (afisPdfWrapEl) afisPdfWrapEl.style.display = 'none';
                return;
            }
            if (afisDosyaAdiEl) afisDosyaAdiEl.textContent = file.name;
            const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
            if (afisPdfWrapEl) afisPdfWrapEl.style.display = isPdf ? 'block' : 'none';
        });
    }

    async function uploadPosterAsset(file, allPages) {
        const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
        if (location.protocol === 'http:') {
            const q = `?name=${encodeURIComponent(file.name)}&mime=${encodeURIComponent(file.type || '')}&allPages=${allPages ? '1' : '0'}`;
            const resp = await fetch('/api/posters/upload' + q, {
                method: 'POST',
                headers: { 'Content-Type': 'application/octet-stream' },
                body: file
            });
            const data = await resp.json();
            if (!data.ok) throw new Error(data.error || 'Yükleme hatası');
            return (data.items || []).map(it => ({
                fileName: it.fileName,
                resim: `/api/poster/${it.fileName}`,
                page: it.page,
                totalPages: it.totalPages,
            }));
        }

        if (window.AndroidBridge && typeof AndroidBridge.savePosterBase64 === 'function') {
            const dataUrl = await new Promise((resolve, reject) => {
                const reader = new FileReader();
                reader.onload = ev => resolve(ev.target.result);
                reader.onerror = () => reject(new Error('Dosya okunamadı'));
                reader.readAsDataURL(file);
            });
            const raw = AndroidBridge.savePosterBase64(dataUrl, file.name, file.type || '', !!allPages);
            const parsed = JSON.parse(raw);
            if (!parsed.ok) throw new Error(parsed.error || 'Afiş kaydedilemedi');
            return (parsed.items || []).map(it => ({
                fileName: it.fileName,
                resim: it.path,
                page: it.page,
                totalPages: it.totalPages,
            }));
        }

        // Pure browser fallback (resim için)
        if (isPdf) {
            throw new Error('PDF dönüştürme yalnızca TV uygulaması veya QR telefondan yönetim üzerinden desteklenir.');
        }
        const dataUrl = await new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = ev => {
                const img = new Image();
                img.onload = () => {
                    const maxDim = 1400;
                    const ratio = Math.min(maxDim / img.width, maxDim / img.height, 1);
                    const w = Math.max(1, Math.round(img.width * ratio));
                    const h = Math.max(1, Math.round(img.height * ratio));
                    const canvas = document.createElement('canvas');
                    canvas.width = w;
                    canvas.height = h;
                    canvas.getContext('2d').drawImage(img, 0, 0, w, h);
                    resolve(canvas.toDataURL('image/jpeg', 0.82));
                };
                img.onerror = () => reject(new Error('Geçersiz görsel'));
                img.src = ev.target.result;
            };
            reader.onerror = () => reject(new Error('Dosya okunamadı'));
            reader.readAsDataURL(file);
        });
        return [{ fileName: '', resim: dataUrl, page: 1, totalPages: 1 }];
    }

    document.getElementById('s-afis-ekle')?.addEventListener('click', async () => {
        if (!selectedAfisFile) {
            alert('Lütfen bir afiş dosyası (Resim veya PDF) seçin.');
            return;
        }
        const btnAdd = document.getElementById('s-afis-ekle');
        if (btnAdd) btnAdd.disabled = true;
        if (afisStatusEl) {
            afisStatusEl.style.color = 'var(--text-secondary)';
            afisStatusEl.textContent = '⏳ Afiş hazırlanıyor ve kaydediliyor...';
        }

        try {
            const allPages = !!document.getElementById('s-afis-pdf-allpages')?.checked;
            const savedItems = await uploadPosterAsset(selectedAfisFile, allPages);
            const rawTitle = document.getElementById('s-afis-baslik')?.value?.trim() ||
                selectedAfisFile.name.replace(/\.[^/.]+$/, '');
            const gorunum = afisGorunumEl?.value || 'carousel';
            const rozetGoster = !!document.getElementById('s-afis-rozet')?.checked;
            const karartmaEngelle = !!document.getElementById('s-afis-karartma-engelle')?.checked;
            const useCustomSchedule = !!afisZamanOzelEl?.checked;
            const sureSaniye = useCustomSchedule ? (parseInt(document.getElementById('s-afis-sure')?.value) || 0) : 0;
            const gunler = useCustomSchedule ? collectCheckedDays('#s-afis-gunler') : [];
            const zamanBaslangic = useCustomSchedule ? (document.getElementById('s-afis-zaman-baslangic')?.value || '') : '';
            const zamanBitis = useCustomSchedule ? (document.getElementById('s-afis-zaman-bitis')?.value || '') : '';
            const tarihBaslangic = useCustomSchedule ? (document.getElementById('s-afis-tarih-baslangic')?.value || '') : '';
            const tarihBitis = useCustomSchedule ? (document.getElementById('s-afis-tarih-bitis')?.value || '') : '';

            savedItems.forEach((it) => {
                const baslik = it.totalPages > 1 ? `${rawTitle} (Sayfa ${it.page}/${it.totalPages})` : rawTitle;
                SettingsManager.addAfis({
                    baslik,
                    resim: it.resim,
                    fileName: it.fileName,
                    gorunum,
                    rozetGoster,
                    karartmaEngelle,
                    gunler,
                    zamanBaslangic,
                    zamanBitis,
                    tarihBaslangic,
                    tarihBitis,
                    sureSaniye,
                    aktif: true,
                });
            });

            // Formu temizle
            selectedAfisFile = null;
            if (afisDosyaEl) afisDosyaEl.value = '';
            if (afisDosyaAdiEl) afisDosyaAdiEl.textContent = 'Dosya seçilmedi (JPG, PNG, PDF)';
            if (afisPdfWrapEl) afisPdfWrapEl.style.display = 'none';
            const baslikInput = document.getElementById('s-afis-baslik');
            if (baslikInput) baslikInput.value = '';
            document.querySelectorAll('#s-afis-gunler input[type=checkbox]').forEach(cb => cb.checked = false);
            ['s-afis-zaman-baslangic', 's-afis-zaman-bitis', 's-afis-tarih-baslangic', 's-afis-tarih-bitis'].forEach(id => {
                const el = document.getElementById(id);
                if (el) el.value = '';
            });
            const sureEl = document.getElementById('s-afis-sure');
            if (sureEl) sureEl.value = '0';
            if (syncAddAfisSureLabel) syncAddAfisSureLabel();
            if (afisGorunumEl) afisGorunumEl.value = 'carousel';
            updateAfisModeVisibility(afisGorunumEl, afisSureWrapEl);
            if (afisZamanOzelEl) afisZamanOzelEl.checked = false;
            updateAfisZamanVisibility(afisZamanOzelEl, afisZamanPanelEl, 'block');
            const rozetEl = document.getElementById('s-afis-rozet');
            if (rozetEl) rozetEl.checked = false;
            const karartmaEl = document.getElementById('s-afis-karartma-engelle');
            if (karartmaEl) karartmaEl.checked = false;

            if (afisStatusEl) {
                afisStatusEl.style.color = 'var(--accent)';
                afisStatusEl.textContent = `✓ ${savedItems.length} afiş eklendi.`;
                setTimeout(() => { if (afisStatusEl) afisStatusEl.textContent = ''; }, 3000);
            }
            renderAfisler();
            markDirty(200);
        } catch (err) {
            if (afisStatusEl) {
                afisStatusEl.style.color = '#f87171';
                afisStatusEl.textContent = '✗ Hata: ' + (err.message || err);
            }
        } finally {
            if (btnAdd) btnAdd.disabled = false;
        }
    });

    function openAfisModal(a) {
        editAfisId = a.id;
        const previewEl = document.getElementById('m-afis-preview');
        if (previewEl) previewEl.src = resolveMediaUrl(a.resim);
        setVal('m-afis-baslik', a.baslik || '');
        setCheck('m-afis-aktif', a.aktif !== false);
        setVal('m-afis-gorunum', a.gorunum || 'carousel');
        setVal('m-afis-sure', a.sureSaniye || 0);
        if (syncModalAfisSureLabel) syncModalAfisSureLabel();
        setCheck('m-afis-rozet', !!a.rozetGoster);
        setCheck('m-afis-karartma-engelle', !!a.karartmaEngelle);
        setVal('m-afis-zaman-baslangic', a.zamanBaslangic || '');
        setVal('m-afis-zaman-bitis', a.zamanBitis || '');
        setVal('m-afis-tarih-baslangic', a.tarihBaslangic || '');
        setVal('m-afis-tarih-bitis', a.tarihBitis || '');

        document.querySelectorAll('#m-afis-gunler input[type=checkbox]').forEach(cb => {
            cb.checked = Array.isArray(a.gunler) && a.gunler.includes(parseInt(cb.value));
        });

        const hasCustomSchedule = Boolean(
            (a.sureSaniye && a.sureSaniye > 0) ||
            (Array.isArray(a.gunler) && a.gunler.length > 0) ||
            a.zamanBaslangic || a.zamanBitis || a.tarihBaslangic || a.tarihBitis
        );
        const mZamanOzel = document.getElementById('m-afis-zaman-ozel');
        setCheck('m-afis-zaman-ozel', hasCustomSchedule);
        updateAfisZamanVisibility(mZamanOzel, document.getElementById('m-afis-zaman-panel'), 'flex');

        updateAfisModeVisibility(
            document.getElementById('m-afis-gorunum'),
            document.getElementById('m-afis-sure-wrap')
        );
        const modal = document.getElementById('afis-edit-modal-backdrop');
        if (modal) modal.style.display = 'flex';
        if (window.AndroidBridge && typeof AndroidBridge.setModalOpen === 'function') {
            AndroidBridge.setModalOpen(true);
        }
    }

    function closeAfisModal() {
        const modal = document.getElementById('afis-edit-modal-backdrop');
        if (modal) modal.style.display = 'none';
        editAfisId = null;
        if (window.AndroidBridge && typeof AndroidBridge.setModalOpen === 'function') {
            AndroidBridge.setModalOpen(false);
        }
    }

    const syncModalMode = () => updateAfisModeVisibility(
        document.getElementById('m-afis-gorunum'),
        document.getElementById('m-afis-sure-wrap')
    );
    document.getElementById('m-afis-gorunum')?.addEventListener('change', syncModalMode);
    document.getElementById('m-afis-zaman-ozel')?.addEventListener('change', (e) => {
        updateAfisZamanVisibility(e.target, document.getElementById('m-afis-zaman-panel'), 'flex');
    });
    document.getElementById('m-afis-btn-close')?.addEventListener('click', closeAfisModal);
    document.getElementById('m-afis-btn-cancel')?.addEventListener('click', closeAfisModal);
    document.getElementById('afis-edit-modal-backdrop')?.addEventListener('click', (e) => {
        if (e.target.id === 'afis-edit-modal-backdrop') closeAfisModal();
    });

    document.getElementById('m-afis-btn-save')?.addEventListener('click', () => {
        if (editAfisId === null) return;
        const useCustomSchedule = getCheck('m-afis-zaman-ozel');
        SettingsManager.updateAfis(editAfisId, {
            baslik: getVal('m-afis-baslik').trim() || 'Cami Afişi',
            aktif: getCheck('m-afis-aktif'),
            gorunum: getVal('m-afis-gorunum') || 'carousel',
            sureSaniye: useCustomSchedule ? (parseInt(getVal('m-afis-sure')) || 0) : 0,
            rozetGoster: getCheck('m-afis-rozet'),
            karartmaEngelle: getCheck('m-afis-karartma-engelle'),
            gunler: useCustomSchedule ? collectCheckedDays('#m-afis-gunler') : [],
            zamanBaslangic: useCustomSchedule ? getVal('m-afis-zaman-baslangic') : '',
            zamanBitis: useCustomSchedule ? getVal('m-afis-zaman-bitis') : '',
            tarihBaslangic: useCustomSchedule ? getVal('m-afis-tarih-baslangic') : '',
            tarihBitis: useCustomSchedule ? getVal('m-afis-tarih-bitis') : '',
        });
        closeAfisModal();
        renderAfisler();
        markDirty(200);
    });

    function renderAfisler() {
        const listEl = document.getElementById('s-afis-list');
        if (!listEl) return;

        const afisler = SettingsManager.load().afisler || [];
        if (afisler.length === 0) {
            listEl.innerHTML = `<div style="text-align:center;padding:12px;color:var(--text-muted);font-size:0.82rem;">Henüz afiş eklenmedi.</div>`;
            return;
        }

        const GUN_ISIMLERI = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];
        const GORUNUM_MAP = {
            carousel: 'Sağ Döngü',
            'sag-sabit': 'Sağ Sabit',
            'tam-ekran-sirali': 'Tam Ekran (Döngü)',
            'tam-ekran-surekli': 'Tam Ekran (Sabit)',
        };
        listEl.innerHTML = '';

        afisler.forEach(a => {
            const item = document.createElement('div');
            item.className = 'duyuru-item';
            item.style.opacity = a.aktif === false ? '0.55' : '1';

            const label = GORUNUM_MAP[a.gorunum] || 'Sağ Döngü';
            const detay = [label];
            if (a.karartmaEngelle) detay.push('☀️ Karartma Yok');
            if (a.sureSaniye > 0) detay.push(`⏱️ ${a.sureSaniye}sn`);
            if (a.gunler?.length > 0 && a.gunler.length < 7) detay.push(a.gunler.map(g => GUN_ISIMLERI[g]).join(','));
            if (a.tarihBaslangic || a.tarihBitis) detay.push(`📅 ${a.tarihBaslangic || '...'} → ${a.tarihBitis || '...'}`);
            if (a.zamanBaslangic || a.zamanBitis) detay.push(`${a.zamanBaslangic || '...'}–${a.zamanBitis || '...'}`);

            const badgeColor = a.gorunum === 'sag-sabit'
                ? 'background:rgba(52,211,153,0.15);color:#34d399;'
                : (a.gorunum?.startsWith('tam-ekran') ? 'background:rgba(251,191,36,0.15);color:#fbbf24;' : 'background:rgba(56,189,248,0.15);color:#38bdf8;');

            item.innerHTML = `
                <img src="${resolveMediaUrl(a.resim)}" alt="" style="width:48px;height:64px;object-fit:contain;border-radius:6px;border:1px solid var(--border);background:rgba(0,0,0,0.3);flex-shrink:0;">
                <div style="flex:1;min-width:0;">
                    <div style="display:flex;align-items:center;gap:6px;margin-bottom:3px;flex-wrap:wrap;">
                        <span class="duyuru-tip" style="${badgeColor}">${label.toUpperCase()}</span>
                        ${a.aktif === false ? '<span style="font-size:0.65rem;color:#f87171;font-weight:700;">PASİF</span>' : ''}
                    </div>
                    <div class="duyuru-text" style="font-weight:600;">${a.baslik || 'Cami Afişi'}</div>
                    <div style="font-size:0.65rem;color:var(--text-muted);margin-top:2px;">${detay.join(' · ')}</div>
                </div>
                <div style="display:flex;gap:4px;align-items:center;">
                    <button class="btn-afis-toggle" data-afis-id="${a.id}" title="${a.aktif === false ? 'Yayına Al' : 'Pasif Yap'}" style="background:transparent;border:none;cursor:pointer;font-size:1rem;">${a.aktif === false ? '🙈' : '👁️'}</button>
                    <button class="btn-afis-edit" data-afis-id="${a.id}" aria-label="Düzenle" style="background:transparent;border:none;cursor:pointer;opacity:0.8;">✏️</button>
                    <button class="btn-delete btn-afis-delete" data-afis-id="${a.id}" aria-label="Sil">✕</button>
                </div>
            `;
            listEl.appendChild(item);
        });

        listEl.querySelectorAll('.btn-afis-toggle').forEach(btn => {
            btn.addEventListener('click', () => {
                const id = parseInt(btn.dataset.afisId);
                const target = afisler.find(x => x.id === id);
                if (!target) return;
                SettingsManager.updateAfis(id, { aktif: target.aktif === false });
                renderAfisler();
                markDirty(200);
            });
        });

        listEl.querySelectorAll('.btn-afis-edit').forEach(btn => {
            btn.addEventListener('click', () => {
                const id = parseInt(btn.dataset.afisId);
                const target = afisler.find(x => x.id === id);
                if (target) openAfisModal(target);
            });
        });

        listEl.querySelectorAll('.btn-afis-delete').forEach(btn => {
            btn.addEventListener('click', () => {
                const id = parseInt(btn.dataset.afisId);
                const removed = SettingsManager.removeAfis(id);
                if (removed?.fileName) {
                    if (location.protocol === 'http:') {
                        fetch('/api/posters/delete', {
                            method: 'POST',
                            body: JSON.stringify({ fileName: removed.fileName })
                        }).catch(() => {});
                    } else if (window.AndroidBridge && typeof AndroidBridge.deletePosterFile === 'function') {
                        AndroidBridge.deletePosterFile(removed.fileName);
                    }
                }
                renderAfisler();
                markDirty(200);
            });
        });
    }

    renderAfisler();

    // Tümünü sıfırla
    document.getElementById('s-sil-tumu')?.addEventListener('click', () => {
        if (confirm('Tüm ayarlar, indirilen vakitler ve önbellek silinecek. Emin misiniz?')) {
            if (location.protocol === 'http:') {
                // Telefondan TV'ye sıfırlama komutu gönder
                fetch('/api/reset', { method: 'POST' })
                    .then(() => {
                        localStorage.removeItem('cami_tv_settings');
                        window.location.href = 'index.html';
                    })
                    .catch(err => alert('Sıfırlama hatası (TV ulaşılamıyor olabilir).'));
            } else {
                localStorage.removeItem('cami_tv_settings');
                const req = indexedDB.deleteDatabase('cami_tv_db');
                req.onsuccess = () => { window.location.href = 'index.html'; };
                req.onerror = () => { window.location.href = 'index.html'; };
            }
        }
    });

    // ──────────────────────────────────────────────────────
    // DEĞİŞİKLİK TAKİBİ & OTOMATİK KAYIT
    // ──────────────────────────────────────────────────────
    let autoSaveTimer = null;
    let saveBadgeTimer = null;

    function showAutoSaveBadge(text = '✓ Kaydedildi', isError = false) {
        let badge = document.getElementById('auto-save-badge');
        if (!badge) {
            badge = document.createElement('div');
            badge.id = 'auto-save-badge';
            badge.className = 'auto-save-badge';
            badge.setAttribute('aria-live', 'polite');
            document.body.appendChild(badge);
        }
        badge.textContent = text;
        if (isError) {
            badge.classList.add('error');
        } else {
            badge.classList.remove('error');
        }
        badge.classList.add('visible');

        if (saveBadgeTimer) clearTimeout(saveBadgeTimer);
        saveBadgeTimer = setTimeout(() => {
            badge.classList.remove('visible');
        }, 1800);
    }

    function triggerAutoSave(delayMs = 400) {
        if (autoSaveTimer) clearTimeout(autoSaveTimer);
        if (delayMs === 0) {
            executeSave(true);
        } else {
            autoSaveTimer = setTimeout(() => {
                executeSave(true);
            }, delayMs);
        }
    }

    function markDirty(delayMs = 400) {
        isDirty = true;
        document.getElementById('save-bar')?.classList.add('visible');
        if (delayMs !== null && delayMs !== undefined) {
            triggerAutoSave(delayMs);
        }
    }

    // Form içi tüm elemanlar için kapsamlı event delegasyonu
    if (formView) {
        const shouldSkipDelegation = (el) => {
            if (!el) return true;
            if (el.type === 'file') return true;
            return !!el.closest('.duyuru-add-form, #duyuru-edit-modal-backdrop, #afis-edit-modal-backdrop');
        };

        // Dropdown, toggle, checkbox değişimlerinde anında kaydet
        formView.addEventListener('change', (e) => {
            if (shouldSkipDelegation(e.target)) return;
            markDirty(0);
        });

        // Metin yazma ve slider hareketlerinde debounce ile kaydet
        formView.addEventListener('input', (e) => {
            if (shouldSkipDelegation(e.target)) return;
            if (e.target.type === 'range') {
                markDirty(300);
            } else if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') {
                markDirty(600);
            } else {
                markDirty(400);
            }
        });

        // Metin kutusundan çıkıldığı (veya TV kumandasıyla başka satıra geçildiği) an beklemeden kaydet
        formView.addEventListener('focusout', (e) => {
            if (shouldSkipDelegation(e.target)) return;
            if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') {
                if (autoSaveTimer) {
                    clearTimeout(autoSaveTimer);
                }
                executeSave(true);
            }
        });
    }

    // Sayfadan çıkış anında bekleyen kayıt varsa anında uygula
    window.addEventListener('beforeunload', () => {
        if (autoSaveTimer) {
            clearTimeout(autoSaveTimer);
            executeSave(true);
        }
    });

    document.querySelectorAll('.btn-back').forEach(btn => {
        btn.addEventListener('click', () => {
            if (autoSaveTimer) {
                clearTimeout(autoSaveTimer);
                executeSave(true);
            }
        });
    });

    // ──────────────────────────────────────────────────────
    // UZAKTAN AYAR (QR KOD)
    // ──────────────────────────────────────────────────────
    if (window.AndroidBridge && typeof AndroidBridge.getLocalIPAddress === 'function') {
        const ip = AndroidBridge.getLocalIPAddress();
        if (ip && ip !== "" && location.protocol !== 'http:') {
            const qrBtn = document.getElementById('btn-remote-qr');
            if (qrBtn) {
                qrBtn.style.display = 'flex';
                qrBtn.addEventListener('click', () => {
                    const qrContainer = document.getElementById('qr-code-container');
                    const urlStr = `http://${ip}:8090/settings.html`;

                    document.getElementById('qr-url-text').textContent = urlStr;
                    qrContainer.innerHTML = ''; // Temizle
                    try {
                        new QRCode(qrContainer, {
                            text: urlStr,
                            width: 200,
                            height: 200,
                            colorDark: "#000000",
                            colorLight: "#ffffff",
                            correctLevel: QRCode.CorrectLevel.H
                        });
                    } catch (e) {
                        console.error('QR Oluşturulamadı:', e);
                    }

                    document.getElementById('qr-modal').classList.remove('hidden');
                });
            }
        }
    }

    // ──────────────────────────────────────────────────────
    // KAYDET & OTOMATİK KAYIT ÇEKİRDEĞİ
    // ──────────────────────────────────────────────────────
    async function executeSave(isAutoSave = false) {
        const statusEl = document.getElementById('save-status');
        const btnSave = document.getElementById('btn-save');
        const s = SettingsManager.load();

        // Konum değişikliği kontrolü
        const il = ilSS.getValue();
        const ilceVal = ilceSS.getValue();
        let konumDegisti = false;

        if (il && ilceVal) {
            const ilceParts = ilceVal.split('::');
            const ilce = ilceParts[0];
            const ilceId = parseInt(ilceParts[1]);

            if (s.il !== il || s.ilceId !== ilceId) {
                if (!navigator.onLine) {
                    if (isAutoSave) {
                        showAutoSaveBadge('✗ Konum için internet gerekli', true);
                    } else {
                        alert('Konum değişikliği için internet bağlantısı gereklidir.');
                    }
                    return;
                }

                if (isAutoSave) {
                    showAutoSaveBadge('⏳ Vakitler indiriliyor...');
                } else if (statusEl) {
                    statusEl.textContent = 'Önbellek temizleniyor...';
                    statusEl.style.color = 'var(--text-primary)';
                }
                if (btnSave) btnSave.disabled = true;

                s.il = il;
                s.ilce = ilce;
                s.ilceId = ilceId;

                // Eski verileri temizle
                await DataManager.clearAllData();

                // Yeni konum için vakitleri indir
                try {
                    await DataManager.downloadAndSetup(il, ilce, ilceId, (msg) => {
                        if (isAutoSave) {
                            showAutoSaveBadge(msg);
                        } else if (statusEl) {
                            statusEl.textContent = msg;
                        }
                    });
                    konumDegisti = true;
                    await updateDataStatusDisplay();
                } catch (e) {
                    if (isAutoSave) {
                        showAutoSaveBadge('✗ Vakitler indirilemedi', true);
                    } else if (statusEl) {
                        statusEl.textContent = '✗ Vakitler indirilemedi. İnternet bağlantısını kontrol edin.';
                        statusEl.style.color = '#f87171';
                    }
                    if (btnSave) btnSave.disabled = false;
                    return;
                }

                if (btnSave) btnSave.disabled = false;
            }
        }

        // Cami bilgileri
        s.camiAdi = camiAdiEl.value.trim() || 'Cami TV';
        s.logoModu = getVal('s-logo-modu') || 'varsayilan';
        s.camiLogo = s.logoModu === 'ozel' ? (settings.camiLogo || '') : '';

        // Görünüm
        s.tema = getVal('s-tema');
        s.ekranYonu = getVal('s-ekran-yonu');
        s.yaziBoyu = getVal('s-yazi-boyu');
        if (document.getElementById('s-dil')) {
            s.dil = getVal('s-dil');
        }

        // Hava durumu
        s.gosterHavaDurumu = getCheck('s-goster-hava');

        // Arkaplan resim
        s.arkaplanResim = settings.arkaplanResim || '';
        s.arkaplanOpaklık = parseInt(document.getElementById('s-arkaplan-opaklik')?.value) || 15;
        s.arkaplanBulaniklik = parseInt(document.getElementById('s-arkaplan-blur')?.value) || 0;

        // İçerik toggle'ları ve per-content ayarları
        CONTENT_TYPES.forEach(ct => {
            s[ct.settingKey] = getCheck(ct.toggleId);
            if (!s.icerikAyarlari) s.icerikAyarlari = {};
            if (!s.icerikAyarlari[ct.key]) s.icerikAyarlari[ct.key] = {};
            const sureEl = document.getElementById('s-sure-' + ct.key);
            const yaziEl = document.getElementById('s-yazi-' + ct.key);
            s.icerikAyarlari[ct.key].sure = parseInt(sureEl?.value) || 15;
            s.icerikAyarlari[ct.key].yaziBoyu = parseInt(yaziEl?.value) || 100;
        });
        s.camiBilgiMetin = currentCamiBilgi.map(m => m.trim()).filter(m => m !== '');
        s.gosterSabah = getCheck('s-goster-sabah');
        s.gosterTickerBant = getCheck('s-goster-ticker');
        s.tickerHiz = parseInt(document.getElementById('s-ticker-hiz')?.value) || 45;
        s.gosterHicriTarih = getCheck('s-goster-hicri');

        // Cuma Yardımı
        s.gosterCumaYardimi = getCheck('s-goster-cuma-yardimi');
        s.cumaYardimBaslangicDk = parseInt(document.getElementById('s-cuma-yardim-baslangic')?.value) || 15;
        s.cumaYardimBitisDk = parseInt(document.getElementById('s-cuma-yardim-bitis')?.value) || 45;
        s.cumaYardimGorunum = getVal('s-cuma-yardim-gorunum') || 'tam-ekran';
        s.cumaYardimMetinler = {
            tr: document.getElementById('s-cuma-metin-tr')?.value.trim() || '',
            ar: document.getElementById('s-cuma-metin-ar')?.value.trim() || '',
            en: document.getElementById('s-cuma-metin-en')?.value.trim() || '',
        };

        // Ezan & Cemaat
        s.sabahImsagaGore = getCheck('s-sabah-imsaga-gore');
        s.ezanOnceDk = parseInt(ezanSlider.value) || 15;
        s.gosterCemaat = getCheck('s-goster-cemaat');
        s.cemaatOffsets = {
            imsak: parseInt(document.getElementById('co-imsak')?.value) || 0,
            sabah: parseInt(document.getElementById('co-sabah')?.value) || 0,
            ogle: parseInt(document.getElementById('co-ogle')?.value) || 0,
            ikindi: parseInt(document.getElementById('co-ikindi')?.value) || 0,
            aksam: parseInt(document.getElementById('co-aksam')?.value) || 0,
            yatsi: parseInt(document.getElementById('co-yatsi')?.value) || 0,
        };

        // Auto Boot (Android/TV) — her zaman settings JSON'a kaydet
        s.autoBoot = getCheck('s-auto-boot');
        if (window.AndroidBridge && typeof AndroidBridge.setAutoBoot === 'function') {
            AndroidBridge.setAutoBoot(s.autoBoot);
        }

        // Güç yönetimi
        s.gucMod = getVal('s-guc-mod');
        s.gucAcisSaati = document.getElementById('s-guc-acis').value;
        s.gucKapanisSaati = document.getElementById('s-guc-kapanis').value;
        s.gucAktifParlaklik = parseInt(document.getElementById('s-parlaklik-aktif').value);
        s.gucPasifParlaklik = parseInt(document.getElementById('s-parlaklik-pasif').value);

        // Offset tablosu
        readOffsetTable(s.gucPrayerOffsets);

        // ESP32
        s.esp32Aktif = getCheck('s-esp32-aktif');
        s.esp32Ip = document.getElementById('s-esp32-ip').value.trim();
        s.esp32Sicaklik = getCheck('s-esp32-sicaklik');

        const ok = SettingsManager.save(s);
        if (ok) {
            // Eğer telefon tarayıcısından (HTTP) açılmışsa ayarları TV'ye gönder
            if (location.protocol === 'http:') {
                fetch('/api/save', { method: 'POST', body: JSON.stringify(s) })
                    .then(() => {
                        if (isAutoSave) {
                            showAutoSaveBadge('✓ TV\'ye Kaydedildi');
                        } else if (statusEl) {
                            statusEl.textContent = '✓ TV\'ye Gönderildi';
                            statusEl.style.color = 'var(--accent)';
                            setTimeout(() => location.reload(), 1500);
                        }
                        isDirty = false;
                    })
                    .catch(err => {
                        if (isAutoSave) {
                            showAutoSaveBadge('✗ TV\'ye gönderim hatası', true);
                        } else if (statusEl) {
                            statusEl.textContent = '✗ Gönderim hatası';
                            statusEl.style.color = '#f87171';
                        }
                    });
                return;
            }

            // TV / Yerel ortam
            showAutoSaveBadge('✓ Kaydedildi');
            if (statusEl) {
                statusEl.textContent = '✓ Kaydedildi';
                statusEl.style.color = 'var(--accent)';
            }
            isDirty = false;

            if (!isAutoSave) {
                setTimeout(() => {
                    document.getElementById('save-bar')?.classList.remove('visible');
                    if (statusEl) statusEl.textContent = '';
                    if (konumDegisti) {
                        location.href = 'index.html';
                    }
                }, 1000);
            } else if (konumDegisti) {
                showAutoSaveBadge('✓ Vakitler Güncellendi');
            }
        } else {
            if (isAutoSave) {
                showAutoSaveBadge('✗ Kaydetme hatası', true);
            } else if (statusEl) {
                statusEl.textContent = '✗ Kaydetme hatası';
                statusEl.style.color = '#f87171';
            }
        }
    }

    document.getElementById('btn-save')?.addEventListener('click', () => {
        executeSave(false);
    });

    // ──────────────────────────────────────────────────────
    // YARDIMCI FONKSİYONLAR
    // ──────────────────────────────────────────────────────
    function setVal(id, value) {
        const el = document.getElementById(id);
        if (el) el.value = value;
    }

    function getVal(id) {
        return document.getElementById(id)?.value || '';
    }

    function setCheck(id, value) {
        const el = document.getElementById(id);
        if (el) el.checked = !!value;
    }

    function getCheck(id) {
        return document.getElementById(id)?.checked || false;
    }

    function initRange(id, value, suffix) {
        const slider = document.getElementById(id);
        const valEl = document.getElementById(id + '-val');
        if (!slider || !valEl) return;
        slider.value = value;
        valEl.textContent = value + suffix;
        slider.addEventListener('input', () => {
            valEl.textContent = slider.value + suffix;
            markDirty();
        });
    }

    function updateGucBlocks(mod) {
        const fixedBlock = document.getElementById('s-guc-fixed-block');
        const prayerBlock = document.getElementById('s-guc-prayer-block');
        fixedBlock.classList.toggle('hidden', mod !== 'fixed' && mod !== 'hybrid');
        prayerBlock.classList.toggle('hidden', mod !== 'prayer' && mod !== 'hybrid');
    }

    function updateEsp32Block(aktif) {
        document.getElementById('s-esp32-details')?.classList.toggle('hidden', !aktif);
    }

    // ──────────────────────────────────────────────────────
    // OFFSET TABLOSU — oluştur & oku
    // ──────────────────────────────────────────────────────
    function buildOffsetTable(offsets) {
        const tbody = document.getElementById('s-offset-tbody');
        if (!tbody) return;

        const vakitler = [
            { key: 'imsak', label: '🌙 İmsak' },
            { key: 'sabah', label: '🌅 Sabah' },
            { key: 'gunes', label: '☀️ Güneş' },
            { key: 'ogle', label: '🕐 Öğle' },
            { key: 'ikindi', label: '🌤️ İkindi' },
            { key: 'aksam', label: '🌆 Akşam' },
            { key: 'yatsi', label: '🌃 Yatsı' },
            { key: 'cuma', label: '🕌 Cuma' },
            { key: 'bayram', label: '☪️ Bayram' },
        ];

        tbody.innerHTML = '';
        vakitler.forEach(({ key, label }) => {
            const cfg = offsets[key] || { aktif: false, onceDk: 0, sonraDk: 0 };
            const tr = document.createElement('tr');
            tr.innerHTML = `
        <td class="vakit-name">${label}</td>
        <td><label class="toggle-switch" style="margin:0 auto;">
          <input type="checkbox" data-offset-key="${key}" data-offset-field="aktif" ${cfg.aktif ? 'checked' : ''}>
          <span class="toggle-slider"></span>
        </label></td>
        <td><input type="number" data-offset-key="${key}" data-offset-field="onceDk" value="${cfg.onceDk}" min="0" max="120"></td>
        <td><input type="number" data-offset-key="${key}" data-offset-field="sonraDk" value="${cfg.sonraDk}" min="0" max="120"></td>
      `;
            tbody.appendChild(tr);
        });
    }

    function readOffsetTable(offsets) {
        document.querySelectorAll('[data-offset-key]').forEach(el => {
            const key = el.dataset.offsetKey;
            const field = el.dataset.offsetField;
            if (!offsets[key]) offsets[key] = { aktif: false, onceDk: 0, sonraDk: 0 };
            if (field === 'aktif') {
                offsets[key].aktif = el.checked;
            } else {
                offsets[key][field] = parseInt(el.value) || 0;
            }
        });
    }

    // ──────────────────────────────────────────────────────
    // DUYURU LİSTESİ
    // ──────────────────────────────────────────────────────
    function renderDuyurular() {
        const listEl = document.getElementById('s-duyuru-list');
        if (!listEl) return;

        const duyurular = SettingsManager.load().duyurular || [];

        if (duyurular.length === 0) {
            listEl.innerHTML = `<div style="text-align:center;padding:12px;color:var(--text-muted);font-size:0.82rem;">Henüz duyuru eklenmedi.</div>`;
            return;
        }

        const GUN_ISIMLERI = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];
        const GORUNUM_MAP = { carousel: 'Slayt', 'tam-ekran': 'Tam Ekran', 'sadece-ticker': 'Kayan Yazı' };
        const TAM_EKRAN_MOD_MAP = { surekli: 'Sürekli', sirali: 'Sıralı' };
        const TEKRAR_MAP = { kalici: 'Kalıcı', gunluk: 'Günlük', haftalik: 'Haftalık', 'tek-sefer': 'Tek Sefer' };

        listEl.innerHTML = '';
        duyurular.forEach(d => {
            const item = document.createElement('div');
            item.className = 'duyuru-item';

            // Detay bilgileri
            let detaylar = [];
            const gorunumLabel = GORUNUM_MAP[d.gorunum] || 'Slayt';
            const tekrarLabel = TEKRAR_MAP[d.tekrar] || 'Kalıcı';
            detaylar.push(gorunumLabel);
            if ((d.gorunum || 'carousel') === 'tam-ekran') {
                detaylar.push(`Mod: ${TAM_EKRAN_MOD_MAP[d.tamEkranModu || 'surekli'] || 'Sürekli'}`);
            }
            detaylar.push(tekrarLabel);

            if (d.gunler && d.gunler.length > 0 && d.gunler.length < 7) {
                detaylar.push(d.gunler.map(g => GUN_ISIMLERI[g]).join(','));
            }
            if (d.sureSaniye && d.sureSaniye > 0 && d.gorunum !== 'sadece-ticker') {
                detaylar.push(`⏱️ ${d.sureSaniye}sn`);
            }
            if (d.zamanBaslangic || d.zamanBitis) {
                detaylar.push(`${d.zamanBaslangic || '...'}-${d.zamanBitis || '...'}`);
            }

            const dilBadges = [
                d.metin ? 'TR' : '',
                d.metinAr ? 'AR' : '',
                d.metinEn ? 'EN' : '',
            ].filter(Boolean).join(' ');

            item.innerHTML = `
        <div style="flex:1;min-width:0;">
          <div style="display:flex;align-items:center;gap:6px;margin-bottom:3px;">
            <span class="duyuru-tip ${d.tip}">${d.tip.toUpperCase()}</span>
            ${dilBadges ? `<span style="font-size:0.65rem;color:var(--text-muted);">${dilBadges}</span>` : ''}
          </div>
          <div class="duyuru-text">${d.metin}</div>
          <div style="font-size:0.65rem;color:var(--text-muted);margin-top:2px;">${detaylar.join(' · ')}</div>
        </div>
        <div style="display:flex;gap:4px;">
            <button class="btn-edit" data-duyuru-id="${d.id}" aria-label="Düzenle" style="background:transparent;border:none;cursor:pointer;opacity:0.7;">✏️</button>
            <button class="btn-delete" data-duyuru-id="${d.id}" aria-label="Sil">✕</button>
        </div>
      `;
            listEl.appendChild(item);
        });

        // Düzenle butonları -> Ayrı Modal Aç
        listEl.querySelectorAll('.btn-edit').forEach(btn => {
            btn.addEventListener('click', () => {
                const id = parseInt(btn.dataset.duyuruId);
                const d = duyurular.find(x => x.id === id);
                if (!d) return;
                openDuyuruModal(d);
            });
        });

        // Silme butonları
        listEl.querySelectorAll('.btn-delete').forEach(btn => {
            btn.addEventListener('click', () => {
                const id = parseInt(btn.dataset.duyuruId);
                SettingsManager.removeDuyuru(id);
                renderDuyurular();
            });
        });
    }

}

// DOMContentLoaded zamanlamasını güvenli şekilde ele al
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initSettingsPage);
} else {
    initSettingsPage();
}
