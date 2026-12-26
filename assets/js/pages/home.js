'use strict';
/* Trang Hôm nay */
const ACTIVE_TT = ['dat', 'den', 'lam'];

function renderHome() {
  const c = cfg(), td = today(), h = new Date().getHours();
  $('home-title').textContent = (h < 11 ? 'Chào buổi sáng' : h < 14 ? 'Chào buổi trưa' : h < 18 ? 'Chào buổi chiều' : 'Chào buổi tối') + ', ' + (c.ten || 'Êm') + '!';
  $('home-date').textContent = ngayDai(td) + ' · bản ' + VERSION.n + ' (' + VERSION.d + ')';
  /* cảnh báo */
  const xd = quetXungDot();
  let al = '';
  if (xd.length) al += '<div class="alert al-bad"><b>' + xd.length + ' lịch đang vướng quy định hiện tại</b> (đổi ca, nghỉ phép, bớt giường…). Hệ thống không tự xoá lịch nào. <button class="btn sm" type="button" data-go2="lich">Xem lịch</button></div>';
  if (!nvActive().length) al += '<div class="alert al-warn">Chưa có nhân viên nào đang làm việc, nên chưa nhận được lịch đặt. Vào mục Nhân viên để thêm.</div>';
  $('home-alerts').innerHTML = al;
  /* chỉ số */
  const hom = lichNgay(td), giu = hom.filter(HOLD), xong = hom.filter(b => b.tt === 'xong' && b.thu);
  const dt = xong.reduce((s, b) => s + b.thu.gia, 0), mai = lichNgay(addDays(td, 1)).filter(HOLD).length;
  const lamHn = nvActive().filter(n => shiftOf(n, td) && !nghiCua(n, td)).length;
  $('home-stats').innerHTML = kpiHTML('Lịch hôm nay', String(giu.length), giu.filter(b => ACTIVE_TT.indexOf(b.tt) >= 0).length + ' chưa xong', 1) + kpiHTML('Đã hoàn thành', String(xong.length), 'doanh thu ' + d0(dt)) + kpiHTML('Nhân viên làm hôm nay', String(lamHn), nvActive().length + ' người đang làm việc') + kpiHTML('Lịch ngày mai', String(mai), ngayDai(addDays(td, 1)));
  /* sắp tới */
  const nm = nowMin(), nx = hom.filter(b => ACTIVE_TT.indexOf(b.tt) >= 0).sort((a, b) => a.bd - b.bd);
  $('home-next').innerHTML = nx.length ? '<div class="tbl-wrap"><table class="d"><tbody>' + nx.slice(0, 8).map(b => '<tr data-op="' + esc(b.id) + '" style="cursor:pointer"><td class="num"><button type="button" class="lien" aria-label="Xem lịch ' + hm(b.bd) + ', ' + esc(khTen(b)) + '"><b>' + hm(b.bd) + '</b></button></td><td>' + esc(khTen(b)) + '<div class="mini">' + esc(dvNgan(b)) + '</div></td><td>' + esc(nvTen(b.nv)) + '</td><td>' + ttBadge(b.tt) + (b.tt === 'dat' && b.bd + 15 < nm ? ' <span class="tag x">trễ</span>' : '') + '</td></tr>').join('') + '</tbody></table></div>' + (nx.length > 8 ? '<p class="mini">… và ' + (nx.length - 8) + ' lịch khác trong ngày.</p>' : '') : '<p class="help">Hôm nay không còn lịch nào đang chờ. Bấm “Đặt lịch mới” để thêm.</p>';
  /* tình trạng theo giờ */
  veCot(td);
  /* nguồn dữ liệu */
  const sTxt = { file: 'Đang dùng dữ liệu đã lưu trong chính file này.', may: 'Đang dùng dữ liệu đã lưu trong trình duyệt của thiết bị này.', goc: 'Đây là dữ liệu gốc ban đầu, bạn chưa nhập gì. Hãy bắt đầu từ Cài đặt tiệm và Nhân viên.' }[NGUON] || '';
  $('home-src').innerHTML = '<div class="note">' + esc(sTxt) + '</div>';
  renderStore();
}
/* chạm, rê chuột hoặc dùng phím Tab vào một cột thì hiện chi tiết giờ đó */
['click', 'mouseover', 'focusin'].forEach(k => $('home-cap').addEventListener(k, e => {
  const c = e.target.closest('.hc-col'), r = c && $('home-cap').querySelector('.hc-read');
  if (r && r.textContent !== c.dataset.tin) r.textContent = c.dataset.tin;
}));
$('s-home').addEventListener('click', e => {
  const g = e.target.closest('[data-go2]'); if (g) { go(g.dataset.go2); return; }
  const o = e.target.closest('[data-op]'); if (o) { const b = state.lich[o.dataset.op]; if (b) go('lich', { h: { ngay: b.ngay, sel: b.id } }); }
});
$('home-new').onclick = () => go('lich', { h: { form: { ngay: today() } } });

/* ---------------- Biểu đồ chỗ còn trống ---------------- */
function veCot(td) {
  const box = $('home-cap'), g = gioMo(td);
  if (!g) { box.innerHTML = '<p class="help">Hôm nay tiệm nghỉ hoặc đóng cửa theo cài đặt.</p>'; return; }
  const nm = nowMin(), giuong = cfg().giuong;
  const ds = [];
  for (let t = g.mo - (g.mo % 60); t < g.dong; t += 60) {
    const x = conTrong(td, t, t + 60); if (!x) continue;
    const a = Math.max(t, g.mo), b = Math.min(t + 60, g.dong);
    const cho = Math.max(0, giuong > 0 ? Math.min(x.nv, x.gh) : x.nv);
    const khi = b <= nm ? 'past' : (a <= nm ? 'now' : '');
    const gio = hm(a) + '–' + hm(b);
    const tin = gio + (khi === 'past' ? ' (đã qua)' : khi === 'now' ? ' (đang diễn ra)' : '') + ': '
      + (cho ? 'còn ' + cho + ' chỗ' : 'đã hết chỗ') + ' · ' + x.nv + ' nhân viên rảnh' + (giuong > 0 ? ', ' + x.gh + ' giường rảnh' : '');
    ds.push({ a: a, gio: gio, nv: x.nv, gh: x.gh, cho: cho, khi: khi, tin: tin });
  }
  if (!ds.length) { box.innerHTML = '<p class="help">Không có khung giờ nào để hiển thị.</p>'; return; }
  const max = Math.max.apply(null, ds.map(d => d.cho).concat(1));
  const chon = ds.find(d => d.khi === 'now') || ds.find(d => d.khi !== 'past') || ds[ds.length - 1];
  const cot = ds.map(d => '<button type="button" class="hc-col' + (d.khi ? ' ' + d.khi : '') + (d.cho ? '' : ' full') + '" data-tin="' + esc(d.tin) + '" aria-label="' + esc(d.tin) + '">'
    + '<span class="hc-plot"><b>' + (d.cho || 'Hết') + '</b><i style="height:' + (d.cho ? Math.round(d.cho / max * 96) : 4) + 'px"></i></span>'
    + '<span class="hc-x">' + Math.floor(d.a / 60) + 'h</span></button>').join('');
  const bang = ds.map(d => '<tr' + (d.cho ? '' : ' class="hc-het"') + '><td>' + d.gio + '</td><td class="num">' + d.nv + '</td><td class="num">' + (giuong > 0 ? d.gh : '–') + '</td></tr>').join('');
  box.innerHTML = '<p class="hc-sub">Số chỗ còn nhận được trong từng giờ</p>'
    + '<div class="hc" role="group" aria-label="Biểu đồ số chỗ còn trống theo giờ">' + cot + '</div>'
    + '<p class="hc-read" aria-live="polite">' + esc(chon.tin) + '</p>'
    + '<details class="hc-tb"><summary>Xem bảng số</summary><div class="tbl-wrap"><table class="d"><thead><tr><th>Khung giờ</th><th class="num">Nhân viên rảnh</th><th class="num">Giường rảnh</th></tr></thead><tbody>' + bang + '</tbody></table></div></details>';
}

/* ---------------- Lưu trữ ---------------- */
function renderStore() {
  const box = $('home-store'); if (!box) return;
  let bak = false; try { bak = !!localStorage.getItem(BAK_KEY); } catch (e) { }
  const x = chuoiTrangThai();
  const coShare = !!(navigator.canShare && navigator.share);
  box.innerHTML = '<div class="card" style="padding:16px 18px;margin:14px 0">'
    + '<h3 style="margin:0 0 6px;font-size:1rem">Lưu trữ &amp; sao lưu</h3>'
    + '<div class="note ' + x.c + '" role="status" style="margin:0 0 10px"><span id="st-text">' + esc(x.t) + '</span></div>'
    + '<p class="mini" id="st-may" style="margin:0 0 10px"></p>'
    + '<div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px">'
    + '<button class="btn pri" type="button" data-st="xjson">' + ic('download') + 'Sao lưu (tải JSON)</button>'
    + (coShare ? '<button class="btn" type="button" data-st="sjson">' + ic('share') + 'Chia sẻ / lưu vào Tệp</button>' : '')
    + '<button class="btn" type="button" data-st="njson">Nhập JSON</button>'
    + (bak ? '<button class="btn" type="button" data-st="bak">Lấy lại bản trước</button>' : '')
    + '<input type="file" id="st-file" accept=".json,application/json" style="display:none"></div>'
    + '<p class="mini" style="margin:8px 0 0">' + (typeof DB === 'object' && DB.phien()
      ? 'Dữ liệu lưu trên máy này và tự đồng bộ (đã mã hoá) với các máy khác đã đăng nhập. <b>Sao lưu (tải JSON)</b> để giữ thêm bản dự phòng định kỳ.'
      : 'Dữ liệu tự lưu ngay trên thiết bị này. <b>Sao lưu (tải JSON)</b> dùng để chuyển sang máy khác hoặc giữ bản dự phòng định kỳ (nên làm cuối mỗi ngày); sang máy mới thì bấm <b>Nhập JSON</b>.') + '</p></div>';
  capNhatTrangThai();
}
(function () {
  const box = $('home-store'); if (!box) return;
  box.addEventListener('click', e => {
    const b = e.target.closest('[data-st]'); if (!b) return;
    const a = b.dataset.st;
    if (a === 'sjson') chiaSe();
    else if (a === 'xjson') xuatJson();
    else if (a === 'njson') $('st-file').click();
    else if (a === 'bak') ask('Lấy lại bản trước?', '<p>Dữ liệu hiện tại sẽ được thay bằng bản dữ liệu trước đó (trước lần nhập hoặc chuyển bản gần nhất).</p>', 'Lấy lại', layLaiBanTruoc);
  });
  box.addEventListener('change', e => { if (e.target.id === 'st-file') { nhapJson(e.target.files && e.target.files[0]); e.target.value = ''; } });
})();
