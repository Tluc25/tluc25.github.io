/* =========================================================
   TÍNH ĐIỂM IUH — GIAO DIỆN & TƯƠNG TÁC (DOM LAYER)
   Phụ thuộc: window.IUHCalcCore (js/iuh-calc-core.js)
   ========================================================= */
(function (root) {
  'use strict';

  let mountedContainerId = null;
  let activeTab = 'course';
  let modalEl = null;

  function esc(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function getCore() {
    if (!root.IUHCalcCore) {
      throw new Error('Thiếu js/iuh-calc-core.js trước js/iuh-calc-ui.js');
    }
    return root.IUHCalcCore;
  }

  /* ---------------------------------------------------------
     HTML BUILDER CHO 3 TAB
     --------------------------------------------------------- */
  function buildCourseTabHTML() {
    const C = getCore().CONFIG;

    let txInputs = '';
    for (let i = 0; i < C.MAX_TX_SLOTS; i++) {
      txInputs +=
        '<div class="iuh-calc-mini-cell">' +
          '<label for="icTx_' + i + '">Đ' + (i + 1) + '</label>' +
          '<input type="text" inputmode="decimal" id="icTx_' + i + '" class="iuh-calc-input" data-ic-score="tx_' + i + '" placeholder="" autocomplete="off" />' +
          '<div class="iuh-calc-err-msg" data-ic-err="tx_' + i + '"></div>' +
        '</div>';
    }

    let thInputs = '';
    for (let j = 0; j < C.MAX_TH_SLOTS; j++) {
      thInputs +=
        '<div class="iuh-calc-mini-cell">' +
          '<label for="icTh_' + j + '">Bài ' + (j + 1) + '</label>' +
          '<input type="text" inputmode="decimal" id="icTh_' + j + '" class="iuh-calc-input" data-ic-score="th_' + j + '" placeholder="" autocomplete="off" />' +
          '<div class="iuh-calc-err-msg" data-ic-err="th_' + j + '"></div>' +
        '</div>';
    }

    const wTX = Math.round(C.WEIGHTS.TX * 100);
    const wGK = Math.round(C.WEIGHTS.GK * 100);
    const wCK = Math.round(C.WEIGHTS.CK * 100);

    return (
      '<div class="iuh-calc-card">' +
        '<div class="iuh-calc-formula-head">' +
          '<i class="ph-duotone ph-info" aria-hidden="true"></i>' +
          '<span>Công thức tính điểm tổng kết học phần</span>' +
        '</div>' +
        '<div class="iuh-calc-card-body">' +
          '<div class="iuh-calc-formula-grid">' +
            '<div class="iuh-calc-formula-item is-theory">' +
              '<div class="iuh-calc-formula-tag">① HỌC PHẦN LÝ THUYẾT</div>' +
              '<div class="iuh-calc-formula-math">' +
                '<span>ĐTK =</span>' +
                '<span class="iuh-calc-weight">' + wTX + '%</span>·TB<sub>tx</sub> +' +
                '<span class="iuh-calc-weight">' + wGK + '%</span>·GK +' +
                '<span class="iuh-calc-weight">' + wCK + '%</span>·CK' +
              '</div>' +
            '</div>' +
            '<div class="iuh-calc-formula-item is-practice">' +
              '<div class="iuh-calc-formula-tag">② HỌC PHẦN THỰC HÀNH</div>' +
              '<div class="iuh-calc-formula-math">' +
                '<span>ĐTK =</span>' +
                '<span class="iuh-calc-frac">' +
                  '<span class="iuh-calc-frac-num">TH<sub>1</sub> + TH<sub>2</sub> + … + TH<sub>n</sub></span>' +
                  '<span class="iuh-calc-frac-den">n</span>' +
                '</span>' +
              '</div>' +
            '</div>' +
            '<div class="iuh-calc-formula-item is-integrated">' +
              '<div class="iuh-calc-formula-tag">③ HỌC PHẦN TÍCH HỢP</div>' +
              '<div class="iuh-calc-formula-math">' +
                '<span>ĐTK =</span>' +
                '<span class="iuh-calc-frac">' +
                  '<span class="iuh-calc-frac-num">Đ<sub>LT</sub>·TC<sub>LT</sub> + Đ<sub>TH</sub>·TC<sub>TH</sub></span>' +
                  '<span class="iuh-calc-frac-den">TC<sub>LT</sub> + TC<sub>TH</sub></span>' +
                '</span>' +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div class="iuh-calc-formula-note">' +
            'TB<sub>tx</sub> là trung bình điểm thường xuyên · GK là giữa kì · CK là cuối kì · Điểm học phần làm tròn đến <strong>0.1</strong>.' +
          '</div>' +
          '<div class="iuh-calc-alert is-danger">' +
            '<i class="ph-duotone ph-warning" aria-hidden="true"></i>' +
            '<div><strong>Điều kiện đậu:</strong> điểm tổng kết ≥ ' + C.PASS_MIN_DTK.toFixed(1) +
            ' <strong>và</strong> điểm cuối kì ≥ ' + C.PASS_MIN_CK.toFixed(1) +
            ' <strong>và</strong> điểm giữa kì &gt; ' + C.PASS_MIN_GK_EXCLUSIVE +
            '. Vi phạm bất kỳ điều nào → rớt môn (điểm F).</div>' +
          '</div>' +
        '</div>' +
      '</div>' +

      '<div class="iuh-calc-card">' +
        '<div class="iuh-calc-grad-head">' +
          '<div>' +
            '<div class="iuh-calc-grad-title">' +
              '<i class="ph-duotone ph-note-pencil" aria-hidden="true"></i>' +
              '<span>Nhập điểm các thành phần</span>' +
            '</div>' +
            '<div class="iuh-calc-grad-sub">Để trống phần không áp dụng — hệ thống tự nhận diện loại học phần</div>' +
          '</div>' +
          '<span id="icDetectedPill" class="iuh-calc-mode-pill">Tự nhận diện</span>' +
        '</div>' +

        '<form id="icCourseForm" class="iuh-calc-card-body" novalidate>' +
          '<div class="iuh-calc-top-grid">' +
            '<div class="iuh-calc-field-box is-purple">' +
              '<label class="iuh-calc-field-label" for="icTcLT">Số TC lý thuyết</label>' +
              '<input type="text" inputmode="decimal" id="icTcLT" class="iuh-calc-input" data-ic-credit="tcLT" placeholder="VD: 2" autocomplete="off" />' +
              '<div class="iuh-calc-field-hint">Chỉ cần khi học phần tích hợp</div>' +
              '<div class="iuh-calc-err-msg" data-ic-err="tcLT"></div>' +
            '</div>' +
            '<div class="iuh-calc-field-box is-purple">' +
              '<label class="iuh-calc-field-label" for="icTcTH">Số TC thực hành</label>' +
              '<input type="text" inputmode="decimal" id="icTcTH" class="iuh-calc-input" data-ic-credit="tcTH" placeholder="VD: 1" autocomplete="off" />' +
              '<div class="iuh-calc-field-hint">Chỉ cần khi học phần tích hợp</div>' +
              '<div class="iuh-calc-err-msg" data-ic-err="tcTH"></div>' +
            '</div>' +
            '<div class="iuh-calc-field-box is-blue">' +
              '<label class="iuh-calc-field-label" for="icGK">Điểm giữa kì</label>' +
              '<input type="text" inputmode="decimal" id="icGK" class="iuh-calc-input" data-ic-score="gk" placeholder="0.0 - 10.0" autocomplete="off" />' +
              '<div class="iuh-calc-field-hint">Thang điểm 10</div>' +
              '<div class="iuh-calc-err-msg" data-ic-err="gk"></div>' +
            '</div>' +
            '<div class="iuh-calc-field-box is-green">' +
              '<label class="iuh-calc-field-label" for="icCK">Điểm cuối kì</label>' +
              '<input type="text" inputmode="decimal" id="icCK" class="iuh-calc-input" data-ic-score="ck" placeholder="0.0 - 10.0" autocomplete="off" />' +
              '<div class="iuh-calc-field-hint">Để trống để tính điểm thi tối thiểu cần đạt</div>' +
              '<div class="iuh-calc-err-msg" data-ic-err="ck"></div>' +
            '</div>' +
          '</div>' +

          '<div class="iuh-calc-group is-tx">' +
            '<div class="iuh-calc-group-head">' +
              '<span class="iuh-calc-group-title"><i class="ph-duotone ph-clipboard-text" aria-hidden="true"></i><span>Điểm thường xuyên</span></span>' +
              '<span class="iuh-calc-group-cap">Tối đa ' + C.MAX_TX_SLOTS + ' cột</span>' +
            '</div>' +
            '<div class="iuh-calc-tx-grid">' + txInputs + '</div>' +
          '</div>' +

          '<div class="iuh-calc-group is-th">' +
            '<div class="iuh-calc-group-head">' +
              '<span class="iuh-calc-group-title"><i class="ph-duotone ph-flask" aria-hidden="true"></i><span>Điểm thực hành</span></span>' +
              '<span class="iuh-calc-group-cap">Tối đa ' + C.MAX_TH_SLOTS + ' cột</span>' +
            '</div>' +
            '<div class="iuh-calc-th-grid">' + thInputs + '</div>' +
          '</div>' +

          '<div id="icCourseAlert" style="display:none;"></div>' +

          '<div class="iuh-calc-actions">' +
            '<button type="button" id="icCourseResetBtn" class="iuh-calc-btn iuh-calc-btn-secondary">' +
              '<i class="ph-duotone ph-broom" aria-hidden="true"></i><span>Xóa trắng</span>' +
            '</button>' +
            '<button type="submit" class="iuh-calc-btn iuh-calc-btn-primary">' +
              '<i class="ph-duotone ph-calculator" aria-hidden="true"></i><span>Tính điểm</span>' +
            '</button>' +
          '</div>' +
        '</form>' +
      '</div>'
    );
  }

  function buildSemesterTabHTML() {
    return (
      '<div class="iuh-calc-card">' +
        '<div class="iuh-calc-grad-head">' +
          '<div>' +
            '<div class="iuh-calc-grad-title">' +
              '<i class="ph-duotone ph-calendar-check" aria-hidden="true"></i>' +
              '<span>Nhập điểm các môn trong học kì</span>' +
            '</div>' +
            '<div class="iuh-calc-grad-sub">Điểm hệ 4 sẽ tự quy đổi khi bấm tính · Môn rớt (F) vẫn tính vào GPA học kì với điểm 0 ở thang 4</div>' +
          '</div>' +
        '</div>' +
        '<form id="icSemesterForm" class="iuh-calc-card-body" novalidate>' +
          '<div class="iuh-calc-row-head iuh-calc-row-sem">' +
            '<div>#</div>' +
            '<div>Tên môn (tùy chọn)</div>' +
            '<div>Số tín chỉ</div>' +
            '<div>Điểm TK (thang 10)</div>' +
            '<div>Quy đổi</div>' +
            '<div></div>' +
          '</div>' +
          '<div id="icSemRows" class="iuh-calc-rows"></div>' +
          '<div id="icSemAlert" style="display:none;"></div>' +
          '<div class="iuh-calc-actions">' +
            '<button type="button" id="icAddCourseRowBtn" class="iuh-calc-btn iuh-calc-btn-ghost">' +
              '<i class="ph-duotone ph-plus-circle" aria-hidden="true"></i><span>Thêm môn</span>' +
            '</button>' +
            '<button type="button" id="icSemResetBtn" class="iuh-calc-btn iuh-calc-btn-secondary">' +
              '<i class="ph-duotone ph-broom" aria-hidden="true"></i><span>Xóa trắng</span>' +
            '</button>' +
            '<button type="submit" class="iuh-calc-btn iuh-calc-btn-primary">' +
              '<i class="ph-duotone ph-calculator" aria-hidden="true"></i><span>Tính GPA học kì</span>' +
            '</button>' +
          '</div>' +
        '</form>' +
      '</div>'
    );
  }

  function buildCumulativeTabHTML() {
    const C = getCore().CONFIG;
    const rankRows = C.CUMULATIVE_RANK_SCALE.map(function (b) {
      const range = b.min === 0 ? ('Dưới ' + (b.max + 0.01).toFixed(2)) : (b.min.toFixed(2) + ' – ' + b.max.toFixed(2));
      return '<tr><td><strong>' + esc(b.rank) + '</strong></td><td>' + esc(range) + '</td></tr>';
    }).join('');

    return (
      '<div class="iuh-calc-card">' +
        '<div class="iuh-calc-grad-head">' +
          '<div>' +
            '<div class="iuh-calc-grad-title">' +
              '<i class="ph-duotone ph-graduation-cap" aria-hidden="true"></i>' +
              '<span>Tính GPA tích lũy</span>' +
            '</div>' +
            '<div class="iuh-calc-grad-sub">Thêm GPA hệ 10 của từng kì để tính tích lũy tổng</div>' +
          '</div>' +
        '</div>' +
        '<form id="icCumForm" class="iuh-calc-card-body" novalidate>' +
          '<div class="iuh-calc-row-head iuh-calc-row-cum">' +
            '<div>#</div>' +
            '<div>Tên học kì</div>' +
            '<div>GPA hệ 10</div>' +
            '<div>Số tín chỉ</div>' +
            '<div></div>' +
          '</div>' +
          '<div id="icCumRows" class="iuh-calc-rows"></div>' +
          '<div id="icCumAlert" style="display:none;"></div>' +
          '<div class="iuh-calc-actions">' +
            '<button type="button" id="icAddSemRowBtn" class="iuh-calc-btn iuh-calc-btn-ghost">' +
              '<i class="ph-duotone ph-plus-circle" aria-hidden="true"></i><span>Thêm học kì</span>' +
            '</button>' +
            '<button type="button" id="icCumResetBtn" class="iuh-calc-btn iuh-calc-btn-secondary">' +
              '<i class="ph-duotone ph-broom" aria-hidden="true"></i><span>Xóa trắng</span>' +
            '</button>' +
            '<button type="submit" class="iuh-calc-btn iuh-calc-btn-primary">' +
              '<i class="ph-duotone ph-calculator" aria-hidden="true"></i><span>Tính GPA tích lũy</span>' +
            '</button>' +
          '</div>' +
        '</form>' +
      '</div>' +

      '<div class="iuh-calc-card">' +
        '<div class="iuh-calc-formula-head">' +
          '<i class="ph-duotone ph-medal" aria-hidden="true"></i>' +
          '<span>Bảng xếp loại tích lũy theo GPA hệ 4 (IUH)</span>' +
        '</div>' +
        '<div class="iuh-calc-card-body">' +
          '<div class="iuh-calc-ref-table-wrap">' +
            '<table class="iuh-calc-table">' +
              '<thead><tr><th>Xếp loại</th><th>GPA hệ 4</th></tr></thead>' +
              '<tbody>' + rankRows + '</tbody>' +
            '</table>' +
          '</div>' +
          '<div class="iuh-calc-alert is-warning">' +
            '<i class="ph-duotone ph-info" aria-hidden="true"></i>' +
            '<div><strong>Lưu ý tốt nghiệp:</strong> Xếp loại tốt nghiệp Xuất sắc/Giỏi có thể bị hạ một bậc nếu học lại quá 5% tổng tín chỉ chương trình hoặc bị kỷ luật từ mức cảnh cáo trở lên.</div>' +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }

  /* ---------------------------------------------------------
     QUẢN LÝ DÒNG ĐỘNG (HỌC KÌ & TÍCH LŨY)
     --------------------------------------------------------- */
  function createSemesterRowEl(idx, data) {
    const d = data || {};
    const div = document.createElement('div');
    div.className = 'iuh-calc-row-item iuh-calc-row-sem';
    div.innerHTML =
      '<div class="iuh-calc-row-idx">' + idx + '</div>' +
      '<div class="iuh-calc-cell-full">' +
        '<div class="iuh-calc-cell-label-mobile">Tên môn (tùy chọn)</div>' +
        '<input type="text" class="iuh-calc-input" data-sem-field="name" placeholder="VD: Toán cao cấp 1" value="' + esc(d.name || '') + '" />' +
      '</div>' +
      '<div>' +
        '<div class="iuh-calc-cell-label-mobile">Số tín chỉ</div>' +
        '<input type="text" inputmode="decimal" class="iuh-calc-input" data-sem-field="credits" placeholder="VD: 3" value="' + esc(d.credits || '') + '" />' +
        '<div class="iuh-calc-err-msg" data-sem-err="credits"></div>' +
      '</div>' +
      '<div>' +
        '<div class="iuh-calc-cell-label-mobile">Điểm TK (thang 10)</div>' +
        '<input type="text" inputmode="decimal" class="iuh-calc-input" data-sem-field="score10" placeholder="0.0 - 10.0" value="' + esc(d.score10 || '') + '" />' +
        '<div class="iuh-calc-err-msg" data-sem-err="score10"></div>' +
      '</div>' +
      '<div>' +
        '<div class="iuh-calc-cell-label-mobile">Quy đổi hệ 4</div>' +
        '<div class="iuh-calc-row-preview" data-sem-preview>—</div>' +
      '</div>' +
      '<div>' +
        '<div class="iuh-calc-cell-label-mobile">&nbsp;</div>' +
        '<button type="button" class="iuh-calc-del-row" data-remove-row="sem" title="Xóa dòng" aria-label="Xóa môn này"><i class="ph-duotone ph-trash" aria-hidden="true"></i></button>' +
      '</div>';
    return div;
  }

  function createCumulativeRowEl(idx, data) {
    const d = data || {};
    const div = document.createElement('div');
    div.className = 'iuh-calc-row-item iuh-calc-row-cum';
    div.innerHTML =
      '<div class="iuh-calc-row-idx">' + idx + '</div>' +
      '<div class="iuh-calc-cell-full">' +
        '<div class="iuh-calc-cell-label-mobile">Tên học kì</div>' +
        '<input type="text" class="iuh-calc-input" data-cum-field="name" placeholder="VD: Học kì ' + idx + '" value="' + esc(d.name || ('Học kì ' + idx)) + '" />' +
      '</div>' +
      '<div>' +
        '<div class="iuh-calc-cell-label-mobile">GPA hệ 10</div>' +
        '<input type="text" inputmode="decimal" class="iuh-calc-input" data-cum-field="gpa10" placeholder="0.00 - 10.00" value="' + esc(d.gpa10 || '') + '" />' +
        '<div class="iuh-calc-err-msg" data-cum-err="gpa10"></div>' +
      '</div>' +
      '<div>' +
        '<div class="iuh-calc-cell-label-mobile">Số tín chỉ</div>' +
        '<input type="text" inputmode="decimal" class="iuh-calc-input" data-cum-field="credits" placeholder="VD: 15" value="' + esc(d.credits || '') + '" />' +
        '<div class="iuh-calc-err-msg" data-cum-err="credits"></div>' +
      '</div>' +
      '<div>' +
        '<div class="iuh-calc-cell-label-mobile">&nbsp;</div>' +
        '<button type="button" class="iuh-calc-del-row" data-remove-row="cum" title="Xóa dòng" aria-label="Xóa học kì này"><i class="ph-duotone ph-trash" aria-hidden="true"></i></button>' +
      '</div>';
    return div;
  }

  function renumberRows(containerEl) {
    Array.from(containerEl.children).forEach(function (row, i) {
      const idxEl = row.querySelector('.iuh-calc-row-idx');
      if (idxEl) idxEl.textContent = String(i + 1);
    });
  }

  function resetSemesterRows() {
    const box = document.getElementById('icSemRows');
    if (!box) return;
    box.innerHTML = '';
    for (let i = 1; i <= 4; i++) {
      box.appendChild(createSemesterRowEl(i));
    }
    hideAlert('icSemAlert');
  }

  function resetCumulativeRows() {
    const box = document.getElementById('icCumRows');
    if (!box) return;
    box.innerHTML = '';
    for (let i = 1; i <= 2; i++) {
      box.appendChild(createCumulativeRowEl(i));
    }
    hideAlert('icCumAlert');
  }

  /* ---------------------------------------------------------
     THÔNG BÁO LỖI & MODAL KẾT QUẢ
     --------------------------------------------------------- */
  function showAlert(id, msg, kind) {
    const el = document.getElementById(id);
    if (!el) return;
    el.style.display = 'block';
    el.innerHTML =
      '<div class="iuh-calc-alert is-' + (kind || 'danger') + '">' +
        '<i class="ph-duotone ph-warning-circle" aria-hidden="true"></i>' +
        '<div>' + esc(msg) + '</div>' +
      '</div>';
  }

  function hideAlert(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.style.display = 'none';
    el.innerHTML = '';
  }

  function ensureModalExists() {
    if (modalEl && document.body.contains(modalEl)) return modalEl;
    modalEl = document.createElement('div');
    modalEl.id = 'iuhCalcResultModal';
    modalEl.className = 'iuh-calc-modal-overlay';
    modalEl.setAttribute('role', 'dialog');
    modalEl.setAttribute('aria-modal', 'true');
    modalEl.setAttribute('aria-labelledby', 'icModalTitle');
    modalEl.innerHTML =
      '<div class="iuh-calc-modal">' +
        '<div id="icModalHead" class="iuh-calc-modal-head">' +
          '<div class="iuh-calc-modal-title-wrap">' +
            '<div class="iuh-calc-modal-icon"><i id="icModalIcon" class="ph-duotone ph-check-circle" aria-hidden="true"></i></div>' +
            '<div id="icModalTitle" class="iuh-calc-modal-title">Kết quả tính điểm</div>' +
          '</div>' +
          '<button type="button" class="iuh-calc-modal-close" data-iuh-close aria-label="Đóng">' +
            '<i class="ph-duotone ph-x" aria-hidden="true"></i>' +
          '</button>' +
        '</div>' +
        '<div id="icModalBody" class="iuh-calc-modal-body"></div>' +
        '<div class="iuh-calc-modal-foot">' +
          '<button type="button" class="iuh-calc-btn iuh-calc-btn-primary" data-iuh-close>Đóng</button>' +
        '</div>' +
      '</div>';

    modalEl.addEventListener('click', function (e) {
      if (e.target === modalEl || e.target.closest('[data-iuh-close]')) {
        closeResultModal();
      }
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && modalEl && modalEl.classList.contains('is-open')) {
        closeResultModal();
      }
    });

    document.body.appendChild(modalEl);
    return modalEl;
  }

  function openResultModal(title, bodyHTML, isFail) {
    const m = ensureModalExists();
    const head = m.querySelector('#icModalHead');
    const icon = m.querySelector('#icModalIcon');
    m.querySelector('#icModalTitle').textContent = title;
    m.querySelector('#icModalBody').innerHTML = bodyHTML;
    head.classList.toggle('is-fail', Boolean(isFail));
    icon.className = isFail ? 'ph-duotone ph-x-circle' : 'ph-duotone ph-check-circle';
    m.classList.add('is-open');
    document.body.classList.add('modal-open');
  }

  function closeResultModal() {
    if (!modalEl) return;
    modalEl.classList.remove('is-open');
    if (!document.querySelector('.modal-overlay.open')) {
      document.body.classList.remove('modal-open');
    }
  }

  /* ---------------------------------------------------------
     HIỂN THỊ KẾT QUẢ POPUP CHO 3 CHẾ ĐỘ
     --------------------------------------------------------- */
  function renderCourseResultModal(res) {
    const C = getCore().CONFIG;
    let warnHTML = '';
    if (res.warnings && res.warnings.length > 0) {
      warnHTML = res.warnings.map(function (w) {
        return '<div class="iuh-calc-alert is-warning"><i class="ph-duotone ph-warning" aria-hidden="true"></i><div>' + esc(w) + '</div></div>';
      }).join('');
    }

    // Chế độ tính điểm CK tối thiểu
    if (res.mode === 'min_ck') {
      const heroHTML = res.impossible
        ? '<div class="iuh-calc-hero-box is-fail">' +
            '<div class="iuh-calc-hero-val is-text">Không thể đậu 😢</div>' +
            '<div class="iuh-calc-hero-lbl">' + esc(res.impossibleReason) + '</div>' +
            '<div class="iuh-calc-hero-meta">' + esc(res.courseTypeLabel) + '</div>' +
          '</div>'
        : '<div class="iuh-calc-hero-box">' +
            '<div class="iuh-calc-hero-val">' + res.minCK.toFixed(1) + '/10</div>' +
            '<div class="iuh-calc-hero-lbl">Điểm cuối kì tối thiểu để ĐẬU</div>' +
            '<div class="iuh-calc-hero-meta">để qua môn (tổng kết ≥ ' + C.PASS_MIN_DTK.toFixed(1) + ' &amp; điểm thi ≥ ' + C.PASS_MIN_CK.toFixed(1) + ')</div>' +
          '</div>';

      const targetRows = res.targets.map(function (t) {
        const valCell = t.impossible
          ? '<span class="iuh-calc-badge-inline is-fail">Không thể (&gt; 10)</span>'
          : '<span class="iuh-calc-badge-inline is-pass">' + t.requiredCK.toFixed(1) + ' / 10</span>';
        return (
          '<tr>' +
            '<td><strong>' + esc(t.letter) + '</strong> (' + esc(t.rank) + ')</td>' +
            '<td>ĐTK ≥ ' + t.minDtk.toFixed(1) + ' (hệ 4: ' + t.gpa4.toFixed(1) + ')</td>' +
            '<td>' + valCell + '</td>' +
          '</tr>'
        );
      }).join('');

      const tableHTML =
        '<div>' +
          '<div style="font-family:var(--font-ui);font-size:0.86rem;font-weight:700;margin-bottom:8px;">Điểm cuối kì cần đạt theo mục tiêu</div>' +
          '<div class="iuh-calc-ref-table-wrap">' +
            '<table class="iuh-calc-table">' +
              '<thead><tr><th>Mức điểm</th><th>Ngưỡng ĐTK</th><th>CK tối thiểu</th></tr></thead>' +
              '<tbody>' + targetRows + '</tbody>' +
            '</table>' +
          '</div>' +
        '</div>';

      openResultModal('Điểm cuối kì tối thiểu', heroHTML + warnHTML + tableHTML, res.impossible);
      return;
    }

    // Chế độ kết quả tổng kết bình thường (giống ảnh 3)
    const breakdownParts = [res.courseTypeLabel];
    if (res.tbtx !== undefined && res.tbtx !== null) breakdownParts.push('TBtx: ' + res.tbtx.toFixed(2));
    if (res.courseType === 'integrated') {
      breakdownParts.push('ĐLT: ' + res.dlt.toFixed(2));
      breakdownParts.push('ĐTH: ' + res.dth.toFixed(2));
    }

    const heroHTML =
      '<div class="iuh-calc-hero-box' + (res.passed ? '' : ' is-fail') + '">' +
        '<div class="iuh-calc-hero-val">' + res.dtk.toFixed(C.ROUND_DECIMALS) + '</div>' +
        '<div class="iuh-calc-hero-lbl">Điểm tổng kết · Thang 10</div>' +
        '<div class="iuh-calc-hero-meta">' + esc(breakdownParts.join(' · ')) + '</div>' +
      '</div>';

    const statusTile = res.passed
      ? '<div class="iuh-calc-res-tile is-green">' +
          '<div class="iuh-calc-res-big">✓</div>' +
          '<div class="iuh-calc-res-sub">Đạt</div>' +
        '</div>'
      : '<div class="iuh-calc-res-tile is-red">' +
          '<div class="iuh-calc-res-big">✗</div>' +
          '<div class="iuh-calc-res-sub">Rớt môn</div>' +
        '</div>';

    const tilesHTML =
      '<div class="iuh-calc-res-grid">' +
        '<div class="iuh-calc-res-tile ' + (res.passed ? 'is-green' : 'is-red') + '">' +
          '<div class="iuh-calc-res-big">' + res.gpa4.toFixed(1) + '</div>' +
          '<div class="iuh-calc-res-sub">Thang điểm 4</div>' +
        '</div>' +
        '<div class="iuh-calc-res-tile is-purple">' +
          '<div class="iuh-calc-res-big is-sm">' + esc(res.displayRank) + '</div>' +
          '<div class="iuh-calc-res-sub">Xếp loại</div>' +
        '</div>' +
        statusTile +
      '</div>';

    let failHTML = '';
    if (!res.passed && res.failReasons && res.failReasons.length > 0) {
      failHTML =
        '<div class="iuh-calc-alert is-danger">' +
          '<i class="ph-duotone ph-x-circle" aria-hidden="true"></i>' +
          '<div><strong>Lý do rớt môn (điểm F, thang 4 = 0):</strong><br>• ' +
          res.failReasons.map(esc).join('<br>• ') + '</div>' +
        '</div>';
    }

    openResultModal('Kết quả tính điểm', heroHTML + tilesHTML + failHTML + warnHTML, !res.passed);
  }

  function renderSemesterResultModal(res) {
    const heroHTML =
      '<div class="iuh-calc-hero-box">' +
        '<div class="iuh-calc-hero-val">' + res.gpa4.toFixed(2) + '</div>' +
        '<div class="iuh-calc-hero-lbl">GPA Học kì · Thang điểm 4</div>' +
        '<div class="iuh-calc-hero-meta">' + res.courseCount + ' môn · ' + res.totalCredits + ' tín chỉ</div>' +
      '</div>';

    const tilesHTML =
      '<div class="iuh-calc-res-grid">' +
        '<div class="iuh-calc-res-tile is-blue">' +
          '<div class="iuh-calc-res-big">' + res.gpa10.toFixed(2) + '</div>' +
          '<div class="iuh-calc-res-sub">GPA Thang 10</div>' +
        '</div>' +
        '<div class="iuh-calc-res-tile is-purple">' +
          '<div class="iuh-calc-res-big is-sm">' + esc(res.rank) + '</div>' +
          '<div class="iuh-calc-res-sub">Xếp loại học kì</div>' +
        '</div>' +
        '<div class="iuh-calc-res-tile is-green">' +
          '<div class="iuh-calc-res-big">' + res.totalCredits + '</div>' +
          '<div class="iuh-calc-res-sub">Tổng tín chỉ</div>' +
        '</div>' +
      '</div>';

    const detailRows = res.courses.map(function (c) {
      return (
        '<tr>' +
          '<td>' + esc(c.name) + '</td>' +
          '<td>' + c.credits + '</td>' +
          '<td>' + c.score10.toFixed(1) + '</td>' +
          '<td><span class="iuh-calc-badge-inline ' + (c.passed ? 'is-pass' : 'is-fail') + '">' +
            esc(c.letter) + ' (' + c.gpa4.toFixed(1) + ')</span></td>' +
        '</tr>'
      );
    }).join('');

    const tableHTML =
      '<div class="iuh-calc-ref-table-wrap">' +
        '<table class="iuh-calc-table">' +
          '<thead><tr><th>Môn học</th><th>TC</th><th>Thang 10</th><th>Thang 4</th></tr></thead>' +
          '<tbody>' + detailRows + '</tbody>' +
        '</table>' +
      '</div>';

    openResultModal('GPA Học kì', heroHTML + tilesHTML + tableHTML, false);
  }

  function renderCumulativeResultModal(res) {
    const heroHTML =
      '<div class="iuh-calc-hero-box">' +
        '<div class="iuh-calc-hero-val">' + res.gpa10.toFixed(2) + '</div>' +
        '<div class="iuh-calc-hero-lbl">GPA Tích lũy · Thang 10</div>' +
        '<div class="iuh-calc-hero-meta">Tổng hợp từ ' + res.semesterCount + ' học kì</div>' +
      '</div>';

    const tilesHTML =
      '<div class="iuh-calc-res-grid">' +
        '<div class="iuh-calc-res-tile is-green">' +
          '<div class="iuh-calc-res-big">' + res.gpa4.toFixed(2) + '</div>' +
          '<div class="iuh-calc-res-sub">GPA Thang 4</div>' +
        '</div>' +
        '<div class="iuh-calc-res-tile is-blue">' +
          '<div class="iuh-calc-res-big">' + res.totalCredits + '</div>' +
          '<div class="iuh-calc-res-sub">Tổng tín chỉ</div>' +
        '</div>' +
        '<div class="iuh-calc-res-tile is-purple">' +
          '<div class="iuh-calc-res-big is-sm">' + esc(res.rank) + '</div>' +
          '<div class="iuh-calc-res-sub">Xếp loại tích lũy</div>' +
        '</div>' +
      '</div>';

    const noteHTML =
      '<div class="iuh-calc-alert is-warning">' +
        '<i class="ph-duotone ph-info" aria-hidden="true"></i>' +
        '<div>Xếp loại tốt nghiệp Xuất sắc/Giỏi có thể bị hạ một bậc nếu học lại quá 5% tổng tín chỉ chương trình hoặc bị kỷ luật từ mức cảnh cáo trở lên.</div>' +
      '</div>';

    openResultModal('GPA Tích lũy', heroHTML + tilesHTML + noteHTML, false);
  }

  /* ---------------------------------------------------------
     GẮN SỰ KIỆN & VALIDATE TRỰC TIẾP
     --------------------------------------------------------- */
  function clearCourseFieldErrors(rootEl) {
    rootEl.querySelectorAll('#icCourseForm .iuh-calc-input').forEach(function (inp) {
      inp.classList.remove('is-invalid');
    });
    rootEl.querySelectorAll('#icCourseForm [data-ic-err]').forEach(function (err) {
      err.textContent = '';
    });
    hideAlert('icCourseAlert');
  }

  function collectCourseInput(rootEl) {
    const C = getCore().CONFIG;
    const txList = [];
    for (let i = 0; i < C.MAX_TX_SLOTS; i++) {
      const el = rootEl.querySelector('#icTx_' + i);
      txList.push(el ? el.value : '');
    }
    const thList = [];
    for (let j = 0; j < C.MAX_TH_SLOTS; j++) {
      const el = rootEl.querySelector('#icTh_' + j);
      thList.push(el ? el.value : '');
    }
    return {
      tcLT: rootEl.querySelector('#icTcLT').value,
      tcTH: rootEl.querySelector('#icTcTH').value,
      gk: rootEl.querySelector('#icGK').value,
      ck: rootEl.querySelector('#icCK').value,
      txList: txList,
      thList: thList
    };
  }

  function updateDetectedCoursePill(rootEl) {
    const pill = rootEl.querySelector('#icDetectedPill');
    if (!pill) return;
    const data = collectCourseInput(rootEl);
    const hasTH = data.thList.some(function (v) { return String(v).trim() !== ''; });
    const hasTX = data.txList.some(function (v) { return String(v).trim() !== ''; });
    const hasGK = String(data.gk).trim() !== '';
    const hasCK = String(data.ck).trim() !== '';
    const hasTheory = hasTX || hasGK || hasCK;

    if (hasTH && hasTheory) {
      pill.textContent = hasCK ? 'Nhận diện: Tích hợp' : 'Tích hợp · Tính CK tối thiểu';
    } else if (hasTH) {
      pill.textContent = 'Nhận diện: Thực hành';
    } else if (hasTheory) {
      pill.textContent = hasCK ? 'Nhận diện: Lý thuyết' : 'Lý thuyết · Tính CK tối thiểu';
    } else {
      pill.textContent = 'Tự nhận diện';
    }
  }

  function bindCourseEvents(rootEl) {
    const core = getCore();
    const form = rootEl.querySelector('#icCourseForm');

    form.addEventListener('input', function (e) {
      const inp = e.target;
      if (!inp.classList.contains('iuh-calc-input')) return;
      const scoreKey = inp.getAttribute('data-ic-score');
      const creditKey = inp.getAttribute('data-ic-credit');
      const errKey = scoreKey || creditKey;
      const errEl = form.querySelector('[data-ic-err="' + errKey + '"]');

      const check = scoreKey ? core.parseScoreInput(inp.value) : core.parseCreditInput(inp.value);
      inp.classList.toggle('is-invalid', !check.ok);
      if (errEl) errEl.textContent = check.ok ? '' : check.error;

      hideAlert('icCourseAlert');
      updateDetectedCoursePill(rootEl);
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      clearCourseFieldErrors(rootEl);
      const res = core.calculateCourse(collectCourseInput(rootEl));

      if (!res.ok) {
        if (res.fieldErrors) {
          Object.keys(res.fieldErrors).forEach(function (key) {
            const inp = form.querySelector('[data-ic-score="' + key + '"], [data-ic-credit="' + key + '"]');
            const errEl = form.querySelector('[data-ic-err="' + key + '"]');
            if (inp) inp.classList.add('is-invalid');
            if (errEl) errEl.textContent = res.fieldErrors[key];
          });
        }
        showAlert('icCourseAlert', res.error, 'danger');
        return;
      }
      renderCourseResultModal(res);
    });

    rootEl.querySelector('#icCourseResetBtn').addEventListener('click', function () {
      form.reset();
      clearCourseFieldErrors(rootEl);
      updateDetectedCoursePill(rootEl);
    });
  }

  function bindSemesterEvents(rootEl) {
    const core = getCore();
    const form = rootEl.querySelector('#icSemesterForm');
    const rowsBox = rootEl.querySelector('#icSemRows');

    rootEl.querySelector('#icAddCourseRowBtn').addEventListener('click', function () {
      rowsBox.appendChild(createSemesterRowEl(rowsBox.children.length + 1));
    });

    rootEl.querySelector('#icSemResetBtn').addEventListener('click', resetSemesterRows);

    rowsBox.addEventListener('click', function (e) {
      const btn = e.target.closest('[data-remove-row="sem"]');
      if (!btn) return;
      const row = btn.closest('.iuh-calc-row-item');
      if (rowsBox.children.length <= 1) {
        row.querySelectorAll('input').forEach(function (i) { i.value = ''; i.classList.remove('is-invalid'); });
        row.querySelectorAll('[data-sem-err]').forEach(function (el) { el.textContent = ''; });
        const pv = row.querySelector('[data-sem-preview]');
        if (pv) { pv.textContent = '—'; pv.className = 'iuh-calc-row-preview'; }
      } else {
        row.remove();
        renumberRows(rowsBox);
      }
    });

    rowsBox.addEventListener('input', function (e) {
      const inp = e.target;
      const field = inp.getAttribute('data-sem-field');
      if (!field) return;
      const row = inp.closest('.iuh-calc-row-item');
      hideAlert('icSemAlert');

      if (field === 'credits') {
        const res = core.parseCreditInput(inp.value);
        inp.classList.toggle('is-invalid', !res.ok);
        row.querySelector('[data-sem-err="credits"]').textContent = res.ok ? '' : res.error;
      } else if (field === 'score10') {
        const res = core.parseScoreInput(inp.value);
        inp.classList.toggle('is-invalid', !res.ok);
        row.querySelector('[data-sem-err="score10"]').textContent = res.ok ? '' : res.error;
        const pv = row.querySelector('[data-sem-preview]');
        if (res.ok && !res.empty) {
          const g = core.convertScore10ToGrade(res.value);
          pv.textContent = g.letter + ' (' + g.gpa4.toFixed(1) + ')';
          pv.className = 'iuh-calc-row-preview ' + (g.letter === 'F' ? 'is-fail' : 'is-pass');
        } else {
          pv.textContent = '—';
          pv.className = 'iuh-calc-row-preview';
        }
      }
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      hideAlert('icSemAlert');
      const rowEls = Array.from(rowsBox.children);
      const rowsData = rowEls.map(function (row) {
        row.querySelectorAll('.iuh-calc-input').forEach(function (i) { i.classList.remove('is-invalid'); });
        row.querySelectorAll('[data-sem-err]').forEach(function (el) { el.textContent = ''; });
        return {
          name: row.querySelector('[data-sem-field="name"]').value,
          credits: row.querySelector('[data-sem-field="credits"]').value,
          score10: row.querySelector('[data-sem-field="score10"]').value
        };
      });

      const res = core.calculateSemesterGPA(rowsData);
      if (!res.ok) {
        if (res.rowErrors) {
          Object.keys(res.rowErrors).forEach(function (idxStr) {
            const row = rowEls[Number(idxStr)];
            if (!row) return;
            const errs = res.rowErrors[idxStr];
            Object.keys(errs).forEach(function (f) {
              const inp = row.querySelector('[data-sem-field="' + f + '"]');
              const errEl = row.querySelector('[data-sem-err="' + f + '"]');
              if (inp) inp.classList.add('is-invalid');
              if (errEl) errEl.textContent = errs[f];
            });
          });
        }
        showAlert('icSemAlert', res.error, 'danger');
        return;
      }
      renderSemesterResultModal(res);
    });
  }

  function bindCumulativeEvents(rootEl) {
    const core = getCore();
    const form = rootEl.querySelector('#icCumForm');
    const rowsBox = rootEl.querySelector('#icCumRows');

    rootEl.querySelector('#icAddSemRowBtn').addEventListener('click', function () {
      rowsBox.appendChild(createCumulativeRowEl(rowsBox.children.length + 1));
    });

    rootEl.querySelector('#icCumResetBtn').addEventListener('click', resetCumulativeRows);

    rowsBox.addEventListener('click', function (e) {
      const btn = e.target.closest('[data-remove-row="cum"]');
      if (!btn) return;
      const row = btn.closest('.iuh-calc-row-item');
      if (rowsBox.children.length <= 1) {
        row.querySelectorAll('input').forEach(function (i) { i.value = ''; i.classList.remove('is-invalid'); });
        row.querySelectorAll('[data-cum-err]').forEach(function (el) { el.textContent = ''; });
      } else {
        row.remove();
        renumberRows(rowsBox);
      }
    });

    rowsBox.addEventListener('input', function (e) {
      const inp = e.target;
      const field = inp.getAttribute('data-cum-field');
      if (!field) return;
      const row = inp.closest('.iuh-calc-row-item');
      hideAlert('icCumAlert');

      if (field === 'gpa10') {
        const res = core.parseScoreInput(inp.value);
        inp.classList.toggle('is-invalid', !res.ok);
        row.querySelector('[data-cum-err="gpa10"]').textContent = res.ok ? '' : res.error;
      } else if (field === 'credits') {
        const res = core.parseCreditInput(inp.value);
        inp.classList.toggle('is-invalid', !res.ok);
        row.querySelector('[data-cum-err="credits"]').textContent = res.ok ? '' : res.error;
      }
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      hideAlert('icCumAlert');
      const rowEls = Array.from(rowsBox.children);
      const rowsData = rowEls.map(function (row) {
        row.querySelectorAll('.iuh-calc-input').forEach(function (i) { i.classList.remove('is-invalid'); });
        row.querySelectorAll('[data-cum-err]').forEach(function (el) { el.textContent = ''; });
        return {
          name: row.querySelector('[data-cum-field="name"]').value,
          gpa10: row.querySelector('[data-cum-field="gpa10"]').value,
          credits: row.querySelector('[data-cum-field="credits"]').value
        };
      });

      const res = core.calculateCumulativeGPA(rowsData);
      if (!res.ok) {
        if (res.rowErrors) {
          Object.keys(res.rowErrors).forEach(function (idxStr) {
            const row = rowEls[Number(idxStr)];
            if (!row) return;
            const errs = res.rowErrors[idxStr];
            Object.keys(errs).forEach(function (f) {
              const inp = row.querySelector('[data-cum-field="' + f + '"]');
              const errEl = row.querySelector('[data-cum-err="' + f + '"]');
              if (inp) inp.classList.add('is-invalid');
              if (errEl) errEl.textContent = errs[f];
            });
          });
        }
        showAlert('icCumAlert', res.error, 'danger');
        return;
      }
      renderCumulativeResultModal(res);
    });
  }

  function switchTab(rootEl, tabName) {
    activeTab = tabName;
    rootEl.querySelectorAll('[data-ic-tab]').forEach(function (btn) {
      const on = btn.getAttribute('data-ic-tab') === tabName;
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    rootEl.querySelectorAll('[data-ic-panel]').forEach(function (panel) {
      panel.classList.toggle('is-active', panel.getAttribute('data-ic-panel') === tabName);
    });
  }

  function mount(containerId) {
    const rootEl = document.getElementById(containerId);
    if (!rootEl) return;
    if (mountedContainerId === containerId && rootEl.dataset.iuhMounted === '1') return;

    rootEl.innerHTML =
      '<div class="iuh-calc-tabs" role="tablist" aria-label="Chế độ tính điểm IUH">' +
        '<button type="button" class="iuh-calc-tab-btn is-active" data-ic-tab="course" role="tab" aria-selected="true">' +
          '<i class="ph-duotone ph-book-open-text" aria-hidden="true"></i><span>Môn học</span>' +
        '</button>' +
        '<button type="button" class="iuh-calc-tab-btn" data-ic-tab="semester" role="tab" aria-selected="false">' +
          '<i class="ph-duotone ph-calendar-check" aria-hidden="true"></i><span>Học kì</span>' +
        '</button>' +
        '<button type="button" class="iuh-calc-tab-btn" data-ic-tab="cumulative" role="tab" aria-selected="false">' +
          '<i class="ph-duotone ph-graduation-cap" aria-hidden="true"></i><span>Tích lũy</span>' +
        '</button>' +
      '</div>' +
      '<div class="iuh-calc-panel is-active" data-ic-panel="course">' + buildCourseTabHTML() + '</div>' +
      '<div class="iuh-calc-panel" data-ic-panel="semester">' + buildSemesterTabHTML() + '</div>' +
      '<div class="iuh-calc-panel" data-ic-panel="cumulative">' + buildCumulativeTabHTML() + '</div>';

    rootEl.querySelector('.iuh-calc-tabs').addEventListener('click', function (e) {
      const btn = e.target.closest('[data-ic-tab]');
      if (btn) switchTab(rootEl, btn.getAttribute('data-ic-tab'));
    });

    resetSemesterRows();
    resetCumulativeRows();
    bindCourseEvents(rootEl);
    bindSemesterEvents(rootEl);
    bindCumulativeEvents(rootEl);

    rootEl.dataset.iuhMounted = '1';
    mountedContainerId = containerId;
    switchTab(rootEl, activeTab);
  }

  root.IUHCalcUI = {
    mount: mount,
    closeModal: closeResultModal
  };
})(typeof window !== 'undefined' ? window : globalThis);
