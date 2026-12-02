/* =========================================================
   TLUC25 MOTION & INTERACTION ENGINE (js/motion.js)
   Độc lập hoàn toàn với logic Supabase / Admin trong index.html
   ========================================================= */
(function () {
  'use strict';

  /* =========================================================
     BẢNG CẤU HÌNH BẬT / TẮT & TINH CHỈNH HIỆU ỨNG
     (Chỉ cần đổi true -> false để tắt từng hiệu ứng)
     ========================================================= */
  const FX = Object.assign({
    preloader: true,              // 1. Preloader logo + đếm % + wipe (< 1.4s)
    preloaderOncePerSession: true,//    Chỉ chạy preloader 1 lần mỗi phiên mở tab
    webgl: true,                  // 2. Nền WebGL shader lưới hạt & gradient ở Hero
    webglMaxDpr: 1.5,             //    Giới hạn devicePixelRatio (1.5 - 2) giữ 60fps
    cursor: true,                 // 3. Con trỏ tùy biến + nhãn ngữ cảnh trên thẻ
    magnetic: true,               // 4. Nút chính hút nhẹ về phía con trỏ
    magneticStrength: 0.28,       //    Độ mạnh lực hút (0.15 - 0.4)
    splitText: true,              // 5. Mask reveal chữ cho tiêu đề lớn
    smoothScroll: true,           // 6. Lenis smooth scroll + thanh tiến độ cuộn
    scrollDuration: 1.05,         //    Độ mượt cuộn Lenis (0.8 - 1.3)
    scrollReveal: true,           // 7. Hiện lần lượt (stagger) + parallax nhẹ
    cardTilt: true,               // 8. Nghiêng 3D + glare + viền sáng theo chuột
    tiltMaxDeg: 6,                //    Góc nghiêng tối đa (độ)
    countUp: true,                // 9. Số thống kê đếm từ 0 lên giá trị thật
    routeTransition: true,        // 10. Màn che chuyển trang mượt giữa các route hash
    marquee: true,                // 12a. Dải chữ chạy ngang dưới Hero
    noise: true,                  // 12b. Lớp nhiễu hạt mờ điện ảnh
    heartBurst: true              // 12c. Micro-interaction tim nổ hạt khi yêu thích
  }, window.FX || {});

  window.FX = FX;

  /* =========================================================
     NHẬN DIỆN THIẾT BỊ & TÔN TRỌNG PREFERS-REDUCED-MOTION
     ========================================================= */
  const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isTouchDevice = (window.matchMedia && window.matchMedia('(hover: none), (pointer: coarse)').matches) || navigator.maxTouchPoints > 0;
  const isLowEndDevice =
    (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4) ||
    (navigator.deviceMemory && navigator.deviceMemory <= 4);

  if (prefersReduced) {
    FX.preloader = false;
    FX.webgl = false;
    FX.cursor = false;
    FX.magnetic = false;
    FX.splitText = false;
    FX.smoothScroll = false;
    FX.scrollReveal = false;
    FX.cardTilt = false;
    FX.routeTransition = false;
    FX.heartBurst = false;
  }

  if (isTouchDevice) {
    FX.cursor = false;
    FX.magnetic = false;
    FX.cardTilt = false;
    FX.smoothScroll = false; // Mobile giữ cuộn quán tính tự nhiên của iOS/Android
  }

  if (isTouchDevice || isLowEndDevice) {
    FX.webgl = false; // Tự động chuyển sang nền CSS thay thế để giữ 60fps & tiết kiệm pin
  }

  const hasGSAP = typeof window.gsap !== 'undefined';
  const hasScrollTrigger = hasGSAP && typeof window.ScrollTrigger !== 'undefined';
  if (hasScrollTrigger) {
    window.gsap.registerPlugin(window.ScrollTrigger);
  }

  let lenisInstance = null;
  let isSplittingTitle = false;
  let isRouteAnimating = false;

  /* =========================================================
     1. PRELOADER NGẮN (< 1.4s): LOGO + ĐẾM % + WIPE LÊN
     ========================================================= */
  function initPreloader(onComplete) {
    const KEY = 'tluc25_fx_preloader_seen';
    let seen = false;
    try { seen = sessionStorage.getItem(KEY) === 'true'; } catch (e) {}

    if (!FX.preloader || !hasGSAP || (FX.preloaderOncePerSession && seen)) {
      if (typeof onComplete === 'function') onComplete();
      return;
    }

    const el = document.createElement('div');
    el.className = 'fx-preloader';
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML =
      '<div class="fx-preloader-inner">' +
        '<div class="fx-preloader-brand">' +
          '<svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">' +
            '<defs><linearGradient id="fxPreGrad" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse"><stop stop-color="#2563eb"/><stop offset="1" stop-color="#38bdf8"/></linearGradient></defs>' +
            '<rect width="64" height="64" rx="16" fill="url(#fxPreGrad)"/>' +
            '<path d="M16 19H48V25.5H35.5V48H28.5V25.5H16V19Z" fill="#ffffff"/>' +
            '<circle cx="46.5" cy="43.5" r="5.5" fill="#fde047"/>' +
          '</svg>' +
          '<span class="fx-preloader-name">Tluc<span>25</span></span>' +
        '</div>' +
        '<div class="fx-preloader-bar"><div class="fx-preloader-fill"></div></div>' +
        '<div class="fx-preloader-percent">0%</div>' +
      '</div>';

    document.body.appendChild(el);

    const brand = el.querySelector('.fx-preloader-brand');
    const fill = el.querySelector('.fx-preloader-fill');
    const pctEl = el.querySelector('.fx-preloader-percent');
    const counter = { val: 0 };

    const tl = window.gsap.timeline({
      onComplete: function () {
        if (el.parentNode) el.parentNode.removeChild(el);
        try { sessionStorage.setItem(KEY, 'true'); } catch (e) {}
        if (typeof onComplete === 'function') onComplete();
      }
    });

    tl.to(brand, { opacity: 1, y: 0, duration: 0.35, ease: 'power3.out' })
      .to(counter, {
        val: 100,
        duration: 0.62,
        ease: 'power2.inOut',
        onUpdate: function () {
          pctEl.textContent = Math.round(counter.val) + '%';
        }
      }, '-=0.15')
      .to(fill, { scaleX: 1, duration: 0.62, ease: 'power2.inOut' }, '<')
      .to(el, {
        yPercent: -100,
        duration: 0.42,
        ease: 'power4.inOut'
      }, '+=0.05');
  }

  /* =========================================================
     2. NỀN WEBGL SHADER Ở HERO (LƯỚI HẠT + GRADIENT XANH DƯƠNG)
     Tự tạm dừng khi khuất màn hình / chuyển tab; có CSS fallback
     ========================================================= */
  function initHeroWebGL() {
    const hero = document.querySelector('.hero-banner');
    if (!hero) return;

    const fallback = document.createElement('div');
    fallback.className = 'fx-hero-fallback';
    fallback.setAttribute('aria-hidden', 'true');
    hero.insertBefore(fallback, hero.firstChild);

    if (!FX.webgl) {
      hero.classList.add('fx-webgl-fallback');
      return;
    }

    const canvas = document.createElement('canvas');
    canvas.className = 'fx-hero-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    hero.insertBefore(canvas, hero.firstChild);

    const gl = canvas.getContext('webgl', {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: 'high-performance'
    });

    if (!gl) {
      hero.classList.add('fx-webgl-fallback');
      return;
    }

    const vertSrc = [
      'attribute vec2 a_pos;',
      'varying vec2 v_uv;',
      'void main() {',
      '  v_uv = a_pos * 0.5 + 0.5;',
      '  gl_Position = vec4(a_pos, 0.0, 1.0);',
      '}'
    ].join('\n');

    const fragSrc = [
      'precision mediump float;',
      'varying vec2 v_uv;',
      'uniform float u_time;',
      'uniform vec2 u_res;',
      'uniform vec2 u_mouse;',
      'void main() {',
      '  vec2 uv = v_uv;',
      '  vec2 aspect = vec2(u_res.x / max(u_res.y, 1.0), 1.0);',
      '  vec2 p = (uv - 0.5) * aspect;',
      '  vec2 m = (u_mouse - 0.5) * aspect;',
      '  float t = u_time * 0.35;',
      '  // Sóng gradient xanh dương mềm trên nền tối #0a0a0a',
      '  float w1 = sin(p.x * 2.6 + t) * cos(p.y * 2.2 - t * 0.8);',
      '  float w2 = sin((p.x + p.y) * 3.1 - t * 1.1) * 0.5;',
      '  float aurora = smoothstep(-0.35, 0.95, w1 * 0.55 + w2 * 0.45);',
      '  // Điểm sáng theo chuột',
      '  float distM = length(p - m);',
      '  float spotlight = exp(-distM * 3.2);',
      '  // Lưới hạt tinh tế phản chiếu ánh sáng theo chuột',
      '  vec2 px = uv * u_res;',
      '  float spacing = 26.0;',
      '  vec2 cell = fract(px / spacing) - 0.5;',
      '  float dotDist = length(cell * spacing);',
      '  float dotMask = smoothstep(1.55, 0.6, dotDist);',
      '  float dotBoost = 0.14 + spotlight * 0.85 + aurora * 0.18;',
      '  vec3 base = vec3(0.039, 0.039, 0.045);',
      '  vec3 blueDeep = vec3(0.090, 0.255, 0.680);',
      '  vec3 blueGlow = vec3(0.220, 0.741, 0.973);',
      '  vec3 col = base;',
      '  col += blueDeep * aurora * 0.34;',
      '  col += mix(blueDeep, blueGlow, 0.55) * spotlight * 0.38;',
      '  col += mix(vec3(0.45, 0.62, 0.92), blueGlow, spotlight) * dotMask * dotBoost * 0.48;',
      '  // Vignette nhẹ ở mép',
      '  float vig = smoothstep(1.25, 0.25, length(p));',
      '  col *= mix(0.76, 1.04, vig);',
      '  gl_FragColor = vec4(col, 1.0);',
      '}'
    ].join('\n');

    function compile(type, source) {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, source);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        gl.deleteShader(sh);
        return null;
      }
      return sh;
    }

    const vs = compile(gl.VERTEX_SHADER, vertSrc);
    const fs = compile(gl.FRAGMENT_SHADER, fragSrc);
    if (!vs || !fs) {
      hero.classList.add('fx-webgl-fallback');
      return;
    }

    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      hero.classList.add('fx-webgl-fallback');
      return;
    }

    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

    const locPos = gl.getAttribLocation(prog, 'a_pos');
    gl.enableVertexAttribArray(locPos);
    gl.vertexAttribPointer(locPos, 2, gl.FLOAT, false, 0, 0);

    const uTime = gl.getUniformLocation(prog, 'u_time');
    const uRes = gl.getUniformLocation(prog, 'u_res');
    const uMouse = gl.getUniformLocation(prog, 'u_mouse');

    const maxDpr = Math.min(Math.max(Number(FX.webglMaxDpr) || 1.5, 1), 2);
    let width = 1, height = 1;

    function resize() {
      const rect = hero.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
      width = Math.max(1, Math.floor(rect.width * dpr));
      height = Math.max(1, Math.floor(rect.height * dpr));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
        gl.viewport(0, 0, width, height);
      }
    }

    resize();
    if (window.ResizeObserver) {
      new ResizeObserver(resize).observe(hero);
    } else {
      window.addEventListener('resize', resize, { passive: true });
    }

    const mouse = { x: 0.72, y: 0.62, tx: 0.72, ty: 0.62 };
    hero.addEventListener('pointermove', function (e) {
      const rect = hero.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      mouse.tx = (e.clientX - rect.left) / rect.width;
      mouse.ty = 1.0 - (e.clientY - rect.top) / rect.height;
    }, { passive: true });

    hero.addEventListener('pointerleave', function () {
      mouse.tx = 0.72;
      mouse.ty = 0.62;
    }, { passive: true });

    let isVisible = true;
    let rafId = null;
    let startTime = performance.now();

    function render(now) {
      if (!isVisible || document.hidden) {
        rafId = null;
        return;
      }
      mouse.x += (mouse.tx - mouse.x) * 0.08;
      mouse.y += (mouse.ty - mouse.y) * 0.08;

      gl.uniform1f(uTime, (now - startTime) * 0.001);
      gl.uniform2f(uRes, width, height);
      gl.uniform2f(uMouse, mouse.x, mouse.y);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      rafId = requestAnimationFrame(render);
    }

    function startLoop() {
      if (!rafId && isVisible && !document.hidden) {
        rafId = requestAnimationFrame(render);
      }
    }

    if (window.IntersectionObserver) {
      const io = new IntersectionObserver(function (entries) {
        isVisible = Boolean(entries[0] && entries[0].isIntersecting);
        if (isVisible) startLoop();
      }, { threshold: 0.02 });
      io.observe(hero);
    }

    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) startLoop();
    });

    startLoop();
  }

  /* =========================================================
     3. CON TRỎ CHUỘT TÙY BIẾN (CHẤM + VÒNG TRỄ + NHÃN NGỮ CẢNH)
     ========================================================= */
  function initCustomCursor() {
    if (!FX.cursor || !hasGSAP) return;

    const dot = document.createElement('div');
    dot.className = 'fx-cursor-dot';
    dot.setAttribute('aria-hidden', 'true');

    const ring = document.createElement('div');
    ring.className = 'fx-cursor-ring';
    ring.setAttribute('aria-hidden', 'true');
    ring.innerHTML = '<span class="fx-cursor-label"></span>';
    const labelEl = ring.querySelector('.fx-cursor-label');

    document.body.appendChild(dot);
    document.body.appendChild(ring);
    document.documentElement.classList.add('fx-cursor-active');

    const moveDotX = window.gsap.quickTo(dot, 'x', { duration: 0.08, ease: 'power3.out' });
    const moveDotY = window.gsap.quickTo(dot, 'y', { duration: 0.08, ease: 'power3.out' });
    const moveRingX = window.gsap.quickTo(ring, 'x', { duration: 0.28, ease: 'power3.out' });
    const moveRingY = window.gsap.quickTo(ring, 'y', { duration: 0.28, ease: 'power3.out' });

    let shown = false;

    window.addEventListener('pointermove', function (e) {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      if (!shown) {
        shown = true;
        dot.style.opacity = '1';
        ring.style.opacity = '1';
      }
      moveDotX(e.clientX);
      moveDotY(e.clientY);
      moveRingX(e.clientX);
      moveRingY(e.clientY);

      const target = e.target;
      if (!target || !target.closest) return;

      // Ẩn con trỏ tùy biến khi gõ chữ hoặc rê vào khung xem PDF
      if (target.closest('input, textarea, select, iframe')) {
        dot.classList.add('is-hidden');
        ring.classList.add('is-hidden');
        return;
      }
      dot.classList.remove('is-hidden');
      ring.classList.remove('is-hidden');

      const interactive = target.closest('a, button, .dropzone');
      const card = target.closest('.item-card');
      const progressCard = target.closest('.progress-card');

      if (card && !interactive) {
        const isLinkCard = Boolean(card.querySelector('[data-track-link-view]'));
        labelEl.textContent = isLinkCard ? 'MỞ ĐỀ' : 'XEM FILE';
        ring.classList.add('is-card');
        ring.classList.remove('is-hover');
      } else if (progressCard) {
        labelEl.textContent = 'XEM MÔN';
        ring.classList.add('is-card');
        ring.classList.remove('is-hover');
      } else if (interactive) {
        ring.classList.add('is-hover');
        ring.classList.remove('is-card');
      } else {
        ring.classList.remove('is-hover', 'is-card');
      }
    }, { passive: true });

    document.addEventListener('pointerleave', function () {
      dot.style.opacity = '0';
      ring.style.opacity = '0';
      shown = false;
    });
  }

  /* =========================================================
     4. NÚT MAGNETIC (HÚT NHẸ VỀ PHÍA CON TRỎ)
     ========================================================= */
  function initMagneticButtons() {
    if (!FX.magnetic || !hasGSAP) return;

    const SELECTOR = '.btn-primary, .ai-launcher, #gateYesBtn, #desktopThemeBtn';
    let activeBtn = null;

    document.addEventListener('pointermove', function (e) {
      const btn = e.target && e.target.closest ? e.target.closest(SELECTOR) : null;

      if (activeBtn && activeBtn !== btn) {
        window.gsap.to(activeBtn, { x: 0, y: 0, duration: 0.45, ease: 'elastic.out(1, 0.5)' });
        activeBtn = null;
      }

      if (btn && !btn.disabled) {
        activeBtn = btn;
        const rect = btn.getBoundingClientRect();
        const dx = (e.clientX - (rect.left + rect.width / 2)) * FX.magneticStrength;
        const dy = (e.clientY - (rect.top + rect.height / 2)) * FX.magneticStrength;
        const maxShift = 10;
        const cx = Math.max(-maxShift, Math.min(maxShift, dx));
        const cy = Math.max(-maxShift, Math.min(maxShift, dy));
        window.gsap.to(btn, { x: cx, y: cy, duration: 0.25, ease: 'power3.out' });
      }
    }, { passive: true });

    document.addEventListener('pointerleave', function () {
      if (activeBtn) {
        window.gsap.to(activeBtn, { x: 0, y: 0, duration: 0.45, ease: 'elastic.out(1, 0.5)' });
        activeBtn = null;
      }
    });
  }

  /* =========================================================
     5. HÀM TÁCH CHỮ TỰ VIẾT + MASK REVEAL (CHUẨN DẤU TIẾNG VIỆT)
     ========================================================= */
  function segmentGraphemes(str) {
    if (typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function') {
      const seg = new Intl.Segmenter('vi', { granularity: 'grapheme' });
      return Array.from(seg.segment(str), function (s) { return s.segment; });
    }
    return Array.from(str);
  }

  function animateSplitText(el, delaySec) {
    if (!FX.splitText || !hasGSAP || !el) return;
    const raw = (el.textContent || '').trim();
    if (!raw) return;

    isSplittingTitle = true;
    const words = raw.split(/\s+/);
    const frag = document.createDocumentFragment();
    const chars = [];

    words.forEach(function (word, wIdx) {
      const wordWrap = document.createElement('span');
      wordWrap.className = 'fx-split-word';

      segmentGraphemes(word).forEach(function (ch) {
        const span = document.createElement('span');
        span.className = 'fx-split-char';
        span.textContent = ch;
        wordWrap.appendChild(span);
        chars.push(span);
      });

      frag.appendChild(wordWrap);
      if (wIdx < words.length - 1) {
        frag.appendChild(document.createTextNode(' '));
      }
    });

    el.innerHTML = '';
    el.appendChild(frag);
    setTimeout(function () { isSplittingTitle = false; }, 30);

    window.gsap.fromTo(
      chars,
      { yPercent: 115, opacity: 0 },
      {
        yPercent: 0,
        opacity: 1,
        duration: 0.58,
        stagger: 0.018,
        delay: delaySec || 0,
        ease: 'power4.out',
        clearProps: 'transform'
      }
    );
  }

  function initTitleRevealObserver() {
    if (!FX.splitText || !hasGSAP) return;
    const heroTitle = document.getElementById('heroTitle');
    if (!heroTitle) return;

    let lastText = heroTitle.textContent.trim();
    const obs = new MutationObserver(function () {
      if (isSplittingTitle) return;
      const nowText = (heroTitle.textContent || '').trim();
      if (nowText && nowText !== lastText) {
        lastText = nowText;
        animateSplitText(heroTitle, 0.06);
      }
    });
    obs.observe(heroTitle, { childList: true, characterData: true, subtree: true });
  }

  /* =========================================================
     6. LENIS SMOOTH SCROLL + THANH TIẾN ĐỘ CUỘN ĐẦU TRANG
     ========================================================= */
  function initSmoothScrollAndProgress() {
    // Thanh tiến độ cuộn mảnh ở mép trên màn hình
    const barWrap = document.createElement('div');
    barWrap.className = 'fx-scroll-progress';
    barWrap.setAttribute('aria-hidden', 'true');
    barWrap.innerHTML = '<div class="fx-scroll-progress-bar"></div>';
    document.body.appendChild(barWrap);
    const bar = barWrap.querySelector('.fx-scroll-progress-bar');

    function updateProgress() {
      const docH = document.documentElement.scrollHeight - window.innerHeight;
      const pct = docH > 0 ? Math.min(1, Math.max(0, window.scrollY / docH)) : 0;
      bar.style.transform = 'scaleX(' + pct.toFixed(4) + ')';
    }
    window.addEventListener('scroll', updateProgress, { passive: true });
    updateProgress();

    // Đánh dấu các vùng cuộn riêng để Lenis không tranh chấp cuộn
    document.querySelectorAll('.sidebar-scroll, .modal-body, .relation-picker, .ai-messages, .horizontal-strip')
      .forEach(function (node) { node.setAttribute('data-lenis-prevent', ''); });

    if (!FX.smoothScroll || typeof window.Lenis === 'undefined') return;

    lenisInstance = new window.Lenis({
      duration: FX.scrollDuration,
      easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); },
      smoothWheel: true,
      wheelMultiplier: 0.95
    });

    lenisInstance.on('scroll', function () {
      updateProgress();
      if (hasScrollTrigger) window.ScrollTrigger.update();
    });

    if (hasGSAP) {
      window.gsap.ticker.add(function (time) {
        if (lenisInstance) lenisInstance.raf(time * 1000);
      });
      window.gsap.ticker.lagSmoothing(0);
    } else {
      (function raf(time) {
        if (lenisInstance) lenisInstance.raf(time);
        requestAnimationFrame(raf);
      })(0);
    }

    // Tự dừng Lenis khi mở Modal (đồng bộ với body.modal-open)
    new MutationObserver(function () {
      if (!lenisInstance) return;
      if (document.body.classList.contains('modal-open')) lenisInstance.stop();
      else lenisInstance.start();
    }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  }

  /* =========================================================
     7. SCROLL REVEAL (STAGGER) & PARALLAX NHẸ
     ========================================================= */
  function animateCardsBatch(container) {
    if (!FX.scrollReveal || !hasGSAP || !container) return;
    const cards = Array.from(container.querySelectorAll('.item-card:not([data-fx-revealed])'));
    if (cards.length === 0) return;

    cards.forEach(function (c) { c.setAttribute('data-fx-revealed', '1'); });
    window.gsap.fromTo(
      cards,
      { y: 22, opacity: 0 },
      {
        y: 0,
        opacity: 1,
        duration: 0.48,
        stagger: { amount: Math.min(0.32, cards.length * 0.045) },
        ease: 'power3.out',
        clearProps: 'transform,opacity'
      }
    );
  }

  function initScrollRevealAndParallax() {
    if (!FX.scrollReveal || !hasGSAP) return;

    // Hiện dần các thẻ thống kê
    const statCards = document.querySelectorAll('#homeStatsSection .stat-card');
    if (statCards.length) {
      window.gsap.fromTo(
        statCards,
        { y: 18, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.5, stagger: 0.07, ease: 'power3.out', clearProps: 'transform,opacity' }
      );
    }

    // Parallax nhẹ cho nền WebGL bên trong Hero khi cuộn trang
    if (hasScrollTrigger) {
      const heroCanvas = document.querySelector('.fx-hero-canvas, .fx-hero-fallback');
      const hero = document.querySelector('.hero-banner');
      if (hero && heroCanvas) {
        window.gsap.to(heroCanvas, {
          y: 26,
          ease: 'none',
          scrollTrigger: {
            trigger: hero,
            start: 'top top',
            end: 'bottom top',
            scrub: true
          }
        });
      }
    }

    // Theo dõi các lưới thẻ được Supabase render động để chạy stagger mượt
    const grids = ['catalogContainer', 'trendingGrid', 'featuredGrid', 'recentGrid', 'sharedItemSection'];
    grids.forEach(function (id) {
      const target = document.getElementById(id);
      if (!target) return;
      const obs = new MutationObserver(function () {
        animateCardsBatch(target);
        if (hasScrollTrigger) window.ScrollTrigger.refresh();
      });
      obs.observe(target, { childList: true, subtree: true });
    });
  }

  /* =========================================================
     8. THẺ TÀI LIỆU: 3D TILT + GLARE + VIỀN GRADIENT PHÁT SÁNG
     ========================================================= */
  function initCardTiltAndGlare() {
    if (!FX.cardTilt) return;

    let currentCard = null;
    const maxDeg = Number(FX.tiltMaxDeg) || 6;

    function resetCard(card) {
      if (!card) return;
      card.classList.remove('is-tilting');
      card.style.setProperty('--glow-op', '0');
      if (hasGSAP) {
        window.gsap.to(card, {
          rotateX: 0,
          rotateY: 0,
          y: 0,
          duration: 0.45,
          ease: 'power3.out',
          clearProps: 'transform'
        });
      } else {
        card.style.transform = '';
      }
    }

    document.addEventListener('pointermove', function (e) {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      const card = e.target && e.target.closest ? e.target.closest('.item-card') : null;

      if (currentCard && currentCard !== card) {
        resetCard(currentCard);
        currentCard = null;
      }
      if (!card) return;

      currentCard = card;
      card.classList.add('is-tilting');
      const rect = card.getBoundingClientRect();
      const px = (e.clientX - rect.left) / rect.width;
      const py = (e.clientY - rect.top) / rect.height;

      const rotY = (px - 0.5) * (maxDeg * 2);
      const rotX = (0.5 - py) * (maxDeg * 2);

      card.style.setProperty('--mx', (px * 100).toFixed(1) + '%');
      card.style.setProperty('--my', (py * 100).toFixed(1) + '%');
      card.style.setProperty('--glow-op', '1');
      card.style.transform =
        'perspective(900px) rotateX(' + rotX.toFixed(2) + 'deg) rotateY(' + rotY.toFixed(2) + 'deg) translateY(-3px)';
    }, { passive: true });

    document.addEventListener('pointerleave', function () {
      if (currentCard) {
        resetCard(currentCard);
        currentCard = null;
      }
    });
  }

  /* =========================================================
     9. SỐ THỐNG KÊ CHẠY ĐẾM TỪ 0 LÊN GIÁ TRỊ THẬT (COUNT-UP)
     ========================================================= */
  function initStatCountUp() {
    if (!FX.countUp || !hasGSAP) return;
    const ids = ['statSubjects', 'statLinks', 'statFiles', 'statRecent'];

    ids.forEach(function (id) {
      const el = document.getElementById(id);
      if (!el) return;

      let animating = false;
      let lastTarget = -1;

      function runCount(targetVal) {
        if (targetVal <= 0 || targetVal === lastTarget) return;
        lastTarget = targetVal;
        const obj = { v: 0 };
        animating = true;
        window.gsap.to(obj, {
          v: targetVal,
          duration: 1.05,
          ease: 'power2.out',
          onUpdate: function () {
            el.textContent = Math.round(obj.v).toLocaleString('vi-VN');
          },
          onComplete: function () {
            el.textContent = targetVal.toLocaleString('vi-VN');
            animating = false;
          }
        });
      }

      const obs = new MutationObserver(function () {
        if (animating) return;
        const num = parseInt((el.textContent || '').replace(/[^\d]/g, ''), 10);
        if (!isNaN(num) && num > 0) {
          runCount(num);
        }
      });
      obs.observe(el, { childList: true, characterData: true, subtree: true });
    });
  }

  /* =========================================================
     10. CHUYỂN TRANG HASH MƯỢT (MÀN CHE + SLIDE IN)
     ========================================================= */
  function initRouteTransitions() {
    if (!FX.routeTransition || !hasGSAP) return;

    const curtain = document.createElement('div');
    curtain.className = 'fx-route-curtain';
    curtain.setAttribute('aria-hidden', 'true');
    document.body.appendChild(curtain);

    const mainEl = document.querySelector('.main-content');

    function playOutAndEnter() {
      if (lenisInstance) lenisInstance.scrollTo(0, { immediate: true });
      else window.scrollTo(0, 0);

      window.gsap.set(curtain, { transformOrigin: 'top center' });
      window.gsap.to(curtain, {
        scaleY: 0,
        duration: 0.34,
        ease: 'power3.inOut',
        onComplete: function () { isRouteAnimating = false; }
      });

      if (mainEl) {
        window.gsap.fromTo(
          mainEl,
          { opacity: 0.25, y: 16 },
          { opacity: 1, y: 0, duration: 0.42, ease: 'power3.out', clearProps: 'transform,opacity' }
        );
      }
    }

    // Chặn nhẹ các link hash nội bộ để kéo màn che vào rồi mới đổi route
    document.addEventListener('click', function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.defaultPrevented) return;
      const link = e.target && e.target.closest ? e.target.closest('a[href^="#/"]') : null;
      if (!link || link.target === '_blank') return;

      const targetHash = link.getAttribute('href');
      if (!targetHash || targetHash === location.hash || isRouteAnimating) return;

      e.preventDefault();
      isRouteAnimating = true;
      window.gsap.set(curtain, { transformOrigin: 'bottom center' });
      window.gsap.to(curtain, {
        scaleY: 1,
        duration: 0.18,
        ease: 'power2.in',
        onComplete: function () {
          location.hash = targetHash;
        }
      });
    });

    window.addEventListener('hashchange', function () {
      if (isRouteAnimating) {
        setTimeout(playOutAndEnter, 60);
      } else if (mainEl) {
        window.gsap.fromTo(
          mainEl,
          { opacity: 0.35, y: 14 },
          { opacity: 1, y: 0, duration: 0.35, ease: 'power3.out', clearProps: 'transform,opacity' }
        );
      }
    });
  }

  /* =========================================================
     12. CHI TIẾT TINH TẾ: NOISE + MARQUEE MÔN HỌC + TIM NỔ HẠT
     ========================================================= */
  function initNoiseOverlay() {
    if (!FX.noise) return;
    const noise = document.createElement('div');
    noise.className = 'fx-noise-overlay';
    noise.setAttribute('aria-hidden', 'true');
    document.body.appendChild(noise);
  }

  function initMarquee() {
    if (!FX.marquee) return;
    const hero = document.querySelector('.hero-banner');
    if (!hero || !hero.parentNode) return;

    const wrap = document.createElement('div');
    wrap.className = 'fx-marquee-wrap';
    wrap.setAttribute('aria-hidden', 'true');
    hero.parentNode.insertBefore(wrap, hero.nextSibling);

    function renderMarquee(items) {
      const list = items && items.length ? items : [
        'TLUC25 • IUHER',
        'KHO ĐỀ AZOTA MIỄN PHÍ',
        'TÀI LIỆU ÔN THI CHỌN LỌC',
        'TRỢ LÝ AI TANLUC',
        'THEO DÕI TIẾN ĐỘ ÔN BÀI'
      ];
      const groupHTML = '<div class="fx-marquee-group">' +
        list.map(function (txt) {
          return '<span class="fx-marquee-item"><span class="fx-marquee-dot"></span><span>' + txt + '</span></span>';
        }).join('') +
      '</div>';
      wrap.innerHTML = '<div class="fx-marquee-track">' + groupHTML + groupHTML + '</div>';
    }

    renderMarquee();

    // Tự động đồng bộ tên môn học thật khi Supabase tải xong danh sách sidebar
    const subjList = document.getElementById('subjectNavList');
    if (subjList) {
      new MutationObserver(function () {
        const labels = Array.from(subjList.querySelectorAll('.nav-label'))
          .map(function (el) { return (el.textContent || '').trim(); })
          .filter(Boolean);
        if (labels.length > 0) {
          renderMarquee(['TLUC25 • IUHER', 'AZOTA LUYỆN ĐỀ'].concat(labels));
        }
      }).observe(subjList, { childList: true });
    }
  }

  function initHeartBurst() {
    if (!FX.heartBurst || !hasGSAP) return;

    // Bắt ở pha capture trước khi index.html re-render lại thẻ
    document.addEventListener('click', function (e) {
      const btn = e.target && e.target.closest ? e.target.closest('.fav-btn') : null;
      if (!btn || btn.classList.contains('active')) return;

      const rect = btn.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;

      const ring = document.createElement('div');
      ring.className = 'fx-heart-ring';
      ring.style.left = cx + 'px';
      ring.style.top = cy + 'px';
      document.body.appendChild(ring);

      window.gsap.fromTo(
        ring,
        { scale: 0.4, opacity: 0.9 },
        {
          scale: 2.3,
          opacity: 0,
          duration: 0.48,
          ease: 'power2.out',
          onComplete: function () { if (ring.parentNode) ring.parentNode.removeChild(ring); }
        }
      );

      const colors = ['#f43f5e', '#fb7185', '#38bdf8', '#fbbf24', '#60a5fa'];
      for (let i = 0; i < 8; i++) {
        const p = document.createElement('div');
        p.className = 'fx-heart-particle';
        p.style.left = (cx - 3.5) + 'px';
        p.style.top = (cy - 3.5) + 'px';
        p.style.background = colors[i % colors.length];
        document.body.appendChild(p);

        const angle = (Math.PI * 2 * i) / 8 + (Math.random() - 0.5) * 0.35;
        const dist = 20 + Math.random() * 18;
        window.gsap.to(p, {
          x: Math.cos(angle) * dist,
          y: Math.sin(angle) * dist,
          scale: 0,
          opacity: 0,
          duration: 0.52,
          ease: 'power3.out',
          onComplete: function () { if (p.parentNode) p.parentNode.removeChild(p); }
        });
      }
    }, true);
  }

  /* =========================================================
     PHỐI HỢP VỚI CỔNG VUI (#funGate) & KHỞI CHẠY TOÀN BỘ
     ========================================================= */
  function revealPrimaryHeading() {
    if (document.documentElement.classList.contains('gate-active')) {
      animateSplitText(document.getElementById('gateQuestionText'), 0.05);
    } else {
      animateSplitText(document.getElementById('heroTitle'), 0.05);
    }
  }

  function watchFunGateExit() {
    if (!document.documentElement.classList.contains('gate-active')) return;
    const obs = new MutationObserver(function () {
      if (!document.documentElement.classList.contains('gate-active')) {
        obs.disconnect();
        setTimeout(function () {
          animateSplitText(document.getElementById('heroTitle'), 0.05);
          if (hasScrollTrigger) window.ScrollTrigger.refresh();
        }, 120);
      }
    });
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  }

  function bootMotion() {
    initNoiseOverlay();
    initSmoothScrollAndProgress();
    initHeroWebGL();
    initMarquee();
    initCustomCursor();
    initMagneticButtons();
    initCardTiltAndGlare();
    initStatCountUp();
    initRouteTransitions();
    initHeartBurst();
    initTitleRevealObserver();
    watchFunGateExit();

    initPreloader(function () {
      revealPrimaryHeading();
      initScrollRevealAndParallax();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootMotion);
  } else {
    bootMotion();
  }
})();
