// LeetCode: my contest rating as a line that draws itself, with every contest on hover and in a table.
// Every number here comes from data/leetcode.js; the text in index.html is what shows without scripts.
{
  const { $, calm, clamp } = site, { contests, solved, title, top, read } = window.LEETCODE, NS = 'http://www.w3.org/2000/svg';
  const box = $('plot'), big = $('rating'), day = d => Date.parse(d) / 864e5, nice = d => new Date(d + 'T00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }), num = n => n.toLocaleString('en');
  const make = (tag, set) => { const n = document.createElementNS(NS, tag); for (const k in set) n.setAttribute(k, set[k]); return n; };
  const nth = n => num(n) + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th'), when = (d, o) => new Date(d).toLocaleDateString('en-GB', { timeZone: 'UTC', ...o });
  const start = contests[0], end = contests[contests.length - 1], best = contests.reduce((a, b) => b[3] < a[3] ? b : a), rates = contests.map(c => c[2]), base = Math.floor(Math.min(...rates) / 100) * 100;
  const first = day(start[0]) - 11, last = day(end[0]) + 9, LOW = base - 60, HIGH = Math.max(...rates) + 55;

  // ---- the words around the line
  const other = solved.all - solved.cpp; $('leetLine').textContent = `${title}, in the top ${top}% of rated players. I have solved ${num(solved.all)} problems, ${other > 1 ? `${num(solved.cpp)} of them` : other ? 'all but one' : 'all'} in C++.`;
  $('leetPlace').textContent = `My rating after each of ${contests.length} contests since ${when(start[0], { month: 'long', year: 'numeric' })}. Best place so far: ${nth(best[3])}, in ${best[1]}.`; $('leetAll').textContent = `All ${contests.length} contests as a table`; $('leetRead').textContent = `LeetCode numbers read on ${when(read, { day: 'numeric', month: 'long', year: 'numeric' })}.`;
  ['hard', 'medium', 'easy'].forEach((level, i) => { const p = $('split').children[i]; p.firstElementChild.textContent = num(solved[level]); p.style.setProperty('--n', solved[level]); });

  // a label every three months, every six once the line gets long
  const months = []; for (let d = new Date(start[0]), by = last - first > 640 ? 6 : 3, m = 1; m < 200; m += by) { const t = Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + m, 1); if (t / 864e5 > last - 9) break; months.push(t); }

  const svg = make('svg', { role: 'img', 'aria-label': `Line chart of my contest rating, from ${start[2]} in ${when(start[0], { month: 'long', year: 'numeric' })} to ${end[2]} in ${when(end[0], { month: 'long', year: 'numeric' })}` }), tip = document.createElement('div'); tip.className = 'tip'; box.append(svg, tip);
  let pts = [], W, H, dot, hair, ring, clip, shown = calm ? 1 : 0;
  const draw = () => {
    W = box.clientWidth; H = box.clientHeight; svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.replaceChildren();
    const L = 46, R = 10, B = 30, X = d => L + (d - first) / (last - first) * (W - L - R), Y = v => 10 + (HIGH - v) / (HIGH - LOW) * (H - B - 10);
    pts = contests.map(c => [X(day(c[0])), Y(c[2]), c]);
    for (let v = base; v < HIGH; v += 200) { svg.append(make('line', { x1: L, x2: W - R, y1: Y(v), y2: Y(v), stroke: 'rgba(190, 240, 240, .16)' })); const t = make('text', { x: 0, y: Y(v) + 5 }); t.textContent = num(v); svg.append(t); }
    const few = W < 520 ? Math.max(1, Math.ceil((months.length - 1) / 2)) : 1; months.forEach((m, i) => { if (i % few) return; const x = X(m / 864e5), t = make('text', { x, y: H - 6, 'text-anchor': i ? x > W - 38 ? 'end' : 'middle' : 'start' }); t.textContent = when(m, { month: 'short', ...(i && i + few < months.length ? {} : { year: 'numeric' }) }); svg.append(t); });
    const path = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(''), id = 'grow'; const defs = make('defs', {}), fade = make('linearGradient', { id: 'fade', x1: 0, y1: 0, x2: 0, y2: 1 });
    fade.append(make('stop', { offset: 0, 'stop-color': '#8fe9ee', 'stop-opacity': .34 }), make('stop', { offset: 1, 'stop-color': '#8fe9ee', 'stop-opacity': 0 })); const cp = make('clipPath', { id }); clip = make('rect', { x: 0, y: -20, width: 0, height: H + 40 }); cp.append(clip); defs.append(fade, cp); svg.append(defs);
    const g = make('g', { 'clip-path': `url(#${id})` }); g.append(make('path', { d: `${path}L${pts[pts.length - 1][0]} ${H - B}L${pts[0][0]} ${H - B}Z`, fill: 'url(#fade)' }), make('path', { d: path, fill: 'none', stroke: '#8fe9ee', 'stroke-width': 3, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }));
    const peak = pts.find(p => p[2] === best); if (W > 560) { g.append(make('circle', { cx: peak[0], cy: peak[1], r: 5, fill: '#0b2f33', stroke: '#fff', 'stroke-width': 2.5 })); const t = make('text', { x: peak[0] - 14, y: peak[1] - 14, 'text-anchor': 'end', class: 'mark' }); t.textContent = `${nth(best[3])} place, my best`; g.append(t); } svg.append(g);
    hair = make('line', { y1: 6, y2: H - B, stroke: 'rgba(255, 255, 255, .5)', visibility: 'hidden' }); ring = make('circle', { r: 6.5, fill: '#fff', stroke: '#0a2b2f', 'stroke-width': 3, visibility: 'hidden' }); dot = make('circle', { r: 7, fill: '#fff', stroke: '#0a2b2f', 'stroke-width': 3 }); svg.append(hair, dot, ring); at(shown);
  };
  // u runs from the first contest to the last
  const at = u => { shown = u; const x = pts[0][0] + (pts[pts.length - 1][0] - pts[0][0]) * u; let i = 0; while (i < pts.length - 2 && pts[i + 1][0] < x) i++; const [a, b] = [pts[i], pts[i + 1]], f = clamp((x - a[0]) / (b[0] - a[0] || 1)); clip.setAttribute('width', u >= 1 ? W + 20 : x); dot.setAttribute('cx', x); dot.setAttribute('cy', a[1] + (b[1] - a[1]) * f); big.textContent = num(Math.round(a[2][2] + (b[2][2] - a[2][2]) * f)); };

  const show = e => {
    if (shown < 1) return; const x = e.clientX - box.getBoundingClientRect().left, p = pts.reduce((a, b) => Math.abs(b[0] - x) < Math.abs(a[0] - x) ? b : a), [d, name, rating, place, done, set] = p[2];
    hair.setAttribute('x1', p[0]); hair.setAttribute('x2', p[0]); ring.setAttribute('cx', p[0]); ring.setAttribute('cy', p[1]); hair.setAttribute('visibility', 'visible'); ring.setAttribute('visibility', 'visible');
    const b = document.createElement('b'); b.textContent = num(rating); tip.replaceChildren(b, document.createElement('br'), name, document.createElement('br'), `${nice(d)}, ${nth(place)}, ${done} of ${set} solved`);
    const w = tip.offsetWidth, h = tip.offsetHeight; tip.style.transform = `translate(${clamp(p[0] - w / 2, 0, W - w)}px, ${p[1] > h + 26 ? p[1] - h - 18 : p[1] + 20}px)`; tip.style.opacity = 1;
  };
  const hide = () => { tip.style.opacity = 0; hair?.setAttribute('visibility', 'hidden'); ring?.setAttribute('visibility', 'hidden'); };
  box.addEventListener('pointermove', show); box.addEventListener('pointerdown', show); box.addEventListener('pointerleave', hide);

  $('tbl').tBodies[0].append(...[...contests].reverse().map(([d, name, rating, place, done, set]) => { const tr = document.createElement('tr'); for (const v of [nice(d), name, num(rating), num(place), `${done} of ${set}`]) { const td = document.createElement('td'); td.textContent = v; tr.append(td); } return tr; }));
  new ResizeObserver(() => { hide(); draw(); }).observe(box); draw();
  if (!calm) site.firstSight(box, () => { const t0 = performance.now(), step = now => { const u = clamp((now - t0) / 2600); at(u < .5 ? 4 * u ** 3 : 1 - (-2 * u + 2) ** 3 / 2); if (u < 1) requestAnimationFrame(step); }; requestAnimationFrame(step); }, .35);
}
