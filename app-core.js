/**
 * ============================================================================
 * ASIX WEDDING DIGITAL (Kode Aplikasi: ASX-WDD)
 * File: app-core.js (State Global, API Client, Onboarding 7 Elemen, Tema,
 *       Running Text, 5 Animasi Hero, Google Maps 4 Lapis, Musik & Kartu QR)
 * ============================================================================
 */

(function () {
  'use strict';

  const KEY_API = 'asix_wdd_api_url';
  const KEY_SIDEBAR = 'asix_wdd_sidebar_collapsed';
  const KEY_THEME_PREF = 'asix_wdd_theme_mode_';
  const KEY_SESSION = 'asix_wdd_session_';
  const KEY_CACHE = 'asix_wdd_cache_';
  const DEFAULT_WA_SUPPORT = '0851-1314-8357';

  const WDD = {
    state: {
      apiUrl: '',
      deploymentId: '',
      guestName: 'Tamu Undangan',
      hasUrlApiParam: false,
      sessionToken: '',
      adminUser: null,
      currentView: 'beranda',
      coverOpened: false,
      data: {
        pengaturan: {},
        rsvp: [],
        rsvpStats: { totalUcapan: 0, totalHadir: 0, totalRagu: 0, totalTidakHadir: 0, totalPaxHadir: 0, daftarHadir: [] },
        galeri: [],
        loveStory: [],
        rekening: [],
        adminData: null
      }
    },

    /* ==================== 1. DOM & UTILITAS DASAR ==================== */
    $(id) { return document.getElementById(id); },

    escapeHtml(str) {
      return String(str === undefined || str === null ? '' : str)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    },

    formatWaNumber(raw) {
      const digits = String(raw || '').replace(/\D/g, '');
      if (!digits) return '6285113148357';
      if (digits.startsWith('0')) return '62' + digits.slice(1);
      if (digits.startsWith('8')) return '62' + digits;
      return digits;
    },

    buildBaseInvitationUrl(guestName) {
      const base = window.location.origin + window.location.pathname;
      const params = new URLSearchParams();
      if (WDD.state.deploymentId) params.set('api', WDD.state.deploymentId);
      if (guestName && guestName.trim()) params.set('to', guestName.trim());
      const qs = params.toString();
      return qs ? `${base}?${qs}` : base;
    },

    toast(message, type = 'info') {
      const box = WDD.$('toastContainer');
      if (!box) return;
      const el = document.createElement('div');
      el.className = `toast-item ${type}`;
      el.textContent = message;
      box.appendChild(el);
      setTimeout(() => {
        el.style.opacity = '0';
        el.style.transition = 'opacity 0.25s ease';
        setTimeout(() => el.remove(), 260);
      }, 3400);
    },

    confirmDialog(title, message) {
      return new Promise((resolve) => {
        const modal = WDD.$('modalConfirm');
        const btnOk = WDD.$('btnConfirmOk');
        const btnCancel = WDD.$('btnConfirmCancel');
        if (!modal || !btnOk || !btnCancel) return resolve(false);

        WDD.$('confirmTitle').textContent = title || 'Konfirmasi';
        WDD.$('confirmMessage').textContent = message || 'Apakah Anda yakin ingin melanjutkan?';
        modal.classList.remove('hidden');

        const done = (val) => {
          modal.classList.add('hidden');
          btnOk.removeEventListener('click', onOk);
          btnCancel.removeEventListener('click', onCancel);
          resolve(val);
        };
        const onOk = () => done(true);
        const onCancel = () => done(false);
        btnOk.addEventListener('click', onOk);
        btnCancel.addEventListener('click', onCancel);
      });
    },

    async copyText(text, label = 'Teks') {
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(text);
        } else {
          const ta = document.createElement('textarea');
          ta.value = text;
          ta.style.cssText = 'position:fixed;opacity:0';
          document.body.appendChild(ta);
          ta.select();
          document.execCommand('copy');
          ta.remove();
        }
        WDD.toast(`${label} berhasil disalin!`, 'success');
      } catch (e) {
        WDD.toast(`Gagal menyalin ${label}.`, 'error');
      }
    },

    setBtnLoading(btn, isLoading, loadingText = 'Memproses...') {
      if (!btn) return;
      if (isLoading) {
        if (!btn.dataset.origText) btn.dataset.origText = btn.innerHTML;
        btn.disabled = true;
        btn.textContent = loadingText;
      } else {
        btn.disabled = false;
        if (btn.dataset.origText) {
          btn.innerHTML = btn.dataset.origText;
          delete btn.dataset.origText;
        }
      }
    },

    /* ==================== 2. API DUAL-MODE & SESSION ==================== */
    normalizeApiInput(rawInput) {
      const cleaned = String(rawInput || '').trim();
      if (!cleaned) return null;
      const m = cleaned.match(/https?:\/\/script\.google\.com\/macros\/s\/([a-zA-Z0-9_-]{10,})\/exec/i);
      if (m) return { deploymentId: m[1], apiUrl: `https://script.google.com/macros/s/${m[1]}/exec` };

      const idOnly = cleaned.replace(/^\/+|\/+$/g, '');
      if (/^[a-zA-Z0-9_-]{20,}$/.test(idOnly) && !idOnly.includes('http')) {
        return { deploymentId: idOnly, apiUrl: `https://script.google.com/macros/s/${idOnly}/exec` };
      }
      return null;
    },

    async apiGet(action, params = {}, overrideUrl = '') {
      const base = overrideUrl || WDD.state.apiUrl;
      if (!base) throw new Error('Backend belum terhubung.');
      const url = new URL(base);
      url.searchParams.set('action', action);
      Object.keys(params).forEach((k) => {
        if (params[k] !== undefined && params[k] !== null && params[k] !== '') url.searchParams.set(k, params[k]);
      });
      url.searchParams.set('_ts', String(Date.now()));

      const res = await fetch(url.toString(), { method: 'GET', redirect: 'follow' });
      const text = await res.text();
      try { return JSON.parse(text); }
      catch (e) { throw new Error('Respon server bukan JSON valid. Pastikan Deployment Web App aksesnya "Anyone".'); }
    },

    async apiPost(action, payload = {}) {
      if (!WDD.state.apiUrl) throw new Error('Backend belum terhubung.');
      const body = Object.assign({}, payload, { action });
      if (WDD.state.sessionToken && !body.sessionToken) body.sessionToken = WDD.state.sessionToken;

      const res = await fetch(WDD.state.apiUrl, {
        method: 'POST',
        redirect: 'follow',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(body)
      });
      const text = await res.text();
      let json;
      try { json = JSON.parse(text); } catch (e) { throw new Error('Respon server POST tidak valid.'); }

      if (json && json.unauthorized) {
        WDD.clearSession();
        if (WDD.state.currentView === 'admin') WDD.switchView('info');
        WDD.toast(json.error || 'Sesi admin berakhir. Silakan login kembali.', 'error');
      }
      return json;
    },

    saveApiConnection(norm) {
      WDD.state.apiUrl = norm.apiUrl;
      WDD.state.deploymentId = norm.deploymentId;
      localStorage.setItem(KEY_API, norm.apiUrl);
    },

    saveSession(token, user) {
      WDD.state.sessionToken = token || '';
      WDD.state.adminUser = user || null;
      if (WDD.state.deploymentId) {
        const k = KEY_SESSION + WDD.state.deploymentId;
        if (token) localStorage.setItem(k, token); else localStorage.removeItem(k);
      }
      WDD.updateAdminAuthUI();
    },

    clearSession() { WDD.saveSession('', null); },

    updateAdminAuthUI() {
      const loggedIn = Boolean(WDD.state.sessionToken);
      const btnHeader = WDD.$('btnHeaderAdmin');
      const btnInfo = WDD.$('btnInfoAdminAccess');
      const badge = WDD.$('adminUserBadge');
      if (btnHeader) btnHeader.classList.toggle('hidden', !loggedIn);
      if (btnInfo) btnInfo.textContent = loggedIn ? 'Panel Admin' : 'Login Admin';
      if (badge && WDD.state.adminUser) {
        badge.textContent = `Login aktif sebagai ${WDD.state.adminUser.username} (${WDD.state.adminUser.role || 'owner'})`;
      }
    },

    /* ==================== 3. TEMA, AUTO-KONTRAS, RUNNING TEXT & HERO ==================== */
    hexToRgb(hex) {
      const clean = String(hex || '').replace('#', '').trim();
      const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
      if (!/^[0-9a-fA-F]{6}$/.test(full)) return { r: 7, g: 26, b: 61 };
      return { r: parseInt(full.slice(0, 2), 16), g: parseInt(full.slice(2, 4), 16), b: parseInt(full.slice(4, 6), 16) };
    },

    getContrastColor(hex) {
      const { r, g, b } = WDD.hexToRgb(hex);
      return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.58 ? '#071A3D' : '#FFFFFF';
    },

    shadeHex(hex, percent) {
      const { r, g, b } = WDD.hexToRgb(hex);
      const f = (100 + percent) / 100;
      const toH = (v) => ('0' + Math.max(0, Math.min(255, Math.round(v * f))).toString(16)).slice(-2);
      return `#${toH(r)}${toH(g)}${toH(b)}`;
    },

    lightenHex(hex, mix = 0.35) {
      const { r, g, b } = WDD.hexToRgb(hex);
      const toH = (v) => ('0' + Math.round(v + (255 - v) * mix).toString(16)).slice(-2);
      return `#${toH(r)}${toH(g)}${toH(b)}`;
    },

    applyTheme(settings = {}, modeOverride = '') {
      const root = document.documentElement;
      const storedMode = WDD.state.deploymentId ? localStorage.getItem(KEY_THEME_PREF + WDD.state.deploymentId) : '';
      const mode = modeOverride || storedMode || (settings.theme === 'light' ? 'light' : 'dark');
      const primary = settings.primary_color || '#071A3D';
      const accent = settings.accent_color || '#D4AF37';
      const fontName = settings.font_kaligrafi || 'Great Vibes';

      root.setAttribute('data-theme', mode);
      root.style.setProperty('--primary', primary);
      root.style.setProperty('--accent', accent);
      root.style.setProperty('--accent-soft', WDD.lightenHex(accent, 0.32));
      root.style.setProperty('--accent-contrast', WDD.getContrastColor(accent));
      root.style.setProperty('--primary-contrast', WDD.getContrastColor(primary));

      const pRgb = WDD.hexToRgb(primary);
      const aRgb = WDD.hexToRgb(accent);
      root.style.setProperty('--border', `rgba(${aRgb.r}, ${aRgb.g}, ${aRgb.b}, 0.30)`);
      root.style.setProperty('--border-strong', `rgba(${aRgb.r}, ${aRgb.g}, ${aRgb.b}, 0.56)`);

      if (mode === 'dark') {
        root.style.setProperty('--primary-deep', WDD.shadeHex(primary, -42));
        root.style.setProperty('--surface', WDD.shadeHex(primary, 16));
        root.style.setProperty('--surface-elevated', WDD.shadeHex(primary, 32));
        root.style.setProperty('--surface-glass', `rgba(${pRgb.r}, ${pRgb.g}, ${pRgb.b}, 0.82)`);
        root.style.setProperty('--cta-bg', accent);
        root.style.setProperty('--cta-text', WDD.getContrastColor(accent));
      } else {
        root.style.setProperty('--primary-deep', '#F7F2E8');
        root.style.setProperty('--surface', '#F3ECDD');
        root.style.setProperty('--surface-elevated', '#EDE5D5');
        root.style.setProperty('--surface-glass', 'rgba(247, 242, 232, 0.90)');
        root.style.setProperty('--cta-bg', primary);
        root.style.setProperty('--cta-text', WDD.getContrastColor(primary));
      }

      const fontStack = fontName === 'Cormorant Garamond' ? "'Cormorant Garamond', Georgia, serif" : `'${fontName}', cursive`;
      root.style.setProperty('--font-calligraphy', fontStack);
      const isItalic = fontName === 'Cormorant Garamond';
      ['coverGroomName', 'coverBrideName', 'heroCoupleTitle', 'coverMonogram', 'priaPanggilan', 'wanitaPanggilan'].forEach((id) => {
        const el = WDD.$(id);
        if (el) el.style.fontStyle = isItalic ? 'italic' : 'normal';
      });

      const sun = WDD.$('iconThemeSun');
      const moon = WDD.$('iconThemeMoon');
      if (sun && moon) {
        sun.classList.toggle('hidden', mode !== 'dark');
        moon.classList.toggle('hidden', mode === 'dark');
      }

      const metaTheme = WDD.$('metaThemeColor');
      if (metaTheme) metaTheme.setAttribute('content', mode === 'dark' ? primary : '#F6F3EC');

      const iconHref = settings.logo_url || '/icon-192.png';
      if (WDD.$('appFavicon')) WDD.$('appFavicon').href = iconHref;
      if (WDD.$('appAppleIcon')) WDD.$('appAppleIcon').href = iconHref;
    },

    applyRunningText(text) {
      const bar = WDD.$('runningTextBar');
      const a = WDD.$('marqueeTextA');
      const b = WDD.$('marqueeTextB');
      const clean = String(text || '').trim();
      if (!bar || !a || !b) return;
      if (!clean) {
        bar.classList.add('hidden');
        document.body.classList.add('no-marquee');
        return;
      }
      const chunk = `${clean}   ✦   ${clean}   ✦   `;
      a.textContent = chunk;
      b.textContent = chunk;
      bar.classList.remove('hidden');
      document.body.classList.remove('no-marquee');
    },

    applyHeroAnimation(el, text, animType = 'fade-slide') {
      if (!el) return;
      const anim = ['fade-slide', 'wave-loop', 'zoom-pulse', 'spectrum-flow', 'none'].includes(animType) ? animType : 'fade-slide';
      el.className = `hero-couple-title hero-anim-${anim}`;
      if (anim === 'wave-loop') {
        el.innerHTML = Array.from(String(text || '')).map((ch, idx) =>
          `<span class="hero-char" style="animation-delay:${(idx * 0.065).toFixed(3)}s">${ch === ' ' ? '&nbsp;' : WDD.escapeHtml(ch)}</span>`
        ).join('');
      } else {
        el.textContent = text;
      }
    },

    /* ==================== 4. GOOGLE MAPS AUTO-EMBED 4 LAPIS ==================== */
    renderGoogleMapEmbed(containerEl, openBtnEl, settings) {
      if (!containerEl) return;
      const rawEmbed = String(settings.lokasi_maps_embed || '').trim();
      const rawCoords = String(settings.lokasi_koordinat || '').trim();
      const rawUrl = String(settings.lokasi_maps_url || '').trim();
      const fallbackAddr = [settings.resepsi_tempat || settings.akad_tempat, settings.resepsi_alamat || settings.akad_alamat].filter(Boolean).join(', ');

      let iframeSrc = '';
      let openHref = rawUrl;

      if (rawEmbed) {
        const mSrc = rawEmbed.match(/src=["']([^"']+)["']/i);
        iframeSrc = (mSrc && mSrc[1]) ? mSrc[1] : (rawEmbed.startsWith('http') ? rawEmbed : '');
      }
      if (!iframeSrc && /^-?\d+(?:\.\d+)?\s*,\s*-?\d+(?:\.\d+)?$/.test(rawCoords)) {
        const c = rawCoords.replace(/\s+/g, '');
        iframeSrc = `https://maps.google.com/maps?q=${encodeURIComponent(c)}&z=16&output=embed`;
        if (!openHref) openHref = `https://maps.google.com/?q=${encodeURIComponent(c)}`;
      }
      if (!iframeSrc && rawUrl) {
        const atM = rawUrl.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
        const qM = rawUrl.match(/[?&]q=([^&]+)/i);
        if (atM) iframeSrc = `https://maps.google.com/maps?q=${atM[1]},${atM[2]}&z=16&output=embed`;
        else if (qM) iframeSrc = `https://maps.google.com/maps?q=${qM[1]}&z=16&output=embed`;
      }
      if (!iframeSrc && fallbackAddr) {
        iframeSrc = `https://maps.google.com/maps?q=${encodeURIComponent(fallbackAddr)}&z=15&output=embed`;
        if (!openHref) openHref = `https://maps.google.com/?q=${encodeURIComponent(fallbackAddr)}`;
      }

      containerEl.innerHTML = iframeSrc
        ? `<iframe src="${WDD.escapeHtml(iframeSrc)}" loading="lazy" referrerpolicy="no-referrer-when-downgrade" allowfullscreen title="Peta Lokasi Pernikahan"></iframe>`
        : '<p style="padding:24px;text-align:center;color:var(--text-muted);margin:0;">Koordinat atau alamat lokasi belum diatur di Panel Admin.</p>';
      if (openBtnEl) openBtnEl.href = openHref || 'https://maps.google.com';
    },

    /* ==================== 5. MUSIK LATAR + AUTO-FALLBACK PRESET ==================== */
    music: {
      isPlaying: false, audioCtx: null, synthTimer: null, synthStep: 0,

      getPresets() {
        return {
          'romantic-piano': [261.63, 329.63, 392.00, 523.25, 440.00, 392.00, 329.63, 293.66],
          'soft-strings': [220.00, 261.63, 329.63, 392.00, 329.63, 293.66, 261.63, 246.94],
          'acoustic-love': [293.66, 369.99, 440.00, 587.33, 493.88, 440.00, 369.99, 329.63]
        };
      },

      syncButton() {
        const btn = WDD.$('btnFloatingMusic');
        const s = WDD.state.data.pengaturan || {};
        if (!btn) return;
        btn.classList.toggle('hidden', String(s.musik_aktif || 'true') === 'false' || !WDD.state.coverOpened);
        btn.classList.toggle('playing', this.isPlaying);
        btn.title = `${this.isPlaying ? 'Jeda' : 'Putar'} Musik: ${s.musik_judul || 'Musik Latar'}`;
      },

      startPresetSynth(presetKey) {
        this.stopSynth();
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (!Ctx) return;
        if (!this.audioCtx) this.audioCtx = new Ctx();
        if (this.audioCtx.state === 'suspended') this.audioCtx.resume().catch(() => null);

        const notes = this.getPresets()[presetKey] || this.getPresets()['romantic-piano'];
        this.isPlaying = true;
        this.syncButton();

        const playNote = () => {
          if (!this.isPlaying || !this.audioCtx) return;
          const now = this.audioCtx.currentTime;
          const osc = this.audioCtx.createOscillator();
          const gain = this.audioCtx.createGain();
          osc.type = presetKey === 'soft-strings' ? 'triangle' : 'sine';
          osc.frequency.setValueAtTime(notes[this.synthStep++ % notes.length], now);
          gain.gain.setValueAtTime(0.001, now);
          gain.gain.exponentialRampToValueAtTime(0.055, now + 0.25);
          gain.gain.exponentialRampToValueAtTime(0.0008, now + 1.55);
          osc.connect(gain); gain.connect(this.audioCtx.destination);
          osc.start(now); osc.stop(now + 1.6);
        };
        playNote();
        this.synthTimer = setInterval(playNote, 1450);
      },

      stopSynth() {
        if (this.synthTimer) { clearInterval(this.synthTimer); this.synthTimer = null; }
      },

      async play() {
        const s = WDD.state.data.pengaturan || {};
        if (String(s.musik_aktif || 'true') === 'false') return this.pause();
        const audio = WDD.$('bgAudio');
        const sumber = String(s.musik_sumber || 'preset');
        const customUrl = String(s.musik_url || '').trim();
        const presetKey = String(s.musik_preset || 'romantic-piano');

        this.stopSynth();
        if (sumber !== 'preset' && customUrl && audio) {
          try {
            if (audio.src !== customUrl) audio.src = customUrl;
            audio.volume = 0.55;
            audio.onerror = () => { if (this.isPlaying) this.startPresetSynth(presetKey); };
            await audio.play();
            this.isPlaying = true;
            return this.syncButton();
          } catch (e) {
            return this.startPresetSynth(presetKey);
          }
        }
        this.startPresetSynth(presetKey);
      },

      pause() {
        const audio = WDD.$('bgAudio');
        if (audio && !audio.paused) audio.pause();
        this.stopSynth();
        this.isPlaying = false;
        this.syncButton();
      },

      toggle() { if (this.isPlaying) this.pause(); else this.play(); }
    },

    /* ==================== 6. KOMPRESI GAMBAR & KARTU QR PNG ==================== */
    compressImage(file, maxPx = 1000, quality = 0.82) {
      return new Promise((resolve, reject) => {
        if (!file || !file.type.startsWith('image/')) return reject(new Error('File yang dipilih bukan gambar.'));
        const reader = new FileReader();
        reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
        reader.onload = (ev) => {
          const img = new Image();
          img.onerror = () => reject(new Error('Gambar tidak dapat diproses.'));
          img.onload = () => {
            let w = img.width, h = img.height;
            if (w > maxPx || h > maxPx) {
              if (w >= h) { h = Math.round((h * maxPx) / w); w = maxPx; }
              else { w = Math.round((w * maxPx) / h); h = maxPx; }
            }
            const canvas = document.createElement('canvas');
            canvas.width = w; canvas.height = h;
            canvas.getContext('2d').drawImage(img, 0, 0, w, h);
            const isPng = file.type === 'image/png';
            const outMime = isPng ? 'image/png' : 'image/jpeg';
            resolve({ base64: canvas.toDataURL(outMime, isPng ? undefined : quality), mimeType: outMime, fileName: file.name });
          };
          img.src = ev.target.result;
        };
        reader.readAsDataURL(file);
      });
    },

    renderQrCard(canvasId) {
      const canvas = WDD.$(canvasId);
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      const s = WDD.state.data.pengaturan || {};
      const primary = s.primary_color || '#071A3D';
      const accent = s.accent_color || '#D4AF37';
      const couple = `${s.wanita_panggilan || 'Cinta'} & ${s.pria_panggilan || 'Rangga'}`;
      const inviteUrl = WDD.buildBaseInvitationUrl('');

      const draw = (qrImg) => {
        const W = canvas.width, H = canvas.height;
        ctx.clearRect(0, 0, W, H);
        ctx.fillStyle = primary; ctx.fillRect(0, 0, W, H);
        ctx.strokeStyle = accent; ctx.lineWidth = 6; ctx.strokeRect(18, 18, W - 36, H - 36);
        ctx.lineWidth = 1.5; ctx.strokeRect(28, 28, W - 56, H - 56);

        ctx.textAlign = 'center';
        ctx.fillStyle = WDD.lightenHex(accent, 0.35); ctx.font = 'bold 18px sans-serif';
        ctx.fillText('UNDANGAN PERNIKAHAN DIGITAL', W / 2, 74);
        ctx.fillStyle = '#FFFFFF'; ctx.font = 'italic bold 40px Georgia, serif';
        ctx.fillText(couple, W / 2, 126);
        if (s.tanggal_tampil) {
          ctx.fillStyle = '#E2E8F0'; ctx.font = '600 18px sans-serif';
          ctx.fillText(s.tanggal_tampil, W / 2, 160);
        }

        const qSize = 310, qX = (W - qSize) / 2, qY = 188;
        ctx.fillStyle = '#FFFFFF'; ctx.fillRect(qX - 16, qY - 16, qSize + 32, qSize + 32);
        if (qrImg) ctx.drawImage(qrImg, qX, qY, qSize, qSize);
        else { ctx.fillStyle = '#071A3D'; ctx.font = 'bold 16px sans-serif'; ctx.fillText('Memuat QR Code...', W / 2, qY + qSize / 2); }

        ctx.fillStyle = '#FFFFFF'; ctx.font = 'bold 20px sans-serif';
        ctx.fillText('Scan QR untuk Buka Undangan', W / 2, 558);
        ctx.fillStyle = '#FF6B00'; ctx.font = 'bold 16px sans-serif';
        ctx.fillText('Powered by Asix Studio', W / 2, 608);
        ctx.fillStyle = '#CBD5E1'; ctx.font = '14px sans-serif';
        ctx.fillText(`Support WA: ${s.wa_support || DEFAULT_WA_SUPPORT}`, W / 2, 634);
      };

      draw(null);
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => draw(img);
      img.src = `https://api.qrserver.com/v1/create-qr-code/?size=360x360&margin=1&data=${encodeURIComponent(inviteUrl)}`;
    },

    downloadQrCard(canvasId) {
      const canvas = WDD.$(canvasId);
      if (!canvas) return;
      try {
        const s = WDD.state.data.pengaturan || {};
        const slug = `${s.wanita_panggilan || 'Cinta'}-${s.pria_panggilan || 'Rangga'}`.replace(/[^a-zA-Z0-9-]/g, '');
        const a = document.createElement('a');
        a.download = `QR-Undangan-${slug || 'AsixWedding'}.png`;
        a.href = canvas.toDataURL('image/png');
        a.click();
        WDD.toast('Kartu QR PNG berhasil diunduh.', 'success');
      } catch (e) {
        WDD.toast('QR masih dimuat. Tunggu 2 detik lalu coba unduh lagi.', 'error');
      }
    },

    /* ==================== 7. NAVIGASI, CACHE, OWNER KEY & BOOTSTRAP ==================== */
    switchView(viewName) {
      if (viewName === 'admin' && !WDD.state.sessionToken) {
        WDD.$('modalLoginAdmin').classList.remove('hidden');
        return;
      }
      const views = ['beranda', 'acara', 'galeri', 'rsvp', 'amplop', 'info', 'admin'];
      const target = views.includes(viewName) ? viewName : 'beranda';
      WDD.state.currentView = target;
      document.body.classList.toggle('admin-mode', target === 'admin');
      views.forEach((v) => { const el = WDD.$(`view-${v}`); if (el) el.classList.toggle('hidden', v !== target); });
      document.querySelectorAll('[data-view]').forEach((b) => b.classList.toggle('active', b.dataset.view === target));
      if (target === 'info') WDD.renderQrCard('infoQrCanvas');
      if (target === 'admin' && WDD.admin) WDD.admin.renderAdminDashboard();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },

    applyDataAndRender(dataObj) {
      if (!dataObj) return;
      WDD.state.data = Object.assign({}, WDD.state.data, dataObj);
      const s = WDD.state.data.pengaturan || {};
      WDD.applyTheme(s);
      WDD.applyRunningText(s.pengumuman || '');
      if (WDD.public) WDD.public.renderAll();
      if (WDD.admin && WDD.state.sessionToken) WDD.admin.renderAdminDashboard();
    },

    async loadAppData(showSkeleton = false) {
      const skel = WDD.$('loadingSkeleton');
      const cacheKey = KEY_CACHE + WDD.state.deploymentId;
      let hasCache = false;
      try {
        const cached = localStorage.getItem(cacheKey);
        if (cached) { WDD.applyDataAndRender(JSON.parse(cached)); hasCache = true; }
      } catch (e) {}

      if (showSkeleton && !hasCache && skel) {
        skel.classList.remove('hidden');
        WDD.$('view-beranda').classList.add('hidden');
      }
      try {
        const res = await WDD.apiGet('getPublicData', { sessionToken: WDD.state.sessionToken });
        if (!res || !res.ok) throw new Error((res && res.error) || 'Gagal memuat data undangan.');
        WDD.applyDataAndRender(res.data);
        try { localStorage.setItem(cacheKey, JSON.stringify(res.data)); } catch (e) {}
      } catch (err) {
        WDD.toast(err.message || 'Gagal mengambil data terbaru.', 'error');
      } finally {
        if (skel) skel.classList.add('hidden');
        if (WDD.state.currentView === 'beranda') WDD.$('view-beranda').classList.remove('hidden');
      }
    },

    showOnboarding() {
      WDD.$('onboardingScreen').classList.remove('hidden');
      WDD.$('coverScreen').classList.add('hidden');
      WDD.$('appShell').classList.add('hidden');
      document.body.classList.add('no-marquee');
    },

    enterWeddingFlow() {
      WDD.$('onboardingScreen').classList.add('hidden');
      WDD.$('appShell').classList.remove('hidden');
      if (!WDD.state.coverOpened) {
        WDD.$('coverScreen').classList.remove('hidden', 'cover-exit');
        document.body.classList.add('cover-locked');
      }
      WDD.loadAppData(true);
      if (WDD.admin) WDD.admin.verifyStoredSession();
    },

    bindCoreListeners() {
      WDD.$('onboardingForm').addEventListener('submit', async (ev) => {
        ev.preventDefault();
        const errBox = WDD.$('onboardingError');
        const btn = WDD.$('btnConnectApi');
        errBox.classList.add('hidden');
        const norm = WDD.normalizeApiInput(WDD.$('onboardingApiInput').value);
        if (!norm) {
          errBox.textContent = 'Format tidak valid. Tempel URL /exec lengkap atau ID Deployment (AKfycb...).';
          errBox.classList.remove('hidden');
          return;
        }
        WDD.setBtnLoading(btn, true, 'Menghubungkan...');
        try {
          const ping = await WDD.apiGet('ping', {}, norm.apiUrl);
          if (!ping || !ping.ok) throw new Error((ping && ping.error) || 'Backend tidak merespons ping.');
          WDD.saveApiConnection(norm);
          WDD.toast(`Terhubung ke ${ping.app || 'Asix Wedding Digital'}!`, 'success');
          WDD.enterWeddingFlow();
        } catch (err) {
          errBox.textContent = err.message || 'Gagal terhubung ke backend Google Apps Script.';
          errBox.classList.remove('hidden');
        } finally { WDD.setBtnLoading(btn, false); }
      });

      document.querySelectorAll('[data-view]').forEach((b) => b.addEventListener('click', () => WDD.switchView(b.dataset.view)));

      const sidebar = WDD.$('appSidebar');
      if (localStorage.getItem(KEY_SIDEBAR) === '1' && sidebar) {
        sidebar.classList.add('collapsed');
        document.body.classList.add('sidebar-collapsed');
      }
      WDD.$('btnToggleSidebar').addEventListener('click', () => {
        const isCol = sidebar.classList.toggle('collapsed');
        document.body.classList.toggle('sidebar-collapsed', isCol);
        localStorage.setItem(KEY_SIDEBAR, isCol ? '1' : '0');
      });

      WDD.$('btnThemeToggle').addEventListener('click', () => {
        const next = (document.documentElement.getAttribute('data-theme') || 'dark') === 'dark' ? 'light' : 'dark';
        if (WDD.state.deploymentId) localStorage.setItem(KEY_THEME_PREF + WDD.state.deploymentId, next);
        WDD.applyTheme(WDD.state.data.pengaturan || {}, next);
      });

      WDD.$('btnRefreshData').addEventListener('click', async () => {
        WDD.toast('Menyegarkan data undangan...', 'info');
        await WDD.loadAppData(false);
        WDD.toast('Data undangan diperbarui.', 'success');
      });

      document.querySelectorAll('[data-eye]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const inp = WDD.$(btn.dataset.eye);
          if (inp) inp.type = inp.type === 'password' ? 'text' : 'password';
        });
      });

      document.querySelectorAll('[data-close]').forEach((btn) => {
        btn.addEventListener('click', () => { const m = WDD.$(btn.dataset.close); if (m) m.classList.add('hidden'); });
      });

      WDD.$('btnOwnerKey').addEventListener('click', () => {
        WDD.$('ownerCurrentApi').value = WDD.state.apiUrl || '-';
        WDD.$('ownerNewApiInput').value = '';
        WDD.$('modalOwnerKey').classList.remove('hidden');
      });

      WDD.$('formOwnerSwitchApi').addEventListener('submit', async (ev) => {
        ev.preventDefault();
        const norm = WDD.normalizeApiInput(WDD.$('ownerNewApiInput').value);
        if (!norm) return WDD.toast('Format URL /exec atau ID Deployment tidak valid.', 'error');
        const btn = WDD.$('btnOwnerSaveApi');
        WDD.setBtnLoading(btn, true, 'Menguji...');
        try {
          const ping = await WDD.apiGet('ping', {}, norm.apiUrl);
          if (!ping || !ping.ok) throw new Error('Backend baru gagal merespons ping.');
          WDD.clearSession();
          WDD.saveApiConnection(norm);
          WDD.$('modalOwnerKey').classList.add('hidden');
          WDD.state.coverOpened = false;
          window.history.replaceState({}, '', `${window.location.pathname}?api=${encodeURIComponent(norm.deploymentId)}`);
          WDD.toast('Backend berhasil diganti!', 'success');
          WDD.enterWeddingFlow();
        } catch (err) { WDD.toast(err.message || 'Gagal menghubungkan backend baru.', 'error'); }
        finally { WDD.setBtnLoading(btn, false); }
      });

      WDD.$('btnOwnerResetApi').addEventListener('click', async () => {
        const ok = await WDD.confirmDialog('Putus Koneksi Backend?', 'Koneksi akan dihapus dari perangkat ini dan kembali ke Onboarding Asix Studio.');
        if (!ok) return;
        WDD.clearSession();
        localStorage.removeItem(KEY_API);
        WDD.state.apiUrl = ''; WDD.state.deploymentId = ''; WDD.state.coverOpened = false;
        WDD.music.pause();
        WDD.$('modalOwnerKey').classList.add('hidden');
        window.history.replaceState({}, '', window.location.pathname);
        WDD.showOnboarding();
      });
    },

    bootstrap() {
      if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => null);
      WDD.bindCoreListeners();
      if (WDD.public) WDD.public.init();
      if (WDD.admin) WDD.admin.init();

      const params = new URLSearchParams(window.location.search);
      const urlTo = params.get('to');
      if (urlTo && urlTo.trim()) WDD.state.guestName = urlTo.trim();

      const normFromUrl = params.get('api') ? WDD.normalizeApiInput(params.get('api')) : null;
      const normFromStorage = localStorage.getItem(KEY_API) ? WDD.normalizeApiInput(localStorage.getItem(KEY_API)) : null;
      const activeNorm = normFromUrl || normFromStorage;

      if (activeNorm) {
        WDD.state.hasUrlApiParam = Boolean(normFromUrl);
        WDD.saveApiConnection(activeNorm);
        const savedToken = localStorage.getItem(KEY_SESSION + activeNorm.deploymentId);
        if (savedToken) WDD.state.sessionToken = savedToken;
        WDD.updateAdminAuthUI();
        WDD.enterWeddingFlow();
      } else {
        WDD.showOnboarding();
      }
    }
  };

  window.WDD = WDD;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => WDD.bootstrap());
  else setTimeout(() => WDD.bootstrap(), 0);
})();
