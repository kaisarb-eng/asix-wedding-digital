/* ============================================================================
 * ASIX WEDDING DIGITAL (ASX-WDD) v2.0 — app-admin.js
 * Login Admin, CacheService Session Check, ?admin=1 Auto-Route, Collapsible
 * Sidebar Full-Width, 4 KPI Live, Tab Identitas, Tab Acara, Tab Tema & MP3,
 * Direct Canvas Media Upload & MP3 Drive Upload
 * ============================================================================ */

(function () {
  'use strict';

  const SETTING_FIELDS_IDENTITAS = [
    'nama_app', 'tagline', 'monogram_teks', 'cover_sapaan', 'cover_pembuka',
    'pengumuman', 'ayat_kutipan', 'ayat_sumber',
    'wanita_panggilan', 'wanita_nama_lengkap', 'wanita_ortu', 'wanita_ig',
    'pria_panggilan', 'pria_nama_lengkap', 'pria_ortu', 'pria_ig'
  ];

  const SETTING_FIELDS_ACARA = [
    'hari_h_iso', 'tanggal_tampil',
    'akad_judul', 'akad_tanggal', 'akad_waktu', 'akad_tempat', 'akad_alamat',
    'resepsi_judul', 'resepsi_tanggal', 'resepsi_waktu', 'resepsi_tempat', 'resepsi_alamat',
    'lokasi_koordinat', 'lokasi_maps_url', 'lokasi_maps_embed',
    'dresscode_judul', 'dresscode_warna', 'dresscode_catatan',
    'streaming_judul', 'streaming_url', 'streaming_catatan',
    'adab_judul', 'adab_catatan',
    'kontak_keluarga_1_nama', 'kontak_keluarga_1_wa',
    'kontak_keluarga_2_nama', 'kontak_keluarga_2_wa',
    'jam_operasional', 'link_medsos', 'wa_admin', 'wa_support'
  ];

  const SETTING_FIELDS_TAMPILAN = [
    'theme_preset', 'theme', 'primary_color', 'accent_color',
    'font_kaligrafi', 'hero_animation', 'cover_sparkle',
    'musik_aktif', 'musik_judul', 'musik_url'
  ];

  const SETTING_FIELDS_AMPLOP_META = [
    'amplop_aktif', 'amplop_catatan', 'kado_nama_penerima', 'kado_alamat', 'kado_no_hp'
  ];

  function handleUnauthorized(res) {
    if (!res || !res.unauthorized) return false;
    const { AppState, STORAGE_KEYS, showToast, openModal, showGuestExperience } = window.AsixCore;
    AppState.sessionToken = '';
    AppState.adminUser = null;
    localStorage.removeItem(STORAGE_KEYS.SESSION);
    localStorage.removeItem(STORAGE_KEYS.USER);
    showGuestExperience(true);
    openModal('modalAdminLogin');
    showToast(res.error || 'Sesi admin kedaluwarsa. Silakan login kembali.', 'error');
    return true;
  }

  function enterAdminView() {
    const { AppState, STORAGE_KEYS } = window.AsixCore;
    document.body.classList.add('is-admin-view');
    document.body.classList.remove('is-locked-scroll');
    document.getElementById('onboardingScreen')?.classList.add('is-hidden');
    document.getElementById('coverOverlay')?.classList.add('is-hidden');
    document.getElementById('publicShell')?.classList.add('is-hidden');
    document.getElementById('floatingWaBtn')?.classList.add('is-hidden');
    document.getElementById('adminShell')?.classList.remove('is-hidden');

    const collapsed = localStorage.getItem(STORAGE_KEYS.SIDEBAR_COLLAPSED) === '1';
    document.getElementById('adminShell')?.classList.toggle('is-collapsed', collapsed);

    const userLbl = document.getElementById('adminUserLabel');
    if (userLbl) userLbl.textContent = `Login sebagai: ${AppState.adminUser?.username || 'admin'} (${AppState.adminUser?.role || 'owner'})`;

    renderAdminDashboard();
  }

  async function openAdminEntryFlow() {
    const { AppState, AsixAdapter, STORAGE_KEYS, openModal } = window.AsixCore;
    if (AppState.sessionToken) {
      try {
        const res = await AsixAdapter.checkSession(AppState.sessionToken);
        if (res && res.ok && res.valid) {
          AppState.adminUser = res.user || AppState.adminUser;
          if (res.adminData) {
            AppState.galeriAll = res.adminData.galeriAll || AppState.galeriAll;
            AppState.rekeningAll = res.adminData.rekeningAll || AppState.rekeningAll;
          }
          enterAdminView();
          return;
        }
      } catch (_) {}
      AppState.sessionToken = '';
      localStorage.removeItem(STORAGE_KEYS.SESSION);
    }
    const errEl = document.getElementById('loginErrorMsg');
    if (errEl) { errEl.textContent = ''; errEl.classList.add('is-hidden'); }
    openModal('modalAdminLogin');
    setTimeout(() => document.getElementById('loginPassword')?.focus(), 80);
  }

  function populateSettingInputs(keys) {
    const s = window.AsixCore.AppState.pengaturan || {};
    keys.forEach((k) => {
      const el = document.getElementById(`set_${k}`);
      if (el && s[k] !== undefined) el.value = s[k];
    });
  }

  function collectSettingInputs(keys) {
    const payload = {};
    keys.forEach((k) => {
      const el = document.getElementById(`set_${k}`);
      if (el) payload[k] = el.value;
    });
    return payload;
  }

  function updateMediaPreview(key, url) {
    const img = document.getElementById(`prev_${key}`);
    if (img) img.src = url || '/icon-192.png';
  }

  function updateAudioPreview(url) {
    const player = document.getElementById('adminAudioPreview');
    if (!player) return;
    const clean = String(url || '').trim();
    if (clean) {
      player.src = clean;
      player.classList.remove('is-hidden');
    } else {
      player.pause();
      player.removeAttribute('src');
      player.classList.add('is-hidden');
    }
  }

  function renderAdminDashboard() {
    const { AppState, escapeHtml } = window.AsixCore;
    const s = AppState.pengaturan || {};
    const st = AppState.rsvpStats || {};

    // 4 KPI Live
    const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = String(v); };
    set('kpiHadir', st.totalHadir || 0);
    set('kpiPax', st.totalPaxHadir || 0);
    set('kpiUcapan', st.totalUcapan || 0);
    const galCount = (AppState.galeriAll.length || AppState.galeri.length);
    const rekCount = (AppState.rekeningAll.length || AppState.rekening.length);
    set('kpiMedia', `${galCount} / ${rekCount}`);

    // Recent 5 RSVP
    const recBox = document.getElementById('adminRecentRsvp');
    if (recBox) {
      const top5 = AppState.rsvp.slice(0, 5);
      recBox.innerHTML = top5.length
        ? top5.map((r) => `<div class="wish-item" style="margin-bottom:0.5rem"><strong>${escapeHtml(r.nama_tamu)}</strong> (${escapeHtml(r.status_hadir)}) — ${escapeHtml(r.ucapan)}</div>`).join('')
        : '<p class="text-muted">Belum ada data RSVP masuk.</p>';
    }

    // Populate all setting inputs
    populateSettingInputs(SETTING_FIELDS_IDENTITAS);
    populateSettingInputs(SETTING_FIELDS_ACARA);
    populateSettingInputs(SETTING_FIELDS_TAMPILAN);
    populateSettingInputs(SETTING_FIELDS_AMPLOP_META);

    const tplEl = document.getElementById('set_template_wa_undangan');
    if (tplEl && s.template_wa_undangan !== undefined) tplEl.value = s.template_wa_undangan;

    updateMediaPreview('logo_url', s.logo_url);
    updateMediaPreview('cover_foto_url', s.cover_foto_url);
    updateMediaPreview('wanita_foto_url', s.wanita_foto_url);
    updateMediaPreview('pria_foto_url', s.pria_foto_url);
    updateMediaPreview('qris_url', s.qris_url);
    updateAudioPreview(s.musik_url);

    if (typeof window.renderAdminToolsLists === 'function') window.renderAdminToolsLists();
  }

  async function saveSettingsGroup(settingsObj, btnEl, successMsg) {
    const { AppState, AsixAdapter, showToast, applyThemeTokens, renderRunningText, syncAudioConfig } = window.AsixCore;
    if (btnEl) btnEl.disabled = true;
    try {
      const res = await AsixAdapter.savePengaturan(settingsObj);
      if (handleUnauthorized(res)) return;
      if (!res || !res.ok) throw new Error(res?.error || 'Gagal menyimpan pengaturan.');
      AppState.pengaturan = res.pengaturan || Object.assign(AppState.pengaturan, settingsObj);
      applyThemeTokens(AppState.pengaturan);
      renderRunningText(AppState.pengaturan.pengumuman || '');
      syncAudioConfig(AppState.pengaturan);
      if (typeof window.renderPublicView === 'function') window.renderPublicView();
      showToast(successMsg || res.message || 'Pengaturan disimpan!', 'success');
    } catch (err) {
      showToast(err.message || 'Gagal menyimpan data.', 'error');
    } finally {
      if (btnEl) btnEl.disabled = false;
    }
  }

  function bindDirectImageUpload(inputId, settingKey, maxDim, category) {
    const inp = document.getElementById(inputId);
    if (!inp) return;
    inp.addEventListener('change', async () => {
      const file = inp.files && inp.files[0];
      if (!file) return;
      const { AsixAdapter, compressImageFile, showToast } = window.AsixCore;
      showToast('Mengompres & mengunggah gambar ke Google Drive...', 'info');
      try {
        const comp = await compressImageFile(file, maxDim, 0.85);
        const upRes = await AsixAdapter.uploadImage(comp.base64, comp.mimeType, comp.fileName, category);
        if (handleUnauthorized(upRes)) return;
        if (!upRes || !upRes.ok || !upRes.url) throw new Error(upRes?.error || 'Upload gambar gagal.');
        updateMediaPreview(settingKey, upRes.url);
        await saveSettingsGroup({ [settingKey]: upRes.url }, null, 'Gambar berhasil diunggah & disimpan!');
      } catch (err) {
        showToast(err.message || 'Gagal mengunggah gambar.', 'error');
      } finally {
        inp.value = '';
      }
    });
  }

  function initAdmin() {
    const { AppState, AsixAdapter, STORAGE_KEYS, THEME_PRESETS, showToast, closeModal, showGuestExperience, loadAppData } = window.AsixCore;

    // 1. Login Form
    document.getElementById('formAdminLogin')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const user = (document.getElementById('loginUsername')?.value || '').trim();
      const pass = document.getElementById('loginPassword')?.value || '';
      const btn = document.getElementById('btnSubmitLogin');
      const errEl = document.getElementById('loginErrorMsg');
      if (btn) { btn.disabled = true; btn.textContent = 'Memeriksa...'; }
      if (errEl) errEl.classList.add('is-hidden');

      try {
        const res = await AsixAdapter.loginAdmin(user, pass);
        if (!res || !res.ok || !res.sessionToken) throw new Error(res?.error || 'Username atau password salah.');
        AppState.sessionToken = res.sessionToken;
        AppState.adminUser = res.user || { username: user, role: 'owner' };
        localStorage.setItem(STORAGE_KEYS.SESSION, res.sessionToken);
        localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(AppState.adminUser));
        if (res.adminData) {
          AppState.galeriAll = res.adminData.galeriAll || [];
          AppState.rekeningAll = res.adminData.rekeningAll || [];
        }
        document.getElementById('loginPassword').value = '';
        closeModal('modalAdminLogin');
        enterAdminView();
        showToast('Login berhasil! Selamat datang di Panel Admin.', 'success');
      } catch (err) {
        if (errEl) {
          errEl.textContent = err.message || 'Gagal login.';
          errEl.classList.remove('is-hidden');
        }
      } finally {
        if (btn) { btn.disabled = false; btn.textContent = 'Masuk ke Panel Admin'; }
      }
    });

    // 2. Sidebar Tab Switch & Collapse
    document.querySelectorAll('[data-admin-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = btn.getAttribute('data-admin-tab');
        document.querySelectorAll('[data-admin-tab]').forEach((b) => b.classList.toggle('is-active', b === btn));
        document.querySelectorAll('.admin-tab-pane').forEach((p) => p.classList.toggle('is-active', p.id === target));
      });
    });

    document.getElementById('btnToggleSidebar')?.addEventListener('click', () => {
      const shell = document.getElementById('adminShell');
      if (!shell) return;
      const collapsed = shell.classList.toggle('is-collapsed');
      localStorage.setItem(STORAGE_KEYS.SIDEBAR_COLLAPSED, collapsed ? '1' : '0');
    });

    // 3. Topbar Actions (Refresh, View Public, Logout)
    document.getElementById('btnAdminRefresh')?.addEventListener('click', async () => {
      showToast('Menyegarkan data dari Google Sheets...', 'info');
      await loadAppData();
      renderAdminDashboard();
      showToast('Data terbaru telah dimuat.', 'success');
    });

    document.getElementById('btnAdminViewPublic')?.addEventListener('click', () => {
      showGuestExperience(true);
    });

    document.getElementById('btnAdminLogout')?.addEventListener('click', async () => {
      try { await AsixAdapter.logoutAdmin(AppState.sessionToken); } catch (_) {}
      AppState.sessionToken = '';
      AppState.adminUser = null;
      localStorage.removeItem(STORAGE_KEYS.SESSION);
      localStorage.removeItem(STORAGE_KEYS.USER);
      showGuestExperience(true);
      showToast('Anda telah keluar dari Panel Admin.');
    });

    // 4. Setting Forms Submit
    document.getElementById('formAdminIdentitas')?.addEventListener('submit', (e) => {
      e.preventDefault();
      saveSettingsGroup(collectSettingInputs(SETTING_FIELDS_IDENTITAS), document.getElementById('btnSaveIdentitas'), 'Identitas & profil mempelai disimpan!');
    });

    document.getElementById('formAdminAcara')?.addEventListener('submit', (e) => {
      e.preventDefault();
      saveSettingsGroup(collectSettingInputs(SETTING_FIELDS_ACARA), document.getElementById('btnSaveAcara'), 'Acara, Maps & info kontak disimpan!');
    });

    document.getElementById('formAdminTampilan')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const obj = collectSettingInputs(SETTING_FIELDS_TAMPILAN);
      obj.musik_sumber = 'custom';
      localStorage.removeItem(STORAGE_KEYS.THEME_OVERRIDE);
      saveSettingsGroup(obj, document.getElementById('btnSaveTampilan'), 'Tema, animasi & musik MP3 disimpan!');
    });

    document.getElementById('formAdminAmplopMeta')?.addEventListener('submit', (e) => {
      e.preventDefault();
      saveSettingsGroup(collectSettingInputs(SETTING_FIELDS_AMPLOP_META), document.getElementById('btnSaveAmplopMeta'), 'Pengaturan amplop & kado disimpan!');
    });

    // Preset theme dropdown auto-fills color pickers
    document.getElementById('set_theme_preset')?.addEventListener('change', (e) => {
      const p = THEME_PRESETS[e.target.value];
      if (!p) return;
      const pEl = document.getElementById('set_primary_color');
      const aEl = document.getElementById('set_accent_color');
      if (pEl) pEl.value = p.primary;
      if (aEl) aEl.value = p.accent;
    });

    // 5. Direct Image Uploads & Reset
    bindDirectImageUpload('file_logo_url', 'logo_url', 400, 'logo');
    bindDirectImageUpload('file_cover_foto_url', 'cover_foto_url', 1200, 'cover');
    bindDirectImageUpload('file_wanita_foto_url', 'wanita_foto_url', 800, 'mempelai');
    bindDirectImageUpload('file_pria_foto_url', 'pria_foto_url', 800, 'mempelai');
    bindDirectImageUpload('file_qris_url', 'qris_url', 800, 'qris');

    document.addEventListener('click', async (e) => {
      const resetBtn = e.target.closest('[data-reset-media]');
      if (!resetBtn) return;
      const key = resetBtn.getAttribute('data-reset-media');
      updateMediaPreview(key, '');
      await saveSettingsGroup({ [key]: '' }, null, 'Media direset ke default.');
    });

    // 6. Direct MP3 Audio Upload to Drive (Pure MP3, max 4MB)
    document.getElementById('file_musik_mp3')?.addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      if (file.size > 4 * 1024 * 1024) {
        e.target.value = '';
        return showToast('Ukuran file MP3 melebihi batas maksimal 4 MB.', 'error');
      }
      showToast('Mengunggah file MP3 ke Google Drive...', 'info');
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          const upRes = await AsixAdapter.uploadAudio(reader.result, file.type || 'audio/mpeg', file.name);
          if (handleUnauthorized(upRes)) return;
          if (!upRes || !upRes.ok || !upRes.url) throw new Error(upRes?.error || 'Upload audio gagal.');
          const urlInp = document.getElementById('set_musik_url');
          if (urlInp) urlInp.value = upRes.url;
          updateAudioPreview(upRes.url);
          await saveSettingsGroup({ musik_url: upRes.url, musik_aktif: 'true', musik_sumber: 'custom' }, null, 'File MP3 berhasil diunggah & diaktifkan!');
        } catch (err) {
          showToast(err.message || 'Gagal mengunggah MP3.', 'error');
        } finally {
          e.target.value = '';
        }
      };
      reader.readAsDataURL(file);
    });

    document.getElementById('set_musik_url')?.addEventListener('input', (e) => updateAudioPreview(e.target.value));
    document.getElementById('btnClearMusicUrl')?.addEventListener('click', async () => {
      const inp = document.getElementById('set_musik_url');
      if (inp) inp.value = '';
      updateAudioPreview('');
      await saveSettingsGroup({ musik_url: '', musik_aktif: 'false' }, null, 'Link musik dihapus. Undangan kini hening elegan.');
    });
  }

  window.handleAdminUnauthorized = handleUnauthorized;
  window.openAdminEntryFlow = openAdminEntryFlow;
  window.renderAdminDashboard = renderAdminDashboard;
  window.saveAdminSettingsGroup = saveSettingsGroup;
  window.initAdmin = initAdmin;
})();
