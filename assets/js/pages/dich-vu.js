'use strict';
/* Trang Dịch vụ & giá: thẻ dịch vụ + form inline (tên, nhóm, thời lượng, giá bán, giường, mô tả) */
const RC = { dv: { nh: 'all' } };
let RF = null; /* dịch vụ đang mở trong form */

function dvCard(r) {
  let h = '<div class="card" id="rec-' + esc(r.id) + '"><div class="c-head"><div style="min-width:0"><h3 style="margin:0">' + esc(r.ten) + '</h3><div class="row" style="gap:6px;margin-top:4px">'
    + '<span class="tag">' + esc(r.nh) + '</span>' + (r.them ? '<span class="tag o">dịch vụ thêm</span>' : (r.ph > 0 ? '<span class="tag">⏱ ' + r.ph + ' phút</span>' : '<span class="tag x">chưa có thời lượng</span>')) + (r.giuong ? '<span class="tag gr">dùng giường gội</span>' : '') + (r.nw ? '<span class="tag o">cần điền thông tin</span>' : '')
    + '</div></div><div class="c-cost">' + (r.gb > 0 ? d0(r.gb) + '<small>giá bán</small>' : '<span class="mini">chưa có giá</span>') + '</div></div>';
  if (r.mt) h += '<div class="mini" style="margin:6px 0">' + esc(r.mt) + '</div>';
  h += (typeof DN !== 'object' || !DN.laNhanVien() ? '<div class="c-acts no-print"><button class="btn sm" type="button" data-ra="edit" data-id="' + esc(r.id) + '">' + ic('edit', 'sm') + ' Sửa</button><button class="btn sm" type="button" data-ra="dup" data-id="' + esc(r.id) + '">Nhân bản</button><button class="btn sm" type="button" data-ra="del" data-id="' + esc(r.id) + '">' + ic('trash', 'sm') + ' Xoá</button></div>' : '') + '</div>';
  return h;
}

function renderDV() {
  const all = vList(), nhs = nhOrder(all);
  if (RC.dv.nh !== 'all' && nhs.indexOf(RC.dv.nh) < 0) RC.dv.nh = 'all';
  $('dv-h1').textContent = RC.dv.nh === 'all' ? 'Dịch vụ & giá' : RC.dv.nh;
  $('dv-chips').innerHTML = ['all'].concat(nhs).map(n => '<button type="button" class="chip' + (RC.dv.nh === n ? ' on' : '') + '" data-dnh="' + esc(n) + '">' + (n === 'all' ? 'Tất cả (' + all.length + ')' : esc(n) + ' (' + all.filter(r => r.nh === n).length + ')') + '</button>').join('');
  const rows = all.filter(r => RC.dv.nh === 'all' || r.nh === RC.dv.nh);
  $('dv-list').innerHTML = rows.length ? rows.map(dvCard).join('') : '<div class="note" style="grid-column:1/-1">Chưa có dịch vụ nào trong nhóm này.</div>';
  renderDvForm();
  const _dvAdd = $('dv-add'); if (_dvAdd) _dvAdd.style.display = (typeof DN === 'object' && DN.laNhanVien()) ? 'none' : '';
}

/* --- form dịch vụ --- */
function openDvForm(id) {
  const r = id ? V[id] : null;
  RF = { id: id || '', tm: r ? !!r.tm : true, ten: r ? r.ten : '', nh: r ? r.nh : (RC.dv.nh !== 'all' ? RC.dv.nh : ''), gb: r ? r.gb || 0 : 0, ph: r ? r.ph || 0 : 0,
    don: r && r.don != null && r.don !== '' ? r.don : '', giuong: r ? !!r.giuong : true, them: r ? !!r.them : false, mt: r ? r.mt || '' : '' };
  renderDV();
  setTimeout(() => { const f = $('rf'); if (f && f.scrollIntoView) f.scrollIntoView({ block: 'start', behavior: 'smooth' }); }, 40);
}
function renderDvForm() {
  const box = $('dv-form'); if (!box) return;
  if (!RF) { box.innerHTML = ''; return; }
  const nhs = nhOrder(vList());
  box.innerHTML = '<div class="eform" id="rf"><h3>' + (RF.id ? 'Sửa' : 'Thêm') + ' dịch vụ</h3>'
    + '<div class="g3"><div class="fld"><label for="rf-ten">Tên dịch vụ</label><input type="text" id="rf-ten" value="' + esc(RF.ten) + '"></div>'
    + '<div class="fld"><label for="rf-nh">Nhóm</label><input type="text" id="rf-nh" list="rf-nhs" value="' + esc(RF.nh) + '"><datalist id="rf-nhs">' + nhs.map(n => '<option value="' + esc(n) + '">').join('') + '</datalist></div>'
    + '<div class="fld"><label for="rf-gb">Giá bán (đ)</label><input type="text" inputmode="numeric" id="rf-gb" value="' + (RF.gb > 0 ? fmtMoney(RF.gb) : '') + '" placeholder="0"></div></div>'
    + '<div class="g3" style="margin-top:10px"><div class="fld"><label for="rf-ph">Thời lượng (phút)</label><input type="text" inputmode="numeric" id="rf-ph" value="' + esc(RF.ph || '') + '" placeholder="VD: 60"><span class="help">Quyết định ô giờ bị giữ trên timeline.</span></div>'
    + '<div class="fld"><label for="rf-don">Phút dọn dẹp sau khi làm</label><input type="text" inputmode="numeric" id="rf-don" value="' + esc(RF.don) + '" placeholder="Để trống = dùng mặc định (' + esc(cfg().don || 0) + ')"></div>'
    + '<div class="fld"><label>Tuỳ chọn</label><label class="row" style="gap:8px;min-height:44px"><input type="checkbox" id="rf-giuong"' + (RF.giuong ? ' checked' : '') + '> Cần giường gội</label><label class="row" style="gap:8px;min-height:44px"><input type="checkbox" id="rf-them"' + (RF.them ? ' checked' : '') + '> Là dịch vụ thêm (cộng vào gói khác)</label></div></div>'
    + '<div class="fld" style="margin-top:10px"><label for="rf-mt">Mô tả hiển thị</label><textarea id="rf-mt" rows="2">' + esc(RF.mt) + '</textarea></div>'
    + '<div class="row end" style="margin-top:12px"><button class="btn" type="button" id="rf-cancel">Huỷ</button><button class="btn pri" type="button" id="rf-save">Lưu</button></div></div>';
  const f = $('rf');
  f.addEventListener('input', rfInput); f.addEventListener('change', rfChange); f.addEventListener('click', rfClick);
  bindMoney($('rf-gb'), v => { RF.gb = v; });
}
function rfInput(e) {
  const t = e.target;
  if (t.id === 'rf-ten') RF.ten = t.value; else if (t.id === 'rf-nh') RF.nh = t.value; else if (t.id === 'rf-mt') RF.mt = t.value;
  else if (t.id === 'rf-ph') RF.ph = parseInt(t.value.replace(/\D/g, ''), 10) || 0;
  else if (t.id === 'rf-don') { const v = t.value.replace(/\D/g, ''); RF.don = v === '' ? '' : parseInt(v, 10); }
}
function rfChange(e) {
  if (e.target.id === 'rf-giuong') RF.giuong = e.target.checked;
  else if (e.target.id === 'rf-them') RF.them = e.target.checked;
}
function rfClick(e) {
  if (e.target.closest('#rf-cancel')) { RF = null; renderDV(); return; }
  if (e.target.closest('#rf-save')) saveDvForm();
}
function saveDvForm() {
  const ten = RF.ten.trim(), nh = RF.nh.trim();
  if (!ten) { toast('Bạn chưa nhập tên.', 'err'); $('rf-ten').focus(); return; }
  if (!nh) { toast('Bạn chưa chọn nhóm.', 'err'); $('rf-nh').focus(); return; }
  if (!RF.them && !(RF.ph > 0)) { toast('Hãy nhập thời lượng (phút) để đặt lịch được. Dịch vụ thêm thì tích “Là dịch vụ thêm”.', 'err'); $('rf-ph').focus(); return; }
  if (vList().some(r => r.id !== RF.id && noAcc(r.ten) === noAcc(ten))) { toast('Đã có dịch vụ trùng tên này.', 'err'); return; }
  const f = { ten: ten, nh: nh, gb: RF.gb || 0, ph: RF.them ? 0 : RF.ph, don: RF.don === '' ? null : RF.don, giuong: RF.giuong ? 1 : 0, them: RF.them ? 1 : 0, mt: RF.mt.trim(), nw: 0 };
  if (RF.id) {
    if (RF.tm) { const x = state.dvNew.find(z => z.id === RF.id); if (x) Object.assign(x, f); } else state.dv[RF.id] = Object.assign(state.dv[RF.id] || {}, f);
  } else state.dvNew.push(Object.assign({ id: uid('d') }, f));
  RF = null; save(); build(); renderAll(); toast('Đã lưu.', 'ok');
}
function delDv(id) {
  const r = V[id]; if (!r) return;
  const nb = lichList().filter(b => (b.dvs || []).indexOf(id) >= 0).length;
  ask('Xoá dịch vụ?', '<p>Xoá <b>' + esc(r.ten) + '</b>.' + (nb ? ' Có <b>' + nb + '</b> lịch đã đặt đang dùng dịch vụ này; các lịch đó vẫn còn nhưng sẽ hiện “(dịch vụ đã xoá)” và tính thời lượng đã lưu.' : '') + ' Bạn có thể hoàn tác ngay sau đó.</p>', 'Xoá', () => {
    const sn = takeSnap();
    if (r.tm) state.dvNew = state.dvNew.filter(z => z.id !== id); else state.dvDel[id] = 1;
    if (RF && RF.id === id) RF = null;
    save(); build(); renderAll(); toast('Đã xoá “' + r.ten + '”.', 'ok', { label: 'Hoàn tác', fn: () => putSnap(sn) });
  }, true);
}
function dupDv(id) {
  const r = V[id]; if (!r) return;
  const c = clone(r); delete c.tm; c.id = uid('d'); c.ten = r.ten + ' (bản sao)';
  state.dvNew.push(c); save(); build(); renderAll(); toast('Đã nhân bản. Bấm “Sửa” ở bản sao để chỉnh.', 'ok');
}

$('s-dv').addEventListener('click', e => {
  const c = e.target.closest('[data-dnh]'); if (c) { RC.dv.nh = c.dataset.dnh; renderDV(); return; }
  const el = e.target.closest('[data-ra]'); if (!el) return;
  const a = el.dataset.ra, id = el.dataset.id;
  if (a === 'edit') openDvForm(id); else if (a === 'dup') dupDv(id); else if (a === 'del') delDv(id);
});
$('dv-add').onclick = () => { if (typeof DN === 'object' && DN.laNhanVien()) return; openDvForm(''); };
$('dv-xls').onclick = () => {
  const rows = [['Nhóm', 'Dịch vụ', 'Thời lượng (phút)', 'Cần giường', 'Dịch vụ thêm', 'Giá bán', 'Mô tả']];
  vList().forEach(r => rows.push([r.nh, r.ten, r.ph || '', r.giuong ? 'Có' : '', r.them ? 'Có' : '', r.gb || 0, r.mt || '']));
  XLS(xlsName('Dich vu'), [{ name: 'Dịch vụ', rows: rows, widths: [16, 40, 12, 10, 12, 12, 60] }]);
};

/* Nhận ngữ cảnh từ ô tìm kiếm: hiện mọi nhóm rồi nháy dòng dịch vụ được chọn */
function onHandoff(h) {
  if (h.nhAll) RC.dv.nh = 'all';
  if (h.flash) setTimeout(() => flash($('rec-' + h.flash)), 120);
}
