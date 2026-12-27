// The star at the top of the page, drawn live. Modelled on the artwork in ExoDetect.
// new Star(canvas) gives an object whose x, y and r (in CSS pixels) place the star; draw(seconds) paints it.
class Star {
  static VERTEX = 'attribute vec2 p; void main() { gl_Position = vec4(p, 0., 1.); }';
  static FRAGMENT = `
    precision highp float;
    uniform vec2 size, star, drift;
    uniform vec4 orbit;
    uniform float radius, t, lit, px, wash;
    uniform sampler2D grain;
    const mat3 TURN = mat3(0., .8, .6, -.8, .36, -.48, -.6, -.48, .64);

    // smooth noise in three dimensions, read from one small texture
    float noise(vec3 x) {
      vec3 i = floor(x), f = fract(x);
      f = f * f * (3. - 2. * f);
      vec2 rg = texture2D(grain, (i.xy + vec2(37., 17.) * i.z + f.xy + .5) / 256.).yx;
      return mix(rg.x, rg.y, f.z);
    }
    float clouds(vec3 p) {
      float sum = 0., size = .5;
      for (int i = 0; i < 5; i++) { sum += size * noise(p); p = TURN * p * 2.03; size *= .5; }
      return sum;
    }
    float veins(vec3 p) {
      float sum = 0., size = .5, carry = 1.;
      for (int i = 0; i < 5; i++) {
        float n = 1. - abs(2. * noise(p) - 1.);
        n *= n; sum += size * n * carry; carry = clamp(n * 1.7, 0., 1.);
        p = TURN * p * 2.11; size *= .52;
      }
      return sum;
    }
    float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }

    // one layer of distant stars
    vec3 field(vec2 at, float cell, float keep, float bright) {
      vec2 id = floor(at / cell), in_ = fract(at / cell) - .5;
      float h = hash(id);
      if (h > keep) return vec3(0.);
      vec2 off = (vec2(hash(id + 7.3), hash(id + 19.1)) - .5) * .7;
      float d = length(in_ - off) * cell, big = hash(id + 3.7);
      float twinkle = .75 + .25 * sin(t * (.6 + big * 1.8) + h * 90.);
      vec3 tint = mix(vec3(.62, .93, 1.), vec3(1., .72, .5), step(.86, hash(id + 41.)));
      return tint * bright * twinkle * (.35 + big * big) * exp(-d * d / (.35 + 1.3 * big * big * big));
    }

    void main() {
      vec2 at = gl_FragCoord.xy / px, q = (at - star) / radius;
      float r = length(q);
      vec3 c;

      // space: a dark petrol sky with a faint drifting cloud
      vec2 s = at + drift, u = s / 900.;
      float lane = u.y * .75 + u.x * .62;
      float cloud = clouds(vec3(u * 2.1, 3. + t * .004)), wisps = veins(vec3(u * 2.6 + 4., 1.));
      float band = exp(-pow((lane - 1.02 + (cloud - .5) * .55) * 3.2, 2.));
      c = vec3(.006, .021, .026) + vec3(.010, .072, .078) * band * (.35 + 1.5 * cloud * wisps * 2.);
      c += vec3(.006, .040, .046) * cloud * cloud * 1.2;
      c += field(s, 46., .30, .8) + field(s * 1.02 + 31., 88., .5, 1.25) + field(s * 1.05 + 97., 23., .18, .32);

      float out_ = max(r - 1., 0.), on = 1. - smoothstep(1. - 1.6 / radius, 1. + 1.2 / radius, r);

      // the corona: a soft halo, broken up by streamers and thin loops
      vec2 dir = q / max(r, .001);
      float rays = clouds(vec3(dir * 2.6, r * .7 - t * .035));
      float hair = veins(vec3(dir * 5.2, r * 2.3 - t * .05));
      float loops = veins(vec3(q * 3.4, t * .03));
      float halo = .055 / (out_ + .05) * smoothstep(2.6, .0, out_);
      float reach = exp(-out_ * (6.6 - 5.6 * rays));
      vec3 corona = vec3(.10, .52, .60) * halo * .62;
      corona += vec3(.16, .72, .80) * reach * (.16 + 1.15 * rays * rays);
      corona += vec3(.42, .95, 1.) * exp(-out_ * 9.) * hair * 1.15;
      corona += vec3(.30, .85, .92) * exp(-out_ * 7.) * pow(loops, 2.4) * 2.4;
      corona += vec3(.80, 1., 1.) * exp(-out_ * 46.) * 1.15;
      c += corona * (1. - on) * lit;

      // the planet's path, a thin line that passes behind the star and in front of it
      vec2 e = vec2(q.x * orbit.z + q.y * orbit.w, q.y * orbit.z - q.x * orbit.w), ab = orbit.xy;
      float f = length(e / ab), off = abs(f - 1.) * f / max(length(e / (ab * ab)), .001) * radius;
      float path = (1. - smoothstep(.35, 1.35, off)) * step(.01, ab.x) * (1. - wash);
      if (e.y > 0.) c += vec3(.20, .62, .68) * path * .5 * (1. - on);

      // the surface: slow plasma, wrapped round a ball
      if (on > 0.) {
        float z = sqrt(max(1. - r * r, 0.));
        float a = t * .022, k = .30;
        vec3 p = vec3(q, z);
        p = vec3(p.x, p.y * cos(k) - p.z * sin(k), p.y * sin(k) + p.z * cos(k));
        p = TURN * vec3(p.x * cos(a) + p.z * sin(a), p.y, p.z * cos(a) - p.x * sin(a)) + vec3(8.8, 33.2, 12.1);
        vec3 warp = vec3(noise(p * 2.1 + t * .05), noise(p * 2.1 + 7.1 - t * .04), noise(p * 2.1 + 13.7)) - .5;
        float slow = clouds(p * 2.3 + warp * .9);
        float web = veins(p * 7.5 + warp * 1.5 + t * .022);
        float fine = veins(p * 19. + warp * 2.2 - t * .045);
        float speck = noise(p * 58. + warp * 5.);
        float hot = smoothstep(.565, .72, clouds(p * 2.6 + 31.4 + warp * .6));
        vec3 body = mix(vec3(.012, .20, .26), vec3(.13, .74, .86), smoothstep(.30, .68, slow));
        body = mix(body, vec3(.62, 1.55, 1.70), smoothstep(.16, .74, web));
        body += vec3(.42, .92, 1.) * fine * fine * 1.15;
        body *= .74 + .52 * speck;
        body += vec3(1.7, 2.1, 2.2) * hot * (.10 + 2.1 * web * web + .9 * fine * fine);
        float limb = 1. - z;
        body += vec3(.30, .95, 1.08) * pow(limb, 1.6) * 1.05 + vec3(2.2) * pow(limb, 6.) * 1.2;
        body = mix(body, vec3(.62, 1.62, 1.74) * (.82 + .3 * slow), wash);
        c = mix(c, body * lit, on);
      }
      if (e.y <= 0.) c = mix(c, c * .55 + vec3(.20, .62, .68) * .5, path * .8);

      c = 1. - exp(-c * 1.45);
      c = pow(c, vec3(.96));
      gl_FragColor = vec4(c + (hash(gl_FragCoord.xy + fract(t) * 61.) - .5) / 200., 1.);
    }`;

  constructor(canvas, { scale = 1 } = {}) {
    const gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('no WebGL here');
    Object.assign(this, { canvas, gl, x: 0, y: 0, r: 100, lit: 1, wash: 0, orbit: [0, 1, 1, 0], driftX: 0, driftY: 0, scale, w: 0, h: 0 });
    const part = (type, source) => { const s = gl.createShader(type); gl.shaderSource(s, source); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
    const program = gl.createProgram();
    gl.attachShader(program, part(gl.VERTEX_SHADER, Star.VERTEX));
    gl.attachShader(program, part(gl.FRAGMENT_SHADER, Star.FRAGMENT));
    gl.linkProgram(program); gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.bindAttribLocation(program, 0, 'p'); gl.vertexAttribPointer(gl.getAttribLocation(program, 'p'), 2, gl.FLOAT, false, 0, 0);
    this.at = Object.fromEntries(['size', 'star', 'drift', 'radius', 't', 'lit', 'px', 'wash', 'orbit'].map(n => [n, gl.getUniformLocation(program, n)]));

    // the same grain every time, so the star always looks like itself
    let seed = 20261224;
    const random = () => { seed = (seed + 0x6D2B79F5) | 0; let v = Math.imul(seed ^ (seed >>> 15), 1 | seed); v = (v + Math.imul(v ^ (v >>> 7), 61 | v)) ^ v; return ((v ^ (v >>> 14)) >>> 0) / 4294967296; };
    const N = 256, first = Uint8Array.from({ length: N * N }, () => random() * 256), data = new Uint8Array(N * N * 4);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = (y * N + x) * 4; data[i] = first[y * N + x]; data[i + 1] = first[((y + 17) % N) * N + (x + 37) % N]; data[i + 3] = 255; }
    // (red holds the layer above, green the layer itself: noise() reads them swapped)
    for (let i = 0; i < data.length; i += 4) { const a = data[i]; data[i] = data[i + 1]; data[i + 1] = a; }
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, N, N, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.REPEAT]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  }

  resize(w, h) {
    if (w === this.w && h === this.h && this.used === this.scale) return;
    this.w = w; this.h = h; this.used = this.scale;
    this.canvas.width = Math.max(1, Math.round(w * this.scale)); this.canvas.height = Math.max(1, Math.round(h * this.scale));
    this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
  }

  draw(t) {
    const { gl, at } = this;
    gl.uniform2f(at.size, this.w, this.h); gl.uniform2f(at.star, this.x, this.h - this.y); gl.uniform2f(at.drift, this.driftX, this.driftY);
    gl.uniform1f(at.radius, this.r); gl.uniform1f(at.t, t); gl.uniform1f(at.lit, this.lit); gl.uniform1f(at.px, this.scale); gl.uniform1f(at.wash, this.wash); gl.uniform4f(at.orbit, ...this.orbit);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}
window.Star = Star;
