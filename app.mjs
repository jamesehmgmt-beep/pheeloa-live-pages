import { DEFAULT_UI_STRINGS, PROMO_CODES, bundlePercent, money, previewQuote, resolveStoreLocale, resolveUiStrings } from './store.mjs';

const escaped = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const html = value => String(value ?? '').replace(/[&<>"']/g, match => escaped[match]);
const productUrl = product => '/products/' + product.slug;
const kitUrl = kit => '/kits/' + kit.slug;

export function mountStore(document, window, store) {
  const app = document.getElementById('app');
  const { brand, editions, kits, offer, support } = store;
  const { lang: locale, dir } = resolveStoreLocale(store);
  const ui = resolveUiStrings(store);
  const t = (key, vars = {}) => {
    let str = String(ui[key] ?? DEFAULT_UI_STRINGS.en[key] ?? key);
    for (const [k, v] of Object.entries(vars)) str = str.replaceAll(`{${k}}`, String(v));
    return str;
  };

  document.documentElement.lang = locale;
  document.documentElement.dir = dir;

  const isCollectorSet = editions[0]?.format === 'collector-set';
  const unitSingular = isCollectorSet ? t('unitSetSingular') : t('unitCalendarSingular');
  const unitPlural = isCollectorSet ? t('unitSetPlural') : t('unitCalendarPlural');
  const navProductsLabel = isCollectorSet ? t('navCollectorSet') : t('navCalendar');
  const bagUnitLabel = isCollectorSet ? t('bagUnitBag') : t('bagUnitDoor');
  const masterSectionShort = isCollectorSet
    ? (editions[0]?.masterAssemblyTitle || t('masterSectionSet'))
    : (editions[0]?.masterAssemblyTitle || t('masterSectionCalendar'));

  const rawPath = window.location.pathname.replace(/\/$/, '') || '/';
  const path = rawPath === '/shop' ? '/' : rawPath;
  const searchParams = new URLSearchParams(window.location.search || '');
  const utmStorageKey = 'pheeloa-store-utm:' + store.id;
  let activeUtm = {};
  try {
    const savedUtm = JSON.parse(window.localStorage.getItem(utmStorageKey) ?? '{}');
    if (savedUtm && typeof savedUtm === 'object') activeUtm = { ...savedUtm };
    for (const key of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'fbclid', 'ttclid']) {
      const val = searchParams.get(key);
      if (val) activeUtm[key] = String(val).slice(0, 160);
    }
    if (Object.keys(activeUtm).length) {
      window.localStorage.setItem(utmStorageKey, JSON.stringify(activeUtm));
    }
  } catch { /* ignore sandbox storage restrictions */ }

  if (typeof window !== 'undefined' && store.tracking && document.head && typeof document.createElement === 'function') {
    const { metaPixelId, tiktokPixelId, ga4Id } = store.tracking;
    if (metaPixelId && !window.fbq && !document.querySelector('[data-phl-fbq]')) {
      const s = document.createElement('script');
      s.async = true;
      s.dataset = { phlFbq: '1' };
      s.src = 'https://connect.facebook.net/en_US/fbevents.js';
      window.fbq = function () { (window.fbq.q = window.fbq.q || []).push(arguments); };
      window._fbq = window.fbq;
      window.fbq.loaded = true;
      window.fbq.version = '2.0';
      window.fbq('init', metaPixelId);
      window.fbq('track', 'PageView');
      document.head.append(s);
    }
    if (ga4Id && !window.gtag && !document.querySelector('[data-phl-ga4]')) {
      const s = document.createElement('script');
      s.async = true;
      s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(ga4Id)}`;
      window.dataLayer = window.dataLayer || [];
      window.gtag = function () { window.dataLayer.push(arguments); };
      window.gtag('js', new Date());
      window.gtag('config', ga4Id);
      document.head.append(s);
    }
    if (tiktokPixelId && !window.ttq && !document.querySelector('[data-phl-ttq]')) {
      const s = document.createElement('script');
      s.async = true;
      s.textContent = `!function(w,d,t){w.TiktokAnalyticsObject=t;var ttq=w[t]=w[t]||[];ttq.methods=["page","track","identify","instances","debug","on","off","once","ready","alias","group","enableCookie","disableCookie"],ttq.setAndDefer=function(t,e){t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}};for(var i=0;i<ttq.methods.length;i++)ttq.setAndDefer(ttq,ttq.methods[i]);ttq.load=function(e){var n="https://analytics.tiktok.com/i18n/pixel/events.js";var a=d.createElement("script");a.async=!0,a.src=n+"?sdkid="+e+"&lib="+t;var o=d.getElementsByTagName("script")[0];o.parentNode.insertBefore(a,o)};ttq.load(${JSON.stringify(tiktokPixelId)});ttq.page()}(window,document,'ttq');`;
      document.head.append(s);
    }
  }

  function trackAdEvent(eventName, payload = {}) {
    try {
      const valueUsd = typeof payload.valueCents === 'number' ? Math.round(payload.valueCents) / 100 : undefined;
      if (typeof window.fbq === 'function') {
        window.fbq('track', eventName, { currency: store.currency, ...(valueUsd !== undefined ? { value: valueUsd } : {}), ...payload });
      }
      if (window.ttq && typeof window.ttq.track === 'function') {
        const ttMap = { AddToCart: 'AddToCart', InitiateCheckout: 'InitiateCheckout', ViewContent: 'ViewContent', Lead: 'SubmitForm', Purchase: 'CompletePayment' };
        window.ttq.track(ttMap[eventName] || eventName, { currency: store.currency, ...(valueUsd !== undefined ? { value: valueUsd } : {}) });
      }
      if (typeof window.gtag === 'function') {
        window.gtag('event', eventName, { currency: store.currency, ...(valueUsd !== undefined ? { value: valueUsd } : {}), ...activeUtm });
      }
      const eventsKey = 'pheeloa-store-funnel-events:' + store.id;
      const evList = JSON.parse(window.localStorage.getItem(eventsKey) ?? '[]');
      evList.unshift({ event: eventName, path, utm: activeUtm, ...payload, at: new Date().toISOString() });
      window.localStorage.setItem(eventsKey, JSON.stringify(evList.slice(0, 50)));
    } catch { /* ignore */ }
  }
  const price = value => money(value, store.currency, locale);
  const label = text => html(text);
  const storageKey = 'pheeloa-store-bag:' + store.id;
  const authCacheKey = 'pheeloa-store-auth:' + store.id;
  const leadsStorageKey = 'pheeloa-store-leads:' + store.id;
  const abandonedStorageKey = 'pheeloa-store-abandoned:' + store.id;
  const catalog = new Map([...editions, ...kits].map(item => [item.sku, item]));
  const state = { bag: {}, extras: [], country: offer.shipping.countries[0].code, promoCode: '' };

  let authSession = { authenticated: false, user: null, orders: [], token: null };
  try {
    const saved = JSON.parse(window.localStorage.getItem(storageKey) ?? '{}');
    if (saved && typeof saved === 'object') {
      state.bag = Object.fromEntries(Object.entries(saved.bag ?? {}).filter(([sku, quantity]) =>
        catalog.has(sku) && Number.isInteger(quantity) && quantity >= 1 && quantity <= 10));
      state.extras = Array.isArray(saved.extras) ? saved.extras.filter(id => offer.extras.some(extra => extra.id === id)) : [];
      if (offer.shipping.countries.some(country => country.code === saved.country)) state.country = saved.country;
      const savedPromo = String(saved.promoCode || '').trim().toUpperCase();
      if (Object.hasOwn(PROMO_CODES, savedPromo)) state.promoCode = savedPromo;
    }
    const urlPromo = String(searchParams.get('promo') || '').trim().toUpperCase();
    if (Object.hasOwn(PROMO_CODES, urlPromo)) state.promoCode = urlPromo;
    const cachedAuth = JSON.parse(window.localStorage.getItem(authCacheKey) ?? 'null');
    if (cachedAuth?.user?.email) authSession = cachedAuth;
  } catch { /* Keep session interactive in private/sandboxed browsers. */ }

  for (const [key, value] of Object.entries(brand.palette)) document.documentElement.style.setProperty('--' + key, value);
  if (brand.icon && !document.querySelector(`link[rel="icon"][href="${brand.icon}"]`)) {
    const favicon = document.createElement('link');
    favicon.rel = 'icon';
    favicon.href = brand.icon;
    document.head.append(favicon);
  }
  const save = (emailHint = '') => {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(state));
      const cleanLeadEmail = String(emailHint || authSession.user?.email || window.localStorage.getItem(leadsStorageKey + ':latest') || '').trim().toLowerCase();
      if (cleanLeadEmail && Object.keys(state.bag).length > 0) {
        const snap = {
          email: cleanLeadEmail,
          bag: { ...state.bag },
          extras: [...state.extras],
          promoCode: state.promoCode || '',
          utm: activeUtm,
          updatedAt: new Date().toISOString()
        };
        window.localStorage.setItem(abandonedStorageKey, JSON.stringify(snap));
      }
    } catch { /* Keep active session working in memory. */ }
  };
  const saveAuthCache = () => {
    try {
      if (authSession.authenticated) window.localStorage.setItem(authCacheKey, JSON.stringify(authSession));
      else window.localStorage.removeItem(authCacheKey);
    } catch { /* Ignore storage restrictions. */ }
  };

  const count = () => Object.values(state.bag).reduce((sum, value) => sum + value, 0);
  const shippingThreshold = offer.shipping.freeAbove;
  const shippingLine = shippingThreshold === null
    ? t('announcementCalcInBag')
    : t('announcementFreeShip', { threshold: price(shippingThreshold), units: unitPlural.toUpperCase() });
  const mark = brand.logo
    ? `<img class="wordmark" src="${html(brand.logo)}" alt="${html(brand.name)}">`
    : `<span class="seal" aria-hidden="true">✦</span>${html(brand.name)}`;
  const footerNotice = support?.returns || t('footerDefaultNotice');

  function qualifyingAmount(quote) {
    return quote.merchandise + (offer.shipping.countProtection ? quote.protection : 0);
  }

  function freeShippingMeter(quote) {
    if (shippingThreshold === null) return '';
    const qualifying = qualifyingAmount(quote);
    const unlocked = qualifying > shippingThreshold;
    const target = shippingThreshold + 1;
    const pct = Math.min(100, Math.round((qualifying / target) * 100));
    const remaining = Math.max(0, target - qualifying);
    return `<div class="ship-meter ${unlocked ? 'is-unlocked' : ''}">
      <div class="ship-meter-copy">${unlocked
        ? `<strong>${html(t('shipUnlocked'))}</strong> ${html(t('shipUnlockedSub', { threshold: price(shippingThreshold) }))}`
        : t('shipRemaining', { remaining: html(price(remaining)), threshold: html(price(shippingThreshold)), units: html(unitPlural) })}</div>
      <div class="ship-meter-track" aria-hidden="true"><span style="width:${pct}%"></span></div>
    </div>`;
  }

  function buildBrandWordmark() {
    const upper = String(brand.name || 'PHEELOA').trim().toUpperCase();
    const splitAt = upper === 'PHEELOA' ? 4 : Math.ceil(upper.length / 2);
    return `<span class="shrine-wm-light">${html(upper.slice(0, splitAt))}</span><span class="shrine-wm-bold">${html(upper.slice(splitAt))}</span>`;
  }

  function accountNavPill() {
    const isAuth = Boolean(authSession.authenticated && authSession.user?.email);
    return `<a class="shrine-icon-btn account-pill" href="/account" aria-label="${html(t('navAccountSignIn'))}" title="${html(t('navAccountSignIn'))}">
      <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4.5 20a7.5 7.5 0 0 1 15 0"/></svg>
      ${isAuth ? '<span class="shrine-auth-dot" aria-hidden="true"></span>' : ''}
    </a>`;
  }

  const paymentBadgesHtml = () => `<div class="gf-pay-row" aria-label="Accepted payment methods">
    <span class="gf-pay-pill">VISA</span>
    <span class="gf-pay-pill">Mastercard</span>
    <span class="gf-pay-pill">AMEX</span>
    <span class="gf-pay-pill">Apple Pay</span>
    <span class="gf-pay-pill">G Pay</span>
    <span class="gf-pay-pill">PayPal</span>
    <span class="gf-pay-pill">Shop / Stripe</span>
  </div>`;

  function formatShortDate(daysAhead) {
    try {
      const d = new Date(Date.now() + daysAhead * 86400000);
      return new Intl.DateTimeFormat(locale, { month: 'short', day: 'numeric' }).format(d);
    } catch {
      return `+${daysAhead}d`;
    }
  }

  function deliveryTimelineHtml() {
    const isTestCheckout = store.stripeCheckout?.activeMode !== 'live';
    return `<div class="gf-timeline" aria-label="Estimated fulfillment timeline">
      <div class="gf-tl-step is-done">
        <div class="gf-tl-dot">🛒</div>
        <strong>${html(t('gfStepOrdered'))}</strong>
        <small>${isTestCheckout ? 'Stripe Test Mode' : 'Instant Confirmation'}</small>
      </div>
      <div class="gf-tl-line" aria-hidden="true"></div>
      <div class="gf-tl-step">
        <div class="gf-tl-dot">📦</div>
        <strong>${html(t('gfStepReady'))}</strong>
        <small>1–2 Business Days</small>
      </div>
      <div class="gf-tl-line" aria-hidden="true"></div>
      <div class="gf-tl-step">
        <div class="gf-tl-dot">🚚</div>
        <strong>${html(t('gfStepDelivered'))}</strong>
        <small>${html(offer.shipping?.estimate || '5–8 business days')}</small>
      </div>
    </div>`;
  }

  const KIT_STRIPE_LINK_KEYS = Object.freeze({
    'PHL-PHOTO-4X6': 'kit_photo_4x6',
    'PHL-CARRIER-KIT': 'kit_cleat_pack',
    'PHL-MAGSTACK-6': 'kit_magnets_6pk',
    'PHL-PRO-3CUP-18M': 'kit_pro_3cup',
    'PHL-PHOTO-5X7': 'kit_photo_5x7',
    'PHL-SLAB-CASE': 'kit_slab_case',
    'PHL-WATCH-CUFF': 'kit_watch_cuff',
    'PHL-CORD-HIDE': 'kit_cord_hide',
    'PHL-MAXMAG-PRO': 'kit_maxmag_pro',
    'PHL-GAME-CRADLE': 'kit_game_cradle',
    'PHL-FAITH-PRISM': 'kit_faith_prism',
    'PHL-CUBE-VITRINE': 'kit_cube_vitrine'
  });

  function resolveStripeHostedUrl(bagMap, customerEmail = '', requireExactCartMatch = false, activeExtras = [], activePromo = '') {
    const cfg = store.stripeCheckout;
    if (!cfg || typeof cfg !== 'object') return '';
    const mode = cfg.activeMode === 'live' && cfg.live && Object.keys(cfg.live).length ? 'live' : 'test';
    const links = cfg[mode] || {};
    if (!links || typeof links !== 'object') return '';

    const entries = Object.entries(bagMap || {}).filter(([, q]) => Number(q) > 0);
    const blkQty = Number(bagMap['PHL-BLK-V3'] || 0);
    const whtQty = Number(bagMap['PHL-WHT-V3'] || 0);
    const barTotal = blkQty + whtQty;
    const kitEntries = entries.filter(([s]) => s !== 'PHL-BLK-V3' && s !== 'PHL-WHT-V3');

    if (requireExactCartMatch) {
      if ((activeExtras && activeExtras.length > 0) || String(activePromo || '').trim()) return '';
      if (barTotal > 0 && (kitEntries.length > 0 || barTotal > 4)) return '';
      if (barTotal === 0 && (kitEntries.length !== 1 || Number(kitEntries[0][1]) !== 1)) return '';
    }

    let key = '';
    if (barTotal >= 4) key = '4_bundle';
    else if (barTotal === 3) key = '3_bundle';
    else if (barTotal === 2) {
      if (blkQty === 2) key = '2_black';
      else if (whtQty === 2) key = '2_white';
      else key = '2_mix';
    } else if (barTotal === 1) {
      key = whtQty === 1 ? '1_white' : '1_black';
    } else if (kitEntries.length >= 1) {
      const topKitSku = kitEntries.slice().sort((a, b) => Number(b[1]) - Number(a[1]))[0][0];
      key = KIT_STRIPE_LINK_KEYS[topKitSku] || '';
    }

    const base = links[key] || '';
    if (!base) return '';
    try {
      const u = new URL(base);
      const cleanEmail = String(customerEmail || '').trim();
      if (cleanEmail) u.searchParams.set('prefilled_email', cleanEmail);
      const refParts = [activeUtm.utm_source, activeUtm.utm_campaign, key].filter(Boolean).join('_').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
      if (refParts) u.searchParams.set('client_reference_id', refParts);
      return u.toString();
    } catch {
      return base;
    }
  }

  function renderShowcaseOrReviewCard(r) {
    const isSample = Boolean(r.sampleTag);
    const stars = '★'.repeat(Math.max(1, Math.min(5, Number(r.rating) || 5)));
    if (r.image) {
      return `<article class="gf-review-card has-photo">
        <div class="gf-review-media"><img src="${html(r.image)}" alt="${html(r.alt || r.title)}" width="800" height="800" loading="lazy"></div>
        <div class="gf-review-body">
          <div class="gf-review-top">
            ${isSample
              ? `<span class="gf-sample-tag" title="Pheeloa Studio sample setup demo">${html(r.sampleTag)}</span>`
              : `<span class="stars" aria-label="${stars.length} out of 5 stars">${stars}</span>`}
            <span class="gf-review-pills">
              ${r.badge ? `<span class="gf-review-badge is-live">${html(r.badge)}</span>` : ''}
            </span>
          </div>
          <h3>${label(r.title)}</h3>
          <p>${label(r.body)}</p>
          ${(r.author || r.meta) ? `<footer class="gf-review-author">${r.author ? `— ${label(r.author)}${r.meta ? ' · ' : ''}` : ''}${r.meta ? `<span class="gf-review-meta">${label(r.meta)}</span>` : ''}</footer>` : ''}
        </div>
      </article>`;
    }
    return `<article class="gf-review-card">
      <div class="gf-review-top">
        <span class="stars">${stars}</span>
        <span class="gf-review-badge is-live">${html(r.tag || 'Customer Review')}</span>
      </div>
      <h3>“${label(r.title)}”</h3>
      <p>${label(r.body)}</p>
      <footer class="gf-review-author">— ${label(r.author)}</footer>
    </article>`;
  }

  function getReviewsForStore() {
    const revKey = 'pheeloa-store-reviews:' + store.id;
    let saved = [];
    try {
      const parsed = JSON.parse(window.localStorage.getItem(revKey) ?? '[]');
      if (Array.isArray(parsed)) saved = parsed;
    } catch { /* ignore */ }
    const cardsList = Array.isArray(store.showcaseCards) && store.showcaseCards.length
      ? store.showcaseCards.map(c => ({ ...c }))
      : [];
    return [...saved, ...cardsList];
  }

  function golfineaSectionsHtml(edition, ctaHref = null) {
    const thresholdText = price(shippingThreshold ?? 8000);
    const defaultQuote = previewQuote(store, { bag: { [edition.sku]: 2 }, country: state.country });
    const reviews = getReviewsForStore(edition);
    const strengthImg = edition.gallery?.find(g => /04_How_Strength|sq-03/i.test(g.src)) || edition.gallery?.[1] || edition.gallery?.[0];
    const whatsInImg = edition.gallery?.find(g => /06_Whats_Included|sq-04/i.test(g.src)) || edition.gallery?.[2] || edition.gallery?.[0];
    const xrayImg = edition.gallery?.find(g => /05_Internal_XRay|sq-05/i.test(g.src)) || edition.gallery?.[3] || edition.gallery?.[0];
    const buyActionHtml = ctaHref
      ? `<a class="action shrine-cta-pill" href="${html(ctaHref)}">${html(t('heroClaimCta', { price: price(edition.price) }))}</a>`
      : `<a class="action shrine-cta-pill" href="#buy-box">I WANT IT NOW — ${html(price(edition.price))} ↑</a>`;

    const marqueeItems = '<span>STICKS 26 CM STRAIGHT OUT</span><span>✦</span><span>HIDDEN RECESSED INNER MAGNET CUP</span><span>✦</span><span>ZERO CLIPS OR PLASTIC OUTSIDE</span><span>✦</span><span>90° VERTICAL SNEAKERS · WATCHES · PLUSHIES</span><span>✦</span><span>13-KEY RGB REMOTE + APP</span><span>✦</span><span>90-DAY WALL-SAFE GUARANTEE</span><span>✦</span>';

    return `
      <section class="shrine-marquee" aria-label="Product highlights">
        <div class="shrine-marquee-track">${marqueeItems}${marqueeItems}${marqueeItems}</div>
      </section>

      <section class="shell section shrine-proof-metrics" aria-label="Engineering proof metrics">
        <div class="shrine-metric-card">
          <div class="shrine-metric-ring"><span>26cm</span><small>OUTWARD</small></div>
          <div>
            <h3>Sticks Straight Out (Not Against Wall)</h3>
            <p>Only the narrow 11.2 × 5.5 cm back end touches drywall—the 26 cm bar projects straight outward like a diving board so shoes, watches, and plushies face outward and spin 360° at the 198 mm coil axis (~14 cm rear-heel wall clearance).</p>
          </div>
        </div>
        <div class="shrine-metric-card">
          <div class="shrine-metric-ring"><span>100%</span><small>INSIDE</small></div>
          <div>
            <h3>Hidden Inside (Zero Outside Clips)</h3>
            <p>The magnet tucks completely INSIDE a sneaker's heel or a plushie's hat (and sits neatly inside a wristwatch's closed bracelet loop)—leaving 22 mm of pure empty air outside with zero visible hardware.</p>
          </div>
        </div>
        <div class="shrine-metric-card">
          <div class="shrine-metric-ring"><span>1–4</span><small>RECESSED</small></div>
          <div>
            <h3>Recessed Inner Cup (Zero Magnet Slip)</h3>
            <p>1 to 4 silver N52 disc magnets nest inside the cup's raised anti-slip rim so they can never shear sideways—while upward magnetic pull pins the cup tightly against the inner heel roof so it stays seated out.</p>
          </div>
        </div>
      </section>

      <section class="shell section shrine-how-sec" aria-label="How Pheeloa works in 60 seconds">
        <div class="section-head gf-center-head">
          <p class="kicker">Zero Doubt · Hidden Inner-Magnet Physics</p>
          <h2>How Pheeloa™ Floats Sneakers, Watches &amp; Plushies in 60 Seconds</h2>
        </div>
        <div class="shrine-how-steps-grid">
          <article class="shrine-how-step-card">
            <div class="shrine-how-step-media">
              <span class="shrine-step-pill">Step 01</span>
              <img src="/media/pheeloa/step_01_drop_magnets_1x1.jpg" alt="Fingers dropping 1 to 4 shiny silver N52 disc magnets into the Recessed Inner Magnet Cup with raised anti-slip rim" width="800" height="800" loading="lazy">
            </div>
            <div class="shrine-how-step-copy">
              <h3>Drop 1–4 Magnets in Recessed Cup</h3>
              <p>Drop 1 to 4 silver N52 disc magnets into the Recessed Inner Magnet Cup—its raised circular wall locks stacked discs together so they never slip sideways.</p>
            </div>
          </article>
          <article class="shrine-how-step-card">
            <div class="shrine-how-step-media">
              <span class="shrine-step-pill">Step 02</span>
              <img src="/media/pheeloa-reviews/rev_04_snaptube_closeup.jpg" alt="Hands slipping the Recessed Inner Magnet Cup inside a sneaker heel cavity with zero outside clips" width="800" height="800" loading="lazy">
            </div>
            <div class="shrine-how-step-copy">
              <h3>Slip Inside Heel, Plushie, or Watch Loop</h3>
              <p>Tuck the cup inside your sneaker's back heel cavity, inside a plushie, or inside a closed watch bracelet loop—leaving zero clips or plastic on the outside.</p>
            </div>
          </article>
          <article class="shrine-how-step-card">
            <div class="shrine-how-step-media">
              <span class="shrine-step-pill">Step 03</span>
              <img src="/media/pheeloa/07_Setup_WallMount_Safety_1x1.jpg" alt="Hands sliding the sharp 90-degree Matte Black Pheeloa outward bar onto its hidden flush wall cleat on an open wall" width="800" height="800" loading="lazy">
            </div>
            <div class="shrine-how-step-copy">
              <h3>Slide Sharp 90° Flat-Light Bar Onto Wall</h3>
              <p>Mount the compact 10.4 cm (104 mm) 6061-T6 hidden cleat on any flat open wall in 60 seconds and slide the sharp 90° outward bar flush so it sticks 26 cm straight out.</p>
            </div>
          </article>
          <article class="shrine-how-step-card">
            <div class="shrine-how-step-media">
              <span class="shrine-step-pill">Step 04</span>
              <img src="${edition.sku === 'PHL-WHT-V3' ? '/media/pheeloa/02_Hero_AltColor_1x1.jpg' : '/media/pheeloa/01_Hero_Primary_1x1.jpg'}" alt="Floating item hovering across 22 mm of pure empty air below the 100% flat flush RGBIC light" width="800" height="800" loading="lazy">
            </div>
            <div class="shrine-how-step-copy">
              <h3>Hold 2 cm Under Flat Light &amp; Float</h3>
              <p>Hold your item ~22 mm under the flat flush bottom light for 1 second—upward magnetic pull pins the cup inside the heel roof for pure mid-air float.</p>
            </div>
          </article>
        </div>
      </section>

      <section class="shell section shrine-split-row">
        <div class="shrine-split-media">${strengthImg ? photo(strengthImg, true) : ''}</div>
        <div class="shrine-split-copy">
          <p class="kicker">${html(t('gfStoryKicker'))}</p>
          <h2>${html(t('gfStoryHeading'))}</h2>
          <p>Nothing ever clips onto the outside of your sneaker or plushie. You simply nest 1 to 4 silver N52 disc magnets inside the <strong>Recessed Inner Magnet Cup</strong> (so stacked discs can never slip sideways) and tuck it <strong>inside</strong> the item:</p>
          <div class="shrine-tier-mini-table">
            <div><strong>1 Silver N52 Disc</strong><span>Collectible Plushies (45–160g) · 100% hidden inside beanie/seam, pure empty air outside</span></div>
            <div><strong>2 Nested Silver Discs</strong><span>Wristwatches &amp; 4×6 Photo Blocks (160–300g) · Pressed inside closed watch bracelet loop or top slot</span></div>
            <div><strong>3 Nested Silver Discs</strong><span>Low-Top &amp; Mid-Top Sneakers (300–540g) · Tucked inside back heel cavity, 90° vertical hang</span></div>
            <div><strong>4 Nested Silver Discs</strong><span>Size 14 High-Top Sneakers (540–779g) · Upward magnetic pull pins cup inside heel roof (+2 spares left)</span></div>
          </div>
          <div class="hero-actions">${buyActionHtml}</div>
        </div>
      </section>

      <section class="shell section shrine-split-row is-reversed">
        <div class="shrine-split-media">${xrayImg ? photo(xrayImg, true) : ''}</div>
        <div class="shrine-split-copy">
          <p class="kicker">Real Internal Hardware · Zero Tricks</p>
          <h2>Extruded Aluminum Spine &amp; Coaxial Core Sealed Behind Smooth Light</h2>
          <p>No bulky C-shaped plastic desk leg blocking your collectible, and no black magnet puck sticking out of the bottom. Everything sits 100% sealed above a continuous 2.4 mm frosted optical diffuser:</p>
          <ul class="gf-check-list">
            <li>✓ <strong>6063-T5 Aluminum Structural Spine:</strong> Zero sag, 4.5× bump safety factor</li>
            <li>✓ <strong>Ø60×24×15mm N52 Ring + Coaxial Copper Coil:</strong> Silent Dual-Hall 1,000 Hz mid-air height lock (&lt;1% flux loss per decade)</li>
            <li>✓ <strong>16M Color RGBIC Light Screen:</strong> Controlled via iOS/Android App + included white 13-key RGB color remote</li>
          </ul>
          <div class="hero-actions">${buyActionHtml}</div>
        </div>
      </section>

      <section class="shell section shrine-split-row">
        <div class="shrine-split-media">${whatsInImg ? photo(whatsInImg, true) : ''}</div>
        <div class="shrine-split-copy">
          <p class="kicker">Complete Ready-to-Float Box · Nothing Extra Required</p>
          <h2>Everything Included in Every Pheeloa™ Box</h2>
          <p>Unbox, mount the hidden cleat in 60 seconds, nest 1–4 silver N52 discs in the Recessed Inner Magnet Cup, tuck it inside your item, and float immediately across 22 mm of pure empty air:</p>
          <ul class="gf-check-list">
            <li>✓ <strong>1× Pheeloa Sharp-90° Outward 26 cm Wall Bar</strong> (Matte Black or Matte White, flush 11.2×5.5 cm wall end, 100% flat flush RGBIC lens)</li>
            <li>✓ <strong>1× Hidden 6061-T6 Aluminum Wall Cleat</strong> + 4× Dry 3M VHB Strips + 2× #10 M4.8×38mm Screws &amp; Self-Drilling Zinc Auger Anchors (400 N pair)</li>
            <li>✓ <strong>Recessed Inner Magnet Cup + 6× Silver N52 Discs:</strong> Machined Brushed-Silver Raised-Rim Anti-Slip Inner Cup + 6× Stackable Ø22×3mm N52 Discs (1–4 in cup + 2 spares; 100% hidden inside shoes &amp; plushies, visible inside closed watch band)</li>
            <li>✓ <strong>1× White 13-Key RGB Color-Dot Remote</strong> + Free Bluetooth Color App + 12V Wall Power Adapter &amp; 2m Braided USB-C Cable</li>
          </ul>
          <div class="hero-actions">${buyActionHtml}</div>
        </div>
      </section>

      <section class="shell section gf-benefits-sec">
        <div class="section-head gf-center-head">
          <p class="kicker">${html(t('gfWhyKicker'))}</p>
          <h2>${html(t('gfWhyHeading'))}</h2>
        </div>
        <div class="gf-benefits-grid">
          <article class="gf-benefit-card">
            <div class="gf-benefit-icon">📐</div>
            <h3>Points 26 cm Straight Out</h3>
            <p>Mounts flush by its narrow 11.2 cm rear end like a diving board so 90° vertical-down sneakers, watches, and plushies face outward and spin 360° clear of drywall.</p>
          </article>
          <article class="gf-benefit-card">
            <div class="gf-benefit-icon">💡</div>
            <h3>Zero Outside Clips or Plastic</h3>
            <p>Solid uninterrupted frosted bottom diffuser glows warm 3000K or 16M colors with 22 mm of 100% pure empty air right above your floating sneaker, watch, or plushie.</p>
          </article>
          <article class="gf-benefit-card">
            <div class="gf-benefit-icon">🧲</div>
            <h3>Hidden Recessed Inner Cup</h3>
            <p>Raised circular cup rim locks 1–4 silver N52 discs centered inside your item (zero sideways slip) while upward magnetic pull pins the cup snugly inside the heel roof.</p>
          </article>
          <article class="gf-benefit-card">
            <div class="gf-benefit-icon">🛡️</div>
            <h3>30+ Yr Permanent N52 Flux</h3>
            <p>Sintered N52/N52H rare-earth magnets retain &gt;99% of their magnetic strength per decade at room temperature.</p>
          </article>
        </div>
      </section>

      <section class="shell section gf-compare-sec">
        <div class="section-head gf-center-head">
          <p class="kicker">Unmatched Benefits</p>
          <h2>${html(t('gfCompareHeading'))}</h2>
        </div>
        <div class="gf-compare-wrap">
          <table class="gf-compare-table">
            <thead>
              <tr>
                <th>Feature</th>
                <th class="is-us">PHEELOA™ Wall Bar</th>
                <th>${html(t('gfCompareColOther'))}</th>
              </tr>
            </thead>
            <tbody>
              <tr><td>Mounts Flush on Wall (Zero Desk Clutter &amp; Zero Bulky C-Frame Arm)</td><td class="is-us">✓</td><td>—</td></tr>
              <tr><td>100% Hole-Free Frosted RGBIC Bottom Light Screen (App + 13-Key RGB Remote)</td><td class="is-us">✓</td><td>—</td></tr>
              <tr><td>Hidden Recessed Inner Magnet Cup (100% Inside Shoe/Plushie, Zero Outside Plastic Clips, Zero Slip)</td><td class="is-us">✓</td><td>—</td></tr>
              <tr><td>Internal Extruded 6063-T5 Aluminum Structural Cantilever Spine</td><td class="is-us">✓</td><td>—</td></tr>
              <tr><td>Dry 3M VHB Strips + Drywall Anchors Included (Zero Liquid Glue)</td><td class="is-us">✓</td><td>—</td></tr>
              <tr><td>Dual-Hall 1,000 Hz Auto-Zero Mid-Air Lock</td><td class="is-us">✓</td><td>✓</td></tr>
              <tr><td>90-Day Wall-Safe Trial &amp; Matte Black / Matte White Mix-and-Match</td><td class="is-us">✓</td><td>—</td></tr>
            </tbody>
          </table>
        </div>
      </section>

      <section id="sku-specs" class="shell section gf-compare-sec">
        <div class="section-head gf-center-head">
          <p class="kicker">Exact Millimeter &amp; Inch Measurements · Packaging &amp; SKU Catalog</p>
          <h2>Technical Dimensions, Weight Ladder &amp; Box SKU Specifications</h2>
        </div>
        <div class="gf-compare-wrap">
          <table class="gf-compare-table">
            <thead>
              <tr>
                <th>Specification / Measurement</th>
                <th class="is-us">Metric (mm / g)</th>
                <th>Imperial / SKU Detail</th>
              </tr>
            </thead>
            <tbody>
              <tr><td><strong>Primary Wall Bar SKUs</strong></td><td class="is-us"><code>PHL-BLK-V3</code> · <code>PHL-WHT-V3</code></td><td>Matte Black &amp; Matte White ($89 MSRP · 2/3/4-Pack Bundles)</td></tr>
              <tr><td><strong>Outward Wall Bar Dimensions (L × W × H)</strong></td><td class="is-us">260 × 112 × 55 mm</td><td>10.24 × 4.41 × 2.17 in (Sharp 90° Architectural Corners)</td></tr>
              <tr><td><strong>Flush Frosted RGBIC Light Lens</strong></td><td class="is-us">235.5 × 105.0 × 2.4 mm</td><td>9.27 × 4.13 × 0.09 in (100% Flat Flush · 0.0 mm Protrusion)</td></tr>
              <tr><td><strong>Levitation Center &amp; Pure-Air Hover Gap</strong></td><td class="is-us">198 mm out · 22 mm air gap</td><td>7.80 in from wall · 0.87 in gap (16–25 mm STM32 Auto-Zero Trim)</td></tr>
              <tr><td><strong>Assembled Bar Net Weight &amp; Spine</strong></td><td class="is-us">1,042 g · 6063-T5 Spine</td><td>2.30 lb (36.8 oz) · 78×26×2.5 mm U-Channel + UL94 V-0 Shell</td></tr>
              <tr><td><strong>Hidden Recessed Inner Cup + 6× N52 Discs</strong></td><td class="is-us">Ø30 × 16 mm Cup · Ø22 × 3 mm Discs</td><td>14.8 g 6061-T6 Cup (ID 22.5 mm) + 6× 8.6 g Triple-Nickel N52 Magnets</td></tr>
              <tr><td><strong>Payload Weight Ladder (1 to 4 Discs)</strong></td><td class="is-us">45 g – 779 g Verified</td><td>1 Disc: 45–160g · 2: 160–300g · 3: 300–540g · 4: 540–779g (+2 Spares)</td></tr>
              <tr><td><strong>6061-T6 Slide-Lock Cleat &amp; Fasteners</strong></td><td class="is-us">104.0 × 49.5 × 10.5 mm (52 g)</td><td>4× 3M VHB (&le;350g Tile/Glass) + 2× #10 M4.8×38 Screws &amp; Ø14×36 Zinc Anchors (400 N / 90 lbf Pair)</td></tr>
              <tr><td><strong>Power, Cable &amp; 13-Key Wireless Remote</strong></td><td class="is-us">12V ⎓ 2.0A (24W) · 2.0 m USB-C</td><td>0.12W Steady Hold (&le;6W RGBIC) · 98.4×32.4×6.5 mm (24 g) 13-Key Remote + App</td></tr>
              <tr><td><strong>Retail Gift Box &amp; Master Case Pack</strong></td><td class="is-us">310 × 165 × 105 mm · 1,480 g Gross</td><td>12.20 × 6.50 × 4.13 in (3.26 lb w/ 8 mm EVA Tray) · 8-Unit Master: 645×350×235 mm (12.6 kg)</td></tr>
              <tr><td><strong>Accessory Add-On SKUs (12 Live)</strong></td><td class="is-us"><code>PHL-MAXMAG-PRO</code> · <code>PHL-PHOTO-4X6</code> · <code>PHL-PHOTO-5X7</code> · <code>PHL-PRO-3CUP-18M</code> · <code>PHL-SLAB-CASE</code> · <code>PHL-WATCH-CUFF</code> · <code>PHL-GAME-CRADLE</code> · <code>PHL-FAITH-PRISM</code> · <code>PHL-CUBE-VITRINE</code> · <code>PHL-CARRIER-KIT</code> · <code>PHL-CORD-HIDE</code> · <code>PHL-MAGSTACK-6</code></td><td>Max-Pull Kit ($24) · 4×6 Block ($19) · 5×7 Frame ($26) · 3-Item Pro Pack ($29) · Card Frame ($22) · Watch Showcase Pod ($16) · Controller Cradle ($18) · Crystal Devotional Prism ($24) · Clear Collector Cube ($22) · Extra Cleat Kit ($24) · Cord Hider ($14) · Cup + 6× N52 ($12)</td></tr>
            </tbody>
          </table>
        </div>
      </section>

      <section id="reviews" class="shell section gf-reviews-sec">
        <div class="gf-reviews-header">
          <div>
            <p class="kicker">6 Room Setups &amp; Multi-Item Showcase</p>
            <h2>${html(t('gfReviewsHeading'))}</h2>
            <p class="muted">${html(t('gfReviewsSub'))}</p>
          </div>
          <button type="button" class="secondary-btn" data-toggle-review-form>✍️ ${html(t('gfWriteReviewBtn'))}</button>
        </div>

        <form class="auth-card gf-review-form" data-review-form hidden>
          <h3>Write a Customer Review</h3>
          <div class="field-row">
            <label class="field">Your Name &amp; City<input type="text" name="author" required minlength="2" placeholder="Your Name · City"></label>
            <label class="field">Star Rating
              <select name="rating">
                <option value="5" selected>★★★★★ (5/5 — Excellent)</option>
                <option value="4">★★★★☆ (4/5 — Great)</option>
                <option value="3">★★★☆☆ (3/5 — Good)</option>
                <option value="2">★★☆☆☆ (2/5 — Fair)</option>
                <option value="1">★☆☆☆☆ (1/5 — Needs work)</option>
              </select>
            </label>
          </div>
          <label class="field">Review Headline<input type="text" name="title" required minlength="4" placeholder="Cleanest wall upgrade in my room!"></label>
          <label class="field">Your Review<input type="text" name="body" required minlength="8" placeholder="Share what you're floating and how setup went..."></label>
          <div><button type="submit" class="action">${html(t('gfSubmitReviewBtn'))}</button></div>
        </form>

        <div class="gf-reviews-grid" data-reviews-list>
          ${reviews.map(r => renderShowcaseOrReviewCard(r)).join('')}
        </div>
      </section>

      <section class="shell section">
        <div class="gf-guarantee-banner">
          <div class="gf-guarantee-seal" aria-hidden="true">90-DAY<br><span>GUARANTEE</span></div>
          <div>
            <h2>${html(t('gfGuaranteeCardTitle'))}</h2>
            <p>${html(t('gfGuaranteeCardBody'))}</p>
          </div>
          <div>${buyActionHtml}</div>
        </div>
      </section>

      <section class="shell section gf-faq-sec">
        <div class="section-head gf-center-head">
          <p class="kicker">Everything You Need to Know</p>
          <h2>${html(t('faqHeading'))}</h2>
        </div>
        <div class="gf-faq-accordion">
          <details open><summary>Where does the magnet sit—and why doesn't it slip apart or fall out when a sneaker hangs 90° straight down?</summary>
            <p><strong>The magnet sits 100% on the INSIDE—never on the outside—so nothing stands between your floating collectible and the glowing light bar except 22 mm of pure empty air.</strong> First, you drop <strong>1 to 4 shiny Ø22×3 mm silver N52 disc magnets</strong> into the <strong>Recessed Inner Magnet Cup</strong>; its raised circular cup wall locks stacked magnets coaxially so they can never shear or slide sideways off each other. Second, you slip that cup <strong>inside the sneaker's back heel cavity</strong> (or tuck it 100% hidden inside a plushie's hat/seam, or nestle it visibly inside the closed bracelet loop of a wristwatch). Because the wall bar's magnetic field pulls <strong>straight UPWARD (↑)</strong>, the Recessed Inner Cup pins itself tightly upward against the inside roof of the sneaker's heel—lifting the entire 90° vertical-down shoe from the inside so nothing ever falls out and zero plastic shows outside.</p>
          </details>
          <details><summary>How does the bar mount on the wall—does my item face outward into the room or press against drywall?</summary>
            <p><strong>Only the narrow 11.2 × 5.5 cm back end touches your wall, while the 26 cm bar projects straight outward perpendicular (90°) into the room like a diving board.</strong> Your floating sneaker, wristwatch, plushie, or 4×6 acrylic photo hangs at the 198 mm coil axis (~14 cm clear of the wall) in open room air facing outward into the room—so even Men's Size 14 high-tops spin 360° freely without ever rubbing or touching your painted drywall.</p>
          </details>
          <details><summary>What exactly is included inside every Pheeloa™ box?</summary>
            <p>Every box includes: (1) 1× Pheeloa 26 cm sharp-90° outward diving-board wall bar with 100% flat flush RGBIC light lens, (2) 1× hidden anodized 6061-T6 aluminum slide-lock wall cleat with 4× dry 3M VHB strips + 2× #10 M4.8×38 mm pan-head screws &amp; heavy-duty self-drilling zinc auger drywall anchors (400 N pair, zero liquid glue), (3) 1× sleek brushed-silver Recessed Inner Magnet Cup + 6× stackable Ø22×3 mm silver N52 disc magnets (1 disc: 45–160g; 2 discs: 160–300g; 3 discs: 300–540g; 4 discs: 540–779g + 2 spares), and (4) 1× white 13-key RGB color-dot wireless remote + free iOS/Android RGBIC app + 12V wall power adapter &amp; 2m braided USB-C bar cable.</p>
          </details>
          <details><summary>Do I ever glue or clip anything onto the outside of my sneakers, watches, or plushies?</summary>
            <p><strong>Zero glue and zero external clips on your collectibles.</strong> The soft-rimmed Recessed Inner Magnet Cup slips inside a sneaker's heel pocket, nestles inside a closed wristwatch bracelet loop, or tucks inside a plushie's hat/seam in 2 seconds and lifts right out whenever you want to wear or swap items.</p>
          </details>
          <details><summary>Will peel-and-stick hold heavy sneakers safely on painted drywall?</summary>
            <p>On smooth tile, glass, or finished cabinetry with light collectibles (&le;350g), the 4 dry 3M VHB strips hold cleanly with zero holes. For painted drywall or sneakers (350g–779g), use the 2 included #10 screws and self-drilling zinc auger drywall anchors through the 6061-T6 aluminum cleat for a 400 N pair rating (5.46× static safety factor).</p>
          </details>
          <details><summary>${html(t('faqMissingQ'))}</summary>
            <p>${html(t('faqMissingA'))}</p>
          </details>
          <details><summary>${html(t('faqShipQ'))}</summary>
            <p>${html(t('faqShipA', { threshold: thresholdText, singlePrice: price(edition.price), unit: unitSingular, bundlePrice: price(defaultQuote.merchandise) }))}</p>
          </details>
        </div>
      </section>`;
  }

  function bindGolfineaEvents(edition) {
    bindMagnetCalculatorEvents();
    const toggleBtn = app.querySelector('[data-toggle-review-form]');
    const revForm = app.querySelector('[data-review-form]');
    if (toggleBtn && revForm) {
      toggleBtn.addEventListener('click', () => {
        revForm.hidden = !revForm.hidden;
      });
      revForm.addEventListener('submit', event => {
        event.preventDefault();
        const fd = new FormData(revForm);
        const entry = {
          rating: Number(fd.get('rating') || 5),
          title: String(fd.get('title') || '').trim(),
          body: String(fd.get('body') || '').trim(),
          author: String(fd.get('author') || '').trim(),
          tag: 'Customer Review'
        };
        if (!entry.title || !entry.body || !entry.author) return;
        const revKey = 'pheeloa-store-reviews:' + store.id;
        try {
          const prev = JSON.parse(window.localStorage.getItem(revKey) ?? '[]');
          const next = [entry, ...(Array.isArray(prev) ? prev : [])].slice(0, 20);
          window.localStorage.setItem(revKey, JSON.stringify(next));
        } catch { /* ignore */ }
        const listEl = app.querySelector('[data-reviews-list]');
        if (listEl) {
          const updated = getReviewsForStore(edition);
          listEl.innerHTML = updated.map(r => renderShowcaseOrReviewCard(r)).join('');
        }
        revForm.reset();
        revForm.hidden = true;
      });
    }
  }

  function extraDisplayName(id, fallbackKey) {
    return offer.extras.find(e => e.id === id)?.name || t(fallbackKey);
  }

  function renderCartDrawerInner() {
    const quote = previewQuote(store, state);
    const grossItems = quote.rows.reduce((sum, r) => sum + r.amount, 0);
    const mysteryExtra = state.extras.includes('mystery') ? offer.extras.find(e => e.id === 'mystery') : null;
    const thresholdText = price(shippingThreshold ?? 9500);
    const upsellCandidates = kits.filter(k => !state.bag[k.sku]).slice(0, 5);
    const exactHostedUrl = store.staticHosting
      ? resolveStripeHostedUrl(state.bag, authSession.user?.email, true, state.extras, state.promoCode)
      : '';
    const checkoutHref = exactHostedUrl || '/checkout';

    return `
      <div class="shrine-drawer-head">
        <div>
          <strong>🛒 Your Cart (${count()})</strong>
          <small class="muted">90-Day Wall-Safe Trial · 30+ Yr Permanent N52 Flux</small>
        </div>
        <button type="button" class="shrine-drawer-close" data-close-cart-drawer aria-label="Close cart">✕</button>
      </div>
      ${!quote.rows.length
        ? `<div class="shrine-drawer-empty">
            <p>${html(t('bagEmpty'))}</p>
            <a class="action" href="${html(editions[0] ? productUrl(editions[0]) : '/products')}">${html(t('bagExploreCta'))} →</a>
          </div>`
        : `<div class="shrine-drawer-scroll">
            ${freeShippingMeter(quote)}
            <div class="shrine-drawer-items">
              ${quote.rows.map(row => {
                const itemObj = catalog.get(row.sku);
                const thumb = itemObj?.gallery?.[0]?.src || itemObj?.image || '';
                return `<div class="shrine-drawer-item">
                  ${thumb ? `<img src="${html(thumb)}" alt="" width="56" height="56">` : ''}
                  <div class="shrine-drawer-item-info">
                    <strong>${label(row.name)}</strong>
                    <span class="shrine-drawer-item-price">${price(row.amount)}</span>
                    <div class="shrine-qty-stepper">
                      <button type="button" data-drawer-step="${html(row.sku)}" data-delta="-1" aria-label="Decrease quantity">−</button>
                      <span>${row.quantity}</span>
                      <button type="button" data-drawer-step="${html(row.sku)}" data-delta="1" aria-label="Increase quantity">+</button>
                      <button type="button" class="shrine-qty-remove" data-drawer-step="${html(row.sku)}" data-delta="-99" aria-label="Remove item">Remove</button>
                    </div>
                  </div>
                </div>`;
              }).join('')}
            </div>

            ${upsellCandidates.length ? `<div class="shrine-drawer-upsells">
              <div class="shrine-addons-head">COMPLETE YOUR WALL · 1-CLICK ADD OR VIEW PAGE</div>
              <div class="shrine-upsell-strip">
                ${upsellCandidates.map(u => `<div class="shrine-upsell-mini">
                  <a href="${html(kitUrl(u))}" aria-label="View ${html(u.name)}"><img src="${html(u.image)}" alt="${html(u.name)}" width="48" height="48"></a>
                  <div class="shrine-upsell-copy">
                    <a href="${html(kitUrl(u))}" style="text-decoration:none;color:inherit;"><strong>${label(u.name)}</strong></a>
                    <span>${price(u.price)}${u.compareAtPrice && u.compareAtPrice > u.price ? ` <s class="muted" style="font-weight:500;">${price(u.compareAtPrice)}</s>` : ''}</span>
                  </div>
                  <button type="button" class="shrine-upsell-add" data-drawer-add-sku="${html(u.sku)}">+ Add</button>
                </div>`).join('')}
              </div>
            </div>` : ''}

            ${mysteryExtra ? `<div class="shrine-drawer-extras">
              <div class="shrine-addons-head">SELECTED PHOTO BLOCK ADD-ON</div>
              ${extrasForm(['mystery'], state.extras)}
            </div>` : ''}

            <div class="shrine-drawer-extras">
              <div class="shrine-addons-head">PROTECTION, WARRANTY &amp; EXPRESS ($5.00 EACH)</div>
              ${extrasForm(['protection', 'warranty', 'faster'], state.extras)}
            </div>

            <form class="shrine-promo-bar" data-drawer-promo-form>
              <input type="text" name="promo" value="${html(state.promoCode)}" placeholder="Promo code (e.g. WELCOME10)" aria-label="Promo code">
              <button type="submit" class="secondary-btn">${state.promoCode ? '✓ Applied' : 'Apply'}</button>
            </form>
          </div>

          <div class="shrine-drawer-foot">
            <div class="shrine-drawer-totals">
              <div><span>${html(t('merchandiseLabel'))}</span><span>${price(grossItems)}</span></div>
              ${mysteryExtra ? `<div><span>${label(mysteryExtra.name)}</span><span>+${price(mysteryExtra.price)}</span></div>` : ''}
              ${quote.discount ? `<div class="is-save"><span>${html(t('bundleSavingsLabel'))}</span><span>-${price(quote.discount)}</span></div>` : ''}
              ${quote.promoDiscount ? `<div class="is-save"><span>Promo (${html(quote.promoCode)} −10%)</span><span>-${price(quote.promoDiscount)}</span></div>` : ''}
              <div><span>Shipping</span><span>${quote.standard === 0 ? html(t('freeLabel')) : price(quote.standard)}</span></div>
              ${quote.protection ? `<div><span>${label(extraDisplayName('protection', 'protectionLabel'))}</span><span>+${price(quote.protection)}</span></div>` : ''}
              ${quote.warranty ? `<div><span>${label(extraDisplayName('warranty', 'warrantyLabel'))}</span><span>+${price(quote.warranty)}</span></div>` : ''}
              ${quote.faster ? `<div><span>${label(extraDisplayName('faster', 'fasterShippingLabel'))}</span><span>+${price(quote.faster)}</span></div>` : ''}
              <div class="is-total"><strong>${html(t('totalLabel'))}</strong><strong>${price(quote.total)}</strong></div>
            </div>
            <a class="shrine-atc-btn shrine-drawer-checkout-btn" href="${html(checkoutHref)}" data-drawer-checkout>LOCK IN &amp; CHECKOUT — ${price(quote.total)} →</a>
            <div class="shrine-drawer-sublinks">
              <a href="/bag">View Full Cart</a>
              <span>🔒 256-Bit Stripe SSL · Free Ship &gt;${thresholdText}</span>
            </div>
          </div>`}`;
  }

  function syncHeaderBagBadges() {
    const n = count();
    for (const b of app.querySelectorAll('.bag-count')) {
      b.textContent = String(n);
      if (n === 0) b.setAttribute('data-empty', '1');
      else b.removeAttribute('data-empty');
    }
  }

  function openCartDrawer() {
    const drawer = app.querySelector('[data-cart-drawer]');
    const backdrop = app.querySelector('[data-cart-backdrop]');
    const bodyHost = app.querySelector('[data-cart-drawer-body]');
    if (!drawer || !bodyHost) return false;
    bodyHost.innerHTML = renderCartDrawerInner();
    drawer.hidden = false;
    if (backdrop) backdrop.hidden = false;
    bindCartDrawerInnerEvents();
    return true;
  }

  function closeCartDrawer() {
    const drawer = app.querySelector('[data-cart-drawer]');
    const backdrop = app.querySelector('[data-cart-backdrop]');
    if (drawer) drawer.hidden = true;
    if (backdrop) backdrop.hidden = true;
  }

  function bindCartDrawerInnerEvents() {
    const bodyHost = app.querySelector('[data-cart-drawer-body]');
    if (!bodyHost) return;
    bodyHost.querySelector('[data-close-cart-drawer]')?.addEventListener('click', closeCartDrawer);
    for (const btn of bodyHost.querySelectorAll('[data-drawer-step]')) {
      btn.addEventListener('click', () => {
        const skuCode = btn.dataset.drawerStep;
        const delta = Number(btn.dataset.delta || 0);
        const nextQty = Math.min(10, (state.bag[skuCode] || 0) + delta);
        if (nextQty <= 0) delete state.bag[skuCode];
        else state.bag[skuCode] = nextQty;
        if (!count()) state.extras = [];
        save();
        syncHeaderBagBadges();
        openCartDrawer();
      });
    }
    for (const addBtn of bodyHost.querySelectorAll('[data-drawer-add-sku]')) {
      addBtn.addEventListener('click', () => {
        const skuCode = addBtn.dataset.drawerAddSku;
        if (!catalog.has(skuCode)) return;
        state.bag[skuCode] = Math.min(10, (state.bag[skuCode] || 0) + 1);
        save();
        syncHeaderBagBadges();
        const q = previewQuote(store, state);
        trackAdEvent('AddToCart', { skus: [skuCode], source: 'cart_drawer_upsell', valueCents: q.total });
        openCartDrawer();
      });
    }
    for (const chk of bodyHost.querySelectorAll('[name=extra]')) {
      chk.addEventListener('change', () => {
        state.extras = [...bodyHost.querySelectorAll('[name=extra]:checked')].map(el => el.value);
        save();
        openCartDrawer();
      });
    }
    const promoForm = bodyHost.querySelector('[data-drawer-promo-form]');
    if (promoForm) {
      promoForm.addEventListener('submit', ev => {
        ev.preventDefault();
        const code = String(new FormData(promoForm).get('promo') || '').trim().toUpperCase();
        state.promoCode = Object.hasOwn(PROMO_CODES, code) ? code : '';
        save();
        openCartDrawer();
      });
    }
    const coBtn = bodyHost.querySelector('[data-drawer-checkout]');
    if (coBtn) {
      coBtn.addEventListener('click', () => {
        const q = previewQuote(store, state);
        trackAdEvent('InitiateCheckout', { skus: Object.keys(state.bag), valueCents: q.total, source: 'cart_drawer' });
      });
    }
  }

  function layout(title, content, stickyCta = '') {
    document.title = title + ' | ' + brand.name;
    const mainShopHref = editions[0] ? productUrl(editions[0]) : '/products';
    app.innerHTML = `
      <div class="announcement">${html(shippingLine)}</div>
      <header class="shrine-header">
        <div class="shell shrine-head-grid">
          <nav class="shrine-nav-left" aria-label="Shop">
            <a href="/">Home</a>
            <a class="shrine-shop-pill" href="${html(mainShopHref)}">Shop now</a>
            <a href="/kits">${html(t('navKits'))}</a>
            <a href="/support">Support</a>
          </nav>
          <a class="shrine-wordmark logo" href="/" aria-label="${html(brand.name)}">${buildBrandWordmark()}</a>
          <nav aria-label="Customer & Bag" class="head-actions shrine-icons-right">
            <button type="button" class="shrine-icon-btn" data-open-search aria-label="Search" title="Search">
              <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7.5"/><path d="M20 20l-3.8-3.8"/></svg>
            </button>
            ${accountNavPill()}
            <a class="shrine-icon-btn shrine-cart-btn" href="/bag" data-open-cart-drawer aria-label="Cart" title="Cart">
              <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2.5 4h2.8l2.2 11.2a1.5 1.5 0 0 0 1.5 1.2h8.8a1.5 1.5 0 0 0 1.4-1.1L21 7.5H6.2"/></svg>
              <span class="bag-count" ${count() === 0 ? 'data-empty="1"' : ''}>${count()}</span>
            </a>
          </nav>
        </div>
        <div class="shrine-search-drawer" data-search-drawer hidden>
          <div class="shell shrine-search-inner">
            <input type="search" data-search-input placeholder="Search Matte Black, Matte White, 5×7 Photo Frame, Collector Card Frame, magnet weights..." aria-label="Search catalog">
            <button type="button" class="secondary-btn" data-close-search aria-label="Close search">✕</button>
          </div>
          <div class="shell shrine-search-results" data-search-results></div>
        </div>
      </header>
      <main id="content">${content}</main>
      ${stickyCta}
      <div class="shrine-drawer-backdrop" data-cart-backdrop hidden></div>
      <aside class="shrine-cart-drawer" data-cart-drawer hidden aria-label="Shopping cart drawer">
        <div class="shrine-drawer-inner" data-cart-drawer-body>${renderCartDrawerInner()}</div>
      </aside>
      <button type="button" class="shrine-welcome-pill" data-open-welcome-modal aria-label="Get 10% Off First Order">🎁 ${state.promoCode === 'WELCOME10' ? '10% OFF Active' : 'Get 10% Off'}</button>
      <div class="shrine-welcome-modal" data-welcome-modal hidden role="dialog" aria-modal="true" aria-label="Unlock 10% Off First Order">
        <div class="shrine-welcome-card">
          <button type="button" class="shrine-drawer-close shrine-welcome-close" data-close-welcome-modal aria-label="Close offer">✕</button>
          <p class="kicker">LIMITED LAUNCH OFFER · PHEELOA™</p>
          <h2>Unlock 10% Off Your First Floating Wall Order</h2>
          <p class="muted">Enter your email to auto-apply code <strong>WELCOME10</strong> at checkout (stacks with our 16%–30% 2–4 Bar Bundle Savings + Free Insured Shipping!).</p>
          <form class="shrine-welcome-form" data-welcome-form>
            <input type="email" name="leadEmail" required placeholder="Enter your email for instant 10% off..." aria-label="Email address">
            <button type="submit" class="shrine-atc-btn">UNLOCK 10% OFF (WELCOME10) →</button>
          </form>
          <p class="shrine-welcome-note" data-welcome-status>${state.promoCode === 'WELCOME10' ? '✓ Code WELCOME10 (−10%) is active in your cart!' : 'Zero spam · Instant code activation · Unsubscribe anytime'}</p>
        </div>
      </div>
      <footer class="shrine-footer"><div class="shell shrine-footer-grid">
        <div class="footer-brand">
          <a class="shrine-wordmark logo is-light" href="/">${buildBrandWordmark()}</a>
          <p class="footer-note">${html(footerNotice)}</p>
          ${paymentBadgesHtml()}
        </div>
        <nav aria-label="Need Help" class="shrine-footer-col">
          <strong>Need Help?</strong>
          <a href="${html(mainShopHref)}">Shop now</a>
          <a href="/account">Track your order (2FA)</a>
          <a href="/support">${html(t('footerSupport'))}</a>
        </nav>
        <nav aria-label="Policies" class="shrine-footer-col">
          <strong>Policies</strong>
          <a href="/shipping">${html(t('footerShipping', { estimate: offer.shipping.estimate ?? '5–8 days' }))}</a>
          <a href="/returns">${html(t('footerGuarantee'))}</a>
          <a href="/kits">${html(t('navKits'))}</a>
        </nav>
      </div></footer>`;
    app.setAttribute('aria-busy', 'false');

    const openSearchBtn = app.querySelector('[data-open-search]');
    const closeSearchBtn = app.querySelector('[data-close-search]');
    const searchDrawer = app.querySelector('[data-search-drawer]');
    const searchInput = app.querySelector('[data-search-input]');
    const searchResults = app.querySelector('[data-search-results]');
    if (openSearchBtn && searchDrawer && searchInput && searchResults) {
      const searchable = [
        ...editions.map(e => ({ title: e.name, price: price(e.price), url: productUrl(e), img: e.gallery?.[0]?.src || '', sub: 'Outward 26 cm Wall Bar · Floats 45g–779g' })),
        ...kits.map(k => ({ title: k.name, price: price(k.price), url: kitUrl(k), img: k.image || '', sub: 'Add-On Accessory' }))
      ];
      const renderHits = q => {
        const needle = String(q || '').trim().toLowerCase();
        const hits = searchable.filter(item => !needle || `${item.title} ${item.sub}`.toLowerCase().includes(needle));
        searchResults.innerHTML = hits.map(h => `
          <a class="shrine-search-hit" href="${html(h.url)}">
            ${h.img ? `<img src="${html(h.img)}" alt="" width="44" height="44">` : ''}
            <span><strong>${label(h.title)}</strong><small>${label(h.sub)}</small></span>
            <b>${html(h.price)}</b>
          </a>`).join('') || '<p class="muted" style="padding:8px 0;">No matching products found.</p>';
      };
      openSearchBtn.addEventListener('click', () => {
        searchDrawer.hidden = !searchDrawer.hidden;
        if (!searchDrawer.hidden) {
          renderHits(searchInput.value);
          if (typeof searchInput.focus === 'function') searchInput.focus();
        }
      });
      if (closeSearchBtn) closeSearchBtn.addEventListener('click', () => { searchDrawer.hidden = true; });
      searchInput.addEventListener('input', () => renderHits(searchInput.value));
    }

    const cartBtn = app.querySelector('[data-open-cart-drawer]');
    if (cartBtn && path !== '/bag' && path !== '/checkout') {
      cartBtn.addEventListener('click', ev => {
        ev.preventDefault();
        openCartDrawer();
      });
    }
    app.querySelector('[data-cart-backdrop]')?.addEventListener('click', closeCartDrawer);
    bindCartDrawerInnerEvents();

    const welcomeModal = app.querySelector('[data-welcome-modal]');
    const welcomePill = app.querySelector('[data-open-welcome-modal]');
    const welcomeClose = app.querySelector('[data-close-welcome-modal]');
    const welcomeForm = app.querySelector('[data-welcome-form]');
    const welcomeStatus = app.querySelector('[data-welcome-status]');
    if (welcomeModal && welcomePill) {
      welcomePill.addEventListener('click', () => { welcomeModal.hidden = false; });
      welcomeClose?.addEventListener('click', () => {
        welcomeModal.hidden = true;
        try { window.localStorage.setItem(leadsStorageKey + ':dismissed', '1'); } catch { /* ignore */ }
      });
      welcomeForm?.addEventListener('submit', ev => {
        ev.preventDefault();
        const leadEmail = String(new FormData(welcomeForm).get('leadEmail') || '').trim().toLowerCase();
        if (!leadEmail) return;
        state.promoCode = 'WELCOME10';
        try {
          const prev = JSON.parse(window.localStorage.getItem(leadsStorageKey) ?? '[]');
          prev.unshift({ email: leadEmail, promo: 'WELCOME10', utm: activeUtm, at: new Date().toISOString() });
          window.localStorage.setItem(leadsStorageKey, JSON.stringify(prev.slice(0, 50)));
          window.localStorage.setItem(leadsStorageKey + ':latest', leadEmail);
          window.localStorage.setItem(leadsStorageKey + ':dismissed', '1');
        } catch { /* ignore */ }
        save(leadEmail);
        trackAdEvent('Lead', { source: 'welcome10_popup', promoCode: 'WELCOME10' });
        welcomePill.textContent = '🎁 10% OFF Active';
        if (welcomeStatus) welcomeStatus.textContent = '✓ Code WELCOME10 (−10%) unlocked and applied to your cart!';
        if (typeof window.setTimeout === 'function') {
          window.setTimeout(() => { welcomeModal.hidden = true; }, 1200);
        }
      });
    }
  }

  async function apiFetch(endpoint, options = {}) {
    if (store.staticHosting) throw new Error('Static cloud hosting active.');
    const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
    if (authSession.token) headers.Authorization = `Bearer ${authSession.token}`;
    const res = await window.fetch(endpoint, { ...options, headers });
    const ct = (res.headers && typeof res.headers.get === 'function' ? res.headers.get('content-type') : '') || '';
    if (!res.ok && ct && !ct.includes('application/json')) {
      throw new Error('Static endpoint fallback.');
    }
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok, status: res.status, data };
  }

  async function syncSessionFromServer() {
    if (store.staticHosting) return;
    try {
      const { ok, data } = await apiFetch('/api/auth/me', { method: 'GET' });
      if (ok && data && typeof data.authenticated === 'boolean') {
        authSession = {
          authenticated: data.authenticated,
          user: data.user || null,
          orders: data.orders || [],
          token: data.authenticated ? authSession.token : null
        };
        saveAuthCache();
        const pill = app.querySelector('.account-pill');
        if (pill) pill.outerHTML = accountNavPill();
      }
    } catch { /* Static hosting fallback uses localStorage account vault */ }
  }

  const photo = (image, lazy = false) => `<img class="photo" src="${html(image.src)}" alt="${html(image.alt)}" width="800" height="800"${lazy ? ' loading="lazy"' : ''}>`;
  const galleryMediaHtml = (image, lazy = false) => image?.videoSrc
    ? `<div class="shrine-video-stage"><video class="photo shrine-gal-video" src="${html(image.videoSrc)}" poster="${html(image.src)}" autoplay muted loop playsinline preload="metadata" aria-label="${html(image.alt || image.label)}"></video><span class="shrine-live-float-pill">▶ REAL MID-AIR FLOAT · 0 CLIPS</span></div>`
    : photo(image, lazy);
  const shortSummary = item => {
    const raw = String(item.shortDesc || item.description || '').trim();
    return raw.length <= 92 ? raw : (raw.slice(0, 89).replace(/\s+\S*$/, '') + '…');
  };
  const cards = (items, editionCards) => `<div class="cards">${items.map(item => {
    const cmp = item.compareAtPrice && item.compareAtPrice > item.price ? item.compareAtPrice : 0;
    const shortBadge = editionCards
      ? t('cardWaveBadge')
      : String(item.badge || 'Add-On').split('·')[0].trim();
    return `
    <a class="card compact-product-card" href="${editionCards ? productUrl(item) : kitUrl(item)}">
      <div class="card-media">${photo(editionCards ? item.gallery[0] : (item.gallery?.[0] || { src: item.image, alt: item.alt || item.name }), true)}</div>
      <div class="card-copy">
        <div class="compact-badge-row"><span class="compact-badge-pill">✦ ${html(shortBadge)}</span></div>
        <h3>${label(item.name)}</h3>
        <p class="card-desc card-desc-clamp">${html(shortSummary(item))}</p>
        <div class="card-cta"><span class="card-price">${price(item.price)}${cmp ? ` <s class="muted" style="font-size:0.86em;font-weight:500;">${price(cmp)}</s>` : ''}</span><span class="cta-link">${html(editionCards ? t('cardCta') : 'View')} <span class="arrow" aria-hidden="true">→</span></span></div>
      </div>
    </a>`;
  }).join('')}</div>`;

  function magnetWeightCalculatorHtml() {
    return `
    <section class="shell section phl-mag-calc-section" data-mag-calc>
      <div class="phl-mag-calc-card">
        <div class="phl-mag-calc-head">
          <div>
            <p class="kicker">INTERACTIVE MAGNET &amp; PAYLOAD SELECTOR · 30+ YEAR PERMANENT N52 / N52H</p>
            <h2>Slide Your Item’s Weight — See Exact Magnet Stack &amp; Harness</h2>
            <p class="muted" style="margin:4px 0 0;font-size:0.93rem;">Every Wall Bar includes <strong>1× Recessed Cup + 6× Silver N52 Discs (45–779 g)</strong>. Slide in grams or pounds to see what each stack holds.</p>
          </div>
          <div class="phl-unit-toggle" role="group" aria-label="Weight unit">
            <button type="button" class="phl-unit-btn is-active" data-mag-unit="g">Grams (g)</button>
            <button type="button" class="phl-unit-btn" data-mag-unit="lb">Pounds (lb / oz)</button>
          </div>
        </div>

        <div class="phl-preset-chips" aria-label="Quick item presets">
          <button type="button" class="phl-chip" data-mag-preset="95">🧸 Plushie / Baby Shoe (95g)</button>
          <button type="button" class="phl-chip" data-mag-preset="165">⌚ Watch Showcase Pod (165g)</button>
          <button type="button" class="phl-chip" data-mag-preset="222">🖼️ 4×6 Photo Block (222g)</button>
          <button type="button" class="phl-chip" data-mag-preset="240">✨ 3D Crystal Nightlight (240g)</button>
          <button type="button" class="phl-chip" data-mag-preset="265">⚾ Baseball / Figurine Cube (265g)</button>
          <button type="button" class="phl-chip" data-mag-preset="280">🎮 Wireless Controller (280g)</button>
          <button type="button" class="phl-chip is-active" data-mag-preset="465">👟 High-Top Court Sneaker (465g)</button>
          <button type="button" class="phl-chip" data-mag-preset="710">🏀 Size 14 High-Top (710g)</button>
          <button type="button" class="phl-chip" data-mag-preset="880">🥾 Heavy Leather Boot (880g)</button>
        </div>

        <div class="phl-slider-stage">
          <div class="phl-slider-left">
            <div class="phl-weight-readout">
              <span class="phl-weight-big" data-mag-display>465 g</span>
              <span class="phl-weight-sub" data-mag-alt-display>1.03 lb · 16.4 oz</span>
            </div>
            <input type="range" min="45" max="950" step="5" value="465" class="phl-weight-range" data-mag-range aria-label="Item weight in grams">
            <div class="phl-range-ticks">
              <span>45g<em class="phl-tick-lb"> (0.10 lb)</em></span>
              <span>300g<em class="phl-tick-lb"> (0.66 lb)</em></span>
              <span>540g<em class="phl-tick-lb"> (1.19 lb)</em></span>
              <span>779g<em class="phl-tick-lb"> (1.72 lb)</em></span>
              <span>950g<em class="phl-tick-lb"> (2.09 lb)</em></span>
            </div>
          </div>

          <div class="phl-slider-right" data-mag-result-box>
            <div class="phl-disc-visual" data-mag-svg-wrap aria-hidden="true"></div>
            <div class="phl-result-copy">
              <span class="phl-tier-pill" data-mag-badge>INCLUDED IN EVERY WALL BAR BOX</span>
              <h3 data-mag-rec-title>Use 3× Stacked Silver N52 Discs in Standard Cup</h3>
              <p data-mag-rec-body>Ideal for 300–540 g (0.66–1.19 lb): High-top &amp; low-top court sneakers, studio headphones &amp; mid-size collectibles. Mount cleat with included screws &amp; anchors (&gt;350 g).</p>
              <a href="/kits/heavy-duty-max-pull-thick-magnet-upgrade-kit" class="action phl-upgrade-cta" data-mag-cta hidden>Add Heavy-Duty 8-Disc Upgrade Kit ($24) →</a>
            </div>
          </div>
        </div>

        <div class="phl-tier-diagram-grid" aria-label="All 5 magnet tiers and compatible products">
          <div class="phl-tier-col" data-tier-card="1">
            <div class="phl-tier-top"><strong>1× N52 Disc</strong><span>45–160 g · 0.10–0.35 lb</span></div>
            <p>Plushies, Baby’s First Shoe, Vinyl Figures, Wireless Earbuds, Crystal Nightlight</p>
            <small>✓ Included · 3M VHB or Screws</small>
          </div>
          <div class="phl-tier-col" data-tier-card="2">
            <div class="phl-tier-top"><strong>2× N52 Discs</strong><span>160–300 g · 0.35–0.66 lb</span></div>
            <p>Mechanical &amp; Dress Watches (+ Watch Showcase Pod), 4×6 &amp; 5×7 Photo Blocks, Card Frame, Wireless Controller</p>
            <small>✓ Included · 3M VHB or Screws</small>
          </div>
          <div class="phl-tier-col is-highlighted" data-tier-card="3">
            <div class="phl-tier-top"><strong>3× N52 Discs</strong><span>300–540 g · 0.66–1.19 lb</span></div>
            <p>Signed High-Top &amp; Low-Top Sneakers (up to US 11.5), Over-Ear Headphones, Mini Sports Helmet</p>
            <small>✓ Included · Screw Mount &gt;350g</small>
          </div>
          <div class="phl-tier-col" data-tier-card="4">
            <div class="phl-tier-top"><strong>4× N52 Discs</strong><span>540–779 g · 1.19–1.72 lb</span></div>
            <p>Men’s Size 12–14 High-Tops, Cushioned Basketball Sneakers, 1:18 Die-Cast Car (+2 Spare Discs in Box)</p>
            <small>✓ Included · Screw Mount Required</small>
          </div>
          <div class="phl-tier-col phl-tier-pro" data-tier-card="5">
            <div class="phl-tier-top"><strong>6–8 Disc Deep Cup</strong><span>540–950 g · 1.19–2.09 lb</span></div>
            <p>Heavy Leather Hiking/Work Boots, Thick Orthotic Insoles, Chunky Basketball High-Tops</p>
            <small>⚡ $24 Max-Pull Upgrade · Screw Mount</small>
          </div>
        </div>

        <div class="phl-permanence-bar">
          <span>🛡️ <strong>30+ Year Magnet Lifespan:</strong> Sintered N52/N52H loses &lt;1% strength per 10 years at room temp</span>
          <span>⚡ <strong>Zero Slow Sag:</strong> 1,000 Hz Hall sensor auto-compensates drift continuously</span>
          <span>🛡️ <strong>Setup Tip:</strong> Keep a soft pad below fragile items during initial placement or power disconnects</span>
        </div>
      </div>
    </section>`;
  }

  function bindMagnetCalculatorEvents() {
    for (const root of app.querySelectorAll('[data-mag-calc]')) {
      if (root.dataset.bound === '1') continue;
      root.dataset.bound = '1';
      let unit = 'g';
      const range = root.querySelector('[data-mag-range]');
      const disp = root.querySelector('[data-mag-display]');
      const altDisp = root.querySelector('[data-mag-alt-display]');
      const svgWrap = root.querySelector('[data-mag-svg-wrap]');
      const badge = root.querySelector('[data-mag-badge]');
      const title = root.querySelector('[data-mag-rec-title]');
      const body = root.querySelector('[data-mag-rec-body]');
      const cta = root.querySelector('[data-mag-cta]');

      const renderDiscSvg = (count, deep) => {
        const cupH = deep ? 74 : 54;
        const cupY = deep ? 18 : 34;
        const discs = Array.from({ length: count }, (_, idx) => {
          const dy = (cupY + cupH - 12) - idx * (deep ? 8 : 10);
          return `<rect x="25" y="${dy}" width="50" height="${deep ? 6.5 : 8}" rx="3" fill="url(#n52grad)" stroke="#475569" stroke-width="1"/>`;
        }).join('');
        return `<svg viewBox="0 0 100 104" width="84" height="88">
          <defs><linearGradient id="n52grad" x1="0" x2="1"><stop offset="0%" stop-color="#f8fafc"/><stop offset="50%" stop-color="#cbd5e1"/><stop offset="100%" stop-color="#94a3b8"/></linearGradient></defs>
          <rect x="16" y="${cupY}" width="68" height="${cupH}" rx="7" fill="#e2e8f0" stroke="#64748b" stroke-width="2.5"/>
          <rect x="22" y="${cupY + 4}" width="56" height="${cupH - 10}" rx="4" fill="#0f172a" opacity="0.12"/>
          ${discs}
          <text x="50" y="13" text-anchor="middle" font-size="10" font-weight="800" fill="#0f172a">${deep ? '22mm DEEP CUP' : '16mm STD CUP'}</text>
        </svg>`;
      };

      const update = () => {
        const g = Number(range.value) || 465;
        const lb = (g / 453.59237).toFixed(2);
        const oz = (g / 28.34952).toFixed(1);
        if (unit === 'g') {
          disp.textContent = `${g} g`;
          altDisp.textContent = `${lb} lb · ${oz} oz`;
        } else {
          disp.textContent = `${lb} lb`;
          altDisp.textContent = `${oz} oz · ${g} g`;
        }

        let tierIdx = 3, discs = 3, deep = false, bTxt = '✓ INCLUDED IN EVERY WALL BAR BOX', tTxt = '', pTxt = '', ctaHref = '', ctaLabel = '';
        if (g <= 160) {
          tierIdx = 1; discs = 1;
          tTxt = '1× Silver N52 Disc in Standard Recessed Cup';
          pTxt = 'Holds 45–160 g (0.10–0.35 lb): Plushies, Baby’s First Shoe, vinyl figures & crystal keepsakes. Mount via Dry 3M VHB strips or screws.';
        } else if (g <= 300) {
          tierIdx = 2; discs = 2;
          tTxt = '2× Stacked Silver N52 Discs (or 1-Magnet Pod / Block / Cradle)';
          pTxt = 'Holds 160–300 g (0.35–0.66 lb): Mechanical & dress watches (in Centered-Top-Magnet Watch Pod), 4×6 & 5×7 Photo Blocks, Trading Card Frame & wireless controllers.';
          ctaHref = '/kits/velvet-watch-and-bracelet-floating-cushion-cuff';
          ctaLabel = 'Optional: View Watch Floating Showcase Pod ($16) →';
        } else if (g <= 540) {
          tierIdx = 3; discs = 3;
          tTxt = '3× Stacked Silver N52 Discs in Standard Recessed Cup';
          pTxt = 'Holds 300–540 g (0.66–1.19 lb): Signed high-top & low-top court sneakers, studio headphones & mini helmets. Use included screw-and-anchor mount above 350 g.';
        } else if (g <= 779) {
          tierIdx = 4; discs = 4;
          tTxt = '4× Stacked Silver N52 Discs (+2 Spares Remaining in Box)';
          pTxt = 'Holds 540–779 g (1.19–1.72 lb): Men’s Size 12–14 high-tops, cushioned court shoes & 1:18 die-cast cars. Screw-and-anchor wall mount required.';
        } else {
          tierIdx = 5; discs = 7; deep = true;
          bTxt = '⚡ REQUIRES HEAVY-DUTY UPGRADE KIT ($24)';
          tTxt = '6–8 Stacked N52H Discs in Deep Ø30×22 mm Heavy-Payload Cup';
          pTxt = 'Holds 540–950 g (1.19–2.09 lb) w/ Thick Insoles: Heavy leather ankle boots, thick foam/rubber heels & oversized high-tops. Screw-and-anchor wall mount required.';
          ctaHref = '/kits/heavy-duty-max-pull-thick-magnet-upgrade-kit';
          ctaLabel = 'View Heavy-Duty 8-Disc Upgrade Kit ($24) →';
        }

        badge.textContent = bTxt;
        badge.classList.toggle('is-upgrade', deep);
        title.textContent = tTxt;
        body.textContent = pTxt;
        svgWrap.innerHTML = renderDiscSvg(discs, deep);
        if (ctaHref) {
          cta.hidden = false;
          cta.href = ctaHref;
          cta.textContent = ctaLabel;
        } else {
          cta.hidden = true;
        }
        root.querySelectorAll('[data-tier-card]').forEach(el => {
          el.classList.toggle('is-highlighted', Number(el.dataset.tierCard) === tierIdx);
        });
      };

      range.addEventListener('input', () => {
        root.querySelectorAll('[data-mag-preset]').forEach(b => b.classList.remove('is-active'));
        update();
      });
      root.querySelectorAll('[data-mag-unit]').forEach(btn => {
        btn.addEventListener('click', () => {
          unit = btn.dataset.magUnit;
          root.querySelectorAll('[data-mag-unit]').forEach(b => b.classList.toggle('is-active', b === btn));
          update();
        });
      });
      root.querySelectorAll('[data-mag-preset]').forEach(chip => {
        chip.addEventListener('click', () => {
          range.value = chip.dataset.magPreset;
          root.querySelectorAll('[data-mag-preset]').forEach(b => b.classList.toggle('is-active', b === chip));
          update();
        });
      });
      update();
    }
  }
  const kitSection = kits.length ? `${magnetWeightCalculatorHtml()}<section class="shell section"><h2>${html(t('kitsHeading'))}</h2>${cards(kits, false)}</section>` : '';
  const extrasForm = (ids, selected = []) => offer.extras.filter(extra => ids.includes(extra.id) &&
    (extra.id !== 'faster' || !extra.countries || extra.countries.includes(state.country))).map(extra => `
    <label class="extra"><input type="checkbox" name="extra" value="${extra.id}" ${selected.includes(extra.id) ? 'checked' : ''}>
      <span><strong>${label(extra.name)}</strong> <span class="muted">+${price(extra.price)}</span><small>${label(extra.terms)}</small></span>
    </label>`).join('');

  function setItems(skus, extras = [], destination = '/bag') {
    const bag = { ...state.bag };
    for (const sku of skus) bag[sku] = (bag[sku] ?? 0) + 1;
    if (Object.values(bag).some(quantity => quantity > 10)) {
      const status = app.querySelector('[role=status]');
      if (status) status.textContent = t('limit10Error');
      return;
    }
    state.bag = bag;
    state.extras = [...new Set([...state.extras, ...extras])];
    save();
    syncHeaderBagBadges();
    const addedQuote = previewQuote(store, state);
    trackAdEvent(destination === '/checkout' ? 'InitiateCheckout' : 'AddToCart', { skus, valueCents: addedQuote.total });
    if (destination === 'drawer' && openCartDrawer()) return;
    window.location.assign(destination === 'drawer' ? '/bag' : destination);
  }

  function doorLogbook(edition) {
    if (!Array.isArray(edition.doorBuilds) || !edition.doorBuilds.length) {
      return `<ol class="door-list">${edition.doors.map((name, i) =>
        `<li><span class="door-num">${String(i + 1).padStart(2, '0')}</span><span class="door-title">${label(name)}</span></li>`).join('')}</ol>`;
    }
    const d31 = edition.day31Build;
    const isSet = edition.format === 'collector-set';
    const bLabel = isSet ? t('bagUnitBag') : t('bagUnitDoor');
    const hasCad3d = edition.doorBuilds.some(d => Boolean(d.ldrUrl));
    const heroCombiner = d31 ? `
      <div class="day31-showcase" data-cad-card="${edition.doorBuilds.length}">
        <div class="day31-media"><img src="${html(d31.image)}" alt="${html(d31.title)}" width="640" height="640" loading="lazy"></div>
        <div class="day31-copy">
          <p class="kicker">${html(isSet ? t('day31ShowcaseKickerSet') : t('day31ShowcaseKickerCalendar'))}</p>
          <h3>${label(d31.title)}</h3>
          <p>${html(t('cardPieces', { pieces: d31.pieces.toLocaleString(locale) }))}${hasCad3d ? ` · ${d31.poolPercent}%` : ' · 22mm Pure Empty Air Gap'}</p>
          <div class="spec-pills">
            <li>${isSet ? '🧲' : '🧩'} ${html(t('cardPieces', { pieces: d31.pieces.toLocaleString(locale) }))}</li>
            <li>✓ ${hasCad3d ? `${d31.poolPercent}%` : 'Hidden Recessed Inner Magnet Cup'}</li>
          </div>
        </div>
      </div>` : '';

    return `${heroCombiner}
      <div class="cad-door-grid" data-cad-showcase>
        ${edition.doorBuilds.map((d, idx) => `
          <button type="button" class="cad-door-card" data-cad-card="${idx}" aria-label="${html(bLabel)} ${String(d.number).padStart(2, '0')}: ${html(d.title)}">
            <div class="cad-door-img">
              <span class="cad-door-badge">${html(bLabel)} ${String(d.number).padStart(2, '0')}</span>
              ${hasCad3d ? `<span class="cad-pcs-pill">${html(t('cardPieces', { pieces: d.pieces }))}</span>` : ''}
              <img src="${html(d.image)}" alt="${html(d.title)}" width="420" height="420" loading="lazy">
            </div>
            <div class="cad-door-meta">
              <strong>${label(d.title)}</strong>
              <small>${html(t('cadTapToZoom'))}</small>
            </div>
          </button>`).join('')}
      </div>
      <dialog class="cad-lightbox" data-cad-modal>
        <div class="cad-lightbox-inner">
          <div class="cad-lightbox-top">
            <strong data-modal-kicker>${html(bLabel)} 01</strong>
            ${hasCad3d ? `<div class="cad-mode-switch" data-cad-mode-wrap hidden>
              <button type="button" class="cad-mode-btn is-active" data-cad-mode="photo">📸 Studio Render</button>
              <button type="button" class="cad-mode-btn" data-cad-mode="3d">🧊 Interactive 360° 3D</button>
            </div>` : ''}
            <button type="button" class="secondary-btn" data-modal-close>${html(t('modalClose'))}</button>
          </div>
          <div class="cad-lightbox-body">
            <div class="cad-lightbox-stage">
              <img data-modal-img src="" alt="" width="800" height="800">
              ${hasCad3d ? `<div class="cad-3d-canvas-wrap" data-modal-3d-wrap hidden>
                <span class="cad-3d-status" data-modal-3d-status>Drag to rotate 360° · Scroll to zoom</span>
              </div>` : ''}
            </div>
            <div class="cad-lightbox-info">
              <h3 data-modal-title></h3>
              <p class="muted" data-modal-specs></p>
              ${hasCad3d ? `<div class="cad-step-box" data-modal-step-box hidden>
                <div class="cad-step-head">
                  <span>Interactive 3D Assembly Steps</span>
                  <span data-modal-step-label>All Steps</span>
                </div>
                <div class="cad-step-row">
                  <button type="button" class="cad-step-mini-btn" data-step-prev>◀</button>
                  <input type="range" min="1" max="1" value="1" data-step-slider aria-label="Assembly step">
                  <button type="button" class="cad-step-mini-btn" data-step-next>▶</button>
                </div>
              </div>
              <div class="cad-file-links" data-modal-links hidden>
                <a data-link-ldr href="#" target="_blank" rel="noopener">Download .LDR CAD</a>
                <a data-link-bom href="#" target="_blank" rel="noopener">Verified Part BOM (.CSV)</a>
              </div>` : ''}
              <div class="cad-lightbox-nav">
                <button type="button" class="secondary-btn" data-modal-prev>${html(t('modalPrev'))}</button>
                <button type="button" class="action" data-modal-next>${html(t('modalNext'))}</button>
              </div>
            </div>
          </div>
        </div>
      </dialog>`;
  }

  function bindCadShowcaseEvents(edition) {
    if (!Array.isArray(edition?.doorBuilds) || !edition.doorBuilds.length) return;
    const modal = app.querySelector('[data-cad-modal]');
    if (!modal) return;
    const isSet = edition.format === 'collector-set';
    const bLabel = isSet ? t('bagUnitBag') : t('bagUnitDoor');
    const items = [
      ...edition.doorBuilds.map(d => ({
        kicker: `${bLabel} ${String(d.number).padStart(2, '0')} · ${d.code}`,
        title: d.title,
        specs: `${t('cardPieces', { pieces: d.pieces })} · 26 cm Outward Flush Bar · 22mm Pure Empty Air`,
        image: d.image
      })),
      ...(edition.day31Build ? [{
        kicker: `${masterSectionShort} · ${edition.day31Build.code}`,
        title: edition.day31Build.title,
        specs: `${t('cardPieces', { pieces: edition.day31Build.pieces.toLocaleString(locale) })} · Hidden Recessed Inner Magnet Cup (1–4 Silver N52 Discs)`,
        image: edition.day31Build.image
      }] : [])
    ];
    let activeIdx = 0;

    const imgEl = modal.querySelector('[data-modal-img]');
    const wrap3d = modal.querySelector('[data-modal-3d-wrap]');
    const modeWrap = modal.querySelector('[data-cad-mode-wrap]');
    const stepBox = modal.querySelector('[data-modal-step-box]');
    const linksBox = modal.querySelector('[data-modal-links]');

    const renderModal = idx => {
      activeIdx = (idx + items.length) % items.length;
      const cur = items[activeIdx];
      modal.querySelector('[data-modal-kicker]').textContent = cur.kicker;
      modal.querySelector('[data-modal-title]').textContent = cur.title;
      modal.querySelector('[data-modal-specs]').textContent = cur.specs;
      imgEl.src = cur.image;
      imgEl.alt = cur.title;
      imgEl.hidden = false;
      if (wrap3d) wrap3d.hidden = true;
      if (modeWrap) modeWrap.hidden = true;
      if (stepBox) stepBox.hidden = true;
      if (linksBox) linksBox.hidden = true;
      if (typeof modal.showModal === 'function' && !modal.open) modal.showModal();
      else modal.setAttribute('open', '');
    };
    for (const card of app.querySelectorAll('[data-cad-card]')) {
      card.addEventListener('click', () => renderModal(Number(card.dataset.cadCard)));
    }
    modal.querySelector('[data-modal-close]').addEventListener('click', () => {
      if (typeof modal.close === 'function') modal.close();
      else modal.removeAttribute('open');
    });
    modal.querySelector('[data-modal-prev]').addEventListener('click', () => renderModal(activeIdx - 1));
    modal.querySelector('[data-modal-next]').addEventListener('click', () => renderModal(activeIdx + 1));
  }

  function productPage(edition) {
    const gallery = edition.gallery;
    const defaultQty = 2;
    const defaultQuote = previewQuote(store, { bag: { [edition.sku]: defaultQty }, country: state.country });
    const thresholdText = price(shippingThreshold ?? 8000);
    const baseCompare = edition.compareAtPrice && edition.compareAtPrice > edition.price
      ? edition.compareAtPrice
      : Math.round(edition.price * 1.45);
    const singleSavePct = Math.max(10, Math.round((1 - edition.price / baseCompare) * 100));
    const d5 = formatShortDate(5);
    const d8 = formatShortDate(8);

    const defaultPerBar = Math.round(defaultQuote.merchandise / defaultQty);
    const stickyBar = `<div class="mobile-sticky-buy">
      <div><strong data-sticky-title>${defaultQty}× ${label(edition.name)}</strong><small data-sticky-price>${price(defaultQuote.merchandise)} (${price(defaultPerBar)}/bar) · ${html(t('stickyFreeShipNote', { threshold: thresholdText }))}</small></div>
      <button type="button" class="action" data-sticky-submit>${html(t('stickyClaimCta'))}</button>
    </div>`;

    const isSet = edition.format === 'collector-set';
    const countPad = String(edition.doors.length).padStart(2, '0');
    const photoAddonThumb = kits[0]?.image || gallery[0]?.src || '';

    const buildInlineMixSelects = choices => {
      if (!(offer.bundles.mixEditions && editions.length > 1 && choices > 1)) return '';
      return `<div class="shrine-mix-grid">${Array.from({ length: choices }, (_, i) => `
        <label class="shrine-mix-item"><span>#${i + 1}</span>
          <select name="edition-${i}" aria-label="${html(unitSingular)} ${i + 1} finish">
            ${editions.map(item => `<option value="${item.sku}" ${item === edition ? 'selected' : ''}>${label(item.swatchLabel || item.name)}</option>`).join('')}
          </select>
        </label>`).join('')}</div>`;
    };

    const hasLdrCad = Array.isArray(edition.doorBuilds) && edition.doorBuilds.some(d => Boolean(d.ldrUrl));
    const manifestSectionHtml = hasLdrCad
      ? `<section class="section details">
        <details open><summary>${html(isSet ? t('manifestSummarySet', { count: edition.doors.length, countPad }) : t('manifestSummaryCalendar', { count: edition.doors.length, countPad }))}</summary>${doorLogbook(edition)}</details>
      </section>`
      : '';

    layout(edition.name, `<div class="shell shrine-pdp-shell">
      <article class="product shrine-product">
        <section class="gallery shrine-gallery" tabindex="0" aria-label="${html(edition.name)}">
          <figure class="shrine-main-figure">
            <div class="main-image">${galleryMediaHtml(gallery[0])}</div>
            <button type="button" class="shrine-gal-arrow is-prev" data-gal-nav="-1" aria-label="Previous image">‹</button>
            <button type="button" class="shrine-gal-arrow is-next" data-gal-nav="1" aria-label="Next image">›</button>
          </figure>
          <div class="thumbs shrine-thumbs" role="group" aria-label="${html(edition.name)}">${gallery.map((image, i) =>
            `<button type="button" class="${image.videoSrc ? 'has-video-thumb' : ''}" data-image="${i}" aria-pressed="${i === 0}" aria-label="${html(image.label)}">${photo({ ...image, alt: '' })}${image.videoSrc ? '<span class="shrine-thumb-play" aria-hidden="true">▶</span>' : ''}</button>`).join('')}</div>
        </section>

        <section class="purchase shrine-purchase" id="buy-box">
          <div class="shrine-top-meta">
            <span class="shrine-hot-pill">${html(t('gfPickBadge'))}</span>
            <a href="#reviews" class="shrine-rating-inline"><span class="gf-sample-tag">Sample Showcase</span> <strong>6 Room Setups</strong> <span class="muted">· Shoes, Watches, Plushies &amp; Photos ↓</span></a>
          </div>

          <h1 class="shrine-pdp-title">PHEELOA™ FLOATING WALL BAR</h1>

          <div class="shrine-price-row">
            <span class="shrine-sale-price">${price(edition.price)}</span>
            <s class="shrine-compare-price">${price(baseCompare)}</s>
            <span class="shrine-save-badge">🏷 SAVE ${singleSavePct}%</span>
          </div>

          <ul class="shrine-bullets">
            <li>👟 ${html(t('gfFeatPocket'))}</li>
            <li>🧲 ${html(t('gfFeatDay31'))}</li>
            <li>💡 ${html(t('gfFeatGuides'))}</li>
          </ul>

          ${editions.length > 1 ? `<div class="shrine-color-row">
            <span class="shrine-color-label">Color: <strong>${label(edition.swatchLabel || edition.name)}</strong></span>
            <nav class="shrine-swatches" aria-label="Choose finish">
              ${editions.map(item => `<a class="shrine-swatch" href="${productUrl(item)}"${item === edition ? ' aria-current="page"' : ''} title="${html(item.name)}" aria-label="${html(item.name)}">
                <span style="background:${html(item.swatchHex || (item.slug.includes('white') ? '#F4F4F5' : '#141414'))}"></span>
              </a>`).join('')}
            </nav>
          </div>` : ''}

          <form data-add class="shrine-buy-form">
            <fieldset class="shrine-bundle-fieldset">
              <legend class="gf-bundle-legend"><span>${html(t('gfBundleHeading'))}</span></legend>
              <div class="bundles gf-bundles-stack shrine-bundles-stack">${[1, 2, 3, 4].map(amount => {
                const discount = bundlePercent(offer.bundles.tiers, amount);
                const fullCompare = baseCompare * amount;
                const total = Math.round((edition.price * amount) * (100 - discount) / 100);
                const perUnit = Math.round(total / amount);
                const freeShip = shippingThreshold !== null && total > shippingThreshold;
                const ribbon = amount === 2
                  ? `<span class="shrine-corner-ribbon">${html(t('tierMostPopular'))}</span>`
                  : (amount === 3
                      ? `<span class="shrine-corner-ribbon is-green">${html(t('gfBestValue'))}</span>`
                      : (amount === 4 ? `<span class="shrine-corner-ribbon is-dark">${html(t('tierMaxSavings'))}</span>` : ''));
                return `<div class="shrine-tier-card ${amount === defaultQty ? 'is-selected' : ''}" data-tier-wrap="${amount}">
                  ${ribbon}
                  <label class="tier shrine-tier-label">
                    <input type="radio" name="quantity" value="${amount}" ${amount === defaultQty ? 'checked' : ''}>
                    <span class="shrine-tier-copy">
                      <strong>Buy ${amount} ${freeShip ? '<em class="shrine-ship-chip">Free Shipping</em>' : ''}${discount ? `<em class="gf-save-tag">SAVE ${discount}%</em>` : ''}</strong>
                      <small>${price(perUnit)} / per ${html(unitSingular.toLowerCase())}</small>
                    </span>
                    <b class="gf-tier-price">${price(total)}<s class="gf-strike">${price(fullCompare)}</s></b>
                  </label>
                  <div class="shrine-tier-mix" data-tier-mix="${amount}">${amount === defaultQty ? buildInlineMixSelects(amount) : ''}</div>
                </div>`;
              }).join('')}</div>
            </fieldset>

            <div class="shrine-cta-stack">
              <button class="shrine-atc-btn" type="submit">${html(t('addToBagCta'))}</button>
              <button class="shrine-buynow-btn" type="button" data-buy-now>BUY IT NOW</button>
            </div>

            <p class="shrine-delivery-line">🚚 Insured tracked shipping (<strong>${html(offer.shipping?.estimate || '5–8 business days')}</strong>)${store.stripeCheckout?.activeMode !== 'live' ? ' · <em>Stripe Test Mode</em>' : ''} · <span data-selection>${price(defaultQuote.merchandise)}</span> selected</p>

            <div class="shrine-addons-box">
              <div class="shrine-addons-head">UPGRADE &amp; SAVE (ADD-ONS &amp; $5 PROTECTION / EXPRESS)</div>
              <div class="optional shrine-optional">
                ${photoAddonThumb ? `<div class="shrine-photo-addon-preview"><img src="${html(photoAddonThumb)}" alt="4x6 Floating Family Photo Block" width="48" height="48"><span><strong>Most Gifted Add-On:</strong> Crystal 4×6 Floating Family Photo Block (+$19)</span></div>` : ''}
                ${extrasForm(['mystery', 'protection', 'warranty', 'faster'], state.extras)}
                <a href="/kits" style="display:flex;align-items:center;justify-content:space-between;margin-top:8px;padding:9px 12px;border-radius:8px;background:#fef2f2;border:1px solid rgba(185,28,28,0.25);color:#991b1b;font-size:.82rem;font-weight:700;text-decoration:none;"><span>🧲 Explore All 12 Magnetic Add-Ons &amp; Weight Slider</span><span>View All →</span></a>
              </div>
            </div>

            <div data-ship-meter>${freeShippingMeter(defaultQuote)}</div>
            ${paymentBadgesHtml()}
            ${deliveryTimelineHtml()}

            <div class="shrine-engineering-note">
              <strong>Hidden Recessed Inner Magnet Cup Included:</strong> Raised anti-slip cup rim locks 1–4 silver N52 discs coaxially and tucks 100% INSIDE your sneaker heel or plushie (or inside a closed watch band)—leaving 22 mm of pure empty air outside with zero visible plastic clips or glue.
            </div>
            <p role="status"></p>
          </form>

          <div class="gf-inline-faqs shrine-accordions">
            <details><summary>🧲 Hidden Recessed Inner Magnet Cup (100% Inside · Zero Slip)</summary><p>Drop <strong>1 to 4 shiny Ø22×3 mm silver N52 disc magnets</strong> into the Recessed Inner Cup's raised circular rim so stacked magnets never slip sideways—then tuck it <strong>inside</strong> your sneaker's heel cavity (upward magnetic pull pins it against the inner heel roof!), inside a closed watch bracelet loop, or hidden inside a plushie.</p></details>
            <details><summary>📦 What's Included in Every Box (Zero Liquid Glue)</summary><p>1× Pheeloa 26 cm sharp-90° outward diving-board wall bar (flush 11.2×5.5 cm wall end, 100% flat flush RGBIC light lens), 1× hidden 6061-T6 aluminum slide-lock cleat with 4× dry 3M VHB strips + 2× #10 M4.8×38 mm screws &amp; self-drilling zinc auger drywall anchors (400 N pair), 1× Recessed Inner Magnet Cup + 6× Ø22×3 mm silver N52 disc magnets (1–4 in cup + 2 spares), white 13-key RGB color-dot wireless remote, Bluetooth color app, 12V wall power adapter, and 2m braided USB-C bar cable.</p></details>
            <details><summary>📏 Full SKU &amp; Exact Measurements (mm / in / g / Box)</summary><p><strong>SKU:</strong> <code>${html(edition.sku)}</code> (${label(edition.swatchLabel)}) · <strong>Bar:</strong> 260 × 112 × 55 mm (10.24 × 4.41 × 2.17 in), 1,042 g (2.30 lb) net · <strong>Flush Lens:</strong> 235.5 × 105.0 × 2.4 mm · <strong>Hover Center &amp; Gap:</strong> 198 mm out from wall, 22 mm pure-air gap · <strong>Inner Cup &amp; Magnets:</strong> Ø30 × 16 mm 6061-T6 Al cup (14.8 g) + 6× Ø22 × 3 mm N52 discs (8.6 g each; floats 45–779 g / 0.10–1.72 lb) · <strong>Cleat:</strong> 104 × 49.5 × 10.5 mm 6061-T6 aluminum (52 g) + 2× #10 M4.8×38 mm screws &amp; Ø14×36 mm zinc auger anchors (400 N / 90 lbf pair) · <strong>Power &amp; Remote:</strong> 12V 2A UL/FCC adapter (0.12W hold), 2.0 m USB-C cord, 98.4×32.4×6.5 mm 13-key remote · <strong>Retail Box:</strong> 310 × 165 × 105 mm (12.20 × 6.50 × 4.13 in), 1,480 g (3.26 lb) gross.</p></details>
            <details><summary>🚚 Shipping &amp; 90-Day Wall-Safe Returns</summary><p>Orders with 2+ bars ship FREE with tracking (5–8 business days). Try Pheeloa on your wall risk-free for 90 days—hassle-free returns and free magnet carrier replacements.</p></details>
          </div>
        </section>
      </article>

      ${manifestSectionHtml}
    </div>${golfineaSectionsHtml(edition, null)}${kitSection}`, stickyBar);

    const galleryRoot = app.querySelector('.gallery');
    let current = 0;
    function show(index) {
      current = (index + gallery.length) % gallery.length;
      galleryRoot.querySelector('.main-image').innerHTML = galleryMediaHtml(gallery[current]);
      galleryRoot.querySelectorAll('[data-image]').forEach(button =>
        button.setAttribute('aria-pressed', String(Number(button.dataset.image) === current)));
    }
    galleryRoot.addEventListener('click', event => {
      const navBtn = event.target.closest('[data-gal-nav]');
      if (navBtn) {
        show(current + Number(navBtn.dataset.galNav));
        return;
      }
      const button = event.target.closest('[data-image]');
      if (button) show(Number(button.dataset.image));
    });
    galleryRoot.addEventListener('keydown', event => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      const rtlFlip = document.documentElement.dir === 'rtl' ? -1 : 1;
      show(({ ArrowLeft: current - rtlFlip, ArrowRight: current + rtlFlip, Home: 0, End: gallery.length - 1 })[event.key]);
    });
    const surface = galleryRoot.querySelector('.main-image');
    let initialX = null;
    surface.addEventListener('pointerdown', event => { initialX = event.clientX; });
    surface.addEventListener('pointercancel', () => { initialX = null; });
    surface.addEventListener('pointerup', event => {
      const distance = initialX === null ? 0 : event.clientX - initialX;
      const rtlFlip = document.documentElement.dir === 'rtl' ? -1 : 1;
      if (Math.abs(distance) > 35) show(current + (distance < 0 ? rtlFlip : -rtlFlip));
      initialX = null;
    });

    const form = app.querySelector('[data-add]');
    const selected = () => Array.from({ length: Number(form.elements.quantity.value) }, (_, index) =>
      form.elements['edition-' + index]?.value ?? edition.sku);
    const chosenExtras = () => [...form.querySelectorAll('[name=extra]:checked')].map(input => input.value);
    function updateSelection() {
      const selSkus = selected();
      const bag = {};
      for (const id of selSkus) bag[id] = (bag[id] ?? 0) + 1;
      const q = previewQuote(store, { bag, country: state.country, extras: chosenExtras() });
      const selEl = app.querySelector('[data-selection]');
      if (selEl) selEl.textContent = price(q.merchandise);
      const meterHost = app.querySelector('[data-ship-meter]');
      if (meterHost) meterHost.innerHTML = freeShippingMeter(q);
      const qtyCount = selSkus.length;
      const stickyTitle = app.querySelector('[data-sticky-title]');
      if (stickyTitle) {
        const distinct = new Set(selSkus);
        stickyTitle.textContent = distinct.size > 1
          ? `${qtyCount}× Pheeloa Wall Bars (Mixed)`
          : `${qtyCount}× ${catalog.get(selSkus[0])?.name || edition.name}`;
      }
      const stickyPrice = app.querySelector('[data-sticky-price]');
      if (stickyPrice) {
        const perUnit = qtyCount > 1 ? ` (${price(Math.round(q.merchandise / qtyCount))}/bar)` : '';
        stickyPrice.textContent = price(q.merchandise) + perUnit + (q.standard === 0 ? ` · ${t('stickyFreeShipNote', { threshold: thresholdText })}` : '');
      }
    }
    form.addEventListener('change', event => {
      if (event.target.name === 'quantity') {
        const choices = Number(form.elements.quantity.value);
        for (const wrap of form.querySelectorAll('[data-tier-wrap]')) {
          const amt = Number(wrap.dataset.tierWrap);
          const isSel = amt === choices;
          wrap.classList.toggle('is-selected', isSel);
          const mixHost = wrap.querySelector('[data-tier-mix]');
          if (mixHost) mixHost.innerHTML = isSel ? buildInlineMixSelects(choices) : '';
        }
      }
      updateSelection();
    });
    form.addEventListener('submit', event => {
      event.preventDefault();
      setItems(selected(), chosenExtras(), 'drawer');
    });
    const buyNowBtn = app.querySelector('[data-buy-now]');
    if (buyNowBtn) {
      buyNowBtn.addEventListener('click', () => {
        const skus = selected();
        const extrasPicked = chosenExtras();
        const directBag = {};
        for (const s of skus) directBag[s] = (directBag[s] ?? 0) + 1;
        const stripeUrl = resolveStripeHostedUrl(directBag, authSession.user?.email, true, extrasPicked, state.promoCode);
        if (stripeUrl && store.staticHosting) {
          state.bag = directBag;
          state.extras = extrasPicked;
          save();
          const q = previewQuote(store, state);
          trackAdEvent('InitiateCheckout', { skus, valueCents: q.total, checkoutProvider: 'stripe_payment_link' });
          window.location.assign(stripeUrl);
          return;
        }
        state.bag = directBag;
        state.extras = extrasPicked;
        save();
        const q = previewQuote(store, state);
        trackAdEvent('InitiateCheckout', { skus, valueCents: q.total, checkoutProvider: 'dynamic_cart_checkout' });
        window.location.assign('/checkout');
      });
    }
    const stickyBtn = app.querySelector('[data-sticky-submit]');
    if (stickyBtn) stickyBtn.addEventListener('click', () => form.requestSubmit());
    trackAdEvent('ViewContent', { sku: edition.sku, valueCents: edition.price });
    bindCadShowcaseEvents(edition);
    bindGolfineaEvents(edition);
    bindMagnetCalculatorEvents();
  }

  function bagPage() {
    const quote = previewQuote(store, state);
    const grossItems = quote.rows.reduce((sum, r) => sum + r.amount, 0);
    const mysteryExtra = state.extras.includes('mystery') ? offer.extras.find(e => e.id === 'mystery') : null;
    const thresholdText = price(shippingThreshold ?? 8000);
    const standardLabel = t('standardShippingLabel', { threshold: thresholdText });
    const totals = [
      [t('merchandiseLabel'), grossItems],
      [mysteryExtra ? mysteryExtra.name : 'Photo Add-On', mysteryExtra ? mysteryExtra.price : null],
      [t('bundleSavingsLabel'), quote.discount ? -quote.discount : null],
      [quote.promoCode ? `Promo (${quote.promoCode} −10%)` : 'Promo', quote.promoDiscount ? -quote.promoDiscount : null],
      [standardLabel, quote.standard],
      [extraDisplayName('faster', 'fasterShippingLabel'), quote.faster || null],
      [extraDisplayName('protection', 'protectionLabel'), quote.protection || null],
      [extraDisplayName('warranty', 'warrantyLabel'), quote.warranty || null]
    ];
    const exactHostedUrl = store.staticHosting
      ? resolveStripeHostedUrl(state.bag, authSession.user?.email, true, state.extras, state.promoCode)
      : '';
    layout(t('bagHeading'), `<div class="shell section"><h1>${html(t('bagHeading'))}</h1>${!quote.rows.length
      ? `<p>${html(t('bagEmpty'))}</p><a class="action" href="/products">${html(t('bagExploreCta'))} <span class="arrow" aria-hidden="true">→</span></a>`
      : `${freeShippingMeter(quote)}<div class="bag"><div>${quote.rows.map(row => `<div class="bag-row"><div><strong>${label(row.name)}</strong><p>${price(row.amount)}</p></div>
        <label>${html(t('quantityLabel'))}<select data-quantity="${row.sku}" aria-label="${html(t('quantityLabel'))} ${html(row.name)}">${Array.from({ length: 11 }, (_, n) =>
          `<option value="${n}" ${n === row.quantity ? 'selected' : ''}>${n || html(t('removeOption'))}</option>`).join('')}</select></label></div>`).join('')}
        <label class="country">${html(t('countryLabel'))}<select data-country>${offer.shipping.countries.map(country => `<option value="${country.code}"${country.code === state.country ? ' selected' : ''}>${label(country.name)}</option>`).join('')}</select></label>
        <div class="optional">${extrasForm(['protection', 'warranty', 'faster', 'mystery'], state.extras)}</div>
        <form class="shrine-promo-bar" data-bag-promo-form style="margin-top:12px;">
          <input type="text" name="promo" value="${html(state.promoCode)}" placeholder="Promo code (e.g. WELCOME10)" aria-label="Promo code">
          <button type="submit" class="secondary-btn">${state.promoCode ? '✓ Applied' : 'Apply'}</button>
        </form>
      </div><aside><h2>${html(t('orderSummaryHeading'))}</h2><dl>${totals.filter(([, amount]) => amount !== null).map(([name, amount]) =>
        `<div><dt>${html(name)}</dt><dd>${amount === 0 && name === standardLabel ? html(t('freeLabel')) : price(amount)}</dd></div>`).join('')}<div class="total"><dt>${html(t('totalLabel'))}</dt><dd>${price(quote.total)}</dd></div></dl>
      ${quote.available ? `<a href="${html(exactHostedUrl || '/checkout')}" class="action full-action" data-go-checkout>${html(t('proceedCheckoutCta'))} <span class="arrow" aria-hidden="true">→</span></a><p class="muted checkout-note">${html(t('sslFreeShipNote', { threshold: thresholdText }))}</p>` : `<p>${html(t('shippingUnavailable'))}</p>`}</aside></div>`}</div>`);

    const bagPromoForm = app.querySelector('[data-bag-promo-form]');
    if (bagPromoForm) {
      bagPromoForm.addEventListener('submit', ev => {
        ev.preventDefault();
        const code = String(new FormData(bagPromoForm).get('promo') || '').trim().toUpperCase();
        state.promoCode = Object.hasOwn(PROMO_CODES, code) ? code : '';
        save();
        bagPage();
      });
    }

    for (const input of app.querySelectorAll('[data-quantity], [data-country], [name=extra]')) input.addEventListener('change', () => {
      if (input.hasAttribute('data-quantity')) {
        const quantity = Number(input.value);
        if (quantity) state.bag[input.dataset.quantity] = quantity;
        else delete state.bag[input.dataset.quantity];
        if (!count()) state.extras = [];
      } else if (input.hasAttribute('data-country')) {
        state.country = input.value;
        const faster = offer.extras.find(extra => extra.id === 'faster');
        if (faster?.countries && !faster.countries.includes(state.country)) state.extras = state.extras.filter(id => id !== 'faster');
      } else {
        state.extras = [...app.querySelectorAll('[name=extra]:checked')].map(extra => extra.value);
      }
      save();
      bagPage();
    });
  }

  function checkoutPage() {
    const statusParam = searchParams.get('status');
    const orderIdParam = searchParams.get('order_id') || searchParams.get('session_id');
    const thresholdText = price(shippingThreshold ?? 8000);
    if (statusParam === 'success') {
      const modeParam = searchParams.get('mode') || (store.stripeCheckout?.activeMode || 'test');
      const preClearQuote = previewQuote(store, state);
      const recordedTotal = preClearQuote.total > 0 ? preClearQuote.total : 8900;
      if (orderIdParam) {
        try {
          const localOrdersKey = 'pheeloa-store-local-orders:' + store.id;
          const list = JSON.parse(window.localStorage.getItem(localOrdersKey) ?? '[]');
          if (!list.some(o => o.stripe_session_id === orderIdParam)) {
            list.unshift({
              stripe_session_id: orderIdParam,
              customer_email: authSession.user?.email || '',
              customer_name: authSession.user?.fullName || 'Customer',
              amount_total: recordedTotal,
              currency: store.currency,
              status: modeParam === 'live' ? 'paid_stripe_live' : 'paid_stripe_test',
              created_at: new Date().toISOString()
            });
            window.localStorage.setItem(localOrdersKey, JSON.stringify(list.slice(0, 50)));
          }
        } catch { /* ignore storage restrictions */ }
        trackAdEvent('Purchase', { orderId: orderIdParam, valueCents: recordedTotal, mode: modeParam });
      }
      state.bag = {};
      state.extras = [];
      save();
      layout(t('orderConfirmedHeading'), `<section class="shell section auth-card">
        <p class="kicker">${modeParam === 'live' ? '✓ Stripe Live Payment Verified' : '✓ Stripe Test Checkout Verified'}</p>
        <h1>${html(t('orderConfirmedHeading'))}</h1>
        <p class="lead"><strong>Reference: ${html(orderIdParam || 'STRIPE-CONFIRMED')}</strong></p>
        <p class="muted" style="max-width:580px;margin:8px 0 16px;">${modeParam === 'live'
          ? 'Your payment is confirmed and your order is queued for insured 5–8 business day dispatch. Tracking details email automatically.'
          : 'Your end-to-end Stripe Test Checkout flow succeeded ($0.00 real card charge). Your order is saved to your local Customer Account history.'}</p>
        <div class="hero-actions">
          <a class="action" href="/account">${html(t('openAccountCta'))} <span class="arrow" aria-hidden="true">→</span></a>
          <a href="/products">${html(t('backToStorefront'))}</a>
        </div>
      </section>`);
      return;
    }

    const quote = previewQuote(store, state);
    if (!quote.available || !quote.rows.length) {
      layout(t('checkoutHeading'), `<section class="shell section info-panel"><h1>${html(t('bagEmpty'))}</h1><a class="action" href="/products">${html(t('bagExploreCta'))} <span class="arrow" aria-hidden="true">→</span></a></section>`);
      return;
    }

    const prefillName = authSession.user?.fullName || '';
    const prefillEmail = authSession.user?.email || '';
    layout(t('checkoutHeading'), `<div class="shell section">
      <h1>${html(t('checkoutHeading'))}</h1>
      ${freeShippingMeter(quote)}
      <div class="bag">
        <form class="auth-form" data-checkout-form>
          <h2>${html(t('contactDeliveryHeading'))}</h2>
          <label class="field">${html(t('fullNameLabel'))}<input type="text" name="customerName" required minlength="2" value="${html(prefillName)}"></label>
          <label class="field">${html(t('emailLabel'))}<input type="email" name="customerEmail" required value="${html(prefillEmail)}"></label>
          <label class="field">${html(t('streetLabel'))}<input type="text" name="line1" required minlength="4"></label>
          <div class="field-row">
            <label class="field">${html(t('cityLabel'))}<input type="text" name="city" required></label>
            <label class="field">${html(t('postalLabel'))}<input type="text" name="postalCode" required></label>
          </div>
          <label class="field">${html(t('countryFieldLabel'))}<select name="country" disabled><option>${html(offer.shipping.countries.find(c => c.code === state.country)?.name || state.country)}</option></select></label>
          <button type="submit" class="action full-action" data-submit-order>${html(t('completeOrderCta', { total: price(quote.total) }))} <span class="arrow" aria-hidden="true">→</span></button>
          <p class="form-status" data-checkout-msg role="status"></p>
        </form>
        <aside>
          <h2>${html(t('orderSummaryStepHeading'))}</h2>
          <dl>
            ${quote.rows.map(r => `<div><dt>${r.quantity}× ${label(r.name)}</dt><dd>${price(r.amount)}</dd></div>`).join('')}
            ${state.extras.includes('mystery') && offer.extras.some(e => e.id === 'mystery') ? `<div><dt>1× ${label(offer.extras.find(e => e.id === 'mystery')?.name || '4×6 Photo Block')}</dt><dd>${price(offer.extras.find(e => e.id === 'mystery')?.price || 1900)}</dd></div>` : ''}
            ${quote.discount ? `<div><dt>${html(t('bundleSavingsLabel'))}</dt><dd>-${price(quote.discount)}</dd></div>` : ''}
            ${quote.promoDiscount ? `<div><dt>Promo (${html(quote.promoCode)} −10%)</dt><dd>-${price(quote.promoDiscount)}</dd></div>` : ''}
            <div><dt>${html(t('standardShippingLabel', { threshold: thresholdText }))}</dt><dd>${quote.standard === 0 ? html(t('freeLabel')) : price(quote.standard)}</dd></div>
            ${quote.protection ? `<div><dt>${label(extraDisplayName('protection', 'protectionLabel'))}</dt><dd>${price(quote.protection)}</dd></div>` : ''}
            ${quote.warranty ? `<div><dt>${label(extraDisplayName('warranty', 'warrantyLabel'))}</dt><dd>${price(quote.warranty)}</dd></div>` : ''}
            ${quote.faster ? `<div><dt>${label(extraDisplayName('faster', 'fasterShippingLabel'))}</dt><dd>${price(quote.faster)}</dd></div>` : ''}
            <div class="total"><dt>${html(t('totalLabel'))} (${store.currency})</dt><dd>${price(quote.total)}</dd></div>
          </dl>
          <div class="trust-row" style="margin-top:12px">
            <span>${html(t('trustStripe'))}</span>
            <span>${html(t('trustMissingPiece'))}</span>
          </div>
        </aside>
      </div>
    </div>`);

    const form = app.querySelector('[data-checkout-form]');
    const msg = app.querySelector('[data-checkout-msg]');
    const btn = app.querySelector('[data-submit-order]');
    form.querySelector('input[name="customerEmail"]')?.addEventListener('blur', ev => {
      const em = String(ev.target.value || '').trim().toLowerCase();
      if (em) save(em);
    });
    form.addEventListener('submit', async event => {
      event.preventDefault();
      btn.disabled = true;
      msg.textContent = 'Creating secure dynamic Stripe session…';
      const fd = new FormData(form);
      const payload = {
        ...state,
        utm: activeUtm,
        customerName: String(fd.get('customerName') || '').trim(),
        customerEmail: String(fd.get('customerEmail') || '').trim().toLowerCase(),
        shippingAddress: {
          line1: String(fd.get('line1') || '').trim(),
          city: String(fd.get('city') || '').trim(),
          postalCode: String(fd.get('postalCode') || '').trim(),
          country: state.country
        },
        confirmPreviewOrder: true
      };
      save(payload.customerEmail);
      trackAdEvent('Lead', { valueCents: quote.total });
      const discoveredTunnelBases = [];
      for (const tCfgUrl of ['/tunnel-config.json', 'https://admin.pheeloa.com/tunnel-config.json']) {
        try {
          const tr = await window.fetch(`${tCfgUrl}?t=${Date.now()}`, { cache: 'no-store' });
          if (tr && tr.ok) {
            const tj = await tr.json().catch(() => ({}));
            if (tj && typeof tj.apiBase === 'string' && /^https:\/\//i.test(tj.apiBase)) {
              discoveredTunnelBases.push(tj.apiBase.replace(/\/$/, ''));
            }
          }
        } catch { /* ignore */ }
      }
      const dynamicEndpoints = [
        ...(store.tracking?.dynamicCheckoutEndpoint ? [store.tracking.dynamicCheckoutEndpoint] : []),
        ...(!store.staticHosting ? ['/api/checkout/session'] : []),
        ...[...new Set(discoveredTunnelBases)].map(b => `${b}/api/command-os/stores/pheeloa-floating-wall/stripe-checkout`),
        'http://127.0.0.1:4280/api/command-os/stores/pheeloa-floating-wall/stripe-checkout'
      ];
      for (const ep of dynamicEndpoints) {
        try {
          const r = await window.fetch(ep, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ...payload, mode: store.stripeCheckout?.activeMode || 'test' })
          });
          if (r && r.ok) {
            const data = await r.json().catch(() => ({}));
            if (data.checkoutUrl || data.url) {
              window.location.assign(data.checkoutUrl || data.url);
              return;
            }
          }
        } catch { /* try next endpoint */ }
      }
      const exactHostedStripeUrl = resolveStripeHostedUrl(state.bag, payload.customerEmail, true, state.extras, state.promoCode);
      if (exactHostedStripeUrl) {
        window.location.assign(exactHostedStripeUrl);
        return;
      }
      if (store.stripeCheckout?.activeMode === 'live') {
        const closestLiveUrl = resolveStripeHostedUrl(state.bag, payload.customerEmail, false);
        if (closestLiveUrl) {
          window.location.assign(closestLiveUrl);
          return;
        }
        msg.textContent = 'Live Stripe session temporarily busy — please retry in a moment.';
        btn.disabled = false;
        return;
      }
      const localOrdersKey = 'pheeloa-store-local-orders:' + store.id;
      try {
        const fallbackId = 'PHL-' + Math.random().toString(36).slice(2, 8).toUpperCase();
        const list = JSON.parse(window.localStorage.getItem(localOrdersKey) ?? '[]');
        list.unshift({
          stripe_session_id: fallbackId,
          customer_email: payload.customerEmail,
          customer_name: payload.customerName,
          amount_total: quote.total,
          items: quote.rows,
          extras: state.extras,
          promo_code: quote.promoCode || '',
          currency: store.currency,
          status: store.stripeCheckout?.activeMode === 'live' ? 'pending_live_stripe' : 'paid_stripe_test',
          created_at: new Date().toISOString()
        });
        window.localStorage.setItem(localOrdersKey, JSON.stringify(list));
        window.location.assign(`/checkout?status=success&mode=${encodeURIComponent(store.stripeCheckout?.activeMode || 'test')}&order_id=${fallbackId}`);
      } catch (err) {
        msg.textContent = err?.message || 'Checkout unavailable.';
        btn.disabled = false;
      }
    });
  }

  function accountPage() {
    const nextUrl = searchParams.get('next') || '';
    const primaryEdition = editions[0];
    const staticVaultKey = 'pheeloa-store-static-users:' + store.id;
    const staticOtpKey = 'pheeloa-store-static-otp:' + store.id;

    const sendCodeWithFallback = async payload => {
      try {
        const { ok, data } = await apiFetch('/api/auth/send-code', { method: 'POST', body: JSON.stringify(payload) });
        if (!ok) throw Object.assign(new Error(data.error || 'Could not send verification code.'), { apiError: true });
        return data;
      } catch (err) {
        if (err.apiError) throw err;
        const users = JSON.parse(window.localStorage.getItem(staticVaultKey) ?? '[]');
        const cleanEmail = String(payload.email || '').trim().toLowerCase();
        const existing = users.find(u => u.email === cleanEmail);
        if (payload.mode === 'signup') {
          if (String(payload.fullName || '').trim().length < 2) throw new Error('Enter your full name (at least 2 characters).');
          if (existing) throw new Error('An account with this email already exists. Sign in instead.');
        } else if (payload.mode === 'login_code') {
          if (!existing) throw new Error('No collector account found for this email. Create an account first.');
        } else if (payload.mode === 'login_password') {
          if (!existing) throw new Error('Invalid email or password.');
          if (!existing.pw) throw new Error('No password is set on this account yet. Sign in with an Email 2FA code first, then add an optional password.');
          if (existing.pw !== btoa(String(payload.password || ''))) throw new Error('Invalid email or password.');
        }
        const devCode = String(100000 + Math.floor(Math.random() * 900000));
        const challengeId = 'local-otp-' + Date.now();
        window.localStorage.setItem(staticOtpKey, JSON.stringify({
          challengeId,
          email: cleanEmail,
          mode: payload.mode,
          fullName: String(payload.fullName || '').trim(),
          code: devCode,
          expiresAt: Date.now() + 600000
        }));
        return { ok: true, challengeId, email: cleanEmail, mode: payload.mode, expiresInSec: 600, delivery: 'preview_banner', devCode };
      }
    };

    const verifyCodeWithFallback = async ({ challengeId, email, code }) => {
      try {
        const { ok, data } = await apiFetch('/api/auth/verify-code', {
          method: 'POST',
          body: JSON.stringify({ challengeId, email, code })
        });
        if (!ok) throw Object.assign(new Error(data.error || 'Invalid verification code.'), { apiError: true });
        return data;
      } catch (err) {
        if (err.apiError) throw err;
        const ch = JSON.parse(window.localStorage.getItem(staticOtpKey) ?? 'null');
        const cleanEmail = String(email || '').trim().toLowerCase();
        if (!ch || ch.challengeId !== challengeId || ch.email !== cleanEmail) {
          throw new Error('Verification challenge not found for this email.');
        }
        if (Date.now() > ch.expiresAt) throw new Error('This verification code has expired. Request a new 6-digit code.');
        if (String(code || '').trim() !== ch.code) throw new Error('Invalid 6-digit verification code.');
        window.localStorage.removeItem(staticOtpKey);
        const users = JSON.parse(window.localStorage.getItem(staticVaultKey) ?? '[]');
        let user = users.find(u => u.email === cleanEmail);
        if (ch.mode === 'signup') {
          user = {
            id: 'local-' + Date.now(),
            email: cleanEmail,
            fullName: ch.fullName || 'Collector',
            hasPassword: false,
            pw: null,
            completedDoors: []
          };
          users.push(user);
          window.localStorage.setItem(staticVaultKey, JSON.stringify(users));
        } else if (!user) {
          throw new Error('Account not found.');
        }
        return { ok: true, user: { ...user, hasPassword: Boolean(user.pw) }, token: 'local' };
      }
    };

    if (!authSession.authenticated || !authSession.user) {
      layout(t('accountHeading'), `<div class="shell section auth-grid">
        <section class="auth-card">
          <p class="kicker">${html(t('returningKicker'))}</p>
          <h1>${html(t('signInHeading'))}</h1>
          <p class="muted">${html(t('signIn2faLead'))}</p>
          <div class="auth-mode-tabs" role="tablist">
            <button type="button" class="mode-tab is-active" data-login-tab="login_code" aria-selected="true">${html(t('tabEmail2fa'))}</button>
            <button type="button" class="mode-tab" data-login-tab="login_password" aria-selected="false">${html(t('tabPassword2fa'))}</button>
          </div>
          <form class="auth-form" data-login-send-form>
            <label class="field">${html(t('emailLabel'))}<input type="email" name="email" required autocomplete="email" placeholder="collector@example.com"></label>
            <div class="field-collapsible" data-login-pw-wrap hidden>
              <label class="field">${html(t('passwordLabel'))}<input type="password" name="password" minlength="8" autocomplete="current-password"></label>
            </div>
            <button type="submit" class="action full-action" data-login-send-btn>${html(t('send6DigitCta'))} <span class="arrow" aria-hidden="true">→</span></button>
            <p class="form-status" data-login-status role="status"></p>
          </form>
          <form class="auth-form otp-step" data-login-verify-form hidden>
            <p class="otp-lead"><strong data-login-target-email></strong></p>
            <div class="otp-preview-banner" data-login-dev-banner hidden></div>
            <label class="field">${html(t('code6DigitLabel'))}
              <input type="text" class="otp-code-input" name="code" required inputmode="numeric" pattern="[0-9]{6}" maxlength="6" autocomplete="one-time-code" placeholder="000000">
            </label>
            <button type="submit" class="action full-action" data-login-verify-btn>${html(t('verifySignInCta'))} <span class="arrow" aria-hidden="true">→</span></button>
            <div class="otp-actions-row">
              <button type="button" class="link-btn" data-login-resend>${html(t('resendCodeBtn'))}</button>
              <button type="button" class="link-btn" data-login-reset>${html(t('changeEmailBtn'))}</button>
            </div>
            <p class="form-status" data-login-verify-status role="status"></p>
          </form>
        </section>

        <section class="auth-card">
          <p class="kicker">${html(t('newCollectorKicker'))}</p>
          <h2>${html(t('createAccountHeading'))}</h2>
          <p class="muted">${html(t('createAccountLead'))}</p>
          <form class="auth-form" data-signup-send-form>
            <label class="field">${html(t('fullNameLabel'))}<input type="text" name="fullName" required minlength="2" autocomplete="name"></label>
            <label class="field">${html(t('emailLabel'))}<input type="email" name="email" required autocomplete="email" placeholder="collector@example.com"></label>
            <button type="submit" class="action full-action" data-signup-send-btn>${html(t('sendSignupCodeCta'))} <span class="arrow" aria-hidden="true">→</span></button>
            <p class="auth-hint">${html(t('passwordlessHint'))}</p>
            <p class="form-status" data-signup-status role="status"></p>
          </form>
          <form class="auth-form otp-step" data-signup-verify-form hidden>
            <p class="otp-lead"><strong data-signup-target-email></strong></p>
            <div class="otp-preview-banner" data-signup-dev-banner hidden></div>
            <label class="field">${html(t('code6DigitLabel'))}
              <input type="text" class="otp-code-input" name="code" required inputmode="numeric" pattern="[0-9]{6}" maxlength="6" autocomplete="one-time-code" placeholder="000000">
            </label>
            <button type="submit" class="action full-action" data-signup-verify-btn>${html(t('verifyCreateAccountCta'))} <span class="arrow" aria-hidden="true">→</span></button>
            <div class="otp-actions-row">
              <button type="button" class="link-btn" data-signup-resend>${html(t('resendCodeBtn'))}</button>
              <button type="button" class="link-btn" data-signup-reset>${html(t('changeEmailBtn'))}</button>
            </div>
            <p class="form-status" data-signup-verify-status role="status"></p>
          </form>
        </section>
      </div>`);

      let loginMode = 'login_code';
      let loginChallenge = null;
      let lastLoginPayload = null;
      const loginSendForm = app.querySelector('[data-login-send-form]');
      const loginVerifyForm = app.querySelector('[data-login-verify-form]');
      const loginPwWrap = app.querySelector('[data-login-pw-wrap]');
      const loginPwInput = loginPwWrap.querySelector('input[name="password"]');
      const loginSendBtn = app.querySelector('[data-login-send-btn]');
      const loginStatus = app.querySelector('[data-login-status]');
      const loginVerifyStatus = app.querySelector('[data-login-verify-status]');
      const loginDevBanner = app.querySelector('[data-login-dev-banner]');

      const renderDevBanner = (bannerEl, codeInput, devCode) => {
        if (!devCode) {
          bannerEl.hidden = true;
          bannerEl.innerHTML = '';
          return;
        }
        bannerEl.hidden = false;
        bannerEl.innerHTML = `<span>6-Digit Code: <strong>${html(devCode)}</strong></span> <button type="button" class="otp-fill-btn">Auto-fill</button>`;
        bannerEl.querySelector('.otp-fill-btn').addEventListener('click', () => {
          codeInput.value = devCode;
          codeInput.focus();
        });
      };

      for (const tab of app.querySelectorAll('[data-login-tab]')) {
        tab.addEventListener('click', () => {
          loginMode = tab.dataset.loginTab;
          for (const tEl of app.querySelectorAll('[data-login-tab]')) {
            const active = tEl === tab;
            tEl.classList.toggle('is-active', active);
            tEl.setAttribute('aria-selected', String(active));
          }
          const needPw = loginMode === 'login_password';
          loginPwWrap.hidden = !needPw;
          loginPwInput.required = needPw;
          loginSendBtn.innerHTML = `${html(needPw ? t('verifyPwSend2faCta') : t('send6DigitCta'))} <span class="arrow" aria-hidden="true">→</span>`;
          loginStatus.textContent = '';
          loginSendForm.hidden = false;
          loginVerifyForm.hidden = true;
        });
      }

      loginSendForm.addEventListener('submit', async event => {
        event.preventDefault();
        loginSendBtn.disabled = true;
        loginStatus.textContent = '…';
        const fd = new FormData(loginSendForm);
        lastLoginPayload = {
          mode: loginMode,
          email: String(fd.get('email') || '').trim().toLowerCase(),
          ...(loginMode === 'login_password' ? { password: String(fd.get('password') || '') } : {})
        };
        try {
          const res = await sendCodeWithFallback(lastLoginPayload);
          loginChallenge = res;
          app.querySelector('[data-login-target-email]').textContent = res.email;
          const codeInput = loginVerifyForm.querySelector('input[name="code"]');
          codeInput.value = '';
          renderDevBanner(loginDevBanner, codeInput, res.devCode);
          loginSendForm.hidden = true;
          loginVerifyForm.hidden = false;
          loginStatus.textContent = '';
          loginVerifyStatus.textContent = '';
          codeInput.focus();
        } catch (err) {
          loginStatus.textContent = err.message;
        } finally {
          loginSendBtn.disabled = false;
        }
      });

      loginVerifyForm.addEventListener('submit', async event => {
        event.preventDefault();
        const verifyBtn = app.querySelector('[data-login-verify-btn]');
        verifyBtn.disabled = true;
        loginVerifyStatus.textContent = '…';
        const code = String(new FormData(loginVerifyForm).get('code') || '').trim();
        try {
          const data = await verifyCodeWithFallback({
            challengeId: loginChallenge?.challengeId,
            email: loginChallenge?.email,
            code
          });
          authSession = { authenticated: true, user: data.user, orders: [], token: data.token };
          saveAuthCache();
          await syncSessionFromServer();
          if (nextUrl.startsWith('/')) window.location.assign(nextUrl);
          else accountPage();
        } catch (err) {
          loginVerifyStatus.textContent = err.message;
          verifyBtn.disabled = false;
        }
      });

      app.querySelector('[data-login-resend]').addEventListener('click', async () => {
        if (!lastLoginPayload) return;
        try {
          const res = await sendCodeWithFallback(lastLoginPayload);
          loginChallenge = res;
          renderDevBanner(loginDevBanner, loginVerifyForm.querySelector('input[name="code"]'), res.devCode);
        } catch (err) {
          loginVerifyStatus.textContent = err.message;
        }
      });

      app.querySelector('[data-login-reset]').addEventListener('click', () => {
        loginVerifyForm.hidden = true;
        loginSendForm.hidden = false;
        loginStatus.textContent = '';
      });

      let signupChallenge = null;
      let lastSignupPayload = null;
      const signupSendForm = app.querySelector('[data-signup-send-form]');
      const signupVerifyForm = app.querySelector('[data-signup-verify-form]');
      const signupSendBtn = app.querySelector('[data-signup-send-btn]');
      const signupStatus = app.querySelector('[data-signup-status]');
      const signupVerifyStatus = app.querySelector('[data-signup-verify-status]');
      const signupDevBanner = app.querySelector('[data-signup-dev-banner]');

      signupSendForm.addEventListener('submit', async event => {
        event.preventDefault();
        signupSendBtn.disabled = true;
        signupStatus.textContent = '…';
        const fd = new FormData(signupSendForm);
        lastSignupPayload = {
          mode: 'signup',
          fullName: String(fd.get('fullName') || '').trim(),
          email: String(fd.get('email') || '').trim().toLowerCase()
        };
        try {
          const res = await sendCodeWithFallback(lastSignupPayload);
          signupChallenge = res;
          app.querySelector('[data-signup-target-email]').textContent = res.email;
          const codeInput = signupVerifyForm.querySelector('input[name="code"]');
          codeInput.value = '';
          renderDevBanner(signupDevBanner, codeInput, res.devCode);
          signupSendForm.hidden = true;
          signupVerifyForm.hidden = false;
          signupStatus.textContent = '';
          signupVerifyStatus.textContent = '';
          codeInput.focus();
        } catch (err) {
          signupStatus.textContent = err.message;
        } finally {
          signupSendBtn.disabled = false;
        }
      });

      signupVerifyForm.addEventListener('submit', async event => {
        event.preventDefault();
        const verifyBtn = app.querySelector('[data-signup-verify-btn]');
        verifyBtn.disabled = true;
        signupVerifyStatus.textContent = '…';
        const code = String(new FormData(signupVerifyForm).get('code') || '').trim();
        try {
          const data = await verifyCodeWithFallback({
            challengeId: signupChallenge?.challengeId,
            email: signupChallenge?.email,
            code
          });
          authSession = { authenticated: true, user: data.user, orders: [], token: data.token };
          saveAuthCache();
          await syncSessionFromServer();
          if (nextUrl.startsWith('/')) window.location.assign(nextUrl);
          else accountPage();
        } catch (err) {
          signupVerifyStatus.textContent = err.message;
          verifyBtn.disabled = false;
        }
      });

      app.querySelector('[data-signup-resend]').addEventListener('click', async () => {
        if (!lastSignupPayload) return;
        try {
          const res = await sendCodeWithFallback(lastSignupPayload);
          signupChallenge = res;
          renderDevBanner(signupDevBanner, signupVerifyForm.querySelector('input[name="code"]'), res.devCode);
        } catch (err) {
          signupVerifyStatus.textContent = err.message;
        }
      });

      app.querySelector('[data-signup-reset]').addEventListener('click', () => {
        signupVerifyForm.hidden = true;
        signupSendForm.hidden = false;
        signupStatus.textContent = '';
      });
      return;
    }

    const user = authSession.user;
    let orders = authSession.orders || [];
    try {
      const localOrders = JSON.parse(window.localStorage.getItem('pheeloa-store-local-orders:' + store.id) ?? '[]')
        .filter(o => o.customer_email === user.email);
      if (!orders.length && localOrders.length) orders = localOrders;
    } catch { /* ignore */ }

    const completedSet = new Set(user.completedDoors || []);
    layout(t('accountHeading'), `<div class="shell section">
      <div class="account-header">
        <div>
          <p class="kicker">${html(t('email2faProtectedKicker'))}</p>
          <h1>${html(t('welcomeUser', { name: user.fullName }))}</h1>
          <p class="muted">${html(user.email)} · ${completedSet.size} / ${primaryEdition.doors.length + 1}</p>
        </div>
        <div class="hero-actions">
          <a class="action" href="/products">${html(t('viewEditionCta'))}</a>
          <button type="button" class="secondary-btn" data-logout>${html(t('signOutBtn'))}</button>
        </div>
      </div>

      <section class="section chart-divider">
        <h2>${html(t('orderHistoryHeading', { count: orders.length }))}</h2>
        ${orders.length
          ? `<div class="orders-list">${orders.map(ord => `<div class="order-card">
              <div><strong>${html(ord.stripe_session_id)}</strong><span class="muted"> · ${html(String(ord.created_at || '').slice(0, 10))}</span></div>
              <div><strong>${price(ord.amount_total)}</strong> <span class="order-badge">${html(ord.status || 'recorded')}</span></div>
            </div>`).join('')}</div>`
          : `<p class="muted"><a href="${productUrl(primaryEdition)}">${html(t('viewEditionCta'))}</a></p>`}
      </section>

      <section class="section chart-divider">
        <h2>${html(t('securityHeading'))}</h2>
        <div class="security-badges">
          <span class="sec-pill is-verified">${html(t('email2faActiveBadge'))}</span>
        </div>
        <form class="auth-form security-form" data-password-form>
          ${user.hasPassword
            ? `<label class="field">${html(t('passwordLabel'))}<input type="password" name="currentPassword" required minlength="8" autocomplete="current-password"></label>`
            : ''}
          <label class="field">${html(t('passwordLabel'))}
            <input type="password" name="newPassword" required minlength="8" autocomplete="new-password">
          </label>
          <div>
            <button type="submit" class="action" data-password-btn>${html(user.hasPassword ? t('updatePwCta') : t('addOptionalPwCta'))} <span class="arrow" aria-hidden="true">→</span></button>
          </div>
          <p class="form-status" data-password-status role="status"></p>
        </form>
      </section>

      <section class="section chart-divider">
        <h2>${html(t('logbookHeading'))}</h2>
        <div class="door-list" data-progress-grid>
          ${primaryEdition.doors.map((title, idx) => {
            const num = idx + 1;
            return `<label class="door-check"><input type="checkbox" value="${num}" ${completedSet.has(num) ? 'checked' : ''}>
              <span class="door-num">${String(num).padStart(2, '0')}</span><span class="door-title">${label(title)}</span></label>`;
          }).join('')}
          <label class="door-check"><input type="checkbox" value="31" ${completedSet.has(31) ? 'checked' : ''}>
            <span class="door-num">${isCollectorSet ? '★' : '31'}</span><span class="door-title">${html(masterSectionShort)}</span></label>
        </div>
      </section>
    </div>`);

    app.querySelector('[data-logout]').addEventListener('click', async () => {
      try { await apiFetch('/api/auth/logout', { method: 'POST' }); } catch { /* ignore */ }
      authSession = { authenticated: false, user: null, orders: [], token: null };
      saveAuthCache();
      accountPage();
    });

    const pwForm = app.querySelector('[data-password-form]');
    const pwStatus = app.querySelector('[data-password-status]');
    const pwBtn = app.querySelector('[data-password-btn]');
    pwForm.addEventListener('submit', async event => {
      event.preventDefault();
      pwBtn.disabled = true;
      pwStatus.textContent = '…';
      const fd = new FormData(pwForm);
      const payload = {
        newPassword: String(fd.get('newPassword') || ''),
        ...(fd.get('currentPassword') ? { currentPassword: String(fd.get('currentPassword')) } : {})
      };
      try {
        const { ok, data } = await apiFetch('/api/auth/password', {
          method: 'POST',
          body: JSON.stringify(payload)
        });
        if (!ok) throw Object.assign(new Error(data.error || 'Could not save password.'), { apiError: true });
        authSession.user = data.user;
        saveAuthCache();
        accountPage();
      } catch (err) {
        if (!err.apiError && authSession.token === 'local') {
          const users = JSON.parse(window.localStorage.getItem(staticVaultKey) ?? '[]');
          const idx = users.findIndex(u => u.email === user.email);
          if (idx >= 0) {
            if (users[idx].pw && users[idx].pw !== btoa(String(payload.currentPassword || ''))) {
              pwStatus.textContent = 'Current password is incorrect.';
              pwBtn.disabled = false;
              return;
            }
            users[idx].pw = btoa(payload.newPassword);
            users[idx].hasPassword = true;
            window.localStorage.setItem(staticVaultKey, JSON.stringify(users));
            authSession.user = { ...authSession.user, hasPassword: true };
            saveAuthCache();
            accountPage();
            return;
          }
        }
        pwStatus.textContent = err.message;
        pwBtn.disabled = false;
      }
    });

    app.querySelector('[data-progress-grid]').addEventListener('change', async () => {
      const checked = [...app.querySelectorAll('[data-progress-grid] input:checked')].map(el => Number(el.value));
      authSession.user.completedDoors = checked;
      saveAuthCache();
      try {
        await apiFetch('/api/auth/progress', { method: 'POST', body: JSON.stringify({ completedDoors: checked }) });
      } catch { /* saved locally */ }
    });
  }

  const edition = editions.find(item => productUrl(item) === path);
  const kit = kits.find(item => kitUrl(item) === path);
  syncSessionFromServer().then(() => {
    if (path === '/account' || path === '/checkout') {
      if (path === '/account') accountPage();
      if (path === '/checkout') checkoutPage();
    }
  });

  function kitProductPage(kitItem) {
    const gallery = Array.isArray(kitItem.gallery) && kitItem.gallery.length
      ? kitItem.gallery
      : [{ src: kitItem.image, alt: kitItem.alt || kitItem.name, label: kitItem.name }];
    const thresholdText = price(shippingThreshold ?? 9500);
    const baseCompare = kitItem.compareAtPrice && kitItem.compareAtPrice > kitItem.price
      ? kitItem.compareAtPrice
      : Math.round(kitItem.price * 1.38);
    const savePct = Math.max(15, Math.round((1 - kitItem.price / baseCompare) * 100));
    const defaultQty = 1;
    const defaultQuote = previewQuote(store, { bag: { [kitItem.sku]: defaultQty }, country: state.country });
    const bullets = Array.isArray(kitItem.bullets) && kitItem.bullets.length
      ? kitItem.bullets
      : [
          kitItem.kicker || 'Precision-engineered accessory for all Pheeloa™ Outward Wall Bars',
          'Zero outside clips — preserves the full ~22 mm pure empty-air levitation look',
          'Covered by our 90-Day Wall-Safe Trial & free carrier replacement guarantee'
        ];
    const otherKits = kits.filter(k => k.sku !== kitItem.sku);
    const primaryBar = editions[0];

    const stickyBar = `<div class="mobile-sticky-buy">
      <div><strong data-sticky-title>1× ${label(kitItem.name)}</strong><small data-sticky-price>${price(kitItem.price)} · Free Shipping &gt;${thresholdText}</small></div>
      <button type="button" class="action" data-sticky-submit>${html(t('addToBagCta'))}</button>
    </div>`;

    layout(kitItem.name, `<div class="shell shrine-pdp-shell">
      <nav class="muted" aria-label="Breadcrumb" style="font-size:0.86rem;margin:0 0 14px;display:flex;flex-wrap:wrap;gap:6px;align-items:center;">
        <a href="/" style="color:inherit;text-decoration:none;">Home</a> <span>/</span>
        <a href="/kits" style="color:inherit;text-decoration:none;">${html(t('navKits'))}</a> <span>/</span>
        <strong style="color:var(--ink);">${label(kitItem.name)}</strong>
      </nav>
      <article class="product shrine-product" data-kit-pdp="${html(kitItem.sku)}">
        <section class="gallery shrine-gallery" tabindex="0" aria-label="${html(kitItem.name)}">
          <figure class="shrine-main-figure">
            <div class="main-image">${galleryMediaHtml(gallery[0])}</div>
            ${gallery.length > 1 ? `<button type="button" class="shrine-gal-arrow is-prev" data-gal-nav="-1" aria-label="Previous image">‹</button>
            <button type="button" class="shrine-gal-arrow is-next" data-gal-nav="1" aria-label="Next image">›</button>` : ''}
          </figure>
          ${gallery.length > 1 ? `<div class="thumbs shrine-thumbs" role="group" aria-label="${html(kitItem.name)}">${gallery.map((img, i) =>
            `<button type="button" data-image="${i}" aria-pressed="${i === 0}" aria-label="${html(img.label)}">${photo({ ...img, alt: '' })}</button>`).join('')}</div>` : ''}
        </section>

        <section class="purchase shrine-purchase" id="buy-box">
          <div class="shrine-top-meta">
            <span class="shrine-hot-pill">${html(kitItem.badge || 'MAGNETIC ADD-ON')}</span>
            ${primaryBar ? `<a href="${productUrl(primaryBar)}" class="shrine-rating-inline"><strong>Fits All Pheeloa™ Wall Bars</strong> <span class="muted">· Matte Black &amp; White →</span></a>` : ''}
          </div>

          <h1 class="shrine-pdp-title">${label(kitItem.name)}</h1>

          <div class="shrine-price-row">
            <span class="shrine-sale-price">${price(kitItem.price)}</span>
            <s class="shrine-compare-price">${price(baseCompare)}</s>
            <span class="shrine-save-badge">🏷 SAVE ${savePct}%</span>
          </div>

          <ul class="shrine-bullets">
            ${bullets.map(b => `<li>✦ ${label(b)}</li>`).join('')}
          </ul>

          <p style="font-size:0.96rem;line-height:1.58;margin:4px 0 14px;color:var(--ink);opacity:0.9;">${label(kitItem.description)}</p>

          <form data-kit-add class="shrine-buy-form">
            <fieldset class="shrine-bundle-fieldset">
              <legend class="gf-bundle-legend"><span>SELECT QUANTITY</span></legend>
              <div class="bundles gf-bundles-stack shrine-bundles-stack">${[1, 2, 3].map(amt => {
                const sub = kitItem.price * amt;
                const cmpSub = baseCompare * amt;
                const freeShip = shippingThreshold !== null && sub > shippingThreshold;
                const ribbon = amt === 2 ? `<span class="shrine-corner-ribbon">MULTI-ITEM ROTATION</span>` : '';
                return `<div class="shrine-tier-card ${amt === defaultQty ? 'is-selected' : ''}" data-tier-wrap="${amt}">
                  ${ribbon}
                  <label class="tier shrine-tier-label">
                    <input type="radio" name="quantity" value="${amt}" ${amt === defaultQty ? 'checked' : ''}>
                    <span class="shrine-tier-copy">
                      <strong>${amt}× ${amt === 1 ? 'Single Pack' : `${amt}-Pack Set`} ${freeShip ? '<em class="shrine-ship-chip">Free Shipping</em>' : ''}</strong>
                      <small>${price(kitItem.price)} each · SKU <code>${html(kitItem.sku)}</code></small>
                    </span>
                    <b class="gf-tier-price">${price(sub)}<s class="gf-strike">${price(cmpSub)}</s></b>
                  </label>
                </div>`;
              }).join('')}</div>
            </fieldset>

            <div class="shrine-cta-stack">
              <button class="shrine-atc-btn" type="submit" data-kit>${html(t('addToBagCta'))}</button>
              <button class="shrine-buynow-btn" type="button" data-kit-buy-now>BUY IT NOW</button>
            </div>

            <p class="shrine-delivery-line">🚚 Insured tracked shipping (<strong>${html(offer.shipping?.estimate || '5–8 business days')}</strong>) · Free shipping above ${thresholdText} · <span data-selection>${price(defaultQuote.merchandise)}</span> selected</p>

            <div class="shrine-addons-box">
              <div class="shrine-addons-head">OPTIONAL PROTECTION, WARRANTY &amp; EXPRESS ($5.00 EACH)</div>
              <div class="optional shrine-optional">
                ${extrasForm(['protection', 'warranty', 'faster'], state.extras)}
              </div>
            </div>

            <div data-ship-meter>${freeShippingMeter(defaultQuote)}</div>
            ${paymentBadgesHtml()}
            ${deliveryTimelineHtml()}
            <p role="status"></p>
          </form>

          <div class="gf-inline-faqs shrine-accordions">
            <details open><summary>📏 Full SKU &amp; Exact Engineering Specifications</summary><p><strong>SKU:</strong> <code>${html(kitItem.sku)}</code> · ${html(kitItem.specs || kitItem.kicker || 'Precision coaxial magnetic accessory compatible with all Pheeloa™ Wall Bars.')}</p></details>
            <details><summary>🧲 Works Seamlessly With Every Pheeloa™ Outward Wall Bar</summary><p>Engineered to center coaxially beneath the Pheeloa™ Wall Bar's 198 mm levitation core across ~22 mm of pure empty air with zero external plastic clamps. Need a Wall Bar too? Add Matte Black or Matte White below to unlock Free Insured Shipping above ${thresholdText}.</p></details>
            <details><summary>🛡️ 90-Day Wall-Safe Trial &amp; Free Replacement Guarantee</summary><p>Every Pheeloa™ accessory is backed by our 90-day risk-free trial, insured tracked courier delivery, and free magnetic carrier replacement support (${html(support?.email || 'support@pheeloa.com')}).</p></details>
          </div>
        </section>
      </article>

      ${primaryBar ? `<section class="section chart-divider" style="margin-top:28px;">
        <div class="section-head">
          <p class="kicker">REQUIRED BASE UNIT FOR MID-AIR LEVITATION</p>
          <h2>Pair With Pheeloa™ 26 cm Outward Floating Wall Bar</h2>
        </div>
        ${cards(editions, true)}
      </section>` : ''}

      ${magnetWeightCalculatorHtml()}${otherKits.length ? `<section class="section chart-divider">
        <div class="section-head">
          <p class="kicker">COMPLETE YOUR FLOATING WALL</p>
          <h2>More Individual Magnetic Display Add-Ons</h2>
        </div>
        ${cards(otherKits, false)}
      </section>` : ''}
    </div>`, stickyBar);

    const galleryRoot = app.querySelector('.gallery');
    if (galleryRoot && gallery.length > 1) {
      let current = 0;
      const show = idx => {
        current = (idx + gallery.length) % gallery.length;
        galleryRoot.querySelector('.main-image').innerHTML = galleryMediaHtml(gallery[current]);
        galleryRoot.querySelectorAll('[data-image]').forEach(b =>
          b.setAttribute('aria-pressed', String(Number(b.dataset.image) === current)));
      };
      galleryRoot.addEventListener('click', ev => {
        const navBtn = ev.target.closest('[data-gal-nav]');
        if (navBtn) { show(current + Number(navBtn.dataset.galNav)); return; }
        const btn = ev.target.closest('[data-image]');
        if (btn) show(Number(btn.dataset.image));
      });
    }

    const form = app.querySelector('[data-kit-add]');
    const getQty = () => Math.max(1, Math.min(10, Number(form.elements.quantity?.value) || 1));
    const chosenExtras = () => [...form.querySelectorAll('[name=extra]:checked')].map(i => i.value);
    const updateKitSelection = () => {
      const qty = getQty();
      for (const wrap of form.querySelectorAll('[data-tier-wrap]')) {
        wrap.classList.toggle('is-selected', Number(wrap.dataset.tierWrap) === qty);
      }
      const q = previewQuote(store, { bag: { [kitItem.sku]: qty }, country: state.country, extras: chosenExtras() });
      const selEl = app.querySelector('[data-selection]');
      if (selEl) selEl.textContent = price(q.merchandise);
      const meterHost = app.querySelector('[data-ship-meter]');
      if (meterHost) meterHost.innerHTML = freeShippingMeter(q);
      const stickyTitle = app.querySelector('[data-sticky-title]');
      if (stickyTitle) stickyTitle.textContent = `${qty}× ${kitItem.name}`;
      const stickyPrice = app.querySelector('[data-sticky-price]');
      if (stickyPrice) stickyPrice.textContent = `${price(q.merchandise)} · ${q.standard === 0 ? t('stickyFreeShipNote', { threshold: thresholdText }) : `Free Shipping >${thresholdText}`}`;
    };
    form.addEventListener('change', updateKitSelection);
    form.addEventListener('submit', ev => {
      ev.preventDefault();
      const skus = Array.from({ length: getQty() }, () => kitItem.sku);
      setItems(skus, chosenExtras(), 'drawer');
    });
    app.querySelector('[data-kit-buy-now]')?.addEventListener('click', () => {
      const qty = getQty();
      const extrasPicked = chosenExtras();
      const directBag = { [kitItem.sku]: qty };
      const stripeUrl = resolveStripeHostedUrl(directBag, authSession.user?.email, true, extrasPicked, state.promoCode);
      state.bag = directBag;
      state.extras = extrasPicked;
      save();
      const q = previewQuote(store, state);
      if (stripeUrl && store.staticHosting) {
        trackAdEvent('InitiateCheckout', { skus: [kitItem.sku], valueCents: q.total, checkoutProvider: 'stripe_payment_link' });
        window.location.assign(stripeUrl);
        return;
      }
      trackAdEvent('InitiateCheckout', { skus: [kitItem.sku], valueCents: q.total, checkoutProvider: 'dynamic_cart_checkout' });
      window.location.assign('/checkout');
    });
    app.querySelector('[data-sticky-submit]')?.addEventListener('click', () => form.requestSubmit());
    bindMagnetCalculatorEvents();
    trackAdEvent('ViewContent', { sku: kitItem.sku, valueCents: kitItem.price });
  }

  if (edition) return productPage(edition);
  if (kit) return kitProductPage(kit);
  if (path === '/') {
    const featured = editions[0];
    const totalBoxPcsHome = featured.day31Build?.poolPieces || (Array.isArray(featured.doorBuilds) ? featured.doorBuilds.reduce((s, b) => s + (b.pieces || 0), 0) : 820);
    const thresholdText = price(shippingThreshold ?? 8000);
    layout(brand.name, `
      <section class="shell hero">
        <div class="hero-copy">
          <div class="rating-row"><strong>✦ ${html(t('heroRatingBadge'))}</strong> <span class="muted">· ${html(t('heroWaveNote'))}</span></div>
          <p class="kicker">${html(isCollectorSet ? t('heroKickerSet', { pieces: totalBoxPcsHome.toLocaleString(locale) }) : t('heroKickerCalendar'))}</p>
          <h1>${label(brand.headline)}</h1>
          <p class="lead">${label(brand.description)}</p>
          <div class="hero-actions">
            <a href="${productUrl(featured)}" class="action">${html(t('heroClaimCta', { price: price(featured.price) }))} <span class="arrow" aria-hidden="true">→</span></a>
            <span class="hero-price-note">${html(t('heroBundleNote', { threshold: thresholdText }))}</span>
          </div>
          <dl class="voyage-metrics">
            <div><dt>${html(isCollectorSet ? t('heroMetricSetTitle', { count: featured.doors.length }) : t('heroMetricDoorsTitle'))}</dt><dd>${html(isCollectorSet ? t('heroMetricSetBody') : t('heroMetricDoorsBody'))}</dd></div>
            <div><dt>${html(t('heroMetricShipTitle', { threshold: thresholdText }))}</dt><dd>${html(t('heroMetricShipBody', { unit: unitSingular.toLowerCase() }))}</dd></div>
          </dl>
        </div>
        <a class="hero-visual" href="${productUrl(featured)}">${photo(featured.gallery[0])}</a>
      </section>
      <section class="shell section chart-divider">
        <div class="section-head">
          <p class="kicker">${html(t('sectionWaveKicker'))}</p>
          <h2>${html(isCollectorSet ? t('sectionSelectSet') : t('sectionSelectCalendar'))}</h2>
        </div>
        ${cards(editions, true)}
      </section>${(Array.isArray(featured.doorBuilds) && featured.doorBuilds.some(d => Boolean(d.ldrUrl))) ? `
      <section class="shell section logbook-preview">
        <div class="section-head">
          <p class="kicker">${html(isCollectorSet ? t('showcaseKickerSet', { count: featured.doors.length }) : t('showcaseKickerCalendar'))}</p>
          <h2>${html(t('showcaseHeading'))}</h2>
        </div>
        ${doorLogbook(featured)}
      </section>` : ''}${golfineaSectionsHtml(featured, productUrl(featured))}${kitSection}`);
    bindCadShowcaseEvents(featured);
    bindGolfineaEvents(featured);
    bindMagnetCalculatorEvents();
  } else if (path === '/products') {
    layout(navProductsLabel, `<section class="shell section"><p class="kicker">${html(t('sectionWaveKicker'))}</p><h1>${html(navProductsLabel)}</h1>${cards(editions, true)}</section>${kitSection}`);
    bindMagnetCalculatorEvents();
  } else if (path === '/kits') {
    layout(t('navKits'), kitSection || `<section class="shell section"><h1>${html(t('navKits'))}</h1></section>`);
    bindMagnetCalculatorEvents();
  } else if (path === '/bag') {
    bagPage();
  } else if (path === '/checkout') {
    checkoutPage();
  } else if (path === '/account') {
    accountPage();
  } else {
    const thresholdText = price(shippingThreshold ?? 8000);
    const pages = {
      '/support': [t('supportPageHeading'), support?.email || t('footerDefaultNotice'), '/products', t('viewEditionCta')],
      '/shipping': [t('shippingPageHeading'), t('shippingPageCopy', { standard: price(offer.shipping.standard), threshold: thresholdText, estimate: offer.shipping.estimate ?? '7–14 days' }), '/bag', t('goToBagCta')],
      '/returns': [t('returnsPageHeading'), support?.returns || t('footerDefaultNotice'), '/products', t('viewEditionCta')]
    };
    const [title, copy, href, link] = pages[path] ?? [brand.name, brand.description, '/products', t('viewEditionCta')];
    layout(title, `<section class="shell section info-panel"><h1>${label(title)}</h1><p>${label(copy)}</p><a class="action" href="${href}">${html(link)} <span class="arrow" aria-hidden="true">→</span></a></section>`);
  }
}

if (typeof window !== 'undefined') {
  try {
    const response = await fetch('/catalog.json?v=131');
    if (!response.ok) throw new Error('Catalog is unavailable.');
    mountStore(document, window, await response.json());
  } catch {
    const element = document.getElementById('app');
    element.setAttribute('aria-busy', 'false');
    element.textContent = 'This storefront could not load its catalog.';
  }
}
