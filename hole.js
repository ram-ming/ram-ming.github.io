// The black hole in the first screen of every page, from DarkStar. It only decorates: without it the page is complete.
// Light bends as in the solution of Schwarzschild (rs = 1). While the camera stands still the path of a ray
// does not change, so it is worked out once, into a map, and each picture only turns the disk.
(() => {
// On the front page (data-look="front") it has the colours of all the apps and stands behind the name.
// On the page of a project it shines in the colour of that project, which is --main of the body.
const front = document.currentScript.dataset.look === 'front';
const own = (getComputedStyle(document.body).getPropertyValue('--main').trim().match(/^#([0-9a-f]{6})$/i) || [])[1];
const light = own && !front && own.toLowerCase() !== 'eef3fa' ? [0, 2, 4].map(i => (parseInt(own.slice(i, i + 2), 16) / 255) ** 1.7 * 1.3 + .03) : null;
const VERT = `#version 300 es
void main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }`;

const HEAD = `#version 300 es
precision highp float;
precision highp sampler2D;
const float R_IN = 2.35, R_OUT = 11.0, TAU = 6.28318530718;
`;

const DISK = `${HEAD}
uniform vec2 size; out vec4 o;
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p, float per){ vec2 i = floor(p), f = fract(p); f = f*f*f*(f*(f*6.0-15.0)+10.0);
  float a = hash(vec2(mod(i.x, per), i.y)), b = hash(vec2(mod(i.x+1.0, per), i.y));
  float c = hash(vec2(mod(i.x, per), i.y+1.0)), d = hash(vec2(mod(i.x+1.0, per), i.y+1.0));
  return mix(mix(a,b,f.x), mix(c,d,f.x), f.y); }
float fbm(vec2 uv, float per, float rows){ float s = 0.0, a = 0.5;
  for(int k=0;k<6;k++){ s += a * noise(vec2(uv.x*per, uv.y*rows + float(k)*17.3), per); per *= 2.0; rows *= 1.9; a *= 0.55; } return s; }
void main(){ vec2 uv = gl_FragCoord.xy / size;
  float warp = fbm(uv, 3.0, 4.0);
  float streak = fbm(uv + vec2(0.0, warp*0.05), 9.0, 44.0);
  float cloud = fbm(uv + vec2(0.0, warp*0.16), 6.0, 7.0);
  float ring = fbm(vec2(0.0, uv.y), 1.0, 90.0);
  o = vec4(streak, cloud, ring, 1.0); }`;


// The map: where the ray of each pixel meets the plane of the disk, up to three times, and the star it ends at.
const MAP = `${HEAD}
uniform vec2 size, center; uniform float radius, roll;
layout(location=0) out vec4 a; layout(location=1) out vec4 b;
float hash(vec3 p){ p = fract(p * vec3(.1031,.1030,.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x+p.y)*p.z); }
// The sky is cut into cells on a cube, with one star at most in each. Distances are in pixels of the
// screen, so that a star stays a dot however much its light is bent.
float stars(vec3 d, vec3 dx, vec3 dy){ vec3 m = abs(d), g = sign(d); vec2 uv, ux, uy; float face;
  if(m.x > m.y && m.x > m.z){ uv = d.yz/m.x; ux = (dx.yz - uv*g.x*dx.x)/m.x; uy = (dy.yz - uv*g.x*dy.x)/m.x; face = d.x > 0.0 ? 0.0 : 1.0; }
  else if(m.y > m.z){ uv = d.xz/m.y; ux = (dx.xz - uv*g.y*dx.y)/m.y; uy = (dy.xz - uv*g.y*dy.y)/m.y; face = d.y > 0.0 ? 2.0 : 3.0; }
  else { uv = d.xy/m.z; ux = (dx.xy - uv*g.z*dx.z)/m.z; uy = (dy.xy - uv*g.z*dy.z)/m.z; face = d.z > 0.0 ? 4.0 : 5.0; }
  float det = ux.x*uy.y - ux.y*uy.x, s = 0.0;
  if(abs(det) < 1e-12) return 0.0;
  for(int k=0;k<2;k++){ float n = k==0 ? 30.0 : 84.0; vec2 q = uv*n, c = floor(q); vec3 id = vec3(c + 211.0, face*3.0 + float(k)*31.0 + 5.0);
    if(hash(id) > (k==0 ? 0.88 : 0.84)){ vec2 e = (q - c - 0.2 - 0.6*vec2(hash(id+1.7), hash(id+3.1)))/n;
      float far = length(vec2(uy.y*e.x - uy.x*e.y, ux.x*e.y - ux.y*e.x)/det);
      s += k==0 ? smoothstep(1.7, 0.2, far) * (0.4 + 1.6*pow(hash(id+5.3), 4.0)) : smoothstep(1.2, 0.2, far) * (0.15 + 0.35*hash(id+9.1)); } }
  return s; }
void main(){
  const float D = 32.0; const float TILT = 0.125;
  vec2 s = (gl_FragCoord.xy - center) / radius;
  s = mat2(cos(roll), -sin(roll), sin(roll), cos(roll)) * s;
  float k = tan(asin(2.598 * sqrt(1.0 - 1.0/D) / D));
  vec3 pos = D * vec3(0.0, sin(TILT), cos(TILT));
  vec3 f = -normalize(pos), r = vec3(1.0, 0.0, 0.0), u = cross(r, f);
  vec3 v = normalize(f + (s.x*r + s.y*u) * k);
  vec3 hv = cross(pos, v); float h2 = dot(hv, hv);
  vec4 hit = vec4(0.0); vec2 third = vec2(0.0); int n = 0; bool fell = false;
  for(int i=0;i<760;i++){
    float d2 = dot(pos,pos), d = sqrt(d2);
    if(d < 1.02){ fell = true; break; }
    if(d > D + 1.0 && dot(pos, v) > 0.0) break;
    float dt = d * (d < 5.0 ? 0.022 : 0.06);
    vec3 acc = -1.5 * h2 * pos / (d2*d2*d);
    vec3 half_ = v + acc * dt * 0.5; vec3 next = pos + half_ * dt;
    float e2 = dot(next,next); v = half_ - 1.5 * h2 * next / (e2*e2*sqrt(e2)) * dt * 0.5;
    if(pos.y * next.y < 0.0){ vec3 p = mix(pos, next, pos.y / (pos.y - next.y)); float q = length(p.xz);
      if(q > R_IN && q < R_OUT){ if(n==0) hit.xy = p.xz; else if(n==1) hit.zw = p.xz; else if(n==2) third = p.xz; n++; if(n==3) break; } }
    pos = next; }
  vec3 dir = normalize(v), dx = dFdx(dir), dy = dFdy(dir);
  a = hit; b = vec4(third, float(n), fell || n==3 ? 0.0 : stars(dir, dx, dy)); }`;

const SCENE = `${HEAD}
uniform sampler2D ma, mb, disk; uniform vec2 size, center; uniform float time, radius, roll, sky, hue, own; uniform vec3 light; out vec4 o;
// The colours of the apps around the ring, pale, and slowly going round.
const vec3 HUE[6] = vec3[6](vec3(1.0,.353,.149), vec3(1.0,.769,0.0), vec3(.18,.902,.784), vec3(.22,.659,1.0), vec3(.773,.42,1.0), vec3(1.0,.251,.325));
vec3 tint(float turn){ float h = fract(turn + time/150.0) * 6.0; int i = int(h) % 6;
  vec3 c = mix(HUE[i], HUE[(i+1)%6], smoothstep(0.0, 1.0, fract(h))) * 1.25;
  return mix(vec3(1.0), mix(c, light, own), hue); }
vec4 layer(vec2 p, vec2 s){
  float r = length(p), x = (r - R_IN) / (R_OUT - R_IN), phi = atan(p.y, p.x) / TAU;
  // Derivatives without the seam of the angle, or a line would show in the disk.
  vec2 dx = vec2(dFdx(phi), dFdx(x)), dy = vec2(dFdy(phi), dFdy(x));
  dx.x -= round(dx.x); dy.x -= round(dy.x);
  // Close to the photon ring the images of the disk get thinner than a pixel: they fade out.
  float ls = length(s), near = smoothstep(0.97, 1.0, ls) * smoothstep(1.13, 1.06, ls);
  float whole = 1.0 - near * smoothstep(0.018, 0.06, abs(dot(vec2(dx.y, dy.y), s / max(ls, 0.01))));
  dx = clamp(dx, -0.05, 0.05); dy = clamp(dy, -0.05, 0.05);
  // The inside turns faster than the outside. Two layers take turns, so that it never winds up into a spiral.
  float w = pow(3.0 / r, 1.5) / 75.0, T = 44.0;
  vec3 t = vec3(0.0);
  for(int k=0;k<2;k++){ float ph = fract(time/T + float(k)*0.5); float m = 1.0 - abs(2.0*ph - 1.0);
    t += m * textureGrad(disk, vec2(phi + (ph - 0.5)*T*w + time/140.0 + float(k)*0.37, x), dx, dy).rgb; }
  float edge = smoothstep(0.0, 0.05, x) * smoothstep(1.0, 0.45, x);
  float body = pow(1.0 - x, 1.7);
  float tex = smoothstep(0.20, 0.84, t.r*0.75 + t.g*0.35) * (0.55 + 0.9*t.b) * mix(0.28, 1.5, smoothstep(0.30, 0.66, t.g));
  float glow = edge * body * (0.16 + 1.9*tex*tex) + edge * exp(-x*16.0) * 0.55;
  float beta = sqrt(0.5 / max(r - 1.0, 0.6));
  float g = sqrt(1.0 - beta*beta) / (1.0 + beta * p.x / r * 0.97);
  float light = glow * mix(1.0, g*g*g, 0.42) * sqrt(1.0 - 1.2/r) * 1.9;
  float alpha = clamp(edge * (0.25 + 0.75*smoothstep(0.1, 0.75, tex + body*0.5)), 0.0, 0.94);
  return vec4(light * tint(phi), alpha) * whole; }
void main(){ vec2 uv = gl_FragCoord.xy / size; vec4 a = texture(ma, uv), b = texture(mb, uv); int n = int(b.z + 0.5);
  vec2 s = (gl_FragCoord.xy - center) / radius;
  vec4 l1 = layer(n > 0 ? a.xy : vec2(R_OUT, 0.0), s), l2 = layer(n > 1 ? a.zw : vec2(R_OUT, 0.0), s);
  vec3 c = vec3(0.0); float keep = 1.0;
  if(n > 0){ c += l1.rgb; keep *= 1.0 - l1.a; }
  if(n > 1){ c += keep * l2.rgb; keep *= 1.0 - l2.a; }
  // The photon ring is thinner than a pixel: it is drawn as a line, or it would come out jagged.
  float far = (length(s) - 1.012) * radius;
  float side = dot(s, vec2(cos(roll), sin(roll)));
  c += keep * exp(-far*far / 1.9) * (0.5 - 0.24*side) * tint(atan(s.y, s.x) / TAU);
  c += keep * b.w * 0.95 * sky; // fainter behind text: a dot next to a letter looks like a full stop
  o = vec4(c, keep); }`;

const BLUR = `${HEAD}
uniform sampler2D src; uniform vec2 size, dir; uniform float cutoff; out vec4 o;
vec3 tap(vec2 uv){ return max(vec3(0.0), texture(src, uv).rgb - cutoff); }
void main(){ vec2 uv = gl_FragCoord.xy / size; vec3 s = tap(uv)*0.1964;
  s += (tap(uv + dir*1.411) + tap(uv - dir*1.411))*0.2969; s += (tap(uv + dir*3.294) + tap(uv - dir*3.294))*0.0945; s += (tap(uv + dir*5.176) + tap(uv - dir*5.176))*0.0104;
  o = vec4(s, 1.0); }`;

const FINAL = `${HEAD}
uniform sampler2D scene, bloomA, bloomB; uniform vec2 size, center; uniform float gain, time, radius, dark; out vec4 o;
float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
void main(){ vec2 uv = gl_FragCoord.xy / size;
  vec4 was = texture(scene, uv); vec3 c = was.rgb; float ls = length(gl_FragCoord.xy - center) / radius;
  if(ls > 0.99 && ls < 1.13){ vec2 e = 1.0 / size; vec3 s = vec3(0.0);
    for(int i=0;i<9;i++) s += min(texture(scene, uv + e*vec2(i%3-1, i/3-1)).rgb, 1.2);
    c = mix(c, s/9.0, smoothstep(0.99, 1.0, ls) * smoothstep(1.13, 1.08, ls) * 0.85); }
  c += texture(bloomA, uv).rgb*0.42 + texture(bloomB, uv).rgb*0.5;
  c = 1.0 - exp(-c * 0.92); c = pow(c, vec3(0.85)) * 0.98 * gain;
  vec2 q = uv - 0.5; c *= 1.0 - dot(q, q)*0.55;
  c += (hash(gl_FragCoord.xy + fract(time)*61.0) - 0.5) / 255.0 * 1.6;
  // On the colour of the page. The shadow is darker than that, and where there is no disk you see into it.
  float pit = smoothstep(1.02, 0.97, ls) * was.a;
  o = vec4(c * (1.0 - 0.72*pit*dark), 1.0); }`;

const canvas = document.createElement('canvas');
canvas.setAttribute('aria-hidden', 'true');
canvas.className = 'hole';
const hero = document.querySelector('.hero');

function createHole() {
  // No graphics card, no hole: on the processor it would only make the page slow.
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power', failIfMajorPerformanceCaveat: true });
  if (!gl || !gl.getExtension('EXT_color_buffer_float')) return;

  const program = fs => {
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, fs]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const at = {};
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const { name } = gl.getActiveUniform(p, i); at[name] = gl.getUniformLocation(p, name); }
    return { p, at };
  };
  const target = (w, h, count = 1, format = gl.RGBA16F, filter = gl.LINEAR) => {
    const fb = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    const tex = Array.from({ length: count }, (_, i) => {
      const t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texStorage2D(gl.TEXTURE_2D, 1, format, w, h);
      for (const f of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, f, filter);
      for (const f of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, f, gl.CLAMP_TO_EDGE);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0);
      return t;
    });
    gl.drawBuffers(tex.map((_, i) => gl.COLOR_ATTACHMENT0 + i));
    return { fb, tex, w, h, free: () => { gl.deleteFramebuffer(fb); tex.forEach(t => gl.deleteTexture(t)); } };
  };
  const draw = ({ p, at }, to, textures, values) => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, to ? to.fb : null);
    const w = to ? to.w : canvas.width, h = to ? to.h : canvas.height;
    gl.viewport(0, 0, w, h);
    gl.useProgram(p);
    Object.entries(textures).forEach(([name, t], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(at[name], i); });
    for (const [name, v] of Object.entries({ size: [w, h], ...values })) if (at[name]) Array.isArray(v) ? gl[`uniform${v.length}fv`](at[name], v) : gl.uniform1f(at[name], v);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let prog, disk, bufs, view, mapped, clock = 200, last = 0, timer = 0, gain = 0;

  const build = () => {
    gl.bindVertexArray(gl.createVertexArray());
    prog = { disk: program(DISK), map: program(MAP), scene: program(SCENE), blur: program(BLUR), final: program(FINAL) };
    const W = 2048, H = 512, fb = gl.createFramebuffer();
    disk = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, disk);
    gl.texStorage2D(gl.TEXTURE_2D, 11, gl.RGBA8, W, H);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, disk, 0);
    draw(prog.disk, { fb, w: W, h: H }, {}, {});
    gl.bindTexture(gl.TEXTURE_2D, disk);
    gl.generateMipmap(gl.TEXTURE_2D);
    const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
    if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    gl.deleteFramebuffer(fb);
    bufs = null;
  };

  // One pixel of the page is enough for something this faint, also on a sharp screen.
  const fit = () => {
    const w = Math.max(2, canvas.clientWidth), h = Math.max(2, canvas.clientHeight);
    if (bufs && bufs.w === w && bufs.h === h) return;
    if (bufs) for (const b of Object.values(bufs)) if (b.free) b.free();
    canvas.width = w; canvas.height = h;
    const q = [Math.ceil(w / 4), Math.ceil(h / 4)], e = [Math.ceil(w / 12), Math.ceil(h / 12)];
    bufs = { w, h, map: target(w, h, 2, gl.RGBA32F, gl.NEAREST), scene: target(w, h), a1: target(...q), a2: target(...q), b1: target(...e), b2: target(...e) };
    // Front page: above the letters, so that the lower half of the ring comes up from behind them.
    // Other pages: to the right, behind the sentence, and what the page shows first stands before it like a horizon.
    const wide = w > 800, r = front ? (wide ? Math.min(w / 8.2, h / 4.4) : w / 4.6) : wide ? Math.min(w / 8, 200) : w / 4.4;
    const x = front ? (wide ? .6 : .56) : wide ? .72 : .7, y = front ? (wide ? Math.max(r * 1.55, h * .345) : h * .25) : wide ? r * 1.25 : r * 1.3;
    view = { center: [w * x, h - y], radius: r, roll: .3 };
    draw(prog.map, bufs.map, {}, view);
  };

  const wanted = () => front ? .8 : .54; // the sentence of a project lies right on the ring, and has to stay easy to read
  let seen = true;

  const frame = now => {
    fit();
    const step = Math.min(100, now - (last || now)); last = now;
    if (!calm.matches) clock += step / 1000;
    gain = calm.matches ? wanted() : gain + (wanted() - gain) * (1 - Math.exp(-step / 500));
    const { a1, a2, b1, b2 } = bufs, all = { time: clock, sky: gain * .8, gain, hue: light ? .94 : .72, own: light ? 1 : 0, light: light || [1, 1, 1], dark: 1, ...view };
    draw(prog.scene, bufs.scene, { ma: bufs.map.tex[0], mb: bufs.map.tex[1], disk }, all);
    draw(prog.blur, a1, { src: bufs.scene.tex[0] }, { dir: [1 / a1.w, 0], cutoff: .35 });
    draw(prog.blur, a2, { src: a1.tex[0] }, { dir: [0, 1 / a1.h], cutoff: 0 });
    draw(prog.blur, b1, { src: a2.tex[0] }, { dir: [1.6 / b1.w, 0], cutoff: 0 });
    draw(prog.blur, b2, { src: b1.tex[0] }, { dir: [0, 1.6 / b1.h], cutoff: 0 });
    draw(prog.final, null, { scene: bufs.scene.tex[0], bloomA: a2.tex[0], bloomB: b2.tex[0] }, all);
    if (!calm.matches) next();
  };

  // The disk turns slowly: 30 pictures a second are enough, and none while the name is out of sight.
  function next() {
    if (timer || !seen || document.hidden || gl.isContextLost()) return;
    timer = setTimeout(() => requestAnimationFrame(now => { timer = 0; frame(now); }), Math.max(0, 30 - (performance.now() - last)));
  }

  hero.prepend(canvas);
  build();
  canvas.addEventListener('webglcontextlost', e => e.preventDefault());
  canvas.addEventListener('webglcontextrestored', () => { build(); next(); });
  document.addEventListener('visibilitychange', () => { last = 0; next(); });
  addEventListener('scroll', () => { if (calm.matches) next(); }, { passive: true });
  calm.addEventListener('change', next);
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; last = 0; next(); }).observe(hero);
  new ResizeObserver(next).observe(canvas);
  next();
}

try { createHole(); } catch (e) { canvas.remove(); console.warn('No black hole:', e.message); }
})();
