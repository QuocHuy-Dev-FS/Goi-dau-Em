'use strict';
/* Trang Kho nguyên liệu */
/* ---------------- KHO ---------------- */
const KS = { nh: 'all', hang: 'all', sort: 'nh', edit: null };
const KHO_SORTS = [['nh', 'Theo nhóm, A→Z'], ['ten', 'Tên A→Z'], ['tenz', 'Tên Z→A'], ['gia', 'Giá mua thấp → cao'], ['giaz', 'Giá mua cao → thấp'], ['thieu', 'Chưa có giá lên đầu']];

function setKho(id, patch) {
  const r = K[id]; if (!r) return;
  if (r.tm) { const x = state.khoNew.find(z => z.id === id); if (x) Object.assign(x, patch); }
  else state.kho[id] = Object.assign(state.kho[id] || {}, patch);
  save(); build();
}
function khoRowHtml(r) {
  const u = khoUnit(r.id);
  return '<tr data-k="' + r.id + '"><td><b>' + esc(r.ten) + '</b>' + (r.hang ? '<div class="mini">' + esc(r.hang) + '</div>' : '') + (r.nw ? ' <span class="tag o" title="Chưa có giá thật">giá tham khảo</span>' : '') + (r.tm ? ' <span class="tag b">bạn thêm</span>' : '') + '</td>'
    + '<td>' + esc(r.dg || (qf(r.pq) + ' ' + (r.pu || ''))) + '</td>'
    + '<td class="num"><input type="text" inputmode="numeric" class="kgia" data-k="' + r.id + '" value="' + (r.gia > 0 ? fmtMoney(r.gia) : '') + '" placeholder="0" style="width:112px;text-align:right" aria-label="Giá mua ' + esc(r.ten) + '"></td>'
    + '<td class="num">' + qf(r.uq) + ' ' + esc(r.uu || '') + '</td>'
    + '<td class="num" id="ku-' + r.id + '"><b>' + (r.gia > 0 ? d2(u) : '—') + '</b>' + (r.uu ? '<div class="mini">/ ' + esc(r.uu) + '</div>' : '') + '</td>'
    + '<td class="no-print" style="white-space:nowrap"><button class="btn sm" type="button" data-a="ke" data-k="' + r.id + '" aria-label="Sửa">' + ic('edit', 'sm') + '</button> <button class="btn sm" type="button" data-a="kd" data-k="' + r.id + '" aria-label="Xoá">' + ic('trash', 'sm') + '</button></td></tr>';
}
function renderKho() {
  const all = kList();
  const nhs = nhOrder(all);
  if (KS.nh !== 'all' && nhs.indexOf(KS.nh) < 0) KS.nh = 'all';
  $('kho-chips').innerHTML = ['all'].concat(nhs).map(n => '<button type="button" class="chip' + (KS.nh === n ? ' on' : '') + '" data-nh="' + esc(n) + '">' + (n === 'all' ? 'Tất cả (' + all.length + ')' : esc(n) + ' (' + all.filter(r => r.nh === n).length + ')') + '</button>').join('');
  const hangs = []; all.forEach(r => { if (r.hang && hangs.indexOf(r.hang) < 0) hangs.push(r.hang); }); hangs.sort(cmpVi);
  if (KS.hang !== 'all' && hangs.indexOf(KS.hang) < 0) KS.hang = 'all';
  $('kho-hang').innerHTML = optHtml([['all', 'Mọi hãng']].concat(hangs.map(h => [h, h])), KS.hang);
  $('kho-sort').innerHTML = optHtml(KHO_SORTS, KS.sort);
  let rows = all.filter(r => (KS.nh === 'all' || r.nh === KS.nh) && (KS.hang === 'all' || r.hang === KS.hang));
  const so = KS.sort;
  rows.sort((a, b) => so === 'ten' ? cmpVi(a.ten, b.ten) : so === 'tenz' ? cmpVi(b.ten, a.ten) : so === 'gia' ? (a.gia - b.gia) || cmpVi(a.ten, b.ten) : so === 'giaz' ? (b.gia - a.gia) || cmpVi(a.ten, b.ten)
    : so === 'thieu' ? ((a.gia > 0) - (b.gia > 0)) || cmpVi(a.ten, b.ten) : (nhs.indexOf(a.nh) - nhs.indexOf(b.nh)) || cmpVi(a.ten, b.ten));
  const thieu = all.filter(r => !(r.gia > 0)).length;
  let h = thieu ? '<div class="note warn">Còn <b>' + thieu + '</b> nguyên liệu chưa có giá mua, nên giá vốn các dịch vụ dùng chúng đang tính 0đ. Gõ giá thẳng vào cột “Giá mua”.</div>' : '<div class="note ok">✓ Mọi nguyên liệu đều đã có giá.</div>';
  if (!rows.length) h += '<div class="note">Không có nguyên liệu nào khớp bộ lọc.</div>';
  else {
    h += '<div class="tbl-wrap"><table class="d"><thead><tr><th>Nguyên liệu</th><th>Đóng gói</th><th class="num">Giá mua (đ)</th><th class="num">Dùng được</th><th class="num">Đơn giá</th><th class="no-print"></th></tr></thead><tbody>';
    let cur = null;
    rows.forEach(r => { if (so === 'nh' && r.nh !== cur) { cur = r.nh; h += '<tr class="cat-row"><td colspan="6">' + esc(r.nh) + '</td></tr>'; } h += khoRowHtml(r); });
    h += '</tbody></table></div>';
  }
  $('kho-tb').innerHTML = h;
  rows.forEach(r => { const el = $('kho-tb').querySelector('input.kgia[data-k="' + r.id + '"]'); if (el) bindMoney(el, v => { setKho(r.id, { gia: v, nw: v > 0 ? 0 : 1 }); const u = $('ku-' + r.id); if (u) u.firstChild.textContent = v > 0 ? d2(khoUnit(r.id)) : '—'; }); });
  renderKhoForm();
}
function renderKhoForm() {
  const box = $('kho-form'), e = KS.edit;
  if (!e) { box.innerHTML = ''; return; }
  const nhs = nhOrder(kList());
  box.innerHTML = '<div class="eform"><h3>' + (e.id ? 'Sửa nguyên liệu' : 'Thêm nguyên liệu') + '</h3>'
    + '<div class="g3"><div class="fld"><label for="kf-ten">Tên nguyên liệu</label><input type="text" id="kf-ten" value="' + esc(e.ten) + '"></div>'
    + '<div class="fld"><label for="kf-hang">Hãng / nhà cung cấp</label><input type="text" id="kf-hang" value="' + esc(e.hang) + '" placeholder="Có thể để trống"></div>'
    + '<div class="fld"><label for="kf-nh">Nhóm</label><input type="text" id="kf-nh" list="kf-nhs" value="' + esc(e.nh) + '"><datalist id="kf-nhs">' + nhs.map(n => '<option value="' + esc(n) + '">').join('') + '</datalist></div></div>'
    + '<div class="g3" style="margin-top:10px"><div class="fld"><label for="kf-gia">Giá mua 1 gói (đ)</label><input type="text" inputmode="numeric" id="kf-gia" value="' + (e.gia > 0 ? fmtMoney(e.gia) : '') + '" placeholder="0"></div>'
    + '<div class="fld"><label for="kf-pq">Gói có bao nhiêu</label><div class="row" style="flex-wrap:nowrap"><input type="text" inputmode="decimal" id="kf-pq" value="' + qf(e.pq) + '" style="width:90px"><input type="text" id="kf-pu" value="' + esc(e.pu) + '" placeholder="chai, gói…"></div></div>'
    + '<div class="fld"><label for="kf-uq">Dùng được sau hao hụt</label><div class="row" style="flex-wrap:nowrap"><input type="text" inputmode="decimal" id="kf-uq" value="' + qf(e.uq) + '" style="width:90px"><input type="text" id="kf-uu" value="' + esc(e.uu) + '" placeholder="ml, g, cái…"></div><span class="help">Đơn vị bạn dùng khi pha chế. Công thức tính theo đơn vị này.</span></div></div>'
    + '<div class="fld" style="margin-top:10px"><label for="kf-dg">Ghi chú đóng gói (không bắt buộc)</label><input type="text" id="kf-dg" value="' + esc(e.dg) + '" placeholder="VD: chai 500 ml"></div>'
    + '<div class="sumbox" id="kf-pv"></div>'
    + '<div class="row end"><button class="btn" type="button" id="kf-cancel">Huỷ</button><button class="btn pri" type="button" id="kf-save">Lưu</button></div></div>';
  bindMoney($('kf-gia'), v => { e.gia = v; kfPv(); }); bindQty($('kf-pq'), v => { e.pq = v; kfPv(); }); bindQty($('kf-uq'), v => { e.uq = v; kfPv(); });
  ['ten', 'hang', 'nh', 'pu', 'uu', 'dg'].forEach(k => $('kf-' + k).addEventListener('input', ev => { e[k] = ev.target.value; kfPv(); }));
  $('kf-cancel').onclick = () => { KS.edit = null; renderKhoForm(); };
  $('kf-save').onclick = saveKhoForm;
  kfPv();
  setTimeout(() => { const t = $('kf-ten'); if (t && !e.id && t.scrollIntoView) t.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, 30);
}
function kfPv() { const e = KS.edit, p = $('kf-pv'); if (!p || !e) return; p.innerHTML = e.uq > 0 ? '<div><span>Đơn giá khi pha chế</span><b>' + (e.gia > 0 ? d2(e.gia / e.uq) : '0đ') + ' / ' + esc(e.uu || 'đơn vị') + '</b></div>' : '<div><span>Nhập “dùng được” lớn hơn 0 để tính đơn giá.</span></div>'; }
function openKhoForm(id) {
  const r = id ? K[id] : null;
  KS.edit = r ? { id: r.id, tm: !!r.tm, nh: r.nh, ten: r.ten, hang: r.hang || '', dg: r.dg || '', gia: r.gia || 0, pq: r.pq || 1, pu: r.pu || '', uq: r.uq || 1, uu: r.uu || '', nw: r.nw }
    : { id: '', nh: KS.nh !== 'all' ? KS.nh : '', ten: '', hang: '', dg: '', gia: 0, pq: 1, pu: '', uq: 1, uu: '', nw: 1 };
  renderKhoForm();
}
function saveKhoForm() {
  const e = KS.edit; if (!e) return;
  const ten = e.ten.trim(), nh = e.nh.trim();
  if (!ten) { toast('Bạn chưa nhập tên nguyên liệu.', 'err'); $('kf-ten').focus(); return; }
  if (!nh) { toast('Bạn chưa chọn nhóm.', 'err'); $('kf-nh').focus(); return; }
  if (!(e.uq > 0)) { toast('“Dùng được” phải lớn hơn 0.', 'err'); $('kf-uq').focus(); return; }
  if (!(e.pq > 0)) { toast('“Gói có bao nhiêu” phải lớn hơn 0.', 'err'); $('kf-pq').focus(); return; }
  if (kList().some(r => r.id !== e.id && noAcc(r.ten) === noAcc(ten) && noAcc(r.hang || '') === noAcc(e.hang.trim()))) { toast('Đã có nguyên liệu trùng tên và hãng này trong Kho.', 'err'); return; }
  const f = { nh: nh, ten: ten, hang: e.hang.trim(), dg: e.dg.trim(), gia: e.gia || 0, pq: e.pq, pu: e.pu.trim(), uq: e.uq, uu: e.uu.trim(), nw: e.gia > 0 ? 0 : 1 };
  if (e.id) setKho(e.id, f);
  else { state.khoNew.push(Object.assign({ id: uid('k') }, f)); save(); build(); }
  KS.edit = null; renderAll(); toast('Đã lưu nguyên liệu.', 'ok');
}
function delKho(id) {
  const r = K[id]; if (!r) return;
  const u = usedByKho(id);
  if (u.length) { info('Chưa xoá được', '<p><b>' + esc(r.ten) + '</b> đang được dùng trong ' + u.length + ' công thức. Hãy bỏ nguyên liệu này khỏi các công thức đó trước:</p>' + listHtml(u)); return; }
  ask('Xoá nguyên liệu?', '<p>Xoá <b>' + esc(khoLabel(r)) + '</b> khỏi Kho. Bạn có thể bấm “Hoàn tác” ngay sau đó.</p>', 'Xoá', () => {
    const sn = takeSnap();
    if (r.tm) state.khoNew = state.khoNew.filter(z => z.id !== id); else state.khoDel[id] = 1;
    save(); build(); renderAll(); toast('Đã xoá “' + r.ten + '”.', 'ok', { label: 'Hoàn tác', fn: () => putSnap(sn) });
  }, true);
}
function xuatKhoXls() {
  const rows = [['Nhóm', 'Tên', 'Hãng', 'Đóng gói', 'Giá mua (đ)', 'Gói có', 'Đơn vị gói', 'Dùng được', 'Đơn vị dùng', 'Đơn giá', 'Ghi chú']];
  kList().forEach(r => rows.push([r.nh, r.ten, r.hang || '', r.dg || '', r.gia || 0, r.pq, r.pu || '', r.uq, r.uu || '', Math.round(khoUnit(r.id) * 100) / 100, r.nw ? 'Giá tham khảo' : '']));
  XLS(xlsName('Kho nguyen lieu'), [{ name: 'Kho', rows: rows, widths: [22, 30, 16, 18, 14, 9, 11, 11, 11, 11, 16] }]);
}
$('s-kho').addEventListener('click', e => {
  let el;
  if ((el = e.target.closest('[data-nh]'))) { KS.nh = el.dataset.nh; renderKho(); return; }
  if ((el = e.target.closest('[data-a="ke"]'))) { openKhoForm(el.dataset.k); return; }
  if ((el = e.target.closest('[data-a="kd"]'))) { delKho(el.dataset.k); return; }
});
$('kho-hang').onchange = e => { KS.hang = e.target.value; renderKho(); };
$('kho-sort').onchange = e => { KS.sort = e.target.value; renderKho(); };
$('kho-add').onclick = () => openKhoForm('');
$('kho-xls').onclick = xuatKhoXls;
$('s-kho').addEventListener('change', e => { if (e.target.classList.contains('kgia')) { renderNav(); } });

/* Nhận ngữ cảnh từ ô tìm kiếm: bỏ lọc rồi nháy dòng được chọn */
function onHandoff(h) {
  if (!h.flash) return;
  KS.nh = 'all'; KS.hang = 'all';
  setTimeout(() => { renderKho(); const tr = $('kho-tb').querySelector('tr[data-k="' + h.flash + '"]'); if (tr) flash(tr); }, 120);
}
