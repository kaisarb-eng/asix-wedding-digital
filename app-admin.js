/**
 * ============================================================================
 * ASIX WEDDING DIGITAL (Kode Aplikasi: ASX-WDD)
 * File: app-admin.js (Auth SHA-256 Session, 7 Tab Panel Admin Lengkap,
 *       Upload Foto/QRIS/MP3 Drive, CRUD Galeri/Story/Rekening,
 *       Moderasi RSVP + Export CSV, Generator WA Satuan/Massal & Ubah Password)
 * ============================================================================
 */

(function () {
  'use strict';

  const IDENTITAS_KEYS = [
    'nama_app', 'tagline', 'monogram_teks', 'cover_sapaan', 'cover_pembuka',
    'pengumuman', 'ayat_kutipan', 'ayat_sumber',
    'pria_panggilan', 'pria_nama_lengkap', 'pria_ortu', 'pria_ig',
    'wanita_panggilan', 'wanita_nama_lengkap', 'wanita_ortu', 'wanita_ig'
  ];

  const ACARA_KEYS = [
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

  const TAMPILAN_KEYS = [
    'primary_color', 'accent_color', 'theme', 'font_kaligrafi',
    'hero_animation', 'cover_sparkle',
    'musik_aktif', 'musik_sumber', 'musik_preset', 'musik_judul', 'musik_url'
  ];

  const AMPLOP_KEYS = ['amplop_aktif', 'amplop_catatan', 'kado_nama_penerima', 'kado_alamat', 'kado_no_hp'];

  let activePresetSlug = 'royal-navy-gold';

  function collectSettingsByKeys(keys) {
    const out = {};
    keys.forEach((k) => { const el = window.WDD.$(`set_${k}`); if (el) out[k] = el.value; });
    return out;
  }

  function fillSettingsByKeys(keys, s) {
    keys.forEach((k) => { const el = window.WDD.$(`set_${k}`); if (el && s[k] !== undefined) el.value = s[k]; });
  }

  const AdminModule = {
    init() {
      const WDD = window.WDD;
      WDD.$('btnHeaderAdmin').addEventListener('click', () => WDD.switchView('admin'));
      WDD.$('btnBackToPublic').addEventListener('click', () => WDD.switchView('beranda'));

      // Login Admin
      WDD.$('formLoginAdmin').addEventListener('submit', async (ev) => {
        ev.preventDefault();
        const errBox = WDD.$('loginErrorBox');
        const btn = WDD.$('btnSubmitLogin');
        errBox.classList.add('hidden');
        WDD.setBtnLoading(btn, true, 'Memeriksa...');
        try {
          const res = await WDD.apiPost('loginAdmin', {
            username: WDD.$('loginUsername').value.trim(),
            password: WDD.$('loginPassword').value
          });
          if (!res || !res.ok) throw new Error((res && res.error) || 'Login gagal.');
          WDD.saveSession(res.sessionToken, res.user);
          if (res.adminData) WDD.state.data.adminData = res.adminData;
          WDD.$('loginPassword').value = '';
          WDD.$('modalLoginAdmin').classList.add('hidden');
          WDD.toast('Selamat datang di Panel Admin!', 'success');
          WDD.switchView('admin');
        } catch (err) {
          errBox.textContent = err.message || 'Gagal login admin.';
          errBox.classList.remove('hidden');
        } finally { WDD.setBtnLoading(btn, false); }
      });

      // Logout Admin
      WDD.$('btnAdminLogout').addEventListener('click', async () => {
        if (!(await WDD.confirmDialog('Logout Admin?', 'Anda akan keluar dari Panel Admin Mempelai.'))) return;
        try { await WDD.apiPost('logoutAdmin', {}); } catch (e) {}
        WDD.clearSession();
        WDD.switchView('beranda');
        WDD.toast('Berhasil keluar dari Panel Admin.', 'info');
      });

      // Sub-Tabs Admin (Sinkron Desktop Sidebar + Mobile Tabs)
      const activateAdminTab = (tab) => {
        document.querySelectorAll('[data-admintab]').forEach((b) => b.classList.toggle('active', b.dataset.admintab === tab));
        document.querySelectorAll('.admin-tab-pane').forEach((p) => p.classList.toggle('hidden', p.id !== `admintab-${tab}`));
        if (tab === 'wa') WDD.renderQrCard('adminQrCanvas');
      };
      document.querySelectorAll('[data-admintab]').forEach((btn) => {
        btn.addEventListener('click', () => activateAdminTab(btn.dataset.admintab));
      });

      AdminModule.bindSettingsForms();
      AdminModule.bindMediaUploaders();
      AdminModule.bindContentCrud();
      AdminModule.bindRsvpModeration();
      AdminModule.bindWaAndQrTools();
      AdminModule.bindPasswordForm();
    },

    async verifyStoredSession() {
      const WDD = window.WDD;
      if (!WDD.state.sessionToken) return;
      try {
        const res = await WDD.apiPost('checkSession', {});
        if (res && res.ok && res.valid) {
          WDD.saveSession(WDD.state.sessionToken, res.user);
          if (res.adminData) WDD.state.data.adminData = res.adminData;
        } else WDD.clearSession();
      } catch (e) { WDD.clearSession(); }
    },

    async saveSettingsPatch(patchObj, btnEl, successMsg) {
      const WDD = window.WDD;
      WDD.setBtnLoading(btnEl, true, 'Menyimpan...');
      try {
        const res = await WDD.apiPost('savePengaturan', { settings: patchObj });
        if (!res || !res.ok) throw new Error((res && res.error) || 'Gagal menyimpan pengaturan.');
        if (res.pengaturan) WDD.applyDataAndRender({ pengaturan: res.pengaturan });
        WDD.toast(successMsg || res.message || 'Pengaturan disimpan!', 'success');
      } catch (err) {
        WDD.toast(err.message || 'Gagal menyimpan pengaturan.', 'error');
      } finally { WDD.setBtnLoading(btnEl, false); }
    },

    bindSettingsForms() {
      const WDD = window.WDD;
      WDD.$('formAdminIdentitas').addEventListener('submit', (ev) => {
        ev.preventDefault();
        AdminModule.saveSettingsPatch(collectSettingsByKeys(IDENTITAS_KEYS), WDD.$('btnSaveIdentitas'), 'Identitas & profil mempelai disimpan.');
      });
      WDD.$('formAdminAcara').addEventListener('submit', (ev) => {
        ev.preventDefault();
        AdminModule.saveSettingsPatch(collectSettingsByKeys(ACARA_KEYS), WDD.$('btnSaveAcara'), 'Jadwal acara, peta & kontak disimpan.');
      });

      document.querySelectorAll('#themePresetGrid .preset-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          activePresetSlug = btn.dataset.preset;
          WDD.$('set_primary_color').value = btn.dataset.primary;
          WDD.$('set_accent_color').value = btn.dataset.accent;
          WDD.$('set_theme').value = btn.dataset.mode;
          document.querySelectorAll('#themePresetGrid .preset-btn').forEach((b) => b.classList.toggle('active', b === btn));
          AdminModule.previewAppearance();
        });
      });

      ['set_primary_color', 'set_accent_color', 'set_theme', 'set_font_kaligrafi', 'set_hero_animation', 'set_cover_sparkle'].forEach((id) => {
        const el = WDD.$(id);
        if (el) el.addEventListener('input', () => AdminModule.previewAppearance());
      });

      WDD.$('formAdminTampilan').addEventListener('submit', (ev) => {
        ev.preventDefault();
        const patch = collectSettingsByKeys(TAMPILAN_KEYS);
        patch.theme_preset = activePresetSlug;
        if (WDD.state.deploymentId) localStorage.removeItem('asix_wdd_theme_mode_' + WDD.state.deploymentId);
        AdminModule.saveSettingsPatch(patch, WDD.$('btnSaveTampilan'), 'Tema, font kaligrafi & musik disimpan.');
      });

      WDD.$('formAdminAmplopSettings').addEventListener('submit', (ev) => {
        ev.preventDefault();
        AdminModule.saveSettingsPatch(collectSettingsByKeys(AMPLOP_KEYS), WDD.$('btnSaveAmplopSettings'), 'Pengaturan amplop & kado disimpan.');
      });
    },

    previewAppearance() {
      const WDD = window.WDD;
      const preview = Object.assign({}, WDD.state.data.pengaturan || {}, collectSettingsByKeys(TAMPILAN_KEYS));
      WDD.applyTheme(preview, preview.theme);
      const couple = `${preview.wanita_panggilan || 'Cinta'} & ${preview.pria_panggilan || 'Rangga'}`;
      WDD.applyHeroAnimation(WDD.$('heroCoupleTitle'), couple, preview.hero_animation);
    },

    bindMediaUploaders() {
      const WDD = window.WDD;
      document.querySelectorAll('.btn-trigger-upload').forEach((btn) => {
        const key = btn.dataset.target;
        const maxPx = parseInt(btn.dataset.maxpx, 10) || 800;
        const fileInp = WDD.$(`file_${key}`);
        if (!fileInp) return;

        btn.addEventListener('click', () => fileInp.click());
        fileInp.addEventListener('change', async () => {
          const file = fileInp.files && fileInp.files[0];
          if (!file) return;
          WDD.setBtnLoading(btn, true, 'Mengunggah...');
          try {
            const comp = await WDD.compressImage(file, maxPx, 0.84);
            const up = await WDD.apiPost('uploadImage', { base64: comp.base64, mimeType: comp.mimeType, fileName: comp.fileName, category: key });
            if (!up || !up.ok) throw new Error((up && up.error) || 'Upload gambar gagal.');
            const saved = await WDD.apiPost('savePengaturan', { settings: { [key]: up.url } });
            if (!saved || !saved.ok) throw new Error((saved && saved.error) || 'Gagal menyimpan URL media.');
            if (saved.pengaturan) WDD.applyDataAndRender({ pengaturan: saved.pengaturan });
            WDD.toast('Media berhasil diunggah & diterapkan!', 'success');
          } catch (err) { WDD.toast(err.message || 'Gagal mengunggah gambar.', 'error'); }
          finally { fileInp.value = ''; WDD.setBtnLoading(btn, false); }
        });
      });

      document.querySelectorAll('.btn-reset-media').forEach((btn) => {
        btn.addEventListener('click', async () => {
          if (!(await WDD.confirmDialog('Hapus Media?', 'Gambar ini akan dikosongkan dari tampilan undangan.'))) return;
          await AdminModule.saveSettingsPatch({ [btn.dataset.target]: '' }, btn, 'Media berhasil direset.');
        });
      });

      // Upload Audio MP3 (Maks 4 MB)
      const btnAudio = WDD.$('btnUploadAudio');
      const fileAudio = WDD.$('file_musik_mp3');
      btnAudio.addEventListener('click', () => fileAudio.click());
      fileAudio.addEventListener('change', () => {
        const file = fileAudio.files && fileAudio.files[0];
        if (!file) return;
        if (file.size > 4 * 1024 * 1024) {
          fileAudio.value = '';
          return WDD.toast('Ukuran MP3 maksimal 4 MB sesuai batas Google Drive.', 'error');
        }
        WDD.setBtnLoading(btnAudio, true, 'Mengunggah MP3...');
        WDD.$('audioUploadStatus').textContent = `Mengunggah ${file.name}...`;
        const reader = new FileReader();
        reader.onerror = () => { WDD.setBtnLoading(btnAudio, false); WDD.toast('Gagal membaca file audio.', 'error'); };
        reader.onload = async (ev) => {
          try {
            const up = await WDD.apiPost('uploadAudio', { base64: ev.target.result, mimeType: file.type || 'audio/mpeg', fileName: file.name });
            if (!up || !up.ok) throw new Error((up && up.error) || 'Gagal upload audio.');
            WDD.$('set_musik_url').value = up.url;
            WDD.$('set_musik_sumber').value = 'upload';
            if (!WDD.$('set_musik_judul').value.trim()) WDD.$('set_musik_judul').value = file.name.replace(/\.[^.]+$/, '');
            WDD.$('audioUploadStatus').textContent = `Terunggah: ${file.name}`;
            await AdminModule.saveSettingsPatch({ musik_sumber: 'upload', musik_url: up.url, musik_judul: WDD.$('set_musik_judul').value }, btnAudio, 'File MP3 diunggah & diaktifkan!');
          } catch (err) {
            WDD.$('audioUploadStatus').textContent = 'Upload gagal.';
            WDD.toast(err.message || 'Gagal upload MP3.', 'error');
          } finally { fileAudio.value = ''; WDD.setBtnLoading(btnAudio, false); }
        };
        reader.readAsDataURL(file);
      });
    },

    bindContentCrud() {
      const WDD = window.WDD;

      // Galeri Prewedding (maks 12, kompres maks 1200px)
      WDD.$('formAddGaleri').addEventListener('submit', async (ev) => {
        ev.preventDefault();
        const fileInp = WDD.$('galFile');
        const file = fileInp.files && fileInp.files[0];
        if (!file) return WDD.toast('Pilih foto terlebih dahulu.', 'error');
        const curList = (WDD.state.data.adminData && WDD.state.data.adminData.galeriAll) || WDD.state.data.galeri || [];
        if (curList.length >= 12) return WDD.toast('Galeri sudah mencapai batas maksimal 12 foto.', 'error');

        const btn = WDD.$('btnUploadGaleri');
        WDD.setBtnLoading(btn, true, 'Kompres & Upload...');
        try {
          const comp = await WDD.compressImage(file, 1200, 0.82);
          const up = await WDD.apiPost('uploadImage', { base64: comp.base64, mimeType: comp.mimeType, fileName: comp.fileName, category: 'galeri' });
          if (!up || !up.ok) throw new Error((up && up.error) || 'Upload foto gagal.');
          const res = await WDD.apiPost('saveGaleri', {
            mode: 'upsert',
            item: { judul: WDD.$('galJudul').value.trim() || `Prewedding ${curList.length + 1}`, foto_url: up.url, urutan: curList.length + 1, aktif: true }
          });
          if (!res || !res.ok) throw new Error((res && res.error) || 'Gagal menyimpan galeri.');
          WDD.state.data.galeri = res.galeriPublic || [];
          WDD.state.data.adminData = Object.assign({}, WDD.state.data.adminData, { galeriAll: res.items || [] });
          WDD.$('galJudul').value = ''; fileInp.value = '';
          WDD.public.renderGaleriAndStory(); AdminModule.renderAdminLists();
          WDD.toast('Foto prewedding ditambahkan!', 'success');
        } catch (err) { WDD.toast(err.message || 'Gagal menambah foto.', 'error'); }
        finally { WDD.setBtnLoading(btn, false); }
      });

      // Love Story
      const btnStoryPhoto = WDD.$('btnUploadStoryFoto');
      const fileStoryPhoto = WDD.$('storyFotoFile');
      btnStoryPhoto.addEventListener('click', () => fileStoryPhoto.click());
      fileStoryPhoto.addEventListener('change', async () => {
        const file = fileStoryPhoto.files && fileStoryPhoto.files[0];
        if (!file) return;
        WDD.setBtnLoading(btnStoryPhoto, true, 'Mengunggah...');
        try {
          const comp = await WDD.compressImage(file, 1000, 0.82);
          const up = await WDD.apiPost('uploadImage', { base64: comp.base64, mimeType: comp.mimeType, fileName: comp.fileName, category: 'story' });
          if (!up || !up.ok) throw new Error((up && up.error) || 'Upload gagal.');
          WDD.$('storyFotoUrl').value = up.url;
          WDD.$('storyFotoStatus').textContent = 'Foto momen siap disimpan.';
          WDD.toast('Foto momen diunggah. Klik Simpan Momen Kisah.', 'success');
        } catch (err) { WDD.toast(err.message || 'Upload foto gagal.', 'error'); }
        finally { fileStoryPhoto.value = ''; WDD.setBtnLoading(btnStoryPhoto, false); }
      });

      const resetStoryForm = () => {
        ['storyId', 'storyTahun', 'storyJudul', 'storyCerita', 'storyFotoUrl'].forEach((id) => { WDD.$(id).value = ''; });
        WDD.$('storyUrutan').value = String((WDD.state.data.loveStory || []).length + 1);
        WDD.$('storyFotoStatus').textContent = 'Opsional, kosongkan jika hanya teks.';
      };
      WDD.$('btnResetStoryForm').addEventListener('click', resetStoryForm);

      WDD.$('formSaveStory').addEventListener('submit', async (ev) => {
        ev.preventDefault();
        const btn = WDD.$('btnSubmitStory');
        WDD.setBtnLoading(btn, true, 'Menyimpan...');
        try {
          const res = await WDD.apiPost('saveLoveStory', {
            mode: 'upsert',
            item: {
              id: WDD.$('storyId').value.trim(), tahun: WDD.$('storyTahun').value.trim(),
              judul: WDD.$('storyJudul').value.trim(), cerita: WDD.$('storyCerita').value.trim(),
              urutan: parseInt(WDD.$('storyUrutan').value, 10) || 1, foto_url: WDD.$('storyFotoUrl').value.trim()
            }
          });
          if (!res || !res.ok) throw new Error((res && res.error) || 'Gagal menyimpan kisah cinta.');
          WDD.state.data.loveStory = res.items || [];
          resetStoryForm(); WDD.public.renderGaleriAndStory(); AdminModule.renderAdminLists();
          WDD.toast('Kisah cinta disimpan!', 'success');
        } catch (err) { WDD.toast(err.message || 'Gagal menyimpan kisah.', 'error'); }
        finally { WDD.setBtnLoading(btn, false); }
      });

      // Rekening
      WDD.$('formSaveRekening').addEventListener('submit', async (ev) => {
        ev.preventDefault();
        const btn = WDD.$('btnSubmitRekening');
        WDD.setBtnLoading(btn, true, 'Menyimpan...');
        try {
          const res = await WDD.apiPost('saveRekening', {
            mode: 'upsert',
            item: { id: WDD.$('rekId').value.trim(), bank_nama: WDD.$('rekBank').value.trim(), no_rekening: WDD.$('rekNomor').value.trim(), atas_nama: WDD.$('rekNama').value.trim(), aktif: true }
          });
          if (!res || !res.ok) throw new Error((res && res.error) || 'Gagal menyimpan rekening.');
          WDD.state.data.rekening = res.rekeningPublic || [];
          WDD.state.data.adminData = Object.assign({}, WDD.state.data.adminData, { rekeningAll: res.items || [] });
          ['rekId', 'rekBank', 'rekNomor', 'rekNama'].forEach((id) => { WDD.$(id).value = ''; });
          WDD.public.renderAmplop(); AdminModule.renderAdminLists();
          WDD.toast('Rekening berhasil disimpan!', 'success');
        } catch (err) { WDD.toast(err.message || 'Gagal menyimpan rekening.', 'error'); }
        finally { WDD.setBtnLoading(btn, false); }
      });
    },

    bindRsvpModeration() {
      const WDD = window.WDD;
      WDD.$('adminRsvpFilter').addEventListener('change', () => AdminModule.renderAdminRsvpTable());
      WDD.$('adminRsvpSearch').addEventListener('input', () => AdminModule.renderAdminRsvpTable());

      WDD.$('btnExportRsvpCsv').addEventListener('click', () => {
        const list = WDD.state.data.rsvp || [];
        const stats = WDD.state.data.rsvpStats || {};
        const esc = (v) => `"${String(v === undefined || v === null ? '' : v).replace(/"/g, '""')}"`;
        const lines = [['ID', 'Waktu', 'Nama Tamu', 'Status Kehadiran', 'Jumlah Pax', 'Ucapan'].map(esc).join(',')];
        list.forEach((r) => lines.push([r.id, r.waktu, r.nama_tamu, r.status_hadir, r.jumlah_pax, r.ucapan].map(esc).join(',')));
        lines.push('');
        lines.push(['REKAP', `Hadir: ${stats.totalHadir || 0}`, `Ragu: ${stats.totalRagu || 0}`, `Tidak Hadir: ${stats.totalTidakHadir || 0}`, `Total Pax Hadir: ${stats.totalPaxHadir || 0}`, `Total Ucapan: ${list.length}`].map(esc).join(','));

        const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = `Rekap-RSVP-AsixWedding-${new Date().toISOString().slice(0, 10)}.csv`; a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        WDD.toast('File CSV Rekap RSVP diunduh!', 'success');
      });
    },

    bindWaAndQrTools() {
      const WDD = window.WDD;
      WDD.$('btnSaveWaTemplate').addEventListener('click', () => {
        AdminModule.saveSettingsPatch({ template_wa_undangan: WDD.$('waTemplateInput').value }, WDD.$('btnSaveWaTemplate'), 'Template pesan WA disimpan.');
      });

      const buildWaHref = (guestName, phoneRaw) => {
        const s = WDD.state.data.pengaturan || {};
        const link = WDD.buildBaseInvitationUrl(guestName);
        const tpl = WDD.$('waTemplateInput').value || s.template_wa_undangan || 'Halo {nama_tamu}, buka undangan kami di {link_undangan}';
        const text = tpl.replace(/\{nama_tamu\}/gi, guestName).replace(/\{tanggal_acara\}/gi, s.tanggal_tampil || '').replace(/\{link_undangan\}/gi, link);
        const phone = phoneRaw ? WDD.formatWaNumber(phoneRaw) : '';
        return { link, waUrl: phone ? `https://wa.me/${phone}?text=${encodeURIComponent(text)}` : `https://wa.me/?text=${encodeURIComponent(text)}` };
      };

      WDD.$('btnGenWaSingle').addEventListener('click', () => {
        const name = WDD.$('waSingleName').value.trim();
        if (!name) return WDD.toast('Masukkan nama tamu terlebih dahulu.', 'error');
        window.open(buildWaHref(name, WDD.$('waSinglePhone').value.trim()).waUrl, '_blank', 'noopener');
      });

      WDD.$('btnCopyWaSingleLink').addEventListener('click', () => {
        const name = WDD.$('waSingleName').value.trim();
        if (!name) return WDD.toast('Masukkan nama tamu terlebih dahulu.', 'error');
        WDD.copyText(WDD.buildBaseInvitationUrl(name), `Link untuk ${name}`);
      });

      WDD.$('btnGenWaBulk').addEventListener('click', () => {
        const rawLines = WDD.$('waBulkNames').value.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
        if (!rawLines.length) return WDD.toast('Masukkan minimal 1 nama tamu (pisahkan baris baru).', 'error');

        WDD.$('waBulkCount').textContent = String(rawLines.length);
        WDD.$('waBulkResultsCard').classList.remove('hidden');
        const listEl = WDD.$('waBulkResultsList');
        listEl.innerHTML = rawLines.map((line) => {
          const [name, phone = ''] = line.split('|').map((p) => p.trim());
          const { link, waUrl } = buildWaHref(name, phone);
          return `<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:10px 12px;border-radius:10px;border:1px solid var(--border);background:var(--surface-elevated);">
            <div><strong>${WDD.escapeHtml(name)}</strong>${phone ? `<span class="section-sub" style="margin-left:6px;">(${WDD.escapeHtml(phone)})</span>` : ''}</div>
            <div style="display:flex;gap:6px;"><a class="btn btn-primary btn-sm" href="${waUrl}" target="_blank" rel="noopener">Kirim WA</a><button class="btn btn-outline btn-sm btn-copy-bulk" data-link="${WDD.escapeHtml(link)}" data-name="${WDD.escapeHtml(name)}" type="button">Salin Link</button></div>
          </div>`;
        }).join('');
        listEl.querySelectorAll('.btn-copy-bulk').forEach((btn) => btn.addEventListener('click', () => WDD.copyText(btn.dataset.link, `Link ${btn.dataset.name}`)));
      });

      WDD.$('btnDownloadAdminQr').addEventListener('click', () => WDD.downloadQrCard('adminQrCanvas'));
    },

    bindPasswordForm() {
      const WDD = window.WDD;
      WDD.$('formChangePassword').addEventListener('submit', async (ev) => {
        ev.preventDefault();
        const oldPassword = WDD.$('oldPassInput').value;
        const newPassword = WDD.$('newPassInput').value;
        if (newPassword !== WDD.$('confirmPassInput').value) return WDD.toast('Konfirmasi password baru tidak cocok.', 'error');
        const btn = WDD.$('btnChangePassword');
        WDD.setBtnLoading(btn, true, 'Menyimpan...');
        try {
          const res = await WDD.apiPost('changePassword', { oldPassword, newPassword });
          if (!res || !res.ok) throw new Error((res && res.error) || 'Gagal mengubah password.');
          ['oldPassInput', 'newPassInput', 'confirmPassInput'].forEach((id) => { WDD.$(id).value = ''; });
          WDD.toast(res.message || 'Password admin diubah!', 'success');
        } catch (err) { WDD.toast(err.message || 'Gagal mengubah password.', 'error'); }
        finally { WDD.setBtnLoading(btn, false); }
      });
    },

    renderAdminDashboard() {
      const WDD = window.WDD;
      const s = WDD.state.data.pengaturan || {};
      fillSettingsByKeys(IDENTITAS_KEYS, s);
      fillSettingsByKeys(ACARA_KEYS, s);
      fillSettingsByKeys(TAMPILAN_KEYS, s);
      fillSettingsByKeys(AMPLOP_KEYS, s);
      ['logo_url', 'cover_foto_url', 'pria_foto_url', 'wanita_foto_url', 'qris_url'].forEach((k) => {
        const img = WDD.$(`prev_${k}`); if (img) img.src = s[k] || '/icon-192.png';
      });
      activePresetSlug = s.theme_preset || 'royal-navy-gold';
      document.querySelectorAll('#themePresetGrid .preset-btn').forEach((b) => b.classList.toggle('active', b.dataset.preset === activePresetSlug));
      WDD.$('waTemplateInput').value = s.template_wa_undangan || '';
      const stats = WDD.state.data.rsvpStats || {};
      const presetLabels = {
        'royal-navy-gold': 'Royal Navy & Gold',
        'emerald-sage-gold': 'Emerald Sage Gold',
        'maroon-classic-gold': 'Maroon Classic Gold',
        'champagne-ivory': 'Champagne Ivory',
        'midnight-plum-gold': 'Midnight Plum Gold'
      };
      if (WDD.$('kpiHadirCount')) WDD.$('kpiHadirCount').textContent = `${stats.totalHadir || 0} Tamu`;
      if (WDD.$('kpiHadirPax')) WDD.$('kpiHadirPax').textContent = `Total ${stats.totalPaxHadir || 0} Pax terkonfirmasi`;
      if (WDD.$('kpiUcapanCount')) WDD.$('kpiUcapanCount').textContent = `${(WDD.state.data.rsvp || []).length} Pesan`;
      if (WDD.$('kpiThemeName')) WDD.$('kpiThemeName').textContent = presetLabels[activePresetSlug] || 'Custom Tema';
      if (WDD.$('kpiFontAnim')) WDD.$('kpiFontAnim').textContent = `${s.font_kaligrafi || 'Great Vibes'} • ${s.hero_animation || 'fade-slide'}`;
      if (WDD.$('kpiMusicTitle')) WDD.$('kpiMusicTitle').textContent = s.musik_judul || 'Preset Romantis';

      WDD.updateAdminAuthUI();
      AdminModule.renderAdminLists();
      AdminModule.renderAdminRsvpTable();
      WDD.renderQrCard('adminQrCanvas');
    },

    renderAdminLists() {
      const WDD = window.WDD;
      const galeriAll = (WDD.state.data.adminData && WDD.state.data.adminData.galeriAll) || WDD.state.data.galeri || [];
      const galEl = WDD.$('adminGaleriList');
      galEl.innerHTML = galeriAll.length ? galeriAll.map((g) => `
        <div class="card-solid" style="margin:0;padding:12px;">
          <img src="${WDD.escapeHtml(g.foto_url)}" alt="${WDD.escapeHtml(g.judul)}" style="width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:10px;margin-bottom:8px;">
          <p style="margin:0 0 8px;font-weight:700;font-size:0.84rem;">${WDD.escapeHtml(g.judul)}</p>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button class="btn btn-outline btn-sm btn-toggle-gal" data-id="${WDD.escapeHtml(g.id)}" type="button">${g.aktif ? 'Sembunyikan' : 'Tampilkan'}</button>
            <button class="btn btn-danger btn-sm btn-del-gal" data-id="${WDD.escapeHtml(g.id)}" type="button">Hapus</button>
          </div>
        </div>`).join('') : '<p class="section-sub">Belum ada foto galeri.</p>';

      galEl.querySelectorAll('.btn-toggle-gal').forEach((btn) => btn.addEventListener('click', async () => {
        const item = galeriAll.find((x) => x.id === btn.dataset.id); if (!item) return;
        const res = await WDD.apiPost('saveGaleri', { mode: 'upsert', item: Object.assign({}, item, { aktif: !item.aktif }) });
        if (res && res.ok) {
          WDD.state.data.galeri = res.galeriPublic || [];
          WDD.state.data.adminData = Object.assign({}, WDD.state.data.adminData, { galeriAll: res.items || [] });
          WDD.public.renderGaleriAndStory(); AdminModule.renderAdminLists(); WDD.toast('Status foto diperbarui.', 'success');
        }
      }));
      galEl.querySelectorAll('.btn-del-gal').forEach((btn) => btn.addEventListener('click', async () => {
        if (!(await WDD.confirmDialog('Hapus Foto Galeri?', 'Foto ini akan dihapus dari daftar galeri.'))) return;
        const res = await WDD.apiPost('saveGaleri', { mode: 'delete', id: btn.dataset.id });
        if (res && res.ok) {
          WDD.state.data.galeri = res.galeriPublic || [];
          WDD.state.data.adminData = Object.assign({}, WDD.state.data.adminData, { galeriAll: res.items || [] });
          WDD.public.renderGaleriAndStory(); AdminModule.renderAdminLists(); WDD.toast('Foto galeri dihapus.', 'success');
        }
      }));

      // Love Story
      const stories = WDD.state.data.loveStory || [];
      const stEl = WDD.$('adminStoryList');
      stEl.innerHTML = stories.length ? stories.map((st) => `
        <div class="wish-card" style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap;">
          <div><strong>${WDD.escapeHtml(st.tahun)} — ${WDD.escapeHtml(st.judul)}</strong><p class="section-sub">${WDD.escapeHtml(st.cerita)}</p></div>
          <div style="display:flex;gap:6px;">
            <button class="btn btn-outline btn-sm btn-edit-story" data-id="${WDD.escapeHtml(st.id)}" type="button">Edit</button>
            <button class="btn btn-danger btn-sm btn-del-story" data-id="${WDD.escapeHtml(st.id)}" type="button">Hapus</button>
          </div>
        </div>`).join('') : '<p class="section-sub">Belum ada kisah cinta (blok otomatis tersembunyi di publik).</p>';

      stEl.querySelectorAll('.btn-edit-story').forEach((btn) => btn.addEventListener('click', () => {
        const item = stories.find((x) => x.id === btn.dataset.id); if (!item) return;
        WDD.$('storyId').value = item.id; WDD.$('storyTahun').value = item.tahun;
        WDD.$('storyJudul').value = item.judul; WDD.$('storyCerita').value = item.cerita;
        WDD.$('storyUrutan').value = item.urutan; WDD.$('storyFotoUrl').value = item.foto_url || '';
        WDD.$('storyFotoStatus').textContent = item.foto_url ? 'Foto momen sudah terpasang.' : 'Belum ada foto.';
      }));
      stEl.querySelectorAll('.btn-del-story').forEach((btn) => btn.addEventListener('click', async () => {
        if (!(await WDD.confirmDialog('Hapus Kisah Cinta?', 'Momen ini akan dihapus dari timeline.'))) return;
        const res = await WDD.apiPost('saveLoveStory', { mode: 'delete', id: btn.dataset.id });
        if (res && res.ok) { WDD.state.data.loveStory = res.items || []; WDD.public.renderGaleriAndStory(); AdminModule.renderAdminLists(); WDD.toast('Kisah cinta dihapus.', 'success'); }
      }));

      // Rekening
      const rekAll = (WDD.state.data.adminData && WDD.state.data.adminData.rekeningAll) || WDD.state.data.rekening || [];
      const rekEl = WDD.$('adminRekeningList');
      rekEl.innerHTML = rekAll.length ? rekAll.map((r) => `
        <div class="wish-card" style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
          <div><strong>${WDD.escapeHtml(r.bank_nama)} — ${WDD.escapeHtml(r.no_rekening)}</strong><div class="section-sub">a.n. ${WDD.escapeHtml(r.atas_nama)} (${r.aktif ? 'Aktif' : 'Nonaktif'})</div></div>
          <div style="display:flex;gap:6px;">
            <button class="btn btn-outline btn-sm btn-toggle-rek" data-id="${WDD.escapeHtml(r.id)}" type="button">${r.aktif ? 'Nonaktifkan' : 'Aktifkan'}</button>
            <button class="btn btn-danger btn-sm btn-del-rek" data-id="${WDD.escapeHtml(r.id)}" type="button">Hapus</button>
          </div>
        </div>`).join('') : '<p class="section-sub">Belum ada rekening terdaftar.</p>';

      rekEl.querySelectorAll('.btn-toggle-rek').forEach((btn) => btn.addEventListener('click', async () => {
        const item = rekAll.find((x) => x.id === btn.dataset.id); if (!item) return;
        const res = await WDD.apiPost('saveRekening', { mode: 'upsert', item: Object.assign({}, item, { aktif: !item.aktif }) });
        if (res && res.ok) {
          WDD.state.data.rekening = res.rekeningPublic || [];
          WDD.state.data.adminData = Object.assign({}, WDD.state.data.adminData, { rekeningAll: res.items || [] });
          WDD.public.renderAmplop(); AdminModule.renderAdminLists(); WDD.toast('Status rekening diperbarui.', 'success');
        }
      }));
      rekEl.querySelectorAll('.btn-del-rek').forEach((btn) => btn.addEventListener('click', async () => {
        if (!(await WDD.confirmDialog('Hapus Rekening?', 'Rekening ini akan dihapus dari amplop digital.'))) return;
        const res = await WDD.apiPost('saveRekening', { mode: 'delete', id: btn.dataset.id });
        if (res && res.ok) {
          WDD.state.data.rekening = res.rekeningPublic || [];
          WDD.state.data.adminData = Object.assign({}, WDD.state.data.adminData, { rekeningAll: res.items || [] });
          WDD.public.renderAmplop(); AdminModule.renderAdminLists(); WDD.toast('Rekening dihapus.', 'success');
        }
      }));
    },

    renderAdminRsvpTable() {
      const WDD = window.WDD;
      const all = WDD.state.data.rsvp || [];
      const stats = WDD.state.data.rsvpStats || {};
      const filter = WDD.$('adminRsvpFilter').value;
      const q = WDD.$('adminRsvpSearch').value.trim().toLowerCase();

      WDD.$('adminRsvpSummary').textContent =
        `Total ${all.length} ucapan • Hadir: ${stats.totalHadir || 0} (${stats.totalPaxHadir || 0} pax) • Ragu: ${stats.totalRagu || 0} • Tidak Hadir: ${stats.totalTidakHadir || 0}`;

      const filtered = all.filter((r) => (filter === 'Semua' || r.status_hadir === filter) && (!q || `${r.nama_tamu} ${r.ucapan}`.toLowerCase().includes(q)));
      const tbody = WDD.$('adminRsvpTableBody');
      if (!filtered.length) {
        tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;color:var(--text-muted);">Tidak ada data RSVP yang cocok.</td></tr>';
        return;
      }

      tbody.innerHTML = filtered.map((r) => `
        <tr>
          <td><strong>${WDD.escapeHtml(r.nama_tamu)}</strong><div class="wish-time">${WDD.escapeHtml(r.id)}</div></td>
          <td>${WDD.escapeHtml(r.status_hadir)}</td>
          <td>${r.jumlah_pax}</td>
          <td style="max-width:300px;white-space:pre-line;">${WDD.escapeHtml(r.ucapan)}</td>
          <td style="white-space:nowrap;">${WDD.escapeHtml(r.waktu)}</td>
          <td><button class="btn btn-danger btn-sm btn-del-rsvp" data-id="${WDD.escapeHtml(r.id)}" type="button">Hapus</button></td>
        </tr>`).join('');

      tbody.querySelectorAll('.btn-del-rsvp').forEach((btn) => btn.addEventListener('click', async () => {
        if (!(await WDD.confirmDialog('Hapus Ucapan/RSVP?', 'Data tamu ini akan dihapus permanen dari Google Sheet.'))) return;
        WDD.setBtnLoading(btn, true, '...');
        try {
          const res = await WDD.apiPost('deleteRsvp', { id: btn.dataset.id });
          if (!res || !res.ok) throw new Error((res && res.error) || 'Gagal menghapus RSVP.');
          WDD.state.data.rsvp = res.rsvp || [];
          WDD.state.data.rsvpStats = res.rsvpStats || WDD.state.data.rsvpStats;
          WDD.public.renderRsvp(); AdminModule.renderAdminRsvpTable();
          WDD.toast('Data RSVP/ucapan berhasil dihapus.', 'success');
        } catch (err) { WDD.toast(err.message || 'Gagal menghapus RSVP.', 'error'); WDD.setBtnLoading(btn, false); }
      }));
    }
  };

  if (window.WDD) window.WDD.admin = AdminModule;
})();
