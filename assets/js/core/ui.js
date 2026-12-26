'use strict';
/* Thành phần giao diện dùng chung: toast, hộp thoại */
/* Hộp thoại đang mở che mọi thứ bên ngoài, nên khung thông báo phải nằm trong hộp thoại đó.
   Giữ sẵn tham chiếu: nếu hộp thoại bị gỡ khỏi trang thì thông báo sau vẫn gắn lại được. */
const _toasts = $('toasts');
function datToast() {
  if (!_toasts) return;
  const mo = document.querySelectorAll('dialog[open]'), cha = mo.length ? mo[mo.length - 1] : document.body;
  if (_toasts.parentNode !== cha) cha.appendChild(_toasts);
}
document.addEventListener('close', datToast, true);
function toast(msg, type, act) {
  const box = _toasts; if (!box) return;
  datToast();
  type = type || 'info';
  const t = document.createElement('div');
  t.className = 'toast ' + type;
  t.setAttribute('role', type === 'err' ? 'alert' : 'status');
  t.innerHTML = ic(type === 'err' ? 'alert' : type === 'ok' ? 'check' : 'info') + '<span class="tm"></span>'
    + (act ? '<button type="button" class="tb"></button>' : '')
    + '<button type="button" class="tx" aria-label="Đóng thông báo">' + ic('close', 'sm') + '</button>';
  t.querySelector('.tm').textContent = msg;
  let timer;
  const rm = () => { clearTimeout(timer); t.classList.add('out'); setTimeout(() => t.remove(), 230); };
  if (act) { const b = t.querySelector('.tb'); b.textContent = act.label; b.onclick = () => { rm(); act.fn(); }; }
  t.querySelector('.tx').onclick = rm;
  box.appendChild(t);
  while (box.children.length > 4) box.firstChild.remove();
  timer = setTimeout(rm, act ? 9000 : (type === 'err' ? 6000 : 3600));
}
let _dlgOk = null;
function dlg(o) {
  const d = $('dlg');
  $('dlg-t').textContent = o.title || '';
  $('dlg-b').innerHTML = o.body || '';
  const ok = $('dlg-ok'), ca = $('dlg-cancel');
  ok.textContent = o.ok || 'Đồng ý';
  ok.className = 'btn ' + (o.danger ? 'danger' : 'pri');
  ca.style.display = (o.cancel === null) ? 'none' : '';
  ca.textContent = o.cancel || 'Huỷ';
  _dlgOk = o.onOk || null;
  if (!d.open) d.showModal();
  datToast();
  (o.danger ? ca : ok).focus();
}
function ask(title, body, okLabel, onOk, danger) { dlg({ title: title, body: body, ok: okLabel, onOk: onOk, danger: danger }); }
function info(title, body) { dlg({ title: title, body: body, ok: 'Đã hiểu', cancel: null }); }
$('dlg-ok').onclick = () => { const f = _dlgOk; _dlgOk = null; $('dlg').close(); if (f) f(); };
$('dlg-cancel').onclick = () => { _dlgOk = null; $('dlg').close(); };
$('dlg').addEventListener('click', e => { if (e.target === e.currentTarget) { _dlgOk = null; e.currentTarget.close(); } });
$('dlg').addEventListener('close', () => { if (!$('dlg').open) _dlgOk = null; }); /* đang mở lại cho câu hỏi kế tiếp thì giữ */

