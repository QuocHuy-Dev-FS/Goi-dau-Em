'use strict';
/* Thành phần giao diện dùng chung: toast, hộp thoại */
function toast(msg, type, act) {
  const box = $('toasts'); if (!box) return;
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
  (o.danger ? ca : ok).focus();
}
function ask(title, body, okLabel, onOk, danger) { dlg({ title: title, body: body, ok: okLabel, onOk: onOk, danger: danger }); }
function info(title, body) { dlg({ title: title, body: body, ok: 'Đã hiểu', cancel: null }); }
$('dlg-ok').onclick = () => { const f = _dlgOk; _dlgOk = null; $('dlg').close(); if (f) f(); };
$('dlg-cancel').onclick = () => { _dlgOk = null; $('dlg').close(); };
$('dlg').addEventListener('click', e => { if (e.target === e.currentTarget) { _dlgOk = null; e.currentTarget.close(); } });
$('dlg').addEventListener('close', () => { _dlgOk = null; });

