'use strict';
/* Trang Bảng giá vốn */
/* ---------------- Giá vốn ---------------- */
function gvVals(r) {
  const c = dvCost(r), bad = recErrors(r, false).length > 0, a = avgHh();
  const hh = Math.round((r.gb || 0) * a.pct / 100 + (r.them ? 0 : a.luot));
  const p = r.gb > 0 && c > 0 ? c / r.gb * 100 : null;
  return { c: c, bad: bad, hh: hh, p: p, loi: (r.gb || 0) - c - hh, goiy: c > 0 ? suggest(c, gvPct()) : 0 };
}
function gvTds(r) {
  const v = gvVals(r);
  if (v.bad) return ['<span class="badge b-bad">chưa tính được</span>', '—', '—', '—', '—'];
  return [d0(v.c), v.p == null ? '—' : '<span class="badge ' + pctClass(v.p) + '">' + pctS(v.p) + '</span>', d0(v.hh), '<b style="color:' + (v.loi >= 0 ? 'var(--green)' : 'var(--red-x)') + '">' + neg(v.loi) + '</b>', v.goiy ? d0(v.goiy) : '—'];
}
function renderGV() {
  $('gv-pct').value = String(gvPct()).replace('.', ',');
  const all = vList(), ok = all.filter(r => !recErrors(r, false).length && dvCost(r) > 0 && r.gb > 0);
  const avgP = ok.length ? ok.reduce((s, r) => s + dvCost(r) / r.gb * 100, 0) / ok.length : 0;
  const over = ok.filter(r => dvCost(r) / r.gb * 100 > gvPct()).length;
  const a = avgHh();
  const loiTb = ok.length ? ok.reduce((s, r) => s + gvVals(r).loi, 0) / ok.length : 0;
  $('gv-sum').innerHTML = '<div class="kpis">' + kpiHTML('Dịch vụ có giá vốn', ok.length + '/' + all.length, 'đã khai báo nguyên liệu và giá bán', 0) + kpiHTML('% giá vốn trung bình', ok.length ? pctS(avgP) : '—', 'mục tiêu ≤ ' + pctS(gvPct()), 1) + kpiHTML('Vượt mục tiêu', String(over), 'dịch vụ có % cao hơn mục tiêu') + kpiHTML('Lời trung bình / lượt', ok.length ? d0(loiTb) : '—', 'sau giá vốn và hoa hồng (' + pctS(a.pct) + ')') + '</div>'
    + (ok.length < all.length ? '<div class="note warn">' + (all.length - ok.length) + ' dịch vụ chưa tính được % giá vốn (thiếu nguyên liệu, thiếu giá ở Kho hoặc chưa có giá bán). Vào mục Dịch vụ &amp; giá để bổ sung.</div>' : '');
  let h = '<div class="tbl-wrap"><table class="d"><thead><tr><th>Dịch vụ</th><th class="num">Giá bán (đ)</th><th class="num">Giá vốn</th><th class="num">% giá vốn</th><th class="num">Hoa hồng ~</th><th class="num">Lời / lượt</th><th class="num">Giá gợi ý</th></tr></thead><tbody>';
  let cur = null;
  all.forEach(r => {
    if (r.nh !== cur) { cur = r.nh; h += '<tr class="cat-row"><td colspan="7">' + esc(r.nh) + '</td></tr>'; }
    const t = gvTds(r);
    h += '<tr data-v="' + r.id + '"><td>' + esc(r.ten) + '</td><td class="num"><input type="text" inputmode="numeric" class="gvgb" data-v="' + r.id + '" value="' + (r.gb > 0 ? fmtMoney(r.gb) : '') + '" placeholder="0" style="width:110px;text-align:right" aria-label="Giá bán ' + esc(r.ten) + '"></td>'
      + t.map(x => '<td class="num u">' + x + '</td>').join('') + '</tr>';
  });
  $('gv-tb').innerHTML = h + '</tbody></table></div><p class="help" style="margin-top:8px">Hoa hồng ước tính = giá bán × % hoa hồng trung bình của nhân viên đang làm (+ tiền cố định mỗi lượt, nếu có). Giá gợi ý = giá vốn ÷ % mục tiêu, làm tròn lên nghìn.</p>';
  $('gv-tb').querySelectorAll('input.gvgb').forEach(el => bindMoney(el, v => {
    setDv(el.dataset.v, { gb: v });
    const row = el.closest('tr'), r = V[el.dataset.v]; if (!r) return;
    const t = gvTds(r); row.querySelectorAll('td.u').forEach((td, i) => { td.innerHTML = t[i]; });
  }));
}
$('gv-pct').addEventListener('change', e => { const v = parseQty(e.target.value); state.gvPct.v = v > 0 && v < 100 ? v : 30; save(); renderGV(); });
$('gv-xls').onclick = () => {
  const rows = [['Nhóm', 'Dịch vụ', 'Giá bán', 'Giá vốn', '% giá vốn', 'Hoa hồng ước tính', 'Lời / lượt', 'Giá gợi ý (' + gvPct() + '%)']];
  vList().forEach(r => { const v = gvVals(r); rows.push([r.nh, r.ten, r.gb || 0, v.bad ? 'lỗi' : Math.round(v.c), v.p == null ? '' : Math.round(v.p * 10) / 10, v.bad ? '' : v.hh, v.bad ? '' : Math.round(v.loi), v.goiy || '']); });
  const rows2 = [['Nguyên liệu', 'Nhóm', 'Giá mua', 'Dùng được', 'Đơn vị', 'Đơn giá']];
  kList().forEach(r => rows2.push([khoLabel(r), r.nh, r.gia || 0, r.uq, r.uu || '', Math.round(khoUnit(r.id) * 100) / 100]));
  XLS(xlsName('Gia von'), [{ name: 'Giá vốn dịch vụ', rows: rows, widths: [16, 42, 12, 12, 10, 16, 12, 16] }, { name: 'Đơn giá nguyên liệu', rows: rows2, widths: [34, 20, 12, 12, 10, 12] }]);
};
