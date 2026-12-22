'use strict';
/* Sao lưu JSON, khôi phục gốc, hoàn tác */
const dauTG = () => { const d = new Date(); return d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + '_' + pad(d.getHours()) + pad(d.getMinutes()); };
const gioPhut = t => { const d = new Date(t); return pad(d.getHours()) + ':' + pad(d.getMinutes()); };
const tenGoc = () => 'Em - Dat lich';
const BAK_KEY = LS + '-bak';
let lanXuatCuoi = 0;
function taiVe(blob, ten) {
  const url = URL.createObjectURL(blob), a = document.createElement('a');
  a.href = url; a.download = ten;
  document.body.appendChild(a); a.click();
  setTimeout(() => { document.body.removeChild(a); URL.revokeObjectURL(url); }, 1500);
}
/* "Lưu file" = tải 1 bản sao lưu JSON (dữ liệu nằm ở localStorage của trình duyệt, không còn nhúng trong file HTML). */
function luuFile() { xuatJson(); }
const taiFileDaLuu = luuFile;
/* iPad: "Chia sẻ" mở bảng chia sẻ của hệ thống để lưu vào ứng dụng Tệp (Files), AirDrop, Zalo… */
async function chiaSe() {
  const file = new File([JSON.stringify({ app: 'em-datlich', phienBan: VERSION.n, xuatLuc: new Date().toISOString(), data: state }, null, 1)], tenGoc() + '_' + dauTG() + '.json', { type: 'application/json' });
  try {
    if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: BRAND }); lanXuatCuoi = Date.now(); setDirty(false); if (typeof renderStore === 'function') renderStore(); return; }
  } catch (e) { if (e && e.name === 'AbortError') return; }
  taiVe(file, file.name); toast('Máy này không có bảng chia sẻ, đã tải file về.', 'info');
}
window.addEventListener('beforeunload', e => { if (chuaXuat && loiTuLuu) { e.preventDefault(); e.returnValue = 'Có thay đổi chưa lưu được trên máy.'; } });
function xuatJson() {
  const o = { app: 'em-datlich', phienBan: VERSION.n, xuatLuc: new Date().toISOString(), data: state };
  taiVe(new Blob([JSON.stringify(o, null, 1)], { type: 'application/json;charset=utf-8' }), tenGoc() + '_' + dauTG() + '.json');
  toast('Đã xuất file JSON dữ liệu.', 'ok');
}
function apDungState(moi, nguon) {
  try { localStorage.setItem(BAK_KEY, JSON.stringify(state)); } catch (e) { }
  state = chuanHoa(moi);
  if (nguon) NGUON = nguon;
  save(); build(); if (typeof capNhatThuongHieu === 'function') capNhatThuongHieu(); renderAll(); renderUndo(); if (typeof renderStore === 'function') renderStore();
}
const chiChu = () => { if (typeof DN !== 'object' || !DN.laNhanVien()) return false; toast('Chỉ chủ tiệm mới thay được toàn bộ dữ liệu.', 'err'); return true; };
function nhapJson(file) {
  if (!file || chiChu()) return;
  const rd = new FileReader();
  rd.onerror = () => toast('Không đọc được file này.', 'err');
  rd.onload = () => {
    let o;
    try { o = JSON.parse(String(rd.result || '')); } catch (e) { toast('File không phải JSON hợp lệ.', 'err'); return; }
    const d = o && typeof o === 'object' && o.data && typeof o.data === 'object' ? o.data : o;
    const ok = d && typeof d === 'object' && !Array.isArray(d) && ['lich', 'khach', 'nv', 'cfg', 'dv', 'dvNew'].some(k => k in d);
    if (!ok) { toast('File JSON này không phải dữ liệu của sổ lịch Êm.', 'err'); return; }
    const nLich = d.lich ? Object.keys(d.lich).length : 0, nKh = d.khach ? Object.keys(d.khach).length : 0;
    ask('Nhập dữ liệu từ file JSON?',
      '<p>File có <b>' + nLich + '</b> lịch đặt, <b>' + nKh + '</b> khách' + (o.xuatLuc ? ', xuất lúc ' + esc(new Date(o.xuatLuc).toLocaleString('vi-VN')) : '') + '.</p>'
      + '<p>Dữ liệu đang có sẽ được thay bằng dữ liệu trong file. Bản hiện tại vẫn được giữ lại để bấm “Lấy lại bản trước” ở khung Lưu trữ.</p>'
      + (typeof DB === 'object' && DB.phien() ? '<p><b>Đang đồng bộ: dữ liệu trên TẤT CẢ các máy của tiệm cũng sẽ được thay theo.</b></p>' : ''), 'Nhập dữ liệu', () => {
        apDungState(d, 'may'); toast('Đã nhập dữ liệu từ JSON.', 'ok');
      });
  };
  rd.readAsText(file, 'utf-8');
}
function layLaiBanTruoc() {
  if (chiChu()) return;
  let b = null; try { b = JSON.parse(localStorage.getItem(BAK_KEY) || 'null'); } catch (e) { }
  if (!b) { toast('Chưa có bản trước nào để lấy lại.', 'info'); return; }
  apDungState(b); toast('Đã lấy lại bản dữ liệu trước.', 'ok');
}
function chuoiTrangThai() {
  if (chuaXuat) return loiTuLuu ? { c: 'warn', t: 'Không tự lưu được. Bấm Lưu file để giữ thay đổi.' } : { c: 'ok', t: '✓ Đã tự lưu trên thiết bị này' };
  if (lanXuatCuoi) return { c: 'ok', t: '✓ Đã sao lưu file lúc ' + gioPhut(lanXuatCuoi) };
  return { c: 'info', t: 'Chưa sao lưu ra file JSON trong lần mở này' };
}
function capNhatTrangThai() {
  const e = $('st-text'); if (!e) return;
  const x = chuoiTrangThai(); e.textContent = x.t; e.parentNode.className = 'note ' + x.c;
  const m = $('st-may'); if (m) m.textContent = state.savedAt ? 'Dữ liệu hiện tại lưu lúc ' + new Date(state.savedAt).toLocaleString('vi-VN') + '.' : '';
}

/* ================= KHÔI PHỤC GỐC (chỉ danh mục Dịch vụ; KHÔNG đụng lịch, khách, nhân viên, cài đặt) ================= */
const RS_O = ['dv', 'dvDel'];
const RS_A = ['dvNew'];
function khoiPhucGoc() {
  if (chiChu()) return;
  const soSua = RS_O.reduce((s, k) => s + Object.keys(state[k] || {}).length, 0) + RS_A.reduce((s, k) => s + (state[k] || []).length, 0);
  if (!soSua) { toast('Danh mục dịch vụ đang là bản gốc — chưa có thay đổi nào để khôi phục.', 'info'); return; }
  ask('Khôi phục về bản gốc?',
    '<p>Danh mục dịch vụ (tên, giá, thời lượng) sẽ về bản gốc. <b>' + soSua + '</b> thay đổi bạn tự sửa / thêm / xoá sẽ được gỡ bỏ.</p>'
    + '<p><b>Lịch đặt, khách hàng, nhân viên, ca làm, thẻ nạp và cài đặt vẫn giữ nguyên.</b></p>'
    + '<p>Yên tâm: sau khi khôi phục vẫn bấm “Hoàn tác” lấy lại được.</p>', 'Khôi phục', () => {
      const sao = { luc: new Date().toLocaleString('vi-VN'), so: soSua };
      RS_O.concat(RS_A).forEach(k => { sao[k] = state[k]; });
      state.undo = JSON.parse(JSON.stringify(sao));
      RS_O.forEach(k => state[k] = {}); RS_A.forEach(k => state[k] = []);
      save(); build(); renderAll(); renderUndo();
      window.scrollTo({ top: 0 });
      toast('Đã khôi phục về bản gốc', 'ok', { label: 'Hoàn tác', fn: hoanTacKhoiPhuc });
    }, true);
}
function hoanTacKhoiPhuc() {
  const u = state.undo; if (!u) return;
  RS_O.concat(RS_A).forEach(k => { if (u[k] !== undefined) state[k] = u[k]; });
  state.undo = null; save(); build(); renderAll(); renderUndo();
  toast('Đã hoàn tác — lấy lại các thay đổi cũ', 'ok');
}
function renderUndo() {
  const b = $('undobar'); if (!b) return;
  const u = state.undo;
  if (!u) { b.className = 'undobar no-print'; b.innerHTML = ''; return; }
  b.className = 'undobar no-print on';
  b.innerHTML = '<span>' + ic('reset', 'sm') + ' Đã khôi phục về bản gốc lúc <b>' + esc(u.luc || '') + '</b>. <b>' + (u.so || 0) + '</b> thay đổi cũ vẫn đang được giữ — chưa mất đi đâu.</span>'
    + '<button class="btn sm pri" type="button" id="ub-undo">Hoàn tác, lấy lại</button><button class="btn sm" type="button" id="ub-ok">Xong, bỏ hẳn thay đổi cũ</button>';
  $('ub-undo').onclick = hoanTacKhoiPhuc;
  $('ub-ok').onclick = () => ask('Bỏ hẳn thay đổi cũ?', '<p>Bỏ hẳn <b>' + (state.undo.so || 0) + '</b> thay đổi cũ?</p><p>Sau bước này sẽ không lấy lại được nữa.</p>', 'Bỏ hẳn', () => { state.undo = null; save(); renderUndo(); }, true);
}
function closeWelcome() { $('welcome').close(); try { localStorage.setItem(WKEY, '1'); } catch (e) { } }
