/* Premonly — site behaviour. No analytics, no ad pixels, no third-party requests. */
(function () {
  'use strict';
  var C = window.PREMONLY_SITE || {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---- config: Discord link, support email, starting price ---- */
  var okDiscord = /^https:\/\/(discord\.gg|discord\.com)\//;
  var discord = (typeof C.discordUrl === 'string' && okDiscord.test(C.discordUrl)) ? C.discordUrl : null;
  if (discord) $$('a[data-discord]').forEach(function (a) { a.href = discord; });
  var mail = (typeof C.supportEmail === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(C.supportEmail)) ? C.supportEmail : null;
  if (mail) $$('a[data-mail]').forEach(function (a) {
    a.href = 'mailto:' + mail;
    if (a.hasAttribute('data-mail-text')) a.textContent = mail;
  });
  var sp = C.startingPrice || {};
  var amount = Number(sp.amount);
  if (sp.confirmed === true && isFinite(amount) && amount > 0) {
    var symbol = sp.currency === 'USD' || !sp.currency ? '$' : '';
    var text = symbol + amount.toLocaleString('en-US', { maximumFractionDigits: 0 }) + (symbol ? '' : ' ' + sp.currency);
    $$('[data-start-price]').forEach(function (el) { el.textContent = text; });
  } else {
    // Unconfirmed price: hide every price callout rather than show a number that may be wrong.
    $$('[data-price-block]').forEach(function (el) { el.hidden = true; });
  }
  var com = C.community || {};
  if (com.confirmed === true && Number.isInteger(com.members) && com.members > 0) {
    $$('[data-members]').forEach(function (el) { el.textContent = com.members.toLocaleString('en-US') + '+'; });
  } else {
    $$('[data-members-block]').forEach(function (el) { el.hidden = true; });
  }
  $$('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });

  /* ---- optional notice bar (off unless enabled in site-config.js) ---- */
  var N = C.notice || {}, bar = $('#noticeBar'), gone = false;
  try { gone = sessionStorage.getItem('pm_notice') === '1'; } catch (e) {}
  if (bar && N.enabled === true && typeof N.text === 'string' && N.text.trim() && !gone) {
    $('#noticeText').textContent = N.text.trim();
    var nl = $('#noticeLink');
    if (nl && N.linkText && typeof N.url === 'string' && (N.url.charAt(0) === '/' || okDiscord.test(N.url))) {
      nl.textContent = N.linkText + ' →'; nl.href = N.url; nl.hidden = false;
    }
    bar.hidden = false;
    $('#noticeClose').addEventListener('click', function () {
      bar.hidden = true;
      try { sessionStorage.setItem('pm_notice', '1'); } catch (e) {}
    });
  }

  /* ---- mobile menu ---- */
  var btn = $('#menuBtn'), nav = $('#mobileNav');
  if (btn && nav) {
    var setMenu = function (open) {
      btn.setAttribute('aria-expanded', String(open));
      btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      nav.hidden = !open;
    };
    btn.addEventListener('click', function () { setMenu(btn.getAttribute('aria-expanded') !== 'true'); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { setMenu(false); btn.focus(); } });
    $$('a', nav).forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
    window.addEventListener('resize', function () { if (window.innerWidth > 980) setMenu(false); });
  }

  /* ---- screenshot lightbox (native <dialog>) ---- */
  var dlg = $('#lightbox');
  if (dlg && typeof dlg.showModal === 'function') {
    var img = $('img', dlg), cap = $('.lb-cap', dlg), lastFocus = null;
    $$('[data-shot]').forEach(function (b) {
      b.addEventListener('click', function () {
        lastFocus = b;
        img.src = b.getAttribute('data-shot');
        img.alt = b.getAttribute('data-alt') || '';
        cap.textContent = b.getAttribute('data-cap') || '';
        dlg.showModal();
      });
    });
    var closeLb = function () { dlg.close(); };
    $('.lb-close', dlg).addEventListener('click', closeLb);
    dlg.addEventListener('click', function (e) { if (e.target === dlg) closeLb(); });
    dlg.addEventListener('close', function () { img.removeAttribute('src'); if (lastFocus) lastFocus.focus({ preventScroll: true }); });
  } else {
    // very old browsers: open the screenshot itself
    $$('[data-shot]').forEach(function (b) {
      b.addEventListener('click', function () { window.open(b.getAttribute('data-shot'), '_blank', 'noopener'); });
    });
  }

  /* ---- reviews filter (progressive enhancement: everything is visible without JS) ---- */
  var filters = $$('.filter');
  if (filters.length) {
    var groups = $$('.review-group');
    var apply = function (key) {
      filters.forEach(function (f) { f.setAttribute('aria-pressed', String(f.getAttribute('data-filter') === key)); });
      groups.forEach(function (g) { g.hidden = !(key === 'all' || g.getAttribute('data-group') === key); });
    };
    filters.forEach(function (f) { f.addEventListener('click', function () { apply(f.getAttribute('data-filter')); }); });
    var h = (location.hash || '').replace('#', '');
    if (h && groups.some(function (g) { return g.getAttribute('data-group') === h; })) apply(h);
  }

  /* ---- carousels: hero phone (class toggle) and customer-vouch slideshow (scroll-snap) ---- */
  var reduceMq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false, addEventListener: function () {} };
  var INTERVAL = 7000;

  function makeCarousel(root, count, go, current) {
    var prev = $('[data-prev]', root), next = $('[data-next]', root), tog = $('[data-toggle]', root);
    var dots = $$('.cdots button', root);
    var userPaused = false, hover = false, focus = false, visible = true, timer = null;

    function setDots(i) { dots.forEach(function (d, k) { if (k === i) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current'); }); }
    function show(i, manual) {
      i = (i + count) % count; go(i); setDots(i);
      if (manual) restart();
    }
    function shouldRun() { return !reduceMq.matches && !userPaused && !hover && !focus && visible && !document.hidden; }
    function stop() { if (timer) { clearInterval(timer); timer = null; } }
    function start() { stop(); if (shouldRun()) timer = setInterval(function () { show(current() + 1); }, INTERVAL); }
    function restart() { start(); }

    if (prev) prev.addEventListener('click', function () { show(current() - 1, true); });
    if (next) next.addEventListener('click', function () { show(current() + 1, true); });
    dots.forEach(function (d, k) { d.addEventListener('click', function () { show(k, true); }); });

    function syncToggle() {
      if (!tog) return;
      tog.hidden = reduceMq.matches;                         // no auto-advance at all when the visitor prefers reduced motion
      var label = root.getAttribute('data-carousel') === 'phone' ? 'automatic rotation' : 'automatic slideshow';
      tog.setAttribute('aria-pressed', String(userPaused));
      tog.setAttribute('aria-label', (userPaused ? 'Resume ' : 'Pause ') + label);
      root.classList.toggle('is-paused', userPaused);
    }
    if (tog) tog.addEventListener('click', function () { userPaused = !userPaused; syncToggle(); start(); });
    syncToggle();

    root.addEventListener('mouseenter', function () { hover = true; stop(); });
    root.addEventListener('mouseleave', function () { hover = false; start(); });
    root.addEventListener('focusin', function () { focus = true; stop(); });
    root.addEventListener('focusout', function () { focus = false; start(); });
    document.addEventListener('visibilitychange', start);
    if (reduceMq.addEventListener) reduceMq.addEventListener('change', function () { syncToggle(); start(); });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) { visible = en[0].isIntersecting; start(); }, { threshold: 0.25 }).observe(root);
    }
    start();
    return { show: show, setDots: setDots };
  }

  // --- hero phone
  $$('[data-carousel="phone"]').forEach(function (root) {
    var shots = $$('.ph-slides [data-slide]', root), quotes = $$('.ph-quotes [data-slide]', root), idx = 0;
    var c = makeCarousel(root, shots.length, function (i) {
      idx = i;
      shots.forEach(function (el, k) { el.classList.toggle('is-active', k === i); });
      quotes.forEach(function (el, k) { el.classList.toggle('is-active', k === i); });
    }, function () { return idx; });
    // touch swipe on the phone (horizontal only; vertical page scrolling is untouched)
    var sx = null, sy = null, ph = $('.phone', root);
    if (ph) {
      ph.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
      ph.addEventListener('touchend', function (e) {
        if (sx === null) return;
        var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy; sx = null;
        if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.5) c.show(idx + (dx < 0 ? 1 : -1), true);
      }, { passive: true });
    }
  });

  // --- vouch slideshow (native scroll-snap = native touch swipe; buttons/keys/dots scroll the strip only)
  $$('[data-carousel="vouch"]').forEach(function (root) {
    var vp = $('.vouch-viewport', root), cards = $$('.vouch-track > .t-card', root), countEl = $('[data-count]', root), idx = 0;
    var pad = function () { return parseFloat(getComputedStyle(vp).paddingLeft) || 0; };
    function maxLeft() { return vp.scrollWidth - vp.clientWidth; }
    function setIdx(i) { idx = i; if (countEl) countEl.textContent = (i + 1) + ' / ' + cards.length; }
    var c = makeCarousel(root, cards.length, function (i) {
      setIdx(i);
      var left = Math.min(Math.max(cards[i].offsetLeft - pad(), 0), maxLeft());
      vp.scrollTo({ left: left, behavior: reduceMq.matches ? 'auto' : 'smooth' });
    }, function () { return idx; });
    var raf = null;
    vp.addEventListener('scroll', function () {
      if (raf) return;
      raf = requestAnimationFrame(function () {
        raf = null;
        var best = 0, bd = Infinity, sl = vp.scrollLeft;
        if (sl >= maxLeft() - 2) best = cards.length - 1;
        else cards.forEach(function (cd, k) { var d = Math.abs(cd.offsetLeft - pad() - sl); if (d < bd) { bd = d; best = k; } });
        if (best !== idx) { setIdx(best); c.setDots(best); }
      });
    }, { passive: true });
    vp.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight' && idx < cards.length - 1) { e.preventDefault(); c.show(idx + 1, true); }
      else if (e.key === 'ArrowLeft' && idx > 0) { e.preventDefault(); c.show(idx - 1, true); }
    });
  });

  /* ---- intro video: YouTube privacy-enhanced embed. Default = loads only after the visitor presses play
         (nothing is requested from YouTube before that). Set video.autoplayOnLoad:true in site-config.js to
         attempt muted autoplay on load instead (see OWNER_CONFIRMATION_REQUIRED.md: consent trade-off). ---- */
  $$('[data-video]').forEach(function (box) {
    var id = box.getAttribute('data-id') || '';
    var V = C.video || {};
    var frame = $('.video-frame', box), poster = $('[data-video-poster]', box);
    var noteClick = $('[data-video-note-click]', box), noteAuto = $('[data-video-note-auto]', box);
    if (!frame || !poster || !/^[\w-]{11}$/.test(id)) return;
    var auto = V.autoplayOnLoad === true;
    if (auto && noteClick && noteAuto) { noteClick.hidden = true; noteAuto.hidden = false; }
    var loaded = false;
    function load() {
      if (loaded) return; loaded = true;
      var f = document.createElement('iframe');
      f.src = 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&mute=1&playsinline=1&controls=1&loop=1&playlist=' + id + '&rel=0';
      f.title = 'Premonly introduction video';
      f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
      f.setAttribute('allowfullscreen', '');
      f.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
      frame.appendChild(f);   // poster stays underneath as the fallback if the player cannot load
    }
    poster.addEventListener('click', function (e) { e.preventDefault(); load(); });
    if (auto) {
      if ('IntersectionObserver' in window) {
        var io = new IntersectionObserver(function (en) { if (en[0].isIntersecting) { io.disconnect(); load(); } }, { rootMargin: '200px' });
        io.observe(frame);
      } else load();
    }
  });
})();
