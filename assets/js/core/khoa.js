'use strict';
/* Mật khẩu cho trang Nhân viên & ca làm.
   - Mỗi lần mở trang đều hỏi mật khẩu (không nhớ). Chưa có mật khẩu thì chủ đặt ở lần mở đầu tiên.
   - Mật khẩu không lưu nguyên văn: chỉ lưu mã băm (PBKDF2 + muối ngẫu nhiên) trong localStorage của máy này.
   - Đây là khoá ngăn người dùng thường; dữ liệu vẫn nằm trên máy, người rành kỹ thuật vẫn có thể lách qua. */
const KHOA_KEY = 'em-khoa-nv';
const KHOA_SAI = 5, KHOA_CHO = 30; /* sai 5 lần thì chờ 30 giây */
let nvMo = false;

const khoaDoc = () => { try { return JSON.parse(localStorage.getItem(KHOA_KEY) || 'null'); } catch (e) { return null; } };
const khoaGhi = o => { try { localStorage.setItem(KHOA_KEY, JSON.stringify(o)); return true; } catch (e) { return false; } };
const hex = u8 => Array.prototype.map.call(u8, b => ('0' + b.toString(16)).slice(-2)).join('');
async function khoaBam(mk, muoi) {
  if (window.crypto && crypto.subtle) {
    const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(mk), 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(muoi), iterations: 150000 }, k, 256);
    return 'p:' + hex(new Uint8Array(bits));
  }
  /* trình duyệt không có crypto.subtle (mở file trực tiếp): băm dự phòng */
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57; const s = muoi + '|' + mk;
  for (let r = 0; r < 2000; r++) for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677); }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return 'f:' + (h2 >>> 0).toString(16) + (h1 >>> 0).toString(16);
}
const khoaMuoi = () => hex(crypto.getRandomValues(new Uint8Array(16)));
async function khoaDat(mk) { const m = khoaMuoi(); return khoaGhi({ m: m, h: await khoaBam(mk, m), sai: 0, den: 0 }); }
async function khoaDung(mk) { const d = khoaDoc(); return !!d && (await khoaBam(mk, d.m)) === d.h; }

const khoaCho = () => { const d = khoaDoc(); return d && d.den > Date.now() ? Math.ceil((d.den - Date.now()) / 1000) : 0; };
function khoaSai() {
  const d = khoaDoc(); if (!d) return 0;
  d.sai = (d.sai || 0) + 1;
  if (d.sai >= KHOA_SAI) { d.sai = 0; d.den = Date.now() + KHOA_CHO * 1000; }
  khoaGhi(d); return KHOA_SAI - d.sai;
}
function khoaDua() { const d = khoaDoc(); if (d) { d.sai = 0; d.den = 0; khoaGhi(d); } }

/* ---------- Hộp nhập mật khẩu ---------- */
const khoaMat = (id, nhan, ac) => '<div class="fld"><label class="lbl" for="' + id + '">' + nhan + '</label><div class="pw"><input type="password" id="' + id + '" autocomplete="' + (ac || 'current-password') + '" enterkeyhint="done"><button type="button" class="pw-t" data-pw="' + id + '" aria-label="Hiện mật khẩu" title="Hiện / ẩn">' + ic('eye') + '</button></div></div>';
function khoaMatBat(root) {
  root.querySelectorAll('[data-pw]').forEach(b => b.addEventListener('click', () => {
    const i = $(b.dataset.pw); const hien = i.type === 'password'; i.type = hien ? 'text' : 'password';
    b.setAttribute('aria-label', hien ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'); b.classList.toggle('on', hien); i.focus();
  }));
}
function khoaMoHop() {
  const co = !!khoaDoc();
  let d = $('khoa'); if (d) d.remove();
  d = document.createElement('dialog'); d.id = 'khoa'; d.className = 'khoa';
  d.innerHTML = '<form class="kf" novalidate><div class="k-ic">' + ic('lock') + '</div>'
    + '<h2>' + (co ? 'Khu vực của chủ tiệm' : 'Đặt mật khẩu cho trang Nhân viên') + '</h2>'
    + '<p class="help">' + (co ? 'Nhập mật khẩu để xem nhân viên, ca làm, lương và hoa hồng.' : 'Trang này có lương và thông tin nhân viên. Hãy đặt mật khẩu để chỉ bạn mở được. Nhớ kỹ mật khẩu, mỗi lần vào trang đều phải nhập.') + '</p>'
    + (co ? khoaMat('k-mk', 'Mật khẩu') : khoaMat('k-mk', 'Mật khẩu mới (từ 4 ký tự)', 'new-password') + khoaMat('k-mk2', 'Nhập lại mật khẩu', 'new-password'))
    + '<div class="k-err" id="k-err" role="alert" aria-live="polite"></div>'
    + '<div class="k-act"><a class="btn" href="index.html">Về Trang chủ</a><button class="btn pri" type="submit" id="k-ok">' + (co ? 'Mở khoá' : 'Đặt mật khẩu') + '</button></div></form>';
  document.body.appendChild(d);
  d.addEventListener('cancel', e => e.preventDefault()); /* Esc không đóng được */
  khoaMatBat(d);
  const f = d.querySelector('form'), err = $('k-err'), ok = $('k-ok');
  const loi = t => { err.textContent = t || ''; };
  let dem = null;
  const dongHo = () => {
    clearInterval(dem); const s = khoaCho();
    if (!s) { ok.disabled = false; loi(''); return; }
    ok.disabled = true;
    const tick = () => { const n = khoaCho(); if (!n) { clearInterval(dem); ok.disabled = false; loi(''); return; } loi('Nhập sai nhiều lần. Thử lại sau ' + n + ' giây.'); };
    tick(); dem = setInterval(tick, 500);
  };
  f.addEventListener('submit', async e => {
    e.preventDefault(); if (ok.disabled) return;
    const mk = $('k-mk').value;
    if (co) {
      if (!mk) { loi('Bạn chưa nhập mật khẩu.'); $('k-mk').focus(); return; }
      ok.disabled = true;
      const dung = await khoaDung(mk);
      if (dung) { khoaDua(); d.close(); d.remove(); khoaMoTrang(); return; }
      const con = khoaSai(); $('k-mk').value = ''; ok.disabled = false;
      if (khoaCho()) dongHo(); else loi('Mật khẩu chưa đúng. Còn ' + con + ' lần thử.');
      $('k-mk').focus(); d.classList.remove('sai'); void d.offsetWidth; d.classList.add('sai');
    } else {
      if (mk.length < 4) { loi('Mật khẩu cần từ 4 ký tự.'); $('k-mk').focus(); return; }
      if (mk !== $('k-mk2').value) { loi('Hai lần nhập chưa giống nhau.'); $('k-mk2').focus(); return; }
      if (!(await khoaDat(mk))) { loi('Không lưu được mật khẩu trên trình duyệt này. Hãy tắt chế độ ẩn danh rồi thử lại.'); return; }
      d.close(); d.remove(); khoaMoTrang(); toast('Đã đặt mật khẩu cho trang Nhân viên.', 'ok');
    }
  });
  d.showModal(); dongHo(); $('k-mk').focus();
}
function khoaMoTrang() {
  nvMo = true; document.body.classList.remove('nv-khoa');
  renderAll();
  const h = document.querySelector('#s-nv .sec-h');
  if (h && !$('nv-khoa-lai')) {
    const b = document.createElement('button'); b.type = 'button'; b.id = 'nv-khoa-lai'; b.className = 'btn sm no-print';
    b.innerHTML = ic('lock') + ' Khoá lại'; b.onclick = () => location.reload();
    h.appendChild(b);
  }
}
if (PAGE === 'nv') {
  document.body.classList.add('nv-khoa');
  RENDERERS.nv = () => { if (nvMo && typeof renderNV === 'function') renderNV(); };
  /* quay lại bằng nút Back (trang lưu sẵn trong bộ nhớ đệm) cũng phải hỏi lại */
  window.addEventListener('pageshow', e => { if (e.persisted) location.reload(); });
  /* chờ đăng nhập xong mới hỏi; tài khoản nhân viên thì không vào được trang này */
  document.addEventListener('DOMContentLoaded', () => DN.khiMo(() => (DN.laNhanVien() ? DN.chanNhanVien() : khoaMoHop())));
}

/* ---------- Đổi mật khẩu ở trang Cài đặt ---------- */
function khoaTheCai() {
  if (typeof DN === 'object' && DN.laNhanVien()) return '';
  const co = !!khoaDoc();
  return '<div class="card" id="khoa-card" style="margin-bottom:14px"><div class="c-head"><h3>Mật khẩu trang Nhân viên</h3></div>'
    + '<p class="help" style="margin:0 0 8px">' + (co ? 'Đã đặt mật khẩu. Đổi mật khẩu cần nhập mật khẩu hiện tại.' : 'Chưa đặt mật khẩu. Bạn cũng có thể đặt ngay khi mở trang Nhân viên.') + ' Mật khẩu chỉ lưu trên máy này (dạng mã hoá), không có trong file sao lưu.</p>'
    + '<div class="g3">' + (co ? khoaMat('kc-cu', 'Mật khẩu hiện tại') : '') + khoaMat('kc-moi', 'Mật khẩu mới (từ 4 ký tự)', 'new-password') + khoaMat('kc-moi2', 'Nhập lại mật khẩu mới', 'new-password') + '</div>'
    + '<div class="k-err" id="kc-err" role="alert" aria-live="polite"></div>'
    + '<div class="row" style="margin-top:8px"><button class="btn pri" type="button" id="kc-ok">' + (co ? 'Đổi mật khẩu' : 'Đặt mật khẩu') + '</button></div></div>';
}
function khoaBatCai() {
  const c = $('khoa-card'); if (!c) return;
  khoaMatBat(c);
  const loi = t => { $('kc-err').textContent = t || ''; };
  $('kc-ok').onclick = async () => {
    const co = !!khoaDoc(), moi = $('kc-moi').value;
    if (co) {
      if (khoaCho()) { loi('Nhập sai nhiều lần. Thử lại sau ' + khoaCho() + ' giây.'); return; }
      if (!(await khoaDung($('kc-cu').value))) { const con = khoaSai(); loi(khoaCho() ? 'Nhập sai nhiều lần. Thử lại sau ' + khoaCho() + ' giây.' : 'Mật khẩu hiện tại chưa đúng. Còn ' + con + ' lần thử.'); return; }
      khoaDua();
    }
    if (moi.length < 4) { loi('Mật khẩu mới cần từ 4 ký tự.'); return; }
    if (moi !== $('kc-moi2').value) { loi('Hai lần nhập mật khẩu mới chưa giống nhau.'); return; }
    if (!(await khoaDat(moi))) { loi('Không lưu được mật khẩu trên trình duyệt này.'); return; }
    toast(co ? 'Đã đổi mật khẩu.' : 'Đã đặt mật khẩu.', 'ok');
    c.insertAdjacentHTML('afterend', khoaTheCai()); c.remove(); khoaBatCai();
  };
}
