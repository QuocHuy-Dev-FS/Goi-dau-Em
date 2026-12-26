'use strict';
/* Trang Báo cáo */
/* ================= BÁO CÁO ================= */
/* ---------------- Báo cáo lượt & hoa hồng ---------------- */
const BCS = { mode: 'month', tu: '', den: '' };
function bcRange() {
  const t = today(), p = t.slice(0, 7);
  if (BCS.mode === 'day') return [t, t];
  if (BCS.mode === 'week') return [monday(t), addDays(monday(t), 6)];
  if (BCS.mode === 'month') { const d = pd(t); const e = new Date(d.getFullYear(), d.getMonth() + 1, 0, 12); return [p + '-01', ymd(e)]; }
  if (BCS.mode === 'prev') { const d = pd(t); const s = new Date(d.getFullYear(), d.getMonth() - 1, 1, 12), e = new Date(d.getFullYear(), d.getMonth(), 0, 12); return [ymd(s), ymd(e)]; }
  return [BCS.tu || t, BCS.den || BCS.tu || t];
}
function bcData() {
  const [tu, den] = bcRange();
  const all = lichList().filter(b => b.ngay >= tu && b.ngay <= den), done = all.filter(b => b.tt === 'xong' && b.thu);
  const dvs = {}; done.forEach(b => { const g = giaNiemYet(b); (b.dvs || []).forEach((id, i) => { const s = dvs[id] = dvs[id] || { n: 0, rev: 0 }; s.n++; s.rev += g[i]; }); });
  const nvs = {}; state.nv.forEach(n => { nvs[n.id] = { n: 0, min: 0, rev: 0, hh: 0, tip: 0, shift: 0 }; });
  done.forEach(b => { const s = nvs[b.nv]; if (!s) return; s.n++; s.min += bkPh(b); s.rev += b.thu.gia || 0; s.hh += b.thu.hoaHong || 0; s.tip += b.thu.tip || 0; });
  for (let d = tu; d <= den && d <= addDays(today(), 400); d = addDays(d, 1)) state.nv.forEach(n => { const sh = shiftOf(n, d); if (sh && !nghiCua(n, d) && gioMo(d)) nvs[n.id].shift += sh.den - sh.tu; });
  const src = {}; all.filter(HOLD).forEach(b => { const k = b.nguon || 'Không ghi'; src[k] = (src[k] || 0) + 1; });
  return { tu: tu, den: den, all: all, done: done, dvs: dvs, nvs: nvs, src: src };
}
function renderBC() {
  if (typeof DN === 'object' && DN.laNhanVien()) { $('bc-bar').innerHTML = ''; $('bc-body').innerHTML = ''; DN.chanNhanVien('Tài khoản của bạn là nhân viên nên không xem được trang Báo cáo.'); return; }
  const M = [['day', 'Hôm nay'], ['week', 'Tuần này'], ['month', 'Tháng này'], ['prev', 'Tháng trước'], ['custom', 'Tuỳ chọn']];
  const [tu, den] = bcRange();
  $('bc-bar').innerHTML = '<span class="seg" role="group">' + M.map(x => '<button type="button" data-m="' + x[0] + '" class="' + (BCS.mode === x[0] ? 'on' : '') + '">' + x[1] + '</button>').join('') + '</span>'
    + (BCS.mode === 'custom' ? '<input type="date" class="dt" id="bc-tu" value="' + tu + '" aria-label="Từ ngày"><span>→</span><input type="date" class="dt" id="bc-den" value="' + den + '" aria-label="Đến ngày">' : '<span class="mini">' + dmy(tu) + ' → ' + dmy(den) + '</span>')
    + '<span style="flex:1"></span><button class="btn" type="button" id="bc-xls">' + ic('download') + ' Xuất Excel</button>';
  const D = bcData(), rev = D.done.reduce((s, b) => s + b.thu.gia, 0), hh = D.done.reduce((s, b) => s + (b.thu.hoaHong || 0), 0), tip = D.done.reduce((s, b) => s + (b.thu.tip || 0), 0);
  const huy = D.all.filter(b => b.tt === 'huy').length, vang = D.all.filter(b => b.tt === 'vang').length, tong = D.all.length;
  let h = '<div class="kpis">' + kpiHTML('Lượt hoàn thành', String(D.done.length), tong + ' lịch trong kỳ', 1) + kpiHTML('Doanh thu', d0(rev), D.done.length ? 'TB ' + d0(rev / D.done.length) + ' / lượt' : '') + kpiHTML('Sau hoa hồng', neg(rev - hh), 'doanh thu trừ hoa hồng') + kpiHTML('Huỷ / không đến', huy + ' / ' + vang, tong ? pctS((huy + vang) / tong * 100) + ' số lịch' : '') + '</div>';
  if (!D.done.length) h += '<div class="note">Chưa có lịch nào hoàn thành trong kỳ này. Khi bạn bấm “Hoàn tất & thu tiền” ở chi tiết lịch, số liệu sẽ hiện ở đây.</div>';
  h += '<div class="card"><h3 style="margin-bottom:8px">Hoa hồng &amp; năng suất nhân viên</h3><div class="tbl-wrap"><table class="d"><thead><tr><th>Nhân viên</th><th class="num">Lượt</th><th class="num">Giờ làm</th><th class="num">Lấp đầy ca</th><th class="num">Doanh thu</th><th class="num">Hoa hồng</th><th class="num">Tip</th></tr></thead><tbody>';
  state.nv.forEach(n => { const s = D.nvs[n.id]; if (n.off && !s.n) return; h += '<tr><td><span class="nvdot" style="background:' + nvMau(n) + '"></span> ' + esc(n.ten) + (n.off ? ' <small>nghỉ việc</small>' : '') + '</td><td class="num">' + s.n + '</td><td class="num">' + (Math.round(s.min / 6) / 10).toString().replace('.', ',') + '</td><td class="num">' + (s.shift ? pctS(s.min / s.shift * 100) : '—') + '</td><td class="num">' + d0(s.rev) + '</td><td class="num"><b>' + d0(s.hh) + '</b></td><td class="num">' + d0(s.tip) + '</td></tr>'; });
  h += '<tr class="sum-row"><td>Tổng</td><td class="num">' + D.done.length + '</td><td></td><td></td><td class="num">' + d0(rev) + '</td><td class="num">' + d0(hh) + '</td><td class="num">' + d0(tip) + '</td></tr></tbody></table></div></div>';
  const ids = Object.keys(D.dvs).sort((a, b) => D.dvs[b].n - D.dvs[a].n);
  h += '<div class="card"><h3 style="margin-bottom:8px">Theo dịch vụ</h3>' + (ids.length ? '<div class="tbl-wrap"><table class="d"><thead><tr><th>Dịch vụ</th><th class="num">Lượt</th><th class="num">Doanh thu niêm yết</th></tr></thead><tbody>' + ids.map(id => '<tr><td>' + esc(tenDv(id)) + '</td><td class="num">' + D.dvs[id].n + '</td><td class="num">' + d0(D.dvs[id].rev) + '</td></tr>').join('') + '</tbody></table></div>' : '<p class="help">Chưa có dữ liệu.</p>') + '</div>';
  const sk = Object.keys(D.src).sort((a, b) => D.src[b] - D.src[a]);
  if (sk.length) h += '<div class="card"><h3 style="margin-bottom:8px">Khách đến từ đâu</h3><div class="row">' + sk.map(k => '<span class="chip">' + esc(k) + ': <b>' + D.src[k] + '</b></span>').join('') + '</div></div>';
  $('bc-body').innerHTML = h;
}
$('s-bc').addEventListener('click', e => {
  const m = e.target.closest('[data-m]'); if (m) { BCS.mode = m.dataset.m; if (BCS.mode === 'custom' && !BCS.tu) { BCS.tu = today(); BCS.den = today(); } renderBC(); return; }
  if (e.target.closest('#bc-xls')) {
    const D = bcData(), r1 = [['Nhân viên', 'Lượt', 'Giờ làm', 'Doanh thu', 'Hoa hồng', 'Tip']];
    state.nv.forEach(n => { const s = D.nvs[n.id]; r1.push([n.ten, s.n, Math.round(s.min / 6) / 10, Math.round(s.rev), Math.round(s.hh), Math.round(s.tip)]); });
    const r2 = [['Dịch vụ', 'Lượt', 'Doanh thu niêm yết']]; Object.keys(D.dvs).forEach(id => r2.push([tenDv(id), D.dvs[id].n, Math.round(D.dvs[id].rev)]));
    XLS(xlsName('Bao cao ' + D.tu + ' den ' + D.den), [{ name: 'Nhân viên', rows: r1, widths: [24, 8, 10, 14, 14, 12] }, { name: 'Dịch vụ', rows: r2, widths: [40, 8, 18] }]);
  }
});
$('s-bc').addEventListener('change', e => { if (e.target.id === 'bc-tu') { BCS.tu = e.target.value; if (BCS.den < BCS.tu) BCS.den = BCS.tu; renderBC(); } else if (e.target.id === 'bc-den') { BCS.den = e.target.value; if (BCS.den < BCS.tu) BCS.tu = BCS.den; renderBC(); } });


