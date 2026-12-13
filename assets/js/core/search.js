'use strict';
/* Tìm kiếm toàn cục trên thanh trên */
function timKiem(q) {
  const k = noAcc(q.trim()); if (k.length < 1) return [];
  const m = s => noAcc(String(s || '')).indexOf(k) >= 0, out = [], dg = q.replace(/\D/g, '');
  vList().filter(r => m(r.ten)).slice(0, 5).forEach(r => out.push({ t: 'dv', id: r.id, l: r.ten, s: 'Dịch vụ · ' + r.nh }));
  kList().filter(r => m(r.ten) || m(r.hang)).slice(0, 5).forEach(r => out.push({ t: 'kho', id: r.id, l: khoLabel(r), s: 'Kho · ' + r.nh }));
  bList().filter(r => m(r.ten)).slice(0, 4).forEach(r => out.push({ t: 'btp', id: r.id, l: r.ten, s: 'Bán thành phẩm' }));
  state.nv.filter(n => m(n.ten) || (dg.length > 2 && String(n.sdt || '').replace(/\D/g, '').indexOf(dg) >= 0)).slice(0, 4).forEach(n => out.push({ t: 'nv', id: n.id, l: n.ten, s: 'Nhân viên' }));
  khList().filter(x => m(x.ten) || (dg.length > 2 && String(x.sdt || '').replace(/\D/g, '').indexOf(dg) >= 0)).slice(0, 5).forEach(x => out.push({ t: 'khach', id: x.id, l: x.ten + (x.sdt ? ' · ' + x.sdt : ''), s: 'Khách hàng' }));
  lichList().filter(b => m((b.kh && b.kh.ten) || '') || (dg.length > 2 && String((b.kh && b.kh.sdt) || '').replace(/\D/g, '').indexOf(dg) >= 0)).sort((a, b) => a.ngay < b.ngay ? 1 : -1).slice(0, 6).forEach(b => out.push({ t: 'lich', id: b.id, l: khTen(b) + ' · ' + hm(b.bd), s: 'Lịch ' + dmy(b.ngay) + ' · ' + dvNgan(b) }));
  return out;
}
function moKetQua(r) {
  $('qres').classList.remove('on'); $('q').value = '';
  if (r.t === 'lich') { const b = state.lich[r.id]; if (b) go('lich', { h: { ngay: b.ngay, sel: b.id } }); }
  else if (r.t === 'dv') go('dv', { h: { nhAll: 1, flash: r.id } });
  else if (r.t === 'kho' || r.t === 'btp') go(r.t, { h: { flash: r.id } });
  else go(r.t === 'nv' ? 'nv' : 'khach');
}
(function () {
  const q = $('q'), box = $('qres'); let list = [];
  const show = () => {
    list = timKiem(q.value);
    if (!q.value.trim()) { box.classList.remove('on'); return; }
    box.innerHTML = list.length ? list.map((r, i) => '<button type="button" data-i="' + i + '"><b>' + esc(r.l) + '</b><small>' + esc(r.s) + '</small></button>').join('') : '<div class="mini" style="padding:10px">Không thấy kết quả nào.</div>';
    box.classList.add('on');
  };
  q.addEventListener('input', show); q.addEventListener('focus', show);
  q.addEventListener('keydown', e => { if (e.key === 'Escape') { box.classList.remove('on'); q.blur(); } else if (e.key === 'Enter' && list[0]) { e.preventDefault(); moKetQua(list[0]); } });
  box.addEventListener('click', e => { const b = e.target.closest('button[data-i]'); if (b && list[+b.dataset.i]) moKetQua(list[+b.dataset.i]); });
  document.addEventListener('click', e => { if (!e.target.closest('.qbox')) box.classList.remove('on'); });
})();

/* ---------------- Biểu tượng iPad (vẽ lúc chạy, không cần file ảnh) ---------------- */
