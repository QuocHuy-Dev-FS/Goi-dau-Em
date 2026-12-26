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
  /* Hai máy cùng thu tiền một lịch thì mỗi máy ghi một lượt trừ thẻ: gộp xong chỉ giữ một, khớp với lịch được giữ.
     Sổ của một bên đã sai sẵn từ trước thì để nguyên, không tự đổi số dư cũ. */
  const luotTru = d => { const o = Object.create(null); (d && Array.isArray(d.the) ? d.the : []).forEach(t => { if (t && t.loai === 'dung' && t.lich) (o[t.lich] = o[t.lich] || []).push(t); }); return o; };
  const duocTru = (d, id) => { const b = (d && d.lich || {})[id]; return b && (b.tt !== 'xong' || (b.thu && b.thu.pt !== 'the')) ? 0 : 1; };
  function motLuotTru(kq, may, xa) {
    const K = luotTru(kq), thua = Object.keys(K).filter(id => K[id].length > duocTru(kq, id));
    if (!thua.length) return kq;
    const M = luotTru(may), X = luotTru(xa), dung = (d, o, id) => (o[id] || []).length <= duocTru(d, id), bo = [];
    thua.filter(id => dung(may, M, id) && dung(xa, X, id)).forEach(id => {
      const thu = ((kq.lich || {})[id] || {}).thu, khop = t => thu && t.so === thu.gia ? 0 : 1;
      const ds = K[id].slice().sort((a, b) => khop(a) - khop(b) || (a.id < b.id ? -1 : 1));
      bo.push.apply(bo, ds.slice(duocTru(kq, id)));
    });
    return bo.length ? Object.assign({}, kq, { the: kq.the.filter(t => bo.indexOf(t) < 0) }) : kq;
  }
  return { gop3: (goc, may, xa) => motLuotTru(gop(goc, may, xa, []), may, xa), bang: bang };
})();
if (typeof module !== 'undefined') module.exports = GOP;
