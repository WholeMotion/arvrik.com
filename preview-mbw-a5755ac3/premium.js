/* Flow spiral (Atelier kit, Dec 19 2026). Two soft colours turn around each other like a yin and yang, over a plain ground.
   Lucas's settings: steady flow (no scroll link), speed 1.3, regular spiral (twist 1.9), whole page.
   Use: put <div data-flow-spiral></div> anywhere in the page, then this script (inline or as a file). Options, all optional:
     data-color-a="#778643"  data-color-b="#e2915a"  data-base="#ffffff"   colours (hex)
     data-speed="1.3"        data-twist="1.9"                              pace and how tightly it curls
     data-scope="page"       "page" = fixed behind the whole page; "section" = fills its parent (give the parent position:relative)
     data-strength="1"       0.5 = paler, 1.3 = stronger
   No images, no libraries. People who switch off motion see one still picture. It stops drawing when the tab is hidden. */
(function () {
  function hex(v, fallback) { var m = /^#?([0-9a-f]{6})$/i.exec(v || ''); var h = m ? m[1] : fallback; return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; }
  function smooth(a, b, x) { x = (x - a) / (b - a); x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); }
  function start(host) {
    if (host.__flowSpiral) return; host.__flowSpiral = true;
    var A = hex(host.getAttribute('data-color-a'), '778643'), B = hex(host.getAttribute('data-color-b'), 'e2915a'), base = hex(host.getAttribute('data-base'), 'ffffff');
    var speed = parseFloat(host.getAttribute('data-speed')) || 1.3, twist = parseFloat(host.getAttribute('data-twist')) || 1.9;
    var strength = parseFloat(host.getAttribute('data-strength')) || 1, page = (host.getAttribute('data-scope') || 'page') !== 'section';
    var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var cv = document.createElement('canvas'), ctx = cv.getContext('2d'); if (!ctx) return;
    host.setAttribute('aria-hidden', 'true');
    host.style.cssText += ';position:' + (page ? 'fixed' : 'absolute') + ';inset:0;z-index:0;pointer-events:none;overflow:hidden;background:rgb(' + base.join(',') + ')';
    cv.style.cssText = 'display:block;width:100%;height:100%';
    host.appendChild(cv);
    // phones and small screens: a smaller picture, drawn 30 times a second, so it stays light
    var light = (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) || window.innerWidth < 700, gap = light ? 32 : 15;
    var W, H, img, t = 14, last = 0, visible = true;
    function size() {
      var box = host.getBoundingClientRect(), ratio = Math.max(0.4, Math.min(2.4, box.height / Math.max(1, box.width)));
      W = light ? 104 : 190; H = Math.max(70, Math.round(W * ratio)); if (H > (light ? 200 : 300)) { H = light ? 200 : 300; W = Math.round(H / ratio); }
      cv.width = W; cv.height = H; img = ctx.createImageData(W, H);
    }
    function draw() {
      var d = img.data, asp = W / H, turn = t * 0.07;
      var cx = 0.56 + 0.13 * Math.sin(t * 0.11), cy = 0.46 + 0.10 * Math.cos(t * 0.083); // the centre wanders
      var k = twist * (1 + 0.12 * Math.sin(t * 0.19));                                    // the curve breathes
      var ex = Math.cos(-turn) * 0.2, ey = Math.sin(-turn) * 0.2;                         // each side's drop of the other colour
      for (var y = 0, i = 0; y < H; y++) {
        for (var x = 0; x < W; x++, i += 4) {
          var px = (x / W - cx) * (asp > 1 ? asp : 1), py = (y / H - cy) * (asp > 1 ? 1 : 1 / asp);
          var r = Math.sqrt(px * px + py * py) + 0.0001, th = Math.atan2(py, px);
          var s = Math.sin(th + k * Math.log(r * 3.2 + 0.25) + turn + 0.35 * Math.sin(r * 5.5 - t * 0.23));
          var w = smooth(-0.55, 0.55, s);
          var d1 = (px - ex) * (px - ex) + (py - ey) * (py - ey), d2 = (px + ex) * (px + ex) + (py + ey) * (py + ey);
          w += (Math.exp(-d2 / 0.0042) - Math.exp(-d1 / 0.0042)) * 0.85; w = w < 0 ? 0 : w > 1 ? 1 : w;
          var a = (0.16 + 0.34 * smooth(0.02, 0.3, r)) * (1 - smooth(0.42, 1.05, r)) * (0.72 + 0.28 * Math.abs(2 * w - 1)) * strength;
          if (a > 0.7) a = 0.7;
          d[i] = base[0] + (B[0] + (A[0] - B[0]) * w - base[0]) * a;
          d[i + 1] = base[1] + (B[1] + (A[1] - B[1]) * w - base[1]) * a;
          d[i + 2] = base[2] + (B[2] + (A[2] - B[2]) * w - base[2]) * a;
          d[i + 3] = 255;
        }
      }
      ctx.putImageData(img, 0, 0);
    }
    function frame(now) {
      requestAnimationFrame(frame);
      if (calm || !visible || document.hidden || now - last < gap) return;
      t += Math.min(0.1, (now - last) / 1000) * speed; last = now; draw();
    }
    window.addEventListener('resize', function () { size(); draw(); });
    if (!page && 'IntersectionObserver' in window) new IntersectionObserver(function (es) { visible = es[0].isIntersecting; }).observe(host);
    size(); draw(); if (!calm) requestAnimationFrame(frame);
  }
  function boot() { [].slice.call(document.querySelectorAll('[data-flow-spiral]')).forEach(start); }
  window.AtelierFlowSpiral = boot; // call again after adding a [data-flow-spiral] element later
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();

/* Particle logo (Atelier kit, Dec 19 2026). A logo drawn with about 150,000 points on a gentle 3D dome. The points fly in,
   scatter where the cursor passes and settle back; the whole shape leans toward the cursor.
   Use:
     <div data-particle-logo data-mask="data:image/png;base64,…" data-still="logo.png" data-alt="Maine Bodyworks logo"></div>
   data-mask   a small picture of the logo on a see-through background, as a data: address (so the browser lets us read it)
   data-still  the ordinary logo picture, shown first and kept whenever particles would be wrong for this visitor
   data-count  points on a strong computer (default 150000); phones and modest computers get a lighter set automatically
   Who gets the still picture only: people who switch off motion, browsers without fast 3D, and any device that cannot
   draw it smoothly (checked in the first second and a half). Plain WebGL, no library. ?particles=force and ?particles=off
   exist for testing. */
(function () {
  var VS = [
    'attribute vec3 aPos; attribute vec3 aCol; attribute vec3 aRnd;',
    'uniform float uTime, uIntro, uSize, uAspect; uniform vec2 uTilt; uniform vec3 uTrail[8];',
    'varying vec3 vCol; varying float vA;',
    'void main() {',
    '  vec3 p = aPos;',
    // fly in: each point starts scattered and arrives on its own delay, easing out
    '  float d = clamp((uIntro - aRnd.x * 0.45) / 0.55, 0.0, 1.0); float e = 1.0 - pow(1.0 - d, 3.0);',
    '  vec3 from = p + (aRnd - 0.5) * vec3(3.2, 3.2, 2.4) + vec3(0.0, 0.0, 0.6);',
    '  p = mix(from, p, e);',
    // a slow breath so it never sits dead still
    '  p.z += 0.012 * sin(uTime * 0.7 + aRnd.y * 6.283) * e;',
    // scatter where the cursor has just been; each trail point fades, so the points settle back
    '  vec3 push = vec3(0.0); float glow = 0.0;',
    '  for (int i = 0; i < 8; i++) {',
    '    vec2 q = p.xy - uTrail[i].xy; float w = uTrail[i].z * smoothstep(0.34, 0.0, length(q));',
    '    vec2 dir = normalize(q + (aRnd.xy - 0.5) * 0.35 + 0.0001);',
    '    push += vec3(dir * (0.10 + aRnd.z * 0.30), 0.18 + aRnd.x * 0.35) * w; glow += w;',
    '  }',
    '  p += push * e;',
    // lean toward the cursor, then a simple perspective
    '  float cy = cos(uTilt.x), sy = sin(uTilt.x), cx = cos(uTilt.y), sx = sin(uTilt.y);',
    '  p = vec3(p.x * cy + p.z * sy, p.y, -p.x * sy + p.z * cy);',
    '  p = vec3(p.x, p.y * cx - p.z * sx, p.y * sx + p.z * cx);',
    '  float persp = 2.6 / (2.6 - p.z);',
    '  gl_Position = vec4(p.x * persp * 0.5625 / max(uAspect, 1.0), p.y * persp * 0.5625 * min(uAspect, 1.0), 0.0, 1.0);',
    '  gl_PointSize = uSize * persp * (0.85 + aRnd.z * 0.5) * (1.0 + min(glow, 1.0) * 0.8);',
    '  vCol = aCol; vA = e * (0.92 - min(glow, 1.0) * 0.25);',
    '}'].join('\n');
  var FS = [
    'precision mediump float; varying vec3 vCol; varying float vA;',
    'void main() { float r = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.18, r) * vA; gl_FragColor = vec4(vCol * a, a); }'].join('\n');

  function start(host) {
    if (host.__particleLogo) return; host.__particleLogo = true;
    var q = /[?&]particles=(\w+)/.exec(location.search), mode = q ? q[1] : '';
    var still = host.getAttribute('data-still'), alt = host.getAttribute('data-alt') || '';
    if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
    var img = null;
    if (still) { img = document.createElement('img'); img.src = still; img.alt = alt; img.decoding = 'async'; img.style.cssText = 'display:block;width:100%;height:100%;object-fit:contain;transition:opacity .5s ease-out'; host.appendChild(img); }
    var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (mode === 'off' || (calm && mode !== 'force')) return;
    var coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches, small = Math.min(window.innerWidth, window.innerHeight) < 700;
    var modest = (navigator.hardwareConcurrency || 4) <= 4 || (navigator.deviceMemory || 8) <= 4;
    var want = parseInt(host.getAttribute('data-count'), 10) || 150000;
    var count = mode === 'force' ? want : (coarse || small) ? Math.min(want, 28000) : modest ? Math.min(want, 70000) : want;

    var cv = document.createElement('canvas'), gl = null;
    try { gl = cv.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: true, failIfMajorPerformanceCaveat: mode !== 'force' }); } catch (e) { gl = null; }
    if (!gl) return;
    cv.setAttribute('aria-hidden', 'true');
    cv.style.cssText = 'position:absolute;left:-30%;top:-30%;width:160%;height:160%;max-width:none;opacity:0;transition:opacity .5s ease-out;pointer-events:none';

    var mask = new Image();
    mask.onload = function () {
      var S = 512, c2 = document.createElement('canvas'); c2.width = c2.height = S;
      var x2 = c2.getContext('2d'); x2.drawImage(mask, 0, 0, S, S);
      var px; try { px = x2.getImageData(0, 0, S, S).data; } catch (e) { return; }
      var spots = []; for (var i = 0; i < S * S; i++) if (px[i * 4 + 3] > 128) spots.push(i);
      if (!spots.length) return;
      var pos = new Float32Array(count * 3), col = new Float32Array(count * 3), rnd = new Float32Array(count * 3);
      for (var n = 0; n < count; n++) {
        var s = spots[(Math.random() * spots.length) | 0], sx = s % S, sy = (s / S) | 0;
        var x = ((sx + Math.random()) / S) * 2 - 1, y = 1 - ((sy + Math.random()) / S) * 2, r2 = x * x + y * y;
        var orange = px[s * 4] > px[s * 4 + 1];
        // a gentle dome, with the two figures (orange and inner green) standing a little proud of the ring of words
        var z = Math.sqrt(Math.max(0, 1.25 - r2)) * 0.42 - 0.2 + (r2 < 0.42 ? 0.07 : 0) + (Math.random() - 0.5) * 0.035;
        pos[n * 3] = x; pos[n * 3 + 1] = y; pos[n * 3 + 2] = z;
        var shade = 0.9 + Math.random() * 0.2;
        col[n * 3] = px[s * 4] / 255 * shade; col[n * 3 + 1] = px[s * 4 + 1] / 255 * shade; col[n * 3 + 2] = px[s * 4 + 2] / 255 * shade;
        rnd[n * 3] = Math.random(); rnd[n * 3 + 1] = Math.random(); rnd[n * 3 + 2] = Math.random();
        if (orange) pos[n * 3 + 2] += 0.02;
      }
      function sh(type, src) { var o = gl.createShader(type); gl.shaderSource(o, src); gl.compileShader(o); return gl.getShaderParameter(o, gl.COMPILE_STATUS) ? o : null; }
      var vs = sh(gl.VERTEX_SHADER, VS), fs = sh(gl.FRAGMENT_SHADER, FS); if (!vs || !fs) return;
      var pr = gl.createProgram(); gl.attachShader(pr, vs); gl.attachShader(pr, fs); gl.linkProgram(pr);
      if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return; gl.useProgram(pr);
      function attr(name, data) { var b = gl.createBuffer(), l = gl.getAttribLocation(pr, name); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 3, gl.FLOAT, false, 0, 0); }
      attr('aPos', pos); attr('aCol', col); attr('aRnd', rnd);
      var U = {}; ['uTime', 'uIntro', 'uSize', 'uAspect', 'uTilt', 'uTrail'].forEach(function (k) { U[k] = gl.getUniformLocation(pr, k); });
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(0, 0, 0, 0);
      host.appendChild(cv);

      var dpr = Math.min(window.devicePixelRatio || 1, 2), W = 0, H = 0;
      function size() { var b = host.getBoundingClientRect(); W = Math.max(2, Math.round(b.width * 1.6 * dpr)); H = Math.max(2, Math.round(b.height * 1.6 * dpr)); cv.width = W; cv.height = H; gl.viewport(0, 0, W, H); }
      size(); window.addEventListener('resize', size);

      var trail = new Float32Array(24), slot = 0, lastX = 9, lastY = 9, tiltX = 0, tiltY = 0, goalX = 0, goalY = 0;
      function point(ev) {
        var b = host.getBoundingClientRect(), nx = ((ev.clientX - b.left) / b.width) * 2 - 1, ny = 1 - ((ev.clientY - b.top) / b.height) * 2;
        nx /= 0.9; ny /= 0.9;
        goalX = Math.max(-1, Math.min(1, nx)) * 0.32; goalY = Math.max(-1, Math.min(1, ny)) * -0.24;
        if (Math.abs(nx) < 1.4 && Math.abs(ny) < 1.4 && (nx - lastX) * (nx - lastX) + (ny - lastY) * (ny - lastY) > 0.0025) {
          trail[slot * 3] = nx; trail[slot * 3 + 1] = ny; trail[slot * 3 + 2] = 1; slot = (slot + 1) % 8; lastX = nx; lastY = ny;
        }
      }
      // listen on the page, so the lean follows the cursor anywhere in the hero, not only over the logo
      window.addEventListener('pointermove', point, { passive: true });
      window.addEventListener('pointerleave', function () { goalX = goalY = 0; });

      var t0 = 0, last = 0, seen = true, slow = 0, frames = 0, live = true, shown = false;
      if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { seen = es[0].isIntersecting; }).observe(host);
      function giveUp() { live = false; cv.style.opacity = '0'; if (img) img.style.opacity = '1'; setTimeout(function () { if (cv.parentNode) cv.parentNode.removeChild(cv); }, 600); }
      cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); giveUp(); });
      function frame(now) {
        if (!live) return; requestAnimationFrame(frame);
        if (!seen || document.hidden) { last = now; return; }
        if (!t0) { t0 = last = now; }
        var dt = Math.min(0.05, (now - last) / 1000), ms = now - last; last = now;
        // not smooth on this device: keep the still logo instead (decided once, early)
        if (mode !== 'force' && frames > 8 && frames < 90) { if (ms > 42) slow++; if (slow > 18) return giveUp(); }
        frames++;
        for (var i = 0; i < 8; i++) trail[i * 3 + 2] *= Math.exp(-dt / 0.5);
        tiltX += (goalX - tiltX) * Math.min(1, dt * 4); tiltY += (goalY - tiltY) * Math.min(1, dt * 4);
        var t = (now - t0) / 1000;
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.uniform1f(U.uTime, t); gl.uniform1f(U.uIntro, Math.min(1, t / 1.9)); gl.uniform1f(U.uAspect, W / H);
        gl.uniform1f(U.uSize, Math.max(1.2, (Math.min(W, H) / 1.6 / 512) * 1.5 * Math.sqrt(150000 / count)));
        gl.uniform2f(U.uTilt, tiltX + Math.sin(t * 0.35) * 0.05, tiltY + Math.cos(t * 0.28) * 0.035);
        gl.uniform3fv(U.uTrail, trail);
        gl.drawArrays(gl.POINTS, 0, count);
        if (!shown) { shown = true; cv.style.opacity = '1'; if (img) img.style.opacity = '0'; host.setAttribute('data-particles', String(count)); }
      }
      requestAnimationFrame(frame);
    };
    mask.src = host.getAttribute('data-mask') || '';
  }
  function boot() {
    // the still logo shows at once; the points start only when the page has finished loading, so they never slow it down
    var go = function () { [].slice.call(document.querySelectorAll('[data-particle-logo]')).forEach(start); };
    if (document.readyState === 'complete') setTimeout(go, 200); else window.addEventListener('load', function () { setTimeout(go, 200); });
  }
  window.AtelierParticleLogo = boot; // call again after adding a [data-particle-logo] element later
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();

/* Maine Bodyworks premium layer (Atelier, Dec 19 2026). Runs on top of the site as GoHighLevel's AI studio built it and
   changes no facts. It may run many times (the live site swaps pages without reloading), so every step checks before it acts.
   The two kit scripts (flow spiral, particle logo) are joined in front of this file by build-premium.mjs.
   The mask placeholder below is replaced at build time with the small flat copy of their logo. */
(function () {
  var MASK = 'data:image/png;base64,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';
  var CDN = 'https://images.leadconnectorhq.com/image/f_webp/q_80/r_1600/u_https://files.leadconnectorhq.com/file/';
  var LOGO = 'https://images.leadconnectorhq.com/image/f_webp/q_80/r_512/u_https://files.leadconnectorhq.com/file/6b235735fd32cd4cdb0d6cb2/website-logo-sign.png';
  var ROOMS = [
    [CDN + '6b2357396d7ec56cae3606d0/website-studio-08-cream-treatment-room-wave-art.jpg', 'A treatment room with a framed photograph of a wave above the massage table'],
    [CDN + '6b23573508b5b4cd19e5ba9b/website-studio-03-waiting-room.jpg', 'The waiting room: three armchairs by the window'],
  ];
  var mq = function (q) { return window.matchMedia && window.matchMedia(q).matches; };
  var calm = mq('(prefers-reduced-motion: reduce)'), fine = mq('(hover: hover) and (pointer: fine)'), wide = mq('(min-width: 1024px)');
  var hasApp = !!document.querySelector('script[type="module"][src*="/assets/index-"]'); // the live site's own program
  var fresh = document.readyState !== 'complete';
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var norm = function (t) { return (t || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(); };
  var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (!e.isIntersecting) return; var t = e.target; io.unobserve(t);
      if (t.classList.contains('reveal')) t.setAttribute('data-visible', 'true');
      t.classList.add('pm-in'); $$('.pm-row', t).forEach(function (r) { r.classList.add('pm-in'); });
      if (t.__pmCount) t.__pmCount(); });
  }, { rootMargin: '0px 0px -8% 0px' }) : null;
  var watch = function (el) { if (io) io.observe(el); else { el.classList.add('pm-in'); el.setAttribute('data-visible', 'true'); } };

  /* 2. Main button: "Book now", to Vagaro. */
  function labels() {
    $$('a[href*="vagaro.com"]').forEach(function (a) {
      var t = norm(a.textContent);
      if ((t === 'book a massage' || t === 'book') && a.className.indexOf('bg-') > -1) a.textContent = 'Book now';
    });
  }
  /* 6. An eyebrow label that only repeats its headline goes. */
  function eyebrows() {
    $$('main p.uppercase').forEach(function (p) {
      var h = p.nextElementSibling; if (!h || !/^H[12]$/.test(h.tagName)) return;
      var a = norm(p.textContent), b = norm(h.textContent);
      if (a && (a === b || b.indexOf(a) === 0)) p.classList.add('pm-dup');
    });
  }
  /* 3. The flowing background: sage and a muted tangerine, on their linen. */
  function flow() {
    if ($('[data-flow-spiral]') || !window.AtelierFlowSpiral) return;
    var d = document.createElement('div');
    d.setAttribute('data-flow-spiral', ''); d.setAttribute('data-base', '#f6f1eb'); d.setAttribute('data-color-a', '#778643'); d.setAttribute('data-color-b', '#e2915a');
    d.setAttribute('data-speed', '1.3'); d.setAttribute('data-twist', '1.9'); d.setAttribute('data-strength', wide ? '0.62' : '0.5');
    document.body.appendChild(d); document.body.classList.add('pm-flow'); window.AtelierFlowSpiral();
  }
  /* 4. Hero: slow dissolve between rooms, the particle logo, layers that shift with the cursor, a staggered arrival. */
  var px = 0, py = 0, gx = 0, gy = 0, heroEl = null, raf = 0;
  function hero() {
    var sec = $('main section'); if (!sec || sec.classList.contains('pm-hero')) return;
    var h1 = $('h1', sec), photo = $('.lg\\:col-span-5 > .relative', sec), first = photo && $('img', photo);
    if (!h1 || !photo || !first) return;            // only the home page has this shape
    sec.classList.add('pm-hero'); heroEl = sec; photo.classList.add('pm-photo', 'pm-l2'); h1.parentNode.classList.add('pm-l1');
    // slow dissolve: two more rooms, fetched only after the page has loaded
    if (!calm) {
      var shots = ROOMS.map(function (r) { var im = document.createElement('img'); im.className = 'pm-next'; im.alt = r[1]; im.decoding = 'async'; im.setAttribute('data-src', r[0]); photo.appendChild(im); return im; });
      var btn = document.createElement('button'); btn.type = 'button'; btn.className = 'pm-pause'; btn.textContent = 'Pause'; btn.setAttribute('aria-label', 'Pause the photos'); photo.appendChild(btn);
      var at = 0, paused = false, held = false, timer = 0;
      var show = function (n) { at = n % (shots.length + 1); shots.forEach(function (im, i) { im.classList.toggle('pm-on', i === at - 1); }); };
      var tick = function () { if (paused || held || document.hidden) return; var nx = shots[at % shots.length]; if (at === shots.length || (nx && nx.complete && nx.naturalWidth)) show(at + 1); };
      var begin = function () { shots.forEach(function (im) { im.src = im.getAttribute('data-src'); }); timer = setInterval(tick, 7000); };
      btn.addEventListener('click', function () { paused = !paused; btn.textContent = paused ? 'Play' : 'Pause'; btn.setAttribute('aria-label', paused ? 'Play the photos' : 'Pause the photos'); });
      photo.addEventListener('pointerdown', function () { held = true; }); window.addEventListener('pointerup', function () { held = false; }); // nothing changes while held
      if (document.readyState === 'complete') setTimeout(begin, 1500); else window.addEventListener('load', function () { setTimeout(begin, 1500); });
    }
    // the particle logo, as a seal over the photo's corner
    if (window.AtelierParticleLogo && MASK.indexOf('data:') === 0) {
      var lg = document.createElement('div'); lg.className = 'pm-logo pm-l3'; lg.setAttribute('data-particle-logo', ''); lg.setAttribute('data-mask', MASK); lg.setAttribute('data-still', LOGO); lg.setAttribute('data-alt', '');
      photo.appendChild(lg); window.AtelierParticleLogo();
    }
    // layers follow the cursor a few pixels (laptops with a mouse only)
    if (fine && !calm && !raf) {
      window.addEventListener('pointermove', function (e) { gx = (e.clientX / window.innerWidth) * 2 - 1; gy = (e.clientY / window.innerHeight) * 2 - 1; }, { passive: true });
      var step = function () { raf = requestAnimationFrame(step); if (!heroEl || !heroEl.isConnected) return;
        px += (gx - px) * 0.06; py += (gy - py) * 0.06; heroEl.style.setProperty('--pm-x', px.toFixed(3)); heroEl.style.setProperty('--pm-y', py.toFixed(3)); };
      raf = requestAnimationFrame(step);
    }
    // staggered arrival with a held beat on the headline (first load on a laptop only)
    if (fresh && wide && !calm) {
      var col = h1.parentNode, kids = [].slice.call(col.children), d = 0; col.classList.add('pm-stagger');
      kids.forEach(function (k) { k.classList.add('pm-s'); if (k === h1) { k.classList.add('pm-h1'); k.style.setProperty('--pm-d', '180ms'); d = 180 + 1000 + 600; } else { k.style.setProperty('--pm-d', d + 'ms'); d += d ? 140 : 0; } });
      requestAnimationFrame(function () { requestAnimationFrame(function () { col.classList.add('pm-go'); }); });
    }
  }
  /* 5. Rows follow one another; photos are uncovered by a mask; prices count up. */
  function rows() {
    $$('main ul, main dl, main ol, main .divide-y').forEach(function (list) {
      if (list.__pm || list.closest('.reveal') || list.closest('[aria-hidden="true"]')) return; var kids = [].slice.call(list.children); if (kids.length < 3) return;
      list.__pm = true; if (list.getBoundingClientRect().top < window.innerHeight * 0.9) return; // already on screen: leave it be
      kids.forEach(function (k, i) { k.classList.add('pm-row'); k.style.setProperty('--pm-i', i); }); watch(list);
    });
  }
  function masks() {
    if (!wide || calm) return;
    $$('main img').forEach(function (im) {
      if (im.__pm || im.closest('.pm-hero') || im.classList.contains('pm-next')) return; im.__pm = true;
      if (im.getBoundingClientRect().top < window.innerHeight) return; // on the first screen: show at once
      im.classList.add('pm-mask'); watch(im);
    });
  }
  function numbers() {
    if (!wide || calm) return;
    $$('main span, main p, main dd, main td').forEach(function (el) {
      if (el.__pm || el.children.length) return; var m = /^\$(\d{2,4})$/.exec(el.textContent.trim()); if (!m) return; el.__pm = true;
      if (el.getBoundingClientRect().top < window.innerHeight) return;
      var end = +m[1]; el.style.fontVariantNumeric = 'tabular-nums';
      el.__pmCount = function () { var t0 = performance.now(), from = Math.round(end * 0.8);
        (function f(now) { var k = Math.min(1, (now - t0) / 650), e = 1 - Math.pow(1 - k, 3); el.textContent = '$' + Math.round(from + (end - from) * e); if (k < 1) requestAnimationFrame(f); else el.textContent = '$' + end; })(t0); };
      watch(el);
    });
  }

  /* Stand-ins for the site's own program, used only in the private preview (the live site already does these itself). */
  function standIns() {
    if (hasApp) return;
    $$('.reveal').forEach(function (r) { if (!r.__pm) { r.__pm = true; watch(r); } });
    var mb = $('button[aria-label="Open menu"], button[aria-label="Close menu"]'), ov = $('div.fixed.inset-0.z-40');
    if (mb && ov && !mb.__pm) { mb.__pm = true;
      var set = function (open) { ov.classList.toggle('opacity-0', !open); ov.classList.toggle('pointer-events-none', !open); ov.setAttribute('aria-hidden', open ? 'false' : 'true'); mb.setAttribute('aria-expanded', open ? 'true' : 'false'); mb.setAttribute('aria-label', open ? 'Close menu' : 'Open menu'); $$('a', ov).forEach(function (a) { a.tabIndex = open ? 0 : -1; }); document.body.style.overflow = open ? 'hidden' : ''; };
      mb.addEventListener('click', function () { set(mb.getAttribute('aria-expanded') !== 'true'); });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape') set(false); }); }
    $$('button[aria-controls]').forEach(function (b) { if (b.__pm) return; b.__pm = true; var box = document.getElementById(b.getAttribute('aria-controls')); if (!box) return;
      b.addEventListener('click', function () { var open = b.getAttribute('aria-expanded') !== 'true'; b.setAttribute('aria-expanded', open ? 'true' : 'false'); box.setAttribute('aria-hidden', open ? 'false' : 'true'); box.classList.toggle('grid-rows-[0fr]', !open); box.classList.toggle('grid-rows-[1fr]', open); if (b.firstChild && b.firstChild.nodeType === 3) b.firstChild.nodeValue = open ? 'Read less' : 'Read more'; }); });
    var form = $('main form'); if (form && !form.__pm) { form.__pm = true; form.addEventListener('submit', function (e) { e.preventDefault(); var n = $('.pm-note', form) || document.createElement('p'); n.className = 'pm-note pm-ok text-sm text-foreground'; n.setAttribute('role', 'status'); n.style.cssText = 'margin-top:14px;padding:10px 12px'; n.textContent = 'Preview only: on the live site this message goes to the studio.'; form.appendChild(n); n.classList.remove('pm-ok'); void n.offsetWidth; n.classList.add('pm-ok'); }); }
    lightbox();
  }
  /* Preview lightbox: opens from the photo you tapped, swipes with a rubber band at both ends. */
  function lightbox() {
    var tiles = $$('button[aria-label^="Enlarge photo"]').filter(function (b) { return b.offsetParent !== null; }); if (!tiles.length || tiles[0].__pm) return; tiles[0].__pm = true;
    var box = document.createElement('div'); box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'Photo'); box.hidden = true;
    box.style.cssText = 'position:fixed;inset:0;z-index:80;background:rgba(40,34,28,.9);display:grid;place-items:center;opacity:0;transition:opacity .25s cubic-bezier(.16,1,.3,1);touch-action:none';
    box.innerHTML = '<img alt="" style="max-width:92vw;max-height:84vh;border-radius:2px;transform:scale(.95);transition:transform .25s cubic-bezier(.16,1,.3,1)"><button type="button" aria-label="Close" style="position:absolute;top:16px;right:16px;width:44px;height:44px;border:1px solid rgba(246,241,235,.5);background:none;color:#f6f1eb;font-size:20px;border-radius:2px;cursor:pointer">×</button><button type="button" aria-label="Previous photo" style="position:absolute;left:12px;top:50%;width:44px;height:44px;margin-top:-22px;border:0;background:none;color:#f6f1eb;font-size:26px;cursor:pointer">‹</button><button type="button" aria-label="Next photo" style="position:absolute;right:12px;top:50%;width:44px;height:44px;margin-top:-22px;border:0;background:none;color:#f6f1eb;font-size:26px;cursor:pointer">›</button>';
    document.body.appendChild(box); var big = $('img', box), bs = $$('button', box), at = 0, from = null;
    var set = function (n) { at = Math.max(0, Math.min(tiles.length - 1, n)); var im = $('img', tiles[at]); big.src = im.currentSrc || im.src; big.alt = im.alt; };
    var open = function (n, tile) { from = tile; set(n); var r = tile.getBoundingClientRect(); big.style.transformOrigin = ((r.left + r.width / 2) / window.innerWidth * 100) + '% ' + ((r.top + r.height / 2) / window.innerHeight * 100) + '%'; box.hidden = false; document.body.setAttribute('data-lightbox', 'true'); requestAnimationFrame(function () { box.style.opacity = '1'; big.style.transform = 'scale(1)'; }); bs[0].focus(); };
    var close = function () { box.style.transitionDuration = '.2s'; box.style.opacity = '0'; big.style.transform = 'scale(.95)'; document.body.removeAttribute('data-lightbox'); setTimeout(function () { box.hidden = true; box.style.transitionDuration = ''; if (from) from.focus(); }, 200); };
    tiles.forEach(function (t, i) { t.addEventListener('click', function () { open(i, t); }); });
    bs[0].addEventListener('click', close); bs[1].addEventListener('click', function () { set(at - 1); }); bs[2].addEventListener('click', function () { set(at + 1); });
    box.addEventListener('click', function (e) { if (e.target === box) close(); });
    document.addEventListener('keydown', function (e) { if (box.hidden) return; if (e.key === 'Escape') close(); if (e.key === 'ArrowLeft') set(at - 1); if (e.key === 'ArrowRight') set(at + 1); });
    var sx = null, dx = 0;
    box.addEventListener('pointerdown', function (e) { if (e.target.tagName === 'BUTTON') return; sx = e.clientX; big.style.transition = 'none'; });
    box.addEventListener('pointermove', function (e) { if (sx === null) return; dx = e.clientX - sx; var edge = (dx > 0 && at === 0) || (dx < 0 && at === tiles.length - 1); big.style.transform = 'translateX(' + (edge ? dx * 0.28 : dx) + 'px)'; });
    var up = function () { if (sx === null) return; big.style.transition = ''; var go = Math.abs(dx) > 60 ? (dx < 0 ? 1 : -1) : 0; sx = null; dx = 0; big.style.transform = 'scale(1)'; if (go) set(at + go); };
    box.addEventListener('pointerup', up); box.addEventListener('pointercancel', up);
  }

  /* The closed phone menu must not be reachable by keyboard or screen reader. */
  function menuGuard() {
    var ov = $('div.fixed.inset-0.z-40'); if (!ov) return;
    var sync = function () { var shut = ov.classList.contains('opacity-0'); if (ov.inert !== shut) ov.inert = shut; };
    sync(); if (!ov.__pmGuard && 'MutationObserver' in window) { ov.__pmGuard = true; new MutationObserver(sync).observe(ov, { attributes: true, attributeFilter: ['class'] }); }
  }
  // Cheap, visible things run at once. Everything heavier waits until the page has loaded and the browser is idle, so the
  // layer never delays the first view (on laptops the hero starts early, because its arrival is the first view).
  var loaded = document.readyState === 'complete';
  /* The map is a picture for the eye; keyboard users get the "Open in Google Maps" link beside it instead of a trip through the map's own buttons. */
  function mapGuard() { $$('iframe[src*="google.com/maps"]').forEach(function (f) { if (f.tabIndex !== -1) f.tabIndex = -1; }); }
  function early() { labels(); eyebrows(); standIns(); menuGuard(); mapGuard(); if (wide) hero(); }
  function late() { hero(); rows(); masks(); numbers(); flow(); }
  function apply() { early(); if (loaded) late(); }
  var t = 0; function queue() { clearTimeout(t); t = setTimeout(apply, 120); }
  function boot() {
    apply();
    if ('MutationObserver' in window) new MutationObserver(queue).observe(document.body, { childList: true, subtree: true });
    var idle = window.requestIdleCallback || function (f) { return setTimeout(f, 300); };
    var go = function () { idle(function () { loaded = true; late(); }); };
    if (loaded) go(); else window.addEventListener('load', go);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
