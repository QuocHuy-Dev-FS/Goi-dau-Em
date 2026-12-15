'use strict';
/* Tiện ích dùng chung (dịch vụ, nhân viên, báo cáo). Nạp sau store.js ở mọi trang. */
/* chụp / trả lại danh mục dịch vụ để hoàn tác sau khi xoá */
const SNAP_KEYS = ['dv', 'dvDel', 'dvNew'];
const takeSnap = () => { const o = {}; SNAP_KEYS.forEach(k => o[k] = clone(state[k])); return o; };
const putSnap = o => { SNAP_KEYS.forEach(k => { state[k] = clone(o[k]); }); build(); save(); renderAll(); };
const cmpVi = (a, b) => String(a).localeCompare(String(b), 'vi');
const listHtml = a => '<ul style="margin:6px 0 0 18px">' + a.slice(0, 12).map(x => '<li>' + esc(x) + '</li>').join('') + (a.length > 12 ? '<li>… và ' + (a.length - 12) + ' mục khác</li>' : '') + '</ul>';

const setDv = (id, patch) => {
  const r = V[id]; if (!r) return;
  if (r.tm) { const x = state.dvNew.find(z => z.id === id); if (x) Object.assign(x, patch); } else state.dv[id] = Object.assign(state.dv[id] || {}, patch);
  save(); build();
};
const avgHh = () => { const a = nvActive(); return a.length ? { pct: a.reduce((s, n) => s + (n.hh || 0), 0) / a.length, luot: a.reduce((s, n) => s + (n.hhLuot || 0), 0) / a.length } : { pct: 0, luot: 0 }; };
const dvChinh = () => vList().filter(r => !r.them && r.ph > 0);
const neg = n => (n < 0 ? '−' : '') + d0(Math.abs(n));
