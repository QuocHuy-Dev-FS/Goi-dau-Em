'use strict';
/* Khung giao diện dùng chung cho mọi trang: sidebar, topbar, thanh dưới (điện thoại), hộp thoại.
   Mỗi trang chỉ cần <body data-page="..."> và một <main class="wrap" id="wrap"> chứa nội dung riêng. */
const PAGE = document.body.dataset.page || 'home';
const PAGES = {
  home: { f: 'index.html', t: 'Hôm nay', ic: 'home' },
  lich: { f: 'lich.html', t: 'Lịch đặt', ic: 'cal' },
  khach: { f: 'khach.html', t: 'Khách hàng & thẻ nạp', s: 'Khách hàng', ic: 'user' },
  bc: { f: 'bao-cao.html', t: 'Báo cáo lượt & hoa hồng', s: 'Báo cáo', ic: 'chart' },
  nv: { f: 'nhan-vien.html', t: 'Nhân viên & ca làm', s: 'Nhân viên', ic: 'users' },
  dv: { f: 'dich-vu.html', t: 'Dịch vụ & giá', s: 'Dịch vụ', ic: 'drop' },
  cfg: { f: 'cai-dat.html', t: 'Cài đặt tiệm', s: 'Cài đặt', ic: 'cog' },
  hd: { f: 'huong-dan.html', t: 'Hướng dẫn', ic: 'book' },
  about: { f: 've-tiem.html', t: 'Về Êm', ic: 'info' }
};
const NAV_GROUPS = [['Tổng quan', ['home']], ['Đặt lịch', ['lich', 'khach', 'bc']], ['Tiệm', ['nv', 'dv', 'cfg']], ['Tra cứu', ['hd', 'about']]];
/* thanh tab dưới: 2 trang – nút "+" đặt lịch ở giữa – 1 trang – "Thêm" (mở bảng các trang còn lại) */
const BNAV_L = [['home', 'Hôm nay', 'home'], ['lich', 'Lịch', 'cal']];
const BNAV_R = [['khach', 'Khách', 'user']];

(function buildShell() {
  const E = (tag, cls, html, id) => { const e = document.createElement(tag); if (cls) e.className = cls; if (id) e.id = id; if (html != null) e.innerHTML = html; return e; };
  const svgI = n => '<svg class="ic" aria-hidden="true"><use href="#i-' + n + '"/></svg>';
  const esc2 = s => s.replace('&', '&amp;');
  const wrap = document.getElementById('wrap');
  if (!wrap) return;

  const sprite = E('div', null, '<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>' + ICON_SPRITE + '</defs></svg>');
  const skip = E('a', 'skip', 'Bỏ qua, tới nội dung'); skip.href = '#wrap';
  const ovl = E('div', 'ovl', '', 'ovl');

  /* sidebar */
  let nav = '';
  NAV_GROUPS.forEach(g => {
    nav += '<div class="sb-h">' + esc2(g[0]) + '</div>';
    g[1].forEach(id => {
      const p = PAGES[id];
      nav += '<a href="' + p.f + '" data-s="' + id + '" title="' + esc2(p.t) + '"' + (id === PAGE ? ' class="on" aria-current="page"' : '') + '>' + svgI(p.ic) + '<span class="tx">' + esc2(p.t) + '</span>'
        + (id === 'lich' ? '<span class="cnt" id="cnt-lich" style="display:none"></span>' : '') + '</a>';
    });
  });
  const sb = E('aside', 'sb',
    '<div class="sb-grab" aria-hidden="true"></div><button class="sb-x" id="sb-x" type="button" aria-label="Đóng menu">' + svgI('close') + '</button>'
    + '<div class="sb-top"><div class="logo-mark" role="img" aria-label="Êm"></div><div class="logo-txt"><b>Tiệm gội đầu Êm</b><span>Gội đầu dưỡng sinh</span></div></div>'
    + '<div class="sb-tag">Thư giãn thân · An yên tâm</div>'
    + '<nav class="sb-scroll" id="nav" aria-label="Menu chính">' + nav + '</nav>'
    + '<button class="sb-col" id="btnCollapse" type="button" aria-controls="sb">' + svgI('panel') + '<span class="tx">Thu gọn menu</span></button>'
    + '<div class="sb-foot"><a class="ph" id="sb-ph" href="tel:0707789720">0707 789 720</a>'
    + '<div class="soc"><a id="sb-fb" href="https://www.facebook.com/profile.php?id=61586239890544" target="_blank" rel="noopener">Facebook</a></div>'
    + '<div id="sb-ver">v1.3</div></div>', 'sb');

  /* khu chính: topbar + thanh hoàn tác + nội dung trang */
  const main = E('div', 'main');
  const pg = PAGES[PAGE];
  const mi = (id, icon, label, aria) => '<button class="mi" id="' + id + '" type="button"' + (aria ? ' aria-label="' + aria + '"' : '') + '>' + svgI(icon) + '<span>' + label + '</span></button>';
  main.appendChild(E('header', 'topbar no-print',
    '<button class="tb ico" id="btnMenu" type="button" aria-label="Mở menu" aria-controls="sb">' + svgI('menu') + '</button>'
    + '<a class="tb-av" href="index.html" aria-label="Êm · về trang Hôm nay"></a>'
    + '<div class="tb-title" aria-hidden="true"><span class="full">' + esc2(pg.t) + '</span><span class="short">' + esc2(pg.s || pg.t) + '</span></div>'
    + '<div class="qbox" role="search"><input id="q" type="search" placeholder="Tìm khách, dịch vụ, nhân viên…" autocomplete="off" aria-label="Tìm kiếm"><div class="qres" id="qres"></div>'
    + '<button class="tb ico" id="btnQClose" type="button" aria-label="Đóng tìm kiếm">' + svgI('close') + '</button></div>'
    + '<span class="grow"></span><span id="dirty" role="status">đã tự lưu</span>'
    + '<button class="tb ico" id="btnSearch" type="button" aria-label="Tìm kiếm">' + svgI('search') + '</button>'
    + '<button class="tb pri" id="btnNew" type="button" aria-label="Đặt lịch mới">' + svgI('plus') + '<span class="lb">Đặt lịch</span></button>'
    + '<div class="more"><button class="tb ico" id="btnMore" type="button" aria-label="In, sao lưu và khôi phục" aria-expanded="false" aria-controls="moreMenu">' + svgI('more') + '</button>'
    + '<div class="more-menu" id="moreMenu">'
    + mi('btnPrint', 'print', 'In / PDF')
    + mi('btnSaveFile', 'save', 'Sao lưu (tải JSON)')
    + mi('btnReset', 'reset', 'Khôi phục gốc', 'Khôi phục danh mục dịch vụ về bản gốc')
    + '</div></div>'));
  main.appendChild(E('div', 'undobar no-print', '', 'undobar'));
  wrap.parentNode.insertBefore(main, wrap);
  main.appendChild(wrap);
  wrap.setAttribute('tabindex', '-1');

  /* thanh dưới cho điện thoại / iPad dọc */
  const tab = b => '<a href="' + PAGES[b[0]].f + '" data-b="' + b[0] + '"' + (b[0] === PAGE ? ' class="on" aria-current="page"' : '') + '>' + svgI(b[2]) + '<span>' + b[1] + '</span>'
    + (b[0] === 'lich' ? '<span class="cnt" id="cnt-b" style="display:none"></span>' : '') + '</a>';
  const inMore = ['nv', 'dv', 'bc', 'cfg', 'hd', 'about'].indexOf(PAGE) >= 0;
  const bn = E('nav', 'no-print', BNAV_L.map(tab).join('')
    + '<button type="button" class="tab-new" id="bnav-new" aria-label="Đặt lịch mới">' + svgI('plus') + '</button>'
    + BNAV_R.map(tab).join('')
    + '<button type="button" data-b="menu" class="' + (inMore ? 'on' : '') + '" aria-label="Mở thêm menu" aria-haspopup="dialog">' + svgI('menu') + '<span>Thêm</span></button>', 'bnav');
  bn.setAttribute('aria-label', 'Điều hướng nhanh');
  const fab = null; /* đã thay bằng nút "+" ở giữa thanh tab */

  const toasts = E('div', null, '', 'toasts'); toasts.setAttribute('aria-live', 'polite');
  const dlg = E('dialog', null, '<div class="dh" id="dlg-t"></div><div class="db" id="dlg-b"></div>'
    + '<div class="df"><button class="btn" type="button" id="dlg-cancel">Huỷ</button><button class="btn pri" type="button" id="dlg-ok">Đồng ý</button></div>', 'dlg');
  const wel = E('dialog', null, '<div class="wel-img" role="img" aria-label="Phòng gội đầu Êm"></div><div class="dh">Chào bạn, đây là sổ lịch của Êm</div><div class="db">'
    + '<p>Mọi thứ bạn nhập (lịch đặt, khách, nhân viên, dịch vụ, giá) <b>tự lưu ngay trên thiết bị này</b>, dùng chung cho tất cả các trang.</p>'
    + '<p>Dữ liệu nằm riêng trên từng máy. Muốn chuyển sang máy khác, bấm nút <b>⋯</b> ở thanh trên rồi chọn <b>Sao lưu</b> (tải file JSON) rồi <b>Nhập JSON</b> ở trang Hôm nay bên máy kia.</p>'
    + '<p><b>Trên iPad:</b> mở trang bằng Safari, bấm nút Chia sẻ → <i>Thêm vào Màn hình chính</i> để dùng như một ứng dụng. Xem chi tiết ở mục Hướng dẫn.</p></div>'
    + '<div class="df"><button class="btn pri" type="button" id="welcome-ok">Đã hiểu, bắt đầu</button></div>', 'welcome');

  const b = document.body;
  [sprite, skip, ovl, sb].forEach(n => b.insertBefore(n, main));
  [bn, fab, toasts, dlg, wel].forEach(n => { if (n) b.appendChild(n); });
  const link = document.getElementById('touch-icon'); if (link && !link.getAttribute('href')) link.removeAttribute('href');
})();
