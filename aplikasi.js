// Perilaku khas aplikasi, dimuat setelah app.js: navigasi bawah, tombol kembali, lembar info, tautan luar.
(() => {
  const q = s => document.querySelector(s);
  const hp = matchMedia('(max-width: 900px)');

  // ---------- navigasi bawah ----------
  const nav = document.createElement('nav');
  nav.className = 'cv-nav';
  nav.setAttribute('aria-label', 'Navigasi utama');
  document.body.appendChild(nav);
  function gambarNav() {
    if (!S.user) return;
    const klien = S.mode === 'client' || S.user.role === 'client';
    const items = [['overview', 'Overview', 'home'], ['members', 'Members', 'users'], ['events', 'Activities', 'calendar'],
      klien ? ['report', 'Report', 'file'] : ['actions', 'Actions', 'inbox']].filter(([id]) => visibleRoutes().some(r => r.id === id));
    const kini = sectionOf(parseHash().page);
    nav.innerHTML = items.map(([id, label, ic]) => `<a href="#/${id}" class="${id === kini ? 'on' : ''}"${id === kini ? ' aria-current="page"' : ''}><i>${icon(ic)}</i>${label}</a>`).join('')
      + `<button type="button" class="${items.some(([id]) => id === kini) ? '' : 'on'}" data-lainnya><i>${icon('menu')}</i>Lainnya</button>`;
  }
  nav.addEventListener('click', e => { if (e.target.closest('[data-lainnya]')) openSidebar(); });
  new MutationObserver(() => { gambarNav(); tambahMenu(); }).observe(q('#nav'), { childList: true });

  const bolehGantiTampilan = () => !!q('#mode-ctrl') && !q('#mode-ctrl').hidden && S.user?.role !== 'client';

  // Tutorial dan tampilan Team/Client ada di menu, sama di HP maupun desktop
  function tambahMenu() {
    const foot = q('#sidebar-foot');
    if (!foot || foot.querySelector('.cv-alat')) return;
    const butir = (alat, ikon, label) => `<button type="button" class="nav-item" data-alat="${alat}" data-tip="${label}">${icon(ikon)}<span>${label}</span></button>`;
    foot.insertAdjacentHTML('afterbegin', `<div class="cv-alat">${butir('panduan', 'book', 'Tutorial')}${bolehGantiTampilan() ? butir('tampilan', 'users', S.mode === 'client' ? 'Switch to Team Mode' : 'Switch to Client Mode') : ''}</div>`);
    // tujuan yang sudah ada di bar bawah tidak diulang di lembar "Lainnya"
    const bawah = [...nav.querySelectorAll('a')].map(a => a.getAttribute('href'));
    for (const a of document.querySelectorAll('#nav a.nav-item')) a.classList.toggle('cv-dobel', bawah.includes(a.getAttribute('href')));
    for (const g of document.querySelectorAll('#nav .nav-group')) {
      let n = g.nextElementSibling, sisa = false;
      while (n && !n.classList.contains('nav-group')) { sisa ||= !n.classList.contains('cv-dobel'); n = n.nextElementSibling; }
      g.classList.toggle('cv-dobel', !sisa);
    }
  }
  document.addEventListener('click', e => {
    const alat = e.target.closest('[data-alat]');
    if (!alat) return;
    closeSidebar();
    if (alat.dataset.alat === 'tampilan') q(`#mode-ctrl [data-mode="${S.mode === 'client' ? 'admin' : 'client'}"]`)?.click();
    else setTimeout(tourMenu, 250);
  });

  // ---------- aplikasi desktop: sidebar tetap, tampilan diperkecil bila jendela terlalu pendek ----------
  const invoke = window.__TAURI__?.core?.invoke;
  if (invoke && !/Android|iPhone|iPad/.test(navigator.userAgent) && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    document.documentElement.classList.add('cv-pas');
    let antre = 0, butuhPenuh = 0;
    const paskan = () => {
      cancelAnimationFrame(antre);
      antre = requestAnimationFrame(() => {
        const s = q('.sidebar'); if (!s) return;
        // tinggi alami menu: seluruh isinya tanpa ruang kosong yang biasanya mendorong bagian bawah
        s.style.height = 'max-content'; s.style.alignSelf = 'start';
        const butuh = s.offsetHeight;
        s.style.height = ''; s.style.alignSelf = '';
        if (!document.documentElement.classList.contains('sb-mini')) butuhPenuh = butuh;
        invoke('paskan_tampilan', { butuh: Math.max(butuh, butuhPenuh) }).catch(err => console.error('paskan_tampilan', err));
      });
    };
    addEventListener('resize', paskan);
    new MutationObserver(paskan).observe(q('.sidebar'), { childList: true, subtree: true });
    new MutationObserver(paskan).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    paskan();
  }

  // ---------- "kecilkan sidebar" hanya untuk layar lebar ----------
  const aturLebar = () => { if (hp.matches) document.documentElement.classList.remove('sb-mini'); };
  hp.addEventListener('change', aturLebar); aturLebar(); setTimeout(aturLebar, 1500);

  // ---------- lembar info (pengganti popover di layar sentuh) ----------
  const lembar = document.createElement('div');
  lembar.className = 'cv-lembar';
  lembar.innerHTML = '<div class="cv-isi" role="dialog" aria-modal="true" aria-labelledby="cv-judul"><h3 id="cv-judul"></h3><div class="cv-teks"></div><button type="button" class="btn ghost cv-tutup">Close</button></div>';
  document.body.appendChild(lembar);
  const tutupLembar = () => lembar.classList.remove('buka');
  addEventListener('keydown', e => { if (e.key === 'Escape') tutupLembar(); });
  // ditutup juga saat isinya membawa ke tempat lain (tautan, daftar member, baris rincian grafik)
  lembar.addEventListener('click', e => { if (e.target === lembar || e.target.closest('.cv-tutup, a, [data-group], button.cv-pilihan')) tutupLembar(); });
  window.bukaLembar = (judul, html) => {
    q('#cv-judul').textContent = judul;
    lembar.querySelector('.cv-teks').innerHTML = html;
    lembar.classList.add('buka');
    lembar.querySelector('.cv-isi').scrollTop = 0;
    return lembar;
  };
  const popoverAsli = showInfo;
  window.showInfo = el => {
    if (hasFineHover()) return popoverAsli(el);
    const it = INFO[el.dataset.info];
    if (!it) return;
    window.bukaLembar(it.title, it.html);
  };
  addEventListener('hashchange', tutupLembar);

  // ---------- tombol kembali ----------
  let terakhir = history.state?.cv ?? 0;
  history.replaceState({ cv: terakhir }, '');
  addEventListener('hashchange', () => { if (history.state?.cv == null) history.replaceState({ cv: ++terakhir }, ''); });
  const adaSebelumnya = () => (history.state?.cv ?? 0) > 0;

  // Dipanggil tombol kembali Android. true = sudah ditangani, false = sudah di halaman paling awal.
  window.cvBack = () => {
    if (lembar.classList.contains('buka')) { tutupLembar(); return true; }
    if (closeFilters()) return true;
    if (TOUR.el) { tourClose(false); return true; }
    if (q('.pop.show')) { hidePopNow(); return true; }
    if (q('.modal-bd.open')) { closeModal(); return true; }
    if (q('.palette-wrap.open')) { document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); return true; }
    if (q('#drawer.open')) { closeDrawer(); return true; }
    if (q('#sidebar.open')) { closeSidebar(); return true; }
    if (q('.auth-wrap')) return false;
    if (adaSebelumnya()) { history.back(); return true; }
    if (parseHash().page !== 'overview') { location.hash = '#/overview'; return true; }
    return false;
  };
  window.cvSudahMasuk = () => !q('.auth-wrap') && !!S.user;
  window.cvLogout = async () => {
    try { await api('/api/logout', { method: 'POST' }); } catch (e) { toast('Gagal keluar. Coba lagi.'); return; }
    location.hash = ''; location.reload();
  };
  // Panah kembali di bar atas = layar sebelumnya; induk breadcrumb hanya bila belum ada riwayat
  const tombolBalik = q('#back-btn');
  if (tombolBalik) {
    const induk = setCrumbs;
    window.setCrumbs = parts => { induk(parts); const ke = tombolBalik.onclick; tombolBalik.onclick = () => (adaSebelumnya() ? history.back() : ke()); };
  }

  // ---------- unduhan di aplikasi Android: WebView tidak menyimpan berkas sendiri ----------
  if (window.CvUnduh) {
    document.addEventListener('click', async e => {
      const a = e.target.closest('a[download]');
      if (!a) return;
      e.preventDefault();
      try {
        const r = await fetch(a.href, { credentials: 'same-origin' });
        if (!r.ok) throw new Error(r.status);
        const disebut = /filename="?([^";]+)/.exec(r.headers.get('content-disposition') || '')?.[1];
        const nama = a.getAttribute('download') || disebut || 'unduhan';
        const blob = await r.blob();
        const isi = await new Promise((ok, gagal) => { const f = new FileReader(); f.onload = () => ok(f.result.slice(f.result.indexOf(',') + 1)); f.onerror = gagal; f.readAsDataURL(blob); });
        const galat = window.CvUnduh.simpan(nama, blob.type || 'application/octet-stream', isi);
        toast(galat ? 'Unduhan gagal. Coba lagi.' : `Tersimpan di folder Download: ${nama}`);
      } catch (err) { console.error(err); toast('Unduhan gagal. Coba lagi.'); }
    }, true);
  }

  // ---------- tautan luar dibuka di aplikasi lain, bukan menimpa aplikasi ----------
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href]');
    if (!a) return;
    const href = a.getAttribute('href');
    const buka = window.__TAURI__?.opener?.openUrl;   // di browser biasa tautannya dibiarkan bekerja seperti biasa
    if (!buka || !/^(https?:|mailto:|tel:)/.test(href)) return;
    e.preventDefault();
    buka(href);
  }, true);

  // Nama klien di sidebar (di web diisi server)
  if (window.ORG) {
    for (const [sel, teks] of [['.brand-sub', ORG.name], ['.client-name', ORG.name]]) { const el = q(sel); if (el) el.textContent = teks; }
  }

  gambarNav();
})();
