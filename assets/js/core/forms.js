'use strict';
/* Tiện ích chung cho form cài đặt */
/* ================= TIỆN ÍCH CHUNG CHO CÁC FORM CÀI ĐẶT ================= */
function getPath(o, p) { return p.split('.').reduce((a, k) => a == null ? a : a[k], o); }
function setPath(o, p, v) { const ks = p.split('.'); const last = ks.pop(); const t = ks.reduce((a, k) => a[k], o); t[last] = v; }
/* các ô có data-p="duong.dan" tự ghi vào gốc; data-t: s chữ, n số, m tiền, p %, time giờ, c tick, d ngày */
function bindP(root, gocFn, onSave) {
  root.querySelectorAll('[data-p]').forEach(el => {
    const p = el.dataset.p, t = el.dataset.t || 's';
    const ghi = v => { setPath(gocFn(), p, v); if (onSave) onSave(p, v, false); };
    if (t === 'm') bindMoney(el, ghi);
    else if (t === 'p' || t === 'n') bindQty(el, ghi);
    else el.addEventListener('change', () => {
      let v;
      if (t === 'c') v = el.checked ? 1 : 0;
      else if (t === 'time') { v = parseHM(el.value); if (v == null) return; }
      else if (t === 'i') v = parseInt(el.value, 10) || 0;
      else v = el.value;
      setPath(gocFn(), p, v); if (onSave) onSave(p, v, true);
    });
  });
}
const optList = (arr, cur) => arr.map(x => '<option value="' + esc(x[0]) + '"' + (String(x[0]) === String(cur) ? ' selected' : '') + '>' + esc(x[1]) + '</option>').join('');
const inP = (label, p, val, t, extra) => '<div class="fld"><label class="lbl" for="ip-' + esc(p) + '">' + label + '</label><input id="ip-' + esc(p) + '" data-p="' + esc(p) + '" data-t="' + t + '" value="' + esc(t === 'm' ? fmtMoney(val) : (t === 'p' || t === 'n') ? (val ? String(val).replace('.', ',') : '') : val) + '" ' + (extra || '') + '></div>';
function canhBaoXungDot() {
  const n = quetXungDot().length;
  if (n) toast('Có ' + n + ' lịch đang vướng thay đổi này. Xem danh sách đỏ ở trang Lịch đặt.', 'err', { label: 'Xem lịch', fn: () => go('lich') });
}
function capNhatThuongHieu() {
  const c = cfg();
  const ph = $('sb-ph'); if (ph) { ph.textContent = c.sdt; ph.href = 'tel:' + String(c.sdt).replace(/\s/g, ''); }
  const fb = $('sb-fb'); if (fb) fb.href = linkWeb(c.fb) || '#';
}

function gioTomTat() {
  const g = cfg().gio, on = g.map((x, i) => ({ x: x, i: i })).filter(o => o.x.on);
  if (!on.length) return 'Chưa đặt';
  const k = o => hm(o.x.mo) + '–' + hm(o.x.dong), f = k(on[0]);
  if (on.length === 7 && on.every(o => k(o) === f)) return f + ' mỗi ngày';
  return on.map(o => TH[o.i] + ' ' + k(o)).join(' · ');
}

/* ---------------- Tìm kiếm toàn cục ---------------- */

/* Hàm nhỏ dùng chung giữa nhiều trang */
const ttBadge = tt => '<span class="tag ' + (TT[tt] ? TT[tt].c : '') + '">' + (TT[tt] ? TT[tt].t : esc(tt)) + '</span>';
const tenDv = id => V[id] ? V[id].ten : '(dịch vụ đã xoá)';
const dvNgan = b => (b.dvs || []).map(tenDv).join(' + ');
const nvTen = id => { const n = nvById(id); return n ? n.ten : '—'; };
const nvMau = n => n && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(n.mau) ? n.mau : '#999';
const nhOrder = list => { const a = []; list.forEach(r => { if (a.indexOf(r.nh) < 0) a.push(r.nh); }); return a; };
