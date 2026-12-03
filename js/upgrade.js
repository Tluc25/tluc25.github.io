/* =========================================================
   TLUC25 — LỚP NÂNG CẤP GIAO DIỆN (js/upgrade.js)
   Chỉ làm hiệu ứng và tiện ích giao diện. Không gọi Supabase,
   không đọc hay ghi dữ liệu của trang.
   ========================================================= */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* 1. Ánh sáng đi theo con trỏ trên thẻ thống kê và thẻ tiến độ */
  if (finePointer && !reduceMotion) {
    var frame = 0;
    var lastEvent = null;
    document.addEventListener('pointermove', function (e) {
      lastEvent = e;
      if (frame) return;
      frame = requestAnimationFrame(function () {
        frame = 0;
        var target = lastEvent && lastEvent.target && lastEvent.target.closest
          ? lastEvent.target.closest('.stat-card, .progress-card')
          : null;
        if (!target) return;
        var rect = target.getBoundingClientRect();
        target.style.setProperty('--mx', (lastEvent.clientX - rect.left) + 'px');
        target.style.setProperty('--my', (lastEvent.clientY - rect.top) + 'px');
      });
    }, { passive: true });
  }

  /* 2. Phím tắt: Ctrl+K (hoặc Cmd+K) và dấu / để nhảy vào ô tìm kiếm */
  function focusSearch() {
    var input = document.getElementById('searchInput');
    if (!input) return false;
    if (document.documentElement.classList.contains('gate-active')) return false;
    if (document.querySelector('.modal-overlay.open')) return false;
    input.focus();
    if (input.select) input.select();
    if (input.scrollIntoView) input.scrollIntoView({ block: 'center', behavior: reduceMotion ? 'auto' : 'smooth' });
    return true;
  }

  document.addEventListener('keydown', function (e) {
    var tag = (e.target && e.target.tagName ? e.target.tagName : '').toLowerCase();
    var typing = tag === 'input' || tag === 'textarea' || tag === 'select' || (e.target && e.target.isContentEditable);
    if ((e.key === 'k' || e.key === 'K') && (e.ctrlKey || e.metaKey)) {
      if (focusSearch()) e.preventDefault();
    } else if (e.key === '/' && !typing && !e.ctrlKey && !e.metaKey && !e.altKey) {
      if (focusSearch()) e.preventDefault();
    }
  });

  /* 3. Lời nhắn khi chưa hoàn thành bài nào (nằm ngoài lưới tiến độ nên không bị vẽ lại) */
  function setupProgressHint() {
    var grid = document.getElementById('subjectProgressGrid');
    var panel = document.getElementById('personalProgressPanel');
    if (!grid || !panel || !window.MutationObserver) return;

    var hint = document.createElement('p');
    hint.className = 'up-progress-hint';
    hint.textContent = 'Bạn chưa hoàn thành bài nào. Chọn một môn ở thanh bên, mở bài Azota đầu tiên và bắt đầu thôi!';
    hint.hidden = true;
    panel.appendChild(hint);

    function update() {
      var ratios = grid.querySelectorAll('.progress-ratio');
      if (!ratios.length) { hint.hidden = true; return; }
      var allZero = true;
      for (var i = 0; i < ratios.length; i++) {
        var m = /\((\d+)%\)/.exec(ratios[i].textContent || '');
        if (m && parseInt(m[1], 10) > 0) { allZero = false; break; }
      }
      hint.hidden = !allZero;
    }

    new MutationObserver(update).observe(grid, { childList: true });
    update();
  }

  /* 4. Thanh điều hướng dưới (điện thoại) */
  function setupBottomNav() {
    var nav = document.getElementById('upBottomNav');
    if (!nav) return;

    var subjectsBtn = document.getElementById('upBottomSubjects');
    if (subjectsBtn) {
      subjectsBtn.addEventListener('click', function () {
        var opener = document.getElementById('openSidebarBtn');
        if (opener) opener.click();
      });
    }

    function sync() {
      var hash = window.location.hash || '#/';
      var key = 'home';
      if (hash.indexOf('#/yeu-thich') === 0) key = 'fav';
      else if (hash.indexOf('#/chua-lam') === 0) key = 'todo';
      else if (hash.indexOf('#/mon/') === 0) key = 'subject';

      var items = nav.querySelectorAll('[data-up-route]');
      for (var i = 0; i < items.length; i++) {
        var on = items[i].getAttribute('data-up-route') === key;
        items[i].classList.toggle('is-active', on);
        if (on) items[i].setAttribute('aria-current', 'page');
        else items[i].removeAttribute('aria-current');
      }
    }

    window.addEventListener('hashchange', sync);
    sync();
  }

  function boot() {
    setupProgressHint();
    setupBottomNav();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
