/* ───────────────────────────────────────────────
   Cadence — hero WebGL backdrop
   Dark liquid-gold silk (domain-warped fractal noise)
   that drifts, shimmers, and warps toward the cursor.
   Defensive: downscaled buffer, pauses off-screen /
   hidden, static frame under reduced-motion, and a
   clean fallback to the plain hero if WebGL is absent.
   ─────────────────────────────────────────────── */
(function () {
  var canvas = document.getElementById('hero-canvas');
  if (!canvas) return;

  var hero = canvas.closest('.hero');
  var heroInner = hero ? hero.querySelector('.hero-inner') : null;
  if (!hero) return;

  var reduce = window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var gl = canvas.getContext('webgl', {
    antialias: false, alpha: false, depth: false,
    stencil: false, powerPreference: 'low-power'
  }) || canvas.getContext('experimental-webgl');

  if (!gl) { canvas.style.display = 'none'; return; } // fallback: plain hero

  var VERT = 'attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }';

  var FRAG = [
    '#ifdef GL_FRAGMENT_PRECISION_HIGH',
    'precision highp float;',
    '#else',
    'precision mediump float;',
    '#endif',
    'uniform vec2 u_res;',
    'uniform float u_time;',
    'uniform vec2 u_mouse;',
    'float hash(vec2 p){',
    '  p = fract(p * vec2(123.34, 345.45));',
    '  p += dot(p, p + 34.345);',
    '  return fract(p.x * p.y);',
    '}',
    'float noise(vec2 p){',
    '  vec2 i = floor(p); vec2 f = fract(p);',
    '  vec2 u = f*f*(3.0-2.0*f);',
    '  float a = hash(i);',
    '  float b = hash(i+vec2(1.0,0.0));',
    '  float c = hash(i+vec2(0.0,1.0));',
    '  float d = hash(i+vec2(1.0,1.0));',
    '  return mix(mix(a,b,u.x), mix(c,d,u.x), u.y);',
    '}',
    'float fbm(vec2 p){',
    '  float v = 0.0; float a = 0.5;',
    '  for(int i=0;i<5;i++){ v += a*noise(p); p *= 2.0; a *= 0.5; }',
    '  return v;',
    '}',
    'void main(){',
    '  float aspect = u_res.x / u_res.y;',
    '  vec2 uv = gl_FragCoord.xy / u_res.xy;',
    '  vec2 sp = vec2(uv.x*aspect, uv.y);',
    '  vec2 m  = vec2(u_mouse.x*aspect, u_mouse.y);',
    '  float t = u_time * 0.05;',
    '  vec2 p = sp * 2.4;',
    '  float md = distance(sp, m);',
    '  p += (sp - m) * exp(-md*2.2) * 0.6;',          // warp toward cursor
    '  vec2 q = vec2(fbm(p + t), fbm(p + vec2(5.2,1.3) - t));',
    '  float f = fbm(p + 3.2*q + vec2(1.7,9.2));',     // domain-warped silk
    '  float sheen = smoothstep(0.45, 0.95, f + 0.15*sin(f*6.2831 + u_time*0.5));',
    '  vec3 dark  = vec3(0.031, 0.028, 0.024);',
    '  vec3 gold  = vec3(0.77, 0.64, 0.49);',
    '  vec3 cream = vec3(0.93, 0.90, 0.87);',
    '  vec3 col = mix(dark, gold, smoothstep(0.25, 0.85, f));',
    '  col = mix(col, cream, sheen * 0.18);',
    '  col += gold * exp(-md*3.0) * 0.10;',            // soft glow at cursor
    '  col *= 0.62;',                                   // keep it a backdrop
    '  float centerDark = smoothstep(0.0, 0.55, distance(uv, vec2(0.5)));',
    '  col *= mix(0.5, 1.0, centerDark);',              // scrim for legible title
    '  gl_FragColor = vec4(col, 1.0);',
    '}'
  ].join('\n');

  function compile(type, src) {
    var s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) return null;
    return s;
  }

  var vs = compile(gl.VERTEX_SHADER, VERT);
  var fs = compile(gl.FRAGMENT_SHADER, FRAG);
  if (!vs || !fs) { canvas.style.display = 'none'; return; }

  var prog = gl.createProgram();
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    canvas.style.display = 'none'; return;
  }
  gl.useProgram(prog);

  // Full-screen triangle
  var buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 3,-1, -1,3]), gl.STATIC_DRAW);
  var pLoc = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(pLoc);
  gl.vertexAttribPointer(pLoc, 2, gl.FLOAT, false, 0, 0);

  var uRes = gl.getUniformLocation(prog, 'u_res');
  var uTime = gl.getUniformLocation(prog, 'u_time');
  var uMouse = gl.getUniformLocation(prog, 'u_mouse');

  var W = 0, H = 0;
  function resize() {
    var r = hero.getBoundingClientRect();
    var scale = r.width > 1600 ? 0.55 : 0.68; // soft backdrop → cheap buffer
    W = Math.max(1, Math.floor(r.width * scale));
    H = Math.max(1, Math.floor(r.height * scale));
    canvas.width = W;
    canvas.height = H;
    gl.viewport(0, 0, W, H);
  }
  resize();

  var mouse = [0.5, 0.5], target = [0.5, 0.5];
  function onMove(e) {
    var r = hero.getBoundingClientRect();
    target[0] = (e.clientX - r.left) / r.width;
    target[1] = 1.0 - (e.clientY - r.top) / r.height;
    if (heroInner) {
      var dx = (target[0] - 0.5);
      var dy = ((1 - target[1]) - 0.5);
      heroInner.style.transform =
        'translate3d(' + (dx * -10).toFixed(2) + 'px,' + (dy * -8).toFixed(2) + 'px,0)';
    }
  }

  var start = (window.performance || Date).now();
  var running = false, rafId = 0, inView = true;

  function render(time, mx, my) {
    gl.uniform2f(uRes, W, H);
    gl.uniform1f(uTime, time);
    gl.uniform2f(uMouse, mx, my);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  function frame(now) {
    if (!running) return;
    mouse[0] += (target[0] - mouse[0]) * 0.05;
    mouse[1] += (target[1] - mouse[1]) * 0.05;
    render((now - start) / 1000, mouse[0], mouse[1]);
    rafId = requestAnimationFrame(frame);
  }

  function play() {
    if (running || reduce) return;
    running = true;
    rafId = requestAnimationFrame(frame);
  }
  function pause() {
    running = false;
    if (rafId) cancelAnimationFrame(rafId);
  }

  var rt;
  window.addEventListener('resize', function () {
    clearTimeout(rt);
    rt = setTimeout(function () {
      resize();
      if (!running) render(reduce ? 12.0 : (performance.now() - start) / 1000, mouse[0], mouse[1]);
    }, 150);
  });

  // Reduced motion: one static frame, no loop, no listeners.
  if (reduce) { render(12.0, 0.5, 0.5); return; }

  window.addEventListener('mousemove', onMove, { passive: true });

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) pause();
    else if (inView) play();
  });

  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        inView = e.isIntersecting;
        if (inView && !document.hidden) play(); else pause();
      });
    }, { threshold: 0.01 });
    io.observe(hero);
  }

  // Handle GPU context loss gracefully.
  canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); pause(); }, false);

  play();
})();
