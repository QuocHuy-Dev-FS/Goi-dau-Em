'use strict';
/* Trang Về tiệm */
function renderAbout() {
  const c = cfg(), nhs = nhOrder(vList().filter(r => !r.them));
  let h = '<div class="card"><h2 style="margin-bottom:8px">' + esc(c.ten) + '</h2><p>Gội đầu dưỡng sinh, chăm sóc da và thư giãn. Sổ lịch này giúp tiệm quản lý đặt lịch, nhân viên, khách hàng và báo cáo ngay trên một trang.</p>'
    + '<div class="tbl-wrap"><table class="d"><tbody><tr><td>Điện thoại / Zalo</td><td><a href="tel:' + esc(String(c.sdt).replace(/\s/g, '')) + '">' + esc(c.sdt) + '</a></td></tr>'
    + '<tr><td>Địa chỉ</td><td>' + esc(c.dc) + '</td></tr>' + (c.fb ? '<tr><td>Facebook</td><td>' + (linkWeb(c.fb) ? '<a href="' + esc(linkWeb(c.fb)) + '" target="_blank" rel="noopener">' + esc(c.fb) + '</a>' : esc(c.fb)) + '</td></tr>' : '')
    + '<tr><td>Giờ mở cửa</td><td>' + gioTomTat() + '</td></tr></tbody></table></div></div>';
  h += '<div class="card"><h3 style="margin-bottom:8px">Bảng dịch vụ</h3><div class="tbl-wrap"><table class="d"><thead><tr><th>Dịch vụ</th><th class="num">Thời lượng</th><th class="num">Giá</th></tr></thead><tbody>';
  vList().forEach((r, i, a) => { if (!i || a[i - 1].nh !== r.nh) h += '<tr class="cat-row"><td colspan="3">' + esc(r.nh) + '</td></tr>'; h += '<tr><td>' + esc(r.ten) + (r.mt ? '<div class="mini">' + esc(r.mt) + '</div>' : '') + '</td><td class="num">' + (r.ph ? esc(r.ph) + ' phút' : '—') + '</td><td class="num">' + (r.gb > 0 ? d0(r.gb) : '<span class="mini">chưa có</span>') + '</td></tr>'; });
  h += '</tbody></table></div></div><div class="card"><h3 style="margin-bottom:8px">Bảo mật &amp; quyền sở hữu</h3><p>Dữ liệu lịch, khách và giá được lưu trên thiết bị bạn đang dùng. Khi tiệm bật đồng bộ, một bản đã mã hoá được gửi lên GitHub để các máy của tiệm dùng chung; chỉ người có tài khoản do tiệm cấp mới mở được. Bộ công cụ trong file là tài sản độc quyền của ' + esc(c.ten) + '; vui lòng không sao chép hay chia sẻ khi chưa được đồng ý.</p><p class="mini">Số điện thoại và thông tin khách là dữ liệu cá nhân, hãy chỉ chia sẻ file JSON cho người cần biết.</p></div>';
  $('about-body').innerHTML = h;
}
