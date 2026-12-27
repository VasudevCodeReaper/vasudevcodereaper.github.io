// Satellite_Sim: made-up orbits around a dotted Earth, flown with the project's own equations
// (gravity plus the J2 bulge, stepped with RK4, constants from physics_engine/physics.py).
{
  const { $, calm, clamp } = site, MU = 398600.4418, J2 = 1.08263e-3, RE = 6378.137, COUNT = 160, NEAR = 150, FAST = 240; // km, and seconds of flight per second
  const cv = $('globe'), tally = $('passes'), D2R = Math.PI / 180;

  // the points of the globe that are on land
  const raw = atob(window.LAND.bits), G = Math.PI * (3 - Math.sqrt(5)), land = [];
  for (let i = 0; i < LAND.n; i++) if (raw.charCodeAt(i >> 3) >> (i & 7) & 1) { const z = 1 - 2 * (i + .5) / LAND.n, r = Math.sqrt(1 - z * z); land.push(r * Math.cos(i * G), r * Math.sin(i * G), z); }

  let seed = 11; const rnd = () => { seed = seed * 16807 % 2147483647; return seed / 2147483647; };
  const S = new Float64Array(COUNT * 6);
  for (let n = 0; n < COUNT; n++) {
    const r = RE + 620 + 1100 * rnd(), v = Math.sqrt(MU / r), i = (25 + 80 * rnd()) * D2R, o = 2 * Math.PI * rnd(), u = 2 * Math.PI * rnd(), cu = Math.cos(u), su = Math.sin(u), ci = Math.cos(i), si = Math.sin(i), co = Math.cos(o), so = Math.sin(o);
    S.set([r * (co * cu - so * su * ci), r * (so * cu + co * su * ci), r * su * si, v * (-co * su - so * cu * ci), v * (-so * su + co * cu * ci), v * cu * si], n * 6);
  }
  const k = [0, 1, 2, 3].map(() => new Float64Array(6)), s = new Float64Array(6), q = new Float64Array(6);
  const pull = (a, d) => { const [x, y, z] = a, r2 = x * x + y * y + z * z, r = Math.sqrt(r2), m = -MU / (r2 * r), c = 1.5 * J2 * MU * RE * RE / (r2 * r2 * r), w = 5 * z * z / r2; d[0] = a[3]; d[1] = a[4]; d[2] = a[5]; d[3] = m * x + c * x * (w - 1); d[4] = m * y + c * y * (w - 1); d[5] = m * z + c * z * (w - 3); };
  const fly = dt => { for (let n = 0; n < COUNT * 6; n += 6) { for (let j = 0; j < 6; j++) s[j] = S[n + j]; pull(s, k[0]); for (let e = 1; e < 4; e++) { const h = e === 3 ? dt : dt / 2; for (let j = 0; j < 6; j++) q[j] = s[j] + k[e - 1][j] * h; pull(q, k[e]); } for (let j = 0; j < 6; j++) S[n + j] = s[j] + dt / 6 * (k[0][j] + 2 * k[1][j] + 2 * k[2][j] + k[3][j]); } };

  // ---- close passes: remember each one for a moment, with the shortest distance reached
  const flashes = new Map(); let passes = 0;
  const watch = now => {
    for (let a = 0; a < COUNT; a++) for (let b = a + 1; b < COUNT; b++) {
      const x = S[a * 6] - S[b * 6]; if (x > NEAR || x < -NEAR) continue; const y = S[a * 6 + 1] - S[b * 6 + 1], z = S[a * 6 + 2] - S[b * 6 + 2], d = Math.sqrt(x * x + y * y + z * z);
      if (d < NEAR) { const id = a * COUNT + b, old = flashes.get(id); if (old) old.d = Math.min(old.d, d); else { flashes.set(id, { a, b, d, t: now }); passes++; } }
    }
    for (const [id, x] of flashes) if (now - x.t > 1700) flashes.delete(id);
    const n = passes.toLocaleString('en'); if (tally.textContent !== n) { tally.textContent = n; tally.nextElementSibling.textContent = passes === 1 ? 'pass within 150 km' : 'passes within 150 km'; }
  };

  let spin = 200 * D2R, tilt = .36, drag = null, push = .05;
  const draw = now => {
    const { g, w, h } = site.fit(cv), c = w / 2, d = h / 2, K = Math.min(w, h) * .372 / RE, R = RE * K, cs = Math.cos(spin), sn = Math.sin(spin), ct = Math.cos(tilt), st = Math.sin(tilt);
    const view = (x, y, z) => { const a = x * cs - y * sn, b = x * sn + y * cs; return [a, z * ct - b * st, b * ct + z * st]; }; // right, up, towards you
    const glow = g.createRadialGradient(c, d, R * .96, c, d, R * 1.3); glow.addColorStop(0, 'rgba(255, 196, 150, .34)'); glow.addColorStop(.22, 'rgba(255, 170, 130, .1)'); glow.addColorStop(1, 'rgba(255, 170, 130, 0)'); g.fillStyle = glow; g.beginPath(); g.arc(c, d, R * 1.3, 0, 7); g.fill();
    const ball = g.createRadialGradient(c - R * .45, d - R * .5, 0, c, d, R); ball.addColorStop(0, '#3a322b'); ball.addColorStop(.55, '#1d1b1c'); ball.addColorStop(1, '#0c0d10');

    const craft = []; for (let n = 0; n < COUNT; n++) { const i = n * 6, p = view(S[i], S[i + 1], S[i + 2]), e = view(S[i] - S[i + 3] * 105, S[i + 1] - S[i + 4] * 105, S[i + 2] - S[i + 5] * 105); craft.push({ x: c + p[0] * K, y: d - p[1] * K, z: p[2], ex: c + e[0] * K, ey: d - e[1] * K, hid: p[2] < 0 && Math.hypot(p[0], p[1]) < RE }); }
    const swarm = back => { g.lineWidth = 1.4; g.strokeStyle = back ? 'rgba(243, 226, 191, .16)' : 'rgba(243, 226, 191, .42)'; g.beginPath(); for (const o of craft) if (o.z < 0 === back && !o.hid) { g.moveTo(o.ex, o.ey); g.lineTo(o.x, o.y); } g.stroke(); g.fillStyle = back ? 'rgba(243, 226, 191, .45)' : '#fff8ea'; for (const o of craft) if (o.z < 0 === back && !o.hid) { g.beginPath(); g.arc(o.x, o.y, back ? 1.7 : 2.5, 0, 7); g.fill(); } };
    swarm(true); g.fillStyle = ball; g.beginPath(); g.arc(c, d, R, 0, 7); g.fill();
    const size = clamp(R / 165, 1.1, 2.6); for (const [lo, hi, a] of [[.02, .3, .3], [.3, .6, .62], [.6, 1.1, .95]]) { g.fillStyle = `rgba(243, 222, 184, ${a})`; g.beginPath(); for (let i = 0; i < land.length; i += 3) { const x = land[i], y = land[i + 1], b = x * sn + y * cs, z = b * ct + land[i + 2] * st; if (z < lo || z >= hi) continue; const px = c + (x * cs - y * sn) * R, py = d - (land[i + 2] * ct - b * st) * R, r = size * (.55 + .45 * z); g.moveTo(px + r, py); g.arc(px, py, r, 0, 6.3); } g.fill(); }
    swarm(false);

    g.font = '600 14px "Host Grotesk", sans-serif'; g.textBaseline = 'middle'; let shown = 0;
    for (const x of flashes.values()) { const a = craft[x.a], b = craft[x.b]; if (a.hid || b.hid || a.z < -RE * .3) continue; const age = (now - x.t) / 1700, fade = 1 - age, mx = x.mx ??= (a.x + b.x) / 2, my = x.my ??= (a.y + b.y) / 2; g.globalAlpha = fade; g.strokeStyle = '#ff8b6c'; g.lineWidth = 2; g.beginPath(); g.arc(mx, my, 5 + 26 * (1 - (1 - age) ** 3), 0, 7); g.stroke(); g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke(); if (shown++ < 4) { const s = `${Math.round(x.d)} km`; g.lineWidth = 4; g.strokeStyle = '#16171b'; g.strokeText(s, mx + 16, my - 15); g.fillStyle = '#ffb39d'; g.fillText(s, mx + 16, my - 15); } }
    g.globalAlpha = 1;
  };
  const tick = (now, passed) => { if (!drag) { spin += push * passed / 1000; push += (.05 - push) * .03; } const dt = passed / 1000 * FAST, n = Math.max(1, Math.ceil(dt / 5)); for (let i = 0; i < n; i++) { fly(dt / n); watch(now); } draw(now); };
  cv.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, t: performance.now() }; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => { if (!drag) return; const dx = (e.clientX - drag.x) * .006, dy = (e.clientY - drag.y) * .004, now = performance.now(); spin += dx; tilt = clamp(tilt + dy, -1.2, 1.2); push = clamp(dx / Math.max(.008, (now - drag.t) / 1000), -3, 3); drag = { x: e.clientX, y: e.clientY, t: now }; if (calm) draw(now); });
  for (const e of ['pointerup', 'pointercancel']) cv.addEventListener(e, () => { drag = null; });
  if (calm) { for (let i = 0; i < 40; i++) { fly(5); watch(0); } new ResizeObserver(() => draw(300)).observe(cv); } else site.loop(cv, tick);
}
