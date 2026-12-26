'use strict';
/* Trang Cài đặt tiệm */
/* ================= CÀI ĐẶT TIỆM ================= */
function renderCfg() {
  if (typeof DN === 'object' && DN.laNhanVien()) { $('cfg-body').innerHTML = ''; return; }
  const c = cfg(), b = $('cfg-body'), o = [];
  const card = (t, h, body) => '<div class="card" style="margin-bottom:14px"><div class="c-head"><h3>' + t + '</h3></div>' + (h ? '<p class="help" style="margin:0 0 8px">' + h + '</p>' : '') + body + '</div>';
  o.push(card('Thông tin tiệm', 'Hiện ở thanh bên và phần Về tiệm.', '<div class="g2">' + inP('Tên tiệm', 'ten', c.ten, 's') + inP('Số điện thoại / Zalo', 'sdt', c.sdt, 's', 'inputmode="tel"') + '<div style="grid-column:1/-1">' + inP('Địa chỉ', 'dc', c.dc, 's') + '</div><div style="grid-column:1/-1">' + inP('Link Facebook', 'fb', c.fb, 's', 'inputmode="url"') + '</div></div>'));
  o.push(card('Giờ mở cửa', 'Tắt công tắc để nghỉ cả ngày đó. Đặt khác giờ cho từng thứ nếu cần.', '<div class="tbl-wrap"><table class="d"><thead><tr><th>Thứ</th><th>Mở cửa</th><th>Mở từ</th><th>Đóng lúc</th></tr></thead><tbody>' + c.gio.map((g, i) => '<tr><td>' + THF[i] + '</td><td><input type="checkbox" data-p="gio.' + i + '.on" data-t="c"' + (g.on ? ' checked' : '') + ' style="width:22px;height:22px" aria-label="Mở ' + THF[i] + '"></td><td><input type="time" aria-label="Mở từ, ' + THF[i] + '" data-p="gio.' + i + '.mo" data-t="time" value="' + hm(g.mo) + '"></td><td><input type="time" aria-label="Đóng lúc, ' + THF[i] + '" data-p="gio.' + i + '.dong" data-t="time" value="' + hm(g.dong) + '"></td></tr>').join('') + '</tbody></table></div>'
    + '<div class="lbl" style="margin-top:10px">Ngày nghỉ lễ / nghỉ đột xuất</div><div class="row"><input type="date" id="nl-d" aria-label="Ngày nghỉ muốn thêm" style="width:auto"><button class="btn" data-c="nl">' + ic('plus') + ' Thêm ngày nghỉ</button></div><div class="chips" style="margin-top:8px">' + (c.nghiLe || []).slice().sort().map(d => '<span class="chip">' + (d.length > 5 ? dmy(d) : esc(d)) + ' <a href="#" data-c="nlx" data-d="' + esc(d) + '" aria-label="Bỏ ngày nghỉ" style="margin-left:6px">✕</a></span>').join('') + '</div>'));
  o.push(card('Sức chứa & quy tắc đặt lịch', 'Số giường gội là giới hạn số khách được gội cùng lúc. Số nhân viên tính theo trang Nhân viên.', '<div class="g4">' + inP('Số giường gội', 'giuong', c.giuong, 'n') + '<div class="fld"><label class="lbl" for="cd-buoc">Bước giờ đặt</label><select id="cd-buoc" data-p="buoc" data-t="i">' + [5, 10, 15, 20, 30, 60].map(x => '<option value="' + x + '"' + (x === c.buoc ? ' selected' : '') + '>' + x + ' phút</option>').join('') + '</select></div>' + inP('Phút dọn mặc định sau mỗi khách', 'don', c.don, 'n') + inP('Đặt trước tối thiểu (phút)', 'truoc', c.truoc, 'n') + inP('Nhận đặt xa tối đa (ngày)', 'xa', c.xa, 'n')
    + '<div class="fld"><label class="lbl">Làm quá giờ đóng cửa</label><label style="display:flex;gap:8px;align-items:center;min-height:44px"><input type="checkbox" data-p="quaGio" data-t="c" aria-label="Cho phép làm quá giờ đóng cửa"' + (c.quaGio ? ' checked' : '') + ' style="width:22px;height:22px"> Cho phép</label></div></div>'));
  o.push(card('Ca làm mẫu', 'Các ca dùng khi xếp lịch cho nhân viên.', '<div class="tbl-wrap"><table class="d"><thead><tr><th>Tên ca</th><th>Từ</th><th>Đến</th><th></th></tr></thead><tbody>' + c.ca.map((x, i) => '<tr><td><input aria-label="Tên ca ' + (i + 1) + '" data-p="ca.' + i + '.ten" data-t="s" value="' + esc(x.ten) + '"></td><td><input type="time" aria-label="Giờ bắt đầu ca ' + esc(x.ten) + '" data-p="ca.' + i + '.tu" data-t="time" value="' + hm(x.tu) + '"></td><td><input type="time" aria-label="Giờ kết thúc ca ' + esc(x.ten) + '" data-p="ca.' + i + '.den" data-t="time" value="' + hm(x.den) + '"></td><td><button class="btn sm danger" data-c="cax" data-i="' + i + '" aria-label="Xoá ca ' + esc(x.ten) + '">' + ic('trash') + '</button></td></tr>').join('') + '</tbody></table></div><button class="btn" data-c="ca" style="margin-top:8px">' + ic('plus') + ' Thêm ca</button>'));
  const grp = []; vList().forEach(r => { if (!r.them && grp.indexOf(r.nh) < 0) grp.push(r.nh); });
  const k = c.kgv;
  o.push(card('Khung giờ vàng', 'Giảm giá tự động cho dịch vụ dài trong khung giờ vắng. Chỉ áp cho dịch vụ chính, không áp cho dịch vụ thêm.', '<label style="display:flex;gap:8px;align-items:center;min-height:44px;margin-bottom:6px"><input type="checkbox" data-p="kgv.on" data-t="c"' + (k.on ? ' checked' : '') + ' style="width:22px;height:22px"> Đang áp dụng</label><div class="g4">' + inP('Giảm (%)', 'kgv.pct', k.pct, 'p') + inP('Dịch vụ từ (phút)', 'kgv.phut', k.phut, 'n')
    + '<div class="fld"><label class="lbl" for="cd-kgv-tu">Giờ bắt đầu từ</label><input id="cd-kgv-tu" type="time" data-p="kgv.tu" data-t="time" value="' + hm(k.tu) + '"></div><div class="fld"><label class="lbl" for="cd-kgv-den">Đến trước</label><input id="cd-kgv-den" type="time" data-p="kgv.den" data-t="time" value="' + hm(k.den) + '"></div>'
    + '<div class="fld"><label class="lbl" for="cd-kgv-t1">Từ thứ</label><select id="cd-kgv-t1" data-p="kgv.t1" data-t="i">' + THF.map((x, i) => '<option value="' + i + '"' + (i === k.t1 ? ' selected' : '') + '>' + x + '</option>').join('') + '</select></div><div class="fld"><label class="lbl" for="cd-kgv-t2">Đến thứ</label><select id="cd-kgv-t2" data-p="kgv.t2" data-t="i">' + THF.map((x, i) => '<option value="' + i + '"' + (i === k.t2 ? ' selected' : '') + '>' + x + '</option>').join('') + '</select></div>'
    + '<div class="fld" style="grid-column:span 2"><label class="lbl" for="cd-kgv-loai">Ngày không áp dụng (ngày-tháng, cách nhau dấu phẩy)</label><input id="cd-kgv-loai" data-p="kgv.loai" data-t="s" value="' + esc(k.loai) + '"></div></div><div class="lbl" style="margin-top:8px">Nhóm dịch vụ được giảm</div><div class="chips">' + grp.map(g => '<label class="chip" style="min-height:40px"><input type="checkbox" data-kn="' + esc(g) + '"' + (k.nh.indexOf(g) >= 0 ? ' checked' : '') + ' style="width:18px;height:18px"> ' + esc(g) + '</label>').join('') + '</div>'));
  o.push(card('Phụ thu, hoa hồng, nguồn khách', '', '<div class="g3">' + inP('Phụ thu khách nam (đ)', 'phuNam', c.phuNam, 'm') + inP('Hoa hồng mặc định cho nhân viên mới (%)', 'hhMacDinh', c.hhMacDinh, 'p') + '<div class="fld"><label class="lbl" for="cf-nguon">Nguồn khách (cách nhau dấu phẩy)</label><input id="cf-nguon" value="' + esc((c.nguon || []).join(', ')) + '"></div></div>'));
  o.push(card('Gói thẻ nạp', 'Khách nạp số tiền này sẽ được tặng thêm. Dùng khi bấm “Nạp thẻ” ở trang Khách hàng. “Mua 5 tặng 1 / mua 10 tặng 3” chưa tự động, hãy dùng ô “Giảm giá thêm” khi đặt lịch.', '<div class="tbl-wrap"><table class="d"><thead><tr><th>Khách nạp (đ)</th><th>Tặng thêm (đ)</th><th></th></tr></thead><tbody>' + c.the.map((g, i) => '<tr><td><input aria-label="Khách nạp, gói ' + (i + 1) + '" data-p="the.' + i + '.nap" data-t="m" value="' + fmtMoney(g.nap) + '"></td><td><input aria-label="Tặng thêm, gói ' + (i + 1) + '" data-p="the.' + i + '.tang" data-t="m" value="' + fmtMoney(g.tang) + '"></td><td><button class="btn sm danger" data-c="thex" data-i="' + i + '" aria-label="Xoá gói ' + (i + 1) + '">' + ic('trash') + '</button></td></tr>').join('') + '</tbody></table></div><button class="btn" data-c="the" style="margin-top:8px">' + ic('plus') + ' Thêm gói</button>'));
  o.push(khoaTheCai());
  b.innerHTML = o.join('');
  khoaBatCai();
  bindP(b, cfg, (p, v, ch) => {
    save();
    if (ch && /^(gio|giuong|ca|quaGio|buoc|don)/.test(p)) canhBaoXungDot();
    if (/^(sdt|fb|ten)$/.test(p)) { capNhatThuongHieu(); }
    if (p === 'fb' && v.trim() && !linkWeb(v)) toast('Link Facebook chưa đúng nên sẽ không bấm được. Link cần bắt đầu bằng https://', 'err');
  });
  /* ô số lưu theo từng phím gõ nên chờ rời ô mới báo lịch vướng */
  b.querySelectorAll('[data-p="giuong"],[data-p="don"]').forEach(x => x.addEventListener('change', canhBaoXungDot));
  b.querySelectorAll('[data-kn]').forEach(x => x.addEventListener('change', () => {
    const a = cfg().kgv.nh, g = x.dataset.kn, i = a.indexOf(g);
    if (x.checked && i < 0) a.push(g); else if (!x.checked && i >= 0) a.splice(i, 1); save();
  }));
  $('cf-nguon').addEventListener('change', e => { cfg().nguon = e.target.value.split(',').map(s => s.trim()).filter(Boolean); save(); });
}
$('s-cfg').addEventListener('click', e => {
  const el = e.target.closest('[data-c]'); if (!el) return; e.preventDefault();
  const a = el.dataset.c, c = cfg();
  if (a === 'nl') { const d = $('nl-d').value; if (!d) { toast('Chọn ngày nghỉ.', 'err'); return; } if (c.nghiLe.indexOf(d) < 0) c.nghiLe.push(d); save(); renderCfg(); canhBaoXungDot(); }
  else if (a === 'nlx') { c.nghiLe = c.nghiLe.filter(x => x !== el.dataset.d); save(); renderCfg(); }
  else if (a === 'ca') { c.ca.push({ id: uid('c'), ten: 'Ca mới', tu: 600, den: 1230 }); save(); renderCfg(); }
  else if (a === 'cax') {
    const x = c.ca[+el.dataset.i];
    const dung = state.nv.some(n => n.cm.indexOf(x.id) >= 0) || Object.keys(state.tuan).some(w => Object.keys(state.tuan[w]).some(n => Object.keys(state.tuan[w][n]).some(d => state.tuan[w][n][d] === x.id)));
    if (c.ca.length <= 1) { toast('Cần giữ ít nhất 1 ca.', 'err'); return; }
    if (dung) { info('Ca đang được dùng', '<p>Ca “' + esc(x.ten) + '” đang được xếp cho nhân viên. Hãy đổi ca của họ trước rồi mới xoá.</p>'); return; }
    c.ca.splice(+el.dataset.i, 1); save(); renderCfg();
  }
  else if (a === 'the') { c.the.push({ nap: 0, tang: 0 }); save(); renderCfg(); }
  else if (a === 'thex') { c.the.splice(+el.dataset.i, 1); save(); renderCfg(); }
});


