/* Flow spiral (Atelier kit, Dec 19 2026). Two soft colours turn around each other like a yin and yang, over a plain ground.
   Lucas's settings: steady flow (no scroll link), speed 1.3, regular spiral (twist 1.9), whole page.
   Use: put <div data-flow-spiral></div> anywhere in the page, then this script (inline or as a file). Options, all optional:
     data-color-a="#778643"  data-color-b="#e2915a"  data-base="#ffffff"   colours (hex)
     data-speed="1.3"        data-twist="1.9"                              pace and how tightly it curls
     data-scope="page"       "page" = fixed behind the whole page; "section" = fills its parent (give the parent position:relative)
     data-strength="1"       0.5 = paler, 1.3 = stronger
     data-shape="spiral"     "spiral" = the yin and yang; "figures" = two figures holding each other in a circle (head, a back
                             that sweeps round the rim, an inner arm and an outer arm), same pace, size and softness
   No images, no libraries. People who switch off motion see one still picture. It stops drawing when the tab is hidden. */
(function () {
  function hex(v, fallback) { var m = /^#?([0-9a-f]{6})$/i.exec(v || ''); var h = m ? m[1] : fallback; return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; }
  function smooth(a, b, x) { x = (x - a) / (b - a); x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); }
  /* "figures": distance (in units of the circle's radius) from a point to one figure. Negative = inside it.
     r, th = the point in polar form; lx, ly = the same point as x and y. The second figure is the first turned half a circle. */
  var TAU = 6.28318531, DEG = 0.01745329;
  function limb(r, th, mid, half, r0, r1, h0, h1) {      // a band along part of a circle, with rounded ends
    var d = th - mid; d -= TAU * Math.round(d / TAU);
    var u = d / half, past = u < -1 ? -1 - u : u > 1 ? u - 1 : 0; u = u < -1 ? -1 : u > 1 ? 1 : u;
    var k = (u + 1) / 2, dc = r - (r0 + (r1 - r0) * k), h = h0 + (h1 - h0) * k, da = past * half * r;
    return Math.sqrt(dc * dc + da * da) - h;
  }
  function join(a, b) { var h = 0.09 - Math.abs(a - b); return (a < b ? a : b) - (h > 0 ? h * h * 2.78 : 0); }   // two parts melt into each other, no crease
  function figure(r, th, lx, ly) {
    // torso and tail: a thick torso on one side of the circle that thins into a tail sweeping round the rim to a point
    var d = th + 94 * DEG; d -= TAU * Math.round(d / TAU);
    var u = d / (74 * DEG), past = u < -1 ? -1 - u : u > 1 ? u - 1 : 0; u = u < -1 ? -1 : u > 1 ? 1 : u;
    var k = (u + 1) / 2, a = k / 0.24; a = a > 1 ? 1 : a; var b = (k - 0.3) / 0.25; b = b < 0 ? 0 : b > 1 ? 1 : b; var c = (k - 0.5) / 0.5; c = c < 0 ? 0 : c;
    var h = (0.105 + 0.1 * a * a * (3 - 2 * a)) * (1 - b * b * (3 - 2 * b)) + 0.072 * (1 - c * c * (3 - 2 * c)) + 0.004;
    var dc = r - (0.98 - h), da = past * 74 * DEG * r, best = Math.sqrt(dc * dc + da * da) - h;
    var hx = lx + 0.65, hy = ly - 0.09, v = Math.sqrt(hx * hx + hy * hy) - 0.19; best = join(best, v);        // the head
    v = limb(r, th, -37.5 * DEG, 87.5 * DEG, 0.46, 0.22, 0.1, 0.07); best = join(best, v);                    // the arm that reaches in to the middle
    v = limb(r, th, 144 * DEG, 26 * DEG, 0.69, 0.92, 0.068, 0.072); best = join(best, v);                     // the arm that reaches round the outside
    return best;
  }
  function start(host) {
    if (host.__flowSpiral) return; host.__flowSpiral = true;
    var A = hex(host.getAttribute('data-color-a'), '778643'), B = hex(host.getAttribute('data-color-b'), 'e2915a'), base = hex(host.getAttribute('data-base'), 'ffffff');
    var speed = parseFloat(host.getAttribute('data-speed')) || 1.3, twist = parseFloat(host.getAttribute('data-twist')) || 1.9;
    var strength = parseFloat(host.getAttribute('data-strength')) || 1, page = (host.getAttribute('data-scope') || 'page') !== 'section';
    var figures = host.getAttribute('data-shape') === 'figures';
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
          if (figures) {
            // the same turning, wandering and breathing as the spiral; only the shape of the two colours differs
            var R = 0.8 * (1 + 0.03 * Math.sin(t * 0.19)), rl = r / R, tl = th + turn + 0.1 * Math.sin(r * 5.5 - t * 0.23);
            var lx = rl * Math.cos(tl), ly = rl * Math.sin(tl);
            var fb = 1 - smooth(-0.09, 0.09, figure(rl, tl, lx, ly)), fa = 1 - smooth(-0.09, 0.09, figure(rl, tl + 3.14159265, -lx, -ly));
            var env = (1 - smooth(0.75, 1.35, r)) * 0.5 * strength, aa = fa * env, ab = fb * env;
            if (aa > 0.7) aa = 0.7; if (ab > 0.7) ab = 0.7;
            d[i] = base[0] + (A[0] - base[0]) * aa + (B[0] - base[0]) * ab;
            d[i + 1] = base[1] + (A[1] - base[1]) * aa + (B[1] - base[1]) * ab;
            d[i + 2] = base[2] + (A[2] - base[2]) * aa + (B[2] - base[2]) * ab;
            d[i + 3] = 255; continue;
          }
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

/* Maine Bodyworks premium layer (Atelier, Dec 19 2026). Runs on top of the site as GoHighLevel's AI studio built it and
   changes no facts. It may run many times (the live site swaps pages without reloading), so every step checks before it acts.
   The flow spiral kit script is joined in front of this file by build-premium.mjs.
   (The large moving logo in the hero was removed for good on Dec 19 2026, Lucas.) */
(function () {
  var mq = function (q) { return window.matchMedia && window.matchMedia(q).matches; };
  var calm = mq('(prefers-reduced-motion: reduce)'), fine = mq('(hover: hover) and (pointer: fine)'), wide = mq('(min-width: 1024px)');
  var hasApp = !!document.querySelector('script[type="module"][src*="/assets/index-"]'); // the live site's own program
  var fresh = document.readyState !== 'complete';
  /* On the live site the page is first plain HTML, then the site's own program takes it over. Until it has, the layer only
     adds class names. Changing words or adding parts earlier makes that program throw the page away and draw it again. */
  var forced = false;
  var taken = function (el) { return !el || Object.keys(el).some(function (k) { return k.indexOf('__react') === 0; }); };
  function settled() {
    if (!hasApp || forced) return true;
    var m = document.querySelectorAll('main a, main button, main p, main img'), f = document.querySelectorAll('footer a');
    return !!m.length && taken(document.querySelector('header a')) && taken(m[m.length - 1]) && taken(f[f.length - 1]);
  }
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
    d.setAttribute('data-shape', 'figures'); // the two figures of their logo, turning as the yin and yang did (Lucas, Dec 19)
    d.setAttribute('data-speed', '1.3'); d.setAttribute('data-twist', '1.9'); d.setAttribute('data-strength', wide ? '1' : '0.9'); // full strength, as in the demo Lucas approved (Dec 19: "not so dull and faded")
    document.body.appendChild(d); document.body.classList.add('pm-flow'); window.AtelierFlowSpiral();
  }
  /* 4. Hero: the one original photo, still (Lucas, Dec 19: no changing photos, nothing that moves with the cursor).
     What remains is the staggered arrival of the words on first load (laptops only). Class names only, so it is safe at once. */
  function hero() {
    var sec = $('main section'); if (!sec || sec.classList.contains('pm-hero')) return;
    var h1 = $('h1', sec), photo = $('.lg\\:col-span-5 > .relative', sec), first = photo && $('img', photo);
    if (!h1 || !photo || !first) return;            // only the home page has this shape
    sec.classList.add('pm-hero');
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
  function early() { eyebrows(); menuGuard(); mapGuard(); if (wide) hero(); if (!settled()) return; labels(); standIns(); }
  function late() { if (!settled()) return; rows(); masks(); numbers(); flow(); }
  function apply() { early(); if (loaded) late(); }
  var t = 0; function queue() { clearTimeout(t); t = setTimeout(apply, 120); }
  function boot() {
    apply();
    if ('MutationObserver' in window) new MutationObserver(queue).observe(document.body, { childList: true, subtree: true });
    var idle = window.requestIdleCallback || function (f) { return setTimeout(f, 300); };
    var go = function () { idle(function () { loaded = true; fresh = false; late(); }); };
    if (loaded) go(); else window.addEventListener('load', go);
    if (!settled()) { var n = 0, iv = setInterval(function () { if (settled() || ++n > 100) { clearInterval(iv); setTimeout(function () { forced = true; apply(); }, 120); } }, 80); }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
