'use strict';
/* Trạng thái và lưu trữ (localStorage) */
/* ================= LƯU TRỮ ================= */
const LS = 'em-datlich-v1';
/* Khoá cố định cho cả site (trước đây khoá gắn với đường dẫn trang, nên không dùng được cho nhiều trang). */
const LOCAL_KEY = LS + ':data';
const WKEY = 'em-da-hieu-luu-tru';
const STATE0 = () => ({
  dv: {}, dvNew: [], dvDel: {},
  kho: {}, khoNew: [], khoDel: {}, btp: {}, btpNew: [], btpDel: {},
  hv: {}, pl: {}, plExtra: {}, gvPct: {},
  nv: null, nvFields: [], cfg: null, tuan: {}, nghi: [], khach: {}, lich: {}, the: [],
  bg: {}, savedAt: '', undo: null
});
function chuanHoa(src) {
  const s = Object.assign(STATE0(), src || {});
  ['dvNew', 'khoNew', 'btpNew', 'nvFields', 'nghi', 'the'].forEach(k => { if (!Array.isArray(s[k])) s[k] = []; });
  ['dv', 'dvDel', 'kho', 'khoDel', 'btp', 'btpDel', 'hv', 'pl', 'plExtra', 'gvPct', 'tuan', 'khach', 'lich', 'bg'].forEach(k => {
    if (!s[k] || typeof s[k] !== 'object' || Array.isArray(s[k])) s[k] = {};
  });
  /* cấu hình: bổ sung khoá còn thiếu từ mặc định */
  const c0 = CFG0();
  s.cfg = Object.assign(c0, s.cfg && typeof s.cfg === 'object' ? s.cfg : {});
  s.cfg.kgv = Object.assign(CFG0().kgv, s.cfg.kgv || {});
  if (!Array.isArray(s.cfg.gio) || s.cfg.gio.length !== 7) s.cfg.gio = CFG0().gio;
  if (!Array.isArray(s.cfg.ca) || !s.cfg.ca.length) s.cfg.ca = CFG0().ca;
  if (!Array.isArray(s.cfg.the)) s.cfg.the = CFG0().the;
  if (!Array.isArray(s.cfg.nguon)) s.cfg.nguon = CFG0().nguon;
  if (!Array.isArray(s.cfg.nghiLe)) s.cfg.nghiLe = [];
  if (!Array.isArray(s.nv) || !s.nv.length) s.nv = NV0();
  s.nv.forEach(n => {
    if (!Array.isArray(n.cm) || n.cm.length !== 7) n.cm = ['full', 'full', 'full', 'full', 'full', 'full', 'full'];
    if (!Array.isArray(n.kyKhong)) n.kyKhong = [];
    if (!n.x || typeof n.x !== 'object') n.x = {};
  });
  return s;
}
let state = chuanHoa(null);
let NGUON = 'goc';
/* Nạp dữ liệu: ưu tiên khoá mới; nếu chưa có thì nhặt bản mới nhất từ khoá cũ (bản 1 file) để không mất dữ liệu. */
(function () {
  const doc = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
  const gio = x => x && x.savedAt ? Date.parse(x.savedAt) || 0 : 0;
  let chon = doc(LOCAL_KEY);
  if (chon && chon.data) chon = chon.data;
  if (!chon) {
    try {
      const keys = [];
      for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k === LS || k.indexOf(LS + ':autosave:') === 0) keys.push(k); }
      keys.forEach(k => { let x = doc(k); if (x && x.data) x = x.data; if (x && typeof x === 'object' && gio(x) >= gio(chon)) chon = x; });
    } catch (e) { }
  }
  if (chon && typeof chon === 'object') { state = chuanHoa(chon); NGUON = 'may'; }
})();
let chuaXuat = false, loiTuLuu = false;
function setDirty(on) {
  chuaXuat = !!on;
  const b = $('dirty'); if (!b) return;
  b.style.display = on ? 'inline-flex' : 'none';
  b.textContent = loiTuLuu ? 'chưa lưu được trên máy' : 'đã tự lưu trên máy';
}
function luuTrenMay() {
  state.savedAt = new Date().toISOString();
  try { localStorage.setItem(LOCAL_KEY, JSON.stringify({ data: state })); loiTuLuu = false; }
  catch (e) { loiTuLuu = true; }
}
const save = () => { luuTrenMay(); setDirty(true); if (typeof capNhatTrangThai === 'function') capNhatTrangThai(); };
try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) { }

/* ---- bảng hiệu lực: gốc + sửa + thêm − xoá ---- */
let V = {}, K = {}, B = {}, cache = {};
function build() {
  K = {}; KHO.forEach(r => { if (!state.khoDel[r.id]) K[r.id] = Object.assign({}, r, state.kho[r.id] || {}); });
  state.khoNew.forEach(r => { if (!state.khoDel[r.id]) K[r.id] = Object.assign({ tm: 1 }, r); });
  B = {}; BTP.forEach(r => { if (!state.btpDel[r.id]) B[r.id] = Object.assign({}, r, state.btp[r.id] || {}); });
  state.btpNew.forEach(r => { if (!state.btpDel[r.id]) B[r.id] = Object.assign({ tm: 1 }, r); });
  cache = {};
    V = {}; DV.forEach(r => { if (!state.dvDel[r.id]) V[r.id] = Object.assign({}, r, state.dv[r.id] || {}); });
  state.dvNew.forEach(r => { if (!state.dvDel[r.id]) V[r.id] = Object.assign({ tm: 1 }, r); });
}
const vList = () => Object.keys(V).map(k => V[k]);
const kList = () => Object.keys(K).map(k => K[k]);
const bList = () => Object.keys(B).map(k => B[k]);
const cfg = () => state.cfg;

