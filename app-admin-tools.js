/* ============================================================================
 * ASIX WEDDING DIGITAL (ASX-WDD) v2.0 — app-admin-tools.js
 * CRUD Galeri (Maks 12), CRUD Love Story, Moderasi RSVP + Hapus Massal +
 * Export CSV Browser, CRUD Rekening Amplop, Generator WA Satuan/Massal,
 * & Ubah Password Admin
 * ============================================================================ */

(function () {
  'use strict';

  function renderAdminToolsLists() {
    renderAdminGaleriList();
    renderAdminStoryList();
    renderAdminRsvpTable();
    renderAdminRekeningList();
  }

  /* ======================= 1. GALERI CRUD ======================= */
  function renderAdminGaleriList() {
    const { AppState, escapeHtml } = window.AsixCore;
    const list = AppState.galeriAll.length ? AppState.galeriAll : AppState.galeri;
    const box = document.getElementById('adminGaleriList');
    if (!box) return;
    if (!list.length) {
      box.innerHTML = '<p class="text-muted">Belum ada foto galeri.</p>';
      return;
    }
    box.innerHTML = list.map((g) => `
      <div class="wa-queue-item" style="margin-bottom:0.5rem">
        <div class="flex-row">
          <img src="${escapeHtml(g.foto_url)}" alt="${escapeHtml(g.judul)}" class="upload-thumb" style="width:48px;height:48px" loading="lazy" />
          <div>
            <strong>#${g.urutan} ${escapeHtml(g.judul)}</strong>
            <div class="text-muted">${g.aktif ? 'Aktif di Publik' : 'Tersembunyi'}</div>
          </div>
        </div>
        <div class="flex-row">
          <button type="button" class="btn-outline" data-edit-gal="${escapeHtml(g.id)}">Edit</button>
          <button type="button" class="btn-danger" data-del-gal="${escapeHtml(g.id)}">Hapus</button>
        </div>
      </div>`).join('');
  }

  function resetGaleriForm() {
    document.getElementById('gal_id').value = '';
    document.getElementById('gal_foto_url').value = '';
    document.getElementById('gal_judul').value = '';
    document.getElementById('gal_urutan').value = String((window.AsixCore.AppState.galeriAll.length || 0) + 1);
    document.getElementById('gal_aktif').value = 'true';
    document.getElementById('prev_galeri_foto').src = '/icon-192.png';
  }

  /* ======================= 2. LOVE STORY CRUD ======================= */
  function renderAdminStoryList() {
    const { AppState, escapeHtml } = window.AsixCore;
    const box = document.getElementById('adminStoryList');
    if (!box) return;
    if (!AppState.loveStory.length) {
      box.innerHTML = '<p class="text-muted">Belum ada kisah cinta.</p>';
      return;
    }
    box.innerHTML = AppState.loveStory.map((st) => `
      <div class="wa-queue-item" style="margin-bottom:0.5rem">
        <div>
          <strong>#${st.urutan} [${escapeHtml(st.tahun || '-')}] ${escapeHtml(st.judul)}</strong>
          <div class="text-muted">${escapeHtml(st.cerita.slice(0, 90))}${st.cerita.length > 90 ? '...' : ''}</div>
        </div>
        <div class="flex-row">
          <button type="button" class="btn-outline" data-edit-story="${escapeHtml(st.id)}">Edit</button>
          <button type="button" class="btn-danger" data-del-story="${escapeHtml(st.id)}">Hapus</button>
        </div>
      </div>`).join('');
  }

  function resetStoryForm() {
    document.getElementById('str_id').value = '';
    document.getElementById('str_foto_url').value = '';
    document.getElementById('str_tahun').value = '';
    document.getElementById('str_judul').value = '';
    document.getElementById('str_cerita').value = '';
    document.getElementById('str_urutan').value = String((window.AsixCore.AppState.loveStory.length || 0) + 1);
    document.getElementById('prev_story_foto').src = '/icon-192.png';
  }

  /* ======================= 3. MODERASI RSVP & EXPORT CSV ======================= */
  function getFilteredRsvp() {
    const q = (document.getElementById('adminRsvpSearch')?.value || '').trim().toLowerCase();
    const st = document.getElementById('adminRsvpFilter')?.value || 'ALL';
    return window.AsixCore.AppState.rsvp.filter((it) => {
      if (st !== 'ALL' && it.status_hadir !== st) return false;
      if (q && !(it.nama_tamu.toLowerCase().includes(q) || it.ucapan.toLowerCase().includes(q))) return false;
      return true;
    });
  }

  function renderAdminRsvpTable() {
    const { escapeHtml } = window.AsixCore;
    const tbody = document.getElementById('adminRsvpTbody');
    if (!tbody) return;
    const rows = getFilteredRsvp();
    if (!rows.length) {
      tbody.innerHTML = '<tr><td colspan="7" class="text-muted" style="text-align:center">Tidak ada data RSVP sesuai filter.</td></tr>';
      return;
    }
    tbody.innerHTML = rows.map((r) => `
      <tr>
        <td class="is-sticky-col"><input type="checkbox" class="rsvp-row-chk" value="${escapeHtml(r.id)}" /></td>
        <td><strong>${escapeHtml(r.nama_tamu)}</strong></td>
        <td>${escapeHtml(r.status_hadir)}</td>
        <td>${r.jumlah_pax}</td>
        <td>${escapeHtml(r.ucapan)}</td>
        <td class="text-muted">${escapeHtml(r.waktu)}</td>
        <td><button type="button" class="btn-danger" data-del-rsvp="${escapeHtml(r.id)}">Hapus</button></td>
      </tr>`).join('');
  }

  function exportRsvpCsv() {
    const { AppState, showToast } = window.AsixCore;
    if (!AppState.rsvp.length) return showToast('Belum ada data RSVP untuk diexport.', 'error');
    const esc = (v) => `"${String(v === undefined || v === null ? '' : v).replace(/"/g, '""')}"`;
    const header = ['ID', 'Waktu', 'Nama Tamu', 'Status Hadir', 'Jumlah Pax', 'Ucapan'];
    const lines = [header.map(esc).join(',')];
    AppState.rsvp.forEach((r) => {
      lines.push([r.id, r.waktu, r.nama_tamu, r.status_hadir, r.jumlah_pax, r.ucapan].map(esc).join(','));
    });
    const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `RSVP-Asix-Wedding-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast('File CSV RSVP berhasil diunduh!', 'success');
  }

  /* ======================= 4. REKENING CRUD ======================= */
  function renderAdminRekeningList() {
    const { AppState, escapeHtml } = window.AsixCore;
    const list = AppState.rekeningAll.length ? AppState.rekeningAll : AppState.rekening;
    const box = document.getElementById('adminRekeningList');
    if (!box) return;
    if (!list.length) {
      box.innerHTML = '<p class="text-muted">Belum ada rekening terdaftar.</p>';
      return;
    }
    box.innerHTML = list.map((r) => `
      <div class="wa-queue-item" style="margin-bottom:0.5rem">
        <div>
          <strong>${escapeHtml(r.bank_nama)} — ${escapeHtml(r.no_rekening)}</strong>
          <div class="text-muted">a.n. ${escapeHtml(r.atas_nama)} • ${r.aktif ? 'Aktif' : 'Nonaktif'}</div>
        </div>
        <div class="flex-row">
          <button type="button" class="btn-outline" data-edit-rek="${escapeHtml(r.id)}">Edit</button>
          <button type="button" class="btn-danger" data-del-rek="${escapeHtml(r.id)}">Hapus</button>
        </div>
      </div>`).join('');
  }

  function resetRekeningForm() {
    document.getElementById('rek_id').value = '';
    document.getElementById('rek_bank_nama').value = '';
    document.getElementById('rek_no_rekening').value = '';
    document.getElementById('rek_atas_nama').value = '';
    document.getElementById('rek_aktif').value = 'true';
  }

  /* ======================= 5. GENERATOR WA SATUAN & MASSAL ======================= */
  function generateWaInvitationQueue() {
    const { AppState, escapeHtml, getShareBaseLink, formatWaUrl, showToast } = window.AsixCore;
    const rawLines = (document.getElementById('waBulkGuestList')?.value || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const queueBox = document.getElementById('waGeneratedQueue');
    if (!queueBox) return;
    if (!rawLines.length) return showToast('Masukkan minimal 1 nama tamu terlebih dahulu.', 'error');

    const tpl = document.getElementById('set_template_wa_undangan')?.value || AppState.pengaturan.template_wa_undangan || 'Halo {nama_tamu}, buka undangan: {link_undangan}';
    const tanggal = AppState.pengaturan.tanggal_tampil || '';

    queueBox.innerHTML = rawLines.map((line, idx) => {
      const parts = line.split('|').map((p) => p.trim());
      const name = parts[0];
      const phone = parts[1] || '';
      const link = getShareBaseLink(name);
      const msg = tpl
        .replace(/\{nama_tamu\}/gi, name)
        .replace(/\{tanggal_acara\}/gi, tanggal)
        .replace(/\{link_undangan\}/gi, link);
      const waHref = phone ? formatWaUrl(phone, msg) : `https://wa.me/?text=${encodeURIComponent(msg)}`;
      return `
        <div class="wa-queue-item">
          <div>
            <strong>${idx + 1}. ${escapeHtml(name)}</strong>
            ${phone ? `<span class="text-muted"> (${escapeHtml(phone)})</span>` : ''}
            <div class="text-muted" style="word-break:break-all">${escapeHtml(link)}</div>
          </div>
          <div class="flex-row">
            <a href="${waHref}" target="_blank" rel="noopener noreferrer" class="btn-gold">Kirim WA</a>
            <button type="button" class="btn-outline" data-copy-val="${escapeHtml(msg)}" data-copy-lbl="Pesan untuk ${escapeHtml(name)} disalin!">Salin Pesan</button>
          </div>
        </div>`;
    }).join('');
    showToast(`${rawLines.length} antrian undangan WA siap dikirim!`, 'success');
  }

  /* ======================= INIT ADMIN TOOLS EVENTS ======================= */
  function initAdminTools() {
    const { AppState, AsixAdapter, compressImageFile, showToast, askConfirm, copyText, getShareBaseLink } = window.AsixCore;

    // Quick summary actions
    document.getElementById('btnQuickCopyLink')?.addEventListener('click', () => copyText(getShareBaseLink(''), 'Link undangan utama disalin!'));
    document.getElementById('btnQuickExportCsv')?.addEventListener('click', exportRsvpCsv);
    document.getElementById('btnExportCsv')?.addEventListener('click', exportRsvpCsv);

    // Upload Foto Galeri (1200px compress)
    document.getElementById('file_galeri_foto')?.addEventListener('change', async (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      showToast('Mengompres & mengunggah foto galeri...', 'info');
      try {
        const comp = await compressImageFile(file, 1200, 0.84);
        const up = await AsixAdapter.uploadImage(comp.base64, comp.mimeType, comp.fileName, 'galeri');
        if (window.handleAdminUnauthorized(up)) return;
        if (!up || !up.ok || !up.url) throw new Error(up?.error || 'Upload galeri gagal.');
        document.getElementById('gal_foto_url').value = up.url;
        document.getElementById('prev_galeri_foto').src = up.url;
        showToast('Foto terunggah! Klik Simpan Foto Galeri.', 'success');
      } catch (err) {
        showToast(err.message || 'Gagal upload foto.', 'error');
      } finally {
        e.target.value = '';
      }
    });

    // Save Galeri Form
    document.getElementById('formAdminGaleri')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const foto_url = document.getElementById('gal_foto_url').value.trim();
      if (!foto_url) return showToast('Unggah foto terlebih dahulu.', 'error');
      const btn = document.getElementById('btnSaveGaleri');
      if (btn) btn.disabled = true;
      try {
        const res = await AsixAdapter.saveGaleri({
          mode: 'upsert',
          item: {
            id: document.getElementById('gal_id').value.trim(),
            judul: document.getElementById('gal_judul').value.trim(),
            urutan: parseInt(document.getElementById('gal_urutan').value, 10) || 1,
            foto_url,
            aktif: document.getElementById('gal_aktif').value === 'true'
          }
        });
        if (window.handleAdminUnauthorized(res)) return;
        if (!res || !res.ok) throw new Error(res?.error || 'Gagal menyimpan galeri.');
        AppState.galeriAll = res.items || [];
        AppState.galeri = res.galeriPublic || AppState.galeriAll.filter((x) => x.aktif);
        resetGaleriForm();
        window.renderAdminDashboard();
        if (typeof window.renderPublicView === 'function') window.renderPublicView();
        showToast('Foto galeri disimpan!', 'success');
      } catch (err) {
        showToast(err.message || 'Gagal menyimpan galeri.', 'error');
      } finally {
        if (btn) btn.disabled = false;
      }
    });
    document.getElementById('btnResetGaleriForm')?.addEventListener('click', resetGaleriForm);

    // Upload Foto Story
    document.getElementById('file_story_foto')?.addEventListener('change', async (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      showToast('Mengunggah foto kisah cinta...', 'info');
      try {
        const comp = await compressImageFile(file, 900, 0.84);
        const up = await AsixAdapter.uploadImage(comp.base64, comp.mimeType, comp.fileName, 'story');
        if (window.handleAdminUnauthorized(up)) return;
        if (!up || !up.ok || !up.url) throw new Error(up?.error || 'Upload gagal.');
        document.getElementById('str_foto_url').value = up.url;
        document.getElementById('prev_story_foto').src = up.url;
        showToast('Foto kisah terunggah!', 'success');
      } catch (err) {
        showToast(err.message || 'Gagal upload foto kisah.', 'error');
      } finally {
        e.target.value = '';
      }
    });

    document.getElementById('btnClearStoryPhoto')?.addEventListener('click', () => {
      document.getElementById('str_foto_url').value = '';
      document.getElementById('prev_story_foto').src = '/icon-192.png';
    });

    // Save Love Story Form
    document.getElementById('formAdminStory')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = document.getElementById('btnSaveStory');
      if (btn) btn.disabled = true;
      try {
        const res = await AsixAdapter.saveLoveStory({
          mode: 'upsert',
          item: {
            id: document.getElementById('str_id').value.trim(),
            urutan: parseInt(document.getElementById('str_urutan').value, 10) || 1,
            tahun: document.getElementById('str_tahun').value.trim(),
            judul: document.getElementById('str_judul').value.trim(),
            cerita: document.getElementById('str_cerita').value.trim(),
            foto_url: document.getElementById('str_foto_url').value.trim()
          }
        });
        if (window.handleAdminUnauthorized(res)) return;
        if (!res || !res.ok) throw new Error(res?.error || 'Gagal menyimpan kisah.');
        AppState.loveStory = res.items || [];
        resetStoryForm();
        window.renderAdminDashboard();
        if (typeof window.renderPublicView === 'function') window.renderPublicView();
        showToast('Kisah cinta disimpan!', 'success');
      } catch (err) {
        showToast(err.message || 'Gagal menyimpan kisah.', 'error');
      } finally {
        if (btn) btn.disabled = false;
      }
    });
    document.getElementById('btnResetStoryForm')?.addEventListener('click', resetStoryForm);

    // Save Rekening Form
    document.getElementById('formAdminRekening')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = document.getElementById('btnSaveRekening');
      if (btn) btn.disabled = true;
      try {
        const res = await AsixAdapter.saveRekening({
          mode: 'upsert',
          item: {
            id: document.getElementById('rek_id').value.trim(),
            bank_nama: document.getElementById('rek_bank_nama').value.trim(),
            no_rekening: document.getElementById('rek_no_rekening').value.trim(),
            atas_nama: document.getElementById('rek_atas_nama').value.trim(),
            aktif: document.getElementById('rek_aktif').value === 'true'
          }
        });
        if (window.handleAdminUnauthorized(res)) return;
        if (!res || !res.ok) throw new Error(res?.error || 'Gagal menyimpan rekening.');
        AppState.rekeningAll = res.items || [];
        AppState.rekening = res.rekeningPublic || AppState.rekeningAll.filter((x) => x.aktif);
        resetRekeningForm();
        window.renderAdminDashboard();
        if (typeof window.renderPublicView === 'function') window.renderPublicView();
        showToast('Rekening amplop disimpan!', 'success');
      } catch (err) {
        showToast(err.message || 'Gagal menyimpan rekening.', 'error');
      } finally {
        if (btn) btn.disabled = false;
      }
    });
    document.getElementById('btnResetRekForm')?.addEventListener('click', resetRekeningForm);

    // RSVP Filter, Select All, Bulk Delete
    document.getElementById('adminRsvpSearch')?.addEventListener('input', renderAdminRsvpTable);
    document.getElementById('adminRsvpFilter')?.addEventListener('change', renderAdminRsvpTable);
    document.getElementById('chkAllRsvp')?.addEventListener('change', (e) => {
      document.querySelectorAll('.rsvp-row-chk').forEach((chk) => { chk.checked = e.target.checked; });
    });

    document.getElementById('btnBulkDeleteRsvp')?.addEventListener('click', async () => {
      const ids = Array.from(document.querySelectorAll('.rsvp-row-chk:checked')).map((c) => c.value);
      if (!ids.length) return showToast('Centang minimal 1 data RSVP untuk dihapus.', 'error');
      const ok = await askConfirm('Hapus RSVP Terpilih?', `Yakin menghapus ${ids.length} data RSVP/ucapan?`);
      if (!ok) return;
      try {
        const res = await AsixAdapter.deleteRsvp({ ids });
        if (window.handleAdminUnauthorized(res)) return;
        if (!res || !res.ok) throw new Error(res?.error || 'Gagal menghapus.');
        AppState.rsvp = res.rsvp || [];
        AppState.rsvpStats = res.rsvpStats || AppState.rsvpStats;
        document.getElementById('chkAllRsvp').checked = false;
        window.renderAdminDashboard();
        if (typeof window.renderRsvpPublic === 'function') window.renderRsvpPublic();
        showToast(res.message || 'Data RSVP dihapus.', 'success');
      } catch (err) {
        showToast(err.message || 'Gagal menghapus RSVP.', 'error');
      }
    });

    // Delegated Edit/Delete for Galeri, Story, Rekening, Single RSVP
    document.addEventListener('click', async (e) => {
      const editGal = e.target.closest('[data-edit-gal]');
      if (editGal) {
        const id = editGal.getAttribute('data-edit-gal');
        const item = (AppState.galeriAll.length ? AppState.galeriAll : AppState.galeri).find((x) => x.id === id);
        if (item) {
          document.getElementById('gal_id').value = item.id;
          document.getElementById('gal_foto_url').value = item.foto_url;
          document.getElementById('gal_judul').value = item.judul;
          document.getElementById('gal_urutan').value = item.urutan;
          document.getElementById('gal_aktif').value = item.aktif ? 'true' : 'false';
          document.getElementById('prev_galeri_foto').src = item.foto_url;
        }
      }

      const delGal = e.target.closest('[data-del-gal]');
      if (delGal) {
        if (!(await askConfirm('Hapus Foto Galeri?', 'Foto ini akan dihapus dari daftar galeri undangan.'))) return;
        const res = await AsixAdapter.saveGaleri({ mode: 'delete', id: delGal.getAttribute('data-del-gal') });
        if (window.handleAdminUnauthorized(res)) return;
        if (res && res.ok) {
          AppState.galeriAll = res.items || [];
          AppState.galeri = res.galeriPublic || [];
          window.renderAdminDashboard();
          if (typeof window.renderPublicView === 'function') window.renderPublicView();
          showToast('Foto galeri dihapus.', 'success');
        }
      }

      const editStr = e.target.closest('[data-edit-story]');
      if (editStr) {
        const item = AppState.loveStory.find((x) => x.id === editStr.getAttribute('data-edit-story'));
        if (item) {
          document.getElementById('str_id').value = item.id;
          document.getElementById('str_tahun').value = item.tahun;
          document.getElementById('str_judul').value = item.judul;
          document.getElementById('str_cerita').value = item.cerita;
          document.getElementById('str_urutan').value = item.urutan;
          document.getElementById('str_foto_url').value = item.foto_url || '';
          document.getElementById('prev_story_foto').src = item.foto_url || '/icon-192.png';
        }
      }

      const delStr = e.target.closest('[data-del-story]');
      if (delStr) {
        if (!(await askConfirm('Hapus Kisah Cinta?', 'Babak kisah ini akan dihapus permanen.'))) return;
        const res = await AsixAdapter.saveLoveStory({ mode: 'delete', id: delStr.getAttribute('data-del-story') });
        if (window.handleAdminUnauthorized(res)) return;
        if (res && res.ok) {
          AppState.loveStory = res.items || [];
          window.renderAdminDashboard();
          if (typeof window.renderPublicView === 'function') window.renderPublicView();
          showToast('Kisah cinta dihapus.', 'success');
        }
      }

      const editRek = e.target.closest('[data-edit-rek]');
      if (editRek) {
        const item = (AppState.rekeningAll.length ? AppState.rekeningAll : AppState.rekening).find((x) => x.id === editRek.getAttribute('data-edit-rek'));
        if (item) {
          document.getElementById('rek_id').value = item.id;
          document.getElementById('rek_bank_nama').value = item.bank_nama;
          document.getElementById('rek_no_rekening').value = item.no_rekening;
          document.getElementById('rek_atas_nama').value = item.atas_nama;
          document.getElementById('rek_aktif').value = item.aktif ? 'true' : 'false';
        }
      }

      const delRek = e.target.closest('[data-del-rek]');
      if (delRek) {
        if (!(await askConfirm('Hapus Rekening?', 'Rekening ini akan dihapus dari Amplop Digital.'))) return;
        const res = await AsixAdapter.saveRekening({ mode: 'delete', id: delRek.getAttribute('data-del-rek') });
        if (window.handleAdminUnauthorized(res)) return;
        if (res && res.ok) {
          AppState.rekeningAll = res.items || [];
          AppState.rekening = res.rekeningPublic || [];
          window.renderAdminDashboard();
          if (typeof window.renderPublicView === 'function') window.renderPublicView();
          showToast('Rekening dihapus.', 'success');
        }
      }

      const delRsvp = e.target.closest('[data-del-rsvp]');
      if (delRsvp) {
        if (!(await askConfirm('Hapus Ucapan RSVP?', 'Data ucapan tamu ini akan dihapus dari Google Sheets.'))) return;
        const res = await AsixAdapter.deleteRsvp({ id: delRsvp.getAttribute('data-del-rsvp') });
        if (window.handleAdminUnauthorized(res)) return;
        if (res && res.ok) {
          AppState.rsvp = res.rsvp || [];
          AppState.rsvpStats = res.rsvpStats || AppState.rsvpStats;
          window.renderAdminDashboard();
          if (typeof window.renderRsvpPublic === 'function') window.renderRsvpPublic();
          showToast('Ucapan RSVP dihapus.', 'success');
        }
      }
    });

    // WA Template & Bulk Generator
    document.getElementById('btnSaveWaTemplate')?.addEventListener('click', () => {
      const val = document.getElementById('set_template_wa_undangan')?.value || '';
      window.saveAdminSettingsGroup({ template_wa_undangan: val }, document.getElementById('btnSaveWaTemplate'), 'Template pesan WA disimpan!');
    });
    document.getElementById('btnGenerateWaList')?.addEventListener('click', generateWaInvitationQueue);

    // Change Password Admin
    document.getElementById('formChangePassword')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const oldP = document.getElementById('oldPassword').value;
      const newP = document.getElementById('newPassword').value;
      const btn = document.getElementById('btnSubmitChangePass');
      if (btn) btn.disabled = true;
      try {
        const res = await AsixAdapter.changePassword(oldP, newP);
        if (window.handleAdminUnauthorized(res)) return;
        if (!res || !res.ok) throw new Error(res?.error || 'Gagal mengganti password.');
        document.getElementById('oldPassword').value = '';
        document.getElementById('newPassword').value = '';
        showToast(res.message || 'Password admin berhasil diperbarui!', 'success');
      } catch (err) {
        showToast(err.message || 'Gagal mengganti password.', 'error');
      } finally {
        if (btn) btn.disabled = false;
      }
    });
  }

  window.renderAdminToolsLists = renderAdminToolsLists;
  window.initAdminTools = initAdminTools;
})();
