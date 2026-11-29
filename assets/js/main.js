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
    dlg.addEventListener('close', function () { img.removeAttribute('src'); if (lastFocus) lastFocus.focus(); });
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
})();
