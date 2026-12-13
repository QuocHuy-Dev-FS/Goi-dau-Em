'use strict';
/* Hiệu ứng nhẹ, tách riêng khỏi logic: bóng topbar khi cuộn, gợn sóng khi bấm nút, hiện lần lượt cho thẻ/KPI.
   Không phụ thuộc file nào khác; bỏ file này đi thì ứng dụng vẫn chạy bình thường. */
(function () {
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const tb = document.querySelector('.topbar');
  if (tb) {
    const f = () => tb.classList.toggle('scrolled', window.scrollY > 4);
    addEventListener('scroll', f, { passive: true }); f();
  }
  if (reduce) return;
  /* gợn sóng */
  document.addEventListener('pointerdown', e => {
    const b = e.target.closest('.btn,.tb,.chip,#bnav a,#bnav button');
    if (!b || b.disabled) return;
    const r = b.getBoundingClientRect(), s = Math.max(r.width, r.height) * 1.6, d = document.createElement('span');
    d.className = 'rip'; d.style.cssText = 'width:' + s + 'px;height:' + s + 'px;left:' + (e.clientX - r.left - s / 2) + 'px;top:' + (e.clientY - r.top - s / 2) + 'px';
    if (getComputedStyle(b).position === 'static') b.style.position = 'relative';
    b.style.overflow = 'hidden'; b.appendChild(d); setTimeout(() => d.remove(), 600);
  }, { passive: true });
  /* hiện lần lượt: chỉ lần đầu một khung được vẽ, vẽ lại sau đó không nháy nữa */
  const SEL = '.kpis,.cards,.menu-grid,#kh-tb,#bc-body,#hd-body,#cfg-body,#about-body';
  const seen = new WeakSet();
  const stagger = el => {
    if (seen.has(el) || !el.children.length) return;
    seen.add(el);
    Array.prototype.slice.call(el.children, 0, 14).forEach((c, i) => { c.style.setProperty('--i', i); c.classList.add('rise'); });
    setTimeout(() => el.querySelectorAll('.rise').forEach(c => c.classList.remove('rise')), 900);
  };
  const scan = () => document.querySelectorAll(SEL).forEach(stagger);
  scan();
  new MutationObserver(scan).observe(document.getElementById('wrap'), { childList: true, subtree: true });
})();
