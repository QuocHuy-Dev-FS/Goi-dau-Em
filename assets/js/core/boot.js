'use strict';
/* Khởi động chung cho mọi trang (nạp sau cùng). */
(function boot() {
  build();
  capNhatThuongHieu();
  const sv = $('sb-ver'); if (sv) sv.textContent = 'v' + VERSION.n + ' · ' + VERSION.d;
  document.title = (PAGES[PAGE].t.replace(/ & /g, ' và ')) + ' · ' + (cfg().ten || BRAND);
  veIconIpad();
  consumeHandoff();
  renderAll();
  if (typeof renderStore === 'function') renderStore();
  /* hộp chào chỉ hiện sau khi đã qua bước đăng nhập (nếu có) */
  const chao = () => { try { if (!localStorage.getItem(WKEY) && PAGE === 'home') $('welcome').showModal(); } catch (e) { } };
  if (typeof DN === 'object') DN.khiMo(chao); else chao();
  /* chỉ gắn manifest khi chạy trên web: mở file trong máy (file://) trình duyệt không cho tải, console sẽ báo lỗi */
  const web = /^https?:$/.test(location.protocol);
  if (web) document.head.insertAdjacentHTML('beforeend', '<link rel="manifest" href="manifest.webmanifest">');
  /* lưu sẵn trang để mở được khi mất mạng; mở file trong máy (file://) thì vốn không cần */
  if (web && 'serviceWorker' in navigator) navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => { });
  /* làm mới Trang chủ mỗi phút (nhãn “trễ”, giờ chính xác), không đụng khi đang gõ */
  if (PAGE === 'home') setInterval(() => { if (!(document.activeElement && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName))) renderHome(); }, 60000);
  /* khi tab khác đổi dữ liệu, trang này tự nạp lại cho khớp */
  window.addEventListener('storage', e => {
    if (e.key !== LOCAL_KEY || !e.newValue) return;
    if (document.activeElement && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return;
    const b = docBan(LOCAL_KEY); if (!b.d) return; /* đọc bản mới nhất: bản kèm sự kiện có thể đã cũ */
    if (loiTuLuu) save(); /* trang này còn phần chưa lưu được: gộp rồi thử lưu lại, không bỏ */
    else { state = chuanHoa(b.d); if (typeof DB === 'object') DB.daNap(b.raw); }
    build(); renderAll();
  });
})();
