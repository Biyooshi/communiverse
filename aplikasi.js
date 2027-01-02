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

  // ---------- sinkron warna navigation bar Android dengan tema terang/gelap ----------
  if (window.CvAndroid?.aturTema) {
    const mediaGelap = matchMedia('(prefers-color-scheme: dark)');
    const sinkronTemaAndroid = () => {
      const t = document.documentElement.dataset.theme;
      const gelap = t === 'dark' || (!t && mediaGelap.matches);
      try { window.CvAndroid.aturTema(!!gelap); } catch (_) {}
    };
    new MutationObserver(sinkronTemaAndroid).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    mediaGelap.addEventListener('change', sinkronTemaAndroid);
    sinkronTemaAndroid();
  }

  // ---------- aplikasi desktop: sidebar tetap, tampilan diperkecil bila jendela terlalu pendek ----------
  const invoke = window.__TAURI__?.core?.invoke;
  const androidApp = /Android/i.test(navigator.userAgent);
  const macApp = /Macintosh/.test(navigator.userAgent);
  const desktopTauri = !!invoke && !/Android|iPhone|iPad/.test(navigator.userAgent);
  if (desktopTauri && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    document.documentElement.classList.add('cv-pas');
    let antre = 0, butuhPenuh = 0;
    const paskan = () => {
      cancelAnimationFrame(antre);
      antre = requestAnimationFrame(() => {
        if (document.body.classList.contains('auth-mode')) {
          butuhPenuh = 0;
          invoke('paskan_tampilan', { butuh: 0 }).catch(() => {});
          return;
        }
        const s = q('.sidebar'); if (!s || !s.offsetHeight) return;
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
    new MutationObserver(paskan).observe(document.body, { attributes: true, attributeFilter: ['class'] });
    paskan();
  }

  // ---------- shortcut hint macOS (⌘K) dan pintasan keyboard desktop Windows/Linux ----------
  if (macApp) {
    const cari = q('[data-palette][data-tip]');
    if (cari) cari.dataset.tip = cari.dataset.tip.replace('Ctrl+K', '⌘K');
  }
  if (desktopTauri && !macApp) {
    addEventListener('keydown', e => {
      if (e.ctrlKey && e.shiftKey && !e.altKey) {
        const k = e.key.toLowerCase();
        if (k === 'h') {
          e.preventDefault();
          invoke('buka_pemuat', { mode: 'pilih' }).catch(() => {});
          return;
        }
        if (k === 'u') {
          e.preventDefault();
          if (typeof toast === 'function') toast('Memeriksa pembaruan…');
          invoke('cek_pembaruan').then(info => {
            if (info && window.__cvTawarkanUpdate) window.__cvTawarkanUpdate(info);
            else if (typeof toast === 'function') toast('Communiverse sudah versi terbaru.');
          }).catch(() => {
            if (typeof toast === 'function') toast('Gagal memeriksa pembaruan. Periksa koneksi internet.');
          });
          return;
        }
      }
      if (e.altKey && !e.ctrlKey && !e.metaKey) {
        if (e.key === 'ArrowLeft') { e.preventDefault(); history.back(); return; }
        if (e.key === 'ArrowRight') { e.preventDefault(); history.forward(); return; }
      }
      if (e.ctrlKey && !e.shiftKey && !e.altKey) {
        if (e.key === '=' || e.key === '+') { e.preventDefault(); invoke('atur_zoom', { aksi: 'in' }).catch(() => {}); return; }
        if (e.key === '-') { e.preventDefault(); invoke('atur_zoom', { aksi: 'out' }).catch(() => {}); return; }
        if (e.key === '0') { e.preventDefault(); invoke('atur_zoom', { aksi: 'reset' }).catch(() => {}); return; }
      }
    });
  }

  // ---------- pembaruan otomatis aplikasi (Windows, macOS, dan Android) saat sudah masuk workspace ----------
  if (invoke) {
    let sedangPasangUpdate = false;
    window.__cvTawarkanUpdate = info => {
      if (!info || !info.version) return;
      if (info.bisa_pasang === false && info.alasan) {
        if (typeof toast === 'function') toast(info.alasan);
        return;
      }
      if (q('#cv-app-update')) return;
      const bar = document.createElement('div');
      bar.id = 'cv-app-update';
      bar.className = 'pwa-update-bar';
      const vAman = String(info.version).replace(/[<>&"']/g, '');
      bar.innerHTML = `<span id="cv-upd-teks">Aplikasi versi ${vAman} tersedia</span>`
        + '<button type="button" class="btn sm" id="cv-upd-go">Perbarui</button>'
        + '<button type="button" class="icon-btn sm" id="cv-upd-x" aria-label="Tutup">&times;</button>';
      document.body.appendChild(bar);
      bar.querySelector('#cv-upd-x').onclick = () => bar.remove();
      bar.querySelector('#cv-upd-go').onclick = async () => {
        if (sedangPasangUpdate) return;
        sedangPasangUpdate = true;
        const btn = bar.querySelector('#cv-upd-go'), teks = bar.querySelector('#cv-upd-teks');
        btn.disabled = true;
        teks.textContent = 'Mengunduh pembaruan…';
        let lepasProgres = null, lepasPasang = null;
        try {
          if (androidApp && info.android_url) {
            if (window.CvAndroid?.pasangUpdate) {
              window.__cvAndroidUpdateStatus = (status, persen, detail) => {
                if (status === 'progres') {
                  teks.textContent = typeof persen === 'number' ? `Mengunduh… ${persen}%` : 'Mengunduh pembaruan…';
                } else if (status === 'verifikasi') {
                  teks.textContent = 'Memverifikasi berkas…';
                } else if (status === 'pasang') {
                  sedangPasangUpdate = false;
                  btn.disabled = false;
                  teks.textContent = 'Membuka installer…';
                  setTimeout(() => bar.remove(), 4000);
                } else if (status === 'izin') {
                  sedangPasangUpdate = false;
                  btn.disabled = false;
                  teks.textContent = `Aplikasi versi ${vAman} tersedia`;
                  if (typeof toast === 'function') toast(detail || 'Aktifkan izin pemasangan lalu tekan Perbarui lagi.');
                } else if (status === 'gagal') {
                  sedangPasangUpdate = false;
                  btn.disabled = false;
                  teks.textContent = `Aplikasi versi ${vAman} tersedia`;
                  if (typeof toast === 'function') toast(detail || 'Gagal mengunduh. Membuka browser…');
                  window.__TAURI__?.opener?.openUrl?.(info.android_url);
                }
              };
              window.CvAndroid.pasangUpdate(info.android_url, info.android_sha256 || '');
              return;
            }
            await window.__TAURI__?.opener?.openUrl?.(info.android_url);
            sedangPasangUpdate = false;
            btn.disabled = false;
            teks.textContent = `Aplikasi versi ${vAman} tersedia`;
            return;
          }
          const listen = window.__TAURI__?.event?.listen;
          if (listen) {
            lepasProgres = await listen('pembaruan-progres', ev => {
              const p = ev.payload?.persen;
              if (typeof p === 'number') teks.textContent = `Mengunduh… ${p}%`;
            });
            lepasPasang = await listen('pembaruan-pasang', () => { teks.textContent = 'Memasang pembaruan…'; });
          }
          await invoke('pasang_pembaruan');
        } catch (err) {
          sedangPasangUpdate = false;
          btn.disabled = false;
          teks.textContent = `Aplikasi versi ${vAman} tersedia`;
          if (typeof toast === 'function') toast(typeof err === 'string' ? err : (err?.message || 'Pembaruan gagal. Coba lagi nanti.'));
        } finally {
          lepasProgres?.(); lepasPasang?.();
        }
      };
    };
    const cekUpdateSenyap = () => {
      if (document.hidden || !navigator.onLine || sedangPasangUpdate) return;
      invoke('cek_pembaruan').then(info => { if (info) window.__cvTawarkanUpdate(info); }).catch(() => {});
    };
    setTimeout(cekUpdateSenyap, 6000);
    setInterval(cekUpdateSenyap, 6 * 60 * 60 * 1000);
  }

  // ---------- "kecilkan sidebar" hanya untuk layar lebar ----------
  const aturLebar = () => { if (hp.matches) document.documentElement.classList.remove('sb-mini'); };
  hp.addEventListener('change', aturLebar); aturLebar(); setTimeout(aturLebar, 1500);

  // ---------- lembar info (pengganti popover di layar sentuh) ----------
  const lembar = document.createElement('div');
  lembar.className = 'cv-lembar';
  lembar.innerHTML = '<div class="cv-isi" role="dialog" aria-modal="true" aria-labelledby="cv-judul"><h3 id="cv-judul"></h3><div class="cv-teks"></div><button type="button" class="btn ghost cv-tutup">Tutup</button></div>';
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
    if (q('.palette-wrap.open')) {
      if (typeof closePalette === 'function') closePalette();
      else document.activeElement?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      return true;
    }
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

  // ---------- unduhan di aplikasi Android: simpan ke folder Download + tombol Buka langsung ----------
  if (window.CvUnduh) {
    let timerUnduh = 0;
    const tampilkanBarUnduh = nama => {
      q('#cv-unduh-bar')?.remove();
      clearTimeout(timerUnduh);
      if (!window.CvUnduh.bukaTerakhir) {
        toast(`Tersimpan di folder Download: ${nama}`);
        return;
      }
      const bar = document.createElement('div');
      bar.id = 'cv-unduh-bar';
      bar.className = 'pwa-update-bar';
      const aman = String(nama).replace(/[<>&"']/g, '');
      const pendek = aman.length > 26 ? `${aman.slice(0, 23)}…` : aman;
      bar.innerHTML = `<span>Tersimpan: ${pendek}</span>`
        + '<button type="button" class="btn sm" id="cv-unduh-buka">Buka</button>'
        + '<button type="button" class="icon-btn sm" id="cv-unduh-x" aria-label="Tutup">&times;</button>';
      document.body.appendChild(bar);
      bar.querySelector('#cv-unduh-x').onclick = () => { clearTimeout(timerUnduh); bar.remove(); };
      bar.querySelector('#cv-unduh-buka').onclick = () => {
        clearTimeout(timerUnduh);
        bar.remove();
        if (!window.CvUnduh.bukaTerakhir()) toast(`Tersimpan di folder Download: ${nama}`);
      };
      timerUnduh = setTimeout(() => bar.remove(), 10000);
    };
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
        if (galat) toast('Unduhan gagal. Coba lagi.');
        else tampilkanBarUnduh(nama);
      } catch (err) { console.error(err); toast('Unduhan gagal. Coba lagi.'); }
    }, true);
  }

  // ---------- tautan luar dibuka di aplikasi lain, bukan menimpa aplikasi ----------
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href]');
    if (!a || a.hasAttribute('download')) return;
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
