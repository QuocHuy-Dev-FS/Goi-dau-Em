'use strict';
/* Trang Nhân viên & ca làm */
/* ================= NHÂN VIÊN ================= */
const NVT = { tab: 'ds', wk: monday(today()), edit: null, thang: today().slice(0, 7) };
const KIEU = [['text', 'Chữ ngắn'], ['ghi', 'Ghi chú dài'], ['so', 'Số'], ['ngay', 'Ngày'], ['chon', 'Chọn 1 trong danh sách'], ['tick', 'Có / không']];
const nvDemLich = id => lichList().filter(b => b.nv === id).length;

function renderNV() {
  const tabs = [['ds', 'Danh sách'], ['ca', 'Ca làm theo tuần'], ['nghi', 'Nghỉ phép'], ['hh', 'Hoa hồng & thu nhập'], ['fld', 'Thông tin tuỳ chỉnh']];
  $('nv-tabs').innerHTML = tabs.map(t => '<span class="chip' + (NVT.tab === t[0] ? ' on' : '') + '" data-tab="' + t[0] + '" tabindex="0" role="button" aria-pressed="' + (NVT.tab === t[0]) + '">' + t[1] + '</span>').join('');
  ({ ds: nvDs, ca: nvCa, nghi: nvNghi, hh: nvHh, fld: nvFld }[NVT.tab])();
}
function nvDs() {
  const b = $('nv-body'), o = [];
  o.push('<div class="row no-print" style="margin-bottom:12px"><button class="btn pri" data-nv="add">' + ic('plus') + ' Thêm nhân viên</button><span class="help" style="margin:0">Đang có ' + nvActive().length + ' nhân viên làm việc · ' + esc(cfg().giuong) + ' giường gội (đổi ở Cài đặt).</span></div>');
  if (NVT.edit) o.push(nvForm(NVT.edit));
  o.push('<div class="cards">' + state.nv.map(n => {
    const ca = n.cm.map((c, i) => TH[i] + ': ' + (c ? (caById(c) ? esc(caById(c).ten) : '?') : 'nghỉ')).join(' · ');
    const extra = state.nvFields.filter(f => n.x[f.id] !== undefined && n.x[f.id] !== '' && n.x[f.id] !== 0).map(f => '<div style="font-size:13px"><span style="color:var(--ink-3)">' + esc(f.ten) + ':</span> ' + esc(f.kieu === 'tick' ? (n.x[f.id] ? 'Có' : 'Không') : f.kieu === 'ngay' ? dmy(n.x[f.id]) : n.x[f.id]) + '</div>').join('');
    return '<div class="card' + (n.off ? '" style="opacity:.6' : '') + '"><div class="c-head"><h3><span class="nvdot" style="background:' + nvMau(n) + '"></span>' + esc(n.ten) + (n.off ? ' <span class="tag x">đã nghỉ việc</span>' : '') + '</h3></div>'
      + '<div style="font-size:13.5px;line-height:1.6">' + esc(n.cv || '') + (n.sdt ? ' · ' + esc(n.sdt) : '') + (n.vao ? ' · vào ' + dmy(n.vao) : '') + '<br>Hoa hồng: <b>' + pctS(n.hh || 0) + '</b>' + (n.hhLuot ? ' + ' + d0(n.hhLuot) + '/lượt' : '') + ' · Lương cứng: <b>' + d0(n.luong || 0) + '</b><br><span style="color:var(--ink-3)">' + ca + '</span>'
      + (n.kyKhong.length ? '<br><span style="color:var(--amber)">Không làm: ' + n.kyKhong.map(i => esc(V[i] ? V[i].ten : i)).join(', ') + '</span>' : '') + extra + (n.ghi ? '<br>' + esc(n.ghi) : '') + '</div>'
      + '<div class="c-acts no-print"><button class="btn sm" data-nv="edit" data-id="' + esc(n.id) + '">' + ic('edit') + ' Sửa</button><button class="btn sm danger" data-nv="del" data-id="' + esc(n.id) + '">' + ic('trash') + ' ' + (nvDemLich(n.id) ? 'Cho nghỉ việc' : 'Xoá') + '</button>' + (n.off ? '<button class="btn sm" data-nv="back" data-id="' + esc(n.id) + '">Cho làm lại</button>' : '') + '</div></div>';
  }).join('') + '</div>');
  b.innerHTML = o.join('');
  const ed = $('nvf'); if (ed) nvBindForm();
}
function nvForm(id) {
  const n = id === 'new' ? { id: '', ten: '', sdt: '', vao: today(), cv: 'Kỹ thuật viên', mau: NV_MAU[state.nv.length % NV_MAU.length], luong: 0, hh: cfg().hhMacDinh || 0, hhLuot: 0, ghi: '', cm: ['full', 'full', 'full', 'full', 'full', 'full', 'full'], kyKhong: [], x: {} } : state.nv.find(x => x.id === id);
  if (!n) return '';
  NVT.draft = JSON.parse(JSON.stringify(n));
  const caOpts = '<option value="">Nghỉ</option>' + cfg().ca.map(c => '<option value="' + esc(c.id) + '">' + esc(c.ten) + ' (' + hm(c.tu) + '–' + hm(c.den) + ')</option>').join('');
  let h = '<div class="eform" id="nvf"><h3 style="margin:0 0 8px">' + (id === 'new' ? 'Thêm nhân viên' : 'Sửa: ' + esc(n.ten)) + '</h3><div class="g3">'
    + inP('Tên nhân viên', 'ten', n.ten, 's') + inP('Số điện thoại', 'sdt', n.sdt, 's', 'inputmode="tel"') + '<div class="fld"><label class="lbl" for="nvf-vao">Ngày vào làm</label><input id="nvf-vao" type="date" data-p="vao" data-t="d" value="' + esc(n.vao || '') + '"></div>'
    + inP('Chức vụ', 'cv', n.cv, 's') + '<div class="fld"><label class="lbl" for="nvf-mau">Màu hiển thị trên lịch</label><input id="nvf-mau" type="color" data-p="mau" data-t="s" value="' + esc(n.mau || '#C9822B') + '" style="min-height:44px;padding:2px"></div>' + inP('Lương cứng / tháng (đ)', 'luong', n.luong, 'm')
    + inP('Hoa hồng (% thành tiền)', 'hh', n.hh, 'p') + inP('Hoa hồng cố định mỗi lượt (đ)', 'hhLuot', n.hhLuot, 'm') + '<div class="fld"><label class="lbl" for="nvf-ghi">Ghi chú</label><input id="nvf-ghi" data-p="ghi" data-t="s" value="' + esc(n.ghi) + '"></div></div>';
  h += '<div class="lbl" style="margin-top:10px">Ca làm cố định theo thứ (áp dụng mọi tuần, đổi riêng từng tuần ở tab “Ca làm theo tuần”)</div><div class="tbl-wrap"><table class="d shiftgrid"><thead><tr>' + TH.map(t => '<th>' + t + '</th>').join('') + '</tr></thead><tbody><tr>'
    + TH.map((t, i) => '<td><select data-cm="' + i + '" aria-label="Ca ' + t + '">' + caOpts.replace('value="' + esc(n.cm[i] || '') + '"', x => x + ' selected') + '</select></td>').join('') + '</tr></tbody></table></div>';
  h += '<div class="lbl" style="margin-top:10px">Làm được dịch vụ nào? (bỏ tick dịch vụ nhân viên này không làm)</div><div class="chips" id="nvf-sk">'
    + vList().filter(r => !r.them && r.ph > 0).map(r => '<label class="chip" style="min-height:40px;cursor:pointer"><input type="checkbox" data-sk="' + esc(r.id) + '"' + (n.kyKhong.indexOf(r.id) < 0 ? ' checked' : '') + ' style="width:18px;height:18px"> ' + esc(r.ten) + '</label>').join('') + '</div>';
  if (state.nvFields.length) {
    h += '<div class="lbl" style="margin-top:10px">Thông tin riêng của tiệm</div><div class="g3">' + state.nvFields.map(f => {
      const v = n.x[f.id], p = esc('x.' + f.id);
      if (f.kieu === 'tick') return '<div class="fld"><label class="lbl">' + esc(f.ten) + '</label><label style="display:flex;gap:8px;align-items:center;min-height:44px"><input type="checkbox" aria-label="' + esc(f.ten) + '" data-p="' + p + '" data-t="c"' + (v ? ' checked' : '') + ' style="width:22px;height:22px"> Có</label></div>';
      if (f.kieu === 'chon') return '<div class="fld"><label class="lbl" for="nvx-' + esc(f.id) + '">' + esc(f.ten) + '</label><select id="nvx-' + esc(f.id) + '" data-p="' + p + '" data-t="s"><option value="">—</option>' + (f.opts || []).map(x => '<option' + (x === v ? ' selected' : '') + '>' + esc(x) + '</option>').join('') + '</select></div>';
      if (f.kieu === 'ngay') return '<div class="fld"><label class="lbl" for="nvx-' + esc(f.id) + '">' + esc(f.ten) + '</label><input id="nvx-' + esc(f.id) + '" type="date" data-p="' + p + '" data-t="d" value="' + esc(v || '') + '"></div>';
      if (f.kieu === 'ghi') return '<div class="fld" style="grid-column:1/-1"><label class="lbl" for="nvx-' + esc(f.id) + '">' + esc(f.ten) + '</label><textarea id="nvx-' + esc(f.id) + '" data-p="' + p + '" data-t="s" rows="2">' + esc(v || '') + '</textarea></div>';
      return inP(esc(f.ten), 'x.' + f.id, v || '', f.kieu === 'so' ? 'n' : 's');
    }).join('') + '</div>';
  }
  h += '<div class="row" style="margin-top:12px"><button class="btn pri" data-nv="save">' + ic('check') + ' Lưu nhân viên</button><button class="btn" data-nv="cancel">Bỏ qua</button></div></div>';
  return h;
}
function nvBindForm() {
  const f = $('nvf'); if (!f) return;
  bindP(f, () => NVT.draft, null);
  f.querySelectorAll('[data-cm]').forEach(s => s.addEventListener('change', () => { NVT.draft.cm[+s.dataset.cm] = s.value; }));
  f.querySelectorAll('[data-sk]').forEach(c => c.addEventListener('change', () => {
    const a = NVT.draft.kyKhong, i = a.indexOf(c.dataset.sk);
    if (!c.checked && i < 0) a.push(c.dataset.sk); else if (c.checked && i >= 0) a.splice(i, 1);
  }));
  const dm = NVT.draft; f.querySelectorAll('[data-cm]').forEach(s => { s.value = dm.cm[+s.dataset.cm] || ''; });
  setTimeout(() => { const t = f.querySelector('[data-p="ten"]'); if (t && !t.value) t.focus(); f.scrollIntoView({ block: 'nearest' }); }, 30);
}
function nvLuu() {
  const d = NVT.draft; d.ten = (d.ten || '').trim();
  if (!d.ten) { toast('Nhân viên cần có tên.', 'err'); return; }
  d.hh = +d.hh || 0; d.hhLuot = +d.hhLuot || 0; d.luong = +d.luong || 0;
  if (NVT.edit === 'new') { d.id = uid('n'); state.nv.push(d); }
  else { const i = state.nv.findIndex(x => x.id === NVT.edit); if (i >= 0) state.nv[i] = d; }
  NVT.edit = null; save(); renderNav(); renderNV(); toast('Đã lưu nhân viên ' + d.ten, 'ok'); canhBaoXungDot();
}

/* ---- ca theo tuần ---- */
function nvCa() {
  const wk = NVT.wk, ds = []; for (let i = 0; i < 7; i++) ds.push(addDays(wk, i));
  const ov = state.tuan[wk] || {};
  const caOpts = (cur, mac) => '<option value="__d"' + (cur === '__d' ? ' selected' : '') + '>Theo mặc định (' + esc(mac) + ')</option><option value=""' + (cur === '' ? ' selected' : '') + '>Nghỉ</option>' + cfg().ca.map(c => '<option value="' + esc(c.id) + '"' + (cur === c.id ? ' selected' : '') + '>' + esc(c.ten) + '</option>').join('');
  let h = '<div class="lich-bar no-print"><button class="btn" data-ca="prev" aria-label="Tuần trước">' + ic('left') + '</button><b style="min-width:210px;text-align:center">Tuần ' + dmShort(ds[0]) + ' – ' + dmy(ds[6]) + (wk === monday(today()) ? ' (tuần này)' : '') + '</b><button class="btn" data-ca="next" aria-label="Tuần sau">' + ic('right') + '</button><button class="btn" data-ca="now">Tuần này</button></div>';
  h += '<p class="help">Mỗi nhân viên có ca mặc định theo thứ. Chỗ nào bạn đổi trong tuần này chỉ áp dụng riêng tuần này, tuần sau tự quay về mặc định.</p>';
  h += '<div class="tbl-wrap"><table class="d shiftgrid"><thead><tr><th>Nhân viên</th>' + ds.map((d, i) => '<th>' + TH[i] + ' ' + dmShort(d) + '</th>').join('') + '</tr></thead><tbody>';
  nvActive().forEach(n => {
    h += '<tr><td><span class="nvdot" style="background:' + nvMau(n) + '"></span><b>' + esc(n.ten) + '</b></td>';
    ds.forEach((d, i) => {
      const cur = (ov[n.id] && ov[n.id][i] != null) ? ov[n.id][i] : '__d', mac = n.cm[i] ? (caById(n.cm[i]) ? caById(n.cm[i]).ten : '?') : 'nghỉ';
      const lv = nghiCua(n, d);
      h += '<td>' + (lv ? '<span class="tag x">Nghỉ phép</span>' : '<select data-n="' + esc(n.id) + '" data-d="' + i + '" aria-label="' + esc(n.ten) + ' ' + TH[i] + '">' + caOpts(cur, mac) + '</select>') + '</td>';
    });
    h += '</tr>';
  });
  h += '</tbody></table></div>';
  h += '<div class="row no-print" style="margin-top:10px;gap:8px"><button class="btn" data-ca="copy">Chép ca tuần này sang tuần sau</button><button class="btn" data-ca="def">Lấy tuần này làm ca mặc định</button><button class="btn danger" data-ca="clr">Xoá chỉnh sửa tuần này</button></div>';
  h += '<p class="help">Sau khi đổi ca, nếu có khách đã đặt vào giờ nhân viên không còn làm, hệ thống sẽ báo ở trang Lịch đặt (không tự xoá lịch).</p>';
  $('nv-body').innerHTML = h;
}
function nvCaHieuLuc(n, i) { const ov = state.tuan[NVT.wk]; return (ov && ov[n.id] && ov[n.id][i] != null) ? ov[n.id][i] : n.cm[i]; }
/* ---- nghỉ phép ---- */
function nvNghi() {
  const td = today();
  let h = '<div class="eform no-print"><h3 style="margin:0 0 8px">Thêm ngày nghỉ</h3><div class="g4"><div class="fld"><label class="lbl" for="ng-nv">Nhân viên</label><select id="ng-nv">' + nvActive().map(n => '<option value="' + esc(n.id) + '">' + esc(n.ten) + '</option>').join('') + '</select></div>'
    + '<div class="fld"><label class="lbl" for="ng-tu">Từ ngày</label><input type="date" id="ng-tu" value="' + td + '"></div><div class="fld"><label class="lbl" for="ng-den">Đến ngày</label><input type="date" id="ng-den" value="' + td + '"></div><div class="fld"><label class="lbl" for="ng-ly">Lý do</label><input id="ng-ly" placeholder="VD: việc nhà"></div></div><button class="btn pri" data-ng="add" style="margin-top:8px">' + ic('plus') + ' Thêm</button></div>';
  const ds = state.nghi.slice().sort((a, b) => a.tu < b.tu ? 1 : -1);
  h += ds.length ? '<div class="tbl-wrap"><table class="d"><thead><tr><th>Nhân viên</th><th>Từ</th><th>Đến</th><th>Lý do</th><th></th></tr></thead><tbody>' + ds.map(x => '<tr><td>' + esc(nvTen(x.nv)) + '</td><td>' + dmy(x.tu) + '</td><td>' + dmy(x.den) + '</td><td>' + esc(x.ly || '') + '</td><td><button class="btn sm danger" data-ng="del" data-id="' + esc(x.id) + '">' + ic('trash') + ' Xoá</button></td></tr>').join('') + '</tbody></table></div>' : '<p class="help">Chưa có ngày nghỉ nào.</p>';
  $('nv-body').innerHTML = h;
}
/* ---- hoa hồng ---- */
function nvHh() {
  const th = NVT.thang;
  const xong = lichList().filter(b => b.tt === 'xong' && b.thu && b.ngay.slice(0, 7) === th);
  let h = '<div class="lich-bar no-print"><label class="lbl" for="hh-m" style="margin:0">Tháng</label><input type="month" id="hh-m" value="' + th + '" style="width:auto"></div>';
  let T = { luot: 0, dt: 0, hh: 0, tip: 0, luong: 0 };
  const rows = state.nv.filter(n => !n.off || xong.some(b => b.nv === n.id)).map(n => {
    const a = xong.filter(b => b.nv === n.id), dt = a.reduce((s, b) => s + b.thu.gia, 0), hh = a.reduce((s, b) => s + (b.thu.hoaHong || 0), 0), tip = a.reduce((s, b) => s + (b.thu.tip || 0), 0), lg = n.off ? 0 : (n.luong || 0);
    T.luot += a.length; T.dt += dt; T.hh += hh; T.tip += tip; T.luong += lg;
    return '<tr><td><span class="nvdot" style="background:' + nvMau(n) + '"></span>' + esc(n.ten) + '</td><td class="num">' + a.length + '</td><td class="num">' + d0(dt) + '</td><td class="num">' + d0(hh) + '</td><td class="num">' + d0(tip) + '</td><td class="num">' + d0(lg) + '</td><td class="num"><b>' + d0(hh + tip + lg) + '</b></td></tr>';
  });
  h += '<div class="tbl-wrap"><table class="d"><thead><tr><th>Nhân viên</th><th class="num">Lượt</th><th class="num">Doanh thu</th><th class="num">Hoa hồng</th><th class="num">Tip</th><th class="num">Lương cứng</th><th class="num">Tổng thu nhập</th></tr></thead><tbody>' + rows.join('')
    + '<tr class="sum-row"><td>Cộng</td><td class="num">' + T.luot + '</td><td class="num">' + d0(T.dt) + '</td><td class="num">' + d0(T.hh) + '</td><td class="num">' + d0(T.tip) + '</td><td class="num">' + d0(T.luong) + '</td><td class="num">' + d0(T.hh + T.tip + T.luong) + '</td></tr></tbody></table></div>';
  h += '<p class="help">Hoa hồng = % thành tiền thực thu (không tính tip) + mức cố định mỗi lượt, chốt lúc bấm “Hoàn tất & thu tiền”. Tip tính riêng cho nhân viên. Tỷ lệ hoa hồng hiện đặt 0% cho đến khi bạn nhập ở hồ sơ từng người.</p>';
  $('nv-body').innerHTML = h;
}
/* ---- thông tin tuỳ chỉnh ---- */
function nvFld() {
  let h = '<p class="help">Thêm bất kỳ mục thông tin nào bạn muốn lưu cho nhân viên: CCCD, ngân hàng, size áo, chứng chỉ, người liên hệ khẩn cấp… Mục mới sẽ hiện trong form Sửa nhân viên.</p>'
    + '<div class="eform no-print"><div class="g3"><div class="fld"><label class="lbl" for="fl-ten">Tên mục</label><input id="fl-ten" placeholder="VD: Số tài khoản ngân hàng"></div><div class="fld"><label class="lbl" for="fl-kieu">Kiểu dữ liệu</label><select id="fl-kieu">' + KIEU.map(k => '<option value="' + k[0] + '">' + k[1] + '</option>').join('') + '</select></div>'
    + '<div class="fld" id="fl-opts-w" style="display:none"><label class="lbl" for="fl-opts">Các lựa chọn (cách nhau dấu phẩy)</label><input id="fl-opts" placeholder="VD: S, M, L, XL"></div></div><button class="btn pri" data-fl="add" style="margin-top:8px">' + ic('plus') + ' Thêm mục</button></div>';
  h += state.nvFields.length ? '<div class="tbl-wrap"><table class="d"><thead><tr><th>Mục</th><th>Kiểu</th><th>Lựa chọn</th><th></th></tr></thead><tbody>' + state.nvFields.map(f => '<tr><td>' + esc(f.ten) + '</td><td>' + esc((KIEU.find(k => k[0] === f.kieu) || [0, f.kieu])[1]) + '</td><td>' + esc((f.opts || []).join(', ')) + '</td><td><button class="btn sm danger" data-fl="del" data-id="' + esc(f.id) + '">' + ic('trash') + ' Xoá</button></td></tr>').join('') + '</tbody></table></div>' : '<p class="help">Chưa có mục tuỳ chỉnh nào.</p>';
  $('nv-body').innerHTML = h;
}
(function () {
  const sec = $('s-nv');
  sec.addEventListener('click', e => {
    const t = e.target; let el;
    if ((el = t.closest('[data-tab]'))) { NVT.tab = el.dataset.tab; NVT.edit = null; renderNV(); return; }
    if ((el = t.closest('[data-nv]'))) {
      const a = el.dataset.nv, id = el.dataset.id;
      if (a === 'add') { NVT.edit = 'new'; renderNV(); }
      else if (a === 'edit') { NVT.edit = id; renderNV(); }
      else if (a === 'cancel') { NVT.edit = null; renderNV(); }
      else if (a === 'save') nvLuu();
      else if (a === 'back') { const n = nvById(id); n.off = 0; save(); renderNav(); renderNV(); }
      else if (a === 'del') {
        const n = nvById(id), c = nvDemLich(id);
        if (c) ask('Cho ' + n.ten + ' nghỉ việc?', '<p>Nhân viên này đang có <b>' + c + '</b> lịch nên không xoá hẳn được (giữ lại để báo cáo đúng). Bạn có thể cho nghỉ việc: tên sẽ ẩn khỏi lịch mới, lịch cũ vẫn còn.</p><p>Lịch tương lai của người này sẽ được báo đỏ ở trang Lịch đặt để bạn đổi người.</p>', 'Cho nghỉ việc', () => { n.off = 1; save(); renderNav(); renderNV(); canhBaoXungDot(); }, true);
        else ask('Xoá nhân viên ' + n.ten + '?', '<p>Nhân viên chưa có lịch nào nên xoá được. Không khôi phục được.</p>', 'Xoá', () => { state.nv = state.nv.filter(x => x.id !== id); state.nghi = state.nghi.filter(x => x.nv !== id); save(); renderNav(); renderNV(); }, true);
      }
      return;
    }
    if ((el = t.closest('[data-ca]'))) {
      const a = el.dataset.ca, wk = NVT.wk;
      if (a === 'prev') NVT.wk = addDays(wk, -7); else if (a === 'next') NVT.wk = addDays(wk, 7); else if (a === 'now') NVT.wk = monday(today());
      else if (a === 'copy') {
        const nx = addDays(wk, 7), cp = {};
        nvActive().forEach(n => { cp[n.id] = {}; for (let i = 0; i < 7; i++) cp[n.id][i] = nvCaHieuLuc(n, i); });
        ask('Chép ca sang tuần sau?', '<p>Ca của tuần này sẽ được chép làm ca riêng cho tuần ' + dmShort(nx) + '. Chỉnh sửa có sẵn ở tuần đó sẽ bị thay.</p>', 'Chép', () => { state.tuan[nx] = cp; save(); NVT.wk = nx; renderNV(); canhBaoXungDot(); }); return;
      }
      else if (a === 'def') {
        ask('Lấy tuần này làm ca mặc định?', '<p>Ca của tuần ' + dmShort(wk) + ' sẽ thành ca mặc định mọi tuần của từng nhân viên.</p>', 'Đặt mặc định', () => { nvActive().forEach(n => { for (let i = 0; i < 7; i++) n.cm[i] = nvCaHieuLuc(n, i) || ''; }); delete state.tuan[wk]; save(); renderNV(); canhBaoXungDot(); }); return;
      }
      else if (a === 'clr') { delete state.tuan[wk]; save(); canhBaoXungDot(); }
      renderNV(); return;
    }
    if ((el = t.closest('[data-ng]'))) {
      if (el.dataset.ng === 'add') {
        const nv = $('ng-nv').value, tu = $('ng-tu').value, den = $('ng-den').value;
        if (!nv || !tu || !den) { toast('Chọn nhân viên và ngày nghỉ.', 'err'); return; }
        if (den < tu) { toast('Ngày kết thúc phải sau ngày bắt đầu.', 'err'); return; }
        state.nghi.push({ id: uid('p'), nv: nv, tu: tu, den: den, ly: $('ng-ly').value.trim() }); save(); renderNV(); canhBaoXungDot();
      } else { state.nghi = state.nghi.filter(x => x.id !== el.dataset.id); save(); renderNV(); }
      return;
    }
    if ((el = t.closest('[data-fl]'))) {
      if (el.dataset.fl === 'add') {
        const ten = $('fl-ten').value.trim(); if (!ten) { toast('Nhập tên mục.', 'err'); return; }
        const kieu = $('fl-kieu').value, opts = $('fl-opts').value.split(',').map(s => s.trim()).filter(Boolean);
        if (kieu === 'chon' && !opts.length) { toast('Hãy nhập các lựa chọn.', 'err'); return; }
        state.nvFields.push({ id: uid('f'), ten: ten, kieu: kieu, opts: kieu === 'chon' ? opts : [] }); save(); renderNV();
      } else {
        const f = state.nvFields.find(x => x.id === el.dataset.id);
        ask('Xoá mục “' + f.ten + '”?', '<p>Dữ liệu đã nhập ở mục này cho mọi nhân viên cũng bị xoá.</p>', 'Xoá', () => { state.nvFields = state.nvFields.filter(x => x.id !== f.id); state.nv.forEach(n => { delete n.x[f.id]; }); save(); renderNV(); }, true);
      }
    }
  });
  sec.addEventListener('change', e => {
    const t = e.target;
    if (t.dataset && t.dataset.n != null && t.dataset.d != null && t.tagName === 'SELECT') {
      const wk = NVT.wk; if (!state.tuan[wk]) state.tuan[wk] = {};
      const m = state.tuan[wk]; if (!m[t.dataset.n]) m[t.dataset.n] = {};
      if (t.value === '__d') { delete m[t.dataset.n][t.dataset.d]; } else m[t.dataset.n][t.dataset.d] = t.value;
      save(); canhBaoXungDot(); return;
    }
    if (t.id === 'hh-m') { if (t.value) { NVT.thang = t.value; nvHh(); } }
    if (t.id === 'fl-kieu') $('fl-opts-w').style.display = t.value === 'chon' ? '' : 'none';
  });
  sec.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.chip[data-tab]')) { e.preventDefault(); e.target.click(); } });
})();

