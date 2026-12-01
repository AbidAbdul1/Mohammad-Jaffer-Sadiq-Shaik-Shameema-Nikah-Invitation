(() => {
  'use strict';

  const cfg = window.WEDDING_CONFIG || {};
  const $ = (id) => document.getElementById(id);
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const nikahMapUrl =
    cfg.nikahMapUrl ||
    (cfg.nikahVenueAddress
      ? 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(cfg.nikahVenueAddress)
      : '');

  /* ------------------------------------------------------------------------
     Hydrate Config Values & Venue Maps
     ------------------------------------------------------------------------ */
  if (cfg.groom) $('groomName')?.replaceChildren(document.createTextNode(cfg.groom));
  if (cfg.bride) $('brideName')?.replaceChildren(document.createTextNode(cfg.bride));
  if (cfg.nikahTime) $('nikahTime')?.replaceChildren(document.createTextNode(cfg.nikahTime));
  if (cfg.nikahDateLabel) $('nikahDateLabel')?.replaceChildren(document.createTextNode(cfg.nikahDateLabel));
  if (cfg.nikahVenueName) $('nikahVenueName')?.replaceChildren(document.createTextNode(cfg.nikahVenueName));
  if (cfg.nikahVenueAddress) $('nikahVenueAddress')?.replaceChildren(document.createTextNode(cfg.nikahVenueAddress));

  if (nikahMapUrl) {
    $('nikahMapBanner')?.setAttribute('href', nikahMapUrl);
    $('nikahMapButton')?.setAttribute('href', nikahMapUrl);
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
        showToast('Could not copy automatically — please copy manually.');
      }
      ta.remove();
    }
  }

  /* ------------------------------------------------------------------------
     Wedding Audio Control (Starts on Envelope Open & Repeats in Seamless Loop)
     ------------------------------------------------------------------------ */
  const audio = $('weddingMusic');
  const musicBtn = $('musicToggle');
  const musicLabel = $('musicLabel');

  if (audio) {
    const desiredSrc = cfg.musicFile || 'assets/wedding-song.wav';
    if (audio.getAttribute('src') !== desiredSrc) {
      audio.src = desiredSrc;
    }
    audio.loop = true;
    audio.preload = 'auto';

    // Seamless loop fallback for mobile WebViews
    audio.addEventListener('ended', () => {
      audio.currentTime = 0;
      audio.play().catch(() => {});
    });
    audio.addEventListener('play', () => syncMusicUI(true));
    audio.addEventListener('pause', () => {
      if (!audio.ended) syncMusicUI(false);
    });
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
      audio.loop = true;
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
      showToast('Tap Music again to enable wedding audio.');
    }
  });

  /* ------------------------------------------------------------------------
     Celebratory Mini Crescent Moons & Twinkling Stars Shower (Canvas)
     ------------------------------------------------------------------------ */
  let petalShowerPlayed = false;
  let celestialShowerRaf = null;

  function triggerPetalShower(countOverride) {
    const petalCanvas = $('rosePetals');
    if (!petalCanvas || prefersReducedMotion) return;

    if (celestialShowerRaf) {
      cancelAnimationFrame(celestialShowerRaf);
      celestialShowerRaf = null;
    }

    const ctx = petalCanvas.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = petalCanvas.getBoundingClientRect();
    const w = rect.width || Math.min(window.innerWidth, 430);
    const h = rect.height || window.innerHeight;

    petalCanvas.width = Math.floor(w * dpr);
    petalCanvas.height = Math.floor(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    petalCanvas.classList.remove('done');

    // Champagne gold, antique gold & soft ivory moonlight tones
    const palette = [
      { hi: '#fffbe2', mid: '#f7d568', lo: '#c48d24', glow: 'rgba(255, 224, 128, 0.55)' },
      { hi: '#fffef4', mid: '#f0d794', lo: '#b58628', glow: 'rgba(240, 215, 148, 0.48)' },
      { hi: '#ffffff', mid: '#f7eed2', lo: '#cbb57d', glow: 'rgba(255, 248, 220, 0.45)' },
      { hi: '#fff4c4', mid: '#e5b84b', lo: '#966b18', glow: 'rgba(235, 184, 72, 0.5)' },
    ];

    const kinds = ['star', 'star', 'moon', 'star', 'sparkle', 'moon'];
    const total = countOverride || 48;

    const particles = Array.from({ length: total }, (_, i) => {
      const col = palette[i % palette.length];
      const kind = kinds[i % kinds.length];
      const baseSize = kind === 'moon' ? 6.2 + Math.random() * 3.8 : kind === 'star' ? 4.8 + Math.random() * 3.6 : 4 + Math.random() * 2.8;
      return {
        kind,
        x: Math.random() * w,
        y: -20 - Math.random() * (h * 0.72),
        size: baseSize,
        vy: 1.25 + Math.random() * 1.55,
        vx: (Math.random() - 0.5) * 0.65,
        swayAmp: 0.55 + Math.random() * 1.05,
        swayFreq: 0.016 + Math.random() * 0.02,
        rot: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.036,
        phase: Math.random() * Math.PI * 2,
        twinkleSpeed: 0.045 + Math.random() * 0.04,
        opacity: 0.84 + Math.random() * 0.16,
        col,
      };
    });

    function drawMiniStar(s, grad) {
      const spikes = 5;
      const inner = s * 0.44;
      ctx.beginPath();
      for (let i = 0; i < spikes * 2; i++) {
        const r = i % 2 === 0 ? s : inner;
        const a = (i * Math.PI) / spikes - Math.PI / 2;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = grad;
      ctx.fill();
    }

    function drawMiniSparkle(s, grad) {
      const inner = s * 0.24;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const r = i % 2 === 0 ? s : inner;
        const a = (i * Math.PI) / 4;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = grad;
      ctx.fill();
    }

    function drawMiniCrescent(s, grad) {
      ctx.beginPath();
      ctx.arc(0, 0, s, 0.35 * Math.PI, 1.65 * Math.PI, false);
      ctx.arc(s * 0.42, 0, s * 0.78, 1.52 * Math.PI, 0.48 * Math.PI, true);
      ctx.closePath();
      ctx.fillStyle = grad;
      ctx.fill();
    }

    function drawCelestialPiece(p) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      const twinkle = 0.84 + 0.2 * Math.sin(p.phase);
      ctx.scale(twinkle, twinkle);
      ctx.globalAlpha = p.opacity * (0.76 + 0.24 * Math.sin(p.phase));
      ctx.shadowColor = p.col.glow;
      ctx.shadowBlur = 6;

      const s = p.size;
      const grad = ctx.createLinearGradient(-s, -s, s, s);
      grad.addColorStop(0, p.col.hi);
      grad.addColorStop(0.55, p.col.mid);
      grad.addColorStop(1, p.col.lo);

      if (p.kind === 'moon') {
        drawMiniCrescent(s, grad);
      } else if (p.kind === 'sparkle') {
        drawMiniSparkle(s, grad);
      } else {
        drawMiniStar(s, grad);
      }
      ctx.restore();
    }

    let frame = 0;
    function step() {
      ctx.clearRect(0, 0, w, h);
      frame += 1;
      let active = 0;

      for (const p of particles) {
        p.y += p.vy;
        p.x += p.vx + Math.sin(frame * p.swayFreq + p.phase) * p.swayAmp;
        p.rot += p.rotSpeed;
        p.phase += p.twinkleSpeed;

        if (p.y > h * 0.82) {
          p.opacity = Math.max(0, p.opacity - 0.02);
        }

        if (p.y < h + 24 && p.opacity > 0.01) {
          active += 1;
          drawCelestialPiece(p);
        }
      }

      if (active > 0) {
        celestialShowerRaf = requestAnimationFrame(step);
      } else {
        ctx.clearRect(0, 0, w, h);
        petalCanvas.classList.add('done');
        celestialShowerRaf = null;
      }
    }

    celestialShowerRaf = requestAnimationFrame(step);
  }

  /* ------------------------------------------------------------------------
     3-Act Opening: Light Burst + 4-Flap Envelope -> Full-Screen Hanging Moon
     & Stars Interlude -> Delayed Home Page Reveal
     ------------------------------------------------------------------------ */
  const intro = $('intro');
  const openBtn = $('openCurtainBtn');
  const envelopeStage = $('envelopeStage');
  const celestialStage = $('celestialStage');
  const skipCelestialBtn = $('skipCelestialBtn');
  let isOpened = false;
  let celestialFinished = false;
  let celestialExitTimer = null;

  function revealInViewport() {
    const vh = window.innerHeight || 800;
    document.querySelectorAll('[data-reveal]:not(.is-visible)').forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.top < vh + 90) {
        el.classList.add('is-visible');
      }
    });
  }

  function finishCelestialAndShowHome() {
    if (celestialFinished) return;
    celestialFinished = true;
    clearTimeout(celestialExitTimer);

    if (celestialStage) {
      celestialStage.classList.add('exiting');
      celestialStage.setAttribute('aria-hidden', 'true');
    }
    document.body.classList.remove('locked');
    revealInViewport();

    // Gentle celebratory shower as Home Page greets the guest
    triggerPetalShower(28);

    setTimeout(() => {
      celestialStage?.classList.add('done');
      revealInViewport();
    }, prefersReducedMotion ? 20 : 880);
  }

  function openInvitation() {
    if (isOpened || !intro) return;
    isOpened = true;

    startWeddingMusic();
    window.scrollTo({ top: 0, behavior: 'auto' });

    if (prefersReducedMotion) {
      intro.classList.add('opened');
      celestialStage?.classList.add('done');
      document.body.classList.remove('locked');
      revealInViewport();
      return;
    }

    // Act 1 (0ms): Golden light burst flares & 3D Nikah medallion unlocks
    intro.classList.add('opening');

    // Stage the starry celestial sky right behind the envelope before flaps part
    if (celestialStage) {
      celestialStage.classList.add('active');
      celestialStage.setAttribute('aria-hidden', 'false');
    }

    // Act 1b (200ms): Unfold all 4 embossed flaps in 3D as golden sunburst flares
    setTimeout(() => {
      intro.classList.add('unfolding');
      if (!petalShowerPlayed) {
        petalShowerPlayed = true;
        triggerPetalShower(46);
      }
    }, 200);

    // Act 2 (380ms): Drop in the hanging gold ropes, sculpted crescent moon & twinkling stars across full screen
    setTimeout(() => {
      celestialStage?.classList.add('drop-in');
    }, 380);

    // Clear the opened envelope layer cleanly while the full-screen moon & stars cherish on screen
    setTimeout(() => {
      intro.classList.add('exiting');
    }, 1020);

    setTimeout(() => {
      intro.classList.add('opened');
    }, 1520);

    // Act 3 (4300ms): Delay Home Page until guests cherish the glowing hanging moon & stars, then reveal smoothly
    celestialExitTimer = setTimeout(finishCelestialAndShowHome, 4300);
  }

  openBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    openInvitation();
  });
  envelopeStage?.addEventListener('click', openInvitation);
  skipCelestialBtn?.addEventListener('click', finishCelestialAndShowHome);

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
      const w = scratchBox.clientWidth || 306;
      const h = scratchBox.clientHeight || 108;

      scratchCanvas.width = Math.floor(w * dpr);
      scratchCanvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const foilGrad = ctx.createLinearGradient(0, 0, w, h);
      foilGrad.addColorStop(0, '#f5de9a');
      foilGrad.addColorStop(0.28, '#c69a3f');
      foilGrad.addColorStop(0.54, '#f9e7b4');
      foilGrad.addColorStop(0.78, '#b0842c');
      foilGrad.addColorStop(1, '#e8ca7b');
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = foilGrad;
      ctx.fillRect(0, 0, w, h);

      ctx.strokeStyle = 'rgba(255, 250, 232, 0.2)';
      ctx.lineWidth = 1;
      for (let x = -h; x < w + h; x += 9) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x + h * 0.55, h);
        ctx.stroke();
      }

      ctx.strokeStyle = 'rgba(6, 41, 30, 0.36)';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(8, 8, w - 16, h - 16);

      ctx.fillStyle = '#06291e';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '600 11px Cinzel, Georgia, serif';
      ctx.fillText('☽  SCRATCH TO REVEAL  ☾', w / 2, h / 2 - 10);
      ctx.font = 'italic 600 17px "Cormorant Garamond", Georgia, serif';
      ctx.fillText('Our Nikah Date', w / 2, h / 2 + 12);
    }

    function completeReveal() {
      if (isRevealed) return;
      isRevealed = true;
      scratchBox.classList.add('revealed');
      if (topbarDate) topbarDate.textContent = '13 Dec 2026';
      if (scratchHelper) {
        scratchHelper.classList.add('done');
        scratchHelper.innerHTML = '<span>☽ Insha Allah Nikah · Sunday, 13 December 2026 ☾</span>';
      }
      showToast('13 December 2026 — Save the Nikah Date!');
      triggerPetalShower(24);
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

        const alpha = 0.14 + 0.3 * (0.5 + 0.5 * Math.sin(p.phase));
        const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 2.4);
        grad.addColorStop(0, `rgba(247, 227, 166, ${alpha})`);
        grad.addColorStop(1, 'rgba(198, 154, 63, 0)');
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

    if (heroPortrait && !prefersReducedMotion && scrollTop < 520) {
      const shift = Math.min(22, scrollTop * 0.055);
      const scale = Math.max(0.95, 1 - scrollTop * 0.00012);
      heroPortrait.style.transform = `translate3d(0, ${shift.toFixed(1)}px, 0) scale(${scale.toFixed(4)})`;
    }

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
     Live Countdown Timer to Nikah (Sunday, 13 December 2026 · 12:30 PM IST)
     ------------------------------------------------------------------------ */
  const targetISO = cfg.nikahDateTimeISO || '2026-12-13T12:30:00+05:30';
  const targetTime = new Date(targetISO).getTime();
  const prevValues = {};

  function updateCountdown() {
    const diff = targetTime - Date.now();
    if (diff <= 0) {
      const host = $('countdown');
      if (host) {
        host.innerHTML = '<p class="countdown-live-msg">Nikah Mubarak! The blessed celebration is here.</p>';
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
     Dual Venue Address Copy & Calendar (.ics) Downloads
     ------------------------------------------------------------------------ */
  function downloadICS({ uid, start, end, summary, description, location, filename }) {
    const icsLines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Mohammad Jaffer Sadiq and Shaik Shameema//Nikah Invitation//EN',
      'BEGIN:VEVENT',
      `UID:${uid}`,
      'DTSTAMP:20261201T000000Z',
      `DTSTART;TZID=Asia/Kolkata:${start}`,
      `DTEND;TZID=Asia/Kolkata:${end}`,
      `SUMMARY:${summary}`,
      `DESCRIPTION:${description}`,
      location ? `LOCATION:${location}` : '',
      'END:VEVENT',
      'END:VCALENDAR',
    ].filter(Boolean);

    const blob = new Blob([icsLines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = filename;
    link.click();
    URL.revokeObjectURL(link.href);
  }

  $('copyNikahAddress')?.addEventListener('click', () => {
    const full = `${cfg.nikahVenueName || "Bride's Residence"}, ${cfg.nikahVenueAddress || 'Razakula Ramalayam Road, Kapileswarapuram, Krishna Dist.'}`;
    copyText(full, 'Nikah venue address copied!');
  });

  $('saveNikahCalendar')?.addEventListener('click', () => {
    const groom = cfg.groom || 'Mohammad Jaffer Sadiq';
    const bride = cfg.bride || 'Shaik Shameema';
    const location = `${cfg.nikahVenueName || "Bride's Residence"}, ${cfg.nikahVenueAddress || 'Razakula Ramalayam Road, Kapileswarapuram, Krishna Dist.'}`;
    downloadICS({
      uid: 'jaffer-sadiq-shameema-nikah-20261213@invitation',
      start: '20261213T123000',
      end: '20261213T153000',
      summary: `Insha Allah Nikah — ${groom} & ${bride}`,
      description: `Insha Allah Nikah at ${cfg.nikahTime || '12:30 P.M.'}. Venue: ${location}. Maps: ${nikahMapUrl}`,
      location,
      filename: 'Jaffer-Sadiq-and-Shameema-Nikah.ics',
    });
    showToast('Nikah saved to calendar (.ics downloaded).');
  });

  /* ------------------------------------------------------------------------
     Full-Screen Touch-Swipe Lightbox (All 8 Couple Photos)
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
    lightboxImg.alt = tile.dataset.caption || 'Couple photograph';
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

  function syncAttendanceFields() {
    const selected = rsvpForm?.querySelector('input[name="attendance"]:checked')?.value;
    const isDeclining = selected === 'Regretfully declines';
    guestsField?.classList.toggle('guests-disabled', isDeclining);
  }

  rsvpForm?.querySelectorAll('input[name="attendance"]').forEach((radio) => {
    radio.addEventListener('change', syncAttendanceFields);
  });

  $('guestMinus')?.addEventListener('click', () => {
    if (!guestCountInput) return;
    guestCountInput.value = String(Math.max(1, Number(guestCountInput.value || 1) - 1));
  });

  $('guestPlus')?.addEventListener('click', () => {
    if (!guestCountInput) return;
    guestCountInput.value = String(Math.min(10, Number(guestCountInput.value || 1) + 1));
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

    const groom = cfg.groom || 'Mohammad Jaffer Sadiq';
    const bride = cfg.bride || 'Shaik Shameema';
    const attendance =
      rsvpForm.querySelector('input[name="attendance"]:checked')?.value || 'Joyfully accepts';
    const isAttending = attendance === 'Joyfully accepts';
    const guests = isAttending ? guestCountInput?.value || '1' : '0';
    const message = $('guestMessage')?.value.trim() || '';
    const submittedAt = new Date().toLocaleString('en-IN', { timeZone: cfg.timezone || 'Asia/Kolkata' });

    const lines = [
      `☪️ *Nikah RSVP — ${groom} & ${bride}*`,
      `Date: Sunday, 13 December 2026 at 12:30 P.M.`,
      ``,
      `*Name:* ${name}`,
      `*Response:* ${isAttending ? '✨ Joyfully Accepts (Insha Allah)' : 'Regretfully Declines'}`,
    ];
    if (isAttending) {
      lines.push(`*Guests:* ${guests}`);
    }
    if (message) {
      lines.push(`*Duas & Wishes:* ${message}`);
    }

    const phone = String(cfg.rsvpWhatsappNumber || '').replace(/\D/g, '');
    const waUrl =
      (phone ? `https://wa.me/${phone}?text=` : 'https://wa.me/?text=') +
      encodeURIComponent(lines.join('\n'));

    const rsvpEndpoint = (cfg.rsvpEndpoint || '').trim();
    if (rsvpEndpoint) {
      const params = new URLSearchParams({
        name,
        attendance,
        guests,
        message,
        submittedAt,
      });
      fetch(rsvpEndpoint, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
        body: params.toString(),
      }).catch(() => {});
    }

    try {
      const existing = JSON.parse(localStorage.getItem('jaffer-shameema-rsvps') || '[]');
      existing.push({ name, attendance, guests, message, submittedAt });
      localStorage.setItem('jaffer-shameema-rsvps', JSON.stringify(existing));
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
    syncAttendanceFields();
  });

  /* ------------------------------------------------------------------------
     Footer WhatsApp Share & Copy Link
     ------------------------------------------------------------------------ */
  $('shareButton')?.addEventListener('click', () => {
    const groom = cfg.groom || 'Mohammad Jaffer Sadiq';
    const bride = cfg.bride || 'Shaik Shameema';
    const msg =
      `Bismillah-ir-Rahman-ir-Rahim\n\n` +
      `Mr. Mohammad Razak & Mrs. Mohammad Fathima solicit your gracious presence on the occasion of the Nikah of ${groom} with ${bride}.\n\n` +
      `🌙 Insha Allah Nikah: ${cfg.nikahDateLabel || 'Sunday, 13 December 2026'} at ${cfg.nikahTime || '12:30 P.M.'}\n` +
      `Venue: ${cfg.nikahVenueName || "Bride's Residence"}, ${cfg.nikahVenueAddress || 'Razakula Ramalayam Road, Kapileswarapuram, Krishna Dist.'}\n` +
      (nikahMapUrl ? `Directions: ${nikahMapUrl}\n` : '') +
      `\nOpen Digital Invitation: ${window.location.href}`;
    window.open('https://wa.me/?text=' + encodeURIComponent(msg), '_blank', 'noopener');
  });

  $('copyLinkButton')?.addEventListener('click', () => {
    copyText(window.location.href, 'Invitation link copied!');
  });
})();
