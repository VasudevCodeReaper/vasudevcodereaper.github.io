// HELL++: a picture of the network learning XOR, and the real compiler behind a Run button.
{
  const { $, calm, clamp } = site, X = window.XOR, LAST = X.length - 1;
  const cv = $('learn'), slope = $('loss'), slider = $('epoch'), epochOut = $('epochOut'), lossOut = $('lossOut');

  // the network's answer at (a, b), from w1, b1, w2 and b2: tanh(x @ w1 + b1) @ w2 + b2
  const answer = (k, a, b) => {
    let y = k[17];
    for (let i = 0; i < 4; i++) y += k[13 + i] * Math.tanh(a * k[1 + i] + b * k[5 + i] + k[9 + i]);
    return y;
  };
  // the slider runs through the snapshots; in between, the weights are blended
  const at = u => { const x = u * LAST, i = Math.min(LAST - 1, Math.floor(x)), f = x - i; return X[i].map((v, j) => v + (X[i + 1][j] - v) * f); };

  const RAMP = [[0, 26, 6, 4], [.18, 78, 18, 10], [.42, 176, 48, 26], [.62, 255, 112, 74], [.82, 255, 178, 134], [1, 255, 240, 220]];
  const LUT = Array.from({ length: 256 }, (_, i) => { const v = i / 255, j = RAMP.findIndex(s => s[0] >= v) || 1, a = RAMP[j - 1], b = RAMP[j], f = (v - a[0]) / (b[0] - a[0]); return [1, 2, 3].map(n => a[n] + (b[n] - a[n]) * f); });
  const N = 72, small = document.createElement('canvas'); small.width = small.height = N; const sg = small.getContext('2d'), im = sg.createImageData(N, N), field = new Float32Array(N * N);
  const LO = -.32, SPAN = 1.64; // the square runs a little past the four examples

  // the loss on a log scale, from 1 down to a millionth
  const drawLoss = () => {
    const { g, w, h } = site.fit(slope), x = i => i / LAST * (w - 12) + 6, y = v => 8 + Math.log10(Math.max(v, 1e-6)) / -6 * (h - 16), i = u * LAST;
    const trace = to => { g.beginPath(); X.forEach((r, n) => { if (n <= to) g.lineTo(x(n), y(r[18])); }); };
    g.lineJoin = g.lineCap = 'round'; g.strokeStyle = 'rgba(255, 210, 190, .3)'; g.lineWidth = 2; trace(LAST); g.stroke();
    g.strokeStyle = '#ff8b6c'; g.lineWidth = 3; trace(i); g.lineTo(x(i), y(at(u)[18])); g.stroke();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(x(i), y(at(u)[18]), 5, 0, 7); g.fill();
  };

  let u = 1;
  const draw = () => {
    const { g, w } = site.fit(cv), k = at(u), S = v => (v - LO) / SPAN * w;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const v = field[j * N + i] = answer(k, LO + (i / (N - 1)) * SPAN, LO + (1 - j / (N - 1)) * SPAN), c = LUT[Math.round(clamp((v + .12) / 1.24) * 255)], o = (j * N + i) * 4;
      im.data[o] = c[0]; im.data[o + 1] = c[1]; im.data[o + 2] = c[2]; im.data[o + 3] = 255;
    }
    sg.putImageData(im, 0, 0);
    g.save(); g.beginPath(); g.roundRect(0, 0, w, w, 26); g.clip(); g.imageSmoothingQuality = 'high'; g.drawImage(small, .5, .5, N - 1, N - 1, 0, 0, w, w);

    // contour lines, like a map: marching squares over the grid
    const cell = w / (N - 1), lines = (level, colour, width) => {
      g.strokeStyle = colour; g.lineWidth = width; g.beginPath();
      for (let j = 0; j < N - 1; j++) for (let i = 0; i < N - 1; i++) {
        const o = j * N + i, a = field[o] - level, b = field[o + 1] - level, c = field[o + N + 1] - level, d = field[o + N] - level, cut = [];
        if (a * b < 0) cut.push([i + a / (a - b), j]); if (b * c < 0) cut.push([i + 1, j + b / (b - c)]); if (c * d < 0) cut.push([i + d / (d - c), j + 1]); if (d * a < 0) cut.push([i, j + a / (a - d)]);
        for (let n = 0; n + 1 < cut.length; n += 2) { g.moveTo(cut[n][0] * cell, cut[n][1] * cell); g.lineTo(cut[n + 1][0] * cell, cut[n + 1][1] * cell); }
      }
      g.stroke();
    };
    for (const l of [.1, .2, .3, .4, .6, .7, .8, .9]) lines(l, 'rgba(255, 236, 222, .22)', 1);
    lines(.5, '#fff', 2.4); g.restore();

    // the four examples it learns from
    g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const [a, b, want] of [[0, 0, 0], [0, 1, 1], [1, 0, 1], [1, 1, 0]]) {
      const x = S(a), y = w - S(b), says = answer(k, a, b);
      g.fillStyle = want ? '#fff' : '#1b0604'; g.strokeStyle = want ? '#1b0604' : '#fff'; g.lineWidth = 2.5; g.beginPath(); g.arc(x, y, Math.max(17, w * .046), 0, 7); g.fill(); g.stroke();
      g.fillStyle = want ? '#1b0604' : '#fff'; g.font = `600 ${Math.max(15, w * .04)}px "Host Grotesk", sans-serif`; g.fillText(want, x, y + 1);
      g.font = `500 ${Math.max(13, w * .031)}px "JetBrains Mono", monospace`; g.fillStyle = clamp(says) > .56 ? '#2a0b05' : '#ffe9dc'; g.fillText(says.toFixed(2).replace('-0.00', '0.00'), x, y + Math.max(32, w * .087));
    }
    drawLoss();
    const e = Math.round(k[0]); epochOut.textContent = e; lossOut.textContent = k[18].toFixed(k[18] < .01 ? 6 : 4);
    site.fill(slider); slider.setAttribute('aria-valuetext', `Epoch ${e}, loss ${lossOut.textContent}`);
  };
  const set = v => { u = clamp(v); slider.value = Math.round(u * 1000); draw(); };
  let raf = 0;
  const play = ms => { cancelAnimationFrame(raf); const t0 = performance.now(); const step = now => { const f = clamp((now - t0) / ms); set(f); if (f < 1) raf = requestAnimationFrame(step); }; raf = requestAnimationFrame(step); };
  slider.addEventListener('input', () => { cancelAnimationFrame(raf); u = slider.value / 1000; draw(); });
  new ResizeObserver(draw).observe(cv); document.fonts?.ready.then(draw);
  if (!calm) site.firstSight(cv, () => play(5200), .5);

  // ---- the code
  const pre = $('code'), term = $('term'), run = $('runIt'), broken = $('breakIt'), GOOD = pre.textContent;
  const BAD = '# This one cannot work: 3 columns against 5 rows.\ntensor x: f32[2, 3]\ntensor w: f32[5, 1]\n\nlet y = x @ w'; // examples/bad_matmul.hell, with my comment on top
  const TOKENS = /(#.*)|\b(tensor|parameter|let|train|print|epochs|lr)\b|\b(tanh|sum|mse|zeros|xavier)\b|\b(f32)\b|(-?\b\d+(?:\.\d+)?)|([@+=])/g, KIND = ['m', 'k', 'f', 't', 'n', 'o'];
  let source = GOOD;
  const paint = bad => {
    pre.replaceChildren(...source.split('\n').flatMap((line, n) => {
      const out = []; let from = 0; const text = s => s && out.push(document.createTextNode(s)), mark = (s, k) => { const i = document.createElement('i'); i.className = k; i.textContent = s; out.push(i); };
      for (const m of line.matchAll(TOKENS)) { text(line.slice(from, m.index)); mark(m[0], bad && bad[0] === n + 1 && bad[1] === m.index + 1 ? 'e' : KIND[m.slice(1).findIndex(Boolean)]); from = m.index + m[0].length; }
      text(line.slice(from) + '\n'); return out;
    }));
  };
  const say = (text, kind = '') => { const p = document.createElement('p'); p.className = kind; p.textContent = text; term.append(p); term.scrollTop = term.scrollHeight; };

  let worker, busy = false, id = 0;
  const go = () => {
    if (busy) return; busy = true;
    const file = source === GOOD ? 'xor_mlp.hell' : 'bad_matmul.hell', me = ++id; term.replaceChildren(); say(`hellc run ${file}`, 'c'); paint();
    const end = lines => { clearTimeout(late); if (me !== id) return; busy = false; for (const [k, s] of lines) say(s, k); const m = /line (\d+), column (\d+)/.exec(lines.map(l => l[1]).join(' ')); if (m) paint([+m[1], +m[2]]); if (file === 'xor_mlp.hell' && !calm && !m) play(3200); };
    const fail = () => { worker = null; end([['x', 'The compiler could not start in this browser.']]); };
    const late = setTimeout(() => { worker?.terminate(); worker = null; end([['x', 'That took too long, so I stopped it.']]); }, 9000);
    try { worker ||= new Worker('js/compiler.js'); worker.onmessage = ({ data }) => data.id === me && end(data.out); worker.onerror = e => { e.preventDefault?.(); fail(); }; worker.postMessage({ id: me, file, source }); } catch { fail(); }
  };
  run.addEventListener('click', go);
  broken.addEventListener('click', () => {
    const on = source === GOOD; source = on ? BAD : GOOD; broken.setAttribute('aria-pressed', on); broken.textContent = on ? 'Back to XOR' : 'Break a shape';
    $('fileName').textContent = on ? 'bad_matmul.hell' : 'xor_mlp.hell'; pre.scrollTop = 0; paint(); id++; busy = false; go();
  });
  paint(); term.scrollTop = term.scrollHeight;
}
