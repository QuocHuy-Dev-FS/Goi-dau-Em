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
  /* làm mới Trang chủ mỗi phút (nhãn “trễ”, giờ chính xác), không đụng khi đang gõ */
  if (PAGE === 'home') setInterval(() => { if (!(document.activeElement && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName))) renderHome(); }, 60000);
  /* khi tab khác đổi dữ liệu, trang này tự nạp lại cho khớp */
  window.addEventListener('storage', e => {
    if (e.key !== LOCAL_KEY || !e.newValue) return;
    if (document.activeElement && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return;
    try { state = chuanHoa(JSON.parse(e.newValue).data); if (typeof DB === 'object') DB.daNap(e.newValue); build(); renderAll(); } catch (er) { }
  });
})();
