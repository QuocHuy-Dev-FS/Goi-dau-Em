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
  if (typeof DN === 'object' && DN.laNhanVien()) { toast('Chỉ chủ tiệm mới chia sẻ được file sao lưu.', 'err'); return; }
  const file = new File([JSON.stringify({ app: 'em-datlich', phienBan: VERSION.n, xuatLuc: new Date().toISOString(), data: state }, null, 1)], tenGoc() + '_' + dauTG() + '.json', { type: 'application/json' });
  try {
    if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: BRAND }); lanXuatCuoi = Date.now(); setDirty(false); if (typeof renderStore === 'function') renderStore(); return; }
  } catch (e) { if (e && e.name === 'AbortError') return; }
  taiVe(file, file.name); toast('Máy này không có bảng chia sẻ, đã tải file về.', 'info');
}
window.addEventListener('beforeunload', e => { if (chuaXuat && loiTuLuu) { e.preventDefault(); e.returnValue = 'Có thay đổi chưa lưu được trên máy.'; } });
function xuatJson() {
  if (typeof DN === 'object' && DN.laNhanVien()) { toast('Chỉ chủ tiệm mới tải được file sao lưu.', 'err'); return; }
  const o = { app: 'em-datlich', phienBan: VERSION.n, xuatLuc: new Date().toISOString(), data: state };
  taiVe(new Blob([JSON.stringify(o, null, 1)], { type: 'application/json;charset=utf-8' }), tenGoc() + '_' + dauTG() + '.json');
  toast('Đã xuất file JSON dữ liệu.', 'ok');
}
/* thay toàn bộ dữ liệu; chu = lời báo khi xong. Chưa giữ được bản hiện tại thì chưa thay. */
function apDungState(moi, nguon, chu) {
  const thay = () => {
    state = chuanHoa(moi);
    if (nguon) NGUON = nguon;
    save(); build(); if (typeof capNhatThuongHieu === 'function') capNhatThuongHieu(); renderAll(); renderUndo(); if (typeof renderStore === 'function') renderStore();
    if (!loiTuLuu) toast(chu, 'ok');
  };
  /* sổ đang trống thì không có gì để giữ, và không được đè mất bản trước đang có */
  if (GOP.bang(DB.du(state), DB.du(null)) || ghiKhoi([[BAK_KEY, JSON.stringify(state)]])) { thay(); return; }
  ask('Chưa thay dữ liệu: bộ nhớ đã đầy', '<p>Máy này không đủ chỗ để giữ lại bản hiện tại, nên sổ <b>chưa thay gì</b>.</p>'
    + '<p>Bạn có thể tải bản hiện tại về thành file rồi mới thay. Khi đó muốn quay lại thì nhập file vừa tải.</p>', 'Tải bản hiện tại rồi thay', () => { xuatJson(); thay(); }, true);
}
const chiChu = () => { if (typeof DN !== 'object' || !DN.laNhanVien()) return false; toast('Chỉ chủ tiệm mới thay được toàn bộ dữ liệu.', 'err'); return true; };
/* soi file nhập: mã số, ngày, con số, trạng thái phải đúng kiểu. Trả '' nếu ổn, không thì nói rõ chỗ sai */
function soiNhap(d) {
  const ma = x => /^[\w-]{1,80}$/.test(String(x)), maT = x => x == null || x === '' || ma(x);
  const ngay = x => /^\d{4}-\d\d-\d\d$/.test(String(x)), ngayT = x => x == null || x === '' || ngay(x);
  const ob = x => !!x && typeof x === 'object' && !Array.isArray(x), kv = x => Object.entries(ob(x) ? x : {}), ds = x => Array.isArray(x) ? x : [];
  const so = (o, k) => k.split(' ').every(i => o[i] == null || (typeof o[i] !== 'object' && isFinite(o[i])));
  const chu = (o, k) => k.split(' ').every(i => o[i] == null || typeof o[i] !== 'object');
  /* giá và tiền đã thu của lịch là nhóm nhiều con số; số trơn cũng nhận */
  const tien = x => x == null || (ob(x) ? so(x, 'goc kgv phuNam giam tong gia hoaHong tip') && chu(x, 'kgvAp pt luc') && (x.dv == null || (Array.isArray(x.dv) && x.dv.every(n => typeof n === 'number' && isFinite(n)))) : typeof x === 'number' && isFinite(x));
  const dv = r => so(r, 'gb ph don') && chu(r, 'ten nh mt'), c = ob(d.cfg) ? d.cfg : {};
  const xet = [
    ['Lịch đặt', kv(d.lich), ([k, b]) => ma(k) && ob(b) && ma(b.id) && ngay(b.ngay) && Object.keys(TT).indexOf(b.tt) >= 0 && maT(b.nv) && maT(b.khId)
      && Array.isArray(b.dvs) && b.dvs.every(ma) && so(b, 'bd ph don giam nam giuong tip') && tien(b.gia) && tien(b.thu) && chu(b, 'nguon ghi pt') && (b.kh == null || (ob(b.kh) && chu(b.kh, 'ten sdt')))],
    ['Khách', kv(d.khach), ([k, x]) => ma(k) && ob(x) && ma(x.id) && chu(x, 'ten sdt ghi')],
    ['Thẻ nạp', ds(d.the), x => ob(x) && ma(x.id) && maT(x.kh) && maT(x.lich) && ngayT(x.ngay) && so(x, 'so tang')],
    ['Nhân viên', ds(d.nv), n => ob(n) && ma(n.id) && ngayT(n.vao) && ds(n.cm).every(maT) && ds(n.kyKhong).every(ma) && so(n, 'luong hh hhLuot') && chu(n, 'ten sdt cv ghi mau')],
    ['Ngày nghỉ của nhân viên', ds(d.nghi), x => ob(x) && ma(x.id) && maT(x.nv) && ngay(x.tu) && ngay(x.den) && chu(x, 'ly')],
    ['Mục thông tin nhân viên', ds(d.nvFields), f => ob(f) && ma(f.id) && chu(f, 'ten kieu')],
    ['Ca theo tuần', kv(d.tuan), ([k, t]) => ngay(k) && kv(t).every(([n, w]) => ma(n) && kv(w).every(x => maT(x[1])))],
    ['Dịch vụ', kv(d.dv).concat(ds(d.dvNew).map(r => [ob(r) ? r.id : null, r])), ([k, r]) => ma(k) && ob(r) && dv(r)],
    ['Ca làm', ds(c.ca), x => ob(x) && ma(x.id) && chu(x, 'ten') && so(x, 'tu den')],
    ['Ngày tiệm nghỉ', ds(c.nghiLe), x => ngay(x) || /^\d\d-\d\d$/.test(String(x))],
    ['Cài đặt', [c], x => so(x, 'buoc giuong don truoc xa phuNam hhMacDinh') && so(ob(x.kgv) ? x.kgv : {}, 'pct phut tu den t1 t2') && chu(x, 'ten sdt dc fb') && ds(x.gio).every(g => ob(g) && so(g, 'mo dong')) && ds(x.the).every(g => ob(g) && so(g, 'nap tang'))]
  ];
  for (const [ten, a, dung] of xet) { const i = a.findIndex(x => !dung(x)); if (i >= 0) return ten + (a.length > 1 ? ' (dòng thứ ' + (i + 1) + ')' : ''); }
  return '';
}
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
    if (!dungKieu(d)) { toast('File này bị hỏng phần dữ liệu bên trong nên chưa nhập gì. Hãy chọn file sao lưu khác.', 'err'); return; }
    const sai = soiNhap(d);
    if (sai) { toast('File này có chỗ không hợp lệ ở phần “' + sai + '” nên chưa nhập gì. Dữ liệu trên máy vẫn giữ nguyên.', 'err'); return; }
    const nLich = d.lich ? Object.keys(d.lich).length : 0, nKh = d.khach ? Object.keys(d.khach).length : 0;
    ask('Nhập dữ liệu từ file JSON?',
      '<p>File có <b>' + nLich + '</b> lịch đặt, <b>' + nKh + '</b> khách' + (o.xuatLuc ? ', xuất lúc ' + esc(new Date(o.xuatLuc).toLocaleString('vi-VN')) : '') + '.</p>'
      + '<p>Dữ liệu đang có sẽ được thay bằng dữ liệu trong file. Bản hiện tại vẫn được giữ lại để bấm “Lấy lại bản trước” ở khung Lưu trữ.</p>'
      + (typeof DB === 'object' && DB.phien() ? '<p><b>Đang đồng bộ: dữ liệu trên TẤT CẢ các máy của tiệm cũng sẽ được thay theo.</b></p>' : ''), 'Nhập dữ liệu', () => {
        apDungState(d, 'may', 'Đã nhập dữ liệu từ JSON.');
      });
  };
  rd.readAsText(file, 'utf-8');
}
function layLaiBanTruoc() {
  if (chiChu()) return;
  const b = docBan(BAK_KEY);
  if (b.hong) { toast('Bản trước đã bị hỏng nên không lấy lại được. Dữ liệu hiện tại vẫn giữ nguyên.', 'err'); return; }
  if (!b.d) { toast('Chưa có bản trước nào để lấy lại.', 'info'); return; }
  apDungState(b.d, null, 'Đã lấy lại bản dữ liệu trước.');
}
function chuoiTrangThai() {
  if (loiTuLuu) return { c: 'bad', t: 'Chưa lưu được trên máy này. Bấm “Sao lưu (tải JSON)” để giữ thay đổi.' };
  if (chuaXuat) return { c: 'ok', t: '✓ Đã tự lưu trên thiết bị này' };
  if (lanXuatCuoi) return { c: 'ok', t: '✓ Đã sao lưu file lúc ' + gioPhut(lanXuatCuoi) };
  return { c: 'info', t: 'Chưa sao lưu ra file JSON trong lần mở này' };
}
function capNhatTrangThai() {
  const e = $('st-text'); if (!e) return;
  const x = chuoiTrangThai(); e.textContent = x.t; e.parentNode.className = 'note ' + x.c;
  const m = $('st-may'); if (m) m.textContent = state.savedAt ? 'Dữ liệu hiện tại lưu lúc ' + new Date(state.savedAt).toLocaleString('vi-VN') + '.' : '';
}

/* ================= CẢNH BÁO ĐẦU TRANG: bộ nhớ đầy, dữ liệu hỏng ================= */
let lucBaoDay = 0;
const cbNut = (viec, chu, cls) => '<button class="btn sm' + (cls ? ' ' + cls : '') + '" type="button" data-cb="' + viec + '">' + chu + '</button>';
const cbHang = (mau, chu, nut) => '<div class="undobar on"' + (mau ? ' style="background:var(--red-x-bg);color:var(--red-x)"' : '') + '><span>' + ic('alert', 'sm') + ' ' + chu + '</span>' + nut + '</div>';
function cbDay() {
  const chung = DB.phien(), roi = chung && DB.tinhTrang().t === 'xong';
  return cbHang(1, '<b>Chưa lưu được trên máy này</b>: bộ nhớ trình duyệt đã đầy hoặc đang bị chặn. '
    + (roi ? 'Thay đổi đã lên bản chung của tiệm, nhưng máy này không giữ lại được.'
      : (chung ? 'Thay đổi cũng chưa lên bản chung. ' : 'Thay đổi mới chỉ còn trên trang đang mở. ') + '<b>Đừng đóng hay chuyển trang</b>, hãy tải file sao lưu ngay.'),
    cbNut('tai', 'Tải file sao lưu', 'pri') + (docBan(BAK_KEY).raw ? cbNut('bobak', 'Bỏ bản trước để lấy chỗ') : ''));
}
function cbHong(ds) {
  const b = ds[ds.length - 1], chung = DB.phien();
  const nguon = chung && DB.tinhTrang().luc ? 'Sổ đã lấy lại dữ liệu chung của tiệm.'
    : b.tu === 'goc' ? 'Sổ đang dùng bản đồng bộ gần nhất' + (chung ? ', có mạng sẽ lấy đủ dữ liệu chung.' : '.')
    : chung ? 'Có mạng thì sổ sẽ tự lấy lại dữ liệu chung của tiệm.'
    : b.tu === 'cu' ? 'Sổ đang dùng một bản cũ còn trên máy.' : 'Sổ đang mở bản trống, bạn nhập file sao lưu gần nhất để lấy lại dữ liệu.';
  const tuLay = !chung && b.tu !== 'goc';
  return cbHang(0, '<b>Dữ liệu trên máy này bị hỏng</b> (phát hiện lúc ' + esc(new Date(b.luc).toLocaleString('vi-VN')) + '). ' + nguon
    + (chung || b.tu !== 'trong' ? ' Bạn kiểm lại các lịch nhập gần đây, có thể bị thiếu.' : '') + ' Bản hỏng vẫn được giữ riêng, chưa xoá.',
    (tuLay ? cbNut('nhap', 'Nhập file sao lưu', 'pri') + '<input type="file" id="cb-file" accept=".json,application/json" style="display:none">' : '')
    + (tuLay && docBan(BAK_KEY).d ? cbNut('truoc', 'Lấy lại bản trước') : '')
    + cbNut('taihong', 'Tải bản hỏng') + cbNut('bohong', 'Đã ổn, bỏ bản hỏng'));
}
function veCanhBao(vuaLuu) {
  const ds = dsBanHong(), html = (loiTuLuu ? cbDay() : '') + (ds.length ? cbHong(ds) : '');
  let h = $('canhbao');
  if (!html) { if (h) h.remove(); return; }
  if (!h) {
    h = document.createElement('div'); h.id = 'canhbao'; h.className = 'no-print'; h.setAttribute('role', 'alert');
    $('undobar').before(h);
    h.addEventListener('click', e => { const b = e.target.closest('[data-cb]'); if (b) cbBam(b.dataset.cb); });
    h.addEventListener('change', e => { if (e.target.id === 'cb-file') { nhapJson(e.target.files && e.target.files[0]); e.target.value = ''; } });
  }
  if (h._html !== html) { h._html = html; h.innerHTML = html; }
  if (vuaLuu === true && loiTuLuu && Date.now() - lucBaoDay > 5000) {
    lucBaoDay = Date.now();
    toast('Chưa lưu được trên máy: bộ nhớ đã đầy hoặc bị chặn. Đừng đóng trang.', 'err', { label: 'Tải file', fn: xuatJson });
  }
}
function cbBam(viec) {
  const xoa = ks => { ks.forEach(k => { try { localStorage.removeItem(k); } catch (e) { } }); if (loiTuLuu) { save(); if (!loiTuLuu) toast('Đã lưu được trên máy.', 'ok'); } veCanhBao(); if (typeof renderStore === 'function') renderStore(); };
  if (viec === 'tai') xuatJson();
  else if (viec === 'nhap') { if (!chiChu()) $('cb-file').click(); }
  else if (viec === 'truoc') ask('Lấy lại bản trước?', '<p>Dữ liệu hiện tại sẽ được thay bằng bản trước lần nhập gần nhất.</p>', 'Lấy lại', layLaiBanTruoc);
  else if (viec === 'taihong') dsBanHong().forEach((b, i) => taiVe(new Blob([b.raw || localStorage.getItem(b.k) || ''], { type: 'text/plain;charset=utf-8' }), tenGoc() + '_ban hong_' + dauTG() + (i ? '_' + (i + 1) : '') + '.txt'));
  else if (viec === 'bobak') ask('Bỏ bản trước?', '<p>Xoá bản dữ liệu trước lần nhập gần nhất để lấy chỗ lưu. Dữ liệu đang dùng <b>không bị ảnh hưởng</b>, nhưng sẽ không bấm “Lấy lại bản trước” được nữa.</p>', 'Bỏ bản trước', () => xoa([BAK_KEY]), true);
  else if (viec === 'bohong') ask('Bỏ bản hỏng?', '<p>Chỉ bỏ khi bạn đã kiểm đủ lịch và khách. Bản hỏng sẽ bị xoá khỏi máy này, <b>không lấy lại được</b>. Còn phân vân thì bấm “Tải bản hỏng” để giữ một file trước.</p>', 'Bỏ bản hỏng', () => { const ks = dsBanHong().filter(b => b.k).map(b => b.k); if (hongCho) { ks.push(LOCAL_KEY); hongCho = null; } xoa(ks); }, true);
}
DB.khiDoi(veCanhBao);
veCanhBao();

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
  b.innerHTML = '<span>' + ic('reset', 'sm') + ' Đã khôi phục về bản gốc lúc <b>' + esc(u.luc || '') + '</b>. <b>' + esc(u.so || 0) + '</b> thay đổi cũ vẫn đang được giữ — chưa mất đi đâu.</span>'
    + '<button class="btn sm pri" type="button" id="ub-undo">Hoàn tác, lấy lại</button><button class="btn sm" type="button" id="ub-ok">Xong, bỏ hẳn thay đổi cũ</button>';
  $('ub-undo').onclick = hoanTacKhoiPhuc;
  $('ub-ok').onclick = () => ask('Bỏ hẳn thay đổi cũ?', '<p>Bỏ hẳn <b>' + esc(state.undo.so || 0) + '</b> thay đổi cũ?</p><p>Sau bước này sẽ không lấy lại được nữa.</p>', 'Bỏ hẳn', () => { state.undo = null; save(); renderUndo(); }, true);
}
function closeWelcome() { $('welcome').close(); try { localStorage.setItem(WKEY, '1'); } catch (e) { } }
