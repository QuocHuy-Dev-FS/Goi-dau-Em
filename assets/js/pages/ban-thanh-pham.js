'use strict';
/* Trang Bán thành phẩm (thẻ + form ở core/recipe.js) */
function renderBtp() {
  const all = bList(), bad = all.filter(r => recErrors(r, true).length);
  if (!bad.length) RC.btp.err = false;
  $('btp-err').classList.toggle('on', RC.btp.err); $('btp-err').style.display = bad.length ? '' : 'none';
  $('btp-err-note').innerHTML = bad.length ? '<div class="note err"><b>' + bad.length + ' công thức đang lỗi:</b> ' + bad.map(r => esc(r.ten)).join(', ') + '. Bấm “Sửa” ở thẻ đỏ để khắc phục.</div>' : '';
  const rows = RC.btp.err ? bad : all;
  $('btp-list').innerHTML = rows.length ? rows.map(r => recCard(r, true)).join('') : '<div class="note" style="grid-column:1/-1">Chưa có bán thành phẩm nào. Bán thành phẩm là thứ pha sẵn dùng cho nhiều dịch vụ (ví dụ nước thảo dược nấu sẵn). Nếu chưa cần, bạn có thể bỏ qua mục này.</div>';
  renderRecForm('btp');
}

$('s-btp').addEventListener('click', e => recClick('btp', e));
$('btp-add').onclick = () => openRecForm('btp', '');
$('btp-err').onclick = () => { RC.btp.err = !RC.btp.err; renderBtp(); };
$('btp-xls').onclick = () => {
  const rows = [['Tên', 'Mẻ ra được', 'Đơn vị', 'Giá vốn cả mẻ', 'Giá 1 đơn vị', 'Nguyên liệu']];
  bList().forEach(r => rows.push([r.ten, r.yq, r.yu, Math.round(batchCost(r)), r.yq > 0 ? Math.round(batchCost(r) / r.yq * 100) / 100 : '', (r.ing || []).map(l => { const i = lineInfo(l); return i.ten + ' ' + qf(l[2]) + ' ' + (i.dv || ''); }).join('; ')]));
  XLS(xlsName('Ban thanh pham'), [{ name: 'Bán thành phẩm', rows: rows, widths: [28, 12, 10, 14, 14, 70] }]);
};

/* Nhận ngữ cảnh từ ô tìm kiếm: nháy thẻ được chọn */
function onHandoff(h) {
  if (h.flash) setTimeout(() => flash($('rec-' + h.flash)), 120);
}
