// ExoDetect: 26 days of real starlight, cut into strips and laid on top of each other.
{
  const { $, calm, clamp } = site, D = window.TESS, BEST = D.result.period_days, STEPS = 4000;
  const cv = $('fold'), dial = $('period'), out = $('periodOut'), words = $('foldText'), button = $('unfold');
  const t = D.t.map(x => x / 1e4), f = D.f, days = t[t.length - 1], mid = D.result.epoch - D.t0, half = D.result.duration_hours / 48, seen = new Set();
  const dip = t.map(x => { const n = Math.round((x - mid) / BEST), hit = Math.abs(x - mid - n * BEST) < half; if (hit) seen.add(n); return hit; });
  const count = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'][seen.size];
  const HIGH = 1700, LOW = -2700;
  let P = BEST, m = calm ? 1 : 0, over = null; // the period in days, and how far the strips have moved: 0 in a row, 1 on a pile

  const ease = u => u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
  const draw = () => {
    const { g, w, h } = site.fit(cv), foot = h - 30, Y = v => 8 + (HIGH - v) / (HIGH - LOW) * (foot - 12), start = mid - P / 2, first = Math.floor((0 - start) / P), last = Math.floor((days - start) / P), strips = last - first + 1;
    const move = n => ease(clamp((m * (1 + .07 * (strips - 1)) - .07 * (n - first)) / 1)); // one strip after another
    const X = (n, part, k) => { const a = (start + (n + part) * P) / days * w, b = part * w; return a + (b - a) * k; };
    const at = []; for (let n = first; n <= last; n++) at[n - first] = move(n);

    // the strips themselves, every other one a little lighter
    for (let n = first; n <= last; n++) { const k = at[n - first], a = X(n, 0, k), b = X(n, 1, k); g.fillStyle = `rgba(160, 235, 238, ${((n - first) % 2 ? .035 : .085) * (1 - k * .75)})`; g.beginPath(); g.roundRect(a + 1.5, 2, Math.max(0, b - a - 3), foot - 4, 12); g.fill(); }

    g.fillStyle = 'rgba(143, 233, 238, .46)'; const s = w < 500 ? 1.7 : 2.2;
    const place = i => { const u = (t[i] - start) / P, n = Math.floor(u); return X(n, u - n, at[n - first]); };
    for (let i = 0; i < t.length; i++) if (!dip[i] && f[i] < HIGH && f[i] > LOW) g.fillRect(place(i) - s / 2, Y(f[i]) - s / 2, s, s);
    g.fillStyle = '#ff8b6c'; for (let i = 0; i < t.length; i++) if (dip[i] && f[i] > LOW) { g.beginPath(); g.arc(place(i), Y(f[i]), w < 500 ? 2.6 : 3.6, 0, 7); g.fill(); }

    if (m > .96) { // the average of the pile
      const N = w < 700 ? 91 : 161, sum = new Float64Array(N), num = new Uint16Array(N), line = [];
      for (let i = 0; i < t.length; i++) { const u = (t[i] - start) / P, b = Math.min(N - 1, Math.floor((u - Math.floor(u)) * N)); sum[b] += f[i]; num[b]++; }
      for (let b = 0; b < N; b++) if (num[b]) line.push([(b + .5) / N, sum[b] / num[b]]);
      g.globalAlpha = clamp((m - .96) / .04); g.strokeStyle = '#fff'; g.lineWidth = 2.6; g.lineJoin = 'round'; g.beginPath(); line.forEach(([x, v]) => g.lineTo(x * w, Y(v))); g.stroke(); g.globalAlpha = 1;
      if (over !== null) {
        const [x, v] = line.reduce((a, b) => Math.abs(b[0] * w - over) < Math.abs(a[0] * w - over) ? b : a), text = `${Math.abs((x - .5) * P * 24).toFixed(1)} h ${x < .5 ? 'before' : 'after'}: ${v < 0 ? '−' : '+'}${Math.abs(v / 1e4).toFixed(3)}%`;
        g.font = '500 14px "Host Grotesk", sans-serif'; const tw = g.measureText(text).width + 24, bx = clamp(x * w - tw / 2, 0, w - tw);
        g.strokeStyle = 'rgba(255, 255, 255, .5)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x * w, 38); g.lineTo(x * w, foot); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x * w, Y(v), 5, 0, 7); g.fill(); g.beginPath(); g.roundRect(bx, 6, tw, 30, 15); g.fill(); g.fillStyle = '#04191c'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(text, bx + 12, 22);
      }
    }
    g.font = '400 14px "Host Grotesk", sans-serif'; g.textBaseline = 'alphabetic'; g.fillStyle = '#a7cac9'; g.textAlign = 'left'; g.fillText(m < .5 ? 'Day 0' : '0', 2, h - 8); g.textAlign = 'right'; g.fillText(m < .5 ? `Day ${Math.round(days)}` : `${P.toFixed(2)} days`, w - 2, h - 8);
  };

  const tell = () => {
    out.textContent = `${P.toFixed(2)} days`; site.fill(dial); dial.setAttribute('aria-valuetext', out.textContent);
    const r = P / BEST, near = v => Math.abs(r - v) < .003;
    words.textContent = m < .5 ? `${Math.round(days)} days of light from one star, in strips of ${P.toFixed(2)} days. The ${count} orange dips are easy to miss.`
      : near(1) ? `Fold ${Math.round(days)} days of light every ${BEST.toFixed(2)} days and ${count} faint dips land on top of each other. That is the planet.`
      : near(2) ? 'At twice the real period the dips split into two groups.' : near(.5) ? 'At half the real period every other strip has no dip, so the average looks half as deep.'
      : `At ${P.toFixed(2)} days the dips scatter and nothing lines up. Keep turning.`;
  };
  dial.max = STEPS; dial.value = Math.round(Math.log10(BEST) * STEPS);
  dial.addEventListener('input', () => { const p = 10 ** (dial.value / STEPS), stop = [BEST, BEST * 2, BEST / 2].find(s => Math.abs(p / s - 1) < .006); P = stop || p; tell(); draw(); });

  let raf = 0;
  const go = (to, ms = 2300) => {
    button.setAttribute('aria-pressed', to === 0); button.textContent = to ? 'Unfold' : 'Fold'; cancelAnimationFrame(raf);
    if (calm) { m = to; tell(); return draw(); }
    const from = m, t0 = performance.now(), step = now => { const u = clamp((now - t0) / ms); m = from + (to - from) * u; draw(); if (u < 1) raf = requestAnimationFrame(step); else tell(); }; raf = requestAnimationFrame(step);
  };
  button.addEventListener('click', () => go(m > .5 ? 0 : 1, 1800));
  cv.addEventListener('pointermove', e => { over = e.offsetX; if (m === 1) draw(); }); cv.addEventListener('pointerleave', () => { over = null; if (m === 1) draw(); });
  new ResizeObserver(draw).observe(cv); document.fonts?.ready.then(draw);
  if (calm) tell(); else { words.textContent = `${Math.round(days)} days of light from one star. The ${count} orange dips are easy to miss, until you fold it.`; site.fill(dial); site.firstSight(cv, () => setTimeout(() => go(1), 700), .55); }
}
