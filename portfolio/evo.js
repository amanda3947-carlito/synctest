// Before/after profile: one scroll moves both profiles section by section,
// and the handle reveals the new design over the old one.
// Sections are Figma px: [beforeStart, beforeEnd, afterStart, afterEnd].
// A zero-length side means that section was cut (or is new) - that side waits.
document.querySelectorAll('[data-evo]').forEach((root) => {
  const SECTIONS = [
    [0, 75, 0, 78],          // top bar
    [75, 579, 78, 614],      // photo, name moved under it
    [579, 764, 614, 758],    // voice bio -> opening move
    [764, 1090, 758, 1091],  // essentials
    [1090, 1270, 1091, 1091],// basics (cut)
    [1270, 1745, 1091, 1091],// photo (moved up)
    [1745, 1897, 1091, 1346],// interests
    [1897, 2312, 1346, 1552],// photo prompt
    [2312, 3837, 1552, 1552],// photo, looking for, photo, looking for, location
    [3837, 3837, 1552, 1731],// voice prompt (new)
    [3837, 3983, 1731, 2182],// Spotify
    [3983, 4387, 2182, 2326],// buttons / end
  ];
  let t0 = 0;
  const segs = SECTIONS.map(([b0, b1, a0, a1]) => {
    const len = Math.max(b1 - b0, a1 - a0, 1), s = { t0, len, b0, lb: b1 - b0, a0, la: a1 - a0 };
    t0 += len; return s;
  });
  const T = t0;
  const at = (t, side) => {
    t = Math.min(Math.max(t, 0), T);
    const s = segs.find((x) => t <= x.t0 + x.len) || segs[segs.length - 1];
    const p = (t - s.t0) / s.len;
    return side === 'b' ? s.b0 + p * s.lb : s.a0 + p * s.la;
  };

  const phone = root.querySelector('.evo__phone');
  const screen = root.querySelector('.evo__screen');
  const spacer = root.querySelector('.evo__spacer');
  const handle = root.querySelector('.evo__handle');
  const layers = [...root.querySelectorAll('.evo__layer')].map((el) => {
    const img = el.querySelector('img');
    el.querySelectorAll('.evo__chrome').forEach((c) => c.style.setProperty('--src', `url("${img.getAttribute('src')}")`));
    el.style.setProperty('--w', el.dataset.w);
    return { el, track: el.querySelector('.evo__track'), w: +el.dataset.w, h: +el.dataset.h, side: el.matches('.evo__layer--before') ? 'b' : 'a', k: 1 };
  });
  let vh = 0, kb = 1;

  const layout = () => {
    const W = phone.clientWidth;
    vh = phone.clientHeight;
    phone.style.setProperty('--vh', vh + 'px');
    layers.forEach((l) => { l.k = W / l.w; l.el.style.setProperty('--k', l.k); });
    kb = layers[0].k;
    spacer.style.height = Math.max(0, (T - vh / kb) * kb) + 'px';
    paint();
  };
  const paint = () => {
    const centre = phone.scrollTop / kb + vh / kb / 2;
    layers.forEach((l) => {
      const view = vh / l.k;
      const top = Math.min(Math.max(at(centre, l.side) - view / 2, 0), l.h - view);
      l.track.style.transform = `translateY(${-top * l.k}px)`;
    });
  };

  // Handle
  const setCut = (pct) => {
    pct = Math.min(Math.max(pct, 0), 100);
    screen.style.setProperty('--cut', pct + '%');
    handle.setAttribute('aria-valuenow', Math.round(pct));
  };
  const fromPointer = (e) => {
    const r = screen.getBoundingClientRect();
    setCut(((e.clientX - r.left) / r.width) * 100);
  };
  handle.addEventListener('pointerdown', (e) => { handle.setPointerCapture(e.pointerId); fromPointer(e); e.preventDefault(); });
  handle.addEventListener('pointermove', (e) => { if (handle.hasPointerCapture(e.pointerId)) fromPointer(e); });
  handle.addEventListener('keydown', (e) => {
    const now = +handle.getAttribute('aria-valuenow');
    const step = { ArrowLeft: -5, ArrowDown: -5, ArrowRight: 5, ArrowUp: 5, PageDown: -20, PageUp: 20 }[e.key];
    if (step != null) { setCut(now + step); e.preventDefault(); }
    else if (e.key === 'Home') { setCut(0); e.preventDefault(); }
    else if (e.key === 'End') { setCut(100); e.preventDefault(); }
  });

  phone.addEventListener('scroll', paint, { passive: true });
  new ResizeObserver(layout).observe(phone);
  setCut(50);
  layout();
});
