'use strict';
/* Trang Khách hàng & thẻ nạp */
/* ================= KHÁCH HÀNG & THẺ NẠP ================= */
const KHS = { q: '', form: null, the: null };
const khStat = k => {
  const a = lichList().filter(b => b.khId === k.id), xong = a.filter(b => b.tt === 'xong');
  const last = a.filter(b => HOLD(b)).map(b => b.ngay).sort().pop() || '';
  return { n: xong.length, chi: xong.reduce((s, b) => s + (b.thu ? b.thu.gia : 0), 0), vang: a.filter(b => b.tt === 'vang').length, du: soDuThe(k.id), last: last, tong: a.length };
};
function renderKhach() {
  const q = noAcc(KHS.q).replace(/\s/g, '');
  const ds = khList().filter(k => !q || noAcc(k.ten).replace(/\s/g, '').indexOf(q) >= 0 || String(k.sdt || '').replace(/\D/g, '').indexOf(q) >= 0).sort((a, b) => (a.ten || '').localeCompare(b.ten || '', 'vi'));
  let f = '';
  if (KHS.form) {
    const k = KHS.form === 'new' ? { id: '', ten: '', sdt: '', ghi: '' } : state.khach[KHS.form];
    f = '<div class="eform"><h3 style="margin:0 0 8px">' + (k.id ? 'Sửa khách' : 'Thêm khách') + '</h3><div class="g3"><div class="fld"><label class="lbl" for="kf-ten">Tên</label><input id="kf-ten" value="' + esc(k.ten) + '"></div><div class="fld"><label class="lbl" for="kf-sdt">Số điện thoại</label><input id="kf-sdt" inputmode="tel" value="' + esc(k.sdt) + '"></div><div class="fld"><label class="lbl" for="kf-ghi">Ghi chú (sở thích, dị ứng…)</label><input id="kf-ghi" value="' + esc(k.ghi) + '"></div></div>'
      + '<div class="row" style="margin-top:8px"><button class="btn pri" data-k="save">' + ic('check') + ' Lưu</button><button class="btn" data-k="cancel">Bỏ qua</button></div></div>';
  }
  if (KHS.the) {
    const k = state.khach[KHS.the];
    if (k) f += '<div class="eform"><h3 style="margin:0 0 4px">Nạp thẻ cho ' + esc(k.ten) + '</h3><p class="help" style="margin:0 0 8px">Số dư hiện tại: <b>' + d0(soDuThe(k.id)) + '</b>. Chọn gói hoặc tự nhập số tiền.</p><div class="chips">' + cfg().the.map((g, i) => '<span class="chip" data-gt="' + i + '" tabindex="0" style="min-height:44px">Nạp ' + trM(g.nap) + ' · tặng ' + trM(g.tang) + '</span>').join('') + '</div>'
      + '<div class="g3"><div class="fld"><label class="lbl" for="th-nap">Số tiền khách nạp (đ)</label><input id="th-nap"></div><div class="fld"><label class="lbl" for="th-tang">Tiền tặng thêm (đ)</label><input id="th-tang"></div><div class="fld"><label class="lbl">Khách được</label><div id="th-tot" style="min-height:44px;display:flex;align-items:center;font-weight:700;color:var(--red)">0đ</div></div></div>'
      + '<div class="row" style="margin-top:8px"><button class="btn pri" data-k="thesave">' + ic('check') + ' Ghi nhận nạp thẻ</button><button class="btn" data-k="thecancel">Bỏ qua</button></div></div>';
  }
  $('kh-form').innerHTML = f;
  if ($('th-nap')) { const up = () => { const n = parseMoney($('th-nap').value), t = parseMoney($('th-tang').value); $('th-tot').textContent = d0(n + t); }; bindMoney($('th-nap'), up); bindMoney($('th-tang'), up); }
  $('kh-tb').innerHTML = ds.length ? '<div class="tbl-wrap"><table class="d"><thead><tr><th>Khách</th><th>SĐT</th><th class="num">Lần làm</th><th class="num">Đã chi</th><th class="num">Thẻ còn</th><th>Gần nhất</th><th></th></tr></thead><tbody>' + ds.map(k => {
    const s = khStat(k);
    return '<tr><td><b>' + esc(k.ten) + '</b>' + (k.ghi ? '<br><small>' + esc(k.ghi) + '</small>' : '') + (s.vang ? ' <span class="tag x">' + s.vang + ' lần không đến</span>' : '') + '</td><td>' + esc(k.sdt || '') + '</td><td class="num">' + s.n + '</td><td class="num">' + d0(s.chi) + '</td><td class="num">' + (s.du ? '<b>' + d0(s.du) + '</b>' : '—') + '</td><td>' + (s.last ? dmy(s.last) : '—') + '</td>'
      + '<td class="no-print" style="white-space:nowrap"><button class="btn sm pri" data-k="book" data-id="' + k.id + '">Đặt lịch</button> <button class="btn sm" data-k="the" data-id="' + k.id + '">Nạp thẻ</button> <button class="btn sm" data-k="his" data-id="' + k.id + '">Lịch sử</button> <button class="btn sm" data-k="edit" data-id="' + k.id + '">' + ic('edit') + '</button> <button class="btn sm danger" data-k="del" data-id="' + k.id + '" aria-label="Xoá khách">' + ic('trash') + '</button></td></tr>';
  }).join('') + '</tbody></table></div>' : '<div class="note">' + (khList().length ? 'Không tìm thấy khách phù hợp.' : 'Chưa có khách nào. Khách sẽ tự được lưu khi bạn đặt lịch, hoặc bấm “Thêm khách”.') + '</div>';
}
(function () {
  $('kh-q').addEventListener('input', e => { KHS.q = e.target.value; renderKhach(); const q = $('kh-q'); q.focus(); try { q.setSelectionRange(q.value.length, q.value.length); } catch (x) { } });
  $('kh-add').onclick = () => { KHS.form = 'new'; KHS.the = null; renderKhach(); setTimeout(() => $('kf-ten') && $('kf-ten').focus(), 30); };
  $('kh-xls').onclick = () => {
    const rows = [['Tên', 'SĐT', 'Ghi chú', 'Lần làm', 'Đã chi', 'Số dư thẻ', 'Lần gần nhất']];
    khList().forEach(k => { const s = khStat(k); rows.push([k.ten, k.sdt || '', k.ghi || '', s.n, s.chi, s.du, s.last ? dmy(s.last) : '']); });
    XLS(xlsName('Khach hang'), [{ name: 'Khach hang', rows: rows }]);
  };
  $('s-khach').addEventListener('click', e => {
    const t = e.target; let el;
    if ((el = t.closest('[data-gt]'))) { const g = cfg().the[+el.dataset.gt]; $('th-nap').value = fmtMoney(g.nap); $('th-tang').value = fmtMoney(g.tang); $('th-tot').textContent = d0(g.nap + g.tang); return; }
    if (!(el = t.closest('[data-k]'))) return;
    const a = el.dataset.k, id = el.dataset.id;
    if (a === 'cancel') { KHS.form = null; renderKhach(); }
    else if (a === 'thecancel') { KHS.the = null; renderKhach(); }
    else if (a === 'edit') { KHS.form = id; KHS.the = null; renderKhach(); }
    else if (a === 'the') { KHS.the = id; KHS.form = null; renderKhach(); $('kh-form').scrollIntoView({ block: 'nearest' }); }
    else if (a === 'book') { const k = state.khach[id]; go('lich', { h: { form: { ngay: today(), ten: k.ten, sdt: k.sdt, khId: k.id } } }); }
    else if (a === 'save') {
      const ten = $('kf-ten').value.trim(), sdt = $('kf-sdt').value.trim();
      if (!ten) { toast('Khách cần có tên.', 'err'); return; }
      const trung = timKhachSdt(sdt); if (sdt && trung && trung.id !== KHS.form) { toast('Số điện thoại này đã có: ' + trung.ten, 'err'); return; }
      if (KHS.form === 'new') { const k = { id: uid('k'), ten: ten, sdt: sdt, ghi: $('kf-ghi').value.trim(), tao: today() }; state.khach[k.id] = k; }
      else { const k = state.khach[KHS.form]; k.ten = ten; k.sdt = sdt; k.ghi = $('kf-ghi').value.trim(); }
      KHS.form = null; save(); renderKhach(); toast('Đã lưu khách.', 'ok');
    }
    else if (a === 'thesave') {
      const nap = parseMoney($('th-nap').value), tang = parseMoney($('th-tang').value);
      if (nap <= 0) { toast('Nhập số tiền khách nạp.', 'err'); return; }
      state.the.push({ id: uid('t'), kh: KHS.the, loai: 'nap', so: nap, tang: tang, lich: '', ngay: today() }); KHS.the = null; save(); renderKhach(); toast('Đã ghi nhận nạp thẻ ' + d0(nap) + (tang ? ' (tặng ' + d0(tang) + ')' : '') + '.', 'ok');
    }
    else if (a === 'his') {
      const k = state.khach[id], bk = lichList().filter(b => b.khId === id).sort((x, y) => (x.ngay + x.bd) < (y.ngay + y.bd) ? 1 : -1), th = state.the.filter(x => x.kh === id).slice().reverse();
      info('Lịch sử: ' + k.ten, '<div style="max-height:55vh;overflow:auto"><h4 style="margin:0 0 4px">Lịch hẹn (' + bk.length + ')</h4>' + (bk.length ? '<table class="d"><tbody>' + bk.map(b => '<tr><td>' + dmy(b.ngay) + ' ' + hm(b.bd) + '</td><td>' + esc(dvNgan(b)) + '</td><td class="num">' + d0(bkGia(b).tong) + '</td><td>' + ttBadge(b.tt) + '</td></tr>').join('') + '</tbody></table>' : '<p class="help">Chưa có.</p>')
        + '<h4 style="margin:12px 0 4px">Thẻ nạp · số dư ' + d0(soDuThe(id)) + '</h4>' + (th.length ? '<table class="d"><tbody>' + th.map(x => '<tr><td>' + dmy(x.ngay) + '</td><td>' + (x.loai === 'nap' ? 'Nạp thẻ' : 'Dùng cho lịch') + '</td><td class="num">' + (x.loai === 'nap' ? '+' + d0(x.so + x.tang) : '−' + d0(x.so)) + '</td></tr>').join('') + '</tbody></table>' : '<p class="help">Chưa có giao dịch thẻ.</p>') + '</div>');
    }
    else if (a === 'del') {
      const k = state.khach[id], n = lichList().filter(b => b.khId === id).length, du = soDuThe(id);
      if (n || state.the.some(x => x.kh === id)) info('Chưa xoá được', '<p><b>' + esc(k.ten) + '</b> đang có ' + n + ' lịch' + (du ? ' và thẻ còn ' + d0(du) : '') + ' nên giữ lại để số liệu không sai.</p>');
      else ask('Xoá khách ' + k.ten + '?', '<p>Khách chưa có lịch nào. Không khôi phục được.</p>', 'Xoá', () => { delete state.khach[id]; save(); renderKhach(); }, true);
    }
  });
})();

