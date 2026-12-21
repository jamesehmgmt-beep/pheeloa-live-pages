/**
 * Pheeloa Multi-SKU Dedicated Niche Landing Page Runtime + Server-Side Pixel Relay
 * Preserves 100% of live Stripe checkout links from /catalog.json and wires
 * Meta CAPI, TikTok Events API, and GA4 Measurement Protocol hooks via /tracking-config.json.
 */

const NICHE_PAGES = {
  sneakers: {
    slug: "sneakers",
    nicheLabel: "Sneakers",
    kicker: "260 mm Sneaker Bar · Hidden Inside-Heel Magnet Cup",
    headline: "Float Your Grails Straight Out From The Wall — Zero Outside Clips",
    lead: "Precision 260 × 112 × 55 mm outward aluminum wall bar with flush warm-3000K and RGBIC lighting. Hides the brushed-silver Recessed Inner Magnet Cup inside the sneaker heel so high-tops and low-tops up to US Size 14 hang 90° plumb vertically across 22 mm of empty air.",
    primaryStripeKey: "1_black",
    altStripeKey: "1_white",
    bundleStripeKey: "3_bundle",
    barSpec: "260 × 112 × 55 mm Sharp 90° Outward Bar (Matte Black / White)",
    mountSpec: "Hidden Ø30×16 mm Brushed-Silver Recessed Inner Cup + 6× N52 Discs",
    payloadSpec: "45 g – 779 g (1–4 nested discs · up to US Size 14)",
    airGapSpec: "22 mm pure empty room air · 360° continuous spin",
    primaryPrice: "$89.00",
    comparePrice: "$129.00",
    primaryCtaLabel: "Buy Matte Black Sneaker Bar — $89",
    altCtaLabel: "Buy Matte White Sneaker Bar — $89",
    bundleCtaLabel: "3-Bar Sneaker Trio Wall (25% Off + Free Shipping)",
    kitHref: "/products/pheeloa-wall-bar-matte-black/",
    photos: [
      { src: "/media/pheeloa/master-sku-photos/sku01_sneaker_bar/01_front_3quarter_floating.jpg", alt: "Matte Black 260mm Pheeloa Sneaker Bar floating high-top sneaker 3/4 view" },
      { src: "/media/pheeloa/master-sku-photos/sku01_sneaker_bar/02_side_cantilever_profile.jpg", alt: "Side cantilever profile showing flush wall mount and 22mm empty air gap" },
      { src: "/media/pheeloa/master-sku-photos/sku01_sneaker_bar/03_bottom_led_diffuser_closeup.jpg", alt: "Flush bottom warm-3000K diffuser lens close-up" },
      { src: "/media/pheeloa/master-sku-photos/sku01_sneaker_bar/04_hidden_heel_cup_cutaway_setup.jpg", alt: "Complete hardware flat-lay with bar, cleat, 3M strips, magnets, remote, and cable" }
    ],
    bullets: [
      "Flush narrow-end wall cleat mounts in 60 seconds with zero visible bracket or flange.",
      "Zero acrylic clamps or strings outside your shoe — the magnet cup stays hidden inside the heel.",
      "Includes 13-key RGBIC + warm 3000K remote, 2-hole aluminum cleat, 3M strips, and 400 N drywall anchors."
    ]
  },
  watches: {
    slug: "watches",
    nicheLabel: "Watches",
    kicker: "Compact Watch Bar · Open-Air Top-Strap Cushion (<5 Gauss)",
    headline: "Display Mechanical Watches Floating In Open Air — Zero Glass Box",
    lead: "Built specifically for luxury and everyday watch collectors. Our charcoal Alcantara microsuede open-air watch pillow uses a flush centered top N52 magnet cup and an internal 1.2 mm Permalloy-80 directional shield keeping dial-zone flux below 5 Gauss.",
    primaryStripeKey: "1_black",
    altStripeKey: "kit_watch_cuff",
    bundleStripeKey: "4_bundle",
    barSpec: "Compact Outward Watch Bar + Flush 3000K / RGBIC Downward Lens",
    mountSpec: "Open-Air Charcoal Alcantara Top-Strap Cushion + 1.2 mm Permalloy-80 Shield",
    payloadSpec: "<5 Gauss at dial · Fits steel bracelets, leather & rubber straps",
    airGapSpec: "22 mm pure empty room air · Upright dial-forward 360° spin",
    primaryPrice: "$89.00",
    comparePrice: "$129.00",
    primaryCtaLabel: "Buy Watch Wall Bar — $89",
    altCtaLabel: "Add Open-Air Watch Pillow Harness — $16",
    bundleCtaLabel: "4-Bar Watch Collector Wall (30% Off + Free Shipping)",
    kitHref: "/kits/velvet-watch-and-bracelet-floating-cushion-cuff/",
    photos: [
      { src: "/media/pheeloa/master-sku-photos/sku02_watch_kit/01_front_3quarter_watch_floating.jpg", alt: "Open-air luxury watch floating beneath Matte Black Pheeloa wall bar 3/4 view" },
      { src: "/media/pheeloa/master-sku-photos/sku02_watch_kit/02_straight_front_dial_hero.jpg", alt: "Straight-front dial hero view of floating watch on Alcantara pillow" },
      { src: "/media/pheeloa/master-sku-photos/sku02_watch_kit/03_side_cantilever_profile.jpg", alt: "Side cantilever profile showing flush wall mount and 22mm empty air gap" },
      { src: "/media/pheeloa/master-sku-photos/sku02_watch_kit/04_watch_strap_kit_flatlay.jpg", alt: "Complete watch kit flat-lay with compact bar, cleat, Alcantara pillows, remote, and cable" }
    ],
    bullets: [
      "100% open-air presentation — zero glare, zero bulky glass cubes or noisy $300 winder boxes.",
      "Internal 1.2 mm Permalloy-80 shield protects automatic mechanical watch movements (<5 Gauss at dial).",
      "Scale effortlessly to a 3-watch or 4-watch study wall with bundle savings up to 30%."
    ]
  },
  gaming: {
    slug: "gaming",
    nicheLabel: "Gaming",
    kicker: "Compact 180 mm Bar · Rear Controller Clip & Balanced Hangar",
    headline: "Upgrade Your Gaming Setup With A Floating RGBIC Controller Wall",
    lead: "Turn custom DualSense, Xbox Elite, Switch Pro controllers, and retro handhelds into floating RGBIC desk centerpieces. Center-of-gravity magnetic balancing keeps ergonomic gear dead-level 22 mm beneath the bar.",
    primaryStripeKey: "1_black",
    altStripeKey: "2_black",
    bundleStripeKey: "3_bundle",
    barSpec: "Compact 180 mm Outward RGBIC Bar (App + 13-Key Remote)",
    mountSpec: "Rear Controller Clip / Soft Silicone-Lined Balanced Hangar",
    payloadSpec: "250 g – 450 g gaming controllers & retro handhelds",
    airGapSpec: "22 mm pure empty room air · RGBIC desk sync",
    primaryPrice: "$89.00",
    comparePrice: "$129.00",
    primaryCtaLabel: "Buy Gaming Wall Bar — $89",
    altCtaLabel: "2-Bar Gaming Duo (16% Off + Free Shipping)",
    bundleCtaLabel: "3-Bar Gaming Shrine Trio (25% Off + Free Shipping)",
    kitHref: "/kits/ps5-xbox-controller-and-headset-floating-hangar/",
    photos: [
      { src: "/media/pheeloa/kit_15b_controller_floating_1x1.jpg", alt: "Wireless controller floating under cyan RGBIC Pheeloa bar" },
      { src: "/media/pheeloa/kit_15_controller_cradle_1x1.jpg", alt: "Balanced silicone-lined controller floating hangar" },
      { src: "/media/pheeloa/01_Hero_Primary_1x1.jpg", alt: "Matte Black flush wall bar geometry" },
      { src: "/media/pheeloa/06_Whats_Included_Flatlay_1x1.jpg", alt: "Complete hardware kit with 13-key RGB remote" }
    ],
    bullets: [
      "Lift your controller off to play and lock it back into mid-air levitation in 1 second.",
      "Flush RGBIC diffuser matches electric blue, violet, or warm gaming desk lighting.",
      "Soft matte-charcoal silicone contact points protect custom shells and thumbsticks."
    ]
  },
  cards: {
    slug: "cards",
    nicheLabel: "Graded Cards",
    kicker: "Compact 180 mm Bar · UV Magnetic PSA / BGS Slab Vault",
    headline: "Stop Hiding Grail Slabs In Cases — Float Them 360° Under UV-Clear Protection",
    lead: "Engineered for thick PSA, BGS, and CGC graded slabs as well as raw 2.5 × 3.5 in trading cards. One centered flush top N52 magnet suspends your highest-grade Pokémon or sports slabs across 22 mm of empty air so both front holo and back grade labels shine.",
    primaryStripeKey: "1_black",
    altStripeKey: "kit_slab_case",
    bundleStripeKey: "3_bundle",
    barSpec: "Compact 180 mm Outward RGBIC + 3000K Wall Bar",
    mountSpec: "88 × 142 × 14 mm UV-Blocking Cast PMMA PSA/BGS Snap Vault",
    payloadSpec: "168 g empty (~225 g loaded · balanced 2-disc tier)",
    airGapSpec: "22 mm pure empty room air · Double-sided 360° viewing",
    primaryPrice: "$89.00",
    comparePrice: "$129.00",
    primaryCtaLabel: "Buy Collector Wall Bar — $89",
    altCtaLabel: "Add UV Trading Card Floating Frame — $22",
    bundleCtaLabel: "3-Slab Holy Trinity Trio (25% Off + Free Shipping)",
    kitHref: "/kits/psa-bgs-graded-card-slab-floating-vault/",
    photos: [
      { src: "/media/pheeloa/kit_13b_psa_slab_floating_1x1.jpg", alt: "Graded card slab floating beneath Matte Black Pheeloa wall bar" },
      { src: "/media/pheeloa/kit_13_psa_slab_vault_1x1.jpg", alt: "UV-clear bevel-edged PSA/BGS graded slab floating vault" },
      { src: "/media/pheeloa/kit_06b_card_floating_rgbic_1x1.jpg", alt: "Collector trading card glowing under RGBIC night light" },
      { src: "/media/pheeloa/kit_06_graded_card_slab_1x1.jpg", alt: "UV-clear trading card frame with flush top magnet" }
    ],
    bullets: [
      "UV-blocking diamond-beveled cast PMMA shields holo foil and ink from yellowing.",
      "Zero corner pins — one flush top-edge magnet keeps the slab spinning dead-level.",
      "Showcase both the front artwork and reverse certification number continuously."
    ]
  },
  cologne: {
    slug: "cologne",
    nicheLabel: "Cologne",
    kicker: "Compact 180 mm Bar · Top-Cap & Open-Front Bottle Cradle",
    headline: "Turn Your Signature Fragrance Into A Floating Backlit Centerpiece",
    lead: "Downward warm-3000K or custom RGBIC lighting shines straight through translucent luxury cologne and perfume glass while your 50–100 ml bottle rotates silently 22 mm below the wall bar.",
    primaryStripeKey: "1_black",
    altStripeKey: "2_black",
    bundleStripeKey: "3_bundle",
    barSpec: "Compact 180 mm Outward 3000K / RGBIC Wall Bar",
    mountSpec: "86 × 86 × 132 mm Open-Front Clear & Alcantara Cradle + Top N52 Cup",
    payloadSpec: "Supports 50–100 ml glass bottles up to 450 g (4× N52 discs)",
    airGapSpec: "22 mm pure empty room air · 1-second lift & spray access",
    primaryPrice: "$89.00",
    comparePrice: "$129.00",
    primaryCtaLabel: "Buy Cologne Wall Bar — $89",
    altCtaLabel: "2-Bar Signature Duo (16% Off + Free Shipping)",
    bundleCtaLabel: "3-Bar Fragrance Rotation Wall (25% Off + Free Shipping)",
    kitHref: "/kits/luxury-cologne-and-perfume-bottle-floating-cradle/",
    photos: [
      { src: "/media/pheeloa/kit_14b_cologne_floating_1x1.jpg", alt: "Luxury cologne bottle floating 22mm beneath Matte Black Pheeloa wall bar" },
      { src: "/media/pheeloa/kit_14_cologne_cradle_1x1.jpg", alt: "Open-front clear acrylic and charcoal Alcantara cologne floating cradle" },
      { src: "/media/pheeloa/01_Hero_Primary_1x1.jpg", alt: "Matte Black wall bar profile" },
      { src: "/media/pheeloa/06_Whats_Included_Flatlay_1x1.jpg", alt: "Included mounting hardware and 13-key remote" }
    ],
    bullets: [
      "Open-front cradle lets you lift, spray, and re-float your bottle in 1 second with zero glue on the cap.",
      "Recessed non-slip charcoal Alcantara base ring fits both cylindrical and square glass bottles.",
      "Downward LED beam illuminates blue, amber, and clear fragrance glass in dim bedrooms."
    ]
  },
  gifts: {
    slug: "gifts",
    nicheLabel: "Sentimental Gifts",
    kicker: "Compact 180 mm Bar · Double-Sided Photo Block & Baby Shoe Cup",
    headline: "The Unforgettable Sentimental Gift That Floats & Glows Every Night",
    lead: "Pair the Matte White or Matte Black Pheeloa wall bar with our bevel-edged 4×6 or 5×7 double-sided crystal acrylic photo block — or float a baby's first sneakers using the hidden inside-heel magnet cup.",
    primaryStripeKey: "1_white",
    altStripeKey: "kit_photo_4x6",
    bundleStripeKey: "2_mix",
    barSpec: "Compact 180 mm Outward Warm-3000K Wall Bar (White / Black)",
    mountSpec: "Double-Sided 4×6 (222 g) / 5×7 (298 g) Photo Block + Mini-Shoe Cup",
    payloadSpec: "Balanced 2-disc tier · Zero corner pins · Warm 3000K glow",
    airGapSpec: "22 mm pure empty room air · Double-sided 360° rotation",
    primaryPrice: "$89.00",
    comparePrice: "$129.00",
    primaryCtaLabel: "Buy Matte White Gift Bar — $89",
    altCtaLabel: "Add 4×6 Double-Sided Photo Block — $19",
    bundleCtaLabel: "2-Bar Mix & Match Gift Bundle (16% Off + Free Shipping)",
    kitHref: "/kits/floating-family-4x6-acrylic-photo-frame/",
    photos: [
      { src: "/media/pheeloa/kit_05b_5x7_floating_inroom_1x1.jpg", alt: "5x7 double-sided floating photo block under Pheeloa wall bar" },
      { src: "/media/pheeloa/kit_01_photo_frame_1x1.jpg", alt: "4x6 bevel-edged crystal acrylic floating photo block" },
      { src: "/media/pheeloa/kit_05_photo_5x7_frame_1x1.jpg", alt: "Panoramic 5x7 crystal acrylic photo block" },
      { src: "/media/pheeloa/02_Hero_AltColor_1x1.jpg", alt: "Matte White outward wall bar finish" }
    ],
    bullets: [
      "Displays two back-to-back wedding, family, anniversary, or pet portraits rotating gently in mid-air.",
      "Warm 3000K downward glow doubles as a serene nursery or bedside nightlight.",
      "90-Day Wall-Safe Trial and insured tracked delivery ready for gifting."
    ]
  },
  faith: {
    slug: "faith",
    nicheLabel: "Faith Nightlights",
    kicker: "Compact 180 mm Bar · 3D Laser-Etched Optical Crystal Prism",
    headline: "Warm 3000K Floating 3D Crystal Faith Nightlight",
    lead: "Solid bevel-edged K9 optical crystal blocks featuring subsurface 3D laser-etched Christian Good Shepherd, Islamic Crescent & Mosque, and Judaica Star of David & Menorah editions — suspended across 22 mm of empty air in a peaceful golden glow.",
    primaryStripeKey: "1_black",
    altStripeKey: "kit_faith_prism",
    bundleStripeKey: "2_mix",
    barSpec: "Compact 180 mm Outward Warm-3000K Wall Bar",
    mountSpec: "80 × 50 × 115 mm Optical K9 Crystal Prism + Centered Flush Top N52 Magnet",
    payloadSpec: "240 g precision-balanced crystal · Zero corner pins",
    airGapSpec: "22 mm pure empty room air · Warm 3000K refraction",
    primaryPrice: "$89.00",
    comparePrice: "$129.00",
    primaryCtaLabel: "Buy Wall Bar — $89",
    altCtaLabel: "Add 3D Crystal Faith Nightlight Block — $24",
    bundleCtaLabel: "2-Bar Family Home Bundle (16% Off + Free Shipping)",
    kitHref: "/kits/crystal-3d-etched-devotional-floating-nightlight-block/",
    photos: [
      { src: "/media/pheeloa/kit_11b_faith_prism_floating_1x1.jpg", alt: "3D laser-etched crystal faith block floating under warm 3000K glow" },
      { src: "/media/pheeloa/kit_11_faith_prism_1x1.jpg", alt: "Christian Good Shepherd 3D crystal prism" },
      { src: "/media/pheeloa/kit_17_faith_islam_prism_1x1.jpg", alt: "Islamic Crescent and Mosque 3D crystal prism" },
      { src: "/media/pheeloa/kit_18_faith_judaica_prism_1x1.jpg", alt: "Judaica Star of David and Menorah 3D crystal prism" }
    ],
    bullets: [
      "Available in Christian, Islamic, and Judaica subsurface 3D laser-etched crystal editions.",
      "Warm 3000K downward beam illuminates internal crystal facets in a calm evening sanctuary glow.",
      "Zero external clips or batteries inside the crystal — floats silently 24/7."
    ]
  },
  crystals: {
    slug: "crystals",
    nicheLabel: "Raw Crystals",
    kicker: "Compact 180 mm Bar · Top Crown Magnet Disc & Collector Vitrine",
    headline: "Suspend Raw Crystals & Collectibles In Pure Mid-Air Spotlight",
    lead: "Elevate amethyst clusters, clear quartz points, citrine specimens, and rare keepsakes beneath a flush warm-3000K or ambient RGBIC wall bar using either a minimalist top crown magnet disc or our dust-free clear collector vitrine cube.",
    primaryStripeKey: "1_white",
    altStripeKey: "kit_cube_vitrine",
    bundleStripeKey: "3_bundle",
    barSpec: "Compact 180 mm Outward Warm-3000K / RGBIC Bar (White / Black)",
    mountSpec: "Top Crown N52 Magnet Disc or 108 × 108 × 118 mm Clear Collector Cube",
    payloadSpec: "45 g – 450 g raw mineral clusters & dust-free vitrine items",
    airGapSpec: "22 mm pure empty room air · Sunlit-to-twilight spotlight",
    primaryPrice: "$89.00",
    comparePrice: "$129.00",
    primaryCtaLabel: "Buy Matte White Wall Bar — $89",
    altCtaLabel: "Add Clear Collector Vitrine Cube — $22",
    bundleCtaLabel: "3-Bar Sanctuary Wall Trio (25% Off + Free Shipping)",
    kitHref: "/kits/crystal-clear-magnetic-collector-display-vitrine-cube/",
    photos: [
      { src: "/media/pheeloa/kit_12b_display_cube_floating_1x1.jpg", alt: "Collector vitrine cube floating 22mm below outward Pheeloa wall bar" },
      { src: "/media/pheeloa/kit_12_display_cube_1x1.jpg", alt: "Crystal-clear magnetic collector display cube with flush top magnet" },
      { src: "/media/pheeloa/02_Hero_AltColor_1x1.jpg", alt: "Matte White wall bar aesthetic finish" },
      { src: "/media/pheeloa/08_Bundle_Duo_1x1.jpg", alt: "Mix and match duo wall arrangement" }
    ],
    bullets: [
      "Showcases raw crystal geometry from every angle with zero shelf shadows or plastic stands.",
      "Flush 3000K warm white and full RGBIC spectrum let you tune sanctuary lighting via remote or app.",
      "Dust-free clear acrylic collector cube option protects fragile specimens without glue."
    ]
  }
};

function getCookie(name) {
  const m = document.cookie.match(new RegExp("(?:^|; )" + name + "=([^;]*)"));
  return m ? decodeURIComponent(m[1]) : "";
}

function makeEventId(prefix) {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

async function initServerSideTracking(nicheSlug, trackingCfg) {
  const sp = new URLSearchParams(location.search);
  const attribution = {};
  for (const k of (trackingCfg?.deduplication?.captureUrlParams || [])) {
    if (sp.get(k)) attribution[k] = sp.get(k);
  }
  const cookies = {
    fbp: getCookie("_fbp"),
    fbc: getCookie("_fbc"),
    ttp: getCookie("_ttp")
  };

  // Client pixel bootstrap when IDs are supplied
  const metaId = trackingCfg?.meta?.pixelId || "";
  const ttId = trackingCfg?.tiktok?.pixelId || "";
  const ga4Id = trackingCfg?.ga4?.measurementId || "";

  if (metaId && !window.fbq) {
    const s = document.createElement("script");
    s.async = true;
    s.src = "https://connect.facebook.net/en_US/fbevents.js";
    window.fbq = function () { (window.fbq.q = window.fbq.q || []).push(arguments); };
    window.fbq.loaded = true;
    window.fbq.version = "2.0";
    window.fbq("init", metaId);
    document.head.appendChild(s);
  }
  if (ga4Id && !window.gtag) {
    const s = document.createElement("script");
    s.async = true;
    s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(ga4Id)}`;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag("js", new Date());
    window.gtag("config", ga4Id);
    document.head.appendChild(s);
  }
  if (ttId && !window.ttq) {
    const s = document.createElement("script");
    s.async = true;
    s.textContent = `!function(w,d,t){w.TiktokAnalyticsObject=t;var ttq=w[t]=w[t]||[];ttq.methods=["page","track","identify"],ttq.setAndDefer=function(t,e){t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}};for(var i=0;i<ttq.methods.length;i++)ttq.setAndDefer(ttq,ttq.methods[i]);ttq.load=function(e){var a=d.createElement("script");a.async=!0,a.src="https://analytics.tiktok.com/i18n/pixel/events.js?sdkid="+e+"&lib="+t;d.head.appendChild(a)};ttq.load(${JSON.stringify(ttId)});ttq.page()}(window,document,'ttq');`;
    document.head.appendChild(s);
  }

  return function trackEvent(eventName, payload = {}) {
    const eventId = makeEventId(eventName.toLowerCase());
    const envelope = {
      event_name: eventName,
      event_id: eventId,
      event_time: Math.floor(Date.now() / 1000),
      event_source_url: location.href,
      niche: nicheSlug,
      attribution,
      cookies,
      custom_data: { currency: "USD", ...payload }
    };
    try {
      if (typeof window.fbq === "function") {
        window.fbq("track", eventName, envelope.custom_data, { eventID: eventId });
      }
      if (window.ttq && typeof window.ttq.track === "function") {
        window.ttq.track(eventName, envelope.custom_data);
      }
      if (typeof window.gtag === "function") {
        window.gtag("event", eventName, { ...envelope.custom_data, event_id: eventId, ...attribution });
      }
      // Server-side CAPI / TikTok Events API / GA4 relay when endpoints are configured
      for (const ep of [
        trackingCfg?.meta?.capiEndpoint,
        trackingCfg?.tiktok?.eventsApiEndpoint,
        trackingCfg?.ga4?.serverEndpoint
      ]) {
        if (ep) {
          fetch(ep, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            keepalive: true,
            body: JSON.stringify(envelope)
          }).catch(() => {});
        }
      }
      window.__pheeloaEventLog = window.__pheeloaEventLog || [];
      window.__pheeloaEventLog.push(envelope);
    } catch {}
  };
}

export async function mountNicheLanding(slug) {
  const cfg = NICHE_PAGES[slug] || NICHE_PAGES.sneakers;
  const root = document.getElementById("nicheApp");
  if (!root) return;

  const [catalog, trackingCfg] = await Promise.all([
    fetch("/catalog.json?v=140").then((r) => (r.ok ? r.json() : null)).catch(() => null),
    fetch("/tracking-config.json?v=1").then((r) => (r.ok ? r.json() : null)).catch(() => null)
  ]);

  const liveLinks = catalog?.stripeCheckout?.live || {};
  const primaryHref = liveLinks[cfg.primaryStripeKey] || cfg.kitHref;
  const altHref = liveLinks[cfg.altStripeKey] || cfg.kitHref;
  const bundleHref = liveLinks[cfg.bundleStripeKey] || "/products/";
  const track = await initServerSideTracking(cfg.slug, trackingCfg);

  const navItems = Object.values(NICHE_PAGES).map((n) =>
    `<a class="nl-link ${n.slug === cfg.slug ? "active" : ""}" href="/${n.slug}/">${n.nicheLabel}</a>`
  ).join("");

  root.innerHTML = `
    <header class="nl-nav">
      <div class="nl-nav-inner">
        <a class="nl-wordmark" href="/">PHEELOA</a>
        <nav class="nl-links" aria-label="Niche Collections">
          ${navItems}
          <a class="nl-link" href="/kits/">All Add-Ons</a>
          <a class="nl-link" href="/bag/">Cart</a>
        </nav>
      </div>
    </header>

    <main class="nl-shell">
      <article class="nl-hero">
        <section>
          <div class="nl-gallery-main">
            <img id="nlMainPhoto" src="${cfg.photos[0].src}" alt="${cfg.photos[0].alt}" />
          </div>
          <div class="nl-thumbs">
            ${cfg.photos.map((p, idx) => `
              <button class="nl-thumb-btn ${idx === 0 ? "active" : ""}" type="button" data-photo-idx="${idx}" aria-label="View photo ${idx + 1}">
                <img src="${p.src}" alt="" loading="lazy" />
              </button>
            `).join("")}
          </div>
        </section>

        <section>
          <span class="nl-kicker">${cfg.kicker}</span>
          <h1 class="nl-h1">${cfg.headline}</h1>
          <p class="nl-lead">${cfg.lead}</p>

          <div class="nl-price-row">
            <span class="nl-price">${cfg.primaryPrice}</span>
            <span class="nl-compare">${cfg.comparePrice}</span>
            <span class="nl-save">SAVE 31% + BUNDLES UP TO 30% OFF</span>
          </div>

          <div class="nl-specs-box">
            <div class="nl-spec-row"><span>Wall Bar Spec</span><strong>${cfg.barSpec}</strong></div>
            <div class="nl-spec-row"><span>Locked Mount</span><strong>${cfg.mountSpec}</strong></div>
            <div class="nl-spec-row"><span>Payload / Fit</span><strong>${cfg.payloadSpec}</strong></div>
            <div class="nl-spec-row"><span>Levitation Gap</span><strong>${cfg.airGapSpec}</strong></div>
          </div>

          <div class="nl-cta-stack">
            <a class="nl-btn nl-btn-primary" href="${primaryHref}" data-track-cta="primary">${cfg.primaryCtaLabel}</a>
            <a class="nl-btn" href="${altHref}" data-track-cta="alt">${cfg.altCtaLabel}</a>
            <a class="nl-btn" href="${bundleHref}" data-track-cta="bundle">${cfg.bundleCtaLabel}</a>
            <a class="nl-btn" href="${cfg.kitHref}">View Full Hardware Details &amp; Add-On Options</a>
          </div>

          <p style="margin:0;font-size:12.5px;color:#425466;">
            90-Day Wall-Safe Trial · Free Insured Shipping Above $95 · Secure Stripe Checkout
          </p>
        </section>
      </article>

      <section class="nl-card">
        <h2>Engineered For ${cfg.nicheLabel} Collectors</h2>
        <ul class="nl-bullets">
          ${cfg.bullets.map((b) => `<li>${b}</li>`).join("")}
        </ul>
      </section>

      <section class="nl-card">
        <h2>Explore All Dedicated Pheeloa Niche Setups</h2>
        <div class="nl-bundle-grid">
          ${Object.values(NICHE_PAGES).filter((n) => n.slug !== cfg.slug).map((n) => `
            <a class="nl-btn" href="/${n.slug}/" style="justify-content:space-between;text-align:left;">
              <span>${n.nicheLabel}</span>
              <span style="color:#635BFF;">View &rarr;</span>
            </a>
          `).join("")}
        </div>
      </section>
    </main>

    <footer class="nl-footer">
      Pheeloa™ Outward Magnetic Floating Wall Display · <a href="/" style="color:#0A2540;">Main Store</a> · <a href="/shipping/" style="color:#0A2540;">Shipping</a> · <a href="/returns/" style="color:#0A2540;">90-Day Guarantee</a> · <a href="/support/" style="color:#0A2540;">Support</a>
    </footer>
  `;

  root.querySelectorAll("[data-photo-idx]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const i = Number(btn.getAttribute("data-photo-idx"));
      const mainImg = document.getElementById("nlMainPhoto");
      if (mainImg && cfg.photos[i]) {
        mainImg.src = cfg.photos[i].src;
        mainImg.alt = cfg.photos[i].alt;
      }
      root.querySelectorAll("[data-photo-idx]").forEach((b) => b.classList.toggle("active", b === btn));
    });
  });

  root.querySelectorAll("[data-track-cta]").forEach((link) => {
    link.addEventListener("click", () => {
      track("InitiateCheckout", {
        content_name: `${cfg.nicheLabel} — ${link.getAttribute("data-track-cta")}`,
        value: 89.0
      });
    });
  });

  track("PageView", { content_category: cfg.nicheLabel });
  track("ViewContent", { content_name: cfg.headline, content_category: cfg.nicheLabel, value: 89.0 });
}
