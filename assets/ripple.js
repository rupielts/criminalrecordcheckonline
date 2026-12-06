/* Water ripples on click.
   A real 2D wave-equation simulation (waves spread, interfere, reflect and fade),
   drawn as light and shadow on a small canvas laid over the page.
   Runs only while ripples are visible. Switched off for visitors who prefer reduced motion. */
(function () {
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var cv, ctx, img, px, W, H, S, b1, b2, raf = 0, quiet = 0, src = [], last = 0, acc = 0;
  var DAMP = 0.984;  // how quickly the waves fade (per step)
  var AMP = 40;      // strength of the drop
  var G = 0.042;     // shading strength
  var P = 12;        // wave period in steps: sets the spacing between rings
  var N = 40;        // length of the drop in steps: sets how many rings
  var TPS = 50;       // simulation steps per second: sets how fast the rings travel (lower = slower)

  function make() {
    var vw = innerWidth, vh = innerHeight;
    S = Math.max(4, Math.ceil(Math.max(vw, vh) / 480));
    W = Math.ceil(vw / S) + 2;
    H = Math.ceil(vh / S) + 2;
    cv = document.createElement('canvas');
    cv.width = W;
    cv.height = H;
    cv.setAttribute('aria-hidden', 'true');
    cv.style.cssText = 'position:fixed;left:0;top:0;width:' + W * S + 'px;height:' + H * S +
      'px;pointer-events:none;z-index:2147483000';
    document.body.appendChild(cv);
    ctx = cv.getContext('2d');
    img = ctx.createImageData(W, H);
    px = img.data;
    b1 = new Float32Array(W * H);
    b2 = new Float32Array(W * H);
  }

  function inject() {
    for (var k = src.length - 1; k >= 0; k--) {
      var s = src[k], t = s.t++;
      if (t >= N) { src.splice(k, 1); continue; }
      var a = AMP * Math.sin(Math.PI * t / N) * Math.sin(2 * Math.PI * t / P);
      var i = s.y * W + s.x;
      b1[i] += a;
      b1[i - 1] += a * 0.5; b1[i + 1] += a * 0.5;
      b1[i - W] += a * 0.5; b1[i + W] += a * 0.5;
    }
  }

  function step() {
    var x, y, i, n, t;
    for (y = 1; y < H - 1; y++) {
      i = y * W + 1;
      for (x = 1; x < W - 1; x++, i++) {
        n = (b1[i - 1] + b1[i + 1] + b1[i - W] + b1[i + W]) * 0.5 - b2[i];
        b2[i] = n * DAMP;
      }
    }
    t = b1; b1 = b2; b2 = t;
  }

  function render() {
    var x, y, i, p, dx, dy, s, a, m = 0;
    for (y = 1; y < H - 1; y++) {
      for (x = 1; x < W - 1; x++) {
        i = y * W + x;
        dx = b1[i + 1] - b1[i - 1];
        dy = b1[i + W] - b1[i - W];
        s = (dx * 0.6 + dy * 0.8) * G;   // light comes from the top left
        p = i << 2;
        if (s > 0) {
          a = s > 1 ? 1 : s;
          px[p] = 255; px[p + 1] = 255; px[p + 2] = 255; px[p + 3] = a * 150;
        } else {
          a = s < -1 ? 1 : -s;
          px[p] = 16; px[p + 1] = 52; px[p + 2] = 104; px[p + 3] = a * 115;
        }
        a = b1[i]; if (a < 0) a = -a; if (a > m) m = a;
      }
    }
    ctx.putImageData(img, 0, 0);
    quiet = m < 0.25 ? quiet + 1 : 0;
  }

  function stop() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0; quiet = 0; last = 0; acc = 0;
    if (ctx) ctx.clearRect(0, 0, W, H);
    if (b1) { b1.fill(0); b2.fill(0); }
  }

  function frame(now) {
    if (!last) last = now;
    var dt = now - last;
    if (dt > 50) dt = 50;            // avoid a jump after the tab was in the background
    last = now;
    acc += dt * TPS / 1000;          // steps are timed by the clock, so speed is the same on any screen
    var n = acc | 0;
    acc -= n;
    for (var q = 0; q < n; q++) { inject(); step(); }
    if (n) render();
    if (quiet > 25 && !src.length) { stop(); return; }
    raf = requestAnimationFrame(frame);
  }

  addEventListener('pointerdown', function (e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (!cv) make();
    var x = Math.floor(e.clientX / S), y = Math.floor(e.clientY / S);
    x = x < 2 ? 2 : x > W - 3 ? W - 3 : x;
    y = y < 2 ? 2 : y > H - 3 ? H - 3 : y;
    src.push({ x: x, y: y, t: 0 });
    quiet = 0;
    if (!raf) raf = requestAnimationFrame(frame);
  }, { passive: true, capture: true });

  addEventListener('resize', function () {
    if (!cv) return;
    stop();
    if (cv.parentNode) cv.parentNode.removeChild(cv);
    cv = null; src = [];
  });
})();
