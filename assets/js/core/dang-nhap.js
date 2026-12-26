'use strict';
/* Giao diện đăng nhập, đăng xuất và quản lý tài khoản. Mã hoá ở ma-hoa.js, đồng bộ ở dong-bo.js.
   Quyền "nhân viên" chỉ ẩn bớt trên giao diện (trang Nhân viên, nhập đè dữ liệu, quản lý tài khoản). */
const DN = (() => {
  const CHUA_KEY = 'em-chua-dong-bo'; /* vừa kiểm tra thấy chưa bật: 5 phút sau mới hỏi GitHub lại */
  const MK_MIN = 12;
  let moXong; const san = new Promise(r => { moXong = r; });
  const DAY = 'Bộ nhớ trình duyệt trên máy này đã đầy nên chưa cất được dữ liệu của tiệm. Hãy thử trình duyệt khác hoặc máy khác.';
  let the = null;

  const phien = () => DB.phien();
  const laNhanVien = () => !!phien() && phien().role === 'nv';
  const thongTin = id => (phien() && phien().acc[id]) || {};
  const tenToi = () => { const a = thongTin(phien().uid); return a.ten || a.user || ''; };
  const mo = c => { document.body.classList.remove('dn-cho'); moXong(c); };

  /* ---------- hộp thoại không tắt được bằng Esc ---------- */
  function hop(id, html) {
    const d = document.createElement('dialog'); d.id = id; d.className = 'khoa'; d.innerHTML = html;
    document.body.appendChild(d);
    d.addEventListener('cancel', e => e.preventDefault());
    d.addEventListener('close', () => setTimeout(() => { if (d.isConnected && !d.open) d.showModal(); }, 0));
    d.showModal();
    return d;
  }
  const rung = d => { d.classList.remove('sai'); void d.offsetWidth; d.classList.add('sai'); };

  function hopDangNhap() {
    const d = hop('dang-nhap', '<form class="kf" novalidate><div class="k-ic">' + ic('lock') + '</div><h2>Đăng nhập Sổ lịch Êm</h2>'
      + '<p class="help">Chỉ chủ tiệm và nhân viên có tài khoản do tiệm cấp mới xem được dữ liệu. Quên mật khẩu thì nhờ chủ tiệm cấp lại.</p>'
      + '<div class="fld"><label class="lbl" for="dn-ten">Tên đăng nhập</label><input id="dn-ten" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="next"></div>'
      + khoaMat('dn-mk', 'Mật khẩu')
      + '<div class="k-err" id="dn-err" role="alert" aria-live="polite"></div>'
      + '<div class="k-act"><button class="btn pri" type="submit" id="dn-ok">Đăng nhập</button></div></form>');
    khoaMatBat(d);
    const ok = $('dn-ok'), loi = t => { $('dn-err').textContent = t || ''; };
    d.querySelector('form').addEventListener('submit', async e => {
      e.preventDefault(); if (ok.disabled) return;
      const user = $('dn-ten').value, mk = $('dn-mk').value.trim();
      if (!user.trim() || !mk) { loi('Bạn nhập đủ tên đăng nhập và mật khẩu nhé.'); return; }
      ok.disabled = true; ok.textContent = 'Đang kiểm tra…'; loi('');
      try {
        let t;
        try { t = await DB.docTep(''); } catch (er) { t = DB.tepNho(); if (!t) throw er; }
        if (t.khong) throw new Error('Không thấy file dữ liệu trên GitHub. Báo chủ tiệm nhé.');
        const kq = await MH.dangNhap(t.tep, user, mk);
        const khoa = await MH.khoaAes(await MH.goKhoa(kq.nguoi, kq.priv));
        const xa = DB.du(await MH.moJson(khoa, t.tep.data));
        if (!DB.nhoTep(t.tep, t.sha)) throw new Error(DAY);
        d.remove();
        await lanDau(xa);
        await DB.ghiPhien(kq.nguoi.id, kq.priv); /* ghi phiên sau cùng: từ đây mới bắt đầu đồng bộ */
        location.reload();
      } catch (er) {
        if (!d.isConnected) { dlg({ title: 'Chưa đăng nhập được', body: '<p>' + esc(er.message || 'Tải lại trang rồi thử lại.') + '</p>', ok: 'Thử lại', cancel: null, onOk: () => location.reload() }); return; }
        ok.disabled = false; ok.textContent = 'Đăng nhập';
        if (er.message === 'sai') { loi('Tên đăng nhập hoặc mật khẩu chưa đúng.'); $('dn-mk').value = ''; $('dn-mk').focus(); rung(d); }
        else loi(er.message);
      }
    });
    $('dn-ten').focus();
  }

  /* lần đầu máy này đăng nhập: máy đã có dữ liệu riêng thì hỏi có gộp vào dữ liệu tiệm không */
  async function lanDau(xa) {
    if (DB.docGoc()) return;
    const may = DB.docMay(), rieng = !GOP.bang(may, DB.du(null));
    if (rieng && await hoiGop(may)) return; /* lượt đồng bộ đầu tiên sẽ gộp */
    /* cất đủ cả bản riêng, dữ liệu tiệm và bản gốc; thiếu chỗ thì không đổi gì */
    if (!catBanHong() || !ghiKhoi((rieng ? [[BAK_KEY, JSON.stringify(may)]] : []).concat([[LOCAL_KEY, JSON.stringify({ data: xa })], [GOC_KEY, JSON.stringify(xa)]]))) throw new Error(DAY);
  }
  const hoiGop = may => new Promise(ok => {
    const d = hop('dn-gop', '<div class="kf"><h2>Máy này đang có dữ liệu riêng</h2>'
      + '<p class="help">Đang có <b>' + Object.keys(may.lich).length + '</b> lịch đặt, <b>' + Object.keys(may.khach).length + '</b> khách. Bạn muốn gộp vào dữ liệu chung của tiệm không? Nếu chỉ là dữ liệu nhập thử thì chọn “Không gộp” (bản cũ được cất riêng trên máy này đến khi đăng xuất).</p>'
      + '<div class="k-act"><button class="btn" type="button" data-g="0">Không gộp</button><button class="btn pri" type="button" data-g="1">Gộp vào dữ liệu tiệm</button></div></div>');
    d.addEventListener('click', e => { const b = e.target.closest('[data-g]'); if (!b) return; d.remove(); ok(b.dataset.g === '1'); });
  });

  function chanNhanVien(msg) {
    if ($('dn-chan')) return;
    hop('dn-chan', '<div class="kf"><div class="k-ic">' + ic('lock') + '</div><h2>Trang này chỉ dành cho chủ tiệm</h2>'
      + '<p class="help">' + (msg || 'Tài khoản của bạn là nhân viên nên không xem được trang này.') + '</p>'
      + '<div class="k-act"><a class="btn pri" href="index.html">Về trang Hôm nay</a></div></div>');
  }

  /* ---------- đồng bộ, đăng xuất ---------- */
  async function dongBoNgay() {
    await DB.dongBo();
    const t = DB.tinhTrang();
    if (t.t === 'loi') toast(t.loi, 'err'); else if (t.t === 'xong') toast('Đã đồng bộ.', 'ok');
  }
  async function dangXuat() {
    if (DB.chuaGui()) await DB.dongBo();
    if (!phien()) return;
    if (DB.chuaGui()) ask('Còn thay đổi chưa gửi lên được', '<p>Một số thay đổi trên máy này <b>chưa gửi lên bản chung</b> (có thể do mất mạng). Đăng xuất bây giờ là <b>mất phần đó</b>.</p>', 'Vẫn đăng xuất', DB.roiDi, true);
    else ask('Đăng xuất?', '<p>Dữ liệu trên máy này sẽ được xoá, bản chung của tiệm vẫn còn nguyên. Đăng nhập lại là thấy đủ.</p>', 'Đăng xuất', DB.roiDi);
  }
  function themMenu() {
    const m = $('moreMenu'); if (!m) return;
    m.insertAdjacentHTML('beforeend', '<button class="mi" id="btnSync" type="button">' + ic('reset') + '<span>Đồng bộ ngay</span></button>'
      + '<button class="mi" id="btnOut" type="button">' + ic('lock') + '<span>Đăng xuất (' + esc(tenToi()) + ')</span></button>');
    $('btnSync').onclick = dongBoNgay; $('btnOut').onclick = dangXuat;
  }
  function suaHopChao() {
    const p = document.querySelectorAll('#welcome .db p'); if (p.length < 2) return;
    p[0].innerHTML = 'Mọi thứ bạn nhập được lưu trên máy này và <b>tự đồng bộ</b> (đã mã hoá) với các máy khác đã đăng nhập.';
    p[1].innerHTML = 'Dùng xong trên máy chung, bấm <b>⋯</b> ở thanh trên rồi <b>Đăng xuất</b> để xoá dữ liệu khỏi máy đó.';
  }

  /* ---------- thẻ ở trang Cài đặt ---------- */
  const card = (t, h, body) => '<div class="card" style="margin-bottom:14px"><div class="c-head"><h3>' + t + '</h3></div>' + (h ? '<p class="help" style="margin:0 0 8px">' + h + '</p>' : '') + body + '</div>';
  const o = (id, nhan, attr) => '<div class="fld"><label class="lbl" for="' + id + '">' + nhan + '</label><input id="' + id + '" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" ' + (attr || '') + '></div>';
  const loiO = id => '<div class="k-err" id="' + id + '" role="alert" aria-live="polite"></div>';
  const nut = (tk, chu, cls) => '<button class="btn ' + (cls || '') + '" type="button" data-tk="' + tk + '">' + chu + '</button>';
  const mkYeu = mk => mk.length < MK_MIN ? 'Mật khẩu cần từ ' + MK_MIN + ' ký tự. Nên bấm “Tạo mật khẩu mạnh”.' : '';
  const tenSai = u => /^[a-z0-9._-]{2,30}$/.test(MH.chuanTen(u)) ? '' : 'Tên đăng nhập từ 2 ký tự, chỉ gồm chữ không dấu, số, dấu chấm, gạch.';

  function dsHtml() {
    const toi = phien().uid;
    return '<div class="tbl-wrap"><table class="d"><thead><tr><th>Tên</th><th>Đăng nhập</th><th>Quyền</th><th></th></tr></thead><tbody>'
      + DB.tepNho().tep.users.map(u => {
        const a = thongTin(u.id), id = esc(u.id);
        return '<tr><td>' + esc(a.ten || '') + '</td><td>' + esc(a.user || '') + '</td><td>' + (u.role === 'chu' ? 'Chủ' : 'Nhân viên') + '</td><td>'
          + (u.id === toi ? '<span class="mini">(bạn)</span>' : '<button class="btn sm" type="button" data-tk="caplai" data-id="' + id + '">Mật khẩu mới</button> <button class="btn sm danger" type="button" data-tk="xoa" data-id="' + id + '">Xoá</button>')
          + '</td></tr>';
      }).join('') + '</tbody></table></div>';
  }
  function theSetup() {
    return card('Bật đăng nhập &amp; đồng bộ giữa các máy', 'Dành cho chủ tiệm, làm một lần. Cần kho <b>công khai</b> <b>' + esc(DONG_BO.repo) + '</b> trên GitHub (chỉ chứa file đã mã hoá) và một mã truy cập chỉ có quyền Contents: Read and write cho kho đó. Các bước xem ở trang Hướng dẫn.',
      '<div class="g2">' + khoaMat('tk-token', 'Mã GitHub', 'off') + o('tk-user', 'Tên đăng nhập của chủ', 'value="chu"') + o('tk-ten', 'Tên hiển thị', 'value="Chủ tiệm"') + khoaMat('tk-mk', 'Mật khẩu (từ ' + MK_MIN + ' ký tự)', 'new-password') + '</div>'
      + '<p class="mini" style="margin:8px 0">Ghi mật khẩu vào chỗ an toàn. Quên mật khẩu chủ thì không ai mở lại được file.</p>' + loiO('tk-err')
      + '<div class="row" style="margin-top:8px">' + nut('manh', 'Tạo mật khẩu mạnh') + nut('bat', 'Bật đồng bộ', 'pri') + '</div>');
  }
  function theTaiKhoan() {
    let h = card('Đăng nhập &amp; đồng bộ', '', '<p style="margin:0 0 6px">Đang đăng nhập: <b>' + esc(tenToi()) + '</b> · ' + (laNhanVien() ? 'nhân viên' : 'chủ tiệm') + '</p><p class="mini" id="tk-tt" role="status" style="margin:0 0 10px"></p>'
      + '<div class="row">' + nut('dongbo', 'Đồng bộ ngay', 'pri') + nut('ra', 'Đăng xuất') + '</div>');
    h += card('Đổi mật khẩu đăng nhập của bạn', '', '<div class="g3">' + khoaMat('tk-cu', 'Mật khẩu hiện tại') + khoaMat('tk-moi', 'Mật khẩu mới (từ ' + MK_MIN + ' ký tự)', 'new-password') + khoaMat('tk-moi2', 'Nhập lại mật khẩu mới', 'new-password') + '</div>' + loiO('tk-err')
      + '<div class="row" style="margin-top:8px">' + nut('doimk', 'Đổi mật khẩu', 'pri') + '</div>');
    if (laNhanVien()) return h;
    h += card('Tài khoản được vào sổ lịch', 'Mỗi người một tài khoản. Người nghỉ việc thì bấm “Xoá”.', '<div id="tk-ds">' + dsHtml() + '</div>'
      + '<div class="lbl" style="margin-top:12px">Thêm tài khoản</div><div class="g4">' + o('tk-n-ten', 'Tên người dùng') + o('tk-n-user', 'Tên đăng nhập')
      + '<div class="fld"><label class="lbl" for="tk-n-role">Quyền</label><select id="tk-n-role"><option value="nv">Nhân viên</option><option value="chu">Chủ</option></select></div>'
      + o('tk-n-mk', 'Mật khẩu', 'value="' + MH.matKhauMoi() + '"') + '</div>' + loiO('tk-err-them')
      + '<div class="row" style="margin-top:8px">' + nut('them', 'Thêm tài khoản', 'pri') + '</div>');
    h += card('Mã GitHub của tiệm', 'Thay khi mã sắp hết hạn hoặc vừa xoá một người. Dán mã mới vào đây trước, rồi mới xoá mã cũ trên GitHub.',
      '<div class="g2">' + khoaMat('tk-token', 'Mã GitHub mới', 'off') + '</div>' + loiO('tk-err-ma') + '<div class="row" style="margin-top:8px">' + nut('thayma', 'Thay mã') + '</div>');
    return h;
  }
  function veThe() {
    const b = $('cfg-body'); if (!b || !DB.BAT) return;
    if (!the) {
      the = document.createElement('div'); the.id = 'tk-box'; b.parentNode.insertBefore(the, b.nextSibling);
      the.addEventListener('click', bam);
    }
    the.innerHTML = phien() ? theTaiKhoan() : theSetup();
    khoaMatBat(the); veTrangThai();
  }
  function veTrangThai() {
    const e = $('tk-tt'); if (!e || !phien()) return;
    const t = DB.tinhTrang();
    e.textContent = t.t === 'loi' ? t.loi : t.t === 'dang' ? 'Đang đồng bộ…' : t.luc ? 'Đã đồng bộ lúc ' + gioPhut(t.luc) + '.' : 'Đang chờ đồng bộ.';
    const ds = $('tk-ds'); if (ds && t.t === 'xong') ds.innerHTML = dsHtml();
  }

  /* ---------- thao tác trên file: đọc bản mới nhất, sửa, ghi lại ---------- */
  const chiChuTiem = cur => { if (cur.role !== 'chu') throw new Error('Chỉ chủ tiệm mới làm được việc này.'); };
  async function capLai(id, mk, tep, cur) {
    const i = tep.users.findIndex(u => u.id === id), a = cur.acc[id];
    if (i < 0 || !a) throw new Error('Tài khoản này không còn nữa.');
    const t = await MH.taoNguoi({ id: id, user: a.user, mk: mk, role: tep.users[i].role }, tep.s, tep.it, cur.raw);
    tep.users[i] = t.nguoi;
    return t;
  }
  const themTK = (user, ten, mk, role) => DB.suaTep(async (tep, cur) => {
    chiChuTiem(cur);
    const h = await MH.bam(tep.s, user);
    if (tep.users.some(u => u.h === h)) throw new Error('Tên đăng nhập này đã có.');
    const t = await MH.taoNguoi({ user: user, mk: mk, role: role }, tep.s, tep.it, cur.raw);
    tep.users.push(t.nguoi);
    cur.acc[t.nguoi.id] = { user: MH.chuanTen(user), ten: ten };
    tep.acc = await MH.dongJson(cur.khoa, cur.acc);
  });
  /* xoá người: đổi luôn khoá dữ liệu để khoá cũ họ đang giữ không đọc được bản mới */
  const xoaTK = id => DB.suaTep(async (tep, cur) => {
    chiChuTiem(cur);
    const raw = MH.taoKhoaDuLieu(), khoa = await MH.khoaAes(raw), data = await MH.moJson(cur.khoa, tep.data);
    tep.users = tep.users.filter(u => u.id !== id);
    for (const u of tep.users) u.dek = await MH.boKhoa(u.pub, raw);
    delete cur.acc[id];
    tep.acc = await MH.dongJson(khoa, cur.acc);
    tep.token = await MH.dongJson(khoa, cur.token);
    tep.data = await MH.dongJson(khoa, data);
  });

  const thongBaoMk = (tieuDe, user, mk) => info(tieuDe, '<p>Gửi riêng cho đúng người đó:</p><p>Tên đăng nhập: <b>' + esc(user) + '</b><br>Mật khẩu: <b>' + esc(mk) + '</b></p><p class="mini">Mật khẩu chỉ hiện lần này. Quên thì bấm “Mật khẩu mới”.</p>');

  async function chayNut(b, errId, fn) {
    const loi = t => { const e = $(errId); if (e) e.textContent = t || ''; };
    const chu = b.innerHTML; b.disabled = true; b.textContent = 'Đang xử lý…'; loi('');
    try { await fn(loi); }
    catch (e) { loi(e.message); toast(e.message, 'err'); }
    finally { b.disabled = false; b.innerHTML = chu; }
  }
  function bam(e) {
    const b = e.target.closest('button[data-tk]'); if (!b || b.disabled) return;
    const v = id => $(id).value.trim(), viec = b.dataset.tk, id = b.dataset.id;
    if (viec === 'manh') { const i = $('tk-mk'); i.value = MH.matKhauMoi(); i.type = 'text'; }
    else if (viec === 'bat') chayNut(b, 'tk-err', async loi => {
      const token = v('tk-token'), user = v('tk-user'), mk = v('tk-mk');
      const sai = !token ? 'Bạn chưa dán mã GitHub.' : tenSai(user) || mkYeu(mk);
      if (sai) { loi(sai); return; }
      await DB.thietLap(token, { user: user, ten: v('tk-ten') || user, mk: mk });
      sessionStorage.removeItem(CHUA_KEY);
      location.reload();
    });
    else if (viec === 'dongbo') dongBoNgay();
    else if (viec === 'ra') dangXuat();
    else if (viec === 'doimk') chayNut(b, 'tk-err', async loi => {
      const cu = v('tk-cu'), moi = v('tk-moi');
      const sai = !cu ? 'Bạn chưa nhập mật khẩu hiện tại.' : mkYeu(moi) || (moi !== v('tk-moi2') ? 'Hai lần nhập mật khẩu mới chưa giống nhau.' : '');
      if (sai) { loi(sai); return; }
      try { await MH.dangNhap(DB.tepNho().tep, thongTin(phien().uid).user, cu); } catch (er) { loi('Mật khẩu hiện tại chưa đúng.'); return; }
      await DB.suaTep(async (tep, cur) => { const t = await capLai(cur.uid, moi, tep, cur); return () => DB.ghiPhien(cur.uid, t.priv); });
      veThe(); toast('Đã đổi mật khẩu. Các máy khác của bạn sẽ phải đăng nhập lại.', 'ok');
    });
    else if (viec === 'them') chayNut(b, 'tk-err-them', async loi => {
      const user = v('tk-n-user'), ten = v('tk-n-ten') || user, mk = v('tk-n-mk'), role = v('tk-n-role');
      const sai = tenSai(user) || mkYeu(mk);
      if (sai) { loi(sai); return; }
      await themTK(user, ten, mk, role);
      veThe(); thongBaoMk('Đã tạo tài khoản', MH.chuanTen(user), mk);
    });
    else if (viec === 'caplai') ask('Cấp mật khẩu mới?', '<p>Cấp mật khẩu mới cho <b>' + esc(thongTin(id).ten || '') + '</b>. Mật khẩu cũ sẽ hết dùng được.</p>', 'Cấp mật khẩu', () => chayNut(b, 'tk-err-them', async () => {
      const mk = MH.matKhauMoi(), user = thongTin(id).user;
      await DB.suaTep(async (tep, cur) => { chiChuTiem(cur); await capLai(id, mk, tep, cur); });
      thongBaoMk('Mật khẩu mới', user, mk);
    }));
    else if (viec === 'xoa') ask('Xoá tài khoản?', '<p><b>' + esc(thongTin(id).ten || '') + '</b> sẽ không đăng nhập được nữa và dữ liệu trên máy của họ bị xoá ở lần đồng bộ tới.</p>', 'Xoá tài khoản', () => chayNut(b, 'tk-err-them', async () => {
      await xoaTK(id);
      veThe(); info('Đã xoá tài khoản', '<p>Người đó không đọc được dữ liệu mới nữa.</p><p><b>Nên làm thêm:</b> tạo mã GitHub mới, dán vào ô “Mã GitHub của tiệm”, rồi xoá mã cũ trên GitHub.</p>');
    }), true);
    else if (viec === 'thayma') chayNut(b, 'tk-err-ma', async loi => {
      const token = v('tk-token');
      if (!token) { loi('Bạn chưa dán mã mới.'); return; }
      await DB.kiemKho(token);
      await DB.suaTep(async (tep, cur) => { chiChuTiem(cur); tep.token = await MH.dongJson(cur.khoa, token); }, token);
      veThe(); toast('Đã thay mã GitHub. Bây giờ có thể xoá mã cũ trên GitHub.', 'ok');
    });
  }

  /* ---------- khởi động ---------- */
  function vaoXong() {
    themMenu(); suaHopChao(); renderAll(); if (typeof renderStore === 'function') renderStore();
    if (PAGE === 'cfg') veThe();
    mo('vao'); DB.veNhan(); DB.khiDoi(veTrangThai); DB.dongBo();
  }
  async function khoiDong() {
    const nho = DB.tepNho();
    if (nho) { /* máy đã biết tiệm có đăng nhập: không đăng nhập được thì không mở */
      const ph = await DB.docPhien();
      if (ph) try { await DB.vao(ph, nho.tep); } catch (e) { }
      return phien() ? vaoXong() : hopDangNhap();
    }
    let t = null;
    if (PAGE !== 'cfg' && Date.now() - Number(sessionStorage.getItem(CHUA_KEY) || 0) < 300000) t = { khong: 1 };
    else try { t = await DB.docTep(''); } catch (e) { }
    if (t && !t.khong) { DB.nhoTep(t.tep, t.sha); return hopDangNhap(); }
    if (t) sessionStorage.setItem(CHUA_KEY, String(Date.now()));
    mo(t ? 'chua' : 'may');
    if (t && PAGE === 'cfg') veThe();
  }

  if (DB.BAT) { document.body.classList.add('dn-cho'); document.addEventListener('DOMContentLoaded', khoiDong); }
  else mo('may');

  return { san: san, khiMo: f => san.then(f), laNhanVien: laNhanVien, chanNhanVien: chanNhanVien };
})();
