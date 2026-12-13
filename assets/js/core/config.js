'use strict';
/* Dữ liệu gốc: dịch vụ, trạng thái, màu nhân viên */
/* ================= DỮ LIỆU GỐC (lấy từ menu Êm; chỗ chưa có số liệu để trống / 0 và đánh dấu nw:1) ================= */
const VERSION = { n: '1.0', d: '10/12/2026' };
const BRAND = 'Tiệm gội đầu Êm';

/* Kho nguyên liệu: tên nguyên liệu suy ra từ menu; GIÁ, ĐÓNG GÓI, ĐỊNH LƯỢNG chưa có → 0, bạn điền sau (nw:1 = chưa có giá thật) */
const _k = (id, nh, ten, pu, uu) => ({ id: id, nh: nh, ten: ten, hang: '', dg: '', gia: 0, pq: 1, pu: pu, uq: 1, uu: uu, nw: 1 });
const KHO = [
  _k('dau-goi', 'Gội & chăm sóc tóc', 'Dầu gội', 'chai', 'lần'),
  _k('dau-xa', 'Gội & chăm sóc tóc', 'Dầu xả / ủ tóc', 'chai', 'lần'),
  _k('xit-duong', 'Gội & chăm sóc tóc', 'Xịt dưỡng tóc', 'chai', 'lần'),
  _k('thao-duoc-goi', 'Gội & chăm sóc tóc', 'Thảo dược nấu nước gội', 'gói', 'lần'),
  _k('tay-da-dau', 'Gội & chăm sóc tóc', 'Tẩy tế bào chết da đầu', 'hũ', 'lần'),
  _k('tay-trang', 'Chăm sóc da mặt', 'Tẩy trang', 'chai', 'lần'),
  _k('sua-rua-mat', 'Chăm sóc da mặt', 'Sữa rửa mặt', 'tuýp', 'lần'),
  _k('tay-te-bao-mat', 'Chăm sóc da mặt', 'Tẩy tế bào chết mặt', 'tuýp', 'lần'),
  _k('mat-na', 'Chăm sóc da mặt', 'Mặt nạ thiên nhiên', 'hộp', 'lần'),
  _k('na-mat', 'Chăm sóc da mặt', 'Nạ mắt ủ ấm', 'hộp', 'lần'),
  _k('tinh-dau', 'Body & thảo dược', 'Tinh dầu massage', 'chai', 'lần'),
  _k('thao-duoc-chan', 'Body & thảo dược', 'Thảo dược ngâm chân', 'gói', 'lần'),
  _k('cao-dong-y', 'Body & thảo dược', 'Cao đông y', 'hộp', 'lần'),
  _k('gung-thao-moc', 'Body & thảo dược', 'Gừng thảo mộc', 'gói', 'lần'),
  _k('tra-thuong-thuc', 'Đồ uống', 'Trà thưởng thức', 'hộp', 'ly')
];
const BTP = [];

/* Dịch vụ: giá & thời lượng theo menu. ph = phút; don = phút dọn giường (null = theo Cài đặt); giuong = cần giường gội.
   Dịch vụ lẻ / dịch vụ thêm menu không ghi thời lượng → ph:0 (bạn khai báo sau). */
const _d = (id, nh, ten, gb, ph, giuong, mt, extra) => Object.assign({ id: id, ten: ten, nh: nh, gb: gb, ph: ph, don: null, giuong: giuong, mt: mt || '', ing: [], st: [], note: '' }, extra || {});
const GOI_CHUNG = 'Khai huyệt, tẩy trang, rửa mặt, gội 2 lần, nước thảo dược, thư giãn đầu cổ vai gáy, xả ủ mềm mượt, xịt dưỡng, sấy tóc, thưởng thức trà.';
const DV = [
  _d('goi-1-voi', 'Gội đầu', 'Gội 1 · Vội', 79000, 30, 1, 'Gội đầu sạch. ' + GOI_CHUNG),
  _d('goi-2-mat', 'Gội đầu', 'Gội 2 · Mát', 119000, 45, 1, 'Như Gội 1, thêm tẩy tế bào chết da đầu.'),
  _d('goi-3-min', 'Gội đầu', 'Gội 3 · Mịn', 169000, 60, 1, 'Như Gội 2, thêm chăm sóc da mặt, tẩy tế bào chết da mặt, đắp mặt nạ thiên nhiên.'),
  _d('goi-4-yen', 'Gội đầu', 'Gội 4 · Yên', 229000, 75, 1, 'Như Gội 3, thêm nằm thảm nóng, chườm ấm bụng, chườm ấm mắt, thư giãn cổ vai gáy đá nóng 15 phút (ngửa), ngâm chân thảo dược.'),
  _d('goi-5-em', 'Gội đầu', 'Gội 5 · Êm', 329000, 90, 1, 'Như Gội 4, thư giãn cổ vai gáy bằng tay đá nóng 30 phút (nằm úp).'),
  _d('body-60', 'Body', 'Body thư giãn tinh dầu + đá nóng 60 phút', 300000, 60, 0, 'Tặng kèm ngâm chân thảo dược.'),
  _d('body-90', 'Body', 'Body thư giãn tinh dầu + đá nóng 90 phút', 400000, 90, 0, 'Tặng kèm ngâm chân thảo dược.'),
  _d('cvg-dau-45', 'Body', 'Cổ vai gáy + đầu (đá nóng) 45 phút', 230000, 45, 0, 'Thư giãn theo vùng.'),
  _d('chan-dau-45', 'Body', 'Chân + đầu (đá nóng) 45 phút', 230000, 45, 0, 'Thư giãn theo vùng.'),
  _d('combo-1', 'Combo', 'Combo 1 · Gội + Body 60 phút', 270000, 60, 1, 'Ngâm chân thảo dược + cổ vai gáy hoặc chân đá nóng 40 phút + gội đầu sạch 20 phút.'),
  _d('combo-2', 'Combo', 'Combo 2 · Gội + Body 90 phút', 350000, 90, 1, 'Ngâm chân thảo dược + body đá nóng 60 phút + gội theo gói Gội 1 (30 phút).'),
  _d('combo-3', 'Combo', 'Combo 3 · Gội + Body 120 phút', 450000, 120, 1, 'Ngâm chân thảo dược + body đá nóng 60 phút + gội theo gói Gội 3 (60 phút).'),
  _d('le-ngam-chan', 'Dịch vụ lẻ', 'Ngâm chân thảo dược', 40000, 0, 0, 'Chưa có thời lượng trong menu — khai báo ở đây.', { nw: 1 }),
  _d('le-cao-dong-y', 'Dịch vụ lẻ', 'Đắp cao đông y', 70000, 0, 0, 'Chưa có thời lượng trong menu — khai báo ở đây.', { nw: 1 }),
  _d('le-gung', 'Dịch vụ lẻ', 'Đắp gừng thảo mộc', 90000, 0, 0, 'Chưa có thời lượng trong menu — khai báo ở đây.', { nw: 1 }),
  _d('le-giac-hoi', 'Dịch vụ lẻ', 'Trượt gió – giác hơi', 100000, 0, 0, 'Chưa có thời lượng trong menu — khai báo ở đây.', { nw: 1 }),
  _d('them-mat-na', 'Dịch vụ thêm', 'Đắp mặt nạ thiên nhiên', 20000, 0, 0, '', { them: 1 }),
  _d('them-na-mat', 'Dịch vụ thêm', 'Đắp nạ mắt ủ ấm', 20000, 0, 0, '', { them: 1 }),
  _d('them-tay-mat', 'Dịch vụ thêm', 'Tẩy tế bào chết mặt', 20000, 0, 0, '', { them: 1 }),
  _d('them-tay-da-dau', 'Dịch vụ thêm', 'Tẩy tế bào chết da đầu', 30000, 0, 0, '', { them: 1 }),
  _d('them-cham-da', 'Dịch vụ thêm', 'Chăm da mặt thêm', 30000, 0, 0, '', { them: 1 }),
  _d('them-goi-toc-noi', 'Dịch vụ thêm', 'Gội tóc nối', 30000, 0, 0, '', { them: 1 }),
  _d('them-tay', 'Dịch vụ thêm', 'Thư giãn tay', 50000, 0, 0, '', { them: 1 }),
  _d('them-mang-sp', 'Dịch vụ thêm', 'Khách mang sản phẩm riêng (không có trong gói)', 30000, 0, 0, 'Mặt nạ, tẩy tế bào chết da đầu… khách tự mang theo.', { them: 1 })
];
const TH = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
const THF = ['Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy', 'Chủ nhật'];
const NV_MAU = ['#C9822B', '#3F7D6B', '#7A4A9A', '#B8453A', '#2F6D9A', '#8C7A1E', '#C0527A', '#5B6B2E'];
const TT = {
  dat: { t: 'Đã đặt', c: 'o' }, den: { t: 'Đã đến', c: 'b' }, lam: { t: 'Đang làm', c: 'gr' },
  xong: { t: 'Hoàn thành', c: 'gr' }, huy: { t: 'Đã huỷ', c: 'x' }, vang: { t: 'Không đến', c: 'x' }
};
const CFG0 = () => ({
  ten: BRAND, sdt: '0707 789 720',
  dc: 'Lầu 1, 184/12 Nguyễn Xí, Phường Bình Thạnh, TP.HCM (70000)',
  fb: 'https://www.facebook.com/profile.php?id=61586239890544',
  gio: [0, 1, 2, 3, 4, 5, 6].map(() => ({ on: 1, mo: 600, dong: 1230 })),
  buoc: 15, giuong: 2, don: 10, truoc: 0, xa: 60, quaGio: 0, nghiLe: [],
  ca: [{ id: 'full', ten: 'Cả ngày', tu: 600, den: 1230 }, { id: 'sang', ten: 'Ca sáng', tu: 600, den: 930 }, { id: 'chieu', ten: 'Ca chiều', tu: 900, den: 1230 }],
  kgv: { on: 1, pct: 15, phut: 60, tu: 600, den: 840, t1: 0, t2: 4, nh: ['Gội đầu', 'Combo'], loai: '24-12,25-12,31-12,01-01' },
  phuNam: 30000, hhMacDinh: 0,
  nguon: ['Zalo', 'Facebook', 'Gọi điện', 'Khách vãng lai', 'Khác'],
  the: [{ nap: 700000, tang: 50000 }, { nap: 1000000, tang: 100000 }, { nap: 2000000, tang: 300000 }, { nap: 3000000, tang: 600000 }, { nap: 4000000, tang: 1000000 }]
});
const NV0 = () => [1, 2].map(i => ({
  id: 'n' + i, ten: 'Nhân viên ' + i, bd: '', sdt: '', vao: '', cv: 'Kỹ thuật viên', mau: NV_MAU[i - 1],
  luong: 0, hh: 0, hhLuot: 0, ghi: '', cm: ['full', 'full', 'full', 'full', 'full', 'full', 'full'], kyKhong: [], off: 0, x: {}
}));

/* Dụng cụ · thiết bị (chỉ tham khảo) */
const EQUIP = [
  { n: 'Giường gội', d: 'Bồn gội sứ, có cung vàng', c: 'Khu gội đầu', l: '[điền vào]', p: '' },
  { n: 'Máy sấy tóc', d: '', c: 'Khu gội đầu', l: '[điền vào]', p: '' },
  { n: 'Giường massage / body', d: '', c: 'Khu body', l: '[điền vào]', p: '' },
  { n: 'Máy làm nóng đá', d: 'Hâm đá nóng cho massage', c: 'Khu body', l: '[điền vào]', p: '' },
  { n: 'Đá nóng massage', d: 'Bộ đá bazan', c: 'Khu body', l: '[điền vào]', p: '' },
  { n: 'Thảm nóng', d: 'Dùng cho gói Yên, Êm', c: 'Khu body', l: '[điền vào]', p: '' },
  { n: 'Chậu ngâm chân', d: '', c: 'Khu body', l: '[điền vào]', p: '' },
  { n: 'Túi chườm ấm', d: 'Chườm bụng, mắt', c: 'Khu body', l: '[điền vào]', p: '' },
  { n: 'Máy giặt / máy sấy khăn', d: '', c: 'Vận hành', l: '[điền vào]', p: '' },
  { n: 'Bình đun nước / ấm trà', d: 'Phục vụ trà cho khách', c: 'Vận hành', l: '[điền vào]', p: '' },
  { n: 'iPad / máy tính bảng', d: 'Quản lý lịch đặt', c: 'Vận hành', l: '[điền vào]', p: '' }
];

/* Ô nhập của trang Điểm hoà vốn */
const HV_FIELDS = [
  { k: 'price', l: 'Giá bán trung bình / lượt', t: 'm', n: 'SỐ LƯỢNG', h: 'Để trống = tự lấy trung bình giá các dịch vụ chính' },
  { k: 'fcpct', l: '% nguyên liệu / giá bán', t: 'p', n: 'SỐ LƯỢNG', h: 'Để trống = tự lấy trung bình ở Bảng giá vốn' },
  { k: 'varpct', l: '% biến phí khác (hoa hồng, thẻ, ví…)', t: 'p', n: 'SỐ LƯỢNG', h: 'Để trống = hoa hồng trung bình ở trang Nhân viên' },
  { k: 'days', l: 'Số ngày bán / tháng', t: 'q', n: 'SỐ LƯỢNG', h: 'Tiệm mở cả tuần thì nhập 30' },
  { k: 'rent', l: 'Tiền thuê mặt bằng / tháng', t: 'm', n: 'ĐỊNH PHÍ' },
  { k: 'elec', l: 'Điện nước, internet / tháng', t: 'm', n: 'ĐỊNH PHÍ' },
  { k: 'depr', l: 'Khấu hao thiết bị / tháng', t: 'm', n: 'ĐỊNH PHÍ' },
  { k: 'misc', l: 'Chi phí khác cố định / tháng', t: 'm', n: 'ĐỊNH PHÍ' },
  { k: 'salMgr', l: 'Lương quản lý / chủ tiệm', t: 'm', n: 'ĐỊNH PHÍ' },
  { k: 'salNV', l: 'Lương cứng nhân viên', t: 'm', n: 'ĐỊNH PHÍ', h: 'Để trống = tự cộng từ trang Nhân viên' },
  { k: 'salOth', l: 'Lương khác (lễ tân, thời vụ…)', t: 'm', n: 'ĐỊNH PHÍ' },
  { k: 'salMkt', l: 'Quảng cáo / marketing', t: 'm', n: 'ĐỊNH PHÍ' }
];
