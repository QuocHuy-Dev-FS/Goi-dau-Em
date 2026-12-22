'use strict';
/* Mã hoá file dữ liệu dùng chung (chạy bằng WebCrypto, không thư viện).
   - Dữ liệu, mã GitHub và danh sách tên tài khoản được mã hoá bằng một "khoá dữ liệu" AES-GCM ngẫu nhiên.
   - Mỗi tài khoản có cặp khoá RSA riêng; khoá riêng được khoá bằng mật khẩu (PBKDF2), khoá dữ liệu được bọc bằng khoá công khai.
     Nhờ vậy chủ đổi khoá dữ liệu (khi xoá người) mà không cần biết mật khẩu người còn lại. */
const MH = (() => {
  const C = globalThis.crypto, S = C && C.subtle;
  const VONG = 600000;
  const enc = s => new TextEncoder().encode(s);
  const dec = b => new TextDecoder().decode(b);
  const b64 = u8 => { u8 = new Uint8Array(u8); let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
  const unb64 = t => Uint8Array.from(atob(String(t).replace(/\s/g, '')), c => c.charCodeAt(0));
  const ngauNhien = n => C.getRandomValues(new Uint8Array(n));
  const chuanTen = u => String(u || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/gi, 'd').toLowerCase().trim();
  const bam = async (muoi, ten) => b64(await S.digest('SHA-256', enc(muoi + ':' + chuanTen(ten))));

  const RSA = { name: 'RSA-OAEP', hash: 'SHA-256' };
  const khoaAes = raw => S.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']);
  async function khoaMk(mk, muoi, vong) {
    const k = await S.importKey('raw', enc(String(mk).normalize('NFC')), 'PBKDF2', false, ['deriveKey']);
    return S.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: unb64(muoi), iterations: vong }, k, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  }
  async function maHoa(k, bytes) { const iv = ngauNhien(12); return { iv: b64(iv), ct: b64(await S.encrypt({ name: 'AES-GCM', iv: iv }, k, bytes)) }; }
  async function giaiMa(k, o) { return new Uint8Array(await S.decrypt({ name: 'AES-GCM', iv: unb64(o.iv) }, k, unb64(o.ct))); }

  const quaOng = async (bytes, T) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new T('gzip'))).arrayBuffer());
  async function dongJson(k, obj) {
    let bytes = enc(JSON.stringify(obj)), z = 0;
    if (typeof CompressionStream === 'function') { bytes = await quaOng(bytes, CompressionStream); z = 1; }
    return Object.assign(await maHoa(k, bytes), { z: z });
  }
  async function moJson(k, o) {
    let bytes = await giaiMa(k, o);
    if (o.z) {
      if (typeof DecompressionStream !== 'function') throw new Error('Trình duyệt này quá cũ để đọc dữ liệu. Hãy cập nhật máy.');
      bytes = await quaOng(bytes, DecompressionStream);
    }
    return JSON.parse(dec(bytes));
  }

  const boKhoa = async (pub, raw) => b64(await S.encrypt(RSA, await S.importKey('spki', unb64(pub), RSA, false, ['encrypt']), raw));
  const goKhoa = async (nguoi, priv) => new Uint8Array(await S.decrypt(RSA, priv, unb64(nguoi.dek)));
  const taoKhoaDuLieu = () => ngauNhien(32);

  /* tạo một tài khoản: trả về bản ghi lưu trong file và khoá riêng (không xuất ra được) để giữ phiên trên máy */
  async function taoNguoi(o, muoiFile, vong, raw) {
    const cap = await S.generateKey({ name: 'RSA-OAEP', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['encrypt', 'decrypt']);
    const pkcs8 = new Uint8Array(await S.exportKey('pkcs8', cap.privateKey));
    const pub = b64(await S.exportKey('spki', cap.publicKey));
    const salt = b64(ngauNhien(16));
    const nguoi = {
      id: o.id || 'u' + b64(ngauNhien(9)).replace(/[+/=]/g, ''), h: await bam(muoiFile, o.user), role: o.role === 'chu' ? 'chu' : 'nv',
      salt: salt, pub: pub, priv: await maHoa(await khoaMk(o.mk, salt, vong), pkcs8), dek: await boKhoa(pub, raw)
    };
    const priv = await S.importKey('pkcs8', pkcs8, RSA, false, ['decrypt']);
    return { nguoi: nguoi, priv: priv };
  }
  /* đăng nhập: sai tên hay sai mật khẩu đều ném lỗi 'sai' */
  async function dangNhap(tep, user, mk) {
    const h = await bam(tep.s, user), u = tep.users.find(x => x.h === h);
    if (!u) { await khoaMk(mk, b64(ngauNhien(16)), tep.it); throw new Error('sai'); }
    let pkcs8;
    try { pkcs8 = await giaiMa(await khoaMk(mk, u.salt, tep.it), u.priv); } catch (e) { throw new Error('sai'); }
    const priv = await S.importKey('pkcs8', pkcs8, RSA, false, ['decrypt']);
    return { nguoi: u, priv: priv };
  }

  /* mật khẩu ngẫu nhiên 12 ký tự, bỏ các chữ dễ nhầm (i l o 0 1) */
  function matKhauMoi() {
    const bang = 'abcdefghjkmnpqrstuvwxyz23456789', ra = [];
    while (ra.length < 12) { const b = ngauNhien(1)[0]; if (b < 248) ra.push(bang[b % 31]); }
    return ra.slice(0, 4).join('') + '-' + ra.slice(4, 8).join('') + '-' + ra.slice(8).join('');
  }
  return { VONG, b64, unb64, ngauNhien, chuanTen, bam, khoaAes, dongJson, moJson, boKhoa, goKhoa, taoKhoaDuLieu, taoNguoi, dangNhap, matKhauMoi };
})();
if (typeof module !== 'undefined') module.exports = MH;
