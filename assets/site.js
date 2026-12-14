/* Site behaviour: click alerts, analytics events, menus and the phone Apply/Call bar. */
(function () {
  var d = document, w = window;

  var yr = d.getElementById('yr');
  if (yr) yr.textContent = new Date().getFullYear();

  /* Events for Google Tag Manager: apply_click, phone_click, directions_click */
  w.dataLayer = w.dataLayer || [];
  function push(o) { try { w.dataLayer.push(o); } catch (e) {} }
  function where(a) {
    if (a.closest('.sticky-cta')) return 'sticky_bar';
    if (a.closest('.hero')) return 'hero';
    if (a.closest('.cta2')) return 'bottom_band';
    if (a.closest('.fp-box')) return 'fingerprint_box';
    if (a.closest('header')) return 'header';
    if (a.closest('footer')) return 'footer';
    return 'content';
  }
  d.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a') : null;
    if (!a) return;
    var href = a.getAttribute('href') || '';
    var info = { click_location: where(a), page_path: location.pathname };
    if (a.hasAttribute('data-track')) {
      /* Email alert to info@surreyfingerprint.com (handled by /api/click) */
      try {
        var data = JSON.stringify({ page: location.pathname, ref: d.referrer || '', t: Date.now() });
        navigator.sendBeacon('/api/click', new Blob([data], { type: 'application/json' }));
      } catch (err) {}
      info.event = 'apply_click'; push(info);
    } else if (href.indexOf('tel:') === 0) {
      info.event = 'phone_click'; push(info);
    } else if (a.hasAttribute('data-directions')) {
      info.event = 'directions_click'; push(info);
    }
  }, true);

  /* Mobile menu */
  var mb = d.querySelector('.menu-btn'), nav = d.querySelector('nav.main');
  if (mb && nav) {
    mb.addEventListener('click', function () {
      var o = nav.classList.toggle('open');
      mb.setAttribute('aria-expanded', String(o));
    });
    d.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('open')) {
        nav.classList.remove('open'); mb.setAttribute('aria-expanded', 'false'); mb.focus();
      }
    });
  }

  /* Provinces dropdown */
  var dd = d.querySelector('.dd'), ddb = dd && dd.querySelector('.dd-btn');
  if (ddb) {
    var setDD = function (o) { dd.classList.toggle('open', o); ddb.setAttribute('aria-expanded', String(o)); };
    ddb.addEventListener('click', function (e) { e.stopPropagation(); setDD(!dd.classList.contains('open')); });
    d.addEventListener('click', function (e) { if (!dd.contains(e.target)) setDD(false); });
    d.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && dd.classList.contains('open')) { setDD(false); ddb.focus(); }
    });
  }

  /* Apply / Call bar on phones: shows once the first button has scrolled away,
     hides again near the bottom button band and the footer. */
  var bar = d.querySelector('.sticky-cta');
  if (bar && 'IntersectionObserver' in w) {
    var links = bar.querySelectorAll('a');
    var st = { past: false, band: false, foot: false, quiet: false };
    var show = function () {
      var on = st.past && !st.band && !st.foot && !st.quiet;
      bar.classList.toggle('show', on);
      bar.setAttribute('aria-hidden', on ? 'false' : 'true');
      for (var i = 0; i < links.length; i++) links[i].tabIndex = on ? 0 : -1;
    };
    var rows = [].filter.call(d.querySelectorAll('main .cta-row'), function (r) { return !r.closest('.cta2'); });
    if (rows[0]) {
      new IntersectionObserver(function (es) {
        var en = es[es.length - 1];
        st.past = !en.isIntersecting && en.boundingClientRect.top < 0;
        show();
      }).observe(rows[0]);
    } else {
      var onScroll = function () { st.past = (w.scrollY || w.pageYOffset) > 300; show(); };
      w.addEventListener('scroll', onScroll, { passive: true });
      onScroll();
    }
    var watch = function (el, key) {
      if (!el) return;
      new IntersectionObserver(function (es) { st[key] = es[es.length - 1].isIntersecting; show(); }).observe(el);
    };
    watch(d.querySelector('.cta2'), 'band');
    watch(d.querySelector('footer'), 'foot');
    /* Stay out of the way where we advise fingerprints instead of applying online */
    var quietEls = d.querySelectorAll('.fp-box,.no-bar');
    if (quietEls.length) {
      var seen = [];
      var qo = new IntersectionObserver(function (es) {
        es.forEach(function (en) {
          var i = seen.indexOf(en.target);
          if (en.isIntersecting && i < 0) seen.push(en.target);
          if (!en.isIntersecting && i >= 0) seen.splice(i, 1);
        });
        st.quiet = seen.length > 0;
        show();
      });
      for (var q = 0; q < quietEls.length; q++) qo.observe(quietEls[q]);
    }
  }
})();
