/* Communiverse Intelligence — single-page app (vanilla JS + ECharts). */
'use strict';

// ---------- utilities ----------
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = n => (n == null || Number.isNaN(n)) ? '—' : Number(n).toLocaleString('en-US', { maximumFractionDigits: 1 });
const pct = (a, b, d = 1) => b ? `${(a / b * 100).toFixed(d)}%` : '—';
const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const BULAN_FULL = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const sinceLabel = () => { const [y, m] = (ORG.history_from || '2025-07').split('-'); return `${BULAN_FULL[+m - 1]} ${y}`; };
const tgl = iso => { if (!iso) return '—'; const [y, m, d] = iso.slice(0, 10).split('-'); return `${+d} ${BULAN[+m - 1]} ${y}`; };
const monthLabel = ym => { const [y, m] = String(ym || '').split('-'); return BULAN[+m - 1] ? `${BULAN[+m - 1]} ${y}` : String(ym || ''); };
const segCls = s => ['Marketing', 'HR', 'Business'][ORG.segments.indexOf(s) % 3] || '';   // three chip colours, reused in order
const initials = n => (n || '?').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase();
// which client this copy serves; the server puts window.ORG into the page (the public demo has none)
const ORG = window.ORG || /*own<*/{ name: 'KULA by Mekari', short: 'KULA', product: 'Mekari', kind: 'kula', segments: ['Marketing', 'HR', 'Business Owner'],
  groups: ['General', 'Marketers', 'HR', 'Entrepreneur'], group_label: { General: 'General', HR: 'HR', Marketers: 'Marketing', Entrepreneur: 'Business Owner' },
  points: { event: 20, role: 20, message: 1 }, tiers: [['Champion', 250], ['Contributor', 150], ['Engaged', 80], ['Observer', 30], ['Passive', 0]] }/*>own*/;
const KULA = ORG.kind === 'kula';   // has hand-made sources of its own: October report, meeting decks, Google Sheets
const SEGMENTS = ORG.segments;
const andList = a => a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')}${a.length > 2 ? ',' : ''} dan ${a[a.length - 1]}`;
const segSum = o => SEGMENTS.reduce((a, k) => a + (o[k] || 0), 0);
const TIERS = ['Champion', 'Contributor', 'Engaged', 'Observer', 'Passive'];
const TIER_MIN = Object.fromEntries(ORG.tiers.map(t => [t[0], t[1]]));
const NEXT = Object.fromEntries(TIERS.slice(1).map((t, i) => [t, [TIERS[i], TIER_MIN[TIERS[i]]]]));
const CONTRIB_PTS = ORG.points.role;
const ROLES_ORDER = ['MC', 'Moderator', 'Speaker', 'Narasumber', 'Panelis', 'Host', 'Fasilitator', 'Volunteer / Panitia'];  // points per contributor role (server: events_app.CONTRIB_POINTS)
const store = { get: (k, d) => { try { return localStorage.getItem(k) ?? d; } catch (e) { return d; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} } };

const ICONS = {
  home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M10 21v-6h4v6"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.6-3.6 3.3-5.5 6.5-5.5s5.9 1.9 6.5 5.5"/><circle cx="17" cy="9" r="2.6"/><path d="M16.5 14.6c2.6.2 4.4 1.9 5 5.4"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c.8-4.2 4-6.5 8-6.5s7.2 2.3 8 6.5"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 13 9 5 9-5"/>',
  pie: '<path d="M12 3a9 9 0 1 0 9 9h-9V3Z"/><path d="M15 3.5A9 9 0 0 1 20.5 9H15V3.5Z"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  check: '<rect x="3.5" y="3.5" width="17" height="17" rx="3.5"/><path d="m8 12.5 3 3 5-6"/>',
  database: '<ellipse cx="12" cy="5.5" rx="8" ry="3"/><path d="M4 5.5v13c0 1.7 3.6 3 8 3s8-1.3 8-3v-13"/><path d="M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
  book: '<path d="M4 4.5A2.5 2.5 0 0 1 6.5 2H20v17H6.5A2.5 2.5 0 0 0 4 21.5v-17Z"/><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  moon: '<path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11Z"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  back: '<path d="M15 5 8 12l7 7"/>',
  right: '<path d="m9 5 7 7-7 7"/>',
  heart: '<path d="M12 20s-7.5-4.6-9.2-9.4C1.6 7 4 4 7.2 4c2 0 3.6 1.1 4.8 2.8C13.2 5.1 14.8 4 16.8 4 20 4 22.4 7 21.2 10.6 19.5 15.4 12 20 12 20Z"/>',
  trend: '<path d="m3 17 6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
  out: '<path d="M15 4h4v16h-4"/><path d="M10 8l-4 4 4 4M6 12h10"/>',
  chat: '<path d="M4 5h16v11H8l-4 4V5Z"/>',
  spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
  alert: '<path d="M12 3 2 20h20L12 3Z"/><path d="M12 10v4M12 17v.5"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
  file: '<path d="M14 3H6.5A1.5 1.5 0 0 0 5 4.5v15A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5V8l-5-5Z"/><path d="M14 3v5h5"/>',
  upload: '<path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 16v4h16v-4"/>',
  download: '<path d="M12 4v12M7 11l5 5 5-5"/><path d="M4 16v4h16v-4"/>',
  list: '<path d="M8 6h12M8 12h12M8 18h12"/><circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/>',
  shield: '<path d="M12 3 4 6.5v5.2c0 4.5 3.4 8.2 8 9.3 4.6-1.1 8-4.8 8-9.3V6.5L12 3Z"/><path d="m9 12 2 2 4-4"/>',
  inbox: '<path d="M4 13V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v7l-3 5H7l-3-5Z"/><path d="M4 13h5l1.5 2h3L15 13h5"/>',
  edit: '<path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4Z"/><path d="m13.5 6.5 4 4"/>',
  up: '<path d="m6 15 6-6 6 6"/>', down: '<path d="m6 9 6 6 6-6"/>', top: '<path d="M6 5h12"/><path d="m6 15 6-6 6 6"/>', bottom: '<path d="M6 19h12"/><path d="m6 9 6 6 6-6"/>',
  bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z"/>', search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>', rocket: '<path d="M5 15c-1.5 1.5-2 5-2 5s3.5-.5 5-2"/><path d="M9 12a12 12 0 0 1 11-9 12 12 0 0 1-9 11l-2-2Z"/><path d="M9 12H5l3-4h4M12 15v4l4-3v-4"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  filter: '<path d="M4 6h16M7 12h10M10 18h4"/>',
  refresh: '<path d="M20 11a8 8 0 1 0-2.3 6.3"/><path d="M20 5v6h-6"/>',
  wa: '<path d="M12 3a9 9 0 0 0-7.8 13.5L3 21l4.6-1.2A9 9 0 1 0 12 3Z"/><path d="M9 8.5c-.3 3.2 3.3 6.8 6.5 6.5"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m4 7 8 6 8-6"/>',
  star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9L12 3Z"/>',
};
const icon = (n, cls = 'i') => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n] || ''}</svg>`;

// ---------- state & data ----------
const S = { mode: store.get('cv-mode', 'admin'), period: store.get('cv-period', ''), meta: null, cache: new Map(), members: null, membersPromise: null, googleUrl: null };
const admin = () => !window.CV_ANON;  // CV_ANON: public demo without the Admin bundle (anonymized snapshot)
const ROLE_LABEL = { super_admin: 'Super Admin', admin: 'Admin', community_manager: 'Community Manager', community_officer: 'Community Officer', client: 'Client', pending: 'Pending approval' };
const CLIENT_SECTIONS = ['overview', 'members', 'conversations', 'events', 'report'];
const can = cap => (S.mode === 'client' ? ['decide'] : (S.user?.caps || [])).includes(cap);
const canEdit = () => can('activities');

async function api(path, opts) {
  const url = `${path}${path.includes('?') ? '&' : '?'}mode=${encodeURIComponent(S.mode)}&period=${encodeURIComponent(S.period || '')}`;
  if (!opts && S.cache.has(url)) return S.cache.get(url);
  const ms = opts && opts.method && opts.method.toUpperCase() !== 'GET' ? 120_000 : 30_000;
  const ctrl = !opts?.signal && typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = ctrl ? setTimeout(() => ctrl.abort(), ms) : null;
  let res;
  try {
    const init = opts ? { ...opts, headers: { ...(opts.headers || {}), 'x-cv': '1' } } : {};
    if (ctrl) init.signal = ctrl.signal;
    res = await fetch(url, Object.keys(init).length ? init : undefined);
  } catch (err) {
    if (err?.name === 'AbortError') throw new Error('Koneksi terlalu lama. Periksa internet lalu coba lagi.');
    throw new Error('Tidak bisa terhubung ke server. Periksa koneksi internet.');
  } finally {
    if (timer) clearTimeout(timer);
  }
  if (res.status === 401 && !path.startsWith('/api/login')) { showAuth({ expired: true, google: S.googleUrl }); throw new Error('Sesi berakhir. Masuk kembali untuk melanjutkan.'); }
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(data?.error || `Server tidak bisa dihubungi (kode ${res.status}).`);
  if (data == null) throw new Error('Respon server tidak valid.');
  if (!opts) S.cache.set(url, data);
  return data;
}
// "Full Name (Nickname)" everywhere a member is shown (owner feedback 29 Nov 2026); m.full keeps the plain name
const cleanNick = (full, nick) => { const n = String(nick || '').trim(); return n && !['-', 'nan', 'none', '.'].includes(n.toLowerCase()) && n.toLowerCase() !== String(full || '').trim().toLowerCase() ? n : ''; };
const fmtName = m => { const full = m?.full || m?.name || ''; const n = cleanNick(full, m?.nick); return n ? `${full} (${n})` : full; };
function withNames(m) { if (!m || m._named) return m; m.full = m.full || m.name; m.name = fmtName(m); m._named = true; return m; }
async function members() {
  if (!admin() || (S.user?.sections && !['overview', 'members', 'events', 'actions'].some(x => S.user.sections.includes(x)))) { S.byId ||= {}; return []; }
  if (S.members) return S.members;
  if (!S.membersPromise) {
    const p = api('/api/members').then(r => {
      if (S.membersPromise !== p) return S.members || [];
      S.members = r.members.map(withNames);
      S.byId = Object.fromEntries(S.members.map(m => [m.id, m]));
      return S.members;
    }).catch(err => { if (S.membersPromise === p) S.membersPromise = null; throw err; });
    S.membersPromise = p;
  }
  return S.membersPromise;
}
function resetData() { S.cache.clear(); S.members = null; S.membersPromise = null; S.byId = null; }

// ---------- theme tokens for charts ----------
function T() {
  const cs = getComputedStyle(document.documentElement);
  const v = n => cs.getPropertyValue(n).trim();
  return {
    ink: v('--ink'), ink2: v('--ink-2'), muted: v('--muted'), line: v('--line'), line2: v('--line-2'), surface: v('--surface'), surface3: v('--surface-3'),
    brand: v('--brand'), good: v('--good'), bad: v('--bad'), warn: v('--warn'),
    seg: Object.fromEntries(SEGMENTS.map((x, i) => [x, [v('--seg-mkt'), v('--seg-hr'), v('--seg-bo')][i % 3]])),
    tier: [v('--tier-1'), v('--tier-2'), v('--tier-3'), v('--tier-4'), v('--tier-5')],
    dark: document.documentElement.dataset.theme === 'dark' || (!document.documentElement.dataset.theme && matchMedia('(prefers-color-scheme: dark)').matches),
  };
}

// ---------- charts ----------
let CHARTS = [];
function disposeCharts() { CHARTS.forEach(c => c.dispose()); CHARTS = []; }
function mountChart(el, option, onClick) {
  if (!el) return null;
  const c = echarts.init(el, null, { renderer: 'svg' });
  const tip = option.tooltip, sentuh = !hasFineHover() && !!window.bukaLembar;
  if (sentuh) option.tooltip = { show: false };
  else if (tip?.__rich) option.tooltip = boundTip(tip, el);
  c.setOption(option);
  if (sentuh) tapChart(c, el, tip, onClick, option.cvNilai);
  else if (onClick) c.on('click', onClick);
  CHARTS.push(c);
  return c;
}
// Ketukan di mana saja pada baris/kolom kategori sudah cukup: batang tipis tidak perlu dibidik dengan jari.
// Alamat LinkedIn sering diisi tanpa "https://"; isian yang bukan alamat tetap ditampilkan sebagai teks.
function tautLinkedin(isi) {
  const v = String(isi || '').trim();
  if (!v || /^[-–—.]+$/.test(v)) return '';
  const url = /^https?:\/\//i.test(v) ? v : /^([a-z]{2,3}\.)?linkedin\.com\//i.test(v.replace(/^www\./i, '')) ? `https://${v}` : '';
  return url ? `<a class="link" href="${esc(url)}" target="_blank" rel="noopener">Open profile</a>` : esc(v);
}

function tapChart(c, el, tip, onClick, cvNilai) {
  el.classList.add('cv-tap');
  const nilai = d => (d && typeof d === 'object' ? d.value : d);
  // Sengaja memakai klik DOM, bukan klik zrender: zrender menyala saat jari diangkat, sehingga klik susulan
  // dari sentuhan yang sama jatuh di latar lembar yang baru dibuka dan langsung menutupnya.
  el.onclick = ev => {
    if (c.isDisposed()) return;
    const kotak = c.getDom().getBoundingClientRect(), tekan = [ev.clientX - kotak.left, ev.clientY - kotak.top];
    const o = c.getOption();
    if (o.legend?.length && tekan[1] < parseFloat(o.grid?.[0]?.top ?? 0)) return;   // ketukan pada legenda hanya menyaring seri
    const tampil = o.legend?.[0]?.selected || {};
    const series = o.series.map((x, i) => ({ x, i })).filter(({ x }) => !x.silent && tampil[x.name] !== false);
    const satuan = [...(o.xAxis || []), ...(o.yAxis || [])].some(a => String(a.axisLabel?.formatter || '').includes('%')) ? '%' : '';
    if (!series.length) return;
    const judulKartu = el.closest('.card, .hero')?.querySelector('.card-title, h2')?.textContent?.replace(/\bi$/, '').trim() || 'Details';
    if (series[0].x.type === 'gauge') { if (tip?.formatter) window.bukaLembar(judulKartu, tip.formatter({})); return; }
    const tegak = o.yAxis?.[0]?.type === 'category', cats = (tegak ? o.yAxis[0] : o.xAxis[0]).data || [''];
    let i = 0;
    if (cats.length > 1) {
      const titik = c.convertFromPixel({ seriesIndex: series[0].i }, tekan);
      i = Math.round(titik?.[tegak ? 1 : 0] ?? 0);
    }
    i = Math.max(0, Math.min(cats.length - 1, i || 0));
    const semua = series.map(({ x, i: si }) => ({ seriesIndex: si, seriesName: x.name || '', seriesType: x.type, dataIndex: i, name: cats[i], axisValue: cats[i],
      value: nilai(x.data[i]), color: nilai(x.data[i]) != null ? (x.data[i]?.itemStyle?.color || x.itemStyle?.color) : null }));
    const params = semua.filter(p => p.value != null);
    if (!params.length) return;
    if (tip?.formatter && tip.trigger === 'axis') { window.bukaLembar(judulKartu, tip.formatter(params)); return; }
    const terisi = params.filter(p => p.value !== 0), baris = terisi.length ? terisi : params;
    if (onClick && baris.length === 1) { onClick(baris[0]); return; }
    if (!onClick && tip?.formatter && baris.length === 1) { window.bukaLembar(judulKartu, tip.formatter(baris[0])); return; }
    const isi = baris.map((p, n) => `<${onClick ? 'button type="button"' : 'div'} class="cv-pilihan" data-n="${n}"><i style="background:${p.color || 'var(--brand)'}"></i><span>${esc(p.seriesName || cats[i] || judulKartu)}</span><b class="num">${cvNilai ? cvNilai(p) : fmt(p.value) + satuan}</b>${onClick ? icon('right') : ''}</${onClick ? 'button' : 'div'}>`).join('');
    const lembar = window.bukaLembar(cats[i] ? `${judulKartu} · ${cats[i]}` : judulKartu, isi);
    if (onClick) $$('.cv-pilihan', lembar).forEach(btn => btn.onclick = () => onClick(baris[+btn.dataset.n]));
  };
}
const viewSize = () => ({ w: document.documentElement.clientWidth || innerWidth, h: document.documentElement.clientHeight || innerHeight });
let _resizeT = null;
const resizeCharts = () => { clearTimeout(_resizeT); _resizeT = setTimeout(() => CHARTS.forEach(c => { try { c.resize(); } catch (e) {} }), 80); };
addEventListener('resize', resizeCharts);
addEventListener('orientationchange', () => setTimeout(resizeCharts, 200));
// chart tooltips live on <body>: close them when the page scrolls, or they drift away from their chart
addEventListener('scroll', () => CHARTS.forEach(c => { try { c.dispatchAction({ type: 'hideTip' }); } catch (e) { } }), { passive: true });

// Tooltip that the pointer can travel into: it is pinned beside the hovered mark (not the cursor), so the member
// links inside stay put and can be clicked.
// Each chart gets its OWN copy of the tooltip with its own position state (boundTip), so a tooltip definition can be
// shared between charts without one chart positioning against another chart's coordinates.
function boundTip(tip, el) { return { ...tip, position: tipPosition(el) }; }
function tipPosition(el) {
  let lastKey = null, lastPos = null;
  return (point, params, dom, rect, size) => {
      const p = Array.isArray(params) ? params[0] : params;
      // place in viewport space (the tooltip lives on <body>), never over the mark so it stays clickable
      const c = el.getBoundingClientRect();
      const key = `${p.seriesIndex}:${p.dataIndex}:${Math.round(c.top)}:${Math.round(c.left)}`;
      if (key === lastKey && lastPos) return lastPos;
      lastKey = key;
      // measure the real box (after text wrapping), not ECharts' pre-layout estimate
      const { w: vw, h: vh } = viewSize();
      const w = dom.offsetWidth || size.contentSize[0], h = dom.offsetHeight || size.contentSize[1];
      const r = rect ? { x: rect.x + c.left, y: rect.y + c.top, width: rect.width, height: rect.height } : { x: point[0] + c.left - 6, y: point[1] + c.top - 6, width: 12, height: 12 };
      const px = point[0] + c.left;
      const clampY = y => Math.max(8, Math.min(y, vh - h - 8));
      const clampX = x => Math.max(8, Math.min(x, vw - w - 8));
      let pos;
      if (r.x + r.width + 12 + w <= vw - 8) pos = [r.x + r.width + 12, clampY(r.y + r.height / 2 - h / 2)];
      else if (r.x - w - 12 >= 8) pos = [r.x - w - 12, clampY(r.y + r.height / 2 - h / 2)];
      else if (r.y + r.height + 12 + h <= vh - 8) pos = [clampX(px - w / 2), r.y + r.height + 12];
      else pos = [clampX(px - w / 2), Math.max(8, r.y - h - 12)];
      lastPos = [pos[0] - c.left, pos[1] - c.top];
      // the box can still grow after this (member lists render late): pull it back inside the screen once drawn
      dom.style.marginTop = '0px';
      requestAnimationFrame(() => { const b = dom.getBoundingClientRect(), over = b.bottom - (viewSize().h - 8); if (over > 0) dom.style.marginTop = `-${Math.min(over, Math.max(0, b.top - 8))}px`; });
      return lastPos;
  };
}
function richTooltip(formatter, trigger = 'item') {
  const t = T();
  const tip = {
    __rich: true,
    trigger, enterable: true, confine: false, appendToBody: true, hideDelay: 450, transitionDuration: 0.12,
    backgroundColor: t.surface, borderColor: t.line2, borderWidth: 1, padding: [12, 14],
    extraCssText: `border-radius:12px;box-shadow:0 12px 40px rgba(0,0,0,${t.dark ? .55 : .16});white-space:normal;max-width:min(340px,calc(100vw - 16px));`,
    textStyle: { color: t.ink, fontFamily: 'Plus Jakarta Sans, system-ui, sans-serif' },
    axisPointer: { type: 'shadow', shadowStyle: { color: t.dark ? 'rgba(255,255,255,0.05)' : 'rgba(0,36,58,0.06)' } },
    formatter,
  };
  return tip;
}
function baseOpt(extra = {}) {
  const t = T();
  return Object.assign({
    animationDuration: 500, textStyle: { fontFamily: 'Plus Jakarta Sans, system-ui, sans-serif', color: t.ink2 },
    grid: { left: 8, right: 24, top: 16, bottom: 8, containLabel: true },
  }, extra);
}
const axisCat = (data, opts = {}) => { const t = T(); return Object.assign({ type: 'category', data, axisLine: { lineStyle: { color: t.line2 } }, axisTick: { show: false }, axisLabel: { color: t.ink2, fontSize: 12, fontWeight: 600 } }, opts); };
const axisVal = (opts = {}) => { const t = T(); return Object.assign({ type: 'value', splitLine: { lineStyle: { color: t.line } }, axisLabel: { color: t.muted, fontSize: 11 } }, opts); };

// ---------- member groups: what a chart mark contains ----------
let GROUPS = {};
let gseq = 0;
function group(title, sub, list) { const k = `g${++gseq}`; GROUPS[k] = { title, sub, list }; return k; }
const byScore = (a, b) => (b.score ?? -1) - (a.score ?? -1) || a.name.localeCompare(b.name);

const ptsLabel = m => m.score != null ? `${fmt(m.score)} pts` : 'Not computed';
const noevNote = () => {
  const until = S.meta?.org?.data_until ? ` (data s/d ${tgl(S.meta.org.data_until)})` : '';
  return `Silent: tercatat ada di grup WhatsApp ${esc(ORG.short)}, tetapi tidak pernah mengirim pesan dan tidak pernah tercatat hadir di event${until}. Member yang tidak pernah tercatat masuk grup dihitung terpisah.`;
};
const NO_NAMES = 'Rincian per nama tidak tersedia untuk angka agregat ini.';
function ttMembers(list, key, opts = {}) {
  if (!admin()) return '';
  const total = opts.total;
  const head = total == null || total === list.length ? ''
    : list.length > total ? `<div class="tt-cov">Laporan: ${fmt(total)} orang. Data mentah: <b>${list.length}</b> orang (basis semua member eligible).</div>`
    : `<div class="tt-cov">${list.length ? `<b>${list.length}</b> dari ${fmt(total)} orang sudah teridentifikasi namanya` : `0 dari ${fmt(total)} orang teridentifikasi`}</div>`;
  if (!list.length) return head + `<div class="tt-none">${opts.none || NO_NAMES}</div>`;
  const lab = opts.val || ptsLabel;
  const rows = [...list].sort(opts.sort || byScore).map(m => `<a class="tt-m" href="#/member/${encodeURIComponent(m.id)}"><span class="avatar av-${segCls(m.segment)}">${esc(initials(m.name))}</span><span class="nm"><span class="nm-t">${esc(m.name)}</span>${m.tier ? `<span class="tt-tier">${esc(m.tier)}</span>` : ''}</span><span class="sc ${m.score == null ? 'na' : ''}">${lab(m)}</span></a>`).join('');
  return `${head}<div class="tt-list">${rows}</div><button type="button" class="tt-all" data-group="${key}">Open full list (${list.length}) →</button>`;
}
// Hover popover for non-chart numbers (cards, progress bars, event cards). Same content and behaviour as chart tooltips.
function pop(title, value, sub, list, total, none) {
  if (!admin()) return '';
  const k = group(title, sub, list);
  Object.assign(GROUPS[k], { value, total, none });
  return `data-pop="${k}" tabindex="0" role="button"`;
}
function ttHead(title, value, sub) {
  return `<div class="tt"><div class="tt-head"><span class="tt-title">${esc(title)}</span><span class="tt-val">${value}</span></div>${sub ? `<div class="tt-sub">${sub}</div>` : ''}`;
}

// ---------- shared components ----------
const avatar = (m, cls = '') => `<span class="avatar ${cls} av-${segCls(m.segment)}">${esc(initials(m.name))}</span>`;
const segChip = s => s ? `<span class="chip seg-${segCls(s)}"><span class="dot"></span>${esc(s)}</span>` : '';
const tierChip = t => t ? `<span class="chip tier tier-${esc(t)}">${t === 'Champion' ? icon('star', 'i') : ''}${esc(t)}</span>` : '<span class="chip tier-none">Not computed</span>';
function sectionHead(title, desc, right = '') {
  return `<div class="section-head"><div><h2>${title}</h2>${desc ? `<p class="section-desc">${desc}</p>` : ''}</div>${right}</div>`;
}
function pageHead(eyebrow, title, lead, right = '') {
  const eb = String(eyebrow || '').trim();
  const ctx = eb && !String(title || '').toLowerCase().includes(eb.toLowerCase())
    ? `<p class="page-ctx">${eyebrow}</p>`
    : '';
  return `<div class="page-head"><div><h1>${title}</h1>${ctx}${lead ? `<p class="lead">${lead}</p>` : ''}</div>${right}</div>`;
}
function kpi({ label, value, unit = '', desc = '', ico = 'spark', delta = null, color = null, extra = '', pop: hover = '', info: inf = '' }) {
  const d = delta == null ? '' : `<span class="delta ${delta.dir}">${delta.dir === 'up' ? '▲' : delta.dir === 'down' ? '▼' : '•'} ${esc(delta.text)}</span>`;
  return `<div class="card kpi"><div class="kpi-label"><span class="kpi-ico"${color ? ` style="color:${color}"` : ''}>${icon(ico)}</span>${esc(label)}${inf ? `<span class="info-wrap">${inf}</span>` : ''}</div>
    <div class="kpi-value num ${hover ? 'has-pop' : ''}" ${hover}>${value}${unit ? `<small>${unit}</small>` : ''}</div>${d ? `<div class="row-wrap">${d}</div>` : ''}
    ${desc ? `<div class="kpi-desc mt-2">${desc}</div>` : ''}${extra}</div>`;
}
function callout(html, kind = '', ic = 'info') { return `<div class="callout ${kind}">${icon(ic)}<div>${html}</div></div>`; }
function noteCard(title, html, cls = '', ico = 'info') {
  if (!html) return '';
  const clean = String(html).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
    .replace(/^(Interpretasi|Cara pakai|Catatan)\s*:\s*/i, '');
  const pts = clean.replace(/([.!?])\s+(?=[A-Z0-9])/g, '$1\n').split('\n').map(s => s.replace(/\s+—\s+/g, ': ').trim()).filter(Boolean);
  const body = pts.length > 1
    ? `<ul class="note-list">${pts.map(p => `<li>${esc(p)}</li>`).join('')}</ul>`
    : `<p class="prose mb-0">${esc(clean)}</p>`;
  return `<div class="note-card ${cls}"><div class="note-card-head">${icon(ico)}<span>${esc(title)}</span></div>${body}</div>`;
}
function bar(value, max = 100, color = 'var(--brand)', thin = false) { return `<div class="bar ${thin ? 'thin' : ''}"><i style="width:${Math.max(0, Math.min(100, value / max * 100))}%;background:${color}"></i></div>`; }
function avatarStack(list, max = 6) {
  if (!admin() || !list?.length) return '';
  return `<div class="row-wrap mt-3">${list.slice(0, max).map(m => `<a href="#/member/${encodeURIComponent(m.id)}" title="${esc(m.name)}" aria-label="${esc(m.name)}">${avatar(m, 'sm')}</a>`).join('')}${list.length > max ? `<button type="button" class="chip" data-group="${group('Member list', `${list.length} member`, list)}">+${list.length - max}</button>` : ''}</div>`;
}
function memberCard(m) {
  return `<a class="card click mcard" href="#/member/${encodeURIComponent(m.id)}">
    <div class="mcard-top">${avatar(m)}<div class="grow-min"><div class="mcard-name">${esc(m.name)}</div><div class="mcard-role">${esc(m.role || '—')}${m.company ? ` · ${esc(m.company)}` : ''}</div></div></div>
    <div class="chips">${segChip(m.segment)}${tierChip(m.tier)}${m.churn ? '<span class="chip bad">Churned</span>' : ''}${m.contributor ? '<span class="chip good">Event Role</span>' : ''}</div>
    <div class="mcard-stats"><div class="mstat"><b>${m.score ?? '—'}</b><span>Points</span></div><div class="mstat"><b>${m.events ?? '—'}</b><span>Activities</span></div><div class="mstat"><b>${m.wa ?? '—'}</b><span>WA messages</span></div></div></a>`;
}
function memberRow(m, right = '') {
  return `<a class="mrow" href="#/member/${encodeURIComponent(m.id)}">${avatar(m)}<div class="grow"><div class="mcard-name">${esc(m.name)}</div><div class="mcard-role">${esc(m.role || '—')}${m.company ? ` · ${esc(m.company)}` : ''}</div></div>${right || `<div class="text-right">${m.tier ? tierChip(m.tier) : segChip(m.segment)}${m.score != null ? `<div class="score num mt-1">${m.score}</div>` : ''}</div>`}</a>`;
}
function table(headers, rows, opts = {}) {
  const th = headers.map(h => `<th class="${h.r ? 'r' : ''}">${esc(h.t)}</th>`).join('');
  // wide text tables (4+ columns, no number columns) stack into one block per row on phones, so contacts and buttons are never hidden off to the right
  const stack = opts.stack ?? (headers.length >= 4 && !headers.some(h => h.r));
  const tr = rows.map((r, i) => `<tr class="${opts.links?.[i] ? 'rowlink' : ''}" ${opts.links?.[i] ? `data-href="${esc(opts.links[i])}"` : ''}>${r.map((c, j) => `<td class="${headers[j].r ? 'r num' : ''}"${stack && j && headers[j].t ? ` data-label="${esc(headers[j].t)}"` : ''}>${c}</td>`).join('')}</tr>`).join('');
  return `<div class="tbl-wrap"><table class="tbl${stack ? ' stack' : ''}"><thead><tr>${th}</tr></thead><tbody>${tr}</tbody></table></div>`;
}
function empty(title, text, ic = 'info') { return `<div class="empty">${icon(ic, 'i')}<h2>${esc(title)}</h2><p>${text}</p></div>`; }
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), 2200); }

// ---------- filter: satu tombol, pilihannya di panel (HP: lembar bawah, desktop: popover) ----------
const fld = (label, html) => `<label class="fld"><span>${label}</span>${html}</label>`;
const filterBox = fields => `<div class="cv-filter"><button type="button" class="btn ghost" data-filter aria-haspopup="dialog">${icon('filter')}<span>Filter</span><b class="cv-n" hidden></b></button>
  <div class="cv-panel" hidden><div class="cv-panel-in" role="dialog" aria-modal="true" aria-label="Filter"><div class="cv-panel-head"><h3>Filter</h3><button type="button" class="link" data-filter-reset>Reset</button></div>${fields.join('')}<button type="button" class="btn" data-filter-done>Terapkan</button></div></div></div>`;
function syncFilter(box) {
  const bar = box.closest('.toolbar') || box, sel = $$('select', box);
  const on = sel.map((x, i) => ({ x, i })).filter(({ x }) => x.selectedIndex > 0);
  const n = $('.cv-n', box); n.textContent = on.length; n.hidden = !on.length;
  let chips = bar.nextElementSibling;
  if (!chips?.classList.contains('cv-aktif')) { chips = document.createElement('div'); chips.className = 'cv-aktif'; bar.after(chips); }
  chips.innerHTML = on.map(({ x, i }) => `<button type="button" class="chip" data-filter-off="${i}">${esc(x.options[x.selectedIndex].textContent)}${icon('x')}</button>`).join('');
  chips.hidden = !on.length;
}
const clearSelect = x => { x.selectedIndex = 0; x.dispatchEvent(new Event('change', { bubbles: true })); };
const closeFilters = () => { const open = $$('.cv-panel').filter(p => !p.hidden); open.forEach(p => { p.hidden = true; }); return open.length > 0; };
document.addEventListener('click', e => {
  const open = e.target.closest('[data-filter]');
  if (open) { const p = open.nextElementSibling, show = p.hidden; closeFilters(); p.hidden = !show; return; }
  if (e.target.matches('.cv-panel') || e.target.closest('[data-filter-done]')) { closeFilters(); return; }
  const reset = e.target.closest('[data-filter-reset]');
  if (reset) { $$('select', reset.closest('.cv-filter')).forEach(x => x.selectedIndex > 0 && clearSelect(x)); return; }
  const off = e.target.closest('[data-filter-off]');
  if (off) { const box = $('.cv-filter', off.parentElement.previousElementSibling); if (box) clearSelect($$('select', box)[+off.dataset.filterOff]); return; }
  if (!e.target.closest('.cv-filter')) closeFilters();
});
document.addEventListener('change', e => { const box = e.target.closest?.('.cv-filter'); if (box) syncFilter(box); });
new MutationObserver(() => $$('.cv-filter:not([data-siap])').forEach(b => { b.dataset.siap = '1'; syncFilter(b); })).observe(document.body, { childList: true, subtree: true });

// ---------- drawer: every member behind a number ----------
let drawerOpener = null;
function openDrawer(g) {
  if (!g) return;
  const d = $('#drawer');
  if (!d.classList.contains('open')) drawerOpener = document.activeElement;
  d.setAttribute('aria-label', g.title || 'Member list');
  const render = q => {
    const ql = (q || '').toLowerCase();
    const list = [...g.list].sort(byScore).filter(m => !ql || `${m.name || ''} ${m.company || ''} ${m.role || ''}`.toLowerCase().includes(ql));
    $('#drawer-list').innerHTML = list.length ? list.map(m => memberRow(m, g.right ? g.right(m) : '')).join('')
      : `<div class="empty mt-3">${icon('info', 'i')}<p>${g.list.length ? 'Tidak ada yang cocok dengan pencarian.' : esc(g.none || NO_NAMES)}</p></div>`;
    $('#drawer-list').scrollTop = 0; drawerPos();
  };
  d.innerHTML = `<div class="drawer-head"><div class="row"><div class="grow-min"><h2>${esc(g.title || 'Daftar member')}</h2><p class="section-desc">${g.list.length} member${g.sub ? ` · ${esc(g.sub)}` : ''}</p></div>
    <button class="icon-btn" type="button" id="drawer-close" aria-label="Tutup panel">${icon('x')}</button></div><input class="input" id="drawer-q" placeholder="Cari nama, perusahaan, atau peran…" aria-label="Saring daftar member"></div><div class="drawer-body" id="drawer-list"></div>
    <div class="drawer-nav"><span id="drawer-pos" class="kpi-desc"></span><div class="drawer-btns">
      <button class="icon-btn" type="button" data-scroll="top" title="Ke paling atas" aria-label="Ke paling atas">${icon('top')}</button><button class="icon-btn" type="button" data-scroll="bottom" title="Ke paling bawah" aria-label="Ke paling bawah">${icon('bottom')}</button></div></div>`;
  render('');
  $('#drawer-q').addEventListener('input', e => render(e.target.value));
  $('#drawer-list').addEventListener('scroll', drawerPos, { passive: true });
  $$('[data-scroll]', d).forEach(b => b.onclick = () => {
    const l = $('#drawer-list'), step = l.clientHeight * 0.85;
    l.scrollTo({ top: { top: 0, up: l.scrollTop - step, down: l.scrollTop + step, bottom: l.scrollHeight }[b.dataset.scroll], behavior: 'smooth' });
  });
  $('#drawer-close').onclick = closeDrawer;
  d.classList.add('open'); d.setAttribute('aria-hidden', 'false'); $('#drawer-backdrop').classList.add('open');
  if (hasFineHover()) setTimeout(() => $('#drawer-q')?.focus(), 40);
}
const POP = Object.assign(document.createElement('div'), { className: 'pop' });
document.body.appendChild(POP);
let popFor = null, popHide = null;
function showPop(el) {
  const g = GROUPS[el.dataset.pop]; if (!g) return;
  clearTimeout(popHide); popFor = el;
  POP.innerHTML = ttHead(g.title, g.value ?? fmt(g.list.length), g.sub) + ttMembers(g.list, el.dataset.pop, { total: g.total, none: g.none }) + '</div>';
  placePop(el);
}
function placePop(el) {
  POP.classList.add('show');
  const { w: vw, h: vh } = viewSize();
  const floating = getComputedStyle(POP).position !== 'fixed', ox = floating ? scrollX : 0, oy = floating ? scrollY : 0;
  const r = el.getBoundingClientRect(), w = POP.offsetWidth, h = POP.offsetHeight;
  let x = r.right + 12, y = r.top + r.height / 2 - h / 2;
  if (x + w > vw - 8) x = r.left - w - 12;
  if (x < 8) { x = Math.max(8, Math.min(r.left + r.width / 2 - w / 2, vw - w - 8)); y = r.bottom + 10 + h < vh ? r.bottom + 10 : r.top - h - 10; }
  POP.style.left = `${x + ox}px`; POP.style.top = `${Math.max(8, Math.min(y, vh - h - 8)) + oy}px`;
}
let INFO = {};
let iseq = 0;
function info(title, html) { const k = `i${++iseq}`; INFO[k] = { title, html }; return `<button type="button" class="info-btn" data-info="${k}" aria-label="About ${esc(title)}">i</button>`; }
function showInfo(el) {
  const it = INFO[el.dataset.info]; if (!it) return;
  clearTimeout(popHide); popFor = el;
  POP.innerHTML = `<div class="tt"><div class="tt-title c-brand mb-2">${esc(it.title)}</div><div class="info-body">${it.html}</div></div>`;
  placePop(el);
}
function hidePopNow() { clearTimeout(popHide); POP.classList.remove('show'); popFor = null; delete POP.dataset.pinned; }
let lastXY = [0, 0];
document.addEventListener('mousemove', e => { lastXY = [e.clientX, e.clientY]; }, { passive: true });
function hidePopSoon() {
  if (POP.dataset.pinned) return;
  clearTimeout(popHide);
  popHide = setTimeout(() => {
    POP.classList.remove('show'); popFor = null;
    const under = document.elementFromPoint(...lastXY);
    const inf = under?.closest('[data-info]'), el = under?.closest('[data-pop]');
    if (inf) showInfo(inf); else if (el) showPop(el);
  }, 250);
}
document.addEventListener('mouseover', e => {
  if (!hasFineHover()) return;   // di layar sentuh, ketukan tidak boleh memunculkan popover
  const el = e.target.closest('[data-pop]'), inf = e.target.closest('[data-info]');
  if (POP.dataset.pinned) { if (inf || el || e.target.closest('.pop')) clearTimeout(popHide); return; }
  if (inf && inf !== popFor) showInfo(inf);
  else if (el && el !== popFor && !inf) showPop(el);
  else if (el || inf || e.target.closest('.pop')) clearTimeout(popHide);
});
document.addEventListener('mouseout', e => {
  const to = e.relatedTarget;
  if ((e.target.closest('[data-pop]') || e.target.closest('[data-info]') || e.target.closest('.pop')) && !(to && (to.closest?.('.pop') || to.closest?.('[data-pop]') === popFor || to.closest?.('[data-info]') === popFor))) hidePopSoon();
});
addEventListener('scroll', () => { if (!POP.dataset.pinned) { POP.classList.remove('show'); popFor = null; } else if (popFor) placePop(popFor); }, { passive: true });
function drawerPos() {
  const l = $('#drawer-list'), rows = $$('.mrow', l);
  if (!rows.length) { $('#drawer-pos').textContent = ''; return; }
  const rh = rows[0].offsetHeight || 60, first = Math.floor(l.scrollTop / rh) + 1, last = Math.min(rows.length, Math.floor((l.scrollTop + l.clientHeight) / rh));
  $('#drawer-pos').textContent = `${first}–${last} dari ${rows.length}`;
  $('.drawer-nav').classList.toggle('hide', l.scrollHeight <= l.clientHeight + 4);
}
function openSidebar() { $('#sidebar')?.classList.add('open'); $('#sidebar-backdrop')?.classList.add('open'); document.body.classList.add('nav-open'); $('#menu-btn')?.setAttribute('aria-expanded', 'true'); }
function closeSidebar() { $('#sidebar')?.classList.remove('open'); $('#sidebar-backdrop')?.classList.remove('open'); document.body.classList.remove('nav-open'); $('#menu-btn')?.setAttribute('aria-expanded', 'false'); }
$('#sidebar-backdrop')?.addEventListener('click', closeSidebar);
function closeDrawer() {
  const d = $('#drawer');
  const wasOpen = d.classList.contains('open');
  d.classList.remove('open'); d.setAttribute('aria-hidden', 'true'); $('#drawer-backdrop').classList.remove('open');
  if (wasOpen && drawerOpener?.isConnected) { try { drawerOpener.focus(); } catch (_) {} }
  drawerOpener = null;
}
$('#drawer-backdrop').onclick = closeDrawer;
addEventListener('keydown', e => {
  if (e.key === 'Escape') { if (MODAL.classList.contains('open')) { closeModal(); return; } if (closeFilters()) return; if ($('#sidebar')?.classList.contains('open')) { closeSidebar(); return; } closeDrawer(); hidePopNow(); }
  if ((e.key === 'Enter' || e.key === ' ') && e.target.closest?.('[data-pop], [data-same]')) {
    e.preventDefault(); e.target.closest('[data-pop], [data-same]').click();
  }
});
document.addEventListener('click', e => {
  const infoEl = e.target.closest('[data-info]');
  if (infoEl) { e.preventDefault(); e.stopPropagation(); showInfo(infoEl); POP.dataset.pinned = '1'; return; }
  if (POP.dataset.pinned && !e.target.closest('.pop')) hidePopNow();
  const pp = e.target.closest('[data-pop]');
  const pa = e.target.closest('a');
  if (pp && GROUPS[pp.dataset.pop] && (!pa || pa.contains(pp))) { e.preventDefault(); e.stopPropagation(); hidePopNow(); openDrawer(GROUPS[pp.dataset.pop]); return; }
  const g = e.target.closest('[data-group]');
  if (g && GROUPS[g.dataset.group]) { e.preventDefault(); e.stopPropagation(); openDrawer(GROUPS[g.dataset.group]); return; }
  const same = e.target.closest('[data-same]');
  if (same && S.members) {
    const [field, value] = JSON.parse(same.dataset.same);
    openDrawer({ title: value, sub: `Semua member dengan ${same.dataset.label || field} yang sama.`, list: S.members.filter(m => Array.isArray(m[field]) ? m[field].includes(value) : m[field] === value) });
    return;
  }
  const navCard = e.target.closest('[data-href]');
  if (navCard && !e.target.closest('a, button, input, select, textarea, label, details, summary, [data-pop], [data-info], [data-group]')) {
    location.hash = navCard.dataset.href;
  }
});

// label for icon-only buttons (floats above everything, never clipped by the sidebar)
const TIP = Object.assign(document.createElement('div'), { className: 'tip' });
document.body.appendChild(TIP);
const hasFineHover = () => matchMedia('(hover: hover) and (pointer: fine)').matches;
document.addEventListener('mouseover', e => {
  if (!hasFineHover()) { TIP.classList.remove('show'); return; }
  const el = e.target.closest('[data-tip]');
  if (!el) { TIP.classList.remove('show'); return; }
  TIP.textContent = el.dataset.tip; TIP.classList.add('show');
  const { w: vw } = viewSize(), floating = getComputedStyle(TIP).position !== 'fixed';
  const r = el.getBoundingClientRect(), w = TIP.offsetWidth;
  TIP.style.left = `${Math.max(8, Math.min(r.left + r.width / 2 - w / 2, vw - w - 8)) + (floating ? scrollX : 0)}px`;
  TIP.style.top = `${r.bottom + 8 + (floating ? scrollY : 0)}px`;
});
document.addEventListener('click', () => TIP.classList.remove('show'));

// ---------- navigation ----------
const ROUTES = [
  { id: 'overview', label: 'Overview', icon: 'home', group: 'Analytics' },
  { id: 'members', label: 'Members', icon: 'users', group: 'Analytics' },
  { id: 'conversations', label: 'Topics', icon: 'chat', group: 'Analytics' },
  { id: 'events', label: 'Activities', icon: 'calendar', group: 'Analytics' },
  { id: 'report', label: 'Monthly Report', icon: 'file', group: 'Analytics' },
  { id: 'actions', label: 'Action Center', icon: 'inbox', group: 'Operations' },
  { id: 'data', label: 'Data & Sources', icon: 'database', group: 'Operations' },
  { id: 'users', label: 'Users', icon: 'user', group: 'Operations' },
  { id: 'method', label: 'Methodology', icon: 'book', group: 'Reference' },
];
const PUBLIC_PAGES = ['overview', 'events', 'event', 'ev', 'method'];
const REDIRECTS = { meeting: '#/report', outlook: '#/overview', segments: '#/members/segments', tiers: '#/members/tiers', activate: '#/actions/engagement' };
const visibleRoutes = () => ROUTES.filter(r => (r.id !== 'users' || can('users')) && mayOpen(r.id) && (r.id !== 'report' || hasTypes()) && (!window.CV_ANON || PUBLIC_PAGES.includes(r.id)));
function sectionTabs(base, sections, active) {
  return `<nav class="sec-tabs" aria-label="Section views">${sections.map(x => `<a class="sec-tab ${x.id === active ? 'on' : ''}" href="#/${base}${x.id === sections[0].id ? '' : `/${x.id}`}"${x.id === active ? ' aria-current="page"' : ''}>${x.icon ? icon(x.icon) : ''}${esc(x.label)}${x.count != null ? `<span class="count">${x.count}</span>` : ''}</a>`).join('')}</nav>`;
}
async function sectionPage(view, base, title, sections, arg, mySeq) {
  const cur = sections.find(x => x.id === arg) || sections[0];
  view.innerHTML = `${sectionTabs(base, sections, cur.id)}<div id="sec-body"></div>`;
  const tabs = $('.sec-tabs', view), on = tabs && $('.sec-tab.on', tabs);
  if (on) tabs.scrollLeft = on.offsetLeft - tabs.offsetLeft - (tabs.clientWidth - on.offsetWidth) / 2;
  await cur.fn($('#sec-body'), mySeq);
  if (mySeq != null && mySeq !== routeSeq) return;
  setCrumbs([[title, '']]);   // tab setingkat: tanpa panah kembali, judulnya nama seksi
}
async function pageMembersHub(view, arg, mySeq) {
  return sectionPage(view, 'members', 'Members', [
    { id: 'directory', label: 'Directory', icon: 'users', fn: pageMembers },
    ...(hasSheets() ? [{ id: 'status', label: 'Status', icon: 'shield', fn: pageMemberStatus }] : []),
    { id: 'tiers', label: 'Tiers & Engagement', icon: 'layers', fn: pageTiers },
    { id: 'segments', label: 'Segments', icon: 'pie', fn: pageSegments },
    { id: 'shortlist', label: 'Shortlist', icon: 'list', fn: pageShortlist },
  ], arg, mySeq);
}
function parseHash() {
  const p = location.hash.replace(/^#\/?/, '').split('/');
  let arg = null;
  if (p[1]) { try { arg = decodeURIComponent(p[1]); } catch (_) { arg = p[1]; } }
  return { page: p[0] || 'overview', arg };
}
function renderNav(active) {
  let html = '', grp = '';
  for (const r of visibleRoutes()) {
    if (r.group !== grp) { grp = r.group; html += `<div class="nav-group">${esc(grp)}</div>`; }
    const on = active === r.id || (active === 'member' && r.id === 'members') || ((active === 'event' || active === 'ev' || active === 'sheet' || active === 'types') && r.id === 'events');
    html += `<a class="nav-item ${on ? 'active' : ''}" href="#/${r.id}" data-tip="${esc(r.label)}"${on ? ' aria-current="page"' : ''}>${icon(r.icon)}<span>${esc(r.label)}</span></a>`;
  }
  $('#nav').innerHTML = html;
  const showHub = ['super_admin', 'admin', 'community_manager', 'community_officer'].includes(S.user?.role) && !window.CV_ANON && location.hostname !== 'demo.communiverse.id';
  const hubLink = showHub ? `<a class="nav-item hub-back" href="https://app.communiverse.id" data-tip="All Projects">${icon('back')}<span>All Projects</span></a>` : '';
  const roleLabel = ROLE_LABEL[S.user?.role] || S.user?.role || '';
  $('#sidebar-foot').innerHTML = `${hubLink}<div class="user-box"><span class="avatar sm">${esc(initials(S.user?.display_name || S.user?.username || ''))}</span><div class="user-meta grow-min"><div class="mcard-name">${esc(S.user?.display_name || '')}</div><div class="kpi-desc" title="${esc(roleLabel)} · ${esc(S.user?.username || '')}">${esc(roleLabel)}</div></div><button type="button" class="icon-btn" id="logout-btn" data-tip="Log out" aria-label="Log out">${icon('out')}</button></div>
    <div class="ver-line mt-2">v${esc(S.meta?.version || '')}${S.mode === 'client' && S.user?.role !== 'client' ? ' · Client preview' : ''}</div>`;
  $('#logout-btn').onclick = async () => {
    try { await api('/api/logout', { method: 'POST' }); }
    catch (err) { toast(err.message || 'Gagal keluar. Coba lagi.'); return; }
    location.hash = ''; location.reload();
  };
}
function setCrumbs(parts) {
  const back = $('#back-btn');
  if (back) { const parent = parts.length > 1 ? parts[parts.length - 2][1] : null; back.hidden = !parent; back.onclick = () => { location.hash = parent; }; }
  $('#crumbs').innerHTML = parts.map((p, i) => i === parts.length - 1 ? `<b aria-current="page">${esc(p[0])}</b>` : `<a href="${esc(p[1])}">${esc(p[0])}</a>${icon('right', 'i')}`).join('');
  document.title = `${parts[parts.length - 1][0]} · ${ORG.short} · Communiverse`;
}

// An account can be limited to some parts of the app (set on the Users page); the server refuses the rest as well
const SECTION_LABEL = { overview: 'Overview', members: 'Members', conversations: 'Topics', events: 'Activities', report: 'Monthly Report', actions: 'Action Center', data: 'Data & Sources', method: 'Methodology' };
const sectionOf = page => page === 'member' ? 'members' : ['event', 'ev', 'sheet', 'types'].includes(page) ? 'events' : page;
// previewing the Client view (the admin toggle) opens only what a real Client may open; the public demo keeps all its pages
const mayOpen = page => {
  const sec = sectionOf(page);
  if (!SECTION_LABEL[sec]) return true;
  if (S.mode === 'client' && !window.CV_ANON && !CLIENT_SECTIONS.includes(sec)) return false;
  return !S.user?.sections || S.user.sections.includes(sec);
};

let routeSeq = 0;
// Some phone extensions (PopUpOFF, Browsec, uBlock origin) rewrite position: sticky/fixed to absolute. An absolute top bar leaves the
// page flow and covers the first lines of every page, so when that happens the bar goes back into the flow (it just scrolls away).
function guardBars() {
  const bar = $('.topbar');
  if (!bar || (!document.documentElement.classList.contains('flat-bars') && getComputedStyle(bar).position !== 'absolute' && bar.style.position !== 'absolute')) return;
  document.documentElement.classList.add('flat-bars');
  bar.style.removeProperty('position');   // the extension writes it inline with !important, which no stylesheet rule can beat
  if (matchMedia('(min-width: 901px)').matches) $('.sidebar')?.style.removeProperty('position');
  followScroll();
}
// The same extension turns every other position: fixed (side menu, member panel, modals, tooltips, toast, back-to-top) into absolute, which pins
// them to the top of the page instead of the screen. They are moved by the scroll offset instead, through the `translate` property (--sx/--sy).
// (Not the tooltips, info pops and the tour: placePop(), the tooltip code and tourPlace() already add the scroll offset themselves.)
let followOn = false;
function followScroll() {
  if (followOn) return; followOn = true;
  const set = () => { const st = document.documentElement.style; st.setProperty('--sx', `${scrollX}px`); st.setProperty('--sy', `${scrollY}px`); };
  set(); addEventListener('scroll', set, { passive: true }); addEventListener('resize', set);
}
const ROUTE_FNS = { overview: pageOverview, members: pageMembersHub, conversations: pageConversations, member: pageMember, events: pageEvents, event: pageEvent, ev: pageAppEvent, sheet: pageSheetEvent, types: pageEventTypes, report: pageReport, actions: pageActions, data: pageDataHub, users: pageUsers, method: pageMethod };
async function route(opts = {}) {
  guardBars(); setTimeout(guardBars, 700); setTimeout(guardBars, 2500);
  const mySeq = ++routeSeq;
  const { page, arg } = parseHash();
  if (Object.hasOwn(REDIRECTS, page)) { location.replace(REDIRECTS[page]); return; }
  if (!Object.hasOwn(ROUTE_FNS, page)) { location.replace('#/overview'); return; }
  if (!mayOpen(page)) { location.replace('#/' + (Object.keys(SECTION_LABEL).find(mayOpen) || 'overview')); return; }
  if (!opts.keepOverlay) { tourClose(false); closeDrawer(); }
  POP.classList.remove('show'); popFor = null;
  if (page === 'users' && !can('users')) { location.hash = '#/overview'; return; }
  if (window.CV_ANON && !PUBLIC_PAGES.includes(page)) { location.hash = '#/overview'; return; }
  renderNav(page);
  disposeCharts(); GROUPS = {}; INFO = {};
  closeSidebar();
  const view = $('#view');
  view.innerHTML = '<div class="skeleton"></div><div class="grid g4 mt-4"><div class="skeleton"></div><div class="skeleton"></div><div class="skeleton"></div><div class="skeleton"></div></div>';
  try {
    await ROUTE_FNS[page](view, arg, mySeq);
    if (mySeq !== routeSeq) return;
    if (!opts.keepScroll) scrollTo({ top: 0 });
    tourAfterRoute();
  } catch (err) {
    if (mySeq !== routeSeq) return;
    view.innerHTML = empty('Halaman gagal dimuat', esc(err.message), 'alert');
    console.error(err);
  }
}

// People we can name behind each headline number (admin). Only facts from the sources, never inferred.
function known(ms, seg) {
  const l = seg ? ms.filter(m => m.segment === seg) : ms;
  const act = l.filter(m => !m.churn);  // health-score dimensions are measured on members who have not churned
  return {
    all: l, active: l.filter(m => !m.churn), churn: l.filter(m => m.churn), tiered: l.filter(m => m.tier),
    ev1: act.filter(m => m.events >= 1), ev2: act.filter(m => m.events >= 2), wa: act.filter(m => m.wa >= 1),
    union: act.filter(m => m.events >= 1 || m.wa >= 1), engaged: act.filter(m => ['Champion', 'Contributor', 'Engaged'].includes(m.tier)),
    contrib: l.filter(m => m.contributor),
    noev: l.filter(m => !m.churn && !(m.evidence || []).length && m.wa_status?.code !== 'tidak_tercatat'),
    notInGroup: l.filter(m => !m.churn && m.wa_status?.code === 'tidak_tercatat'),
    leftGeneral: l.filter(m => !m.churn && m.wa_status?.code === 'keluar_general'),
  };
}
const eventPeople = (e, which = 'hadir') => {
  const seen = new Set(), out = [];
  const regs = (e.registrants || []).filter(r => which === 'hadir' ? r.attended !== false : which === 'tidak' ? (r.status === 'tidak_hadir' && !r.attended) : true);
  for (const x of [...regs, ...(which === 'tidak' ? [] : e.contributors || [])]) if (x.id && !seen.has(x.id) && S.byId?.[x.id]) { seen.add(x.id); out.push(S.byId[x.id]); }
  return out;
};

// =====================================================================
// RINGKASAN
// =====================================================================
const DIM_TEXT = {
  D1: ['Participation', 'Persentase member aktif yang pernah hadir minimal satu event.'],
  D2: ['Interaction', 'Persentase member aktif yang pernah mengirim minimal satu pesan di grup WhatsApp.'],
  D3: ['Retention', 'Persentase member yang masih bertahan dari semua yang pernah onboard (tidak churn).'],
  D4: ['Repeat engagement', 'Dari member yang pernah hadir event, persentase yang hadir dua kali atau lebih.'],
};
const DIM_COLOR = { D1: 'var(--brand)', D2: 'var(--seg-hr)', D3: 'var(--good)', D4: 'var(--warn)' };
const dimColor = d => DIM_COLOR[d.key] || d.color || 'var(--brand)';

const outNum = v => fmt(v);
function outlookTrend(o) {
  const DIR = { up: ['up', 'Rising'], down: ['down', 'Declining'], flat: ['flat', 'Steady'] };
  const last = o.months[o.months.length - 1].label, now = o.pace[o.pace.length - 1];
  return `<section class="section" id="rp-trend">${sectionHead('Usual Month · Last 6 Months', `Pola ${esc(o.months[0].label)} sampai ${esc(last)}, bukan ramalan. Pakai sebagai pembanding: kalau bulan berjalan jauh di bawah kisaran, berarti perlu tindakan.`)}
    <div class="grid g3">${o.baseline.map(b => kpi({ label: b.label, value: outNum(b.typical), delta: { dir: DIR[b.direction][0], text: DIR[b.direction][1] },
      desc: `Kisaran ${outNum(b.low)}–${outNum(b.high)}. Rata-rata 3 bulan terakhir ${outNum(b.recent)}, sebelumnya ${outNum(b.before)}.` })).join('')}</div>
    <div class="mt-3">${table([{ t: 'Month' }, { t: 'New members', r: true }, { t: 'Left', r: true }, { t: 'Sent a message', r: true }, { t: 'Messages', r: true }, { t: 'Activities', r: true }, { t: 'Attended', r: true }, { t: 'Health Score', r: true }],
      o.months.map(m => [esc(m.label), m.new, m.churn, m.talkers, outNum(m.messages), m.events, m.attendees, outNum(m.chs)]))}</div>
    <p class="kpi-desc mt-2">Semua bulan di sini dihitung ulang dengan cara yang sama. ${o.partial ? `Chat bulan berjalan hanya sampai ${now.days} ${esc(o.partial.label.split(' (')[0])}. ` : ''}Daftar churn terakhir tercatat ${esc(o.churn_until || '—')}, jadi bulan sesudahnya belum bisa dinilai.</p></section>`;
}
function outlookPace(o) {
  if (!o.partial) return '';
  const now = o.pace[o.pace.length - 1], past = o.pace.slice(0, -1);
  const mid = key => { const v = past.map(x => x[key]).sort((a, b) => a - b); return (v[Math.floor((v.length - 1) / 2)] + v[Math.ceil((v.length - 1) / 2)]) / 2; };
  return `<section class="section" id="ov-pace">${sectionHead(`${esc(o.partial.label)}: Pace So Far`, `Chat ${o.partial.days} hari pertama dibandingkan ${o.partial.days} hari pertama bulan-bulan sebelumnya (tanpa tim internal).`)}
    <div class="grid g2">${kpi({ label: `Messages, first ${o.partial.days} days`, value: outNum(now.messages), desc: `Biasanya sekitar ${outNum(mid('messages'))}.` })}${kpi({ label: `People who wrote, first ${o.partial.days} days`, value: outNum(now.senders), desc: `Biasanya sekitar ${outNum(mid('senders'))}.` })}</div></section>`;
}
// fills a placeholder after the page is drawn; a page the account may not read the figures for simply stays without the block
async function outlookInto(sel, build) {
  try {
    const o = await api('/api/outlook');
    const box = $(sel);
    if (box && o.months.length) box.innerHTML = build(o);
  } catch { /* the block is optional */ }
}

const uniqMembers = list => {
  const seen = new Set(), out = [];
  for (const m of list) if (m?.id && !seen.has(m.id)) { seen.add(m.id); out.push(m); }
  return out;
};

async function pageOverview(view, _arg, mySeq) {
  const [o, ms, evRes, seRes] = await Promise.all([
    api('/api/overview'),
    members(),
    api('/api/events').catch(() => ({ events: [] })),
    hasSheets() ? sheetEvents().catch(() => ({ events: [] })) : Promise.resolve({ events: [] }),
  ]);
  if (mySeq != null && mySeq !== routeSeq) return;
  const r = o.report;
  setCrumbs([['Overview', '#/overview']]);
  if (!r) { view.innerHTML = empty('Belum ada laporan bulanan', 'Data laporan bulanan belum tersedia untuk periode ini.'); return; }
  if (!ms.length) {
    view.innerHTML = `${pageHead('Overview', `${esc(ORG.short)} Community Overview`, `Halaman ini terisi setelah data ${esc(ORG.name)} masuk.`)}${can('import') && mayOpen('data')
      ? empty('Belum ada data', 'Buka Data & Sources lalu unggah berurutan: daftar member, export chat WhatsApp, kemudian absensi event.') + `<p class="text-center mt-3"><a class="link" href="#/data/quality">Buka Data &amp; Sources ${icon('right')}</a></p>`
      : empty('Data sedang disiapkan', 'Tim Communiverse sedang memasukkan data komunitas.')}`;
    return;
  }
  const next = (seRes.events || []).filter(e => e.upcoming);
  const evs = evRes.events || [];
  const K = known(ms);
  const c = r.chs, hasPrev = c.prev != null && r.prev_label && r.prev_label !== '—';
  const delta = hasPrev ? +(c.value - c.prev).toFixed(1) : null;
  const deltaDir = delta > 0 ? 'up' : delta < 0 ? 'down' : 'flat';
  const deltaArrow = deltaDir === 'up' ? '▲' : deltaDir === 'down' ? '▼' : '•';
  const d3 = r.dimensions.find(d => d.key === 'D3');
  const tiersTotal = r.tiers.reduce((s, t) => s + segSum(t), 0);
  const engagedPlus = r.tiers.filter(t => ['Champion', 'Contributor', 'Engaged'].includes(t.name)).reduce((s, t) => s + segSum(t), 0);
  const period = r.period;
  const ma = Object.fromEntries(r.month_activity.map(x => [x.label, x]));
  const churnNow = (o.churned || []).filter(x => x.date && x.date.startsWith(period)).map(x => S.byId?.[x.id] || { id: x.id, name: x.name, segment: x.segment });
  const regNow = ms.filter(m => m.join_month === period);
  const talkNow = ms.filter(m => !m.churn && (m.wa_months?.[period] || 0) > 0);
  const attNow = uniqMembers(evs.filter(e => e.date.startsWith(period)).flatMap(e => eventPeople(e, 'hadir')));
  const hasPrevBase = r.prev_label && r.prev_label !== '—' && r.segment_total.prev > 0;
  S.noevCount = K.noev.length || null;
  const IX = overviewInfo(r, K, ma, regNow, churnNow, tiersTotal, engagedPlus, ms, evs);

  view.innerHTML = `
  ${pageHead(`Report · ${esc(r.label)}`, `${esc(ORG.short)} Community Overview`, `Ringkasan performa komunitas ${esc(ORG.name)} periode ${esc(r.label)}.`)}

  ${next.length ? `<div class="mb-4">${callout(`<strong>Next event:</strong> ${next.map(e => `<a class="link" href="#/sheet/${esc(e.gid)}">${esc(e.name)}</a> · ${tgl(e.date)} · ${e.rows} pendaftar`).join(' &nbsp;|&nbsp; ')}`)}</div>` : ''}
  <div class="hero">
    <div><div id="g-chs" class="chart short"></div></div>
    <div>
      <div class="row-wrap"><span class="status-chip">${icon('heart')}${esc(c.status)}</span>${hasPrev ? `<span class="delta ${deltaDir}">${deltaArrow} ${delta > 0 ? '+' : ''}${delta} pts vs ${esc(r.prev_label)}</span>` : ''}</div>
      <h2 class="mt-3 row-flex">Community Health Score ${info('Community Health Score', IX.chs)}</h2>
      <p class="lead mt-2">Skor 0–100 yang merangkum empat hal: <strong>partisipasi event, interaksi WhatsApp, retensi, dan keterlibatan berulang</strong>.${c.desc ? ` ${esc(c.desc)}` : ''}</p>
      <div class="grid g3 mt-4">
        <div class="card flat p-3"><div class="kpi-desc card-i">Engagement Rate ${info('Engagement Rate', IX.er)}</div><div class="kpi-value num has-pop" ${pop('Engagement Rate', `${r.er.value}%`, 'Member aktif yang pernah kirim pesan WA atau hadir event.', K.union, r.er.num)}>${r.er.value}%</div><div class="kpi-desc">${r.er.num} dari ${r.er.den} member aktif pernah aktif di WA atau event</div></div>
        <div class="card flat p-3"><div class="kpi-desc card-i">Active members ${info('Active members', IX.active)}</div><div class="kpi-value num has-pop" ${pop('Active members', fmt(r.segment_total.now), `Basis ${r.segment_total.now} member aktif; database registrasi mencatat ${K.active.length} member eligible yang belum churn.`, K.active)}>${fmt(r.segment_total.now)}</div><div class="kpi-desc">${hasPrevBase ? `${r.segment_total.now > r.segment_total.prev ? 'Naik dari' : r.segment_total.now < r.segment_total.prev ? 'Turun dari' : 'Sama dengan'} ${fmt(r.segment_total.prev)} di ${esc(r.prev_label)}` : 'Total member aktif periode ini'}</div></div>
        <div class="card flat p-3"><div class="kpi-desc card-i">Retention ${info('Retention', IX.ret)}</div><div class="kpi-value num has-pop" ${pop('Churned', `${K.churn.length} orang`, 'Retensi dihitung dari member yang tidak churn. Ini daftar yang keluar.', K.churn)}>${d3.value}%</div><div class="kpi-desc">${esc(d3.detail[0])}</div></div>
      </div>
      ${mayOpen('method') ? `<a class="link mt-3" href="#/method">How this score is calculated ${icon('right')}</a>` : ''}
    </div>
  </div>

  <section class="section">
    ${sectionHead(`Activity in ${BULAN_FULL[+period.slice(5) - 1]}`, 'Aktivitas komunitas selama bulan ini.')}
    <div class="grid g4">
      ${kpi({ label: 'New members', info: info('New members', IX.month['Member baru']), value: ma['Member baru']?.value ?? '—', pop: pop('Eligible registrations this month', fmt(regNow.length), `Laporan mencatat ${ma['Member baru']?.value} member baru; database mencatat ${regNow.length} registrasi eligible bulan ini.`, regNow), ico: 'users', color: 'var(--good)', desc: esc((ma['Member baru']?.detail || []).join(' · ')), extra: admin() && regNow.length ? `<div class="kpi-desc mt-2">${regNow.length} registrasi eligible bulan ini di database:</div>${avatarStack(regNow)}` : '' })}
      ${kpi({ label: 'Churn', info: info('Churn', IX.month['Churn']), value: ma['Churn']?.value ?? '—', pop: pop('Churn this month', fmt(churnNow.length), 'Member yang keluar dari komunitas bulan ini.', churnNow, ma['Churn']?.value), ico: 'out', color: 'var(--bad)', desc: esc((ma['Churn']?.detail || []).join(' · ')), extra: avatarStack(churnNow) })}
      ${kpi({ label: 'Members messaging', info: info('Members messaging', IX.month['Member kirim pesan']), value: ma['Member kirim pesan']?.value ?? '—', pop: pop('Members messaging this month', ma['Member kirim pesan']?.value, 'Pengirim pesan WhatsApp bulan ini.', talkNow, ma['Member kirim pesan']?.value, 'Daftar pengirim per bulan tersedia setelah export chat WhatsApp diimpor di Data & Sources.'), ico: 'chat', desc: esc((ma['Member kirim pesan']?.detail || []).join(' · ')) })}
      ${kpi({ label: 'Members attending activities', info: info('Members attending activities', IX.month['Member hadir event']), value: ma['Member hadir event']?.value ?? '—', pop: pop('Members attending this month', ma['Member hadir event']?.value, 'Member yang tercatat hadir di event bulan ini.', attNow, ma['Member hadir event']?.value), ico: 'calendar', color: 'var(--warn)', desc: esc((ma['Member hadir event']?.detail || []).join(' · ')) })}
    </div>
  </section>

  <div id="ov-pace-box"></div>

  <section class="section">
    ${sectionHead('Four Health Dimensions', 'Empat dimensi pembentuk Community Health Score.', mayOpen('method') ? `<a class="link" href="#/method">See formula ${icon('right')}</a>` : '')}
    <div class="grid g4">${r.dimensions.map(d => `<div class="card dim-card">
      <div class="dim-top"><span class="dim-key">${d.key} · ${esc(DIM_TEXT[d.key]?.[0] || d.name)}</span>${info(`${d.key} · ${DIM_TEXT[d.key]?.[0] || d.name}`, IX.dim[d.key])}</div>
      <div class="dim-mid"><div class="dim-val num has-pop" style="color:${dimColor(d)}" ${dimPop(d, K)}>${d.value}%</div><span class="weight-chip">Weight ${Math.round(d.weight * 100)}%</span></div>${bar(d.value, 100, dimColor(d))}
      <p>${esc(DIM_TEXT[d.key]?.[1] || '')}</p><div class="kpi-desc dim-detail mt-2">${d.detail.map(x => `<div>${esc(x)}</div>`).join('')}</div></div>`).join('')}</div>
  </section>

  <section class="section">
    ${sectionHead('Member Tier Distribution', `Distribusi tier berdasarkan poin aktivitas. Saat ini ${engagedPlus} member (${pct(engagedPlus, tiersTotal)}) berada di tier Engaged ke atas.`, admin() ? `<a class="link" href="#/members/tiers">Tier details ${icon('right')}</a>` : '')}
    <div class="grid g-side">
      <div class="card"><div class="card-head"><div><div class="card-title">Members per tier and segment</div><div class="card-sub">Total ${fmt(tiersTotal)} member aktif</div></div>${info('Tier distribution', IX.tiers)}</div><div id="c-tiers" class="chart"></div>
        <div class="legend">${SEGMENTS.map(s => `<span><i style="background:${T().seg[s]}"></i>${esc(s)}</span>`).join('')}</div></div>
      <div class="card"><div class="card-head"><div><div class="card-title">Change vs ${esc(r.prev_label)}</div><div class="card-sub">Selisih jumlah member di setiap tier</div></div>${info('Tier change', IX.shift)}</div>
        ${r.tiers.map(t => { const now = segSum(t), d = now - t.prev; return `<div class="mrow cursor-default" ${pop(`Tier ${t.name}`, fmt(now), `${t.criteria} poin · ${esc(r.prev_label)}: ${t.prev}`, ms.filter(m => !m.churn && m.tier === t.name), now)}><div class="grow">${tierChip(t.name)}<div class="kpi-desc mt-1">${esc(t.criteria)} pts</div></div><div class="num fw-600 c-muted">${t.prev} → <span class="c-ink">${now}</span></div><span class="delta ${d > 0 ? (t.name === 'Passive' ? 'down' : 'up') : d < 0 ? (t.name === 'Passive' ? 'up' : 'down') : 'flat'}">${d > 0 ? '+' : ''}${d}</span></div>`; }).join('')}
      </div>
    </div>
    ${admin() && r.top_members.some(t => t.id) ? `<h3 class="sub-title">Top Champions &amp; Contributors</h3><div class="grid g4">${r.top_members.filter(t => t.id).map(t => { const m = S.byId?.[t.id] || { id: t.id, name: t.name, segment: t.segment }; return memberCard({ ...m, tier: t.tier, score: t.score, events: t.events, wa: t.wa }); }).join('')}</div>` : ''}
  </section>

  ${o.history ? `<section class="section">
    ${sectionHead(`Monthly Trend ${info('Monthly trend', 'Angka dihitung otomatis per bulan dari data Google Spreadsheets dan export chat WhatsApp.')}`, 'Perkembangan kesehatan dan jumlah member dari bulan ke bulan secara otomatis dari data terbaru.')}
    <div class="grid g2">
      <div class="card"><div class="card-head"><div><div class="card-title">Community Health Score</div><div class="card-sub">Score per month (0–100)</div></div></div><div id="c-trend-chs" class="chart short"></div></div>
      <div class="card"><div class="card-head"><div><div class="card-title">Member count</div><div class="card-sub">Member existing dan pendaftar eligible per bulan</div></div></div><div id="c-trend-mem" class="chart short"></div><div class="legend"><span><i style="background:${T().brand}"></i>Existing member</span><span><i style="background:${T().tier[3]}"></i>Eligible</span></div></div>
    </div>
    <div class="card mt-4"><div class="card-head"><div><div class="card-title">Tier composition per month</div><div class="card-sub">Persentase member di setiap tier</div></div></div><div id="c-trend-tier" class="chart"></div><div class="legend">${TIERS.map((x, i) => `<span><i style="background:${T().tier[i]}"></i>${x}</span>`).join('')}</div></div>
  </section>` : ''}

  <section class="section">
    ${sectionHead('Member Growth', 'Pertumbuhan member baru yang lolos seleksi per bulan.')}
    <div class="card"><div class="card-head"><div><div class="card-title">Eligible registrations per month</div><div class="card-sub">Split by segment</div></div>${info('Member growth', IX.growth)}</div><div id="c-growth" class="chart"></div><div class="legend">${SEGMENTS.map(s => `<span><i style="background:${T().seg[s]}"></i>${esc(s)}</span>`).join('')}</div></div>
    ${o.targets ? `<h3 class="sub-title">Targets</h3><div class="grid g4">${o.targets.items.map(x => { const p = x.actual / x.target * 100; return `<div class="card"><div class="kpi-label card-i">${icon('target')}${esc(x.name)}<span class="info-wrap">${info(x.name, IX.target(x))}</span></div><div class="kpi-value num has-pop" ${targetPop(x, ms, evs)}>${fmt(x.actual)}<small>/ ${fmt(x.target)}</small></div>${bar(p, 100, p >= 100 ? 'var(--good)' : 'var(--brand)')}<div class="meter-row"><span>${p >= 100 ? 'Target achieved' : 'In progress'}</span><span>${Math.round(p)}%</span></div></div>`; }).join('')}</div>` : ''}
  </section>

  <section class="section">
    ${sectionHead('Segment Health', KULA ? /*own<*/`${esc(ORG.short)} dikelola dalam tiga segmen profesional, masing-masing dengan Community Officer sendiri.`/*>own*/ : `Perbandingan antar segmen ${esc(ORG.short)}.`, `<a class="link" href="#/members/segments">Compare segments ${icon('right')}</a>`)}
    <div class="grid g3">${r.segments.map(s => segmentCard(s, ms)).join('')}</div>
  </section>

  <section class="section">
    ${sectionHead(`Activities · ${esc(r.label)}`, 'Event yang diselenggarakan bulan ini dan tingkat kehadirannya.', `<a class="link" href="#/events">All activities ${icon('right')}</a>`)}
    <div class="grid g3">${evs.filter(e => e.date.startsWith(period)).map(eventCard).join('')}</div>
  </section>

  ${admin() && o.churned?.length ? `<section class="section">
    ${sectionHead(`Who Left the Community ${info('Churn', IX.churn)}`, `${o.churned.length} member tercatat churn. Klik nama untuk melihat riwayat lengkapnya.`)}
    <div class="card p-2"><div class="grid g3">${[...o.churned].sort((a, b) => (b.date || '').localeCompare(a.date || '')).map(x => { const m = S.byId?.[x.id] || { id: x.id, name: x.name, segment: x.segment }; return x.id ? memberRow(m, `<div class="text-right"><span class="chip bad">${tgl(x.date)}</span><div class="kpi-desc mt-1">${esc(x.segment || '')}</div></div>`) : ''; }).join('')}</div></div>
  </section>` : ''}

`;
  outlookInto('#ov-pace-box', outlookPace);

  // CHS gauge
  const t = T();
  mountChart($('#g-chs'), { series: [{ type: 'gauge', startAngle: 210, endAngle: -30, min: 0, max: 100, radius: '95%', center: ['50%', '58%'],
    progress: { show: true, width: 18, roundCap: true, itemStyle: { color: t.brand } }, axisLine: { roundCap: true, lineStyle: { width: 18, color: [[1, t.surface3]] } },
    axisTick: { show: false }, splitLine: { show: false }, axisLabel: { show: false }, pointer: { show: false }, anchor: { show: false },
    title: { offsetCenter: [0, '42%'], color: t.muted, fontSize: 12, fontWeight: 600 },
    detail: { offsetCenter: [0, '-2%'], valueAnimation: true, formatter: '{value}', color: t.ink, fontSize: 48, fontWeight: 600, fontFamily: 'Plus Jakarta Sans' },
    data: [{ value: c.value, name: 'of 100' }] }],
    tooltip: richTooltip(() => `<div class="tt"><div class="tt-title mb-2">Community Health Score ${c.value}</div>${r.dimensions.map(d => `<div class="tt-row"><span><i class="tt-key" style="background:${dimColor(d)}"></i>${d.key} ${esc(DIM_TEXT[d.key]?.[0] || '')}</span><b>${(d.value * d.weight).toFixed(1)}</b></div>`).join('')}<div class="tt-sub mt-2">${hasFineHover() ? 'Arahkan kursor ke' : 'Ketuk'} angka tiap dimensi di bawah untuk melihat siapa orangnya.</div></div>`) });

  tierChart($('#c-tiers'), r, ms);
  growthChart($('#c-growth'), ms, o.monthly_growth);
  if (o.history) trendCharts(o.history, o.monthly_people);
}

function trendCharts(h, people) {
  const t = T(), M = h.months, labels = M.map(m => m.label), trendKeys = {};
  const chsVals = M.map(m => m.chs).filter(v => v != null);
  const chsMin = chsVals.length ? Math.max(0, Math.floor((Math.min(...chsVals) - 5) / 5) * 5) : 0;
  const chsMax = chsVals.length ? Math.min(100, Math.ceil((Math.max(...chsVals) + 5) / 5) * 5) : 100;
  const memVals = M.flatMap(m => [m.existing, m.eligible]).filter(v => v != null);
  const memMin = memVals.length ? Math.max(0, Math.floor((Math.min(...memVals) - 30) / 50) * 50) : 0;
  mountChart($('#c-trend-chs'), baseOpt({ grid: { left: 8, right: 24, top: 24, bottom: 8, containLabel: true },
    tooltip: richTooltip(ps => { const m = M[(Array.isArray(ps) ? ps[0] : ps).dataIndex]; return ttHead(m.label, m.chs ?? '—', 'Dihitung dari Google Spreadsheets + WhatsApp') + `<div class="tt-none">Skor ini gabungan empat dimensi, bukan hitungan orang. Siapa di balik tiap dimensi ada di kartu D1–D4 dan grafik komposisi tier di bawah.</div></div>`; }, 'axis'),
    xAxis: axisCat(labels), yAxis: axisVal({ min: chsMin, max: chsMax }),
    series: [{ type: 'line', connectNulls: false, symbolSize: 8, lineStyle: { width: 2, color: t.brand }, itemStyle: { color: t.brand }, label: { show: true, position: 'top', color: t.ink, fontWeight: 600 }, data: M.map(m => m.chs) }] }));
  mountChart($('#c-trend-mem'), baseOpt({ grid: { left: 8, right: 24, top: 24, bottom: 8, containLabel: true },
    tooltip: richTooltip(ps => { const m = M[(Array.isArray(ps) ? ps[0] : ps).dataIndex]; const l = (people?.[m.period]?.registered || []).map(i => S.byId?.[i]).filter(Boolean); const k = trendKeys[`reg${m.period}`] ||= group(`Members up to ${m.label}`, 'Eligible, terdaftar s/d akhir bulan, belum churn.', l); return ttHead(m.label, `${m.existing} members`, `Eligible ${m.eligible} · churn ${m.churned} · retensi ${m.retention_pct}%`) + (admin() ? `<div class="tt-sub mt-2">Member eligible terdaftar s/d akhir bulan</div>${ttMembers(l, k)}` : '') + '</div>'; }, 'axis'),
    xAxis: axisCat(labels), yAxis: axisVal({ min: memMin }),
    series: [{ name: 'Existing', type: 'line', symbolSize: 8, lineStyle: { width: 2, color: t.brand }, itemStyle: { color: t.brand }, label: { show: true, position: 'top', color: t.ink, fontWeight: 600 }, data: M.map(m => m.existing) },
      { name: 'Eligible', type: 'line', symbolSize: 6, lineStyle: { width: 2, color: t.tier[3], type: 'dashed' }, itemStyle: { color: t.tier[3] }, data: M.map(m => m.eligible) }] }));
  mountChart($('#c-trend-tier'), baseOpt({
    cvNilai: p => `${M[p.dataIndex].tiers[TIERS.indexOf(p.seriesName)]} (${p.value}%)`,
    tooltip: richTooltip(p => { const m = M[p.dataIndex], tot = m.tiers.reduce((a, b) => a + b, 0), tier = p.seriesName, i = TIERS.indexOf(tier);
      const l = (people?.[m.period]?.tiers?.[tier] || []).map(x => S.byId?.[x]).filter(Boolean);
      const k = trendKeys[`${m.period}${tier}`] ||= group(`${tier} · ${m.label}`, 'Tier dihitung dari poin kumulatif s/d akhir bulan.', l);
      return ttHead(`${tier} · ${m.label}`, `${m.tiers[i]} (${pct(m.tiers[i], tot)})`, `${m.label}: ${m.tiers[i]} dari ${tot} member aktif`) + (admin() ? `<div class="tt-sub mt-2">Posisi akhir ${esc(m.label)}</div>${ttMembers(l, k)}` : '') + '</div>'; }),
    xAxis: axisCat(M.map(m => m.label)), yAxis: axisVal({ max: 100, axisLabel: { formatter: '{value}%', color: t.muted } }),
    series: TIERS.map((x, i) => ({ name: x, type: 'bar', stack: 'tier', barMaxWidth: 48, itemStyle: { color: t.tier[i], borderColor: t.surface, borderWidth: 1 }, data: M.map(m => { const tot = m.tiers.reduce((a, b) => a + b, 0); return tot ? +(m.tiers[i] / tot * 100).toFixed(1) : 0; }) })).reverse() }),
    p => { const m = M[p.dataIndex], tier = p.seriesName; const l = (people?.[m.period]?.tiers?.[tier] || []).map(x => S.byId?.[x]).filter(Boolean); const k = trendKeys[`${m.period}${tier}`] ||= group(`${tier} · ${m.label}`, 'Tier dihitung dari poin kumulatif s/d akhir bulan.', l); if (admin()) openDrawer(GROUPS[k]); });
}

function dimPop(d, K) {
  const n = d.detail.join(' ').match(/\d[\d,]*/)?.[0]?.replace(/,/g, '');
  const map = {
    D1: ['Participation (≥1 activity)', K.ev1, 'Member aktif yang pernah hadir minimal satu event.'],
    D2: ['Interaction (≥1 WA message)', K.wa, 'Member aktif yang pernah mengirim pesan di grup.'],
    D3: ['Retention (churned list)', K.churn, 'Retensi = 1 − churn. Ini daftar member yang keluar.'],
    D4: ['Repeat engagement (≥2 activities)', K.ev2, 'Member yang hadir dua kali atau lebih.'],
  }[d.key];
  if (!map) return '';
  return pop(map[0], d.key === 'D3' ? `${K.churn.length} orang` : `${n ? fmt(+n) : ''} orang`, map[2], map[1], d.key === 'D3' ? undefined : (n ? +n : undefined));
}
function targetPop(x, ms, evs) {
  if (/contrib/i.test(x.name)) return pop(x.name, `${x.actual} / ${x.target}`, 'Member yang pernah menjadi MC, speaker, atau moderator.', ms.filter(m => m.contributor), x.actual);
  if (/growth/i.test(x.name)) { const l = ms.filter(m => !m.churn); return pop(x.name, `${x.actual} / ${x.target}`, `Target pertumbuhan member; database mencatat ${l.length} member aktif.`, l); }
  if (/participant/i.test(x.name)) { const ppl = uniqMembers(evs.flatMap(e => eventPeople(e, 'hadir'))); return pop(x.name, `${x.actual} / ${x.target}`, 'Peserta event yang teridentifikasi.', ppl, x.actual); }
  if (/wa|chat|messag|interak/i.test(x.name)) return pop(x.name, `${fmt(x.actual)} / ${fmt(x.target)}`, 'Jumlah interaksi (pesan) di grup WhatsApp.', [], undefined, 'Angka ini menghitung pesan, bukan orang.');
  return pop(x.name, `${fmt(x.actual)} / ${fmt(x.target)}`, 'Capaian terhadap target periode ini.', [], undefined, NO_NAMES);
}

function segmentCard(s, ms) {
  const t = T(); const col = t.seg[s.name];
  const list = ms.filter(m => m.segment === s.name && !m.churn);
  const K = known(ms, s.name);
  const act = Math.round(s.now);
  const est = v => Math.round(act * v / 100);
  const g = admin() ? group(`${s.name} segment`, 'Member eligible yang belum tercatat churn.', list) : null;
  const churnSpan = s.churn > 0 ? `<span class="c-bad fw-600">−${s.churn} churn</span>` : `<span class="c-muted">0 churn</span>`;
  return `<div class="card segcard" style="--c:${col}"><div class="card-head"><div><div class="card-title">${esc(s.name)}</div><div class="card-sub">${s.share}% dari member aktif</div></div><div class="row-flex">${segChip(s.name)}${segInfo(s)}</div></div>
    <div class="big num">${fmt(s.now)}</div><div class="kpi-desc">member aktif · <span class="c-good fw-600">+${s.new} baru</span> · ${churnSpan} bulan ini</div>
    <div class="stat-list">
      <div class="has-pop" ${pop(`${s.name} · attended an activity`, `${s.event_pct}%`, `Sekitar ${est(s.event_pct)} dari ${act} member aktif.`, K.ev1, est(s.event_pct))}><div class="meter-row"><span>Attended an activity</span><span>${s.event_pct}%</span></div>${bar(s.event_pct, 100, col, true)}</div>
      <div class="has-pop" ${pop(`${s.name} · sent a WA message`, `${s.wa_pct}%`, `Sekitar ${est(s.wa_pct)} dari ${act} member aktif.`, K.wa, est(s.wa_pct))}><div class="meter-row"><span>Sent a WA message</span><span>${s.wa_pct}%</span></div>${bar(s.wa_pct, 100, col, true)}</div>
      <div class="has-pop" ${pop(`${s.name} · Engaged or higher`, `${s.engaged_n} orang`, 'Tier Engaged, Contributor, dan Champion.', K.engaged, s.engaged_n)}><div class="meter-row"><span>Engaged or higher</span><span>${s.engaged_n} orang (${s.engaged_pct}%)</span></div>${bar(s.engaged_pct, 100, col, true)}</div>
      <div class="has-pop" ${pop(`${s.name} · never active`, `${s.silent_pct}%`, `Laporan: sekitar ${est(s.silent_pct)} member belum pernah aktif. Daftar ini berisi ${K.noev.length} member yang belum punya catatan aktivitas apa pun.`, K.noev, est(s.silent_pct), noevNote())}><div class="meter-row"><span>Never active (silent)</span><span>${s.silent_pct}%</span></div>${bar(s.silent_pct, 100, 'var(--muted)', true)}</div>
    </div>${g ? `<button type="button" class="link mt-3" data-group="${g}">View ${list.length} members ${icon('right')}</button>` : ''}</div>`;
}

function eventCard(e) {
  const sr = e.reg ? Math.min(100, e.att / e.reg * 100) : 0;
  const R = e.registrants || [], noCol = R.length && R.every(r => r.attended === null);
  const when = tgl(e.actual_date || e.date), miss = Math.max(0, e.reg - e.att);
  const stat = (label, value, title, sub, list, none, muted) => `<div class="ev-stat ${admin() ? 'has-pop' : ''}" ${pop(`${e.name} · ${title}`, `${value} ${title.toLowerCase()}`, sub, list, value, none)}><div class="kpi-desc">${label}</div><b class="num${muted ? ' c-muted' : ''}">${value}</b></div>`;
  return `<div class="card click" data-href="#/event/${e.i}"><div class="card-head"><div><a class="card-title" href="#/event/${e.i}">${esc(e.name)}</a><div class="card-sub">${when}${e.date_note ? ' · tanggal dikoreksi' : ''}</div></div><div class="row-flex">${eventInfo(e)}<span class="kpi-ico">${icon('calendar')}</span></div></div>
    <div class="ev-stats">
      ${stat('Registered', e.reg, 'Registrants', `${when} · member yang mendaftar (non-member tidak ditampilkan).`, eventPeople(e, 'semua'))}
      ${stat('Attended', e.att, 'Attended', `${when} · member yang tercatat hadir (non-member tidak ditampilkan).`, eventPeople(e, 'hadir'))}
      ${stat('Absent', miss, 'Absent', `${when} · member yang mendaftar tapi tidak datang.`, noCol ? [] : eventPeople(e, 'tidak'), noCol ? 'Tab event ini tidak punya kolom kehadiran, jadi yang tidak hadir tidak bisa diketahui.' : undefined, true)}
    </div>
    ${bar(sr, 100, sr >= 70 ? 'var(--good)' : sr >= 40 ? 'var(--warn)' : 'var(--bad)')}<div class="meter-row"><span>Attendance rate</span><span>${e.reg ? `${Math.round(sr)}%` : '—'}</span></div></div>`;
}

function tierChart(el, r, ms) {
  const t = T();
  const rev = [...r.tiers].reverse();
  const cats = rev.map(x => x.name);
  const series = SEGMENTS.map(seg => ({
    name: seg, type: 'bar', stack: 'tier', barWidth: 24, itemStyle: { color: t.seg[seg], borderColor: t.surface, borderWidth: 2, borderRadius: 4 },
    emphasis: { focus: 'none', itemStyle: { opacity: 0.85 } },
    data: rev.map(x => x[seg]),
  }));
  const totals = rev.map(x => segSum(x));
  series.push({ type: 'bar', stack: 'tier', data: totals.map(() => 0), label: { show: true, position: 'right', formatter: p => fmt(totals[p.dataIndex]), color: t.ink, fontWeight: 600, fontSize: 13 }, tooltip: { show: false }, silent: true });
  const keyOf = {};
  const openTierSeg = (tier, seg) => {
    const list = ms.filter(m => m.tier === tier && m.segment === seg && !m.churn);
    const k = keyOf[`${tier}|${seg}`] ||= group(`${tier} · ${seg}`, `${list.length} member aktif di blok ini.`, list);
    return { k, list };
  };
  mountChart(el, baseOpt({
    grid: { left: 8, right: 48, top: 8, bottom: 8, containLabel: true },
    tooltip: richTooltip(p => {
      const tier = cats[p.dataIndex], seg = p.seriesName, n = p.value;
      const { k, list } = openTierSeg(tier, seg);
      const crit = rev[p.dataIndex]?.criteria || `${TIER_MIN[tier]}+`;
      return ttHead(`${tier} · ${seg}`, fmt(n), `${pct(n, totals[p.dataIndex], 0)} dari tier ${tier} · kriteria ${crit} poin`) + ttMembers(list, k, { total: n }) + '</div>';
    }),
    xAxis: axisVal({ show: false }), yAxis: axisCat(cats), series,
  }), p => { if (!admin() || p.seriesType !== 'bar' || !p.seriesName) return; const { k } = openTierSeg(cats[p.dataIndex], p.seriesName); openDrawer(GROUPS[k]); });
}

function growthChart(el, ms) {
  const t = T();
  const rawMonths = [...new Set(ms.map(m => m.join_month).filter(x => /^\d{4}-\d{2}$/.test(x)))].sort();
  const months = [];
  if (rawMonths.length) {
    let [y, m] = rawMonths[0].split('-').map(Number);
    const last = rawMonths[rawMonths.length - 1];
    while (`${y}-${String(m).padStart(2, '0')}` <= last && months.length < 60) {
      months.push(`${y}-${String(m).padStart(2, '0')}`);
      if (++m > 12) { m = 1; y++; }
    }
  }
  const listOf = (mo, seg) => ms.filter(m => m.join_month === mo && m.segment === seg);
  const valueOf = (mo, seg) => listOf(mo, seg).length;
  const keys = {};
  mountChart(el, baseOpt({
    tooltip: richTooltip(p => {
      const mo = months[p.dataIndex], seg = p.seriesName, list = listOf(mo, seg);
      const k = keys[`${mo}|${seg}`] ||= group(`${seg} · ${monthLabel(mo)}`, 'Mendaftar dan lolos seleksi pada bulan ini.', list);
      const total = SEGMENTS.reduce((s, x) => s + valueOf(mo, x), 0);
      return ttHead(`${seg} · ${monthLabel(mo)}`, fmt(p.value), `Total bulan ini ${total} member`) + ttMembers(list, k) + '</div>';
    }),
    xAxis: axisCat(months.map(monthLabel)), yAxis: axisVal(),
    series: SEGMENTS.map(seg => ({ name: seg, type: 'bar', stack: 'g', barMaxWidth: 32, itemStyle: { color: t.seg[seg], borderColor: t.surface, borderWidth: 2, borderRadius: 4 }, data: months.map(mo => valueOf(mo, seg)) })),
  }), p => { if (!admin()) return; const mo = months[p.dataIndex], seg = p.seriesName; const k = keys[`${mo}|${seg}`] ||= group(`${seg} · ${monthLabel(mo)}`, 'Mendaftar dan lolos seleksi pada bulan ini.', listOf(mo, seg)); openDrawer(GROUPS[k]); });
}

// =====================================================================
// ANGGOTA
// =====================================================================
const MF = { q: '', seg: '', tier: '', status: '', sort: 'score', limit: 24 };
const DIMS = [
  { key: 'segment', title: 'Segment', sub: 'Kelompok profesi yang dipilih saat mendaftar', seg: true },
  { key: 'tier', title: 'Tier', sub: 'Dihitung otomatis dari event, peran, dan pesan WhatsApp', order: TIERS, missing: 'Not computed' },
  { key: 'stage', title: 'Career stage', sub: 'Posisi saat mendaftar', order: ['Executive / C-Suite', 'Director / Head of Department', 'Manager / Team Lead', 'Senior-Level', 'Mid-Level', 'Entry-Level', 'Business Owner', 'Kosong', 'Tidak valid (perlu cek)'] },
  { key: 'exp', title: 'Work experience', sub: 'Lama pengalaman profesional', order: ['Less than 1 year', '1-3 years', '4-7 years', '8-12 years', 'More than 12 years', 'Kosong', 'Tidak valid (perlu cek)'] },
  { key: 'province', title: 'Location (province)', sub: '8 provinsi terbanyak', top: 8 },
  { key: 'industry', title: 'Industry', sub: '8 industri terbanyak', top: 8 },
  { key: 'acq', title: 'Acquired via', sub: 'Event tempat member direkrut, dari catatan tim' },
  { key: 'interests', title: 'Wants to contribute as', sub: 'Bisa lebih dari satu pilihan', multi: true },
  { key: 'motives', title: 'Reasons to join', sub: 'Bisa lebih dari satu pilihan', multi: true, top: 8 },
  ...(ORG.product ? [{ key: 'mekari', title: `${ORG.product} product users`, sub: 'Jawaban saat registrasi' }] : []),
];
const LABEL_ID = { 'Just want to participate for now': 'Ingin ikut berpartisipasi dulu', 'Sharing my experience/case studies': 'Berbagi pengalaman/studi kasus', 'Helping organize events or program': 'Membantu mengadakan event', 'Being a mentor': 'Menjadi mentor',
  'Networking opportunities': 'Networking', 'Industry insights and trends': 'Insight & tren industri', 'Professional development': 'Pengembangan profesional', 'Access to exclusive events/webinars': 'Akses event/webinar eksklusif', 'Problem-solving and advice': 'Diskusi solusi & saran', 'Mentorship': 'Mentorship',
  'Less than 1 year': '< 1 tahun', '1-3 years': '1–3 tahun', '4-7 years': '4–7 tahun', '8-12 years': '8–12 tahun', 'More than 12 years': '> 12 tahun' };
const lid = v => LABEL_ID[v] || v;

function dimChart(el, ms, d) {
  const t = T();
  const counts = new Map();
  for (const m of ms) {
    let vals = m[d.key];
    if (d.key === 'tier' && !vals) vals = d.missing;
    for (const v of (d.multi ? vals : [vals])) if (v) counts.set(v, (counts.get(v) || 0) + 1);
  }
  let cats = d.order ? d.order.filter(x => counts.has(x)) : [...counts.entries()].sort((a, b) => b[1] - a[1]).map(x => x[0]);
  if (d.top) cats = cats.slice(0, d.top);
  cats = cats.reverse();
  const listOf = v => ms.filter(m => d.key === 'tier' && v === d.missing ? !m.tier : d.multi ? m[d.key].includes(v) : m[d.key] === v);
  const keys = {};
  const color = v => d.seg ? t.seg[v] : (['Kosong', 'Tidak valid (perlu cek)', 'Belum dihitung', 'Not computed', 'Belum mengisi', 'Tidak dicatat'].includes(v) ? t.line2 : t.brand);
  if (!el) return;
  el.style.height = `${Math.max(150, cats.length * 34 + 30)}px`;
  mountChart(el, baseOpt({
    grid: { left: 8, right: 40, top: 4, bottom: 4, containLabel: true },
    tooltip: richTooltip(p => {
      const v = cats[p.dataIndex], list = listOf(v);
      const k = keys[v] ||= group(lid(v), `${d.title} · ${list.length} member`, list);
      return ttHead(lid(v), fmt(p.value), `${pct(p.value, ms.length)} dari ${ms.length} member`) + ttMembers(list, k) + '</div>';
    }),
    xAxis: axisVal({ show: false }), yAxis: axisCat(cats.map(lid), { axisLabel: { color: t.ink2, fontSize: 12, fontWeight: 600, width: 170, overflow: 'truncate' } }),
    series: [{ type: 'bar', barWidth: 18, data: cats.map(v => ({ value: counts.get(v), itemStyle: { color: color(v), borderRadius: [0, 4, 4, 0] } })),
      label: { show: true, position: 'right', color: t.ink2, fontWeight: 700, fontSize: 12 } }],
  }), p => { const v = cats[p.dataIndex]; openDrawer(GROUPS[keys[v] ||= group(lid(v), d.title, listOf(v))]); });
}

async function pageMembers(view) {
  const ms = await members(), MS = hasSheets() ? await memberStatus() : null;
  const active = ms.filter(m => !m.churn);
  const tiered = ms.filter(m => m.tier);
  const contrib = ms.filter(m => m.contributor);
  const KOSONG = ['Kosong', 'Tidak dicatat', 'Belum mengisi', 'Tidak valid (perlu cek)'];
  const dims = DIMS.filter(d => ms.some(m => d.key === 'tier' ? m.tier : d.multi ? m[d.key]?.length : m[d.key] && !KOSONG.includes(m[d.key])));
  view.innerHTML = `
  ${pageHead('Member database', `${ORG.short} Members`, `Daftar member aktif &amp; eligible ${ORG.short}. Klik grafik atau nama member untuk membuka profil lengkap.`)}
  <div class="grid g4">
    ${kpi({ label: 'Eligible members', value: fmt(ms.length), pop: pop('Eligible members', fmt(ms.length), 'Semua pendaftar yang lolos seleksi.', ms), ico: 'users', desc: `${fmt(active.length)} belum tercatat churn`, extra: `<button type="button" class="link small mt-3" data-group="${group('All eligible members', '', ms)}">View all ${icon('right')}</button>` })}
    ${kpi({ label: 'Tier known', value: fmt(tiered.length), pop: pop('Tier known', fmt(tiered.length), 'Member yang sudah punya skor dan tier.', tiered), ico: 'layers', desc: tiered.length < ms.length ? `${fmt(ms.length - tiered.length)} belum punya skor` : 'Semua member sudah punya skor dan tier', extra: `<button type="button" class="link small mt-3" data-group="${group('Members with tier', '', tiered)}">View list ${icon('right')}</button>` })}
    ${kpi({ label: 'Ever a contributor', value: fmt(contrib.length), pop: pop('Ever a contributor', fmt(contrib.length), `MC, speaker, atau moderator di event ${ORG.short}.`, contrib), ico: 'mic', color: 'var(--good)', desc: `MC, speaker, atau moderator di event ${ORG.short}`, extra: avatarStack(contrib) })}
    ${kpi({ label: 'Churned', value: fmt(ms.length - active.length), pop: pop('Churned', fmt(ms.length - active.length), 'Keluar dari komunitas.', ms.filter(m => m.churn)), ico: 'out', color: 'var(--bad)', desc: KULA ? /*own<*/'Keluar dari komunitas (Master CRM)'/*>own*/ : 'Sudah keluar dari komunitas', extra: avatarStack(ms.filter(m => m.churn)) })}
  </div>

  <section class="section">
    ${sectionHead('Member Composition', `Sebaran profil member ${ORG.short} berdasarkan segmen, peran, dan domisili. Klik grafik untuk melihat daftar membernya.`)}
    <div class="grid g2">${dims.map((d, i) => `<div class="card"><div class="card-head"><div><div class="card-title">${d.title}</div><div class="card-sub">${d.sub}</div></div></div><div id="dim-${i}" class="chart"></div></div>`).join('')}</div>
  </section>

  <section class="section" id="list-sec">
    ${sectionHead('Member List', 'Cari dan filter member, lalu klik untuk membuka profil lengkap.')}
    <div class="toolbar">
      <input class="input search" id="mf-q" aria-label="Search members" placeholder="Search name, role, company…" value="${esc(MF.q)}">
      ${filterBox([
        fld('Segment', `<select class="select" id="mf-seg">${['', ...SEGMENTS].map(x => `<option value="${esc(x)}" ${MF.seg === x ? 'selected' : ''}>${esc(x) || 'All segments'}</option>`).join('')}</select>`),
        fld('Tier', `<select class="select" id="mf-tier"><option value="">All tiers</option>${TIERS.map(x => `<option value="${esc(x)}" ${MF.tier === x ? 'selected' : ''}>${esc(x)}</option>`).join('')}<option value="none" ${MF.tier === 'none' ? 'selected' : ''}>Not computed</option></select>`),
        fld('Status', `<select class="select" id="mf-status"><option value="">All statuses</option><option value="active" ${MF.status === 'active' ? 'selected' : ''}>Active</option><option value="churn" ${MF.status === 'churn' ? 'selected' : ''}>Churned</option><option value="contrib" ${MF.status === 'contrib' ? 'selected' : ''}>Contributor</option></select>`),
        ...(MS?.ready ? [fld('Member status', `<select class="select" id="mf-crm"><option value="">All member statuses</option>${MS.statuses.map(x => `<option value="${esc(x)}" ${MF.crm === x ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select>`)] : []),
        fld('Sort by', `<select class="select" id="mf-sort"><option value="score" ${MF.sort === 'score' ? 'selected' : ''}>Highest score</option><option value="name" ${MF.sort === 'name' ? 'selected' : ''}>Name A–Z</option><option value="join" ${MF.sort === 'join' ? 'selected' : ''}>Newest</option></select>`),
      ])}
    </div>
    <div class="kpi-desc mb-3" id="mf-count"></div>
    <div class="grid g3" id="mf-list"></div>
    <div class="text-center mt-5"><button type="button" class="btn ghost" id="mf-more">Show more</button></div>
  </section>`;
  dims.forEach((d, i) => dimChart($(`#dim-${i}`), ms, d));
  const draw = () => {
    const q = MF.q.toLowerCase();
    let l = ms.filter(m => (!MF.seg || m.segment === MF.seg) && (!MF.tier || (MF.tier === 'none' ? !m.tier : m.tier === MF.tier))
      && (!MF.status || (MF.status === 'churn' ? m.churn : MF.status === 'active' ? !m.churn : m.contributor))
      && (!MF.crm || !MS?.ready || MS.by_member[m.id] === MF.crm)
      && (!q || `${m.name} ${m.company} ${m.role} ${m.nick}`.toLowerCase().includes(q)));
    l.sort(MF.sort === 'name' ? (a, b) => a.name.localeCompare(b.name) : MF.sort === 'join' ? (a, b) => (b.join || '').localeCompare(a.join || '') : byScore);
    if (!$('#mf-count')) return;
    $('#mf-count').textContent = `Menampilkan ${Math.min(MF.limit, l.length)} dari ${l.length} member`;
    $('#mf-list').innerHTML = l.slice(0, MF.limit).map(memberCard).join('') || empty('Tidak ada member yang cocok', 'Coba ubah kata kunci atau filter.');
    $('#mf-more').style.display = l.length > MF.limit ? '' : 'none';
  };
  draw();
  if (!$('#mf-q')) return;
  $('#mf-q').oninput = e => { MF.q = e.target.value; MF.limit = 24; draw(); };
  $('#mf-seg').onchange = e => { MF.seg = e.target.value; MF.limit = 24; draw(); };
  $('#mf-tier').onchange = e => { MF.tier = e.target.value; MF.limit = 24; draw(); };
  $('#mf-status').onchange = e => { MF.status = e.target.value; MF.limit = 24; draw(); };
  $('#mf-sort').onchange = e => { MF.sort = e.target.value; draw(); };
  if ($('#mf-crm')) $('#mf-crm').onchange = e => { MF.crm = e.target.value; MF.limit = 24; draw(); };
  $('#mf-more').onclick = () => { MF.limit += 24; draw(); };
}

// =====================================================================
// SHORTLIST: pick people by criteria, e.g. for a focus group (team request 8 Dec 2026)
// =====================================================================
// SHORTLIST-LOGIC-START (pure functions, tested in tests/test_shortlist.py)
const SL_SIZES = [['1-50', '1–50 karyawan', 1, 50], ['51-300', '51–300 karyawan', 51, 300], ['301-1000', '301–1.000 karyawan', 301, 1000],
  ['1001-2000', '1.001–2.000 karyawan', 1001, 2000], ['2001+', 'lebih dari 2.000 karyawan', 2001, 1e9]];
// the registration form has had several spellings for the same band ("50-300", "51-300 employees", "> 2000 employees")
function slSize(text) {
  const t = String(text || '').replace(/[.,]/g, ''), n = (t.match(/\d+/g) || []).map(Number);
  if (!n.length) return '';
  const top = />|lebih|more/i.test(t) ? n[0] + 1 : Math.max(...n);
  return SL_SIZES.find(s => top >= s[2] && top <= s[3])?.[0] || '';
}
const SL_CRITERIA = [
  { id: 'old', title: 'Long-standing members', desc: `Daftar di 3 bulan pertama ${typeof ORG === 'undefined' ? 'komunitas' : ORG.short} dan masih member`, n: 5 },
  { id: 'new', title: 'New members', desc: 'Daftar dalam beberapa bulan terakhir', n: 5 },
  { id: 'active', title: 'Active members', desc: 'Paling banyak chat di grup atau rutin ikut activity', n: 5 },
  { id: 'inactive', title: 'Inactive members', desc: 'Belum pernah chat maupun hadir', n: 5 },
  { id: 'mid', title: 'Active, mid-size company', desc: 'Member aktif di perusahaan menengah', n: 5 },
  { id: 'ent', title: 'Active, enterprise', desc: 'Member aktif di perusahaan besar', n: 5 },
  { id: 'churn', title: 'Recently churned', desc: 'Keluar dalam beberapa bulan terakhir, enterprise didahulukan', n: 10 },
];
const SL_DEFAULTS = { window: 3, founding: '2025-07', minEvents: 2, minMessages: 20, midSizes: ['51-300', '301-1000'], entSizes: ['1001-2000', '2001+'], entFlag: true, segment: '' };
const slMonth = (ym, add) => { const [y, m] = ym.split('-').map(Number), d = new Date(Date.UTC(y, m - 1 + add, 1)); return d.toISOString().slice(0, 7); };
const slBack = (date, months) => { const [y, m, d] = date.split('-').map(Number), last = new Date(Date.UTC(y, m - months, 0)).getUTCDate(); return new Date(Date.UTC(y, m - 1 - months, Math.min(d, last))).toISOString().slice(0, 10); };
function slHash(text) { let h = 2166136261; for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; }

function slPick(members, o) {
  const from = slBack(o.asOf, o.window), foundEnd = slMonth(o.founding, 2);
  const isActive = m => !m.churn && (m.events >= o.minEvents || m.wa >= o.minMessages);
  const size = m => slSize(m.employees);
  const isEnt = m => o.entSizes.includes(size(m)) || (o.entFlag && m.enterprise === 'Enterprise / C-level');
  const isMid = m => o.midSizes.includes(size(m)) && !isEnt(m);
  const joined = m => (m.join || '').slice(0, 10), left = m => (m.churn || '').slice(0, 10);
  const busy = (a, b) => b.events - a.events || b.wa - a.wa || b.score - a.score;
  const RULES = {
    old: [m => !m.churn && joined(m) && joined(m).slice(0, 7) <= foundEnd, (a, b) => b.score - a.score || joined(a).localeCompare(joined(b))],
    new: [m => !m.churn && joined(m) > from && joined(m) <= o.asOf, (a, b) => b.score - a.score || joined(b).localeCompare(joined(a))],
    active: [isActive, (a, b) => b.score - a.score || busy(a, b)],
    inactive: [m => !m.churn && !m.events && !m.wa && joined(m) && joined(m) <= from, (a, b) => joined(a).localeCompare(joined(b))],
    mid: [m => isActive(m) && isMid(m), busy],
    ent: [m => isActive(m) && isEnt(m), (a, b) => (o.entSizes.includes(size(b)) - o.entSizes.includes(size(a))) || busy(a, b)],
    churn: [m => left(m) && left(m) > from && left(m) <= o.asOf, (a, b) => (isEnt(b) - isEnt(a)) || left(b).localeCompare(left(a))],
  };
  const why = {
    old: m => `Daftar ${joined(m)}`, new: m => `Daftar ${joined(m)}`, active: m => `${m.events} activity, ${m.wa} pesan`,
    inactive: m => `Belum pernah aktif, daftar ${joined(m)}`, mid: m => `${m.events} activity, ${m.wa} pesan · ${m.employees}`,
    ent: m => `${m.events} activity, ${m.wa} pesan · ${o.entSizes.includes(size(m)) ? m.employees : 'tanda Enterprise / C-level'}`,
    churn: m => `Keluar ${left(m)}${isEnt(m) ? ' · enterprise' : ''}`,
  };
  const on = SL_CRITERIA.filter(c => !o.off?.includes(c.id));
  const pools = Object.fromEntries(on.map(c => {
    const [keep, order] = RULES[c.id];
    let pool = members.filter(m => !o.excluded?.includes(m.id) && (!o.segment || m.segment === o.segment) && keep(m));
    pool.sort(o.seed ? (a, b) => slHash(o.seed + a.id) - slHash(o.seed + b.id) : order);
    // mix the segments: take one from each in turn, keeping the order inside a segment
    const bySeg = {}, rank = new Map();
    pool.forEach(m => { const k = (c.id === 'churn' ? `${isEnt(m)}|` : '') + m.segment; bySeg[k] = (bySeg[k] || 0) + 1; rank.set(m.id, bySeg[k]); });
    pool.sort((a, b) => (c.id === 'churn' ? isEnt(b) - isEnt(a) : 0) || rank.get(a.id) - rank.get(b.id));
    return [c.id, pool];
  }));
  // nobody appears twice; the criteria with the fewest candidates choose first
  const taken = new Set(), chosen = {};
  [...on].sort((a, b) => pools[a.id].length - pools[b.id].length).forEach(c => {
    const n = Math.max(0, o.counts?.[c.id] ?? c.n);
    chosen[c.id] = pools[c.id].filter(m => !taken.has(m.id)).slice(0, n);
    chosen[c.id].forEach(m => taken.add(m.id));
  });
  return on.map(c => ({ ...c, want: Math.max(0, o.counts?.[c.id] ?? c.n), available: pools[c.id].length,
    picks: chosen[c.id].map(m => ({ m, why: why[c.id](m), size: m.employees || '' })) }));
}
// SHORTLIST-LOGIC-END
if (ORG.history_from) SL_DEFAULTS.founding = ORG.history_from;
const SL = { ...SL_DEFAULTS, off: SL_CRITERIA.map(c => c.id), counts: {}, excluded: [], seed: '', asOf: '' };

async function pageShortlist(view) {
  const ms = await members();
  const contacts = (await api('/api/crm')).contacts || {};
  // "today", or the end of the month being viewed when an earlier period is picked
  const newest = ms.map(m => (m.join || '').slice(0, 7)).sort().pop() || '';
  const monthEnd = newest ? new Date(Date.UTC(+newest.slice(0, 4), +newest.slice(5), 0)).toISOString().slice(0, 10) : '';
  const today = new Date().toLocaleDateString('sv-SE');
  const natural = monthEnd && monthEnd < today ? monthEnd : today;
  const lastChurn = ms.map(m => (m.churn || '').slice(0, 10)).sort().pop() || '';
  const withSize = ms.filter(m => slSize(m.employees)).length;
  const sizeBoxes = key => SL_SIZES.map(s => `<label class="chip cursor-pointer"><input type="checkbox" data-size="${key}" value="${s[0]}" ${SL[key].includes(s[0]) ? 'checked' : ''}> ${s[0]}</label>`).join(' ');
  const num = (key, label, min = 1) => `<label class="fld"><span>${label}</span><input class="input" type="number" min="${min}" data-opt="${key}" value="${SL[key]}"></label>`;
  const periode = () => `Recent = ${SL.window} bulan · aktif ≥ ${SL.minEvents} activity atau ≥ ${SL.minMessages} pesan`;
  view.innerHTML = `
  ${pageHead('Pick people by criteria', 'Shortlist', 'Pilih kriteria, periksa orangnya, lalu ekspor ke CSV.')}
  <details class="card cv-aturan"><summary><span><b>Rules</b><small id="sl-ringkas">${periode()}</small></span>${icon('down')}</summary>
    <div class="grid g3 mt-4">
      ${fld('As of date', `<input class="input" type="date" data-opt="asOf" value="${SL.asOf || natural}">`)}
      ${num('window', 'Recent period (months)')}
      ${num('minEvents', 'Min. activities attended')}
      ${num('minMessages', 'Min. messages sent')}
      ${fld('Segment', `<select class="select" data-opt="segment">${['', ...SEGMENTS].map(x => `<option value="${esc(x)}" ${SL.segment === x ? 'selected' : ''}>${esc(x) || 'All segments'}</option>`).join('')}</select>`)}
      ${fld('Community start month', `<input class="input" type="month" data-opt="founding" value="${SL.founding}">`)}
    </div>
    <div class="mt-4"><div class="cv-label">Mid-size company (headcount)</div><div class="chips mt-2">${sizeBoxes('midSizes')}</div></div>
    <div class="mt-4"><div class="cv-label">Enterprise (headcount)</div><div class="chips mt-2">${sizeBoxes('entSizes')} <label class="chip cursor-pointer"><input type="checkbox" data-flag ${SL.entFlag ? 'checked' : ''}> Include Enterprise / C-level</label></div></div>
  </details>
  <section class="section">${sectionHead(`Criteria ${info('Data yang dipakai', `Aktivitas dihitung sesuai periode laporan yang dipilih. Churn terakhir tercatat <b>${lastChurn ? tgl(lastChurn) : '—'}</b>. Jumlah karyawan diisi <b>${withSize} dari ${ms.length}</b> member, jadi kriteria ukuran perusahaan bisa kurang.`)}`, 'Centang kriteria yang ingin dipakai.')}
    <div class="card cv-krit" id="sl-krit"></div></section>
  <section class="section">${sectionHead('Selected People', '<span id="sl-total"></span>')}
    <div class="cv-aksi"><button class="btn" type="button" id="sl-csv">${icon('download')} Download CSV</button>
      <button class="btn ghost" type="button" id="sl-shuffle">${icon('refresh')} Shuffle</button>
      <button class="btn ghost" type="button" id="sl-reset">Reset</button></div>
    <div id="sl-out"></div></section>`;
  let result = [];
  const draw = () => {
    result = slPick(ms, { ...SL, asOf: SL.asOf || natural });
    const total = result.reduce((a, c) => a + c.picks.length, 0);
    $('#sl-total').textContent = `${total} orang terpilih${SL.excluded.length ? ` · ${SL.excluded.length} diganti` : ''}`;
    $('#sl-ringkas').textContent = periode();
    $('#sl-csv').disabled = !total; $('#sl-shuffle').disabled = !result.length;
    $('#sl-krit').innerHTML = SL_CRITERIA.map(def => {
      const c = result.find(x => x.id === def.id), on = !!c;
      return `<div class="cv-kriteria ${on ? 'on' : ''}"><label><input type="checkbox" data-on="${def.id}" ${on ? 'checked' : ''}><span><b>${def.title}</b><small>${def.desc}${on ? ` · ${c.available} orang memenuhi` : ''}</small></span></label>
        ${on ? `<input class="input" type="number" min="0" inputmode="numeric" data-count="${def.id}" value="${SL.counts[def.id] ?? def.n}" aria-label="Count for ${def.title}">` : ''}</div>`;
    }).join('');
    $('#sl-out').innerHTML = result.length ? result.map(c => {
      const short = c.picks.length < c.want ? `<p class="cv-kurang">Hanya ${c.picks.length} dari ${c.want} yang bisa diisi. Longgarkan aturannya kalau perlu.</p>` : '';
      const rows = c.picks.map(p => {
        const k = contacts[p.m.id] || {};
        return `<div class="cv-orang">${avatar(p.m, 'sm')}<a class="cv-isi-orang" href="#/member/${p.m.id}"><b>${esc(p.m.name)}</b><small>${esc([p.m.segment, p.m.company, p.size].filter(Boolean).join(' · '))}</small><small>${esc(p.why)}</small></a>
          ${k.phone ? `<a class="icon-btn" href="${waLink(k.phone)}" target="_blank" rel="noopener" aria-label="WhatsApp ${esc(p.m.name)}" data-tip="WhatsApp ${esc(k.phone)}">${icon('wa')}</a>` : ''}
          ${k.email ? `<a class="icon-btn" href="mailto:${esc(k.email)}" aria-label="Email ${esc(p.m.name)}" data-tip="${esc(k.email)}">${icon('mail')}</a>` : ''}
          <button class="icon-btn" type="button" data-swap="${p.m.id}" aria-label="Replace ${esc(p.m.name)}" data-tip="Replace">${icon('refresh')}</button></div>`;
      }).join('');
      return `<div class="card cv-hasil"><div class="card-head"><div class="card-title">${c.title}</div><span class="chip">${c.picks.length}</span></div>${short}${rows || '<p class="kpi-desc">Tidak ada kandidat.</p>'}</div>`;
    }).join('') : empty('Belum ada kriteria dipilih', 'Centang minimal satu kriteria di atas.', 'list');
  };
  draw();
  view.querySelectorAll('[data-opt]').forEach(el => el.onchange = () => {
    const k = el.dataset.opt;
    SL[k] = el.type === 'number' ? Math.max(1, +el.value || SL_DEFAULTS[k]) : el.value || (k === 'founding' ? SL_DEFAULTS.founding : '');
    if (el.type === 'number') el.value = SL[k];
    draw();
  });
  view.querySelectorAll('[data-size]').forEach(el => el.onchange = () => { const k = el.dataset.size; SL[k] = [...view.querySelectorAll(`[data-size="${k}"]:checked`)].map(x => x.value); draw(); });
  view.querySelector('[data-flag]').onchange = e => { SL.entFlag = e.target.checked; draw(); };
  $('#sl-krit').onchange = e => {
    const t = e.target;
    if (t.dataset.on) SL.off = t.checked ? SL.off.filter(x => x !== t.dataset.on) : [...SL.off, t.dataset.on];
    else if (t.dataset.count) { SL.counts[t.dataset.count] = Math.max(0, +t.value || 0); t.value = SL.counts[t.dataset.count]; }
    else return;
    draw();
  };
  $('#sl-out').onclick = e => { const b = e.target.closest('[data-swap]'); if (b) { SL.excluded.push(b.dataset.swap); draw(); } };
  $('#sl-shuffle').onclick = () => { SL.seed = String(Date.now()); draw(); };
  $('#sl-reset').onclick = () => { Object.assign(SL, SL_DEFAULTS, { midSizes: [...SL_DEFAULTS.midSizes], entSizes: [...SL_DEFAULTS.entSizes], off: SL_CRITERIA.map(c => c.id), counts: {}, excluded: [], seed: '', asOf: '' }); pageShortlist(view); };
  $('#sl-csv').onclick = () => {
    // a cell that starts with = + - @ (even after leading spaces/tabs) would be run as a formula by a spreadsheet
    const safe = v => /^[\t\r]|^\s*[=+\-@]/.test(String(v ?? '')) ? `'${v}` : v;
    const rows = [['criteria', 'name', 'nickname', 'segment', 'company', 'company_size', 'role', 'tier', 'activities', 'messages', 'joined', 'left', 'reason', 'phone', 'email']];
    result.forEach(c => c.picks.forEach(({ m, why, size }) => rows.push([c.title, m.full || m.name, m.nick, m.segment, m.company, size, m.role, m.tier, m.events, m.wa,
      (m.join || '').slice(0, 10), (m.churn || '').slice(0, 10), why, contacts[m.id]?.phone, contacts[m.id]?.email].map(safe))));
    downloadCsv(`${(ORG.short || 'community').toLowerCase().replace(/[^a-z0-9]+/g, '-')}-shortlist-${SL.asOf || natural}.csv`, rows);
    toast(`${rows.length - 1} rows downloaded`);
  };
}

// =====================================================================
// PROFIL MEMBER
// =====================================================================
async function pageMember(view, id) {
  await members();
  const d = await api(`/api/member/${encodeURIComponent(id)}`), crmStatus = hasSheets() ? (await memberStatus()).by_member?.[id] : null;
  const m = { ...d.member, ...(S.byId[id] || {}) }, pr = d.progress;
  setCrumbs([['Members', '#/members'], [m.name, '']]);
  const tenureEnd = m.churn ? new Date(m.churn) : new Date();
  const rawDays = m.join ? Math.round((tenureEnd - new Date(m.join)) / 864e5) : null;
  const days = Number.isFinite(rawDays) && rawDays >= 0 ? rawDays : null;
  const evPts = ORG.points.event, msgPts = ORG.points.message;
  const same = (field, value, label) => value && !['Kosong', 'Tidak valid (perlu cek)', 'Belum mengisi', 'Tidak dicatat'].includes(value)
    ? `<button type="button" class="link" data-same='${esc(JSON.stringify([field, value]))}' data-label="${esc(label)}">${esc(lid(value))}</button>` : `<span class="muted">${esc(lid(value) || '—')}</span>`;
  let progress;
  if (pr.tier && pr.next) {
    const lo = TIER_MIN[pr.tier], p = (pr.score - lo) / (pr.next_at - lo) * 100;
    progress = `<div class="kpi-desc">Current score</div><div class="score-xl num">${pr.score}</div>
      ${bar(p, 100)}<div class="meter-row"><span>${pr.tier} (${lo})</span><span>${pr.next} (${pr.next_at})</span></div>
      <div class="kpi-desc"><strong class="c-ink">${pr.gap} points to go</strong> untuk naik ke ${pr.next}${pr.gap <= evPts ? ' — cukup hadir 1 event lagi.' : '.'}</div>`;
  } else if (pr.tier) {
    progress = `<div class="kpi-desc">Current score</div><div class="score-xl num">${pr.score}</div><div class="kpi-desc">Sudah di tier tertinggi.</div>`;
  } else {
    progress = `<div class="kpi-desc">Score</div><div class="score-lg c-muted num">0</div><div class="kpi-desc">Belum pernah aktif.</div>`;
  }
  const KOSONG = ['', '—', 'Kosong', 'Tidak dicatat', 'Belum mengisi', 'Tidak valid (perlu cek)'];
  const ada = v => v != null && !KOSONG.includes(String(v).trim());
  const baris = (label, html) => html ? `<div class="cv-baris"><dt>${label}</dt><dd>${html}</dd></div>` : '';
  const teks = (label, v) => baris(label, ada(v) ? esc(v) : '');
  const sama = (label, field, v, ket) => baris(label, ada(v) ? same(field, v, ket) : '');
  const grup = (judul, isi) => isi.trim() ? `<div class="card cv-grup"><h3>${judul}</h3><dl>${isi}</dl></div>` : '';
  const hp = d.phone && ada(d.phone), surel = d.email && ada(d.email);
  const wa = Object.entries(d.contacts || {}).map(([k, v]) => `${esc(k.replace(/ \([a-z_]+\)$/, ''))} <span class="muted">· ${v} pesan</span>`).join('<br>');
  const chipsSama = (field, list, ket, cls = '') => list.map(x => `<button type="button" class="chip ${cls} cursor-pointer" data-same='${esc(JSON.stringify([field, x]))}' data-label="${ket}">${esc(lid(x))}</button>`).join('');
  const angka = (label, value, desc) => `<div><span>${label}</span><b class="num">${value}</b><small>${desc}</small></div>`;
  const orangEvent = (x, ikon, warna, sub, href) => `<${href ? `a href="${href}"` : 'div'} class="mrow ${href ? '' : 'cursor-default'}"><span class="kpi-ico ${warna}">${icon(ikon)}</span><div class="grow"><div class="fw-700">${esc(x)}</div><div class="kpi-desc">${sub}</div></div>${href ? icon('right') : ''}</${href ? 'a' : 'div'}>`;
  if (S.mtabId !== id) { S.mtabId = id; S.mtab = 'profil'; }
  const TAB = [['profil', 'Profile'], ['aktivitas', 'Activity'], ['riwayat', 'Journey'], ['followup', 'Follow-up']];
  view.innerHTML = `
  <div class="cv-kepala">
    <div class="card cv-id">${avatar(m, 'lg')}<h1>${esc(m.name)}</h1>
      <p class="lead">${esc([ada(m.role) ? m.role : '', ada(m.company) ? m.company : ''].filter(Boolean).join(' · '))}</p>
      <div class="chips">${crmStatus ? memberChip(crmStatus) : ''}${segChip(m.segment)}${tierChip(m.tier)}${m.churn ? `<span class="chip bad">Churn ${tgl(m.churn)}</span>` : '<span class="chip good">Active</span>'}${m.contributor ? '<span class="chip good">Contributor</span>' : ''}${d.wa_status && d.wa_status.code !== 'di_grup' ? `<span class="chip ${d.wa_status.code === 'keluar_general' ? 'bad' : 'warn'}">${esc(d.wa_status.label)}</span>` : ''}</div>
      ${hp || surel ? `<div class="cv-aksi">${hp ? `<a class="btn" href="${waLink(d.phone)}" target="_blank" rel="noopener">${icon('wa')} WhatsApp</a>` : ''}${surel ? `<a class="btn ghost" href="mailto:${esc(d.email)}">${icon('mail')} Email</a>` : ''}</div>` : ''}</div>
    <div class="cv-ringkas"><div class="card">${progress}</div>
      <div class="card cv-angka">
        ${angka('Activities', m.events ?? 0, d.missed_events.length ? `${d.missed_events.length}× tidak hadir` : 'hadir')}
        ${angka('Messages', m.wa ?? 0, d.wa_last ? `terakhir ${tgl(d.wa_last)}` : 'belum pernah')}
        ${angka(m.churn ? 'Retained' : 'Tenure', days != null ? fmt(days) : '—', days != null ? `hari · sejak ${tgl(m.join)}` : '')}
        ${angka('Rank', d.rank ? `#${d.rank.pos}` : '—', d.rank ? `dari ${d.rank.of}` : '')}
      </div></div>
  </div>
  <div class="sec-tabs cv-tab" role="tablist">${TAB.map(([k, l]) => `<button type="button" role="tab" class="sec-tab ${S.mtab === k ? 'on' : ''}" aria-selected="${S.mtab === k}" data-mtab="${k}">${l}</button>`).join('')}</div>

  <div data-pane="profil" class="cv-kolom">
    ${grup('Contact', baris('Email', surel ? `<a class="link" href="mailto:${esc(d.email)}">${esc(d.email)}</a>` : '') + baris('WhatsApp', hp ? esc(d.phone) : '') + baris('LinkedIn', tautLinkedin(d.linkedin)) + baris('WhatsApp name', wa))}
    ${grup('Work', teks('Company', m.company) + teks('Job title', m.role) + sama('Industry', 'industry', m.industry, 'industri') + sama('Career stage', 'stage', m.stage, 'jenjang karier') + teks('Experience', ada(m.exp) ? lid(m.exp) : '') + teks('Company size', d.employees) + sama('Enterprise', 'enterprise', m.enterprise, 'kategori'))}
    ${grup('Community', teks('Nickname', m.nick) + sama('Segment', 'segment', m.segment, 'segmen') + baris('Location', [ada(m.city) ? esc(m.city) : '', ada(m.province) ? same('province', m.province, 'provinsi') : ''].filter(Boolean).join(', ')) + (ORG.product ? sama(`${ORG.product} user`, 'mekari', m.mekari, `status pengguna ${ORG.product}`) : '') + sama('Acquired via', 'acq', m.acq, 'asal akuisisi') + teks('Referred by', d.referral) + teks('Team note', d.team_note))}
    ${grup('Motivation', baris('Reasons to join', m.motives.length ? `<div class="chips">${chipsSama('motives', m.motives, 'alasan bergabung')}</div>` : '') + baris('Wants to contribute', m.interests.length ? `<div class="chips">${chipsSama('interests', m.interests, 'minat kontribusi', 'tier')}</div>` : '') + teks('Activity request', d.request))}
  </div>

  <div data-pane="aktivitas" class="cv-kolom">
    <div class="card"><div class="card-head"><div class="card-title">Points breakdown</div></div>
      ${d.points.total ? `<div id="c-pts" style="height:56px"></div>` : `<div class="empty p-4">${icon('info', 'i')}<p>Belum ada poin.</p></div>`}
      <dl class="cv-poin"><div><dt>${d.points.events} activity × ${evPts}</dt><dd class="num">${d.points.event_points} pts</dd></div><div><dt>${d.points.wa} pesan × ${msgPts}</dt><dd class="num">${d.points.wa_points} pts</dd></div>${d.points.contrib ? `<div><dt>${d.points.contrib} peran × ${d.points.contrib_each}</dt><dd class="num">${d.points.contrib_points} pts</dd></div>` : ''}<div class="total"><dt>Total</dt><dd class="num">${d.points.total} pts</dd></div></dl>
      ${d.points_live && d.points_live.total !== d.points.total ? `<p class="kpi-desc">Poin terkini: <b>${fmt(d.points_live.total)}</b> (${esc(d.points_live.tier)}).</p>` : ''}</div>
    <div class="card"><div class="card-head"><div class="card-title">Points per month</div></div>${d.history.length ? `<div id="c-hist" style="height:220px"></div>` : '<p class="kpi-desc">Belum ada aktivitas tercatat.</p>'}</div>
    ${d.contributions?.length ? `<div class="card"><div class="card-head"><div class="card-title">Contributor roles (${d.contributions.length})</div></div>${d.contributions.map(c => orangEvent(c.name, 'mic', 'ico-brand', `${tgl(c.date)} · ${esc(c.role)} · +${c.points} pts`, `#/${esc(c.event_link)}`)).join('')}</div>` : ''}
    <div class="card"><div class="card-head"><div class="card-title">Activities attended (${d.known_events.length})</div></div>
      ${d.known_events.length ? d.known_events.map(x => orangEvent(x.name, 'check', 'ico-good', `${tgl(x.date)} · ${esc(x.role)}`, x.i != null ? `#/event/${x.i}` : '#/events')).join('') : '<p class="kpi-desc">Belum pernah tercatat hadir.</p>'}</div>
    ${d.missed_events.length || d.unknown_events.length ? `<div class="card">${d.missed_events.length ? `<div class="card-head"><div class="card-title">Registered but absent (${d.missed_events.length})</div></div>${d.missed_events.map(x => orangEvent(x.name, 'x', 'ico-bad', tgl(x.date), '')).join('')}` : ''}
      ${d.unknown_events.length ? `<div class="card-head mt-3"><div class="card-title">Attendance not recorded (${d.unknown_events.length})</div></div>${d.unknown_events.map(x => orangEvent(x.name, 'info', '', tgl(x.date), '')).join('')}` : ''}</div>` : ''}
    ${d.feedback.length ? `<div class="card"><div class="card-head"><div class="card-title">Feedback given (${d.feedback.length})</div></div>${d.feedback.map(f => orangEvent(f.event, 'star', '', `Rating ${f.overall}/5${f.enjoy ? ` · "${esc(f.enjoy.slice(0, 140))}"` : ''}`, '')).join('')}</div>` : ''}
  </div>

  <div data-pane="riwayat">
    <div class="card"><div class="timeline">${d.timeline.map(x => `<div class="tl ${x.kind}"><div class="tl-date">${x.date ? tgl(x.date) : 'No date'}</div><div class="tl-title">${esc(x.title)}</div><div class="tl-detail">${esc(x.detail)}</div></div>`).join('')}</div></div>
  </div>

  <div data-pane="followup" class="cv-kolom">
    <div class="card"><div class="card-head"><div class="card-title">Follow-up</div></div>
      ${m.suggest ? `<div class="card flat acard mb-3" style="--p:var(--brand)"><div class="chips"><span class="chip tier">Activation idea</span><span class="chip">Priority ${esc(PRIORITY_LABEL[m.suggest.priority] || m.suggest.priority)}</span></div><div class="fw-700">${esc(m.suggest.action)}</div><div class="kpi-desc">${m.suggest.reasons.map(esc).join(' · ')}</div>${can('followup') ? `<button type="button" class="btn" data-activate="${m.id}">${icon('plus')} Add to follow-ups</button>` : ''}</div>` : ''}
      ${d.actions.length ? d.actions.map(a => actionEditor(a)).join('') : (m.suggest ? '' : '<p class="kpi-desc">Tidak ada aksi terbuka.</p>')}</div>
    ${canEdit() ? `<div class="card"><div class="card-head"><div><div class="card-title">Contributor di sebuah activity?</div><div class="card-sub">Setiap peran menambah ${CONTRIB_PTS} poin, setara hadir 1 activity.</div></div></div><button type="button" class="btn w-full" id="mp-contrib">${icon('mic')} Record as contributor</button></div>` : ''}
  </div>`;
    bindActionEditors(view);
  if ($('#mp-contrib')) $('#mp-contrib').onclick = () => openContributorModal({ memberId: m.id, onDone: () => route() });
  const t = T();
  if (d.points.total) mountChart($('#c-pts'), baseOpt({ grid: { left: 0, right: 0, top: 8, bottom: 8 }, xAxis: { type: 'value', show: false, max: d.points.total }, yAxis: { type: 'category', show: false, data: [''] },
    tooltip: richTooltip(p => ttHead(p.seriesName, `${p.value} poin`, [`${d.points.events} event × ${evPts} poin`, `${d.points.wa} pesan × ${msgPts} poin`, `${d.points.contrib} peran × ${d.points.contrib_each} poin`][p.seriesIndex]) + '</div>'),
    series: [{ name: 'From activities', type: 'bar', stack: 'p', barWidth: 34, itemStyle: { color: t.good, borderColor: t.surface, borderWidth: 2, borderRadius: 6 }, label: { show: d.points.event_points / d.points.total > .2, color: '#fff', fontWeight: 700, formatter: 'Event {c}' }, data: [d.points.event_points] },
      { name: 'From WA messages', type: 'bar', stack: 'p', itemStyle: { color: t.brand, borderColor: t.surface, borderWidth: 2, borderRadius: 6 }, label: { show: d.points.wa_points / d.points.total > .2, color: '#fff', fontWeight: 700, formatter: 'WA {c}' }, data: [d.points.wa_points] },
      ...(d.points.contrib_points ? [{ name: 'From contributor roles', type: 'bar', stack: 'p', itemStyle: { color: t.warn, borderColor: t.surface, borderWidth: 2, borderRadius: 6 }, label: { show: d.points.contrib_points / d.points.total > .3, color: '#fff', fontWeight: 700, formatter: 'Contributor {c}' }, data: [d.points.contrib_points] }] : [])] }));
  if (d.history.length) {
    const H = d.history, maxP = Math.max(...H.map(h => h.score), TIER_MIN.Engaged || 80);
    const marks = [...TIERS].reverse().filter(nm => TIER_MIN[nm] > 0 && TIER_MIN[nm] <= maxP * 1.15).map(nm => [nm, TIER_MIN[nm]]);
    mountChart($('#c-hist'), baseOpt({ grid: { left: 8, right: 70, top: 16, bottom: 8, containLabel: true },
      tooltip: richTooltip(ps => { const h = H[(Array.isArray(ps) ? ps[0] : ps).dataIndex]; return ttHead(monthLabel(h.month), `${fmt(h.score)} pts`, `Tier ${h.tier}`) + `<div class="tt-grid"><span>WA messages this month</span><b>${h.wa}</b><span>Activities this month</span><b>${h.events}</b>${h.contrib_points ? `<span>Contributor points</span><b>${h.contrib_points}</b>` : ''}</div></div>`; }, 'axis'),
      xAxis: axisCat(H.map(h => monthLabel(h.month))), yAxis: axisVal({ min: 0 }),
      series: [{ name: 'Points this month', type: 'bar', barMaxWidth: 18, itemStyle: { color: t.tier[3], borderRadius: [3, 3, 0, 0] }, data: H.map(h => h.wa * msgPts + evPts * h.events + (h.contrib_points || 0)) },
        { name: 'Cumulative points', type: 'line', symbolSize: 7, lineStyle: { width: 2, color: t.brand }, itemStyle: { color: t.brand }, data: H.map(h => h.score),
          markLine: { silent: true, symbol: 'none', lineStyle: { type: 'dashed', color: t.line2 }, label: { formatter: p => p.name, color: t.muted, fontSize: 10 }, data: marks.map(([n, v]) => ({ name: n, yAxis: v })) } }] }));
  }
  const pane = () => {
    $$('[data-pane]', view).forEach(p => { p.hidden = p.dataset.pane !== S.mtab; });
    $$('[data-mtab]', view).forEach(b => { const on = b.dataset.mtab === S.mtab; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
    CHARTS.forEach(c => { try { c.resize(); } catch (e) { } });
  };
  $$('[data-mtab]', view).forEach(b => b.onclick = () => { S.mtab = b.dataset.mtab; pane(); });
  pane();
}

function actionEditor(a) {
  if (!can('followup')) {
    const pc0 = a.priority === 'Tinggi' ? 'var(--bad)' : a.priority === 'Sedang' ? 'var(--warn)' : 'var(--muted)';
    return `<div class="card flat acard mb-3" style="--p:${pc0}"><div class="chips"><span class="chip">${esc(a.action_type)}</span><span class="chip" style="color:${pc0}">Priority ${esc(PRIORITY_LABEL[a.priority] || a.priority)}</span><span class="chip">${esc(ACTION_LABEL[a.status] || a.status)}</span></div>
      <div class="fw-700">${esc(a.title)}</div><div class="kpi-desc">${esc(a.reason)}</div>${a.owner ? `<div class="kpi-desc">PIC: ${esc(a.owner)}</div>` : ''}${a.note ? `<div class="kpi-desc">Note: ${esc(a.note)}</div>` : ''}</div>`;
  }
  const pc = a.priority === 'Tinggi' ? 'var(--bad)' : a.priority === 'Sedang' ? 'var(--warn)' : 'var(--muted)';
  return `<div class="card flat acard mb-3" style="--p:${pc}" data-aid="${esc(a.action_id)}">
    <div class="chips"><span class="chip">${esc(a.action_type)}</span><span class="chip" style="color:${pc}">Priority ${esc(PRIORITY_LABEL[a.priority] || a.priority)}</span></div>
    <div class="fw-700">${esc(a.title)}</div><div class="kpi-desc">${esc(a.reason)}</div>
    <div class="row"><select class="select a-status" aria-label="Follow-up status">${['Baru', 'Dijadwalkan', 'Dihubungi', 'Selesai', 'Dibatalkan'].map(s => `<option value="${s}" ${a.status === s ? 'selected' : ''}>${ACTION_LABEL[s]}</option>`).join('')}</select>
      <input class="input a-owner w-pic" aria-label="PIC" placeholder="PIC" value="${esc(a.owner || '')}"><button type="button" class="btn a-save">Save</button></div>
    <textarea class="input a-note" aria-label="Follow-up notes" placeholder="Follow-up notes…">${esc(a.note || '')}</textarea></div>`;
}
function bindActionEditors(root) {
  $$('[data-aid]', root).filter(card => $('.a-save', card)).forEach(card => {
    const btn = $('.a-save', card);
    btn.onclick = async () => {
      btn.disabled = true;
      try {
        await api(`/api/actions/${encodeURIComponent(card.dataset.aid)}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status: $('.a-status', card).value, owner: $('.a-owner', card).value, note: $('.a-note', card).value }) });
        S.cache.clear(); toast('Follow-up saved');
      } catch (ex) { toast(ex.message); }
      finally { btn.disabled = false; }
    };
  });
}

// =====================================================================
// TIER & ENGAGEMENT
// =====================================================================
async function pageTiers(view) {
  const o = await api('/api/overview'); const r = o.report;
  const ms = await members();
  const total = r.tiers.reduce((s, t) => s + segSum(t), 0);
  const K = known(ms);
  const evPts = ORG.points.event, msgPts = ORG.points.message;
  const obsMin = TIER_MIN.Observer ?? 30, engMin = TIER_MIN.Engaged ?? 80, contribMin = TIER_MIN.Contributor ?? 150;
  const obsReady = Math.max(obsMin, engMin - evPts);
  const ER_PEOPLE = { 'WhatsApp ER': K.wa, 'Event ER': K.ev1, 'Overall ER (union)': K.union };
  const ER_TEXT = { 'WhatsApp ER': 'Member aktif yang pernah mengirim pesan di grup WhatsApp.', 'Event ER': 'Member aktif yang pernah hadir minimal satu event.', 'Overall ER (union)': 'Member aktif yang pernah aktif di salah satunya — WhatsApp atau event.' };
  view.innerHTML = `
  ${pageHead(`Report · ${esc(r.label)}`, 'Tiers &amp; Engagement', `Tingkat keterlibatan member ${ORG.short} dan daftar kandidat yang paling dekat naik tier.`)}
  <section class="section mt-0">
    ${sectionHead('Engagement Rate', `Persentase member aktif yang pernah terlibat, dihitung kumulatif sejak ${sinceLabel()}.`)}
    <div class="grid g3">${r.er_breakdown.map(x => kpi({ label: x.label, value: esc(x.value), pop: pop(x.label, esc(x.value), esc(x.detail?.[0] || ''), ER_PEOPLE[x.label] || [], +((x.detail?.[0]?.match(/\d[\d,]*/)?.[0] || '0').replace(/,/g, '')) || undefined), ico: x.label.startsWith('WhatsApp') ? 'chat' : x.label.startsWith('Event') ? 'calendar' : 'heart', desc: `${esc(ER_TEXT[x.label] || '')}<br>${esc((x.detail || []).join(' · '))}` })).join('')}</div>
  </section>
  <section class="section">
    ${sectionHead('Tier System', `Setiap aktivitas dikonversi menjadi poin: ${msgPts} poin per pesan WhatsApp, ${evPts} poin per event yang benar-benar dihadiri, dan ${CONTRIB_PTS} poin per peran kontributor (MC, speaker, moderator, dll.). Total poin menentukan tier.`)}
    <div class="grid g-side">
      <div class="card"><div class="card-head"><div><div class="card-title">Members per tier</div><div class="card-sub">${fmt(total)} member aktif</div></div></div><div id="c-tiers" class="chart"></div><div class="legend">${SEGMENTS.map(s => `<span><i style="background:${T().seg[s]}"></i>${s}</span>`).join('')}</div></div>
      <div class="card"><div class="card-head"><div class="card-title">Tier criteria</div></div>
        ${r.tiers.map(t => { const n = segSum(t); const activeInTier = ms.filter(m => !m.churn && m.tier === t.name); return `<button type="button" class="mrow mrow-btn" ${pop(`Tier ${t.name}`, fmt(n), `${t.criteria} poin · ${pct(n, total)} member aktif`, activeInTier, n)}><div class="grow">${tierChip(t.name)}<div class="kpi-desc mt-1">${esc(t.criteria)} poin · ${pct(n, total)} member</div></div><div class="num fs-20 fw-700">${n}</div></button>`; }).join('')}
      </div>
    </div>
  </section>
  <section class="section">
    ${sectionHead('Ready for Contributor', `Member Engaged dengan skor tertinggi. Ajak mereka menjadi speaker, MC, atau host diskusi untuk naik ke Contributor (${contribMin} poin).`)}
    <div class="grid g3">${ms.filter(m => !m.churn && m.tier === 'Engaged').sort(byScore).slice(0, 9).map(m => nearCard(m, contribMin, engMin)).join('')}</div>
  </section>
  <section class="section">
    ${sectionHead('Ready for Engaged', `Observer dengan ${obsReady} poin atau lebih di setiap segmen. Satu kali hadir event (+${evPts} poin) sudah cukup membuat mereka naik tier.`)}
    <div class="grid g3">${SEGMENTS.map(seg => { const cands = ms.filter(m => !m.churn && m.segment === seg && m.tier === 'Observer' && m.score >= obsReady).sort(byScore); return `<div class="card segcard" style="--c:${T().seg[seg]}"><div class="card-head"><div class="card-title">${seg}</div><span class="chip">${cands.length} candidates</span></div>${cands.map(m => nearRow(m, engMin, obsMin)).join('') || `<div class="kpi-desc">Tidak ada Observer dengan ${obsReady} poin atau lebih.</div>`}</div>`; }).join('')}</div>
  </section>
  <section class="section">
    ${sectionHead('Champions &amp; Contributors', 'Member dengan kontribusi tertinggi bulan ini.')}
    <div class="grid g4">${r.top_members.filter(t => t.id).map(t => memberCard({ ...(S.byId[t.id] || {}), id: t.id, name: t.name, segment: t.segment, tier: t.tier, score: t.score, events: t.events, wa: t.wa })).join('')}</div>
  </section>
  `;
  tierChart($('#c-tiers'), r, ms);
}
function nearCard(x, target, lo) {
  const m = x.id && S.byId?.[x.id] ? S.byId[x.id] : { id: x.id, name: x.name, segment: x.segment };
  const p = (x.score - lo) / (target - lo) * 100;
  return `<a class="card click" href="${x.id ? `#/member/${x.id}` : '#/tiers'}"><div class="mcard-top">${avatar(m)}<div class="grow-min"><div class="mcard-name">${esc(x.name)}</div><div class="mcard-role">${esc(m.role || x.segment || '')}</div></div><div class="num fs-22 fw-700">${x.score}</div></div>
    <div class="mt-4">${bar(p)}<div class="meter-row"><span>${segChip(x.segment)}</span><span>${target - x.score} pts to go</span></div></div></a>`;
}
function nearRow(x, target, lo) {
  const m = x.id && S.byId?.[x.id] ? S.byId[x.id] : { id: x.id, name: x.name, segment: x.segment };
  const p = (x.score - lo) / (target - lo) * 100;
  return `<a class="mrow" href="${x.id ? `#/member/${x.id}` : '#/tiers'}">${avatar(m, 'sm')}<div class="grow"><div class="mcard-name fs-13">${esc(x.name)}</div>${bar(p, 100, 'var(--c)', true)}</div><div class="text-right"><div class="num fw-700">${x.score}</div><div class="kpi-desc">−${target - x.score}</div></div></a>`;
}

// =====================================================================
// SEGMEN
// =====================================================================
async function pageSegments(view) {
  const o = await api('/api/overview'); const r = o.report;
  S.report = r;
  const ms = await members();
  const metrics = [['event_pct', 'Attended an activity'], ['wa_pct', 'Sent a message'], ['engaged_pct', 'Engaged or higher'], ['silent_pct', 'Silent (never active)']];
  view.innerHTML = `
  ${pageHead(`Report · ${esc(r.label)}`, 'Segment Comparison', `Perbandingan tingkat keterlibatan antar segmen (${SEGMENTS.join(', ')}).`)}
  <div class="grid g3">${r.segments.map(s => segmentCard(s, ms)).join('')}</div>
  <section class="section">
    ${sectionHead('Engagement by Segment', 'Persentase dari member aktif di masing-masing segmen (kumulatif).')}
    <div class="card"><div id="c-seg" class="chart tall"></div><div class="legend">${SEGMENTS.map(s => `<span><i style="background:${T().seg[s]}"></i>${s}</span>`).join('')}</div></div>
  </section>
  ${o.mekari_users ? `<section class="section">${sectionHead('Business Profile by Segment', `Seberapa dekat member dengan ekosistem ${ORG.product}. Sumber: Google Form registrasi member.`)}
    <div class="grid g2"><div class="card"><div class="card-head"><div><div class="card-title">${ORG.product} product users</div><div class="card-sub">Jumlah member dan penambahan bulan ini</div></div></div><div id="c-mekari" class="chart short"></div></div>
    <div class="card"><div class="card-head"><div><div class="card-title">Enterprise / C-level</div><div class="card-sub">Member dari perusahaan enterprise atau jabatan C-level</div></div></div><div id="c-ent" class="chart short"></div></div></div></section>` : ''}
  ${segmentIndicators(ms, r)}`;
  bindSegmentIndicators(ms, r);
  const t = T();
  const peopleFor = (metric, seg) => { const K = known(ms, seg); return { event_pct: K.ev1, wa_pct: K.wa, engaged_pct: K.engaged, silent_pct: K.noev }[metric] || []; };
  const segKeys = {};
  const segGroup = (metric, label, segName, val) => {
    const s = r.segments.find(x => x.name === segName) || { now: 0 };
    const list = peopleFor(metric, segName);
    return segKeys[`${metric}|${segName}`] ||= group(`${segName} · ${label}`, `${val}% dari ${s.now} member aktif`, list);
  };
  const sempit = innerWidth < 700;
  if (sempit) $('#c-seg').style.height = `${metrics.length * (SEGMENTS.length * 20 + 24) + 16}px`;
  const persen = { max: 100, axisLabel: { formatter: '{value}%', color: t.muted } };
  mountChart($('#c-seg'), baseOpt({
    grid: { left: 8, right: sempit ? 48 : 24, top: sempit ? 8 : 24, bottom: 8, containLabel: true },
    tooltip: richTooltip(p => {
      const [metric, label] = metrics[p.dataIndex], s = r.segments.find(x => x.name === p.seriesName) || { now: 0 }, n = Math.round(s.now * p.value / 100);
      const list = peopleFor(metric, p.seriesName);
      const k = segGroup(metric, label, p.seriesName, p.value);
      return ttHead(`${p.seriesName} · ${label}`, `${p.value}%`, `Sekitar ${n} dari ${s.now} member aktif`) + ttMembers(list, k, { total: n }) + '</div>';
    }),
    xAxis: sempit ? axisVal({ ...persen, show: false }) : axisCat(metrics.map(x => x[1])),
    yAxis: sempit ? axisCat(metrics.map(x => x[1]), { inverse: true, axisLabel: { color: t.ink2, fontSize: 12, fontWeight: 600, width: 96, overflow: 'break' } }) : axisVal(persen),
    series: SEGMENTS.map(seg => ({ name: seg, type: 'bar', barGap: '12%', barMaxWidth: sempit ? 14 : 40, itemStyle: { color: t.seg[seg], borderRadius: sempit ? [0, 4, 4, 0] : [4, 4, 0, 0] }, label: { show: true, position: sempit ? 'right' : 'top', formatter: '{c}%', color: t.ink2, fontWeight: 700, fontSize: 11 }, data: metrics.map(([k]) => r.segments.find(s => s.name === seg)?.[k] ?? 0) })),
  }), p => { if (!admin()) return; const [metric, label] = metrics[p.dataIndex]; openDrawer(GROUPS[segGroup(metric, label, p.seriesName, p.value)]); });
  if (o.mekari_users) {
    const named = (el, title, data, pick, note) => {
      const keys = {};
      const getGroup = seg => { const list = ms.filter(m => m.segment === seg && pick(m)); return keys[seg] ||= group(`${title} · ${seg}`, note(list.length), list); };
      mountChart(el, baseOpt({ grid: { left: 8, right: 40, top: 4, bottom: 4, containLabel: true },
        tooltip: richTooltip(p => { const seg = SEGMENTS[p.dataIndex], list = ms.filter(m => m.segment === seg && pick(m)); return ttHead(`${title} · ${seg}`, fmt(p.value), note(list.length)) + ttMembers(list, getGroup(seg), { total: p.value }) + '</div>'; }),
        xAxis: axisVal({ show: false }), yAxis: axisCat(SEGMENTS),
        series: [{ type: 'bar', barWidth: 20, data: SEGMENTS.map(s => ({ value: data(s), itemStyle: { color: t.seg[s], borderRadius: [0, 4, 4, 0] } })), label: { show: true, position: 'right', color: t.ink2, fontWeight: 700 } }] }),
      p => { if (admin()) openDrawer(GROUPS[getGroup(SEGMENTS[p.dataIndex])]); });
    };
    named($('#c-mekari'), `${ORG.product} users`, s => o.mekari_users[s]?.n ?? 0, m => (m.mekari || '').startsWith('Yes'), n => `Dari database registrasi: ${n} member menjawab "Yes" sebagai pengguna ${ORG.product}.`);
    named($('#c-ent'), 'Enterprise / C-level', s => o.enterprise[s] ?? 0, m => m.enterprise === 'Enterprise / C-level', n => `Dari database registrasi: ${n} member ditandai Enterprise / C-level.`);
  }
}

// =====================================================================
// EVENT
// =====================================================================
// Activities straight from the Master Event sheet: always read fresh, shown whatever report month is picked
const hasSheets = () => !!S.meta?.live && !window.DemoEvents;
const sheetEvents = () => api('/api/sheet-events', { method: 'GET' });
const jam = iso => (iso || '').slice(11, 19) || '—';
const stampHtml = checked => `Sinkronisasi terakhir pukul <b id="sheet-stamp">${jam(checked)}</b>`;

// Membership from the two member sheets: Eligible / Non Eligible, then the Master CRM status
const memberStatus = () => api('/api/member-status', { method: 'GET' });
const MEMBER_CLS = { 'Fully Onboarded': 'good', 'General Member': '', Pending: 'warn', Churned: 'bad' };
const memberChip = s => s ? `<span class="chip ${MEMBER_CLS[s] ?? ''}">${esc(s)}</span>` : '<span class="muted">—</span>';
const eligibleChip = x => x.eligible === undefined ? '<span class="muted">—</span>' : x.eligible ? '<span class="chip good">Eligible</span>' : `<span class="chip bad">Non Eligible</span><div class="kpi-desc">${esc(x.reason)}</div>`;

async function pageMemberStatus(view) {
  const ms = await members(), MS = await memberStatus();
  if (!MS.ready) { view.innerHTML = empty('Status belum siap', 'Spreadsheet member belum selesai dibaca. Coba lagi sebentar.'); return; }
  const of = x => ms.filter(m => MS.by_member[m.id] === x), other = Object.values(MS.non_eligible).reduce((a, b) => a + b, 0);
  const none = ms.filter(m => !MS.by_member[m.id]);
  const what = { Pending: 'Eligible, proses onboarding belum mulai atau belum selesai.', 'General Member': 'Anggota umum komunitas.', 'Fully Onboarded': 'Onboarding selesai.', Churned: 'Sudah keluar dari komunitas.' };
  view.innerHTML = `
  ${pageHead('Membership', 'Member Status', `Status keanggotaan dan onboarding member ${ORG.short}. ${stampHtml(MS.checked)}.`)}
  <div class="grid g2">
    ${kpi({ label: 'Eligible', value: fmt(MS.eligible), ico: 'check', color: 'var(--good)', desc: `Punya status di bawah ini${none.length ? ` · ${none.length} belum ada di Master CRM` : ''}` })}
    ${kpi({ label: 'Non Eligible', value: fmt(other), ico: 'out', color: 'var(--bad)', desc: Object.entries(MS.non_eligible).map(([k, v]) => `${v} ${k.toLowerCase()}`).join(' · ') })}
  </div>
  <section class="section">${sectionHead('Status of Eligible Members', 'Klik angka untuk melihat orangnya.')}
    <div class="grid g4">${MS.statuses.map(x => kpi({ label: x, value: fmt(of(x).length), pop: pop(x, fmt(of(x).length), what[x], of(x)), ico: 'users', desc: what[x], extra: `<button type="button" class="link small mt-2" data-group="${group(x, what[x], of(x))}">View list ${icon('right')}</button>` })).join('')}</div></section>`;
}

// Public / private: the team chooses per event; the statistics follow at once
const KIND_LABEL = { public: 'Public', private: 'Private', '': 'Uncategorized' };
const KIND_CLS = { public: 'good', private: 'warn', '': '' };
const hasTypes = () => !window.DemoEvents && !window.CV_ANON;
const eventTypes = () => api('/api/event-types', { method: 'GET' });
const kindChip = k => `<span class="chip ${KIND_CLS[k]}">${KIND_LABEL[k]}</span>`;
const kindSelect = (e, write) => write ? `<select class="select sm" data-kind="${esc(e.key)}" aria-label="Category for ${esc(e.name)}">${['', 'public', 'private'].map(k => `<option value="${k}" ${e.visibility === k ? 'selected' : ''}>${KIND_LABEL[k]}</option>`).join('')}</select>` : kindChip(e.visibility);
const TF = { kind: 'all' };

function typeStats(list) {
  const sum = (l, k) => l.reduce((a, e) => a + (e[k] || 0), 0), counted = list.filter(e => e.attended !== null);
  const reg = sum(list, 'registrants'), rows = sum(list, 'rows'), mine = sum(list, 'member_rows'), came = sum(counted, 'attended'), base = sum(counted, 'registrants');
  const pct = (a, b) => b ? `${Math.round(a / b * 100)}%` : '—';
  return {
    'Activities': fmt(list.length), 'Total registrants': fmt(reg), 'Avg registrants / activity': list.length ? fmt(Math.round(reg / list.length)) : '—',
    'Total attended': counted.length ? fmt(came) : '—', 'Attendance rate': pct(came, base), 'No attendance data': fmt(list.length - counted.length),
    'Member share': pct(mine, rows), 'Non-member registrants': rows ? fmt(rows - mine) : '—', 'Unique members reached': fmt(new Set(list.flatMap(e => e.members)).size),
  };
}

function bindKinds(after) {
  document.querySelectorAll('[data-kind]').forEach(el => {
    let prev = el.value;
    el.onchange = async () => {
      el.disabled = true;
      try {
        await api('/api/event-types', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key: el.dataset.kind, visibility: el.value }) });
        prev = el.value; S.cache.clear(); toast('Category saved'); await after();
      } catch (err) { el.value = prev; toast(err.message); }
      finally { el.disabled = false; }
    };
  });
}

async function pageEventTypes(view) {
  const d = await eventTypes();
  setCrumbs([['Activities', '#/events'], ['Public vs Private', '']]);
  const draw = list => {
    const of = k => list.filter(e => e.visibility === k), kinds = ['public', 'private', ''], stats = kinds.map(k => typeStats(of(k)));
    const shown = TF.kind === 'all' ? list : of(TF.kind === 'none' ? '' : TF.kind);
    view.innerHTML = `
    ${pageHead('Activities', 'Public vs Private', `${list.length} event. Pilih kategori tiap event di daftar bawah; angka di atas langsung mengikuti.`)}
    ${callout('<strong>Public</strong>: pendaftaran terbuka untuk siapa saja, termasuk yang belum menjadi member. <strong>Private</strong>: hanya untuk member atau undangan. Kolom "Member" di daftar membantu menentukan.')}
    <div class="grid g3 mt-4">${kinds.map((k, i) => kpi({ label: KIND_LABEL[k], value: fmt(of(k).length), ico: 'calendar', desc: `${stats[i]['Total registrants']} pendaftar · kehadiran ${stats[i]['Attendance rate']}` })).join('')}</div>
    <section class="section">${sectionHead('Statistics by Category', 'Kehadiran dihitung dari event yang punya data hadir. "Member" dihitung dari baris pendaftaran di spreadsheet atau aplikasi.')}
      ${table([{ t: 'Metric' }, ...kinds.map(k => ({ t: KIND_LABEL[k], r: true }))], Object.keys(stats[0]).map(m => [m, ...stats.map(x => x[m])]))}</section>
    <section class="section">${sectionHead('All Events', 'Terbaru di atas.', `<select class="select" id="tf-kind" aria-label="Filter by category">${[['all', 'All categories'], ['public', 'Public'], ['private', 'Private'], ['none', 'Uncategorized']].map(([v, l]) => `<option value="${v}" ${TF.kind === v ? 'selected' : ''}>${l}</option>`).join('')}</select>`)}
      ${shown.length ? table([{ t: 'Event' }, { t: 'Date' }, { t: 'Registrants', r: true }, { t: 'Attended', r: true }, { t: 'Member', r: true }, { t: 'Category' }],
        shown.map(e => [`<b>${esc(e.name)}</b><div class="kpi-desc">${esc(e.source)}</div>`, e.date ? tgl(e.date) : '—', fmt(e.registrants), e.attended === null ? '—' : fmt(e.attended), e.rows ? `${Math.round(e.member_rows / e.rows * 100)}%` : '—', kindSelect(e, d.can_write)]), { stack: true })
        : empty('Belum ada event di kategori ini', 'Ubah filter kategori di atas.')}</section>`;
    $('#tf-kind').onchange = ev => { TF.kind = ev.target.value; draw(list); };
    bindKinds(async () => { const y = scrollY; draw((await eventTypes()).events); scrollTo(0, y); });
  };
  draw(d.events);
}

// Monthly Report: one page in the app, and a PDF in the slide format of the monthly meeting.
// The server sends the month as data; what the team types in (targets, Instagram, insights, ...) is saved as they type.
const RP_GROUPS = d => {
  const seg = d.segments;
  const perSeg = (key, a, b) => seg.map(s => ({ row: true, label: s, a: { path: `${key}|${s}|${a[0]}`, hint: a[1] }, b: b && { path: `${key}|${s}|${b[0]}`, hint: b[1] } }));
  return [
    { t: 'Meeting date', to: 'rp-top', fields: [{ path: 'meet_date', label: 'Meeting date', type: 'date' }] },
    { t: 'Key metrics', to: 'rp-key', fields: [{ path: 'eligible', label: 'Eligible' }, { path: 'existing', label: 'Existing' }, { path: 'churned', label: 'Churned' }] },
    { t: 'Targets', to: 'rp-target', fields: d.targets.map((x, i) => ({ row: true, label: x.name, a: { path: `targets|${i}|actual`, hint: 'Actual' }, b: { path: `targets|${i}|target`, hint: 'Target' } })) },
    { t: `${ORG.product || 'Product'} users`, to: 'rp-segment', fields: perSeg('mekari', ['n', 'Count'], ['delta', 'Monthly delta']) },
    { t: 'Enterprise & C-level', to: 'rp-segment', fields: seg.map(s => ({ row: true, label: s, a: { path: `enterprise|${s}`, hint: 'Count' } })) },
    { t: 'Health Score headline', to: 'rp-health', fields: [{ path: 'headline', label: 'Headline summary', area: 2 }] },
    { t: 'Member forecast', to: 'rp-growth', fields: [{ path: 'forecast', label: 'Satu bulan per baris, mis. 2026-12 = 560', area: 3 }] },
    { t: 'Instagram', to: 'rp-instagram', fields: [{ path: 'instagram', label: 'Tipe | Judul | Tanggal | Status, satu konten per baris', area: 4 }] },
    { t: 'Insights', to: 'rp-notes', fields: [{ path: 'insights', label: 'Satu temuan per baris', area: 4 }] },
    { t: 'Next month strategy', to: 'rp-notes', fields: [{ path: 'strategy', label: 'Satu langkah per baris', area: 4 }] },
  ];
};
const rpGet = (o, path) => path.split('|').reduce((x, k) => (x == null ? x : x[k]), o);
function rpInput(f, d) {
  const typed = rpGet(d.inputs, f.path), shown = rpGet(d.effective, f.path), v = x => x === null || x === undefined ? '' : x;
  const attrs = `data-path="${esc(f.path)}" class="input rp-in ${v(typed) !== '' ? 'rp-set' : ''}" placeholder="${esc(f.area ? '' : v(shown))}" aria-label="${esc(f.label || f.hint || f.path)}"`;
  // a text box starts with what the report shows now; it only counts as typed once changed
  return f.area ? `<textarea ${attrs} data-eff="${esc(v(shown))}" rows="${f.area}">${esc(v(typed) !== '' ? v(typed) : v(shown))}</textarea>` : `<input ${attrs} type="${f.type || 'number'}" value="${esc(v(typed))}">`;
}

function reportPanel(d) {
  const group = g => `<section class="rp-grp" data-to="${g.to}"><h3>${esc(g.t)}</h3>${g.fields.map(f => f.row
    ? `<div class="rp-row"><span class="rp-lab">${esc(f.label)}</span>${rpInput({ ...f.a, label: `${f.label} ${f.a.hint}` }, d)}${f.b ? rpInput({ ...f.b, label: `${f.label} ${f.b.hint}` }, d) : '<span></span>'}</div>`
    : `<label class="fld"><span>${esc(f.label)}</span>${rpInput(f, d)}</label>`).join('')}</section>`;
  return `<aside class="rp-panel" id="rp-panel" aria-label="Edit report data">
    <div class="rp-claude"><label for="rp-note">Ask Claude</label>
      <textarea id="rp-note" class="input" rows="2" placeholder="Catatan untuk Claude, mis. tekankan retensi (boleh kosong)"></textarea>
      <button type="button" class="btn sm" id="rp-draft">Draft headline, insights &amp; strategy</button>
      <p class="kpi-desc" id="rp-claude-msg">Hanya angka ringkasan yang dikirim, tanpa nama atau kontak member.</p></div>
    <div class="rp-status" id="rp-save" role="status">Auto-saved</div>
    ${RP_GROUPS(d).map(group).join('')}
    <p class="kpi-desc">Kotak bergaris ungu menimpa angka resmi. Kosongkan kotaknya untuk kembali ke angka resmi.</p></aside>`;
}

const rpDelta = (now, before, unit = '') => before == null || now == null ? null : { dir: now > before ? 'up' : now < before ? 'down' : 'flat', text: `${now > before ? '+' : ''}${Math.round((now - before) * 10) / 10}${unit} vs ${before}` };

function reportBody(d) {
  const k = d.key, retention = k.retention ?? (k.eligible && k.existing != null ? Math.round(k.existing / k.eligible * 100) : null);
  const sec = (id, title, desc, inner, right = '') => `<section class="section" id="${id}">${sectionHead(title, desc, right)}${inner}</section>`;
  const none = (title, text) => `<div class="card">${empty(title, text)}</div>`;
  const out = [];

  out.push(sec('rp-key', `Key Metrics · ${esc(d.label)}`, '', k.eligible == null && k.existing == null && k.churned == null
    ? none('No key metrics yet', d.can_edit ? 'Isi Eligible, Existing, dan Churned di panel isian.' : 'Belum diisi tim.')
    : `<div class="grid g4">${[
      ['Eligible registrants', fmt(k.eligible), 'users', 'Lolos seleksi'], ['Total existing members', fmt(k.existing), 'check', 'Masih aktif'],
      ['Retention rate', retention == null ? '—' : `${retention}`, 'spark', 'Existing dibagi eligible'], ['Churned', fmt(k.churned), 'user', 'Keluar komunitas']]
      .map(([label, value, ico, desc], i) => kpi({ label, value, unit: i === 2 && retention != null ? '%' : '', ico, desc })).join('')}</div>`));

  const hit = d.targets.filter(t => t.actual != null);
  out.push(sec('rp-target', 'Targets', '', hit.length
    ? `<div class="grid g4">${hit.map(t => { const p = t.target ? Math.round(t.actual / t.target * 100) : null; return `<div class="card kpi"><div class="kpi-label">${esc(t.name)}</div>
        <div class="kpi-value num">${fmt(t.actual)}<small>/${fmt(t.target)}</small></div>${bar(p ?? 0, 100, p >= 100 ? 'var(--good)' : 'var(--brand)', true)}<div class="kpi-desc mt-2">${p == null ? '' : `${p}% dari target`}</div></div>`; }).join('')}</div>`
    : none('No target progress yet', d.can_edit ? 'Isi capaian di panel isian.' : 'Belum diisi tim.')));

  if (d.chs.value != null && d.tiers.some(t => t.total)) {
    const delta = rpDelta(d.chs.value, d.chs.prev), head = d.headline || [d.chs.status, d.chs.desc].filter(Boolean).join(': ');
    out.push(sec('rp-health', 'Community Health Score', '', `<div class="card rp-health"><div class="rp-score num">${d.chs.value}</div><div><div class="card-title">${esc(head)}</div>
      <div class="chips my-2">${delta ? `<span class="delta ${delta.dir}">${delta.dir === 'up' ? '▲' : delta.dir === 'down' ? '▼' : '•'} ${esc(delta.text)} bulan lalu</span>` : ''}</div>
      ${d.er.value != null ? `<div class="kpi-desc">Engagement rate kumulatif ${d.er.value}%: ${fmt(d.er.num)} dari ${fmt(d.er.den)} member aktif</div>` : ''}</div></div>
      <div class="grid g4 mt-3">${d.dimensions.map(x => `<div class="card kpi"><div class="kpi-label">${esc(x.name)} <span class="muted">weight ${Math.round(x.weight * 100)}%</span></div><div class="kpi-value num">${x.value}</div>${bar(x.value, 100, dimColor(x), true)}<div class="kpi-desc mt-2">${(x.detail || []).map(esc).join('<br>')}</div></div>`).join('')}</div>`));
  }

  if (d.growth.some(g => g.total)) {
    out.push(sec('rp-growth', 'Member Growth', 'Member baru per bulan, dan total dari waktu ke waktu.', `<div class="grid g2"><div class="card"><div class="card-title">New members per month</div><div class="chart" id="rp-chart-new"></div></div><div class="card"><div class="card-title">Total members</div><div class="chart" id="rp-chart-total"></div></div></div>`));
  }

  if (d.tiers.some(t => t.total)) {
    out.push(sec('rp-tier', 'Tier Distribution', '', `<div class="grid g-side"><div class="card"><div class="chart" id="rp-chart-tier"></div></div><div class="card">${table([{ t: 'Tier' }, { t: 'Criteria (pts)', r: true }, { t: 'Members', r: true }], d.tiers.map(t => [esc(t.name), esc(t.criteria), fmt(t.total)]))}</div></div>`));
  }

  const stats = d.segment_stats;
  if (stats.length) {
    out.push(sec('rp-segment', 'Members by Segment', '', `<div class="grid g3">${d.segments.map(s => {
      const x = stats.find(y => y.name === s) || {}, m = d.mekari[s] || {}, e = d.enterprise[s], w = d.wag[s];
      const row = (l, v) => v == null ? '' : `<div class="rp-kv"><span>${l}</span><b class="num">${v}</b></div>`;
      return `<div class="card"><div class="card-head"><div class="card-title">${esc(s)}</div>${segChip(s)}</div>
        <div class="kpi-value num">${fmt(w ?? x.now)}<small>members</small></div>${row('New this month', x.new)}${row('Churn this month', x.churn)}${row('Attended activity', x.event_pct == null ? null : `${x.event_pct}%`)}${row('Active on WhatsApp', x.wa_pct == null ? null : `${x.wa_pct}%`)}
        ${row(`${esc(ORG.product || 'Product')} users`, m.n == null ? null : `${m.n}${m.delta ? ` (${m.delta > 0 ? '+' : ''}${m.delta})` : ''}`)}${row('Enterprise & C-level', e)}</div>`; }).join('')}</div>`));
  }

  const ev = d.events, reg = ev.reduce((a, e) => a + e.reg, 0), att = ev.reduce((a, e) => a + e.att, 0);
  out.push(sec('rp-events', `Activities · ${esc(d.label)}`, ev.length ? `${ev.length} event, ${fmt(reg)} pendaftar, ${fmt(att)} hadir.` : '', ev.length
    ? table([{ t: 'Activity' }, { t: 'Date' }, { t: 'Registrants', r: true }, { t: 'Attended', r: true }, { t: 'Attendance', r: true }], ev.map(e => [esc(e.name), tgl(e.date), fmt(e.reg), fmt(e.att), e.reg ? `${Math.round(e.att / e.reg * 100)}%` : '—']))
    : none('No activities this month', '')));

  if (d.top.length) {
    out.push(sec('rp-top10', 'Top 10 Members by Engagement Score', '', table([{ t: '#', r: true }, { t: 'Name' }, { t: 'Segment' }, { t: 'Activities', r: true }, { t: 'WA messages', r: true }, { t: 'Score', r: true }, { t: 'Tier' }],
      d.top.map((m, i) => [i + 1, `<b>${esc(m.name)}</b>`, esc(m.segment), m.events, m.wa, m.score, esc(m.tier)]))));
  }
  if (d.segments.some(s => (d.near[s] || []).length)) {
    out.push(sec('rp-near', 'Candidates for Engaged', 'Observer dengan poin tertinggi di tiap segmen.', `<div class="grid g3">${d.segments.map(s => `<div class="card"><div class="card-title">${esc(s)}</div>${table([{ t: 'Name' }, { t: 'Points', r: true }], (d.near[s] || []).slice(0, 8).map(([n, p]) => [esc(n), p]))}</div>`).join('')}</div>`));
  }
  if (d.contributors.length) {
    out.push(sec('rp-people', 'Contributors', 'MC, speaker, dan moderator periode ini.', table([{ t: 'Name' }, { t: 'Segment' }, { t: 'Role' }, { t: 'Activity' }, { t: 'Date' }],
      d.contributors.map(c => [`<b>${esc(c.name)}</b>`, esc(c.segment), esc(c.role), esc(c.event), tgl(c.date)]))));
  }
  if (d.churned.length) {
    out.push(sec('rp-churn', 'Churned Members', `${d.churned.length} member dengan tanggal keluar sampai bulan ini.`, table([{ t: 'Name' }, { t: 'Company' }, { t: 'Exit date' }], d.churned.map(c => [`<b>${esc(c.name)}</b>`, esc(c.company || '—'), tgl(c.date)]))));
  }
  out.push(sec('rp-instagram', 'Instagram Delivery', '', d.instagram.length
    ? table([{ t: 'Type' }, { t: 'Title' }, { t: 'Date' }, { t: 'Status' }], d.instagram.map(p => [esc(p.type), esc(p.title), tgl(p.date), esc(p.status)]))
    : none('No Instagram content yet', d.can_edit ? 'Isi di panel isian.' : 'Belum diisi tim.')));

  if (d.insights.length || d.strategy.length || d.notes.length || d.month_note) {
    const list = l => `<ul class="rp-list">${l.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`;
    out.push(sec('rp-notes', 'Insights & Strategy', '', `<div class="grid g2">${d.insights.length ? `<div class="card"><div class="card-title">Insights</div>${list(d.insights)}</div>` : ''}${d.strategy.length ? `<div class="card"><div class="card-title">Next Month Strategy</div>${list(d.strategy)}</div>` : ''}</div>
      ${d.month_note || d.notes.length ? `<div class="card mt-3">${d.month_note ? `<div class="rp-note">${d.month_note}</div>` : ''}${d.notes.length ? `<ul class="rp-list">${d.notes.map(n => `<li>${n}</li>`).join('')}</ul>` : ''}</div>` : ''}`));
  }
  if (d.comparison.length) {
    out.push(sec('rp-compare', `${esc(d.prev_label || 'Previous month')} vs ${esc(d.label)}`, '', table([{ t: 'Metric' }, { t: d.prev_label || 'Previous', r: true }, { t: 'Current', r: true }, { t: 'Delta', r: true }, { t: 'Notes' }],
      d.comparison.map(c => [esc(c.metric), esc(c.prev), esc(c.now), `<span class="${c.dir === 'up' ? 'up' : c.dir === 'down' ? 'down' : ''}">${esc(c.delta)}</span>`, esc(c.note)]))));
  }
  return out.join('');
}

function reportCharts(d) {
  const t = T();
  if ($('#rp-chart-new')) {
    const months = d.growth.slice(-16), names = months.map(g => monthLabel(g.month));
    mountChart($('#rp-chart-new'), baseOpt({
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } }, legend: { top: 0, textStyle: { color: t.ink2 }, icon: 'circle' }, grid: { left: 8, right: 8, top: 36, bottom: 8, containLabel: true },
      xAxis: axisCat(names, { axisLabel: { color: t.muted, fontSize: 11, interval: 0, rotate: 45 } }), yAxis: axisVal(),
      series: d.segments.map(s => ({ name: s, type: 'bar', stack: 'new', barMaxWidth: 22, itemStyle: { color: t.seg[s], borderColor: t.surface, borderWidth: 1 }, data: months.map(g => g[s] || 0) })),
    }));
    let run = 0;
    const all = d.growth.map(g => (run += g.total)), fc = Object.keys(d.forecast).sort();
    const cats = [...new Set([...d.growth.map(g => g.month), ...fc])].sort();
    const total = Object.fromEntries(d.growth.map((g, i) => [g.month, all[i]]));
    mountChart($('#rp-chart-total'), baseOpt({
      tooltip: { trigger: 'axis' }, legend: { top: 0, textStyle: { color: t.ink2 }, icon: 'circle' }, grid: { left: 8, right: 16, top: 36, bottom: 8, containLabel: true },
      xAxis: axisCat(cats.map(monthLabel), { axisLabel: { color: t.muted, fontSize: 11, interval: 'auto' } }), yAxis: axisVal(),
      series: [{ name: 'Total members', type: 'line', smooth: true, showSymbol: false, lineStyle: { width: 3, color: t.brand }, itemStyle: { color: t.brand }, data: cats.map(m => total[m] ?? null) },
        ...(fc.length ? [{ name: 'Forecast', type: 'line', smooth: true, showSymbol: false, lineStyle: { width: 2, type: 'dashed', color: t.warn }, itemStyle: { color: t.warn }, data: cats.map(m => d.forecast[m] ?? null) }] : [])],
    }));
  }
  if ($('#rp-chart-tier')) {
    const tiers = [...d.tiers].reverse();
    mountChart($('#rp-chart-tier'), baseOpt({
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } }, legend: { top: 0, textStyle: { color: t.ink2 }, icon: 'circle' }, grid: { left: 8, right: 40, top: 36, bottom: 8, containLabel: true },
      xAxis: axisVal({ show: false }), yAxis: axisCat(tiers.map(x => x.name)),
      series: [...d.segments.map(s => ({ name: s, type: 'bar', stack: 'tier', barWidth: 24, itemStyle: { color: t.seg[s], borderColor: t.surface, borderWidth: 2, borderRadius: 4 }, data: tiers.map(x => x.counts[s]) })),
        { type: 'bar', stack: 'tier', data: tiers.map(() => 0), tooltip: { show: false }, silent: true, label: { show: true, position: 'right', formatter: p => fmt(tiers[p.dataIndex].total), color: t.ink, fontWeight: 700 } }],
    }));
  }
}

async function pageReport(view) {
  let d = await api('/api/monthly-report');
  setCrumbs([['Monthly Report', '#/report']]);
  if (d.empty) { view.innerHTML = `${pageHead('Monthly', 'Monthly Report', '')}${empty('Belum ada data bulanan', 'Report terisi setelah data diunggah.')}`; return; }
  const link = `/api/monthly-report/pdf?mode=${encodeURIComponent(S.mode)}&period=${encodeURIComponent(S.period || '')}`;
  const picker = `<select class="select" id="rp-month" aria-label="Report month">${$('#period').innerHTML}</select>`;
  const actions = `${picker}${d.can_edit ? ` <button type="button" class="btn ghost" id="rp-edit" aria-pressed="false">${icon('edit')} Edit report data</button>` : ''}${d.pdf ? ` <a class="btn" id="rp-pdf" href="${esc(link)}" download>${icon('download')} Export PDF</a>` : ''}`;
  view.innerHTML = `<div id="rp-top">${pageHead('Monthly', 'Monthly Report', `<span id="rp-lead"></span>`, `<div class="rp-actions">${actions}</div>`)}</div>
    <div id="rp-miss"></div><div class="rp-wrap" id="rp-wrap"><div id="rp-side"></div><div id="rp-body"></div></div><div id="rp-trend-box"></div>`;
  outlookInto('#rp-trend-box', outlookTrend);
  const draw = () => {
    disposeCharts();
    const lead = $('#rp-lead'), miss = $('#rp-miss'), body = $('#rp-body');
    if (!lead || !body) return;
    lead.textContent = `Laporan ${d.label}. Export PDF membuat ${d.slides} slide dengan format Monthly Meeting.`;
    miss.innerHTML = d.can_edit && d.missing.length ? callout(`<strong>Belum masuk PDF karena datanya kosong:</strong> ${d.missing.map(esc).join(', ')}.`) : '';
    body.innerHTML = reportBody(d); reportCharts(d);
  };
  draw();
  $('#rp-month').value = $('#period').value;
  $('#rp-month').onchange = e => { const top = $('#period'); top.value = e.target.value; top.dispatchEvent(new Event('change')); };
  if ($('#rp-pdf')) $('#rp-pdf').onclick = () => toast('Preparing PDF…');
  if (!d.can_edit) return;
  let stopPanel = null;
  $('#rp-edit').onclick = ev => {
    const open = $('#rp-wrap').classList.toggle('editing'); ev.currentTarget.setAttribute('aria-pressed', open);
    stopPanel?.(); stopPanel = null;
    $('#rp-side').innerHTML = open ? reportPanel(d) : '';
    if (open) stopPanel = bindReportPanel(d, async () => { S.cache.clear(); const y = scrollY; d = await api('/api/monthly-report'); draw(); scrollTo(0, y); });
    setTimeout(() => CHARTS.forEach(c => c.resize()), 50);
  };
}

function bindReportPanel(d, redraw) {
  const panel = $('#rp-panel'), say = t => { const el = $('#rp-save'); if (el) el.textContent = t; };
  const post = (path, body) => api(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const collect = () => {
    const inputs = { targets: d.targets.map(() => ({})), mekari: {}, enterprise: {} };
    panel.querySelectorAll('[data-path]').forEach(el => {
      const p = el.dataset.path.split('|'); let o = inputs;
      for (const k of p.slice(0, -1)) o = o[k] ??= {};
      const text = el.value.trim();
      o[p[p.length - 1]] = el.dataset.eff !== undefined && text === el.dataset.eff.trim() ? '' : text;
    });
    return inputs;
  };
  let timer = null, busy = false, again = false;
  const save = async () => {
    if (!panel.isConnected) return;
    if (busy) { again = true; return; }
    busy = true; say('Saving…');
    try { await post('/api/monthly-report', { inputs: collect() }); if (panel.isConnected) { await redraw(); say('Saved'); } }
    catch (err) { say(err.message); }
    busy = false;
    if (again && panel.isConnected) { again = false; save(); }
  };
  panel.addEventListener('input', ev => {
    if (!ev.target.matches('[data-path]')) return;
    const text = ev.target.value.trim();
    const isSet = ev.target.dataset.eff !== undefined ? text !== ev.target.dataset.eff.trim() : text !== '';
    ev.target.classList.toggle('rp-set', isSet);
    say('Editing…'); clearTimeout(timer); timer = setTimeout(save, 800);
  });
  let last = '';
  panel.addEventListener('focusin', ev => {   // the field you click shows the part of the report it feeds
    const g = ev.target.closest('.rp-grp'); if (!g || g.dataset.to === last) return;
    last = g.dataset.to; document.getElementById(last)?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  });
  $('#rp-draft').onclick = async ev => {
    clearTimeout(timer);
    const button = ev.currentTarget, msg = $('#rp-claude-msg');
    button.disabled = true; msg.textContent = 'Claude sedang menyusun…';
    try {
      const r = await post('/api/monthly-report/draft', { note: $('#rp-note').value.trim() });
      if (!panel.isConnected) return;
      for (const [key, text] of [['headline', r.headline], ['insights', r.insights.join('\n')], ['strategy', r.strategy.join('\n')]]) {
        const el = panel.querySelector(`[data-path="${key}"]`); if (el) { el.value = text; el.classList.add('rp-set'); }
      }
      msg.textContent = 'Draf sudah masuk ke laporan. Ubah langsung di kolom, atau kosongkan untuk membatalkan.';
      await save();
    } catch (err) { if (msg) msg.textContent = err.message; }
    if (button.isConnected) button.disabled = false;
  };
  return () => clearTimeout(timer);
}

function sheetCard(e) {
  const mine = e.registrants.filter(r => r.id).length, ok = k => e.registrants.filter(r => r[k] === true).length;
  return `<a class="card card-link" href="#/sheet/${esc(e.gid)}"><div class="card-head"><div><div class="card-title">${esc(e.name)}</div><div class="card-sub">${tgl(e.date)}</div></div><div class="chips">${e.kind === undefined ? '' : kindChip(e.kind)}<span class="chip ${e.upcoming ? 'good' : ''}">${e.upcoming ? 'Upcoming' : 'Held'}</span></div></div>
    <div class="fs-26 fw-700 num">${fmt(e.rows)} <small class="muted fs-13">registrants</small></div>
    <div class="kpi-desc">${mine} member ${esc(ORG.short)} · ${e.registrants.some(r => r.eligible !== undefined) ? `${e.registrants.filter(r => r.eligible === false).length} non eligible · ` : ''}${ok('qualified')} qualified · ${ok('confirmed')} confirmed${e.upcoming ? '' : ` · ${ok('attended')} hadir`}</div></a>`;
}

function sheetSection(SE) {
  const coming = SE.events.filter(e => e.upcoming), held = SE.events.filter(e => !e.upcoming);
  return `<section class="section mt-0">${sectionHead('Upcoming Events', `Daftar event mendatang dari Master Event. ${stampHtml(SE.checked)}.`, can('import') ? `<button class="btn ghost" type="button" id="sheet-now">${icon('upload')} Sync now</button>` : '')}
    ${(SE.errors || []).map(x => callout(`<strong>Perubahan sheet belum diterapkan.</strong> ${esc(x)}`, 'warn', 'alert')).join('')}
    ${coming.length ? `<div class="grid g3">${coming.map(sheetCard).join('')}</div>` : empty('Belum ada event mendatang di sheet', 'Event baru muncul di sini kalau nama tabnya memuat tanggal, mis. "Webinar X 15 Jan".')}</section>
    ${held.length ? `<section class="section">${sectionHead('Held Since the Last Report', 'Event setelah laporan terakhir. Kehadiran dihitung ke poin kalau tab-nya sudah menandai kolom Attend.')}<div class="grid g3">${held.map(sheetCard).join('')}</div></section>` : ''}`;
}

function bindSheetNow() {
  const b = $('#sheet-now');
  if (b) b.onclick = async () => {
    const prev = b.innerHTML;
    b.disabled = true; b.textContent = 'Syncing…';
    try { await api('/api/sheet-events', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }); resetData(); await loadMeta(); await route(); toast('Synced with spreadsheet'); }
    catch (err) { toast(err.message); b.disabled = false; b.innerHTML = prev; }
  };
}

async function pageSheetEvent(view, gid) {
  await members();
  const SE = hasSheets() ? await sheetEvents() : { events: [] };
  const e = SE.events.find(x => x.gid === gid);
  const ET = e && hasTypes() ? await eventTypes() : null, kind = ET?.events.find(x => x.key === `tab:${gid}`);
  if (!e) { view.innerHTML = empty('Event tidak ditemukan', 'Tab event ini tidak ada lagi di spreadsheet.'); return; }
  setCrumbs([['Activities', '#/events'], [e.name, '']]);
  const n = k => e.registrants.filter(r => r[k] === true).length, mine = e.registrants.filter(r => r.id).length;
  const mark = v => v === true ? '<span class="chip good">Yes</span>' : v === false ? '<span class="muted">No</span>' : '<span class="muted">—</span>';
  view.innerHTML = `${pageHead(e.upcoming ? 'Upcoming Event' : 'Event', esc(e.name), `${tgl(e.date)}. ${stampHtml(SE.checked)}.`, can('import') ? `<button class="btn ghost" type="button" id="sheet-now">${icon('upload')} Sync now</button>` : '')}
    ${kind ? `<div class="toolbar"><span class="kpi-desc">Activity category</span>${kindSelect(kind, ET.can_write)}</div>` : ''}
    <div class="grid g4">
      ${kpi({ label: 'Registrants', value: fmt(e.rows), ico: 'users', desc: `${mine} cocok dengan member ${esc(ORG.short)}` })}
      ${kpi({ label: 'Qualified', value: fmt(n('qualified')), ico: 'check', color: 'var(--good)', desc: 'Kolom Qualified di sheet' })}
      ${kpi({ label: 'Confirmed', value: fmt(n('confirmed')), ico: 'check', desc: 'Kolom Confirmed Attend' })}
      ${kpi({ label: 'Attended', value: fmt(n('attended')), ico: 'calendar', desc: 'Kolom Attend' })}
    </div>
    ${e.registrants.every(r => r.eligible === undefined) ? '' : `<section class="section">${sectionHead('Member Status of Registrants', `${e.registrants.filter(r => r.eligible).length} eligible, ${e.registrants.filter(r => r.eligible === false).length} non eligible.`)}
      <div class="grid g4">${['Pending', 'General Member', 'Fully Onboarded', 'Churned'].map(x => kpi({ label: x, value: fmt(e.registrants.filter(r => r.status === x).length), ico: 'users' })).join('')}</div></section>`}
    <section class="section">${sectionHead('Registrant List', 'Urutan sama dengan spreadsheet.')}
      ${table([{ t: 'Name' }, { t: 'Eligibility' }, { t: 'Status' }, { t: 'Answer in the form' }, { t: 'Registered' }, { t: 'Qualified' }, { t: 'Confirmed' }, { t: 'Attend' }],
        e.registrants.map(r => [r.id ? `<a class="link" href="#/member/${esc(r.id)}">${esc(r.name || '—')}</a>` : `<b>${esc(r.name || '—')}</b>`,
          eligibleChip(r), memberChip(r.status), esc(r.answer || '—'), r.submitted ? tgl(r.submitted) : '—', mark(r.qualified), mark(r.confirmed), mark(r.attended)]))}
    </section>`;
  bindSheetNow();
  bindKinds(async () => {});
}

const FB_ASPECTS = [['overall', 'Overall'], ['konten', 'Content'], ['moderator', 'Moderator'], ['networking', 'Networking'], ['venue', 'Venue & logistics']];

async function pageEvents(view) {
  await members();
  const SE = hasSheets() ? await sheetEvents() : null;
  const ET = hasTypes() ? await eventTypes() : null;
  if (SE && ET) SE.events.forEach(e => e.kind = ET.events.find(x => x.key === `tab:${e.gid}`)?.visibility || '');
  const typeCount = k => ET.events.filter(e => e.visibility === k).length;
  const types = ET ? `<section class="section mt-0">${sectionHead('Public and Private', `${typeCount('public')} public, ${typeCount('private')} private, ${typeCount('')} belum dikategorikan.`, `<a class="btn ghost" href="#/types">${icon('layers')} Categorize and compare</a>`)}</section>` : '';
  const sheet = types + (SE ? sheetSection(SE) : '');
  const ev = await api('/api/events');
  const AE = await api('/api/app-events');
  setCrumbs([['Activities', '#/events']]);
  const E = ev.events;
  S.eventsAll = E;
  const addBtn = AE.can_write ? `<button type="button" class="btn" id="ev-add">${icon('plus')} Add activity</button>` : '';
  const managed = `<section class="section mt-0">${sectionHead('Activities Managed in the App', 'Event baru beserta checklist persiapan, pendaftar (approve / decline), dan kontributornya. Klik kartu untuk membuka detail.', '')}
    ${AE.events.length ? `<div class="grid g3">${AE.events.map(appEventCard).join('')}</div>` : empty('Belum ada activity yang dikelola di aplikasi', AE.can_write ? 'Klik <b>Add activity</b> untuk membuat event baru lengkap dengan checklist persiapannya.' : 'Tim Communiverse belum menambahkan event baru.', 'calendar')}</section>`;
  const bindAdd = () => { const b = $('#ev-add'); if (b) b.onclick = () => openEventModal(AE); };
  if (!E.length) { view.innerHTML = pageHead('Activities', `${ORG.short} Activities`, '', addBtn) + sheet + managed; bindAdd(); bindSheetNow(); return; }
  const reg = E.reduce((s, e) => s + e.reg, 0), att = E.reduce((s, e) => s + e.att, 0);
  const fb = E.filter(e => e.feedback);
  view.innerHTML = `
  ${pageHead('Cumulative', `${ORG.short} Activities`, `${E.length} event sejak ${tgl(E[0].date)}. Lihat tingkat kehadiran setiap event dan buka detailnya untuk melihat kontributor, feedback, dan peserta.`, addBtn)}
  ${sheet}
  ${sheet ? managed.replace('section mt-0', 'section') : managed}
  <h2 class="sub-title">${KULA ? /*own<*/'Activity recap from monthly reports'/*>own*/ : 'Activity recap'}</h2>
  <div class="grid g4">
    ${kpi({ label: 'Total activities', value: E.length, ico: 'calendar', desc: `${tgl(E[0].date)} – ${tgl(E[E.length - 1].date)}` })}
    ${kpi({ label: 'Total registrants', value: fmt(reg), ico: 'users', desc: `Rata-rata ${Math.round(reg / E.length)} per event` })}
    ${kpi({ label: 'Total attended', value: fmt(att), ico: 'check', color: 'var(--good)', desc: `${fmt(Math.max(0, reg - att))} pendaftaran tidak hadir` })}
    ${kpi({ label: 'Attendance rate', value: pct(att, reg), ico: 'target', color: 'var(--warn)', desc: 'Hadir dibagi pendaftar, seluruh event' })}
  </div>
  <section class="section">${sectionHead('Registrants vs Attendance', 'Perbandingan jumlah pendaftar dan peserta hadir per event.')}
    <div class="card"><div id="c-ev" class="chart tall"></div><div class="legend"><span><i style="background:${T().tier[3]}"></i>Registrants</span><span><i style="background:${T().brand}"></i>Attended</span></div></div></section>
  <section class="section">${sectionHead('Attendance Rate per Activity', 'Persentase pendaftar yang benar-benar hadir.')}
    <div class="card"><div id="c-sr" class="chart short"></div></div></section>
  ${fb.length ? `<section class="section">${sectionHead('Participant Feedback', 'Rata-rata penilaian peserta (skala 1–5) untuk event bulan ini.')}<div class="card"><div id="c-fb" class="chart"></div><div class="legend">${fb.map((e, i) => `<span><i style="background:${['var(--seg-mkt)', 'var(--seg-hr)', 'var(--seg-bo)'][i % 3]}"></i>${esc(e.name)} (${e.feedback.n} responden)</span>`).join('')}</div></div></section>` : ''}
  ${!SE && admin() && ev.later?.length ? `<section class="section">${sectionHead('Activities After the Report Period', 'Pendaftaran yang sudah masuk di sheet Master Event untuk event setelah periode laporan. Belum masuk hitungan poin periode ini.')}<div class="grid g3">${ev.later.map(x => { const ms = x.registrants.filter(r => r.id).map(r => S.byId[r.id]).filter(Boolean); return `<div class="card"><div class="card-head"><div><div class="card-title">${esc(x.name)}</div><div class="card-sub">${tgl(x.date)}</div></div><span class="kpi-ico">${icon('calendar')}</span></div><div class="fs-22 fw-700 num has-pop" ${pop(x.name, `${x.rows} registrants`, 'Member yang sudah mendaftar.', ms)}>${x.rows} <small class="muted fs-13">registrants</small></div><div class="kpi-desc">${ms.length} di antaranya member ${ORG.short}</div></div>`; }).join('')}</div></section>` : ''}
  <section class="section">${sectionHead('All Activities', 'Diurutkan dari yang terbaru.')}<div class="grid g3">${[...E].reverse().map(eventCard).join('')}</div></section>`;
  bindAdd(); bindSheetNow();
  const t = T();
  const labels = E.map(e => (innerWidth < 700 ? tgl(e.date).replace(/ \d{4}$/, '') : tgl(e.date)));
  const evKeys = {};
  const evTip = richTooltip(ps => {
    const e = E[(Array.isArray(ps) ? ps[0] : ps).dataIndex];
    const people = eventPeople(e);
    const k = evKeys[e.i] ||= group(e.name, `${tgl(e.date)} · member yang hadir`, people);
    const con = admin() ? `<div class="tt-sub mt-2">Members attending</div>${ttMembers(people, k)}` : '';
    return `<div class="tt"><div class="tt-title">${esc(e.name)}</div><div class="tt-sub">${tgl(e.date)}</div>
      <div class="tt-grid"><span>Registrants</span><b>${e.reg}</b><span>Attended</span><b>${e.att}</b><span>Absent</span><b>${Math.max(0, e.reg - e.att)}</b><span>Attendance</span><b>${pct(e.att, e.reg, 0)}</b></div>${con}<a class="tt-all tt-all-muted" href="#/event/${e.i}">Open activity page →</a></div>`;
  }, 'axis');
  mountChart($('#c-ev'), baseOpt({ tooltip: evTip, xAxis: axisCat(labels, { axisLabel: { color: t.muted, fontSize: 11, rotate: 45 } }), yAxis: axisVal(),
    series: [{ name: 'Registrants', type: 'bar', barGap: '8%', barMaxWidth: 16, itemStyle: { color: t.tier[3], borderRadius: [4, 4, 0, 0] }, data: E.map(e => e.reg) },
      { name: 'Attended', type: 'bar', barMaxWidth: 16, itemStyle: { color: t.brand, borderRadius: [4, 4, 0, 0] }, data: E.map(e => e.att) }] }), p => { location.hash = `#/event/${E[p.dataIndex].i}`; });
  mountChart($('#c-sr'), baseOpt({ tooltip: evTip, xAxis: axisCat(labels, { axisLabel: { color: t.muted, fontSize: 11, rotate: 45 } }), yAxis: axisVal({ max: 100, axisLabel: { formatter: '{value}%', color: t.muted } }),
    series: [{ type: 'line', smooth: false, symbolSize: 8, lineStyle: { width: 2, color: t.warn }, itemStyle: { color: t.warn }, areaStyle: { color: t.warn, opacity: 0.08 }, data: E.map(e => e.reg ? Math.round(e.att / e.reg * 100) : 0) }] }), p => { location.hash = `#/event/${E[p.dataIndex].i}`; });
  if (fb.length) {
    mountChart($('#c-fb'), baseOpt({ tooltip: richTooltip(ps => `<div class="tt"><div class="tt-title mb-2">${esc(ps[0].axisValue)}</div>${ps.map(p => `<div class="tt-row"><span><i class="tt-key" style="background:${p.color}"></i>${esc(p.seriesName)}</span><b>${p.value} / 5</b></div>`).join('')}<div class="tt-none mt-2">Survei feedback diisi anonim, jadi nilainya tidak bisa ditautkan ke nama responden.</div></div>`, 'axis'),
      xAxis: axisCat(FB_ASPECTS.map(a => a[1])), yAxis: axisVal({ min: 0, max: 5 }),
      series: fb.map((e, i) => ({ name: e.name, type: 'bar', barMaxWidth: 34, itemStyle: { color: Object.values(t.seg)[i % Math.min(SEGMENTS.length, 3)], borderRadius: [4, 4, 0, 0] }, label: { show: true, position: 'top', color: t.ink2, fontSize: 11, fontWeight: 700 }, data: FB_ASPECTS.map(a => e.feedback[a[0]]) })) }));
  }
}

async function pageEvent(view, i) {
  const ev = await api('/api/events'); await members();
  const e = ev.events[+i];
  if (!e) { view.innerHTML = empty('Activity tidak ditemukan', ''); return; }
  setCrumbs([['Activities', '#/events'], [e.name, '']]);
  S.eventsAll = ev.events;
  const sr = e.reg ? e.att / e.reg * 100 : 0;
  const R = e.registrants || [];
  const came = R.filter(r => r.attended !== false), missed = R.filter(r => r.status === 'tidak_hadir' && !r.attended), unknown = R.filter(r => r.status === 'kosong' && !r.attended);
  const mem = l => l.filter(r => r.id), non = l => l.filter(r => !r.id);
  const hadir = eventPeople(e, 'hadir'), tidak = eventPeople(e, 'tidak');
  const noCol = R.length && R.every(r => r.attended === null);
  view.innerHTML = `
  <div class="page-head"><div><div class="eyebrow">${tgl(e.actual_date || e.date)}</div><h1>${esc(e.name)} ${eventInfo(e)}</h1></div></div>
  <div class="grid g4">
    ${kpi({ label: 'Registrants', value: e.reg, ico: 'users', desc: admin() && R.length ? `${mem(R).length} member · ${non(R).length} non-member di sheet` : '', pop: pop('Registrants', e.reg, 'Member yang mendaftar.', eventPeople(e, 'semua'), mem(R).length || undefined) })}
    ${kpi({ label: 'Attended', value: e.att, ico: 'check', color: 'var(--good)', desc: admin() && R.length ? `${mem(came).length} member · ${non(came).length} non-member` : '', pop: pop('Attended', e.att, 'Member yang tercatat hadir.', hadir, mem(came).length || undefined) })}
    ${kpi({ label: 'Absent', value: Math.max(0, e.reg - e.att), ico: 'out', color: 'var(--bad)', desc: noCol ? 'Tab event ini tidak punya kolom kehadiran' : (admin() && R.length ? `${mem(missed).length} member tercatat FALSE${unknown.length ? ` · ${unknown.length} baris status kosong` : ''}` : 'Pendaftar dikurangi yang hadir'), pop: pop('Absent', Math.max(0, e.reg - e.att), 'Member yang mendaftar tapi tidak datang.', tidak, mem(missed).length || undefined, noCol ? 'Tab event ini tidak punya kolom kehadiran, jadi yang tidak hadir tidak bisa diketahui.' : undefined) })}
    ${kpi({ label: 'Attendance rate', value: `${Math.round(sr)}%`, ico: 'target', color: 'var(--warn)', extra: `<div class="mt-3">${bar(sr, 100, 'var(--warn)')}</div>` })}
  </div>
  ${e.date_note ? `<div class="mt-4">${callout(`<strong>Tanggal dikoreksi menjadi ${tgl(e.actual_date)}.</strong> ${esc(e.date_note)}`, 'warn', 'alert')}</div>` : ''}
  ${e.feedback || e.responses?.length ? `<section class="section">${sectionHead('Participant Feedback', `${e.responses?.length || e.feedback.n} responden · skala 1–5`)}<div class="grid grid-5">${FB_ASPECTS.map(([k, l]) => { const vals = (e.responses || []).map(x => x[k]).filter(v => v != null); const v = vals.length ? +(vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(2) : e.feedback?.[k]; return `<div class="card"><div class="kpi-desc">${l}</div><div class="kpi-value num mt-2">${v ?? '—'}<small>/ 5</small></div>${bar(v || 0, 5, 'var(--good)')}</div>`; }).join('')}</div>
    ${e.responses?.some(x => x.enjoy || x.improve) ? `<div class="grid g2 mt-4"><div class="card"><div class="card-title">Liked most</div>${e.responses.filter(x => x.enjoy).slice(0, 8).map(x => `<div class="mrow cursor-default align-start"><span class="kpi-ico">${icon('heart')}</span><div class="grow"><div class="kpi-desc c-ink2">"${esc(x.enjoy.slice(0, 220))}"</div>${admin() && x.name ? `<div class="kpi-desc">${x.id ? `<a class="link" href="#/member/${x.id}">${esc(x.name)}</a>` : esc(x.name)}</div>` : ''}</div></div>`).join('')}</div>
      <div class="card"><div class="card-title">Suggestions to improve</div>${e.responses.filter(x => x.improve).slice(0, 8).map(x => `<div class="mrow cursor-default align-start"><span class="kpi-ico">${icon('spark')}</span><div class="grow"><div class="kpi-desc c-ink2">"${esc(x.improve.slice(0, 220))}"</div>${admin() && x.name ? `<div class="kpi-desc">${x.id ? `<a class="link" href="#/member/${x.id}">${esc(x.name)}</a>` : esc(x.name)}</div>` : ''}</div></div>`).join('')}</div></div>` : ''}</section>` : ''}
  ${admin() ? `<section class="section">${sectionHead('Contributors', `Member yang menjadi MC, speaker, moderator, atau peran lain di event ini. Ketik nama di kolom perannya; setiap peran mendapat +${CONTRIB_PTS} poin.`)}
    ${e.contributors?.length ? `<div class="kpi-desc mb-2">Recorded contributors</div><div class="grid g3">${e.contributors.map(c => c.id ? memberCard({ ...(S.byId[c.id] || {}), id: c.id, name: c.name, segment: c.segment, role: c.role }) : '').join('')}</div>` : ''}
    <div class="kpi-desc mt-4 mb-2">Recorded in app</div><div class="card" id="rep-board">${contribBoardHtml((e.app_contributors || []).map(c => ({ ...c, member_id: c.id, member: S.byId[c.id] })), ROLES_ORDER, canEdit())}</div></section>
  <section class="section">${sectionHead('Participant List', R.length ? `${R.length} baris di sheet Master Event. Member tertaut ke profilnya lewat email, nomor WhatsApp, atau nama lengkap.` : '')}
    ${R.length ? `<div class="tabs" id="ev-tabs" role="tablist"><button type="button" role="tab" aria-selected="true" class="tab on" data-k="hadir">Attended<span class="count">${came.length}</span></button>${noCol ? '' : `<button type="button" role="tab" aria-selected="false" class="tab" data-k="tidak">Absent<span class="count">${missed.length}</span></button>${unknown.length ? `<button type="button" role="tab" aria-selected="false" class="tab" data-k="kosong">No status<span class="count">${unknown.length}</span></button>` : ''}`}<button type="button" role="tab" aria-selected="false" class="tab" data-k="semua">All registrants<span class="count">${R.length}</span></button></div><div id="ev-list" class="mt-3"></div>`
      : empty('Daftar peserta belum tersedia', 'Tab event ini tidak ada di sheet Master Event.', 'users')}</section>` : ''}`;
  if (admin()) {
    if (canEdit()) bindContribBoard($('#rep-board'), e.event_key, (e.app_contributors || []).map(c => ({ ...c, member_id: c.id })), () => route());
  }
  if (admin() && R.length) {
    const draw = k => {
      const l = k === 'hadir' ? came : k === 'tidak' ? missed : k === 'kosong' ? unknown : R;
      const sorted = [...l].sort((a, b) => (b.id ? 1 : 0) - (a.id ? 1 : 0));
      $('#ev-list').innerHTML = table([{ t: 'Name' }, { t: 'Status' }, { t: 'Segment' }, { t: 'Points' }, { t: 'Attended' }], sorted.map(r => {
        const m = r.id && S.byId[r.id], rName = r.name || '';
        return [m ? `<b>${esc(m.name)}</b>${(m.full || m.name || '').toLowerCase() !== rName.toLowerCase() ? `<div class="kpi-desc">di sheet: ${esc(rName)}</div>` : ''}` : esc(rName || '—'), m ? (m.churn ? '<span class="chip bad">Member · churned</span>' : '<span class="chip good">Member</span>') : '<span class="chip">Non-member / unlinked</span>', m ? segChip(m.segment) : '—', m ? `${fmt(m.score)} · ${esc(m.tier)}` : '—', r.status === 'daftar_setelah_event' ? '<span class="chip warn">Registered after activity</span>' : r.attended === null ? '<span class="muted">No column</span>' : r.attended ? '<span class="chip good">Attended</span>' : r.status === 'kosong' ? '<span class="chip">Empty</span>' : '<span class="chip bad">Absent</span>'];
      }), { links: sorted.map(r => r.id ? `#/member/${r.id}` : null) });
    };
    draw('hadir');
    $$('#ev-tabs .tab').forEach(b => b.onclick = () => { $$('#ev-tabs .tab').forEach(x => { const on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-selected', on); }); draw(b.dataset.k); });
  }
}

// =====================================================================
// EVENT YANG DIKELOLA DI APLIKASI: checklist, pendaftar (approve/decline + background check), kontributor, analisis
// =====================================================================
async function post(path, body) {
  const r = await api(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  resetData();
  return r;
}

// ---------- modal ----------
let modalBack = null, modalOnClose = null;
const MODAL = (() => {
  const bd = Object.assign(document.createElement('div'), { className: 'modal-bd' });
  bd.innerHTML = '<div class="modal" role="dialog" aria-modal="true" aria-labelledby="cv-modal-title"></div>';
  document.body.appendChild(bd);
  bd.addEventListener('mousedown', e => { if (e.target === bd) closeModal(); });
  return bd;
})();
function closeModal() {
  const cb = modalOnClose;
  modalOnClose = null;
  MODAL.classList.remove('open');
  $('.modal', MODAL).innerHTML = '';
  const back = modalBack; modalBack = null;
  if (cb) cb();
  if (back?.isConnected) back.focus({ preventScroll: true });
}
function openModal(title, body, { submit = 'Save', onSubmit, onClose = null, wide = false, sub = '', danger = false } = {}) {
  if (MODAL.classList.contains('open')) closeModal();
  modalBack = document.activeElement;
  modalOnClose = onClose;
  const m = $('.modal', MODAL);
  m.classList.toggle('wide', wide);
  m.innerHTML = `<div class="modal-head"><div><h2 id="cv-modal-title">${title}</h2>${sub ? `<p class="section-desc">${sub}</p>` : ''}</div><button class="icon-btn" type="button" data-close aria-label="Close">${icon('x')}</button></div>
    <form class="modal-body" novalidate>${body}<div class="modal-err" role="alert" hidden></div></form>
    <div class="modal-foot"><button class="btn ghost" type="button" data-close>${onSubmit ? 'Cancel' : 'Close'}</button>${onSubmit ? `<button class="btn${danger ? ' bad' : ''}" type="button" data-submit>${submit}</button>` : ''}</div>`;
  MODAL.classList.add('open');
  $$('[data-close]', m).forEach(b => b.onclick = closeModal);
  const form = $('form', m);
  if (onSubmit) {
    const btn = $('[data-submit]', m), err = $('.modal-err', m);
    const go = async () => {
      err.hidden = true; btn.disabled = true;
      try { if (await onSubmit(form, m) !== false) closeModal(); } catch (ex) { err.textContent = ex.message; err.hidden = false; } finally { if (btn.isConnected) btn.disabled = false; }
    };
    btn.onclick = go;
    form.onsubmit = e => { e.preventDefault(); go(); };
  }
  setTimeout(() => $('input:not([type=checkbox]):not([type=hidden]),select,textarea', form)?.focus() || $('[data-submit]', m)?.focus(), 40);
  return m;
}
function confirmModal(title, message, { confirmLabel = 'Confirm', danger = false } = {}) {
  return new Promise(resolve => {
    let settled = false;
    const done = v => { if (settled) return; settled = true; resolve(v); };
    openModal(esc(title), `<p class="kpi-desc c-ink2">${esc(message)}</p>`, {
      submit: esc(confirmLabel), danger,
      onSubmit: () => { done(true); },
      onClose: () => { done(false); },
    });
  });
}
function promptModal(title, label, { type = 'text', minLength = 0, placeholder = '', initialValue = '', confirmLabel = 'Save' } = {}) {
  return new Promise(resolve => {
    let settled = false;
    const done = v => { if (settled) return; settled = true; resolve(v); };
    const body = `<label class="fld"><span>${esc(label)}</span><input class="input" name="val" type="${esc(type)}" value="${esc(initialValue)}" placeholder="${esc(placeholder)}"${minLength ? ` minlength="${minLength}"` : ''} autocomplete="${type === 'password' ? 'new-password' : 'off'}"></label>`;
    openModal(esc(title), body, {
      submit: esc(confirmLabel),
      onSubmit: form => {
        const raw = form.elements.val.value;
        const v = type === 'password' ? raw : raw.trim();
        if (!v) throw new Error('Isian tidak boleh kosong.');
        if (minLength && v.length < minLength) throw new Error(`Minimal ${minLength} karakter.`);
        done(v);
      },
      onClose: () => { done(null); },
    });
  });
}
const formData = form => Object.fromEntries([...new FormData(form).entries()].filter(([k]) => !k.startsWith('_')));
const STATUS_CLS = { Rencana: '', Persiapan: 'warn', Berjalan: 'tier', Selesai: 'good', Dibatalkan: 'bad' };
const DECISION_CLS = { pending: 'warn', approved: 'good', declined: 'bad' };
const PRIORITY_LABEL = { Tinggi: 'High', Sedang: 'Medium', Rendah: 'Low' };
const ACTION_LABEL = { Baru: 'New', Dijadwalkan: 'Scheduled', Dihubungi: 'Contacted', Selesai: 'Done', Dibatalkan: 'Cancelled' };
const STATUS_LABEL = { Rencana: 'Planned', Persiapan: 'Preparing', Berjalan: 'Running', Selesai: 'Done', Dibatalkan: 'Cancelled' };
const PHASE_LABEL = { 'Pra-event': 'Pre-activity', 'Hari H': 'On the day', 'Pasca-event': 'Post-activity' };
const statusChip = st => `<span class="chip ${STATUS_CLS[st] || ''}">${esc(STATUS_LABEL[st || 'Rencana'] || st)}</span>`;

// ---------- event info form ----------
function eventFormHtml(e, meta) {
  const v = k => esc(e[k] ?? '');
  const opt = (list, cur) => list.map(x => `<option ${x === cur ? 'selected' : ''}>${esc(x)}</option>`).join('');
  return `<div class="form-grid">
    <label class="fld span2"><span>Activity name *</span><input class="input" name="name" value="${v('name')}" placeholder="mis. ${ORG.short} HR Talks &amp; Connect" maxlength="200"></label>
    <label class="fld"><span>Time</span><input class="input" name="time" value="${v('time')}" placeholder="mis. 14.00–17.00 WIB"></label>
    <label class="fld"><span>Format</span><select class="select" name="format">${opt(meta.formats, e.format)}</select></label>
    <label class="fld span2"><span>Target segment</span><select class="select" name="segment">${['Semua segmen', ...SEGMENTS].map(x => `<option value="${esc(x)}" ${x === e.segment ? 'selected' : ''}>${x === 'Semua segmen' ? 'All segments' : esc(x)}</option>`).join('')}</select></label>
    <label class="fld span2"><span>Description</span><textarea class="input" name="description" rows="3" placeholder="Tema, tujuan, dan siapa yang cocok ikut">${v('description')}</textarea></label>
    ${e.event_id ? `<label class="fld"><span>Activity status</span><select class="select" name="status">${meta.statuses.map(x => `<option value="${esc(x)}" ${x === e.status ? 'selected' : ''}>${esc(STATUS_LABEL[x] || x)}</option>`).join('')}</select></label>
    <label class="fld"><span>Capacity</span><input class="input" type="number" min="0" name="capacity" value="${v('capacity')}" placeholder="mis. 40"></label>` : ''}
  </div>`;
}

function openEventModal(meta, e = null) {
  if (e) {
    openModal('Edit activity info', eventFormHtml(e, meta), { onSubmit: async form => { await post(`/api/app-events/${e.event_id}`, formData(form)); toast('Activity info saved'); route(); } });
    return;
  }
  openModal('Add activity', eventFormHtml({ format: 'Offline', segment: 'Semua segmen' }, meta), {
    submit: 'Create activity', sub: 'Tanggal, lokasi, PIC, dan form pendaftaran diatur di checklist setelah event dibuat.',
    onSubmit: async form => { const r = await post('/api/app-events', formData(form)); toast('Activity created · checklist ready'); location.hash = `#/ev/${r.event_id}`; },
  });
}
const formLink = token => (window.CV_FORM_URL ? window.CV_FORM_URL(token) : `${location.origin}/daftar/${token}`);

// ---------- event card on the Events page ----------
function appEventCard(e) {
  const p = e.progress, col = p.pct === 100 ? 'var(--good)' : p.pct >= 50 ? 'var(--brand)' : 'var(--warn)';
  const st = (l, v, c) => `<div class="ev-stat"><div class="kpi-desc">${l}</div><b class="num"${c ? ` style="color:${c}"` : ''}>${v}</b></div>`;
  return `<a class="card click" href="#/ev/${e.event_id}"><div class="card-head"><div><div class="card-title">${esc(e.name)}</div><div class="card-sub">${e.date ? tgl(e.date) : 'Date not set'}${e.time ? ` · ${esc(e.time)}` : ''}${e.format ? ` · ${esc(e.format)}` : ''}</div></div>${statusChip(e.status)}</div>
    <div class="ev-stats">${st('Registrants', e.reg)}${st('Pending', e.pending, e.pending ? 'var(--warn)' : '')}${st('Approved', e.approved, 'var(--good)')}</div>
    ${bar(p.pct, 100, col)}<div class="meter-row"><span>Checklist</span><span>${p.total ? `${p.done}/${p.total} · ${p.pct}%` : 'no items yet'}</span></div></a>`;
}

// ---------- member picker (contributors, manual registrant) ----------
function memberSearch(q, exclude = new Set()) {
  const ql = q.trim().toLowerCase();
  if (ql.length < 2 || !S.members) return [];
  return S.members.filter(m => !exclude.has(m.id) && `${m.name} ${m.nick || ''} ${m.company || ''}`.toLowerCase().includes(ql)).sort(byScore).slice(0, 8);
}
function bindPicker(root, onPick, exclude = () => new Set()) {
  const inp = $('[data-mp-q]', root), res = $('[data-mp-res]', root);
  const draw = () => {
    const l = memberSearch(inp.value, exclude());
    res.innerHTML = inp.value.trim().length < 2 ? '' : l.length ? l.map(m => `<button type="button" class="mp-opt" data-mid="${m.id}">${avatar(m, 'sm')}<span class="grow"><b>${esc(m.name)}</b><span class="kpi-desc">${esc([m.role, m.company].filter(Boolean).join(' · ') || m.segment)}</span></span>${tierChip(m.tier)}</button>`).join('')
      : '<div class="kpi-desc p-2">Tidak ada member yang cocok.</div>';
  };
  inp.oninput = draw;
  inp.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); $('.mp-opt', res)?.click(); } };
  res.onclick = e => { const b = e.target.closest('[data-mid]'); if (!b) return; onPick(S.byId[b.dataset.mid]); inp.value = ''; res.innerHTML = ''; inp.focus(); };
}

// ---------- contributors ----------
function bindContribRemove(root, done) {
  $$('[data-rm-c]', root).forEach(b => b.onclick = async () => {
    if (!await confirmModal('Remove contributor', `Hapus kontributor ini? Poin kontributornya (+${CONTRIB_PTS}) ikut dicabut.`, { confirmLabel: 'Remove', danger: true })) return;
    try { await post('/api/contributors', { remove: b.dataset.rmC }); toast('Contributor removed'); done(); } catch (ex) { toast(ex.message); }
  });
}
// one column per role (MC, Moderator, Speaker, ...): type a name, pick it, done
function contribBoardHtml(list, roles, W) {
  const shown = W ? roles : roles.filter(r => list.some(c => c.role === r));
  const extra = [...new Set(list.map(c => c.role).filter(r => !roles.includes(r)))];
  const col = r => { const l = list.filter(c => c.role === r);
    return `<div class="cb-col" data-role="${esc(r)}"><div class="cb-head"><span>${esc(r)}</span><span class="kpi-desc">${l.length || ''}</span></div>
      ${l.map(c => { const m = c.member || { name: '(inactive member)' }; return `<div class="cb-person">${avatar(m, 'sm')}<span class="grow">${admin() && m.id ? `<a class="link" href="#/member/${m.id}">${esc(m.name)}</a>` : esc(m.name)}<span class="kpi-desc">${esc(m.company || m.segment || '')}</span></span>${W ? `<button class="icon-btn sm" type="button" data-rm-c="${c.contrib_id}" aria-label="Remove ${esc(m.name)}" data-tip="Remove">${icon('x')}</button>` : ''}</div>`; }).join('')}
      ${W ? `<div class="cb-add"><input class="input" data-mp-q aria-label="Add ${esc(r)}" placeholder="Type a name…" autocomplete="off"><div class="mp-res" data-mp-res></div></div>` : (l.length ? '' : '<div class="kpi-desc">—</div>')}</div>`; };
  return (shown.length || extra.length) ? `<div class="cb-grid">${[...shown, ...extra].map(col).join('')}</div>` : '<div class="kpi-desc">Belum ada kontributor tercatat.</div>';
}
function bindContribBoard(root, eventKey, list, reload) {
  $$('.cb-col', root).forEach(colEl => {
    if (!$('[data-mp-q]', colEl)) return;
    const role = colEl.dataset.role;
    bindPicker(colEl, async m => {
      try { const r = await post('/api/contributors', { event_key: eventKey, people: [{ member_id: m.id, role }] }); toast(r.added ? `${m.name} added as ${role} · +${r.points_each} pts` : 'Already recorded'); reload(); } catch (ex) { toast(ex.message); }
    }, () => new Set(list.filter(c => c.role === role).map(c => c.member_id || c.id)));
  });
  bindContribRemove(root, reload);
}
async function openContributorModal({ eventKey, eventName, memberId, onDone }) {
  await members();
  const opts = await api('/api/event-options');
  const pickedMember = memberId ? S.byId?.[memberId] : null;
  const sel = pickedMember ? [{ m: pickedMember, role: opts.roles[0] }] : [];
  const roleList = `<datalist id="roles-dl">${opts.roles.map(r => `<option value="${esc(r)}">`).join('')}</datalist>`;
  const body = `${roleList}
    ${eventKey ? `<div class="fld"><span>Activity</span><div class="fixed-val">${esc(eventName)}</div></div>`
      : `<label class="fld"><span>Activity *</span><select class="select" name="event_key">${opts.events.map(e => `<option value="${esc(e.key)}">${tgl(e.date)} · ${esc(e.name)}${e.kind === 'Event aplikasi' ? '' : ' (laporan)'}</option>`).join('')}</select></label>`}
    ${pickedMember ? '' : `<div class="fld mt-3"><span>Search member</span><input class="input" data-mp-q aria-label="Search member" placeholder="Ketik nama atau perusahaan (min. 2 huruf)…" autocomplete="off"><div class="mp-res" data-mp-res></div></div>`}
    <div class="fld mt-3"><span>Selected contributors &amp; roles</span><div id="cm-sel"></div></div>
    <div class="mt-4">${callout(`Setiap peran langsung menambah <strong>+${opts.contrib_points} poin</strong> ke skor member (setara hadir 1 event). Peran bisa dipilih dari daftar atau diketik sendiri.`, 'good', 'mic')}</div>`;
  const m = openModal('Add contributors', body, {
    submit: 'Save contributors',
    onSubmit: async form => {
      const key = eventKey || form.elements.event_key.value;
      $$('#cm-sel [data-i]', form).forEach(r => { sel[+r.dataset.i].role = $('input', r).value.trim(); });
      if (!sel.length) throw new Error('Pilih minimal satu member.');
      if (sel.some(x => !x.role)) throw new Error('Isi peran untuk setiap orang.');
      const r = await post('/api/contributors', { event_key: key, people: sel.map(x => ({ member_id: x.m.id, role: x.role })) });
      toast(r.added ? `${r.added} contributors added · +${r.points_each} pts each` : 'Already recorded, nothing added');
      onDone?.();
    },
  });
  const draw = () => {
    $('#cm-sel', m).innerHTML = sel.length ? sel.map((x, i) => `<div class="cm-row" data-i="${i}">${avatar(x.m, 'sm')}<div class="grow"><b>${esc(x.m.name)}</b><div class="kpi-desc">${esc([x.m.role, x.m.company].filter(Boolean).join(' · '))}</div></div>
      <input class="input cm-role" list="roles-dl" value="${esc(x.role)}" placeholder="Role" aria-label="Role">${pickedMember ? '' : `<button type="button" class="icon-btn sm" data-rm="${i}" aria-label="Remove">${icon('x')}</button>`}</div>`).join('')
      : '<div class="kpi-desc">Belum ada yang dipilih. Cari nama di atas lalu klik untuk menambahkan; bisa lebih dari satu orang.</div>';
    $$('[data-rm]', m).forEach(b => b.onclick = () => { sync(); sel.splice(+b.dataset.rm, 1); draw(); });
  };
  const sync = () => $$('#cm-sel [data-i]', m).forEach(r => { sel[+r.dataset.i].role = $('input', r).value; });
  if (!pickedMember) bindPicker(m, mm => { sync(); sel.push({ m: mm, role: opts.roles[0] }); draw(); }, () => new Set(sel.map(x => x.m.id)));
  draw();
}

// ---------- registrants ----------
const AEV = { tab: 'pending', q: '' };
const FLAG_ICON = { bad: 'alert', warn: 'alert', info: 'info', good: 'check' };
function flagList(flags) {
  return flags.map(f => `<div class="flag ${f.kind}">${icon(FLAG_ICON[f.kind] || 'info')}<span>${esc(f.text)}</span></div>`).join('');
}
function regOrigin(r) {
  const m = r.bg.member;
  return m ? `<span class="chip good">${ORG.short} member</span> ${segChip(m.segment)}` : '<span class="chip">Non-member / unlinked</span>';
}
const regPlace = r => r.origin || (r.bg.member ? [r.bg.member.city, r.bg.member.province].filter(Boolean).join(', ') : '');
function regFlagsChip(r) {
  const f = r.bg.flags, bad = f.filter(x => x.kind === 'bad').length, warn = f.filter(x => x.kind === 'warn').length;
  return bad ? `<span class="chip bad">${icon('alert')} ${bad + warn} to check</span>` : warn ? `<span class="chip warn">${icon('alert')} ${warn} to check</span>` : '<span class="chip good">OK</span>';
}
function decisionButtons(r) {
  return `<div class="dec-btns">${r.decision !== 'approved' ? `<button class="btn sm good" type="button" data-dec="approved" data-rid="${r.reg_id}">Approve</button>` : ''}${r.decision !== 'declined' ? `<button class="btn sm bad" type="button" data-dec="declined" data-rid="${r.reg_id}">Decline</button>` : ''}${r.decision !== 'pending' ? `<button class="btn sm ghost" type="button" data-dec="pending" data-rid="${r.reg_id}">Undo</button>` : ''}</div>`;
}
function openBackground(r, d, reload) {
  const m = r.bg.member, W = d.can_write;
  const kv = rows => `<dl class="kv">${rows.filter(x => x[1] != null && x[1] !== '').map(([k, v]) => `<dt>${esc(k)}</dt><dd>${v}</dd>`).join('')}</dl>`;
  const ans = Object.entries(r.answers || {});
  const dr = $('#drawer');
  dr.innerHTML = `<div class="drawer-head"><div class="row"><div class="grow-min"><div class="eyebrow">Registrant background check</div><h2 class="h2-drawer">${esc(r.name || m?.name || '—')}</h2>
      <div class="kpi-desc">${esc([r.job_role || m?.role, r.company || m?.company].filter(Boolean).join(' · ') || '—')}</div>
      <div class="chips mt-2">${regOrigin(r)}${m ? tierChip(m.tier) : ''}<span class="chip ${DECISION_CLS[r.decision]}">${esc(d.decisions[r.decision])}</span></div></div>
    <button class="icon-btn" id="drawer-close" aria-label="Close">${icon('x')}</button></div></div>
    <div class="drawer-body bg-body">
      ${r.bg.flags.length ? `<div class="bg-sec">Check notes</div>${flagList(r.bg.flags)}` : ''}
      <div class="bg-sec">Registration form data</div>
      ${kv([['Email', esc(r.email)], ['WhatsApp', esc(r.phone)], ['Coming from', esc(r.origin || '—')], ['Company', esc(r.company)], ['Job title', esc(r.job_role)], ['Heard about it from', esc(r.heard_from)], ['Registered at', esc(r.submitted_at)], ['Data source', esc(r.source)], ['Match method', esc(r.match_method || '—')]])}
      ${ans.length ? `<div class="bg-sec">Other form answers</div>${kv(ans.map(([k, v]) => [k, esc(v)]))}` : ''}
      ${m ? `<div class="bg-sec">${ORG.short} member profile</div>
      ${kv([['Segment', esc(m.segment)], ['Tier & points', `${esc(m.tier)} · ${fmt(m.score)} pts`], ['Activities attended', `${m.events} event${m.missed ? ` · ${m.missed}× daftar tidak hadir` : ''}`], ['WhatsApp messages', `${fmt(m.wa)}${m.wa_last ? ` · terakhir ${tgl(m.wa_last)}` : ''}`],
        ['WA group status', esc(m.wa_status || '—')], ['Joined', m.join ? tgl(m.join) : '—'], ['Churn', m.churn ? `<span class="chip bad">${tgl(m.churn)}</span>` : 'No'], ['Contributor', m.contributor ? 'Yes' : 'Not yet'],
        ['Career stage', esc(m.stage)], ['Experience', esc(lid(m.exp))], ['Industry', esc(m.industry)], ['Location', esc([m.city, m.province].filter(Boolean).join(', '))], [`${ORG.product} user`, esc(m.mekari)], ['Enterprise', esc(m.enterprise)],
        ['Wants to contribute', esc((m.interests || []).map(lid).join(', '))]])}
      ${r.bg.history.length ? `<div class="bg-sec">History in ${ORG.short}</div>${r.bg.history.map(h => `<div class="mrow cursor-default"><span class="kpi-ico">${icon(h.what.startsWith('Hadir') ? 'check' : h.what.startsWith('Kontributor') ? 'mic' : 'x')}</span><div class="grow"><div class="fw-600">${esc(h.name)}</div><div class="kpi-desc">${tgl(h.date)} · ${esc(h.what)}</div></div></div>`).join('')}` : ''}
      ${r.bg.other_app_events?.length ? `<div class="bg-sec">Other activities in the app</div>${r.bg.other_app_events.map(p => `<div class="kpi-desc">${tgl(p.date)} · ${esc(p.name)} · <b>${esc(d.decisions[p.decision])}</b></div>`).join('')}` : ''}` : ''}
      ${r.decision_note ? `<div class="bg-sec">Decision note</div><div class="kpi-desc">"${esc(r.decision_note)}" — ${esc(r.decided_by || '')}</div>` : ''}
    </div>
    <div class="drawer-nav bg-foot">${decisionButtons(r)}${admin() && m ? `<a class="link" href="#/member/${m.id}">Full profile ${icon('right')}</a>` : ''}${W ? `<button class="btn sm ghost" type="button" id="bg-del">Delete</button>` : ''}</div>`;
  $('#drawer-close').onclick = closeDrawer;
  bindDecisions(dr, d, () => { closeDrawer(); reload(); });
  const del = $('#bg-del');
  if (del) del.onclick = async () => {
    if (!await confirmModal('Remove registrant', 'Hapus pendaftar ini dari event?', { confirmLabel: 'Remove', danger: true })) return;
    try { await post(`/api/registrations/${r.reg_id}`, { delete: true }); closeDrawer(); toast('Registrant removed'); reload(); }
    catch (ex) { toast(ex.message); }
  };
  dr.classList.add('open'); dr.setAttribute('aria-hidden', 'false'); $('#drawer-backdrop').classList.add('open');
}
function bindDecisions(root, d, reload) {
  $$('[data-dec]', root).forEach(b => b.onclick = async ev => {
    ev.stopPropagation();
    const rid = b.dataset.rid, dec = b.dataset.dec;
    const save = async note => { await post(`/api/registrations/${rid}`, { decision: dec, note: note || '' }); toast(dec === 'approved' ? 'Registrant approved' : dec === 'declined' ? 'Registrant declined' : 'Decision cleared'); reload(); };
    if (dec === 'declined') {
      openModal('Decline registrant', '<label class="fld"><span>Reason (optional, team only)</span><textarea class="input" name="note" rows="3" placeholder="mis. bukan target segmen, kuota penuh"></textarea></label>',
        { submit: 'Decline', onSubmit: async form => save(form.elements.note.value) });
    } else {
      try { await save(); } catch (ex) { toast(ex.message); }
    }
  });
  $$('[data-att]', root).forEach(s => {
    let prev = s.value;
    s.onclick = e => e.stopPropagation();
    s.onchange = async () => {
      try { await post(`/api/registrations/${s.dataset.att}`, { attended: s.value === '' ? null : s.value === '1' }); prev = s.value; toast(s.value === '1' ? `Marked attended · +${ORG.points.event} pts` : 'Attendance saved'); reload(); }
      catch (ex) { s.value = prev; toast(ex.message); }
    };
  });
}
function openImportModal(e, reload) {
  openModal('Import registrants (CSV)', `
    ${callout('Di Google Form: buka tab <b>Responses</b> → ikon Google Sheets → di Sheets pilih <b>File › Download › CSV</b>. Kolom nama, email, nomor WhatsApp, asal kota, perusahaan, jabatan, dan "tahu event dari mana" dikenali otomatis. Kolom lain ikut disimpan dan masuk ke analisis. Pendaftar yang sudah ada (email / nomor sama) dilewati, jadi file yang sama aman di-import ulang.')}
    <label class="fld mt-4"><span>CSV file</span><input class="input" type="file" name="_file" accept=".csv,text/csv"></label>`, {
    submit: 'Import',
    onSubmit: async form => {
      const f = form.elements._file.files[0];
      if (!f) throw new Error('Pilih file CSV dulu.');
      const r = await api(`/api/app-events/${e.event_id}/registrants`, { method: 'POST', headers: { 'Content-Type': 'text/csv', 'x-filename': encodeURIComponent(f.name) }, body: await f.text() });
      resetData();
      toast(`${r.added} registrants added${r.duplicates ? ` · ${r.duplicates} duplicates skipped` : ''}`);
      reload();
    },
  });
}
function openManualModal(e, reload) {
  let picked = null;
  const m = openModal('Add registrant', `
    <div class="fld"><span>${ORG.short} member? Search first (optional)</span><input class="input" data-mp-q aria-label="Search existing member" placeholder="Ketik nama member…" autocomplete="off"><div class="mp-res" data-mp-res></div><div id="mm-picked"></div></div>
    <div class="form-grid mt-3">
      <label class="fld span2"><span>Name *</span><input class="input" name="name"></label>
      <label class="fld"><span>Email</span><input class="input" name="email" type="email"></label>
      <label class="fld"><span>WhatsApp number</span><input class="input" name="phone"></label>
      <label class="fld span2"><span>City / regency of origin</span><input class="input" name="origin" placeholder="mis. Bandung"></label>
      <label class="fld"><span>Company</span><input class="input" name="company"></label>
      <label class="fld"><span>Job title</span><input class="input" name="job_role"></label>
      <label class="fld span2"><span>Heard about it from</span><input class="input" name="heard_from" placeholder="mis. Grup WhatsApp ${ORG.short}, Instagram, teman"></label>
    </div>`, {
    onSubmit: async form => { await post(`/api/app-events/${e.event_id}/registrants`, { ...formData(form), member_id: picked?.id || '' }); toast('Registrant added'); reload(); },
  });
  $('form', m).elements.name.oninput = () => { if (picked) { picked = null; $('#mm-picked', m).innerHTML = ''; } };
  if (admin()) members().then(() => bindPicker(m, mm => {
    picked = mm;
    const f = $('form', m).elements;
    f.name.value = mm.name; f.company.value = mm.company || ''; f.job_role.value = mm.role || '';
    $('#mm-picked', m).innerHTML = `<div class="cm-row">${avatar(mm, 'sm')}<div class="grow"><b>${esc(mm.name)}</b><div class="kpi-desc">Email &amp; nomor diambil dari data registrasi member</div></div></div>`;
  })).catch(() => {});
}

// ---------- analysis ----------
function countBars(items) {
  const max = Math.max(...items.map(x => x.n), 1), tot = items.reduce((a, x) => a + x.n, 0);
  return items.map(x => `<div class="cbar"><div class="meter-row"><span class="cbar-l" title="${esc(x.label)}">${esc(x.label)}</span><span>${x.n} <span class="muted">(${pct(x.n, tot, 0)})</span></span></div>${bar(x.n, max, 'var(--brand)', true)}</div>`).join('');
}
function analysisHtml(a) {
  if (!a.n) return empty('Belum ada data untuk dianalisis', 'Analisis muncul otomatis setelah pendaftar di-import dari Google Form atau ditambahkan manual.', 'pie');
  return `<div class="card"><div class="card-title mb-2">Summary</div><ul class="facts">${a.facts.map(f => `<li>${esc(f)}</li>`).join('')}</ul></div>
    <div class="grid g3 mt-4">${a.breakdowns.map(b => `<div class="card"><div class="card-title mb-2">${esc(b.title)}</div>${countBars(b.items)}</div>`).join('')}</div>
    ${a.questions.length ? `<h3 class="sub-title">Form answers</h3><div class="grid g2">${a.questions.map(q => `<div class="card"><div class="card-title">${esc(q.q)}</div><div class="card-sub mb-2">${q.answered} menjawab${q.multi ? ' · bisa pilih lebih dari satu' : ''}</div>
      ${q.kind === 'choice' ? countBars(q.items) : q.samples.map(t => `<div class="quote">"${esc(t.slice(0, 260))}"</div>`).join('')}</div>`).join('')}</div>` : ''}`;
}

// ---------- page ----------
async function pageAppEvent(view, id) {
  if (admin()) await members();
  const load = async () => {
    if (admin()) await members();   // a save resets the member cache; the name pickers need it
    const d = await api(`/api/app-events/${id}`);
    const y = scrollY;
    render(d);
    scrollTo({ top: y });
  };
  const render = d => {
    d.registrants.forEach(r => withNames(r.bg.member)); d.contributors.forEach(c => withNames(c.member));
    const e = d.event, W = d.can_write, R = d.registrants, p = e.progress;
    setCrumbs([['Activities', '#/events'], [e.name, '']]);
    const counts = { pending: R.filter(r => r.decision === 'pending').length, approved: R.filter(r => r.decision === 'approved').length, declined: R.filter(r => r.decision === 'declined').length, all: R.length };
    const ck = d.checklist;
    const loc = e.location && /^https?:\/\//.test(e.location) ? `<a class="link" href="${esc(e.location)}" target="_blank" rel="noopener">Open link</a>` : esc(e.location || '—');
    view.innerHTML = `
    <div class="page-head"><div><div class="eyebrow">${e.date ? tgl(e.date) : 'Date not set'}${e.time ? ` · ${esc(e.time)}` : ''}${e.format ? ` · ${esc(e.format)}` : ''}</div><h1>${esc(e.name)}</h1>
      <div class="chips mt-3">${statusChip(e.status)}${e.segment ? `<span class="chip">${e.segment === 'Semua segmen' ? 'All segments' : esc(e.segment)}</span>` : ''}${e.pic ? `<span class="chip">PIC: ${esc(e.pic)}</span>` : ''}</div>
      ${e.description ? `<p class="lead mt-3">${esc(e.description)}</p>` : ''}</div>
      ${W ? `<div class="head-actions"><button class="btn ghost" id="ae-edit">Edit info</button><button class="btn ghost" id="ae-del">Delete activity</button></div>` : ''}</div>
    <div class="grid g4">
      ${kpi({ label: 'Registrants', value: e.reg, ico: 'users', desc: `${e.members} member ${ORG.short} · ${e.reg - e.members} non-member${e.capacity ? ` · kapasitas ${e.capacity}` : ''}` })}
      ${kpi({ label: 'Pending review', value: e.pending, ico: 'info', color: 'var(--warn)', desc: e.pending ? 'Perlu di-approve atau di-decline' : 'Semua pendaftar sudah direview' })}
      ${kpi({ label: 'Approved', value: e.approved, ico: 'check', color: 'var(--good)', desc: `${e.declined} ditolak` })}
      ${kpi({ label: 'Attended', value: e.attended, ico: 'calendar', color: 'var(--brand)', desc: e.approved ? `${pct(e.attended, e.approved, 0)} dari yang disetujui · +${ORG.points.event} poin per member hadir` : 'Diisi setelah event berlangsung' })}
    </div>
    <div class="grid g-side mt-4">
      <div class="card"><div class="card-head"><div><div class="card-title">Activity checklist</div><div class="card-sub">${p.total ? `${p.done} of ${p.total} items done` : 'No items yet'}</div></div><span class="ck-pct num">${p.pct}%</span></div>
        ${bar(p.pct, 100, p.pct === 100 ? 'var(--good)' : 'var(--brand)')}
        <datalist id="pic-dl">${[...new Set([e.pic, ...ck.map(x => x.pic)].filter(Boolean))].map(x => `<option value="${esc(x)}">`).join('')}</datalist>
        <div class="ck-group"><div class="ck-phase-head">Activity details<span class="kpi-desc">${e.details.filter(x => x.done).length}/${e.details.length}</span></div>
          ${e.details.map(x => { const ic = `<span class="det-ico ${x.done ? 'on' : ''}">${x.done ? icon('check') : ''}</span>`;
            if (x.key === 'form') return `<div class="ck-row det ${x.done ? 'done' : ''}">${ic}<span class="det-l">${esc(x.label)}</span><span class="det-v">${e.form_token ? `<a class="link" href="#ae-form" data-goto-form>View form</a>` : W ? `<button class="btn sm" type="button" data-form-create>Create form</button>` : 'Not created'}</span></div>`;
            const val = e[x.key] || '', show = x.key === 'date' ? (val ? tgl(val) : '—') : (val || '—');
            const ph = { time: 'mis. 14.00–17.00 WIB', location: 'Nama venue / alamat, atau link Zoom', pic: 'Nama penanggung jawab' }[x.key] || '';
            return `<div class="ck-row det ${x.done ? 'done' : ''}">${ic}<span class="det-l">${esc(x.label)}</span>${W ? `<input class="input det-in" aria-label="${esc(x.label)}" ${x.key === 'date' ? 'type="date"' : ''} ${x.key === 'pic' ? 'list="pic-dl"' : ''} data-det="${x.key}" value="${esc(val)}" placeholder="${esc(ph)}">` : `<span class="det-v">${esc(show)}</span>`}</div>`; }).join('')}</div>
        ${d.phases.map(ph => { const l = ck.filter(x => x.phase === ph); if (!l.length && !W) return ''; const dn = l.filter(x => x.done).length;
          return `<div class="ck-group"><div class="ck-phase-head">${esc(PHASE_LABEL[ph] || ph)}<span class="kpi-desc">${dn}/${l.length}</span></div>
          ${l.map(x => `<div class="ck-row ${x.done ? 'done' : ''}"><label class="ck-item"><input type="checkbox" data-ck-id="${x.item_id}" ${x.done ? 'checked' : ''} ${W ? '' : 'disabled'}><span>${esc(x.label)}</span></label>${W ? `<input class="input ck-pic" list="pic-dl" data-ck-pic="${x.item_id}" value="${esc(x.pic || '')}" placeholder="PIC" aria-label="PIC for ${esc(x.label)}">` : (x.pic ? `<span class="chip">PIC: ${esc(x.pic)}</span>` : '<span class="kpi-desc">No PIC yet</span>')}${W ? `<button class="icon-btn sm" type="button" data-ck-del="${x.item_id}" aria-label="Remove item" data-tip="Remove item">${icon('x')}</button>` : ''}</div>`).join('')}
          ${W ? `<div class="ck-add"><input class="input" aria-label="New ${esc((PHASE_LABEL[ph] || ph).toLowerCase())} item" placeholder="Add ${esc((PHASE_LABEL[ph] || ph).toLowerCase())} item…" data-ck-new="${esc(ph)}"><button class="btn ghost" type="button" data-ck-addp="${esc(ph)}" aria-label="Add item">${icon('plus')}</button></div>` : ''}</div>`; }).join('')}</div>
      <div class="stack-4">
        <div class="card" id="ae-form"><div class="card-head"><div><div class="card-title">Registration form</div><div class="card-sub">Form buatan Communiverse untuk dibagikan ke audiens. Isian langsung masuk ke daftar pendaftar di bawah.</div></div>${e.form_token ? `<span class="chip ${d.form.open ? 'good' : 'bad'}">${d.form.open ? 'Open' : 'Closed'}</span>` : ''}</div>
          ${e.form_token ? `<div class="form-link"><input class="input" readonly value="${esc(formLink(e.form_token))}" id="fl-url" aria-label="Form link"><button class="btn sm" type="button" id="fl-copy">Copy</button><a class="btn sm ghost" href="${esc(formLink(e.form_token))}" target="_blank" rel="noopener">Open</a></div>
            <div class="kpi-desc mt-2">Isian standar: nama, email, WhatsApp, asal kota, perusahaan, jabatan, tahu event dari mana${d.form.questions.length ? ` + ${d.form.questions.length} pertanyaan tambahan` : ''}.</div>
            ${W ? `<div class="head-actions mt-3"><button class="btn sm ghost" type="button" id="fl-q">Edit questions</button><button class="btn sm ghost" type="button" id="fl-toggle">${d.form.open ? 'Close registration' : 'Open registration'}</button></div>` : ''}`
            : (W ? `<button class="btn" type="button" data-form-create>${icon('plus')} Create registration form</button>` : '<div class="kpi-desc">No form yet</div>')}</div>
        <div class="card"><div class="card-title mb-3">Activity info</div><dl class="kv">
          <dt>Date</dt><dd>${e.date ? tgl(e.date) : '—'}${e.time ? `, ${esc(e.time)}` : ''}</dd><dt>Format</dt><dd>${esc(e.format || '—')}</dd><dt>Location / link</dt><dd>${loc}</dd>
          <dt>Target segment</dt><dd>${e.segment === 'Semua segmen' ? 'All segments' : esc(e.segment || '—')}</dd><dt>Capacity</dt><dd>${e.capacity ? `${e.capacity} orang` : '—'}</dd><dt>PIC</dt><dd>${esc(e.pic || '—')}</dd>
          <dt>Created by</dt><dd>${esc(e.created_by || '—')} · ${tgl(e.created_at)}</dd></dl></div>
      </div>
    </div>
    <section class="section">${sectionHead('Contributors', `Tinggal ketik nama di kolom perannya. Setiap peran langsung menambah +${d.contrib_points} poin ke skor member.`)}<div class="card">${contribBoardHtml(d.contributors, d.roles, W)}</div></section>
    <section class="section">${sectionHead('Registrants', `Setiap pendaftar perlu di-approve atau di-decline. Klik baris untuk melihat background check: data form, profil, dan riwayatnya di ${ORG.short}.`, W ? `<div class="head-actions"><button class="btn ghost" type="button" id="ae-manual">${icon('plus')} Add manually</button><button class="btn" type="button" id="ae-import">${icon('upload')} Import CSV</button></div>` : '')}
      ${R.length ? `<div class="toolbar"><div class="tabs" id="ae-tabs" role="tablist">${[['pending', 'Pending'], ['approved', 'Approved'], ['declined', 'Declined'], ['all', 'All']].map(([k, l]) => `<button type="button" role="tab" aria-selected="${AEV.tab === k}" class="tab ${AEV.tab === k ? 'on' : ''}" data-k="${k}">${l}<span class="count">${counts[k]}</span></button>`).join('')}</div>
        <input class="input search" id="ae-q" aria-label="Search registrants" placeholder="Search name, company, or email…" value="${esc(AEV.q)}"></div><div id="ae-list"></div>`
        : empty('Belum ada pendaftar', W ? 'Bagikan link form pendaftaran ke audiens, import CSV, atau tambah pendaftar satu per satu.' : 'Tim Communiverse belum memasukkan data pendaftar.', 'users')}</section>
    <section class="section">${sectionHead('Registration Insights', `Dihitung otomatis dari isian form pendaftaran dan data member ${ORG.short}.`)}${analysisHtml(d.analysis)}</section>`;
    const drawList = () => {
      const q = AEV.q.trim().toLowerCase();
      const l = R.filter(r => (AEV.tab === 'all' || r.decision === AEV.tab) && (!q || `${r.name} ${r.company} ${r.email} ${r.bg.member?.company || ''}`.toLowerCase().includes(q)));
      const mship = r => r.membership ? `<div class="chips mt-1">${eligibleChip(r.membership)}${r.membership.status ? memberChip(r.membership.status) : ''}</div>` : '';
      $('#ae-list').innerHTML = l.length ? table([{ t: 'Registrant' }, { t: 'Origin' }, { t: 'Heard from / source' }, { t: 'Tier & points' }, { t: 'Check' }, { t: 'Status' }, { t: 'Attendance' }],
        l.map(r => { const m = r.bg.member; return [
          `<b>${esc(r.name || m?.name || '—')}</b><div class="kpi-desc">${esc([r.job_role || m?.role, r.company || m?.company].filter(Boolean).join(' · ') || '—')}</div>${mship(r)}`,
          `${regOrigin(r)}${regPlace(r) ? `<div class="kpi-desc mt-1">${icon('target')} ${esc(regPlace(r))}${r.origin ? '' : ' (data member)'}</div>` : ''}`, `${esc(r.heard_from || '—')}<div class="kpi-desc">${esc(r.source)}</div>`, m ? `${tierChip(m.tier)} <span class="num">${fmt(m.score)}</span>` : '—', regFlagsChip(r),
          `<span class="chip ${DECISION_CLS[r.decision]}">${esc(d.decisions[r.decision])}</span>${decisionButtons(r)}`,
          r.decision !== 'approved' ? '<span class="muted">—</span>' : W ? `<select class="select sm" data-att="${r.reg_id}" aria-label="Attendance for ${esc(r.name || m?.name || 'registrant')}"><option value="" ${r.attended == null ? 'selected' : ''}>Not set</option><option value="1" ${r.attended === true ? 'selected' : ''}>Attended</option><option value="0" ${r.attended === false ? 'selected' : ''}>Absent</option></select>` : esc(r.attended == null ? 'Not set' : r.attended ? 'Attended' : 'Absent')]; }))
        : `<div class="kpi-desc py-3">Tidak ada pendaftar di tab ini.</div>`;
      $$('#ae-list tbody tr').forEach((tr, i) => { tr.classList.add('rowlink'); tr.onclick = ev => { if (ev.target.closest('button,select,a')) return; openBackground(l[i], d, load); }; });
      bindDecisions($('#ae-list'), d, load);
    };
    if (R.length) {
      drawList();
      $$('#ae-tabs .tab').forEach(b => b.onclick = () => { AEV.tab = b.dataset.k; $$('#ae-tabs .tab').forEach(x => { const on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-selected', on); }); drawList(); });
      $('#ae-q').oninput = ev => { AEV.q = ev.target.value; drawList(); };
    }
    if (!W) return;
    $('#ae-edit').onclick = () => openEventModal(d, e);
    $('#ae-del').onclick = async () => {
      if (!await confirmModal('Delete activity', `Hapus event "${e.name}"? Checklist, pendaftar, dan kontributornya ikut terhapus (poin kontributor dicabut).`, { confirmLabel: 'Delete', danger: true })) return;
      try { await post(`/api/app-events/${e.event_id}`, { delete: true }); toast('Activity deleted'); location.hash = '#/events'; }
      catch (ex) { toast(ex.message); }
    };
    $('#ae-import').onclick = () => openImportModal(e, load);
    $('#ae-manual').onclick = () => openManualModal(e, load);
    bindContribBoard(view, `app:${e.event_id}`, d.contributors, load);
    $$('[data-det]', view).forEach(inp => inp.onchange = async () => { try { await post(`/api/app-events/${e.event_id}`, { [inp.dataset.det]: inp.value.trim() }); toast('Saved'); load(); } catch (ex) { toast(ex.message); } });
    $$('[data-ck-pic]', view).forEach(inp => inp.onchange = async () => { try { await post(`/api/app-events/${e.event_id}/checklist`, { op: 'pic', item_id: inp.dataset.ckPic, pic: inp.value }); toast('PIC saved'); load(); } catch (ex) { toast(ex.message); } });
    $$('[data-form-create]', view).forEach(b => b.onclick = async () => { try { await post(`/api/app-events/${e.event_id}/form`, { op: 'create' }); toast('Registration form created'); load(); } catch (ex) { toast(ex.message); } });
    if ($('#fl-toggle')) $('#fl-toggle').onclick = async () => { try { await post(`/api/app-events/${e.event_id}/form`, { op: d.form.open ? 'close' : 'open' }); toast(d.form.open ? 'Registration closed' : 'Registration opened'); load(); } catch (ex) { toast(ex.message); } };
    if ($('#fl-q')) $('#fl-q').onclick = () => openQuestionsModal(e, d.form.questions, load);
    $$('[data-ck-id]', view).forEach(c => c.onchange = async () => { try { await post(`/api/app-events/${e.event_id}/checklist`, { op: 'toggle', item_id: c.dataset.ckId, done: c.checked }); load(); } catch (ex) { c.checked = !c.checked; toast(ex.message); } });
    $$('[data-ck-del]', view).forEach(b => b.onclick = async () => { try { await post(`/api/app-events/${e.event_id}/checklist`, { op: 'delete', item_id: b.dataset.ckDel }); load(); } catch (ex) { toast(ex.message); } });
    $$('[data-ck-new]', view).forEach(inp => {
      const add = async () => { const v = inp.value.trim(); if (!v) return; try { await post(`/api/app-events/${e.event_id}/checklist`, { op: 'add', phase: inp.dataset.ckNew, label: v }); await load(); $(`[data-ck-new="${CSS.escape(inp.dataset.ckNew)}"]`)?.focus(); } catch (ex) { toast(ex.message); } };
      inp.onkeydown = ev => { if (ev.key === 'Enter') { ev.preventDefault(); add(); } };
      $(`[data-ck-addp="${CSS.escape(inp.dataset.ckNew)}"]`, view).onclick = add;
    });
  };
  render(await api(`/api/app-events/${id}`));
}
function copyText(text, okMsg = 'Copied') {
  const fallback = () => {
    const ta = document.createElement('textarea');
    ta.value = text; ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
    document.body.appendChild(ta); ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (_) {}
    ta.remove();
    toast(ok ? okMsg : 'Copy failed');
  };
  if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).then(() => toast(okMsg), fallback);
  else fallback();
}
// shared by admin and client: copy the form link, jump to the form card
document.addEventListener('click', ev => {
  if (ev.target.closest('#fl-copy')) { const i = $('#fl-url'); if (i) copyText(i.value, 'Form link copied'); }
  if (ev.target.closest('[data-goto-form]')) { ev.preventDefault(); $('#ae-form')?.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
});
const QTYPE = { text: 'Short answer', long: 'Paragraph', choice: 'Multiple choice (one)', multi: 'Checkboxes (several)' };
function openQuestionsModal(e, qs, reload) {
  const Q = qs.map(q => ({ ...q, options: [...(q.options || [])] }));
  const m = openModal('Extra form questions', '<div id="qe"></div><button class="btn ghost" type="button" id="qe-add">' + icon('plus') + ' Add question</button>', {
    wide: true, sub: 'Nama, email, WhatsApp, asal kota, perusahaan, jabatan, dan "tahu event dari mana" sudah otomatis ada. Tambahkan pertanyaan khusus untuk event ini; jawabannya masuk ke analisis pendaftaran.',
    onSubmit: async () => { sync(); await post(`/api/app-events/${e.event_id}/form`, { questions: Q.map(q => ({ ...q, options: q.options.filter(Boolean) })) }); toast('Form questions saved'); reload(); },
  });
  const sync = () => $$('.qe-row', m).forEach((r, i) => { Q[i].label = $('.qe-label', r).value; Q[i].type = $('.qe-type', r).value; Q[i].required = $('.qe-req', r).checked; Q[i].options = ($('.qe-opts', r)?.value || '').split('\n').map(x => x.trim()); });
  const draw = () => {
    $('#qe', m).innerHTML = Q.length ? Q.map((q, i) => `<div class="qe-row card flat"><div class="form-grid">
      <label class="fld span2"><span>Question ${i + 1}</span><input class="input qe-label" value="${esc(q.label)}" placeholder="mis. Topik apa yang paling ingin kamu bahas?"></label>
      <label class="fld"><span>Answer type</span><select class="select qe-type">${Object.entries(QTYPE).map(([k, l]) => `<option value="${k}" ${q.type === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      <div class="fld qe-reqw"><span>&nbsp;</span><label class="ck-item"><input type="checkbox" class="qe-req" ${q.required ? 'checked' : ''}><span>Required</span></label></div>
      ${['choice', 'multi'].includes(q.type) ? `<label class="fld span2"><span>Answer options (one per line)</span><textarea class="input qe-opts" rows="4">${esc(q.options.join('\n'))}</textarea></label>` : ''}
      </div><button class="btn sm ghost" type="button" data-qe-del="${i}">Remove question</button></div>`).join('') : '<p class="kpi-desc">Belum ada pertanyaan tambahan.</p>';
    $$('.qe-type', m).forEach(s => s.onchange = () => { sync(); draw(); });
    $$('[data-qe-del]', m).forEach(b => b.onclick = () => { sync(); Q.splice(+b.dataset.qeDel, 1); draw(); });
  };
  $('#qe-add', m).onclick = () => { sync(); Q.push({ label: '', type: 'text', options: [], required: false }); draw(); $$('.qe-label', m).at(-1)?.focus(); };
  draw();
}

// =====================================================================
// ACTION CENTER
// =====================================================================
// =====================================================================
// ACTION CENTER (CRM): follow-up per section + broadcast (owner feedback 29 Nov 2026)
// =====================================================================
const TEAM = KULA ? /*own<*/['Fuad', 'Gaby', 'Michelle', 'Raka', 'Jelia', 'Rinna', 'Biyooshi']/*>own*/ : [];
const CRM = { q: '', seg: '', status: '', owner: '', limit: 25, sub: 'inactive', aud: 'members:all', tpl: 'Halo {nickname},\n\n', bcLimit: 25, bcQ: '' };
const waLink = (phone, text = '') => phone ? `https://wa.me/${String(phone).replace(/\D/g, '')}${text ? `?text=${encodeURIComponent(text)}` : ''}` : '';
function downloadCsv(name, rows) {
  const q = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const blob = new Blob(['\ufeff' + rows.map(r => r.map(q).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' });
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: name });
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60_000);
}
// one follow-up list: search + dropdown filters on one line, status / PIC / note per row, CSV export
function crmList(box, d, section, rows, { title, desc, segFilter = true, empty: emptyText }) {
  const F = d.followups, W = d.can_followup;
  const fu = r => F[r.key] || {};
  const owners = [...new Set([...TEAM, ...Object.values(F).map(x => x.owner).filter(Boolean)])];
  box.innerHTML = `${sectionHead(title, desc)}
    <div class="toolbar"><input class="input search" data-f="q" aria-label="Search follow-ups" placeholder="Search name, company, email…" value="${esc(CRM.q)}">
      ${filterBox([
        ...(segFilter ? [fld('Segment', `<select class="select" data-f="seg"><option value="">All segments</option>${SEGMENTS.map(x => `<option value="${esc(x)}" ${CRM.seg === x ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select>`)] : []),
        fld('Status', `<select class="select" data-f="status"><option value="">All statuses</option>${d.statuses.map(x => `<option value="${esc(x)}" ${CRM.status === x ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select>`),
        fld('PIC', `<select class="select" data-f="owner"><option value="">All PIC</option><option value="-" ${CRM.owner === '-' ? 'selected' : ''}>No PIC yet</option>${owners.map(x => `<option value="${esc(x)}" ${CRM.owner === x ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select>`),
      ])}
      <button class="btn ghost cv-ikon" type="button" data-export aria-label="Export CSV" data-tip="Export CSV">${icon('download')}</button></div>
    <div class="kpi-desc mb-3" data-count></div><div data-list></div>
    <div class="text-center mt-4"><button class="btn ghost" type="button" data-more>Show more</button></div>
    <datalist id="team-dl">${owners.map(x => `<option value="${esc(x)}">`).join('')}</datalist>`;
  const filtered = () => {
    const q = CRM.q.trim().toLowerCase();
    return rows.filter(r => (!segFilter || !CRM.seg || r.m?.segment === CRM.seg) && (!CRM.status || (fu(r).status || 'To do') === CRM.status)
      && (!CRM.owner || (CRM.owner === '-' ? !fu(r).owner : fu(r).owner === CRM.owner))
      && (!q || `${r.name} ${r.company || ''} ${r.email || ''} ${r.m?.company || ''}`.toLowerCase().includes(q)));
  };
  const updateCount = l => {
    $('[data-count]', box).textContent = `${l.length} dari ${rows.length} · ${rows.filter(r => fu(r).status && fu(r).status !== 'To do').length} sudah ditindaklanjuti`;
  };
  const draw = () => {
    const l = filtered();
    updateCount(l);
    $('[data-list]', box).innerHTML = l.length ? table([{ t: 'Name' }, { t: 'Context' }, { t: 'Contact' }, { t: 'Follow-up' }], l.slice(0, CRM.limit).map(r => {
      const f = fu(r);
      const who = r.m ? `<a class="link" href="#/member/${r.m.id}">${esc(r.m.name)}</a><div class="kpi-desc">${esc([r.m.role, r.m.company].filter(Boolean).join(' · '))}</div><div class="crm-chips">${segChip(r.m.segment)}${r.m.tier ? tierChip(r.m.tier) : ''}</div>`
        : `<b>${esc(r.name || '—')}</b><div class="kpi-desc">${esc(r.company || '')}</div>${r.link ? `<a class="link" href="${r.link}">${esc(r.linkText || 'Open')}</a>` : ''}`;
      const contact = [r.phone ? `<div><a class="link" href="${waLink(r.phone)}" target="_blank" rel="noopener">WhatsApp</a> <span class="kpi-desc">${esc(r.phone)}</span></div>` : '', r.email ? `<div class="small"><a class="link" href="mailto:${esc(r.email)}">${esc(r.email)}</a></div>` : ''].filter(Boolean).join('') || '<span class="muted">—</span>';
      const follow = W ? `<div class="fu" data-key="${esc(r.key)}"><select class="select sm" data-fu="status" aria-label="Follow-up status">${d.statuses.map(x => `<option value="${esc(x)}" ${(f.status || 'To do') === x ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select>
          <input class="input sm" data-fu="owner" aria-label="PIC" list="team-dl" placeholder="PIC" value="${esc(f.owner || '')}"><input class="input sm fu-note" data-fu="note" aria-label="Follow-up notes" placeholder="Notes…" value="${esc(f.note || '')}"></div>${f.updated_at ? `<div class="kpi-desc">oleh ${esc(f.updated_by)} · ${tgl(f.updated_at)}</div>` : ''}`
        : `<span class="chip">${esc(f.status || 'To do')}</span>${f.owner ? `<div class="kpi-desc">PIC: ${esc(f.owner)}</div>` : ''}${f.note ? `<div class="kpi-desc">${esc(f.note)}</div>` : ''}`;
      return [who, r.context, `<div class="crm-contact">${contact}</div>`, follow];
    })).replace('<table class="tbl', '<table class="tbl tbl-crm') : empty('Belum ada data', emptyText || 'Tidak ada yang cocok dengan filter ini.');
    $('[data-more]', box).style.display = l.length > CRM.limit ? '' : 'none';
    $$('.fu', box).forEach(el => {
      const r = rows.find(x => x.key === el.dataset.key);
      el.onchange = async () => {
        const body = { section, member_id: r.m?.id || null, contact_name: r.name || r.m?.full || '', contact_email: r.email || '', contact_phone: r.phone || '',
          status: $('[data-fu=status]', el).value, owner: $('[data-fu=owner]', el).value.trim(), note: $('[data-fu=note]', el).value.trim() };
        try { await api(`/api/followups/${encodeURIComponent(r.key)}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
          F[r.key] = { ...F[r.key], ...body, updated_by: S.user.username, updated_at: new Date().toISOString() }; S.cache.clear(); updateCount(filtered()); toast('Follow-up saved'); } catch (ex) { toast(ex.message); }
      };
    });
  };
  $$('[data-f]', box).forEach(el => el[el.tagName === 'INPUT' ? 'oninput' : 'onchange'] = () => { CRM[el.dataset.f] = el.value; CRM.limit = 25; draw(); });
  $('[data-more]', box).onclick = () => { CRM.limit += 25; draw(); };
  $('[data-export]', box).onclick = () => downloadCsv(`communiverse-${section}-${new Date().toISOString().slice(0, 10)}.csv`,
    [['name', 'nickname', 'phone', 'email', 'company', 'segment', 'tier', 'context', 'status', 'pic', 'note'],
      ...filtered().map(r => [r.m?.full || r.name, cleanNick(r.m?.full, r.m?.nick), r.phone, r.email, r.m?.company || r.company, r.m?.segment || '', r.m?.tier || '', r.plain || '', fu(r).status || 'To do', fu(r).owner || '', fu(r).note || ''])]);
  draw();
}
const memberRowOf = (d, id, key, context, plain) => { const m = S.byId[id]; const c = d.contacts[id] || {}; return m ? { key, m, name: m.full, email: c.email, phone: c.phone, context, plain } : null; };

async function pageActions(view, arg) {
  await members();
  const d = await api('/api/crm');
  const sub = list => `<label class="fld cv-pilih"><span>List</span><select class="select" data-sub-pilih>${list.map(t => `<option value="${t.id}" ${t.id === CRM.sub ? 'selected' : ''}>${esc(t.label)} (${t.count})</option>`).join('')}</select></label>`;
  const engagement = box => {
    const lists = {
      inactive: d.inactive.map(x => memberRowOf(d, x.id, `member:${x.id}:inactive`, `<b>${esc(x.suggest.action)}</b><div class="kpi-desc mt-1">${x.suggest.reasons.map(esc).join(' · ')}</div><div class="crm-chips"><span class="chip ${x.suggest.priority === 'Tinggi' ? 'bad' : x.suggest.priority === 'Sedang' ? 'warn' : ''}">Priority ${esc(PRIORITY_LABEL[x.suggest.priority] || x.suggest.priority)}</span></div>`, x.suggest.action)).filter(Boolean),
      levelup: d.levelup.map(x => memberRowOf(d, x.id, `member:${x.id}:levelup`, `<div class="tier-arrow">${tierChip(x.tier)}<span class="muted">→</span>${tierChip(x.next)}</div><div class="kpi-desc">Skor ${x.score} · kurang <b>${x.gap} poin</b> (cukup 1× hadir event atau 1 peran kontributor).</div>`, `${x.tier} -> ${x.next}, kurang ${x.gap} poin`)).filter(Boolean),
      winback: d.winback.map(x => memberRowOf(d, x.id, `member:${x.id}:winback`, `<div class="crm-chips mt-0 mb-1"><span class="chip bad">Churn ${tgl(x.churn)}</span></div>${x.exit_note ? `<div class="kpi-desc">"${esc(x.exit_note)}"</div>` : '<div class="kpi-desc">Tanyakan alasan keluar dan masukan untuk komunitas.</div>'}`, `Churn ${x.churn}`)).filter(Boolean),
    };
    const tabs = [{ id: 'inactive', label: 'Inactive members', count: lists.inactive.length }, { id: 'levelup', label: 'Level-up candidates', count: lists.levelup.length }, { id: 'winback', label: 'Win-back (churned)', count: lists.winback.length }];
    if (!lists[CRM.sub]) CRM.sub = 'inactive';
    const desc = { inactive: 'Member yang belum pernah aktif (tidak pernah kirim pesan WA & tidak pernah hadir activity), dengan saran langkah dari jawaban registrasinya.', levelup: `Member yang kurang ≤ ${20} poin untuk naik ke tier berikutnya. Satu kali hadir activity atau satu peran kontributor sudah cukup.`, winback: 'Member yang tercatat keluar dari komunitas. Hubungi untuk tahu alasannya dan peluang kembali.' };
    box.innerHTML = `<div class="cv-eng">${sub(tabs)}<div id="eng-body"></div></div>`;
    $('[data-sub-pilih]', box).onchange = e => { CRM.sub = e.target.value; CRM.limit = 25; engagement(box); };
    crmList($('#eng-body', box), d, 'engagement', lists[CRM.sub], { title: tabs.find(t => t.id === CRM.sub).label, desc: desc[CRM.sub] });
  };
  const leads = box => crmList(box, d, 'leads', d.leads.map(x => ({ key: x.key, name: x.name, email: x.email, phone: x.phone, company: x.company,
    context: `<b>${x.count} activity</b> · terakhir ${tgl(x.last)}<div class="kpi-desc">${x.activities.slice(0, 3).map(a => esc(a.name)).join(' · ')}${x.count > 3 ? ` +${x.count - 3}` : ''}</div><div class="kpi-desc">${esc(x.source.join(', '))}</div>`,
    plain: `${x.count} activity, terakhir ${x.last}` })), { title: 'Non-member Leads', desc: `Orang yang pernah mendaftar activity ${ORG.short} tapi belum tercatat sebagai member (tidak cocok dengan email, nomor WA, atau nama di database registrasi). Satu baris per orang. Ajak bergabung ke ${ORG.short}.`, segFilter: false });
  const activity = box => crmList(box, d, 'activity', d.activity.map(x => x.kind === 'Review registrants'
    ? { key: x.key, name: x.activity, link: `#/ev/${x.event_id}`, linkText: 'Review registrants →', context: `<b>${esc(x.kind)}</b><div class="kpi-desc">${esc(x.text)}</div>`, plain: x.text }
    : { ...(x.member_id && S.byId[x.member_id] ? { m: S.byId[x.member_id] } : {}), key: x.key, name: x.name, email: x.email, phone: x.phone, context: `<b>${esc(x.kind)}</b> · <a class="link" href="#/ev/${x.event_id}">${esc(x.activity)}</a><div class="kpi-desc">${esc(x.text)}</div>`, plain: `${x.kind}: ${x.activity}` }),
    { title: 'Activity Follow-ups', desc: 'Tindak lanjut dari activity yang dikelola di aplikasi: pendaftar yang menunggu review, dan pendaftar yang sudah disetujui tapi tidak hadir.', segFilter: false, empty: 'Belum ada tindak lanjut dari activity aplikasi.' });
  const checks = box => crmList(box, d, 'checks', d.checks.map(x => ({ ...(x.member_id && S.byId[x.member_id] ? { m: S.byId[x.member_id] } : { name: '—' }), key: `check:${x.action_id}`,
    context: `<b>${esc(x.title)}</b><div class="kpi-desc">${esc(x.reason)}</div>`, plain: x.title })), { title: 'Data Checks', desc: 'Data yang perlu dikonfirmasi tim agar angka tetap akurat (misalnya kemungkinan churn yang belum tercatat).' });
  return sectionPage(view, 'actions', 'Action Center', [
    { id: 'engagement', label: 'Member Engagement', icon: 'rocket', count: d.inactive.length + d.levelup.length + d.winback.length, fn: engagement },
    { id: 'leads', label: 'Non-member Leads', icon: 'users', count: d.leads.length, fn: leads },
    { id: 'activity', label: 'Activity Follow-ups', icon: 'calendar', count: d.activity.length, fn: activity },
    { id: 'checks', label: 'Data Checks', icon: 'alert', count: d.checks.length, fn: checks },
    { id: 'broadcast', label: 'Broadcast', icon: 'chat', fn: box => broadcast(box, d) },
  ], arg);
}

function broadcast(box, d) {
  const active = S.members.filter(m => !m.churn);
  const M = list => list.map(m => ({ name: m.full, nick: cleanNick(m.full, m.nick), company: m.company, ...(d.contacts[m.id] || {}) }));
  const AUD = [
    ['members:all', 'All active members', () => M(active)],
    ...SEGMENTS.map(sg => [`members:seg:${sg}`, `Segment: ${sg}`, () => M(active.filter(m => m.segment === sg))]),
    ...TIERS.map(t => [`members:tier:${t}`, `Tier: ${t}`, () => M(active.filter(m => m.tier === t))]),
    ['inactive', 'Inactive members', () => M(d.inactive.map(x => S.byId[x.id]).filter(Boolean))],
    ['levelup', 'Level-up candidates', () => M(d.levelup.map(x => S.byId[x.id]).filter(Boolean))],
    ['winback', 'Win-back (churned)', () => M(d.winback.map(x => S.byId[x.id]).filter(Boolean))],
    ['leads', 'Non-member leads', () => d.leads.map(x => ({ name: x.name, nick: '', company: x.company, email: x.email, phone: x.phone }))],
    ...d.app_events.flatMap(e => [[`act:${e.event_id}:approved`, `Activity: ${e.name} — approved`, () => e.registrants.filter(r => r.decision === 'approved').map(r => ({ name: r.name, nick: '', email: r.email, phone: r.phone }))],
      [`act:${e.event_id}:all`, `Activity: ${e.name} — all registrants`, () => e.registrants.map(r => ({ name: r.name, nick: '', email: r.email, phone: r.phone }))]]),
  ];
  if (!AUD.some(a => a[0] === CRM.aud)) CRM.aud = AUD[0][0];
  const fill = (tpl, r) => tpl.replace(/\{name\}/g, r.name || '').replace(/\{nickname\}/g, r.nick || (r.name || '').split(' ')[0]).replace(/\{first_name\}/g, (r.name || '').split(' ')[0]).replace(/\{company\}/g, r.company || '');
  box.innerHTML = `${sectionHead('Broadcast', 'Pilih audiens dan tulis pesan untuk kirim email atau ekspor daftar penerima.')}
    <div class="grid g-side"><div class="card">${fld('Audience', `<select class="select" id="bc-aud">${AUD.map(a => `<option value="${esc(a[0])}" ${a[0] === CRM.aud ? 'selected' : ''}>${esc(a[1])}</option>`).join('')}</select>`)}
      <label class="fld mt-3"><span>Email subject</span><input class="input" id="bc-subj" value="${esc(CRM.subj || `Kabar dari ${ORG.name}`)}"></label>
      <label class="fld mt-3"><span>Message</span><textarea class="input" id="bc-tpl" rows="6">${esc(CRM.tpl)}</textarea></label>
      <div class="kpi-desc mt-2">Preview untuk penerima pertama:</div><div class="quote" id="bc-prev"></div></div>
      <div class="card"><div class="card-title">Send &amp; Export</div><div class="kpi-desc mt-2 mb-4" id="bc-count"></div>
        <div class="cv-aksi">${d.can_followup ? (d.mail_ready ? '<button class="btn" type="button" id="bc-mail">Send Email</button>' : '<button class="btn" type="button" disabled data-tip="Email pengirim sedang disiapkan">Send Email</button>') : ''}<button class="btn ghost" type="button" id="bc-csv">${icon('download')} Export CSV</button><button class="btn ghost" type="button" id="bc-copy">Copy messages</button></div>
        <p class="kpi-desc mt-3">Email dikirim otomatis dari <b>info@communiverse.id</b>.</p></div></div>
    <div class="toolbar mt-5"><input class="input search" id="bc-q" aria-label="Search recipients" placeholder="Search recipients…" value="${esc(CRM.bcQ || '')}"></div>
    <div id="bc-list" class="mt-3"></div>
    <div class="text-center mt-4"><button class="btn ghost" type="button" id="bc-more" style="display:none">Show more</button></div>`;
  const draw = () => {
    const all = AUD.find(a => a[0] === CRM.aud)[2](), tpl = CRM.tpl;
    const q = (CRM.bcQ || '').trim().toLowerCase();
    const rs = q ? all.filter(r => `${r.name} ${r.nick || ''} ${r.email || ''} ${r.phone || ''}`.toLowerCase().includes(q)) : all;
    const withEmail = rs.filter(r => r.email);
    const withPhone = rs.filter(r => r.phone);
    $('#bc-count').textContent = `${rs.length} penerima${q ? ` (dari ${all.length})` : ''} · ${withEmail.length} punya email · ${withPhone.length} punya WhatsApp`;
    $('#bc-prev').textContent = rs[0] ? fill(tpl, rs[0]) : '—';
    const shown = rs.slice(0, CRM.bcLimit || 25);
    $('#bc-list').innerHTML = shown.length ? table([{ t: 'Name' }, { t: 'WhatsApp' }, { t: 'Email' }, { t: '' }], shown.map(r => [esc(r.nick ? `${r.name} (${r.nick})` : r.name), esc(r.phone || '—'), esc(r.email || '—'),
      r.phone ? `<a class="btn sm ghost" href="${waLink(r.phone, fill(tpl, r))}" target="_blank" rel="noopener">WhatsApp</a>` : '<span class="muted">—</span>'])) : empty('Audiens kosong', 'Pilih audiens lain.');
    const more = $('#bc-more');
    if (more) { more.style.display = rs.length > shown.length ? '' : 'none'; more.textContent = `Show more (${shown.length} / ${rs.length})`; }
    $('#bc-copy').onclick = () => copyText(rs.map(r => `${r.name} (${r.phone || '-'}):\n${fill(tpl, r)}`).join('\n\n'), 'Messages copied');
    const mailBtn = $('#bc-mail');
    if (mailBtn) mailBtn.onclick = async () => {
      const list = rs.filter(r => r.email), subj = CRM.subj || `Kabar dari ${ORG.name}`;
      if (!list.length) { toast('Tidak ada penerima dengan alamat email'); return; }
      if (list.length > 100) { toast('Maksimal 100 email sekali kirim. Pilih segmen yang lebih kecil.'); return; }
      if (!await confirmModal('Send broadcast email', `Kirim email "${subj}" ke ${list.length} penerima dari info@communiverse.id?`, { confirmLabel: 'Send Email' })) return;
      mailBtn.disabled = true; mailBtn.textContent = 'Sending…';
      try { const r = await api('/api/mail/send', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages: list.map(x => ({ to: x.email, subject: subj, body: fill(tpl, x) })) }) });
        toast(`${r.sent} emails sent${r.failed?.length ? ` · ${r.failed.length} failed` : ''}`); }
      catch (ex) { toast(ex.message); }
      finally { mailBtn.disabled = false; mailBtn.textContent = 'Send Email'; }
    };
    $('#bc-csv').onclick = () => downloadCsv(`broadcast-${CRM.aud.replace(/\W+/g, '-')}.csv`, [['name', 'nickname', 'phone', 'email', 'message'], ...rs.map(r => [r.name, r.nick, r.phone, r.email, fill(tpl, r)])]);
  };
  $('#bc-aud').onchange = e => { CRM.aud = e.target.value; CRM.bcLimit = 25; draw(); };
  $('#bc-q').oninput = e => { CRM.bcQ = e.target.value; CRM.bcLimit = 25; draw(); };
  $('#bc-more').onclick = () => { CRM.bcLimit = (CRM.bcLimit || 25) + 25; draw(); };
  $('#bc-tpl').oninput = e => { CRM.tpl = e.target.value; draw(); };
  $('#bc-subj').oninput = e => { CRM.subj = e.target.value; };
  draw();
}

// =====================================================================
// DATA & SUMBER
// =====================================================================
// Data & Sources: living documents (published Google Sheets) + data quality, one section at a time
async function pageDataHub(view, arg) {
  return sectionPage(view, 'data', 'Data & Sources', [
    ...(KULA ? [{ id: 'living', label: 'Living Documents', icon: 'file', fn: pageLiving }] : []),
    { id: 'quality', label: 'Data Quality & Audit', icon: 'database', fn: pageData },
  ], arg);
}
async function pageLiving(box) {
  const d = await api('/api/livedocs');
  const L = d.last;
  const list = (rows, f) => rows.length ? `<div class="tbl-wrap tbl-scroll"><table class="tbl"><tbody>${rows.map(r => `<tr><td>${f(r)}</td></tr>`).join('')}</tbody></table></div>` : '<div class="kpi-desc">Tidak ada.</div>';
  box.innerHTML = `${sectionHead('Living Documents', `Sinkronisasi otomatis Google Sheets (Database Member &amp; Master Event)${d.every ? ` setiap ${Math.round(d.every / 60)} menit` : ''}.`,
    d.can_sync ? `<div class="head-actions"><button class="btn" type="button" id="ld-sync">${icon('upload')} Sync now</button></div>` : '')}
    <div class="grid g2 mb-4">
      <div class="card"><span class="kpi-ico">${icon('users')}</span><h3 class="mt-3">Member registration</h3><p class="kpi-desc">Respons Google Form pendaftaran ${ORG.short}.</p>${d.sources.members ? `<a class="link" href="${esc(d.sources.members)}" target="_blank" rel="noopener">Open source</a>` : ''}</div>
      <div class="card"><span class="kpi-ico">${icon('calendar')}</span><h3 class="mt-3">Master Event</h3><p class="kpi-desc">Satu tab per activity: pendaftar & kehadiran.</p>${d.sources.activities ? `<a class="link" href="${esc(d.sources.activities)}" target="_blank" rel="noopener">Open source</a>` : ''}</div>
    </div>
    ${(d.auto?.errors || []).map(x => callout(`<strong>Perubahan sheet belum diterapkan.</strong> ${esc(x)}`, 'warn', 'alert')).join('')}
    ${!d.every ? '' : d.auto?.checked ? `<p class="kpi-desc mb-3">Otomatis: terakhir dicek <b>${esc(d.auto.checked.replace('T', ' '))}</b>${d.auto.members_changed ? ` · data member berubah ${esc(d.auto.members_changed.replace('T', ' '))}` : ''}${d.auto.events_changed ? ` · data event berubah ${esc(d.auto.events_changed.replace('T', ' '))}` : ''}.</p>` : callout('Sinkron otomatis belum berjalan.', 'warn')}
    ${!L ? empty('Belum pernah disinkronkan', d.can_sync ? 'Klik <b>Sync now</b> untuk mengambil versi terbaru dan melihat hasil crosscheck.' : 'Minta Super Admin, Admin, atau Community Manager menjalankan sync.', 'file') : `
    <p class="kpi-desc">Sync terakhir: <b>${esc(L.at.replace('T', ' '))}</b> oleh ${esc(L.by)}.</p>
    <div class="grid g4 mt-3 mb-4">
      ${kpi({ label: 'Rows in sheet', value: fmt(L.members.remote_rows), ico: 'file', desc: L.members.last_import ? `Import terakhir: ${fmt(L.members.last_import.row_count)} baris (${tgl(L.members.last_import.imported_at)})` : '' })}
      ${kpi({ label: 'Eligible in sheet', value: fmt(L.members.remote_eligible), ico: 'users', desc: `Database aktif: ${fmt(L.members.db_active)} (yang punya email)` })}
      ${kpi({ label: 'New eligible', value: fmt(L.members.new_eligible.length), ico: 'plus', color: 'var(--good)', desc: 'Eligible di sheet, belum aktif di database' })}
      ${kpi({ label: 'Activity tabs', value: fmt(L.activities.remote_tabs), ico: 'calendar', color: L.activities.unmapped.length ? 'var(--warn)' : null, desc: `${L.activities.mapped} terhubung · ${L.activities.unmapped.length} belum` })}
    </div>
    <div class="grid g2">
      <div class="card"><div class="card-head"><div><div class="card-title">New eligible members (${L.members.new_eligible.length})</div><div class="card-sub">Masuk database setelah Apply</div></div>${d.can_sync && L.members.new_eligible.length + L.members.no_longer_eligible.length ? `<button class="btn" type="button" id="ld-apply">Apply to database</button>` : ''}</div>
        ${list(L.members.new_eligible, r => `<b>${esc(r.name || '—')}</b> <span class="kpi-desc">${esc(r.email)}${r.known ? ' · pernah tercatat, saat ini nonaktif' : ''}</span>`)}</div>
      <div class="card"><div class="card-title">No longer eligible (${L.members.no_longer_eligible.length})</div><div class="card-sub mb-3">Aktif di database, tapi tidak lagi Eligibility = TRUE di sheet. Akan dinonaktifkan saat Apply.</div>
        ${list(L.members.no_longer_eligible, r => `<b>${esc(r.name)}</b> <span class="kpi-desc">${esc(r.email)}</span>`)}</div>
      <div class="card"><div class="card-title">Activity tabs not mapped yet (${L.activities.unmapped.length})</div><div class="card-sub mb-3">Tab di Master Event yang belum dihubungkan ke pipeline kehadiran (perlu dipetakan developer di events_build.py).</div>
        ${list(L.activities.unmapped, t => `${esc(t.name)} <span class="kpi-desc">gid ${esc(t.gid)}${L.activities.new_since_local_copy.some(x => x.gid === t.gid) ? ' · <b>baru</b>' : ''}</span>`)}</div>
    </div>`}`;
  const run = async (op, btn, msg) => {
    const prev = btn.innerHTML;
    btn.disabled = true; btn.textContent = op === 'sync' ? 'Syncing…' : 'Applying…';
    try { const r = await api(`/api/livedocs/${op}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }); resetData(); toast(msg(r)); route(); }
    catch (ex) { toast(ex.message); btn.disabled = false; btn.innerHTML = prev; }
  };
  if ($('#ld-sync', box)) $('#ld-sync', box).onclick = e => run('sync', e.currentTarget, () => 'Sync complete');
  if ($('#ld-apply', box)) $('#ld-apply', box).onclick = async e => {
    const btn = e.currentTarget;
    if (await confirmModal('Apply registration changes', 'Terapkan registrasi terbaru ke database? Member baru eligible ditambahkan; yang tidak eligible lagi dinonaktifkan.', { confirmLabel: 'Apply' }))
      run('apply', btn, r => `Applied: ${r.accepted ?? 0} eligible members`);
  };
}

// ---------- a client's own data: what is loaded, and uploading more ----------
function sourceCards(c) {
  const card = (ico, title, text) => `<div class="card"><span class="kpi-ico">${icon(ico)}</span><h3 class="mt-3">${title}</h3><p class="kpi-desc">${text}</p></div>`;
  const o = S.meta.org;
  return `<div class="grid g3">${card('file', 'Members', `${fmt(c.eligible)} member aktif di database.`)}${card('chat', 'WhatsApp', `Grup: ${ORG.groups.map(g => esc(ORG.group_label[g] || g)).join(', ')}.`)}${card('calendar', 'Data period', o.data_until ? `Data sampai ${tgl(o.data_until)}.` : 'Belum ada data.')}</div>`;
}

// KULA: member dan event datang sendiri dari Google Sheets; hanya chat yang masih diunggah manual
function chatSection(newest = {}) {
  const last = ORG.groups.map(g => `${esc(ORG.group_label[g] || g)}: <b>${newest[g] ? tgl(newest[g]) : 'belum ada'}</b>`).join(' · ');
  return `<section class="section">${sectionHead('Upload WhatsApp Export', 'Export chat satu grup dari WhatsApp (tanpa media, .txt atau .zip), pilih grupnya, lalu pilih filenya. Lakukan untuk keempat grup pada hari yang sama: batas data baru maju setelah keempatnya diunggah. Mengunggah ulang tidak menggandakan pesan.')}
    <div class="card"><p class="kpi-desc">Chat terakhir di aplikasi. ${last}</p>
      <div class="grid g2 mt-3"><label class="fld">Group<select class="select" id="imp-group">${ORG.groups.map(g => `<option value="${esc(g)}">${esc(ORG.group_label[g] || g)}</option>`).join('')}</select></label>
      <label class="fld">File export<input type="file" accept=".txt,.zip" data-imp="whatsapp" class="input"></label></div></div>
    <div id="imp-result" class="mt-3"></div></section>`;
}

function importSection() {
  const box = (ico, title, text, controls) => `<div class="card"><span class="kpi-ico">${icon(ico)}</span><h3 class="mt-3">${title}</h3><p class="kpi-desc">${text}</p>${controls}</div>`;
  const file = (kind, accept, label) => `<input type="file" accept="${accept}" data-imp="${kind}" aria-label="${esc(label)}" class="input w-full mt-2">`;
  return `<section class="section">${sectionHead('Import Data', 'Unggah berurutan: member dulu, lalu chat WhatsApp dan absensi. Mengunggah ulang file yang lebih baru memperbarui datanya, tidak menggandakan.')}
    <div class="grid g3">
      ${box('users', '1. Members (CSV)', 'Satu baris per member. <a class="link" href="/api/template/members" download>Download template</a>.', file('members', '.csv', 'Upload members CSV'))}
      ${box('chat', '2. WhatsApp export', 'Export chat satu grup (.txt atau .zip, tanpa media). Pilih grupnya dulu.', `<select class="select w-full mt-2" id="imp-group" aria-label="WhatsApp group">${ORG.groups.map(g => `<option value="${esc(g)}">${esc(ORG.group_label[g] || g)}</option>`).join('')}</select>${file('whatsapp', '.txt,.zip', 'Upload WhatsApp export')}`)}
      ${box('calendar', '3. Attendance (CSV)', 'Satu baris per orang per event. <a class="link" href="/api/template/attendance" download>Download template</a>.', file('attendance', '.csv', 'Upload attendance CSV'))}
    </div><div id="imp-result" class="mt-3"></div></section>
  <section class="section">${sectionHead('Google Sheets', 'Kalau data diisi di Google Sheets, tempel linknya di sini. Aplikasi membacanya sendiri tiap 2 menit.')}
    <form class="card" id="sheets-form">
      <label class="fld">Members sheet<input class="input" name="members" type="url" placeholder="https://docs.google.com/spreadsheets/d/…/edit#gid=0"></label>
      <label class="fld mt-3">Attendance sheet<input class="input" name="attendance" type="url" placeholder="https://docs.google.com/spreadsheets/d/…/edit#gid=0"></label>
      <p class="kpi-desc mt-3">Buat sheet dari template di atas (Google Sheets: File, Import), lalu Share: Anyone with the link, Viewer. Siapa pun yang memegang link itu bisa membaca isinya, jadi jangan dibagikan.</p>
      <div class="mt-3"><button class="btn" type="submit">Save and sync</button></div>
      <div id="sheets-status" class="mt-3"></div>
    </form></section>`;
}

async function bindSheets(view) {
  const form = $('#sheets-form', view), out = $('#sheets-status', view);
  if (!form) return;
  const show = r => {
    for (const k of ['members', 'attendance']) form.elements[k].value = r.links?.[k] || '';
    out.innerHTML = r.errors?.length ? callout(r.errors.map(esc).join('<br>'), 'warn', 'alert')
      : r.checked && Object.keys(r.links).length ? callout(`Terakhir dicek ${esc(r.checked.replace('T', ' '))}. ${esc([r.members_summary, r.attendance_summary].filter(Boolean).join(' '))}`, 'good', 'check') : '';
  };
  form.onsubmit = async e => {
    e.preventDefault();
    const btn = $('button', form); btn.disabled = true; out.innerHTML = callout('Sedang membaca sheet…');
    try { show(await api('/api/sheets', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.fromEntries(new FormData(form))) })); resetData(); await loadMeta(); }
    catch (err) { out.innerHTML = callout(esc(err.message), 'warn', 'alert'); }
    btn.disabled = false;
  };
  try { show(await api('/api/sheets')); } catch (err) { out.innerHTML = callout(esc(err.message), 'warn', 'alert'); }
}

function bindImports(view) {
  $$('[data-imp]', view).forEach(input => input.onchange = async () => {
    const f = input.files[0]; if (!f) return;
    const kind = input.dataset.imp, headers = { 'x-filename': encodeURIComponent(f.name) };
    if (kind === 'whatsapp') headers['x-group'] = encodeURIComponent($('#imp-group').value);
    const setOut = html => { const el = $('#imp-result'); if (el) el.innerHTML = html; };
    input.disabled = true; setOut(callout('Sedang memproses…'));
    try {
      const r = await api(`/api/import/${kind}`, { method: 'POST', headers, body: await f.arrayBuffer() });
      toast('Import complete'); resetData(); S.period = ''; await loadMeta(); resetData(); await route();
      setOut(callout(`<strong>Selesai.</strong> ${esc(r.summary || '')}`, 'good', 'check'));
    } catch (err) { setOut(callout(`<strong>Gagal.</strong> ${esc(err.message)}`, 'warn', 'alert')); }
    finally { input.disabled = false; input.value = ''; }
  });
}

async function pageData(view) {
  await members();
  const q = await api('/api/quality');
  const c = q.checks;
  const mcount = k => q.links.filter(x => x.method === k).length;
  const METHOD_CHIP = { exact: 'good', token: '', firstname: 'warn', company: '', nickname: '', ambiguous: 'warn', none: 'bad' };
  const periodLbl = S.meta?.periods?.find(p => p.id === S.period)?.label || 'Current Report';
  view.innerHTML = `
  ${pageHead('Operations', 'Data Quality &amp; Audit', 'Sumber data aktif, pemeriksaan kualitas data, dan riwayat audit aplikasi.')}
  ${KULA ? /*own<*/`  <div class="grid g3">
    <div class="card"><span class="kpi-ico">${icon('file')}</span><h3 class="mt-3">Registration &amp; Master CRM</h3><p class="kpi-desc">Google Sheet pendaftaran &amp; Master CRM ${ORG.short} (sinkron otomatis). ${c.eligible} member lolos seleksi (Eligibility = TRUE) dan menjadi dasar profil serta status aktif/churn.</p></div>
    <div class="card"><span class="kpi-ico">${icon('calendar')}</span><h3 class="mt-3">Master Event &amp; Feedback</h3><p class="kpi-desc">Google Sheet Master Event (satu tab per event) dan Master Feedback — sinkron otomatis ke aplikasi sebagai sumber kehadiran &amp; evaluasi event.</p></div>
    <div class="card"><span class="kpi-ico">${icon('chat')}</span><h3 class="mt-3">WhatsApp export, 4 groups</h3><p class="kpi-desc">General, HR, Marketers, Entrepreneur — ${q.validation.wa ? fmt(q.validation.wa.kinds.message + q.validation.wa.kinds.media + q.validation.wa.kinds.deleted) : '—'} baris chat (${q.validation.wa ? esc(q.validation.wa.from.slice(0, 10)) : ''} s/d ${q.validation.wa ? esc(q.validation.wa.to.slice(0, 10)) : ''}).</p></div>
  </div>`/*>own*/ : sourceCards(c)}
  ${can('import') ? (KULA ? chatSection(q.validation.wa_newest) : importSection()) : ''}

  ${KULA ? /*own<*/`  <section class="section">${sectionHead(`Validation Against ${esc(periodLbl)}`, 'Poin, tier, dan kehadiran dihitung ulang dari data mentah lalu dibandingkan dengan angka yang dipresentasikan. Selisih tidak disembunyikan.')}
    ${q.validation.rows?.length ? table([{ t: 'Metric' }, { t: 'Recomputed from raw data', r: true }, { t: 'Report', r: true }, { t: 'Result' }], q.validation.rows.map(v => [esc(v.metric), fmt(v.raw), fmt(v.report), v.raw === v.report ? `<span class="chip good">${esc(v.unit || 'Match')}</span>` : `<span class="chip warn">Delta ${v.raw - v.report > 0 ? '+' : ''}${v.raw - v.report}</span>`])) : callout('Validasi perbandingan angka tersedia untuk laporan Oktober (baseline rekonsiliasi).')}
    <div class="grid g2 mt-4">
      ${callout(`<strong>Aturan poin yang terbukti sama dengan laporan:</strong> ${ORG.points.message} poin per baris chat di grup WhatsApp ${ORG.short} (teks, media, maupun pesan yang kemudian dihapus) + ${ORG.points.event} poin per event yang dihadiri. Untuk ${ORG.short} Talks F&amp;B (22 Mei), HR Talks &amp; Connect (12 Jun), dan Workshop Building Clarity (18 Jul) laporan memakai kolom Qualified; event yang tab-nya tidak punya kolom kehadiran (2 webinar, RTM Running, Pickle, Boardgame) dihitung dari semua pendaftar.`, 'good', 'check')}
      ${callout('<strong>Selisih kecil</strong> di Observer atau pengirim pesan kemungkinan berasal dari member yang ditautkan tim secara manual (misalnya pendaftar on-the-spot tanpa email/nomor). <strong>Passive</strong> berbeda karena basis: laporan memakai member yang sudah onboard ke grup (data Master CRM), sedangkan aplikasi memakai seluruh member eligible yang belum churn.', 'warn', 'alert')}
    </div>
    ${q.validation.wa ? `<h3 class="mt-5 mb-3">WhatsApp export completeness</h3>${table([{ t: 'Comparison export' }, { t: 'Format' }, { t: 'Chat lines', r: true }, { t: 'Lines in latest export, same day', r: true }, { t: 'Conclusion' }], Object.entries(q.validation.wa.checks).map(([k, v]) => [esc(k), esc(v.format), fmt(v.chat_lines), fmt(v.canonical_same_days), v.days_where_older_has_more ? `<span class="chip warn">iOS writes system events as messages</span>` : '<span class="chip good">100% covered</span>']))}` : ''}
    ${Object.keys(q.validation.unlinked_senders).length ? `<h3 class="mt-5 mb-3">WhatsApp senders not linked to an eligible member</h3>${table([{ t: 'WhatsApp contact / number' }, { t: 'Chat lines', r: true }], Object.entries(q.validation.unlinked_senders).map(([k, v]) => [esc(k), fmt(v)]))}<p class="kpi-desc mt-2">Sebagian terdaftar dengan Eligibility FALSE atau tidak ada di form registrasi. Pesannya tidak dihitung ke poin member mana pun.</p>` : ''}
    ${q.validation.conflicts.length ? `<h3 class="mt-5 mb-3">Registrations using another member's email</h3>${table([{ t: 'Activity' }, { t: 'Name in sheet' }, { t: 'Decision' }], q.validation.conflicts.map(x => [esc(`${x.event} (${tgl(x.date)})`), esc(x.name), esc(x.method)]))}` : ''}
  </section>`/*>own*/ : ''}
  <section class="section">${sectionHead('Registration Data Quality', 'Masalah yang ditemukan di database member. Tidak ada yang diperbaiki diam-diam; semuanya ditandai untuk dicek tim.')}
    <div class="grid g4">
      ${kpi({ label: 'No email', value: c.no_email, ico: 'alert', color: 'var(--warn)' })}${kpi({ label: 'Duplicate WA numbers', value: c.dup_phone, ico: 'alert', color: 'var(--bad)', desc: 'Tidak digabung otomatis' })}
      ${kpi({ label: 'Invalid province', value: c.bad_province, ico: 'alert', color: 'var(--warn)', desc: 'Kolom form tampak bergeser' })}${kpi({ label: 'Invalid experience', value: c.bad_exp, ico: 'alert', color: 'var(--warn)', desc: 'Kolom form tampak bergeser' })}
    </div>
    ${q.dup_phone.length ? `<h3 class="mt-5 mb-3">WhatsApp numbers used by more than one member</h3>${table([{ t: 'Name' }, { t: 'Email' }, { t: 'Number' }, { t: 'Segment' }], q.dup_phone.map(x => [esc(x.name), esc(x.email || '—'), esc(x.phone), segChip(x.segment)]), { links: q.dup_phone.map(x => `#/member/${x.id}`) })}` : ''}
  </section>
  <section class="section">${sectionHead('WhatsApp Group Status vs Churn List', KULA ? /*own<*/'Pemberitahuan sistem di export WhatsApp dibandingkan dengan status Churn di Master CRM Google Sheet. Selisihnya ditandai untuk dicek tim.'/*>own*/ : 'Pemberitahuan sistem di export WhatsApp dibandingkan dengan daftar member keluar.')}
    <div class="grid g2">
      ${kpi({ label: 'Left General, not in churn list', value: q.wa_presence.filter(x => x.code === 'keluar_general').length, ico: 'out', color: 'var(--bad)', desc: 'Tercatat left/removed dari grup General dan tidak tercatat masuk lagi' })}
      ${kpi({ label: 'Not in WhatsApp groups', value: q.wa_presence.filter(x => x.code === 'tidak_tercatat').length, ico: 'alert', color: 'var(--warn)', desc: 'Eligible, belum churn, tidak pernah join/request/kirim pesan — kemungkinan belum onboard' })}
    </div>
    <div class="mt-4">${table([{ t: 'Name' }, { t: 'Segment' }, { t: 'WhatsApp status' }, { t: 'Last message' }], q.wa_presence.sort((a, b) => a.code.localeCompare(b.code) || (a.date || '').localeCompare(b.date || '')).map(x => [`<b>${esc(x.name)}</b>`, segChip(x.segment), x.code === 'keluar_general' ? `<span class="chip bad">${esc(x.label)}</span>${x.messages_after ? ' <span class="chip warn">still messaged after</span>' : ''}` : `<span class="chip warn">${esc(x.label)}</span>`, x.last_message ? tgl(x.last_message) : '—']), { links: q.wa_presence.map(x => `#/member/${x.id}`) })}</div>
    ${KULA ? /*own<*/`    <div class="mt-3">${callout(`<strong>Kolom "Group" di database registrasi belum bisa dipakai</strong> sebagai penanda masuk grup WhatsApp: ${Object.entries(q.group_column).map(([k, v]) => `${esc(k)} = ${v}`).join(', ')} member, padahal ratusan member bernilai FALSE terbukti aktif di grup. Artinya kolom ini perlu dikonfirmasi tim.`, 'warn', 'alert')}</div>`/*>own*/ : ''}

  </section>
  ${q.segment_conflicts?.length ? `<section class="section">${sectionHead('Segment Mismatch: Database vs WhatsApp', 'Segmen yang dipilih saat registrasi dibandingkan dengan kode segmen (MK/HR/BO) di nama kontak WhatsApp. Aplikasi memakai segmen database; tim perlu memastikan mana yang benar.')}${table([{ t: 'Name' }, { t: 'Segment in database' }, { t: 'Code in WA contact' }, { t: 'Contact name' }], q.segment_conflicts.map(x => [`<b>${esc(x.name)}</b>`, segChip(x.db_segment), segChip(x.wa_segment), `<span class="small">${esc(x.contact)}</span>`]), { links: q.segment_conflicts.map(x => `#/member/${x.id}`) })}</section>` : ''}
  <section class="section">${sectionHead('Churn Data Conflicts', KULA ? /*own<*/'Catatan tim di Google Form dibandingkan dengan kolom Exit di Master CRM Google Sheet.'/*>own*/ : 'Catatan tim di data member dibandingkan dengan tanggal keluar.')}
    ${table([{ t: 'Name' }, { t: 'Segment' }, { t: 'Team note' }, { t: KULA ? /*own<*/'Exit in Master CRM'/*>own*/ : 'Left on' }, { t: 'Status' }], q.exits.map(x => [`<b>${esc(x.name)}</b>`, segChip(x.segment), esc(x.note), x.churn ? tgl(x.churn) : '—', x.churn ? '<span class="chip good">Consistent</span>' : `<span class="chip bad">${KULA ? /*own<*/'No Exit Date'/*>own*/ : 'No leave date'}</span>`]), { links: q.exits.map(x => `#/member/${x.id}`) })}
  </section>
  ${KULA ? /*own<*/`  <section class="section">${sectionHead('Name Matching to Members', 'Pencocokan nama dari sumber data mentah (Google Sheets &amp; WhatsApp) ke database member dengan aturan ketat; tautan yang lemah ditandai untuk dikonfirmasi.')}
    <div class="grid g4 mb-4">
      ${kpi({ label: 'Exact full name', value: mcount('exact'), ico: 'check', color: 'var(--good)' })}${kpi({ label: 'All name words match', value: mcount('token') + mcount('company') + mcount('nickname'), ico: 'check' })}
      ${kpi({ label: 'First name only', value: mcount('firstname'), ico: 'alert', color: 'var(--warn)', desc: 'Tertaut, perlu konfirmasi tim' })}${kpi({ label: 'Ambiguous / not found', value: mcount('ambiguous') + mcount('none'), ico: 'alert', color: 'var(--bad)', desc: 'Tidak ditautkan' })}
    </div>
    ${table([{ t: 'Name in source' }, { t: 'Context' }, { t: 'Source' }, { t: 'Match method' }, { t: 'Member' }], q.links.map(x => [esc(x.name), esc({ tier: 'Tier', churn: 'Churn', contributor: 'Kontributor', top10_aug: 'Top 10 Agu' }[x.kind] || x.kind), `<span class="small">${esc(x.source)}</span>`, `<span class="chip ${METHOD_CHIP[x.method] || ''}">${esc(x.method_label)}</span>`, x.linked.map(l => `<a class="link" href="#/member/${l.id}">${esc(l.name)}</a>`).join(', ') || '—']))}
  </section>`/*>own*/ : ''}
  <section class="section">${sectionHead('Audit Trail', 'Riwayat sinkronisasi, import, dan perubahan yang dilakukan di aplikasi.')}
    ${table([{ t: 'Time' }, { t: 'By' }, { t: 'Action' }, { t: 'Detail' }], q.audit.slice(0, 30).map(a => [esc(a.created_at.replace('T', ' ')), esc(a.actor), esc(a.action), `<span class="small muted">${esc(a.details_json)}</span>`]))}
  </section>`;
  if (can('import')) bindImports(view);
  if (can('import') && !KULA) bindSheets(view);
}

// =====================================================================
// METODOLOGI & CATATAN
// =====================================================================
const tierRange = t => { const i = TIERS.indexOf(t); return i ? `${TIER_MIN[t]}–${TIER_MIN[TIERS[i - 1]] - 1}` : `${TIER_MIN[t]}+`; };
const TIER_SYSTEM = () => `<section class="section">${sectionHead('2. Points &amp; Tier System', `Skor = (${ORG.points.event} × event yang dihadiri) + (${ORG.points.role} × peran kontributor) + (${ORG.points.message} × pesan WA). Dihitung kumulatif sejak awal, bukan per bulan.`)}
    <div class="grid g3">
      <div class="card"><span class="kpi-ico">${icon('chat')}</span><h3 class="mt-3">${ORG.points.message} point per message</h3><p class="kpi-desc">Setiap pesan member di grup WhatsApp ${ORG.short} yang terbaca dari export chat bulanan.</p></div>
      <div class="card"><span class="kpi-ico">${icon('calendar')}</span><h3 class="mt-3">${ORG.points.event} points per activity</h3><p class="kpi-desc">Hanya untuk event yang benar-benar dihadiri (kolom Attend), bukan sekadar mendaftar.</p></div>
      <div class="card"><span class="kpi-ico">${icon('mic')}</span><h3 class="mt-3">${ORG.points.role} points per contributor role</h3><p class="kpi-desc">MC, speaker, moderator, host, panelis, dan peran lain yang dicatat di aplikasi (halaman event atau profil member). Setara hadir 1 event; jika juga hadir, keduanya dihitung.</p></div>
    </div>
    <div class="mt-4">${table([{ t: 'Tier' }, { t: 'Point range' }, { t: 'Meaning' }], [
      [tierChip('Champion'), tierRange('Champion'), 'Penggerak komunitas, sangat aktif di event dan diskusi.'],
      [tierChip('Contributor'), tierRange('Contributor'), 'Rutin berkontribusi dan mulai mengambil peran.'],
      [tierChip('Engaged'), tierRange('Engaged'), 'Aktif secara konsisten di event atau WhatsApp.'],
      [tierChip('Observer'), tierRange('Observer'), 'Sesekali terlibat; paling mudah didorong naik tier.'],
      [tierChip('Passive'), tierRange('Passive'), 'Belum atau jarang terlibat.']])}</div>
  </section>`;
async function pageMethod(view) {
  setCrumbs([['Methodology', '#/method']]);
  if (!can('methodology')) {   // Communiverse's recipe (CHS weights, definitions, notes): Super Admin & Admin only
    view.innerHTML = `${pageHead('Reference', 'Methodology', 'Bagian untuk seluruh tim: sistem poin dan tier member.')}${TIER_SYSTEM().replace('class="section"', 'class="section mt-0"')}`;
    return;
  }
  const [o, ms] = await Promise.all([api('/api/overview'), members()]);
  const r = o.report, K = known(ms);
  const dims = r.dimensions;
  const terms = dims.map(d => +(d.value * d.weight).toFixed(2));
  const dimPops = dims.map(d => dimPop(d, K));
  const dimGroupKeys = dimPops.map(p => (p.match(/g\d+/) || [])[0]);
  view.innerHTML = `
  ${pageHead('Reference', 'Methodology', 'Penjelasan cara setiap angka dihitung dan definisi yang dipakai.')}
  <section class="section mt-0">${sectionHead('1. Community Health Score', 'Skor kesehatan komunitas 0–100. Setiap dimensi dinilai dalam persen, lalu dikalikan bobotnya. Jumlah keempat hasil perkalian itulah skornya.')}
    <div class="grid g4">${dims.map((d, i) => `<div class="card dim-card"><div class="dim-key">${d.key} · ${esc(DIM_TEXT[d.key]?.[0] || d.name)}</div><p class="mt-2">${esc(DIM_TEXT[d.key]?.[1] || '')}</p>
      <div class="formula has-pop mt-3" ${dimPops[i]}>${d.value}% × weight ${d.weight.toFixed(2)}<br>= <b>${terms[i].toFixed(2)} pts</b></div><div class="kpi-desc mt-2">${esc(d.detail.join(' '))}</div></div>`).join('')}</div>
    <div class="card mt-4"><div class="card-head"><div><div class="card-title">How ${r.chs.value} is computed</div><div class="card-sub">Sumbangan setiap dimensi terhadap skor akhir</div></div><div class="hero-score fs-40">${r.chs.value}</div></div><div id="c-chs" style="height:110px"></div>
      <div class="legend">${dims.map(d => `<span><i style="background:${dimColor(d)}"></i>${d.key} ${esc(DIM_TEXT[d.key]?.[0] || '')}: ${(d.value * d.weight).toFixed(2)}</span>`).join('')}</div></div>
  </section>
  ${TIER_SYSTEM()}
  <section class="section">${sectionHead('3. Definitions Used in the Report', '')}<div class="card prose">${r.methodology_html}</div></section>
`;
  const t = T();
  mountChart($('#c-chs'), baseOpt({ grid: { left: 0, right: 0, top: 10, bottom: 10 }, xAxis: { type: 'value', show: false, max: 100 }, yAxis: { type: 'category', show: false, data: [''] },
    tooltip: richTooltip(p => { const d = dims[p.seriesIndex]; const k = dimGroupKeys[p.seriesIndex]; const g = k && GROUPS[k]; return ttHead(`${d.key} ${DIM_TEXT[d.key]?.[0] || ''}`, `${p.value} pts`, `${d.value}% × weight ${d.weight}`) + (g ? ttMembers(g.list, k, { total: g.total }) : '') + '</div>'; }),
    series: dims.map((d, i) => ({ type: 'bar', stack: 'x', barWidth: 44, itemStyle: { color: ({ D1: t.brand, D2: '#0d6e58', D3: '#1c587a', D4: '#b35c00' }[d.key] || d.color), borderColor: t.surface, borderWidth: 2, borderRadius: 6 }, label: { show: true, formatter: `${d.key}\n${terms[i].toFixed(1)}`, color: '#fff', fontWeight: 700, fontSize: 11, lineHeight: 14 }, data: [terms[i]] })).concat([{ type: 'bar', stack: 'x', data: [100 - terms.reduce((a, b) => a + b, 0)], itemStyle: { color: t.surface3, borderRadius: 6 }, silent: true, tooltip: { show: false } }]) }));
}

// =====================================================================
// DYNAMIC EXPLANATIONS for the (i) buttons — rebuilt from the data on every render
// =====================================================================
const b = v => `<strong>${v}</strong>`;
function overviewInfo(r, K, ma, regNow, churnNow, tiersTotal, engagedPlus, ms, evs) {
  const c = r.chs, dims = r.dimensions, delta = c.prev != null ? +(c.value - c.prev).toFixed(1) : null;
  const terms = dims.map(d => ({ ...d, t: d.value * d.weight }));
  const top = [...terms].sort((a, z) => z.t - a.t)[0], low = [...terms].sort((a, z) => a.value - z.value)[0];
  const er = r.er, tot = r.segment_total;
  const tierNow = t => segSum(t);
  const shifts = r.tiers.map(t => ({ name: t.name, d: tierNow(t) - t.prev, now: tierNow(t), prev: t.prev }));
  const biggest = [...shifts].filter(x => x.name !== 'Passive').sort((a, z) => z.d - a.d)[0];
  const passive = r.tiers.find(t => t.name === 'Passive');
  const passiveShift = shifts.find(x => x.name === 'Passive');
  const months = [...new Set(ms.map(m => m.join_month).filter(x => /^\d{4}-\d{2}$/.test(x)))].sort();
  const perMonth = months.map(mo => [mo, ms.filter(m => m.join_month === mo).length]);
  const peak = [...perMonth].sort((a, z) => z[1] - a[1])[0];
  const lastM = perMonth[perMonth.length - 1], prevM = perMonth[perMonth.length - 2];
  const curEv = evs.filter(e => e.date.startsWith(r.period));
  const reg = curEv.reduce((s, e) => s + e.reg, 0), att = curEv.reduce((s, e) => s + e.att, 0);
  const chsDiff = delta == null ? 'tanpa pembanding setara dari bulan sebelumnya'
    : delta === 0 ? `tetap di ${b(c.value)} dibanding ${esc(r.prev_label)}`
      : `${delta > 0 ? 'naik' : 'turun'} ${b(Math.abs(delta))} poin dari ${c.prev} di ${esc(r.prev_label)}`;
  const activeDiff = tot.now - tot.prev;
  const activeWord = activeDiff > 0 ? `bertambah ${b(activeDiff)}` : activeDiff < 0 ? `berkurang ${b(Math.abs(activeDiff))}` : 'tetap';
  const IX = {
    chs: `Skor gabungan 0–100 dari empat dimensi berbobot. Bulan ini ${b(c.value)} (${c.status}), ${chsDiff}.<br><br>Penyumbang terbesar: ${b(`${top.key} ${DIM_TEXT[top.key][0]}`)} (${top.t.toFixed(1)} poin). Dimensi paling rendah: ${b(`${low.key} ${DIM_TEXT[low.key][0]}`)} di ${low.value}% — menaikkannya 10 poin persen akan menambah skor ${(low.weight * 10).toFixed(1)} poin.`,
    er: `Persentase member aktif yang ${b('pernah')} aktif di WhatsApp atau event sejak ${sinceLabel()}. Saat ini ${b(`${er.num} dari ${er.den}`)} (${er.value}%).<br><br>Sisanya ${b(er.den - er.num)} member (${(100 - er.value).toFixed(1)}%) belum pernah aktif sama sekali — mereka ada di halaman ${b('Action Center')}.`,
    active: `Base member aktif = member yang sudah onboard dikurangi yang churn. Bulan ini ${b(tot.now)}, ${activeWord} dari ${tot.prev}.<br><br>Database registrasi mencatat ${b(K.active.length)} member eligible yang belum churn. Selisih ${K.active.length - tot.now} orang adalah pendaftar eligible yang belum tercatat onboard di grup.`,
    ret: `Persentase member yang masih bertahan dari semua yang pernah onboard. Total churn kumulatif ${b(K.churn.length)} orang; bulan ini ${b(ma['Churn']?.value ?? 0)}.<br><br>${churnNow.length ? `Yang keluar bulan ini: ${churnNow.map(m => esc(m.name)).join(', ')}.` : 'Tidak ada yang keluar bulan ini.'}`,
    month: {
      'Member baru': `Member yang onboard bulan ini: ${b(ma['Member baru']?.value)} (${esc((ma['Member baru']?.detail || [])[0] || '')}). ${esc((ma['Member baru']?.detail || [])[1] || '')}.<br><br>Di database tercatat ${b(regNow.length)} registrasi eligible bulan ini${lastM && prevM ? `, dibanding ${prevM[1]} di ${monthLabel(prevM[0])}` : ''}.`,
      'Churn': `Member yang keluar dari grup bulan ini: ${b(ma['Churn']?.value)}. ${esc((ma['Churn']?.detail || []).join(' · '))}.<br><br>Churn kumulatif ${b(K.churn.length)} orang, retensi ${b(`${dims.find(d => d.key === 'D3')?.value}%`)}.`,
      'Member kirim pesan': `Jumlah member berbeda yang mengirim minimal satu pesan di grup bulan ini: ${b(ma['Member kirim pesan']?.value)}. ${esc((ma['Member kirim pesan']?.detail || []).join(' · '))}.<br><br>Ini ${pct(ma['Member kirim pesan']?.value || 0, tot.now)} dari member aktif.`,
      'Member hadir event': `Member berbeda yang hadir di event bulan ini: ${b(ma['Member hadir event']?.value)}. ${esc((ma['Member hadir event']?.detail || []).join(' · '))}.<br><br>${curEv.length} event bulan ini, ${reg} pendaftar, ${att} hadir (${pct(att, reg, 0)}).`,
    },
    dim: Object.fromEntries(terms.map(d => [d.key, `${esc(DIM_TEXT[d.key][1])}<br><br>Nilai ${b(`${d.value}%`)} × bobot ${d.weight} = ${b(`${d.t.toFixed(2)} poin`)} dari total skor ${c.value}. ${esc(d.detail.join(' '))}.<br><br>Setiap kenaikan 1 poin persen di dimensi ini menambah skor ${d.weight.toFixed(2)} poin.`])),
    tiers: `Tier dihitung dari poin: ${ORG.points.message} poin per pesan WA, ${ORG.points.event} poin per event yang dihadiri, ${CONTRIB_PTS} poin per peran kontributor. Dari ${b(tiersTotal)} member aktif, ${b(`${engagedPlus} (${pct(engagedPlus, tiersTotal)})`)} sudah Engaged ke atas${passive ? `, sementara ${b(`${tierNow(passive)} (${pct(tierNow(passive), tiersTotal)})`)} masih Passive` : ''}.<br><br>Klik grafik untuk melihat daftar membernya.`,
    shift: `Perubahan jumlah member per tier dibanding ${esc(r.prev_label)}. ${biggest ? `Perubahan terbesar di tier ${b(biggest.name)} (${biggest.d >= 0 ? '+' : ''}${biggest.d}, dari ${biggest.prev} ke ${biggest.now}).` : ''}${passiveShift ? ` Passive ${passiveShift.d > 0 ? `bertambah ${b(passiveShift.d)}` : passiveShift.d < 0 ? `berkurang ${b(Math.abs(passiveShift.d))}` : 'tetap'} (${passiveShift.prev} ke ${passiveShift.now}).` : ''}`,
    growth: admin() && peak && lastM
      ? `Pendaftar yang lolos seleksi per bulan, dari database registrasi. Bulan tertinggi: ${b(monthLabel(peak[0]))} dengan ${b(peak[1])} registrasi. Bulan terakhir (${monthLabel(lastM[0])}): ${b(lastM[1])}${prevM ? `, ${lastM[1] > prevM[1] ? 'naik' : lastM[1] < prevM[1] ? 'turun' : 'sama'} dibanding ${prevM[1]} di bulan sebelumnya` : ''}.`
      : `Member yang onboard per bulan sesuai laporan bulanan, dipisah per segmen.`,
    target: x => { const p = x.target ? x.actual / x.target * 100 : 0; return `Target periode berjalan: ${b(fmt(x.target))}. Tercapai ${b(fmt(x.actual))} (${Math.round(p)}%).<br><br>${p >= 100 ? `Target sudah terlampaui ${fmt(x.actual - x.target)}.` : `Masih kurang ${b(fmt(x.target - x.actual))} untuk mencapai target.`}`; },
    prio: 'Aksi prioritas tinggi disusun otomatis: Observer yang tinggal 1 event lagi naik ke Engaged, dan Engaged yang hampir menjadi Contributor. Menghubungi mereka paling cepat menaikkan tier dan Health Score.',
    churn: `Total ${b(K.churn.length)} member keluar sejak awal. Setiap nama terhubung ke profilnya; aksi "tanyakan alasan keluar" ada di Action Center untuk dicatat hasilnya.`,
  };
  S.report = r; S.eventsAll = evs;
  return IX;
}
function segInfo(s) {
  const segs = S.report?.segments || [];
  const rank = k => { const sorted = [...segs].sort((a, z) => z[k] - a[k]); return sorted.findIndex(x => x.name === s.name) + 1; };
  const word = n => ['', 'tertinggi', 'kedua', 'terendah'][n] || '';
  return info(`Segmen ${s.name}`, `${b(s.now)} member aktif (${s.share}% dari komunitas), ${s.new >= 0 ? '+' : ''}${s.new} baru dan ${s.churn} churn bulan ini.<br><br>Kehadiran event ${b(`${s.event_pct}%`)} (${word(rank('event_pct'))} dari 3 segmen), interaksi WA ${b(`${s.wa_pct}%`)} (${word(rank('wa_pct'))}), Engaged ke atas ${b(`${s.engaged_n} orang`)}. Belum pernah aktif ${b(`${s.silent_pct}%`)} (${word(rank('silent_pct')) === 'tertinggi' ? 'paling banyak' : word(rank('silent_pct'))}).`);
}
function eventInfo(e) {
  const all = S.eventsAll || [];
  const reg = all.reduce((x, v) => x + v.reg, 0), att = all.reduce((x, v) => x + v.att, 0);
  const sr = e.reg ? e.att / e.reg * 100 : 0, avg = reg ? att / reg * 100 : 0;
  return info(e.name, `${tgl(e.date)}: ${b(e.reg)} pendaftar, ${b(e.att)} hadir, ${b(e.reg - e.att)} tidak hadir.<br><br>Tingkat kehadiran ${b(`${Math.round(sr)}%`)}, ${sr >= avg ? 'di atas' : 'di bawah'} rata-rata semua event (${Math.round(avg)}%).${e.feedback ? `<br><br>Rating keseluruhan ${b(e.feedback.overall)} / 5 dari ${e.feedback.n} responden.` : ''}${admin() && e.qualified != null ? `<br><br>Laporan menghitung hadir dari kolom ${b('Qualified')} (${e.att} orang), sedangkan kolom kehadiran di sheet mencatat ${b(e.strict_attended)} orang. Poin member mengikuti laporan.` : ''}`);
}

// =====================================================================
// SHORTCUTS, COMMAND PALETTE, BACK-TO-TOP
// =====================================================================
const drawerOf = (title, sub, pick, none) => async () => { const ms = await members(); openDrawer({ title, sub, list: ms.filter(pick), none }); };
const nearNext = m => m.tier && NEXT[m.tier] && m.score != null && NEXT[m.tier][1] - m.score <= 20;
const SHORTCUTS = [
  { label: 'All members', icon: 'users', run: drawerOf('All eligible members', 'Seluruh pendaftar yang lolos seleksi.', () => true) },
  { label: 'Close to next tier', icon: 'trend', run: drawerOf('Close to next tier', 'Kurang 20 poin atau kurang dari tier berikutnya — cukup 1 kali hadir event.', nearNext) },
  { label: 'New, not active yet', icon: 'spark', run: drawerOf('New, not active yet', 'Bergabung ≤45 hari sebelum akhir periode dan belum ada catatan aktivitas.', m => !m.churn && !(m.evidence || []).length && m.days != null && m.days <= 45) },
  { label: 'Ready to mentor (no contribution yet)', icon: 'target', run: drawerOf('Ready to mentor', 'Menyatakan siap jadi mentor, belum pernah tercatat sebagai kontributor.', m => !m.churn && m.interests.includes('Being a mentor') && !m.contributor) },
  { label: 'Champion & Contributor', icon: 'star', run: drawerOf('Champion & Contributor', 'Member dengan poin tertinggi.', m => ['Champion', 'Contributor'].includes(m.tier)) },
  { label: 'Ever a contributor', icon: 'mic', run: drawerOf('Activity contributors', 'MC, speaker, atau moderator.', m => m.contributor) },
  { label: 'Churned members', icon: 'out', run: drawerOf('Churned members', 'Keluar dari komunitas.', m => m.churn) },
];
document.addEventListener('click', e => {
  const sc = e.target.closest('[data-shortcut]');
  if (sc) { SHORTCUTS[+sc.dataset.shortcut].run(); return; }
  if (e.target.closest('[data-palette]')) { openPalette(); return; }
  const act = e.target.closest('[data-activate]');
  if (act) { e.preventDefault(); addActivation(act); }
});
async function addActivation(btn) {
  const m = S.byId?.[btn.dataset.activate]; if (!m?.suggest) return;
  const prev = btn.innerHTML;
  btn.disabled = true;
  try {
    await api('/api/actions/new', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ member_id: m.id, title: `${m.suggest.action} — ${m.name}`, reason: m.suggest.reasons.join(' · '), priority: m.suggest.priority, action_type: 'Aktivasi member' }) });
    S.cache.clear(); btn.innerHTML = `${icon('check')} Saved to follow-ups`; toast(`Follow-up for ${m.name} saved to their profile`);
  } catch (ex) { btn.disabled = false; btn.innerHTML = prev; toast(ex.message); }
}

let PAL = null, palBack = null;
function openPalette() {
  palBack = document.activeElement;
  if (!PAL) {
    PAL = Object.assign(document.createElement('div'), { className: 'palette-wrap' });
    PAL.innerHTML = `<div class="palette" role="dialog" aria-modal="true" aria-label="Quick access"><div class="palette-in">${icon('search')}<input id="pal-q" aria-label="Search members, pages, or key lists" placeholder="Search members, pages, or key lists…" autocomplete="off"><kbd>Esc</kbd></div><div class="palette-list" id="pal-list"></div></div>`;
    document.body.appendChild(PAL);
    PAL.addEventListener('click', e => { if (e.target === PAL) closePalette(); });
    $('kbd', PAL).onclick = closePalette;
    $('#pal-q').addEventListener('input', drawPalette);
    $('#pal-q').addEventListener('keydown', e => {
      const items = $$('.pal-item', PAL); let i = items.findIndex(x => x.classList.contains('on'));
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); i = (i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length; items.forEach((x, j) => x.classList.toggle('on', j === i)); items[i]?.scrollIntoView({ block: 'nearest' }); }
      if (e.key === 'Enter' && items[i]) items[i].click();
      if (e.key === 'Escape') closePalette();
    });
  }
  PAL.classList.add('open'); $('#pal-q').value = ''; drawPalette(); setTimeout(() => $('#pal-q').focus(), 30);
  if (admin() && mayOpen('members')) members().then(drawPalette).catch(() => {});
}
function closePalette() {
  PAL?.classList.remove('open');
  const back = palBack; palBack = null;
  if (back?.isConnected) back.focus({ preventScroll: true });
}
function drawPalette() {
  const q = ($('#pal-q').value || '').toLowerCase().trim();
  const canMembers = admin() && S.mode !== 'client' && mayOpen('members');
  const pages = visibleRoutes().filter(r => !q || r.label.toLowerCase().includes(q)).map(r => ({ group: 'Pages', label: r.label, icon: r.icon, run: () => { location.hash = `#/${r.id}`; } }));
  const lists = canMembers ? SHORTCUTS.filter(x => !q || x.label.toLowerCase().includes(q)).map(x => ({ group: 'Key lists', ...x })) : [];
  const people = canMembers && q.length >= 2 && S.members ? S.members.filter(m => `${m.name || ''} ${m.company || ''}`.toLowerCase().includes(q)).sort(byScore).slice(0, 8).map(m => ({ group: 'Member', label: m.name, sub: `${m.segment} · ${m.tier || 'tier not calculated'}${m.score != null ? ` · ${m.score} pts` : ''}`, m, run: () => { location.hash = `#/member/${m.id}`; } })) : [];
  const all = [...people, ...lists, ...pages];
  let grp = '';
  $('#pal-list').innerHTML = all.map((x, i) => { const h = x.group !== grp ? `<div class="pal-group">${(grp = x.group)}</div>` : ''; return `${h}<button type="button" class="pal-item ${i === 0 ? 'on' : ''}" data-i="${i}">${x.m ? avatar(x.m, 'sm') : `<span class="kpi-ico">${icon(x.icon)}</span>`}<span class="grow"><b>${esc(x.label)}</b>${x.sub ? `<span class="kpi-desc">${esc(x.sub)}</span>` : ''}</span>${icon('right')}</button>`; }).join('') || '<div class="kpi-desc p-4">Tidak ada hasil.</div>';
  $$('.pal-item', PAL).forEach(btn => btn.onclick = () => { closePalette(); all[+btn.dataset.i].run(); });
}
addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); PAL?.classList.contains('open') ? closePalette() : openPalette(); } });

const FAB = Object.assign(document.createElement('button'), { type: 'button', className: 'fab-top', title: 'Back to top', innerHTML: icon('up') });
FAB.setAttribute('aria-label', 'Back to top');
FAB.onclick = () => scrollTo({ top: 0, behavior: 'smooth' });
document.body.appendChild(FAB);
addEventListener('scroll', () => FAB.classList.toggle('show', scrollY > 500), { passive: true });

// =====================================================================
// PERLU DIAKTIFKAN — members with no recorded activity, with a next step each
// =====================================================================
function activationCard(m) {
  const pc = m.suggest.priority === 'Tinggi' ? 'var(--bad)' : m.suggest.priority === 'Sedang' ? 'var(--warn)' : 'var(--muted)';
  return `<div class="card acard" style="--p:${pc}">
    <a class="mcard-top" href="#/member/${m.id}">${avatar(m)}<div class="grow-min"><div class="mcard-name">${esc(m.name)}</div><div class="mcard-role">${esc(m.role || '—')}${m.company ? ` · ${esc(m.company)}` : ''}</div></div><span class="chip" style="color:${pc}">${esc(PRIORITY_LABEL[m.suggest.priority] || m.suggest.priority)}</span></a>
    <div class="chips">${segChip(m.segment)}<span class="chip">${m.join ? `Join ${tgl(m.join)}` : 'No join date'}</span>${m.stage && !m.stage.startsWith('Tidak') && m.stage !== 'Kosong' ? `<span class="chip">${esc(m.stage)}</span>` : ''}</div>
    <div><div class="kpi-desc">Suggested step</div><div class="fw-700">${esc(m.suggest.action)}</div></div>
    <div class="kpi-desc">${m.suggest.reasons.map(esc).join(' · ')}</div>
    <div class="row"><a class="btn ghost" href="#/member/${m.id}">View profile</a>${can('followup') && mayOpen('actions') ? `<button type="button" class="btn" data-activate="${m.id}">${icon('plus')} Add to follow-ups</button>` : ''}</div></div>`;
}

// Segment page: who is behind every indicator, per segment
const SEGI = { seg: '', ind: 'noev' };
function segmentIndicators(ms, r) {
  if (!admin()) return '';
  return `<section class="section" id="seg-ind">${sectionHead('Who Is Behind Each Indicator <span id="si-note"></span>', 'Pilih segmen dan indikator untuk melihat orang-orangnya.')}
    <div class="cv-dua">${fld('Segment', `<select class="select" id="si-seg">${['', ...SEGMENTS].map(x => `<option value="${esc(x)}" ${SEGI.seg === x ? 'selected' : ''}>${esc(x) || 'All segments'}</option>`).join('')}</select>`)}${fld('Indicator', '<select class="select" id="si-ind"></select>')}</div><div class="grid g3" id="si-list"></div>
    <div class="text-center mt-4"><button type="button" class="btn ghost" id="si-all">Open all in panel</button></div></section>`;
}
function bindSegmentIndicators(ms, r) {
  if (!admin() || !$('#seg-ind')) return;
  const IND = [
    ['noev', 'Silent (never active)', K => K.noev, s => `Laporan: ${s ? `${s.silent_pct}% silent` : `${r.segment_total.silent_pct}% silent`}. ${noevNote()}`],
    ['ev1', 'Attended an activity', K => K.ev1, s => `Laporan: ${s ? s.event_pct : r.segment_total.event_pct}% pernah hadir event. Daftar ini dihitung dari absensi per event.`],
    ['wa', 'Sent a WA message', K => K.wa, s => `Laporan: ${s ? s.wa_pct : r.segment_total.wa_pct}% pernah kirim pesan. Daftar ini dihitung dari export WhatsApp ${ORG.groups.length} grup.`],
    ['engaged', 'Engaged or higher', K => K.engaged, s => `Laporan: ${s ? s.engaged_n : r.segment_total.engaged_n} orang Engaged ke atas.`],
    ['contrib', 'Contributors', K => K.contrib, () => 'Pernah menjadi MC, speaker, atau moderator.'],
    ['churn', 'Churn', K => K.churn, () => 'Sudah keluar dari komunitas.'],
  ];
  const draw = () => {
    const K = known(ms, SEGI.seg), s = r.segments.find(x => x.name === SEGI.seg);
    if (!SEGI.dipilih) SEGI.ind = (IND.find(([, , f]) => f(K).length) || IND[0])[0];
    $('#si-ind').innerHTML = IND.map(([k, l, f]) => `<option value="${k}" ${SEGI.ind === k ? 'selected' : ''}>${l} (${f(K).length})</option>`).join('');
    const [, label, f, note] = IND.find(x => x[0] === SEGI.ind), list = [...f(K)].sort(SEGI.ind === 'noev' ? (a, z) => ({ Tinggi: 0, Sedang: 1, Rendah: 2 }[a.suggest.priority] - { Tinggi: 0, Sedang: 1, Rendah: 2 }[z.suggest.priority]) : byScore);
    $('#si-note').innerHTML = info(label, esc(note(s)));
    $('#si-list').innerHTML = list.slice(0, 24).map(SEGI.ind === 'noev' ? activationCard : memberCard).join('') || empty('Member tidak ditemukan', 'Belum ada member yang teridentifikasi untuk indikator ini.');
    $('#si-all').style.display = list.length > 24 ? '' : 'none';
    $('#si-all').textContent = `Open all ${list.length} in panel`;
    $('#si-all').onclick = () => openDrawer({ title: `${label}${SEGI.seg ? ` · ${SEGI.seg}` : ''}`, sub: note(s), list });
  };
  $('#si-seg').onchange = e => { SEGI.seg = e.target.value; draw(); };
  $('#si-ind').onchange = e => { SEGI.ind = e.target.value; SEGI.dipilih = true; draw(); };
  draw();
}

// =====================================================================
// PERCAKAPAN WHATSAPP
// =====================================================================
const GROUP_LABEL = ORG.group_label;
// =====================================================================
// TOPICS: what the community talks about + recommendations + Ask Communiverse AI (owner feedback 29 Nov 2026)
// Only aggregated keyword counts are shown; who said what is not part of this page.
// =====================================================================
const CONV = { range: 'recent', chat: [] };
async function pageConversations(view, arg) {
  const c = await api('/api/conversations');
  const ai = await api('/api/assistant').catch(() => ({}));
  const t = T();
  const gColor = KULA ? { General: t.brand, HR: t.seg.HR, Marketers: t.tier[2], Entrepreneur: t.seg['Business Owner'] }
    : Object.fromEntries(ORG.groups.map((g, i) => [g, [t.brand, ...t.tier][i % 6]]));
  const share = (list, w) => { const tot = list.reduce((a, x) => a + x.count, 0) || 1; return (list.find(x => x.word === w)?.count || 0) / tot; };
  let askAI = () => {};  // set by the Ask AI section; the "Ask AI about this" buttons use it
  const mdLite = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/^#{1,4} (.+)$/gm, '<b>$1</b>').replace(/^[-*] (.+)$/gm, '• $1').replace(/\n/g, '<br>');
  const summary = box => {
    const draw = () => {
      const src = CONV.range === 'recent' ? c.topics_recent : c.topics_all;
      $('#tp-grid', box).innerHTML = c.groups.map(g => {
        const items = src[g] || [], mx = Math.max(1, ...items.map(x => x.count)), up = new Set(c.rising[g] || []);
        return `<div class="card"><div class="card-head"><div><div class="card-title">${esc(GROUP_LABEL[g] || g)} group</div><div class="card-sub">${CONV.range === 'recent' ? `Sejak ${tgl(c.recent_from)}` : 'Sejak grup dibuat'} · ${items.reduce((a, x) => a + x.count, 0)} penyebutan</div></div></div>
          <div class="chips gap-2">${items.length ? items.map(x => `<span class="chip topic ${up.has(x.word) && CONV.range === 'recent' ? 'good' : ''}" style="font-size:${12 + Math.round(x.count / mx * 6)}px">${up.has(x.word) && CONV.range === 'recent' ? '▲ ' : ''}${esc(x.word)} <b>${x.count}</b></span>`).join('') : '<span class="kpi-desc">Belum cukup percakapan.</span>'}</div></div>`;
      }).join('');
    };
    box.innerHTML = `${sectionHead(`Topic Summary ${info('Cara topik dihitung', 'Kata dan hashtag di pesan member (bukan akun tim) dihitung sekali per pesan, setelah membuang kata umum, sapaan, dan bagian nama orang. Ini <strong>kata yang paling sering muncul</strong>, bukan ringkasan AI. Tanda ▲ = kata yang porsinya dalam 90 hari terakhir minimal 1,5× porsinya sepanjang waktu. Untuk ringkasan & konteks yang lebih kaya, gunakan Ask AI.')}`, `Kata kunci yang paling sering muncul di setiap grup WhatsApp ${ORG.short}. Isi pesan per orang tidak ditampilkan.`,
      `<select class="select" id="tp-range" aria-label="Time range"><option value="recent" ${CONV.range === 'recent' ? 'selected' : ''}>Last 90 days</option><option value="all" ${CONV.range === 'all' ? 'selected' : ''}>All time</option></select>`)}
      <div class="grid g2" id="tp-grid"></div>`;
    $('#tp-range', box).onchange = e => { CONV.range = e.target.value; draw(); };
    draw();
  };
  const recommendations = box => {
    const recs = c.groups.flatMap(g => {
      const rec = c.topics_recent[g] || [], all = c.topics_all[g] || [], up = new Set(c.rising[g] || []);
      return rec.slice(0, 8).filter(x => x.count >= 3).map(x => ({ g, word: x.word, count: x.count, rising: up.has(x.word), lift: share(all, x.word) ? share(rec, x.word) / share(all, x.word) : null }))
        .sort((a, b) => (b.rising - a.rising) || b.count - a.count).slice(0, 3);
    });
    box.innerHTML = `${sectionHead('Topic Recommendations', 'Usulan tema activity atau diskusi berikutnya per grup, disusun dari kata kunci yang sedang ramai atau naik dalam 90 hari terakhir. Ini titik awal dari data, bukan keputusan; cek konteks dan tren terbarunya di Ask AI.')}
      <div class="grid g2">${c.groups.map(g => { const l = recs.filter(r => r.g === g); const gl = GROUP_LABEL[g] || g; return `<div class="card"><div class="card-title mb-2">${esc(gl)} group</div>${l.length ? l.map(r => `<div class="mrow cursor-default align-start"><span class="kpi-ico${r.rising ? ' ico-good' : ''}">${icon(r.rising ? 'trend' : 'chat')}</span><div class="grow">
        <div class="fw-700">"${esc(r.word)}"</div><div class="kpi-desc">${r.count} penyebutan sejak ${tgl(c.recent_from)}${r.rising ? ` · <b>rising</b>${r.lift ? ` (${r.lift.toFixed(1)}× porsi biasanya)` : ''}` : ''}. Kata kunci yang sering muncul di grup ${esc(gl)}.</div>
        <button class="btn sm ghost mt-2" type="button" data-ask="${esc(`Rangkum apa yang kemungkinan dibahas komunitas soal "${r.word}" di grup ${gl}, cek tren terbarunya di internet, lalu usulkan 3 ide activity ${ORG.short} tentang tema ini.`)}"${c.assistant || ai.prepared?.items?.length ? '' : ' disabled'}>Ask AI about this</button></div></div>`).join('') : '<div class="kpi-desc">Belum cukup percakapan 90 hari terakhir untuk usulan.</div>'}</div>`; }).join('')}</div>`;
    $$('[data-ask]', box).forEach(b => b.onclick = () => { $('#tp-ask').scrollIntoView({ behavior: 'smooth' }); askAI(b.dataset.ask); });
  };
  const prepared = box => {
    const P = ai.prepared;
    box.innerHTML = `${sectionHead('Ask Communiverse AI', 'Contoh pertanyaan yang disiapkan dari data agregat komunitas.')}
      <div class="kpi-desc mb-3">Jawaban dibuat ${tgl(P.made_at)} oleh model ${esc(P.model)} lewat OpenRouter, tanpa pencarian internet. Periksa sebelum dipakai.</div>
      <div class="card chat-card"><div class="chat-log" id="ai-log" role="log" aria-live="polite"><div class="kpi-desc p-3">Pilih salah satu pertanyaan di bawah.</div></div>
        <div class="chat-suggest">${P.items.map((x, i) => `<button class="btn sm ghost" type="button" data-p="${i}">${esc(x.q)}</button>`).join('')}</div></div>`;
    const show = i => { const x = P.items[i]; $('#ai-log', box).innerHTML = `<div class="msg user">${esc(x.q)}</div><div class="msg assistant">${mdLite(x.a)}</div>`; $('#ai-log', box).scrollTop = 0; };
    $$('[data-p]', box).forEach(b => b.onclick = () => show(+b.dataset.p));
    show(0);
    askAI = () => { show(0); toast('Showing prepared answers — live AI is not connected'); };
  };
  const ask = box => {
    // preview provider (no web search) or Claude; without a live assistant, answers prepared beforehand are shown
    if (ai.preview === undefined && !c.assistant && ai.prepared?.items?.length) { prepared(box); return; }
    const offlineMsg = can('users')
      ? `<strong>Akun Claude communiverse.id belum tersambung.</strong> Sambungkan di <a class="link" href="#/users">Users › Integrations</a> lalu muat ulang halaman ini.`
      : '<strong>Asisten AI belum tersambung.</strong> Hubungi admin Communiverse untuk mengaktifkannya.';
    box.innerHTML = `${sectionHead('Ask Communiverse AI', 'Tanya apa saja seputar tren &amp; topik komunitas berdasarkan data agregat (tanpa mengirim data pribadi member).')}
      ${ai.preview ? `<div class="kpi-desc mb-3">${esc(ai.label)}.</div>` : ''}
      ${c.assistant ? '' : callout(offlineMsg, 'warn', 'alert')}
      <div class="card chat-card"><div class="chat-log" id="ai-log" role="log" aria-live="polite"></div>
        <div class="chat-suggest">${(ai.preview ? ['Rangkum topik utama tiap grup 90 hari terakhir', 'Topik mana yang paling potensial dikembangkan jadi activity?', 'Usulkan 5 tema activity bulan depan dari data ini'] : ['Rangkum topik utama tiap grup 90 hari terakhir', `Topik apa yang sedang tren di industri HR Indonesia dan belum banyak dibahas di ${ORG.short}?`, 'Usulkan 5 tema activity bulan depan berdasarkan data dan tren terbaru']).map(q => `<button class="btn sm ghost" type="button" data-q="${esc(q)}" ${c.assistant ? '' : 'disabled'}>${esc(q)}</button>`).join('')}</div>
        <form class="chat-input" id="ai-form"><textarea class="input" id="ai-q" aria-label="Ask a question" rows="2" placeholder="Tulis pertanyaan… (Enter untuk kirim, Shift+Enter baris baru)" ${c.assistant ? '' : 'disabled'}></textarea><button class="btn" id="ai-send" type="submit" ${c.assistant ? '' : 'disabled'}>Send</button></form></div>`;
    const log = $('#ai-log', box), form = $('#ai-form', box), sendBtn = $('#ai-send', box), input = $('#ai-q', box);
    const safeSources = list => (list || []).filter(s => /^https?:\/\//i.test(s?.url || '')).slice(0, 6);
    const draw = () => {
      log.innerHTML = CONV.chat.length ? CONV.chat.map(m => {
        const srcs = safeSources(m.sources);
        return `<div class="msg ${m.role}">${m.role === 'assistant' ? mdLite(m.text) : esc(m.text)}${srcs.length ? `<div class="msg-src">Sources: ${srcs.map(s => `<a class="link" href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc((s.title || s.url).slice(0, 60))}</a>`).join(' · ')}</div>` : ''}</div>`;
      }).join('')
        : '<div class="kpi-desc p-3">Belum ada percakapan. Pilih salah satu contoh pertanyaan di bawah atau tulis sendiri.</div>';
      log.scrollTop = log.scrollHeight;
    };
    let sending = false;
    const send = async q => {
      if (sending || !q.trim() || !c.assistant) { if (!c.assistant) toast('AI assistant is not connected'); return; }
      sending = true; sendBtn.disabled = true; input.disabled = true;
      const pending = { role: 'assistant', text: 'Sedang menganalisis data…', pending: true };
      CONV.chat.push({ role: 'user', text: q.trim() }, pending);
      draw(); input.value = '';
      try {
        const r = await api('/api/assistant', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages: CONV.chat.filter(m => !m.pending).map(m => ({ role: m.role, text: m.text })) }) });
        const idx = CONV.chat.indexOf(pending);
        if (idx >= 0) CONV.chat[idx] = { role: 'assistant', text: r.text + (r.truncated ? '\n\n(Jawaban terpotong karena terlalu panjang.)' : ''), sources: r.sources };
      } catch (ex) {
        const idx = CONV.chat.indexOf(pending);
        if (idx >= 0) CONV.chat[idx] = { role: 'assistant', text: `Gagal: ${ex.message}` };
      } finally {
        sending = false;
        if (sendBtn.isConnected) { sendBtn.disabled = false; input.disabled = false; }
      }
      if (log.isConnected) draw();
    };
    form.onsubmit = e => { e.preventDefault(); send(input.value); };
    input.onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(e.target.value); } };
    $$('[data-q]', box).forEach(b => b.onclick = () => send(b.dataset.q));
    draw();
    askAI = send;
  };
  const activity = box => {
    const months = c.months, total = Object.values(c.volume).reduce((a, v) => a + v.reduce((x, y) => x + y, 0), 0), team = c.team_volume.reduce((a, b) => a + b, 0);
    box.innerHTML = `${sectionHead('Chat Activity', KULA ? /*own<*/`Volume aktivitas di 4 grup WhatsApp ${ORG.short} dari export WhatsApp terbaru (posisi per ${tgl(c.cutoff)}). Pesan akun tim Communiverse/Mekari dipisahkan.`/*>own*/ : `Volume aktivitas di ${ORG.groups.length} grup WhatsApp ${ORG.short} (posisi per ${tgl(c.cutoff)}). Pesan akun tim dipisahkan.`)}
      <div class="grid g4">${kpi({ label: 'Member messages', value: fmt(total), ico: 'chat', desc: `${fmt(team)} pesan lain dari akun tim (tidak dihitung ke poin)` })}
        ${kpi({ label: 'Active last 90 days', value: fmt(c.recent_active), ico: 'spark', color: 'var(--good)', desc: `Member yang mengirim pesan sejak ${tgl(c.recent_from)}` })}
        ${kpi({ label: 'Joined groups', value: fmt(c.joins.reduce((a, b) => a + b, 0)), ico: 'users', desc: 'Pemberitahuan masuk/ditambahkan' })}
        ${kpi({ label: 'Left groups', value: fmt(c.lefts.reduce((a, b) => a + b, 0)), ico: 'out', color: 'var(--bad)', desc: 'Pemberitahuan keluar/dikeluarkan' })}</div>
      <section class="section">${sectionHead('Messages per Month', 'Jumlah pesan member di setiap grup.')}<div class="card"><div id="c-vol" class="chart tall"></div><div class="legend">${c.groups.map(g => `<span><i style="background:${gColor[g]}"></i>${GROUP_LABEL[g]}</span>`).join('')}</div></div></section>
      <section class="section">${sectionHead('Joined vs Left', 'Pemberitahuan sistem WhatsApp per bulan.')}<div class="card"><div id="c-join" class="chart short"></div><div class="legend"><span><i style="background:${t.good}"></i>Joined</span><span><i style="background:${t.bad}"></i>Left</span></div></div></section>`;
    mountChart($('#c-vol'), baseOpt({ tooltip: richTooltip(ps => { const i = (Array.isArray(ps) ? ps[0] : ps).dataIndex; return `<div class="tt"><div class="tt-head"><span class="tt-title">${monthLabel(months[i])}</span><span class="tt-val">${fmt(c.groups.reduce((a, g) => a + c.volume[g][i], 0))}</span></div>${c.groups.map(g => `<div class="tt-row"><span><i class="tt-key" style="background:${gColor[g]}"></i>${GROUP_LABEL[g]}</span><b>${fmt(c.volume[g][i])}</b></div>`).join('')}</div>`; }, 'axis'),
      xAxis: axisCat(months.map(monthLabel)), yAxis: axisVal(), series: c.groups.map(g => ({ name: GROUP_LABEL[g], type: 'bar', stack: 'v', barMaxWidth: 36, itemStyle: { color: gColor[g], borderColor: t.surface, borderWidth: 1 }, data: c.volume[g] })) }));
    mountChart($('#c-join'), baseOpt({ tooltip: richTooltip(ps => { const i = (Array.isArray(ps) ? ps[0] : ps).dataIndex; return `<div class="tt"><div class="tt-title">${monthLabel(months[i])}</div><div class="tt-row"><span>Joined</span><b>${c.joins[i]}</b></div><div class="tt-row"><span>Left</span><b>${c.lefts[i]}</b></div></div>`; }, 'axis'),
      xAxis: axisCat(months.map(monthLabel)), yAxis: axisVal(), series: [{ name: 'Joined', type: 'bar', barMaxWidth: 16, itemStyle: { color: t.good, borderRadius: [3, 3, 0, 0] }, data: c.joins }, { name: 'Left', type: 'bar', barMaxWidth: 16, itemStyle: { color: t.bad, borderRadius: [3, 3, 0, 0] }, data: c.lefts }] }));
  };
  // one page, sections in reading order (owner feedback 9 Dec 2026: tabs made it harder to follow)
  const sections = [['tp-summary', summary], ['tp-recs', recommendations], ['tp-ask', ask], ['tp-activity', activity]];
  view.innerHTML = `${pageHead('WhatsApp groups', 'Topics', 'Ringkasan topik grup WhatsApp, rekomendasi tema, Ask AI, dan volume aktivitas chat.')}
    ${sections.map(([id]) => `<section class="section scroll-sec" id="${id}"></section>`).join('')}`;
  sections.forEach(([id, fn]) => fn($(`#${id}`)));
  setCrumbs([['Topics', '#/conversations']]);
  // old links such as #/conversations/ask jump to that section
  const old = { recommendations: 'tp-recs', ask: 'tp-ask', activity: 'tp-activity' }[arg];
  if (old) setTimeout(() => $(`#${old}`)?.scrollIntoView(), 80);
}

// =====================================================================
// LOGIN & PENGGUNA
// =====================================================================
function showAuth(me = {}) {
  tourClose(false);
  if (me.google) S.googleUrl = me.google;
  // aplikasi terpasang: Google menolak login di dalam WebView, jadi hanya username + password
  const google = window.__TAURI__ ? '' : me.google || S.googleUrl || '';
  document.body.classList.add('auth-mode');
  const setup = me.setup_required;
  const box = document.createElement('main');
  box.className = 'auth-wrap';
  box.innerHTML = `<form class="auth-card split" id="auth-form" autocomplete="on">
    <div class="auth-brand"><img class="auth-word" src="/static/brand/wordmark.png" alt="Communiverse ID"><img class="auth-mark" src="/static/brand/mark.png" alt=""><div><h2>${esc(ORG.name)}</h2><p>Lihat siapa yang aktif di komunitasmu, dan siapa yang perlu disapa.</p></div></div>
    <div class="auth-form">
    ${setup ? (me.setup_allowed ? `<h1>Buat akun admin pertama</h1><p class="lead">Belum ada akun. Akun ini bisa melihat seluruh data dan membuat akun lain untuk tim maupun client ${ORG.short}.</p>
      <label class="fld"><span>Nama tampilan</span><input class="input" name="display_name" required placeholder="cth: Obi"></label>
      <label class="fld"><span>Nama pengguna</span><input class="input" name="username" required autocomplete="username" spellcheck="false" placeholder="cth: obi.admin"></label>
      <label class="fld"><span>Kata sandi</span><input class="input" type="password" name="password" required autocomplete="new-password" minlength="10" placeholder="minimal 10 karakter"></label>
      <label class="fld"><span>Ulangi kata sandi</span><input class="input" type="password" name="password2" required autocomplete="new-password"></label>`
      : `<h1>Aplikasi belum disiapkan</h1><p class="lead">Akun admin pertama hanya bisa dibuat dari komputer yang menjalankan server.</p>`)
    : `<h1>Masuk</h1><p class="lead">${me.expired ? 'Sesimu sudah berakhir. ' : ''}${google ? 'Masuk dengan Google, atau gunakan akun dari admin Communiverse.' : 'Masuk dengan akun yang diberikan admin Communiverse.'}</p>
      ${google ? `<a class="auth-google" href="${esc(google)}"><svg viewBox="0 0 18 18" aria-hidden="true"><path fill="#4285F4" d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.92c1.7-1.57 2.68-3.88 2.68-6.62z"/><path fill="#34A853" d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.92-2.26c-.8.54-1.84.86-3.04.86-2.34 0-4.32-1.58-5.03-3.7H.96v2.33A9 9 0 0 0 9 18z"/><path fill="#FBBC05" d="M3.97 10.72a5.4 5.4 0 0 1 0-3.44V4.95H.96a9 9 0 0 0 0 8.1z"/><path fill="#EA4335" d="M9 3.58c1.32 0 2.5.45 3.44 1.35l2.58-2.58A8.96 8.96 0 0 0 9 0 9 9 0 0 0 .96 4.95l3.01 2.33C4.68 5.16 6.66 3.58 9 3.58z"/></svg>Masuk dengan Google</a>
      <div class="auth-or"><span>atau</span></div>` : ''}
      <label class="fld"><span>Nama pengguna</span><input class="input" name="username" required autocomplete="username" spellcheck="false" autofocus></label>
      <label class="fld"><span>Kata sandi</span><span class="auth-pw"><input class="input" type="password" name="password" required autocomplete="current-password"><button type="button" id="auth-eye" aria-pressed="false">Tampilkan</button></span></label>
      <label class="auth-keep"><input type="checkbox" name="remember" value="1" checked> Tetap masuk selama 30 hari</label>`}
    <div class="auth-err" id="auth-err" role="alert">${new URLSearchParams(location.search).get('login') === 'denied' ? 'Masuk dengan Google gagal, atau akun tersebut sedang dinonaktifkan. Coba lagi atau hubungi admin.' : ''}</div>
    ${setup && !me.setup_allowed ? '' : `<button class="btn w-full auth-submit" type="submit">${setup ? 'Buat akun &amp; masuk' : 'Masuk'}</button>`}
    <p class="auth-note">Data member bersifat pribadi. Jangan bagikan akunmu.${!window.CV_ANON && location.hostname !== 'demo.communiverse.id' ? `<br><a class="link mt-2 inline-flex" href="https://app.communiverse.id">Buka Portal Admin Communiverse ${icon('right')}</a>` : ''}</p></div></form>`;
  document.querySelectorAll('.auth-wrap').forEach(x => x.remove());
  document.body.appendChild(box);
  const f = $('#auth-form');
  const eye = $('#auth-eye', f);
  if (eye) eye.onclick = () => { const p = f.elements.password, show = p.type === 'password'; p.type = show ? 'text' : 'password'; eye.textContent = show ? 'Sembunyikan' : 'Tampilkan'; eye.setAttribute('aria-pressed', show); };
  f.onsubmit = async e => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(f));
    if (setup && d.password !== d.password2) { $('#auth-err').textContent = 'Konfirmasi kata sandi belum sama.'; return; }
    const btn = $('button[type=submit]', f);
    const labelAsli = btn.textContent;
    btn.disabled = true; btn.textContent = 'Memeriksa akun…'; $('#auth-err').textContent = '';
    try {
      const res = await fetch(setup ? '/api/setup' : '/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-cv': '1' }, body: JSON.stringify(d) });
      const r = await res.json();
      if (!res.ok) throw new Error(r.error || 'Gagal masuk. Periksa nama pengguna dan kata sandi.');
      location.reload();
    } catch (err) { $('#auth-err').textContent = err.message; btn.disabled = false; btn.textContent = labelAsli; }
  };
}

// which parts of the app an account may open (everyone except Super Admin can be configured by Admin/Super Admin)
function accessCell(u) {
  if (u.role === 'super_admin') return '<span class="muted">All pages (Super Admin)</span>';
  const all = u.role === 'client' ? CLIENT_SECTIONS : Object.keys(SECTION_LABEL);
  const on = u.sections ? u.sections.filter(k => all.includes(k)) : all;
  return `<details data-sections="${esc(u.username)}"><summary class="link">${u.sections ? `${on.length} of ${all.length} pages` : (u.role === 'client' ? 'All Client pages' : 'All pages')}</summary>
    <div class="stack-1 my-2">${all.map(k => `<label class="nowrap"><input type="checkbox" value="${k}" ${on.includes(k) ? 'checked' : ''}> ${SECTION_LABEL[k]}</label>`).join('')}</div>
    <button class="btn sm" type="button">Save access</button></details>`;
}

async function pageUsers(view) {
  setCrumbs([['Users', '#/users']]);
  const d = await api('/api/users', { method: 'GET' });
  const draw = data => {
    const isSuper = data.my_role === 'super_admin';
    const roleChoices = isSuper
      ? [['super_admin', 'semua akses + kelola semua peran'], ['admin', 'kelola akun & akses halaman'], ['community_manager', 'operasional & kelola activity'], ['community_officer', 'follow-up & operasional harian'], ['client', 'hanya layanan & data Client']]
      : [['admin', 'kelola akun & akses halaman'], ['community_manager', 'operasional & kelola activity'], ['community_officer', 'follow-up & operasional harian'], ['client', 'hanya layanan & data Client']];
    const allowedRoleIds = roleChoices.map(([v]) => v);
    view.innerHTML = `
    ${pageHead('Operations', 'Users', 'Kelola akun, 5 peran (Super Admin, Admin, Community Manager, Community Officer, Client), dan batas akses halaman.')}
    <div class="stack-4">
      ${data.users.some(u => u.role === 'pending') ? callout(`<strong>${data.users.filter(u => u.role === 'pending').length} akun menunggu persetujuan.</strong> Setujui hanya orang yang kamu kenal.`, 'warn') : ''}
      <div class="card"><div class="card-head"><div><div class="card-title">Accounts (${data.users.length})</div><div class="card-sub">Admin bisa mengatur halaman yang boleh dibuka semua peran kecuali Super Admin. Reset password atau menonaktifkan akun langsung mengakhiri semua sesi akun itu.</div></div></div>
        ${table([{ t: 'Account' }, { t: 'Role' }, { t: 'Access' }, { t: 'Status' }, { t: 'Last login' }, { t: '' }], data.users.map(u => {
          const locked = u.role === 'super_admin' && !isSuper;
          return [
            `<b>${esc(u.display_name)}</b><div class="kpi-desc">${esc(u.username)}${u.google ? ` · Google: ${esc(u.google)}` : ''}${u.username === data.me ? ' · you' : ''}</div>`,
            (u.username === data.me || locked) ? `<span class="chip tier">${esc(ROLE_LABEL[u.role] || u.role)}</span>` : `<select class="select" data-role="${esc(u.username)}" aria-label="Role of ${esc(u.username)}">${Object.entries(ROLE_LABEL).filter(([v]) => allowedRoleIds.includes(v) || v === u.role).map(([v, l]) => `<option value="${v}" ${v === u.role ? 'selected' : ''}>${l}</option>`).join('')}</select>`,
            accessCell(u),
            u.active ? '<span class="chip good">Active</span>' : '<span class="chip bad">Inactive</span>',
            u.last_login ? esc(u.last_login.replace('T', ' ').slice(0, 16)) : '<span class="muted">never</span>',
            locked ? '<span class="muted">Protected</span>' : `<div class="col-actions">${u.role === 'pending' && u.active ? `<button type="button" class="btn sm" data-approve="${esc(u.username)}">Approve as Client</button>` : ''}<button type="button" class="btn sm ghost" data-rename="${esc(u.username)}" data-cur="${esc(u.display_name)}">Rename</button><button type="button" class="btn sm ghost" data-reset="${esc(u.username)}">Reset password</button>${u.username === data.me ? '' : `<button type="button" class="btn sm ghost" data-active="${esc(u.username)}" data-to="${u.active ? 0 : 1}">${u.active ? 'Deactivate' : 'Activate'}</button><button type="button" class="btn sm ghost c-bad" data-delete="${esc(u.username)}">Delete</button>`}</div>`];
        }))}</div>
      <form class="card" id="new-user"><div class="card-title">Add account</div><div class="card-sub mb-3">Berikan username &amp; password ke orangnya lewat jalur pribadi.</div>
        <label class="fld">Display name<input class="input" name="display_name" required placeholder="mis. Tim ${ORG.short}"></label>
        <label class="fld">Username<input class="input" name="username" required placeholder="mis. mekari 1"></label>
        <label class="fld">Role<select class="select" name="role">${roleChoices.map(([v, d]) => `<option value="${v}" ${v === 'client' ? 'selected' : ''}>${ROLE_LABEL[v]}: ${d}</option>`).join('')}</select></label>
        <label class="fld">Initial password<input class="input" type="password" name="password" required minlength="10" autocomplete="new-password" placeholder="minimal 10 karakter"></label>
        <div class="auth-err" id="nu-err" role="alert"></div><button class="btn" type="submit">${icon('plus')} Add account</button></form>
    </div>
    <section class="section" id="integrations"></section>
    <section class="section">${sectionHead('Security', '')}${callout('Password disimpan dalam bentuk hash (PBKDF2). Setelah 5 kali salah password, login dikunci 15 menit. Super Admin memiliki akses penuh dan akunnya tidak bisa dibatasi atau diubah oleh Admin. Admin dapat mengatur halaman yang boleh dibuka peran lain. Akun Client hanya dapat membuka Overview, Members, Topics, Activities, dan Monthly Report.', 'good', 'check')}</section>`;
    $('#new-user').onsubmit = async e => {
      e.preventDefault();
      try { draw(await api('/api/users', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.fromEntries(new FormData(e.target))) })); toast('Account added'); }
      catch (err) { $('#nu-err').textContent = err.message; }
    };
    const change = async (name, b, done) => {
      try { draw(await api(`/api/users/${encodeURIComponent(name)}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) })); toast(done); }
      catch (err) { toast(err.message); draw(data); }
    };
    $$('[data-sections]', view).forEach(el => el.querySelector('button').onclick = () => change(el.dataset.sections, { sections: $$('input:checked', el).map(i => i.value) }, 'Access saved'));
    $$('[data-rename]', view).forEach(b => b.onclick = async () => {
      const name = await promptModal('Rename account', 'New display name', { initialValue: b.dataset.cur || '', confirmLabel: 'Save' });
      if (name) change(b.dataset.rename, { display_name: name }, 'Name updated');
    });
    $$('[data-reset]', view).forEach(b => b.onclick = async () => {
      const pw = await promptModal('Reset password', `New password for ${b.dataset.reset} (min. 10 characters)`, { type: 'password', minLength: 10, placeholder: 'minimal 10 karakter', confirmLabel: 'Reset password' });
      if (!pw) return;
      try { draw(await api(`/api/users/${encodeURIComponent(b.dataset.reset)}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: pw }) })); toast('Password changed; sessions signed out'); }
      catch (err) { toast(err.message); }
    });
    $$('[data-role]', view).forEach(el => el.onchange = async () => {
      try { draw(await api(`/api/users/${encodeURIComponent(el.dataset.role)}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ role: el.value }) })); toast('Role updated'); }
      catch (err) { toast(err.message); draw(data); }
    });
    $$('[data-approve]', view).forEach(b => b.onclick = async () => {
      try { draw(await api(`/api/users/${encodeURIComponent(b.dataset.approve)}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ role: 'client' }) })); toast('Account approved'); }
      catch (err) { toast(err.message); }
    });
    $$('[data-active]', view).forEach(b => b.onclick = async () => {
      try { draw(await api(`/api/users/${encodeURIComponent(b.dataset.active)}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ active: b.dataset.to === '1' }) })); toast('Account status updated'); }
      catch (err) { toast(err.message); }
    });
    $$('[data-delete]', view).forEach(b => b.onclick = async () => {
      if (!await confirmModal('Delete account', `Hapus akun "${b.dataset.delete}" secara permanen?`, { confirmLabel: 'Delete', danger: true })) return;
      try { draw(await api(`/api/users/${encodeURIComponent(b.dataset.delete)}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ delete: true }) })); toast('Account deleted'); }
      catch (err) { toast(err.message); }
    });
    drawIntegrations();
  };
  draw(d);
}
// Connected accounts: Claude (Ask AI) + Gmail communiverse.id (follow-up & broadcast email)
async function drawIntegrations() {
  const box = $('#integrations'); if (!box) return;
  let g;
  try { g = await api('/api/integrations', { method: 'GET' }); }
  catch (ex) { box.innerHTML = `${sectionHead('Integrations', '')}${callout(esc(ex.message), 'warn', 'alert')}`; return; }
  if (!box.isConnected) return;
  box.innerHTML = `${sectionHead('Integrations', 'Layanan eksternal yang terhubung ke aplikasi. Kredensial disimpan aman di server.')}
    <div class="grid g2">
      <div class="card"><div class="card-head"><div><div class="card-title">Claude (Ask AI)</div><div class="card-sub">Akun Claude communiverse.id untuk fitur Ask AI di halaman Topics</div></div><span class="chip ${g.claude.connected && g.claude.ask_ai === 'claude' ? 'good' : 'warn'}">${!g.claude.connected ? 'Not connected' : g.claude.ask_ai === 'claude' ? 'Connected' : 'Standby'}</span></div>
        ${g.claude.connected && g.claude.ask_ai !== 'claude' ? `<p class="kpi-desc">Ask AI saat ini memakai <b>model gratis</b> lewat OpenRouter dan berjalan normal. Untuk pindah ke Claude (bisa mencari di internet) dibutuhkan saldo API, terpisah dari langganan claude.ai: <a class="link" href="https://platform.claude.com/settings/billing" target="_blank" rel="noopener">isi saldo</a>.</p>` : ''}
        ${g.claude.connected ? `<p class="kpi-desc">Sumber kredensial: <b>${esc(g.claude.source)}</b>.</p><button class="btn ghost" type="button" id="int-claude-test">Test connection</button>`
          : `<p class="kpi-desc">Jalankan sekali di terminal server, lalu login dengan akun <b>communiverse.id</b> di browser (Claude Console / API):</p><pre class="code">ant auth login</pre><p class="kpi-desc">Setelah login, klik Refresh. Server tidak perlu di-restart.</p><button class="btn ghost" type="button" id="int-refresh">Refresh</button>`}
        <div class="kpi-desc mt-2" id="int-claude-res"></div></div>
      <div class="card"><div class="card-head"><div><div class="card-title">Gmail (follow-up &amp; broadcast)</div><div class="card-sub">Email follow-up dikirim atas nama ${esc(g.gmail.user)}</div></div><span class="chip ${g.gmail.connected ? 'good' : 'warn'}">${g.gmail.connected ? 'Connected' : 'Not connected'}</span></div>
        ${g.gmail.connected ? `<p class="kpi-desc">Terkirim hari ini: ${g.gmail.sent_today} / ${g.gmail.daily_limit}. Nama pengirim: <b>${esc(g.gmail.sender_name)}</b>.</p><div class="head-actions"><button class="btn ghost" type="button" id="int-mail-test">Send test email</button>${g.can_manage ? '<button class="btn ghost" type="button" id="int-mail-off">Disconnect</button>' : ''}</div>`
          : g.can_manage ? `<form id="int-gmail" class="form-grid">
            <label class="fld span2"><span>Gmail address</span><input class="input" name="user" value="${esc(g.gmail.user)}"></label>
            <label class="fld span2"><span>App password (16 letters)</span><input class="input" name="app_password" type="password" autocomplete="off" placeholder="xxxx xxxx xxxx xxxx"></label>
            <label class="fld span2"><span>Sender name</span><input class="input" name="sender_name" value="Communiverse"></label>
            <p class="kpi-desc span2">Buat app password di <a class="link" href="https://myaccount.google.com/apppasswords" target="_blank" rel="noopener">myaccount.google.com/apppasswords</a> sambil login sebagai ${esc(g.gmail.user)} (2-Step Verification harus aktif). Password akun Google-nya sendiri tidak dipakai.</p>
            <button class="btn" type="submit">Connect Gmail</button></form>` : '<p class="kpi-desc">Minta Super Admin atau Admin menyambungkan Gmail.</p>'}
        <div class="kpi-desc mt-2" id="int-mail-res"></div></div>
    </div>`;
  const post = (op, body) => api(`/api/integrations/${op}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) });
  const say = (id, t) => { const el = $(id); if (el) el.textContent = t; };
  if ($('#int-refresh')) $('#int-refresh').onclick = drawIntegrations;
  if ($('#int-claude-test')) $('#int-claude-test').onclick = async e => { const btn = e.currentTarget; btn.disabled = true; say('#int-claude-res', 'Menghubungi Claude…'); try { const r = await post('test-claude'); say('#int-claude-res', `Berhasil (${r.model}): "${r.reply}"`); } catch (ex) { say('#int-claude-res', /credit balance/i.test(ex.message) ? 'Saldo API akun Claude ini kosong. Isi saldo dulu, lalu tes lagi.' : ex.message); } if (btn.isConnected) btn.disabled = false; };
  if ($('#int-mail-test')) $('#int-mail-test').onclick = async e => { const btn = e.currentTarget; btn.disabled = true; try { await post('test-email'); say('#int-mail-res', `Email tes terkirim ke ${g.gmail.user}. Cek inbox.`); } catch (ex) { say('#int-mail-res', ex.message); } if (btn.isConnected) btn.disabled = false; };
  if ($('#int-mail-off')) $('#int-mail-off').onclick = async () => { if (await confirmModal('Disconnect Gmail', 'Putuskan Gmail dari aplikasi?', { confirmLabel: 'Disconnect', danger: true })) { try { await post('gmail', { disconnect: true }); toast('Gmail disconnected'); drawIntegrations(); } catch (ex) { toast(ex.message); } } };
  if ($('#int-gmail')) $('#int-gmail').onsubmit = async e => { e.preventDefault(); const b = e.target.querySelector('button'); b.disabled = true; say('#int-mail-res', 'Mengecek login Gmail…');
    try { await post('gmail', Object.fromEntries(new FormData(e.target))); toast('Gmail connected'); drawIntegrations(); } catch (ex) { say('#int-mail-res', ex.message); b.disabled = false; } };
}


// ---------- boot ----------
function applyMode() { $$('#mode-ctrl button').forEach(b => { const on = b.dataset.mode === S.mode; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); }); }
function applyThemeIcon() { const dark = T().dark; $('#theme-btn').innerHTML = icon(dark ? 'moon' : 'sun'); $('#theme-btn').title = dark ? 'Mode gelap' : 'Mode terang'; $('#theme-btn').setAttribute('aria-label', dark ? 'Beralih ke mode terang' : 'Beralih ke mode gelap'); }
// =====================================================================
// GUIDED TOUR (spotlight / coach marks): one short guide for the app and one per page or tab (8 Dec 2026)
// =====================================================================
// A step is [target, title, text, only-if]. Target: CSS selector, 'h:Heading' (the section under that heading),
// a list of selectors (lit together) or null (centred). A step whose target is not on screen is left out.
const TOURS = {
  app: [
    [null, `About ${ORG.short}`, `Aplikasi ini merangkum kondisi komunitas ${ORG.name}: seberapa sehat, siapa saja membernya, dan apa yang perlu ditindaklanjuti. Panduan ini singkat, bisa dilewati, dan bisa dibuka lagi kapan saja.`],
    [['#nav'], 'Side menu', 'Bagian Analytics untuk membaca data, Operations untuk bekerja dengan data, Reference untuk rumus dan catatan.'],
    ['#menu-btn', 'Menu', 'Tombol ini membuka daftar halaman.'],
    ['#period', 'Report period', 'Pilih periode bulan laporan yang ingin dilihat.'],
    ['#mode-ctrl', 'Team or Client view', 'Client menampilkan aplikasi seperti yang dilihat klien: datanya sama, tetapi alat kerja tim tidak ada. Berguna sebelum presentasi.'],
    ['.topbar [data-palette]', 'Quick access', `Cari nama member atau buka daftar penting dari mana saja. Pintasan keyboard: ${/Macintosh/.test(navigator.userAgent) ? '⌘K' : 'Ctrl+K'}.`],
    ['#tour-btn', 'Guide', 'Lupa fungsi sebuah halaman? Tekan tombol ini untuk memutar panduannya lagi.'],
  ],
  overview: [
    ['.hero', 'Community Health Score', 'Satu angka kondisi komunitas, gabungan empat dimensi. Tombol i menjelaskan cara hitungnya.'],
    ['h:Activity in', 'This month only', 'Yang terjadi selama bulan terpilih saja, bukan kumulatif.'],
    ['h:Four Health Dimensions', 'Four dimensions', 'Partisipasi, interaksi, retensi, dan kehadiran berulang. Yang paling rendah adalah yang paling perlu dikerjakan.'],
    ['h:Member Tier Distribution', 'Tiers', 'Member dikelompokkan dari poin aktivitas, dari Passive sampai Champion. Tujuannya menggerakkan mereka naik satu tingkat.'],
    ['h:Segment Health', 'Segments', `Perbandingan ${andList(SEGMENTS)}.`],
    ['h:Who Left', 'Churn', 'Member yang keluar. Dari profilnya bisa ditelusuri riwayat sebelum pergi.'],
  ],
  members: [
    ['.sec-tabs', 'Member views', 'Directory untuk mencari orang, Status untuk keanggotaan, Tiers untuk keaktifan, Segments untuk perbandingan, Shortlist untuk menyusun daftar kandidat.'],
    ['h:Member Composition', 'Composition', `Sebaran profil member ${ORG.short}. Klik grafik untuk melihat daftar membernya.`],
    [['#list-sec .toolbar'], 'Find a member', 'Cari nama atau perusahaan, lalu filter menurut segmen, tier, dan status.'],
    ['#mf-list > *', 'Member card', 'Klik kartu untuk membuka profil lengkap: aktivitas, perjalanan, dan follow-up.'],
  ],
  'members/tiers': [
    ['h:Tier System', 'How points work', `${ORG.points.message} poin per pesan WhatsApp, ${ORG.points.event} per activity yang dihadiri, ${CONTRIB_PTS} per peran kontributor.`],
    ['h:Ready for Contributor', 'Ready to move up', 'Member Engaged yang paling dekat ke Contributor. Ajak jadi pembicara, MC, atau host.'],
    ['h:Ready for Engaged', 'One step away', 'Observer yang cukup hadir sekali untuk naik tingkat.'],
  ],
  'members/segments': [
    ['h:Engagement by Segment', 'Compare segments', 'Persentase keterlibatan dihitung dari member aktif di masing-masing segmen.'],
    ['#seg-ind', 'The people behind a number', 'Pilih indikator untuk melihat siapa saja yang membentuk angkanya.'],
  ],
  'members/shortlist': [
    ['.view .card', 'Set the rules', 'Tentukan tanggal acuan, arti "aktif", ukuran perusahaan, dan segmen. Daftar di bawah langsung berubah.'],
    ['#sl-krit', 'Choose criteria', 'Centang kriteria yang mau dipakai lalu atur jumlahnya. Orangnya muncul di bawah; Replace mengganti satu orang dengan kandidat berikutnya.'],
    [['#sl-csv', '#sl-shuffle', '#sl-reset'], 'Download', 'Unduh CSV setelah susunannya pas. Pilihan hilang kalau halaman dimuat ulang. Shuffle memberi susunan lain.'],
  ],
  member: [
    ['.cv-id', 'Member profile', 'Identitas, segmen, tier, dan status member ini. Hubungi langsung dari tombolnya.'],
    ['.cv-tab', 'Four views', 'Profile, Activity, Journey, dan Follow-up.'],
  ],
  conversations: [
    ['#tp-range', 'Time range', '90 hari terakhir atau sejak grup dibuat.'],
    ['#tp-grid > .card', 'Topics per group', 'Kata yang paling sering muncul di pesan member. Tanda ▲ berarti sedang naik. Ini hitungan kata, bukan rangkuman isi chat.'],
    ['#tp-recs', 'Theme ideas', 'Usulan tema activity per grup dari kata yang sedang ramai. Titik awal diskusi tim, bukan keputusan.'],
    ['#tp-ask .chat-card', 'Ask AI', 'Tanya soal data komunitas dengan bahasa biasa. Nama, kontak, dan isi pesan member tidak dikirim ke AI. Kalau kolomnya mati, akun AI belum tersambung.'],
    ['#tp-activity .g4', 'Chat volume', 'Jumlah pesan member dan keluar-masuk grup. Pesan akun tim dipisahkan.'],
    ['h:Messages per Month', 'Per group', 'Naik turunnya percakapan tiap grup dari bulan ke bulan.'],
  ],
  events: [
    ['h:Activities Managed in the App', 'Run an activity here', 'Buat activity baru di sini: checklist persiapan, formulir pendaftaran, persetujuan peserta, dan kontributor.'],
    ['h:Registrants vs Attendance', 'Turnout', 'Berapa yang mendaftar dan berapa yang benar-benar datang.'],
    ['h:Participant Feedback', 'Feedback', 'Rata-rata penilaian peserta, skala 1 sampai 5.'],
    ['h:All Activities', 'History', 'Semua activity. Klik kartu untuk daftar pesertanya.'],
  ],
  event: [
    ['.view .g4', 'Result', 'Pendaftar, kehadiran, dan penilaian activity ini.'],
    ['h:Contributors', 'Contributors', `Catat siapa yang jadi MC, speaker, atau moderator. Setiap peran menambah ${CONTRIB_PTS} poin.`],
    ['h:Participant List', 'Participants', 'Daftar dari sheet Master Event. Nama yang cocok dengan member bisa diklik.'],
  ],
  ev: [
    ['.view .page-head', 'Activity workspace', 'Satu tempat untuk menyiapkan dan menjalankan activity ini.'],
    ['.view .g-side', 'Checklist', 'Daftar persiapan. Centang yang sudah selesai agar tim tahu sisa pekerjaannya.'],
    ['h:Registrants', 'Approve or decline', 'Klik baris pendaftar untuk melihat profil dan riwayatnya sebelum memutuskan.'],
    ['h:Contributors', 'Contributors', 'Peran yang dicatat di sini menambah poin member.'],
    ['h:Registration Insights', 'Who signed up', 'Ringkasan latar belakang pendaftar.'],
  ],
  actions: [
    ['.sec-tabs', 'Your work queue', 'Member Engagement, calon member, tindak lanjut activity, pengecekan data, dan broadcast.'],
    ['.sec-tabs.sub', 'Three groups', 'Yang belum aktif, yang hampir naik tier, dan yang sudah keluar.'],
    ['#eng-body .toolbar', 'Filter and export', 'Filter menurut segmen, status, atau PIC, lalu unduh CSV bila perlu.'],
    ['#eng-body table tbody tr', 'Record the follow-up', 'Pilih status, PIC, dan catatan per orang agar tidak ada yang dihubungi dua kali.', () => can('followup')],
  ],
  'actions/leads': [
    ['.view .section-head', 'Not yet members', 'Orang yang pernah mendaftar activity tetapi belum tercatat sebagai member. Calon undangan bergabung.'],
    ['.view .toolbar', 'Filter and export', 'Cari, filter menurut status atau PIC, lalu unduh CSV.'],
  ],
  'actions/activity': [
    ['.view .section-head', 'After an activity', 'Pendaftar yang menunggu keputusan dan peserta yang disetujui tetapi tidak datang.'],
  ],
  'actions/checks': [
    ['.view .section-head', 'Keep the numbers right', 'Data yang perlu dipastikan tim, misalnya kemungkinan keluar yang belum tercatat.'],
  ],
  'actions/broadcast': [
    ['.view .g-side', 'Prepare a message', 'Pilih penerima, tulis pesan dengan sapaan nama, lalu kirim email atau unduh CSV.'],
  ],
  data: [
    ['.sec-tabs', 'Data and quality', 'Living Documents untuk mengambil data terbaru, Data Quality untuk memeriksa kebenarannya.'],
    ['#ld-sync', 'Sync now', 'Mengambil versi terbaru Google Sheet lalu menunjukkan bedanya. Data baru masuk hanya setelah kamu menyetujuinya.'],
    ['.view .section-head', 'Living documents', `Sheet registrasi dan Master Event yang diperbarui tim ${ORG.short}.`],
  ],
  'data/quality': [
    ['h:Validation Against', 'Does it match?', 'Hitungan aplikasi dibandingkan angka laporan resmi.'],
    ['h:Name Matching', 'Name matching', 'Nama di WhatsApp yang belum atau salah tertaut ke member.'],
    ['h:Import Data', 'Import', 'Masukkan export baru. Perubahan tercatat di Audit Trail.', () => can('import') && !KULA],
  ],
  users: [
    ['.view .card', 'Accounts', 'Tambah akun, atur peran, reset password, atau nonaktifkan.'],
    ['#integrations', 'Integrations', 'Sambungan ke layanan luar, seperti AI dan email.'],
  ],
  method: [
    ['.view .page-head', 'How to read this page', 'Penjelasan di balik angka. Buka halaman ini kalau ada yang menanyakan asal angka.'],
    ['h:1. Community Health Score', 'The formula', 'Rumus skor kesehatan dan arti tiap dimensinya.'],
  ],
};
const TOUR = { id: null, steps: [], i: 0, auto: false, el: null, back: null, timer: 0 };
const tourKey = () => `cv-tour:${S.user?.username || 'guest'}`;
function tourPrefs() { try { return { auto: true, seen: {}, ...JSON.parse(store.get(tourKey(), '{}') || '{}') }; } catch (e) { return { auto: true, seen: {} }; } }
const tourSave = p => store.set(tourKey(), JSON.stringify(p));
function tourPage() {
  const { page, arg } = parseHash();
  if (['member', 'event', 'ev', 'sheet', 'types'].includes(page)) return page;
  return arg && TOURS[`${page}/${arg}`] ? `${page}/${arg}` : page;
}
const tourShown = el => { const r = el.getBoundingClientRect(); return r.width > 4 && r.height > 4 && getComputedStyle(el).visibility !== 'hidden' && r.right > 0 && r.left < viewSize().w; };
function tourTargets(target) {
  if (!target) return [];
  if (Array.isArray(target)) return target.map(t => tourTargets(t)[0]).filter(Boolean);
  if (target.startsWith('h:')) {
    const h = $$('#view h1, #view h2').find(x => x.textContent.trim().startsWith(target.slice(2)));
    const box = h && (h.closest('section') || h.closest('.section-head'));
    return box && tourShown(box) ? [box] : [];
  }
  const el = $$(target).find(tourShown);
  return el ? [el] : [];
}
const tourSteps = id => (TOURS[id] || []).filter(([target, , , only]) => (!only || only()) && (!target || tourTargets(target).length));

function tourStart(id, { auto = false, then = null } = {}) {
  tourClose(false);
  const menu = $('.tour-menu'); if (menu) { menu.hidden = true; $('#tour-btn').setAttribute('aria-expanded', 'false'); }
  const steps = tourSteps(id);
  if (!steps.length) { if (then) then(); else if (!auto) toast('Belum ada panduan untuk halaman ini.'); return; }
  const el = document.createElement('div');
  el.className = 'tour';
  el.innerHTML = `<div class="tour-hole"></div><div class="tour-card" role="dialog" aria-modal="true" aria-labelledby="tour-title" aria-describedby="tour-text" tabindex="-1">
    <div class="tour-count num"></div><h3 id="tour-title"></h3><p id="tour-text"></p>
    <div class="tour-nav"><button class="tour-link" type="button" data-t="skip">Lewati</button><span class="grow"></span>
      <button class="btn ghost sm" type="button" data-t="back">Kembali</button><button class="btn sm" type="button" data-t="next">Lanjut</button></div>
    ${auto ? '<button class="tour-link tour-off" type="button" data-t="off">Jangan tampilkan panduan otomatis</button>' : ''}</div>`;
  document.body.appendChild(el);
  Object.assign(TOUR, { id, steps, i: 0, auto, el, then, back: document.activeElement });
  el.onclick = e => {
    const b = e.target.closest('[data-t]'); if (!b) return;
    const t = b.dataset.t;
    if (t === 'next') tourMove(1);
    else if (t === 'back') tourMove(-1);
    else { if (t === 'off') tourSave({ ...tourPrefs(), auto: false }); TOUR.then = null; tourClose(true); }
  };
  el.addEventListener('wheel', e => e.preventDefault(), { passive: false });
  el.addEventListener('touchmove', e => e.preventDefault(), { passive: false });
  tourShow();
}
function tourMove(d) {
  if (TOUR.i + d >= TOUR.steps.length) { tourClose(true); return; }
  TOUR.i = Math.max(0, TOUR.i + d);
  tourShow();
}
function tourShow() {
  const [target, title, text] = TOUR.steps[TOUR.i], el = TOUR.el, last = TOUR.i === TOUR.steps.length - 1;
  $('.tour-count', el).textContent = `Langkah ${TOUR.i + 1} dari ${TOUR.steps.length}`;
  $('#tour-title', el).textContent = title;
  $('#tour-text', el).textContent = text;
  $('[data-t="back"]', el).hidden = TOUR.i === 0;
  $('[data-t="next"]', el).textContent = last ? 'Selesai' : 'Lanjut';
  $('[data-t="skip"]', el).hidden = last;
  const first = tourTargets(target)[0];
  if (first && !first.closest('.sidebar, .topbar')) scrollTo({ top: first.getBoundingClientRect().top + scrollY - 84, behavior: 'instant' });
  tourPlace();
  clearTimeout(TOUR.timer); TOUR.timer = setTimeout(tourPlace, 350);  // charts may still be growing
  $('[data-t="next"]', el).focus({ preventScroll: true });
}
function tourPlace() {
  if (!TOUR.el) return;
  const hole = $('.tour-hole', TOUR.el), card = $('.tour-card', TOUR.el);
  const found = tourTargets(TOUR.steps[TOUR.i][0]).map(x => x.getBoundingClientRect());
  // Measure the real screen: on some phones innerWidth reports the whole page width, not the screen. A few browsers and
  // extensions (popup blockers) also turn position:fixed into absolute; then the card must be placed in page coordinates.
  const de = document.documentElement, narrow = de.clientWidth <= 640, W = de.clientWidth, H = de.clientHeight, gap = 14, pad = 6;
  card.classList.toggle('sheet', narrow);
  card.style.left = card.style.top = card.style.bottom = card.style.transform = '';
  const floating = getComputedStyle(card).position !== 'fixed';
  let ox = 0, oy = 0;
  if (floating) {
    const op = card.offsetParent;
    if (op && op !== document.body && op !== document.documentElement) {
      const opr = op.getBoundingClientRect(); ox = -opr.left; oy = -opr.top;
    } else { ox = scrollX; oy = scrollY; }
  }
  const cw = card.offsetWidth, ch = card.offsetHeight;
  if (!found.length) {  // centred step: everything dimmed
    Object.assign(hole.style, { left: `${W / 2 + ox}px`, top: `${H / 2 + oy}px`, width: '0px', height: '0px', borderWidth: '0px' });
    if (!narrow) Object.assign(card.style, { left: `${(W - cw) / 2 + ox}px`, top: `${(H - ch) / 2 + oy}px` });
    else if (floating) Object.assign(card.style, { left: `${10 + ox}px`, top: `${H - ch - 10 + oy}px`, bottom: 'auto' });
    return;
  }
  const left = Math.max(4, Math.min(...found.map(r => r.left)) - pad), top = Math.max(4, Math.min(...found.map(r => r.top)) - pad);
  const right = Math.min(W - 4, Math.max(...found.map(r => r.right)) + pad);
  // a section taller than the screen is lit only partly, so the card still has room
  const fixed = tourTargets(TOUR.steps[TOUR.i][0])[0].closest('.sidebar, .topbar');  // cannot be scrolled into a better place
  const limit = narrow ? H - ch - 24 : fixed ? H - 8 : Math.min(H - 8, top + H * .62);
  const bottom = Math.max(top + 40, Math.min(limit, Math.max(...found.map(r => r.bottom)) + pad));
  Object.assign(hole.style, { left: `${left + ox}px`, top: `${top + oy}px`, width: `${right - left}px`, height: `${bottom - top}px`, borderWidth: '2px' });
  if (narrow) {
    if (floating) Object.assign(card.style, { left: `${10 + ox}px`, top: `${H - ch - 10 + oy}px`, bottom: 'auto' });
    return;
  }
  const clampX = x => Math.max(12, Math.min(W - cw - 12, x)), clampY = y => Math.max(12, Math.min(H - ch - 12, y));
  let x, y;
  if (H - bottom >= ch + gap + 8) { x = clampX(left); y = bottom + gap; }
  else if (top >= ch + gap + 8) { x = clampX(left); y = top - ch - gap; }
  else if (W - right >= cw + gap + 8) { x = right + gap; y = clampY(top); }
  else if (left >= cw + gap + 8) { x = left - cw - gap; y = clampY(top); }
  else { x = W - cw - 24; y = H - ch - 24; }
  Object.assign(card.style, { left: `${x + ox}px`, top: `${y + oy}px` });
}
function tourClose(done) {
  if (!TOUR.el) return;
  const { id, back, then } = TOUR;
  clearTimeout(TOUR.timer);
  TOUR.el.remove();
  Object.assign(TOUR, { el: null, id: null, then: null });
  const p = tourPrefs(); p.seen[id] = true; tourSave(p);
  back?.focus?.({ preventScroll: true });
  if (done) { if (then) then(); else if (id !== 'app') scrollTo({ top: 0 }); }
}
// shown by itself the first time: the app introduction, then the guide of each page when it is first opened
function tourAfterRoute() {
  const at = location.hash;
  setTimeout(() => {
    if (location.hash !== at || TOUR.el || $('.drawer.open, .palette-wrap.open, .modal-bd.open, .auth-wrap')) return;
    const p = tourPrefs();
    if (!p.auto || p.seen.app) return;
    tourSave({ ...p, seen: { ...p.seen, app: true } });   // ditandai saat muncul, jadi tidak terulang walau aplikasi ditutup
    tourStart('app', { auto: true });
  }, 700);
}
function tourMenu() {
  const mati = !tourPrefs().auto;
  const pilih = (g, ikon, label) => `<button type="button" class="cv-pilihan" data-g="${g}">${icon(ikon)}<span>${label}</span></button>`;
  const lembar = window.bukaLembar('Tutorial', pilih('page', 'right', 'Panduan halaman ini') + pilih('app', 'right', 'Pengenalan aplikasi') + (mati ? pilih('reset', 'refresh', 'Tampilkan panduan otomatis lagi') : ''));
  $$('[data-g]', lembar).forEach(b => b.onclick = () => setTimeout(() => tourRun(b.dataset.g), 250));
}
function tourRun(g) {
  if (g === 'reset') { tourSave({ auto: true, seen: {} }); toast('Panduan otomatis diaktifkan lagi.'); tourAfterRoute(); }
  else tourStart(g === 'app' ? 'app' : tourPage());
}
function tourInit() {
  if ($('#tour-btn')) return;
  $('#theme-btn').insertAdjacentHTML('beforebegin', `<div class="tour-help"><button class="icon-btn" id="tour-btn" type="button" aria-label="Guide" data-tip="Guide: what is on this page" aria-haspopup="menu" aria-expanded="false"><svg class="i" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M9.5 9.4a2.6 2.6 0 0 1 5 .9c0 1.8-2.5 2-2.5 3.7"/><path d="M12 17.2v.1"/></svg></button>
    <div class="tour-menu" role="menu" hidden><button type="button" role="menuitem" data-g="page">Tutorial for this page</button><button type="button" role="menuitem" data-g="app">App introduction</button><button type="button" role="menuitem" data-g="reset">Show guides automatically again</button></div></div>`);
  const btn = $('#tour-btn'), menu = $('.tour-menu');
  const open = on => { menu.hidden = !on; btn.setAttribute('aria-expanded', on); };
  btn.onclick = e => { e.stopPropagation(); open(menu.hidden); };
  document.addEventListener('click', e => { if (!e.target.closest('.tour-help')) open(false); });
  menu.onclick = e => {
    const g = e.target.closest('[data-g]')?.dataset.g; if (!g) return;
    open(false);
    tourRun(g);
  };
  addEventListener('keydown', e => {
    if (!TOUR.el) { if (e.key === 'Escape') open(false); return; }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Escape') { TOUR.then = null; tourClose(true); }
    else if (e.key === 'ArrowRight') tourMove(1);
    else if (e.key === 'ArrowLeft') tourMove(-1);
    else if (e.key === 'Tab') {  // focus stays inside the card
      const f = $$('button:not([hidden])', TOUR.el), i = f.indexOf(document.activeElement);
      f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
    } else if (e.key === 'Enter' || e.key === ' ') { e.stopPropagation(); return; }
    e.preventDefault(); e.stopPropagation();
  }, true);
  addEventListener('resize', tourPlace);
  addEventListener('scroll', tourPlace, { passive: true });
}

// the report months; read again after an upload, which can add months
async function loadMeta() {
  S.meta = await api('/api/meta');
  if (S.meta.org?.history_from) ORG.history_from = S.meta.org.history_from;
  if (!S.meta.periods.some(p => p.id === S.period)) S.period = S.meta.period || '';
  const periodOpts = S.meta.periods.map(p => `<option value="${p.id}" ${p.id === S.period ? 'selected' : ''}>${esc(p.label)}</option>`).join('');
  $('#period').innerHTML = periodOpts;
  const pm = $('#period-mobile'); if (pm) pm.innerHTML = periodOpts;
}

// signed up with Google, waiting for an admin: nothing of the community is shown or fetched
function showPending(me) {
  document.body.classList.add('auth-mode');
  const box = document.createElement('main');
  box.className = 'auth-wrap';
  box.innerHTML = `<div class="auth-card">
    <div class="brand p-0 mb-4"><div class="brand-mark"><img src="/static/brand/icon-192.png" alt="Communiverse"></div><div><div class="brand-name">Communiverse</div><div class="brand-sub">Community Intelligence · ${esc(ORG.name)}</div></div></div>
    <h1 class="fs-22">Pending approval</h1>
    <p class="lead fs-13">Akun kamu (<b>${esc(me.user.display_name)}</b>) sudah terdaftar. Data komunitas bisa dibuka setelah admin Communiverse menyetujuinya.</p>
    <button class="btn w-full auth-submit" id="pending-again" type="button">Check again</button>
    <button class="btn ghost w-full auth-submit mt-2" id="pending-out" type="button">Log out</button></div>`;
  document.body.appendChild(box);
  $('#pending-again').onclick = () => location.reload();
  $('#pending-out').onclick = async () => { try { await api('/api/logout', { method: 'POST' }); } catch (e) {} location.reload(); };
}

async function boot() {
  let me;
  try {
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const t = ctrl ? setTimeout(() => ctrl.abort(), 15_000) : null;
    let res;
    try {
      res = await fetch('/api/me', ctrl ? { signal: ctrl.signal } : undefined);
    } finally {
      if (t) clearTimeout(t);
    }
    if (!res.ok) throw new Error(`Server sedang tidak bisa dihubungi (kode ${res.status}).`);
    me = await res.json();
  } catch (err) {
    document.body.classList.add('offline');
    if (window._showOfflineBanner) window._showOfflineBanner();
    const v = $('#view');
    if (v && !S.user) {
      v.innerHTML = `${empty('Tidak bisa terhubung ke server', esc(err?.name === 'AbortError' ? 'Koneksi terlalu lama. Periksa internet lalu coba lagi.' : (err?.message || 'Periksa koneksi internet kamu.')), 'alert')}<div class="text-center mt-4"><button class="btn" type="button" id="boot-retry">Coba lagi</button></div>`;
      const btn = $('#boot-retry');
      if (btn) btn.onclick = () => location.reload();
    }
    return;
  }
  if (me.google) S.googleUrl = me.google;
  if (!me.user) { showAuth(me); return; }
  S.user = me.user;
  if (S.user.role === 'pending') { showPending(me); return; }
  S.user.caps ||= S.user.role === 'client' ? ['decide'] : ['methodology', 'users', 'import', 'activities', 'followup', 'decide'];  // demo shim sends no caps
  if (S.user.role === 'client') { S.mode = 'client'; $('#mode-ctrl').style.display = 'none'; }
  else if (!['admin', 'client'].includes(S.mode)) S.mode = 'admin';
  $('#menu-btn').innerHTML = icon('menu');
  $('#menu-btn').setAttribute('aria-expanded', 'false');
  $('#menu-btn').onclick = () => $('#sidebar').classList.contains('open') ? closeSidebar() : openSidebar();
  const sclose = $('#sidebar-close'); if (sclose) { sclose.innerHTML = icon('x'); sclose.onclick = closeSidebar; }
  const scol = $('#sidebar-collapse');
  if (scol) {
    const syncMini = on => { scol.dataset.tip = on ? 'Expand sidebar' : 'Minimize sidebar'; scol.setAttribute('aria-label', scol.dataset.tip); scol.setAttribute('aria-expanded', String(!on)); };
    const initMini = store.get('cv-sb-mini') === '1';
    if (initMini) document.documentElement.classList.add('sb-mini');
    syncMini(initMini);
    scol.onclick = () => { const on = document.documentElement.classList.toggle('sb-mini'); store.set('cv-sb-mini', on ? '1' : '0'); syncMini(on); };
  }
  $('#theme-btn').onclick = () => { const next = T().dark ? 'light' : 'dark'; document.documentElement.dataset.theme = next; store.set('cv-theme', next); applyThemeIcon(); route({ keepScroll: true, keepOverlay: true }); };
  $('#mode-ctrl').onclick = e => { const b = e.target.closest('button'); if (!b || b.dataset.mode === S.mode) return; S.mode = b.dataset.mode; store.set('cv-mode', S.mode); resetData(); applyMode(); route(); };
  try { await loadMeta(); }
  catch (err) { $('#view').innerHTML = empty('Workspace gagal dimuat', esc(err.message), 'alert'); return; }
  const onPeriodChange = e => { S.period = e.target.value; $('#period').value = S.period; const pm = $('#period-mobile'); if (pm) pm.value = S.period; store.set('cv-period', S.period); resetData(); closeSidebar(); route(); };
  $('#period').onchange = onPeriodChange;
  const pm = $('#period-mobile'); if (pm) pm.onchange = onPeriodChange;
  applyMode(); applyThemeIcon();
  tourInit();
  addEventListener('hashchange', () => route());
  route();
  if (S.meta.live && !window.DemoEvents) watchSheets();   // the static demo has no sheets to watch
}

// the server reads the spreadsheets by itself; an open page picks up what changed without a reload
async function watchSheets() {
  let seen = null;
  const check = async () => {
    if (document.hidden) return;
    try {
      const live = await api('/api/live', { method: 'GET' });
      const v = live.version, stamp = $('#sheet-stamp');
      if (stamp) stamp.textContent = jam(live.checked);
      if (seen === null) seen = v;
      if (v === seen || /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || '') || $('.drawer.open, .modal-bd.open, .palette-wrap.open, .tour')) return;
      seen = v;
      const y = scrollY;
      resetData(); await loadMeta(); await route({ keepScroll: true }); scrollTo(0, y);
      toast('Data diperbarui dari spreadsheet.');
    } catch (e) { /* offline for a moment: try again next round */ }
  };
  check();
  setInterval(check, 20_000);
}

// =====================================================================
// PWA: service worker, update toast, install UX, offline banner
// =====================================================================
function initPwa() {
  const isStandalone = matchMedia('(display-mode: standalone)').matches || !!navigator.standalone || !!window.__TAURI__;
  document.documentElement.classList.toggle('standalone', isStandalone);

  // Offline status banner (no member data is ever cached)
  const showBanner = () => {
    document.body.classList.add('offline');
    if ($('#offline-banner')) return;
    const el = document.createElement('div');
    el.id = 'offline-banner';
    el.className = 'offline-banner';
    el.innerHTML = '<span>Kamu sedang offline. Data terbaru menunggu koneksi.</span><button type="button" class="btn sm ghost" id="offline-retry">Coba lagi</button>';
    document.body.appendChild(el);
    $('#offline-retry').onclick = () => location.reload();
  };
  window._showOfflineBanner = showBanner;
  const syncOnline = () => {
    const off = !navigator.onLine;
    document.body.classList.toggle('offline', off);
    if (off) showBanner();
    else {
      $('#offline-banner')?.remove();
      if ($('#boot-retry')) location.reload();
    }
  };
  addEventListener('online', syncOnline);
  addEventListener('offline', syncOnline);
  syncOnline();

  if (window.CV_ANON) return; // static public demo never registers a service worker

  // Service worker registration + instant update check across all installed devices
  if ('serviceWorker' in navigator) {
    let hasController = !!navigator.serviceWorker.controller;
    window.addEventListener('load', async () => {
      try {
        const reg = await navigator.serviceWorker.register('/sw.js', { scope: '/', updateViaCache: 'none' });
        document.body.dataset.sw = 'ready';
        const showUpdate = (nw) => {
          if ($('#pwa-update-bar')) return;
          const bar = document.createElement('div');
          bar.id = 'pwa-update-bar';
          bar.className = 'pwa-update-bar';
          bar.innerHTML = '<span>Pembaruan tersedia</span><button type="button" class="btn sm" id="pwa-reload-btn">Muat ulang</button><button type="button" class="icon-btn sm" id="pwa-upd-close" aria-label="Tutup">&times;</button>';
          document.body.appendChild(bar);
          $('#pwa-reload-btn').onclick = () => nw.postMessage({ type: 'SKIP_WAITING' });
          $('#pwa-upd-close').onclick = () => bar.remove();
        };
        if (hasController && reg.waiting && navigator.serviceWorker.controller) showUpdate(reg.waiting);
        reg.addEventListener('updatefound', () => {
          const nw = reg.installing;
          if (!nw) return;
          nw.addEventListener('statechange', () => {
            if (nw.state === 'installed' && hasController && navigator.serviceWorker.controller) showUpdate(nw);
          });
        });
        let reloading = false;
        navigator.serviceWorker.addEventListener('controllerchange', () => {
          if (!hasController) { hasController = true; return; }
          if (reloading || /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || '')) return;
          reloading = true;
          location.reload();
        });
        // Proactively check for new app versions whenever user returns to the installed app (throttled 60s)
        let lastCheck = Date.now();
        const checkUpdate = () => {
          if (document.hidden || !navigator.onLine) return;
          const now = Date.now();
          if (now - lastCheck < 60_000) return;
          lastCheck = now;
          reg.update().catch(() => {});
        };
        document.addEventListener('visibilitychange', checkUpdate);
        window.addEventListener('focus', checkUpdate);
        setInterval(() => { if (!document.hidden && navigator.onLine) reg.update().catch(() => {}); }, 15 * 60_000);
      } catch (_) {}
    });
  }

  // Install button (Chromium) & one-time iOS Safari hint
  let deferredInstall = null;
  const mountInstallBtn = () => {
    const foot = $('#sidebar-foot');
    if (!foot || isStandalone || $('#pwa-install-btn') || !deferredInstall) return;
    const btn = document.createElement('button');
    btn.id = 'pwa-install-btn';
    btn.type = 'button';
    btn.className = 'btn ghost sm pwa-install-btn';
    btn.textContent = 'Pasang aplikasi';
    btn.onclick = async () => {
      if (!deferredInstall) return;
      deferredInstall.prompt();
      try { await deferredInstall.userChoice; } catch (_) {}
      deferredInstall = null;
      btn.remove();
    };
    foot.appendChild(btn);
  };
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredInstall = e;
    mountInstallBtn();
  });
  window.addEventListener('appinstalled', () => {
    deferredInstall = null;
    $('#pwa-install-btn')?.remove();
    toast('Aplikasi berhasil dipasang.');
  });
  const obs = new MutationObserver(() => mountInstallBtn());
  const footEl = $('#sidebar-foot');
  if (footEl) obs.observe(footEl, { childList: true });

  const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);
  if (isIos && !isStandalone && !store.get('cv-ios-hint')) {
    const hint = document.createElement('div');
    hint.className = 'pwa-ios-hint';
    hint.innerHTML = `<div class="grow">Pasang <b>${esc(ORG.short)}</b> di Layar Utama: ketuk <b>Bagikan</b> lalu pilih <b>Tambah ke Layar Utama</b>.</div><button type="button" class="icon-btn sm" id="ios-hint-close" aria-label="Tutup panduan">${icon('x')}</button>`;
    document.body.appendChild(hint);
    $('#ios-hint-close').onclick = () => { store.set('cv-ios-hint', '1'); hint.remove(); };
  }
}

initPwa();
boot();
