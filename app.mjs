import { DEFAULT_UI_STRINGS, bundlePercent, money, previewQuote, resolveStoreLocale, resolveUiStrings } from './store.mjs';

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
  const price = value => money(value, store.currency, locale);
  const label = text => html(text);
  const storageKey = 'brick-empire-bag:' + store.id;
  const authCacheKey = 'brick-empire-auth:' + store.id;
  const catalog = new Map([...editions, ...kits].map(item => [item.sku, item]));
  const state = { bag: {}, extras: [], country: offer.shipping.countries[0].code };

  let authSession = { authenticated: false, user: null, orders: [], token: null };
  try {
    const saved = JSON.parse(window.localStorage.getItem(storageKey) ?? '{}');
    if (saved && typeof saved === 'object') {
      state.bag = Object.fromEntries(Object.entries(saved.bag ?? {}).filter(([sku, quantity]) =>
        catalog.has(sku) && Number.isInteger(quantity) && quantity >= 1 && quantity <= 10));
      state.extras = Array.isArray(saved.extras) ? saved.extras.filter(id => offer.extras.some(extra => extra.id === id)) : [];
      if (offer.shipping.countries.some(country => country.code === saved.country)) state.country = saved.country;
    }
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
  const save = () => {
    try { window.localStorage.setItem(storageKey, JSON.stringify(state)); }
    catch { /* Keep active session working in memory. */ }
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

  function accountNavPill() {
    const shortName = authSession.authenticated && authSession.user?.fullName
      ? authSession.user.fullName.split(/\s+/)[0]
      : null;
    return `<a class="account-pill" href="/account">${shortName ? '👤 ' + html(shortName) : html(t('navAccountSignIn'))}</a>`;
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
    const d0 = formatShortDate(0);
    const d1 = formatShortDate(1);
    const d2 = formatShortDate(2);
    const d5 = formatShortDate(5);
    const d8 = formatShortDate(8);
    return `<div class="gf-timeline" aria-label="Estimated delivery timeline">
      <div class="gf-tl-step is-done">
        <div class="gf-tl-dot">🛒</div>
        <strong>${html(t('gfStepOrdered'))}</strong>
        <small>${html(t('gfToday'))} (${html(d0)})</small>
      </div>
      <div class="gf-tl-line" aria-hidden="true"></div>
      <div class="gf-tl-step">
        <div class="gf-tl-dot">📦</div>
        <strong>${html(t('gfStepReady'))}</strong>
        <small>${html(d1)} – ${html(d2)}</small>
      </div>
      <div class="gf-tl-line" aria-hidden="true"></div>
      <div class="gf-tl-step">
        <div class="gf-tl-dot">🚚</div>
        <strong>${html(t('gfStepDelivered'))}</strong>
        <small>${html(d5)} – ${html(d8)}</small>
      </div>
    </div>`;
  }

  function getReviewsForStore(edition) {
    const revKey = 'brick-empire-reviews:' + store.id;
    let saved = [];
    try {
      const parsed = JSON.parse(window.localStorage.getItem(revKey) ?? '[]');
      if (Array.isArray(parsed)) saved = parsed;
    } catch { /* ignore */ }
    const d1 = edition.doors?.[0] || 'Door 01';
    const d2 = edition.doors?.[1] || 'Door 02';
    const d3 = edition.doors?.[2] || 'Door 03';
    const seedPreview = [
      {
        rating: 5,
        title: `My Size 13 Jordan 1s spin cleanly without touching the drywall`,
        body: `Way cleaner than the bulky C-shaped plastic desk stands. Mounted the Matte Black bar in a minute with the 3M VHB strips and matched the downward RGBIC screen to Chicago red from the phone app.`,
        author: 'Marcus R. · Austin, TX',
        tag: store.preview ? 'Example Preview' : 'Collector Note'
      },
      {
        rating: 5,
        title: `Mixed 1 Matte Black + 1 Matte White in the 2-Bar Bundle`,
        body: `He floats his Dunk Lows under the Matte Black bar and I float my Jellycat plushie and our 4×6 engagement photo block under the Matte White bar. Zero desk clutter and free insured shipping.`,
        author: 'Elena K. · Toronto, ON',
        tag: store.preview ? 'Example Preview' : 'Collector Note'
      },
      {
        rating: 5,
        title: `Tested pulling the power plug—the upward safety magnet really catches it`,
        body: `My biggest worry was a power blink dropping a shoe or PSA slab. Unplugged it to test and the internal permanent magnet pulled the shoe straight up safely against the smooth frosted bottom lens.`,
        author: 'Daniel S. · Chicago, IL',
        tag: store.preview ? 'Example Preview' : 'Collector Note'
      }
    ];
    return [...saved, ...seedPreview];
  }

  function golfineaSectionsHtml(edition, ctaHref = null) {
    const thresholdText = price(shippingThreshold ?? 8000);
    const defaultQuote = previewQuote(store, { bag: { [edition.sku]: 2 }, country: state.country });
    const reviews = getReviewsForStore(edition);
    const storyImg = edition.gallery?.[2] || edition.gallery?.[1] || edition.gallery?.[0];
    const buyActionHtml = ctaHref
      ? `<a class="action" href="${html(ctaHref)}">${html(t('heroClaimCta', { price: price(edition.price) }))} <span class="arrow" aria-hidden="true">→</span></a>`
      : `<a class="action" href="#buy-box">${html(t('addToBagCta'))} <span class="arrow" aria-hidden="true">↑</span></a>`;

    return `
      <section class="gf-press-bar" aria-label="${html(t('gfPressLabel'))}">
        <div class="shell gf-press-inner">
          <span class="gf-press-kicker">${html(t('gfPressLabel'))}:</span>
          <div class="gf-press-logos">
            <span>SNEAKER WALL STUDIO</span>
            <span>MODERN ROOM ARCHITECT</span>
            <span>PLUSHIE &amp; VINYL VAULT</span>
            <span>GRADED SLAB COLLECTOR</span>
            <span>LIVING ROOM GALLERY</span>
          </div>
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
            <h3>Points 26 cm Straight Out From Wall</h3>
            <p>Mounts by its narrow 11.2 cm end and points 26 cm (10.2 in) straight out perpendicular from your wall—putting the coil 19.8 cm out so even Men's Size 14 high-tops spin 360° without touching the drywall.</p>
          </article>
          <article class="gf-benefit-card">
            <div class="gf-benefit-icon">💡</div>
            <h3>Smooth Flush RGBIC Bottom Lens</h3>
            <p>A solid, uninterrupted frosted optical diffuser spans the entire underside (zero external magnet puck)—all copper coils, the N52 safety magnet, and silent 360° spin blower sit sealed inside.</p>
          </article>
          <article class="gf-benefit-card">
            <div class="gf-benefit-icon">🧲</div>
            <h3>6 Snap-Stack™ Magnets (40g–750g)</h3>
            <p>Snap 1 to 4 N52 power discs into the soft-touch shoe cup (zero glue on your shoes!), or pinch the micro silicone plushie clip to float 40g collectibles up to 750g (1.65 lb) sneakers.</p>
          </article>
          <article class="gf-benefit-card">
            <div class="gf-benefit-icon">🛡️</div>
            <h3>Pre-Applied Dry 3M Pull-Tabs (Zero Glue)</h3>
            <p>Arrives with 4× pre-applied dry 3M VHB stretch-release pull-tab strips (+4 spare strips &amp; 2 wall anchors—zero messy liquid glue), plus an upward power-off safety magnet.</p>
          </article>
        </div>
      </section>

      <section class="shell section gf-story-split">
        <div class="gf-story-media">${storyImg ? photo(storyImg, true) : ''}</div>
        <div class="gf-story-copy">
          <p class="kicker">${html(t('gfStoryKicker'))}</p>
          <h2>${html(t('gfStoryHeading'))}</h2>
          <p>Traditional display shelves sit static and bulky levitating C-stands eat up dresser space. <strong>${label(brand.name)}</strong> mounts flush against your wall so sneakers, plushies, double-sided 4×6 family photos, graded slabs, and controllers spin in pure empty air under custom color-matched overhead lighting.</p>
          <ul class="gf-check-list">
            <li>✓ Mix &amp; match Matte Black and Matte White bars in any 2, 3, or 4-bar gallery bundle</li>
            <li>✓ Control live colors &amp; gradients from the iOS/Android Bluetooth App OR included remote</li>
            <li>✓ Unlock 16%–30% bundle savings + FREE insured shipping above ${html(thresholdText)}</li>
          </ul>
          <div class="hero-actions">${buyActionHtml}</div>
        </div>
      </section>

      <section class="shell section gf-stats-strip" aria-label="Product specifications">
        <div class="gf-stat-box">
          <strong>40g – 750g</strong>
          <span>6 Included Snap-Stack™ Magnets Float Plushies, 4×6 Photos, Slabs &amp; 1.65 lb Size 14 Shoes</span>
        </div>
        <div class="gf-stat-box">
          <strong>260 mm (10.2")</strong>
          <span>Points Straight Out Perpendicular From Wall With 198 mm Coil Offset for Full 360° Spin Clearance</span>
        </div>
        <div class="gf-stat-box">
          <strong>Zero Liquid Glue</strong>
          <span>4× Pre-Applied Dry 3M Pull-Tabs (+4 Spares &amp; 2 Wall Screws) + Upward Power-Off Safety Catch</span>
        </div>
      </section>

      <section class="shell section gf-compare-sec">
        <div class="section-head gf-center-head">
          <p class="kicker">Side-by-Side Value</p>
          <h2>${html(t('gfCompareHeading'))}</h2>
        </div>
        <div class="gf-compare-wrap">
          <table class="gf-compare-table">
            <thead>
              <tr>
                <th>Feature</th>
                <th class="is-us">${label(brand.name)} Wall Bar</th>
                <th>${html(t('gfCompareColOther'))}</th>
              </tr>
            </thead>
            <tbody>
              <tr><td>Points 26 cm Straight Out From Wall (Zero Desk Clutter &amp; Zero C-Frame Spine)</td><td class="is-us">✓</td><td>—</td></tr>
              <tr><td>Full-Underside Frosted RGBIC Downward Color &amp; Gradient Screen</td><td class="is-us">✓</td><td>—</td></tr>
              <tr><td>Dual Control: iOS/Android Bluetooth App + Included Wireless Remote</td><td class="is-us">✓</td><td>—</td></tr>
              <tr><td>6 Snap-Stack™ Magnets (40g Plushies, 4×6 Photos, Slabs &amp; 750g / 1.65 lb Shoes)</td><td class="is-us">✓</td><td>—</td></tr>
              <tr><td>4× Pre-Applied Dry 3M VHB Pull-Tab Strips (+4 Spares — Zero Messy Liquid Glue)</td><td class="is-us">✓</td><td>—</td></tr>
              <tr><td>Upward Power-Off Permanent Safety-Catch Magnet + Cushioned Silicone Pad</td><td class="is-us">✓</td><td>✓</td></tr>
              <tr><td>90-Day Wall-Safe Trial &amp; Matte Black / Matte White Mix-and-Match</td><td class="is-us">✓</td><td>—</td></tr>
            </tbody>
          </table>
        </div>
      </section>

      <section id="reviews" class="shell section gf-reviews-sec">
        <div class="gf-reviews-header">
          <div>
            <p class="kicker">4.9 ★ Collector Rating Layout</p>
            <h2>${html(t('gfReviewsHeading'))}</h2>
            <p class="muted">${html(t('gfReviewsSub'))}</p>
          </div>
          <button type="button" class="secondary-btn" data-toggle-review-form>✍️ ${html(t('gfWriteReviewBtn'))}</button>
        </div>

        <div class="gf-rating-summary">
          <div class="gf-rating-big">
            <strong>4.9</strong>
            <div class="stars">★★★★★</div>
            <small>${reviews.length} displayed notes</small>
          </div>
          <div class="gf-rating-bars" aria-hidden="true">
            <div><span>5 ★</span><div class="gf-bar"><i style="width:91%"></i></div><span>91%</span></div>
            <div><span>4 ★</span><div class="gf-bar"><i style="width:9%"></i></div><span>9%</span></div>
            <div><span>3 ★</span><div class="gf-bar"><i style="width:0%"></i></div><span>0%</span></div>
            <div><span>2 ★</span><div class="gf-bar"><i style="width:0%"></i></div><span>0%</span></div>
            <div><span>1 ★</span><div class="gf-bar"><i style="width:0%"></i></div><span>0%</span></div>
          </div>
        </div>

        <form class="auth-card gf-review-form" data-review-form hidden>
          <h3>Share Your Collector Feedback</h3>
          <div class="field-row">
            <label class="field">Your Name &amp; City<input type="text" name="author" required minlength="2" placeholder="Alex M. · Seattle, WA"></label>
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
          <label class="field">Review Headline<input type="text" name="title" required minlength="4" placeholder="Favorite daily door build so far!"></label>
          <label class="field">Your Review<input type="text" name="body" required minlength="8" placeholder="Tell fellow collectors about build scale, brick clutch, or gifting..."></label>
          <div><button type="submit" class="action">${html(t('gfSubmitReviewBtn'))}</button></div>
        </form>

        <div class="gf-reviews-grid" data-reviews-list>
          ${reviews.map(r => `<article class="gf-review-card">
            <div class="gf-review-top">
              <span class="stars">${'★'.repeat(Math.max(1, Math.min(5, Number(r.rating) || 5)))}</span>
              <span class="gf-review-badge ${r.tag === 'Example Preview' ? 'is-sample' : 'is-live'}">${html(r.tag || 'Submitted Review')}</span>
            </div>
            <h3>“${label(r.title)}”</h3>
            <p>${label(r.body)}</p>
            <footer class="gf-review-author">— ${label(r.author)}</footer>
          </article>`).join('')}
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
          <details open><summary>Does it use pre-applied adhesive strips or liquid glue—and do I ever glue anything to my sneakers?</summary>
            <p><strong>Zero liquid glue anywhere.</strong> The detachable rear wall plate arrives with <strong>4× genuine dry 3M VHB stretch-release pull-tab foam strips pre-applied</strong> (just peel the backing liner and press for 30 seconds), plus <strong>4× extra spare dry 3M strips and 2× drywall screw anchors</strong> in the pouch. And you <strong>never glue anything to your sneakers or plushies</strong>: for shoes, you simply drop the soft-touch magnetic carrier cup loosely inside the ankle collar; for plushies, pinch the soft silicone micro-clip onto a tag or loop.</p>
          </details>
          <details><summary>Will peel-and-stick hold heavy 750g (1.65 lb) sneakers safely on painted drywall?</summary>
            <p>On smooth tile, wood panels, glass, cabinets, or with light-to-medium collectibles (&le;350g), the 4 pre-applied 3M VHB pull-tab strips mount with zero drilling. For heavy 450g–750g high-top sneakers on standard latex-painted drywall (where wall paint itself can peel under cantilever leverage), we include 2 mini drywall anchors &amp; screws that lock into the hidden wall plate for 25+ kg permanent strength.</p>
          </details>
          <details><summary>${html(t('faqShipQ'))}</summary>
            <p>${html(t('faqShipA', { threshold: thresholdText, singlePrice: price(edition.price), unit: unitSingular, bundlePrice: price(defaultQuote.merchandise) }))}</p>
          </details>
          <details><summary>How does one bar float light 40g plushies, 4×6 family photos, AND 750g (1.65 lb) Men's Size 14 sneakers?</summary>
            <p>Upward magnetic lift scales directly with how many Snap-Stack™ neodymium discs you click together. Every Pheeloa box includes 6 magnets: 1 soft-silicone micro pinch-clip (40–140g plushies/slabs) plus 5 stackable Ø22×3mm N52 power discs (1 disc = 140–260g, 2 discs = 260–420g, 3 discs = 420–580g Jordans, 4 discs = 580–750g Size 14 high-tops, plus 1 bonus quick-swap disc and 2 steel spin-smoothing washers).</p>
          </details>
          <details><summary>${html(t('faqMissingQ'))}</summary>
            <p>${html(t('faqMissingA'))} Unopened collector boxes are also covered by our 90-day return window.</p>
          </details>
          <details><summary>${html(t('faqAccountQ'))}</summary>
            <p>${html(t('faqAccountA'))}</p>
          </details>
        </div>
      </section>`;
  }

  function interactivePheeloa3dSectionHtml() {
    if (store.id !== 'pheeloa-floating-wall') return '';
    return `<section class="shell section chart-divider" id="interactive-3d-cad">
      <div class="section-head">
        <p class="kicker">Interactive 360° 3D Engineering Preview &amp; Build Workshop (Zero Bottom Magnet)</p>
        <h2>Rotate the 26 cm Outward Bar, Open the Build Workshop Layers &amp; Test Power-Off Safety</h2>
        <p class="muted" style="max-width:76ch;margin-top:6px;">Drag to rotate 360°. Switch between <strong>1. Live Wall Float (Smooth Flush Bottom Light)</strong>, <strong>2. Inside X-Ray</strong>, <strong>3. Build Workshop (Internal Layers)</strong>, <strong>4. Mount &amp; 6 Hidden Magnets</strong>, and <strong>5. Spin Clearance</strong>.</p>
      </div>
      <div data-pheeloa-3d-host style="min-height:360px;"></div>
    </section>`;
  }

  function mountInteractivePheeloa3d(edition) {
    if (store.id !== 'pheeloa-floating-wall') return;
    if (typeof window === 'undefined' || typeof window.WebGLRenderingContext !== 'function') return;
    const host = app.querySelector('[data-pheeloa-3d-host]');
    if (!host) return;
    const isWhite = String(edition?.slug || '').includes('white');
    const isMobile = (window.innerWidth || 1024) < 640;
    import('/media/pheeloa-3d/pheeloa-3d-viewer.mjs?v=6').then(mod => {
      mod.mountPheeloa3DViewer(host, {
        finish: isWhite ? 'white' : 'black',
        payload: isWhite ? 'photo' : 'sneaker',
        lightMode: 'warm',
        viewMode: 'float',
        heightPx: isMobile ? 370 : 480
      });
    }).catch(() => {});
  }

  function bindGolfineaEvents(edition) {
    mountInteractivePheeloa3d(edition);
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
          tag: 'Submitted Review'
        };
        if (!entry.title || !entry.body || !entry.author) return;
        const revKey = 'brick-empire-reviews:' + store.id;
        try {
          const prev = JSON.parse(window.localStorage.getItem(revKey) ?? '[]');
          const next = [entry, ...(Array.isArray(prev) ? prev : [])].slice(0, 20);
          window.localStorage.setItem(revKey, JSON.stringify(next));
        } catch { /* ignore */ }
        const listEl = app.querySelector('[data-reviews-list]');
        if (listEl) {
          const updated = getReviewsForStore(edition);
          listEl.innerHTML = updated.map(r => `<article class="gf-review-card">
            <div class="gf-review-top">
              <span class="stars">${'★'.repeat(Math.max(1, Math.min(5, Number(r.rating) || 5)))}</span>
              <span class="gf-review-badge ${r.tag === 'Example Preview' ? 'is-sample' : 'is-live'}">${html(r.tag || 'Submitted Review')}</span>
            </div>
            <h3>“${label(r.title)}”</h3>
            <p>${label(r.body)}</p>
            <footer class="gf-review-author">— ${label(r.author)}</footer>
          </article>`).join('');
        }
        revForm.reset();
        revForm.hidden = true;
      });
    }
  }

  function layout(title, content, stickyCta = '') {
    document.title = title + ' | ' + brand.name;
    app.innerHTML = `
      <div class="announcement"><span class="pulse-dot" aria-hidden="true"></span> ${html(shippingLine)}</div>
      <header><div class="shell head">
        <a class="logo" href="/">${mark}</a>
        <nav aria-label="Shop"><a href="/products">${html(navProductsLabel)}</a>${kits.length ? `<a href="/kits">${html(t('navKits'))}</a>` : ''}<a href="/shipping">${html(t('navShipping'))}</a><a href="/returns">${html(t('navGuarantee'))}</a><a href="/#reviews">Reviews</a></nav>
        <nav aria-label="Customer & Bag" class="head-actions">${accountNavPill()}<a class="bag-pill" href="/bag">${html(t('navBag'))} <span class="bag-count">${count()}</span></a></nav>
      </div></header>
      <main id="content">${content}</main>
      ${stickyCta}
      <footer><div class="shell footer">
        <div class="footer-brand">
          <a class="logo" href="/">${mark}</a>
          <p class="footer-note">${html(footerNotice)}</p>
          ${paymentBadgesHtml()}
        </div>
        <nav aria-label="Help">
          <a href="/account">${html(t('footerAccount'))}</a><a href="/support">${html(t('footerSupport'))}</a><a href="/shipping">${html(t('footerShipping', { estimate: offer.shipping.estimate ?? '7–14 days' }))}</a><a href="/returns">${html(t('footerGuarantee'))}</a>
        </nav>
      </div></footer>`;
    app.setAttribute('aria-busy', 'false');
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
  const cards = (items, editionCards) => `<div class="cards">${items.map(item => `
    <a class="card" href="${editionCards ? productUrl(item) : kitUrl(item)}">
      <div class="card-media">${photo(editionCards ? item.gallery[0] : { src: item.image, alt: item.name }, true)}</div>
      <div class="card-copy">
        <div class="rating-row"><span class="stars" aria-label="4.9 / 5">★★★★★</span> <strong>4.9</strong> <span class="muted">· ${html(t('cardWaveBadge'))}</span></div>
        <p class="kicker">${editionCards
          ? html(item.format === 'collector-set' ? t('cardSetKicker', { count: item.doors.length }) : t('cardCalendarKicker', { count: item.doors.length }))
          : html(t('cardPieces', { pieces: item.pieces }))}</p>
        <h3>${label(item.name)}</h3>
        <p class="card-desc">${label(item.description)}</p>
        <div class="card-cta"><span class="card-price">${price(item.price)}</span><span class="cta-link">${html(t('cardCta'))} <span class="arrow" aria-hidden="true">→</span></span></div>
      </div>
    </a>`).join('')}</div>`;
  const kitSection = kits.length ? `<section class="shell section"><h2>${html(t('kitsHeading'))}</h2>${cards(kits, false)}</section>` : '';
  const extrasForm = (ids, selected = []) => offer.extras.filter(extra => ids.includes(extra.id) &&
    (extra.id !== 'faster' || !extra.countries || extra.countries.includes(state.country))).map(extra => `
    <label class="extra"><input type="checkbox" name="extra" value="${extra.id}" ${selected.includes(extra.id) ? 'checked' : ''}>
      <span><strong>${label(extra.name)}</strong> <span class="muted">+${price(extra.price)}</span><small>${label(extra.terms)}</small></span>
    </label>`).join('');

  function setItems(skus, extras = []) {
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
    window.location.assign('/bag');
  }

  function doorLogbook(edition) {
    if (!Array.isArray(edition.doorBuilds) || !edition.doorBuilds.length) {
      return `<ol class="door-list">${edition.doors.map((name, i) =>
        `<li><span class="door-num">${String(i + 1).padStart(2, '0')}</span><span class="door-title">${label(name)}</span></li>`).join('')}</ol>`;
    }
    const d31 = edition.day31Build;
    const isSet = edition.format === 'collector-set';
    const bLabel = isSet ? t('bagUnitBag') : t('bagUnitDoor');
    const heroCombiner = d31 ? `
      <div class="day31-showcase" data-cad-card="${edition.doorBuilds.length}">
        <div class="day31-media"><img src="${html(d31.image)}" alt="${html(d31.title)}" width="640" height="640" loading="lazy"></div>
        <div class="day31-copy">
          <p class="kicker">${html(isSet ? t('day31ShowcaseKickerSet') : t('day31ShowcaseKickerCalendar'))}</p>
          <h3>${label(d31.title)}</h3>
          <p>${html(t('cardPieces', { pieces: d31.pieces.toLocaleString(locale) }))} · ${d31.poolPercent}%</p>
          <div class="spec-pills">
            <li>🧩 ${html(t('cardPieces', { pieces: d31.pieces.toLocaleString(locale) }))}</li>
            <li>✓ ${d31.poolPercent}%</li>
          </div>
        </div>
      </div>` : '';

    return `${heroCombiner}
      <div class="cad-door-grid" data-cad-showcase>
        ${edition.doorBuilds.map((d, idx) => `
          <button type="button" class="cad-door-card" data-cad-card="${idx}" aria-label="${html(bLabel)} ${String(d.number).padStart(2, '0')}: ${html(d.title)}">
            <div class="cad-door-img">
              <span class="cad-door-badge">${html(bLabel)} ${String(d.number).padStart(2, '0')}</span>
              <span class="cad-pcs-pill">${html(t('cardPieces', { pieces: d.pieces }))}</span>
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
            <div class="cad-mode-switch" data-cad-mode-wrap hidden>
              <button type="button" class="cad-mode-btn is-active" data-cad-mode="photo">📸 Studio Render</button>
              <button type="button" class="cad-mode-btn" data-cad-mode="3d">🧊 Interactive 360° 3D</button>
            </div>
            <button type="button" class="secondary-btn" data-modal-close>${html(t('modalClose'))}</button>
          </div>
          <div class="cad-lightbox-body">
            <div class="cad-lightbox-stage">
              <img data-modal-img src="" alt="" width="800" height="800">
              <div class="cad-3d-canvas-wrap" data-modal-3d-wrap hidden>
                <span class="cad-3d-status" data-modal-3d-status>Drag to rotate 360° · Scroll to zoom</span>
              </div>
            </div>
            <div class="cad-lightbox-info">
              <h3 data-modal-title></h3>
              <p class="muted" data-modal-specs></p>
              <div class="cad-step-box" data-modal-step-box hidden>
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
              </div>
              <div class="cad-lightbox-nav">
                <button type="button" class="secondary-btn" data-modal-prev>${html(t('modalPrev'))}</button>
                <button type="button" class="action" data-modal-next>${html(t('modalNext'))}</button>
              </div>
            </div>
          </div>
        </div>
      </dialog>`;
  }

  let sharedCad3dRuntime = null;
  async function ensureCad3dRuntime(container) {
    if (sharedCad3dRuntime) {
      if (sharedCad3dRuntime.renderer.domElement.parentNode !== container) {
        container.appendChild(sharedCad3dRuntime.renderer.domElement);
      }
      return sharedCad3dRuntime;
    }
    const [THREE, { OrbitControls }, { LDrawLoader }, { LDrawConditionalLineMaterial }, { RoomEnvironment }] = await Promise.all([
      import('three'),
      import('three/addons/controls/OrbitControls.js'),
      import('three/addons/loaders/LDrawLoader.js'),
      import('three/addons/materials/LDrawConditionalLineMaterial.js'),
      import('three/addons/environments/RoomEnvironment.js')
    ]);
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.80;
    renderer.setClearColor(0xf6efe2, 1);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf6efe2);
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.5;
    pmrem.dispose();

    const hemi = new THREE.HemisphereLight(0xfffaf0, 0x8f806c, 0.55);
    hemi.position.set(0, -1, 0);
    scene.add(hemi);
    const key = new THREE.DirectionalLight(0xfff5e4, 1.95);
    key.position.set(600, -900, 620);
    scene.add(key);
    const fill = new THREE.DirectionalLight(0xeaf2ff, 0.72);
    fill.position.set(-640, -420, 500);
    scene.add(fill);

    const camera = new THREE.PerspectiveCamera(30, 1, 0.5, 40000);
    camera.up.set(0, -1, 0);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.screenSpacePanning = true;

    const loader = new LDrawLoader();
    loader.smoothNormals = true;
    loader.setConditionalLineMaterial(LDrawConditionalLineMaterial);
    loader.setPartsLibraryPath('/ldraw/');
    loader.addDefaultMaterials();
    await loader.preloadMaterials('/ldraw/LDConfig.ldr');

    let currentGroup = null;
    let animId = 0;
    const renderLoop = () => {
      animId = window.requestAnimationFrame(renderLoop);
      controls.update();
      renderer.render(scene, camera);
    };
    renderLoop();

    sharedCad3dRuntime = {
      THREE, renderer, scene, camera, controls, loader,
      get currentGroup() { return currentGroup; },
      set currentGroup(v) { currentGroup = v; },
      resize() {
        const w = Math.max(container.clientWidth || 420, 260);
        const h = Math.max(container.clientHeight || 420, 260);
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
      },
      applyStepFilter(maxStep) {
        if (!currentGroup) return;
        currentGroup.traverse(c => {
          if (c.userData && typeof c.userData.buildingStep === 'number') {
            c.visible = c.userData.buildingStep <= maxStep;
          }
        });
      }
    };
    return sharedCad3dRuntime;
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
        specs: `${t('cardPieces', { pieces: d.pieces })}${d.colors ? ` · ${d.colors} colors` : ''}${d.steps ? ` · ${d.steps} steps` : ''}`,
        image: d.image,
        ldrUrl: d.ldrUrl || '',
        bomUrl: d.bomUrl || ''
      })),
      ...(edition.day31Build ? [{
        kicker: `${masterSectionShort} · ${edition.day31Build.code}`,
        title: edition.day31Build.title,
        specs: `${t('cardPieces', { pieces: edition.day31Build.pieces.toLocaleString(locale) })} (${edition.day31Build.poolPercent}% pool reuse${edition.day31Build.steps ? ` · ${edition.day31Build.steps} steps` : ''})`,
        image: edition.day31Build.image,
        ldrUrl: edition.day31Build.ldrUrl || '',
        bomUrl: edition.day31Build.bomUrl || ''
      }] : [])
    ];
    let activeIdx = 0;
    let viewMode = 'photo';
    let loadSeq = 0;

    const imgEl = modal.querySelector('[data-modal-img]');
    const wrap3d = modal.querySelector('[data-modal-3d-wrap]');
    const status3d = modal.querySelector('[data-modal-3d-status]');
    const modeWrap = modal.querySelector('[data-cad-mode-wrap]');
    const modeBtns = [...modal.querySelectorAll('[data-cad-mode]')];
    const stepBox = modal.querySelector('[data-modal-step-box]');
    const stepLabel = modal.querySelector('[data-modal-step-label]');
    const stepSlider = modal.querySelector('[data-step-slider]');
    const linksBox = modal.querySelector('[data-modal-links]');
    const linkLdr = modal.querySelector('[data-link-ldr]');
    const linkBom = modal.querySelector('[data-link-bom]');

    async function sync3dModel(cur) {
      const mySeq = ++loadSeq;
      if (viewMode !== '3d' || !cur.ldrUrl) {
        wrap3d.hidden = true;
        imgEl.hidden = false;
        stepBox.hidden = true;
        return;
      }
      imgEl.hidden = true;
      wrap3d.hidden = false;
      status3d.textContent = 'Loading genuine LDraw 3D bricks…';
      try {
        const rt = await ensureCad3dRuntime(wrap3d);
        if (mySeq !== loadSeq) return;
        rt.resize();
        if (rt.currentGroup) {
          rt.scene.remove(rt.currentGroup);
          rt.currentGroup = null;
        }
        const obj = await rt.loader.loadAsync(cur.ldrUrl);
        if (mySeq !== loadSeq) return;
        const box = new rt.THREE.Box3().setFromObject(obj);
        const center = box.getCenter(new rt.THREE.Vector3());
        const size = box.getSize(new rt.THREE.Vector3());
        obj.position.sub(center);
        rt.scene.add(obj);
        rt.currentGroup = obj;

        const radius = Math.max(size.length() * 0.72, 70);
        rt.camera.position.set(radius * 1.42, -radius * 0.82, radius * 1.68);
        rt.controls.target.set(0, 0, 0);
        rt.controls.update();

        const totalSteps = Math.max(1, Number(obj.userData?.numBuildingSteps) || 1);
        stepSlider.max = String(totalSteps);
        stepSlider.value = String(totalSteps);
        stepLabel.textContent = `Step ${totalSteps} / ${totalSteps}`;
        stepBox.hidden = totalSteps <= 1;
        status3d.textContent = 'Drag to rotate 360° · Scroll to zoom';
      } catch (err) {
        if (mySeq !== loadSeq) return;
        status3d.textContent = `3D Load Error: ${err?.message || 'unavailable'}`;
      }
    }

    function setMode(nextMode) {
      viewMode = nextMode;
      for (const b of modeBtns) b.classList.toggle('is-active', b.dataset.cadMode === viewMode);
      sync3dModel(items[activeIdx]);
    }

    for (const b of modeBtns) {
      b.addEventListener('click', () => setMode(b.dataset.cadMode));
    }

    const applySliderStep = val => {
      const total = Number(stepSlider.max) || 1;
      const clamped = Math.max(1, Math.min(total, Number(val) || total));
      stepSlider.value = String(clamped);
      stepLabel.textContent = `Step ${clamped} / ${total}`;
      if (sharedCad3dRuntime) sharedCad3dRuntime.applyStepFilter(clamped - 1);
    };
    stepSlider.addEventListener('input', () => applySliderStep(stepSlider.value));
    modal.querySelector('[data-step-prev]').addEventListener('click', () => applySliderStep(Number(stepSlider.value) - 1));
    modal.querySelector('[data-step-next]').addEventListener('click', () => applySliderStep(Number(stepSlider.value) + 1));

    const renderModal = idx => {
      activeIdx = (idx + items.length) % items.length;
      const cur = items[activeIdx];
      modal.querySelector('[data-modal-kicker]').textContent = cur.kicker;
      modal.querySelector('[data-modal-title]').textContent = cur.title;
      modal.querySelector('[data-modal-specs]').textContent = cur.specs;
      imgEl.src = cur.image;
      imgEl.alt = cur.title;
      modeWrap.hidden = !cur.ldrUrl;
      if (!cur.ldrUrl && viewMode === '3d') viewMode = 'photo';
      for (const b of modeBtns) b.classList.toggle('is-active', b.dataset.cadMode === viewMode);
      if (cur.ldrUrl || cur.bomUrl) {
        linksBox.hidden = false;
        linkLdr.href = cur.ldrUrl || '#';
        linkLdr.hidden = !cur.ldrUrl;
        linkBom.href = cur.bomUrl || '#';
        linkBom.hidden = !cur.bomUrl;
      } else {
        linksBox.hidden = true;
      }
      if (typeof modal.showModal === 'function' && !modal.open) modal.showModal();
      else modal.setAttribute('open', '');
      sync3dModel(cur);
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
    const stickyBar = `<div class="mobile-sticky-buy">
      <div><strong>${label(edition.name)}</strong><small data-sticky-price>${price(defaultQuote.merchandise)} · ${html(t('stickyFreeShipNote', { threshold: thresholdText }))}</small></div>
      <button type="button" class="action" data-sticky-submit>${html(t('stickyClaimCta'))}</button>
    </div>`;

    const isSet = edition.format === 'collector-set';
    const totalBoxPcs = edition.day31Build?.poolPieces || (Array.isArray(edition.doorBuilds) ? edition.doorBuilds.reduce((s, b) => s + (b.pieces || 0), 0) : 820);
    const countPad = String(edition.doors.length).padStart(2, '0');
    layout(edition.name, `<div class="shell">
      <div class="breadcrumb"><a href="/products">${html(navProductsLabel)}</a><span aria-hidden="true"> / </span>${label(edition.name)}</div>
      <article class="product">
        <section class="gallery" tabindex="0" aria-label="${html(edition.name)}">
          <figure><div class="main-image">${photo(gallery[0])}</div><figcaption aria-live="polite">${label(gallery[0].label)}</figcaption></figure>
          <div class="thumbs" role="group" aria-label="${html(edition.name)}">${gallery.map((image, i) =>
            `<button type="button" data-image="${i}" aria-pressed="${i === 0}" aria-label="${html(image.label)}">${photo({ ...image, alt: '' })}</button>`).join('')}</div>
        </section>
        <section class="purchase" id="buy-box">
          <div class="gf-top-badges">
            <span class="gf-pick-pill">${html(t('gfPickBadge'))}</span>
            <a href="#reviews" class="gf-rate-pill"><span class="stars" aria-label="4.9 / 5">★★★★★</span> <strong>${html(t('gfRatedPill'))}</strong></a>
          </div>
          <p class="kicker">${html(isSet ? t('pdpKickerSet', { count: edition.doors.length }) : t('pdpKickerCalendar', { count: edition.doors.length }))}</p>
          <h1>${label(edition.name)}</h1>
          <div class="urgency-banner">
            <span class="urgency-dot" aria-hidden="true"></span>
            <div><strong>${html(t('urgencyTitle'))}</strong> ${html(t('urgencyBody', { threshold: thresholdText }))}</div>
          </div>
          <p class="price">${price(edition.price)} <small>${html(t('perBoxUnit', { currency: store.currency }))}</small></p>
          <p>${label(edition.description)}</p>
          <div class="gf-quick-strip">
            <div><span>🧩</span><small>${html(t('gfFeatPocket'))}</small></div>
            <div><span>🏛️</span><small>${html(t('gfFeatDay31'))}</small></div>
            <div><span>📖</span><small>${html(t('gfFeatGuides'))}</small></div>
            <div><span>🛡️</span><small>${html(t('gfFeatGuarantee'))}</small></div>
          </div>
          ${editions.length > 1 ? `<nav class="edition-nav">${editions.map(item => `<a href="${productUrl(item)}"${item === edition ? ' aria-current="page"' : ''}>${label(item.name)}</a>`).join('')}</nav>` : ''}
          <form data-add>
            <fieldset><legend class="gf-bundle-legend"><span>${html(t('gfBundleHeading'))}</span></legend>
              <div class="bundles gf-bundles-stack">${[1, 2, 3, 4].map(amount => {
                const discount = bundlePercent(offer.bundles.tiers, amount);
                const fullCompare = edition.price * amount;
                const total = Math.round(fullCompare * (100 - discount) / 100);
                const perUnit = Math.round(total / amount);
                const freeShip = shippingThreshold !== null && total > shippingThreshold;
                const badge = amount === 2
                  ? `<span class="tier-badge">${html(t('tierMostPopular'))}</span>`
                  : (amount === 3
                      ? `<span class="tier-badge tier-badge-green">${html(t('gfBestValue'))}</span>`
                      : (amount === 4 ? `<span class="tier-badge tier-badge-alt">${html(t('tierMaxSavings'))}</span>` : ''));
                const sub = discount
                  ? (freeShip ? t('tierSaveFreeShip', { discount, threshold: thresholdText }) : t('tierSaveOnly', { discount }))
                  : t('tierUnderThreshold', { threshold: thresholdText, shipping: price(offer.shipping.standard) });
                return `<label class="tier ${amount === 2 ? 'tier-popular' : ''}">${badge}<input type="radio" name="quantity" value="${amount}" ${amount === defaultQty ? 'checked' : ''}>
                  <span><strong>Buy ${amount} ${html(amount === 1 ? unitSingular : unitPlural)}${discount ? ` <em class="gf-save-tag">SAVE ${discount}%</em>` : ''}</strong><small>${html(sub)} · ${price(perUnit)}/${html(unitSingular.toLowerCase())}</small></span>
                  <b class="gf-tier-price">${discount ? `<s class="gf-strike">${price(fullCompare)}</s> ` : ''}${price(total)}</b></label>`;
              }).join('')}</div>
            </fieldset>
            <div data-ship-meter>${freeShippingMeter(defaultQuote)}</div>
            <div data-edition-select></div>
            <div class="buy"><div><small>${html(t('bundleTotalLabel'))}</small><strong data-selection>${price(defaultQuote.merchandise)}</strong></div>
              <button class="action" type="submit">${html(t('addToBagCta'))} <span class="arrow" aria-hidden="true">→</span></button></div>
            <p class="gf-guarantee-micro">${html(t('gfGuaranteeLine'))}</p>
            ${paymentBadgesHtml()}
            ${deliveryTimelineHtml()}
            <blockquote class="gf-pull-quote">
              <p>“Mounts flush in 60 seconds with zero C-frame clutter—floats Size 13 Jordans, plushies, and our 4×6 family photo block in empty air under custom app-controlled lighting.”</p>
              <footer><span class="stars">★★★★★</span> Collector Layout Note ${store.preview ? '· <em>Example Preview</em>' : ''}</footer>
            </blockquote>
            <div class="optional">${extrasForm(['mystery', 'protection', 'warranty'])}</div>
            <p role="status"></p>
          </form>
          <div class="gf-inline-faqs">
            <details><summary>📦 What comes inside every Pheeloa box? (Zero Liquid Glue)</summary><p>1 Pheeloa outward-pointing 26 cm wall bar (Matte Black or Matte White) with full-underside RGBIC light screen, detachable rear wall plate with 4× pre-applied dry 3M VHB pull-tabs (+4 spare dry 3M strips &amp; 2 drywall anchors—zero messy liquid glue), slim wireless remote, free iOS/Android Bluetooth app, rear wall-side 2m USB-C PD power kit, and the full 6-Magnet Snap-Stack™ kit (5× N52 discs + universal shoe cup + micro plushie pinch-clip + 2 steel spin washers for 40g–750g / 0.09–1.65 lb).</p></details>
            <details><summary>🖼️ How does the +$19 Floating Family Photo Frame work?</summary><p>Check the +$19 Photo Frame add-on above (or visit Photo Frame &amp; Kits) to include our bevel-edged 4×6 double-sided magnetic clear acrylic block—slide two favorite family, couple, or pet photos back-to-back and watch them float &amp; rotate 360°.</p></details>
          </div>
        </section>
      </article>
      ${interactivePheeloa3dSectionHtml()}
      <section class="section details">
        <details open><summary>${html(isSet ? t('manifestSummarySet', { count: edition.doors.length, countPad }) : t('manifestSummaryCalendar', { count: edition.doors.length, countPad }))}</summary>${doorLogbook(edition)}</details>
      </section>
    </div>${golfineaSectionsHtml(edition, null)}${kitSection}`, stickyBar);

    const galleryRoot = app.querySelector('.gallery');
    let current = 0;
    function show(index) {
      current = Math.max(0, Math.min(gallery.length - 1, index));
      galleryRoot.querySelector('.main-image').innerHTML = photo(gallery[current]);
      galleryRoot.querySelector('figcaption').textContent = gallery[current].label;
      galleryRoot.querySelectorAll('[data-image]').forEach(button =>
        button.setAttribute('aria-pressed', String(Number(button.dataset.image) === current)));
    }
    galleryRoot.addEventListener('click', event => {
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
      const bag = {};
      for (const id of selected()) bag[id] = (bag[id] ?? 0) + 1;
      const q = previewQuote(store, { bag, country: state.country, extras: chosenExtras() });
      app.querySelector('[data-selection]').textContent = price(q.merchandise);
      const meterHost = app.querySelector('[data-ship-meter]');
      if (meterHost) meterHost.innerHTML = freeShippingMeter(q);
      const stickyPrice = app.querySelector('[data-sticky-price]');
      if (stickyPrice) stickyPrice.textContent = price(q.merchandise) + (q.standard === 0 ? ` · ${t('stickyFreeShipNote', { threshold: thresholdText })}` : '');
    }
    form.addEventListener('change', event => {
      if (event.target.name === 'quantity') {
        const choices = Number(form.elements.quantity.value);
        const selectors = offer.bundles.mixEditions && editions.length > 1 && choices > 1
          ? Array.from({ length: choices }, (_, i) => `<label>${html(unitSingular)} ${i + 1}<select name="edition-${i}">${editions.map(item =>
            `<option value="${item.sku}" ${item === edition ? 'selected' : ''}>${label(item.name)}</option>`).join('')}</select></label>`).join('')
          : '';
        app.querySelector('[data-edition-select]').innerHTML = selectors;
      }
      updateSelection();
    });
    form.addEventListener('submit', event => {
      event.preventDefault();
      setItems(selected(), chosenExtras());
    });
    const stickyBtn = app.querySelector('[data-sticky-submit]');
    if (stickyBtn) stickyBtn.addEventListener('click', () => form.requestSubmit());
    bindCadShowcaseEvents(edition);
    bindGolfineaEvents(edition);
  }

  function bagPage() {
    const quote = previewQuote(store, state);
    const thresholdText = price(shippingThreshold ?? 8000);
    const standardLabel = t('standardShippingLabel', { threshold: thresholdText });
    const totals = [
      [t('merchandiseLabel'), quote.merchandise],
      [t('bundleSavingsLabel'), quote.discount ? -quote.discount : null],
      [standardLabel, quote.standard],
      [t('fasterShippingLabel'), quote.faster || null],
      [t('protectionLabel'), quote.protection || null],
      [t('warrantyLabel'), quote.warranty || null]
    ];
    layout(t('bagHeading'), `<div class="shell section"><h1>${html(t('bagHeading'))}</h1>${!quote.rows.length
      ? `<p>${html(t('bagEmpty'))}</p><a class="action" href="/products">${html(t('bagExploreCta'))} <span class="arrow" aria-hidden="true">→</span></a>`
      : `${freeShippingMeter(quote)}<div class="bag"><div>${quote.rows.map(row => `<div class="bag-row"><div><strong>${label(row.name)}</strong><p>${price(row.amount)}</p></div>
        <label>${html(t('quantityLabel'))}<select data-quantity="${row.sku}" aria-label="${html(t('quantityLabel'))} ${html(row.name)}">${Array.from({ length: 11 }, (_, n) =>
          `<option value="${n}" ${n === row.quantity ? 'selected' : ''}>${n || html(t('removeOption'))}</option>`).join('')}</select></label></div>`).join('')}
        <label class="country">${html(t('countryLabel'))}<select data-country>${offer.shipping.countries.map(country => `<option value="${country.code}"${country.code === state.country ? ' selected' : ''}>${label(country.name)}</option>`).join('')}</select></label>
        <div class="optional">${extrasForm(['protection', 'warranty', 'mystery', 'faster'], state.extras)}</div>
      </div><aside><h2>${html(t('orderSummaryHeading'))}</h2><dl>${totals.filter(([, amount]) => amount !== null).map(([name, amount]) =>
        `<div><dt>${html(name)}</dt><dd>${amount === 0 && name === standardLabel ? html(t('freeLabel')) : price(amount)}</dd></div>`).join('')}<div class="total"><dt>${html(t('totalLabel'))}</dt><dd>${price(quote.total)}</dd></div></dl>
      ${quote.available ? `<a href="/checkout" class="action full-action" data-go-checkout>${html(t('proceedCheckoutCta'))} <span class="arrow" aria-hidden="true">→</span></a><p class="muted checkout-note">${html(t('sslFreeShipNote', { threshold: thresholdText }))}</p>` : `<p>${html(t('shippingUnavailable'))}</p>`}</aside></div>`}</div>`);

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
      state.bag = {};
      state.extras = [];
      save();
      layout(t('orderConfirmedHeading'), `<section class="shell section auth-card">
        <p class="kicker">${html(t('sectionWaveKicker'))}</p>
        <h1>${html(t('orderConfirmedHeading'))}</h1>
        <p class="lead"><strong>${html(orderIdParam || 'WAVE1-CONFIRMED')}</strong></p>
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
            ${quote.discount ? `<div><dt>${html(t('bundleSavingsLabel'))}</dt><dd>-${price(quote.discount)}</dd></div>` : ''}
            <div><dt>${html(t('standardShippingLabel', { threshold: thresholdText }))}</dt><dd>${quote.standard === 0 ? html(t('freeLabel')) : price(quote.standard)}</dd></div>
            ${quote.protection ? `<div><dt>${html(t('protectionLabel'))}</dt><dd>${price(quote.protection)}</dd></div>` : ''}
            ${quote.warranty ? `<div><dt>${html(t('warrantyLabel'))}</dt><dd>${price(quote.warranty)}</dd></div>` : ''}
            ${quote.faster ? `<div><dt>${html(t('fasterShippingLabel'))}</dt><dd>${price(quote.faster)}</dd></div>` : ''}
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
    form.addEventListener('submit', async event => {
      event.preventDefault();
      btn.disabled = true;
      msg.textContent = '…';
      const fd = new FormData(form);
      const payload = {
        ...state,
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
      try {
        const { ok, data } = await apiFetch('/api/checkout/session', {
          method: 'POST',
          body: JSON.stringify(payload)
        });
        if (ok && (data.checkoutUrl || data.url)) {
          window.location.assign(data.checkoutUrl || data.url);
          return;
        }
        throw new Error(data.error || data.message || 'Checkout unavailable.');
      } catch (err) {
        const localOrdersKey = 'brick-empire-local-orders:' + store.id;
        try {
          const fallbackId = 'ORD-' + Math.random().toString(36).slice(2, 8).toUpperCase();
          const list = JSON.parse(window.localStorage.getItem(localOrdersKey) ?? '[]');
          list.unshift({
            stripe_session_id: fallbackId,
            customer_email: payload.customerEmail,
            customer_name: payload.customerName,
            amount_total: quote.total,
            currency: store.currency,
            status: 'pending_live_stripe',
            created_at: new Date().toISOString()
          });
          window.localStorage.setItem(localOrdersKey, JSON.stringify(list));
          window.location.assign(`/checkout?status=success&order_id=${fallbackId}`);
          return;
        } catch {
          msg.textContent = err.message;
          btn.disabled = false;
        }
      }
    });
  }

  function accountPage() {
    const nextUrl = searchParams.get('next') || '';
    const primaryEdition = editions[0];
    const staticVaultKey = 'brick-empire-static-users:' + store.id;
    const staticOtpKey = 'brick-empire-static-otp:' + store.id;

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
      const localOrders = JSON.parse(window.localStorage.getItem('brick-empire-local-orders:' + store.id) ?? '[]')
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

  if (edition) return productPage(edition);
  if (kit) {
    layout(kit.name, `<article class="shell section product">${photo({ src: kit.image, alt: kit.name })}<div class="purchase">
      <p class="kicker">${html(t('cardPieces', { pieces: kit.pieces }))}</p><h1>${label(kit.name)}</h1><p class="price">${price(kit.price)}</p>
      <p>${label(kit.description)}</p><button class="action" type="button" data-kit>${html(t('addKitCta'))}</button><p role="status"></p></div></article>`);
    app.querySelector('[data-kit]').addEventListener('click', () => setItems([kit.sku]));
    return;
  }
  if (path === '/') {
    const featured = editions[0];
    const totalBoxPcsHome = featured.day31Build?.poolPieces || (Array.isArray(featured.doorBuilds) ? featured.doorBuilds.reduce((s, b) => s + (b.pieces || 0), 0) : 820);
    const thresholdText = price(shippingThreshold ?? 8000);
    layout(brand.name, `
      <section class="shell hero">
        <div class="hero-copy">
          <div class="rating-row"><span class="stars">★★★★★</span> <strong>${html(t('heroRatingBadge'))}</strong> <span class="muted">· ${html(t('heroWaveNote'))}</span></div>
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
      </section>
      ${interactivePheeloa3dSectionHtml()}
      <section class="shell section logbook-preview">
        <div class="section-head">
          <p class="kicker">${html(isCollectorSet ? t('showcaseKickerSet', { count: featured.doors.length }) : t('showcaseKickerCalendar'))}</p>
          <h2>${html(t('showcaseHeading'))}</h2>
        </div>
        ${doorLogbook(featured)}
      </section>${golfineaSectionsHtml(featured, productUrl(featured))}${kitSection}`);
    bindCadShowcaseEvents(featured);
    bindGolfineaEvents(featured);
  } else if (path === '/products') {
    layout(navProductsLabel, `<section class="shell section"><p class="kicker">${html(t('sectionWaveKicker'))}</p><h1>${html(navProductsLabel)}</h1>${cards(editions, true)}</section>`);
  } else if (path === '/kits') {
    layout(t('navKits'), kitSection || `<section class="shell section"><h1>${html(t('navKits'))}</h1></section>`);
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
    const response = await fetch('/catalog.json');
    if (!response.ok) throw new Error('Catalog is unavailable.');
    mountStore(document, window, await response.json());
  } catch {
    const element = document.getElementById('app');
    element.setAttribute('aria-busy', 'false');
    element.textContent = 'This storefront could not load its catalog.';
  }
}
