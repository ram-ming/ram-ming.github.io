// The name on the front page, seen through a black hole. At rest the hole sits in the last "o" of Horizon;
// it follows the pointer and bends the letters it passes. Nothing is drawn while nothing moves.
// Without WebGL2 the heading stays as plain text.
(async () => {
  const hero = document.querySelector('.hero'), h1 = hero.querySelector('h1'), cv = hero.querySelector('.lens');
  const gl = cv.getContext('webgl2', { antialias: false });
  const ink = document.createElement('canvas'), ctx = ink.getContext('2d');
  if (!gl || !('letterSpacing' in ctx)) return;
  const FS = `#version 300 es
precision highp float;
uniform sampler2D name; uniform vec2 size, c; uniform float E, turn; out vec4 o;
vec3 heat(float x){ // the side that comes towards us is blue and bright, the side that leaves is red and dim
  vec3 blue = vec3(.72,.86,1.), gold = vec3(1.,.74,.34), red = vec3(.95,.22,.10);
  return x < 0. ? mix(gold, blue, smoothstep(0., .8, -x)) * (1. - .55*x) : mix(gold, red, smoothstep(0., .8, x)) * (1. - .45*x); }
float streak(float r){ return .62 + .2*sin(r*9. + turn) + .18*sin(r*23. - turn*1.7); }
void main(){
  vec2 p = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y), d = p - c; float r = length(d);
  vec2 s = c + d * (1. - E*E / max(r*r, 1.));           // where the light of this point really came from
  vec2 uv = s / size; float in_ = step(0., uv.x)*step(uv.x, 1.)*step(0., uv.y)*step(uv.y, 1.);
  vec4 ink = texture(name, uv) * in_; vec3 col = ink.rgb; float cover = ink.a;
  float S = E * .6;                                     // the shadow
  float side = d.x / max(r, 1.);
  col = mix(col, col * heat(side), .55 * exp(-max(r - S, 0.) / E));
  float out_ = smoothstep(S - .7, S + .7, r); col *= out_; cover = mix(1., cover, out_);
  float over = exp(-max(r - S*1.02, 0.) / (S*.2)) * smoothstep(S*.98, S*1.04, r);
  col += heat(side) * (over * .55 + exp(-pow((r - S*1.05) / max(S*.03, .8), 2.)));
  float a = .297; vec2 q = mat2(cos(a), sin(a), -sin(a), cos(a)) * d / S;  // the disk leans as in the mark
  float rho = length(vec2(q.x, q.y / .12));
  float disk = smoothstep(1.45, 1.75, rho) * smoothstep(3.7, 1.7, rho) * streak(rho);
  if (q.y < 0. && r < S * 1.02) disk = 0.;              // the far half is behind the hole
  col = mix(col, heat(clamp(q.x / 2.4, -1., 1.)) * 1.15, clamp(disk, 0., 1.)); cover = max(cover, clamp(disk, 0., 1.));
  o = vec4(col, cover); }   // light without cover is added to the big hole behind`;
  const prog = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, `#version 300 es
void main(){ vec2 p = vec2((gl_VertexID<<1)&2, gl_VertexID&2); gl_Position = vec4(p*2.-1., 0., 1.); }`], [gl.FRAGMENT_SHADER, FS]]) {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(s)); return; }
    gl.attachShader(prog, s);
  }
  gl.linkProgram(prog); gl.useProgram(prog);
  const u = n => gl.getUniformLocation(prog, n), U = { size: u('size'), c: u('c'), E: u('E'), turn: u('turn') };
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  await document.fonts.load('800 100px "Archivo Wide"', 'DarkHorizon'); await document.fonts.ready;

  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let W = 0, H = 0, k = 1, em = 100, home = { x: 0, y: 0, e: 0 }, now = null, goal = null, turn = 0, frame = 0, last = 0;

  function measure() {
    const box = hero.getBoundingClientRect(), st = getComputedStyle(h1);
    k = Math.min(devicePixelRatio || 1, 2); W = box.width; H = box.height; em = parseFloat(st.fontSize);
    cv.width = ink.width = Math.round(W * k); cv.height = ink.height = Math.round(H * k);
    ctx.setTransform(k, 0, 0, k, 0, 0); ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#eef3fa'; ctx.font = `800 ${em}px "Archivo Wide"`; ctx.letterSpacing = st.letterSpacing; ctx.textBaseline = 'alphabetic';
    for (const line of h1.querySelectorAll('[data-line]')) {
      const r = line.getBoundingClientRect(), m = ctx.measureText(line.textContent);
      const base = r.top - box.top + (r.height + m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2;
      ctx.fillText(line.textContent, r.left - box.left, base);
      if (line.textContent === 'Horizon') {
        const g = document.createRange(); g.setStart(line.firstChild, 5); g.setEnd(line.firstChild, 6);
        const o = g.getBoundingClientRect(), glyph = ctx.measureText('o');
        home = { x: o.left - box.left + (glyph.actualBoundingBoxRight - glyph.actualBoundingBoxLeft) / 2, y: base - (glyph.actualBoundingBoxAscent - glyph.actualBoundingBoxDescent) / 2, e: em * .225 };
      }
    }
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, ink);
    gl.viewport(0, 0, cv.width, cv.height);
  }
  function draw() {
    gl.uniform2f(U.size, cv.width, cv.height); gl.uniform2f(U.c, now.x * k, now.y * k); gl.uniform1f(U.E, now.e * k); gl.uniform1f(U.turn, turn);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function step(t) {
    const dt = Math.min((t - last) / 1000, .05); last = t;
    const f = 1 - Math.exp(-dt * goal.pull), dx = goal.x - now.x, dy = goal.y - now.y, de = goal.e - now.e;
    now.x += dx * f; now.y += dy * f; now.e += de * f; turn += dt * 2;
    const moving = Math.abs(dx) + Math.abs(dy) + Math.abs(de) > .3;
    if (!moving) Object.assign(now, { x: goal.x, y: goal.y, e: goal.e });
    draw(); frame = moving ? requestAnimationFrame(step) : 0;
  }
  function go(to, pull) { goal = { ...to, pull }; if (!frame) { last = performance.now(); frame = requestAnimationFrame(step); } }
  const follow = e => { const b = hero.getBoundingClientRect(); go({ x: e.clientX - b.left, y: e.clientY - b.top, e: em * .42 }, 7); };

  measure();
  now = calm ? { ...home } : { x: W * 1.02, y: H * .12, e: em * .7 };
  goal = now; draw(); hero.classList.add('bent');
  if (!calm) go(home, 1.7);
  hero.addEventListener('pointermove', follow); hero.addEventListener('pointerdown', follow);
  for (const e of ['pointerleave', 'pointercancel']) hero.addEventListener(e, () => go(home, 3));
  new ResizeObserver(() => { if (Math.abs(hero.clientWidth - W) < 1 && Math.abs(hero.clientHeight - H) < 1) return; cancelAnimationFrame(frame); frame = 0; measure(); now = { ...home }; goal = now; draw(); }).observe(hero);
  cv.addEventListener('webglcontextlost', () => hero.classList.remove('bent'));
})();
