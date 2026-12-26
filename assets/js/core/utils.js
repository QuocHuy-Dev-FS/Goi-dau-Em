'use strict';
/* Tiện ích: DOM, định dạng, ngày giờ, ô nhập */
/* ================= TIỆN ÍCH GIAO DIỆN ================= */
const $ = id => document.getElementById(id);
const ic = (n, c) => '<svg class="ic' + (c ? ' ' + c : '') + '" aria-hidden="true"><use href="#i-' + n + '"/></svg>';
const COARSE = !!(window.matchMedia && matchMedia('(pointer:coarse)').matches);

/* ================= ĐỊNH DẠNG ================= */
const nf = new Intl.NumberFormat('vi-VN');
const d0 = n => nf.format(Math.round(n || 0)) + 'đ';
const d2 = n => { const v = n || 0; return (v > 0 && v < 10 ? v.toFixed(1).replace('.', ',') : nf.format(Math.round(v))) + 'đ'; };
const qf = n => { const v = n || 0; return Number.isInteger(v) ? nf.format(v) : String(Math.round(v * 100) / 100).replace('.', ','); };
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
/* chỉ nhận link web http/https; thiếu https:// thì thêm vào; còn lại (vd javascript:) trả rỗng */
const linkWeb = u => { const s = String(u || '').trim(); return /^https?:\/\//i.test(s) ? s : /^[\w-]+(\.[\w-]+)+([\/?#]|$)/.test(s) ? 'https://' + s : ''; };
const pctS = n => (n || 0).toFixed(1).replace('.', ',') + '%';
const trM = n => { const v = Math.round((n || 0) / 100000) / 10; return (v % 1 ? String(v).replace('.', ',') : v) + 'tr'; };
const noAcc = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
const parseMoney = s => { const t = String(s).replace(/[^\d]/g, ''); return t ? parseInt(t, 10) : 0; };
const fmtMoney = n => (n || n === 0) ? nf.format(Math.round(n)) : '';
function moneyFmt(el) {
  const cu = el.value;
  const pos = el.selectionStart == null ? cu.length : el.selectionStart;
  const soChuSoTruoc = cu.slice(0, pos).replace(/[^\d]/g, '').length;
  const v = parseMoney(cu);
  const moi = cu.trim() === '' ? '' : fmtMoney(v);
  el.value = moi;
  let i = 0, d = 0;
  while (i < moi.length && d < soChuSoTruoc) { if (moi.charCodeAt(i) >= 48 && moi.charCodeAt(i) <= 57) d++; i++; }
  try { el.setSelectionRange(i, i); } catch (e) { }
  return v;
}
const noSpin = el => {
  el.addEventListener('wheel', e => e.preventDefault(), { passive: false });
  el.addEventListener('keydown', e => { if (e.key === 'ArrowUp' || e.key === 'ArrowDown') e.preventDefault(); });
};
function bindMoney(el, onChange) {
  el.setAttribute('inputmode', 'numeric'); el.setAttribute('autocomplete', 'off');
  el.addEventListener('input', () => onChange(moneyFmt(el))); noSpin(el);
}
const parseQty = s => { const t = String(s).replace(',', '.').replace(/[^\d.]/g, ''); return t ? (parseFloat(t) || 0) : 0; };
function bindQty(el, onChange) {
  el.setAttribute('autocomplete', 'off'); el.setAttribute('inputmode', 'decimal');
  el.addEventListener('input', () => onChange(parseQty(el.value))); noSpin(el);
}
const bindPct = bindQty;
const kpiHTML = (l, v, s, hl) => '<div class="kpi' + (hl ? ' hl' : '') + '"><div class="kl">' + l + '</div><div class="kv">' + v + '</div>' + (s ? '<div class="ks">' + s + '</div>' : '') + '</div>';
const uid = p => p + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36);
const clone = o => JSON.parse(JSON.stringify(o));

/* ngày giờ: ngày = 'YYYY-MM-DD', giờ = số phút từ 0h, thứ 0 = Thứ hai */
const pad = n => String(n).padStart(2, '0');
const ymd = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const pd = s => { const p = String(s).split('-'); return new Date(+p[0], +p[1] - 1, +p[2], 12, 0, 0); };
const addDays = (s, n) => { const d = pd(s); d.setDate(d.getDate() + n); return ymd(d); };
const dow = s => (pd(s).getDay() + 6) % 7;
const monday = s => addDays(s, -dow(s));
const hm = m => pad(Math.floor(m / 60) % 24) + ':' + pad(Math.round(m % 60));
const dmy = s => { const p = String(s).replace(/[^\d-]/g, '').split('-'); return p[2] + '/' + p[1] + '/' + p[0]; };
const dmShort = s => { const p = String(s).replace(/[^\d-]/g, '').split('-'); return p[2] + '/' + p[1]; };
const today = () => ymd(new Date());
const nowMin = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
const parseHM = t => { const m = /^(\d{1,2})\s*[:hH]\s*(\d{0,2})$/.exec(String(t || '').trim()); return m ? (+m[1]) * 60 + (+m[2] || 0) : null; };
const ngayDai = s => THF[dow(s)] + ', ' + dmy(s);
const slug = s => noAcc(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');


const flash = el => { if (!el) return; el.scrollIntoView({ block: 'center', behavior: 'smooth' }); const o = el.style.outline; el.style.outline = '2px solid var(--red-x)'; el.style.outlineOffset = '2px'; setTimeout(() => { el.style.outline = o; el.style.outlineOffset = ''; }, 1500); };

/* Biểu tượng cảm ứng cho iPad (vẽ lúc chạy để không cần file ảnh riêng) */
function veIconIpad() {
  try {
    const cv = document.createElement('canvas'); cv.width = cv.height = 180;
    const x = cv.getContext('2d');
    x.fillStyle = '#3E271D'; x.fillRect(0, 0, 180, 180);
    const g = x.createLinearGradient(0, 0, 180, 180); g.addColorStop(0, '#F3DFA6'); g.addColorStop(1, '#D9A24A');
    x.fillStyle = g; x.font = '700 120px Lora, Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('Ê', 90, 98);
    const l = $('touch-icon'); if (l && !l.getAttribute('href')) l.href = cv.toDataURL('image/png');
  } catch (e) { }
}
