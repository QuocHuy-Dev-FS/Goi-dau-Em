'use strict';
/* Trang Báo cáo P&L */
/* ---------------- P&L ---------------- */
let PL_M = ''; let plT = 0;
const PL_ROWS = [
  { hd: 'DOANH THU' },
  { k: 'gross', l: 'Doanh thu gộp', h: 'Tổng giá niêm yết của các lịch đã hoàn thành trong tháng (tự lấy từ lịch).', auto: 1 },
  { k: 'hoan', l: 'Hoàn tiền', h: 'Tiền trả lại khách. Nhập số tiền nếu có.' },
  { k: 'huy', l: 'Huỷ / bỏ dịch vụ', h: 'Dịch vụ đã làm nhưng không thu được tiền.' },
  { k: 'giam', l: 'Giảm giá, khuyến mãi', h: 'Khung giờ vàng + giảm tay (tự lấy từ lịch).', auto: 1 },
  { k: 'net', l: 'Doanh thu thuần', calc: 1 },
  { hd: 'NGUYÊN LIỆU' },
  { k: 'tdau', l: 'Tồn kho đầu tháng', h: 'Giá trị nguyên liệu còn lại đầu tháng.' },
  { k: 'nhap', l: 'Nhập thêm trong tháng', h: 'Tổng tiền mua nguyên liệu trong tháng.', kind: 'Biến phí' },
  { k: 'tcuoi', l: 'Tồn kho cuối tháng', h: 'Giá trị nguyên liệu còn lại cuối tháng.' },
  { k: 'nvl', l: 'Nguyên liệu sử dụng', calc: 1, h: 'Tồn đầu + nhập − tồn cuối. Nếu bạn chưa nhập 3 dòng trên, hệ thống ước tính theo công thức giá vốn.' },
  { k: 'gp', l: 'LỢI NHUẬN GỘP', calc: 1, sum: 1 },
  { hd: 'CHI PHÍ VẬN HÀNH' },
  { k: 'luong', l: 'Lương cố định nhân viên', h: 'Tự cộng từ trang Nhân viên. Sửa nếu thực trả khác.', auto: 1, kind: 'Định phí' },
  { k: 'hh', l: 'Hoa hồng nhân viên', h: 'Tự cộng từ lịch đã hoàn thành.', auto: 1, kind: 'Biến phí' },
  { k: 'thue', l: 'Thuê mặt bằng', h: 'Tiền thuê tháng này.', kind: 'Định phí' },
  { k: 'dien', l: 'Điện, nước, internet', h: 'Hoá đơn trong tháng.', kind: 'Định phí' },
  { k: 'mkt', l: 'Quảng cáo, marketing', h: 'Chi cho quảng cáo, in ấn…', kind: 'Định phí' },
  { k: 'khauhao', l: 'Khấu hao thiết bị', h: 'Giá trị thiết bị chia đều theo tháng.', kind: 'Định phí' },
  { k: 'khac', l: 'Chi phí khác', h: 'Sửa chữa, vật tư nhỏ, phí ngân hàng…', kind: 'Biến phí' },
  { x: 1 },
  { k: 'opex', l: 'Tổng chi phí vận hành', calc: 1, sum: 1 },
  { k: 'ln', l: 'LỢI NHUẬN SAU BÁN HÀNG', calc: 1, sum: 1 }
];
function plCalc(m) {
  const o = state.pl[m] || {}, bs = lichList().filter(b => b.tt === 'xong' && b.thu && String(b.ngay).slice(0, 7) === m);
  const auto = { gross: 0, giam: 0, luong: nvActive().reduce((s, n) => s + (n.luong || 0), 0), hh: 0 };
  let est = 0, tip = 0;
  bs.forEach(b => { const g = bkGia(b); auto.gross += (g.goc || 0) + (g.phuNam || 0); auto.giam += (g.kgv || 0) + (g.giam || 0); auto.hh += b.thu.hoaHong || 0; est += b.thu.giaVon !== undefined ? b.thu.giaVon : giaVonBk(b); tip += b.thu.tip || 0; });
  const v = k => (o[k] === undefined || o[k] === '' || o[k] === null) ? (auto[k] || 0) : o[k];
  const r = { auto: auto, n: bs.length, tip: tip, est: est };
  ['gross', 'hoan', 'huy', 'giam', 'tdau', 'nhap', 'tcuoi', 'luong', 'hh', 'thue', 'dien', 'mkt', 'khauhao', 'khac'].forEach(k => { r[k] = v(k); });
  r.net = r.gross - r.hoan - r.huy - r.giam;
  r.nvlManual = ['tdau', 'nhap', 'tcuoi'].some(k => o[k] !== undefined && o[k] !== '');
  r.nvl = r.nvlManual ? r.tdau + r.nhap - r.tcuoi : est;
  r.gp = r.net - r.nvl;
  r.extra = (state.plExtra[m] || []).reduce((s, x) => s + (x.v || 0), 0);
  r.opex = r.luong + r.hh + r.thue + r.dien + r.mkt + r.khauhao + r.khac + r.extra;
  r.ln = r.gp - r.opex;
  return r;
}
function renderPL() {
  if (!PL_M) PL_M = today().slice(0, 7);
  $('pl-m').value = PL_M;
  const m = PL_M, o = state.pl[m] || {}, r = plCalc(m), ex = state.plExtra[m] || [];
  const pc = v => r.net > 0 ? pctS(v / r.net * 100) : '—';
  let h = '<div class="note">Tháng ' + m.slice(5) + '/' + m.slice(0, 4) + ': có <b>' + r.n + '</b> lịch hoàn thành' + (r.tip ? ', tip ' + d0(r.tip) + ' (không tính vào doanh thu)' : '') + '. Ô để trống = hệ thống tự tính; chữ mờ là số tự tính.</div>';
  h += '<div class="tbl-wrap"><table class="d"><thead><tr><th>Khoản mục</th><th>Nhập gì</th><th class="num" style="min-width:150px">Số tiền</th><th>Loại</th><th class="num">% DT thuần</th></tr></thead><tbody>';
  PL_ROWS.forEach(row => {
    if (row.hd) { h += '<tr class="cat-row"><td colspan="5">' + row.hd + '</td></tr>'; return; }
    if (row.x) {
      ex.forEach((x, i) => { h += '<tr><td><input type="text" data-xn="' + i + '" value="' + esc(x.n) + '" placeholder="Tên khoản chi" aria-label="Tên khoản chi"></td><td class="mini">Khoản bạn tự thêm.</td><td class="num"><input type="text" inputmode="numeric" data-xv="' + i + '" value="' + fmtMoney(x.v) + '" style="text-align:right"></td><td><button class="btn sm no-print" type="button" data-xd="' + i + '" aria-label="Xoá khoản">' + ic('close', 'sm') + '</button></td><td class="num" data-xp="' + i + '"></td></tr>'; });
      h += '<tr class="no-print"><td colspan="5"><button class="btn sm" type="button" id="pl-addx">+ Thêm khoản chi</button></td></tr>'; return;
    }
    if (row.calc) h += '<tr' + (row.sum ? ' class="sum-row"' : '') + '><td>' + row.l + '</td><td class="mini">' + (row.h || '') + '</td><td class="num"><b data-pv="' + row.k + '"></b></td><td></td><td class="num" data-pp="' + row.k + '"></td></tr>';
    else h += '<tr><td>' + row.l + '</td><td class="mini">' + row.h + '</td><td class="num"><input type="text" inputmode="numeric" data-pk="' + row.k + '" style="text-align:right" placeholder="' + (row.auto ? fmtMoney(r.auto[row.k]) : '0') + '"></td><td>' + (row.kind ? '<span class="tag ' + (row.kind === 'Định phí' ? 'b' : 'o') + '">' + row.kind + '</span>' : '') + '</td><td class="num" data-pp="' + row.k + '"></td></tr>';
  });
  $('pl-body').innerHTML = h + '</tbody></table></div>';
  $('pl-body').querySelectorAll('input[data-pk]').forEach(el => {
    const k = el.dataset.pk; if (o[k] !== undefined && o[k] !== '') el.value = fmtMoney(o[k]);
    bindMoney(el, v => { state.pl[m] = state.pl[m] || {}; if (el.value === '') delete state.pl[m][k]; else state.pl[m][k] = v; save(); schedulePL(); });
  });
  $('pl-body').querySelectorAll('input[data-xv]').forEach(el => bindMoney(el, v => { state.plExtra[m][+el.dataset.xv].v = v; save(); schedulePL(); }));
  $('pl-body').querySelectorAll('input[data-xn]').forEach(el => el.addEventListener('input', () => { state.plExtra[m][+el.dataset.xn].n = el.value; save(); }));
  plFill();
}
function plFill() {
  const m = PL_M, r = plCalc(m);
  const set = (k, v) => { document.querySelectorAll('[data-pv="' + k + '"]').forEach(e => { e.textContent = neg(v); e.style.color = (k === 'ln' || k === 'gp') ? (v >= 0 ? 'var(--green)' : 'var(--red-x)') : ''; }); };
  ['net', 'nvl', 'gp', 'opex', 'ln'].forEach(k => set(k, r[k]));
  document.querySelectorAll('[data-pp]').forEach(e => { const k = e.dataset.pp, v = r[k]; e.textContent = (v === undefined || !(r.net > 0)) ? '' : pctS(v / r.net * 100); });
  const ex = state.plExtra[m] || []; document.querySelectorAll('[data-xp]').forEach(e => { const x = ex[+e.dataset.xp]; e.textContent = x && r.net > 0 ? pctS((x.v || 0) / r.net * 100) : ''; });
}
function schedulePL() { if (plT) return; plT = requestAnimationFrame(() => { plT = 0; plFill(); }); }
$('pl-m').addEventListener('change', e => { if (e.target.value) { PL_M = e.target.value; renderPL(); } });
$('pl-body').addEventListener('click', e => {
  const a = e.target.closest('#pl-addx'), d = e.target.closest('[data-xd]');
  if (a) { (state.plExtra[PL_M] = state.plExtra[PL_M] || []).push({ n: '', v: 0 }); save(); renderPL(); }
  else if (d) { state.plExtra[PL_M].splice(+d.dataset.xd, 1); save(); renderPL(); }
});
$('pl-xls').onclick = () => {
  const m = PL_M || today().slice(0, 7), r = plCalc(m), rows = [['Khoản mục', 'Số tiền', '% DT thuần']];
  const add = (l, v) => rows.push([l, Math.round(v), r.net > 0 ? Math.round(v / r.net * 1000) / 10 : '']);
  PL_ROWS.forEach(x => { if (x.hd) rows.push([x.hd, '', '']); else if (x.k && x.l) add(x.l, r[x.k]); });
  (state.plExtra[m] || []).forEach(x => add(x.n || 'Khoản chi thêm', x.v || 0));
  XLS(xlsName('P&L ' + m), [{ name: 'P&L', rows: rows, widths: [38, 16, 12] }]);
};
