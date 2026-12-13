'use strict';
/* Giá vốn: đơn giá nguyên liệu → bán thành phẩm → dịch vụ. Nạp sau store.js ở mọi trang. */
const khoUnit = id => { const r = K[id]; return (r && r.uq > 0) ? (r.gia || 0) / r.uq : 0; };
function btpUnit(id, seen) {
  const key = 'b:' + id;
  if (cache[key] !== undefined) return cache[key];
  const r = B[id]; if (!r || !(r.yq > 0)) return 0;
  seen = seen || {}; if (seen[id]) return 0; seen[id] = 1;
  const v = batchCost(r, seen) / r.yq;
  cache[key] = v; return v;
}
function lineUnit(l, seen) { return l[0] === 1 ? btpUnit(l[1], seen) : khoUnit(l[1]); }
function lineOK(l) { if (l[0] === 1) { const r = B[l[1]]; return !!(r && r.yq > 0); } return !!K[l[1]]; }
function batchCost(r, seen) { return (r.ing || []).reduce((s, l) => s + lineUnit(l, Object.assign({}, seen)) * (l[2] || 0), 0); }
const dvCost = r => batchCost(r);
/* lỗi của công thức. Dịch vụ chưa khai báo nguyên liệu chỉ là CẢNH BÁO (xem dvWarn), không phải lỗi */
function recErrors(r, isBtp) {
  const e = [];
  (r.ing || []).forEach(l => {
    if (l[0] === 0 && !K[l[1]]) e.push('Nguyên liệu không còn trong Kho');
    else if (l[0] === 1 && !B[l[1]]) e.push('Bán thành phẩm không còn tồn tại');
    else if (l[0] === 1 && !(B[l[1]].yq > 0)) e.push('BTP “' + B[l[1]].ten + '” chưa khai báo mẻ ra được');
    else if (!(l[2] > 0)) e.push('Dòng thiếu định lượng');
  });
  if (isBtp && !(r.ing || []).length) e.push('Chưa có dòng nguyên liệu nào');
  if (isBtp && !(r.yq > 0)) e.push('Chưa khai báo “Mẻ ra được”');
  return [...new Set(e)];
}
function dvWarn(r) {
  const w = [];
  if (!(r.ing || []).length) w.push('Chưa khai báo nguyên liệu — giá vốn đang là 0');
  if (!r.them && !(r.ph > 0)) w.push('Chưa có thời lượng — chưa đặt lịch được riêng dịch vụ này');
  const thieuGia = (r.ing || []).some(l => l[0] === 0 && K[l[1]] && !(K[l[1]].gia > 0));
  if (thieuGia) w.push('Có nguyên liệu chưa có giá (đang tính 0đ)');
  return w;
}
const suggest = (c, p) => Math.ceil(c / ((p || 30) / 100) / 1000) * 1000;
const pctClass = p => p <= 30 ? 'b-good' : p <= 40 ? 'b-warn' : 'b-bad';

/* ---- tiện ích dùng chung của Kho, Công thức, Giá vốn, Hoà vốn, P&L ---- */
const SNAP_KEYS = ['kho', 'khoDel', 'btp', 'btpDel', 'dv', 'dvDel', 'khoNew', 'btpNew', 'dvNew'];
const takeSnap = () => { const o = {}; SNAP_KEYS.forEach(k => o[k] = clone(state[k])); return o; };
const putSnap = o => { SNAP_KEYS.forEach(k => { state[k] = clone(o[k]); }); build(); save(); renderAll(); };
const cmpVi = (a, b) => String(a).localeCompare(String(b), 'vi');
const khoLabel = r => r.ten + (r.hang ? ' · ' + r.hang : '');
const optHtml = (arr, cur) => arr.map(o => '<option value="' + esc(o[0]) + '"' + (String(o[0]) === String(cur) ? ' selected' : '') + '>' + esc(o[1]) + '</option>').join('');
/* giá vốn nguyên liệu của một lượt đặt, chốt lại lúc hoàn thành lịch */
const giaVonBk = b => Math.round((b.dvs || []).reduce((s, id) => s + (V[id] ? dvCost(V[id]) : 0), 0));

/* dùng ở đâu: danh sách công thức đang dùng NVL / BTP */
function usedByKho(id) {
  const o = [];
  bList().forEach(r => { if ((r.ing || []).some(l => l[0] === 0 && l[1] === id)) o.push('BTP: ' + r.ten); });
  vList().forEach(r => { if ((r.ing || []).some(l => l[0] === 0 && l[1] === id)) o.push('Dịch vụ: ' + r.ten); });
  return o;
}
function usedByBtp(id) {
  const o = [];
  bList().forEach(r => { if (r.id !== id && (r.ing || []).some(l => l[0] === 1 && l[1] === id)) o.push('BTP: ' + r.ten); });
  vList().forEach(r => { if ((r.ing || []).some(l => l[0] === 1 && l[1] === id)) o.push('Dịch vụ: ' + r.ten); });
  return o;
}
const listHtml = a => '<ul style="margin:6px 0 0 18px">' + a.slice(0, 12).map(x => '<li>' + esc(x) + '</li>').join('') + (a.length > 12 ? '<li>… và ' + (a.length - 12) + ' mục khác</li>' : '') + '</ul>';

const setDv = (id, patch) => {
  const r = V[id]; if (!r) return;
  if (r.tm) { const x = state.dvNew.find(z => z.id === id); if (x) Object.assign(x, patch); } else state.dv[id] = Object.assign(state.dv[id] || {}, patch);
  save(); build();
};
const avgHh = () => { const a = nvActive(); return a.length ? { pct: a.reduce((s, n) => s + (n.hh || 0), 0) / a.length, luot: a.reduce((s, n) => s + (n.hhLuot || 0), 0) / a.length } : { pct: 0, luot: 0 }; };
const dvChinh = () => vList().filter(r => !r.them && r.ph > 0);
const neg = n => (n < 0 ? '−' : '') + d0(Math.abs(n));
const gvPct = () => state.gvPct.v > 0 ? state.gvPct.v : 30;
