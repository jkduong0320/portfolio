/* Jaden's star avatar: the mark, the dither sphere behind it, and eyes that
   follow the cursor. Mount it by putting data-jdav on any element; the page
   sizes and positions that element, this file fills it.

   One instance per [data-jdav] on the page, so nothing here uses an id. */
(function(){
  'use strict';

  var STAR = 'M 36.63 41.73 C 36.63 41.73 35.92 41.20 33.22 38.97 C 30.48 37.02 26.13 34.35 '+
    '22.00 33.75 C 17.92 32.92 12.92 33.95 9.69 34.87 C 6.39 36.05 5.54 36.31 5.54 36.31 C 5.54 '+
    '36.31 6.07 35.60 8.30 32.89 C 10.25 30.16 12.92 25.81 13.52 21.68 C 14.35 17.59 13.32 12.60 '+
    '12.40 9.36 C 11.21 6.07 10.96 5.22 10.96 5.22 C 10.96 5.22 11.67 5.74 14.37 7.98 C 17.11 '+
    '9.93 21.46 12.60 25.59 13.19 C 29.68 14.03 34.67 12.99 37.91 12.07 C 41.21 10.89 42.06 '+
    '10.63 42.06 10.63 C 42.06 10.63 41.53 11.34 39.30 14.05 C 37.34 16.78 34.67 21.13 34.08 '+
    '25.27 C 33.24 29.35 34.28 34.35 35.19 37.58 C 36.38 40.88 36.63 41.73 36.63 41.73 ZM 36.63 41.73';

  /* eye geometry, in the star's own 48x48 space */
  var EX = [21.18, 26.98], CY = 24.09, RX = 1.80, RY = 5.39, K = RX * 4 / 3;

  /* a filled oval, drawn as two cubics so it can bow sideways without the
     corners moving. bow shifts only the control points, which bends it. */
  function eye(x, bow){
    var t = (CY - RY).toFixed(2), b = (CY + RY).toFixed(2),
        r = (x + K + bow).toFixed(2), l = (x - K + bow).toFixed(2), c = x.toFixed(2);
    return 'M' + c + ' ' + t +
           'C' + r + ' ' + t + ' ' + r + ' ' + b + ' ' + c + ' ' + b +
           'C' + l + ' ' + b + ' ' + l + ' ' + t + ' ' + c + ' ' + t + 'Z';
  }

  var NS = 'http://www.w3.org/2000/svg';
  function svgEl(name, attrs){
    var n = document.createElementNS(NS, name);
    for(var k in attrs) n.setAttribute(k, attrs[k]);
    return n;
  }

  function build(host){
    var cv = document.createElement('canvas');
    cv.setAttribute('aria-hidden', 'true');

    var svg = svgEl('svg', {viewBox:'0 0 48 48', 'aria-hidden':'true'});
    var outer = svgEl('g', {transform:'translate(24.08 24.09) scale(1.226) translate(-24.08 -24.09)'});
    var tilt  = svgEl('g', {transform:'translate(0.28 0.62) rotate(-22 23.8 23.47)'});
    tilt.appendChild(svgEl('path', {fill:'var(--ink)', stroke:'var(--ink)', 'stroke-width':'2.4',
      'stroke-linejoin':'round', 'stroke-linecap':'round', d:STAR}));
    outer.appendChild(tilt);

    var eyes = svgEl('g', {'class':'jdav-eyes', fill:'var(--void)', stroke:'none'});
    var paths = EX.map(function(x){
      var p = svgEl('path', {d: eye(x, 0)});
      eyes.appendChild(p);
      return p;
    });
    outer.appendChild(eyes);
    svg.appendChild(outer);

    host.appendChild(cv);
    host.appendChild(svg);
    return {cv:cv, eyes:eyes, paths:paths};
  }

  /* a ball of points, spun slowly: densest through the middle, dissolving at the rim */
  function sphere(cv, reduce){
    var ctx = cv.getContext('2d');
    if(!ctx) return;
    var DPR = Math.min(window.devicePixelRatio || 1, 2), N = 2300, pts = [];
    for(var i = 0; i < N; i++){
      var u = Math.random() * 2 - 1, th = Math.random() * Math.PI * 2,
          rr = Math.pow(Math.random(), 0.62);
      if(Math.random() > 1.08 - Math.pow(rr, 2.2)){ i--; continue; }
      var s2 = Math.sqrt(1 - u * u);
      pts.push([Math.cos(th) * s2 * rr, u * rr, Math.sin(th) * s2 * rr]);
    }
    var TILT = -0.34, ct = Math.cos(TILT), st = Math.sin(TILT),
        W = 0, H = 0, RAD = 0, ang = 0, raf = 0, vis = true;

    function size(){
      var r = cv.getBoundingClientRect();
      W = Math.max(1, Math.round(r.width)); H = Math.max(1, Math.round(r.height));
      cv.width = W * DPR; cv.height = H * DPR; RAD = Math.min(W, H) * 0.47;
    }
    function frame(){
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.clearRect(0, 0, W, H);
      var ca = Math.cos(ang), sa = Math.sin(ang);
      for(var i = 0; i < N; i++){
        var p = pts[i], X = p[0] * ca + p[2] * sa, Z = -p[0] * sa + p[2] * ca;
        var Y = p[1] * ct - Z * st, Z2 = p[1] * st + Z * ct, d = (Z2 + 1) / 2;
        var s = 0.55 + d * 1.25;
        ctx.fillStyle = d > 0.45 ? '#ededee' : '#9a9aa2';
        ctx.fillRect(W / 2 + X * RAD - s / 2, H / 2 + Y * RAD - s / 2, s, s);
      }
      if(!reduce && vis){ ang += 0.0016; raf = requestAnimationFrame(frame); } else raf = 0;
    }
    size();
    if(reduce) frame(); else raf = requestAnimationFrame(frame);
    window.addEventListener('resize', function(){ size(); if(!raf) frame(); });
    if(window.IntersectionObserver) new IntersectionObserver(function(e){
      vis = e[0].isIntersecting;
      if(vis && !raf && !reduce) raf = requestAnimationFrame(frame);
      else if(!vis && raf){ cancelAnimationFrame(raf); raf = 0; }
    }, {threshold:0}).observe(cv);
  }

  /* eyes track the cursor and bow with it; straight when he looks at you */
  function track(host, parts, reduce){
    var MAXX = 1.35, MAXY = 1.05, BOW = 2.3, lock = false, r2 = 0;
    function draw(dx, dy, bow){
      parts.paths.forEach(function(p, i){ p.setAttribute('d', eye(EX[i], bow)); });
      parts.eyes.setAttribute('transform', 'translate(' + dx.toFixed(2) + ' ' + dy.toFixed(2) + ')');
    }
    draw(0, 0, 0);
    if(!window.matchMedia || !matchMedia('(pointer:fine)').matches) return;
    if(!reduce) window.addEventListener('pointermove', function(e){
      if(lock || r2) return;
      r2 = requestAnimationFrame(function(){
        r2 = 0;
        var b = host.getBoundingClientRect(),
            dx = e.clientX - (b.left + b.width / 2), dy = e.clientY - (b.top + b.height / 2),
            d = Math.hypot(dx, dy) || 1, reach = Math.min(1, d / 420), ux = dx / d, uy = dy / d;
        draw(ux * MAXX * reach, uy * MAXY * reach, ux * BOW * reach);
      });
    }, {passive:true});
    function look(on){
      lock = on; host.classList.toggle('look', on);
      if(on) draw(0, 0, 0);
    }
    host.addEventListener('pointerenter', function(){ look(true); });
    host.addEventListener('pointerleave', function(){ look(false); });
    host.addEventListener('focus', function(){ look(true); });
    host.addEventListener('blur', function(){ look(false); });
  }

  function init(){
    var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches;
    [].forEach.call(document.querySelectorAll('[data-jdav]'), function(host){
      if(host.dataset.jdavReady) return;
      host.dataset.jdavReady = '1';
      var parts = build(host);
      sphere(parts.cv, reduce);
      track(host, parts, reduce);
    });
  }

  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
