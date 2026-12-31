/**
 * ============================================================================
 * ASIX WEDDING DIGITAL (Kode Aplikasi: ASX-WDD)
 * File: app-public.js (Cover Personal, Countdown, Mempelai, Acara & Calendar,
 *       Galeri Lightbox, Love Story, RSVP Publik, Amplop Digital & Info)
 * ============================================================================
 */

(function () {
  'use strict';

  const MONTHS_ID = ['JAN', 'FEB', 'MAR', 'APR', 'MEI', 'JUN', 'JUL', 'AGU', 'SEP', 'OKT', 'NOV', 'DES'];
  const DAYS_ID = ['MINGGU', 'SENIN', 'SELASA', 'RABU', 'KAMIS', 'JUMAT', 'SABTU'];

  let countdownTimer = null;
  let lightboxIndex = 0;

  function parseEditorialDate(isoStr, akadDateStr) {
    let dt = isoStr ? new Date(isoStr) : null;
    if (!dt || isNaN(dt.getTime())) {
      dt = akadDateStr ? new Date(`${akadDateStr}T08:00:00+07:00`) : new Date('2027-02-14T08:00:00+07:00');
    }
    if (isNaN(dt.getTime())) dt = new Date('2027-02-14T08:00:00+07:00');
    return {
      dayName: DAYS_ID[dt.getDay()],
      dateNum: String(dt.getDate()).padStart(2, '0'),
      monthName: MONTHS_ID[dt.getMonth()],
      yearNum: String(dt.getFullYear())
    };
  }

  function buildGoogleCalendarUrl(title, dateYmd, timeRange, locationName, address) {
    const cleanDate = String(dateYmd || '2027-02-14').replace(/-/g, '');
    const timeMatches = String(timeRange || '08:00 - 10:00').match(/(\d{1,2})[:.](\d{2})/g) || [];
    const fmtTime = (t, fallback) => {
      const m = String(t || fallback).match(/(\d{1,2})[:.](\d{2})/);
      if (!m) return fallback;
      return String(m[1]).padStart(2, '0') + String(m[2]).padStart(2, '0') + '00';
    };
    const startT = fmtTime(timeMatches[0], '080000');
    const endT = fmtTime(timeMatches[1], '110000');
    const dates = `${cleanDate}T${startT}/${cleanDate}T${endT}`;
    const loc = [locationName, address].filter(Boolean).join(', ');
    const url = new URL('https://calendar.google.com/calendar/render');
    url.searchParams.set('action', 'TEMPLATE');
    url.searchParams.set('text', title);
    url.searchParams.set('dates', dates);
    url.searchParams.set('location', loc);
    url.searchParams.set('ctz', 'Asia/Jakarta');
    url.searchParams.set('details', `Undangan Pernikahan Digital: ${window.WDD.buildBaseInvitationUrl('')}`);
    return url.toString();
  }

  function formatIgHref(raw) {
    const s = String(raw || '').trim();
    if (!s) return '';
    if (/^https?:\/\//i.test(s)) return s;
    const handle = s.replace(/^@+/, '');
    return `https://instagram.com/${encodeURIComponent(handle)}`;
  }

  const PublicModule = {
    init() {
      const WDD = window.WDD;

      // Buka Undangan -> Mulai Musik + Reveal App Shell
      const btnOpen = WDD.$('btnOpenInvitation');
      if (btnOpen) {
        btnOpen.addEventListener('click', () => {
          const cover = WDD.$('coverScreen');
          WDD.state.coverOpened = true;
          document.body.classList.remove('cover-locked');
          if (cover) {
            cover.classList.add('cover-exit');
            setTimeout(() => cover.classList.add('hidden'), 560);
          }
          WDD.music.play();
        });
      }

      // Floating Music Play/Pause
      const btnMusic = WDD.$('btnFloatingMusic');
      if (btnMusic) btnMusic.addEventListener('click', () => WDD.music.toggle());

      // Quick CTA dari Hero
      const btnGoRsvp = WDD.$('btnGoRsvp');
      if (btnGoRsvp) btnGoRsvp.addEventListener('click', () => WDD.switchView('rsvp'));
      const btnGoAcara = WDD.$('btnGoAcara');
      if (btnGoAcara) btnGoAcara.addEventListener('click', () => WDD.switchView('acara'));

      // Toggle Pax field saat "Tidak Hadir"
      const rsvpStatus = WDD.$('rsvpStatus');
      const rsvpPaxGroup = WDD.$('rsvpPaxGroup');
      if (rsvpStatus && rsvpPaxGroup) {
        rsvpStatus.addEventListener('change', () => {
          rsvpPaxGroup.classList.toggle('hidden', rsvpStatus.value === 'Tidak Hadir');
        });
      }

      // Form RSVP Publik
      const rsvpForm = WDD.$('rsvpForm');
      if (rsvpForm) {
        rsvpForm.addEventListener('submit', async (ev) => {
          ev.preventDefault();
          const btn = WDD.$('btnSubmitRsvp');
          const payload = {
            nama_tamu: WDD.$('rsvpNama').value.trim(),
            status_hadir: WDD.$('rsvpStatus').value,
            jumlah_pax: WDD.$('rsvpStatus').value === 'Tidak Hadir' ? 0 : parseInt(WDD.$('rsvpPax').value, 10) || 1,
            ucapan: WDD.$('rsvpUcapan').value.trim()
          };
          if (!payload.nama_tamu || !payload.ucapan) {
            return WDD.toast('Nama dan ucapan wajib diisi.', 'error');
          }

          WDD.setBtnLoading(btn, true, 'Mengirim...');
          try {
            const res = await WDD.apiPost('submitRsvp', payload);
            if (!res || !res.ok) throw new Error((res && res.error) || 'Gagal mengirim RSVP.');
            WDD.state.data.rsvp = res.rsvp || WDD.state.data.rsvp;
            WDD.state.data.rsvpStats = res.rsvpStats || WDD.state.data.rsvpStats;
            PublicModule.renderRsvp();
            WDD.$('rsvpUcapan').value = '';
            WDD.toast(res.message || 'RSVP & ucapan berhasil dikirim!', 'success');
          } catch (err) {
            WDD.toast(err.message || 'Terjadi kesalahan saat mengirim RSVP.', 'error');
          } finally {
            WDD.setBtnLoading(btn, false);
          }
        });
      }

      // Salin Alamat Kado
      const btnCopyKado = WDD.$('btnCopyKado');
      if (btnCopyKado) {
        btnCopyKado.addEventListener('click', () => {
          const s = WDD.state.data.pengaturan || {};
          const text = [s.kado_nama_penerima, s.kado_alamat, s.kado_no_hp].filter(Boolean).join('\n');
          if (text) WDD.copyText(text, 'Alamat kado');
        });
      }

      // Info Page Actions
      const btnDlInfoQr = WDD.$('btnDownloadInfoQr');
      if (btnDlInfoQr) btnDlInfoQr.addEventListener('click', () => WDD.downloadQrCard('infoQrCanvas'));

      const btnCopyBase = WDD.$('btnCopyBaseLink');
      if (btnCopyBase) {
        btnCopyBase.addEventListener('click', () => WDD.copyText(WDD.buildBaseInvitationUrl(''), 'Link undangan'));
      }

      const btnInfoAdmin = WDD.$('btnInfoAdminAccess');
      if (btnInfoAdmin) {
        btnInfoAdmin.addEventListener('click', () => {
          if (WDD.state.sessionToken) WDD.switchView('admin');
          else WDD.$('modalLoginAdmin').classList.remove('hidden');
        });
      }

      // Lightbox Controls
      const lbModal = WDD.$('modalLightbox');
      const btnPrev = WDD.$('btnLbPrev');
      const btnNext = WDD.$('btnLbNext');
      const btnClose = WDD.$('btnLbClose');
      if (btnPrev) btnPrev.addEventListener('click', () => PublicModule.stepLightbox(-1));
      if (btnNext) btnNext.addEventListener('click', () => PublicModule.stepLightbox(1));
      if (btnClose) btnClose.addEventListener('click', () => lbModal.classList.add('hidden'));
      if (lbModal) {
        lbModal.addEventListener('click', (ev) => {
          if (ev.target === lbModal) lbModal.classList.add('hidden');
        });
      }
      document.addEventListener('keydown', (ev) => {
        if (!lbModal || lbModal.classList.contains('hidden')) return;
        if (ev.key === 'Escape') lbModal.classList.add('hidden');
        if (ev.key === 'ArrowLeft') PublicModule.stepLightbox(-1);
        if (ev.key === 'ArrowRight') PublicModule.stepLightbox(1);
      });
    },

    renderAll() {
      PublicModule.renderBrandingAndCover();
      PublicModule.renderBeranda();
      PublicModule.renderAcara();
      PublicModule.renderGaleriAndStory();
      PublicModule.renderRsvp();
      PublicModule.renderAmplop();
      PublicModule.renderInfo();
      window.WDD.music.syncButton();
    },

    renderBrandingAndCover() {
      const WDD = window.WDD;
      const s = WDD.state.data.pengaturan || {};
      const coupleStr = `${s.wanita_panggilan || 'Cinta'} & ${s.pria_panggilan || 'Rangga'}`;
      const appName = s.nama_app || 'Asix Wedding Digital';
      const tagline = s.tagline || `The Wedding of ${coupleStr}`;
      const logo = s.logo_url || '/icon-192.png';

      document.title = `${coupleStr} — ${appName}`;
      WDD.$('headerTitle').textContent = appName;
      WDD.$('headerSubtitle').textContent = tagline;
      WDD.$('headerLogo').src = logo;
      if (WDD.$('adminSidebarMono')) WDD.$('adminSidebarMono').textContent = s.monogram_teks || 'C&R';
      if (WDD.$('sidebarCoupleName')) WDD.$('sidebarCoupleName').textContent = coupleStr;
      if (WDD.$('sidebarCoupleDate')) WDD.$('sidebarCoupleDate').textContent = s.tanggal_tampil || '';

      // Floating WA
      const waNum = WDD.formatWaNumber(s.wa_admin || s.wa_support || '0851-1314-8357');
      const waMsg = encodeURIComponent(`Halo, saya ingin bertanya mengenai undangan pernikahan ${coupleStr}.`);
      WDD.$('btnFloatingWa').href = `https://wa.me/${waNum}?text=${waMsg}`;

      // Cover Sampul Personal (Persis Stitch Royal Navy & Gold Botanical)
      WDD.$('coverMonogram').textContent = s.monogram_teks || `${(s.wanita_panggilan || 'C')[0]} & ${(s.pria_panggilan || 'R')[0]}`;
      WDD.$('coverTagline').textContent = tagline;
      WDD.$('coverGroomName').textContent = (s.pria_nama_lengkap || s.pria_panggilan || 'Rangga Pratama').split(',')[0].trim();
      WDD.$('coverBrideName').textContent = (s.wanita_nama_lengkap || s.wanita_panggilan || 'Cinta Kirana').split(',')[0].trim();
      WDD.$('coverPembuka').textContent = s.cover_pembuka || '';
      WDD.$('coverSapaan').textContent = s.cover_sapaan || 'Kepada Yth. Bapak/Ibu/Saudara/i';
      WDD.$('coverGuestName').textContent = WDD.state.guestName || 'Tamu Undangan';

      const coverPhotoWrap = WDD.$('coverPhotoWrap');
      const coverPhotoImg = WDD.$('coverPhotoImg');
      const heroPhotoFrame = WDD.$('heroPhotoFrame');
      const heroPhotoImg = WDD.$('heroPhotoImg');
      const heroSrc = s.cover_foto_url || (WDD.state.data.galeri && WDD.state.data.galeri[0] ? WDD.state.data.galeri[0].foto_url : '');
      if (s.cover_foto_url) {
        coverPhotoImg.src = s.cover_foto_url;
        coverPhotoWrap.classList.remove('hidden');
      } else {
        coverPhotoWrap.classList.add('hidden');
      }
      if (heroPhotoFrame && heroPhotoImg) {
        if (heroSrc) { heroPhotoImg.src = heroSrc; heroPhotoFrame.classList.remove('hidden'); }
        else heroPhotoFrame.classList.add('hidden');
      }

      const ed = parseEditorialDate(s.hari_h_iso, s.akad_tanggal);
      WDD.$('coverDayName').textContent = ed.dayName;
      WDD.$('coverDateNum').textContent = ed.dateNum;
      WDD.$('coverMonthName').textContent = `${ed.monthName}.`;
      WDD.$('coverYearNum').textContent = ed.yearNum;
      WDD.$('coverTimeText').textContent = (s.akad_waktu || '08:00 WIB').split('-')[0].trim();
      WDD.$('coverVenueLine').textContent = s.resepsi_tempat ? `@${s.resepsi_tempat}` : (s.akad_tempat ? `@${s.akad_tempat}` : '');

      const famLines = [];
      if (s.kontak_keluarga_1_nama || s.kontak_keluarga_1_wa) famLines.push(`${WDD.escapeHtml(s.kontak_keluarga_1_nama || 'Keluarga 1')}: ${WDD.escapeHtml(s.kontak_keluarga_1_wa || '')}`);
      if (s.kontak_keluarga_2_nama || s.kontak_keluarga_2_wa) famLines.push(`${WDD.escapeHtml(s.kontak_keluarga_2_nama || 'Keluarga 2')}: ${WDD.escapeHtml(s.kontak_keluarga_2_wa || '')}`);
      WDD.$('coverRsvpFamily').innerHTML = famLines.length ? `<strong>RSVP KELUARGA</strong>${famLines.join('<br>')}` : '';

      const sparkles = WDD.$('coverSparkles');
      if (sparkles) sparkles.classList.toggle('sparkle-off', String(s.cover_sparkle || 'true') === 'false');
    },

    renderBeranda() {
      const WDD = window.WDD;
      const s = WDD.state.data.pengaturan || {};
      const coupleStr = `${s.wanita_panggilan || 'Cinta'} & ${s.pria_panggilan || 'Rangga'}`;

      WDD.$('heroTagline').textContent = s.tagline || `The Wedding of ${coupleStr}`;
      WDD.applyHeroAnimation(WDD.$('heroCoupleTitle'), coupleStr, s.hero_animation || 'fade-slide');
      WDD.$('heroTanggalTampil').textContent = s.tanggal_tampil || '';
      WDD.$('heroGuestBadge').textContent = WDD.state.guestName !== 'Tamu Undangan'
        ? `Undangan spesial untuk ${WDD.state.guestName}`
        : 'Merupakan suatu kehormatan atas kehadiran dan doa restu Anda';

      // Ayat / Kutipan
      const ayatBox = WDD.$('ayatBox');
      if (s.ayat_kutipan) {
        WDD.$('ayatKutipan').textContent = `"${s.ayat_kutipan}"`;
        WDD.$('ayatSumber').textContent = s.ayat_sumber ? `— ${s.ayat_sumber}` : '';
        ayatBox.classList.remove('hidden');
      } else {
        ayatBox.classList.add('hidden');
      }

      // Mempelai Pria & Wanita
      WDD.$('priaFoto').src = s.pria_foto_url || s.logo_url || '/icon-192.png';
      WDD.$('priaPanggilan').textContent = s.pria_panggilan || 'Rangga';
      WDD.$('priaNamaLengkap').textContent = s.pria_nama_lengkap || '';
      WDD.$('priaOrtu').textContent = s.pria_ortu || '';
      const priaIg = WDD.$('priaIgLink');
      if (s.pria_ig) {
        priaIg.href = formatIgHref(s.pria_ig);
        priaIg.textContent = s.pria_ig;
        priaIg.classList.remove('hidden');
      } else priaIg.classList.add('hidden');

      WDD.$('wanitaFoto').src = s.wanita_foto_url || s.logo_url || '/icon-192.png';
      WDD.$('wanitaPanggilan').textContent = s.wanita_panggilan || 'Cinta';
      WDD.$('wanitaNamaLengkap').textContent = s.wanita_nama_lengkap || '';
      WDD.$('wanitaOrtu').textContent = s.wanita_ortu || '';
      const wanitaIg = WDD.$('wanitaIgLink');
      if (s.wanita_ig) {
        wanitaIg.href = formatIgHref(s.wanita_ig);
        wanitaIg.textContent = s.wanita_ig;
        wanitaIg.classList.remove('hidden');
      } else wanitaIg.classList.add('hidden');

      // Blok Kondisional 1: Dresscode
      const dcBlock = WDD.$('blockDresscode');
      const dcColors = String(s.dresscode_warna || '').split(',').map((c) => c.trim()).filter(Boolean);
      const dcNotes = String(s.dresscode_catatan || '').trim();
      if (dcColors.length || dcNotes) {
        WDD.$('dresscodeJudul').textContent = s.dresscode_judul || 'Dresscode';
        WDD.$('dresscodeCatatan').textContent = dcNotes;
        WDD.$('dresscodeSwatches').innerHTML = dcColors.map((hex) => `
          <span class="swatch-dot-only" title="${WDD.escapeHtml(hex)}" style="background:${WDD.escapeHtml(hex)}"></span>
        `).join('');
        dcBlock.classList.remove('hidden');
      } else {
        dcBlock.classList.add('hidden');
      }

      // Blok Kondisional 2: Live Streaming
      const stBlock = WDD.$('blockStreaming');
      const stUrl = String(s.streaming_url || '').trim();
      if (stUrl) {
        WDD.$('streamingJudul').textContent = s.streaming_judul || 'Live Streaming';
        WDD.$('streamingCatatan').textContent = s.streaming_catatan || '';
        WDD.$('streamingLinkBtn').href = stUrl;
        stBlock.classList.remove('hidden');
      } else {
        stBlock.classList.add('hidden');
      }

      // Blok Kondisional 3: Adab Walimah
      const adabBlock = WDD.$('blockAdab');
      const adabNotes = String(s.adab_catatan || '').trim();
      if (adabNotes) {
        WDD.$('adabJudul').textContent = s.adab_judul || 'Adab Walimah & Catatan Keluarga';
        WDD.$('adabCatatan').textContent = adabNotes;
        adabBlock.classList.remove('hidden');
      } else {
        adabBlock.classList.add('hidden');
      }

      PublicModule.startCountdown(s.hari_h_iso);
    },

    startCountdown(isoStr) {
      const WDD = window.WDD;
      if (countdownTimer) clearInterval(countdownTimer);
      const targetTs = new Date(isoStr || '2027-02-14T08:00:00+07:00').getTime();

      const tick = () => {
        const diff = Math.max(0, (isNaN(targetTs) ? Date.now() : targetTs) - Date.now());
        const d = Math.floor(diff / 86400000);
        const h = Math.floor((diff % 86400000) / 3600000);
        const m = Math.floor((diff % 3600000) / 60000);
        const s = Math.floor((diff % 60000) / 1000);
        WDD.$('cdDays').textContent = String(d).padStart(2, '0');
        WDD.$('cdHours').textContent = String(h).padStart(2, '0');
        WDD.$('cdMins').textContent = String(m).padStart(2, '0');
        WDD.$('cdSecs').textContent = String(s).padStart(2, '0');
      };
      tick();
      countdownTimer = setInterval(tick, 1000);
    },

    renderAcara() {
      const WDD = window.WDD;
      const s = WDD.state.data.pengaturan || {};
      const couple = `${s.wanita_panggilan || 'Cinta'} & ${s.pria_panggilan || 'Rangga'}`;

      WDD.$('akadJudul').textContent = s.akad_judul || 'Akad Nikah';
      WDD.$('akadTanggalText').textContent = s.tanggal_tampil || s.akad_tanggal || '';
      WDD.$('akadWaktuText').textContent = s.akad_waktu || '';
      WDD.$('akadTempatText').textContent = s.akad_tempat || '';
      WDD.$('akadAlamatText').textContent = s.akad_alamat || '';
      WDD.$('btnCalAkad').href = buildGoogleCalendarUrl(
        `${s.akad_judul || 'Akad Nikah'} ${couple}`,
        s.akad_tanggal, s.akad_waktu, s.akad_tempat, s.akad_alamat
      );

      WDD.$('resepsiJudul').textContent = s.resepsi_judul || 'Resepsi Pernikahan';
      WDD.$('resepsiTanggalText').textContent = s.tanggal_tampil || s.resepsi_tanggal || '';
      WDD.$('resepsiWaktuText').textContent = s.resepsi_waktu || '';
      WDD.$('resepsiTempatText').textContent = s.resepsi_tempat || '';
      WDD.$('resepsiAlamatText').textContent = s.resepsi_alamat || '';
      WDD.$('btnCalResepsi').href = buildGoogleCalendarUrl(
        `${s.resepsi_judul || 'Resepsi Pernikahan'} ${couple}`,
        s.resepsi_tanggal, s.resepsi_waktu, s.resepsi_tempat, s.resepsi_alamat
      );

      WDD.$('acaraMapAddress').textContent = [s.resepsi_tempat || s.akad_tempat, s.resepsi_alamat || s.akad_alamat].filter(Boolean).join(' — ');
      WDD.renderGoogleMapEmbed(WDD.$('acaraMapEmbedWrap'), WDD.$('btnAcaraOpenMaps'), s);
    },

    renderGaleriAndStory() {
      const WDD = window.WDD;
      const galeri = WDD.state.data.galeri || [];
      const grid = WDD.$('galeriGrid');
      const empty = WDD.$('galeriEmpty');

      if (!galeri.length) {
        grid.innerHTML = '';
        empty.classList.remove('hidden');
      } else {
        empty.classList.add('hidden');
        grid.innerHTML = galeri.map((item, idx) => `
          <div class="galeri-item" data-lb-idx="${idx}" role="button" tabindex="0" aria-label="Lihat foto ${WDD.escapeHtml(item.judul)}">
            <img src="${WDD.escapeHtml(item.foto_url)}" alt="${WDD.escapeHtml(item.judul)}" loading="lazy">
            <div class="galeri-cap">${WDD.escapeHtml(item.judul || 'Momen Bahagia')}</div>
          </div>
        `).join('');

        grid.querySelectorAll('.galeri-item').forEach((card) => {
          const open = () => PublicModule.openLightbox(parseInt(card.dataset.lbIdx, 10) || 0);
          card.addEventListener('click', open);
          card.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') open(); });
        });
      }

      const stories = WDD.state.data.loveStory || [];
      const stBlock = WDD.$('blockLoveStory');
      const stList = WDD.$('loveStoryTimeline');
      if (!stories.length) {
        stBlock.classList.add('hidden');
        stList.innerHTML = '';
      } else {
        stBlock.classList.remove('hidden');
        stList.innerHTML = stories.map((st) => `
          <article class="timeline-item">
            ${st.tahun ? `<span class="timeline-year">${WDD.escapeHtml(st.tahun)}</span>` : ''}
            <h4 style="margin:0 0 6px;">${WDD.escapeHtml(st.judul)}</h4>
            <p style="margin:0;font-size:0.88rem;color:var(--text-muted);white-space:pre-line;">${WDD.escapeHtml(st.cerita)}</p>
            ${st.foto_url ? `<img src="${WDD.escapeHtml(st.foto_url)}" alt="${WDD.escapeHtml(st.judul)}" loading="lazy" style="margin-top:12px;border-radius:12px;max-height:240px;object-fit:cover;width:100%;">` : ''}
          </article>
        `).join('');
      }
    },

    openLightbox(idx) {
      const WDD = window.WDD;
      const galeri = WDD.state.data.galeri || [];
      if (!galeri.length) return;
      lightboxIndex = ((idx % galeri.length) + galeri.length) % galeri.length;
      const item = galeri[lightboxIndex];
      WDD.$('lightboxImg').src = item.foto_url;
      WDD.$('lightboxCaption').textContent = item.judul || `Foto ${lightboxIndex + 1} / ${galeri.length}`;
      WDD.$('modalLightbox').classList.remove('hidden');
    },

    stepLightbox(delta) {
      PublicModule.openLightbox(lightboxIndex + delta);
    },

    renderRsvp() {
      const WDD = window.WDD;
      const list = WDD.state.data.rsvp || [];
      const stats = WDD.state.data.rsvpStats || {};

      // Auto-isi nama tamu dari ?to= bila input masih kosong
      const inpNama = WDD.$('rsvpNama');
      if (inpNama && !inpNama.value && WDD.state.guestName && WDD.state.guestName !== 'Tamu Undangan') {
        inpNama.value = WDD.state.guestName;
      }

      WDD.$('statTotalPax').textContent = String(stats.totalPaxHadir || 0);
      WDD.$('statHadir').textContent = String(stats.totalHadir || 0);
      WDD.$('statRagu').textContent = String(stats.totalRagu || 0);
      WDD.$('statTidakHadir').textContent = String(stats.totalTidakHadir || 0);
      WDD.$('rsvpTotalCount').textContent = String(list.length);

      const hadirWrap = WDD.$('daftarHadirWrap');
      const daftarHadir = stats.daftarHadir || [];
      hadirWrap.innerHTML = daftarHadir.length
        ? daftarHadir.map((g) => `<span class="guest-pill">✓ ${WDD.escapeHtml(g.nama_tamu)} (${g.jumlah_pax} pax)</span>`).join('')
        : '<span class="section-sub">Jadilah tamu pertama yang mengonfirmasi kehadiran.</span>';

      const feed = WDD.$('rsvpFeedList');
      if (!list.length) {
        feed.innerHTML = '<div class="card-solid" style="text-align:center;color:var(--text-muted);">Belum ada ucapan tamu.</div>';
        return;
      }

      feed.innerHTML = list.map((item) => {
        const bCls = item.status_hadir === 'Hadir' ? 'badge-hadir' : (item.status_hadir === 'Ragu' ? 'badge-ragu' : 'badge-tidak');
        const paxTxt = item.status_hadir === 'Tidak Hadir' ? '' : ` • ${item.jumlah_pax || 1} pax`;
        return `
          <article class="wish-card">
            <div class="wish-head">
              <div>
                <span class="wish-name">${WDD.escapeHtml(item.nama_tamu)}</span>
                <span class="badge ${bCls}" style="margin-left:6px;">${WDD.escapeHtml(item.status_hadir)}${paxTxt}</span>
              </div>
              <span class="wish-time">${WDD.escapeHtml(item.waktu)}</span>
            </div>
            <p class="wish-text">${WDD.escapeHtml(item.ucapan)}</p>
          </article>
        `;
      }).join('');
    },

    renderAmplop() {
      const WDD = window.WDD;
      const s = WDD.state.data.pengaturan || {};
      const enabled = String(s.amplop_aktif || 'true') !== 'false';
      const rekening = WDD.state.data.rekening || [];

      WDD.$('amplopCatatan').textContent = s.amplop_catatan || '';
      WDD.$('amplopDisabledMsg').classList.toggle('hidden', enabled);
      WDD.$('amplopContentWrap').classList.toggle('hidden', !enabled);
      if (!enabled) return;

      const rekWrap = WDD.$('rekeningList');
      rekWrap.innerHTML = rekening.map((r) => `
        <div class="rek-row-card">
          <div>
            <div class="tabular-nums" style="font-weight:700;font-size:0.95rem;">${WDD.escapeHtml(r.bank_nama)} • ${WDD.escapeHtml(r.no_rekening)}</div>
            <div class="section-sub" style="font-size:0.78rem;">a.n. ${WDD.escapeHtml(r.atas_nama)}</div>
          </div>
          <button class="btn btn-primary btn-sm btn-copy-rek" data-rek="${WDD.escapeHtml(r.no_rekening)}" data-bank="${WDD.escapeHtml(r.bank_nama)}" type="button">Salin</button>
        </div>
      `).join('');

      rekWrap.querySelectorAll('.btn-copy-rek').forEach((btn) => {
        btn.addEventListener('click', () => WDD.copyText(btn.dataset.rek, `No. Rekening ${btn.dataset.bank}`));
      });

      const qrisBox = WDD.$('qrisDisplayBox');
      if (s.qris_url) {
        WDD.$('qrisDisplayImg').src = s.qris_url;
        qrisBox.classList.remove('hidden');
      } else qrisBox.classList.add('hidden');

      const kadoBox = WDD.$('kadoDisplayBox');
      if (s.kado_alamat) {
        WDD.$('kadoPenerimaText').textContent = s.kado_nama_penerima || '';
        WDD.$('kadoAlamatText').textContent = s.kado_alamat || '';
        WDD.$('kadoHpText').textContent = s.kado_no_hp ? `Telp/WA: ${s.kado_no_hp}` : '';
        kadoBox.classList.remove('hidden');
      } else kadoBox.classList.add('hidden');
    },

    renderInfo() {
      const WDD = window.WDD;
      const s = WDD.state.data.pengaturan || {};

      WDD.$('infoJamOperasional').textContent = s.jam_operasional || '';
      WDD.$('infoLinkMedsos').textContent = s.link_medsos || '';

      const kontakWrap = WDD.$('infoKontakKeluarga');
      const contacts = [
        { nama: s.kontak_keluarga_1_nama, wa: s.kontak_keluarga_1_wa },
        { nama: s.kontak_keluarga_2_nama, wa: s.kontak_keluarga_2_wa }
      ].filter((c) => c.nama || c.wa);

      kontakWrap.innerHTML = contacts.map((c) => {
        const waHref = `https://wa.me/${WDD.formatWaNumber(c.wa)}`;
        return `
          <a class="btn btn-outline btn-sm" style="justify-content:space-between;" href="${waHref}" target="_blank" rel="noopener">
            <span>${WDD.escapeHtml(c.nama || 'Kontak Keluarga')}</span>
            <strong>${WDD.escapeHtml(c.wa || '')}</strong>
          </a>
        `;
      }).join('');

      WDD.$('infoMapAddress').textContent = [s.resepsi_tempat || s.akad_tempat, s.resepsi_alamat || s.akad_alamat].filter(Boolean).join(' — ');
      WDD.renderGoogleMapEmbed(WDD.$('infoMapEmbedWrap'), WDD.$('btnInfoOpenMaps'), s);

      const supportRaw = s.wa_support || '0851-1314-8357';
      const supLink = WDD.$('infoWaSupportLink');
      supLink.href = `https://wa.me/${WDD.formatWaNumber(supportRaw)}`;
      supLink.textContent = `Hub Asix Studio ${supportRaw}`;

      WDD.renderQrCard('infoQrCanvas');
    }
  };

  if (window.WDD) {
    window.WDD.public = PublicModule;
  }
})();
