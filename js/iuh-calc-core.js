/* =========================================================
   TÍNH ĐIỂM IUH — CẤU HÌNH & HÀM TÍNH TOÁN THUẦN (PURE FUNCTIONS)
   ========================================================= */
(function (root) {
  'use strict';

  /**
   * MỌI HẰNG SỐ QUY CHẾ IUH GOM TẠI ĐÂY ĐỂ DỄ CHỈNH SỬA
   */
  const IUH_CALC_CONFIG = {
    // Trọng số học phần lý thuyết (tổng = 1.0)
    WEIGHTS: {
      TX: 0.2, // Điểm thường xuyên (20%)
      GK: 0.3, // Điểm giữa kì (30%)
      CK: 0.5  // Điểm cuối kì (50%)
    },

    // Số chữ số thập phân làm tròn
    ROUND_DECIMALS: 1,     // Điểm học phần làm tròn đến 0.1
    GPA_ROUND_DECIMALS: 2, // GPA học kì & tích lũy làm tròn đến 0.01

    // Cờ làm tròn từng điểm thành phần theo bước 0.5
    // false = giữ nguyên giá trị nhập; true = <0.25 -> .0, 0.25–<0.75 -> .5, >=0.75 -> +1
    ROUND_COMPONENTS_TO_HALF: false,

    // Giới hạn nhập liệu
    SCORE_MIN: 0,
    SCORE_MAX: 10,
    MAX_TX_SLOTS: 9,
    MAX_TH_SLOTS: 5,

    // Điều kiện đậu & cảnh báo
    PASS_MIN_DTK: 4.0,          // ĐTK >= 4.0
    PASS_MIN_CK: 3.0,           // CK >= 3.0
    PASS_MIN_GK_EXCLUSIVE: 0,   // GK > 0
    PRACTICE_WARN_MIN: 3.0,     // Tích hợp: ĐTH < 3.0 -> cảnh báo không đủ điều kiện thi LT

    // Bảng quy đổi thang 10 -> chữ -> thang 4 -> xếp loại môn (sắp từ cao xuống thấp)
    GRADE_SCALE: [
      { min: 9.0, max: 10.0, letter: 'A+', gpa4: 4.0, rank: 'Xuất sắc' },
      { min: 8.5, max: 8.9,  letter: 'A',  gpa4: 3.8, rank: 'Giỏi' },
      { min: 8.0, max: 8.4,  letter: 'B+', gpa4: 3.5, rank: 'Khá giỏi' },
      { min: 7.0, max: 7.9,  letter: 'B',  gpa4: 3.0, rank: 'Khá' },
      { min: 6.0, max: 6.9,  letter: 'C+', gpa4: 2.5, rank: 'Trung bình khá' },
      { min: 5.5, max: 5.9,  letter: 'C',  gpa4: 2.0, rank: 'Trung bình' },
      { min: 5.0, max: 5.4,  letter: 'D+', gpa4: 1.5, rank: 'Trung bình yếu' },
      { min: 4.0, max: 4.9,  letter: 'D',  gpa4: 1.0, rank: 'Yếu' },
      { min: 0.0, max: 3.9,  letter: 'F',  gpa4: 0.0, rank: 'Kém' }
    ],

    // Các mốc điểm chữ hiển thị trong bảng "Điểm CK cần để đạt"
    TARGET_GRADE_LETTERS: ['C', 'B', 'B+', 'A', 'A+'],

    // Xếp loại tích lũy theo GPA hệ 4 (sắp từ cao xuống thấp)
    CUMULATIVE_RANK_SCALE: [
      { min: 3.60, max: 4.00, rank: 'Xuất sắc' },
      { min: 3.20, max: 3.59, rank: 'Giỏi' },
      { min: 2.50, max: 3.19, rank: 'Khá' },
      { min: 2.00, max: 2.49, rank: 'Trung bình' },
      { min: 1.00, max: 1.99, rank: 'Yếu' },
      { min: 0.00, max: 0.99, rank: 'Kém' }
    ]
  };

  /* ---------------------------------------------------------
     HÀM LÀM TRÒN & CHUYỂN ĐỔI SỐ THUẦN
     --------------------------------------------------------- */
  function roundDecimal(value, decimals) {
    const factor = Math.pow(10, decimals);
    return Math.round((value + 1e-12 * Math.sign(value)) * factor) / factor;
  }

  function ceilDecimal(value, decimals) {
    const factor = Math.pow(10, decimals);
    return Math.ceil(value * factor - 1e-9) / factor;
  }

  /**
   * Làm tròn theo bước 0.5:
   * phần lẻ < 0.25 -> .0; 0.25 đến < 0.75 -> .5; >= 0.75 -> số nguyên kế tiếp
   */
  function roundToHalf(value, cfg) {
    const C = cfg || IUH_CALC_CONFIG;
    const intPart = Math.floor(value + 1e-12);
    const frac = value - intPart;
    if (frac < 0.25 - 1e-12) return intPart;
    if (frac < 0.75 - 1e-12) return intPart + 0.5;
    return Math.min(C.SCORE_MAX, intPart + 1);
  }

  function applyComponentRounding(value, cfg) {
    const C = cfg || IUH_CALC_CONFIG;
    return C.ROUND_COMPONENTS_TO_HALF ? roundToHalf(value, C) : value;
  }

  /**
   * Parse chuỗi điểm (chấp nhận dấu "," hoặc ".").
   * Trả về { ok, empty, value, error }
   */
  function parseScoreInput(raw, cfg) {
    const C = cfg || IUH_CALC_CONFIG;
    if (raw === null || raw === undefined) {
      return { ok: true, empty: true, value: null, error: null };
    }
    const str = String(raw).trim();
    if (str === '') {
      return { ok: true, empty: true, value: null, error: null };
    }
    if (!/^-?\d+([.,]\d+)?$/.test(str)) {
      return { ok: false, empty: false, value: null, error: 'Định dạng số không hợp lệ (chỉ nhập số 0–10).' };
    }
    const num = Number(str.replace(',', '.'));
    if (!Number.isFinite(num)) {
      return { ok: false, empty: false, value: null, error: 'Giá trị điểm không hợp lệ.' };
    }
    if (num < C.SCORE_MIN || num > C.SCORE_MAX) {
      return { ok: false, empty: false, value: null, error: 'Điểm phải nằm trong khoảng ' + C.SCORE_MIN + ' đến ' + C.SCORE_MAX + '.' };
    }
    return { ok: true, empty: false, value: num, error: null };
  }

  /**
   * Parse số tín chỉ (> 0).
   */
  function parseCreditInput(raw) {
    if (raw === null || raw === undefined) {
      return { ok: true, empty: true, value: null, error: null };
    }
    const str = String(raw).trim();
    if (str === '') {
      return { ok: true, empty: true, value: null, error: null };
    }
    if (!/^-?\d+([.,]\d+)?$/.test(str)) {
      return { ok: false, empty: false, value: null, error: 'Số tín chỉ không hợp lệ.' };
    }
    const num = Number(str.replace(',', '.'));
    if (!Number.isFinite(num) || num <= 0) {
      return { ok: false, empty: false, value: null, error: 'Số tín chỉ phải lớn hơn 0.' };
    }
    return { ok: true, empty: false, value: num, error: null };
  }

  function average(nums) {
    if (!nums || nums.length === 0) return null;
    let sum = 0;
    for (let i = 0; i < nums.length; i++) sum += nums[i];
    return sum / nums.length;
  }

  /* ---------------------------------------------------------
     QUY ĐỔI ĐIỂM & XẾP LOẠI
     --------------------------------------------------------- */
  function convertScore10ToGrade(score10, cfg) {
    const C = cfg || IUH_CALC_CONFIG;
    const rounded = roundDecimal(score10, C.ROUND_DECIMALS);
    for (let i = 0; i < C.GRADE_SCALE.length; i++) {
      const band = C.GRADE_SCALE[i];
      if (rounded >= band.min - 1e-12) {
        return {
          letter: band.letter,
          gpa4: band.gpa4,
          rank: band.rank,
          displayRank: band.rank + ' (' + band.letter + ')'
        };
      }
    }
    const last = C.GRADE_SCALE[C.GRADE_SCALE.length - 1];
    return {
      letter: last.letter,
      gpa4: last.gpa4,
      rank: last.rank,
      displayRank: last.rank + ' (' + last.letter + ')'
    };
  }

  /**
   * Quy đổi GPA hệ 10 (2 chữ số thập phân) sang thang 4 theo mốc bảng quy đổi IUH.
   */
  function convertGpa10ToScale4(gpa10, cfg) {
    const C = cfg || IUH_CALC_CONFIG;
    for (let i = 0; i < C.GRADE_SCALE.length; i++) {
      const band = C.GRADE_SCALE[i];
      if (gpa10 >= band.min - 1e-12) {
        return band.gpa4;
      }
    }
    return 0.0;
  }

  function getCumulativeRank(gpa4, cfg) {
    const C = cfg || IUH_CALC_CONFIG;
    const val = roundDecimal(gpa4, C.GPA_ROUND_DECIMALS);
    for (let i = 0; i < C.CUMULATIVE_RANK_SCALE.length; i++) {
      const band = C.CUMULATIVE_RANK_SCALE[i];
      if (val >= band.min - 1e-12) {
        return band.rank;
      }
    }
    return C.CUMULATIVE_RANK_SCALE[C.CUMULATIVE_RANK_SCALE.length - 1].rank;
  }

  /* ---------------------------------------------------------
     NHẬN DIỆN LOẠI HỌC PHẦN & TÍNH ĐIỂM MÔN HỌC
     --------------------------------------------------------- */
  function detectCourseType(parsed) {
    const hasTH = parsed.thScores.length > 0;
    const hasTheory = parsed.txScores.length > 0 || parsed.gk !== null || parsed.ck !== null;
    if (hasTH && hasTheory) return 'integrated';
    if (hasTH) return 'practice';
    if (hasTheory) return 'theory';
    return 'none';
  }

  /**
   * Tính điểm cuối kì tối thiểu để đạt mục tiêu ĐTK = targetDtk
   */
  function calcRequiredFinalScore(params, targetDtk, cfg) {
    const C = cfg || IUH_CALC_CONFIG;
    let rawCK;
    if (params.courseType === 'integrated') {
      const requiredDLT = (targetDtk * (params.tcLT + params.tcTH) - params.dth * params.tcTH) / params.tcLT;
      rawCK = (requiredDLT - C.WEIGHTS.TX * params.tbtx - C.WEIGHTS.GK * params.gk) / C.WEIGHTS.CK;
    } else {
      rawCK = (targetDtk - C.WEIGHTS.TX * params.tbtx - C.WEIGHTS.GK * params.gk) / C.WEIGHTS.CK;
    }
    const minNeeded = Math.max(C.PASS_MIN_CK, rawCK);
    const ceiled = ceilDecimal(minNeeded, C.ROUND_DECIMALS);
    return {
      raw: rawCK,
      requiredCK: ceiled,
      impossible: ceiled > C.SCORE_MAX + 1e-12
    };
  }

  /**
   * Hàm chính tính điểm 1 học phần.
   * input = {
   *   tcLT: string|number|null,
   *   tcTH: string|number|null,
   *   gk: string|number|null,
   *   ck: string|number|null,
   *   txList: Array<string|number|null>,
   *   thList: Array<string|number|null>
   * }
   */
  function calculateCourse(input, customCfg) {
    const C = customCfg ? Object.assign({}, IUH_CALC_CONFIG, customCfg) : IUH_CALC_CONFIG;
    const data = input || {};
    const fieldErrors = {};
    const warnings = [];

    // 1. Kiểm tra & parse toàn bộ ô nhập
    const tcLTRes = parseCreditInput(data.tcLT);
    if (!tcLTRes.ok) fieldErrors.tcLT = tcLTRes.error;

    const tcTHRes = parseCreditInput(data.tcTH);
    if (!tcTHRes.ok) fieldErrors.tcTH = tcTHRes.error;

    const gkRes = parseScoreInput(data.gk, C);
    if (!gkRes.ok) fieldErrors.gk = gkRes.error;

    const ckRes = parseScoreInput(data.ck, C);
    if (!ckRes.ok) fieldErrors.ck = ckRes.error;

    const txRaw = Array.isArray(data.txList) ? data.txList : [];
    const txScores = [];
    for (let i = 0; i < txRaw.length; i++) {
      const r = parseScoreInput(txRaw[i], C);
      if (!r.ok) {
        fieldErrors['tx_' + i] = r.error;
      } else if (!r.empty) {
        txScores.push(applyComponentRounding(r.value, C));
      }
    }

    const thRaw = Array.isArray(data.thList) ? data.thList : [];
    const thScores = [];
    for (let j = 0; j < thRaw.length; j++) {
      const r = parseScoreInput(thRaw[j], C);
      if (!r.ok) {
        fieldErrors['th_' + j] = r.error;
      } else if (!r.empty) {
        thScores.push(applyComponentRounding(r.value, C));
      }
    }

    if (Object.keys(fieldErrors).length > 0) {
      return {
        ok: false,
        error: 'Có ô điểm nhập chưa đúng định dạng hoặc vượt khoảng 0–10. Vui lòng kiểm tra các ô viền đỏ.',
        fieldErrors: fieldErrors
      };
    }

    const gkVal = gkRes.empty ? null : applyComponentRounding(gkRes.value, C);
    const ckVal = ckRes.empty ? null : applyComponentRounding(ckRes.value, C);

    const parsed = {
      tcLT: tcLTRes.value,
      tcTH: tcTHRes.value,
      gk: gkVal,
      ck: ckVal,
      txScores: txScores,
      thScores: thScores
    };

    const courseType = detectCourseType(parsed);
    if (courseType === 'none') {
      return {
        ok: false,
        error: 'Vui lòng nhập điểm các thành phần trước khi tính.',
        fieldErrors: {}
      };
    }

    // 2. Xử lý học phần THỰC HÀNH thuần
    if (courseType === 'practice') {
      const rawDTK = average(thScores);
      const dtk = roundDecimal(rawDTK, C.ROUND_DECIMALS);
      const passed = dtk >= C.PASS_MIN_DTK - 1e-12;
      const failReasons = passed
        ? []
        : ['Điểm tổng kết thực hành (' + dtk.toFixed(C.ROUND_DECIMALS) + ') dưới ' + C.PASS_MIN_DTK.toFixed(1)];

      const grade = passed
        ? convertScore10ToGrade(dtk, C)
        : { letter: 'F', gpa4: 0.0, rank: 'Kém', displayRank: 'Kém (F)' };

      return {
        ok: true,
        mode: 'final',
        courseType: 'practice',
        courseTypeLabel: 'Học phần thực hành',
        dtk: dtk,
        rawDTK: rawDTK,
        dth: rawDTK,
        passed: passed,
        failReasons: failReasons,
        warnings: warnings,
        letter: grade.letter,
        gpa4: grade.gpa4,
        rank: grade.rank,
        displayRank: grade.displayRank
      };
    }

    // 3. Kiểm tra điều kiện đủ dữ liệu cho LÝ THUYẾT & TÍCH HỢP
    if (courseType === 'integrated') {
      if (parsed.tcLT === null) fieldErrors.tcLT = 'Học phần tích hợp cần nhập Số TC lý thuyết.';
      if (parsed.tcTH === null) fieldErrors.tcTH = 'Học phần tích hợp cần nhập Số TC thực hành.';
      if (Object.keys(fieldErrors).length > 0) {
        return {
          ok: false,
          error: 'Học phần tích hợp bắt buộc nhập đủ Số TC lý thuyết và Số TC thực hành.',
          fieldErrors: fieldErrors
        };
      }
    }

    if (parsed.txScores.length === 0) {
      fieldErrors.tx_0 = 'Cần nhập ít nhất 1 cột Điểm thường xuyên.';
    }
    if (parsed.gk === null) {
      fieldErrors.gk = 'Cần nhập Điểm giữa kì.';
    }
    if (Object.keys(fieldErrors).length > 0) {
      return {
        ok: false,
        error: 'Vui lòng nhập đầy đủ Điểm giữa kì và ít nhất 1 cột Điểm thường xuyên.',
        fieldErrors: fieldErrors
      };
    }

    const tbtx = average(parsed.txScores);
    const dth = courseType === 'integrated' ? average(parsed.thScores) : null;

    if (courseType === 'integrated' && dth < C.PRACTICE_WARN_MIN - 1e-12) {
      warnings.push('Điểm thực hành dưới ' + C.PRACTICE_WARN_MIN.toFixed(1) + ' sẽ không đủ điều kiện thi phần lý thuyết.');
    }

    // 4. Nếu để trống Điểm cuối kì -> Chế độ tính CK tối thiểu để đậu
    if (parsed.ck === null) {
      const gkFailed = parsed.gk <= C.PASS_MIN_GK_EXCLUSIVE;
      const calcParams = {
        courseType: courseType,
        tbtx: tbtx,
        gk: parsed.gk,
        dth: dth,
        tcLT: parsed.tcLT,
        tcTH: parsed.tcTH
      };

      const passTarget = calcRequiredFinalScore(calcParams, C.PASS_MIN_DTK, C);
      const targets = C.TARGET_GRADE_LETTERS.map(function (letter) {
        const band = C.GRADE_SCALE.find(function (b) { return b.letter === letter; });
        const req = calcRequiredFinalScore(calcParams, band.min, C);
        return {
          letter: band.letter,
          minDtk: band.min,
          gpa4: band.gpa4,
          rank: band.rank,
          requiredCK: req.requiredCK,
          impossible: gkFailed || req.impossible
        };
      });

      return {
        ok: true,
        mode: 'min_ck',
        courseType: courseType,
        courseTypeLabel: courseType === 'integrated' ? 'Học phần tích hợp' : 'Học phần lý thuyết',
        tbtx: tbtx,
        gk: parsed.gk,
        dth: dth,
        gkFailed: gkFailed,
        minCK: passTarget.requiredCK,
        impossible: gkFailed || passTarget.impossible,
        impossibleReason: gkFailed
          ? 'Điểm giữa kì = 0 vi phạm điều kiện đậu (GK > 0), nên không thể qua môn dù cuối kì đạt 10.'
          : 'Dù đạt 10 điểm cuối kì, điểm tổng kết vẫn dưới ' + C.PASS_MIN_DTK.toFixed(1) + '.',
        targets: targets,
        warnings: warnings
      };
    }

    // 5. Tính điểm tổng kết bình thường (không làm tròn trung gian)
    const rawDLT = C.WEIGHTS.TX * tbtx + C.WEIGHTS.GK * parsed.gk + C.WEIGHTS.CK * parsed.ck;
    const rawDTK = courseType === 'integrated'
      ? (rawDLT * parsed.tcLT + dth * parsed.tcTH) / (parsed.tcLT + parsed.tcTH)
      : rawDLT;

    const dtk = roundDecimal(rawDTK, C.ROUND_DECIMALS);

    // Kiểm tra 3 điều kiện đậu
    const failReasons = [];
    if (dtk < C.PASS_MIN_DTK - 1e-12) {
      failReasons.push('Điểm tổng kết (' + dtk.toFixed(C.ROUND_DECIMALS) + ') dưới ' + C.PASS_MIN_DTK.toFixed(1));
    }
    if (parsed.ck < C.PASS_MIN_CK - 1e-12) {
      failReasons.push('Điểm cuối kì (' + parsed.ck.toFixed(1) + ') dưới ' + C.PASS_MIN_CK.toFixed(1));
    }
    if (parsed.gk <= C.PASS_MIN_GK_EXCLUSIVE) {
      failReasons.push('Điểm giữa kì phải lớn hơn ' + C.PASS_MIN_GK_EXCLUSIVE + ' (hiện tại: ' + parsed.gk + ')');
    }

    const passed = failReasons.length === 0;
    const grade = passed
      ? convertScore10ToGrade(dtk, C)
      : { letter: 'F', gpa4: 0.0, rank: 'Kém', displayRank: 'Kém (F)' };

    return {
      ok: true,
      mode: 'final',
      courseType: courseType,
      courseTypeLabel: courseType === 'integrated' ? 'Học phần tích hợp' : 'Học phần lý thuyết',
      tbtx: tbtx,
      gk: parsed.gk,
      ck: parsed.ck,
      dlt: rawDLT,
      dth: dth,
      rawDTK: rawDTK,
      dtk: dtk,
      passed: passed,
      failReasons: failReasons,
      warnings: warnings,
      letter: grade.letter,
      gpa4: grade.gpa4,
      rank: grade.rank,
      displayRank: grade.displayRank
    };
  }

  /* ---------------------------------------------------------
     TÍNH GPA HỌC KÌ
     rows = [{ name, credits, score10 }]
     --------------------------------------------------------- */
  function calculateSemesterGPA(rows, customCfg) {
    const C = customCfg ? Object.assign({}, IUH_CALC_CONFIG, customCfg) : IUH_CALC_CONFIG;
    if (!Array.isArray(rows) || rows.length === 0) {
      return { ok: false, error: 'Vui lòng nhập ít nhất 1 môn học.', rowErrors: {} };
    }

    const rowErrors = {};
    const parsedRows = [];

    for (let i = 0; i < rows.length; i++) {
      const r = rows[i] || {};
      const name = String(r.name || '').trim();
      const credStr = String(r.credits === null || r.credits === undefined ? '' : r.credits).trim();
      const scoreStr = String(r.score10 === null || r.score10 === undefined ? '' : r.score10).trim();

      // Bỏ qua dòng trống hoàn toàn
      if (name === '' && credStr === '' && scoreStr === '') continue;

      const cRes = parseCreditInput(credStr);
      const sRes = parseScoreInput(scoreStr, C);
      const errObj = {};

      if (cRes.empty) errObj.credits = 'Nhập số tín chỉ.';
      else if (!cRes.ok) errObj.credits = cRes.error;

      if (sRes.empty) errObj.score10 = 'Nhập điểm tổng kết.';
      else if (!sRes.ok) errObj.score10 = sRes.error;

      if (Object.keys(errObj).length > 0) {
        rowErrors[i] = errObj;
      } else {
        const scoreRounded = roundDecimal(sRes.value, C.ROUND_DECIMALS);
        const grade = convertScore10ToGrade(scoreRounded, C);
        parsedRows.push({
          index: i,
          name: name || ('Môn ' + (parsedRows.length + 1)),
          credits: cRes.value,
          score10: scoreRounded,
          letter: grade.letter,
          gpa4: grade.gpa4,
          rank: grade.rank,
          passed: grade.letter !== 'F'
        });
      }
    }

    if (Object.keys(rowErrors).length > 0) {
      return {
        ok: false,
        error: 'Một số dòng môn học nhập chưa đầy đủ hoặc sai định dạng.',
        rowErrors: rowErrors
      };
    }

    if (parsedRows.length === 0) {
      return {
        ok: false,
        error: 'Vui lòng nhập ít nhất 1 môn học (Số tín chỉ và Điểm tổng kết).',
        rowErrors: {}
      };
    }

    let totalCredits = 0;
    let sum10 = 0;
    let sum4 = 0;
    let failedCount = 0;

    for (let k = 0; k < parsedRows.length; k++) {
      const item = parsedRows[k];
      totalCredits += item.credits;
      sum10 += item.score10 * item.credits;
      sum4 += item.gpa4 * item.credits;
      if (!item.passed) failedCount++;
    }

    const gpa10 = roundDecimal(sum10 / totalCredits, C.GPA_ROUND_DECIMALS);
    const gpa4 = roundDecimal(sum4 / totalCredits, C.GPA_ROUND_DECIMALS);

    return {
      ok: true,
      gpa10: gpa10,
      gpa4: gpa4,
      totalCredits: roundDecimal(totalCredits, 2),
      courseCount: parsedRows.length,
      failedCount: failedCount,
      rank: getCumulativeRank(gpa4, C),
      courses: parsedRows
    };
  }

  /* ---------------------------------------------------------
     TÍNH GPA TÍCH LŨY
     rows = [{ name, gpa10, credits }]
     --------------------------------------------------------- */
  function calculateCumulativeGPA(rows, customCfg) {
    const C = customCfg ? Object.assign({}, IUH_CALC_CONFIG, customCfg) : IUH_CALC_CONFIG;
    if (!Array.isArray(rows) || rows.length === 0) {
      return { ok: false, error: 'Vui lòng nhập ít nhất 1 học kì.', rowErrors: {} };
    }

    const rowErrors = {};
    const parsedRows = [];

    for (let i = 0; i < rows.length; i++) {
      const r = rows[i] || {};
      const name = String(r.name || '').trim();
      const gpaStr = String(r.gpa10 === null || r.gpa10 === undefined ? '' : r.gpa10).trim();
      const credStr = String(r.credits === null || r.credits === undefined ? '' : r.credits).trim();

      if (gpaStr === '' && credStr === '') continue;

      const gRes = parseScoreInput(gpaStr, C);
      const cRes = parseCreditInput(credStr);
      const errObj = {};

      if (gRes.empty) errObj.gpa10 = 'Nhập GPA hệ 10.';
      else if (!gRes.ok) errObj.gpa10 = gRes.error;

      if (cRes.empty) errObj.credits = 'Nhập số tín chỉ.';
      else if (!cRes.ok) errObj.credits = cRes.error;

      if (Object.keys(errObj).length > 0) {
        rowErrors[i] = errObj;
      } else {
        parsedRows.push({
          index: i,
          name: name || ('Học kì ' + (parsedRows.length + 1)),
          gpa10: gRes.value,
          credits: cRes.value
        });
      }
    }

    if (Object.keys(rowErrors).length > 0) {
      return {
        ok: false,
        error: 'Một số dòng học kì nhập chưa đầy đủ hoặc sai định dạng.',
        rowErrors: rowErrors
      };
    }

    if (parsedRows.length === 0) {
      return {
        ok: false,
        error: 'Vui lòng nhập GPA hệ 10 và số tín chỉ cho ít nhất 1 học kì.',
        rowErrors: {}
      };
    }

    let totalCredits = 0;
    let weightedSum = 0;
    for (let k = 0; k < parsedRows.length; k++) {
      totalCredits += parsedRows[k].credits;
      weightedSum += parsedRows[k].gpa10 * parsedRows[k].credits;
    }

    const gpa10 = roundDecimal(weightedSum / totalCredits, C.GPA_ROUND_DECIMALS);
    const gpa4 = roundDecimal(convertGpa10ToScale4(gpa10, C), C.GPA_ROUND_DECIMALS);
    const rank = getCumulativeRank(gpa4, C);

    return {
      ok: true,
      gpa10: gpa10,
      gpa4: gpa4,
      totalCredits: roundDecimal(totalCredits, 2),
      semesterCount: parsedRows.length,
      rank: rank,
      semesters: parsedRows
    };
  }

  const api = {
    CONFIG: IUH_CALC_CONFIG,
    roundDecimal: roundDecimal,
    ceilDecimal: ceilDecimal,
    roundToHalf: roundToHalf,
    parseScoreInput: parseScoreInput,
    parseCreditInput: parseCreditInput,
    convertScore10ToGrade: convertScore10ToGrade,
    convertGpa10ToScale4: convertGpa10ToScale4,
    getCumulativeRank: getCumulativeRank,
    calculateCourse: calculateCourse,
    calculateSemesterGPA: calculateSemesterGPA,
    calculateCumulativeGPA: calculateCumulativeGPA
  };

  root.IUHCalcCore = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
