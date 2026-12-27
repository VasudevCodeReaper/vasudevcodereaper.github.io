// The opening: a star, a planet on its orbit, and a name that turns dark where it crosses the star.
// Scrolling flies the camera into the star, and the first words about me are written on its surface.
{
  const { $, calm, clamp, smooth } = site, TURN = Math.PI / 180;
  const hero = $('top'), stage = $('stage'), name = $('name'), flip = $('flip'), planet = $('planet'), say = $('say'), intro = $('intro'), fig = $('lightFig'), curve = $('light');
  const sun = new Sun($('star'), $('sun'));
  const A = 1.95, B = .47, TILT = -11 * TURN, SIZE = .118, YEAR = 17; // the orbit in star radii, the planet's radius, seconds per lap
  let W, H, R, X, Y, far, wide;

  const lay = () => {
    W = stage.clientWidth; H = calm ? $('star').clientHeight : stage.clientHeight; wide = W >= 900;
    const left = name.offsetLeft, top = name.offsetTop, w = name.offsetWidth, h = name.offsetHeight;
    R = wide ? Math.min(H * .355, W * .265) : Math.min(W * .49, H * .285);
    X = wide ? Math.min(left + w * .665 + R, W - R * .62) : W * .655;
    Y = Math.max(wide ? top + h * .5 - R * .24 : top + h * .5 - R * .68, R * (wide ? 1.1 : 1.04));
    far = Math.hypot(Math.max(X, W - X), Math.max(Y, H - Y));
  };

  // ---- two faces of the planet: lit from behind, and lit from the side
  const [ring, side] = planet.children;
  const paint = (cv, light) => {
    const N = cv.width, g = cv.getContext('2d'), im = g.createImageData(N, N), k = N / 2 * .86;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x = (i + .5 - N / 2) / k, y = (j + .5 - N / 2) / k, r = Math.hypot(x, y), o = (j * N + i) * 4;
      const edge = clamp((1 - r) * k / 1.4 + .5), z = Math.sqrt(Math.max(0, 1 - r * r));
      const day = light ? clamp((x * .93 + z * .16) * 1.35) : 0, rim = light ? Math.pow(clamp(r), 9) * clamp(x * 1.7 + .1) : Math.pow(clamp(r), 15);
      const bands = .86 + .14 * Math.sin(y * 13 + Math.sin(x * 4) * .7), haze = r > 1 ? Math.exp(-(r - 1) * 26) * (light ? clamp(x * 1.6 + .2) : .85) : 0;
      im.data[o] = 4 + 74 * day * bands + 150 * rim; im.data[o + 1] = 17 + 158 * day * bands + 216 * rim; im.data[o + 2] = 21 + 172 * day * bands + 222 * rim;
      im.data[o + 3] = 255 * Math.max(edge, haze * .8);
      if (r > 1 && edge < 1) { im.data[o] = 150; im.data[o + 1] = 238; im.data[o + 2] = 246; }
    }
    g.putImageData(im, 0, 0);
  };
  paint(ring, false); paint(side, true);

  // ---- the light curve: every reading ExoDetect used within two hours of a dip, laid on top of each other
  const T = window.TESS, half = T.result.duration_hours / 48, mid = T.result.epoch - T.t0, P = T.result.period_days, deep = T.result.depth_ppm;
  const dots = T.t.map((t, i) => { const d = t / 1e4 - mid; return [(d - Math.round(d / P) * P) / half, T.f[i]]; }).filter(d => Math.abs(d[0]) < 2.6 && Math.abs(d[1]) < 2900);
  const dip = q => -deep * (1 - smooth(.78, 1.12, Math.abs(q)));
  const plot = q => {
    if (!wide) return;
    const { g, w, h } = site.fit(curve), px = v => (v + 2.6) / 5.2 * w, py = v => h * .3 - v / 2900 * h * .62;
    g.fillStyle = 'rgba(178, 236, 238, .62)'; for (const [a, b] of dots) { g.beginPath(); g.arc(px(a), py(b), 1.5, 0, 7); g.fill(); }
    g.strokeStyle = 'rgba(255, 255, 255, .9)'; g.lineWidth = 1.8; g.beginPath(); for (let v = -2.6; v <= 2.6; v += .04) g.lineTo(px(v), py(dip(v))); g.stroke();
    if (q !== null) { const see = smooth(1.95, 1.6, Math.abs(q)); g.globalAlpha = see; g.fillStyle = '#ff7d60'; g.strokeStyle = '#04191c'; g.lineWidth = 3; g.beginPath(); g.arc(px(q), py(dip(q)), 6.5, 0, 7); g.stroke(); g.fill(); g.globalAlpha = 1; }
  };

  // ---- the words that light up on the star's surface
  const words = calm ? [] : say.textContent.trim().split(/\s+/).map(w => { const s = document.createElement('span'); s.textContent = w; return s; });
  if (words.length) { const row = document.createElement('span'); words.forEach(s => row.append(s, ' ')); say.replaceChildren(row); }

  const born = performance.now(); let mx = 0, my = 0, lx = 0, ly = 0;
  if (matchMedia('(hover: hover)').matches) addEventListener('pointermove', e => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; }, { passive: true });

  const frame = (now, passed) => {
    const box = hero.getBoundingClientRect(), run = (hero.offsetHeight - innerHeight * 2) || 1; // the last screen belongs to the sheet that slides over
    const p = calm ? 0 : clamp(-box.top / run), age = (now - born) / 1000;
    if (!calm && -box.top > hero.offsetHeight - 40) return;
    lx += (mx - lx) * .05; ly += (my - ly) * .05;

    // the star lights up, then grows until it fills the screen
    const wake = calm ? 1 : 1 - Math.pow(1 - clamp((age - .05) / 1.7), 4), zoom = Math.pow(smooth(0, .56, p), 1.7);
    const r = R * (.35 + .65 * wake) + (far * 1.12 - R) * zoom, x = X - lx * 26 * (1 - zoom), y = Y - ly * 20 * (1 - zoom) - (1 - wake) * 10;
    const wash = smooth(.34, .62, p) * .72;
    sun.draw(calm ? 12000 : now, passed, { w: W, h: H, x, y, r, lit: .12 + .88 * wake, wash, orbit: [A, B, Math.cos(TILT), Math.sin(TILT)], driftX: lx * 60 + p * 40, driftY: -ly * 46 });
    flip.style.setProperty('--x', x + 'px'); flip.style.setProperty('--y', y + 'px'); flip.style.setProperty('--r', r + 'px');

    // the planet: left to right in front of the star, then back round behind it
    const a = calm ? -62 * TURN : ((age - 3.1) / YEAR * 360 - 90) * TURN, ex = A * Math.cos(a), ey = B * Math.sin(a), front = ey < 0;
    const px = ex * Math.cos(TILT) - ey * Math.sin(TILT), py = ex * Math.sin(TILT) + ey * Math.cos(TILT), away = Math.hypot(px, py);
    const see = wake * (front ? 1 : smooth(1.05, 1.4, away)) * (1 - smooth(.30, .44, p));
    planet.style.visibility = see > .01 ? 'visible' : 'hidden'; planet.style.opacity = see;
    planet.style.transform = `translate(${x + px * r}px, ${y - py * r}px) rotate(${Math.atan2(py, -px)}rad) scale(${SIZE * r * (front ? 1.04 : .9) / (55 * .86)})`;
    side.style.opacity = front ? smooth(.72, 1.25, away) : 1;
    plot(front ? ex : null);

    if (calm) return;
    // the name leaves as the star swallows it, and the words arrive
    const gone = smooth(.30, .50, p), lift = `translateY(${-gone * H * .16}px)`; name.style.transform = flip.firstElementChild.style.transform = lift; name.style.opacity = flip.style.opacity = 1 - smooth(.34, .48, p);
    const out = 1 - smooth(.02, .15, p); intro.style.opacity = fig.style.opacity = out; intro.style.visibility = fig.style.visibility = out < .01 ? 'hidden' : ''; if (p > 0) intro.style.animation = fig.style.animation = 'none';
    const n = (p - .46) / .44 * (words.length + 5); say.style.visibility = p > .43 ? 'visible' : 'hidden';
    words.forEach((w, i) => w.style.opacity = .13 + .87 * clamp((n - i) / 5));
    say.style.transform = `translateY(${(1 - smooth(.42, .62, p)) * 46}px)`;
  };

  lay(); new ResizeObserver(() => { lay(); if (calm) frame(0, 0); }).observe(stage);
  document.fonts?.ready.then(() => { lay(); if (calm) frame(0, 0); });
  if (calm) { frame(0, 0); sun.picture.addEventListener('load', () => frame(0, 0)); } else site.loop(hero, frame);
}
