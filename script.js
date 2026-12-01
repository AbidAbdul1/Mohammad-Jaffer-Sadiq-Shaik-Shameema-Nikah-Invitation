(() => {
  'use strict';

  const cfg = window.WEDDING_CONFIG || {};
  const $ = (id) => document.getElementById(id);
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const mapUrl =
    cfg.venueMapUrl ||
    (cfg.venueAddress
      ? 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(cfg.venueAddress)
      : '');

  /* ------------------------------------------------------------------------
     Hydrate Config Values & Live GPS Link
     ------------------------------------------------------------------------ */
  if (cfg.groom) $('groomName')?.replaceChildren(document.createTextNode(cfg.groom));
  if (cfg.bride) $('brideName')?.replaceChildren(document.createTextNode(cfg.bride));
  if (cfg.muhurtham) $('muhurthamTime')?.replaceChildren(document.createTextNode(cfg.muhurtham));
  if (cfg.ceremony) $('ceremonyTime')?.replaceChildren(document.createTextNode(cfg.ceremony));
  if (cfg.venueName) $('venueName')?.replaceChildren(document.createTextNode(cfg.venueName));
  if (cfg.venueAddress) $('venueAddressDisplay')?.replaceChildren(document.createTextNode(cfg.venueAddress));

  if (mapUrl) {
    $('mapsButton')?.setAttribute('href', mapUrl);
    $('gpsBannerLink')?.setAttribute('href', mapUrl);
  }

  /* ------------------------------------------------------------------------
     Toast & Clipboard Helpers
     ------------------------------------------------------------------------ */
  let toastTimer = null;
  function showToast(message) {
    const toast = $('toast');
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 2800);
  }

  async function copyText(text, successMsg) {
    try {
      await navigator.clipboard.writeText(text);
      showToast(successMsg);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
        showToast(successMsg);
      } catch {
        showToast('Could not copy automatically — please copy from address bar.');
      }
      ta.remove();
    }
  }

  /* ------------------------------------------------------------------------
     Wedding Audio Control (Auto-plays cleanly on Envelope Open tap)
     ------------------------------------------------------------------------ */
  const audio = $('weddingMusic');
  const musicBtn = $('musicToggle');
  const musicLabel = $('musicLabel');

  if (audio) {
    audio.src = cfg.musicFile || 'assets/wedding-song.mp3';
  }

  function syncMusicUI(isPlaying) {
    if (!musicBtn || !musicLabel) return;
    musicBtn.classList.toggle('playing', isPlaying);
    musicBtn.setAttribute('aria-pressed', String(isPlaying));
    musicBtn.setAttribute('aria-label', isPlaying ? 'Pause wedding song' : 'Play wedding song');
    musicLabel.textContent = isPlaying ? 'Playing' : 'Music';
  }

  async function startWeddingMusic() {
    if (!audio) return;
    try {
      await audio.play();
      syncMusicUI(true);
    } catch {
      syncMusicUI(false);
    }
  }

  musicBtn?.addEventListener('click', async () => {
    if (!audio) return;
    try {
      if (audio.paused) {
        await audio.play();
        syncMusicUI(true);
      } else {
        audio.pause();
        syncMusicUI(false);
      }
    } catch {
      syncMusicUI(false);
      showToast('Tap Play again to enable wedding audio.');
    }
  });

  /* ------------------------------------------------------------------------
     One-Time Realistic Rose Petal Shower (Canvas)
     ------------------------------------------------------------------------ */
  let petalShowerPlayed = false;

  function triggerRosePetalShower(countOverride) {
    const petalCanvas = $('rosePetals');
    if (!petalCanvas || prefersReducedMotion) return;

    const ctx = petalCanvas.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = petalCanvas.getBoundingClientRect();
    const w = rect.width || Math.min(window.innerWidth, 430);
    const h = rect.height || window.innerHeight;

    petalCanvas.width = Math.floor(w * dpr);
    petalCanvas.height = Math.floor(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    petalCanvas.classList.remove('done');

    const palette = [
      { main: '#b81d38', edge: '#e04f67' },
      { main: '#96122a', edge: '#c93852' },
      { main: '#d43d58', edge: '#f598a8' },
      { main: '#7a0e23', edge: '#b52a45' },
      { main: '#e26a7e', edge: '#fbd1d8' },
    ];

    const total = countOverride || 48;
    const petals = Array.from({ length: total }, (_, i) => {
      const col = palette[i % palette.length];
      return {
        x: Math.random() * w,
        y: -24 - Math.random() * (h * 0.72),
        size: 8 + Math.random() * 10,
        vy: 1.55 + Math.random() * 1.9,
        vx: (Math.random() - 0.5) * 0.9,
        swayAmp: 0.7 + Math.random() * 1.3,
        swayFreq: 0.018 + Math.random() * 0.02,
        rot: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.05,
        tumble: Math.random() * Math.PI * 2,
        tumbleSpeed: 0.03 + Math.random() * 0.045,
        opacity: 0.82 + Math.random() * 0.18,
        col,
      };
    });

    function drawPetalShape(p) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      const flutter = Math.max(0.24, Math.abs(Math.cos(p.tumble)));
      ctx.scale(1, flutter);
      ctx.globalAlpha = p.opacity;

      const s = p.size;
      const grad = ctx.createLinearGradient(-s, -s, s, s);
      grad.addColorStop(0, p.col.edge);
      grad.addColorStop(0.55, p.col.main);
      grad.addColorStop(1, '#4a0714');

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.85);
      ctx.bezierCurveTo(s * 0.95, -s * 0.75, s * 1.05, s * 0.45, 0, s * 0.95);
      ctx.bezierCurveTo(-s * 0.95, s * 0.45, -s * 0.88, -s * 0.7, 0, -s * 0.85);
      ctx.closePath();
      ctx.fill();

      // Subtle petal highlight vein
      ctx.strokeStyle = 'rgba(255, 224, 230, 0.25)';
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.5);
      ctx.quadraticCurveTo(s * 0.12, 0, 0, s * 0.65);
      ctx.stroke();
      ctx.restore();
    }

    let frame = 0;
    function step() {
      ctx.clearRect(0, 0, w, h);
      frame += 1;
      let active = 0;

      for (const p of petals) {
        p.y += p.vy;
        p.x += p.vx + Math.sin(frame * p.swayFreq + p.tumble) * p.swayAmp;
        p.rot += p.rotSpeed;
        p.tumble += p.tumbleSpeed;

        if (p.y > h * 0.82) {
          p.opacity = Math.max(0, p.opacity - 0.02);
        }

        if (p.y < h + 30 && p.opacity > 0.01) {
          active += 1;
          drawPetalShape(p);
        }
      }

      if (active > 0) {
        requestAnimationFrame(step);
      } else {
        ctx.clearRect(0, 0, w, h);
        petalCanvas.classList.add('done');
      }
    }

    requestAnimationFrame(step);
  }

  /* ------------------------------------------------------------------------
     Ornate Palace Arch Curtain Reveal
     ------------------------------------------------------------------------ */
  const intro = $('intro');
  const openBtn = $('openCurtainBtn');
  let isOpened = false;

  function revealInViewport() {
    const vh = window.innerHeight || 800;
    document.querySelectorAll('[data-reveal]:not(.is-visible)').forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.top < vh + 90) {
        el.classList.add('is-visible');
      }
    });
  }

  function openInvitation() {
    if (isOpened || !intro) return;
    isOpened = true;

    // Start wedding song directly inside the tap gesture
    startWeddingMusic();

    intro.classList.add('opening');
    document.body.classList.remove('locked');
    window.scrollTo({ top: 0, behavior: 'auto' });

    // One-time celebratory rose petal shower as curtains part
    if (!petalShowerPlayed) {
      petalShowerPlayed = true;
      setTimeout(() => triggerRosePetalShower(48), 180);
    }

    setTimeout(revealInViewport, prefersReducedMotion ? 10 : 240);
    setTimeout(() => {
      intro.classList.add('opened');
      revealInViewport();
    }, prefersReducedMotion ? 20 : 1200);
  }

  openBtn?.addEventListener('click', openInvitation);

  /* ------------------------------------------------------------------------
     Interactive Antique-Gold Foil Scratch Card Date Reveal
     ------------------------------------------------------------------------ */
  function initScratchCard() {
    const scratchBox = $('scratchBox');
    const scratchCanvas = $('scratchCanvas');
    const scratchHelper = $('scratchHelper');
    const revealBtn = $('revealDateBtn');
    const topbarDate = $('topbarDate');
    if (!scratchBox || !scratchCanvas) return;

    const ctx = scratchCanvas.getContext('2d', { willReadFrequently: true });
    let isDrawing = false;
    let isRevealed = false;
    let lastPoint = null;
    let strokeCounter = 0;

    function paintGoldFoil() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = scratchBox.clientWidth || 300;
      const h = scratchBox.clientHeight || 104;

      scratchCanvas.width = Math.floor(w * dpr);
      scratchCanvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Rich brushed metallic antique-gold gradient
      const foilGrad = ctx.createLinearGradient(0, 0, w, h);
      foilGrad.addColorStop(0, '#f3d991');
      foilGrad.addColorStop(0.28, '#c9983a');
      foilGrad.addColorStop(0.54, '#f7e4ab');
      foilGrad.addColorStop(0.78, '#b5842a');
      foilGrad.addColorStop(1, '#e6c675');
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = foilGrad;
      ctx.fillRect(0, 0, w, h);

      // Subtle diagonal shimmer grain lines
      ctx.strokeStyle = 'rgba(255, 250, 232, 0.18)';
      ctx.lineWidth = 1;
      for (let x = -h; x < w + h; x += 9) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x + h * 0.55, h);
        ctx.stroke();
      }

      // Inner antique filigree border
      ctx.strokeStyle = 'rgba(72, 24, 14, 0.35)';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(8, 8, w - 16, h - 16);

      // Foil prompt text
      ctx.fillStyle = '#470b17';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '600 11px Cinzel, Georgia, serif';
      ctx.fillText('✦  SCRATCH TO REVEAL  ✦', w / 2, h / 2 - 10);
      ctx.font = 'italic 600 17px "Cormorant Garamond", Georgia, serif';
      ctx.fillText('Our Wedding Date', w / 2, h / 2 + 12);
    }

    function completeReveal() {
      if (isRevealed) return;
      isRevealed = true;
      scratchBox.classList.add('revealed');
      if (topbarDate) topbarDate.textContent = '15 Dec 2026';
      if (scratchHelper) {
        scratchHelper.classList.add('done');
        scratchHelper.innerHTML = '<span>✦ Save the Date — Tuesday, 15 December 2026 ✦</span>';
      }
      showToast('15 December 2026 — Save the Date!');
      triggerRosePetalShower(22);
    }

    function getPos(e) {
      const rect = scratchCanvas.getBoundingClientRect();
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;
      return {
        x: clientX - rect.left,
        y: clientY - rect.top,
      };
    }

    function checkClearedRatio() {
      const { width, height } = scratchCanvas;
      const pixels = ctx.getImageData(0, 0, width, height).data;
      let cleared = 0;
      let sampled = 0;
      // Sample every 16th pixel for instant 60fps performance
      for (let i = 3; i < pixels.length; i += 64) {
        sampled += 1;
        if (pixels[i] < 128) cleared += 1;
      }
      if (sampled > 0 && cleared / sampled >= 0.42) {
        completeReveal();
      }
    }

    function scratchTo(point) {
      if (isRevealed) return;
      ctx.globalCompositeOperation = 'destination-out';
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.lineWidth = 34;

      ctx.beginPath();
      if (lastPoint) {
        ctx.moveTo(lastPoint.x, lastPoint.y);
        ctx.lineTo(point.x, point.y);
      } else {
        ctx.arc(point.x, point.y, 17, 0, Math.PI * 2);
      }
      ctx.stroke();
      lastPoint = point;

      strokeCounter += 1;
      if (strokeCounter % 6 === 0) {
        checkClearedRatio();
      }
    }

    function onStart(e) {
      if (isRevealed) return;
      isDrawing = true;
      lastPoint = null;
      scratchTo(getPos(e));
    }

    function onMove(e) {
      if (!isDrawing || isRevealed) return;
      if (e.cancelable) e.preventDefault();
      scratchTo(getPos(e));
    }

    function onEnd() {
      if (!isDrawing) return;
      isDrawing = false;
      lastPoint = null;
      if (!isRevealed) checkClearedRatio();
    }

    paintGoldFoil();
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        if (!isRevealed && strokeCounter === 0) paintGoldFoil();
      });
    }

    scratchCanvas.addEventListener('mousedown', onStart);
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onEnd);

    scratchCanvas.addEventListener('touchstart', onStart, { passive: true });
    scratchCanvas.addEventListener('touchmove', onMove, { passive: false });
    window.addEventListener('touchend', onEnd);

    revealBtn?.addEventListener('click', completeReveal);
  }

  initScratchCard();

  /* ------------------------------------------------------------------------
     Subtle Ambient Gold Shimmer Canvas (Mobile-Optimized)
     ------------------------------------------------------------------------ */
  const canvas = $('goldDust');
  if (canvas && !prefersReducedMotion) {
    const ctx = canvas.getContext('2d');
    let width = 0;
    let height = 0;
    let particles = [];
    let animFrame = null;

    function resizeCanvas() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const count = width <= 480 ? 18 : 26;
      particles = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        r: 0.9 + Math.random() * 1.6,
        vy: 0.16 + Math.random() * 0.28,
        drift: (Math.random() - 0.5) * 0.2,
        phase: Math.random() * Math.PI * 2,
        twinkle: 0.01 + Math.random() * 0.015,
      }));
    }

    function drawShimmer() {
      ctx.clearRect(0, 0, width, height);
      for (const p of particles) {
        p.y -= p.vy;
        p.phase += p.twinkle;
        p.x += Math.sin(p.phase) * 0.18 + p.drift;

        if (p.y < -10) {
          p.y = height + 10;
          p.x = Math.random() * width;
        }
        if (p.x < -10) p.x = width + 10;
        if (p.x > width + 10) p.x = -10;

        const alpha = 0.12 + 0.28 * (0.5 + 0.5 * Math.sin(p.phase));
        const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 2.4);
        grad.addColorStop(0, `rgba(246, 223, 158, ${alpha})`);
        grad.addColorStop(1, 'rgba(198, 150, 58, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
      animFrame = requestAnimationFrame(drawShimmer);
    }

    resizeCanvas();
    drawShimmer();
    window.addEventListener('resize', resizeCanvas);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && animFrame) {
        cancelAnimationFrame(animFrame);
        animFrame = null;
      } else if (!document.hidden && !animFrame) {
        drawShimmer();
      }
    });
  }

  /* ------------------------------------------------------------------------
     Scroll Reveals, Subtle Parallax, Progress Bar & Bottom Nav Scroll-Spy
     ------------------------------------------------------------------------ */
  const revealNodes = document.querySelectorAll('[data-reveal]');
  if ('IntersectionObserver' in window && !prefersReducedMotion) {
    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const el = entry.target;
          const delay = Number(el.dataset.delay || 0);
          setTimeout(() => el.classList.add('is-visible'), delay);
          observer.unobserve(el);
        });
      },
      { threshold: 0.05, rootMargin: '0px 0px 70px 0px' }
    );
    revealNodes.forEach((el) => revealObserver.observe(el));
  } else {
    revealNodes.forEach((el) => el.classList.add('is-visible'));
  }

  const progressBar = $('scrollProgress');
  const siteHeader = $('siteHeader');
  const heroPortrait = $('heroPortraitParallax');
  const bottomItems = Array.from(document.querySelectorAll('.bnav-item'));
  const navTargets = bottomItems
    .map((item) => ({
      id: item.dataset.section,
      item,
      el: document.getElementById(item.dataset.section),
    }))
    .filter((entry) => entry.el);

  let tickingScroll = false;

  function updateScrollUI() {
    const scrollTop = window.scrollY;
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const ratio = Math.min(1, Math.max(0, scrollTop / maxScroll));

    if (progressBar) {
      progressBar.style.setProperty('--progress', String(ratio));
    }
    if (siteHeader) {
      siteHeader.classList.toggle('scrolled', scrollTop > 16);
    }

    // Subtle silky parallax on Hero arched portrait
    if (heroPortrait && !prefersReducedMotion && scrollTop < 520) {
      const shift = Math.min(24, scrollTop * 0.06);
      const scale = Math.max(0.95, 1 - scrollTop * 0.00012);
      heroPortrait.style.transform = `translate3d(0, ${shift.toFixed(1)}px, 0) scale(${scale.toFixed(4)})`;
    }

    // Bottom nav active section tracking
    const probeY = scrollTop + window.innerHeight * 0.35;
    let currentId = navTargets[0]?.id || 'top';
    for (const target of navTargets) {
      if (target.el.offsetTop <= probeY) {
        currentId = target.id;
      }
    }
    if (scrollTop + window.innerHeight >= document.documentElement.scrollHeight - 40) {
      currentId = 'rsvp';
    }
    bottomItems.forEach((item) => {
      item.classList.toggle('active', item.dataset.section === currentId);
    });

    revealInViewport();
    tickingScroll = false;
  }

  window.addEventListener(
    'scroll',
    () => {
      if (!tickingScroll) {
        tickingScroll = true;
        requestAnimationFrame(updateScrollUI);
      }
    },
    { passive: true }
  );
  updateScrollUI();

  /* ------------------------------------------------------------------------
     Live Countdown Timer
     ------------------------------------------------------------------------ */
  const targetDateStr = cfg.date || '2026-12-15';
  const targetTime = new Date(`${targetDateStr}T00:00:00+05:30`).getTime();
  const prevValues = {};

  function updateCountdown() {
    const diff = targetTime - Date.now();
    if (diff <= 0) {
      const host = $('countdown');
      if (host) {
        host.innerHTML = '<p class="countdown-live-msg">The auspicious wedding day is here!</p>';
      }
      return;
    }

    const parts = {
      days: Math.floor(diff / 86400000),
      hours: Math.floor((diff % 86400000) / 3600000),
      minutes: Math.floor((diff % 3600000) / 60000),
      seconds: Math.floor((diff % 60000) / 1000),
    };

    Object.entries(parts).forEach(([key, val]) => {
      const formatted = String(val).padStart(2, '0');
      const el = $(key);
      if (!el || prevValues[key] === formatted) return;
      el.textContent = formatted;
      if (prevValues[key] !== undefined && !prefersReducedMotion) {
        el.classList.remove('tick-pop');
        void el.offsetWidth;
        el.classList.add('tick-pop');
      }
      prevValues[key] = formatted;
    });
  }

  updateCountdown();
  setInterval(updateCountdown, 1000);

  /* ------------------------------------------------------------------------
     GPS Copy & Calendar (.ics) Download
     ------------------------------------------------------------------------ */
  $('copyMapButton')?.addEventListener('click', () => {
    if (mapUrl) {
      copyText(mapUrl, 'Google Maps GPS link copied!');
    }
  });

  $('calendarButton')?.addEventListener('click', () => {
    const groom = cfg.groom || 'Rajesh';
    const bride = cfg.bride || 'Suneela';
    const icsLines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Rajesh and Suneela//Wedding Invitation//EN',
      'BEGIN:VEVENT',
      'UID:rajesh-suneela-wedding-20261215@invitation',
      'DTSTAMP:20261201T000000Z',
      'DTSTART;TZID=Asia/Kolkata:20261215T155400',
      'DTEND;TZID=Asia/Kolkata:20261215T230000',
      `SUMMARY:Wedding of ${groom} & ${bride}`,
      `DESCRIPTION:Muhurtham: ${cfg.muhurtham || '3:54 PM'}. Wedding Ceremony: ${cfg.ceremony || '7:00 PM onwards'}. GPS Directions: ${mapUrl}`,
      mapUrl ? `LOCATION:${mapUrl}` : '',
      'END:VEVENT',
      'END:VCALENDAR',
    ].filter(Boolean);

    const blob = new Blob([icsLines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `${groom}-and-${bride}-Wedding.ics`;
    link.click();
    URL.revokeObjectURL(link.href);
    showToast('Saved to calendar (.ics downloaded).');
  });

  /* ------------------------------------------------------------------------
     Full-Screen Touch-Swipe Lightbox (All 6 Photos)
     ------------------------------------------------------------------------ */
  const galleryButtons = Array.from(document.querySelectorAll('.photo-tile'));
  const lightbox = $('lightbox');
  const lightboxStage = $('lightboxStage');
  const lightboxImg = $('lightboxImage');
  const lightboxCap = $('lightboxCaption');
  const lightboxCounter = $('lightboxCounter');
  let activeIdx = 0;

  function renderLightbox(index) {
    if (!galleryButtons.length || !lightboxImg || !lightboxCap) return;
    activeIdx = (index + galleryButtons.length) % galleryButtons.length;
    const tile = galleryButtons[activeIdx];
    lightboxImg.src = tile.dataset.full || '';
    lightboxImg.alt = tile.dataset.caption || 'Wedding photograph';
    lightboxCap.textContent = tile.dataset.caption || '';
    if (lightboxCounter) {
      lightboxCounter.textContent = `${activeIdx + 1} / ${galleryButtons.length}`;
    }
  }

  function openLightbox(index) {
    if (!lightbox) return;
    renderLightbox(index);
    lightbox.classList.remove('hidden');
    document.body.classList.add('locked');
  }

  function closeLightbox() {
    if (!lightbox || lightbox.classList.contains('hidden')) return;
    lightbox.classList.add('hidden');
    if (lightboxImg) lightboxImg.src = '';
    if (isOpened) document.body.classList.remove('locked');
  }

  galleryButtons.forEach((btn, idx) => {
    btn.addEventListener('click', () => openLightbox(idx));
  });

  $('closeLightbox')?.addEventListener('click', closeLightbox);
  $('prevLightbox')?.addEventListener('click', () => renderLightbox(activeIdx - 1));
  $('nextLightbox')?.addEventListener('click', () => renderLightbox(activeIdx + 1));

  let touchStartX = 0;
  let touchStartY = 0;

  lightboxStage?.addEventListener(
    'touchstart',
    (e) => {
      touchStartX = e.changedTouches[0].clientX;
      touchStartY = e.changedTouches[0].clientY;
    },
    { passive: true }
  );

  lightboxStage?.addEventListener(
    'touchend',
    (e) => {
      const dx = e.changedTouches[0].clientX - touchStartX;
      const dy = e.changedTouches[0].clientY - touchStartY;
      if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy)) {
        renderLightbox(dx < 0 ? activeIdx + 1 : activeIdx - 1);
      }
    },
    { passive: true }
  );

  lightbox?.addEventListener('click', (e) => {
    if (e.target === lightbox || e.target === lightboxStage) closeLightbox();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeLightbox();
    if (lightbox && !lightbox.classList.contains('hidden')) {
      if (e.key === 'ArrowLeft') renderLightbox(activeIdx - 1);
      if (e.key === 'ArrowRight') renderLightbox(activeIdx + 1);
    }
  });

  /* ------------------------------------------------------------------------
     Direct WhatsApp RSVP Form (+ Optional Google Sheets Mirror)
     ------------------------------------------------------------------------ */
  const rsvpForm = $('rsvpForm');
  const guestCountInput = $('guestCount');
  const guestsField = $('guestsField');
  const formStatus = $('formStatus');

  function syncGuestField() {
    const selected = rsvpForm?.querySelector('input[name="attendance"]:checked')?.value;
    guestsField?.classList.toggle('guests-disabled', selected === 'Regretfully declines');
  }

  rsvpForm?.querySelectorAll('input[name="attendance"]').forEach((radio) => {
    radio.addEventListener('change', syncGuestField);
  });

  $('guestMinus')?.addEventListener('click', () => {
    if (!guestCountInput) return;
    guestCountInput.value = String(Math.max(1, Number(guestCountInput.value || 1) - 1));
  });

  $('guestPlus')?.addEventListener('click', () => {
    if (!guestCountInput) return;
    guestCountInput.value = String(Math.min(6, Number(guestCountInput.value || 1) + 1));
  });

  rsvpForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    const nameInput = $('guestName');
    const name = nameInput?.value.trim() || '';
    if (!name) {
      if (formStatus) formStatus.textContent = 'Please enter your name before sending your RSVP.';
      nameInput?.focus();
      return;
    }

    const groom = cfg.groom || 'Rajesh';
    const bride = cfg.bride || 'Suneela';
    const attendance =
      rsvpForm.querySelector('input[name="attendance"]:checked')?.value || 'Joyfully accepts';
    const isAttending = attendance === 'Joyfully accepts';
    const guests = isAttending ? guestCountInput?.value || '1' : '0';
    const message = $('guestMessage')?.value.trim() || '';
    const submittedAt = new Date().toLocaleString('en-IN', { timeZone: cfg.timezone || 'Asia/Kolkata' });

    // Build clean direct WhatsApp RSVP message
    const lines = [
      `💍 *Wedding RSVP — ${groom} & ${bride}*`,
      `Date: Tuesday, 15 December 2026`,
      ``,
      `*Name:* ${name}`,
      `*Response:* ${isAttending ? '✨ Joyfully Accepts' : 'Regretfully Declines'}`,
    ];
    if (isAttending) {
      lines.push(`*Guests:* ${guests}`);
    }
    if (message) {
      lines.push(`*Wishes:* ${message}`);
    }

    const phone = String(cfg.rsvpWhatsappNumber || '').replace(/\D/g, '');
    const waUrl =
      (phone ? `https://wa.me/${phone}?text=` : 'https://wa.me/?text=') +
      encodeURIComponent(lines.join('\n'));

    // Optional background mirror to Google Sheets if configured
    const rsvpEndpoint = (cfg.rsvpEndpoint || '').trim();
    if (rsvpEndpoint) {
      const params = new URLSearchParams({ name, attendance, guests, message, submittedAt });
      fetch(rsvpEndpoint, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
        body: params.toString(),
      }).catch(() => {});
    }

    try {
      const existing = JSON.parse(localStorage.getItem('raj-suneela-rsvps') || '[]');
      existing.push({ name, attendance, guests, message, submittedAt });
      localStorage.setItem('raj-suneela-rsvps', JSON.stringify(existing));
    } catch {
      // Ignore storage restrictions
    }

    window.open(waUrl, '_blank', 'noopener');

    if (formStatus) {
      formStatus.textContent = isAttending
        ? `Opening WhatsApp for ${name} (${guests} ${Number(guests) === 1 ? 'guest' : 'guests'}) — tap Send in WhatsApp to confirm!`
        : `Opening WhatsApp for ${name} — thank you for letting us know!`;
    }
    showToast('Opening WhatsApp with your RSVP…');
    rsvpForm.reset();
    if (guestCountInput) guestCountInput.value = '1';
    syncGuestField();
  });

  /* ------------------------------------------------------------------------
     Footer WhatsApp Share (with GPS link) & Copy Link
     ------------------------------------------------------------------------ */
  $('shareButton')?.addEventListener('click', () => {
    const groom = cfg.groom || 'Rajesh';
    const bride = cfg.bride || 'Suneela';
    const msg =
      `With love and blessings, we joyfully invite you to celebrate the wedding of ${groom} & ${bride} on Tuesday, 15 December 2026.\n\n` +
      `Muhurtham: ${cfg.muhurtham || '3:54 PM'}\n` +
      `Wedding Ceremony: ${cfg.ceremony || '7:00 PM onwards'}\n` +
      (mapUrl ? `Venue GPS Location: ${mapUrl}\n` : '') +
      `\nOpen Invitation: ${window.location.href}`;
    window.open('https://wa.me/?text=' + encodeURIComponent(msg), '_blank', 'noopener');
  });

  $('copyLinkButton')?.addEventListener('click', () => {
    copyText(window.location.href, 'Invitation link copied!');
  });
})();
