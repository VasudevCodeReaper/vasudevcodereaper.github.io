// Small living pictures for the project cards.
{
  const { $, calm, clamp } = site;

  // ---- the Godot platformer: its own level, art and timings, playing back one run
  {
    const cv = $('game'), L = window.LEVEL, RUN = window.RUN, P = RUN.path, T = 16, LAST = P.length / 3 - 1, REST = 50;
    const load = name => { const i = new Image(); i.src = `img/${name}.png`; return i; };
    const art = { tiles: load('tiles'), knight: load('knight'), coin: load('coin'), slime: load('slime_green'), platform: load('platforms') };
    let t = calm ? 96 : 0, cam = null;

    const paint = () => {
      const w = cv.clientWidth, h = cv.clientHeight, r = Math.min(2, devicePixelRatio || 1), z = Math.max(1, Math.round(h * r / 176));
      if (cv.width !== Math.round(w * r) || cv.height !== Math.round(h * r)) { cv.width = Math.round(w * r); cv.height = Math.round(h * r); }
      const g = cv.getContext('2d'), W = cv.width / z, H = cv.height / z, i = Math.min(LAST, Math.floor(t)), j = Math.min(LAST, i + 1), f = Math.min(1, t - i);
      const x = P[i * 3] + (P[j * 3] - P[i * 3]) * f, y = P[i * 3 + 1] + (P[j * 3 + 1] - P[i * 3 + 1]) * f, state = P[i * 3 + 2], clock = t / RUN.hz, beat = Math.floor(clock * 10);
      const aim = { x: clamp(x + 26, W / 2 - 110, 880 - W / 2), y: Math.min(y - 14, 133 - H / 2) };
      cam ||= { ...aim }; cam.x += (aim.x - cam.x) * (calm ? 1 : .07); cam.y += (aim.y - cam.y) * (calm ? 1 : .07);
      const cx = Math.round((cam.x - W / 2) * z) / z, cy = Math.round((cam.y - H / 2) * z) / z;
      g.setTransform(z, 0, 0, z, 0, 0); g.imageSmoothingEnabled = false;
      const sprite = (img, sx, sy, sw, sh, px, py, flip) => {
        if (!img.complete || !img.naturalWidth) return;
        const X = Math.round((px - cx) * z) / z, Y = Math.round((py - cy) * z) / z;
        if (flip) { g.save(); g.translate(X + sw, Y); g.scale(-1, 1); g.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh); g.restore(); } else g.drawImage(img, sx, sy, sw, sh, X, Y, sw, sh);
      };
      for (let ty = Math.floor(cy / T); ty <= (cy + H) / T; ty++) { let tile = 9; for (const [from, n] of L.sky) if (ty >= from) tile = n; for (let tx = Math.floor(cx / T); tx <= (cx + W) / T; tx++) sprite(art.tiles, 0, tile * T, T, T, tx * T, ty * T); }
      for (const [row, cells] of Object.entries(L.rows)) for (const [c, ax, ay] of cells) if (c * T > cx - T && c * T < cx + W) sprite(art.tiles, ax * T, ay * T, T, T, c * T, row * T);
      const u = clock / 1.5 % 2, k = u < 1 ? u : 2 - u; for (const { from, to } of L.platforms) sprite(art.platform, 16, 0, 33, 10, from[0] + (to[0] - from[0]) * k - 16.5, from[1] + (to[1] - from[1]) * k - 5);
      L.coins.forEach(([a, b], n) => { const got = RUN.coins.find(c => c[0] === n); if (!got || t < got[1]) sprite(art.coin, beat % 12 * T, 0, T, T, a - 8, b - 8); });
      const s = RUN.slime[i]; sprite(art.slime, beat % 4 * 24, 24, 24, 24, s - 12, L.slime[1] - 24, RUN.slime[j] < s);
      const run = beat % 16, [a, b] = !(state & 2) ? [2, 5] : state & 4 ? [run % 8, 2 + (run >> 3)] : [beat % 4, 0]; sprite(art.knight, a * 32, b * 32, 32, 32, x - 16, y - 28, state & 1);
    };
    if (calm) for (const i of Object.values(art)) i.addEventListener('load', paint);
    else site.loop(cv, (now, passed) => { t += passed / 1000 * RUN.hz; if (t > LAST + REST) t = 0; paint(); });
  }

  // ---- mygit: what it really prints, typed again and again
  const tty = $('gitTty'), LINES = [['c', 'mygit init'], ['', 'initialized empty MINIGIT repo.'], ['c', 'mygit add main.cpp'], ['', 'ADDED"main.cpp" TO STAGING.'], ['c', 'mygit commit "first commit"'], ['', 'Committed as 1.'], ['c', 'mygit log'], ['', 'Commit: 1'], ['', 'Message: first commit']];
  if (!calm) {
    let end = 500; const rows = [...tty.children], when = LINES.map(([kind, text]) => { const from = end; end += kind ? text.length * 52 + 380 : 150; return from; }); let clock = 0;
    site.loop(tty, (now, passed) => { clock = (clock + passed) % (end + 4200); LINES.forEach(([kind, text], i) => { const past = clock - when[i], n = past < 0 ? 0 : kind ? Math.min(text.length, Math.floor(past / 52)) : text.length, show = text.slice(0, n); if (rows[i].textContent !== show) rows[i].textContent = show; rows[i].style.opacity = past < 0 ? 0 : 1; rows[i].classList.toggle('typing', !!kind && past >= 0 && n < text.length); }); });
  }

  // ---- Nova: hold F8, say it, let go, hear the answer
  {
    const card = $('nova'), key = card.querySelector('kbd'), path = card.querySelector('path'), words = [...card.querySelectorAll('.ask span')], reply = card.querySelector('.reply');
    const at = clock => {
      const held = clock > 700 && clock < 3500, loud = site.smooth(900, 1100, clock) * (1 - site.smooth(3000, 3300, clock)), answer = site.smooth(4100, 4200, clock) * (1 - site.smooth(5300, 5600, clock));
      key.classList.toggle('down', held); words.forEach((w, i) => { w.style.opacity = clamp((clock - 1300 - i * 560) / 200) * (1 - clamp((clock - 7400) / 300)); }); reply.style.opacity = clamp((clock - 4100) / 260) * (1 - clamp((clock - 7400) / 300));
      let d = 'M0 34'; for (let x = 4; x <= 320; x += 4) { const u = x / 320, shape = Math.sin(u * Math.PI) ** 2, voice = Math.sin(x * .21 + clock * .019) * Math.sin(x * .047 - clock * .006) + .5 * Math.sin(x * .39 - clock * .027); d += `L${x} ${(34 + voice * shape * (22 * loud + 13 * answer + .8)).toFixed(1)}`; } path.setAttribute('d', d);
    };
    let clock = 0; if (calm) { at(2900); reply.style.opacity = 1; } else site.loop(card, (now, passed) => { clock = (clock + passed) % 8200; at(clock); });
  }

  // ---- CounterExample: 3,000 inputs, the 329 that went wrong, and the smallest one (numbers from its README)
  {
    const cv = $('tries'), found = $('found'), count = $('triesText'), ALL = 3000, WRONG = 329;
    let seed = 5; const rnd = () => { seed = seed * 16807 % 2147483647; return seed / 2147483647; };
    const bad = new Set(); while (bad.size < WRONG) bad.add(Math.floor(rnd() * ALL)); const one = [...bad].reduce((a, b) => Math.abs(a - ALL * .47) < Math.abs(b - ALL * .47) ? a : b);
    const at = clock => {
      const { g, w, h } = site.fit(cv), cols = Math.round(Math.sqrt(ALL * w / h)), rows = Math.ceil(ALL / cols), sx = w / cols, sy = h / rows, seen = clamp((clock - 300) / 2600) * ALL, k = site.smooth(3700, 4700, clock) * (1 - clamp((clock - 9000) / 400)), size = Math.max(1.1, sx * .2), X = i => (i % cols + .5) * sx, Y = i => (Math.floor(i / cols) + .5) * sy;
      const back = clamp((clock - 9000) / 400); g.fillStyle = `rgba(191, 233, 216, ${.42 * (1 - k)})`; g.beginPath(); for (let i = 0; i < seen; i++) if (!bad.has(i)) { g.moveTo(X(i) + size, Y(i)); g.arc(X(i), Y(i), size, 0, 6.3); } g.globalAlpha = 1 - back; g.fill();
      g.fillStyle = '#ff9d86'; g.beginPath(); for (const i of bad) if (i < seen && i !== one) { const x = X(i) + (w / 2 - X(i)) * k * k, y = Y(i) + (h * .36 - Y(i)) * k * k, r = size * 1.9 * (1 - k); if (r > .1) { g.moveTo(x + r, y); g.arc(x, y, r, 0, 6.3); } } g.fill();
      if (seen > one) { g.beginPath(); g.arc(X(one) + (w / 2 - X(one)) * k, Y(one) + (h * .36 - Y(one)) * k, size * 1.9 + 15 * k, 0, 6.3); g.fill(); } g.globalAlpha = 1;
      found.style.opacity = site.smooth(4500, 4900, clock) * (1 - back); const n = Math.floor(seen), text = clock < 3700 ? `${n.toLocaleString('en')} inputs tried` : '329 of 3,000 went wrong'; if (count.textContent !== text) count.textContent = text; count.style.opacity = 1 - back;
    };
    let clock = 0; if (calm) new ResizeObserver(() => at(6000)).observe(cv); else site.loop(cv, (now, passed) => { clock = (clock + passed) % 9600; at(clock); });
  }
}
