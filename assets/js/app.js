/* THE STOCKROOM – testbutikk. Ingenting sendes eller lagres utenfor nettleseren. */
(function () {
  'use strict';
  var P = window.SR_PRODUCTS || [];
  var BY = {};
  P.forEach(function (p) { BY[p.id] = p; });
  var FREE = 799;
  var UPSELL = [27, 23, 32, 16, 17, 6, 3, 25];
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  var ICON = {
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
    minus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14"/></svg>',
    heart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" aria-hidden="true"><path d="M12 20s-7-4.4-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.6-7 10-7 10z"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    star: '<svg viewBox="0 0 13 13" fill="currentColor" aria-hidden="true"><path d="M6.5 .8l1.7 3.6 3.9.5-2.9 2.7.8 3.9-3.5-2-3.5 2 .8-3.9L.9 4.9l3.9-.5z"/></svg>',
    lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="10.5" width="14" height="9.5" rx="1.5"/><path d="M8 10.5V8a4 4 0 018 0v2.5"/></svg>'
  };

  function kr(v) { return String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' kr'; }
  function kr2(v) { return v.toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d),)/g, ' ') + ' kr'; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function load(k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

  /* ---------- state ---------- */
  var cart = load('sr_cart', []).filter(function (l) { return BY[l.id]; });
  var favs = load('sr_favs', []);
  var gift = load('sr_gift', false);
  function subtotal() { return cart.reduce(function (s, l) { return s + BY[l.id].price * l.qty; }, 0); }
  function count() { return cart.reduce(function (s, l) { return s + l.qty; }, 0); }
  function setCart(c) { cart = c; save('sr_cart', cart); renderAll(); }
  function add(id, qty) {
    id = +id; qty = qty || 1;
    var c = cart.slice(), l = c.filter(function (x) { return x.id === id; })[0];
    if (l) l.qty += qty; else c.push({ id: id, qty: qty });
    setCart(c);
  }
  function setQty(id, q) {
    var c = cart.map(function (l) { return l.id === id ? { id: l.id, qty: q } : l; }).filter(function (l) { return l.qty > 0; });
    setCart(c);
  }

  /* ---------- markup helpers ---------- */
  function stars(r) { var s = ''; for (var i = 0; i < 5; i++) s += ICON.star; return '<span class="stars" role="img" aria-label="' + String(r).replace('.', ',') + ' av 5 stjerner">' + s + '</span>'; }
  function badge(p) {
    if (!p.badge) return '';
    var cls = p.badge === 'Nyhet' ? ' nyhet' : p.badge === 'Bestselger' ? ' bestselger' : '';
    return '<span class="badge' + cls + '">' + esc(p.badge) + '</span>';
  }
  function priceHtml(p) {
    return p.before ? '<p class="price sale">' + kr(p.price) + ' <s>' + kr(p.before) + '</s></p>' : '<p class="price">' + kr(p.price) + '</p>';
  }
  function card(p) {
    var on = favs.indexOf(p.id) > -1;
    return '<article class="card">' +
      '<div class="ph"><a href="/produkt/' + p.slug + '" tabindex="-1" aria-hidden="true"><img src="/assets/img/p/' + p.img + '-480.jpg" srcset="/assets/img/p/' + p.img + '-480.jpg 480w, /assets/img/p/' + p.img + '.jpg 960w" sizes="(min-width:1024px) 20vw, 50vw" alt="' + esc(p.alt) + '" loading="lazy"></a>' + badge(p) +
      '<button class="fav" type="button" data-fav="' + p.id + '" aria-pressed="' + on + '" aria-label="Favoritt: ' + esc(p.name) + '">' + ICON.heart + '</button>' +
      '<button class="quick" type="button" data-add="' + p.id + '" aria-label="Legg ' + esc(p.name) + ' i kurven">' + ICON.plus + '</button></div>' +
      '<a class="info" href="/produkt/' + p.slug + '"><p class="nm">' + esc(p.name) + '</p><p class="rating">' + stars(p.rating) + '(' + p.reviews + ')</p>' + priceHtml(p) + '</a></article>';
  }
  window.SR_card = card;

  /* ---------- drawers ---------- */
  var scrim = $('#scrim'), lastFocus = null;
  function openDrawer(el) {
    if (!el) return;
    closeAll();
    lastFocus = document.activeElement;
    el.classList.add('open'); el.setAttribute('aria-hidden', 'false');
    scrim.classList.add('on');
    document.body.style.overflow = 'hidden';
    var f = el.querySelector('button, a, input'); if (f) setTimeout(function () { f.focus(); }, 50);
  }
  function closeAll() {
    $$('.drawer.open').forEach(function (d) { d.classList.remove('open'); d.setAttribute('aria-hidden', 'true'); });
    $$('.search-pop.open').forEach(function (d) { d.classList.remove('open'); });
    if (scrim) scrim.classList.remove('on');
    document.body.style.overflow = '';
  }
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && (document.querySelector('.drawer.open') || document.querySelector('.search-pop.open'))) { closeAll(); if (lastFocus) lastFocus.focus(); } });
  if (scrim) scrim.addEventListener('click', closeAll);

  /* ---------- toast ---------- */
  var toastT;
  function toast(msg) {
    var t = $('#toast'); if (!t) return;
    t.innerHTML = ICON.check + '<span>' + esc(msg) + '</span>';
    t.classList.add('show'); clearTimeout(toastT);
    toastT = setTimeout(function () { t.classList.remove('show'); }, 2600);
  }

  /* ---------- cart rendering ---------- */
  function shipHtml() {
    var sub = subtotal(), left = Math.max(0, FREE - sub), pct = Math.min(100, sub / FREE * 100);
    var txt = left > 0 ? '<b>' + kr(left) + '</b> igjen til fri frakt' : '<b>Du har fri frakt!</b> Godt funnet.';
    return '<div class="ship' + (left > 0 ? '' : ' done') + '"><p>' + txt + '</p><div class="bar" role="progressbar" aria-label="Fram til fri frakt" aria-valuemin="0" aria-valuemax="' + FREE + '" aria-valuenow="' + Math.min(sub, FREE) + '"><span style="width:' + pct.toFixed(1) + '%"></span></div></div>';
  }
  function lineHtml(l) {
    var p = BY[l.id];
    return '<div class="line"><a href="/produkt/' + p.slug + '" tabindex="-1" aria-hidden="true"><img src="/assets/img/p/' + p.img + '-480.jpg" alt=""></a><div class="meta">' +
      '<div class="top"><a href="/produkt/' + p.slug + '">' + esc(p.name) + '</a><b>' + kr(p.price * l.qty) + '</b></div>' +
      '<div class="bot"><div class="qty sm"><button type="button" data-dec="' + p.id + '" aria-label="Færre av ' + esc(p.name) + '">' + ICON.minus + '</button><span aria-live="polite">' + l.qty + '</span><button type="button" data-inc="' + p.id + '" aria-label="Flere av ' + esc(p.name) + '">' + ICON.plus + '</button></div>' +
      '<button class="rm" type="button" data-rm="' + p.id + '">Fjern</button></div></div></div>';
  }
  function upsellHtml() {
    var sub = subtotal(), inCart = cart.map(function (l) { return l.id; });
    var cands = UPSELL.filter(function (id) { return inCart.indexOf(id) < 0; });
    if (!cands.length) return '';
    var pick = null, label = 'Passer til kurven din';
    if (sub < FREE) {
      pick = cands.filter(function (id) { return sub + BY[id].price >= FREE; })[0];
      if (pick) label = 'Gir fri frakt';
    }
    if (!pick) pick = cands[0];
    var p = BY[pick];
    return '<div class="upsell"><img src="/assets/img/p/' + p.img + '-480.jpg" alt=""><div class="t"><small>' + label + '</small>' + esc(p.name) + '<br><b>' + kr(p.price) + '</b>' + (p.before ? ' <s>' + kr(p.before) + '</s>' : '') + '</div><button class="btn btn-dark" type="button" data-add="' + p.id + '" data-silent="1">Legg til</button></div>';
  }
  function giftHtml() {
    return '<label class="gift"><input type="checkbox" data-gift' + (gift ? ' checked' : '') + '><span><b>Pakk det inn som gave</b><br><span>Silkepapir, klistremerke og kort. Gratis.</span></span></label>';
  }
  function emptyHtml() {
    return '<div class="cart-empty"><img src="/assets/img/logo/peek-red.svg" alt="" width="90" height="45" style="margin:0 auto;width:90px;height:auto"><p>Kurven er tom.<br><span class="ital red">Lageret er det ikke.</span></p><a class="btn btn-red" href="/ukens-funn">Se ukens funn</a></div>';
  }
  function totalsHtml(btn) {
    var sub = subtotal();
    return '<div class="sumrow"><span>Frakt</span><span>' + (sub >= FREE ? 'Gratis' : 'Velges i kassen') + '</span></div>' +
      '<div class="total"><span>Totalt</span><b>' + kr(sub) + '</b></div><p class="vat">Herav mva ' + kr2(sub * 0.2) + '</p>' + btn;
  }
  function renderDrawer(justAdded) {
    var body = $('#cart-body'), foot = $('#cart-foot');
    if (!body) return;
    if (!cart.length) { body.innerHTML = emptyHtml(); foot.hidden = true; return; }
    foot.hidden = false;
    body.innerHTML = (justAdded ? '<p class="added">' + ICON.check + 'Lagt i kurven – godt funn!</p>' : '') + shipHtml() + cart.map(lineHtml).join('') + upsellHtml() + giftHtml() + '<div style="height:20px"></div>';
    foot.innerHTML = totalsHtml('<a class="btn btn-red btn-block" href="/kasse">' + ICON.lock + 'Til kassen</a><a class="btn btn-line btn-block" href="/handlekurv" style="margin-top:8px">Se handlekurven</a><p class="pay-icons">Vipps · Klarna · Visa · Mastercard · Apple Pay</p>');
  }
  function renderCartPage() {
    var lines = $('#cart-page-lines'), side = $('#cart-page-side');
    if (!lines) return;
    if (!cart.length) { lines.innerHTML = emptyHtml(); side.hidden = true; return; }
    side.hidden = false;
    lines.innerHTML = shipHtml() + cart.map(lineHtml).join('') + upsellHtml() + giftHtml();
    side.innerHTML = '<h2 class="display" style="font-size:26px;margin-bottom:16px">Oppsummering</h2><div class="sumrow"><span>Delsum</span><span>' + kr(subtotal()) + '</span></div>' +
      '<details class="fgroup" style="margin-top:14px"><summary>Har du en rabattkode?</summary><form class="inline-form" data-code><label class="sr-only" for="code">Rabattkode</label><input id="code" placeholder="Kode"><button class="btn btn-dark" type="submit">Bruk</button></form><p class="note-ok" data-code-msg style="color:var(--soft)">Rabattkoder er slått av i testversjonen.</p></details>' +
      totalsHtml('<a class="btn btn-red btn-block" href="/kasse">' + ICON.lock + 'Til kassen</a><p class="pay-icons">Vipps · Klarna · Visa · Mastercard · Apple Pay</p>');
  }
  function ship() {
    var o = $('input[name="lev"]:checked'); if (!o) return 0;
    return subtotal() >= FREE ? 0 : +o.value;
  }
  function renderCheckout() {
    var box = $('#co-lines'); if (!box) return;
    if (!cart.length) { $('#co-wrap').innerHTML = '<div style="padding-bottom:72px">' + emptyHtml() + '</div>'; return; }
    box.innerHTML = cart.map(function (l) { var p = BY[l.id]; return '<div class="mini-line"><span class="ph"><img src="/assets/img/p/' + p.img + '-480.jpg" alt=""><i>' + l.qty + '</i></span><p>' + esc(p.name) + '</p><b>' + kr(p.price * l.qty) + '</b></div>'; }).join('');
    var sub = subtotal(), sh = ship(), tot = sub + sh;
    $('#co-sum').innerHTML = '<div class="sumrow" style="color:var(--cocoa)"><span>Delsum</span><span>' + kr(sub) + '</span></div><div class="sumrow" style="color:var(--cocoa);margin-top:6px"><span>Frakt</span><span>' + (sh ? kr(sh) : 'Gratis') + '</span></div>' + (gift ? '<div class="sumrow" style="color:var(--cocoa);margin-top:6px"><span>Gaveinnpakning</span><span>Gratis</span></div>' : '') +
      '<div class="total" style="border-top:1px solid var(--line);margin-top:10px;padding-top:10px"><span>Totalt</span><b>' + kr(tot) + '</b></div><p class="vat">Herav mva ' + kr2(tot * 0.2) + '</p>';
    $$('[data-pay-total]').forEach(function (b) { b.innerHTML = ICON.lock + 'Betal ' + kr(tot) + ' (test)'; });
    $$('[data-ship-price]').forEach(function (s) { s.textContent = sub >= FREE ? 'Gratis' : kr(+s.getAttribute('data-ship-price')); });
  }
  function renderCounts() {
    $$('[data-cart-count]').forEach(function (c) { c.textContent = count(); c.setAttribute('data-n', count()); });
    $$('[data-fav-count]').forEach(function (c) { c.textContent = favs.length; c.setAttribute('data-n', favs.length); });
    $$('[data-cart-label]').forEach(function (b) { b.setAttribute('aria-label', 'Handlekurv, ' + count() + ' varer'); });
  }
  function renderFavs() {
    $$('[data-fav]').forEach(function (b) { b.setAttribute('aria-pressed', favs.indexOf(+b.getAttribute('data-fav')) > -1); });
    var g = $('#fav-grid'); if (!g) return;
    var list = favs.map(function (id) { return BY[id]; }).filter(Boolean);
    g.innerHTML = list.length ? list.map(card).join('') : '';
    $('#fav-empty').hidden = !!list.length;
  }
  function renderAll(justAdded) { renderCounts(); renderDrawer(justAdded); renderCartPage(); renderCheckout(); renderFavs(); }

  /* ---------- clicks ---------- */
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-add],[data-add-many],[data-inc],[data-dec],[data-rm],[data-fav],[data-open],[data-close],[data-buy-now],[data-express],[data-thumb],[data-qd],[data-qi]');
    if (!t) return;
    if (t.hasAttribute('data-add')) {
      e.preventDefault();
      var q = 1, qs = t.getAttribute('data-qty-from');
      if (qs) q = +($(qs).textContent) || 1;
      add(t.getAttribute('data-add'), q);
      if (t.hasAttribute('data-silent')) { renderAll(); toast('Lagt i kurven'); }
      else { renderAll(true); openDrawer($('#cart-drawer')); }
    } else if (t.hasAttribute('data-add-many')) {
      t.getAttribute('data-add-many').split(',').forEach(function (id) { var c = cart.slice(), l = c.filter(function (x) { return x.id === +id; })[0]; if (l) l.qty++; else c.push({ id: +id, qty: 1 }); cart = c; });
      save('sr_cart', cart); renderAll(true); openDrawer($('#cart-drawer'));
    } else if (t.hasAttribute('data-buy-now')) {
      add(t.getAttribute('data-buy-now'), +($('#pdp-qty').textContent) || 1); location.href = '/kasse';
    } else if (t.hasAttribute('data-inc')) { var id = +t.getAttribute('data-inc'); setQty(id, cart.filter(function (l) { return l.id === id; })[0].qty + 1); }
    else if (t.hasAttribute('data-dec')) { var id2 = +t.getAttribute('data-dec'); setQty(id2, cart.filter(function (l) { return l.id === id2; })[0].qty - 1); }
    else if (t.hasAttribute('data-rm')) { setQty(+t.getAttribute('data-rm'), 0); }
    else if (t.hasAttribute('data-fav')) {
      var fid = +t.getAttribute('data-fav'), i = favs.indexOf(fid);
      if (i > -1) favs.splice(i, 1); else { favs.push(fid); toast('Lagt til i favoritter'); }
      save('sr_favs', favs); renderCounts(); renderFavs();
    } else if (t.hasAttribute('data-open')) {
      e.preventDefault(); var w = t.getAttribute('data-open');
      if (w === 'search') { lastFocus = t; var sp = $('#search-pop'); sp.classList.add('open'); document.body.style.overflow = 'hidden'; setTimeout(function () { $('#search-pop-input').focus(); }, 30); runSearch($('#search-pop-input').value, $('#search-res')); }
      else { renderDrawer(false); openDrawer($('#' + w)); }
    } else if (t.hasAttribute('data-close')) { closeAll(); if (lastFocus) lastFocus.focus(); }
    else if (t.hasAttribute('data-express')) { placeOrder(t.getAttribute('data-express')); }
    else if (t.hasAttribute('data-thumb')) {
      $$('[data-thumb]').forEach(function (b) { b.setAttribute('aria-pressed', b === t); });
      var img = $('#pdp-main'); img.style.objectPosition = t.getAttribute('data-pos'); img.style.transform = 'scale(' + t.getAttribute('data-scale') + ')';
    } else if (t.hasAttribute('data-qd') || t.hasAttribute('data-qi')) {
      var o = $('#pdp-qty'), v = +o.textContent + (t.hasAttribute('data-qi') ? 1 : -1); o.textContent = Math.max(1, Math.min(20, v));
    }
  });
  document.addEventListener('change', function (e) {
    if (e.target.matches('[data-gift]')) { gift = e.target.checked; save('sr_gift', gift); renderAll(); }
    if (e.target.name === 'lev') renderCheckout();
    if (e.target.name === 'bet') { var n = $('#card-off'); if (n) n.classList.toggle('show', e.target.value === 'kort'); }
  });
  document.addEventListener('submit', function (e) {
    var f = e.target;
    if (f.matches('[data-news]')) { e.preventDefault(); var m = f.parentNode.querySelector('.note-ok'); if (m) m.classList.add('show'); f.reset(); }
    if (f.matches('[data-code]')) { e.preventDefault(); var c = $('[data-code-msg]'); if (c) c.classList.add('show'); }
    if (f.matches('#checkout')) { e.preventDefault(); placeOrder(($('input[name="bet"]:checked') || {}).value || 'vipps'); }
    if (f.matches('[data-search-form]')) { e.preventDefault(); var q = f.querySelector('input').value.trim(); location.href = '/sok?q=' + encodeURIComponent(q); }
  });

  /* ---------- checkout (test) ---------- */
  function placeOrder(pay) {
    if (!cart.length) return;
    var levEl = $('input[name="lev"]:checked');
    var order = {
      nr: 'SR-TEST-' + Math.floor(10000 + Math.random() * 89999),
      items: cart.slice(), sub: subtotal(), ship: ship(), gift: gift,
      lev: levEl ? levEl.getAttribute('data-name') : 'Hentested nær deg',
      pay: { vipps: 'Vipps', klarna: 'Klarna', kort: 'Kort', applepay: 'Apple Pay' }[pay] || 'Vipps'
    };
    order.total = order.sub + order.ship;
    try { sessionStorage.setItem('sr_last_order', JSON.stringify(order)); } catch (e) {}
    setCart([]); gift = false; save('sr_gift', false);
    location.href = '/takk';
  }
  function renderThanks() {
    var box = $('#thanks'); if (!box) return;
    var o = null; try { o = JSON.parse(sessionStorage.getItem('sr_last_order')); } catch (e) {}
    if (!o) return;
    $('#order-nr').textContent = 'Ordre ' + o.nr + ' · Testordre, ingenting er sendt eller betalt.';
    box.innerHTML = o.items.map(function (l) { var p = BY[l.id]; if (!p) return ''; return '<div class="mini-line"><span class="ph"><img src="/assets/img/p/' + p.img + '-480.jpg" alt=""><i>' + l.qty + '</i></span><p>' + esc(p.name) + '</p><b>' + kr(p.price * l.qty) + '</b></div>'; }).join('') +
      '<div class="sumrow" style="color:var(--cocoa);margin-top:10px"><span>Frakt · ' + esc(o.lev) + '</span><span>' + (o.ship ? kr(o.ship) : 'Gratis') + '</span></div>' +
      (o.gift ? '<div class="sumrow" style="color:var(--cocoa)"><span>Gaveinnpakning</span><span>Gratis</span></div>' : '') +
      '<div class="total" style="border-top:1px solid var(--line);margin-top:10px;padding-top:10px"><span>Totalt · ' + esc(o.pay) + '</span><b>' + kr(o.total) + '</b></div><p class="vat">Herav mva ' + kr2(o.total * 0.2) + '</p>';
  }

  /* ---------- search ---------- */
  function norm(s) { return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ø/g, 'o').replace(/æ/g, 'ae').replace(/å/g, 'a'); }
  function runSearch(q, out) {
    if (!out) return;
    q = norm(q || '').trim();
    var res = q ? P.filter(function (p) { return norm(p.name + ' ' + p.catName + ' ' + p.type).indexOf(q) > -1; }) : P.filter(function (p) { return p.badge; }).slice(0, 8);
    var hint = q ? (res.length ? res.length + ' treff' : 'Ingen treff. Prøv «lys», «glass» eller «kurv».') : 'Populært akkurat nå';
    out.innerHTML = '<p class="search-hint">' + hint + '</p><div class="pgrid">' + res.slice(0, 24).map(card).join('') + '</div>';
  }
  var spi = $('#search-pop-input');
  if (spi) spi.addEventListener('input', function () { runSearch(spi.value, $('#search-res')); });
  var sokOut = $('#sok-res');
  if (sokOut) {
    var q = new URLSearchParams(location.search).get('q') || '';
    var si = $('#sok-input'); if (si) { si.value = q; si.addEventListener('input', function () { runSearch(si.value, sokOut); history.replaceState(null, '', '/sok?q=' + encodeURIComponent(si.value)); }); }
    runSearch(q, sokOut);
  }

  /* ---------- category filters ---------- */
  var grid = $('#plp-grid');
  if (grid) {
    var cards = $$('.card', grid), promo = $('.promo', grid), sel = $('#sort');
    function apply() {
      var types = $$('[data-f-type]:checked').map(function (i) { return i.value; });
      var prices = $$('[data-f-price]:checked').map(function (i) { return i.value; });
      var sale = $('[data-f-sale]') && $('[data-f-sale]').checked;
      var chip = ($('[data-chip][aria-pressed="true"]') || {}).getAttribute ? $('[data-chip][aria-pressed="true"]').getAttribute('data-chip') : '';
      var shown = 0;
      cards.forEach(function (c) {
        var ok = true, pr = +c.getAttribute('data-price');
        if (chip && chip !== 'alle' && c.getAttribute('data-type') !== chip) ok = false;
        if (types.length && types.indexOf(c.getAttribute('data-type')) < 0) ok = false;
        if (prices.length && !prices.some(function (r) { var a = r.split('-'); return pr >= +a[0] && pr <= +a[1]; })) ok = false;
        if (sale && c.getAttribute('data-sale') !== '1') ok = false;
        c.hidden = !ok; if (ok) shown++;
      });
      var by = sel ? sel.value : 'pop';
      var sorted = cards.slice().sort(function (a, b) {
        var pa = +a.getAttribute('data-price'), pb = +b.getAttribute('data-price');
        if (by === 'low') return pa - pb;
        if (by === 'high') return pb - pa;
        if (by === 'new') return (+b.getAttribute('data-new')) - (+a.getAttribute('data-new')) || (+a.getAttribute('data-order')) - (+b.getAttribute('data-order'));
        return (+a.getAttribute('data-order')) - (+b.getAttribute('data-order'));
      });
      sorted.forEach(function (c, i) { grid.appendChild(c); if (i === 3 && promo) grid.appendChild(promo); });
      if (promo) promo.hidden = shown < 6;
      var rc = $('#result-count'); if (rc) rc.textContent = shown + (shown === 1 ? ' produkt' : ' produkter');
      var em = $('#plp-empty'); if (em) em.hidden = shown > 0;
    }
    document.addEventListener('change', function (e) { if (e.target.closest('#filters') || e.target === sel) apply(); });
    $$('[data-chip]').forEach(function (b) { b.addEventListener('click', function () { $$('[data-chip]').forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); apply(); }); });
    var ft = $('#filter-toggle'); if (ft) ft.addEventListener('click', function () { var f = $('#filters'); var o = f.classList.toggle('open'); ft.setAttribute('aria-expanded', o); });
    var reset = $('#reset-filters'); if (reset) reset.addEventListener('click', function () { $$('#filters input').forEach(function (i) { i.checked = false; }); $$('[data-chip]').forEach(function (x, i) { x.setAttribute('aria-pressed', i === 0); }); apply(); });
    apply();
  }

  /* ---------- recently viewed + init ---------- */
  var pid = document.body.getAttribute('data-pid');
  if (pid) { var rv = load('sr_seen', []).filter(function (x) { return x !== +pid; }); rv.unshift(+pid); save('sr_seen', rv.slice(0, 8)); }
  var seen = $('#seen');
  if (seen) {
    var ids = load('sr_seen', []).filter(function (x) { return x !== +pid && BY[x]; }).slice(0, 5);
    if (ids.length) { seen.hidden = false; $('#seen-grid').innerHTML = ids.map(function (i) { return card(BY[i]); }).join(''); }
  }
  renderAll(); renderThanks();
})();
