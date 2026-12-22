'use strict';
/* Gộp dữ liệu 3 phía: goc = lần đồng bộ trước, may = trên máy này, xa = trên file dùng chung.
   Bên nào không đổi so với goc thì nhường bên đã đổi; cả hai cùng đổi một chỗ thì lấy "may". */
const GOP = (() => {
  const laObj = x => !!x && typeof x === 'object' && !Array.isArray(x);
  const chuoi = x => {
    if (Array.isArray(x)) return '[' + x.map(chuoi).join(',') + ']';
    if (laObj(x)) return '{' + Object.keys(x).filter(k => x[k] !== undefined).sort().map(k => JSON.stringify(k) + ':' + chuoi(x[k])).join(',') + '}';
    return x === undefined ? 'u' : JSON.stringify(x);
  };
  const bang = (a, b) => chuoi(a) === chuoi(b);
  const TAP = ['nghiLe', 'nguon', 'kyKhong', 'nh']; /* mảng chữ không quan trọng thứ tự: gộp như tập hợp */
  const coId = a => a.every(x => laObj(x) && typeof x.id === 'string');

  function gop(g, m, x, duong) {
    if (bang(m, x) || bang(x, g)) return m;
    if (bang(m, g)) return x;
    if (duong.length === 2 && duong[0] === 'lich') return m; /* một lịch đặt không trộn từng ô */
    if (laObj(m) && laObj(x)) {
      const goc = laObj(g) ? g : {}, ra = {};
      Object.keys(Object.assign({}, x, m)).forEach(k => { const v = gop(goc[k], m[k], x[k], duong.concat(k)); if (v !== undefined) ra[k] = v; });
      return ra;
    }
    if (Array.isArray(m) && Array.isArray(x)) {
      const goc = Array.isArray(g) ? g : [];
      if (coId(m) && coId(x) && coId(goc)) {
        const map = a => a.reduce((o, r) => { o[r.id] = r; return o; }, {});
        const G = map(goc), M = map(m), X = map(x), ra = [];
        x.map(r => r.id).concat(m.map(r => r.id).filter(id => !X[id])).forEach(id => { const v = gop(G[id], M[id], X[id], duong.concat(id)); if (v !== undefined) ra.push(v); });
        return ra;
      }
      if (TAP.indexOf(duong[duong.length - 1]) >= 0) {
        const bo = v => goc.indexOf(v) >= 0 && (m.indexOf(v) < 0 || x.indexOf(v) < 0);
        return x.concat(m.filter(v => x.indexOf(v) < 0)).filter(v => !bo(v));
      }
      if (m.length === x.length) return m.map((v, i) => gop(goc[i], v, x[i], duong.concat(i)));
    }
    return m;
  }
  return { gop3: (goc, may, xa) => gop(goc, may, xa, []), bang: bang };
})();
if (typeof module !== 'undefined') module.exports = GOP;
