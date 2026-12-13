'use strict';
/* Động cơ đặt lịch: ca làm, giường, giá, xung đột */
/* ================= ĐỘNG CƠ ĐẶT LỊCH ================= */
const HOLD = b => b.tt !== 'huy' && b.tt !== 'vang';
const nvAll = () => state.nv;
const nvById = id => state.nv.find(n => n.id === id) || null;
const nvActive = () => state.nv.filter(n => !n.off);
const caById = id => cfg().ca.find(c => c.id === id) || null;
const lichList = () => Object.keys(state.lich).map(k => state.lich[k]);
const lichNgay = ngay => lichList().filter(b => b.ngay === ngay).sort((a, b) => a.bd - b.bd);
const ngayNghiTiem = ngay => { const d = pd(ngay); const k = pad(d.getDate()) + '-' + pad(d.getMonth() + 1); return (cfg().nghiLe || []).indexOf(ngay) >= 0 || (cfg().nghiLe || []).indexOf(k) >= 0; };
const gioMo = ngay => { const h = cfg().gio[dow(ngay)]; return (h && h.on && !ngayNghiTiem(ngay)) ? h : null; };

/* ca làm của 1 nhân viên trong 1 ngày: ưu tiên ca đặt riêng cho tuần đó, không có thì lấy ca mặc định theo thứ */
function shiftOf(nv, ngay) {
  if (!nv || (nv.vao && ngay < nv.vao)) return null;
  const d = dow(ngay), wk = state.tuan[monday(ngay)];
  let v;
  if (wk && wk[nv.id] && wk[nv.id][d] != null) v = wk[nv.id][d]; else v = nv.cm[d];
  return v ? caById(v) : null;
}
const nghiCua = (nv, ngay) => state.nghi.find(x => x.nv === nv.id && x.tu <= ngay && ngay <= x.den) || null;

const dvDon = r => (r.don != null && r.don !== '') ? r.don : (cfg().don || 0);
function dvTong(dvs) {
  const its = (dvs || []).map(id => V[id]).filter(Boolean);
  return { its: its, ph: its.reduce((s, r) => s + (+r.ph || 0), 0), don: its.reduce((m, r) => Math.max(m, dvDon(r)), 0), giuong: its.some(r => r.giuong) };
}
const bkPh = b => b.ph != null ? b.ph : dvTong(b.dvs).ph;
const bkDon = b => b.don != null ? b.don : dvTong(b.dvs).don;
const bkEnd = b => b.bd + bkPh(b);
const bkBusy = b => bkEnd(b) + bkDon(b);
const bkGiuong = b => b.giuong != null ? !!b.giuong : dvTong(b.dvs).giuong;

/* ---- giá bán: tổng dịch vụ − khung giờ vàng + phụ thu khách nam − giảm tay ---- */
function ngayLoaiTru(ngay) {
  const d = pd(ngay), k = pad(d.getDate()) + '-' + pad(d.getMonth() + 1);
  return String(cfg().kgv.loai || '').split(/[,\s;]+/).indexOf(k) >= 0;
}
function tinhGia(o) {
  const c = cfg(), its = (o.dvs || []).map(id => V[id]).filter(Boolean);
  const goc = its.reduce((s, r) => s + (r.gb || 0), 0);
  let kgv = 0, kgvAp = false;
  const g = c.kgv;
  if (g && g.on && o.ngay && o.bd != null) {
    const dw = dow(o.ngay);
    if (dw >= g.t1 && dw <= g.t2 && o.bd >= g.tu && o.bd < g.den && !ngayLoaiTru(o.ngay)) {
      its.forEach(r => { if ((r.ph || 0) >= g.phut && (g.nh || []).indexOf(r.nh) >= 0 && !r.them) kgv += Math.round((r.gb || 0) * g.pct / 100); });
      kgvAp = kgv > 0;
    }
  }
  const phuNam = o.nam ? (c.phuNam || 0) : 0;
  const giam = Math.max(0, o.giam || 0);
  return { goc: goc, kgv: kgv, kgvAp: kgvAp, phuNam: phuNam, giam: giam, tong: Math.max(0, goc - kgv + phuNam - giam) };
}
const bkGia = b => b.gia && typeof b.gia === 'object' ? b.gia : tinhGia(b);
const hoaHongBk = (b, nv) => nv ? Math.round((bkGia(b).tong || 0) * (nv.hh || 0) / 100) + (nv.hhLuot || 0) : 0;

/* ---- KIỂM TRA SỨC CHỨA: lõi của việc "đã đủ người thì không cho đặt thêm" ---- */
/* o = {ngay, bd, dvs, nv (id cụ thể hoặc ''), boQua (id lịch đang sửa), lui (cho phép ghi lịch đã qua)} */
function kiemTra(o) {
  const c = cfg(), t = dvTong(o.dvs);
  if (!t.its.length) return { ok: false, why: 'Chưa chọn dịch vụ.', nvOk: [] };
  if (!(t.ph > 0)) return { ok: false, why: 'Dịch vụ đã chọn chưa có thời lượng. Hãy khai báo ở mục Dịch vụ.', nvOk: [] };
  const h = gioMo(o.ngay);
  if (!h) return { ok: false, why: 'Tiệm nghỉ ngày này.', nvOk: [] };
  const kt = o.bd + t.ph, busy = kt + t.don;
  if (o.bd < h.mo) return { ok: false, why: 'Trước giờ mở cửa (' + hm(h.mo) + ').', nvOk: [] };
  if (!c.quaGio && kt > h.dong) return { ok: false, why: 'Làm xong lúc ' + hm(kt) + ', sau giờ đóng cửa ' + hm(h.dong) + '.', nvOk: [] };
  if (!o.lui) {
    const td = today();
    if (o.ngay < td || (o.ngay === td && o.bd < nowMin())) return { ok: false, why: 'Giờ này đã qua.', nvOk: [] };
    if (o.ngay === td && o.bd < nowMin() + (c.truoc || 0)) return { ok: false, why: 'Cần đặt trước ít nhất ' + c.truoc + ' phút.', nvOk: [] };
    if (c.xa > 0 && o.ngay > addDays(td, c.xa)) return { ok: false, why: 'Chỉ nhận đặt trước tối đa ' + c.xa + ' ngày.', nvOk: [] };
  }
  const trongNgay = lichNgay(o.ngay).filter(b => HOLD(b) && b.id !== o.boQua);
  /* nhân viên khả dụng */
  const lyDo = {}, nvOk = [];
  nvActive().forEach(n => {
    if (o.nv && o.nv !== n.id) return;
    const ca = shiftOf(n, o.ngay);
    if (!ca) { lyDo[n.id] = 'không có ca làm'; return; }
    if (nghiCua(n, o.ngay)) { lyDo[n.id] = 'nghỉ phép'; return; }
    if (o.bd < ca.tu || kt > ca.den) { lyDo[n.id] = 'ngoài ca (' + hm(ca.tu) + '–' + hm(ca.den) + ')'; return; }
    if (t.its.some(r => (n.kyKhong || []).indexOf(r.id) >= 0)) { lyDo[n.id] = 'không làm dịch vụ này'; return; }
    const trung = trongNgay.some(b => b.nv === n.id && b.bd < busy && o.bd < bkBusy(b));
    if (trung) { lyDo[n.id] = 'đang bận'; return; }
    nvOk.push(n.id);
  });
  if (!nvOk.length) {
    if (o.nv) { const n = nvById(o.nv); return { ok: false, why: (n ? n.ten : 'Nhân viên') + ' ' + (lyDo[o.nv] || 'không rảnh') + ' giờ này.', nvOk: [], lyDo: lyDo }; }
    const ds = Object.keys(lyDo);
    const conCa = nvActive().some(n => { const ca = shiftOf(n, o.ngay); return ca && !nghiCua(n, o.ngay) && o.bd >= ca.tu && kt <= ca.den; });
    return { ok: false, why: conCa ? 'Đã đủ nhân viên: tất cả đang có khách giờ này.' : (ds.length ? 'Không có nhân viên nào làm ca này.' : 'Chưa có nhân viên nào.'), nvOk: [], lyDo: lyDo };
  }
  /* giường gội */
  if (t.giuong) {
    const giuongBk = trongNgay.filter(b => bkGiuong(b) && b.bd < busy && o.bd < bkBusy(b));
    const pts = [o.bd].concat(giuongBk.map(b => b.bd).filter(x => x > o.bd && x < busy));
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      const dang = giuongBk.filter(b => b.bd <= p && p < bkBusy(b)).length;
      if (dang + 1 > (c.giuong || 0)) return { ok: false, why: 'Hết giường gội lúc ' + hm(p) + ' (' + dang + '/' + c.giuong + ' giường đang dùng).', nvOk: nvOk, lyDo: lyDo };
    }
  }
  return { ok: true, why: '', nvOk: nvOk, lyDo: lyDo };
}
/* chọn tự động: nhân viên ít lịch nhất trong ngày */
function chonNv(ngay, nvOk) {
  const dem = id => lichNgay(ngay).filter(b => HOLD(b) && b.nv === id).length;
  return nvOk.slice().sort((a, b) => dem(a) - dem(b) || state.nv.indexOf(nvById(a)) - state.nv.indexOf(nvById(b)))[0] || '';
}
/* các giờ bắt đầu trong ngày, đánh dấu còn / hết chỗ */
function dsGio(o) {
  const h = gioMo(o.ngay); if (!h) return [];
  const out = [], step = cfg().buoc || 15;
  for (let t = h.mo; t < h.dong; t += step) {
    const r = kiemTra(Object.assign({}, o, { bd: t }));
    out.push({ bd: t, ok: r.ok, why: r.why });
  }
  return out;
}
/* còn trống mỗi giờ (cho cột "Còn trống" và lịch tuần): số nhân viên rảnh, số giường rảnh (nhỏ nhất trong giờ đó) */
function conTrong(ngay, t0, t1) {
  const h = gioMo(ngay); if (!h) return null;
  const a = Math.max(t0, h.mo), b = Math.min(t1, h.dong);
  if (b <= a) return null;
  const trongNgay = lichNgay(ngay).filter(HOLD);
  let minNv = 1e9, minGh = 1e9;
  for (let p = a; p < b; p += 15) {
    let nvR = 0;
    nvActive().forEach(n => {
      const ca = shiftOf(n, ngay);
      if (!ca || nghiCua(n, ngay) || p < ca.tu || p + 15 > ca.den) return;
      if (!trongNgay.some(k => k.nv === n.id && k.bd <= p && p < bkBusy(k))) nvR++;
    });
    const gh = Math.max(0, (cfg().giuong || 0) - trongNgay.filter(k => bkGiuong(k) && k.bd <= p && p < bkBusy(k)).length);
    minNv = Math.min(minNv, nvR); minGh = Math.min(minGh, gh);
  }
  return { nv: minNv, gh: minGh };
}

/* ---- khách hàng & thẻ nạp ---- */
const khList = () => Object.keys(state.khach).map(k => state.khach[k]);
const timKhachSdt = sdt => { const s = String(sdt || '').replace(/\D/g, ''); return s ? khList().find(k => String(k.sdt || '').replace(/\D/g, '') === s) || null : null; };
function soDuThe(khId) {
  return state.the.filter(t => t.kh === khId).reduce((s, t) => s + (t.loai === 'nap' ? (t.so || 0) + (t.tang || 0) : -(t.so || 0)), 0);
}
function khachLuu(ten, sdt) {
  ten = (ten || '').trim(); sdt = (sdt || '').trim();
  let k = timKhachSdt(sdt);
  if (k) { if (ten && !k.ten) k.ten = ten; return k.id; }
  if (!ten && !sdt) return '';
  k = { id: uid('k'), ten: ten || 'Khách', sdt: sdt, ghi: '', tao: today() };
  state.khach[k.id] = k; return k.id;
}
const khTen = b => (b.kh && b.kh.ten) || (state.khach[b.khId] && state.khach[b.khId].ten) || 'Khách';

/* ---- đổi trạng thái lịch ---- */
function datTrangThai(id, tt, extra) {
  const b = state.lich[id]; if (!b) return false;
  if (tt === 'xong') {
    const tong = bkGia(b).tong;
    const pt = (extra && extra.pt) || 'tm';
    if (pt === 'the') {
      if (!b.khId) { toast('Khách chưa có hồ sơ nên không trừ thẻ được. Hãy nhập số điện thoại khi đặt.', 'err'); return false; }
      const du = soDuThe(b.khId);
      if (du < tong) { toast('Số dư thẻ chỉ còn ' + d0(du) + ', chưa đủ ' + d0(tong) + '.', 'err'); return false; }
      state.the.push({ id: uid('t'), kh: b.khId, loai: 'dung', so: tong, tang: 0, lich: b.id, ngay: today() });
    }
    const nv = nvById(b.nv);
    b.pt = pt; b.tip = (extra && extra.tip) || 0;
    b.thu = { gia: tong, hoaHong: hoaHongBk(b, nv), giaVon: giaVonBk(b), tip: b.tip, pt: pt, luc: new Date().toISOString() };
  }
  if (b.tt === 'xong' && tt !== 'xong') {
    state.the = state.the.filter(t => t.lich !== b.id);
    b.thu = null;
  }
  b.tt = tt; save(); return true;
}
/* quét các lịch tương lai đang vướng quy định mới (đổi ca, nghỉ phép, bớt giường…). KHÔNG tự xoá lịch nào. */
function quetXungDot() {
  const td = today(), out = [];
  lichList().filter(b => HOLD(b) && b.tt !== 'xong' && b.ngay >= td).forEach(b => {
    const r = kiemTra({ ngay: b.ngay, bd: b.bd, dvs: b.dvs, nv: b.nv, boQua: b.id, lui: true });
    if (!r.ok) out.push({ b: b, why: r.why });
  });
  return out.sort((a, b) => (a.b.ngay + a.b.bd) < (b.b.ngay + b.b.bd) ? -1 : 1);
}


