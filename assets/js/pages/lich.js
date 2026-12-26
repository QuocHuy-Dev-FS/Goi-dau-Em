'use strict';
/* Trang Lịch đặt */
/* ================= TRANG LỊCH: timeline · tuần · danh sách · form · chi tiết ================= */
const L = { ngay: today(), view: 'day', form: null, sel: null, pay: null, loc: 'all' };
const PXH = () => COARSE ? 72 : 56;

function renderLich() {
  /* cảnh báo xung đột sau khi đổi ca/nghỉ/giường */
  const xd = quetXungDot();
  $('lich-warn').innerHTML = xd.length ? '<div class="note err"><b>' + xd.length + ' lịch đang vướng quy định hiện tại</b> (đổi ca, nghỉ phép, bớt giường…). Hệ thống không tự xoá lịch nào, hãy mở từng lịch để dời giờ hoặc đổi nhân viên:<ul style="margin:6px 0 0 18px">'
    + xd.slice(0, 8).map(x => '<li><a href="#" data-op="' + esc(x.b.id) + '">' + dmShort(x.b.ngay) + ' ' + hm(x.b.bd) + ' · ' + esc(khTen(x.b)) + '</a>: ' + esc(x.why) + '</li>').join('')
    + (xd.length > 8 ? '<li>… và ' + (xd.length - 8) + ' lịch khác</li>' : '') + '</ul></div>' : '';
  /* thanh công cụ */
  const wk = monday(L.ngay);
  const xem = (v, t) => '<button type="button" data-v="' + v + '" class="' + (L.view === v ? 'on' : '') + '" aria-pressed="' + (L.view === v) + '">' + t + '</button>';
  const homNay = L.ngay === today();
  $('lich-bar').innerHTML =
    '<div class="nav-g">'
    + '<button class="btn sq" type="button" data-a="prev" aria-label="Trước">' + ic('left') + '</button>'
    + oNgay('lich-dt', L.ngay, 'Chọn ngày')
    + '<button class="btn sq" type="button" data-a="next" aria-label="Sau">' + ic('right') + '</button>'
    + '<button class="btn' + (homNay ? ' on' : '') + '" type="button" data-a="today">Hôm nay</button>'
    + '</div>'
    + '<button class="btn gold" type="button" data-a="quick">' + ic('clock') + '<span class="lb">Đặt nhanh</span></button>'
    + '<span class="seg" role="group" aria-label="Kiểu xem">' + xem('day', 'Ngày') + xem('week', 'Tuần') + xem('month', 'Tháng') + xem('list', 'Danh sách') + '</span>'
    + (typeof DN !== 'object' || !DN.laNhanVien() ? '<button class="btn xls" type="button" id="lich-xls" aria-label="Xuất Excel">' + ic('download') + '<span class="lb">Xuất Excel</span></button>' : '');
  const sideOn = !!(L.form || L.sel);
  $('lich-grid').classList.toggle('has-side', sideOn);
  const side = $('lich-side'); side.style.display = sideOn ? '' : 'none';
  if (L.view === 'day') lichNgayView(); else if (L.view === 'week') lichTuanView(); else if (L.view === 'month') lichThangView(); else lichDsView();
  if (L.form) renderForm(); else if (L.sel) renderChiTiet(); else side.innerHTML = '';
  const bk = $('lich-back'); if (bk) bk.hidden = !sideOn;
  document.body.classList.toggle('sheet-open', sideOn);
  if (L.form) fGhost();
}

/* ---------- xem theo ngày ---------- */
function lichNgayView() {
  const ngay = L.ngay, h = gioMo(ngay), all = lichNgay(ngay);
  const out = [];
  out.push('<h2 class="day-h">' + ngayDai(ngay) + (ngay === today() ? ' · <span style="color:var(--red-x)">hôm nay</span>' : '') + '</h2>');
  if (!h) {
    out.push('<div class="note warn">Tiệm nghỉ ngày này (đặt ở mục Cài đặt → Giờ mở cửa / Ngày nghỉ lễ).</div>');
    if (all.length) out.push(lichBang(all));
    $('lich-main').innerHTML = out.join(''); return;
  }
  const mo = h.mo, dong = h.dong, px = PXH(), H = Math.round((dong - mo) / 60 * px);
  const cols = nvActive().filter(n => true);
  state.nv.filter(n => n.off && all.some(b => b.nv === n.id && HOLD(b))).forEach(n => cols.push(n));
  const free = conTrong(ngay, mo, dong);
  const dem = all.filter(HOLD).length;
  out.push('<div class="legend"><span><b>' + dem + ' lịch</b></span><span>Chạm ô trống để đặt</span><span><i style="background:var(--gold-bg);border-left:4px solid var(--gold)"></i>Đã đặt</span><span><i style="background:var(--blue-bg)"></i>Đã đến</span><span><i style="background:#E2EFDD"></i>Đang làm</span><span><i style="background:#F1EBE0"></i>Hoàn thành</span><span><i style="background:repeating-linear-gradient(135deg,rgba(0,0,0,.2) 0 3px,transparent 3px 6px)"></i>Thời gian dọn</span><span><i style="background:repeating-linear-gradient(135deg,rgba(120,100,80,.3) 0 3px,transparent 3px 6px)"></i>Ngoài ca</span></div>');
  if (!cols.length) { out.push('<div class="note warn">Chưa có nhân viên nào. Hãy thêm ở mục Nhân viên.</div>'); $('lich-main').innerHTML = out.join(''); return; }
  let g = '<div class="tl" style="--pxh:' + px + 'px;grid-template-columns:var(--tl-ax,54px) repeat(' + cols.length + ',minmax(var(--tl-col,' + (COARSE ? 128 : 112) + 'px),1fr)) var(--tl-cap,66px)">';
  g += '<div class="th corner">Giờ</div>';
  cols.forEach(n => { g += '<div class="th"><span class="av" style="background:' + nvMau(n) + '" aria-hidden="true">' + esc(chuCai(n.ten)) + '</span>' + esc(n.ten) + (n.off ? ' <small>nghỉ việc</small>' : '<small>' + (shiftOf(n, ngay) ? hm(shiftOf(n, ngay).tu) + '–' + hm(shiftOf(n, ngay).den) : 'nghỉ') + '</small>') + '</div>'; });
  g += '<div class="th">Còn trống<small>nhân viên</small></div>';
  /* trục giờ */
  g += '<div class="ax" style="height:' + H + 'px">';
  for (let t = Math.ceil(mo / 60) * 60; t <= dong; t += 60) g += '<span style="top:' + Math.round((t - mo) / 60 * px) + 'px">' + hm(t) + '</span>';
  g += '</div>';
  const y = m => Math.round((m - mo) / 60 * px);
  cols.forEach(n => {
    const ca = shiftOf(n, ngay), lv = nghiCua(n, ngay);
    g += '<div class="col" data-nv="' + esc(n.id) + '" style="height:' + H + 'px">';
    if (n.off) g += '<div class="off" style="top:0;height:' + H + 'px">Đã nghỉ việc</div>';
    else if (lv) g += '<div class="off lv" style="top:0;height:' + H + 'px">Nghỉ phép' + (lv.ly ? ': ' + esc(lv.ly) : '') + '</div>';
    else if (!ca) g += '<div class="off" style="top:0;height:' + H + 'px">Không có ca</div>';
    else {
      if (ca.tu > mo) g += '<div class="off" style="top:0;height:' + y(Math.min(ca.tu, dong)) + 'px">Ngoài ca</div>';
      if (ca.den < dong) g += '<div class="off" style="top:' + y(Math.max(ca.den, mo)) + 'px;height:' + (H - y(Math.max(ca.den, mo))) + 'px">Ngoài ca</div>';
    }
    all.filter(b => b.nv === n.id && HOLD(b)).forEach(b => {
      const top = y(Math.max(b.bd, mo)), hh = Math.max(24, Math.round((bkBusy(b) - Math.max(b.bd, mo)) / 60 * px));
      const bufh = Math.round(bkDon(b) / 60 * px);
      g += '<div class="bk s-' + esc(b.tt) + (L.sel === b.id ? ' sel' : '') + '" data-b="' + esc(b.id) + '" tabindex="0" role="button" aria-label="Xem lịch ' + hm(b.bd) + ', ' + esc(khTen(b) + ', ' + dvNgan(b)) + '" style="top:' + top + 'px;height:' + hh + 'px" title="' + esc(khTen(b) + ' · ' + dvNgan(b)) + '">'
        + '<b>' + hm(b.bd) + ' ' + esc(khTen(b)) + '</b>' + (hh > 44 ? esc(dvNgan(b)) : '') + (bufh > 2 ? '<span class="buf" style="height:' + bufh + 'px"></span>' : '') + '</div>';
    });
    if (ngay === today() && nowMin() >= mo && nowMin() <= dong) g += '<div class="now" style="top:' + y(nowMin()) + 'px"></div>';
    g += '</div>';
  });
  /* cột còn trống theo giờ */
  g += '<div class="cap" style="height:' + H + 'px">';
  for (let t = mo; t < dong; t += 60) {
    const e = Math.min(t + 60, dong), c = conTrong(ngay, t, e);
    let cl = 'cx', tx = '—';
    if (c) { cl = c.nv <= 0 || c.gh <= 0 ? 'c0' : c.nv === 1 ? 'c1' : 'c2'; tx = c.nv <= 0 ? 'Đầy' : (c.gh <= 0 ? 'Hết giường' : 'Còn ' + c.nv); }
    g += '<div class="' + cl + '" style="top:' + y(t) + 'px;height:' + (y(e) - y(t)) + 'px" title="' + hm(t) + '–' + hm(e) + ': ' + (c ? c.nv + ' nhân viên rảnh · ' + c.gh + ' giường rảnh' : '') + '">' + tx + '</div>';
  }
  g += '</div></div>';
  out.push('<div class="tlw" id="tlw">' + g + '</div>');
  out.push('<p class="help" style="margin:8px 0 0">Chạm vào ô trống để đặt giờ đó. Cột “Còn trống” đếm nhân viên rảnh trong từng giờ (nhỏ nhất trong giờ đó); hết nhân viên hoặc hết giường thì không đặt thêm được.</p>');
  const kh = all.filter(b => !HOLD(b));
  if (kh.length) out.push('<details class="gd" style="margin-top:10px"><summary>Đã huỷ / không đến (' + kh.length + ')</summary><div class="gd-b">' + lichBang(kh) + '</div></details>');
  $('lich-main').innerHTML = out.join('');
  const w = $('tlw');
  if (w && L._cuon !== ngay) { const t0 = ngay === today() ? y(Math.max(nowMin() - 60, mo)) : 0; w.scrollTop = t0; L._cuon = ngay; }
}
/* ---------- xem theo tuần: bản đồ còn trống ---------- */
function lichTuanView() {
  const wk = monday(L.ngay), ds = []; for (let i = 0; i < 7; i++) ds.push(addDays(wk, i));
  let mo = 1440, dong = 0;
  ds.forEach(d => { const h = gioMo(d); if (h) { mo = Math.min(mo, h.mo); dong = Math.max(dong, h.dong); } });
  if (dong <= mo) { $('lich-main').innerHTML = '<div class="note warn">Cả tuần tiệm đều nghỉ.</div>'; return; }
  let t = '<h2 style="margin:0 0 8px;font-size:17px">Tuần ' + dmShort(ds[0]) + ' – ' + dmy(ds[6]) + '</h2><div class="tbl-wrap"><table class="d heat"><thead><tr><th>Giờ</th>' + ds.map(d => '<th style="text-align:center' + (d === today() ? ';color:var(--red-x)' : '') + '">' + TH[dow(d)] + '<br><small>' + dmShort(d) + '</small></th>').join('') + '</tr></thead><tbody>';
  for (let h0 = Math.floor(mo / 60) * 60; h0 < dong; h0 += 60) {
    t += '<tr><td class="num">' + hm(h0) + '</td>';
    ds.forEach(d => {
      const h = gioMo(d);
      if (!h || h0 + 60 <= h.mo || h0 >= h.dong) { t += '<td class="hc hx">—</td>'; return; }
      const c = conTrong(d, h0, h0 + 60);
      const cl = !c ? 'hx' : (c.nv <= 0 || c.gh <= 0) ? 'h0' : c.nv === 1 ? 'h1' : 'h2';
      const n = lichNgay(d).filter(b => HOLD(b) && b.bd < h0 + 60 && bkEnd(b) > h0).length;
      const chu = !c ? '—' : c.nv <= 0 ? 'Đầy' : c.gh <= 0 ? 'Hết giường' : 'Còn ' + c.nv;
      t += '<td class="hc ' + cl + '" data-d="' + d + '" data-h="' + h0 + '" title="' + (c ? c.nv + ' nhân viên rảnh, ' + c.gh + ' giường rảnh, ' + n + ' khách' : '') + '"><button type="button" class="lien" aria-label="' + TH[dow(d)] + ' ' + dmShort(d) + ' lúc ' + hm(h0) + ': ' + chu + '">' + chu + '</button></td>';
    });
    t += '</tr>';
  }
  t += '</tbody></table></div><p class="help">Mỗi ô là số nhân viên còn rảnh cả giờ đó. Chạm vào ô để xem ngày đó hoặc đặt lịch.</p>';
  $('lich-main').innerHTML = t;
}
/* giờ đặt khi chạm ô h0 của ngày d: giờ đầu tiên trong ô mà tiệm đã mở và chưa qua (ô đã qua hẳn thì giữ giờ đầu ô) */
function gioTuO(d, h0) {
  const mo = gioMo(d).mo, st = cfg().buoc || 15, lam = m => mo + Math.max(0, Math.ceil((m - mo) / st)) * st;
  const m = d === today() ? lam(Math.max(h0, nowMin() + (cfg().truoc || 0))) : 0;
  return m && m < h0 + 60 ? m : lam(h0);
}
/* ---------- danh sách ---------- */
function lichBang(arr) {
  if (!arr.length) return '<p class="help">Không có lịch.</p>';
  return '<div class="tbl-wrap the-nho the-lich"><table class="d"><thead><tr><th>Giờ</th><th>Khách</th><th>Dịch vụ</th><th>Nhân viên</th><th class="num">Thành tiền</th><th>Trạng thái</th></tr></thead><tbody>'
    + arr.map(b => '<tr data-b="' + esc(b.id) + '" style="cursor:pointer"><td class="num"><button type="button" class="lien" aria-label="Xem lịch ' + hm(b.bd) + ', ' + esc(khTen(b)) + '">' + hm(b.bd) + '–' + hm(bkEnd(b)) + '</button></td><td><b>' + esc(khTen(b)) + '</b><br><small class="nw">' + esc((b.kh && b.kh.sdt) || '') + '</small></td><td>' + esc(dvNgan(b)) + '</td><td>' + esc(nvTen(b.nv)) + '</td><td class="num">' + d0(bkGia(b).tong) + '</td><td>' + ttBadge(b.tt) + '</td></tr>').join('')
    + '</tbody></table></div>';
}
function lichDsView() {
  const wk = monday(L.ngay); let t = '<div class="chips no-print">' + [['all', 'Tất cả'], ['dat', 'Đã đặt'], ['den', 'Đã đến'], ['lam', 'Đang làm'], ['xong', 'Hoàn thành'], ['huy', 'Huỷ / không đến']].map(x => '<span class="chip' + (L.loc === x[0] ? ' on' : '') + '" data-loc="' + x[0] + '" tabindex="0" role="button" aria-pressed="' + (L.loc === x[0]) + '">' + x[1] + '</span>').join('') + '</div>';
  const ds = []; for (let i = 0; i < 7; i++) ds.push(addDays(wk, i));
  let co = false;
  ds.forEach(d => {
    let a = lichNgay(d);
    if (L.loc === 'huy') a = a.filter(b => !HOLD(b)); else if (L.loc !== 'all') a = a.filter(b => b.tt === L.loc);
    if (!a.length) return;
    co = true; t += '<h3 style="margin:14px 0 6px;font-size:15px">' + ngayDai(d) + ' · ' + a.length + ' lịch</h3>' + lichBang(a);
  });
  if (!co) t += '<div class="note">Tuần ' + dmShort(ds[0]) + ' – ' + dmShort(ds[6]) + ' chưa có lịch nào.</div>';
  $('lich-main').innerHTML = '<h2 style="margin:0 0 8px;font-size:17px">Tuần ' + dmShort(ds[0]) + ' – ' + dmy(ds[6]) + '</h2>' + t;
}

/* ---------- FORM ĐẶT LỊCH ---------- */
function moForm(o) {
  o = o || {};
  L.sel = null; L.pay = null;
  const h = gioMo(o.ngay || L.ngay);
  L.form = Object.assign({ id: '', ngay: L.ngay, bd: null, dvs: [], nv: '', ten: '', sdt: '', khId: '', nam: 0, giam: 0, nguon: (cfg().nguon || [])[0] || '', ghi: '', mode: 'chi', qk: null, all: 0 }, o);
  if (o.quick && !L.form.id) { L.form.mode = 'nhanh'; L.form.qk = 0; L.form.ngay = today(); }
  L.ngay = L.form.ngay;
  if (L.view === 'list') L.view = 'day';
  renderLich();
}
function moSua(id) {
  const b = state.lich[id]; if (!b) return;
  if (b.tt === 'xong') { info('Lịch đã hoàn thành', '<p>Lịch này đã thu tiền. Hãy bấm <b>Mở lại</b> trong chi tiết rồi mới sửa.</p>'); return; }
  moForm({ id: b.id, ngay: b.ngay, bd: b.bd, dvs: b.dvs.slice(), nv: b.nv, ten: (b.kh && b.kh.ten) || '', sdt: (b.kh && b.kh.sdt) || '', khId: b.khId || '', nam: b.nam ? 1 : 0, giam: b.giam || 0, nguon: b.nguon || '', ghi: b.ghi || '' });
}
const fGroups = () => {
  const m = {}, order = [];
  vList().forEach(r => { const g = r.them ? 'Dịch vụ thêm' : (r.nh || 'Khác'); if (!m[g]) { m[g] = []; order.push(g); } m[g].push(r); });
  const th = order.indexOf('Dịch vụ thêm'); if (th >= 0) { order.splice(th, 1); order.push('Dịch vụ thêm'); }
  return order.map(g => ({ g: g, items: m[g] }));
};
/* ---- tiện ích cho form ---- */
const BUOI = ['Buổi sáng', 'Buổi chiều', 'Buổi tối'];
const buoiCua = bd => bd < 720 ? 0 : bd < 1080 ? 1 : 2;
function whyNgan(w) {
  w = w || '';
  if (/giường/.test(w)) return 'hết giường';
  if (/trước ít nhất/.test(w)) return 'đặt gấp';
  if (/đóng cửa|Trước giờ mở/.test(w)) return 'ngoài giờ';
  if (/ngoài ca|không có ca|nghỉ phép/.test(w)) return 'ngoài ca';
  return 'kín';
}
/* Lịch "Đã đến" / "Đang làm" đang sửa: khách đã ở tiệm nên được giữ nguyên ngày giờ gốc dù giờ đó đã qua.
   Lịch mới, lịch chưa đến và mọi giờ khác vẫn theo quy định cũ; trùng nhân viên, hết giường vẫn chặn. */
const fGoc = f => { const b = f.id ? state.lich[f.id] : null; return b && (b.tt === 'den' || b.tt === 'lam') ? b : null; };
/* luôn kiểm trên sổ hiện tại: lịch có thể vừa được khôi phục hoặc đồng bộ về, không nhớ kết quả cũ */
function fKiem(f) {
  const b = fGoc(f);
  return kiemTra({ ngay: f.ngay, bd: f.bd, dvs: f.dvs, nv: f.nv, boQua: f.id, lui: !!b && b.ngay === f.ngay && b.bd === f.bd });
}
/* các giờ của ngày d cho form, có thêm giờ gốc (nếu được giữ) để bỏ chọn rồi vẫn chọn lại được */
function fGio(d) {
  const f = L.form, b = fGoc(f), ds = dsGio({ ngay: d, dvs: f.dvs, nv: f.nv, boQua: f.id });
  if (!b || b.ngay !== d) return ds;
  const k = fKiem(Object.assign({}, f, { ngay: d, bd: b.bd }));
  return ds.filter(x => x.bd !== b.bd).concat({ bd: b.bd, ok: k.ok, why: k.why }).sort((x, y) => x.bd - y.bd);
}
/* đọc lại các ô chữ trước khi vẽ lại form (đổi chế độ, chạm ô khác trên lịch…) */
function fSync() {
  const f = L.form; if (!f) return;
  [['ten', 'f-ten'], ['sdt', 'f-sdt'], ['ghi', 'f-ghi']].forEach(p => { const e = $(p[1]); if (e) f[p[0]] = e.value.trim(); });
}
/* dịch vụ hay làm nhất (theo sổ lịch), bù thêm vài dịch vụ có thời lượng cho đủ 6 */
function dvHay() {
  const c = {};
  lichList().forEach(b => (b.dvs || []).forEach(id => { if (V[id] && !V[id].them) c[id] = (c[id] || 0) + 1; }));
  const a = Object.keys(c).sort((x, y) => c[y] - c[x]).slice(0, 6);
  if (a.length < 6) vList().filter(r => !r.them && r.ph > 0 && a.indexOf(r.id) < 0).slice(0, 6 - a.length).forEach(r => a.push(r.id));
  return a.map(id => V[id]).filter(Boolean);
}
const svcBtn = (r, f) => '<button type="button" class="svc' + (f.dvs.indexOf(r.id) >= 0 ? ' on' : '') + (!(r.ph > 0) && !r.them ? ' zero' : '') + '" data-svc="' + esc(r.id) + '"><b>' + esc(r.ten) + '</b><span>' + (r.gb ? d0(r.gb) : 'chưa có giá') + (r.ph > 0 ? ' · ' + esc(r.ph) + ' phút' : (r.them ? ' · cộng thêm' : ' · chưa có thời lượng')) + '</span></button>';
const nvChip = (id, ten, mau, f) => '<button type="button" class="nvc' + (f.nv === id ? ' on' : '') + '" data-nv="' + esc(id) + '" aria-pressed="' + (f.nv === id) + '">' + (mau ? '<span class="av" style="background:' + mau + '" aria-hidden="true">' + esc(chuCai(ten)) + '</span>' : '') + esc(ten) + '</button>';

function renderForm() {
  const f = L.form, side = $('lich-side'), q = f.mode === 'nhanh';
  const o = [];
  o.push('<div class="card f-card" style="margin:0"><span class="sheet-grip" aria-hidden="true"></span><div class="c-head" style="margin-bottom:8px"><h3 style="margin:0">' + (f.id ? 'Sửa lịch' : q ? 'Đặt nhanh' : 'Đặt lịch mới') + '</h3><button class="btn sm ghost" data-f="close" aria-label="Đóng">' + ic('close') + '</button></div>');
  if (!f.id) o.push('<div class="f-mode"><span class="seg" role="group" aria-label="Kiểu đặt"><button type="button" data-f="mode" data-m="chi" class="' + (q ? '' : 'on') + '" aria-pressed="' + !q + '">Chọn ngày giờ</button><button type="button" data-f="mode" data-m="nhanh" class="' + (q ? 'on' : '') + '" aria-pressed="' + q + '">Đặt nhanh · ngay</button></span></div>');
  /* khách */
  o.push('<div class="g2"><div class="fld"><label class="lbl" for="f-sdt">Số điện thoại</label><input id="f-sdt" inputmode="tel" value="' + esc(f.sdt) + '" autocomplete="off" placeholder="0xxx xxx xxx"></div>'
    + '<div class="fld"><label class="lbl" for="f-ten">Tên khách</label><input id="f-ten" value="' + esc(f.ten) + '" autocomplete="off" placeholder="VD: Chị Lan" role="combobox" aria-autocomplete="list" aria-controls="f-goiy" aria-expanded="false"></div></div>');
  o.push('<div id="f-goiy" class="goiy" role="listbox" aria-label="Khách đã lưu"></div><div id="f-kh"></div>');
  /* dịch vụ */
  if (q && !f.all) {
    o.push('<div class="lbl" style="margin-top:6px">Dịch vụ hay làm (chạm để chọn)</div><div class="svc-grp">' + dvHay().map(r => svcBtn(r, f)).join('') + '</div>'
      + '<button type="button" class="btn sm" data-f="all" style="margin-bottom:6px">Xem tất cả dịch vụ</button>');
  } else {
    o.push('<div class="lbl" style="margin-top:6px">Dịch vụ (chạm để chọn)</div>');
    fGroups().forEach(gr => { o.push('<div class="svc-grp"><span class="lbl" style="font-size:11.5px">' + esc(gr.g) + '</span>' + gr.items.map(r => svcBtn(r, f)).join('') + '</div>'); });
  }
  /* thời gian */
  if (q) {
    o.push('<div class="lbl" style="margin-top:6px">Khi nào?</div><div class="nvchips">' + [[0, 'Ngay bây giờ'], [30, '+30 phút'], [60, '+1 giờ']].map(x => '<button type="button" class="nvc' + (f.qk === x[0] ? ' on' : '') + '" data-qk="' + x[0] + '" aria-pressed="' + (f.qk === x[0]) + '">' + x[1] + '</button>').join('') + '</div>');
  } else {
    o.push('<div class="lbl" style="margin-top:10px">Chọn ngày</div><div class="days" id="f-days" role="group" aria-label="Chọn ngày"></div>'
      + '<div class="days-leg"><span><i class="dot ok"></i>còn giờ</span><span><i class="dot full"></i>hết giờ</span><span><i class="dot off"></i>tiệm nghỉ</span>' + oNgay('f-ngay', f.ngay, 'Ngày khác') + '</div>');
    o.push('<div class="lbl" style="margin-top:10px">Giờ bắt đầu</div><div id="f-slots"></div>');
  }
  /* nhân viên */
  o.push('<div class="lbl" style="margin-top:10px">Nhân viên</div><div class="nvchips" id="f-nvs">' + nvChip('', 'Tự chọn', '', f) + nvActive().map(n => nvChip(n.id, n.ten, nvMau(n), f)).join('') + '</div>');
  o.push('<div class="g2" style="margin-top:10px"><div class="fld"><label class="lbl">Khách nam</label><label style="display:flex;align-items:center;gap:8px;min-height:44px"><input type="checkbox" id="f-nam"' + (f.nam ? ' checked' : '') + ' style="width:22px;height:22px"> Phụ thu ' + d0(cfg().phuNam) + '</label></div>'
    + (q ? '' : '<div class="fld"><label class="lbl" for="f-nguon">Khách biết qua</label><select id="f-nguon">' + (cfg().nguon || []).map(x => '<option' + (x === f.nguon ? ' selected' : '') + '>' + esc(x) + '</option>').join('') + '</select></div>') + '</div>');
  o.push('<div class="g2">' + (q ? '' : '<div class="fld"><label class="lbl" for="f-giam">Giảm giá thêm (đ)</label><input id="f-giam" inputmode="numeric" value="' + fmtMoney(f.giam) + '"></div>')
    + '<div class="fld"' + (q ? ' style="grid-column:1/-1"' : '') + '><label class="lbl" for="f-ghi">Ghi chú</label><input id="f-ghi" value="' + esc(f.ghi) + '" placeholder="VD: dị ứng, thích nhẹ tay…"></div></div>');
  o.push('<div id="f-sum"></div><div id="f-res"></div>');
  o.push('<div class="row f-acts" style="margin-top:10px"><button class="btn pri" data-f="save" id="f-save">' + ic('check') + ' ' + (f.id ? 'Lưu thay đổi' : q ? 'Lưu và đặt' : 'Lưu lịch') + '</button><button class="btn" data-f="close">Bỏ qua</button></div></div>');
  side.innerHTML = o.join('');
  if ($('f-giam')) bindMoney($('f-giam'), v => { f.giam = v; fSum(); });
  fKhach(); fQuick(); fSlots(); fSum();
}
/* chế độ đặt nhanh: tự lấy giờ trống gần nhất sau "ngay / +30 / +60 phút" */
function fQuick() {
  const f = L.form; if (!f || f.mode !== 'nhanh' || f.qk == null) return;
  f.ngay = today();
  if (!f.dvs.length || !(dvTong(f.dvs).ph > 0)) { f.bd = null; return; }
  const lim = nowMin() + f.qk;
  const x = dsGio({ ngay: f.ngay, dvs: f.dvs, nv: f.nv, boQua: f.id }).find(x => x.ok && x.bd >= lim);
  f.bd = x ? x.bd : null;
}
/* tình trạng cả ngày cho dải ngày: ok còn giờ · full hết giờ · off tiệm nghỉ */
function fNgayKQ(d) {
  const f = L.form;
  if (!gioMo(d)) return 'off';
  if (!f.dvs.length || !(dvTong(f.dvs).ph > 0)) return '';
  return fGio(d).some(x => x.ok) ? 'ok' : 'full';
}
function fDays() {
  const f = L.form, box = $('f-days'); if (!box) return;
  let st = today(); if (f.ngay < st) st = f.ngay; else if (f.ngay > addDays(st, 20)) st = addDays(f.ngay, -3);
  let h = '';
  for (let i = 0; i < 21; i++) {
    const d = addDays(st, i), k = fNgayKQ(d);
    h += '<button type="button" class="dchip' + (d === f.ngay ? ' on' : '') + (k ? ' ' + k : '') + '" data-d="' + d + '" aria-pressed="' + (d === f.ngay) + '" aria-label="' + esc(ngayDai(d)) + (k === 'ok' ? ', còn giờ' : k === 'full' ? ', hết giờ' : k === 'off' ? ', tiệm nghỉ' : '') + '"><small>' + (d === today() ? 'Nay' : TH[dow(d)]) + '</small><b>' + (+d.slice(8)) + '</b><i></i></button>';
  }
  box.innerHTML = h;
  const on = box.querySelector('.on');
  if (on) box.scrollLeft = Math.max(0, on.offsetLeft - box.clientWidth / 2 + on.offsetWidth / 2);
}
/* giờ trống sớm nhất trong 30 ngày tới theo dịch vụ + nhân viên đang chọn */
function fSomNhat() {
  const f = L.form; if (!f.dvs.length || !(dvTong(f.dvs).ph > 0)) return null;
  for (let i = 0; i <= 30; i++) {
    const d = addDays(today(), i), x = dsGio({ ngay: d, dvs: f.dvs, nv: f.nv, boQua: f.id }).find(x => x.ok);
    if (x) return { ngay: d, bd: x.bd };
  }
  return null;
}
function fSlots() {
  const f = L.form, box = $('f-slots'); if (!box) return;
  fDays();
  if (f.bd != null && !f.dvs.length) { box.innerHTML = '<div class="f-pick">Đã chạm giờ <b>' + hm(f.bd) + '</b>' + (f.nv ? ' · ' + esc(nvTen(f.nv)) : '') + '. Chọn dịch vụ để kiểm tra giờ này còn chỗ không.</div>'; return; }
  if (!f.dvs.length) { box.innerHTML = '<p class="help">Chọn dịch vụ trước để xem các giờ còn trống.</p>'; return; }
  if (!(dvTong(f.dvs).ph > 0)) { box.innerHTML = '<div class="note err">Dịch vụ đã chọn chưa có thời lượng nên chưa đặt được. Vào mục Dịch vụ để khai báo phút.</div>'; return; }
  if (!gioMo(f.ngay)) { box.innerHTML = '<div class="note warn">Tiệm nghỉ ngày này. Chọn ngày khác trong dải ngày phía trên.</div>'; return; }
  /* giờ đã qua trong hôm nay thì ẩn hẳn cho đỡ rối */
  const ds = fGio(f.ngay).filter(x => x.ok || x.why !== 'Giờ này đã qua.');
  const co = ds.filter(x => x.ok).length, sn = fSomNhat();
  let h = '';
  if (sn) h += '<button type="button" class="early" data-f="early">' + ic('clock') + ' Giờ sớm nhất: <b>' + (sn.ngay === today() ? 'hôm nay' : sn.ngay === addDays(today(), 1) ? 'ngày mai' : TH[dow(sn.ngay)] + ' ' + dmShort(sn.ngay)) + ' lúc ' + hm(sn.bd) + '</b></button>';
  [0, 1, 2].forEach(b => {
    const it = ds.filter(x => buoiCua(x.bd) === b); if (!it.length) return;
    h += '<div class="lbl slot-h">' + BUOI[b] + '</div><div class="slots">' + it.map(x => '<button type="button" class="slot' + (x.ok ? '' : ' full') + (f.bd === x.bd ? ' sel' : '') + '" data-t="' + x.bd + '" data-why="' + esc(x.why) + '"' + (x.ok ? '' : ' aria-disabled="true"') + ' aria-label="' + hm(x.bd) + (x.ok ? ', còn chỗ' : ', ' + esc(x.why)) + '">' + hm(x.bd) + (x.ok ? '' : '<em>' + whyNgan(x.why) + '</em>') + '</button>').join('') + '</div>';
  });
  h += '<p class="help slot-why" id="f-why" role="status">' + (co ? co + ' giờ còn chỗ. Giờ gạch ngang là đã kín; chạm vào để xem lý do.' : 'Ngày này không còn giờ trống. Chọn ngày khác' + (f.nv ? ' hoặc đổi sang “Tự chọn”' : '') + (sn ? ', hoặc bấm “Giờ sớm nhất”.' : '.')) + '</p>';
  box.innerHTML = h;
}
/* ô nét đứt trên lịch ngày cho giờ đang đặt */
function fGhost() {
  document.querySelectorAll('.tl .ghost').forEach(e => e.remove());
  const f = L.form; if (!f || f.bd == null || L.view !== 'day' || f.ngay !== L.ngay) return;
  const h = gioMo(f.ngay); if (!h) return;
  let nv = f.nv;
  if (!nv && f.dvs.length) { const k = fKiem(f); if (k.ok) nv = chonNv(f.ngay, k.nvOk); }
  const col = nv && document.querySelector('.tl .col[data-nv="' + CSS.escape(nv) + '"]'); if (!col) return;
  const ph = dvTong(f.dvs).ph || (cfg().buoc || 15), px = PXH(), d = document.createElement('div');
  d.className = 'ghost'; d.style.top = Math.round((f.bd - h.mo) / 60 * px) + 'px'; d.style.height = Math.max(24, Math.round(ph / 60 * px)) + 'px';
  d.textContent = hm(f.bd) + ' · đang đặt'; col.appendChild(d);
}
function fSum() {
  const f = L.form, box = $('f-sum'); if (!box) return;
  const t = dvTong(f.dvs), g = tinhGia({ dvs: f.dvs, ngay: f.ngay, bd: f.bd, nam: f.nam, giam: f.giam });
  let r = '';
  if (f.dvs.length) {
    r = '<div class="sumbox"><div><span>Thời lượng</span><span>' + t.ph + ' phút' + (t.don ? ' + dọn ' + t.don : '') + (f.bd != null && t.ph ? ' (' + hm(f.bd) + ' → ' + hm(f.bd + t.ph) + ')' : '') + '</span></div>'
      + '<div><span>Dịch vụ</span><span>' + d0(g.goc) + '</span></div>'
      + (g.kgv ? '<div style="color:var(--green)"><span>Khung giờ vàng −' + esc(cfg().kgv.pct) + '%</span><span>−' + d0(g.kgv) + '</span></div>' : '')
      + (g.phuNam ? '<div><span>Phụ thu khách nam</span><span>+' + d0(g.phuNam) + '</span></div>' : '')
      + (g.giam ? '<div><span>Giảm thêm</span><span>−' + d0(g.giam) + '</span></div>' : '')
      + '<div class="tot"><span>Tổng cộng</span><span>' + d0(g.tong) + '</span></div></div>';
  }
  box.innerHTML = r;
  const res = $('f-res');
  if (res) {
    if (f.bd != null && f.dvs.length) { const k = fKiem(f); res.innerHTML = k.ok ? '<div class="alert al-good">Còn chỗ lúc ' + hm(f.bd) + ': ' + k.nvOk.length + ' nhân viên có thể nhận' + (f.nv ? '' : ' (sẽ giao cho ' + esc(nvTen(chonNv(f.ngay, k.nvOk))) + ')') + '.</div>' : '<div class="alert al-bad">' + esc(k.why) + '</div>'; }
    else if (f.mode === 'nhanh' && f.qk != null && f.dvs.length && dvTong(f.dvs).ph > 0) res.innerHTML = '<div class="alert al-warn">Hôm nay không còn giờ trống từ lúc này. Thử “+1 giờ”, đổi nhân viên hoặc chuyển sang “Chọn ngày giờ”.</div>';
    else res.innerHTML = '';
  }
}
/* khách của form: theo số điện thoại; khách chưa có số thì theo hồ sơ đã chọn, để không tạo trùng */
function khachCuaForm(f) {
  const k = timKhachSdt(f.sdt); if (k) return k;
  const c = state.khach[f.khId];
  return c && !String(c.sdt || '').replace(/\D/g, '') && c.ten === f.ten ? c : null;
}
/* ---- gợi ý khách đã lưu khi gõ tên (không cần dấu) ---- */
const GY = { ds: [], i: -1, them: 0 };
const GY_MAX = 6;
/* ưu tiên: tên bắt đầu bằng chữ đã gõ → một từ trong tên bắt đầu bằng chữ đó → chứa ở giữa (từ 2 chữ) */
function goiYKhach(q) {
  const gon = s => noAcc(s).trim().replace(/\s+/g, ' ');
  const k = gon(q); if (!k) return [];
  const out = [];
  khList().forEach(c => {
    const t = gon(c.ten);
    const h = t.indexOf(k) === 0 ? 0 : (' ' + t).indexOf(' ' + k) >= 0 ? 1 : k.length > 1 && t.indexOf(k) >= 0 ? 2 : -1;
    if (h >= 0) out.push({ c: c, h: h });
  });
  return out.sort((a, b) => a.h - b.h || (a.c.ten || '').localeCompare(b.c.ten || '', 'vi')).map(x => x.c);
}
function fVeGoiY() {
  const box = $('f-goiy'), o = $('f-ten'); if (!box || !o) return;
  box.innerHTML = GY.ds.map((c, i) => '<button type="button" tabindex="-1" role="option" id="gy-' + i + '" class="gy' + (i === GY.i ? ' on' : '') + '" aria-selected="' + (i === GY.i) + '" data-kh="' + esc(c.id) + '"><b>' + esc(c.ten) + '</b><span>' + esc(c.sdt || 'chưa có số') + '</span></button>').join('')
    + (GY.them ? '<div class="help gy-more">Còn ' + GY.them + ' khách nữa, gõ thêm chữ để lọc.</div>' : '');
  o.setAttribute('aria-expanded', String(GY.ds.length > 0));
  if (GY.i >= 0) o.setAttribute('aria-activedescendant', 'gy-' + GY.i); else o.removeAttribute('aria-activedescendant');
}
function fMoGoiY() {
  const a = goiYKhach($('f-ten').value);
  GY.ds = a.slice(0, GY_MAX); GY.them = a.length - GY.ds.length; GY.i = -1;
  fVeGoiY();
}
function fDongGoiY() { GY.ds = []; GY.them = 0; GY.i = -1; fVeGoiY(); }
function fChonKhach(id) {
  const c = state.khach[id], f = L.form; if (!c || !f) return;
  f.khId = c.id; f.ten = c.ten; f.sdt = c.sdt || '';
  f.goiY = { ten: f.ten, sdt: f.sdt };
  $('f-ten').value = f.ten; $('f-sdt').value = f.sdt;
  fDongGoiY(); fKhach();
}
/* gõ lại tên sau khi đã chọn gợi ý: bỏ số điện thoại tự điền, tránh gắn nhầm khách */
function fGoTen() {
  const f = L.form;
  f.ten = $('f-ten').value.trim();
  if (f.goiY && f.ten !== f.goiY.ten) {
    if ($('f-sdt').value.trim() === f.goiY.sdt) { $('f-sdt').value = ''; f.sdt = ''; }
    f.khId = ''; f.goiY = null; fKhach();
  }
  fMoGoiY();
}
function fKhach() {
  const f = L.form, box = $('f-kh'); if (!box) return;
  const k = khachCuaForm(f);
  if (!k) { box.innerHTML = ''; f.khId = ''; return; }
  f.khId = k.id;
  const du = soDuThe(k.id), n = lichList().filter(b => b.khId === k.id && b.tt === 'xong').length;
  box.innerHTML = '<div class="help" style="margin:-2px 0 6px">Khách quen: <b>' + esc(k.ten) + '</b> · đã làm ' + n + ' lần' + (du > 0 ? ' · thẻ còn ' + d0(du) : '') + (k.ghi ? ' · ' + esc(k.ghi) : '') + '</div>';
}
function fLuu() {
  const f = L.form; if (!f) return;
  f.ten = $('f-ten').value.trim(); f.sdt = $('f-sdt').value.trim(); f.ghi = $('f-ghi').value.trim();
  if (!f.ten && !f.sdt) { toast('Hãy nhập tên hoặc số điện thoại khách.', 'err'); $('f-ten').focus(); return; }
  if (!f.dvs.length) { toast('Chưa chọn dịch vụ.', 'err'); return; }
  if (f.bd == null) { toast('Chưa chọn giờ bắt đầu.', 'err'); return; }
  const k = fKiem(f);
  if (!k.ok) { toast(k.why, 'err'); fSlots(); fSum(); return; }
  const nvId = f.nv || chonNv(f.ngay, k.nvOk), t = dvTong(f.dvs);
  const quen = khachCuaForm(f);
  if (quen && f.sdt && !quen.sdt) quen.sdt = f.sdt;
  const khId = quen && !f.sdt ? quen.id : khachLuu(f.ten, f.sdt);
  const g = tinhGia({ dvs: f.dvs, ngay: f.ngay, bd: f.bd, nam: f.nam, giam: f.giam });
  const old = f.id ? state.lich[f.id] : null;
  const b = Object.assign(old || { tt: 'dat', tao: new Date().toISOString() }, {
    id: f.id || uid('l'), khId: khId, kh: { ten: f.ten || (state.khach[khId] && state.khach[khId].ten) || 'Khách', sdt: f.sdt },
    ngay: f.ngay, bd: f.bd, dvs: f.dvs.slice(), nv: nvId, nam: f.nam ? 1 : 0, giam: f.giam || 0, nguon: f.nguon, ghi: f.ghi,
    ph: t.ph, don: t.don, giuong: t.giuong ? 1 : 0, gia: g
  });
  state.lich[b.id] = b; save();
  L.form = null; L.sel = b.id; L.ngay = b.ngay;
  toast('Đã lưu lịch ' + hm(b.bd) + ' · ' + b.kh.ten + ' · ' + nvTen(b.nv), 'ok');
  renderAll();
}

/* ---------- CHI TIẾT & TRẠNG THÁI ---------- */
function renderChiTiet() {
  const b = state.lich[L.sel], side = $('lich-side');
  if (!b) { L.sel = null; side.innerHTML = ''; side.style.display = 'none'; return; }
  const g = bkGia(b), nv = nvById(b.nv), du = b.khId ? soDuThe(b.khId) : 0;
  const o = ['<div class="card" style="margin:0"><div class="c-head" style="margin-bottom:6px"><h3 style="margin:0">' + esc(khTen(b)) + '</h3><button class="btn sm ghost" data-c="close" aria-label="Đóng">' + ic('close') + '</button></div>'];
  o.push('<p style="margin:0 0 6px">' + ttBadge(b.tt) + ' &nbsp;' + ngayDai(b.ngay) + ' · <b>' + hm(b.bd) + '–' + hm(bkEnd(b)) + '</b></p>');
  if (b.kh && b.kh.sdt) o.push('<p style="margin:0 0 6px"><a href="tel:' + esc(String(b.kh.sdt).replace(/\s/g, '')) + '">' + ic('user', 'sm') + ' ' + esc(b.kh.sdt) + '</a>' + (b.nguon ? ' · ' + esc(b.nguon) : '') + '</p>');
  o.push('<table class="d" style="margin:6px 0"><tbody>' + b.dvs.map(id => '<tr><td>' + esc(tenDv(id)) + '</td><td class="num">' + (V[id] ? d0(V[id].gb) : '') + '</td></tr>').join('') + '</tbody></table>');
  o.push('<div class="sumbox">' + (g.kgv ? '<div style="color:var(--green)"><span>Khung giờ vàng</span><span>−' + d0(g.kgv) + '</span></div>' : '') + (g.phuNam ? '<div><span>Phụ thu khách nam</span><span>+' + d0(g.phuNam) + '</span></div>' : '') + (g.giam ? '<div><span>Giảm thêm</span><span>−' + d0(g.giam) + '</span></div>' : '') + '<div class="tot"><span>Thành tiền</span><span>' + d0(g.tong) + '</span></div></div>');
  o.push('<p style="margin:0 0 6px"><span class="nvdot" style="background:' + nvMau(nv) + '"></span><b>' + esc(nvTen(b.nv)) + '</b>' + (b.nam ? ' · khách nam' : '') + '</p>');
  if (b.ghi) o.push('<p class="help" style="margin:0 0 6px">Ghi chú: ' + esc(b.ghi) + '</p>');
  if (b.tt === 'xong' && b.thu) o.push('<div class="alert al-good">Đã thu ' + d0(b.thu.gia) + ' (' + ({ tm: 'tiền mặt', ck: 'chuyển khoản', the: 'trừ thẻ' }[b.thu.pt] || '') + ')' + (b.thu.tip ? ' · tip ' + d0(b.thu.tip) : '') + '<br>Hoa hồng ' + d0(b.thu.hoaHong) + '</div>');
  const A = [];
  if (b.tt === 'dat') { A.push(['den', 'Khách đã đến', 'pri']); A.push(['lam', 'Bắt đầu làm', '']); A.push(['vang', 'Khách không đến', '']); A.push(['huy', 'Huỷ lịch', 'danh']); }
  else if (b.tt === 'den') { A.push(['lam', 'Bắt đầu làm', 'pri']); A.push(['huy', 'Huỷ lịch', 'danh']); }
  else if (b.tt === 'lam') { A.push(['pay', 'Hoàn tất & thu tiền', 'pri']); }
  else if (b.tt === 'xong') { A.push(['mo', 'Mở lại', '']); }
  else { A.push(['kp', 'Khôi phục lịch', 'pri']); }
  if (L.pay && L.pay.id === b.id && b.tt === 'lam') {
    const p = L.pay;
    o.push('<div class="eform" style="margin:8px 0"><div class="lbl">Cách thanh toán</div><div class="seg" style="width:100%">' + [['tm', 'Tiền mặt'], ['ck', 'Chuyển khoản'], ['the', 'Thẻ' + (du ? ' (' + trM(du) + ')' : '')]].map(x => '<button data-pt="' + x[0] + '" style="flex:1" class="' + (p.pt === x[0] ? 'on' : '') + '">' + x[1] + '</button>').join('') + '</div>'
      + '<div class="fld" style="margin-top:8px"><label class="lbl" for="p-tip">Tiền tip cho nhân viên (nếu có)</label><input id="p-tip" inputmode="numeric" value="' + fmtMoney(p.tip) + '"></div>'
      + '<div class="row" style="margin-top:8px"><button class="btn pri" data-c="paydone">' + ic('check') + ' Xác nhận đã thu ' + d0(g.tong) + '</button><button class="btn" data-c="paycancel">Quay lại</button></div></div>');
  } else {
    o.push('<div class="row" style="gap:6px;margin-top:6px">' + A.map(a => '<button class="btn' + (a[2] === 'pri' ? ' pri' : a[2] === 'danh' ? ' danger' : '') + '" data-st="' + a[0] + '">' + a[1] + '</button>').join('') + '</div>');
    if (b.tt !== 'xong') o.push('<div class="row" style="gap:6px;margin-top:8px"><button class="btn sm" data-c="edit">' + ic('edit') + ' Sửa / dời giờ</button><button class="btn sm danger" data-c="del">' + ic('trash') + ' Xoá hẳn</button></div>');
  }
  o.push('</div>');
  side.innerHTML = o.join('');
  if ($('p-tip')) bindMoney($('p-tip'), v => { L.pay.tip = v; });
}
function doiTT(st) {
  const b = state.lich[L.sel]; if (!b) return;
  if (st === 'pay') { L.pay = { id: b.id, pt: 'tm', tip: 0 }; renderChiTiet(); return; }
  if (st === 'mo') { ask('Mở lại lịch này?', '<p>Khoản thu, hoa hồng và (nếu có) khoản trừ thẻ của lịch này sẽ bị gỡ. Lịch quay về “Đang làm”.</p>', 'Mở lại', () => { datTrangThai(b.id, 'lam'); renderAll(); toast('Đã mở lại lịch.', 'ok'); }); return; }
  if (st === 'kp') {
    const k = kiemTra({ ngay: b.ngay, bd: b.bd, dvs: b.dvs, nv: b.nv, boQua: b.id, lui: true });
    if (!k.ok) { toast('Không khôi phục được: ' + k.why + ' Hãy bấm Sửa để dời giờ.', 'err'); return; }
    datTrangThai(b.id, 'dat'); renderAll(); toast('Đã khôi phục lịch.', 'ok'); return;
  }
  if (st === 'huy' || st === 'vang') { ask(st === 'huy' ? 'Huỷ lịch này?' : 'Đánh dấu khách không đến?', '<p>Giờ này sẽ được trả lại cho khách khác đặt. Bạn có thể khôi phục lại sau.</p>', 'Đồng ý', () => { datTrangThai(b.id, st); renderAll(); toast('Đã cập nhật lịch.', 'ok'); }, true); return; }
  datTrangThai(b.id, st); renderAll();
}

/* ---------- ô chọn ngày ---------- */
function oNgay(id, v, label) {
  return '<span class="dtbox">' + ic('cal') + '<span aria-hidden="true">' + TH[dow(v)] + ', ' + dmy(v) + '</span><input type="date" id="' + id + '" value="' + esc(v) + '"' + (label ? ' aria-label="' + label + '"' : '') + '></span>';
}

/* ---------- sự kiện ---------- */
(function () {
  const sec = $('s-lich');
  sec.addEventListener('click', e => {
    const t = e.target;
    let el;
    /* bấm vào đâu trên ô ngày cũng mở bảng chọn ngày */
    if (t.matches('.dtbox input')) { try { t.showPicker(); } catch (err) { } return; }
    if ((el = t.closest('[data-op]'))) { e.preventDefault(); const b = state.lich[el.dataset.op]; if (b) { L.ngay = b.ngay; L.form = null; L.sel = b.id; renderLich(); } return; }
    if ((el = t.closest('#lich-bar [data-a]'))) {
      const a = el.dataset.a, step = L.view === 'day' ? 1 : 7;
      if (a === 'prev') L.ngay = L.view === 'month' ? doiThang(L.ngay, -1) : addDays(L.ngay, -step); else if (a === 'next') L.ngay = L.view === 'month' ? doiThang(L.ngay, 1) : addDays(L.ngay, step); else if (a === 'today') L.ngay = today();
      else if (a === 'new') { moForm({ ngay: L.ngay }); return; }
      else if (a === 'quick') { L.view = 'day'; moForm({ quick: 1 }); return; }
      L.sel = null; L.form = null; renderLich(); return;
    }
    if ((el = t.closest('#lich-bar [data-v]'))) { L.view = el.dataset.v; L._cuon = null; renderLich(); return; }
    if (t.closest('#lich-xls')) { xuatLichXls(); return; }
    if ((el = t.closest('[data-loc]'))) { L.loc = el.dataset.loc; renderLich(); return; }
    if ((el = t.closest('.mcell[data-d]'))) { L.ngay = el.dataset.d; L.view = 'day'; L._cuon = null; L.sel = null; L.form = null; renderLich(); return; }
    if ((el = t.closest('.heat td.hc[data-d]'))) { const d = el.dataset.d, h0 = +el.dataset.h; L.ngay = d; L.view = 'day'; L._cuon = null; moForm({ ngay: d, bd: gioTuO(d, h0) }); return; }
    if ((el = t.closest('.bk[data-b], tr[data-b]'))) { L.form = null; L.pay = null; L.sel = el.dataset.b; L.ngay = state.lich[L.sel] ? state.lich[L.sel].ngay : L.ngay; renderLich(); return; }
    if ((el = t.closest('.tl .col[data-nv]'))) {
      const r = el.getBoundingClientRect(), h = gioMo(L.ngay); if (!h) return;
      const st = cfg().buoc || 15, y = e.clientY - r.top;
      let m = h.mo + Math.floor(y / PXH() * 60 / st) * st;
      moForm({ ngay: L.ngay, bd: m, nv: el.dataset.nv }); return;
    }
    /* form */
    if ((el = t.closest('[data-kh]'))) { fChonKhach(el.dataset.kh); return; }
    if ((el = t.closest('[data-f]'))) {
      const a = el.dataset.f, f = L.form;
      if (a === 'close') { L.form = null; renderLich(); }
      else if (a === 'save') fLuu();
      else if (a === 'mode') { fSync(); f.mode = el.dataset.m; if (f.mode === 'nhanh') { f.qk = f.qk == null ? 0 : f.qk; f.ngay = today(); L.ngay = f.ngay; f.bd = null; } renderLich(); }
      else if (a === 'all') { fSync(); f.all = 1; renderForm(); }
      else if (a === 'early') { const s = fSomNhat(); if (s) { f.ngay = s.ngay; L.ngay = s.ngay; f.bd = s.bd; fSync(); renderLich(); } }
      return;
    }
    if ((el = t.closest('#lich-back'))) { L.form = null; L.sel = null; L.pay = null; renderLich(); return; }
    if ((el = t.closest('[data-qk]'))) { const f = L.form; f.qk = +el.dataset.qk; fQuick(); L.ngay = f.ngay; fSync(); renderLich(); return; }
    if ((el = t.closest('.nvc[data-nv]'))) {
      const f = L.form; f.nv = el.dataset.nv; fSync();
      const k = f.bd != null && f.dvs.length ? fKiem(f) : null;
      if (k && !k.ok) f.bd = null;
      if (f.mode === 'nhanh') fQuick();
      renderForm(); fGhost(); return;
    }
    if ((el = t.closest('.dchip[data-d]'))) { const f = L.form; fSync(); f.ngay = el.dataset.d; L.ngay = f.ngay; f.bd = null; renderLich(); return; }
    if ((el = t.closest('[data-svc]'))) {
      const f = L.form, i = f.dvs.indexOf(el.dataset.svc);
      if (i >= 0) f.dvs.splice(i, 1); else f.dvs.push(el.dataset.svc);
      el.classList.toggle('on', i < 0);
      const k = f.bd != null ? fKiem(f) : null;
      if (k && !k.ok) f.bd = null;
      if (f.mode === 'nhanh') fQuick();
      fSlots(); fSum(); fGhost(); return;
    }
    if ((el = t.closest('.slot[data-t]'))) {
      if (el.classList.contains('full')) { const w = $('f-why'); if (w) { w.innerHTML = '<b>' + hm(+el.dataset.t) + ' không đặt được:</b> ' + esc(el.dataset.why || 'Giờ này đã đủ chỗ.'); w.classList.add('bad'); } return; }
      L.form.bd = +el.dataset.t; fSlots(); fSum(); fGhost(); return;
    }
    /* chi tiết */
    if ((el = t.closest('[data-st]'))) { doiTT(el.dataset.st); return; }
    if ((el = t.closest('[data-pt]'))) { L.pay.pt = el.dataset.pt; renderChiTiet(); return; }
    if ((el = t.closest('[data-c]'))) {
      const c = el.dataset.c, b = state.lich[L.sel];
      if (c === 'close') { L.sel = null; L.pay = null; renderLich(); }
      else if (c === 'edit') moSua(L.sel);
      else if (c === 'paycancel') { L.pay = null; renderChiTiet(); }
      else if (c === 'paydone') { if (datTrangThai(b.id, 'xong', { pt: L.pay.pt, tip: L.pay.tip || 0 })) { L.pay = null; renderAll(); toast('Đã hoàn tất và ghi nhận doanh thu.', 'ok'); } }
      else if (c === 'del') ask('Xoá hẳn lịch này?', '<p>Lịch sẽ biến mất khỏi sổ, không khôi phục được. Nếu chỉ không đến thì nên dùng “Huỷ lịch”.</p>', 'Xoá hẳn', () => { delete state.lich[b.id]; save(); L.sel = null; renderAll(); toast('Đã xoá lịch.', 'ok'); }, true);
    }
  });
  sec.addEventListener('input', e => { if (L.form && e.target.id === 'f-ten') fGoTen(); });
  sec.addEventListener('focusin', e => { if (L.form && e.target.id === 'f-ten' && !L.form.khId) fMoGoiY(); });
  sec.addEventListener('focusout', e => { if (e.target.id === 'f-ten') fDongGoiY(); });
  /* giữ con trỏ trong ô tên khi chạm vào danh sách, để danh sách không đóng trước khi nhận cú chạm */
  sec.addEventListener('mousedown', e => { if (e.target.closest('#f-goiy')) e.preventDefault(); });
  sec.addEventListener('keydown', e => {
    if (e.target.id !== 'f-ten' || !GY.ds.length || e.isComposing) return;
    const n = GY.ds.length;
    if (e.key === 'ArrowDown') GY.i = (GY.i + 1) % n;
    else if (e.key === 'ArrowUp') GY.i = GY.i <= 0 ? n - 1 : GY.i - 1;
    else if (e.key === 'Enter' && GY.i >= 0) { e.preventDefault(); fChonKhach(GY.ds[GY.i].id); return; }
    else if (e.key === 'Escape') { e.stopPropagation(); fDongGoiY(); return; }
    else return;
    e.preventDefault(); fVeGoiY();
  });
  sec.addEventListener('change', e => {
    const t = e.target, f = L.form;
    if (t.id === 'lich-dt') { if (t.value) { L.ngay = t.value; L.sel = null; L.form = null; renderLich(); } return; }
    if (!f) return;
    if (t.id === 'f-ngay') { if (t.value) { f.ngay = t.value; L.ngay = t.value; f.bd = null; L.sel = null; renderLich(); } }
    else if (t.id === 'f-nv') { f.nv = t.value; const k = f.bd != null ? fKiem(f) : null; if (k && !k.ok) f.bd = null; fSlots(); fSum(); }
    else if (t.id === 'f-nam') { f.nam = t.checked ? 1 : 0; fSum(); }
    else if (t.id === 'f-nguon') f.nguon = t.value;
    else if (t.id === 'f-sdt') { f.sdt = t.value.trim(); const k = timKhachSdt(f.sdt); if (k && !$('f-ten').value.trim()) { $('f-ten').value = k.ten; f.ten = k.ten; } fKhach(); }
    else if (t.id === 'f-ten') f.ten = t.value.trim();
  });
  sec.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.chip[data-loc], .tl .bk[data-b]')) { e.preventDefault(); e.target.click(); } });
})();
function xuatLichXls() {
  const wk = monday(L.ngay), rows = [['Ngày', 'Giờ bắt đầu', 'Giờ xong', 'Khách', 'SĐT', 'Dịch vụ', 'Nhân viên', 'Thành tiền', 'Trạng thái', 'Nguồn', 'Ghi chú']];
  const ds = []; for (let i = 0; i < 7; i++) ds.push(addDays(wk, i));
  ds.forEach(d => lichNgay(d).forEach(b => rows.push([dmy(b.ngay), hm(b.bd), hm(bkEnd(b)), khTen(b), (b.kh && b.kh.sdt) || '', dvNgan(b), nvTen(b.nv), bkGia(b).tong, TT[b.tt] ? TT[b.tt].t : b.tt, b.nguon || '', b.ghi || ''])));
  XLS(xlsName('Lich tuan ' + dmShort(ds[0]).replace('/', '-')), [{ name: 'Lich tuan', rows: rows }]);
}

/* Nhận ngữ cảnh từ trang khác (chọn lịch, mở form đặt lịch…) */
function onHandoff(h) {
  if (h.ngay) L.ngay = h.ngay;
  if (h.sel) { L.sel = h.sel; L.form = null; }
  if (h.form) moForm(h.form);
}
