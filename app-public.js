/* ============================================================================
 * ASIX WEDDING DIGITAL (ASX-WDD) v2.0 — app-public.js
 * Cover Sampul Instan <200ms, Split-Screen + Single-Page Scroll, Countdown,
 * Google Calendar, Google Maps 4 Lapis Lazy-Load, Galeri Lightbox, Love Story,
 * Dresscode/Streaming/Adab Auto-Hide, RSVP + Rekap Pax, Amplop + QRIS, Info + QR
 * ============================================================================ */

(function () {
  'use strict';

  let countdownTimer = null;
  let mapsMountedSignature = '';

  /* ======================= 4-LAYER GOOGLE MAPS + LAZY LOAD ======================= */
  function resolveGoogleMapsEmbed(s) {
    const rawEmbed = String(s.lokasi_maps_embed || '').trim();
    const rawUrl = String(s.lokasi_maps_url || '').trim();
    const rawCoord = String(s.lokasi_koordinat || '').trim();
    const rawAddress = String(s.resepsi_alamat || s.akad_alamat || s.resepsi_tempat || s.akad_tempat || '').trim();

    // Lapis 1: Embed iframe / URL /maps/embed
    const iframeMatch = rawEmbed.match(/src=["']([^"']+)["']/i);
    if (iframeMatch && iframeMatch[1]) {
      return { embedUrl: iframeMatch[1], externalUrl: rawUrl || iframeMatch[1] };
    }
    if (/google\.com\/maps\/embed/i.test(rawEmbed)) {
      return { embedUrl: rawEmbed, externalUrl: rawUrl || rawEmbed };
    }

    // Lapis 2: Koordinat langsung atau koordinat dalam URL
    const coordRegex = /(-?\d{1,2}\.\d{3,})\s*,\s*(-?\d{1,3}\.\d{3,})/;
    const coordMatch = rawCoord.match(coordRegex) || rawUrl.match(coordRegex);
    if (coordMatch) {
      const q = `${coordMatch[1]},${coordMatch[2]}`;
      return {
        embedUrl: `https://maps.google.com/maps?q=${encodeURIComponent(q)}&t=&z=15&ie=UTF8&iwloc=&output=embed`,
        externalUrl: rawUrl || `https://www.google.com/maps?q=${encodeURIComponent(q)}`
      };
    }

    // Lapis 3: URL Maps berbasis /maps/place/
    const placeMatch = rawUrl.match(/\/maps\/place\/([^/]+)/i);
    if (placeMatch && placeMatch[1]) {
      const place = decodeURIComponent(placeMatch[1].replace(/\+/g, ' '));
      return {
        embedUrl: `https://maps.google.com/maps?q=${encodeURIComponent(place)}&t=&z=15&ie=UTF8&iwloc=&output=embed`,
        externalUrl: rawUrl
      };
    }

    // Lapis 4: Fallback alamat teks
    if (rawAddress) {
      return {
        embedUrl: `https://maps.google.com/maps?q=${encodeURIComponent(rawAddress)}&t=&z=15&ie=UTF8&iwloc=&output=embed`,
        externalUrl: rawUrl || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(rawAddress)}`
      };
    }

    return { embedUrl: '', externalUrl: '' };
  }

  function mountLazyGoogleMaps(settings) {
    const container = document.getElementById('acaraMapsContainer');
    const topBtn = document.getElementById('btnOpenMapsTop');
    if (!container) return;

    const { embedUrl, externalUrl } = resolveGoogleMapsEmbed(settings);
    if (topBtn) {
      if (externalUrl) {
        topBtn.href = externalUrl;
        topBtn.classList.remove('is-hidden');
      } else {
        topBtn.classList.add('is-hidden');
      }
    }

    if (!embedUrl) {
      container.innerHTML = '<div class="map-placeholder">Lokasi Google Maps belum diatur.</div>';
      return;
    }

    if (mapsMountedSignature === embedUrl && container.dataset.mapLoaded === '1') return;
    mapsMountedSignature = embedUrl;
    container.dataset.mapLoaded = '0';

    const injectIframe = () => {
      if (container.dataset.mapLoaded === '1') return;
      container.dataset.mapLoaded = '1';
      container.innerHTML = `
        <div class="map-frame-wrap">
          <iframe src="${embedUrl}" title="Peta Lokasi Pernikahan" loading="lazy" referrerpolicy="no-referrer-when-downgrade" allowfullscreen></iframe>
        </div>`;
    };

    const startObserver = () => {
      if ('IntersectionObserver' in window) {
        const io = new IntersectionObserver((entries) => {
          if (entries.some((e) => e.isIntersecting)) {
            io.disconnect();
            injectIframe();
          }
        }, { rootMargin: '220px 0px' });
        io.observe(container);
      } else {
        injectIframe();
      }
    };

    if (!window.__asixCoverOpened) {
      window.addEventListener('asix:cover-opened', startObserver, { once: true });
    } else {
      startObserver();
    }
  }

  /* ======================= AMBIENT PETALS, SCROLL REVEAL & TAP SPARKLES (60FPS) ======================= */
  let scrollRevealObserver = null;
  let lastMoveSparkleTs = 0;
  let sparklesActive = true;
  const prefersReducedMotion = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function renderAmbientPetals(enabled) {
    sparklesActive = String(enabled !== undefined ? enabled : 'true').toLowerCase() !== 'false';
    const layer = document.getElementById('ambientPetalsLayer');
    if (!layer) return;
    if (!sparklesActive || prefersReducedMotion()) {
      layer.innerHTML = '';
      return;
    }
    if (layer.children.length > 0) return;

    const specs = [
      { kind: 'petal', left: 6,  size: 11, dur: 13.5, del: -1.5, sway: 32, navy: false },
      { kind: 'glint', left: 14, size: 5,  dur: 9.8,  del: -4.2, sway: 20, navy: false },
      { kind: 'petal', left: 24, size: 13, dur: 15.2, del: -7.0, sway: -36, navy: true },
      { kind: 'petal', left: 36, size: 10, dur: 12.0, del: -3.2, sway: 26, navy: false },
      { kind: 'glint', left: 46, size: 6,  dur: 10.6, del: -6.1, sway: -18, navy: false },
      { kind: 'petal', left: 56, size: 12, dur: 14.4, del: -9.5, sway: 34, navy: true },
      { kind: 'petal', left: 68, size: 11, dur: 13.0, del: -2.0, sway: -30, navy: false },
      { kind: 'glint', left: 76, size: 5,  dur: 11.2, del: -5.4, sway: 22, navy: false },
      { kind: 'petal', left: 85, size: 13, dur: 16.0, del: -11.0, sway: -38, navy: true },
      { kind: 'petal', left: 93, size: 10, dur: 12.8, del: -4.8, sway: -24, navy: false },
      { kind: 'glint', left: 31, size: 4,  dur: 11.8, del: -8.3, sway: 16, navy: false },
      { kind: 'glint', left: 63, size: 5,  dur: 9.4,  del: -1.0, sway: -20, navy: false }
    ];

    layer.innerHTML = specs.map((p) => {
      const cls = p.kind === 'glint' ? 'ambient-glint' : (p.navy ? 'ambient-petal is-navy' : 'ambient-petal');
      return `<span class="${cls}" style="left:${p.left}%;--p-size:${p.size}px;--p-dur:${p.dur}s;--p-del:${p.del}s;--p-sway:${p.sway}px"></span>`;
    }).join('');
  }

  function observeRevealTargets() {
    const scope = document.querySelector('.invitation-scroll-col');
    if (!scope) return;
    const targets = scope.querySelectorAll('.section-header, .lux-card, .cd-box, .rsvp-stat-box, .gallery-item, .story-node');
    if (!targets.length) return;

    if (prefersReducedMotion() || !('IntersectionObserver' in window)) {
      targets.forEach((el) => el.classList.add('is-revealed'));
      return;
    }

    if (!scrollRevealObserver) {
      scrollRevealObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-revealed');
            scrollRevealObserver.unobserve(entry.target);
          }
        });
      }, { threshold: 0.06, rootMargin: '0px 0px -24px 0px' });
    }

    const vh = window.innerHeight || 800;
    targets.forEach((el) => {
      if (el.classList.contains('is-revealed')) return;
      el.classList.add('reveal-on-scroll');
      const rect = el.getBoundingClientRect();
      if (rect.top < vh * 0.96 && rect.bottom > 0) {
        el.classList.add('is-revealed');
      } else {
        scrollRevealObserver.observe(el);
      }
    });
  }

  function spawnSparkleDot(x, y, dx, dy, isTrail) {
    const layer = document.getElementById('tapSparkleLayer');
    if (!layer || layer.children.length > 28) return;
    const dot = document.createElement('span');
    dot.className = isTrail ? 'tap-burst-dot is-trail' : 'tap-burst-dot';
    dot.style.left = `${x}px`;
    dot.style.top = `${y}px`;
    dot.style.setProperty('--dx', `${dx}px`);
    dot.style.setProperty('--dy', `${dy}px`);
    layer.appendChild(dot);
    setTimeout(() => dot.remove(), isTrail ? 560 : 650);
  }

  function initInteractiveSparkles() {
    window.addEventListener('asix:sparkles-changed', (ev) => {
      const enabled = ev && ev.detail ? ev.detail.enabled : true;
      renderAmbientPetals(enabled ? 'true' : 'false');
    });

    document.addEventListener('pointerdown', (e) => {
      if (!sparklesActive || prefersReducedMotion() || document.body.classList.contains('is-admin-view')) return;
      const count = 6;
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() * 0.5 - 0.25);
        const dist = 24 + Math.random() * 34;
        spawnSparkleDot(e.clientX, e.clientY, Math.round(Math.cos(angle) * dist), Math.round(Math.sin(angle) * dist - 8), false);
      }
    }, { passive: true });

    document.addEventListener('pointermove', (e) => {
      if (!sparklesActive || prefersReducedMotion() || document.body.classList.contains('is-admin-view')) return;
      if (e.pointerType !== 'touch' && e.buttons !== 1) return;
      const now = Date.now();
      if (now - lastMoveSparkleTs < 130) return;
      lastMoveSparkleTs = now;
      const dx = Math.round((Math.random() - 0.5) * 24);
      const dy = Math.round(-16 - Math.random() * 20);
      spawnSparkleDot(e.clientX, e.clientY, dx, dy, true);
    }, { passive: true });
  }

  /* ======================= COVER SPARKLES (<12 GPU PARTICLES) ======================= */
  function renderCoverSparkles(enabled) {
    const box = document.getElementById('coverSparkles');
    if (!box) return;
    if (String(enabled || 'true').toLowerCase() === 'false') {
      box.innerHTML = '';
      return;
    }
    if (box.children.length > 0) return;
    const coords = [
      [12, 18, 4.2, 0], [84, 14, 5.1, 0.8], [22, 72, 4.8, 1.4],
      [78, 66, 3.9, 0.4], [50, 12, 5.4, 1.9], [14, 44, 4.6, 2.2],
      [88, 42, 4.3, 1.1], [35, 84, 5.0, 0.6], [66, 82, 4.1, 1.7]
    ];
    box.innerHTML = coords.map(([l, t, dur, del]) =>
      `<span class="sparkle-dot" style="left:${l}%;top:${t}%;--sp-dur:${dur}s;--sp-del:${del}s"></span>`
    ).join('');
  }

  /* ======================= GOOGLE CALENDAR LINK ======================= */
  function buildCalendarLink(s) {
    const couple = [s.wanita_panggilan || 'Cinta', s.pria_panggilan || 'Rangga'].join(' & ');
    const title = `Pernikahan ${couple}`;
    const startDt = new Date(s.hari_h_iso || '2027-02-14T08:00:00+07:00');
    const validStart = isNaN(startDt.getTime()) ? new Date() : startDt;
    const endDt = new Date(validStart.getTime() + 4 * 60 * 60 * 1000);
    const fmt = (d) => d.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
    const loc = s.resepsi_tempat || s.akad_tempat || '';
    const details = `${s.tagline || title}\n${s.akad_judul || 'Akad'}: ${s.akad_waktu || ''}\n${s.resepsi_judul || 'Resepsi'}: ${s.resepsi_waktu || ''}`;
    const p = new URLSearchParams({
      action: 'TEMPLATE',
      text: title,
      dates: `${fmt(validStart)}/${fmt(endDt)}`,
      details,
      location: loc
    });
    return `https://calendar.google.com/calendar/render?${p.toString()}`;
  }

  /* ======================= COUNTDOWN ======================= */
  function startCountdown(isoString) {
    if (countdownTimer) clearInterval(countdownTimer);
    const target = new Date(isoString || '2027-02-14T08:00:00+07:00').getTime();
    const dEl = document.getElementById('cdDays');
    const hEl = document.getElementById('cdHours');
    const mEl = document.getElementById('cdMins');
    const sEl = document.getElementById('cdSecs');
    if (!dEl) return;

    const tick = () => {
      const diff = Math.max(0, target - Date.now());
      const d = Math.floor(diff / 86400000);
      const h = Math.floor((diff % 86400000) / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      const sec = Math.floor((diff % 60000) / 1000);
      dEl.textContent = String(d).padStart(2, '0');
      hEl.textContent = String(h).padStart(2, '0');
      mEl.textContent = String(m).padStart(2, '0');
      sEl.textContent = String(sec).padStart(2, '0');
    };
    tick();
    countdownTimer = setInterval(tick, 1000);
  }

  /* ======================= MAIN PUBLIC RENDERER ======================= */
  function renderPublicView() {
    const { AppState, escapeHtml, applyHeroAnimation, formatWaUrl, renderQrInvitationCard } = window.AsixCore;
    const s = AppState.pengaturan || {};
    const wanita = s.wanita_panggilan || 'Cinta';
    const pria = s.pria_panggilan || 'Rangga';
    const coupleLine = `${wanita} & ${pria}`;
    const heroAnim = s.hero_animation || 'fade-slide';

    // 1. Cover & Desktop Sticky Poster
    const setTxt = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val || ''; };
    setTxt('coverMonogram', s.monogram_teks || `${wanita[0] || 'C'} & ${pria[0] || 'R'}`);
    setTxt('posterMonogramPill', s.monogram_teks || `${wanita[0] || 'C'} & ${pria[0] || 'R'}`);
    setTxt('coverTagline', s.tagline || `The Wedding of ${coupleLine}`);
    setTxt('posterTagline', s.tagline || `The Wedding of ${coupleLine}`);
    setTxt('heroTaglineLabel', s.tagline || `The Wedding of ${coupleLine}`);
    setTxt('coverDateText', s.tanggal_tampil || 'Minggu, 14 Februari 2027');
    setTxt('posterDateText', s.tanggal_tampil || 'Minggu, 14 Februari 2027');
    setTxt('acaraTanggalTampil', s.tanggal_tampil || 'Minggu, 14 Februari 2027');
    setTxt('coverGreetingLabel', s.cover_sapaan || 'Kepada Yth. Bapak/Ibu/Saudara/i');
    setTxt('coverGuestName', AppState.guestName);
    setTxt('posterGuestBadge', `Tamu Kehormatan: ${AppState.guestName}`);

    applyHeroAnimation(document.getElementById('coverBrideName'), wanita, heroAnim);
    applyHeroAnimation(document.getElementById('coverGroomName'), pria, heroAnim);
    applyHeroAnimation(document.getElementById('posterCoupleHero'), coupleLine, heroAnim);
    applyHeroAnimation(document.getElementById('mainHeroTitle'), coupleLine, heroAnim);
    renderCoverSparkles(s.cover_sparkle);

    // Cover & Poster Background Photos
    ['coverBgPhoto', 'posterBgPhoto'].forEach((id) => {
      const img = document.getElementById(id);
      if (!img) return;
      if (s.cover_foto_url) {
        img.src = s.cover_foto_url;
        img.classList.remove('is-hidden');
      } else {
        img.classList.add('is-hidden');
      }
    });

    // Hero Pembuka & Ayat
    setTxt('heroOpeningText', s.cover_pembuka || '');
    const ayatBox = document.getElementById('heroAyatBox');
    if (s.ayat_kutipan) {
      setTxt('heroAyatText', `"${s.ayat_kutipan}"`);
      setTxt('heroAyatSource', s.ayat_sumber || '');
      ayatBox?.classList.remove('is-hidden');
    } else {
      ayatBox?.classList.add('is-hidden');
    }

    // 2. Mempelai
    renderAvatar('wanitaAvatar', s.wanita_foto_url, wanita[0] || 'C');
    renderAvatar('priaAvatar', s.pria_foto_url, pria[0] || 'R');
    setTxt('wanitaNamaLengkap', s.wanita_nama_lengkap || wanita);
    setTxt('wanitaOrtu', s.wanita_ortu || '');
    setTxt('priaNamaLengkap', s.pria_nama_lengkap || pria);
    setTxt('priaOrtu', s.pria_ortu || '');
    renderIgLink('wanitaIgLink', s.wanita_ig);
    renderIgLink('priaIgLink', s.pria_ig);

    // 3. Countdown, Jadwal, Calendar & Lazy Maps
    startCountdown(s.hari_h_iso);
    setTxt('akadJudul', s.akad_judul || 'Akad Nikah');
    setTxt('akadTanggal', s.akad_tanggal || s.tanggal_tampil || '');
    setTxt('akadWaktu', s.akad_waktu || '');
    setTxt('akadTempat', s.akad_tempat || '');
    setTxt('akadAlamat', s.akad_alamat || '');

    setTxt('resepsiJudul', s.resepsi_judul || 'Resepsi Pernikahan');
    setTxt('resepsiTanggal', s.resepsi_tanggal || s.tanggal_tampil || '');
    setTxt('resepsiWaktu', s.resepsi_waktu || '');
    setTxt('resepsiTempat', s.resepsi_tempat || '');
    setTxt('resepsiAlamat', s.resepsi_alamat || '');

    const calBtn = document.getElementById('btnAddCalendar');
    if (calBtn) calBtn.href = buildCalendarLink(s);
    mountLazyGoogleMaps(s);

    // 4. Galeri
    const galSec = document.getElementById('sec-galeri');
    const galGrid = document.getElementById('galeriGrid');
    if (galGrid) {
      if (!AppState.galeri.length) {
        galSec?.classList.add('is-hidden');
      } else {
        galSec?.classList.remove('is-hidden');
        galGrid.innerHTML = AppState.galeri.map((g) => `
          <button type="button" class="gallery-item" data-lightbox-src="${escapeHtml(g.foto_url)}" data-lightbox-cap="${escapeHtml(g.judul)}">
            <img src="${escapeHtml(g.foto_url)}" alt="${escapeHtml(g.judul)}" loading="lazy" decoding="async" />
            ${g.judul ? `<span class="gallery-caption">${escapeHtml(g.judul)}</span>` : ''}
          </button>`).join('');
      }
    }

    // 5. Love Story
    const stSec = document.getElementById('sec-story');
    const stList = document.getElementById('loveStoryList');
    if (stList) {
      if (!AppState.loveStory.length) {
        stSec?.classList.add('is-hidden');
      } else {
        stSec?.classList.remove('is-hidden');
        stList.innerHTML = AppState.loveStory.map((st) => `
          <article class="lux-card story-node">
            ${st.tahun ? `<span class="story-year">${escapeHtml(st.tahun)}</span>` : ''}
            <h3 style="margin:0 0 0.35rem;font-family:var(--font-serif);font-size:1.25rem">${escapeHtml(st.judul)}</h3>
            <p style="margin:0;font-size:0.88rem;color:var(--text-secondary)">${escapeHtml(st.cerita)}</p>
            ${st.foto_url ? `<img src="${escapeHtml(st.foto_url)}" alt="${escapeHtml(st.judul)}" class="story-photo" loading="lazy" decoding="async" />` : ''}
          </article>`).join('');
      }
    }

    // 6. Dresscode, Streaming & Adab (Auto-Hide)
    let hasPanduan = false;
    const cardDress = document.getElementById('cardDresscode');
    if (s.dresscode_judul || s.dresscode_catatan || s.dresscode_warna) {
      hasPanduan = true;
      cardDress?.classList.remove('is-hidden');
      setTxt('dresscodeJudul', s.dresscode_judul || 'Dresscode');
      setTxt('dresscodeCatatan', s.dresscode_catatan || '');
      const swBox = document.getElementById('dresscodeSwatches');
      if (swBox) {
        const colors = String(s.dresscode_warna || '').split(',').map((c) => c.trim()).filter(Boolean);
        swBox.innerHTML = colors.map((hex) => `
          <span class="swatch-chip">
            <span class="swatch-dot" style="background:${escapeHtml(hex)}"></span>
            <span>${escapeHtml(hex)}</span>
          </span>`).join('');
      }
    } else {
      cardDress?.classList.add('is-hidden');
    }

    const cardStream = document.getElementById('cardStreaming');
    if (s.streaming_url) {
      hasPanduan = true;
      cardStream?.classList.remove('is-hidden');
      setTxt('streamingJudul', s.streaming_judul || 'Live Streaming');
      setTxt('streamingCatatan', s.streaming_catatan || '');
      const stBtn = document.getElementById('streamingLinkBtn');
      if (stBtn) stBtn.href = s.streaming_url;
    } else {
      cardStream?.classList.add('is-hidden');
    }

    const cardAdab = document.getElementById('cardAdab');
    if (s.adab_catatan) {
      hasPanduan = true;
      cardAdab?.classList.remove('is-hidden');
      setTxt('adabJudul', s.adab_judul || 'Adab Walimah');
      setTxt('adabCatatan', s.adab_catatan || '');
    } else {
      cardAdab?.classList.add('is-hidden');
    }
    document.getElementById('sec-panduan')?.classList.toggle('is-hidden', !hasPanduan);

    // 7. RSVP Stats, Daftar Hadir & Feed
    renderRsvpPublic();
    const rsvpNamaInp = document.getElementById('rsvpNama');
    if (rsvpNamaInp && !rsvpNamaInp.value && AppState.guestName !== 'Tamu Undangan') {
      rsvpNamaInp.value = AppState.guestName;
    }

    // 8. Amplop Digital, QRIS & Kado
    const ampSec = document.getElementById('sec-amplop');
    const amplopOn = String(s.amplop_aktif || 'true').toLowerCase() !== 'false';
    ampSec?.classList.toggle('is-hidden', !amplopOn);
    setTxt('amplopCatatan', s.amplop_catatan || '');

    const rekList = document.getElementById('rekeningList');
    if (rekList) {
      rekList.innerHTML = AppState.rekening.map((r) => `
        <div class="lux-card bank-card">
          <div>
            <div style="font-size:0.78rem;color:var(--text-muted);font-weight:700">${escapeHtml(r.bank_nama)}</div>
            <div class="bank-num">${escapeHtml(r.no_rekening)}</div>
            <div style="font-size:0.84rem">a.n. ${escapeHtml(r.atas_nama)}</div>
          </div>
          <button type="button" class="btn-outline" data-copy-val="${escapeHtml(r.no_rekening)}" data-copy-lbl="Nomor rekening ${escapeHtml(r.bank_nama)} disalin!">Salin No. Rek</button>
        </div>`).join('');
    }

    const qrisBox = document.getElementById('qrisPublicBox');
    const qrisImg = document.getElementById('qrisPublicImg');
    if (s.qris_url && qrisImg) {
      qrisImg.src = s.qris_url;
      qrisBox?.classList.remove('is-hidden');
    } else {
      qrisBox?.classList.add('is-hidden');
    }

    const kadoBox = document.getElementById('kadoFisikBox');
    if (s.kado_alamat) {
      kadoBox?.classList.remove('is-hidden');
      setTxt('kadoPenerima', s.kado_nama_penerima || coupleLine);
      setTxt('kadoAlamat', s.kado_alamat || '');
      setTxt('kadoNoHp', s.kado_no_hp ? `Telp/WA: ${s.kado_no_hp}` : '');
    } else {
      kadoBox?.classList.add('is-hidden');
    }

    // 9. Info Section & Floating WA
    setTxt('infoNamaApp', s.nama_app || 'Asix Wedding Digital');
    setTxt('infoJamOperasional', s.jam_operasional || '');
    setTxt('infoMedsos', s.link_medsos || '');

    const kontakWrap = document.getElementById('infoKontakKeluarga');
    if (kontakWrap) {
      const btns = [];
      if (s.kontak_keluarga_1_wa) {
        btns.push(`<a class="btn-outline" href="${formatWaUrl(s.kontak_keluarga_1_wa)}" target="_blank" rel="noopener noreferrer">WA ${escapeHtml(s.kontak_keluarga_1_nama || 'Keluarga 1')}</a>`);
      }
      if (s.kontak_keluarga_2_wa) {
        btns.push(`<a class="btn-outline" href="${formatWaUrl(s.kontak_keluarga_2_wa)}" target="_blank" rel="noopener noreferrer">WA ${escapeHtml(s.kontak_keluarga_2_nama || 'Keluarga 2')}</a>`);
      }
      kontakWrap.innerHTML = btns.join('');
    }

    const supPhone = s.wa_support || '0851-1314-8357';
    const supLink = document.getElementById('infoSupportWaLink');
    if (supLink) {
      supLink.href = formatWaUrl(supPhone);
      supLink.textContent = supPhone;
    }

    const floatWa = document.getElementById('floatingWaBtn');
    if (floatWa) {
      const targetWa = s.wa_admin || s.kontak_keluarga_1_wa || supPhone;
      floatWa.href = formatWaUrl(targetWa, `Halo, saya ${AppState.guestName}, ingin menanyakan informasi undangan pernikahan ${coupleLine}.`);
    }

    renderQrInvitationCard();
    renderAmbientPetals(s.cover_sparkle);
    requestAnimationFrame(observeRevealTargets);
  }

  function renderAvatar(elId, url, initial) {
    const el = document.getElementById(elId);
    if (!el) return;
    const { escapeHtml } = window.AsixCore;
    if (url) {
      el.innerHTML = `<img src="${escapeHtml(url)}" alt="Foto Mempelai" loading="lazy" decoding="async" />`;
    } else {
      el.innerHTML = `<span class="couple-avatar-fallback">${escapeHtml(initial)}</span>`;
    }
  }

  function renderIgLink(elId, handle) {
    const el = document.getElementById(elId);
    if (!el) return;
    const clean = String(handle || '').trim();
    if (!clean) {
      el.classList.add('is-hidden');
      return;
    }
    const user = clean.replace(/^@/, '').replace(/^https?:\/\/(www\.)?instagram\.com\//i, '').replace(/\/$/, '');
    el.href = `https://instagram.com/${encodeURIComponent(user)}`;
    el.textContent = `@${user}`;
    el.classList.remove('is-hidden');
  }

  function renderRsvpPublic() {
    const { AppState, escapeHtml } = window.AsixCore;
    const st = AppState.rsvpStats || {};
    const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = String(v || 0); };
    set('statHadir', st.totalHadir);
    set('statPax', st.totalPaxHadir);
    set('statRagu', st.totalRagu);
    set('statUcapan', st.totalUcapan);

    const hadirBox = document.getElementById('daftarHadirBox');
    const hadirPills = document.getElementById('daftarHadirPills');
    const listHadir = Array.isArray(st.daftarHadir) ? st.daftarHadir : [];
    if (hadirBox && hadirPills) {
      if (!listHadir.length) {
        hadirBox.classList.add('is-hidden');
      } else {
        hadirBox.classList.remove('is-hidden');
        hadirPills.innerHTML = listHadir.map((it) =>
          `<span class="attendee-pill">${escapeHtml(it.nama_tamu)} (${it.jumlah_pax} pax)</span>`
        ).join('');
      }
    }

    const feed = document.getElementById('wishesFeed');
    if (feed) {
      if (!AppState.rsvp.length) {
        feed.innerHTML = '<div class="lux-card text-muted" style="text-align:center">Belum ada ucapan. Jadilah yang pertama mengirim doa restu!</div>';
      } else {
        feed.innerHTML = AppState.rsvp.map((it) => {
          const cls = it.status_hadir === 'Hadir' ? 'status-hadir' : (it.status_hadir === 'Ragu' ? 'status-ragu' : 'status-tidak');
          const paxTxt = it.status_hadir === 'Tidak Hadir' ? '' : ` • ${it.jumlah_pax || 1} pax`;
          return `
            <article class="wish-item">
              <div class="wish-head">
                <span class="wish-name">${escapeHtml(it.nama_tamu)}</span>
                <span class="status-badge ${cls}">${escapeHtml(it.status_hadir)}${paxTxt}</span>
              </div>
              <p class="wish-msg">${escapeHtml(it.ucapan)}</p>
              <div class="wish-time">${escapeHtml(it.waktu)}</div>
            </article>`;
        }).join('');
      }
    }
  }

  /* ======================= PUBLIC INTERACTIONS ======================= */
  function initPublic() {
    const { AppState, AsixAdapter, showToast, openModal, copyText, playRealMp3, getShareBaseLink } = window.AsixCore;

    // 0. Init Interactive Touch Sparkles & Ambient Petals + Scroll Reveal
    initInteractiveSparkles();
    renderAmbientPetals(AppState.pengaturan?.cover_sparkle);
    observeRevealTargets();
    setTimeout(observeRevealTargets, 1400);

    // 1. Tombol Buka Undangan — INSTAN <200ms + Trigger Pure MP3 + Lazy Maps + Reveal
    document.getElementById('btnOpenInvitation')?.addEventListener('click', () => {
      const cover = document.getElementById('coverOverlay');
      AppState.coverOpened = true;
      window.__asixCoverOpened = true;
      document.body.classList.remove('is-locked-scroll');
      playRealMp3();
      if (cover) {
        cover.classList.add('is-closing');
        setTimeout(() => cover.classList.add('is-hidden'), 260);
      }
      window.dispatchEvent(new CustomEvent('asix:cover-opened'));
      requestAnimationFrame(observeRevealTargets);
    });

    // 2. RSVP Status -> toggle Pax visibility
    const statusSel = document.getElementById('rsvpStatus');
    const paxGroup = document.getElementById('rsvpPaxGroup');
    statusSel?.addEventListener('change', () => {
      if (paxGroup) paxGroup.classList.toggle('is-hidden', statusSel.value === 'Tidak Hadir');
    });

    // 3. Submit RSVP
    document.getElementById('rsvpForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = document.getElementById('btnSubmitRsvp');
      const nama_tamu = (document.getElementById('rsvpNama')?.value || '').trim();
      const status_hadir = document.getElementById('rsvpStatus')?.value || 'Hadir';
      const jumlah_pax = status_hadir === 'Tidak Hadir' ? 0 : parseInt(document.getElementById('rsvpPax')?.value || '1', 10);
      const ucapan = (document.getElementById('rsvpUcapan')?.value || '').trim();
      if (!nama_tamu || !ucapan) return showToast('Nama dan ucapan wajib diisi.', 'error');

      if (btn) { btn.disabled = true; btn.textContent = 'Mengirim...'; }
      try {
        const res = await AsixAdapter.submitRsvp({ nama_tamu, status_hadir, jumlah_pax, ucapan });
        if (!res || !res.ok) throw new Error(res?.error || 'Gagal menyimpan RSVP.');
        AppState.rsvp = res.rsvp || AppState.rsvp;
        AppState.rsvpStats = res.rsvpStats || AppState.rsvpStats;
        renderRsvpPublic();
        document.getElementById('rsvpUcapan').value = '';
        showToast(res.message || 'Terima kasih atas konfirmasi & doa restunya!', 'success');
      } catch (err) {
        showToast(err.message || 'Gagal mengirim RSVP.', 'error');
      } finally {
        if (btn) { btn.disabled = false; btn.textContent = 'Kirim Konfirmasi & Ucapan'; }
      }
    });

    // 4. Delegated Copy & Lightbox clicks
    document.addEventListener('click', (e) => {
      const copyBtn = e.target.closest('[data-copy-val]');
      if (copyBtn) {
        copyText(copyBtn.getAttribute('data-copy-val'), copyBtn.getAttribute('data-copy-lbl'));
      }
      const lbBtn = e.target.closest('[data-lightbox-src]');
      if (lbBtn) {
        const img = document.getElementById('lightboxImg');
        const cap = document.getElementById('lightboxCaption');
        if (img) img.src = lbBtn.getAttribute('data-lightbox-src');
        if (cap) cap.textContent = lbBtn.getAttribute('data-lightbox-cap') || '';
        openModal('modalLightbox');
      }
    });

    // 5. QRIS Zoom & Copy Kado
    const openQrisZoom = () => {
      const qrisSrc = AppState.pengaturan?.qris_url;
      if (!qrisSrc) return;
      document.getElementById('lightboxImg').src = qrisSrc;
      document.getElementById('lightboxCaption').textContent = 'Scan QRIS Tanda Kasih';
      openModal('modalLightbox');
    };
    document.getElementById('btnZoomQris')?.addEventListener('click', openQrisZoom);
    document.getElementById('qrisPublicImg')?.addEventListener('click', openQrisZoom);

    document.getElementById('btnCopyKado')?.addEventListener('click', () => {
      const s = AppState.pengaturan || {};
      const txt = `${s.kado_nama_penerima || ''}\n${s.kado_alamat || ''}\n${s.kado_no_hp || ''}`.trim();
      copyText(txt, 'Alamat kado berhasil disalin!');
    });

    // 6. Download QR Card PNG & Copy Link Undangan
    document.getElementById('btnDownloadQrPng')?.addEventListener('click', () => {
      const canvas = document.getElementById('publicQrCanvas');
      if (!canvas) return;
      try {
        const a = document.createElement('a');
        a.download = 'Kartu-QR-Undangan-Asix.png';
        a.href = canvas.toDataURL('image/png');
        a.click();
        showToast('Kartu QR PNG sedang diunduh.', 'success');
      } catch (_) {
        showToast('QR masih dimuat. Coba ulang beberapa detik lagi.', 'error');
      }
    });

    document.getElementById('btnCopyInviteLink')?.addEventListener('click', () => {
      copyText(getShareBaseLink(''), 'Link undangan berhasil disalin!');
    });

    // 7. Tombol Admin di Halaman Info (Langsung Respon!)
    document.getElementById('btnOpenAdminLogin')?.addEventListener('click', () => {
      if (typeof window.openAdminEntryFlow === 'function') window.openAdminEntryFlow();
    });

    // 8. ScrollSpy for Desktop Pills & Mobile Bottom Nav
    const navSections = ['sec-mempelai', 'sec-acara', 'sec-galeri', 'sec-story', 'sec-rsvp', 'sec-amplop', 'sec-info'];
    if ('IntersectionObserver' in window) {
      const navObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const id = entry.target.id;
          document.querySelectorAll('[data-nav-target]').forEach((link) => {
            link.classList.toggle('is-active', link.getAttribute('data-nav-target') === id);
          });
        });
      }, { rootMargin: '-35% 0px -55% 0px' });

      navSections.forEach((id) => {
        const el = document.getElementById(id);
        if (el) navObserver.observe(el);
      });
    }
  }

  window.renderPublicView = renderPublicView;
  window.renderRsvpPublic = renderRsvpPublic;
  window.initPublic = initPublic;
})();
