'use strict';
/* Lịch đặt · kiểu xem THÁNG (lưới 7 cột, mỗi ngày hiện số lịch và chấm theo trạng thái).
   Mẫu giao diện học từ các phần mềm lịch hẹn chuyên nghiệp: nhìn cả tháng một lượt, chạm vào ngày để xem chi tiết. */
const chuCai = t => { const p = String(t || '').trim().split(/\s+/); return (p[p.length - 1] || '?').charAt(0).toUpperCase(); };
const doiThang = (ngay, n) => {
  const p = ngay.split('-').map(Number), d = new Date(p[0], p[1] - 1 + n, 1);
  const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(), dd = Math.min(p[2], last);
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(dd).padStart(2, '0');
};
function lichThangView() {
  const p = L.ngay.split('-').map(Number), thang = p[0] + '-' + String(p[1]).padStart(2, '0');
  const dau = thang + '-01', soNgay = new Date(p[0], p[1], 0).getDate();
  const o = dow(dau), start = addDays(dau, -o), rows = Math.ceil((o + soNgay) / 7);
  const day = {}; lichList().forEach(b => { if (b.ngay.indexOf(thang) === 0) (day[b.ngay] = day[b.ngay] || []).push(b); });
  let tong = 0; Object.keys(day).forEach(d => day[d].forEach(b => { if (HOLD(b)) tong++; }));
  let t = '<h2 style="margin:0 0 4px;font-size:17px">Tháng ' + p[1] + '/' + p[0] + '</h2><p class="help" style="margin:0 0 10px">' + tong + ' lịch trong tháng. Chạm vào một ngày để xem lịch ngày đó.</p>'
    + '<div class="mcal" role="grid" aria-label="Lịch tháng ' + p[1] + '/' + p[0] + '"><div class="mhead" role="row">' + TH.map(x => '<span role="columnheader">' + x + '</span>').join('') + '</div><div class="mbody">';
  for (let i = 0; i < rows * 7; i++) {
    const d = addDays(start, i), trong = d.indexOf(thang) === 0, a = trong ? (day[d] || []) : [];
    const act = a.filter(HOLD), cls = ['mcell'];
    if (!trong) cls.push('out'); if (d === today()) cls.push('today'); if (d === L.ngay) cls.push('cur');
    if (trong && !gioMo(d)) cls.push('closed');
    const n = act.length, mau = { dat: 'var(--gold)', den: 'var(--blue)', lam: 'var(--green)', xong: 'var(--ink-3)' };
    const dots = ['dat', 'den', 'lam', 'xong'].map(k => { const c = act.filter(b => b.tt === k).length; return c ? '<i style="background:' + mau[k] + '" title="' + c + ' ' + (TT[k] ? TT[k].t : k) + '"></i>' : ''; }).join('');
    t += '<button type="button" class="' + cls.join(' ') + '" role="gridcell" data-d="' + d + '"' + (trong ? '' : ' tabindex="-1"') + ' aria-label="' + dmy(d) + ', ' + n + ' lịch' + (trong && !gioMo(d) ? ', tiệm nghỉ' : '') + '">'
      + '<span class="dn">' + Number(d.slice(8)) + '</span>' + (n ? '<span class="mn">' + n + ' lịch</span><span class="md">' + dots + '</span>' : (trong && !gioMo(d) ? '<span class="mn mut">Nghỉ</span>' : '')) + '</button>';
  }
  t += '</div></div><div class="legend" style="margin-top:12px"><span><i style="background:var(--gold)"></i>Đã đặt</span><span><i style="background:var(--blue)"></i>Đã đến</span><span><i style="background:var(--green)"></i>Đang làm</span><span><i style="background:var(--ink-3)"></i>Hoàn thành</span></div>';
  $('lich-main').innerHTML = t;
}
