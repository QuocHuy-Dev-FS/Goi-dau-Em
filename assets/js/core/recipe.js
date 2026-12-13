'use strict';
/* Thẻ công thức + form nguyên liệu, dùng chung cho Bán thành phẩm và Dịch vụ. Nạp trước pages/*.js */
/* ---------------- CÔNG THỨC (dùng chung BTP + Dịch vụ) ---------------- */
const RC = { btp: { edit: false, err: false }, dv: { edit: false, err: false, nh: 'all' } };
let RF = null; /* mô hình form đang mở */

function lineInfo(l) {
  if (l[0] === 1) { const b = B[l[1]]; return { ten: b ? b.ten : '(bán thành phẩm đã xoá)', dv: b ? b.yu : '', u: btpUnit(l[1]), ok: lineOK(l), tag: 'BTP' }; }
  const k = K[l[1]]; return { ten: k ? khoLabel(k) : '(nguyên liệu đã xoá)', dv: k ? k.uu : '', u: khoUnit(l[1]), ok: lineOK(l), tag: '' };
}
function recCard(r, isBtp) {
  const errs = recErrors(r, isBtp), warns = isBtp ? [] : dvWarn(r);
  const c = batchCost(r);
  let h = '<div class="card' + (errs.length ? ' err' : '') + '" id="rec-' + r.id + '"><div class="c-head"><div style="min-width:0"><h3 style="margin:0">' + esc(r.ten) + '</h3><div class="row" style="gap:6px;margin-top:4px">';
  if (isBtp) h += '<span class="tag b">Mẻ ra ' + qf(r.yq) + ' ' + esc(r.yu || '') + '</span>';
  else {
    h += '<span class="tag">' + esc(r.nh) + '</span>' + (r.them ? '<span class="tag o">dịch vụ thêm</span>' : (r.ph > 0 ? '<span class="tag">⏱ ' + r.ph + ' phút</span>' : '<span class="tag x">chưa có thời lượng</span>')) + (r.giuong ? '<span class="tag gr">dùng giường gội</span>' : '') + (r.nw ? '<span class="tag o">cần điền thông tin</span>' : '');
  }
  h += '</div></div><div class="c-cost">' + (errs.length ? '<span style="color:var(--red-x)">chưa tính được</span>' : d0(c) + '<small>' + (isBtp ? (r.yq > 0 ? '1 ' + esc(r.yu || 'đơn vị') + ' = ' + d2(c / r.yq) : 'cả mẻ') : 'giá vốn / lượt') + '</small>') + '</div></div>';
  if (!isBtp) {
    if (r.mt) h += '<div class="mini" style="margin:6px 0">' + esc(r.mt) + '</div>';
    if (r.gb > 0 && !errs.length) { const p = c / r.gb * 100; h += '<div class="row" style="gap:8px;margin:6px 0"><span>Giá bán <b>' + d0(r.gb) + '</b></span>' + (c > 0 ? '<span class="badge ' + pctClass(p) + '">giá vốn ' + pctS(p) + '</span>' : '') + '</div>'; }
  }
  if (errs.length) h += '<div class="note err" style="margin:8px 0"><b>Cần xem lại:</b> ' + errs.map(esc).join(' · ') + '</div>';
  if (warns.length) h += '<div class="note warn" style="margin:8px 0">' + warns.map(esc).join('<br>') + '</div>';
  if ((r.ing || []).length) {
    h += '<table class="ing"><thead><tr><th>Nguyên liệu</th><th class="num">Định lượng</th><th class="num">Đơn giá</th><th class="num">Thành tiền</th></tr></thead><tbody>';
    r.ing.forEach(l => { const i = lineInfo(l), bad = !i.ok || !(l[2] > 0); h += '<tr' + (bad ? ' class="bad"' : '') + '><td>' + esc(i.ten) + (i.tag ? ' <span class="tag b">' + i.tag + '</span>' : '') + '</td><td class="num">' + (l[2] > 0 ? qf(l[2]) + ' ' + esc(i.dv || '') : '—') + '</td><td class="num">' + d2(i.u) + '</td><td class="num">' + d0(i.u * (l[2] || 0)) + '</td></tr>'; });
    h += '<tr><td colspan="3"><b>Tổng ' + (isBtp ? 'cả mẻ' : 'giá vốn') + '</b></td><td class="num"><b>' + d0(c) + '</b></td></tr></tbody></table>';
  }
  if ((r.st || []).length) h += '<ol class="how">' + r.st.map(s => '<li>' + esc(s) + '</li>').join('') + '</ol>';
  if (r.note) h += '<div class="c-note">' + esc(r.note) + '</div>';
  h += '<div class="c-acts no-print"><button class="btn sm" type="button" data-ra="edit" data-id="' + r.id + '">' + ic('edit', 'sm') + ' Sửa</button><button class="btn sm" type="button" data-ra="dup" data-id="' + r.id + '">Nhân bản</button><button class="btn sm" type="button" data-ra="del" data-id="' + r.id + '">' + ic('trash', 'sm') + ' Xoá</button></div></div>';
  return h;
}
/* --- form công thức --- */
function newRow() { return { t: 0, ten: '', hang: '', ref: '', q: 0 }; }
function rowFromLine(l) {
  if (l[0] === 1) return { t: 1, ten: '', hang: '', ref: l[1], q: l[2] };
  const k = K[l[1]]; return { t: 0, ten: k ? k.ten : '', hang: k ? (k.hang || '') : '', ref: k ? l[1] : '', q: l[2] };
}
function openRecForm(kind, id) {
  const isBtp = kind === 'btp', r = id ? (isBtp ? B[id] : V[id]) : null;
  RF = { kind: kind, id: id || '', tm: r ? !!r.tm : true, ten: r ? r.ten : '', st: r ? (r.st || []).join('\n') : '', note: r ? (r.note || '') : '',
    rows: r && (r.ing || []).length ? r.ing.map(rowFromLine) : [newRow()],
    yq: r ? r.yq || 0 : 0, yu: r ? r.yu || '' : '',
    nh: r ? r.nh : (RC.dv.nh !== 'all' ? RC.dv.nh : ''), gb: r ? r.gb || 0 : 0, ph: r ? r.ph || 0 : 0, don: r && r.don != null && r.don !== '' ? r.don : '', giuong: r ? !!r.giuong : true, them: r ? !!r.them : false, mt: r ? r.mt || '' : '' };
  (isBtp ? renderBtp : renderDV)();
  setTimeout(() => { const f = $('rf'); if (f && f.scrollIntoView) f.scrollIntoView({ block: 'start', behavior: 'smooth' }); }, 40);
}
function renderRecForm(kind) {
  const box = $(kind === 'btp' ? 'btp-form' : 'dv-form'); if (!box) return;
  if (!RF || RF.kind !== kind) { box.innerHTML = ''; return; }
  const isBtp = kind === 'btp';
  let h = '<div class="eform" id="rf"><h3>' + (RF.id ? 'Sửa ' : 'Thêm ') + (isBtp ? 'bán thành phẩm' : 'dịch vụ') + '</h3>';
  if (isBtp) {
    h += '<div class="g3"><div class="fld"><label for="rf-ten">Tên</label><input type="text" id="rf-ten" value="' + esc(RF.ten) + '"></div>'
      + '<div class="fld"><label for="rf-yq">Mẻ ra được</label><input type="text" inputmode="decimal" id="rf-yq" value="' + (RF.yq ? qf(RF.yq) : '') + '" placeholder="VD: 2000"></div>'
      + '<div class="fld"><label for="rf-yu">Đơn vị</label><input type="text" id="rf-yu" value="' + esc(RF.yu) + '" placeholder="ml, g, phần…"></div></div>';
  } else {
    const nhs = nhOrder(vList());
    h += '<div class="g3"><div class="fld"><label for="rf-ten">Tên dịch vụ</label><input type="text" id="rf-ten" value="' + esc(RF.ten) + '"></div>'
      + '<div class="fld"><label for="rf-nh">Nhóm</label><input type="text" id="rf-nh" list="rf-nhs" value="' + esc(RF.nh) + '"><datalist id="rf-nhs">' + nhs.map(n => '<option value="' + esc(n) + '">').join('') + '</datalist></div>'
      + '<div class="fld"><label for="rf-gb">Giá bán (đ)</label><input type="text" inputmode="numeric" id="rf-gb" value="' + (RF.gb > 0 ? fmtMoney(RF.gb) : '') + '" placeholder="0"></div></div>'
      + '<div class="g3" style="margin-top:10px"><div class="fld"><label for="rf-ph">Thời lượng (phút)</label><input type="text" inputmode="numeric" id="rf-ph" value="' + (RF.ph || '') + '" placeholder="VD: 60"><span class="help">Quyết định ô giờ bị giữ trên timeline.</span></div>'
      + '<div class="fld"><label for="rf-don">Phút dọn dẹp sau khi làm</label><input type="text" inputmode="numeric" id="rf-don" value="' + RF.don + '" placeholder="Để trống = dùng mặc định (' + (cfg().don || 0) + ')"></div>'
      + '<div class="fld"><label>Tuỳ chọn</label><label class="row" style="gap:8px;min-height:44px"><input type="checkbox" id="rf-giuong"' + (RF.giuong ? ' checked' : '') + '> Cần giường gội</label><label class="row" style="gap:8px;min-height:44px"><input type="checkbox" id="rf-them"' + (RF.them ? ' checked' : '') + '> Là dịch vụ thêm (cộng vào gói khác)</label></div></div>'
      + '<div class="fld" style="margin-top:10px"><label for="rf-mt">Mô tả hiển thị</label><textarea id="rf-mt" rows="2">' + esc(RF.mt) + '</textarea></div>';
  }
  h += '<h4 style="margin:16px 0 6px">Nguyên liệu</h4><div id="rf-rows"></div><div class="row" style="margin:6px 0"><button class="btn sm" type="button" id="rf-addrow">+ Thêm dòng</button></div>'
    + '<div class="g2"><div class="fld"><label for="rf-st">Cách làm (mỗi dòng 1 bước)</label><textarea id="rf-st" rows="4" placeholder="VD: Pha nước thảo dược 40°C.">' + esc(RF.st) + '</textarea></div>'
    + '<div class="fld"><label for="rf-note">Ghi chú</label><textarea id="rf-note" rows="4">' + esc(RF.note) + '</textarea></div></div>'
    + '<div class="sumbox" id="rf-pv"></div><div class="row end"><button class="btn" type="button" id="rf-cancel">Huỷ</button><button class="btn pri" type="button" id="rf-save">Lưu</button></div></div>';
  box.innerHTML = h;
  rfRows(); rfPrev();
  const f = $('rf');
  f.addEventListener('input', rfInput); f.addEventListener('change', rfChange); f.addEventListener('click', rfClick);
  bindQty($('rf-yq') || document.createElement('input'), v => { RF.yq = v; rfPrev(); });
  if (!isBtp) { bindMoney($('rf-gb'), v => { RF.gb = v; rfPrev(); }); }
}
function rowNames(t, self) {
  if (t === 1) return bList().filter(b => b.id !== self).sort((a, b) => cmpVi(a.ten, b.ten)).map(b => [b.id, b.ten]);
  const m = {}; kList().forEach(k => { (m[k.nh] = m[k.nh] || []).push(k); });
  return m;
}
function rfRows() {
  const box = $('rf-rows'); if (!box) return;
  const self = RF.kind === 'btp' ? RF.id : '';
  box.innerHTML = RF.rows.map((r, i) => {
    let sel, hang = '', unit = '', up = 0;
    if (r.t === 1) {
      const names = rowNames(1, self);
      sel = '<select data-f="ref" data-i="' + i + '" aria-label="Bán thành phẩm"><option value="">— chọn BTP —</option>' + optHtml(names, r.ref) + '</select>';
      const b = B[r.ref]; unit = b ? b.yu : ''; up = b ? btpUnit(r.ref) : 0;
    } else {
      const g = rowNames(0);
      const names = Object.keys(g);
      sel = '<select data-f="ten" data-i="' + i + '" aria-label="Nguyên liệu"><option value="">— chọn nguyên liệu —</option>' + names.map(n => {
        const tens = []; g[n].forEach(k => { if (tens.indexOf(k.ten) < 0) tens.push(k.ten); }); tens.sort(cmpVi);
        return '<optgroup label="' + esc(n) + '">' + tens.map(t => '<option value="' + esc(t) + '"' + (t === r.ten ? ' selected' : '') + '>' + esc(t) + '</option>').join('') + '</optgroup>';
      }).join('') + '</select>';
      const hs = kList().filter(k => k.ten === r.ten);
      hang = '<select data-f="hang" data-i="' + i + '" aria-label="Hãng"' + (hs.length < 2 ? ' disabled' : '') + '>' + (hs.length ? hs.map(k => '<option value="' + esc(k.hang || '') + '"' + ((k.hang || '') === r.hang ? ' selected' : '') + '>' + esc(k.hang || '(không hãng)') + '</option>').join('') : '<option>—</option>') + '</select>';
      const k = K[r.ref]; unit = k ? k.uu : ''; up = k ? khoUnit(r.ref) : 0;
    }
    return '<div class="mrow rf" data-row="' + i + '"><select data-f="t" data-i="' + i + '" aria-label="Loại"><option value="0"' + (r.t === 0 ? ' selected' : '') + '>Nguyên liệu</option><option value="1"' + (r.t === 1 ? ' selected' : '') + '>Bán thành phẩm</option></select>'
      + sel + (r.t === 1 ? '<span></span>' : hang)
      + '<input type="text" inputmode="decimal" data-f="q" data-i="' + i + '" value="' + (r.q ? qf(r.q) : '') + '" placeholder="Số lượng" aria-label="Số lượng">'
      + '<span class="mini" style="min-width:96px"><span>' + esc(unit || '') + '</span><br><b data-rt="' + i + '">' + (r.q > 0 && up ? d0(up * r.q) : '') + '</b></span>'
      + '<button class="btn sm" type="button" data-f="del" data-i="' + i + '" aria-label="Xoá dòng">' + ic('close', 'sm') + '</button></div>';
  }).join('');
}
function rfLines() {
  const out = [];
  RF.rows.forEach(r => { if (r.ref) out.push([r.t, r.ref, r.q || 0]); });
  return out;
}
function rfPrev() {
  const p = $('rf-pv'); if (!p) return;
  const lines = rfLines(), c = lines.reduce((s, l) => s + lineUnit(l, RF.kind === 'btp' && RF.id ? { [RF.id]: 1 } : {}) * (l[2] || 0), 0);
  RF.rows.forEach((r, i) => { const el = document.querySelector('#rf-rows [data-rt="' + i + '"]'); if (el) { const up = r.ref ? lineUnit([r.t, r.ref, 1], RF.kind === 'btp' && RF.id ? { [RF.id]: 1 } : {}) : 0; el.textContent = r.q > 0 && up ? d0(up * r.q) : ''; } });
  let h = '<div><span>Giá vốn ' + (RF.kind === 'btp' ? 'cả mẻ' : 'mỗi lượt') + '</span><b>' + d0(c) + '</b></div>';
  if (RF.kind === 'btp') h += '<div><span>Giá 1 ' + esc(RF.yu || 'đơn vị') + '</span><b>' + (RF.yq > 0 ? d2(c / RF.yq) : '—') + '</b></div>';
  else if (RF.gb > 0 && c > 0) { const pc = c / RF.gb * 100; h += '<div><span>% giá vốn so với giá bán</span><b><span class="badge ' + pctClass(pc) + '">' + pctS(pc) + '</span></b></div><div><span>Gợi ý giá bán để giá vốn ' + (state.gvPct.v || 30) + '%</span><b>' + d0(suggest(c, state.gvPct.v || 30)) + '</b></div>'; }
  p.innerHTML = h;
}
function rfInput(e) {
  const t = e.target, f = t.dataset.f, i = +t.dataset.i;
  if (t.id === 'rf-ten') RF.ten = t.value; else if (t.id === 'rf-yu') RF.yu = t.value; else if (t.id === 'rf-nh') RF.nh = t.value;
  else if (t.id === 'rf-ph') { RF.ph = parseInt(t.value.replace(/\D/g, ''), 10) || 0; }
  else if (t.id === 'rf-don') { const v = t.value.replace(/\D/g, ''); RF.don = v === '' ? '' : parseInt(v, 10); }
  else if (t.id === 'rf-mt') RF.mt = t.value; else if (t.id === 'rf-st') RF.st = t.value; else if (t.id === 'rf-note') RF.note = t.value;
  else if (f === 'q') { RF.rows[i].q = parseQty(t.value); rfPrev(); }
}
function rfChange(e) {
  const t = e.target, f = t.dataset.f, i = +t.dataset.i;
  if (t.id === 'rf-giuong') { RF.giuong = t.checked; return; }
  if (t.id === 'rf-them') { RF.them = t.checked; return; }
  if (!f) return;
  const r = RF.rows[i]; if (!r) return;
  if (f === 't') { RF.rows[i] = { t: +t.value, ten: '', hang: '', ref: '', q: r.q }; rfRows(); rfPrev(); }
  else if (f === 'ten') {
    r.ten = t.value; const hs = kList().filter(k => k.ten === r.ten);
    r.hang = hs.length ? (hs[0].hang || '') : ''; r.ref = hs.length ? hs[0].id : ''; rfRows(); rfPrev();
  } else if (f === 'hang') { r.hang = t.value; const k = kList().find(x => x.ten === r.ten && (x.hang || '') === r.hang); r.ref = k ? k.id : ''; rfRows(); rfPrev(); }
  else if (f === 'ref') { r.ref = t.value; rfRows(); rfPrev(); }
}
function rfClick(e) {
  let el;
  if ((el = e.target.closest('[data-f="del"]'))) { RF.rows.splice(+el.dataset.i, 1); if (!RF.rows.length) RF.rows.push(newRow()); rfRows(); rfPrev(); return; }
  if (e.target.closest('#rf-addrow')) { RF.rows.push(newRow()); rfRows(); const s = document.querySelectorAll('#rf-rows select[data-f="ten"],#rf-rows select[data-f="ref"]'); if (s.length) s[s.length - 1].focus(); return; }
  if (e.target.closest('#rf-cancel')) { const k = RF.kind; RF = null; (k === 'btp' ? renderBtp : renderDV)(); return; }
  if (e.target.closest('#rf-save')) saveRecForm();
}
function saveRecForm() {
  const isBtp = RF.kind === 'btp', ten = RF.ten.trim();
  if (!ten) { toast('Bạn chưa nhập tên.', 'err'); $('rf-ten').focus(); return; }
  const bi = RF.rows.findIndex(r => (r.ref && !(r.q > 0)) || (!r.ref && r.q > 0));
  if (bi >= 0) { toast('Dòng ' + (bi + 1) + ' chưa đủ: cần chọn nguyên liệu và nhập số lượng.', 'err'); return; }
  const ing = rfLines();
  const ss = RF.st.split('\n').map(s => s.trim()).filter(Boolean);
  let f;
  if (isBtp) {
    if (!ing.length) { toast('Cần ít nhất 1 dòng nguyên liệu.', 'err'); return; }
    if (!(RF.yq > 0)) { toast('Hãy nhập “Mẻ ra được” lớn hơn 0.', 'err'); $('rf-yq').focus(); return; }
    if (!RF.yu.trim()) { toast('Hãy nhập đơn vị của mẻ (ml, g, phần…).', 'err'); $('rf-yu').focus(); return; }
    f = { ten: ten, yq: RF.yq, yu: RF.yu.trim(), ing: ing, st: ss, note: RF.note.trim(), nh: 'Bán thành phẩm' };
  } else {
    const nh = RF.nh.trim();
    if (!nh) { toast('Bạn chưa chọn nhóm.', 'err'); $('rf-nh').focus(); return; }
    if (!RF.them && !(RF.ph > 0)) { toast('Hãy nhập thời lượng (phút) để đặt lịch được. Dịch vụ thêm thì tích “Là dịch vụ thêm”.', 'err'); $('rf-ph').focus(); return; }
    f = { ten: ten, nh: nh, gb: RF.gb || 0, ph: RF.them ? 0 : RF.ph, don: RF.don === '' ? null : RF.don, giuong: RF.giuong ? 1 : 0, them: RF.them ? 1 : 0, mt: RF.mt.trim(), ing: ing, st: ss, note: RF.note.trim(), nw: 0 };
  }
  const list = isBtp ? bList() : vList();
  if (list.some(r => r.id !== RF.id && noAcc(r.ten) === noAcc(ten))) { toast('Đã có ' + (isBtp ? 'bán thành phẩm' : 'dịch vụ') + ' trùng tên này.', 'err'); return; }
  const nw = isBtp ? state.btpNew : state.dvNew, ov = isBtp ? state.btp : state.dv;
  if (RF.id) {
    if (RF.tm) { const x = nw.find(z => z.id === RF.id); if (x) Object.assign(x, f); } else ov[RF.id] = Object.assign(ov[RF.id] || {}, f);
  } else nw.push(Object.assign({ id: uid(isBtp ? 'b' : 'd') }, f));
  RF = null; save(); build(); renderAll(); toast('Đã lưu.', 'ok');
}
function delRec(kind, id) {
  const isBtp = kind === 'btp', r = isBtp ? B[id] : V[id]; if (!r) return;
  if (isBtp) { const u = usedByBtp(id); if (u.length) { info('Chưa xoá được', '<p><b>' + esc(r.ten) + '</b> đang được dùng trong:</p>' + listHtml(u)); return; } }
  const nb = isBtp ? 0 : lichList().filter(b => (b.dvs || []).indexOf(id) >= 0).length;
  ask('Xoá ' + (isBtp ? 'bán thành phẩm' : 'dịch vụ') + '?', '<p>Xoá <b>' + esc(r.ten) + '</b>.' + (nb ? ' Có <b>' + nb + '</b> lịch đã đặt đang dùng dịch vụ này; các lịch đó vẫn còn nhưng sẽ hiện “(dịch vụ đã xoá)” và tính thời lượng đã lưu.' : '') + ' Bạn có thể hoàn tác ngay sau đó.</p>', 'Xoá', () => {
    const sn = takeSnap(), nw = isBtp ? 'btpNew' : 'dvNew', del = isBtp ? state.btpDel : state.dvDel;
    if (r.tm) state[nw] = state[nw].filter(z => z.id !== id); else del[id] = 1;
    if (RF && RF.id === id) RF = null;
    save(); build(); renderAll(); toast('Đã xoá “' + r.ten + '”.', 'ok', { label: 'Hoàn tác', fn: () => putSnap(sn) });
  }, true);
}
function dupRec(kind, id) {
  const isBtp = kind === 'btp', r = isBtp ? B[id] : V[id]; if (!r) return;
  const c = clone(r); delete c.tm; c.id = uid(isBtp ? 'b' : 'd'); c.ten = r.ten + ' (bản sao)';
  (isBtp ? state.btpNew : state.dvNew).push(c); save(); build(); renderAll(); toast('Đã nhân bản. Bấm “Sửa” ở bản sao để chỉnh.', 'ok');
}
function recClick(kind, e) {
  let el;
  if ((el = e.target.closest('[data-ra]'))) {
    const a = el.dataset.ra, id = el.dataset.id;
    if (a === 'edit') openRecForm(kind, id); else if (a === 'dup') dupRec(kind, id); else if (a === 'del') delRec(kind, id);
  }
}
