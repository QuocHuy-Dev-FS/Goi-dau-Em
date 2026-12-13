'use strict';
/* Trang Điểm hoà vốn */
/* ---------------- Hoà vốn ---------------- */
const HV_FIX = ['rent', 'elec', 'depr', 'misc', 'salMgr', 'salNV', 'salOth', 'salMkt'];
function hvAuto() {
  const m = dvChinh().filter(r => r.gb > 0);
  const price = m.length ? m.reduce((s, r) => s + r.gb, 0) / m.length : 0;
  const w = m.filter(r => dvCost(r) > 0 && !recErrors(r, false).length);
  const fc = w.length ? w.reduce((s, r) => s + dvCost(r) / r.gb * 100, 0) / w.length : 0;
  const dOn = cfg().gio.filter(g => g.on).length;
  return { price: Math.round(price), fcpct: Math.round(fc * 10) / 10, varpct: Math.round(avgHh().pct * 10) / 10, days: Math.round(dOn * 30 / 7), salNV: nvActive().reduce((s, n) => s + (n.luong || 0), 0) };
}
const hvBlank = k => { const v = state.hv[k]; return v === undefined || v === null || v === ''; };
function hvCalc() {
  const a = hvAuto(), g = k => hvBlank(k) ? (a[k] || 0) : state.hv[k];
  const p = g('price'), fc = g('fcpct'), vp = g('varpct'), days = g('days') || 1;
  const fix = HV_FIX.reduce((s, k) => s + (g(k) || 0), 0);
  const cm = p * (1 - fc / 100 - vp / 100), bep = cm > 0 ? fix / cm : Infinity;
  const sal = (g('salMgr') || 0) + (g('salNV') || 0) + (g('salOth') || 0);
  return { a: a, g: g, p: p, fc: fc, vp: vp, days: days, fix: fix, cm: cm, bep: bep, cupDay: isFinite(bep) ? Math.ceil(bep / days) : 0, sal: sal, rev: isFinite(bep) ? bep * p : 0 };
}
function hvCap(days) {
  const act = nvActive().length, beds = cfg().giuong || 0, lanes = Math.min(act, beds);
  const on = cfg().gio.filter(g => g.on), openMin = on.length ? on.reduce((s, g) => s + (g.dong - g.mo), 0) / on.length : 0;
  const m = dvChinh(), slot = (m.length ? m.reduce((s, r) => s + r.ph, 0) / m.length : 60) + (cfg().don || 0);
  const perDay = slot > 0 ? Math.floor(lanes * openMin / slot) : 0;
  return { act: act, beds: beds, lanes: lanes, openMin: openMin, slot: slot, perDay: perDay, perMonth: perDay * days };
}
function hvActualAuto() {
  const to = today(), from = addDays(to, -27);
  const done = lichList().filter(b => b.tt === 'xong' && b.ngay >= from && b.ngay <= to);
  if (!done.length) return 0;
  const dates = {}; done.forEach(b => { dates[b.ngay] = 1; });
  return Math.round(done.length / Object.keys(dates).length * 10) / 10;
}
function renderHV() {
  const c = hvCalc(), a = c.a;
  $('hv-inputs').innerHTML = '<h3>Số liệu của tiệm</h3><p class="help" style="margin:0 0 10px">Ô nào để trống, hệ thống tự lấy số có sẵn (hiện mờ trong ô). Bạn chỉ cần nhập khi muốn dùng số khác.</p><div class="g3">'
    + HV_FIELDS.map(f => '<div class="fld"><label for="hvf-' + f.k + '">' + esc(f.l) + ' <span class="tag ' + (f.n === 'ĐỊNH PHÍ' ? 'b' : 'o') + '" style="font-size:10px">' + f.n + '</span></label><input type="text" inputmode="' + (f.t === 'm' ? 'numeric' : 'decimal') + '" id="hvf-' + f.k + '" placeholder="' + (a[f.k] !== undefined ? (f.t === 'm' ? fmtMoney(a[f.k]) : String(a[f.k]).replace('.', ',')) + ' (tự tính)' : '0') + '">' + (f.h ? '<span class="help">' + esc(f.h) + '</span>' : '') + '</div>').join('') + '</div>'
    + '<div class="row" style="margin-top:10px"><button class="btn sm" type="button" id="hv-clear">Xoá hết, dùng số tự tính</button></div>';
  HV_FIELDS.forEach(f => {
    const el = $('hvf-' + f.k); if (!el) return;
    if (!hvBlank(f.k)) el.value = f.t === 'm' ? fmtMoney(state.hv[f.k]) : String(state.hv[f.k]).replace('.', ',');
    const cb = v => { if (el.value === '') delete state.hv[f.k]; else state.hv[f.k] = v; save(); hvResults(); hvSensSetup(false); };
    (f.t === 'm' ? bindMoney : bindQty)(el, cb);
  });
  $('hv-clear').onclick = () => ask('Xoá các số đã nhập?', '<p>Mọi ô sẽ về trạng thái trống và dùng số tự tính.</p>', 'Xoá', () => { state.hv = {}; save(); renderHV(); }, true);
  $('hv-cap').innerHTML = '<div class="eform"><div class="fld" style="max-width:340px"><label for="hv-actual">Số lượt / ngày hiện tại của tiệm</label><input type="text" inputmode="decimal" id="hv-actual" placeholder="' + (hvActualAuto() ? String(hvActualAuto()).replace('.', ',') + ' (trung bình 4 tuần qua)' : 'VD: 8') + '"><span class="help">Để trống = lấy trung bình lịch đã hoàn thành 28 ngày gần nhất.</span></div></div><div id="hv-cap-res"></div>';
  const ac = $('hv-actual'); if (state.hv.actual > 0) ac.value = String(state.hv.actual).replace('.', ',');
  bindQty(ac, v => { if (ac.value === '') delete state.hv.actual; else state.hv.actual = v; save(); hvResults(); });
  hvResults(); hvSensSetup(true);
}
function hvResults() {
  const c = hvCalc(), cap = hvCap(c.days);
  const fixLines = [['Thuê mặt bằng', 'rent'], ['Điện nước, internet', 'elec'], ['Khấu hao', 'depr'], ['Chi cố định khác', 'misc'], ['Lương quản lý', 'salMgr'], ['Lương nhân viên', 'salNV'], ['Lương khác', 'salOth'], ['Marketing', 'salMkt']].filter(x => c.g(x[1]) > 0);
  $('hv-recap').innerHTML = '<div class="sumbox"><div><span>Giá bán trung bình</span><b>' + d0(c.p) + '</b></div><div><span>% nguyên liệu · % biến phí khác</span><b>' + pctS(c.fc) + ' · ' + pctS(c.vp) + '</b></div><div><span>Lãi gộp mỗi lượt</span><b>' + d0(c.cm) + '</b></div>'
    + fixLines.map(x => '<div><span>' + x[0] + '</span><b>' + d0(c.g(x[1])) + '</b></div>').join('') + '<div class="tot"><span>Định phí mỗi tháng</span><span>' + d0(c.fix) + '</span></div></div>';
  if (!isFinite(c.bep)) {
    $('hv-kpis').innerHTML = '<div class="note err">Chưa tính được hoà vốn: lãi gộp mỗi lượt đang ≤ 0. Hãy kiểm tra giá bán, % nguyên liệu và % biến phí (tổng hai phần trăm phải nhỏ hơn 100%).</div>';
    ['hv-metrics', 'hv-sim', 'hv-chart'].forEach(i => { $(i).innerHTML = ''; }); $('hv-cap-res').innerHTML = ''; return;
  }
  $('hv-kpis').innerHTML = '<div class="kpis">' + kpiHTML('Doanh thu hoà vốn / tháng', d0(c.rev), trM(c.rev), 1) + kpiHTML('Lượt hoà vốn / ngày', String(c.cupDay), 'khoảng ' + Math.ceil(c.bep) + ' lượt / tháng') + kpiHTML('Lãi gộp / lượt', d0(c.cm), 'giá bán − nguyên liệu − biến phí') + kpiHTML('Tỷ lệ lãi gộp', pctS(100 - c.fc - c.vp), 'phần giữ lại sau biến phí') + '</div>';
  const prime = c.fc + c.vp + (c.rev > 0 ? c.sal / c.rev * 100 : 0), gross = 100 - c.fc;
  const mr = (l, v, t, cls, txt) => '<div class="mrow"><div><div class="lbl">' + l + '</div><div class="mini">' + t + '</div></div><div><b style="font-size:18px">' + pctS(v) + '</b></div><div></div><span class="badge ' + cls + '">' + txt + '</span></div>';
  $('hv-metrics').innerHTML = '<div class="card"><h3 style="margin-bottom:8px">Chỉ số sức khoẻ</h3>'
    + mr('Food cost (nguyên liệu / giá bán)', c.fc, 'tốt ≤ 30%, ổn ≤ 35%', c.fc <= 30 ? 'b-good' : c.fc <= 35 ? 'b-warn' : 'b-bad', c.fc <= 30 ? 'Tốt' : c.fc <= 35 ? 'Ổn' : 'Cao')
    + mr('Biên gộp (sau nguyên liệu)', gross, 'tốt ≥ 65%, ổn ≥ 60%', gross >= 65 ? 'b-good' : gross >= 60 ? 'b-warn' : 'b-bad', gross >= 65 ? 'Tốt' : gross >= 60 ? 'Ổn' : 'Thấp')
    + mr('Prime cost (nguyên liệu + hoa hồng + lương)', prime, 'tại mức hoà vốn · tốt ≤ 60%, ổn ≤ 65%', prime <= 60 ? 'b-good' : prime <= 65 ? 'b-warn' : 'b-bad', prime <= 60 ? 'Tốt' : prime <= 65 ? 'Ổn' : 'Cao') + '</div>';
  /* sức chứa + thực tế */
  const act = state.hv.actual > 0 ? state.hv.actual : hvActualAuto();
  let h = '<div class="note">Sức chứa ước tính: <b>' + cap.lanes + '</b> luồng làm song song (ít hơn giữa ' + cap.act + ' nhân viên và ' + cap.beds + ' giường) × ' + Math.round(cap.openMin) + ' phút mở cửa ÷ ' + Math.round(cap.slot) + ' phút mỗi lượt (đã gồm dọn dẹp) ≈ <b>' + cap.perDay + ' lượt / ngày</b>.</div>';
  if (cap.perDay > 0 && c.cupDay > cap.perDay) h += '<div class="alert al-bad">Mức hoà vốn (' + c.cupDay + ' lượt/ngày) cao hơn sức chứa (' + cap.perDay + ' lượt/ngày). Cần thêm giường, thêm nhân viên, tăng giá hoặc giảm định phí.</div>';
  else if (cap.perDay > 0) h += '<div class="alert al-good">Mức hoà vốn dùng khoảng ' + Math.round(c.cupDay / cap.perDay * 100) + '% sức chứa, còn dư địa để tăng trưởng.</div>';
  if (act > 0) {
    const r = act / c.cupDay * 100;
    h += '<div class="alert ' + (r >= 100 ? 'al-good' : r >= 70 ? 'al-warn' : 'al-bad') + '">Thực tế ' + String(act).replace('.', ',') + ' lượt/ngày = <b>' + Math.round(r) + '%</b> mức hoà vốn. ' + (r >= 100 ? 'Đã vượt hoà vốn.' : r >= 70 ? 'Còn thiếu một chút, gần hoà vốn.' : 'Rủi ro cao: cách hoà vốn còn xa.') + '</div><div class="prog"><div class="prog-bar" style="width:' + Math.min(100, Math.round(r)) + '%"></div></div>';
  } else h += '<p class="help">Nhập số lượt/ngày thực tế ở ô phía trên (hoặc hoàn thành vài lịch) để so với mức hoà vốn.</p>';
  $('hv-cap-res').innerHTML = h;
  /* mô phỏng */
  const set = []; [50, 70, 100, 130, 160, 200].forEach(pc => { const n = Math.max(1, Math.round(c.cupDay * pc / 100)); if (set.indexOf(n) < 0) set.push(n); });
  let t = '<div class="tbl-wrap"><table class="d"><thead><tr><th class="num">Lượt / ngày</th><th class="num">Lượt / tháng</th><th class="num">Doanh thu</th><th class="num">Tổng chi phí</th><th class="num">Lãi / lỗ</th>' + (cap.perDay ? '<th class="num">% sức chứa</th>' : '') + '</tr></thead><tbody>';
  set.forEach(n => { const m = n * c.days, rev = m * c.p, cost = c.fix + m * c.p * (c.fc + c.vp) / 100, pr = rev - cost; t += '<tr><td class="num">' + n + '</td><td class="num">' + nf.format(m) + '</td><td class="num">' + d0(rev) + '</td><td class="num">' + d0(cost) + '</td><td class="num"><b style="color:' + (pr >= 0 ? 'var(--green)' : 'var(--red-x)') + '">' + neg(pr) + '</b></td>' + (cap.perDay ? '<td class="num">' + Math.round(n / cap.perDay * 100) + '%</td>' : '') + '</tr>'; });
  $('hv-sim').innerHTML = t + '</tbody></table></div>';
  hvChart(c);
}
function hvChart(c) {
  const W = 640, H = 250, l = 54, r = 14, tp = 14, b = 30, xmax = Math.max(c.bep * 2, 10);
  const costAt = x => c.fix + x * c.p * (c.fc + c.vp) / 100, ymax = Math.max(c.p * xmax, costAt(xmax)) * 1.04 || 1;
  const px = x => l + x / xmax * (W - l - r), py = y => H - b - y / ymax * (H - tp - b);
  let s = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Biểu đồ hoà vốn" style="width:100%;height:auto;background:#fff;border:1px solid var(--line);border-radius:12px">';
  for (let i = 0; i <= 4; i++) { const y = ymax * i / 4; s += '<line x1="' + l + '" x2="' + (W - r) + '" y1="' + py(y) + '" y2="' + py(y) + '" stroke="#EFE7D9"/><text x="' + (l - 6) + '" y="' + (py(y) + 4) + '" font-size="11" text-anchor="end" fill="#8B837C">' + trM(y) + '</text>'; }
  s += '<path d="M' + px(0) + ' ' + py(0) + 'L' + px(xmax) + ' ' + py(c.p * xmax) + '" stroke="#12794B" stroke-width="2.5" fill="none"/>'
    + '<path d="M' + px(0) + ' ' + py(costAt(0)) + 'L' + px(xmax) + ' ' + py(costAt(xmax)) + '" stroke="#C62828" stroke-width="2.5" fill="none"/>'
    + '<line x1="' + px(c.bep) + '" x2="' + px(c.bep) + '" y1="' + tp + '" y2="' + (H - b) + '" stroke="#B36B00" stroke-dasharray="5 4" stroke-width="1.5"/>'
    + '<circle cx="' + px(c.bep) + '" cy="' + py(c.bep * c.p) + '" r="5" fill="#B36B00"/>'
    + '<text x="' + px(c.bep) + '" y="' + (H - 10) + '" font-size="11" text-anchor="middle" fill="#B36B00" font-weight="700">' + Math.ceil(c.bep) + ' lượt/tháng</text>'
    + '<text x="' + l + '" y="' + (H - 10) + '" font-size="11" fill="#8B837C">0</text><text x="' + (W - r) + '" y="' + (H - 10) + '" font-size="11" text-anchor="end" fill="#8B837C">' + Math.round(xmax) + ' lượt</text>'
    + '<text x="' + (W - r - 4) + '" y="' + (py(c.p * xmax) + 14) + '" font-size="11.5" text-anchor="end" fill="#12794B" font-weight="700">Doanh thu</text>'
    + '<text x="' + (W - r - 4) + '" y="' + (py(costAt(xmax)) - 6) + '" font-size="11.5" text-anchor="end" fill="#C62828" font-weight="700">Tổng chi phí</text></svg>';
  $('hv-chart').innerHTML = '<div class="card" style="padding:12px">' + s + '<div class="help" style="margin-top:6px">Đường xanh là doanh thu, đường đỏ là tổng chi phí (định phí + biến phí). Hai đường cắt nhau ở điểm hoà vốn.</div></div>';
}
/* độ nhạy */
let SENS = null;
function hvSensSetup(reset) {
  const c = hvCalc(); if (!isFinite(c.bep)) { $('hv-sens').innerHTML = ''; SENS = null; return; }
  const base = Math.max(1, Math.round(c.bep)), keep = !reset && SENS;
  SENS = { c: c, base: base, cups: keep ? SENS.cups : base, price: keep ? SENS.price : c.p, cogs: keep ? SENS.cogs : 0, sal: keep ? SENS.sal : 0 };
  const stepP = 1000, pmin = Math.max(0, Math.round(c.p * 0.5 / stepP) * stepP), pmax = Math.round(c.p * 1.5 / stepP) * stepP + stepP;
  const sl = (id, l, min, max, step, val) => '<div class="fld"><label for="' + id + '">' + l + ': <b id="' + id + '-v"></b></label><input type="range" class="sl" id="' + id + '" min="' + min + '" max="' + max + '" step="' + step + '" value="' + val + '"></div>';
  if (!$('sn-cups') || reset || true) {
    const act = document.activeElement && document.activeElement.classList && document.activeElement.classList.contains('sl');
    if (act && !reset) { hvSensCalc(); return; }
    $('hv-sens').innerHTML = '<div class="g2">' + sl('sn-cups', 'Số lượt / tháng', 0, Math.max(base * 3, 30), 1, SENS.cups) + sl('sn-price', 'Giá bán trung bình (đ)', pmin, pmax, stepP, SENS.price)
      + sl('sn-cogs', 'Chênh nguyên liệu / tháng (đ)', -10000000, 10000000, 100000, SENS.cogs) + sl('sn-sal', 'Chênh lương / tháng (đ)', -10000000, 10000000, 100000, SENS.sal) + '</div><div id="sn-res"></div><div class="row end" style="margin-top:8px"><button class="btn sm" type="button" id="sn-reset">Đặt lại</button></div>';
    ['cups', 'price', 'cogs', 'sal'].forEach(k => $('sn-' + k).addEventListener('input', e => { SENS[k] = +e.target.value; hvSensCalc(); }));
    $('sn-reset').onclick = () => hvSensSetup(true);
  }
  hvSensCalc();
}
function hvSensCalc() {
  if (!SENS || !$('sn-res')) return;
  const c = SENS.c, S = SENS;
  $('sn-cups-v').textContent = nf.format(S.cups); $('sn-price-v').textContent = d0(S.price); $('sn-cogs-v').textContent = (S.cogs >= 0 ? '+' : '−') + d0(Math.abs(S.cogs)); $('sn-sal-v').textContent = (S.sal >= 0 ? '+' : '−') + d0(Math.abs(S.sal));
  const rev = S.cups * S.price, vc = S.cups * S.price * (c.fc + c.vp) / 100, fix = c.fix + S.sal + S.cogs, pr = rev - vc - fix;
  const cm = S.price * (1 - c.fc / 100 - c.vp / 100), bep = cm > 0 ? fix / cm : Infinity;
  const pr0 = c.bep * c.p - (c.bep * c.p * (c.fc + c.vp) / 100) - c.fix, df = pr - pr0;
  $('sn-res').innerHTML = '<div class="kpis" style="margin-top:10px">' + kpiHTML('Doanh thu', d0(rev), '') + kpiHTML('Tổng chi phí', d0(vc + fix), '') + kpiHTML('Lãi / lỗ tháng', neg(pr), df === 0 ? 'bằng mức hoà vốn gốc' : (df > 0 ? '+' : '−') + d0(Math.abs(df)) + ' so với hoà vốn gốc', 1) + kpiHTML('Hoà vốn mới', isFinite(bep) ? Math.ceil(bep / c.days) + ' lượt/ngày' : '—', isFinite(bep) ? 'gốc: ' + c.cupDay + ' lượt/ngày' : 'giá quá thấp') + '</div>';
}
