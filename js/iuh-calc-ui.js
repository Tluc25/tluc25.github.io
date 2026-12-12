/* =========================================================
   TÍNH ĐIỂM IUH — GIAO DIỆN TLUC25 NEO (DOM LAYER)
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

  function buildRingSVG(value, maxVal, displayVal, unitLabel, smallText) {
    const r = 56;
    const circ = 2 * Math.PI * r;
    const ratio = (typeof value === 'number' && Number.isFinite(value))
      ? Math.max(0, Math.min(1, value / maxVal))
      : 0;
    const offset = circ * (1 - ratio);

    return (
      '<div class="iuh-calc-ring-wrap">' +
        '<svg class="iuh-calc-ring-svg" viewBox="0 0 136 136" aria-hidden="true">' +
          '<circle class="iuh-calc-ring-track" cx="68" cy="68" r="' + r + '" />' +
          '<circle class="iuh-calc-ring-fill" cx="68" cy="68" r="' + r + '" stroke-dasharray="' + circ.toFixed(2) + '" stroke-dashoffset="' + offset.toFixed(2) + '" />' +
        '</svg>' +
        '<div class="iuh-calc-ring-center">' +
          '<div class="iuh-calc-ring-val' + (smallText ? ' is-sm' : '') + '">' + esc(displayVal) + '</div>' +
          '<div class="iuh-calc-ring-unit">' + esc(unitLabel) + '</div>' +
        '</div>' +
      '</div>'
    );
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
          '<input type="text" inputmode="decimal" id="icTx_' + i + '" class="iuh-calc-input" data-ic-score="tx_' + i + '" autocomplete="off" />' +
          '<div class="iuh-calc-err-msg" data-ic-err="tx_' + i + '"></div>' +
        '</div>';
    }

    let thInputs = '';
    for (let j = 0; j < C.MAX_TH_SLOTS; j++) {
      thInputs +=
        '<div class="iuh-calc-mini-cell">' +
          '<label for="icTh_' + j + '">Bài ' + (j + 1) + '</label>' +
          '<input type="text" inputmode="decimal" id="icTh_' + j + '" class="iuh-calc-input" data-ic-score="th_' + j + '" autocomplete="off" />' +
          '<div class="iuh-calc-err-msg" data-ic-err="th_' + j + '"></div>' +
        '</div>';
    }

    const wTX = Math.round(C.WEIGHTS.TX * 100);
    const wGK = Math.round(C.WEIGHTS.GK * 100);
    const wCK = Math.round(C.WEIGHTS.CK * 100);

    const scaleRows = C.GRADE_SCALE.map(function (b) {
      const range = b.letter === 'F' ? ('&lt; ' + C.PASS_MIN_DTK.toFixed(1)) : (b.min.toFixed(1) + '–' + b.max.toFixed(1));
      return (
        '<tr>' +
          '<td class="iuh-calc-mono">' + range + '</td>' +
          '<td><strong>' + esc(b.letter) + '</strong></td>' +
          '<td class="iuh-calc-mono">' + b.gpa4.toFixed(1) + '</td>' +
          '<td>' + esc(b.rank) + '</td>' +
        '</tr>'
      );
    }).join('');

    return (
      '<div class="iuh-calc-split">' +
        /* CỘT TRÁI: KHU NHẬP ĐIỂM CHÍNH */
        '<div class="iuh-calc-card has-accent-bar">' +
          '<div class="iuh-calc-card-head">' +
            '<div>' +
              '<div class="iuh-calc-kicker">// MÔN HỌC · TỰ NHẬN DIỆN</div>' +
              '<div class="iuh-calc-card-title">' +
                '<i class="ph-duotone ph-sliders-horizontal" aria-hidden="true"></i>' +
                '<span>Nhập điểm các thành phần</span>' +
              '</div>' +
              '<div class="iuh-calc-card-sub">Để trống phần không áp dụng — hệ thống tự phân loại học phần</div>' +
            '</div>' +
            '<span id="icDetectedPill" class="iuh-calc-mode-pill">CHỜ NHẬP ĐIỂM</span>' +
          '</div>' +

          '<form id="icCourseForm" class="iuh-calc-card-body" novalidate>' +
            '<div>' +
              '<div class="iuh-calc-section-label">' +
                '<span class="iuh-calc-section-title"><i class="ph-duotone ph-exam" aria-hidden="true"></i><span>Điểm thi chính (Thang 10)</span></span>' +
              '</div>' +
              '<div class="iuh-calc-dual-grid">' +
                '<div class="iuh-calc-field is-accent-left">' +
                  '<div class="iuh-calc-field-top">' +
                    '<label class="iuh-calc-field-label" for="icGK">Điểm giữa kì</label>' +
                    '<span class="iuh-calc-field-tag">' + wGK + '% · GK</span>' +
                  '</div>' +
                  '<input type="text" inputmode="decimal" id="icGK" class="iuh-calc-input" data-ic-score="gk" placeholder="0.0 – 10.0" autocomplete="off" />' +
                  '<div class="iuh-calc-field-hint">Điều kiện đậu: GK &gt; 0</div>' +
                  '<div class="iuh-calc-err-msg" data-ic-err="gk"></div>' +
                '</div>' +
                '<div class="iuh-calc-field is-accent-left">' +
                  '<div class="iuh-calc-field-top">' +
                    '<label class="iuh-calc-field-label" for="icCK">Điểm cuối kì</label>' +
                    '<span class="iuh-calc-field-tag">' + wCK + '% · CK</span>' +
                  '</div>' +
                  '<input type="text" inputmode="decimal" id="icCK" class="iuh-calc-input" data-ic-score="ck" placeholder="Để trống nếu muốn dự đoán CK" autocomplete="off" />' +
                  '<div class="iuh-calc-field-hint">Để trống để tính điểm thi tối thiểu cần đạt</div>' +
                  '<div class="iuh-calc-err-msg" data-ic-err="ck"></div>' +
                '</div>' +
              '</div>' +
            '</div>' +

            '<div class="iuh-calc-slot-panel">' +
              '<div class="iuh-calc-section-label">' +
                '<span class="iuh-calc-section-title"><i class="ph-duotone ph-clipboard-text" aria-hidden="true"></i><span>Điểm thường xuyên (tối đa ' + C.MAX_TX_SLOTS + ' cột)</span></span>' +
                '<span id="icLiveTxBadge" class="iuh-calc-live-badge">TBtx: —</span>' +
              '</div>' +
              '<div class="iuh-calc-tx-grid">' + txInputs + '</div>' +
            '</div>' +

            '<div class="iuh-calc-slot-panel">' +
              '<div class="iuh-calc-section-label">' +
                '<span class="iuh-calc-section-title"><i class="ph-duotone ph-flask" aria-hidden="true"></i><span>Điểm thực hành (tối đa ' + C.MAX_TH_SLOTS + ' bài)</span></span>' +
                '<span id="icLiveThBadge" class="iuh-calc-live-badge">ĐTH: —</span>' +
              '</div>' +
              '<div class="iuh-calc-th-grid">' + thInputs + '</div>' +
            '</div>' +

            '<div>' +
              '<div class="iuh-calc-section-label">' +
                '<span class="iuh-calc-section-title"><i class="ph-duotone ph-stack" aria-hidden="true"></i><span>Số tín chỉ (chỉ nhập khi học phần tích hợp)</span></span>' +
              '</div>' +
              '<div class="iuh-calc-dual-grid">' +
                '<div class="iuh-calc-field">' +
                  '<div class="iuh-calc-field-top">' +
                    '<label class="iuh-calc-field-label" for="icTcLT">Số TC lý thuyết</label>' +
                    '<span class="iuh-calc-field-tag">TC_LT</span>' +
                  '</div>' +
                  '<input type="text" inputmode="decimal" id="icTcLT" class="iuh-calc-input" data-ic-credit="tcLT" placeholder="VD: 2" autocomplete="off" />' +
                  '<div class="iuh-calc-err-msg" data-ic-err="tcLT"></div>' +
                '</div>' +
                '<div class="iuh-calc-field">' +
                  '<div class="iuh-calc-field-top">' +
                    '<label class="iuh-calc-field-label" for="icTcTH">Số TC thực hành</label>' +
                    '<span class="iuh-calc-field-tag">TC_TH</span>' +
                  '</div>' +
                  '<input type="text" inputmode="decimal" id="icTcTH" class="iuh-calc-input" data-ic-credit="tcTH" placeholder="VD: 1" autocomplete="off" />' +
                  '<div class="iuh-calc-err-msg" data-ic-err="tcTH"></div>' +
                '</div>' +
              '</div>' +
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
        '</div>' +

        /* CỘT PHẢI: CÔNG THỨC, ĐIỀU KIỆN ĐẬU & BẢNG QUY ĐỔI */
        '<aside class="iuh-calc-side-stack">' +
          '<div class="iuh-calc-card">' +
            '<div class="iuh-calc-card-head">' +
              '<div>' +
                '<div class="iuh-calc-kicker">// QUY CHẾ IUH</div>' +
                '<div class="iuh-calc-card-title">' +
                  '<i class="ph-duotone ph-function" aria-hidden="true"></i>' +
                  '<span>Công thức tổng kết</span>' +
                '</div>' +
              '</div>' +
            '</div>' +
            '<div class="iuh-calc-card-body">' +
              '<div class="iuh-calc-formula-list">' +
                '<div class="iuh-calc-formula-box">' +
                  '<div class="iuh-calc-formula-name"><span class="iuh-calc-formula-num">01</span><span>Học phần lý thuyết</span></div>' +
                  '<div class="iuh-calc-formula-code">ĐTK = <strong>' + wTX + '%</strong>·TBtx + <strong>' + wGK + '%</strong>·GK + <strong>' + wCK + '%</strong>·CK</div>' +
                '</div>' +
                '<div class="iuh-calc-formula-box is-alt-2">' +
                  '<div class="iuh-calc-formula-name"><span class="iuh-calc-formula-num">02</span><span>Học phần thực hành</span></div>' +
                  '<div class="iuh-calc-formula-code">ĐTK = (TH₁ + TH₂ + … + THₙ) / n</div>' +
                '</div>' +
                '<div class="iuh-calc-formula-box is-alt-3">' +
                  '<div class="iuh-calc-formula-name"><span class="iuh-calc-formula-num">03</span><span>Học phần tích hợp</span></div>' +
                  '<div class="iuh-calc-formula-code">ĐTK = (ĐLT·TC_LT + ĐTH·TC_TH) / (TC_LT + TC_TH)</div>' +
                '</div>' +
              '</div>' +
              '<div class="iuh-calc-formula-legend">' +
                'TBtx: trung bình thường xuyên · GK: giữa kì · CK: cuối kì · Làm tròn ĐTK đến <strong>0.1</strong>.' +
              '</div>' +
              '<div class="iuh-calc-alert is-danger">' +
                '<i class="ph-duotone ph-warning-octagon" aria-hidden="true"></i>' +
                '<div><strong>Điều kiện đậu:</strong> ĐTK ≥ ' + C.PASS_MIN_DTK.toFixed(1) +
                ' <strong>và</strong> CK ≥ ' + C.PASS_MIN_CK.toFixed(1) +
                ' <strong>và</strong> GK &gt; ' + C.PASS_MIN_GK_EXCLUSIVE +
                '. Vi phạm bất kỳ điều nào → rớt môn (điểm F).</div>' +
              '</div>' +
            '</div>' +
          '</div>' +

          '<div class="iuh-calc-card">' +
            '<div class="iuh-calc-card-head">' +
              '<div>' +
                '<div class="iuh-calc-kicker">// THANG ĐIỂM</div>' +
                '<div class="iuh-calc-card-title">' +
                  '<i class="ph-duotone ph-table" aria-hidden="true"></i>' +
                  '<span>Bảng quy đổi hệ 10 → 4</span>' +
                '</div>' +
              '</div>' +
            '</div>' +
            '<div class="iuh-calc-card-body">' +
              '<div class="iuh-calc-ref-table-wrap">' +
                '<table class="iuh-calc-table">' +
                  '<thead><tr><th>Hệ 10</th><th>Chữ</th><th>Hệ 4</th><th>Xếp loại</th></tr></thead>' +
                  '<tbody>' + scaleRows + '</tbody>' +
                '</table>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</aside>' +
      '</div>'
    );
  }

  function buildSemesterTabHTML() {
    return (
      '<div class="iuh-calc-card has-accent-bar">' +
        '<div class="iuh-calc-card-head">' +
          '<div>' +
            '<div class="iuh-calc-kicker">// GPA HỌC KÌ</div>' +
            '<div class="iuh-calc-card-title">' +
              '<i class="ph-duotone ph-calendar-check" aria-hidden="true"></i>' +
              '<span>Nhập điểm các môn trong học kì</span>' +
            '</div>' +
            '<div class="iuh-calc-card-sub">Điểm hệ 4 tự quy đổi theo từng môn · Môn rớt (F) vẫn tính vào GPA học kì với điểm 0 ở thang 4</div>' +
          '</div>' +
        '</div>' +
        '<form id="icSemesterForm" class="iuh-calc-card-body" novalidate>' +
          '<div class="iuh-calc-row-head iuh-calc-row-sem">' +
            '<div>#</div>' +
            '<div>Tên môn (tùy chọn)</div>' +
            '<div>Số tín chỉ</div>' +
            '<div>Điểm TK (hệ 10)</div>' +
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
      return '<tr><td><strong>' + esc(b.rank) + '</strong></td><td class="iuh-calc-mono">' + esc(range) + '</td></tr>';
    }).join('');

    return (
      '<div class="iuh-calc-split">' +
        '<div class="iuh-calc-card has-accent-bar">' +
          '<div class="iuh-calc-card-head">' +
            '<div>' +
              '<div class="iuh-calc-kicker">// GPA TÍCH LŨY</div>' +
              '<div class="iuh-calc-card-title">' +
                '<i class="ph-duotone ph-graduation-cap" aria-hidden="true"></i>' +
                '<span>Tính GPA tích lũy toàn khóa</span>' +
              '</div>' +
              '<div class="iuh-calc-card-sub">Thêm GPA hệ 10 của từng kì để tính tích lũy tổng</div>' +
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

        '<aside class="iuh-calc-side-stack">' +
          '<div class="iuh-calc-card">' +
            '<div class="iuh-calc-card-head">' +
              '<div>' +
                '<div class="iuh-calc-kicker">// XẾP LOẠI TỐT NGHIỆP</div>' +
                '<div class="iuh-calc-card-title">' +
                  '<i class="ph-duotone ph-medal" aria-hidden="true"></i>' +
                  '<span>Ngưỡng GPA hệ 4</span>' +
                '</div>' +
              '</div>' +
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
                '<div><strong>Lưu ý:</strong> Xếp loại tốt nghiệp Xuất sắc/Giỏi có thể bị hạ một bậc nếu học lại quá 5% tổng tín chỉ chương trình hoặc bị kỷ luật từ mức cảnh cáo trở lên.</div>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</aside>' +
      '</div>'
    );
  }

  /* ---------------------------------------------------------
     DÒNG NHẬP ĐỘNG (HỌC KÌ & TÍCH LŨY)
     --------------------------------------------------------- */
  function createSemesterRowEl(idx, data) {
    const d = data || {};
    const div = document.createElement('div');
    div.className = 'iuh-calc-row-item iuh-calc-row-sem';
    div.innerHTML =
      '<div class="iuh-calc-row-idx">' + String(idx).padStart(2, '0') + '</div>' +
      '<div class="iuh-calc-cell-full">' +
        '<div class="iuh-calc-cell-label-mobile">Tên môn (tùy chọn)</div>' +
        '<input type="text" class="iuh-calc-input is-text-input" data-sem-field="name" placeholder="VD: Toán cao cấp 1" value="' + esc(d.name || '') + '" />' +
      '</div>' +
      '<div>' +
        '<div class="iuh-calc-cell-label-mobile">Số tín chỉ</div>' +
        '<input type="text" inputmode="decimal" class="iuh-calc-input" data-sem-field="credits" placeholder="VD: 3" value="' + esc(d.credits || '') + '" />' +
        '<div class="iuh-calc-err-msg" data-sem-err="credits"></div>' +
      '</div>' +
      '<div>' +
        '<div class="iuh-calc-cell-label-mobile">Điểm TK (hệ 10)</div>' +
        '<input type="text" inputmode="decimal" class="iuh-calc-input" data-sem-field="score10" placeholder="0.0 – 10.0" value="' + esc(d.score10 || '') + '" />' +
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
      '<div class="iuh-calc-row-idx">' + String(idx).padStart(2, '0') + '</div>' +
      '<div class="iuh-calc-cell-full">' +
        '<div class="iuh-calc-cell-label-mobile">Tên học kì</div>' +
        '<input type="text" class="iuh-calc-input is-text-input" data-cum-field="name" placeholder="VD: Học kì ' + idx + '" value="' + esc(d.name || ('Học kì ' + idx)) + '" />' +
      '</div>' +
      '<div>' +
        '<div class="iuh-calc-cell-label-mobile">GPA hệ 10</div>' +
        '<input type="text" inputmode="decimal" class="iuh-calc-input" data-cum-field="gpa10" placeholder="0.00 – 10.00" value="' + esc(d.gpa10 || '') + '" />' +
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
      if (idxEl) idxEl.textContent = String(i + 1).padStart(2, '0');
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
     THÔNG BÁO & MODAL KẾT QUẢ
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
      '<div id="icModalBox" class="iuh-calc-modal">' +
        '<div class="iuh-calc-modal-head">' +
          '<div class="iuh-calc-modal-title-wrap">' +
            '<div id="icModalKicker" class="iuh-calc-modal-kicker">// KẾT QUẢ TÍNH ĐIỂM</div>' +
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

  function openResultModal(kicker, title, bodyHTML, isFail) {
    const m = ensureModalExists();
    m.querySelector('#icModalBox').classList.toggle('is-fail', Boolean(isFail));
    m.querySelector('#icModalKicker').textContent = kicker;
    m.querySelector('#icModalTitle').textContent = title;
    m.querySelector('#icModalBody').innerHTML = bodyHTML;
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
     RENDER POPUP KẾT QUẢ CHO 3 TAB
     --------------------------------------------------------- */
  function renderCourseResultModal(res) {
    const C = getCore().CONFIG;
    const warnHTML = (res.warnings && res.warnings.length > 0)
      ? res.warnings.map(function (w) {
          return '<div class="iuh-calc-alert is-warning"><i class="ph-duotone ph-warning" aria-hidden="true"></i><div>' + esc(w) + '</div></div>';
        }).join('')
      : '';

    // 1. Chế độ dự đoán điểm CK tối thiểu
    if (res.mode === 'min_ck') {
      const ring = res.impossible
        ? buildRingSVG(0, 10, 'N/A', 'VƯỢT 10', true)
        : buildRingSVG(res.minCK, 10, res.minCK.toFixed(1), '/ 10.0 CK', false);

      const boardHTML =
        '<div class="iuh-calc-scoreboard">' +
          ring +
          '<div class="iuh-calc-score-info">' +
            '<span class="iuh-calc-status-stamp ' + (res.impossible ? 'is-fail' : 'is-pass') + '">' +
              (res.impossible ? '✗ Không thể đậu 😢' : '✓ Mục tiêu tối thiểu') +
            '</span>' +
            '<div class="iuh-calc-score-headline">' +
              (res.impossible ? 'Không đủ điểm qua môn' : ('Cần tối thiểu ' + res.minCK.toFixed(1) + '/10')) +
            '</div>' +
            '<div class="iuh-calc-score-sub">' +
              (res.impossible
                ? esc(res.impossibleReason)
                : ('để qua môn (tổng kết ≥ ' + C.PASS_MIN_DTK.toFixed(1) + ' &amp; điểm thi ≥ ' + C.PASS_MIN_CK.toFixed(1) + ')')) +
            '</div>' +
          '</div>' +
        '</div>';

      const targetRows = res.targets.map(function (t) {
        const valCell = t.impossible
          ? '<span class="iuh-calc-badge-inline is-fail">Không thể (&gt; 10)</span>'
          : '<span class="iuh-calc-badge-inline is-pass">' + t.requiredCK.toFixed(1) + ' / 10</span>';
        return (
          '<tr>' +
            '<td><strong>' + esc(t.letter) + '</strong> · ' + esc(t.rank) + '</td>' +
            '<td class="iuh-calc-mono">ĐTK ≥ ' + t.minDtk.toFixed(1) + '</td>' +
            '<td>' + valCell + '</td>' +
          '</tr>'
        );
      }).join('');

      const tableHTML =
        '<div>' +
          '<div class="iuh-calc-kicker" style="margin-bottom:8px;">// ĐIỂM CUỐI KÌ CẦN ĐỂ ĐẠT CÁC MỨC</div>' +
          '<div class="iuh-calc-ref-table-wrap">' +
            '<table class="iuh-calc-table">' +
              '<thead><tr><th>Mức điểm</th><th>Ngưỡng</th><th>CK tối thiểu</th></tr></thead>' +
              '<tbody>' + targetRows + '</tbody>' +
            '</table>' +
          '</div>' +
        '</div>';

      openResultModal('// DỰ ĐOÁN CUỐI KÌ · ' + res.courseTypeLabel.toUpperCase(), 'Điểm cuối kì tối thiểu để ĐẬU', boardHTML + warnHTML + tableHTML, res.impossible);
      return;
    }

    // 2. Kết quả tổng kết học phần bình thường
    const boardHTML =
      '<div class="iuh-calc-scoreboard">' +
        buildRingSVG(res.dtk, 10, res.dtk.toFixed(C.ROUND_DECIMALS), 'THANG 10', false) +
        '<div class="iuh-calc-score-info">' +
          '<span class="iuh-calc-status-stamp ' + (res.passed ? 'is-pass' : 'is-fail') + '">' +
            (res.passed ? '✓ Đạt học phần' : '✗ Rớt môn') +
          '</span>' +
          '<div class="iuh-calc-score-headline">' + esc(res.displayRank) + '</div>' +
          '<div class="iuh-calc-metric-row">' +
            '<div class="iuh-calc-metric-box">' +
              '<span class="iuh-calc-metric-k">Thang điểm 4</span>' +
              '<span class="iuh-calc-metric-v is-grade">' + res.gpa4.toFixed(1) + ' / 4.0</span>' +
            '</div>' +
            '<div class="iuh-calc-metric-box">' +
              '<span class="iuh-calc-metric-k">Điểm chữ</span>' +
              '<span class="iuh-calc-metric-v is-grade">' + esc(res.letter) + '</span>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';

    const chips = ['Loại: ' + res.courseTypeLabel];
    if (res.tbtx !== undefined && res.tbtx !== null) chips.push('TBtx: ' + res.tbtx.toFixed(2));
    if (res.gk !== undefined && res.gk !== null) chips.push('GK: ' + res.gk.toFixed(1));
    if (res.ck !== undefined && res.ck !== null) chips.push('CK: ' + res.ck.toFixed(1));
    if (res.courseType === 'integrated') {
      chips.push('ĐLT: ' + res.dlt.toFixed(2));
      chips.push('ĐTH: ' + res.dth.toFixed(2));
    }

    const chipsHTML = '<div class="iuh-calc-chips">' + chips.map(function (c) {
      return '<span class="iuh-calc-chip">' + esc(c) + '</span>';
    }).join('') + '</div>';

    let failHTML = '';
    if (!res.passed && res.failReasons && res.failReasons.length > 0) {
      failHTML =
        '<div class="iuh-calc-alert is-danger">' +
          '<i class="ph-duotone ph-x-circle" aria-hidden="true"></i>' +
          '<div><strong>Vi phạm điều kiện đậu (điểm F, thang 4 = 0):</strong><br>• ' +
          res.failReasons.map(esc).join('<br>• ') + '</div>' +
        '</div>';
    }

    openResultModal('// TỔNG KẾT HỌC PHẦN · IUH', 'Kết quả tính điểm', boardHTML + chipsHTML + failHTML + warnHTML, !res.passed);
  }

  function renderSemesterResultModal(res) {
    const boardHTML =
      '<div class="iuh-calc-scoreboard">' +
        buildRingSVG(res.gpa4, 4, res.gpa4.toFixed(2), 'HỆ 4.0', true) +
        '<div class="iuh-calc-score-info">' +
          '<span class="iuh-calc-status-stamp is-pass">● Học lực: ' + esc(res.rank) + '</span>' +
          '<div class="iuh-calc-score-headline">GPA Thang 10: ' + res.gpa10.toFixed(2) + '</div>' +
          '<div class="iuh-calc-metric-row">' +
            '<div class="iuh-calc-metric-box">' +
              '<span class="iuh-calc-metric-k">Số môn</span>' +
              '<span class="iuh-calc-metric-v">' + res.courseCount + '</span>' +
            '</div>' +
            '<div class="iuh-calc-metric-box">' +
              '<span class="iuh-calc-metric-k">Tổng tín chỉ</span>' +
              '<span class="iuh-calc-metric-v">' + res.totalCredits + ' TC</span>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';

    const detailRows = res.courses.map(function (c) {
      return (
        '<tr>' +
          '<td>' + esc(c.name) + '</td>' +
          '<td class="iuh-calc-mono">' + c.credits + '</td>' +
          '<td class="iuh-calc-mono">' + c.score10.toFixed(1) + '</td>' +
          '<td><span class="iuh-calc-badge-inline ' + (c.passed ? 'is-pass' : 'is-fail') + '">' +
            esc(c.letter) + ' (' + c.gpa4.toFixed(1) + ')</span></td>' +
        '</tr>'
      );
    }).join('');

    const tableHTML =
      '<div class="iuh-calc-ref-table-wrap">' +
        '<table class="iuh-calc-table">' +
          '<thead><tr><th>Môn học</th><th>TC</th><th>Hệ 10</th><th>Hệ 4</th></tr></thead>' +
          '<tbody>' + detailRows + '</tbody>' +
        '</table>' +
      '</div>';

    openResultModal('// TỔNG HỢP HỌC KÌ', 'GPA Học kì', boardHTML + tableHTML, false);
  }

  function renderCumulativeResultModal(res) {
    const boardHTML =
      '<div class="iuh-calc-scoreboard">' +
        buildRingSVG(res.gpa10, 10, res.gpa10.toFixed(2), 'HỆ 10', true) +
        '<div class="iuh-calc-score-info">' +
          '<span class="iuh-calc-status-stamp is-pass">★ ' + esc(res.rank) + '</span>' +
          '<div class="iuh-calc-score-headline">GPA Thang 4: ' + res.gpa4.toFixed(2) + '</div>' +
          '<div class="iuh-calc-metric-row">' +
            '<div class="iuh-calc-metric-box">' +
              '<span class="iuh-calc-metric-k">Tổng tín chỉ</span>' +
              '<span class="iuh-calc-metric-v">' + res.totalCredits + ' TC</span>' +
            '</div>' +
            '<div class="iuh-calc-metric-box">' +
              '<span class="iuh-calc-metric-k">Số học kì</span>' +
              '<span class="iuh-calc-metric-v">' + res.semesterCount + ' kì</span>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';

    const noteHTML =
      '<div class="iuh-calc-alert is-warning">' +
        '<i class="ph-duotone ph-info" aria-hidden="true"></i>' +
        '<div>Xếp loại tốt nghiệp Xuất sắc/Giỏi có thể bị hạ một bậc nếu học lại quá 5% tổng tín chỉ chương trình hoặc bị kỷ luật từ mức cảnh cáo trở lên.</div>' +
      '</div>';

    openResultModal('// TÍCH LŨY TOÀN KHÓA', 'GPA Tích lũy', boardHTML + noteHTML, false);
  }

  /* ---------------------------------------------------------
     SỰ KIỆN & XEM TRƯỚC LIVE TRONG TAB MÔN HỌC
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

  function updateCourseLiveStatus(rootEl) {
    const core = getCore();
    const data = collectCourseInput(rootEl);

    // Xem trước TBtx
    const validTx = [];
    data.txList.forEach(function (v) {
      const r = core.parseScoreInput(v);
      if (r.ok && !r.empty) validTx.push(core.CONFIG.ROUND_COMPONENTS_TO_HALF ? core.roundToHalf(r.value) : r.value);
    });
    const txBadge = rootEl.querySelector('#icLiveTxBadge');
    if (txBadge) {
      if (validTx.length > 0) {
        const avgTx = validTx.reduce(function (a, b) { return a + b; }, 0) / validTx.length;
        txBadge.textContent = 'TBtx: ' + avgTx.toFixed(2) + ' (' + validTx.length + ' cột)';
        txBadge.classList.add('has-val');
      } else {
        txBadge.textContent = 'TBtx: —';
        txBadge.classList.remove('has-val');
      }
    }

    // Xem trước ĐTH
    const validTh = [];
    data.thList.forEach(function (v) {
      const r = core.parseScoreInput(v);
      if (r.ok && !r.empty) validTh.push(core.CONFIG.ROUND_COMPONENTS_TO_HALF ? core.roundToHalf(r.value) : r.value);
    });
    const thBadge = rootEl.querySelector('#icLiveThBadge');
    if (thBadge) {
      if (validTh.length > 0) {
        const avgTh = validTh.reduce(function (a, b) { return a + b; }, 0) / validTh.length;
        thBadge.textContent = 'ĐTH: ' + avgTh.toFixed(2) + ' (' + validTh.length + ' bài)';
        thBadge.classList.add('has-val');
      } else {
        thBadge.textContent = 'ĐTH: —';
        thBadge.classList.remove('has-val');
      }
    }

    // Badge nhận diện loại học phần
    const pill = rootEl.querySelector('#icDetectedPill');
    if (!pill) return;
    const hasTH = data.thList.some(function (v) { return String(v).trim() !== ''; });
    const hasTX = data.txList.some(function (v) { return String(v).trim() !== ''; });
    const hasGK = String(data.gk).trim() !== '';
    const hasCK = String(data.ck).trim() !== '';
    const hasTheory = hasTX || hasGK || hasCK;

    if (hasTH && hasTheory) {
      pill.textContent = hasCK ? 'TÍCH HỢP' : 'TÍCH HỢP · DỰ ĐOÁN CK';
    } else if (hasTH) {
      pill.textContent = 'THỰC HÀNH';
    } else if (hasTheory) {
      pill.textContent = hasCK ? 'LÝ THUYẾT' : 'LÝ THUYẾT · DỰ ĐOÁN CK';
    } else {
      pill.textContent = 'CHỜ NHẬP ĐIỂM';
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
      updateCourseLiveStatus(rootEl);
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
      updateCourseLiveStatus(rootEl);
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
      '<div class="iuh-calc-topbar">' +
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
        '<div class="iuh-calc-topbar-meta">' +
          '<span class="iuh-calc-topbar-dot" aria-hidden="true"></span>' +
          '<span>TLUC25 // IUH CALC</span>' +
        '</div>' +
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
