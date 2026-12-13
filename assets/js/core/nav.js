'use strict';
/* Điều hướng nhiều trang: đổi trang bằng đường dẫn thật, mang theo "ngữ cảnh" qua sessionStorage. */
const CUR = PAGE;
const HANDOFF_KEY = 'em-handoff';
const RENDERERS = {
  home: () => typeof renderHome === 'function' && renderHome(),
  lich: () => typeof renderLich === 'function' && renderLich(),
  khach: () => typeof renderKhach === 'function' && renderKhach(),
  nv: () => typeof renderNV === 'function' && renderNV(),
  dv: () => typeof renderDV === 'function' && renderDV(),
  kho: () => typeof renderKho === 'function' && renderKho(),
  btp: () => typeof renderBtp === 'function' && renderBtp(),
  dc: () => typeof renderEquip === 'function' && renderEquip(),
  gv: () => typeof renderGV === 'function' && renderGV(),
  hv: () => typeof renderHV === 'function' && renderHV(),
  pl: () => typeof renderPL === 'function' && renderPL(),
  cfg: () => typeof renderCfg === 'function' && renderCfg(),
  bc: () => typeof renderBC === 'function' && renderBC(),
  hd: () => typeof renderHD === 'function' && renderHD(),
  about: () => typeof renderAbout === 'function' && renderAbout()
};
const renderSec = id => { const f = RENDERERS[id]; if (f) f(); };
function renderNav() {
  const setC = (id, n) => { const e = $(id); if (!e) return; e.style.display = n ? '' : 'none'; e.textContent = n; };
  const hom = Object.keys(state.lich).filter(i => state.lich[i].ngay === today() && ['dat', 'den', 'lam'].indexOf(state.lich[i].tt) >= 0).length;
  setC('cnt-lich', hom); setC('cnt-b', hom);
}
function renderAll() { renderNav(); renderSec(PAGE); renderUndo(); }
/* go(id, {h: {...}}): cùng trang thì vẽ lại; khác trang thì chuyển file và gửi kèm h cho trang đích (hàm onHandoff). */
function go(id, opt) {
  opt = opt || {};
  if (!PAGES[id]) id = 'home';
  if (id === PAGE) {
    document.body.classList.remove('nav-open');
    if (opt.h && typeof onHandoff === 'function') onHandoff(opt.h);
    renderAll();
    if (!opt.keepScroll) window.scrollTo({ top: 0 });
    return;
  }
  try { sessionStorage.setItem(HANDOFF_KEY, JSON.stringify({ page: id, h: opt.h || null })); } catch (e) { }
  location.href = PAGES[id].f;
}
function consumeHandoff() {
  let x = null;
  try { x = JSON.parse(sessionStorage.getItem(HANDOFF_KEY) || 'null'); sessionStorage.removeItem(HANDOFF_KEY); } catch (e) { }
  if (x && x.page === PAGE && x.h && typeof onHandoff === 'function') onHandoff(x.h);
}
document.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => go(b.dataset.go)));
$('bnav').addEventListener('click', e => {
  const b = e.target.closest('button[data-b="menu"]'); if (b) document.body.classList.add('nav-open');
});
$('btnMenu').onclick = () => document.body.classList.toggle('nav-open');
$('ovl').onclick = () => document.body.classList.remove('nav-open');
document.addEventListener('keydown', e => { if (e.key === 'Escape') document.body.classList.remove('nav-open'); });

/* Nút topbar & hộp chào (gắn sau khi shell + backup đã nạp) */
$('btnReset').onclick = khoiPhucGoc;
$('btnSaveFile').onclick = luuFile;
$('btnPrint').onclick = () => window.print();
$('welcome-ok').onclick = closeWelcome;

/* ---------- khung: thu gọn sidebar, menu ⋯, ô tìm trên điện thoại, đặt lịch nhanh ---------- */
(function () {
  const body = document.body;

  /* sidebar: tự thu gọn trên iPad ngang, người dùng bấm thì nhớ lựa chọn */
  const SB_KEY = 'em-sb-mini', mqGiua = matchMedia('(min-width:961px) and (max-width:1200px)');
  let chon = null; try { chon = localStorage.getItem(SB_KEY); } catch (e) { }
  const apSb = () => {
    const mini = chon === null ? mqGiua.matches : chon === '1', b = $('btnCollapse');
    body.classList.toggle('sb-mini', mini);
    b.title = mini ? 'Mở rộng menu' : 'Thu gọn menu';
    b.setAttribute('aria-expanded', String(!mini));
    b.querySelector('.tx').textContent = b.title;
  };
  $('btnCollapse').onclick = () => {
    chon = body.classList.contains('sb-mini') ? '0' : '1';
    try { localStorage.setItem(SB_KEY, chon); } catch (e) { }
    apSb();
  };
  if (mqGiua.addEventListener) mqGiua.addEventListener('change', apSb);
  apSb();

  /* menu ⋯ (In, Sao lưu, Khôi phục gốc) */
  const menu = $('moreMenu'), nut = $('btnMore');
  const moMenu = on => { menu.classList.toggle('on', on); nut.setAttribute('aria-expanded', String(on)); };
  nut.onclick = () => moMenu(!menu.classList.contains('on'));
  menu.addEventListener('click', e => { if (e.target.closest('.mi')) moMenu(false); });
  document.addEventListener('click', e => { if (!e.target.closest('.more')) moMenu(false); });
  nut.parentNode.addEventListener('focusout', e => { if (e.relatedTarget && !nut.parentNode.contains(e.relatedTarget)) moMenu(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && menu.classList.contains('on')) { moMenu(false); nut.focus(); } });

  /* điện thoại: bấm kính lúp mới mở ô tìm */
  const bar = document.querySelector('.topbar');
  const dongTim = () => { bar.classList.remove('searching'); $('qres').classList.remove('on'); $('q').value = ''; };
  $('btnSearch').onclick = () => { bar.classList.add('searching'); $('q').focus(); };
  $('btnQClose').onclick = () => { dongTim(); $('btnSearch').focus(); };
  $('q').addEventListener('keydown', e => {
    if (!bar.classList.contains('searching')) return;
    if (e.key === 'Escape') { dongTim(); $('btnSearch').focus(); } else if (e.key === 'Enter' && !$('q').value) dongTim();
  });
  $('qres').addEventListener('click', e => { if (e.target.closest('button[data-i]')) dongTim(); });

  /* đặt lịch nhanh từ mọi trang */
  const datNhanh = () => go('lich', { h: { form: { ngay: typeof L === 'object' ? L.ngay : today() } }, keepScroll: true });
  $('btnNew').onclick = datNhanh;
  if ($('fab')) $('fab').onclick = datNhanh;
})();
