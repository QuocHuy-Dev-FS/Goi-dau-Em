'use strict';
/* Chạy được khi mất mạng. Có mạng thì LUÔN lấy bản mới nhất; không lấy được mới dùng bản đã lưu trên máy.
   Chỉ đụng tới file của chính trang web này: lời gọi đồng bộ lên GitHub và phông chữ đi thẳng, không lưu.
   Thêm file mới vào dự án thì ghi thêm vào danh sách TEP. */
importScripts('assets/js/core/config.js'); /* lấy số phiên bản: đổi số là lưu lại trọn bộ */

const TIEN_TO = 'so-lich-em-';
const KHO_LUU = TIEN_TO + VERSION.n;
const TEP = [
  './', 'manifest.webmanifest',
  'bao-cao.html', 'cai-dat.html', 'dich-vu.html', 'huong-dan.html', 'index.html', 'khach.html', 'lich.html', 'nhan-vien.html', 've-tiem.html',
  'assets/css/base.css', 'assets/css/components.css', 'assets/css/effects.css', 'assets/css/layout.css', 'assets/css/print.css', 'assets/css/responsive.css', 'assets/css/tokens.css',
  'assets/css/pages/home.css', 'assets/css/pages/lich.css',
  'assets/js/effects.js',
  'assets/js/core/backup.js', 'assets/js/core/boot.js', 'assets/js/core/common.js', 'assets/js/core/config.js', 'assets/js/core/dang-nhap.js', 'assets/js/core/dong-bo.js', 'assets/js/core/engine.js', 'assets/js/core/forms.js', 'assets/js/core/gop.js', 'assets/js/core/icons.js', 'assets/js/core/khoa.js', 'assets/js/core/ma-hoa.js', 'assets/js/core/nav.js', 'assets/js/core/search.js', 'assets/js/core/shell.js', 'assets/js/core/store.js', 'assets/js/core/ui.js', 'assets/js/core/utils.js', 'assets/js/core/xlsx.js',
  'assets/js/pages/bao-cao.js', 'assets/js/pages/cai-dat.js', 'assets/js/pages/dich-vu.js', 'assets/js/pages/home.js', 'assets/js/pages/huong-dan.js', 'assets/js/pages/khach.js', 'assets/js/pages/lich-thang.js', 'assets/js/pages/lich.js', 'assets/js/pages/nhan-vien.js', 'assets/js/pages/ve-tiem.js',
  'assets/img/apple-touch-icon.png', 'assets/img/em-phong.jpg', 'assets/img/icon-192.png', 'assets/img/icon-512.png', 'assets/img/icon.svg'
];

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(KHO_LUU).then(c => c.addAll(TEP.map(t => new Request(t, { cache: 'reload' })))));
});
self.addEventListener('activate', e => {
  /* chỉ xoá bản lưu cũ của Sổ lịch: cùng địa chỉ web có thể còn trang khác */
  e.waitUntil(caches.keys()
    .then(ds => Promise.all(ds.filter(k => k.startsWith(TIEN_TO) && k !== KHO_LUU).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const yc = e.request;
  if (yc.method !== 'GET' || !yc.url.startsWith(self.registration.scope)) return;
  e.respondWith(layMoi(e, yc).then(hoiLai));
});

/* dặn trình duyệt lần sau vẫn hỏi qua đây, không tự dùng lại bản đang giữ trong bộ nhớ (máy chủ web thường cho giữ 10 phút) */
function hoiLai(r) {
  if (!r.ok || r.redirected) return r;
  const h = new Headers(r.headers);
  h.set('Cache-Control', 'no-cache');
  return new Response(r.body, { status: r.status, statusText: r.statusText, headers: h });
}

async function layMoi(e, yc) {
  const kho = await caches.open(KHO_LUU), daLuu = () => kho.match(yc, { ignoreSearch: true });
  try {
    const r = await fetch(yc, { cache: 'no-cache' }); /* hỏi lại máy chủ, không dùng ngay bản trong bộ nhớ đệm của trình duyệt */
    if (r.ok && !r.redirected) e.waitUntil(kho.put(yc, r.clone()));
    return r.status < 500 ? r : await daLuu() || r;
  } catch (er) {
    const cu = await daLuu();
    if (cu) return cu;
    throw er;
  }
}
