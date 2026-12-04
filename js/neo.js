/* ==========================================================================
   Tluc25 — NEO (lớp giao diện mới)
   - Nền gradient xanh với các ký tự ASCII chuyển động (X 0 S 8 # @)
   - Quả cầu halftone, thanh thông báo chạy chữ "MỚI 2026"
   - Bật / tắt kiểu "trang chủ" theo hash route
   Chỉ thao tác hiển thị: KHÔNG đụng tới Supabase, phân quyền, cổng câu hỏi...
   Gỡ bỏ: xóa 2 dòng neo.css / neo.js trong index.html là về giao diện cũ.
   ========================================================================== */
(function () {
  'use strict';

  var doc = document;
  var root = doc.documentElement;
  var reduceMotion = false;
  try { reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  var CHARS = ['X', '0', 'S', '8', '#', '@'];
  var TICKER_ITEMS = [
    'Kho đề <b>Azota</b> miễn phí',
    'Ôn thi <b>IUHER</b> cùng nhau',
    'Tài liệu &amp; đề cương theo từng môn',
    'Đếm lượt xem · lượt tải · xu hướng tuần',
    'Hỏi <b>TanLuc AI</b> khi cần gỡ rối',
    'Nhấn <b>Ctrl K</b> để tìm nhanh'
  ];

  function isDark() { return root.getAttribute('data-theme') === 'dark'; }
  function isHome() {
    var h = location.hash || '';
    return h === '' || h === '#' || h === '#/' || h === '#!/';
  }

  /* ---------- 1. NỀN ASCII ---------- */
  function buildBackdrop() {
    if (doc.querySelector('.neo-backdrop')) return doc.querySelector('.neo-backdrop');
    var wrap = doc.createElement('div');
    wrap.className = 'neo-backdrop';
    wrap.setAttribute('aria-hidden', 'true');
    var cv = doc.createElement('canvas');
    cv.className = 'neo-ascii';
    wrap.appendChild(cv);
    doc.body.insertBefore(wrap, doc.body.firstChild);
    return wrap;
  }

  function startAscii(wrap) {
    var cv = wrap.querySelector('canvas');
    var ctx = cv.getContext('2d');
    if (!ctx) return;

    var cell, cols, rows, w, h, dpr, seeds;
    var running = true, raf = 0, last = 0;
    var FPS = 20;

    function size() {
      var r = wrap.getBoundingClientRect();
      w = Math.max(1, Math.round(r.width));
      h = Math.max(1, Math.round(r.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
      cell = w < 700 ? 16 : 15;
      cols = Math.ceil(w / cell);
      rows = Math.ceil(h / (cell * 1.15));
      seeds = new Float32Array(cols * rows);
      for (var i = 0; i < seeds.length; i++) seeds[i] = Math.random();
    }

    function draw(t) {
      var dark = isDark();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      ctx.font = '600 ' + (cell - 2) + 'px "JetBrains Mono", ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      var rh = h / rows;
      var tt = t * 0.00045;
      for (var y = 0; y < rows; y++) {
        var fy = y / rows;
        // Mật độ cao ở nửa trên, mờ dần xuống dưới
        var band = Math.max(0, 1 - Math.pow(Math.abs(fy - 0.30) / 0.62, 1.6));
        if (band <= 0.02) continue;
        ctx.fillStyle = dark
          ? 'rgb(147,197,253)'
          : (fy < 0.5 ? 'rgb(255,255,255)' : 'rgb(37,56,160)');
        for (var x = 0; x < cols; x++) {
          var s = seeds[y * cols + x];
          var wave = 0.5 + 0.5 * Math.sin(x * 0.11 + tt * 3.2 + y * 0.17 + Math.sin(tt + y * 0.3) * 1.6);
          var a = band * (0.18 + 0.82 * wave) * (0.35 + 0.65 * s);
          if (a < 0.12) continue;
          var idx = (Math.floor(s * 97 + tt * 2.2 + wave * 3) % CHARS.length + CHARS.length) % CHARS.length;
          ctx.globalAlpha = Math.min(0.55, a * (dark ? 0.55 : 0.6));
          ctx.fillText(CHARS[idx], x * cell + cell / 2, y * rh + rh / 2);
        }
      }
      ctx.globalAlpha = 1;
    }

    function loop(now) {
      if (!running) return;
      raf = requestAnimationFrame(loop);
      if (now - last < 1000 / FPS) return;
      last = now;
      draw(now);
    }

    function stop() { running = false; if (raf) cancelAnimationFrame(raf); raf = 0; }
    function start() {
      if (reduceMotion || running && raf) return;
      running = true;
      raf = requestAnimationFrame(loop);
    }

    size();
    draw(0);
    if (!reduceMotion) start();

    var rt;
    window.addEventListener('resize', function () {
      clearTimeout(rt);
      rt = setTimeout(function () { size(); draw(performance.now()); }, 150);
    });
    doc.addEventListener('visibilitychange', function () {
      if (doc.hidden) stop(); else start();
    });
    // Cuộn khỏi vùng nền thì tạm dừng cho nhẹ máy
    window.addEventListener('scroll', function () {
      if (reduceMotion || root.classList.contains('gate-active')) return;
      if (window.scrollY > h) stop(); else start();
    }, { passive: true });
    // Đổi giao diện sáng/tối thì vẽ lại ngay
    try {
      new MutationObserver(function () { draw(performance.now()); })
        .observe(root, { attributes: true, attributeFilter: ['data-theme'] });
    } catch (e) {}
  }

  /* ---------- 2. QUẢ CẦU HALFTONE ---------- */
  function buildOrb() {
    var orb = doc.createElement('div');
    orb.className = 'neo-orb';
    orb.setAttribute('aria-hidden', 'true');
    var cv = doc.createElement('canvas');
    orb.appendChild(cv);

    var ctx = cv.getContext('2d');
    var N = 440; // độ phân giải nội bộ
    cv.width = N; cv.height = N;
    if (!ctx) return orb;

    function frame(t) {
      var cx = N / 2, R = N / 2 - 6, step = 11;
      ctx.clearRect(0, 0, N, N);
      var ang = t * 0.00035;
      // Hướng sáng xoay chậm quanh quả cầu
      var lx = Math.cos(ang) * 0.7, ly = -0.55 + Math.sin(ang * 1.3) * 0.15, lz = 0.6;
      var ln = Math.sqrt(lx * lx + ly * ly + lz * lz);
      lx /= ln; ly /= ln; lz /= ln;
      ctx.fillStyle = '#eef3ff';
      for (var y = step / 2; y < N; y += step) {
        for (var x = step / 2 + ((Math.round(y / step) % 2) ? step / 2 : 0); x < N; x += step) {
          var nx = (x - cx) / R, ny = (y - cx) / R;
          var d2 = nx * nx + ny * ny;
          if (d2 > 0.97) continue;
          var nz = Math.sqrt(1 - d2);
          var lit = nx * lx + ny * ly + nz * lz;
          // vài vệt sóng để quả cầu trông "có hồn" hơn một khối nhẵn
          lit += 0.16 * Math.sin(nx * 7 + ang * 6) * Math.cos(ny * 6 - ang * 4);
          if (lit <= 0.03) continue;
          lit = Math.pow(lit, 1.35);
          var rad = Math.min(step * 0.5, lit * step * 0.62);
          ctx.beginPath();
          ctx.arc(x, y, rad, 0, 6.2832);
          ctx.fill();
        }
      }
    }

    frame(0);
    if (!reduceMotion) {
      var run = true, last = 0;
      doc.addEventListener('visibilitychange', function () { run = !doc.hidden; if (run) tick(performance.now()); });
      var tick = function (now) {
        if (!run) return;
        requestAnimationFrame(tick);
        if (now - last < 66) return; // ~15fps là đủ cho hiệu ứng halftone
        last = now;
        if (orb.offsetParent === null) return; // đang ẩn (trang môn học)
        frame(now);
      };
      requestAnimationFrame(tick);
    }
    return orb;
  }

  /* ---------- 3. THANH THÔNG BÁO CHẠY CHỮ ---------- */
  function buildTicker() {
    var box = doc.createElement('div');
    box.className = 'neo-ticker';

    var badge = doc.createElement('span');
    badge.className = 'neo-ticker-badge';
    badge.textContent = 'MỚI 2026';

    var view = doc.createElement('div');
    view.className = 'neo-ticker-view';
    var track = doc.createElement('div');
    track.className = 'neo-ticker-track';
    var html = '<span class="neo-ticker-group">' +
      TICKER_ITEMS.map(function (t) { return '<span>' + t + '</span>'; }).join('') + '</span>';
    // Nhân đôi nội dung để vòng lặp -50% liền mạch
    track.innerHTML = html + html;
    track.lastChild.setAttribute('aria-hidden', 'true');
    view.appendChild(track);

    var go = doc.createElement('button');
    go.type = 'button';
    go.className = 'neo-ticker-go';
    go.setAttribute('aria-label', 'Tìm kiếm tài liệu');
    go.innerHTML = '<i class="ph-duotone ph-arrow-up-right"></i>';
    go.addEventListener('click', function () {
      var input = doc.getElementById('searchInput');
      if (input) { input.focus(); input.scrollIntoView({ block: 'center', behavior: reduceMotion ? 'auto' : 'smooth' }); }
    });

    box.appendChild(badge);
    box.appendChild(view);
    box.appendChild(go);
    return box;
  }

  /* ---------- 4. GẮN VÀO TRANG ---------- */
  function syncHome() {
    var hero = doc.querySelector('.hero-banner');
    if (hero) hero.classList.toggle('neo-home', isHome());
  }

  function init() {
    if (root.getAttribute('data-neo') === 'on') return;
    root.setAttribute('data-neo', 'on');

    var wrap = buildBackdrop();
    startAscii(wrap);

    var hero = doc.querySelector('.hero-banner');
    if (hero && !hero.querySelector('.neo-orb')) {
      hero.insertBefore(buildOrb(), hero.firstChild);
      hero.insertBefore(buildTicker(), hero.firstChild);
    }
    syncHome();
    window.addEventListener('hashchange', syncHome);
  }

  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', init);
  else init();
})();
