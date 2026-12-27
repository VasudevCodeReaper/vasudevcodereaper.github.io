// SonicBoom: the message as the tones it sends, drawn as a real spectrogram and played out loud.
// The packet follows fsk_crc.py and the listening follows receiver_v1.py.
{
  const { $, calm, clamp } = site, LOW = 1500, HIGH = 3000, REP = 3, BIT = .05, PRE = '1010101010101010';
  const cv = $('sono'), form = $('sendForm'), box = $('msg'), button = $('send'), words = $('sonoText');
  const crc32 = b => { let c = ~0; for (const x of b) { c ^= x; for (let k = 0; k < 8; k++) c = c >>> 1 ^ (c & 1 ? 0xEDB88320 : 0); } return ~c >>> 0; };
  const bits = b => [...b].map(x => x.toString(2).padStart(8, '0')).join('');

  // ---- the packet: a preamble, the length, then three copies of the message and its checksum
  let text, sent, marks, picture;
  const pack = msg => {
    text = new TextEncoder().encode(msg); const sum = crc32(text), head = bits([text.length >> 8, text.length & 255]), body = bits([...text, sum >>> 24, sum >>> 16 & 255, sum >>> 8 & 255, sum & 255]);
    sent = PRE + head.replace(/./g, b => b.repeat(REP)) + body.repeat(REP); marks = [[0, 16, 'sync'], [16, 48, 'length']];
    for (let c = 0; c < REP; c++) { const from = 64 + c * body.length; [...text].forEach((x, i) => marks.push([from + i * 8, 8, x > 32 && x < 127 ? String.fromCharCode(x) : '·', c])); marks.push([from + text.length * 8, 32, 'check', c]); }
    picture = look();
  };

  // ---- a real spectrogram: the signal at 8 kHz, plus a little hiss, through a 256-point Fourier transform every 10 ms
  const N = 256, RATE = 8000, HOP = 80, SYM = 400, B0 = 20, B1 = 124, hann = Float32Array.from({ length: N }, (_, i) => .5 - .5 * Math.cos(2 * Math.PI * i / N));
  const back = Uint8Array.from({ length: N }, (_, i) => { let r = 0; for (let k = 0; k < 8; k++) r |= (i >> k & 1) << 7 - k; return r; });
  const cosT = Float32Array.from({ length: N / 2 }, (_, i) => Math.cos(2 * Math.PI * i / N)), sinT = Float32Array.from({ length: N / 2 }, (_, i) => -Math.sin(2 * Math.PI * i / N));
  const re = new Float32Array(N), im = new Float32Array(N);
  const fft = () => { for (let len = 2; len <= N; len *= 2) for (let i = 0, jump = N / len; i < N; i += len) for (let k = 0; k < len / 2; k++) { const a = i + k, b = a + len / 2, c = cosT[k * jump], s = sinT[k * jump], x = re[b] * c - im[b] * s, y = re[b] * s + im[b] * c; re[b] = re[a] - x; im[b] = im[a] - y; re[a] += x; im[a] += y; } };
  let wave;
  const look = () => {
    let seed = 7; const rnd = () => { seed = seed * 16807 % 2147483647; return seed / 2147483647; };
    wave = new Float32Array(sent.length * SYM); for (let k = 0; k < sent.length; k++) { const w = 2 * Math.PI * (sent[k] === '1' ? HIGH : LOW) / RATE; for (let i = 0; i < SYM; i++) wave[k * SYM + i] = Math.sin(w * i) + (rnd() + rnd() + rnd() - 1.5) * .22; }
    const cols = wave.length / HOP, rows = B1 - B0, c = document.createElement('canvas'); c.width = cols; c.height = rows; const g = c.getContext('2d'), px = g.createImageData(cols, rows);
    for (let x = 0; x < cols; x++) {
      const from = x * HOP + HOP / 2 - N / 2; for (let i = 0; i < N; i++) { const j = back[i]; re[j] = (wave[from + i] || 0) * hann[i]; im[j] = 0; } fft();
      for (let b = B0; b < B1; b++) { const db = 10 * Math.log10(re[b] * re[b] + im[b] * im[b] + 1e-9), v = clamp((db + 4) / 41), o = ((rows - 1 - (b - B0)) * cols + x) * 4, hot = clamp((v - .72) / .28); px.data[o] = 150 + 105 * v; px.data[o + 1] = 165 + 90 * v - 18 * hot; px.data[o + 2] = 255 - 42 * hot; px.data[o + 3] = 255 * Math.pow(v, 1.7); }
    }
    g.putImageData(px, 0, 0); return c;
  };

  // ---- the receiver: compare each 50 ms with both tones, take the majority of the three copies, check the CRC
  const heard = () => {
    const power = (k, f) => { let a = 0, b = 0; for (let i = 0; i < SYM; i++) { const w = 2 * Math.PI * f * i / RATE; a += wave[k * SYM + i] * Math.cos(w); b += wave[k * SYM + i] * Math.sin(w); } return a * a + b * b; };
    const got = [...sent].map((_, k) => power(k, HIGH) > power(k, LOW) ? 1 : 0), len = (sent.length - 64) / REP, bytes = [];
    for (let i = 0; i < len; i++) { const vote = got[64 + i] + got[64 + len + i] + got[64 + 2 * len + i] > 1 ? 1 : 0; bytes[i >> 3] = (bytes[i >> 3] || 0) << 1 | vote; }
    const body = bytes.slice(0, -4), sum = bytes.slice(-4).reduce((a, b) => (a * 256 + b) >>> 0, 0); return { msg: new TextDecoder().decode(Uint8Array.from(body)), ok: crc32(body) === sum };
  };

  // ---- drawing: the packet slides past a line that marks now
  let pos = 0, playing = 0, ctx, src, t0;
  const draw = () => {
    const { g, w, h } = site.fit(cv), left = w < 560 ? 58 : 74, step = clamp(w / 34, 15, 27), now = left + (w - left) * .32, top = 64, foot = h - 38, X = k => now + (k - pos) * step, Y = f => foot - (f / 31.25 - B0) / (B1 - B0) * (foot - top);
    g.save(); g.beginPath(); g.rect(left, 0, w - left, h); g.clip();
    g.strokeStyle = 'rgba(255, 255, 255, .16)'; g.lineWidth = 1; for (const f of [LOW, HIGH]) { g.beginPath(); g.moveTo(left, Y(f)); g.lineTo(w, Y(f)); g.stroke(); }
    g.imageSmoothingQuality = 'high'; g.drawImage(picture, X(0), top, sent.length * step, foot - top);
    g.textAlign = 'center'; g.textBaseline = 'alphabetic'; const a = Math.max(0, Math.floor(pos - (now - left) / step) - 1), b = Math.min(sent.length, Math.ceil(pos + (w - now) / step) + 1);
    g.font = `500 ${step < 19 ? 13 : 15}px "JetBrains Mono", monospace`; for (let k = a; k < b; k++) { g.fillStyle = `rgba(255, 255, 255, ${k <= pos ? .95 : .55})`; g.fillText(sent[k], X(k + .5), h - 12); }
    for (const [from, n, name] of marks) { const x = X(from), e = X(from + n); if (e < left || x > w) continue; const on = pos >= from && pos < from + n, letter = name.length === 1;
      g.strokeStyle = on ? '#fff' : 'rgba(255, 255, 255, .34)'; g.lineWidth = on ? 3 : 1.5; g.beginPath(); g.moveTo(x + 3, 50); g.lineTo(e - 3, 50); g.stroke();
      g.fillStyle = on ? '#fff' : 'rgba(255, 255, 255, .66)'; g.font = letter ? '500 34px "Host Grotesk", sans-serif' : '500 16px "Host Grotesk", sans-serif'; const cx = clamp((Math.max(x, left) + Math.min(e, w)) / 2, x + 20, e - 20); g.fillText(name, cx, 38); }
    g.fillStyle = '#ff9d86'; g.fillRect(now - 1.25, 46, 2.5, h - 46); g.beginPath(); g.arc(now, 46, 6, 0, 7); g.fill(); g.restore();
    g.fillStyle = '#d3d8ff'; g.font = '400 14px "Host Grotesk", sans-serif'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText('3000 Hz', 0, Y(HIGH)); g.fillText('1500 Hz', 0, Y(LOW));
  };

  const idle = () => { words.textContent = `${text.length} ${text.length === 1 ? 'letter becomes' : 'letters become'} ${sent.length} tones and take${text.length === 1 ? 's' : ''} ${Math.round(sent.length * BIT)} seconds.`; };
  const stop = done => { if (!playing) return; playing = 0; try { src.stop(); } catch {} button.textContent = 'Play it'; button.setAttribute('aria-pressed', 'false'); if (done) { const r = heard(); words.textContent = `Rebuilt from the tones: ${r.msg}. The CRC-32 check ${r.ok ? 'passed' : 'failed'}.`; } else idle(); };
  let said = '';
  const stage = () => { const m = marks.find(([from, n]) => pos >= from && pos < from + n); if (!m) return; const s = m[3] === undefined ? (m[2] === 'sync' ? 'A preamble, so the receiver can find the start.' : 'The length of the message.') : `${['First', 'Second', 'Third'][m[3]]} copy${m[2] === 'check' ? ', now the checksum' : ''}.`; if (s !== said) words.textContent = said = s; };
  const tick = (now, passed) => { if (playing) { pos = Math.max(0, (ctx.currentTime - t0) / BIT); stage(); if (pos >= sent.length) stop(true); } else if (!calm) { pos += passed / 1000 * 5; if (pos > sent.length + 8) pos = -6; } draw(); };

  form.addEventListener('submit', async e => {
    e.preventDefault(); if (playing) return stop(false);
    if (!box.value.trim()) { box.value = 'HELLO'; pack(box.value); }
    try {
      ctx ||= new (window.AudioContext || window.webkitAudioContext)(); await ctx.resume();
      const rate = ctx.sampleRate, n = Math.round(rate * BIT), buf = ctx.createBuffer(1, n * sent.length, rate), d = buf.getChannelData(0);
      for (let k = 0; k < sent.length; k++) { const w = 2 * Math.PI * (sent[k] === '1' ? HIGH : LOW) / rate; for (let i = 0; i < n; i++) d[k * n + i] = Math.sin(w * i); }
      src = ctx.createBufferSource(); const vol = ctx.createGain(); vol.gain.value = .13; src.buffer = buf; src.connect(vol).connect(ctx.destination); t0 = ctx.currentTime + .06; src.start(t0); playing = 1; pos = 0; said = ''; button.textContent = 'Stop'; button.setAttribute('aria-pressed', 'true');
    } catch { words.textContent = 'Your browser blocked the sound.'; }
  });
  box.addEventListener('input', () => { stop(false); pack(box.value || ' '); pos = 58; idle(); draw(); });
  pack(box.value); pos = 58; idle(); site.loop(cv, tick); new ResizeObserver(draw).observe(cv); document.fonts?.ready.then(draw);
}
