'use strict';
/* Trang Dịch vụ & giá (thẻ + form ở core/recipe.js) */
function renderDV() {
  const all = vList(), nhs = nhOrder(all);
  if (RC.dv.nh !== 'all' && nhs.indexOf(RC.dv.nh) < 0) RC.dv.nh = 'all';
  $('dv-h1').textContent = RC.dv.nh === 'all' ? 'Dịch vụ & giá' : RC.dv.nh;
  $('dv-chips').innerHTML = ['all'].concat(nhs).map(n => '<button type="button" class="chip' + (RC.dv.nh === n ? ' on' : '') + '" data-dnh="' + esc(n) + '">' + (n === 'all' ? 'Tất cả (' + all.length + ')' : esc(n) + ' (' + all.filter(r => r.nh === n).length + ')') + '</button>').join('');
  const bad = all.filter(r => recErrors(r, false).length), trong = all.filter(r => !(r.ing || []).length);
  if (!bad.length) RC.dv.err = false;
  $('dv-err').classList.toggle('on', RC.dv.err); $('dv-err').style.display = bad.length ? '' : 'none';
  $('dv-err-note').innerHTML = (bad.length ? '<div class="note err"><b>' + bad.length + ' dịch vụ có công thức lỗi:</b> ' + bad.map(r => esc(r.ten)).join(', ') + '.</div>' : '')
    + (trong.length ? '<div class="note warn">' + trong.length + ' dịch vụ chưa khai báo nguyên liệu nên giá vốn đang là 0đ. Bấm “Sửa” để thêm dòng nguyên liệu (bạn cần điền giá ở Kho trước).</div>' : '');
  let rows = all.filter(r => RC.dv.nh === 'all' || r.nh === RC.dv.nh);
  if (RC.dv.err) rows = rows.filter(r => recErrors(r, false).length);
  $('dv-list').innerHTML = rows.length ? rows.map(r => recCard(r, false)).join('') : '<div class="note" style="grid-column:1/-1">Chưa có dịch vụ nào trong nhóm này.</div>';
  renderRecForm('dv');
}

$('s-dv').addEventListener('click', e => {
  const c = e.target.closest('[data-dnh]'); if (c) { RC.dv.nh = c.dataset.dnh; renderDV(); return; }
  recClick('dv', e);
});
$('dv-add').onclick = () => openRecForm('dv', '');
$('dv-err').onclick = () => { RC.dv.err = !RC.dv.err; renderDV(); };
$('dv-xls').onclick = () => {
  const rows = [['Nhóm', 'Dịch vụ', 'Thời lượng (phút)', 'Cần giường', 'Giá bán', 'Giá vốn', '% giá vốn', 'Nguyên liệu']];
  vList().forEach(r => { const c = dvCost(r); rows.push([r.nh, r.ten, r.ph || '', r.giuong ? 'Có' : '', r.gb || 0, Math.round(c), r.gb > 0 && c > 0 ? Math.round(c / r.gb * 1000) / 10 : '', (r.ing || []).map(l => { const i = lineInfo(l); return i.ten + ' ' + qf(l[2]) + ' ' + (i.dv || ''); }).join('; ')]); });
  XLS(xlsName('Dich vu'), [{ name: 'Dịch vụ', rows: rows, widths: [16, 40, 12, 10, 12, 12, 10, 70] }]);
};

/* Nhận ngữ cảnh từ ô tìm kiếm: hiện mọi nhóm rồi nháy dòng dịch vụ được chọn */
function onHandoff(h) {
  if (h.nhAll) RC.dv.nh = 'all';
  if (h.flash) setTimeout(() => flash($('rec-' + h.flash)), 120);
}
