// Small helpers that the scenes share.
const site = {
  $: id => document.getElementById(id),
  calm: matchMedia('(prefers-reduced-motion: reduce)').matches, // the visitor asked for less motion
  clamp: (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)),
  smooth: (a, b, v) => { const u = Math.min(1, Math.max(0, (v - a) / (b - a))); return u * u * (3 - 2 * u); },

  // match a canvas to its box on screen, then draw in CSS pixels
  fit(cv, most = 2) {
    const r = Math.min(most, devicePixelRatio || 1), w = cv.clientWidth, h = cv.clientHeight, W = Math.round(w * r), H = Math.round(h * r);
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    const g = cv.getContext('2d'); g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, w, h);
    return { g, w, h, r };
  },

  // draw(now, passed) on every frame, but only while the node is on screen
  loop(node, draw) {
    let raf = 0, last = 0; const panel = node.closest('.panel'), next = panel?.nextElementSibling;
    const covered = () => next && next.getBoundingClientRect().top < node.getBoundingClientRect().top; // by the panel that slid over it
    const step = now => { raf = requestAnimationFrame(step); if (!covered()) draw(now, site.clamp(now - last, 0, 50)); last = now; };
    new IntersectionObserver(seen => {
      const on = seen[seen.length - 1].isIntersecting;
      if (on && !raf) { last = performance.now(); raf = requestAnimationFrame(step); } else if (!on) { cancelAnimationFrame(raf); raf = 0; }
    }, { rootMargin: '60px' }).observe(node);
  },

  // call fn once, the first time a good part of the node is on screen
  firstSight(node, fn, part = .4) {
    const eye = new IntersectionObserver(seen => { if (seen.some(s => s.isIntersecting)) { eye.disconnect(); fn(); } }, { threshold: part });
    eye.observe(node);
  },

  // keep a range slider's filled part in step with its value
  fill(range) { range.style.setProperty('--v', (range.value - range.min) / (range.max - range.min) * 100); },
};

// A star in a box: live where WebGL works, a picture of the same star where it does not.
class Sun {
  constructor(canvas, picture) {
    this.canvas = canvas; this.picture = picture; this.scale = Math.min(1.5, devicePixelRatio || 1); this.slow = 0; this.frames = 0;
    try { this.star = new Star(canvas, { scale: this.scale }); canvas.addEventListener('webglcontextlost', () => this.still()); } catch { this.still(); }
  }
  still() { this.star = null; this.canvas.style.visibility = 'hidden'; this.picture.src = 'img/star.webp'; this.picture.style.visibility = 'visible'; }
  draw(now, passed, { w, h, x, y, r, lit = 1, wash = 0, orbit = [0, 1, 1, 0], driftX = 0, driftY = 0 }) {
    if (!this.star) { this.picture.style.transform = `translate(${x - r * 750 / 430}px, ${y - r * 750 / 430}px) scale(${r / 430})`; this.picture.style.opacity = lit; return; }
    // a slow graphics chip gets a coarser picture instead of a stutter
    if (passed > 0 && ++this.frames > 12) { this.slow += passed > 24 ? 1 : passed < 18 ? -.5 : 0; this.slow = Math.max(0, this.slow); if (this.slow > 22 && this.scale > .5) { this.scale = Math.max(.5, this.scale * .78); this.slow = 0; this.frames = 0; } }
    const s = this.star; s.scale = this.scale; s.resize(w, h); Object.assign(s, { x, y, r, lit, wash, orbit, driftX, driftY }); s.draw(now / 1000);
  }
}
