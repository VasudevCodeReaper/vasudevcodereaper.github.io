// The map of skills. Every star is a skill, every constellation is a project that uses it.
{
  const { $, calm, clamp } = site, { projects, families } = window.SKILLS, { LOGOS, GLYPHS } = window, HUB = 'https://github.com/VasudevCodeReaper/';
  const atlas = $('atlas'), chart = $('chart'), chips = $('chips'), about = $('about');
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; };

  // ---- the stars: one button each, the bigger the more projects use it
  const cv = el('canvas'); cv.setAttribute('aria-hidden', 'true'); chart.append(cv);
  const stars = [], signs = [];
  for (const [family, list] of Object.entries(families)) {
    const box = el('div', 'family'), sign = el('p', 'fam', family); box.setAttribute('role', 'group'); box.setAttribute('aria-label', family); sign.setAttribute('aria-hidden', 'true'); box.append(sign); chart.append(box); signs.push({ node: sign, family, sign: true });
    for (const [name, logo, uses] of list) {
      const node = el('button', 'star'), disc = el('i'), size = Math.round((33 + 18 * Math.sqrt(Object.keys(uses).length)) * (innerWidth < 700 ? .9 : 1)); node.type = 'button'; node.setAttribute('aria-pressed', 'false'); node.style.setProperty('--d', size + 'px');
      disc.innerHTML = LOGOS[logo] ? `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${LOGOS[logo]}"/></svg>` : `<svg class="g" viewBox="0 0 24 24" aria-hidden="true">${GLYPHS[logo]}</svg>`;
      node.append(disc, el('span', '', name)); box.append(node); stars.push({ node, name, family, uses, size, x: 0, y: 0, vx: 0, vy: 0, a: stars.length * 2.4 });
    }
  }

  // ---- places: every family has a home, and stars push each other apart until nothing overlaps
  let W = 0, H = 0, lines = {}, dust = [];
  const lay = () => {
    W = chart.clientWidth; H = chart.clientHeight; const tall = W < 640;
    const HOME = tall ? { 'Languages': [.5, .11], 'Compilers and systems': [.5, .32], 'Signals and space': [.5, .53], 'Machine learning': [.5, .705], 'Web and agents': [.5, .89] } : { 'Languages': [.5, .49], 'Compilers and systems': [.17, .25], 'Web and agents': [.83, .26], 'Signals and space': [.18, .77], 'Machine learning': [.82, .79] };
    const all = [];
    for (const s of signs) {
      const [fx, fy] = HOME[s.family], mine = stars.filter(o => o.family === s.family).sort((a, b) => b.size - a.size); s.mine = mine; s.px = fx * W; s.w = s.node.offsetWidth + 26; s.h = s.node.offsetHeight + 12; s.cx = s.px; s.cy = fy * H - 90; all.push(s);
      mine.forEach((o, i) => { const r = 50 * Math.sqrt(i), a = i * 2.4 + fx * 7; o.w = o.node.offsetWidth + 20; o.h = o.node.offsetHeight + 16; o.px = fx * W; o.py = fy * H; o.cx = o.px + r * Math.cos(a) * (tall ? 1.6 : 1.2); o.cy = o.py + r * Math.sin(a) * (tall ? .6 : 1); all.push(o); });
    }
    for (let k = 0, clash = true; k < 1600 && (clash || k < 650); k++) { // first drawn home, then only pushed apart
      const pull = k < 650 ? .014 : 0; clash = false;
      for (const b of all) { if (b.sign) b.py = Math.min(...b.mine.map(o => o.cy - o.h / 2)) - b.h / 2; b.cx += (b.px - b.cx) * pull * (tall ? .5 : 1); b.cy += (b.py - b.cy) * (b.sign ? pull && .2 : pull * (tall ? 1.4 : 1)); }
      for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) { const a = all[i], b = all[j], dx = b.cx - a.cx, dy = b.cy - a.cy, ox = (a.w + b.w) / 2 - Math.abs(dx), oy = (a.h + b.h) / 2 - Math.abs(dy); if (ox <= 0 || oy <= 0) continue; if (Math.min(ox, oy) > .5) clash = true; if (k < 650 && k % 6 === 0 ? ox > oy : ox * (tall ? 1.8 : 1) < oy) { const m = ox / 2 * (dx < 0 ? -1 : 1); a.cx -= m; b.cx += m; } else { const m = oy / 2 * (dy < 0 ? -1 : 1); a.cy -= m; b.cy += m; } }
      for (const b of all) { b.cx = clamp(b.cx, b.w / 2 + 6, W - b.w / 2 - 6); b.cy = clamp(b.cy, b.h / 2 + 8, H - b.h / 2 - 8); }
    }
    for (const s of signs) s.node.style.transform = `translate(${s.cx}px, ${s.cy}px) translate(-50%, -50%)`;
    for (const s of stars) { s.hx = s.cx; s.hy = s.cy - s.h / 2 + 8 + Math.max(44, s.size) / 2; }

    // each project's stars, joined by the shortest set of lines
    lines = {};
    for (const p of Object.keys(projects)) {
      const mine = stars.filter(s => s.uses[p]).sort((a, b) => a.hx - b.hx), done = mine.splice(0, 1), out = [];
      while (mine.length) { let best = null; for (const a of done) for (const b of mine) { const d = Math.hypot(a.hx - b.hx, a.hy - b.hy); if (!best || d < best.d) best = { a, b, d }; } out.push(best); done.push(best.b); mine.splice(mine.indexOf(best.b), 1); }
      lines[p] = out;
    }
    let seed = 3; const rnd = () => { seed = seed * 16807 % 2147483647; return seed / 2147483647; }; dust = Array.from({ length: Math.round(W * H / 5200) }, () => [rnd() * W, rnd() * H, .4 + rnd() * 1.1, rnd() * 7]);
  };

  // ---- picking
  let picked = null, since = 0, touring = !calm, hovering = false;
  const link = (href, name, file) => { const a = el('a'); a.href = href; a.append(el('span', '', name), el('small', '', file)); const li = el('li'); li.append(a); return li; };
  const choose = (kind, key) => {
    picked = { kind, key }; since = performance.now(); chart.classList.add('picked'); about.replaceChildren(); const list = el('ul');
    const star = kind === 'skill' && stars.find(s => s.name === key), used = star ? Object.keys(star.uses) : [key];
    for (const s of stars) { const on = star ? s === star : !!s.uses[key]; s.node.classList.toggle('on', on); s.node.classList.toggle('kin', !!star && !on && used.some(p => s.uses[p])); s.node.setAttribute('aria-pressed', !!star && on); s.node.style.setProperty('--lit', star ? '#eafffd' : projects[key][2]); }
    for (const c of chips.children) { const mine = used.includes(c.dataset.p); c.setAttribute('aria-pressed', !star && mine); c.classList.toggle('near', !!star && mine); }
    if (star) {
      about.append(el('h3', '', star.name), el('p', '', used.length > 1 ? `Used in ${used.length} projects. The code is one click away.` : `Used in ${projects[used[0]][0]}. The code is one click away.`));
      for (const p of used) list.append(link(`${HUB}${projects[p][1]}/blob/HEAD/${star.uses[p]}`, projects[p][0], star.uses[p]));
    } else {
      const [name, repo, , what, live] = projects[key]; about.append(el('h3', '', name), el('p', '', what)); for (const s of stars) if (s.uses[key]) list.append(link(`${HUB}${repo}/blob/HEAD/${s.uses[key]}`, s.name, s.uses[key]));
      const go = el('p', 'go p-links'); for (const [t, h] of [['All the code', HUB + repo], ['Live site', live]]) if (h) { const a = el('a', '', t); a.href = h; go.append(a); } about.append(list, go); list.scrollLeft = 0; return;
    }
    about.append(list);
  };
  for (const [key, [name, , colour]] of Object.entries(projects)) {
    const c = el('button', 'chip', name); c.type = 'button'; c.dataset.p = key; c.style.setProperty('--c', colour); c.setAttribute('aria-pressed', 'false'); c.addEventListener('click', () => choose('project', key)); chips.append(c);
  }

  // rows that scroll sideways: bring the item that has the keyboard fully into view
  atlas.addEventListener('focusin', e => {
    const row = e.target.closest('.chips, .about ul'); if (!row || row.scrollWidth <= row.clientWidth) return; const r = e.target.getBoundingClientRect(), b = row.getBoundingClientRect();
    if (r.left < b.left + 14) row.scrollLeft += r.left - b.left - 14; else if (r.right > b.right - 30) row.scrollLeft += Math.min(r.right - b.right + 30, r.left - b.left - 14);
  });

  // ---- a tour of the projects, until somebody takes over
  const stop = () => { if (touring) { touring = false; about.setAttribute('aria-live', 'polite'); } };
  for (const e of ['pointerdown', 'focusin', 'keydown']) atlas.addEventListener(e, stop);
  atlas.addEventListener('pointerenter', e => { hovering = e.pointerType === 'mouse'; }); atlas.addEventListener('pointerleave', () => { hovering = false; });
  const order = Object.keys(projects); let turn = 0, wait = 1500;
  const tour = passed => { if (!touring || hovering) return; wait -= passed; if (wait > 0) return; wait = 4200; const key = order[turn++ % order.length]; choose('project', key); const c = chips.querySelector(`[data-p="${key}"]`); if (chips.scrollWidth > chips.clientWidth + 4) chips.scrollTo({ left: c.offsetLeft - (chips.clientWidth - c.offsetWidth) / 2, behavior: 'smooth' }); };

  // ---- stars can be pulled with the mouse; they spring home
  let held = null, moved = false, mx = -999, my = -999;
  for (const s of stars) {
    s.node.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' || calm || e.button) return; const r = chart.getBoundingClientRect(); held = { s, dx: s.x - (e.clientX - r.left), dy: s.y - (e.clientY - r.top) }; moved = false; });
    s.node.addEventListener('click', () => { if (moved) { moved = false; return; } choose('skill', s.name); });
  }
  addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const r = chart.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top; if (held && !moved && Math.hypot(mx + held.dx - held.s.x, my + held.dy - held.s.y) > 6) { moved = true; chart.classList.add('pulling'); } });
  for (const e of ['pointerup', 'pointercancel', 'blur']) addEventListener(e, () => { held = null; chart.classList.remove('pulling'); });

  // ---- drawing
  const draw = now => {
    const { g, w, h } = site.fit(cv), cx = w / 2, cy = h * (w < 700 ? .5 : .49), far = Math.hypot(w, h) / 2;
    g.lineWidth = 1; g.strokeStyle = 'rgba(170, 232, 234, .085)'; g.beginPath(); for (let r = 120; r < far; r += 120) { g.moveTo(cx + r, cy); g.arc(cx, cy, r, 0, 6.2832); } for (let a = 0; a < 12; a++) { const c = Math.cos(a * Math.PI / 6 + .13), s = Math.sin(a * Math.PI / 6 + .13); g.moveTo(cx + c * 120, cy + s * 120); g.lineTo(cx + c * far, cy + s * far); } g.stroke();
    for (const [x, y, r, a] of dust) { g.fillStyle = `rgba(200, 244, 244, ${.2 + (calm ? .12 : .2 * Math.sin(now / 1400 + a) ** 2)})`; g.beginPath(); g.arc(x, y, r, 0, 6.3); g.fill(); }
    const star = picked?.kind === 'skill' && stars.find(s => s.name === picked.key), live = picked ? star ? Object.keys(star.uses) : [picked.key] : [], age = calm ? 9 : (now - since) / 1000;
    g.lineCap = 'round'; g.lineWidth = 1; g.strokeStyle = `rgba(172, 230, 232, ${picked ? .1 : .24})`; g.beginPath(); for (const p in lines) for (const { a, b } of lines[p]) { g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); } g.stroke();
    live.forEach((p, n) => {
      const mine = lines[p], colour = projects[p][2]; g.strokeStyle = g.fillStyle = colour; g.lineWidth = star ? 2 : 3; g.globalAlpha = star ? .85 : 1; g.beginPath();
      mine.forEach(({ a, b }, i) => { const u = clamp(age * 5.5 - i * .55); if (!u) return; const off = star ? (n - (live.length - 1) / 2) * 3 : 0, len = Math.hypot(b.x - a.x, b.y - a.y) || 1, ox = -(b.y - a.y) / len * off, oy = (b.x - a.x) / len * off; g.moveTo(a.x + ox, a.y + oy); g.lineTo(a.x + (b.x - a.x) * u + ox, a.y + (b.y - a.y) * u + oy); }); g.stroke();
      if (!calm && age > 1) mine.forEach(({ a, b }, i) => { const u = ((now / 2600 + i * .37) % 1); g.globalAlpha = Math.sin(u * Math.PI); g.beginPath(); g.arc(a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u, star ? 3.4 : 4.4, 0, 6.3); g.fill(); });
      g.globalAlpha = 1;
    });
    if (picked) for (const s of stars) if (s.node.classList.contains('on')) { const r = Math.max(44, s.size) / 2, c = star ? '#8fe9ee' : projects[picked.key][2], u = clamp((age - .1) / .9); g.strokeStyle = c; if (u < 1 && u > 0) { g.globalAlpha = 1 - u; g.lineWidth = 2; g.beginPath(); g.arc(s.x, s.y, r + 34 * (1 - (1 - u) ** 3), 0, 6.3); g.stroke(); } g.globalAlpha = .3; g.lineWidth = 7; g.beginPath(); g.arc(s.x, s.y, r + 4, 0, 6.3); g.stroke(); g.globalAlpha = 1; }
  };
  const put = s => { s.node.style.transform = `translate(${s.x}px, ${s.y}px) translate(-50%, ${-Math.max(44, s.size) / 2}px)`; };

  let out = -1;
  const tick = (now, passed) => {
    if (out < 0) { out = now; for (const s of stars) { s.x = W / 2 + Math.cos(s.a) * 14; s.y = H * (W < 700 ? .3 : .49) + Math.sin(s.a) * 14; } chart.classList.add('out'); }
    const dt = passed / 1000;
    stars.forEach((s, i) => {
      let tx = s.hx + Math.sin(now / 2300 + s.a) * 3.5, ty = s.hy + Math.cos(now / 2700 + s.a * 1.7) * 3.5, k = 60, c = 9;
      if (now - out < 60 + i * 24) { tx = s.x; ty = s.y; } else if (held?.s === s && moved) { tx = mx + held.dx; ty = my + held.dy; k = 260; c = 26; }
      else { const dx = mx - s.hx, dy = my - s.hy, d = Math.hypot(dx, dy); if (d < 170 && !held) { const lean = (1 - d / 170) * .13; tx += dx * lean; ty += dy * lean; } }
      s.vx += ((tx - s.x) * k - s.vx * c) * dt; s.vy += ((ty - s.y) * k - s.vy * c) * dt; s.x += s.vx * dt; s.y += s.vy * dt; put(s);
    });
    draw(now); tour(passed);
  };
  const size = () => { if (chart.clientWidth === W && chart.clientHeight === H) return; lay(); if (calm || out > 0) for (const s of stars) { if (calm) { s.x = s.hx; s.y = s.hy; } put(s); } if (calm) draw(0); };
  lay(); new ResizeObserver(size).observe(chart); document.fonts?.ready.then(() => { W = 0; size(); });
  if (calm) { chart.classList.add('out'); choose('project', 'hell'); W = 0; size(); chart.addEventListener('click', () => draw(0)); chips.addEventListener('click', () => draw(0)); }
  else { choose('project', 'hell'); chart.classList.remove('picked'); picked = null; for (const s of stars) s.node.classList.remove('on'); site.firstSight(chart, () => site.loop(chart, tick), Math.min(.3, innerHeight * .17 / H)); }
}
