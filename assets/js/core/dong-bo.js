'use strict';
/* Đồng bộ dữ liệu giữa các máy qua MỘT file đã mã hoá trong kho GitHub (cấu hình DONG_BO ở config.js). */
const DB = (() => {
  const BAT = typeof DONG_BO === 'object' && !!DONG_BO.repo && !!(window.crypto && crypto.subtle) && /^https?:$/.test(location.protocol);
  const API = 'https://api.github.com';
  const TEP_KEY = LS + ':tep';   /* bản file đã mã hoá đọc gần nhất */
  const THOAT_KEY = LS + ':thoat';
  let P = null;                  /* phiên đăng nhập: {uid, priv, raw, khoa, token, acc, role} */
  let rawCuoi = null;            /* nội dung LOCAL_KEY mà state trên trang này đang dựa vào */
  let gocNho = null;             /* bản gốc chưa ghi xuống máy được: giữ tạm, lần lưu tới ghi cùng dữ liệu */
  const chot = () => { try { rawCuoi = localStorage.getItem(LOCAL_KEY); } catch (e) { } if (!loiTuLuu) gocNho = null; };
  chot();
  let tinh = '', loiCuoi = '', lucCuoi = 0, hen = null, dangChay = null;
  const nghe = [];

  const loi = (ma, chu) => Object.assign(new Error(chu || ma), { ma: ma });
  const ls = {
    doc: k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } },
    ghi: (k, v) => ghiKhoi([[k, JSON.stringify(v)]]),
    xoa: k => { try { localStorage.removeItem(k); } catch (e) { } }
  };

  /* ---- phần dữ liệu được chia sẻ (bỏ giờ lưu và bản hoàn tác, mỗi máy tự giữ) ---- */
  const du = x => { const s = chuanHoa(x ? clone(x) : null); delete s.savedAt; delete s.undo; return s; };
  /* gộp phần thẻ khác vừa ghi vào phần đang có trên trang này */
  const gopThe = d => GOP.gop3(du(tachBan(rawCuoi).d), du(state), du(d));
  function docMay() {
    const cur = docBan(LOCAL_KEY);
    if (!cur.d) return du(state);
    if (!loiTuLuu) return du(cur.d);
    return cur.raw === rawCuoi ? du(state) : gopThe(cur.d); /* bộ nhớ đầy: bản trong máy đang cũ hơn trang này */
  }
  const docGoc = () => gocNho || docBan(GOC_KEY).d;
  function ghiGoc(d) {
    if (!loiTuLuu && ls.ghi(GOC_KEY, d)) { gocNho = null; return; }
    gocNho = d; /* dữ liệu chưa xuống máy thì bản gốc cũng chưa */
    if (!loiTuLuu) { loiTuLuu = true; setDirty(true); } /* bản gốc cũ còn lại sẽ làm lần sau ghi ngược: phải báo và thử lại cả hai */
  }
  const gocCho = () => gocNho ? [[GOC_KEY, JSON.stringify(gocNho)]] : [];

  /* ---- GitHub ---- */
  async function goi(url, o) {
    o = o || {};
    const h = { Accept: 'application/vnd.github+json' };
    if (o.token) h.Authorization = 'Bearer ' + o.token;
    const c = new AbortController(), t = setTimeout(() => c.abort(), 15000);
    try { return await fetch(url, { method: o.method || 'GET', headers: url.indexOf(API) === 0 ? h : {}, body: o.body, cache: 'no-store', signal: c.signal }); }
    catch (e) { throw loi('mang', 'Không kết nối được. Kiểm tra mạng rồi thử lại.'); }
    finally { clearTimeout(t); }
  }
  const duongTep = () => API + '/repos/' + DONG_BO.repo + '/contents/' + DONG_BO.file;
  const tuB64 = s => JSON.parse(new TextDecoder().decode(MH.unb64(s)));

  /* đọc file. Trả {khong:1} nếu chưa có; {sha, tep, tuoi} nếu có (tuoi = đọc thẳng, không qua bộ nhớ đệm) */
  async function docTep(token) {
    const r = await goi(duongTep() + '?t=' + Date.now(), { token: token });
    if (r.status === 404) return { khong: 1 };
    if (r.status === 401 && token) return docTep('');
    if (!r.ok) {
      if (!token && (r.status === 403 || r.status === 429)) {
        const w = await goi('https://raw.githubusercontent.com/' + DONG_BO.repo + '/HEAD/' + DONG_BO.file + '?t=' + Date.now());
        if (w.ok) return { sha: '', tep: await w.json(), tuoi: false };
        if (w.status === 404) return { khong: 1 };
      }
      throw loi('mang', 'GitHub đang từ chối (' + r.status + '). Thử lại sau ít phút.');
    }
    const j = await r.json();
    let nd = j.content;
    if (!nd) { /* file trên 1 MB: lấy nội dung qua blob */
      const b = await goi(API + '/repos/' + DONG_BO.repo + '/git/blobs/' + j.sha, { token: token });
      if (!b.ok) throw loi('mang', 'Không tải được file dữ liệu (' + b.status + ').');
      nd = (await b.json()).content;
    }
    return { sha: j.sha, tep: tuB64(nd), tuoi: true };
  }
  async function ghiTep(tep, sha, token) {
    tep.luc = new Date().toISOString();
    const body = { message: 'cap nhat du lieu', content: MH.b64(new TextEncoder().encode(JSON.stringify(tep))) };
    if (sha) body.sha = sha;
    const r = await goi(duongTep(), { method: 'PUT', token: token, body: JSON.stringify(body) });
    if (r.status === 409 || r.status === 422) return { doi: 1 };
    if (r.status === 401 || r.status === 403 || r.status === 404) throw loi('token', 'Mã GitHub không còn quyền ghi vào kho dữ liệu.');
    if (!r.ok) throw loi('mang', 'Chưa ghi được lên GitHub (' + r.status + ').');
    return { sha: (await r.json()).content.sha };
  }
  const nhoTep = (tep, sha) => ls.ghi(TEP_KEY, { sha: sha || '', tep: tep });
  const tepNho = () => { const o = ls.doc(TEP_KEY); return o && o.tep && Array.isArray(o.tep.users) ? o : null; };

  /* ---- phiên đăng nhập: khoá riêng (không xuất được) nằm trong IndexedDB ---- */
  function kho(mode, fn) {
    return new Promise((ok, hong) => {
      const q = indexedDB.open('em-phien', 1);
      q.onupgradeneeded = () => q.result.createObjectStore('k');
      q.onerror = () => hong(q.error);
      q.onsuccess = () => {
        const db = q.result, t = db.transaction('k', mode), r = fn(t.objectStore('k'));
        t.oncomplete = () => { db.close(); ok(r.result); };
        t.onerror = () => { db.close(); hong(t.error); };
      };
    });
  }
  const docPhien = () => kho('readonly', s => s.get('phien')).catch(() => null);
  const ghiPhien = (uid, priv) => kho('readwrite', s => s.put({ uid: uid, priv: priv }, 'phien'));
  const xoaPhien = () => kho('readwrite', s => s.delete('phien')).catch(() => { });

  /* mở file bằng phiên hiện có; cập nhật khoá dữ liệu, mã GitHub, tên tài khoản */
  async function moTep(ph, tep) {
    const u = tep.users.find(x => x.id === ph.uid);
    if (!u) throw loi('bo', 'Tài khoản này đã bị xoá.');
    let raw;
    try { raw = await MH.goKhoa(u, ph.priv); } catch (e) { throw loi('doimk', 'Mật khẩu tài khoản đã được đổi. Hãy đăng nhập lại.'); }
    const khoa = await MH.khoaAes(raw);
    return { uid: ph.uid, priv: ph.priv, role: u.role, raw: raw, khoa: khoa, token: await MH.moJson(khoa, tep.token), acc: await MH.moJson(khoa, tep.acc) };
  }
  const vao = async (ph, tep) => { P = await moTep(ph, tep); return P; };

  /* ---- ghi vào máy ---- */
  function ghiMay() { ghiXuongMay(gocCho()); chot(); }
  /* store.js gọi trước khi lưu: nếu thẻ khác vừa ghi thì gộp vào, tránh đè mất */
  function truocKhiLuu() {
    let cur = null; try { cur = localStorage.getItem(LOCAL_KEY); } catch (e) { }
    if (!cur || cur === rawCuoi) return;
    const d = tachBan(cur).d; if (!d) return;
    const undo = state.undo;
    state = chuanHoa(gopThe(d)); state.undo = undo;
  }
  function sauKhiLuu() {
    chot();
    if (P) { dat('cho'); henDongBo(8000); }
  }

  /* đang nhập dở thì chưa thay dữ liệu dưới tay người dùng */
  function dangBan() {
    const a = document.activeElement;
    return !!(a && /INPUT|TEXTAREA|SELECT/.test(a.tagName)) || !!document.querySelector('dialog[open]:not(#welcome)') /* hộp chào chỉ để đọc, không cần chờ */
      || !!(typeof L === 'object' && (L.form || L.pay)) || !!(typeof NVT === 'object' && NVT.edit)
      || !!(typeof KHS === 'object' && (KHS.form || KHS.the)) || !!(typeof RF !== 'undefined' && RF);
  }
  function apDung(d) {
    const truoc = quetXungDot().map(x => x.b.id);
    const undo = state.undo;
    state = chuanHoa(clone(d)); state.undo = undo; NGUON = 'may';
    /* lượt trừ thẻ của lịch không còn ở trạng thái hoàn thành thì bỏ (hai máy đổi cùng một lịch) */
    state.the = state.the.filter(t => !(t.loai === 'dung' && t.lich && state.lich[t.lich] && state.lich[t.lich].tt !== 'xong'));
    ghiMay(); build(); capNhatThuongHieu(); renderAll(); if (typeof renderStore === 'function') renderStore();
    if (quetXungDot().some(x => truoc.indexOf(x.b.id) < 0)) toast('Sau khi đồng bộ có lịch bị trùng hoặc vượt chỗ. Xem danh sách đỏ ở trang Lịch đặt.', 'err', { label: 'Xem lịch', fn: () => go('lich') });
  }

  /* ---- một lượt đồng bộ ---- */
  async function chay() {
    for (let lan = 0; lan < 4; lan++) {
      const dau = docMay();
      const d = await docTep(P.token);
      if (d.khong) throw loi('mat', 'Không thấy file dữ liệu trên GitHub.');
      if (!d.tuoi) throw loi('mang', 'GitHub đang bận. Sẽ thử lại sau.');
      P = await moTep(P, d.tep).catch(async e => {
        const ph = e.ma === 'doimk' ? await docPhien() : null; /* thẻ khác trên máy này vừa đổi mật khẩu thì phiên đã lưu có khoá mới */
        if (ph && ph.uid === P.uid) try { return await moTep(ph, d.tep); } catch (er) { }
        nhoTep(d.tep, d.sha); throw e; /* nhớ bản mới để tài khoản đã xoá / mật khẩu cũ không dùng lại được */
      });
      const xa = du(await MH.moJson(P.khoa, d.tep.data));
      const goc = docGoc();
      /* máy chưa đồng bộ lần nào: chỗ khác nhau thì ưu tiên dữ liệu chung */
      const moi = goc ? GOP.gop3(du(goc), dau, xa) : GOP.gop3(du(null), xa, dau);
      if (!GOP.bang(moi, xa)) {
        const tep = Object.assign({}, d.tep, { data: await MH.dongJson(P.khoa, moi) });
        const w = await ghiTep(tep, d.sha, P.token);
        if (w.doi) continue;
        nhoTep(tep, w.sha);
      } else nhoTep(d.tep, d.sha);
      if (dangBan()) { ghiGoc(dau); henDongBo(6000); return false; }
      const gio = docMay(), kq = GOP.gop3(dau, gio, moi);
      /* dữ liệu máy và bản gốc phải khớp nhau, nếu không lần sau bản cũ bị hiểu là thay đổi mới của máy này */
      if (loiTuLuu || !GOP.bang(kq, gio)) { gocNho = moi; apDung(kq); } else ghiGoc(moi);
      if (!GOP.bang(kq, moi)) henDongBo(3000);
      return true;
    }
    throw loi('mang', 'Nhiều máy đang ghi cùng lúc. Sẽ thử lại.');
  }
  const khoaThe = fn => navigator.locks ? navigator.locks.request('em-dong-bo', fn) : fn();
  function dongBo() {
    if (!P) return Promise.resolve(false);
    if (dangChay) return dangChay;
    clearTimeout(hen); dat('dang');
    dangChay = khoaThe(chay).then(xong => { loiCuoi = ''; if (xong) lucCuoi = Date.now(); dat(xong ? 'xong' : 'cho'); return xong; })
      .catch(e => {
        if (e.ma === 'bo') return roiDi(true);
        /* mật khẩu đã đổi: xoá dữ liệu trên máy; còn thay đổi chưa gửi thì chỉ đăng xuất, đăng nhập lại là gửi được */
        if (e.ma === 'doimk') return chuaGui() ? xoaPhien().then(() => location.reload()) : roiDi();
        loiCuoi = e.message; dat('loi');
        if (e.ma === 'token') toast(e.message + ' Chủ tiệm vào Cài đặt để thay mã.', 'err');
        return false;
      })
      .finally(() => { dangChay = null; });
    return dangChay;
  }
  function henDongBo(ms) { clearTimeout(hen); if (P) hen = setTimeout(dongBo, ms); }

  /* ---- thay đổi tài khoản / mã GitHub: đọc, sửa, ghi lại file ---- */
  async function suaTep(sua, tokenMoi) {
    return khoaThe(async () => {
      for (let lan = 0; lan < 4; lan++) {
        const d = await docTep(P.token);
        if (d.khong || !d.tuoi) throw loi('mang', 'Chưa đọc được file dữ liệu. Thử lại sau.');
        const cur = await moTep(P, d.tep);
        const tep = clone(d.tep);
        const sau = await sua(tep, cur);
        const w = await ghiTep(tep, d.sha, tokenMoi || cur.token);
        if (w.doi) continue;
        nhoTep(tep, w.sha);
        if (sau) await sau();
        P = await moTep((await docPhien()) || P, tep); /* đổi mật khẩu thì phiên có khoá mới */
        return true;
      }
      throw loi('mang', 'Nhiều máy đang ghi cùng lúc. Thử lại.');
    });
  }

  /* kho dữ liệu phải riêng, công khai (máy khác mới đọc được khi chưa đăng nhập) và mã phải ghi được */
  async function kiemKho(token) {
    if (/\/(goi-dau-em|so-lich-em)$/i.test(DONG_BO.repo)) throw loi('repo', 'Không được dùng kho chứa trang web làm kho dữ liệu. Hãy tạo một kho riêng.');
    const r = await goi(API + '/repos/' + DONG_BO.repo, { token: token });
    if (r.status === 401) throw loi('token', 'Mã GitHub không đúng hoặc đã hết hạn.');
    if (r.status === 404) throw loi('repo', 'Không thấy kho ' + DONG_BO.repo + '. Kiểm tra đã tạo kho và đã cấp quyền cho mã này.');
    if (!r.ok) throw loi('mang', 'GitHub từ chối (' + r.status + ').');
    const k = await r.json();
    if (k.private) throw loi('repo', 'Kho ' + DONG_BO.repo + ' đang để riêng tư nên máy khác không đọc được. Hãy đổi kho sang Public (file bên trong đã được mã hoá).');
    if (!(k.permissions || {}).push) throw loi('token', 'Mã này không có quyền ghi vào kho.');
  }

  /* ---- chủ tiệm tạo file lần đầu ---- */
  async function thietLap(token, chu) {
    await kiemKho(token);
    const co = await docTep(token);
    if (!co.khong) throw loi('co', 'Kho đã có file dữ liệu. Tải lại trang rồi đăng nhập.');
    const raw = MH.taoKhoaDuLieu(), khoa = await MH.khoaAes(raw), s = MH.b64(MH.ngauNhien(16));
    const t = await MH.taoNguoi({ user: chu.user, mk: chu.mk, role: 'chu' }, s, MH.VONG, raw);
    const acc = {}; acc[t.nguoi.id] = { user: MH.chuanTen(chu.user), ten: chu.ten };
    const data = docMay();
    const tep = { app: 'em-datlich-mahoa', v: 1, s: s, it: MH.VONG, users: [t.nguoi], acc: await MH.dongJson(khoa, acc), token: await MH.dongJson(khoa, token), data: await MH.dongJson(khoa, data) };
    const w = await ghiTep(tep, '', token);
    if (w.doi) throw loi('co', 'Kho vừa có máy khác ghi. Tải lại trang rồi thử lại.');
    nhoTep(tep, w.sha); ghiGoc(data); await ghiPhien(t.nguoi.id, t.priv);
  }

  /* xoá toàn bộ dữ liệu trên máy này rồi tải lại (đăng xuất hoặc tài khoản bị xoá) */
  async function roiDi() {
    P = null; clearTimeout(hen);
    await xoaPhien();
    try {
      Object.keys(localStorage).forEach(k => { if (k === LOCAL_KEY || k === GOC_KEY || k === BAK_KEY || k === LS || k.indexOf(HONG_KEY) === 0 || k.indexOf(LS + ':autosave:') === 0) localStorage.removeItem(k); });
      localStorage.setItem(THOAT_KEY, String(Date.now()));
      sessionStorage.removeItem(HANDOFF_KEY);
    } catch (e) { }
    location.reload();
  }
  const chuaGui = () => { const g = docGoc(); return !g || !GOP.bang(du(g), docMay()); };

  const NHAN = { cho: 'chờ đồng bộ', dang: 'đang đồng bộ…', xong: 'đã đồng bộ', loi: 'chưa đồng bộ được' };
  function dat(t) { tinh = t; veNhan(); nghe.forEach(f => f()); }
  function veNhan() {
    const b = $('dirty'); if (!b || !P) return;
    if (loiTuLuu) { b.style.display = 'inline-flex'; b.textContent = 'chưa lưu được trên máy'; b.classList.remove('ok'); return; }
    b.style.display = 'inline-flex'; b.textContent = NHAN[tinh] || 'đã đồng bộ'; b.classList.toggle('ok', tinh === 'xong');
  }

  if (BAT) {
    setInterval(() => { if (!document.hidden) dongBo(); }, 60000);
    document.addEventListener('visibilitychange', () => { if (P) dongBo(); });
    window.addEventListener('online', () => dongBo());
    window.addEventListener('storage', e => { if (e.key === THOAT_KEY) location.reload(); });
  }
  return {
    BAT, docTep, tepNho, nhoTep, docPhien, ghiPhien, xoaPhien, vao, moTep, suaTep, kiemKho, thietLap, dongBo, roiDi, chuaGui, docGoc, ghiGoc, docMay, du, apDung,
    truocKhiLuu, sauKhiLuu, gocCho, veNhan, daNap: raw => { rawCuoi = raw; },
    khiDoi: f => nghe.push(f), phien: () => P,
    tinhTrang: () => ({ t: tinh, loi: loiCuoi, luc: lucCuoi })
  };
})();
