/* Public demo shim — the app runs without its server.
   - Client view: frozen CLIENT-mode snapshots (server-side anonymized), open to anyone with the link.
   - Admin view: api/admin.bin, encrypted with AES-256-GCM; the key is derived from the admin password with
     PBKDF2-SHA256 (600,000 iterations). Without the password the file is unreadable. Decryption happens only in
     this browser tab; the derived key is kept in sessionStorage (closing the tab logs out).
   - Every write (POST) is refused: the demo is read-only. */
(() => {
  'use strict';
  const realFetch = window.fetch.bind(window);
  const ITER = 600000, SKEY = 'cv-demo-key';
  const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
  const ss = { get: k => { try { return sessionStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { sessionStorage.setItem(k, v); } catch (e) { } }, del: k => { try { sessionStorage.removeItem(k); } catch (e) { } } };
  const b64 = { to: u8 => btoa(String.fromCharCode(...u8)), from: s => Uint8Array.from(atob(s), c => c.charCodeAt(0)) };
  const ADMIN_USER = { username: 'communiverse-admin', display_name: 'Admin demo', role: 'admin' };
  const CLIENT_USER = { username: 'communiverse-demo', display_name: 'Demo publik', role: 'client' };

  let bundle = null, unlocking = null;
  async function blob() { return new Uint8Array(await (await realFetch('api/admin.bin', { cache: 'no-cache' })).arrayBuffer()); }
  async function open(key, buf) {
    const gz = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: buf.slice(20, 32) }, key, buf.slice(32)); // throws on a wrong key
    const text = await new Response(new Blob([gz]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
    return JSON.parse(text);
  }
  async function unlockWithPassword(password) {
    const buf = await blob();
    const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey']);
    const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: buf.slice(4, 20), iterations: ITER }, base, { name: 'AES-GCM', length: 256 }, true, ['decrypt']);
    bundle = await open(key, buf);
    ss.set(SKEY, b64.to(new Uint8Array(await crypto.subtle.exportKey('raw', key))));
  }
  async function unlockFromSession() {
    const raw = ss.get(SKEY); if (!raw) return false;
    try {
      const key = await crypto.subtle.importKey('raw', b64.from(raw), { name: 'AES-GCM' }, false, ['decrypt']);
      bundle = await open(key, await blob()); return true;
    } catch (e) { ss.del(SKEY); return false; }
  }
  const ready = () => unlocking || (unlocking = unlockFromSession());
  const hasSession = !!ss.get(SKEY);
  window.CV_ANON = !hasSession;   // without the Admin bundle the demo only has the anonymized snapshot

  // the registration form lives next to the app on GitHub Pages (form.html?t=<token>)
  window.CV_FORM_URL = token => `${location.origin}${location.pathname.replace(/[^/]*$/, '')}form.html?t=${token}`;

  // the app reads its starting mode from localStorage when it loads
  try { if (!hasSession) localStorage.setItem('cv-mode', 'client'); } catch (e) { }

  window.fetch = async (input, opts) => {
    const url = typeof input === 'string' ? input : input.url;
    if (!url.startsWith('/api/')) return realFetch(input, opts);
    const u = new URL(url, location.origin), ep = u.pathname.slice(5);
    const method = (opts?.method || 'GET').toUpperCase();
    await ready();
    if (ep === 'login' && method === 'POST') {
      const pw = JSON.parse(opts.body || '{}').password || '';
      try { await unlockWithPassword(pw); window.CV_ANON = false; try { localStorage.setItem('cv-mode', 'admin'); } catch (e) { } return json({ user: ADMIN_USER }); }
      catch (e) { return json({ error: 'Kata sandi salah.' }, 401); }
    }
    if (ep === 'logout' && method === 'POST') { ss.del(SKEY); bundle = null; try { localStorage.setItem('cv-mode', 'client'); } catch (e) { } return json({ ok: true }); }
    // event management runs in this browser (demo-events.js, localStorage): writable in Admin mode, review-only as Client
    if (window.DemoEvents?.isEventApi(ep)) {
      const m = u.searchParams.get('mode') || 'client';
      const r = await window.DemoEvents.call(ep, method, opts, { bundle, period: bundle?.default_period, canWrite: !!bundle && m === 'admin', actor: bundle ? 'admin' : 'demo' });
      return r ? json(r.body, r.status) : json({ error: 'Tidak tersedia di demo.' }, 404);
    }
    if (method !== 'GET') return json({ error: 'Demo bersifat hanya-baca: perubahan tidak disimpan.' }, 403);
    if (ep === 'me') return json({ user: bundle ? ADMIN_USER : CLIENT_USER, setup_required: false });
    const mode = u.searchParams.get('mode') || 'client';
    if (bundle) {   // unlocked: Admin and Client both read the full data; only Admin may change things
      const p = u.searchParams.get('period') || bundle.default_period;
      // earlier months carry the report pages only; member profiles, actions and data quality show the latest position
      const d = bundle.data[`${ep}|admin|${p}`] || (/^(member\/|actions$|quality$|outlook$)/.test(ep) ? bundle.data[`${ep}|admin|${bundle.default_period}`] : null);
      return d ? json(window.DemoEvents ? window.DemoEvents.patch(ep, d, { bundle, period: p }) : d) : json({ error: 'Tidak tersedia di demo.' }, 404);
    }
    if (!/^[a-z]+$/.test(ep)) return json({ error: 'Tidak tersedia di tampilan Client.' }, 403);
    const r = await realFetch(`api/${ep}__${u.searchParams.get('period') || 'default'}.json`);
    return r.ok ? r : json({ error: 'Tidak tersedia di tampilan Client.' }, 403);
  };

  // ---- demo chrome: badge + "Admin login" button, and a password-only login screen ----
  const style = document.createElement('style');
  style.textContent = `html:not(.demo-admin) #logout-btn{display:none!important}
    a[href="#/users"]{display:none!important}  /* accounts exist only in the server app */
    .demo-pill,.demo-login{white-space:nowrap}
    @media (max-width:760px){.demo-pill{display:none}}
    .demo-back{display:block;width:100%;margin-top:10px;text-align:center}`;
  document.head.appendChild(style);
  const bar = document.querySelector('.top-actions');
  if (hasSession) {
    document.documentElement.classList.add('demo-admin');
    bar?.insertAdjacentHTML('afterbegin', '<span class="chip warn demo-pill" title="Mode Admin demo: data asli. Event, checklist, pendaftar, dan kontributor yang dibuat di demo hanya tersimpan di browser ini. Tutup tab atau Logout untuk keluar.">Demo v1 · Admin</span>');
  } else {
    bar?.insertAdjacentHTML('afterbegin', '<span class="chip warn demo-pill" title="Tampilan Client: nama dan kontak member dianonimkan. Event yang dibuat di demo hanya tersimpan di browser ini.">Demo v1 · Client</span><button class="btn demo-login" id="demo-login" type="button">Admin login</button>');
    document.getElementById('demo-login')?.addEventListener('click', () => {
      if (typeof window.showAuth !== 'function') return;
      window.showAuth({});
      const f = document.getElementById('auth-form'); if (!f) return;
      const user = f.querySelector('input[name=username]');
      if (user) { user.value = 'communiverse-admin'; user.closest('label').style.display = 'none'; }
      f.querySelector('h1').textContent = 'Masuk sebagai Admin demo';
      f.querySelector('.lead').textContent = 'Masukkan kata sandi Admin demo. Data member dibuka di browser ini saja dan tetap hanya-baca.';
      f.querySelector('input[name=password]')?.focus();
      f.querySelector('button[type=submit]').insertAdjacentHTML('afterend', '<button class="btn ghost demo-back" type="button">Kembali ke tampilan Client</button>');
      f.querySelector('.demo-back').onclick = () => { document.querySelectorAll('.auth-wrap').forEach(x => x.remove()); document.body.classList.remove('auth-mode'); };
    });
  }
})();
