'use strict';
/* Trạng thái và lưu trữ (localStorage) */
/* ================= LƯU TRỮ ================= */
const LS = 'em-datlich-v1';
/* Khoá cố định cho cả site (trước đây khoá gắn với đường dẫn trang, nên không dùng được cho nhiều trang). */
const LOCAL_KEY = LS + ':data';
const GOC_KEY = LS + ':goc';   /* dữ liệu lúc đồng bộ gần nhất, dùng để gộp (dong-bo.js) */
const HONG_KEY = LS + ':hong:'; /* bản hỏng cất nguyên văn: HONG_KEY + giờ + ':' + nguồn đã lấy lại (goc | cu | trong) */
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
let chuaXuat = false, loiTuLuu = false;

/* ---- đọc có kiểm tra: phân biệt "chưa có dữ liệu" với "có mà hỏng" ---- */
function dungKieu(d) {
  const obj = x => !!x && typeof x === 'object' && !Array.isArray(x);
  return obj(d) && ['lich', 'khach', 'nv', 'cfg', 'dv', 'dvNew'].some(k => k in d)
    && ['lich', 'khach'].every(k => d[k] == null || obj(d[k])) && ['the', 'nv'].every(k => d[k] == null || Array.isArray(d[k]))
    && (d.nv || []).every(obj);
}
/* trả {raw, d, hong}: d = dữ liệu dùng được (chưa có hoặc hỏng thì null) */
function tachBan(raw) {
  if (!raw) return { raw: null, d: null, hong: false };
  let x = null; try { x = JSON.parse(raw); } catch (e) { }
  if (x && x.data) x = x.data;
  return dungKieu(x) ? { raw: raw, d: x, hong: false } : { raw: raw, d: null, hong: true };
}
function docBan(k) {
  let raw = null; try { raw = localStorage.getItem(k); } catch (e) { loiTuLuu = true; } /* trình duyệt chặn lưu */
  return tachBan(raw);
}
/* ghi nhiều khoá như một khối: không đủ chỗ cho tất cả thì trả lại y như cũ */
function ghiKhoi(cap) {
  const cu = [];
  try {
    cap.forEach(c => { cu.unshift([c[0], localStorage.getItem(c[0])]); localStorage.setItem(c[0], c[1]); });
    return true;
  } catch (e) {
    cu.forEach(c => { try { if (c[1] === null) localStorage.removeItem(c[0]); else localStorage.setItem(c[0], c[1]); } catch (er) { } });
    return false;
  }
}
/* bản hỏng chưa cất riêng được vì hết chỗ: còn nằm ở LOCAL_KEY, chưa được phép ghi đè */
let hongCho = null;
function catBanHong() {
  if (!hongCho) return true;
  const k = HONG_KEY + hongCho.luc + ':' + hongCho.tu;
  if (ghiKhoi([[k, hongCho.raw]])) { try { localStorage.removeItem(LOCAL_KEY); } catch (e) { } hongCho = null; return true; }
  /* không đủ chỗ cho hai bản: chuyển hẳn sang khoá mới, không được thì để lại chỗ cũ */
  try { localStorage.removeItem(LOCAL_KEY); localStorage.setItem(k, hongCho.raw); hongCho = null; return true; }
  catch (e) { try { localStorage.setItem(LOCAL_KEY, hongCho.raw); } catch (er) { } return false; }
}
function dsBanHong() {
  let ds = [];
  try { ds = Object.keys(localStorage).filter(k => k.indexOf(HONG_KEY) === 0).map(k => { const p = k.slice(HONG_KEY.length).split(':'); return { k: k, luc: Number(p[0]), tu: p[1] }; }); } catch (e) { }
  return hongCho ? ds.concat(hongCho) : ds;
}

/* Nạp dữ liệu: ưu tiên khoá mới; nếu chưa có thì nhặt bản mới nhất từ khoá cũ (bản 1 file) để không mất dữ liệu.
   Khoá mới hỏng thì cất bản hỏng ra riêng, rồi lấy bản đồng bộ gần nhất, sau đó mới tới khoá cũ. */
(function () {
  const gio = x => x && x.savedAt ? Date.parse(x.savedAt) || 0 : 0;
  const ban = docBan(LOCAL_KEY);
  let chon = ban.d, tu = 'trong';
  if (!chon) { chon = docBan(GOC_KEY).d; if (chon) tu = 'goc'; }
  let coDongBo = false; try { coDongBo = !!localStorage.getItem(LS + ':tep'); } catch (e) { }
  if (!chon && !(coDongBo && (ban.hong || dsBanHong().length))) { /* máy đang đồng bộ mà hỏng thì chờ dữ liệu chung, không lôi bản quá cũ ra */
    try {
      Object.keys(localStorage).filter(k => k === LS || k.indexOf(LS + ':autosave:') === 0)
        .forEach(k => { const x = docBan(k).d; if (x && gio(x) >= gio(chon)) { chon = x; tu = 'cu'; } });
    } catch (e) { }
  }
  if (ban.hong) { hongCho = { raw: ban.raw, luc: Date.now(), tu: tu }; if (!catBanHong()) loiTuLuu = true; }
  if (chon) { state = chuanHoa(chon); NGUON = 'may'; }
})();
function setDirty(on) {
  chuaXuat = !!on;
  const b = $('dirty'); if (!b) return;
  b.style.display = on ? 'inline-flex' : 'none';
  b.textContent = loiTuLuu ? 'chưa lưu được trên máy' : 'đã tự lưu trên máy';
  if (typeof DB === 'object') DB.veNhan();
}
/* them = các khoá phải ghi cùng lúc với dữ liệu */
function ghiXuongMay(them) {
  state.savedAt = new Date().toISOString();
  loiTuLuu = !(catBanHong() && ghiKhoi([[LOCAL_KEY, JSON.stringify({ data: state })]].concat(them || [])));
}
function luuTrenMay() {
  const db = typeof DB === 'object';
  if (db) DB.truocKhiLuu();
  ghiXuongMay(db ? DB.gocCho() : []);
  if (db) DB.sauKhiLuu();
}
const save = () => { luuTrenMay(); setDirty(true); if (typeof capNhatTrangThai === 'function') capNhatTrangThai(); if (typeof veCanhBao === 'function') veCanhBao(true); };
try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) { }

/* ---- bảng dịch vụ hiệu lực: gốc + sửa + thêm − xoá ---- */
let V = {};
function build() {
  V = {}; DV.forEach(r => { if (!state.dvDel[r.id]) V[r.id] = Object.assign({}, r, state.dv[r.id] || {}); });
  state.dvNew.forEach(r => { if (!state.dvDel[r.id]) V[r.id] = Object.assign({ tm: 1 }, r); });
}
const vList = () => Object.keys(V).map(k => V[k]);
const cfg = () => state.cfg;

