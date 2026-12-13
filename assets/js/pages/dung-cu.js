'use strict';
/* Trang Dụng cụ · thiết bị */
/* ---------------- Dụng cụ ---------------- */
function renderEquip() {
  let h = '<div class="tbl-wrap"><table class="d"><thead><tr><th>Thiết bị</th><th>Ghi chú</th><th>Nơi mua / liên kết</th><th class="num">Giá tham khảo</th></tr></thead><tbody>';
  let cur = null;
  EQUIP.forEach(r => {
    if (r.c !== cur) { cur = r.c; h += '<tr class="cat-row"><td colspan="4">' + esc(r.c) + '</td></tr>'; }
    const empty = !r.l || /điền vào/i.test(r.l);
    h += '<tr><td><b>' + esc(r.n) + '</b></td><td>' + esc(r.d) + '</td><td>' + (empty ? '<span class="mini">chưa điền</span>' : esc(r.l)) + '</td><td class="num">' + (r.p ? esc(r.p) : '<span class="mini">—</span>') + '</td></tr>';
  });
  $('dc-tb').innerHTML = h + '</tbody></table></div><p class="help" style="margin-top:8px">Danh sách này chỉ để tham khảo. Muốn thêm hay sửa dòng, bạn nhờ người hỗ trợ chỉnh trong dữ liệu gốc của file.</p>';
}
