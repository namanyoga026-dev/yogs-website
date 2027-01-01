/* कणों से बनी आकृतियां: नमन के आसन (असली फ़ोटो से) और सांस लेता कमल।
   बिना किसी लाइब्रेरी के, सीधे WebGL पर।

   var show = Particles(canvas, [{ fig: 'dhyan', box: function (w, h) { return [cx, cy, चौड़ाई, ऊंचाई]; } }], { onReady, onFail });
   show.to(s)       s = 0 पहली आकृति, 1 दूसरी, 0.5 बीच में बिखरी हुई
   show.breathe(b)  कमल कितना खुला है, 0 से 1 */
(function () {
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var figures = {};
  window.FIGURES = window.FIGURES || {};

  var VERT = [
    'precision highp float;',
    'attribute vec3 aFrom, aTo, aOpen;',
    'attribute vec3 aFromColor, aToColor;',
    'attribute vec4 aSeed;',
    'uniform vec2 uSize, uPointer, uTilt;',
    'uniform vec3 uFromBox, uToBox;',
    'uniform float uMix, uTime, uDpr, uBreath, uFromLotus, uToLotus, uPush, uIn;',
    'varying vec4 vColor;',
    'vec3 turn(vec3 p, float a) { float c = cos(a), s = sin(a); return vec3(c * p.x + s * p.z, p.y, c * p.z - s * p.x); }',
    'vec3 tip(vec3 p, float a) { float c = cos(a), s = sin(a); return vec3(p.x, c * p.y - s * p.z, s * p.y + c * p.z); }',
    'vec3 lotus(vec3 p, float on) { if (on < .5) return p; p = mix(p, aOpen, uBreath); return tip(turn(p, uTime * .12), .5); }',
    'void main() {',
    '  float late = aSeed.x * .4;',
    '  float t = smoothstep(late, late + .6, uMix);',
    '  vec3 a = lotus(aFrom, uFromLotus), b = lotus(aTo, uToLotus);',
    '  a = tip(turn(a, uTilt.x), uTilt.y); b = tip(turn(b, uTilt.x), uTilt.y);',
    '  vec2 pa = uFromBox.xy + a.xy * uFromBox.z / (1. - a.z * .3);',
    '  vec2 pb = uToBox.xy + b.xy * uToBox.z / (1. - b.z * .3);',
    '  vec2 p = mix(pa, pb, t);',
    '  float loose = sin(3.14159 * t) + (1. - uIn) * 1.2;',
    '  float ang = aSeed.y * 6.2832 + p.y * .004 + uTime * .15;',
    '  p += vec2(cos(ang), sin(ang)) * loose * (.05 + aSeed.z * .26) * min(uSize.x, uSize.y);',
    '  float wander = aSeed.w > .9 ? 9. : 1.3;',
    '  p += vec2(sin(uTime * .7 + aSeed.y * 40.), cos(uTime * .6 + aSeed.z * 40.)) * wander;',
    '  vec2 away = p - uPointer; float d = length(away) + .001;',
    '  p += away / d * uPush * 70. * exp(-d * d / 9000.);',
    '  gl_Position = vec4(p.x / uSize.x * 2. - 1., 1. - p.y / uSize.y * 2., 0., 1.);',
    '  float near = 1. + mix(a.z, b.z, t) * .5;',
    '  gl_PointSize = uDpr * near * (.9 + aSeed.z * 1.5);',
    '  vColor = vec4(mix(aFromColor, aToColor, t), (.7 + aSeed.x * .3) * mix(.2, 1., uIn) * (1. - loose * .25));',
    '}'
  ].join('\n');
  var FRAG = [
    'precision mediump float;',
    'varying vec4 vColor;',
    'void main() {',
    '  float d = length(gl_PointCoord - .5);',
    '  float a = vColor.a * smoothstep(.5, .32, d);',
    '  gl_FragColor = vec4(vColor.rgb * a, a);',
    '}'
  ].join('\n');

  /* रंगों की सीढ़ी: गहरा, बीच का, सफ़ेद */
  var BODY = [[18, 27, 66], [46, 92, 205], [236, 243, 255]];
  var MAT = [[126, 8, 72], [214, 30, 128], [255, 226, 241]];
  function shade(ramp, t) {
    var i = t < .5 ? 0 : 1;
    var f = t < .5 ? t * 2 : t * 2 - 1;
    return ramp[i].map(function (c, k) { return (c + (ramp[i + 1][k] - c) * f) / 255; });
  }

  function empty(n) { return { pos: new Float32Array(n * 3), open: null, color: new Float32Array(n * 3), w: 1, h: 1 }; }
  function put(fig, i, x, y, z, c) {
    fig.pos[i * 3] = x; fig.pos[i * 3 + 1] = y; fig.pos[i * 3 + 2] = z;
    fig.color[i * 3] = c[0]; fig.color[i * 3 + 1] = c[1]; fig.color[i * 3 + 2] = c[2];
  }

  /* फ़ाइल में तीन हिस्से साथ-साथ हैं: रोशनी | गहराई | हिस्सा (आधा = मैट, पूरा = शरीर) */
  function fromPhoto(img, n) {
    var w = Math.floor(img.naturalWidth / 3);
    var h = img.naturalHeight;
    var cv = document.createElement('canvas');
    cv.width = w * 3; cv.height = h;
    var cx = cv.getContext('2d', { willReadFrequently: true });
    cx.drawImage(img, 0, 0);
    var px = cx.getImageData(0, 0, w * 3, h).data;
    var at = function (part, x, y) { return px[(y * w * 3 + part * w + x) * 4] / 255; };
    var spots = [];
    var sum = 0;
    for (var y = 1; y < h - 1; y++) for (var x = 1; x < w - 1; x++) {
      var part = at(2, x, y);
      if (part < .3) continue;
      var body = part > .75;
      var edge = Math.max(0, 1 - at(1, x, y) * 2.6);
      var detail = Math.abs(at(0, x + 1, y) - at(0, x - 1, y)) + Math.abs(at(0, x, y + 1) - at(0, x, y - 1));
      sum += body ? 1 + edge * 1.2 + detail * 4 : .62 + detail;
      spots.push(x, y, sum);
    }
    var fig = empty(n);
    fig.w = w / Math.max(w, h); fig.h = h / Math.max(w, h);
    var total = spots.length / 3;
    for (var i = 0; i < n; i++) {
      var want = Math.random() * sum, lo = 0, hi = total - 1;
      while (lo < hi) { var mid = (lo + hi) >> 1; if (spots[mid * 3 + 2] < want) lo = mid + 1; else hi = mid; }
      var sx = spots[lo * 3], sy = spots[lo * 3 + 1];
      var isBody = at(2, sx, sy) > .75;
      var deep = at(1, sx, sy);
      var rim = Math.max(0, 1 - deep * 5);
      var tone = Math.min(1, Math.max(0, (isBody ? at(0, sx, sy) * .86 : .1 + at(0, sx, sy) * .5) + (isBody ? rim * .5 : 0) + (Math.random() - .5) * .22 + (Math.random() > .95 ? .5 : 0)));
      var out = Math.random() > .93 ? (Math.random() - .5) * .035 : 0;
      put(fig, i,
        (sx + Math.random() - w / 2) / Math.max(w, h) + out,
        (sy + Math.random() - h / 2) / Math.max(w, h) + out * (Math.random() - .5) * 2,
        isBody ? deep * .34 * (Math.random() > .2 ? 1 : -1) : -.04,
        shade(isBody ? BODY : MAT, tone));
    }
    return fig;
  }

  /* कमल: तीन घेरे पंखुड़ियां, हर एक बंद और खुली दोनों जगह जानती है */
  var RINGS = [
    { count: 9, len: .5, wide: .2, shut: .5, open: 1.36, share: .42, turn: 0 },
    { count: 8, len: .45, wide: .18, shut: .32, open: 1.0, share: .32, turn: .35 },
    { count: 6, len: .36, wide: .15, shut: .16, open: .6, share: .2, turn: .1 }
  ];
  function petal(ring, k, u, v, lean) {
    var width = ring.wide * Math.pow(Math.sin(Math.PI * Math.pow(v, .72)), .8) * (1 - v * .25);
    var bend = lean * (.62 + .38 * v);
    var r = .035 + Math.sin(bend) * v * ring.len;
    var y = -Math.cos(bend) * v * ring.len;
    var cup = u * u * width * .55;
    r -= cup * Math.cos(bend); y -= cup * Math.sin(bend);
    var a = ring.turn + k / ring.count * Math.PI * 2;
    var s = u * width;
    return [Math.cos(a) * r - Math.sin(a) * s, y + .16, Math.sin(a) * r + Math.cos(a) * s];
  }
  function makeLotus(n) {
    var fig = empty(n);
    fig.open = new Float32Array(n * 3);
    fig.w = .96; fig.h = .78;
    for (var i = 0; i < n; i++) {
      var pick = Math.random();
      var ring = pick < .42 ? RINGS[0] : pick < .76 ? RINGS[1] : RINGS[2];
      if (pick > .95) {
        var a = Math.random() * 6.2832, r = Math.sqrt(Math.random()) * .06, y = .14 - Math.random() * .07;
        put(fig, i, Math.cos(a) * r, y, Math.sin(a) * r, shade(MAT, .75 + Math.random() * .25));
        fig.open.set([Math.cos(a) * r * 1.3, y, Math.sin(a) * r * 1.3], i * 3);
        continue;
      }
      var k = Math.floor(Math.random() * ring.count);
      var v = Math.pow(Math.random(), .8);
      var u = Math.random() * 2 - 1;
      if (Math.random() > .55) u = (u < 0 ? -1 : 1) * (1 - Math.random() * .1);
      var vein = Math.abs(Math.sin(u * 9)) < .16 ? .22 : 0;
      var tone = .12 + v * .42 + Math.pow(Math.abs(u), 5) * .5 + vein + (Math.random() - .5) * .2;
      var p = petal(ring, k, u, v, ring.shut);
      put(fig, i, p[0], p[1], p[2], shade(MAT, Math.min(1, Math.max(0, tone))));
      fig.open.set(petal(ring, k, u, v, ring.open), i * 3);
    }
    return fig;
  }

  function load(name, n) {
    var key = name + n;
    if (figures[key]) return figures[key];
    figures[key] = new Promise(function (done, fail) {
      if (name === 'kamal') return done(makeLotus(n));
      var ready = function () {
        var img = new Image();
        img.onload = function () { try { done(fromPhoto(img, n)); } catch (e) { fail(e); } };
        img.onerror = fail;
        img.src = window.FIGURES[name];
      };
      if (window.FIGURES[name]) return ready();
      var s = document.createElement('script');
      s.src = 'assets/figures/' + name + '.js';
      s.onload = ready;
      s.onerror = fail;
      document.head.appendChild(s);
    });
    return figures[key];
  }

  function program(gl) {
    var p = gl.createProgram();
    [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]].forEach(function (s) {
      var sh = gl.createShader(s[0]);
      gl.shaderSource(sh, s[1]);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(sh));
      gl.attachShader(p, sh);
    });
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
    return p;
  }

  window.Particles = function (canvas, scenes, opts) {
    opts = opts || {};
    var gl = canvas.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: 'low-power' });
    if (!gl) { if (opts.onFail) opts.onFail(); return null; }
    var small = Math.min(window.innerWidth, window.innerHeight) < 600;
    var weak = (navigator.hardwareConcurrency || 4) < 4 || (navigator.deviceMemory || 4) < 3;
    var n = small ? (weak ? 16000 : 32000) : (weak ? 30000 : 84000);
    var prog, loc = {}, bufs = [], seed, zero;
    var goal = 0, breathGoal = 0, breathNow = 0, shown = false, running = false, born = 0, frame = 0, lastT = 0;
    var W = 1, H = 1, dpr = 1;
    var pointer = { x: -999, y: -999, push: 0, want: 0, tx: 0, ty: 0, nx: 0, ny: 0 };

    function buffer(data) {
      var b = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      return b;
    }
    function setup(figs) {
      prog = program(gl);
      gl.useProgram(prog);
      ['uSize', 'uPointer', 'uTilt', 'uFromBox', 'uToBox', 'uMix', 'uTime', 'uDpr', 'uBreath', 'uFromLotus', 'uToLotus', 'uPush', 'uIn'].forEach(function (u) { loc[u] = gl.getUniformLocation(prog, u); });
      ['aFrom', 'aTo', 'aOpen', 'aFromColor', 'aToColor', 'aSeed'].forEach(function (a) { loc[a] = gl.getAttribLocation(prog, a); gl.enableVertexAttribArray(loc[a]); });
      var s = new Float32Array(n * 4);
      for (var i = 0; i < s.length; i++) s[i] = Math.random();
      seed = buffer(s);
      zero = buffer(new Float32Array(n * 3));
      bufs = figs.map(function (f) { return { fig: f, pos: buffer(f.pos), color: buffer(f.color), open: f.open ? buffer(f.open) : null }; });
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.clearColor(0, 0, 0, 0);
    }
    function bind(name, buf, size) {
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.vertexAttribPointer(loc[name], size, gl.FLOAT, false, 0, 0);
    }
    function place(i) {
      var b = scenes[i].box(W, H);
      var f = bufs[i].fig;
      return [b[0], b[1], Math.min(b[2] / f.w, b[3] / f.h)];
    }
    function resize() {
      var r = canvas.getBoundingClientRect();
      W = Math.max(1, r.width); H = Math.max(1, r.height);
      dpr = Math.min(window.devicePixelRatio || 1, small ? 2 : 1.75);
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      if (bufs.length) { gl.viewport(0, 0, canvas.width, canvas.height); if (!running) draw(performance.now()); }
    }
    function draw(now) {
      var dt = Math.min(60, now - lastT || 16);
      lastT = now;
      if (!born) born = now;
      breathNow += (breathGoal - breathNow) * (1 - Math.exp(-dt / 160));
      pointer.push += (pointer.want - pointer.push) * .08;
      pointer.tx += (pointer.nx - pointer.tx) * .06;
      pointer.ty += (pointer.ny - pointer.ty) * .06;
      var i = Math.min(bufs.length - 1, Math.max(0, Math.floor(goal)));
      var j = Math.min(bufs.length - 1, i + 1);
      var mix = goal - i;
      if (calm) { mix = mix < .5 ? 0 : 1; }
      var idle = .28 + Math.sin(now / 2600) * .1;
      bind('aFrom', bufs[i].pos, 3); bind('aFromColor', bufs[i].color, 3);
      bind('aTo', bufs[j].pos, 3); bind('aToColor', bufs[j].color, 3);
      bind('aOpen', bufs[i].open || bufs[j].open || zero, 3);
      bind('aSeed', seed, 4);
      gl.uniform2f(loc.uSize, W, H);
      gl.uniform2f(loc.uPointer, pointer.x, pointer.y);
      gl.uniform2f(loc.uTilt, pointer.tx * .22, pointer.ty * .12);
      gl.uniform3fv(loc.uFromBox, place(i)); gl.uniform3fv(loc.uToBox, place(j));
      gl.uniform1f(loc.uMix, mix);
      gl.uniform1f(loc.uTime, calm ? 0 : (now - born) / 1000);
      gl.uniform1f(loc.uDpr, dpr * (small ? .95 : Math.max(1, Math.min(1.6, H / 860))));
      gl.uniform1f(loc.uBreath, opts.breathing && opts.breathing() ? breathNow : (calm ? .6 : idle + .35));
      gl.uniform1f(loc.uFromLotus, bufs[i].open ? 1 : 0); gl.uniform1f(loc.uToLotus, bufs[j].open ? 1 : 0);
      gl.uniform1f(loc.uPush, pointer.push);
      gl.uniform1f(loc.uIn, calm ? 1 : 1 - Math.pow(1 - Math.min(1, (now - born) / 1700), 3));
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.POINTS, 0, n);
    }
    function loop(now) {
      if (!running) return;
      draw(now);
      frame = requestAnimationFrame(loop);
    }
    function wake() {
      var go = shown && !document.hidden && bufs.length > 0;
      if (go && !running) { running = true; lastT = 0; frame = requestAnimationFrame(loop); }
      if (!go && running) { running = false; cancelAnimationFrame(frame); }
    }
    function fail(e) {
      if (window.console) console.warn('particles:', e && e.message || e);
      running = false;
      bufs = [];
      if (opts.onFail) opts.onFail();
    }

    Promise.all(scenes.map(function (s) { return load(s.fig, n); })).then(function (figs) {
      setup(figs);
      resize();
      if (opts.onReady) opts.onReady();
      wake();
    }).catch(fail);

    canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); fail('context lost'); });
    if ('ResizeObserver' in window) new ResizeObserver(resize).observe(canvas); else window.addEventListener('resize', resize);
    if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { shown = e[e.length - 1].isIntersecting; wake(); }).observe(canvas); else shown = true;
    document.addEventListener('visibilitychange', wake);

    /* माउस या उंगली से कण हटते हैं */
    var area = canvas.parentNode;
    if (!calm) {
      area.addEventListener('pointermove', function (e) {
        var r = canvas.getBoundingClientRect();
        pointer.x = e.clientX - r.left; pointer.y = e.clientY - r.top;
        pointer.nx = pointer.x / W * 2 - 1; pointer.ny = pointer.y / H * 2 - 1;
        pointer.want = 1;
      }, { passive: true });
      ['pointerleave', 'pointerup', 'pointercancel'].forEach(function (t) {
        area.addEventListener(t, function (e) { if (t !== 'pointerup' || e.pointerType !== 'mouse') pointer.want = 0; });
      });
    }

    return {
      to: function (s) { goal = s; },
      breathe: function (b) { breathGoal = b; }
    };
  };
})();
