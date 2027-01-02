/* ============================================================================
 * ASIX WEDDING DIGITAL (ASX-WDD) v2.0 — app-core.js
 * Backend Adapter Data Layer (14 Endpoints), Cache <50ms, Onboarding 7 Elemen,
 * Owner Key Modal, Tema/Font/Auto-Kontras, Pure MP3 Audio, Anti-Bug defer Boot
 * ============================================================================ */

(function () {
  'use strict';

  const STORAGE_KEYS = {
    API_URL: 'asix_wdd_api_url',
    CACHE_PREFIX: 'asix_wdd_cache_v2_',
    SESSION: 'asix_wdd_session_token',
    USER: 'asix_wdd_admin_user',
    THEME_OVERRIDE: 'asix_wdd_theme_override',
    SIDEBAR_COLLAPSED: 'asix_wdd_sidebar_collapsed'
  };

  const THEME_PRESETS = {
    'royal-navy-gold': { primary: '#071A3D', deep: '#040E24', accent: '#D4AF37', light: '#F3D98B' },
    'emerald-gold':    { primary: '#063227', deep: '#031C16', accent: '#D4AF37', light: '#F2DE9B' },
    'maroon-velvet':   { primary: '#450A1C', deep: '#24040E', accent: '#E2B857', light: '#F7DF9E' },
    'sage-ivory':      { primary: '#2D4337', deep: '#1B2A22', accent: '#C59D43', light: '#EAD28F' },
    'champagne-rose':  { primary: '#2B1633', deep: '#170B1C', accent: '#E2A794', light: '#F7D2C6' }
  };

  const AppState = {
    apiUrl: '',
    sessionToken: '',
    adminUser: null,
    guestName: 'Tamu Undangan',
    pengaturan: {},
    rsvp: [],
    rsvpStats: { totalUcapan: 0, totalHadir: 0, totalRagu: 0, totalTidakHadir: 0, totalPaxHadir: 0, daftarHadir: [] },
    galeri: [],
    galeriAll: [],
    loveStory: [],
    rekening: [],
    rekeningAll: [],
    coverOpened: false,
    musicPlaying: false,
    activeMusicUrl: '',
    confirmResolver: null
  };

  /* ======================= UTILITIES ======================= */
  function escapeHtml(str) {
    return String(str === undefined || str === null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function normalizeApiUrl(input) {
    const raw = String(input || '').trim();
    if (!raw) return '';
    if (/^https:\/\/script\.google\.com\/macros\/s\/[^/\s]+\/exec/i.test(raw)) {
      return raw.split('?')[0];
    }
    const idMatch = raw.match(/(AKfycb[A-Za-z0-9_-]{10,})/);
    if (idMatch && idMatch[1]) {
      return `https://script.google.com/macros/s/${idMatch[1]}/exec`;
    }
    return raw;
  }

  function extractDeploymentId(url) {
    const m = String(url || '').match(/\/s\/([^/]+)\/exec/i);
    return m && m[1] ? m[1] : String(url || '').trim();
  }

  function formatWaUrl(phone, text) {
    let digits = String(phone || '085113148357').replace(/\D/g, '');
    if (!digits) digits = '6285113148357';
    if (digits.startsWith('0')) digits = '62' + digits.slice(1);
    else if (!digits.startsWith('62')) digits = '62' + digits;
    return text ? `https://wa.me/${digits}?text=${encodeURIComponent(text)}` : `https://wa.me/${digits}`;
  }

  function getShareBaseLink(guestName) {
    const origin = window.location.origin + window.location.pathname;
    const params = new URLSearchParams();
    const depId = extractDeploymentId(AppState.apiUrl);
    if (depId) params.set('api', depId);
    if (guestName && String(guestName).trim()) params.set('to', String(guestName).trim());
    return `${origin}?${params.toString()}`;
  }

  function getContrastTextColor(hex) {
    const clean = String(hex || '#D4AF37').replace('#', '');
    if (clean.length !== 6) return '#081326';
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    return lum > 0.58 ? '#081326' : '#FFFFFF';
  }

  function shadeHex(hex, factor) {
    const clean = String(hex || '#071A3D').replace('#', '');
    if (clean.length !== 6) return '#040E24';
    const r = Math.min(255, Math.max(0, Math.round(parseInt(clean.slice(0, 2), 16) * factor)));
    const g = Math.min(255, Math.max(0, Math.round(parseInt(clean.slice(2, 4), 16) * factor)));
    const b = Math.min(255, Math.max(0, Math.round(parseInt(clean.slice(4, 6), 16) * factor)));
    return '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('');
  }

  function showToast(msg, type = 'info') {
    const stack = document.getElementById('toastStack');
    if (!stack) return;
    const el = document.createElement('div');
    el.className = `toast-item ${type === 'error' ? 'is-error' : (type === 'success' ? 'is-success' : '')}`;
    el.textContent = String(msg || '');
    stack.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transition = 'opacity 0.25s ease';
      setTimeout(() => el.remove(), 260);
    }, 3400);
  }

  function askConfirm(title, message) {
    return new Promise((resolve) => {
      const modal = document.getElementById('modalConfirm');
      const titleEl = document.getElementById('confirmTitle');
      const msgEl = document.getElementById('confirmMessage');
      if (!modal || !titleEl || !msgEl) return resolve(false);
      titleEl.textContent = title || 'Konfirmasi';
      msgEl.textContent = message || 'Apakah Anda yakin ingin melanjutkan?';
      AppState.confirmResolver = resolve;
      modal.classList.remove('is-hidden');
    });
  }

  function closeModal(id) {
    const el = document.getElementById(id);
    if (el) el.classList.add('is-hidden');
  }

  function openModal(id) {
    const el = document.getElementById(id);
    if (el) el.classList.remove('is-hidden');
  }

  async function copyText(text, successMsg) {
    try {
      await navigator.clipboard.writeText(String(text || ''));
      showToast(successMsg || 'Berhasil disalin ke clipboard.', 'success');
    } catch (_) {
      const ta = document.createElement('textarea');
      ta.value = String(text || '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); showToast(successMsg || 'Berhasil disalin.', 'success'); }
      catch (__) { showToast('Gagal menyalin otomatis. Silakan salin manual.', 'error'); }
      ta.remove();
    }
  }

  /* ======================= BACKEND ADAPTER (14 ENDPOINTS) ======================= */
  const AsixAdapter = {
    getBaseUrl() {
      return AppState.apiUrl || normalizeApiUrl(localStorage.getItem(STORAGE_KEYS.API_URL));
    },

    async request(action, payload = {}, method = 'GET', overrideBaseUrl = '') {
      const base = overrideBaseUrl ? normalizeApiUrl(overrideBaseUrl) : this.getBaseUrl();
      if (!base) throw new Error('Koneksi backend belum diatur.');

      if (method === 'GET') {
        const params = new URLSearchParams({ action });
        Object.keys(payload || {}).forEach((k) => {
          if (payload[k] !== undefined && payload[k] !== null && payload[k] !== '') {
            params.set(k, String(payload[k]));
          }
        });
        const res = await fetch(`${base}?${params.toString()}`, { redirect: 'follow' });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      }

      const bodyObj = Object.assign({ action }, payload || {});
      const res = await fetch(base, {
        method: 'POST',
        redirect: 'follow',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(bodyObj)
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json();
    },

    ping(customUrlOrId) {
      return this.request('ping', {}, 'GET', customUrlOrId || '');
    },
    getPublicData(sessionToken) {
      return this.request('getPublicData', sessionToken ? { sessionToken } : {}, 'GET');
    },
    submitRsvp(payload) {
      return this.request('submitRsvp', payload, 'POST');
    },
    loginAdmin(username, password) {
      return this.request('loginAdmin', { username, password }, 'POST');
    },
    checkSession(token) {
      return this.request('checkSession', { sessionToken: token || AppState.sessionToken }, 'POST');
    },
    logoutAdmin(token) {
      return this.request('logoutAdmin', { sessionToken: token || AppState.sessionToken }, 'POST');
    },
    changePassword(oldPassword, newPassword) {
      return this.request('changePassword', { sessionToken: AppState.sessionToken, oldPassword, newPassword }, 'POST');
    },
    savePengaturan(settings) {
      return this.request('savePengaturan', { sessionToken: AppState.sessionToken, settings }, 'POST');
    },
    uploadImage(base64, mimeType, fileName, category) {
      return this.request('uploadImage', { sessionToken: AppState.sessionToken, base64, mimeType, fileName, category }, 'POST');
    },
    uploadAudio(base64, mimeType, fileName) {
      return this.request('uploadAudio', { sessionToken: AppState.sessionToken, base64, mimeType, fileName }, 'POST');
    },
    saveGaleri(payload) {
      return this.request('saveGaleri', Object.assign({ sessionToken: AppState.sessionToken }, payload), 'POST');
    },
    saveLoveStory(payload) {
      return this.request('saveLoveStory', Object.assign({ sessionToken: AppState.sessionToken }, payload), 'POST');
    },
    saveRekening(payload) {
      return this.request('saveRekening', Object.assign({ sessionToken: AppState.sessionToken }, payload), 'POST');
    },
    deleteRsvp(payload) {
      return this.request('deleteRsvp', Object.assign({ sessionToken: AppState.sessionToken }, payload), 'POST');
    },
    uploadAudioCloudinary(file, cloudName, uploadPreset, onProgress) {
      return new Promise((resolve, reject) => {
        const cleanCloud = String(cloudName || '').trim();
        const cleanPreset = String(uploadPreset || '').trim();
        if (!cleanCloud || !cleanPreset) {
          return reject(new Error('Isi Cloud Name & Unsigned Upload Preset Cloudinary terlebih dahulu.'));
        }
        const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(cleanCloud)}/auto/upload`;
        const fd = new FormData();
        fd.append('file', file);
        fd.append('upload_preset', cleanPreset);
        fd.append('folder', 'asix-wdd-audio');

        const xhr = new XMLHttpRequest();
        xhr.open('POST', endpoint, true);
        xhr.upload.onprogress = (ev) => {
          if (ev.lengthComputable && typeof onProgress === 'function') {
            onProgress(Math.round((ev.loaded / ev.total) * 100));
          }
        };
        xhr.onerror = () => reject(new Error('Koneksi ke Cloudinary gagal. Cek jaringan internet Anda.'));
        xhr.onload = () => {
          let data = {};
          try { data = JSON.parse(xhr.responseText || '{}'); } catch (_) {}
          if (xhr.status >= 200 && xhr.status < 300 && data.secure_url) {
            resolve({
              ok: true,
              url: data.secure_url,
              publicId: data.public_id || '',
              duration: data.duration || 0,
              bytes: data.bytes || file.size
            });
          } else {
            const errMsg = (data.error && data.error.message) || `Upload Cloudinary gagal (HTTP ${xhr.status}).`;
            reject(new Error(errMsg));
          }
        };
        xhr.send(fd);
      });
    }
  };

  /* ======================= THEME, FONTS, RUNNING TEXT & HERO ANIM ======================= */
  function applyThemeTokens(settings) {
    const s = settings || {};
    const preset = THEME_PRESETS[s.theme_preset] || THEME_PRESETS['royal-navy-gold'];
    const primary = /^#[0-9a-f]{6}$/i.test(s.primary_color || '') ? s.primary_color : preset.primary;
    const accent = /^#[0-9a-f]{6}$/i.test(s.accent_color || '') ? s.accent_color : preset.accent;

    const savedMode = localStorage.getItem(STORAGE_KEYS.THEME_OVERRIDE);
    const mode = savedMode || (s.theme === 'light' ? 'light' : 'dark');

    const root = document.documentElement;
    root.dataset.theme = mode;
    root.style.setProperty('--primary-color', primary);
    root.style.setProperty('--primary-deep', shadeHex(primary, 0.56));
    root.style.setProperty('--accent-color', accent);
    root.style.setProperty('--accent-light', preset.light || accent);
    root.style.setProperty('--accent-contrast', getContrastTextColor(accent));

    const fontChoice = s.font_kaligrafi || 'Great Vibes';
    ensureGoogleFontLoaded(fontChoice);
    const fontStack = (fontChoice === 'Cormorant Garamond' || fontChoice === 'Playfair Display')
      ? `'${fontChoice}', Georgia, serif`
      : `'${fontChoice}', cursive`;
    root.style.setProperty('--font-script', fontStack);

    const metaTheme = document.getElementById('metaThemeColor');
    if (metaTheme) metaTheme.setAttribute('content', mode === 'light' ? '#F7F4EC' : primary);

    if (s.logo_url) {
      const fav = document.getElementById('appFavicon');
      const apple = document.getElementById('appAppleIcon');
      if (fav) fav.href = s.logo_url;
      if (apple) apple.href = s.logo_url;
    }

    const titleEl = document.getElementById('appPageTitle');
    if (titleEl) {
      const couple = [s.wanita_panggilan, s.pria_panggilan].filter(Boolean).join(' & ');
      titleEl.textContent = couple ? `${couple} — ${s.nama_app || 'Asix Wedding Digital'}` : (s.nama_app || 'Asix Wedding Digital');
    }
  }

  function toggleLightDark() {
    const next = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
    localStorage.setItem(STORAGE_KEYS.THEME_OVERRIDE, next);
    applyThemeTokens(AppState.pengaturan);
  }

  function renderRunningText(text) {
    const bar = document.getElementById('runningTextBar');
    const track = document.getElementById('runningTextTrack');
    if (!bar || !track) return;
    const clean = String(text || '').trim();
    if (!clean) {
      bar.classList.add('is-hidden');
      track.innerHTML = '';
      document.documentElement.style.setProperty('--marquee-h', '0px');
      return;
    }
    bar.classList.remove('is-hidden');
    const safe = escapeHtml(clean);
    track.innerHTML =
      `<span class="asix-marquee-item">${safe} &nbsp;&#8226;&nbsp; ${safe}</span>` +
      `<span class="asix-marquee-item" aria-hidden="true">${safe} &nbsp;&#8226;&nbsp; ${safe}</span>`;
    requestAnimationFrame(() => {
      document.documentElement.style.setProperty('--marquee-h', `${bar.offsetHeight || 34}px`);
    });
  }

  function applyHeroAnimation(el, text, mode) {
    if (!el) return;
    const valid = ['fade-slide', 'wave-loop', 'zoom-pulse', 'spectrum-flow', 'none'];
    const anim = valid.includes(mode) ? mode : 'fade-slide';
    el.dataset.anim = anim;
    const str = String(text || '');
    if (anim === 'wave-loop') {
      el.innerHTML = Array.from(str).map((ch, i) =>
        ch === ' ' ? ' ' : `<span class="hero-char" style="--char-i:${i}">${escapeHtml(ch)}</span>`
      ).join('');
    } else {
      el.textContent = str;
    }
  }

  const OPTIONAL_FONT_URLS = {
    'Alex Brush': 'https://fonts.googleapis.com/css2?family=Alex+Brush&display=swap',
    'Dancing Script': 'https://fonts.googleapis.com/css2?family=Dancing+Script:wght@600;700&display=swap',
    'Playfair Display': 'https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,600;0,700;1,500&display=swap'
  };

  function ensureGoogleFontLoaded(fontName) {
    const href = OPTIONAL_FONT_URLS[fontName];
    if (!href) return;
    const id = 'asix-font-' + fontName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    if (document.getElementById(id)) return;
    const link = document.createElement('link');
    link.id = id;
    link.rel = 'stylesheet';
    link.href = href;
    document.head.appendChild(link);
  }

  function isBlockedDriveAudioUrl(url) {
    const u = String(url || '').trim().toLowerCase();
    if (!u) return false;
    return (
      u.includes('docs.google.com/uc') ||
      u.includes('drive.google.com/uc') ||
      u.includes('drive.google.com/file/d/')
    );
  }

  /* ======================= PURE MP3 AUDIO CONTROLLER (ZERO SYNTH) ======================= */
  function syncAudioConfig(settings) {
    const audio = document.getElementById('bgMusicPlayer');
    const btnDesk = document.getElementById('btnMusicDesktop');
    const btnMob = document.getElementById('btnMusicMobile');
    if (!audio) return;

    const isOn = String(settings.musik_aktif || 'true').toLowerCase() !== 'false';
    const mp3Url = String(settings.musik_url || '').trim();

    if (!isOn || !mp3Url || isBlockedDriveAudioUrl(mp3Url)) {
      audio.pause();
      audio.removeAttribute('src');
      AppState.activeMusicUrl = '';
      AppState.musicPlaying = false;
      if (btnDesk) btnDesk.classList.add('is-hidden');
      if (btnMob) btnMob.classList.add('is-hidden');
      updateMusicButtons();
      return;
    }

    if (AppState.activeMusicUrl !== mp3Url) {
      AppState.activeMusicUrl = mp3Url;
      audio.src = mp3Url;
      audio.load();
    }
    if (btnDesk) btnDesk.classList.remove('is-hidden');
    if (btnMob) btnMob.classList.remove('is-hidden');
    updateMusicButtons();
  }

  function updateMusicButtons() {
    ['btnMusicDesktop', 'btnMusicMobile'].forEach((id) => {
      const btn = document.getElementById(id);
      if (!btn) return;
      btn.classList.toggle('is-playing', AppState.musicPlaying);
      btn.setAttribute('aria-pressed', AppState.musicPlaying ? 'true' : 'false');
    });
  }

  function playRealMp3() {
    const audio = document.getElementById('bgMusicPlayer');
    if (!audio || !AppState.activeMusicUrl) return;
    const promise = audio.play();
    if (promise && typeof promise.then === 'function') {
      promise.then(() => {
        AppState.musicPlaying = true;
        updateMusicButtons();
      }).catch(() => {
        AppState.musicPlaying = false;
        updateMusicButtons();
      });
    }
  }

  function toggleRealMp3() {
    const audio = document.getElementById('bgMusicPlayer');
    if (!audio || !AppState.activeMusicUrl) return;
    if (audio.paused) {
      playRealMp3();
    } else {
      audio.pause();
      AppState.musicPlaying = false;
      updateMusicButtons();
    }
  }

  /* ======================= CANVAS IMAGE COMPRESSOR ======================= */
  function compressImageFile(file, maxDim = 1200, quality = 0.84) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('File bukan gambar valid.'));
        img.onload = () => {
          let { width, height } = img;
          if (width > maxDim || height > maxDim) {
            const ratio = Math.min(maxDim / width, maxDim / height);
            width = Math.round(width * ratio);
            height = Math.round(height * ratio);
          }
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, width, height);
          const isPng = file.type === 'image/png';
          const outMime = isPng ? 'image/png' : 'image/jpeg';
          const dataUrl = canvas.toDataURL(outMime, isPng ? undefined : quality);
          resolve({ base64: dataUrl, mimeType: outMime, fileName: file.name });
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  /* ======================= QR CODE CARD PNG GENERATOR ======================= */
  function renderQrInvitationCard() {
    const canvas = document.getElementById('publicQrCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    const s = AppState.pengaturan || {};
    const couple = [s.wanita_panggilan || 'Cinta', s.pria_panggilan || 'Rangga'].join(' & ');
    const shareUrl = getShareBaseLink('');

    const drawCardFrame = (qrImg) => {
      ctx.fillStyle = '#040E24';
      ctx.fillRect(0, 0, w, h);

      ctx.strokeStyle = '#D4AF37';
      ctx.lineWidth = 3;
      ctx.strokeRect(12, 12, w - 24, h - 24);
      ctx.strokeStyle = 'rgba(243,217,139,0.38)';
      ctx.lineWidth = 1;
      ctx.strokeRect(18, 18, w - 36, h - 36);

      ctx.fillStyle = '#F3D98B';
      ctx.font = 'bold 20px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(couple, w / 2, 54);

      ctx.fillStyle = '#C9D6EC';
      ctx.font = '12px sans-serif';
      ctx.fillText(s.tanggal_tampil || 'Undangan Pernikahan Digital', w / 2, 76);

      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(60, 96, 200, 200);
      if (qrImg) {
        ctx.drawImage(qrImg, 68, 104, 184, 184);
      } else {
        ctx.fillStyle = '#071A3D';
        ctx.font = 'bold 13px sans-serif';
        ctx.fillText('SCAN / BUKA LINK', w / 2, 198);
      }

      ctx.fillStyle = '#F3D98B';
      ctx.font = 'bold 12px sans-serif';
      ctx.fillText('Scan untuk Buka Undangan', w / 2, 326);

      ctx.fillStyle = '#9FB1CF';
      ctx.font = '11px sans-serif';
      ctx.fillText('Powered by Asix Studio', w / 2, 356);
    };

    drawCardFrame(null);
    const qrImg = new Image();
    qrImg.crossOrigin = 'anonymous';
    qrImg.onload = () => drawCardFrame(qrImg);
    qrImg.src = `https://api.qrserver.com/v1/create-qr-code/?size=220x220&margin=4&data=${encodeURIComponent(shareUrl)}`;
  }

  /* ======================= DATA HYDRATION (<50ms STALE-WHILE-REVALIDATE) ======================= */
  function hydrateFromPayload(data) {
    if (!data) return;
    AppState.pengaturan = data.pengaturan || {};
    AppState.rsvp = Array.isArray(data.rsvp) ? data.rsvp : [];
    AppState.rsvpStats = data.rsvpStats || AppState.rsvpStats;
    AppState.galeri = Array.isArray(data.galeri) ? data.galeri : [];
    AppState.loveStory = Array.isArray(data.loveStory) ? data.loveStory : [];
    AppState.rekening = Array.isArray(data.rekening) ? data.rekening : [];
    if (data.adminData) {
      AppState.galeriAll = Array.isArray(data.adminData.galeriAll) ? data.adminData.galeriAll : AppState.galeri;
      AppState.rekeningAll = Array.isArray(data.adminData.rekeningAll) ? data.adminData.rekeningAll : AppState.rekening;
    }

    applyThemeTokens(AppState.pengaturan);
    renderRunningText(AppState.pengaturan.pengumuman || '');
    syncAudioConfig(AppState.pengaturan);
    window.dispatchEvent(new CustomEvent('asix:sparkles-changed', {
      detail: { enabled: String(AppState.pengaturan.cover_sparkle || 'true').toLowerCase() !== 'false' }
    }));

    if (typeof window.renderPublicView === 'function') window.renderPublicView();
    if (typeof window.renderAdminDashboard === 'function' && document.body.classList.contains('is-admin-view')) {
      window.renderAdminDashboard();
    }
  }

  async function loadAppData(forceSilent = false) {
    const cacheKey = STORAGE_KEYS.CACHE_PREFIX + extractDeploymentId(AppState.apiUrl);
    const cachedRaw = localStorage.getItem(cacheKey);
    if (cachedRaw) {
      try {
        const cachedObj = JSON.parse(cachedRaw);
        hydrateFromPayload(cachedObj);
      } catch (_) {}
    }

    try {
      const res = await AsixAdapter.getPublicData(AppState.sessionToken);
      if (res && res.ok && res.data) {
        try { localStorage.setItem(cacheKey, JSON.stringify(res.data)); } catch (_) {}
        hydrateFromPayload(res.data);
      } else if (!forceSilent && res && res.error) {
        showToast(res.error, 'error');
      }
    } catch (err) {
      if (!cachedRaw && !forceSilent) {
        showToast('Gagal memuat data server. Periksa koneksi internet Anda.', 'error');
      }
    }
  }

  /* ======================= ONBOARDING & OWNER KEY ======================= */
  function showOnboarding() {
    document.body.classList.remove('is-admin-view', 'is-locked-scroll');
    document.getElementById('onboardingScreen')?.classList.remove('is-hidden');
    document.getElementById('coverOverlay')?.classList.add('is-hidden');
    document.getElementById('publicShell')?.classList.add('is-hidden');
    document.getElementById('adminShell')?.classList.add('is-hidden');
    document.getElementById('floatingWaBtn')?.classList.add('is-hidden');
  }

  function showGuestExperience(skipCover = false) {
    document.body.classList.remove('is-admin-view');
    document.getElementById('onboardingScreen')?.classList.add('is-hidden');
    document.getElementById('adminShell')?.classList.add('is-hidden');
    document.getElementById('publicShell')?.classList.remove('is-hidden');
    document.getElementById('floatingWaBtn')?.classList.remove('is-hidden');

    const cover = document.getElementById('coverOverlay');
    if (skipCover || AppState.coverOpened) {
      cover?.classList.add('is-hidden');
      document.body.classList.remove('is-locked-scroll');
      AppState.coverOpened = true;
      window.__asixCoverOpened = true;
      window.dispatchEvent(new CustomEvent('asix:cover-opened'));
    } else {
      cover?.classList.remove('is-hidden', 'is-closing');
      document.body.classList.add('is-locked-scroll');
    }
  }

  function bindCoreEvents() {
    // Onboarding connect form
    const onbForm = document.getElementById('onboardingForm');
    if (onbForm) {
      onbForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const inputEl = document.getElementById('onbApiInput');
        const btnEl = document.getElementById('onbSubmitBtn');
        const msgEl = document.getElementById('onbStatusMsg');
        const url = normalizeApiUrl(inputEl?.value || '');
        if (!url) {
          if (msgEl) { msgEl.textContent = 'Tempelkan link /exec atau ID Deployment terlebih dahulu.'; msgEl.classList.add('is-error'); }
          return;
        }
        if (btnEl) btnEl.disabled = true;
        if (msgEl) { msgEl.textContent = 'Menghubungkan ke server undangan...'; msgEl.classList.remove('is-error'); }

        try {
          const pingRes = await AsixAdapter.ping(url);
          if (!pingRes || !pingRes.ok) throw new Error(pingRes?.error || 'Server tidak merespons valid.');
          AppState.apiUrl = url;
          localStorage.setItem(STORAGE_KEYS.API_URL, url);
          if (msgEl) msgEl.textContent = 'Terhubung! Membuka undangan...';
          showGuestExperience(false);
          await loadAppData();
        } catch (err) {
          if (msgEl) { msgEl.textContent = 'Koneksi gagal: ' + (err.message || 'Periksa kembali kode / link.'); msgEl.classList.add('is-error'); }
        } finally {
          if (btnEl) btnEl.disabled = false;
        }
      });
    }

    // Owner Key Modal (only in Admin Header)
    document.getElementById('btnOwnerKeyModal')?.addEventListener('click', () => {
      const inp = document.getElementById('ownerApiInput');
      if (inp) inp.value = AppState.apiUrl || '';
      openModal('modalOwnerKey');
    });

    document.getElementById('formOwnerKey')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const inp = document.getElementById('ownerApiInput');
      const btn = document.getElementById('btnSaveOwnerApi');
      const nextUrl = normalizeApiUrl(inp?.value || '');
      if (!nextUrl) return showToast('URL / ID Deployment tidak valid.', 'error');
      if (btn) btn.disabled = true;
      try {
        const res = await AsixAdapter.ping(nextUrl);
        if (!res || !res.ok) throw new Error(res?.error || 'Ping gagal.');
        AppState.apiUrl = nextUrl;
        localStorage.setItem(STORAGE_KEYS.API_URL, nextUrl);
        localStorage.removeItem(STORAGE_KEYS.SESSION);
        AppState.sessionToken = '';
        closeModal('modalOwnerKey');
        showToast('Koneksi backend berhasil diperbarui. Memuat ulang...', 'success');
        setTimeout(() => window.location.reload(), 650);
      } catch (err) {
        showToast('Gagal terhubung: ' + (err.message || 'Cek URL'), 'error');
      } finally {
        if (btn) btn.disabled = false;
      }
    });

    document.getElementById('btnResetOnboarding')?.addEventListener('click', async () => {
      const ok = await askConfirm('Reset Koneksi Backend?', 'Aplikasi akan kembali ke halaman Onboarding awal di perangkat ini.');
      if (!ok) return;
      localStorage.removeItem(STORAGE_KEYS.API_URL);
      localStorage.removeItem(STORAGE_KEYS.SESSION);
      AppState.apiUrl = '';
      AppState.sessionToken = '';
      closeModal('modalOwnerKey');
      showOnboarding();
      showToast('Koneksi berhasil direset ke Onboarding.');
    });

    // Global Modal Close & Password Eye Toggles
    document.addEventListener('click', (e) => {
      const closeBtn = e.target.closest('[data-close-modal]');
      if (closeBtn) closeModal(closeBtn.getAttribute('data-close-modal'));

      const eyeBtn = e.target.closest('[data-toggle-pass]');
      if (eyeBtn) {
        const targetId = eyeBtn.getAttribute('data-toggle-pass');
        const input = document.getElementById(targetId);
        if (input) input.type = input.type === 'password' ? 'text' : 'password';
      }
    });

    // Confirm Modal buttons
    document.getElementById('btnConfirmCancel')?.addEventListener('click', () => {
      closeModal('modalConfirm');
      if (AppState.confirmResolver) { AppState.confirmResolver(false); AppState.confirmResolver = null; }
    });
    document.getElementById('btnConfirmOk')?.addEventListener('click', () => {
      closeModal('modalConfirm');
      if (AppState.confirmResolver) { AppState.confirmResolver(true); AppState.confirmResolver = null; }
    });

    // Theme & Music Buttons
    document.getElementById('btnThemeDesktop')?.addEventListener('click', toggleLightDark);
    document.getElementById('btnThemeMobile')?.addEventListener('click', toggleLightDark);
    document.getElementById('btnMusicDesktop')?.addEventListener('click', toggleRealMp3);
    document.getElementById('btnMusicMobile')?.addEventListener('click', toggleRealMp3);
  }

  function registerServiceWorker() {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }
  }

  async function initCore() {
    bindCoreEvents();
    registerServiceWorker();

    const params = new URLSearchParams(window.location.search);
    const paramApi = params.get('api');
    const paramTo = params.get('to');
    const paramAdmin = params.get('admin');

    if (paramTo && paramTo.trim()) {
      AppState.guestName = paramTo.trim();
    }
    if (paramApi && paramApi.trim()) {
      const normalized = normalizeApiUrl(paramApi);
      AppState.apiUrl = normalized;
      localStorage.setItem(STORAGE_KEYS.API_URL, normalized);
    } else {
      AppState.apiUrl = normalizeApiUrl(localStorage.getItem(STORAGE_KEYS.API_URL));
    }

    AppState.sessionToken = localStorage.getItem(STORAGE_KEYS.SESSION) || '';
    try { AppState.adminUser = JSON.parse(localStorage.getItem(STORAGE_KEYS.USER) || 'null'); } catch (_) {}

    if (!AppState.apiUrl) {
      showOnboarding();
      return;
    }

    if (paramAdmin === '1') {
      showGuestExperience(true);
      await loadAppData(true);
      if (typeof window.openAdminEntryFlow === 'function') window.openAdminEntryFlow();
      return;
    }

    showGuestExperience(false);
    await loadAppData();
  }

  // Expose Core API cleanly for app-public.js, app-admin.js, app-admin-tools.js
  window.AsixCore = {
    STORAGE_KEYS,
    THEME_PRESETS,
    AppState,
    AsixAdapter,
    escapeHtml,
    normalizeApiUrl,
    extractDeploymentId,
    formatWaUrl,
    getShareBaseLink,
    showToast,
    askConfirm,
    openModal,
    closeModal,
    copyText,
    applyThemeTokens,
    renderRunningText,
    applyHeroAnimation,
    ensureGoogleFontLoaded,
    isBlockedDriveAudioUrl,
    syncAudioConfig,
    playRealMp3,
    toggleRealMp3,
    compressImageFile,
    renderQrInvitationCard,
    hydrateFromPayload,
    loadAppData,
    showOnboarding,
    showGuestExperience
  };

  /* ======================= ANTI-BUG BOOTSTRAP <script defer> ======================= */
  function bootAsixApp() {
    if (window.__asixBooted) return;
    window.__asixBooted = true;
    initCore();
    if (typeof window.initPublic === 'function') window.initPublic();
    if (typeof window.initAdmin === 'function') window.initAdmin();
    if (typeof window.initAdminTools === 'function') window.initAdminTools();
  }

  // WAJIB: Jangan pakai readyState === 'loading' agar tidak balapan dengan <script defer>
  if (document.readyState === 'complete') {
    bootAsixApp();
  } else {
    window.addEventListener('DOMContentLoaded', bootAsixApp, { once: true });
  }
})();
