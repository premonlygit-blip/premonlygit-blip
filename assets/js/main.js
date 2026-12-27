/* Premonly — site behaviour. No ad pixels. Google Analytics 4 exists in this file but stays OFF (no request, no cookie, no banner) unless
   site-config.js carries analytics.measurementId; even then it loads only after the visitor presses Accept. */
(function () {
  'use strict';
  var C = window.PREMONLY_SITE || {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---- seasonal extras with an end date (e.g. the Christmas hat on the logo) disappear by themselves after data-until ---- */
  $$('[data-until]').forEach(function (el) { var t = Date.parse(el.getAttribute('data-until')); if (t && Date.now() > t && el.parentNode) el.parentNode.removeChild(el); });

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
      if (open) { var hb = document.querySelector('.site-header').getBoundingClientRect().bottom; document.documentElement.style.setProperty('--hdr', Math.max(0, Math.round(hb)) + 'px'); }
      document.documentElement.classList.toggle('menu-open', open);   // v6: full-screen sheet, page scroll locked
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
  var INTERVAL = 7000;          // customer-vouch slideshow (long quotes need reading time)
  var PHONE_INTERVAL = 4200;    // hero phone: quicker, slideshow-style

  function makeCarousel(root, count, go, current, interval) {
    var every = interval || INTERVAL;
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
    function start() { stop(); if (shouldRun()) timer = setInterval(function () { show(current() + 1); }, every); }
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
    }, function () { return idx; }, PHONE_INTERVAL);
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

  /* ---- videos: YouTube privacy-enhanced embeds (youtube-nocookie.com).
         With site-config video.autoplayOnLoad:true every video loads as the visitor scrolls near it and starts MUTED with no
         play step (browsers do not allow sound without a tap), plus a "Tap for sound" button. With the flag off, every
         video loads only after the visitor presses play, so nothing is requested from YouTube before that. ---- */
  $$('[data-video]').forEach(function (box) {
    var id = box.getAttribute('data-id') || '';
    var V = C.video || {};
    var frame = $('.video-frame', box), poster = $('[data-video-poster]', box);
    var noteClick = $('[data-video-note-click]', box), noteAuto = $('[data-video-note-auto]', box);
    if (!frame || !poster || !/^[\w-]{11}$/.test(id)) return;
    var auto = V.autoplayOnLoad === true;
    var title = box.getAttribute('data-title') || 'Video';
    var YT = 'https://www.youtube-nocookie.com';
    if (auto) {
      box.classList.add('is-auto');
      if (noteClick && noteAuto) { noteClick.hidden = true; noteAuto.hidden = false; }
      var pimg = $('img', poster), ap = box.getAttribute('data-auto-poster');
      if (pimg && ap) pimg.src = ap;                       // same poster without the play button: nothing to press
      poster.setAttribute('aria-label', 'The ' + title + ' video is loading. Watch on YouTube');
    }
    var loaded = false, player = null;
    function load() {
      if (loaded) return; loaded = true;
      var f = document.createElement('iframe');
      var q = auto ? 'autoplay=1&mute=1&playsinline=1&controls=1&loop=1&playlist=' + id + '&rel=0&enablejsapi=1&origin=' + encodeURIComponent(location.origin)
                   : 'autoplay=1&playsinline=1&controls=1&rel=0';
      f.src = YT + '/embed/' + id + '?' + q;
      f.title = title + ' video';
      f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
      f.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
      frame.appendChild(f);   // poster stays underneath as the fallback if the player cannot load
      player = f;
      if (auto) addSound(f);
    }
    // "Tap for sound": a click on our own button is the user gesture the browser needs to un-mute the embedded player
    function addSound(f) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'v-sound'; b.setAttribute('data-sound', '');
      b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M17 9.5a4 4 0 010 5M19.5 7a8 8 0 010 10"/></svg><span>Tap for sound</span>';
      b.setAttribute('aria-label', 'Turn on sound for the ' + title + ' video');
      b.addEventListener('click', function () {
        var send = function (func, args) { try { f.contentWindow.postMessage(JSON.stringify({ event: 'command', func: func, args: args || [] }), YT); } catch (e) {} };
        send('unMute'); send('setVolume', [100]); send('playVideo');
        b.remove();
      });
      frame.appendChild(b);
    }
    poster.addEventListener('click', function (e) { e.preventDefault(); load(); });
    if (auto) {
      if ('IntersectionObserver' in window) {
        var io = new IntersectionObserver(function (en) { if (en[0].isIntersecting) { io.disconnect(); load(); } }, { rootMargin: '150px' });
        io.observe(frame);
      } else load();
    }
  });

  /* ---- "Starting at" button: opens a small menu with the one action (Proceed to purchase -> official Discord ticket).
         Mouse: opens on hover. Touch / keyboard: tap or Enter toggles. Esc, outside click and leaving close it. ---- */
  $$('[data-price-pop]').forEach(function (pop) {
    var btn = $('[data-price-btn]', pop), menu = $('[data-price-menu]', pop);
    if (!btn || !menu) return;
    var hoverMode = !!(window.matchMedia && window.matchMedia('(hover:hover) and (pointer:fine)').matches), tOpen = null, tClose = null;
    function set(open) {
      pop.classList.toggle('is-open', open);
      btn.setAttribute('aria-expanded', String(open));
      document.documentElement.classList.toggle('price-open', open);           // hides the mobile sticky bar while the menu is open
      if (open) setTimeout(function () {                                       // make sure the whole menu is on screen
        var r = menu.getBoundingClientRect(), over = r.bottom - (window.innerHeight - 16);
        if (over > 0) window.scrollBy({ top: over, behavior: reduceMq.matches ? 'auto' : 'smooth' });
      }, 60);
    }
    var isOpen = function () { return pop.classList.contains('is-open'); };
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      if (hoverMode && e.detail > 0) set(true);                                // a mouse click on a hover menu keeps it open
      else set(!isOpen());
    });
    if (hoverMode) {
      pop.addEventListener('pointerenter', function () { clearTimeout(tClose); tOpen = setTimeout(function () { set(true); }, 90); });
      pop.addEventListener('pointerleave', function () { clearTimeout(tOpen); tClose = setTimeout(function () { if (!pop.contains(document.activeElement) || document.activeElement === btn) set(false); }, 260); });
    }
    document.addEventListener('click', function (e) { if (!pop.contains(e.target)) set(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && isOpen()) { set(false); btn.focus(); } });
    pop.addEventListener('focusout', function (e) { if (isOpen() && e.relatedTarget && !pop.contains(e.relatedTarget)) set(false); });
  });

  /* ---- Discord community banner: dismissible for the session ---- */
  $$('[data-dc-banner]').forEach(function (b) {
    var gone = false;
    try { gone = sessionStorage.getItem('pm_dc_banner') === '1'; } catch (e) {}
    if (gone) { b.hidden = true; return; }
    var x = $('.dc-close', b);
    if (x) x.addEventListener('click', function () {
      b.classList.add('is-gone');
      setTimeout(function () { b.hidden = true; }, 320);
      try { sessionStorage.setItem('pm_dc_banner', '1'); } catch (e) {}
    });
  });

  /* ---- premium motion layer (all of it is optional polish; the site is complete without it) ---- */
  var finePointer = !!(window.matchMedia && window.matchMedia('(hover:hover) and (pointer:fine)').matches);
  var motionOK = !reduceMq.matches;

  // header: deepen on scroll + reading-progress line
  (function () {
    var hdr = $('.site-header'); if (!hdr) return;
    var bar = null, ticking = false;
    if (motionOK) { bar = document.createElement('span'); bar.className = 'scroll-progress'; bar.setAttribute('aria-hidden', 'true'); hdr.appendChild(bar); }
    function upd() {
      ticking = false;
      var y = window.pageYOffset || document.documentElement.scrollTop || 0;
      hdr.classList.toggle('is-scrolled', y > 8);
      if (bar) { var h = document.documentElement.scrollHeight - window.innerHeight; bar.style.setProperty('--sp', h > 0 ? Math.min(1, y / h).toFixed(4) : 0); }
    }
    window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(upd); } }, { passive: true });
    upd();
  })();

  // scroll reveal: sections and cards ease in once as they enter the viewport
  (function () {
    if (!motionOK || !('IntersectionObserver' in window)) return;
    var sel = '.sec-head,.page-head .wrap>*,.card,.step,.panel,.t-step,.callout,.official-warning,.final-card,.video-wrap,.featured-card,.mini-row,.stat,' +
              'details.faq,.trust li,.disclaimer-bar,.vouch,.review-group>h2,.review-group>p,.review-grid .t-card,.home-reviews .t-card';
    var els = $$(sel).filter(function (el) { return !el.closest('.hero') && !el.closest('.vouch-track') && !el.closest('.featured-card .fs-video') ; });
    if (!els.length) return;
    document.documentElement.classList.add('rv');
    var counts = new Map();
    els.forEach(function (el) {
      var p = el.parentElement, n = counts.get(p) || 0; counts.set(p, n + 1);
      el.style.setProperty('--rd', Math.min(n, 5) * 80 + 'ms');
      el.classList.add('reveal');
    });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var el = en.target; io.unobserve(el); el.classList.add('is-in');
        setTimeout(function () { el.classList.remove('reveal', 'is-in'); el.style.removeProperty('--rd'); }, 1300);   // hand transitions back to hover styles
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    els.forEach(function (el) { io.observe(el); });
    var showAll = function () { els.forEach(function (el) { el.classList.add('is-in'); }); };
    window.addEventListener('beforeprint', showAll);
    setTimeout(function () {     // safety net: never leave content hidden if observation is throttled
      els.forEach(function (el) { var r = el.getBoundingClientRect(); if (r.top < window.innerHeight && r.bottom > 0) el.classList.add('is-in'); });
    }, 3500);
  })();

  // cursor spotlight on cards (fine pointers only)
  (function () {
    if (!finePointer || !motionOK) return;
    var cards = $$('.card,.step,.t-card,.panel,.stat').filter(function (el) { return !el.closest('.vouch-track'); });
    cards.forEach(function (el) { el.classList.add('spot'); });
    document.addEventListener('pointermove', function (e) {
      var el = e.target.closest && e.target.closest('.spot'); if (!el) return;
      var r = el.getBoundingClientRect();
      el.style.setProperty('--mx', (e.clientX - r.left) + 'px'); el.style.setProperty('--my', (e.clientY - r.top) + 'px');
    }, { passive: true });
  })();

  // hero phone: 3D tilt that follows the mouse (fine pointers only), with parallax on the quote card and a moving glare
  (function () {
    if (!finePointer || !motionOK) return;
    $$('[data-tilt]').forEach(function (el) {
      var host = el.closest('.hero') || el, tx = 0, ty = 0, cx = 0, cy = 0, raf = null;
      function paint() {
        el.style.setProperty('--px', cx.toFixed(3)); el.style.setProperty('--py', cy.toFixed(3));
        el.style.setProperty('--ry', (cx * 15).toFixed(2) + 'deg'); el.style.setProperty('--rx', (-cy * 11).toFixed(2) + 'deg');
        el.style.setProperty('--gx', ((cx + 1) * 50).toFixed(1) + '%'); el.style.setProperty('--gy', ((cy + 1) * 40).toFixed(1) + '%');
      }
      function frame() {
        cx += (tx - cx) * 0.11; cy += (ty - cy) * 0.11; paint();
        if (Math.abs(tx - cx) > 0.002 || Math.abs(ty - cy) > 0.002) raf = requestAnimationFrame(frame); else raf = null;
      }
      function kick() { if (!raf) raf = requestAnimationFrame(frame); }
      host.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        tx = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / (r.width * 0.95)));
        ty = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height / 2)) / (r.height * 0.7)));
        kick();
      }, { passive: true });
      host.addEventListener('pointerleave', function () { tx = 0; ty = 0; kick(); });
    });
  })();

  // gentle 3D tilt on the large cards and the Discord banner (mouse devices only); angle per card type so text stays readable
  (function () {
    if (!finePointer || !motionOK) return;
    var sets = [['.panel', 4], ['.card', 6], ['.stat', 7], ['.step', 5], ['[data-dc-banner] .dc-link', 9]];
    sets.forEach(function (pair) {
      $$(pair[0]).forEach(function (el) {
        if (el.closest('.vouch-track') || el.closest('.hero .phone')) return;
        var tgt = el.closest('[data-dc-banner]') || el, max = pair[1], raf = null, px = 0, py = 0;
        function paint() { raf = null; tgt.style.setProperty('--try', (px * max).toFixed(2) + 'deg'); tgt.style.setProperty('--trx', (-py * max * 0.8).toFixed(2) + 'deg'); }
        el.addEventListener('pointerenter', function () { tgt.classList.add('is-tilting'); });
        el.addEventListener('pointermove', function (e) {
          if (el.classList.contains('reveal')) return;                       // wait until the entrance animation has finished
          var r = el.getBoundingClientRect();
          px = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width - 0.5) * 2));
          py = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height - 0.5) * 2));
          if (!raf) raf = requestAnimationFrame(paint);
        }, { passive: true });
        el.addEventListener('pointerleave', function () {
          px = 0; py = 0; tgt.classList.remove('is-tilting');
          tgt.style.setProperty('--try', '0deg'); tgt.style.setProperty('--trx', '0deg');
        });
      });
    });
  })();
  // header: sliding highlight that follows the pointer/keyboard focus across the nav pill
  (function () {
    var nav = $('.nav-links'), ind = nav && $('.nav-ind', nav); if (!nav || !ind) return;
    var links = $$('a', nav), cur = nav.querySelector('a[aria-current="page"]');
    function to(a) {
      if (!a) { ind.style.opacity = '0'; return; }
      ind.style.opacity = '1'; ind.style.width = a.offsetWidth + 'px'; ind.style.transform = 'translateX(' + a.offsetLeft + 'px)';
    }
    function rest() { to(cur); }
    links.forEach(function (a) {
      a.addEventListener('pointerenter', function () { nav.classList.add('is-hover'); to(a); });
      a.addEventListener('focus', function () { nav.classList.add('is-hover'); to(a); });
    });
    function leave() { nav.classList.remove('is-hover'); rest(); }
    nav.addEventListener('pointerleave', leave); nav.addEventListener('focusout', leave);
    ind.style.transition = 'none'; rest(); requestAnimationFrame(function () { requestAnimationFrame(function () { ind.style.transition = ''; }); });
    window.addEventListener('resize', rest);
  })();

  // numbers count up (from 1) when they scroll into view; the Discord banner count replays each time it comes back into view.
  // The final value is always the real text from site-config.
  (function () {
    var els = $$('[data-count-up]'); if (!els.length) return;
    function run(el) {
      if (el._counting) return;
      if (el._ran && !el._left) return;                        // the banner replays only after it has fully left the screen
      el._ran = true; el._left = false;
      var m = /^(\D*)([\d,]+)(\D*)$/.exec((el._final || el.textContent).trim()); if (!m) return;
      var end = parseInt(m[2].replace(/,/g, ''), 10); if (!(end >= 50)) return;
      el._final = el._final || el.textContent.trim(); el._counting = true;
      var pre = m[1], suf = m[3], t0 = null, dur = parseInt(el.getAttribute('data-count-dur'), 10) || 1600;
      function step(t) {
        if (t0 === null) t0 = t;
        var p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 2);
        el.textContent = pre + Math.max(1, Math.round(end * e)).toLocaleString('en-US') + suf;
        if (p < 1) requestAnimationFrame(step); else { el.textContent = el._final; el._counting = false; }
      }
      el.textContent = pre + '1' + suf; requestAnimationFrame(step);
    }
    if (!motionOK || !('IntersectionObserver' in window)) return;
    var io = new IntersectionObserver(function (en) {
      en.forEach(function (x) {
        if (!x.isIntersecting) return;
        if (!x.target.hasAttribute('data-count-dur')) io.unobserve(x.target);   // only the banner replays
        run(x.target);
      });
    }, { threshold: 0.9, rootMargin: '0px 0px -12% 0px' });
    var away = new IntersectionObserver(function (en) {
      en.forEach(function (x) { if (!x.isIntersecting) x.target._left = true; });
    }, { threshold: 0 });
    els.forEach(function (el) { io.observe(el); if (el.hasAttribute('data-count-dur')) away.observe(el); });
  })();

  /* ---- Analytics (GA4) behind consent. OFF by default. ---- */
  (function () {
    var cfg = (C.analytics && typeof C.analytics.measurementId === 'string') ? C.analytics.measurementId.trim() : '';
    if (!/^G-[A-Z0-9]{6,12}$/.test(cfg)) return;               // not configured: nothing is loaded, stored or shown
    var KEY = 'pm_consent_v1', started = false, on = false;
    function read() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
    function write(v) { try { localStorage.setItem(KEY, v); } catch (e) {} }
    function gtag() { (window.dataLayer = window.dataLayer || []).push(arguments); }   // pushes `arguments`, as Google's snippet does; first called only after consent

    function start() {                                          // "basic" consent mode: the Google tag is not requested until consent
      if (started) return; started = true;
      gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'denied', wait_for_update: 500 });
      gtag('consent', 'update', { analytics_storage: 'granted' });   // advertising storage, ad user data and ad personalization stay denied
      gtag('js', new Date());
      var s = document.createElement('script'); s.async = true;
      s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(cfg);
      document.head.appendChild(s);
      gtag('config', cfg, { allow_google_signals: false, allow_ad_personalization_signals: false });
    }
    function wipe() {                                           // remove Google Analytics cookies on withdrawal
      var host = location.hostname, bare = host.replace(/^www\./, ''), doms = [host, '.' + host, '.' + bare, bare];
      document.cookie.split(';').forEach(function (c) {
        var n = c.split('=')[0].trim();
        if (!/^_ga(_|$)/.test(n) && n !== '_gid' && n !== '_gat') return;
        doms.forEach(function (d) { document.cookie = n + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/; domain=' + d; });
        document.cookie = n + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
      });
    }
    function grant() { on = true; start(); if (started) gtag('consent', 'update', { analytics_storage: 'granted' }); window['ga-disable-' + cfg] = false; }
    function deny() { on = false; window['ga-disable-' + cfg] = true; if (started) gtag('consent', 'update', { analytics_storage: 'denied' }); wipe(); }

    function hideBanner() { var b = document.getElementById('pmConsent'); if (b) b.remove(); }
    function showBanner() {
      if (document.getElementById('pmConsent')) return;
      var d = document.createElement('div');
      d.id = 'pmConsent'; d.className = 'consent'; d.setAttribute('role', 'dialog');
      d.setAttribute('aria-labelledby', 'pmConsentT'); d.setAttribute('aria-describedby', 'pmConsentD');
      d.innerHTML = '<div class="as-h3" id="pmConsentT">Analytics cookies</div>' +
        '<p id="pmConsentD">We would like to use Google Analytics to count visits and see which pages and buttons are used. It sets cookies only if you accept, and nothing is sent to Google before you choose. <a href="/cookies/">Cookie Policy</a></p>' +
        '<div class="cta-row"><button type="button" class="btn btn-ghost btn-sm" data-choice="denied">Reject</button>' +
        '<button type="button" class="btn btn-ghost btn-sm" data-choice="granted">Accept analytics</button></div>';
      d.addEventListener('click', function (e) {
        var b = e.target.closest('[data-choice]'); if (!b) return;
        var v = b.getAttribute('data-choice'); write(v); hideBanner();
        if (v === 'granted') grant(); else deny();
      });
      document.body.insertBefore(d, document.body.firstChild);
    }
    $$('[data-cookie-settings]').forEach(function (b) { b.hidden = false; b.addEventListener('click', showBanner); });

    var saved = read();
    if (saved === 'granted') grant(); else if (saved === 'denied') { on = false; } else showBanner();

    /* ---- events: sent only while analytics is accepted ---- */
    var WHERE = [['.mobile-nav', 'mobile_menu'], ['.site-header', 'header'], ['[data-price-menu]', 'price_menu'], ['[data-dc-banner]', 'discord_banner'],
                 ['.sticky-cta', 'sticky_bar'], ['.hero', 'hero'], ['.featured-card', 'appeal_feature'], ['.art-cta', 'article_cta'],
                 ['.final', 'final_cta'], ['.stat', 'stats'], ['.site-footer', 'footer']];
    function where(a) { for (var i = 0; i < WHERE.length; i++) if (a.closest(WHERE[i][0])) return WHERE[i][1]; return 'page_body'; }
    function send(name, params) { if (!on || !started) return; params = params || {}; params.page_path = location.pathname; gtag('event', name, params); }
    function onClick(e) {
      if (!on || (e.type === 'auxclick' && e.button !== 1)) return;
      var a = e.target.closest && e.target.closest('a'); if (!a) return;
      var loc = where(a), txt = (a.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 60), href = a.getAttribute('href') || '';
      if (a.hasAttribute('data-discord')) {
        send('discord_click', { link_location: loc, link_text: txt });
        if (a.classList.contains('pm-main')) send('purchase_intent', { link_location: loc });
        var t = (a.getAttribute('data-track') || '').split(':');
        if (t[0] === 'service' && t[1]) send('service_cta_click', { service: t[1], link_location: loc });
        else if (t[0] === 'article' && t[1]) send('article_cta_click', { article: t[1], link_location: loc });
      } else if (/\.pdf($|[?#])/i.test(href)) send('buyer_guide_download', { link_text: txt });
      else if (a.hasAttribute('data-mail')) send('email_click', { link_location: loc });
    }
    document.addEventListener('click', onClick, true);
    document.addEventListener('auxclick', onClick, true);
  })();

  /* ---- homepage: the order card follows the mouse a little (depth effect). Desktop mouse only, never with reduced motion. ---- */
  (function () {
    var hero = $('.px-hero'), card = $('.px-3d'); if (!hero || !card) return;
    var ok = window.matchMedia('(hover: hover) and (pointer: fine) and (min-width: 861px)');
    var still = window.matchMedia('(prefers-reduced-motion: reduce)');
    hero.addEventListener('pointermove', function (e) {
      if (!ok.matches || still.matches) return;
      var r = card.getBoundingClientRect();
      var x = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / (window.innerWidth / 2)));
      var y = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height / 2)) / (window.innerHeight / 2)));
      card.style.setProperty('--ry', (-11 + x * 8).toFixed(2) + 'deg');
      card.style.setProperty('--rx', (5 - y * 6).toFixed(2) + 'deg');
    });
    hero.addEventListener('pointerleave', function () { card.style.removeProperty('--ry'); card.style.removeProperty('--rx'); });
  })();

  /* ---- homepage: "How buying works" scroll story. The step nearest the middle of the screen lights up,
     the example card on the right follows it, and the rail fills as you scroll. Without JS every step is shown. ---- */
  (function () {
    var ol = $('.px-steps'); if (!ol) return;
    var items = [].slice.call(ol.querySelectorAll('.px-st')), pns = $$('.px-pn'), rail = $('.px-rail i'), num = $('[data-px-num]');
    var snake = $('.px-snake'), snakeLine = snake && snake.querySelector('.px-snake-line'), snakeHead = snake && snake.querySelector('.px-snake-head');
    var snakeLen = snakeLine ? snakeLine.getTotalLength() : 0;
    var cur = 0, ticking = false;
    function set(a) {
      if (a === cur) return; cur = a;
      items.forEach(function (li, i) { li.classList.toggle('is-on', i === a); });
      pns.forEach(function (p, i) { p.classList.toggle('is-on', i === a); p.classList.toggle('is-past', i < a); });
      if (num) num.textContent = a + 1;
    }
    function upd() {
      ticking = false;
      var mid = (window.innerHeight || 800) * 0.55, r = ol.getBoundingClientRect();
      var f = Math.max(0, Math.min(1, (mid - r.top) / Math.max(1, r.height)));
      if (rail && window.matchMedia('(min-width: 861px)').matches) rail.style.height = (8 + f * 92).toFixed(2) + '%';
      else if (rail) rail.style.removeProperty('height');
      if (snake && snake.offsetWidth) {
        var sr = snake.getBoundingClientRect();
        var fs = Math.max(0, Math.min(1, (mid - sr.top) / Math.max(1, sr.height)));
        snakeLine.style.strokeDashoffset = (1 - fs).toFixed(4);
        var pt = snakeLine.getPointAtLength(fs * snakeLen);
        snakeHead.style.transform = 'translate(' + (pt.x * sr.width / 120).toFixed(1) + 'px,' + (pt.y * sr.height / 2200).toFixed(1) + 'px)';
        snakeHead.style.opacity = fs > 0 && fs < 1 ? '1' : '0';
      }
      var a = 0;
      items.forEach(function (li, i) { if (li.getBoundingClientRect().top + 120 < mid) a = i; });
      set(a);
    }
    function req() { if (!ticking) { ticking = true; requestAnimationFrame(upd); } }
    window.addEventListener('scroll', req, { passive: true });
    window.addEventListener('resize', req);
    upd();
  })();

  /* ---- v6: mobile sticky CTA only when it adds something ----
     Hidden while the page's own main buttons (hero / page head) are on screen, and again once the final call-to-action
     or the footer is visible, so the same purple button is never shown twice. */
  (function () {
    var bar = document.querySelector('.sticky-cta'); if (!bar || !('IntersectionObserver' in window)) return;
    var root = document.documentElement;
    var top = document.querySelector('.hero .cta-row, .page-head .cta-row, .ch-hero .cta-row, .px-hero .px-btns');
    var end = [].slice.call(document.querySelectorAll('.final, .px-cta, .site-footer'));
    var topOn = !!top, endOn = false, scrolled = false;
    function upd() { root.classList.toggle('sticky-show', !topOn && !endOn && (top ? true : scrolled)); }
    if (top) new IntersectionObserver(function (es) { es.forEach(function (e) { topOn = e.isIntersecting || e.boundingClientRect.top > 0; }); upd(); }).observe(top);
    var seen = new Map();
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { seen.set(e.target, e.isIntersecting); }); endOn = false; seen.forEach(function (v) { if (v) endOn = true; }); upd(); });
    end.forEach(function (el) { io.observe(el); });
    if (!top) window.addEventListener('scroll', function () { var s = window.scrollY > 520; if (s !== scrolled) { scrolled = s; upd(); } }, { passive: true });
    upd();
  })();
})();
