(() => {
  const STORE = 'pheeloa-lock-key';
  const $ = (id) => document.getElementById(id);
  const b64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  const remembered = () => { try { return localStorage.getItem(STORE); } catch { return null; } };
  const remember = (v) => { try { v ? localStorage.setItem(STORE, v) : localStorage.removeItem(STORE); } catch { /* private mode */ } };

  let sitePromise;
  const loadSite = () => (sitePromise ||= fetch('/site.enc.json', { cache: 'no-cache' }).then((r) => {
    if (!r.ok) throw new Error('load');
    return r.json();
  }).catch((e) => { sitePromise = undefined; throw e; }));

  async function deriveKey(password, site) {
    const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: b64(site.salt), iterations: site.iterations }, base, 256);
    return btoa(String.fromCharCode(...new Uint8Array(bits)));
  }

  // Returns the site's files, or null when the key is wrong.
  async function decrypt(keyB64, site) {
    try {
      const key = await crypto.subtle.importKey('raw', b64(keyB64), 'AES-GCM', false, ['decrypt']);
      const gz = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64(site.iv) }, key, b64(site.data));
      return await new Response(new Blob([gz]).stream().pipeThrough(new DecompressionStream('gzip'))).json();
    } catch { return null; }
  }

  function openPage(files) {
    const blob = (text, type) => URL.createObjectURL(new Blob([text], { type }));
    const js = 'text/javascript';
    const storeUrl = blob(files['store.mjs'], js);
    const appUrl = blob(files['app.mjs'].replaceAll("'./store.mjs'", `'${storeUrl}'`), js);
    const nicheUrl = blob(files['niche-landing.mjs'], js);

    const realFetch = window.fetch.bind(window);
    window.fetch = (input, init) => {
      const url = new URL(typeof input === 'string' ? input : input.url || String(input), location.href);
      if (url.origin === location.origin && url.pathname === '/catalog.json') {
        return Promise.resolve(new Response(files['catalog.json'], { headers: { 'content-type': 'application/json' } }));
      }
      return realFetch(input, init);
    };

    let path = decodeURIComponent(location.pathname).slice(1);
    const page = [path, `${path}/index.html`, `${path}index.html`].find((p) => p.endsWith('.html') && files[p]) || '404.html';
    const style = (name) => () => `<style>${files[name]}</style>`;
    const html = files[page]
      .replace(/<link rel="stylesheet" href="\/store\.css[^>]*>/, style('store.css'))
      .replace(/<link rel="stylesheet" href="\/niche-landing\.css[^>]*>/, style('niche-landing.css'))
      .replace(/\/app\.mjs\?v=\d+/, appUrl)
      .replace(/\/niche-landing\.mjs\?v=\d+/, nicheUrl)
      .replace(/<head>/, '<head><meta name="robots" content="noindex, nofollow">');
    document.open();
    document.write(html);
    document.close();
  }

  async function start() {
    const saved = remembered();
    if (saved) {
      try {
        const files = await decrypt(saved, await loadSite());
        if (files) return openPage(files);
        remember(null);
      } catch { /* offline: fall through to the form */ }
    }
    $('lock').hidden = false;
    $('pw').focus();
    $('form').addEventListener('submit', async (e) => {
      e.preventDefault();
      $('msg').textContent = '';
      $('go').disabled = true;
      try {
        const site = await loadSite();
        const key = await deriveKey($('pw').value.trim(), site);
        const files = await decrypt(key, site);
        if (files) { remember(key); return openPage(files); }
        $('msg').textContent = 'That password is not right.';
      } catch {
        $('msg').textContent = 'The store could not load. Check your connection and try again.';
      }
      $('go').disabled = false;
    });
  }
  start();
})();
