/* Public demo shim: the app runs without its server. API reads come from frozen CLIENT-mode snapshots
   (server-side anonymized, no member names or contacts); every write is refused. */
(() => {
  const realFetch = window.fetch.bind(window);
  const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
  window.fetch = async (input, opts) => {
    const url = typeof input === 'string' ? input : input.url;
    if (!url.startsWith('/api/')) return realFetch(input, opts);
    if (opts && opts.method && opts.method.toUpperCase() !== 'GET') return json({ error: 'Demo publik bersifat hanya-baca.' }, 403);
    const u = new URL(url, location.origin), ep = u.pathname.slice(5);
    if (ep === 'me') return realFetch('api/me.json');
    if (!/^[a-z]+$/.test(ep)) return json({ error: 'Tidak tersedia di demo publik.' }, 403);
    const r = await realFetch(`api/${ep}__${u.searchParams.get('period') || 'default'}.json`);
    return r.ok ? r : json({ error: 'Tidak tersedia di demo publik.' }, 403);
  };
  try { localStorage.setItem('cv-mode', 'client'); } catch (e) { }
  const style = document.createElement('style');
  style.textContent = '#logout-btn{display:none!important}.demo-pill{white-space:nowrap}@media (max-width:700px){.demo-pill{display:none}}';
  document.head.appendChild(style);
  document.querySelector('.top-actions')?.insertAdjacentHTML('afterbegin', '<span class="chip warn demo-pill" title="Versi demo statis: tampilan Client, nama dan kontak member dianonimkan, tidak bisa mengubah data.">Demo v1 · data dianonimkan</span>');
})();
