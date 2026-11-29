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
const tgl = iso => { if (!iso) return '—'; const [y, m, d] = iso.slice(0, 10).split('-'); return `${+d} ${BULAN[+m - 1]} ${y}`; };
const monthLabel = ym => { const [y, m] = ym.split('-'); return `${BULAN[+m - 1]} ${y.slice(2)}`; };
const segCls = s => (s || '').split(' ')[0];
const initials = n => (n || '?').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase();
const SEGMENTS = ['Marketing', 'HR', 'Business Owner'];
const TIERS = ['Champion', 'Contributor', 'Engaged', 'Observer', 'Passive'];
const TIER_MIN = { Champion: 250, Contributor: 150, Engaged: 80, Observer: 30, Passive: 0 };
const NEXT = { Passive: ['Observer', 30], Observer: ['Engaged', 80], Engaged: ['Contributor', 150], Contributor: ['Champion', 250] };
const CONTRIB_PTS = 20;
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
  up: '<path d="m6 15 6-6 6 6"/>', down: '<path d="m6 9 6 6 6-6"/>', top: '<path d="M6 5h12"/><path d="m6 15 6-6 6 6"/>', bottom: '<path d="M6 19h12"/><path d="m6 9 6 6 6-6"/>',
  bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z"/>', search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>', rocket: '<path d="M5 15c-1.5 1.5-2 5-2 5s3.5-.5 5-2"/><path d="M9 12a12 12 0 0 1 11-9 12 12 0 0 1-9 11l-2-2Z"/><path d="M9 12H5l3-4h4M12 15v4l4-3v-4"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9L12 3Z"/>',
};
const icon = (n, cls = 'i') => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n] || ''}</svg>`;

// ---------- state & data ----------
const S = { mode: store.get('cv-mode', 'admin'), period: store.get('cv-period', ''), meta: null, cache: new Map(), members: null };
const admin = () => S.mode === 'admin';

async function api(path, opts) {
  const url = `${path}${path.includes('?') ? '&' : '?'}mode=${S.mode}&period=${encodeURIComponent(S.period || '')}`;
  if (!opts && S.cache.has(url)) return S.cache.get(url);
  const res = await fetch(url, opts ? { ...opts, headers: { ...(opts.headers || {}), 'x-cv': '1' } } : undefined);
  const data = await res.json();
  if (res.status === 401 && !path.startsWith('/api/login')) { showAuth({ expired: true }); throw new Error('Sesi berakhir, silakan login lagi.'); }
  if (!res.ok) throw new Error(data.error || res.statusText);
  if (!opts) S.cache.set(url, data);
  return data;
}
async function members() {
  if (!admin()) return [];
  if (!S.members) {
    S.members = (await api('/api/members')).members;
    S.byId = Object.fromEntries(S.members.map(m => [m.id, m]));
  }
  return S.members;
}
function resetData() { S.cache.clear(); S.members = null; S.byId = null; }

// ---------- theme tokens for charts ----------
function T() {
  const cs = getComputedStyle(document.documentElement);
  const v = n => cs.getPropertyValue(n).trim();
  return {
    ink: v('--ink'), ink2: v('--ink-2'), muted: v('--muted'), line: v('--line'), line2: v('--line-2'), surface: v('--surface'), surface3: v('--surface-3'),
    brand: v('--brand'), good: v('--good'), bad: v('--bad'), warn: v('--warn'),
    seg: { Marketing: v('--seg-mkt'), HR: v('--seg-hr'), 'Business Owner': v('--seg-bo') },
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
  if (option.tooltip?.__rich) option.tooltip = boundTip(option.tooltip, el);
  c.setOption(option);
  if (onClick) c.on('click', onClick);
  CHARTS.push(c);
  return c;
}
addEventListener('resize', () => CHARTS.forEach(c => c.resize()));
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
      const w = dom.offsetWidth || size.contentSize[0], h = dom.offsetHeight || size.contentSize[1], vw = innerWidth, vh = innerHeight;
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
    axisPointer: { type: 'shadow', shadowStyle: { color: t.dark ? 'rgba(255,255,255,0.05)' : 'rgba(83,74,183,0.07)' } },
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

const ptsLabel = m => m.score != null ? `${fmt(m.score)} poin` : 'poin belum dihitung';
const NOEV_NOTE = 'Silent: tercatat ada di grup WhatsApp KULA, tetapi tidak pernah mengirim pesan dan tidak pernah tercatat hadir di event (WhatsApp s/d 7 Nov 2026, absensi s/d 30 Okt 2026). Member yang tidak pernah tercatat masuk grup dihitung terpisah.';
const NO_NAMES = 'Nama belum tersedia untuk angka ini. Poin dan kehadiran per orang baru bisa dihitung setelah export chat WhatsApp dan master absensi event diimpor.';
function ttMembers(list, key, opts = {}) {
  if (!admin()) return '';
  const total = opts.total;
  const head = total == null || total === list.length ? ''
    : list.length > total ? `<div class="tt-cov">Laporan: ${fmt(total)} orang. Hitungan ulang dari data mentah: <b>${list.length}</b> orang — laporan memakai basis member yang sudah onboard ke grup, aplikasi memakai semua member eligible.</div>`
    : `<div class="tt-cov">${list.length ? `<b>${list.length}</b> dari ${fmt(total)} orang sudah teridentifikasi namanya` : `0 dari ${fmt(total)} orang teridentifikasi`}</div>`;
  if (!list.length) return head + `<div class="tt-none">${opts.none || NO_NAMES}</div>`;
  const lab = opts.val || ptsLabel;
  const rows = [...list].sort(opts.sort || byScore).map(m => `<a class="tt-m" href="#/member/${m.id}"><span class="avatar av-${segCls(m.segment)}">${esc(initials(m.name))}</span><span class="nm"><span class="nm-t">${esc(m.name)}</span>${m.tier ? `<span class="tt-tier">${esc(m.tier)}</span>` : ''}</span><span class="sc ${m.score == null ? 'na' : ''}">${lab(m)}</span></a>`).join('');
  return `${head}<div class="tt-list">${rows}</div><a class="tt-all" data-group="${key}">Buka daftar lengkap (${list.length}) →</a>`;
}
// Hover popover for non-chart numbers (cards, progress bars, event cards). Same content and behaviour as chart tooltips.
function pop(title, value, sub, list, total, none) {
  if (!admin()) return '';
  const k = group(title, sub, list);
  Object.assign(GROUPS[k], { value, total, none });
  return `data-pop="${k}"`;
}
function ttHead(title, value, sub) {
  return `<div class="tt"><div class="tt-head"><span class="tt-title">${esc(title)}</span><span class="tt-val">${value}</span></div>${sub ? `<div class="tt-sub">${sub}</div>` : ''}`;
}

// ---------- shared components ----------
const avatar = (m, cls = '') => `<span class="avatar ${cls} av-${segCls(m.segment)}">${esc(initials(m.name))}</span>`;
const segChip = s => s ? `<span class="chip seg-${segCls(s)}"><span class="dot" style="background:currentColor"></span>${esc(s)}</span>` : '';
const tierChip = t => t ? `<span class="chip tier tier-${t}">${t === 'Champion' ? icon('star', 'i') : ''}${esc(t)}</span>` : '<span class="chip tier-none">Tier belum dihitung</span>';
function sectionHead(title, desc, right = '') {
  return `<div class="section-head"><div><h2>${title}</h2>${desc ? `<p class="section-desc">${desc}</p>` : ''}</div>${right}</div>`;
}
function pageHead(eyebrow, title, lead, right = '') {
  return `<div class="page-head"><div><div class="eyebrow">${eyebrow}</div><h1>${title}</h1>${lead ? `<p class="lead">${lead}</p>` : ''}</div>${right}</div>`;
}
function kpi({ label, value, unit = '', desc = '', ico = 'spark', delta = null, color = null, extra = '', pop: hover = '', info: inf = '' }) {
  const d = delta == null ? '' : `<span class="delta ${delta.dir}">${delta.dir === 'up' ? '▲' : delta.dir === 'down' ? '▼' : '•'} ${esc(delta.text)}</span>`;
  return `<div class="card kpi"><div class="kpi-label"><span class="kpi-ico" ${color ? `style="background:color-mix(in srgb,${color} 15%,transparent);color:${color}"` : ''}>${icon(ico)}</span>${esc(label)}${inf ? `<span style="margin-left:auto">${inf}</span>` : ''}</div>
    <div class="kpi-value num ${hover ? 'has-pop' : ''}" ${hover}>${value}${unit ? `<small>${unit}</small>` : ''}</div><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">${d}</div>
    <div class="kpi-desc" style="margin-top:6px">${desc}</div>${extra}</div>`;
}
function callout(html, kind = '', ic = 'info') { return `<div class="callout ${kind}">${icon(ic)}<div>${html}</div></div>`; }
function bar(value, max = 100, color = 'var(--brand)', thin = false) { return `<div class="bar ${thin ? 'thin' : ''}"><i style="width:${Math.max(0, Math.min(100, value / max * 100))}%;background:${color}"></i></div>`; }
function avatarStack(list, max = 6) {
  if (!admin() || !list?.length) return '';
  return `<div style="display:flex;align-items:center;gap:6px;margin-top:12px;flex-wrap:wrap">${list.slice(0, max).map(m => `<a href="#/member/${m.id}" title="${esc(m.name)}">${avatar(m, 'sm')}</a>`).join('')}${list.length > max ? `<a class="chip" data-group="${group('', '', list)}" style="cursor:pointer">+${list.length - max}</a>` : ''}</div>`;
}
function memberCard(m) {
  return `<a class="card click mcard" href="#/member/${m.id}">
    <div class="mcard-top">${avatar(m)}<div style="min-width:0"><div class="mcard-name">${esc(m.name)}</div><div class="mcard-role">${esc(m.role || '—')}${m.company ? ` · ${esc(m.company)}` : ''}</div></div></div>
    <div class="chips">${segChip(m.segment)}${tierChip(m.tier)}${m.churn ? '<span class="chip bad">Churn</span>' : ''}${m.contributor ? '<span class="chip good">Kontributor</span>' : ''}</div>
    <div class="mcard-stats"><div class="mstat"><b>${m.score ?? '—'}</b><span>Skor</span></div><div class="mstat"><b>${m.events ?? '—'}</b><span>Event</span></div><div class="mstat"><b>${m.wa ?? '—'}</b><span>Pesan WA</span></div></div></a>`;
}
function memberRow(m, right = '') {
  return `<a class="mrow" href="#/member/${m.id}">${avatar(m)}<div class="grow"><div class="mcard-name">${esc(m.name)}</div><div class="mcard-role">${esc(m.role || '—')}${m.company ? ` · ${esc(m.company)}` : ''}</div></div>${right || `<div style="text-align:right">${m.tier ? tierChip(m.tier) : segChip(m.segment)}${m.score != null ? `<div class="score num" style="margin-top:2px">${m.score}</div>` : ''}</div>`}</a>`;
}
function table(headers, rows, opts = {}) {
  const th = headers.map(h => `<th class="${h.r ? 'r' : ''}">${esc(h.t)}</th>`).join('');
  const tr = rows.map((r, i) => `<tr class="${opts.links?.[i] ? 'rowlink' : ''}" ${opts.links?.[i] ? `data-href="${opts.links[i]}"` : ''}>${r.map((c, j) => `<td class="${headers[j].r ? 'r num' : ''}">${c}</td>`).join('')}</tr>`).join('');
  return `<div class="tbl-wrap"><table class="tbl"><thead><tr>${th}</tr></thead><tbody>${tr}</tbody></table></div>`;
}
function empty(title, text, ic = 'info') { return `<div class="empty">${icon(ic, 'i')}<h3>${esc(title)}</h3><p>${text}</p></div>`; }
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), 2200); }

// ---------- drawer: every member behind a number ----------
function openDrawer(g) {
  const d = $('#drawer');
  const render = q => {
    const ql = (q || '').toLowerCase();
    const list = [...g.list].sort(byScore).filter(m => !ql || `${m.name} ${m.company} ${m.role}`.toLowerCase().includes(ql));
    $('#drawer-list').innerHTML = list.length ? list.map(m => memberRow(m, g.right ? g.right(m) : '')).join('')
      : `<div class="empty" style="margin:12px">${icon('info', 'i')}<p>${g.list.length ? 'Tidak ada yang cocok dengan pencarian.' : esc(g.none || NO_NAMES)}</p></div>`;
    $('#drawer-list').scrollTop = 0; drawerPos();
  };
  d.innerHTML = `<div class="drawer-head"><div class="row"><div style="flex:1;min-width:0"><div class="eyebrow">${g.list.length} member</div><h2 style="font-size:18px">${esc(g.title || 'Daftar member')}</h2>${g.sub ? `<p class="section-desc">${esc(g.sub)}</p>` : ''}</div>
    <button class="icon-btn" id="drawer-close" aria-label="Tutup">${icon('x')}</button></div><input class="input" id="drawer-q" placeholder="Cari nama, perusahaan, atau role…"></div><div class="drawer-body" id="drawer-list"></div>
    <div class="drawer-nav"><span id="drawer-pos" class="kpi-desc"></span><div class="drawer-btns">
      <button class="icon-btn" data-scroll="top" title="Paling atas">${icon('top')}</button><button class="icon-btn" data-scroll="up" title="Naik">${icon('up')}</button>
      <button class="icon-btn" data-scroll="down" title="Turun">${icon('down')}</button><button class="icon-btn" data-scroll="bottom" title="Paling bawah">${icon('bottom')}</button></div></div>`;
  render('');
  $('#drawer-q').addEventListener('input', e => render(e.target.value));
  $('#drawer-list').addEventListener('scroll', drawerPos, { passive: true });
  $$('[data-scroll]', d).forEach(b => b.onclick = () => {
    const l = $('#drawer-list'), step = l.clientHeight * 0.85;
    l.scrollTo({ top: { top: 0, up: l.scrollTop - step, down: l.scrollTop + step, bottom: l.scrollHeight }[b.dataset.scroll], behavior: 'smooth' });
  });
  $('#drawer-close').onclick = closeDrawer;
  d.classList.add('open'); d.setAttribute('aria-hidden', 'false'); $('#drawer-backdrop').classList.add('open');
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
  const r = el.getBoundingClientRect(), w = POP.offsetWidth, h = POP.offsetHeight;
  let x = r.right + 12, y = r.top + r.height / 2 - h / 2;
  if (x + w > innerWidth - 8) x = r.left - w - 12;
  if (x < 8) { x = Math.max(8, Math.min(r.left + r.width / 2 - w / 2, innerWidth - w - 8)); y = r.bottom + 10 + h < innerHeight ? r.bottom + 10 : r.top - h - 10; }
  POP.style.left = `${x}px`; POP.style.top = `${Math.max(8, Math.min(y, innerHeight - h - 8))}px`;
}
const INFO = {};
let iseq = 0;
function info(title, html) { const k = `i${++iseq}`; INFO[k] = { title, html }; return `<button class="info-btn" data-info="${k}" aria-label="Penjelasan ${esc(title)}">i</button>`; }
function showInfo(el) {
  const it = INFO[el.dataset.info]; if (!it) return;
  clearTimeout(popHide); popFor = el;
  POP.innerHTML = `<div class="tt"><div class="tt-title" style="color:var(--brand-ink);margin-bottom:6px">${esc(it.title)}</div><div class="info-body">${it.html}</div></div>`;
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
function closeDrawer() { $('#drawer').classList.remove('open'); $('#drawer').setAttribute('aria-hidden', 'true'); $('#drawer-backdrop').classList.remove('open'); }
$('#drawer-backdrop').onclick = closeDrawer;
addEventListener('keydown', e => { if (e.key === 'Escape') { if (MODAL.classList.contains('open')) { closeModal(); return; } closeDrawer(); hidePopNow(); } });
document.addEventListener('click', e => {
  const info = e.target.closest('[data-info]');
  if (info) { e.preventDefault(); e.stopPropagation(); showInfo(info); POP.dataset.pinned = '1'; return; }
  if (POP.dataset.pinned && !e.target.closest('.pop')) hidePopNow();
  const pp = e.target.closest('[data-pop]');
  // a number with a popover opens its full list, even when it sits inside a clickable card link
  const pa = e.target.closest('a');
  if (pp && GROUPS[pp.dataset.pop] && (!pa || pa.contains(pp))) { e.preventDefault(); hidePopNow(); openDrawer(GROUPS[pp.dataset.pop]); return; }
  const g = e.target.closest('[data-group]');
  if (g && GROUPS[g.dataset.group]) { e.preventDefault(); openDrawer(GROUPS[g.dataset.group]); return; }
  const same = e.target.closest('[data-same]');
  if (same && S.members) {
    const [field, value] = JSON.parse(same.dataset.same);
    openDrawer({ title: value, sub: `Semua member dengan ${same.dataset.label || field} yang sama.`, list: S.members.filter(m => Array.isArray(m[field]) ? m[field].includes(value) : m[field] === value) });
    return;
  }
  const row = e.target.closest('tr[data-href]');
  if (row) location.hash = row.dataset.href;
});

// label for icon-only buttons (floats above everything, never clipped by the sidebar)
const TIP = Object.assign(document.createElement('div'), { className: 'tip' });
document.body.appendChild(TIP);
document.addEventListener('mouseover', e => {
  const el = e.target.closest('[data-tip]');
  if (!el) { TIP.classList.remove('show'); return; }
  TIP.textContent = el.dataset.tip; TIP.classList.add('show');
  const r = el.getBoundingClientRect(), w = TIP.offsetWidth;
  TIP.style.left = `${Math.max(8, Math.min(r.left + r.width / 2 - w / 2, innerWidth - w - 8))}px`; TIP.style.top = `${r.bottom + 8}px`;
});
document.addEventListener('click', () => TIP.classList.remove('show'));

// ---------- navigation ----------
const ROUTES = [
  { id: 'overview', label: 'Ringkasan', icon: 'home', group: 'Analitik', client: true },
  { id: 'members', label: 'Anggota', icon: 'users', group: 'Analitik' },
  { id: 'activate', label: 'Perlu Diaktifkan', icon: 'rocket', group: 'Analitik' },
  { id: 'tiers', label: 'Tier & Engagement', icon: 'layers', group: 'Analitik' },
  { id: 'segments', label: 'Segmen', icon: 'pie', group: 'Analitik', client: true },
  { id: 'conversations', label: 'Percakapan WhatsApp', icon: 'chat', group: 'Analitik' },
  { id: 'events', label: 'Event', icon: 'calendar', group: 'Analitik', client: true },
  { id: 'actions', label: 'Action Center', icon: 'check', group: 'Operasional' },
  { id: 'data', label: 'Data & Sumber', icon: 'database', group: 'Operasional' },
  { id: 'users', label: 'Pengguna', icon: 'user', group: 'Operasional' },
  { id: 'method', label: 'Metodologi & Catatan', icon: 'book', group: 'Referensi', client: true },
];
function parseHash() { const p = location.hash.replace(/^#\/?/, '').split('/'); return { page: p[0] || 'overview', arg: p[1] ? decodeURIComponent(p[1]) : null }; }
function renderNav(active) {
  let html = '', grp = '';
  for (const r of ROUTES.filter(r => admin() || r.client)) {
    if (r.group !== grp) { grp = r.group; html += `<div class="nav-group">${grp}</div>`; }
    const on = active === r.id || (active === 'member' && r.id === 'members') || ((active === 'event' || active === 'ev') && r.id === 'events');
    const cnt = r.id === 'actions' ? S.openActions : r.id === 'activate' ? S.noevCount : null;
    html += `<a class="nav-item ${on ? 'active' : ''}" href="#/${r.id}">${icon(r.icon)}<span>${r.label}</span>${cnt ? `<span class="count">${cnt}</span>` : ''}</a>`;
  }
  if (admin()) html += `<div class="nav-group">Pintasan</div><div class="shortcut-grid">${SHORTCUTS.map((x, i) => `<button class="sc-btn" data-shortcut="${i}" data-tip="${esc(x.label)}" aria-label="${esc(x.label)}">${icon(x.icon)}</button>`).join('')}<button class="sc-btn" data-palette="1" data-tip="Cari member & pintasan (Ctrl+K)" aria-label="Cari">${icon('search')}</button></div>`;
  $('#nav').innerHTML = html;
  $('#sidebar-foot').innerHTML = `<div class="user-box"><span class="avatar sm" style="background:var(--brand)">${esc(initials(S.user?.display_name || S.user?.username || ''))}</span><div style="min-width:0;flex:1"><div class="mcard-name" style="font-size:13px">${esc(S.user?.display_name || '')}</div><div class="kpi-desc">${S.user?.role === 'admin' ? 'Admin' : 'Client'} · ${esc(S.user?.username || '')}</div></div><button class="icon-btn" id="logout-btn" data-tip="Keluar" aria-label="Keluar">${icon('out')}</button></div>
    <div style="margin-top:10px">Versi ${esc(S.meta?.version || '')} · ${admin() ? 'tampilan Admin' : 'tampilan Client'}</div>`;
  $('#logout-btn').onclick = async () => { try { await api('/api/logout', { method: 'POST' }); } catch (e) {} location.hash = ''; location.reload(); };
}
function setCrumbs(parts) {
  $('#crumbs').innerHTML = parts.map((p, i) => i === parts.length - 1 ? `<b>${esc(p[0])}</b>` : `<a href="${p[1]}">${esc(p[0])}</a>${icon('right', 'i')}`).join('');
}

async function route() {
  const { page, arg } = parseHash();
  const r = ROUTES.find(x => x.id === page);
  closeDrawer(); POP.classList.remove('show'); popFor = null;
  if (!admin() && !(r?.client) && page !== 'event' && page !== 'ev') { location.hash = '#/overview'; return; }
  renderNav(page);
  disposeCharts(); GROUPS = {};
  $('#sidebar').classList.remove('open');
  const view = $('#view');
  view.innerHTML = '<div class="skeleton"></div><div class="grid g4" style="margin-top:16px"><div class="skeleton"></div><div class="skeleton"></div><div class="skeleton"></div><div class="skeleton"></div></div>';
  try {
    const fn = { overview: pageOverview, members: pageMembers, activate: pageActivate, conversations: pageConversations, member: pageMember, tiers: pageTiers, segments: pageSegments, events: pageEvents, event: pageEvent, ev: pageAppEvent, actions: pageActions, data: pageData, users: pageUsers, method: pageMethod }[page] || pageOverview;
    await fn(view, arg);
    scrollTo({ top: 0 });
  } catch (err) {
    view.innerHTML = empty('Halaman tidak bisa dimuat', esc(err.message), 'alert');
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
  D1: ['Partisipasi event', 'Persentase member aktif yang pernah hadir minimal satu event.'],
  D2: ['Interaksi WhatsApp', 'Persentase member aktif yang pernah mengirim minimal satu pesan di grup WhatsApp.'],
  D3: ['Retensi', 'Persentase member yang masih bertahan dari semua yang pernah onboard (tidak churn).'],
  D4: ['Keterlibatan berulang', 'Dari member yang pernah hadir event, persentase yang hadir dua kali atau lebih.'],
};

async function pageOverview(view) {
  const o = await api('/api/overview');
  const r = o.report;
  if (!r) { view.innerHTML = empty('Belum ada laporan bulanan', 'Tambahkan file laporan di data/reports/.'); return; }
  const ms = await members();
  const acts = admin() ? (await api('/api/actions')).actions : [];
  const evs = (await api('/api/events')).events;
  const K = known(ms);
  S.openActions = acts.filter(a => !['Selesai', 'Dibatalkan'].includes(a.status)).length; renderNav('overview');
  setCrumbs([['Ringkasan', '#/overview']]);
  const c = r.chs, delta = +(c.value - c.prev).toFixed(1);
  const d3 = r.dimensions.find(d => d.key === 'D3');
  const tiersTotal = r.tiers.reduce((s, t) => s + t.Marketing + t.HR + t['Business Owner'], 0);
  const engagedPlus = r.tiers.filter(t => ['Champion', 'Contributor', 'Engaged'].includes(t.name)).reduce((s, t) => s + t.Marketing + t.HR + t['Business Owner'], 0);
  const period = r.period;
  const ma = Object.fromEntries(r.month_activity.map(x => [x.label, x]));
  const churnNow = (o.churned || []).filter(x => x.date.startsWith(period)).map(x => S.byId?.[x.id] || { id: x.id, name: x.name, segment: x.segment });
  const regNow = ms.filter(m => m.join_month === period);
  S.noevCount = K.noev.length || null; renderNav('overview');
  const IX = overviewInfo(r, o, K, ma, regNow, churnNow, tiersTotal, engagedPlus, ms, evs);

  view.innerHTML = `
  ${pageHead(`Laporan ${esc(r.label)}`, 'Ringkasan Komunitas KULA', admin() ? `Kondisi komunitas KULA by Mekari periode ${esc(r.label)}: seberapa sehat, seberapa aktif, dan siapa saja yang perlu diperhatikan. Data dihitung hingga akhir bulan.` : `Kondisi komunitas KULA by Mekari periode ${esc(r.label)} yang dikelola Communiverse: kesehatan komunitas, pertumbuhan member, keterlibatan per segmen, dan performa event.`)}

  <div class="hero">
    <div><div id="g-chs" style="height:230px"></div></div>
    <div>
      <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><span class="status-chip">${icon('heart')}${esc(c.status)}</span><span class="delta ${delta >= 0 ? 'up' : 'down'}">${delta >= 0 ? '▲' : '▼'} ${delta >= 0 ? '+' : ''}${delta} poin vs ${esc(r.prev_label)}</span></div>
      <h2 style="margin-top:12px;font-size:22px;display:flex;align-items:center;gap:8px">Community Health Score ${info('Community Health Score', IX.chs)}</h2>
      <p class="lead" style="margin-top:6px">Skor 0–100 yang merangkum empat hal: <strong>partisipasi event, interaksi WhatsApp, retensi, dan keterlibatan berulang</strong>. Bulan ini: ${esc(c.desc)}.</p>
      <div class="grid g3" style="margin-top:18px">
        <div class="card flat" style="padding:14px 16px"><div class="kpi-desc card-i">Engagement Rate ${info('Engagement Rate', IX.er)}</div><div style="font-size:24px;font-weight:800" class="num has-pop" ${pop('Engagement Rate', `${r.er.value}%`, 'Member aktif yang pernah kirim pesan WA atau hadir event.', K.union, r.er.num)}>${r.er.value}%</div><div class="kpi-desc">${r.er.num} dari ${r.er.den} member aktif pernah aktif di WA atau event</div></div>
        <div class="card flat" style="padding:14px 16px"><div class="kpi-desc card-i">Member aktif ${info('Member aktif', IX.active)}</div><div style="font-size:24px;font-weight:800" class="num has-pop" ${pop('Member aktif', fmt(r.segment_total.now), `Laporan memakai base ${r.segment_total.now} member aktif; database registrasi mencatat ${K.active.length} member eligible yang belum churn.`, K.active)}>${fmt(r.segment_total.now)}</div><div class="kpi-desc">Naik dari ${r.segment_total.prev} di ${esc(r.prev_label)}</div></div>
        <div class="card flat" style="padding:14px 16px"><div class="kpi-desc card-i">Retensi ${info('Retensi', IX.ret)}</div><div style="font-size:24px;font-weight:800" class="num has-pop" ${pop('Tidak bertahan (churn)', `${K.churn.length} orang`, 'Retensi dihitung dari member yang tidak churn. Ini daftar yang keluar.', K.churn)}>${d3.value}%</div><div class="kpi-desc">${esc(d3.detail[0])}</div></div>
      </div>
      <a class="link" href="#/method" style="margin-top:14px">Cara skor ini dihitung ${icon('right')}</a>
    </div>
  </div>

  <section class="section">
    ${sectionHead(`Aktivitas ${BULAN_FULL[+period.slice(5) - 1]}`, 'Apa yang terjadi selama bulan ini saja.')}
    <div class="grid g4">
      ${kpi({ label: 'Member baru', info: info('Member baru', IX.month['Member baru']), value: ma['Member baru']?.value ?? '—', pop: pop('Registrasi eligible bulan ini', fmt(regNow.length), `Laporan mencatat ${ma['Member baru']?.value} member baru onboard; database mencatat ${regNow.length} registrasi eligible bulan ini.`, regNow), ico: 'users', color: 'var(--good)', desc: esc((ma['Member baru']?.detail || []).join(' · ')), extra: admin() && regNow.length ? `<div class="kpi-desc" style="margin-top:10px">${regNow.length} registrasi eligible bulan ini di database:</div>${avatarStack(regNow)}` : '' })}
      ${kpi({ label: 'Churn', info: info('Churn', IX.month['Churn']), value: ma['Churn']?.value ?? '—', pop: pop('Churn bulan ini', fmt(churnNow.length), 'Member yang keluar dari komunitas bulan ini.', churnNow, ma['Churn']?.value), ico: 'out', color: 'var(--bad)', desc: esc((ma['Churn']?.detail || []).join(' · ')), extra: avatarStack(churnNow) })}
      ${kpi({ label: 'Member kirim pesan', info: info('Member kirim pesan', IX.month['Member kirim pesan']), value: ma['Member kirim pesan']?.value ?? '—', pop: pop('Member kirim pesan bulan ini', ma['Member kirim pesan']?.value, 'Pengirim pesan WhatsApp bulan ini.', [], ma['Member kirim pesan']?.value, 'Daftar pengirim per bulan baru tersedia setelah export chat WhatsApp diimpor ke Data & Sumber.'), ico: 'chat', desc: esc((ma['Member kirim pesan']?.detail || []).join(' · ')) })}
      ${kpi({ label: 'Member hadir event', info: info('Member hadir event', IX.month['Member hadir event']), value: ma['Member hadir event']?.value ?? '—', pop: pop('Member hadir event bulan ini', ma['Member hadir event']?.value, 'Yang teridentifikasi: kontributor event bulan ini.', evs.filter(e => e.date.startsWith(period)).flatMap(eventPeople), ma['Member hadir event']?.value), ico: 'calendar', color: 'var(--warn)', desc: esc((ma['Member hadir event']?.detail || []).join(' · ')) })}
    </div>
  </section>

  <section class="section">
    ${sectionHead('Empat Dimensi Kesehatan', 'Community Health Score adalah gabungan berbobot dari empat dimensi berikut. Semakin tinggi persentasenya, semakin sehat komunitas.', `<a class="link" href="#/method">Lihat rumus ${icon('right')}</a>`)}
    <div class="grid g4">${r.dimensions.map(d => `<div class="card dim-card">
      <div class="dim-top"><span class="dim-key">${d.key} · ${esc(DIM_TEXT[d.key]?.[0] || d.name)}</span>${info(`${d.key} · ${DIM_TEXT[d.key]?.[0] || d.name}`, IX.dim[d.key])}</div>
      <div class="dim-mid"><div class="dim-val num has-pop" style="color:${d.color}" ${dimPop(d, K)}>${d.value}%</div><span class="weight-chip">Bobot ${Math.round(d.weight * 100)}%</span></div>${bar(d.value, 100, d.color)}
      <p>${esc(DIM_TEXT[d.key]?.[1] || '')}</p><div class="kpi-desc dim-detail" style="margin-top:8px">${d.detail.map(x => `<div>${esc(x)}</div>`).join('')}</div></div>`).join('')}</div>
  </section>

  <section class="section">
    ${sectionHead('Distribusi Tier Member', `Tier menunjukkan tingkat komitmen member berdasarkan poin aktivitas. Tugas Communiverse adalah menggerakkan member dari Passive menuju Champion. Saat ini ${engagedPlus} member (${pct(engagedPlus, tiersTotal)}) sudah di tier Engaged ke atas.`, admin() ? `<a class="link" href="#/tiers">Detail tier ${icon('right')}</a>` : '')}
    <div class="grid g-side">
      <div class="card"><div class="card-head"><div><div class="card-title">Jumlah member per tier dan segmen</div><div class="card-sub">Total ${fmt(tiersTotal)} member aktif</div></div>${info('Distribusi tier', IX.tiers)}</div><div id="c-tiers" class="chart"></div>
        <div class="legend">${SEGMENTS.map(s => `<span><i style="background:${T().seg[s]}"></i>${s}</span>`).join('')}</div></div>
      <div class="card"><div class="card-head"><div><div class="card-title">Perubahan dibanding ${esc(r.prev_label)}</div><div class="card-sub">Selisih jumlah member di setiap tier</div></div>${info('Perubahan tier', IX.shift)}</div>
        ${r.tiers.map(t => { const now = t.Marketing + t.HR + t['Business Owner'], d = now - t.prev; return `<div class="mrow" style="cursor:default" ${pop(`Tier ${t.name}`, fmt(now), `${t.criteria} poin · ${esc(r.prev_label)}: ${t.prev}`, ms.filter(m => m.tier === t.name), now)}><div class="grow">${tierChip(t.name)}<div class="kpi-desc" style="margin-top:4px">${esc(t.criteria)} poin</div></div><div class="num" style="font-weight:700;color:var(--muted)">${t.prev} → <span style="color:var(--ink)">${now}</span></div><span class="delta ${d > 0 ? (t.name === 'Passive' ? 'down' : 'up') : d < 0 ? (t.name === 'Passive' ? 'up' : 'down') : 'flat'}" style="min-width:52px;justify-content:center">${d > 0 ? '+' : ''}${d}</span></div>`; }).join('')}
      </div>
    </div>
    ${admin() ? `<h3 style="margin:24px 0 12px">Champion &amp; Contributor bulan ini</h3><div class="grid g4">${r.top_members.map(t => { const m = S.byId?.[t.id] || { id: t.id, name: t.name, segment: t.segment }; return t.id ? memberCard({ ...m, tier: t.tier, score: t.score, events: t.events, wa: t.wa }) : ''; }).join('')}</div>` : ''}
  </section>

  ${o.history ? `<section class="section">
    ${sectionHead(`Tren April–Oktober 2026 ${info('Tren bulanan', 'Angka diambil dari 7 deck Monthly Meeting (April–Oktober). Bulan yang slide-nya tidak diperbarui (salinan bulan sebelumnya) tidak digambar agar tren tidak menyesatkan; daftar lengkapnya ada di Metodologi &amp; Catatan.')}`, 'Perkembangan kesehatan dan jumlah member dari bulan ke bulan, sesuai laporan bulanan.')}
    <div class="grid g2">
      <div class="card"><div class="card-head"><div><div class="card-title">Community Health Score</div><div class="card-sub">Skor per bulan (0–100)</div></div></div><div id="c-trend-chs" class="chart short"></div></div>
      <div class="card"><div class="card-head"><div><div class="card-title">Jumlah member</div><div class="card-sub">Member existing dan pendaftar eligible per bulan</div></div></div><div id="c-trend-mem" class="chart short"></div><div class="legend"><span><i style="background:${T().brand}"></i>Existing member</span><span><i style="background:${T().tier[3]}"></i>Eligible</span></div></div>
    </div>
    <div class="card" style="margin-top:16px"><div class="card-head"><div><div class="card-title">Komposisi tier per bulan</div><div class="card-sub">Persentase member di setiap tier</div></div></div><div id="c-trend-tier" class="chart"></div><div class="legend">${TIERS.map((x, i) => `<span><i style="background:${T().tier[i]}"></i>${x}</span>`).join('')}</div></div>
  </section>` : ''}

  <section class="section">
    ${sectionHead('Pertumbuhan Member', admin() ? 'Jumlah pendaftar yang lolos seleksi (eligible) per bulan, berdasarkan tanggal registrasi di database.' : 'Jumlah member yang onboard per bulan, sesuai laporan bulanan.')}
    <div class="card"><div class="card-head"><div><div class="card-title">${admin() ? 'Registrasi eligible per bulan' : 'Member onboard per bulan'}</div><div class="card-sub">Dipisah per segmen</div></div>${info('Pertumbuhan member', IX.growth)}</div><div id="c-growth" class="chart"></div><div class="legend">${SEGMENTS.map(s => `<span><i style="background:${T().seg[s]}"></i>${s}</span>`).join('')}</div></div>
    ${o.targets ? `<h3 style="margin:24px 0 12px">Pencapaian target Juli–November</h3><div class="grid g4">${o.targets.items.map(x => { const p = x.actual / x.target * 100; return `<div class="card"><div class="kpi-label card-i">${icon('target')}${esc(x.name)}${info(x.name, IX.target(x))}</div><div class="kpi-value num has-pop" ${targetPop(x, ms, evs)}>${fmt(x.actual)}<small>/ ${fmt(x.target)}</small></div>${bar(p, 100, p >= 100 ? 'var(--good)' : 'var(--brand)')}<div class="meter-row"><span>${p >= 100 ? 'Target tercapai' : 'Menuju target'}</span><span>${Math.round(p)}%</span></div></div>`; }).join('')}</div><p class="kpi-desc" style="margin-top:8px">Sumber: PDF Monthly Meeting Oktober, halaman ${o.targets.page}.</p>` : ''}
  </section>

  <section class="section">
    ${sectionHead('Kondisi per Segmen', 'KULA dikelola dalam tiga segmen profesional, masing-masing dengan Community Officer sendiri.', `<a class="link" href="#/segments">Bandingkan segmen ${icon('right')}</a>`)}
    <div class="grid g3">${r.segments.map(s => segmentCard(s, ms)).join('')}</div>
  </section>

  <section class="section">
    ${sectionHead(`Event ${esc(r.label)}`, 'Event yang diselenggarakan bulan ini dan tingkat kehadirannya.', `<a class="link" href="#/events">Semua event ${icon('right')}</a>`)}
    <div class="grid g3">${evs.filter(e => e.date.startsWith(period)).map(eventCard).join('')}</div>
  </section>

  ${admin() ? `<section class="section">
    ${sectionHead(`Prioritas Tindak Lanjut ${info('Prioritas tindak lanjut', IX.prio)}`, 'Member yang paling berdampak jika dihubungi sekarang. Disusun otomatis dari data, statusnya dikelola di Action Center.', `<a class="link" href="#/actions">Buka Action Center ${icon('right')}</a>`)}
    <div class="grid g3">${acts.filter(a => a.priority === 'Tinggi' && !['Selesai', 'Dibatalkan'].includes(a.status)).slice(0, 6).map(a => actionMini(a)).join('') || empty('Tidak ada prioritas terbuka', 'Semua aksi prioritas tinggi sudah ditangani.')}</div>
  </section>

  <section class="section">
    ${sectionHead(`Siapa yang Keluar dari Komunitas ${info('Churn', IX.churn)}`, `${o.churned.length} member tercatat churn sejak awal. Klik nama untuk melihat riwayat, tier terakhir, dan apakah sudah ditindaklanjuti.`)}
    <div class="card" style="padding:8px"><div class="grid g3" style="gap:0">${[...o.churned].sort((a, b) => b.date.localeCompare(a.date)).map(x => { const m = S.byId?.[x.id] || { id: x.id, name: x.name, segment: x.segment }; return x.id ? memberRow(m, `<div style="text-align:right"><span class="chip bad">${tgl(x.date)}</span><div class="kpi-desc" style="margin-top:3px">${esc(x.segment || '')}</div></div>`) : ''; }).join('')}</div></div>
  </section>` : ''}

  <section class="section">
    ${sectionHead('Sumber Data Laporan Ini', '')}
    ${callout(`<strong>Dari mana angka-angka ini?</strong> Angka kesehatan, tier, dan event diambil dari laporan bulanan KULA (${esc(r.source)}). Daftar churn, kontributor, dan target berasal dari PDF Monthly Meeting Oktober. Profil member berasal dari database registrasi (Google Form, Eligibility = TRUE). Penjelasan lengkap definisi, rumus, dan catatan tim ada di halaman <a class="link" href="#/method">Metodologi &amp; Catatan</a>.`)}
  </section>`;

  // CHS gauge
  const t = T();
  mountChart($('#g-chs'), { series: [{ type: 'gauge', startAngle: 210, endAngle: -30, min: 0, max: 100, radius: '95%', center: ['50%', '58%'],
    progress: { show: true, width: 18, roundCap: true, itemStyle: { color: t.brand } }, axisLine: { roundCap: true, lineStyle: { width: 18, color: [[1, t.surface3]] } },
    axisTick: { show: false }, splitLine: { show: false }, axisLabel: { show: false }, pointer: { show: false }, anchor: { show: false },
    title: { offsetCenter: [0, '42%'], color: t.muted, fontSize: 12, fontWeight: 600 },
    detail: { offsetCenter: [0, '-2%'], valueAnimation: true, formatter: v => `${v}`, color: t.ink, fontSize: 52, fontWeight: 800, fontFamily: 'Plus Jakarta Sans' },
    data: [{ value: c.value, name: 'dari 100' }] }],
    tooltip: richTooltip(() => `<div class="tt"><div class="tt-title" style="margin-bottom:6px">Community Health Score ${c.value}</div>${r.dimensions.map(d => `<div class="tt-row"><span><i class="tt-key" style="background:${d.color}"></i>${d.key} ${esc(DIM_TEXT[d.key]?.[0] || '')}</span><b>${(d.value * d.weight).toFixed(1)}</b></div>`).join('')}<div class="tt-sub" style="margin-top:6px">Arahkan kursor ke angka tiap dimensi di bawah untuk melihat siapa orangnya.</div></div>`) });

  tierChart($('#c-tiers'), r, ms);
  growthChart($('#c-growth'), ms, o.monthly_growth);
  if (o.history) trendCharts(o.history, o.monthly_people);
}

function trendCharts(h, people) {
  const t = T(), M = h.months, labels = M.map(m => m.label), trendKeys = {};
  const flagTip = m => m.flags?.length ? `<div class="tt-cov">${m.flags.map(esc).join('<br>')}</div>` : '';
  mountChart($('#c-trend-chs'), baseOpt({ grid: { left: 8, right: 24, top: 24, bottom: 8, containLabel: true },
    tooltip: richTooltip(ps => { const m = M[(Array.isArray(ps) ? ps[0] : ps).dataIndex]; return ttHead(m.label, m.chs ?? 'tidak tercatat', `Sumber: ${esc(m.file)}, hal. ${m.chs_page}`) + flagTip(m) + `<div class="tt-none">Skor ini gabungan empat dimensi, bukan hitungan orang. Siapa di balik tiap dimensi ada di kartu D1–D4 dan grafik komposisi tier di bawah.</div></div>`; }, 'axis'),
    xAxis: axisCat(labels), yAxis: axisVal({ min: 50, max: 70 }),
    series: [{ type: 'line', connectNulls: false, symbolSize: 9, lineStyle: { width: 2, color: t.brand }, itemStyle: { color: t.brand }, label: { show: true, position: 'top', color: t.ink, fontWeight: 700 }, data: M.map(m => m.chs) }] }));
  mountChart($('#c-trend-mem'), baseOpt({ grid: { left: 8, right: 24, top: 24, bottom: 8, containLabel: true },
    tooltip: richTooltip(ps => { const m = M[(Array.isArray(ps) ? ps[0] : ps).dataIndex]; const l = (people?.[m.period]?.registered || []).map(i => S.byId?.[i]).filter(Boolean); const k = trendKeys[`reg${m.period}`] ||= group(`Member s/d ${m.label}`, 'Eligible, terdaftar s/d akhir bulan, belum churn.', l); return ttHead(m.label, `${m.existing} member`, `Eligible ${m.eligible} · churn ${m.churned} · retensi ${m.retention_pct}%<br>Sumber: ${esc(m.file)}, hal. ${m.key_page}`) + flagTip(m) + (admin() ? `<div class="tt-sub" style="margin-top:8px">Member eligible terdaftar s/d akhir bulan (database)</div>${ttMembers(l, k)}` : '') + '</div>'; }, 'axis'),
    xAxis: axisCat(labels), yAxis: axisVal({ min: 250 }),
    series: [{ name: 'Existing', type: 'line', symbolSize: 8, lineStyle: { width: 2, color: t.brand }, itemStyle: { color: t.brand }, label: { show: true, position: 'top', color: t.ink, fontWeight: 700 }, data: M.map(m => m.existing) },
      { name: 'Eligible', type: 'line', symbolSize: 6, lineStyle: { width: 2, color: t.tier[3], type: 'dashed' }, itemStyle: { color: t.tier[3] }, data: M.map(m => m.eligible) }] }));
  const valid = M.filter(m => m.tiers_valid !== false);
  mountChart($('#c-trend-tier'), baseOpt({
    tooltip: richTooltip(p => { const m = valid[p.dataIndex], tot = m.tiers.reduce((a, b) => a + b, 0), tier = p.seriesName, i = TIERS.indexOf(tier);
      const l = (people?.[m.period]?.tiers?.[tier] || []).map(x => S.byId?.[x]).filter(Boolean);
      const k = trendKeys[`${m.period}${tier}`] ||= group(`${tier} · ${m.label}`, 'Tier dihitung dari poin kumulatif s/d akhir bulan (data mentah).', l);
      return ttHead(`${tier} · ${m.label}`, `${m.tiers[i]} (${pct(m.tiers[i], tot)})`, `Laporan ${m.label}: ${m.tiers[i]} dari ${tot} member · hal. ${m.tiers_page}`) + flagTip(m) + (admin() ? `<div class="tt-sub" style="margin-top:8px">Hitung ulang dari data mentah, akhir ${m.label}</div>${ttMembers(l, k)}` : '') + '</div>'; }),
    xAxis: axisCat(valid.map(m => m.label)), yAxis: axisVal({ max: 100, axisLabel: { formatter: '{value}%', color: t.muted } }),
    series: TIERS.map((x, i) => ({ name: x, type: 'bar', stack: 'tier', barMaxWidth: 48, itemStyle: { color: t.tier[i], borderColor: t.surface, borderWidth: 1 }, data: valid.map(m => +(m.tiers[i] / m.tiers.reduce((a, b) => a + b, 0) * 100).toFixed(1)) })).reverse() }),
    p => { const k = trendKeys[`${valid[p.dataIndex].period}${p.seriesName}`]; if (admin() && k) openDrawer(GROUPS[k]); });
}

function dimPop(d, K) {
  const n = d.detail.join(' ').match(/\d[\d,]*/)?.[0]?.replace(',', '');
  const map = {
    D1: ['Pernah hadir ≥1 event', K.ev1, 'Member aktif yang pernah hadir minimal satu event.'],
    D2: ['Pernah kirim pesan WA', K.wa, 'Member aktif yang pernah mengirim pesan di grup.'],
    D3: ['Tidak bertahan (churn)', K.churn, 'Retensi = 1 − churn. Ini daftar member yang keluar.'],
    D4: ['Hadir ≥2 event', K.ev2, 'Member yang hadir dua kali atau lebih.'],
  }[d.key];
  if (!map) return '';
  return pop(map[0], d.key === 'D3' ? `${K.churn.length} orang` : `${n ? fmt(+n) : ''} orang`, map[2], map[1], d.key === 'D3' ? undefined : (n ? +n : undefined));
}
function targetPop(x, ms, evs) {
  if (/contrib/i.test(x.name)) return pop(x.name, `${x.actual} / ${x.target}`, 'Member yang pernah menjadi MC, speaker, atau moderator.', ms.filter(m => m.contributor), x.actual);
  if (/growth/i.test(x.name)) { const l = ms.filter(m => m.join_month >= '2026-07' && m.join_month <= '2026-11'); return pop(x.name, `${x.actual} / ${x.target}`, `Target menghitung member onboard Jul–Nov; database mencatat ${l.length} registrasi eligible di periode yang sama.`, l); }
  if (/participant/i.test(x.name)) return pop(x.name, `${x.actual} / ${x.target}`, 'Peserta event Jul–Nov yang teridentifikasi (kontributor).', evs.filter(e => e.date >= '2026-07').flatMap(eventPeople), x.actual);
  return pop(x.name, `${fmt(x.actual)} / ${fmt(x.target)}`, 'Jumlah interaksi (pesan) di grup WhatsApp.', [], undefined, 'Angka ini menghitung pesan, bukan orang. Rincian per pengirim tersedia setelah export chat WhatsApp diimpor.');
}

function segmentCard(s, ms) {
  const t = T(); const col = t.seg[s.name];
  const list = ms.filter(m => m.segment === s.name && !m.churn);
  const K = known(ms, s.name);
  const act = Math.round(s.now);
  const est = v => Math.round(act * v / 100);
  const g = admin() ? group(`Segmen ${s.name}`, 'Member eligible yang belum tercatat churn.', list) : null;
  return `<div class="card segcard" style="--c:${col}"><div class="card-head"><div><div class="card-title">${esc(s.name)}</div><div class="card-sub">${s.share}% dari member aktif</div></div><div style="display:flex;gap:6px;align-items:center">${segChip(s.name)}${segInfo(s)}</div></div>
    <div class="big num">${fmt(s.now)}</div><div class="kpi-desc">member aktif · <span style="color:var(--good);font-weight:700">+${s.new} baru</span> · <span style="color:var(--bad);font-weight:700">−${s.churn} churn</span> bulan ini</div>
    <div class="stat-list">
      <div class="has-pop" ${pop(`${s.name} · pernah hadir event`, `${s.event_pct}%`, `Sekitar ${est(s.event_pct)} dari ${act} member aktif.`, K.ev1, est(s.event_pct))}><div class="meter-row"><span>Pernah hadir event</span><span>${s.event_pct}%</span></div>${bar(s.event_pct, 100, col, true)}</div>
      <div class="has-pop" ${pop(`${s.name} · pernah kirim pesan WA`, `${s.wa_pct}%`, `Sekitar ${est(s.wa_pct)} dari ${act} member aktif.`, K.wa, est(s.wa_pct))}><div class="meter-row"><span>Pernah kirim pesan WA</span><span>${s.wa_pct}%</span></div>${bar(s.wa_pct, 100, col, true)}</div>
      <div class="has-pop" ${pop(`${s.name} · Engaged ke atas`, `${s.engaged_n} orang`, 'Tier Engaged, Contributor, dan Champion.', K.engaged, s.engaged_n)}><div class="meter-row"><span>Engaged ke atas</span><span>${s.engaged_n} orang (${s.engaged_pct}%)</span></div>${bar(s.engaged_pct * 4, 100, col, true)}</div>
      <div class="has-pop" ${pop(`${s.name} · belum pernah aktif`, `${s.silent_pct}%`, `Laporan: sekitar ${est(s.silent_pct)} member belum pernah aktif. Daftar ini berisi ${K.noev.length} member yang belum punya catatan aktivitas apa pun.`, K.noev, est(s.silent_pct), NOEV_NOTE)}><div class="meter-row"><span>Belum pernah aktif (silent)</span><span>${s.silent_pct}%</span></div>${bar(s.silent_pct, 100, 'var(--muted)', true)}</div>
    </div>${g ? `<a class="link" data-group="${g}" style="margin-top:14px">Lihat ${list.length} anggota ${icon('right')}</a>` : ''}</div>`;
}

function eventCard(e) {
  const sr = e.reg ? e.att / e.reg * 100 : 0;
  const R = e.registrants || [], noCol = R.length && R.every(r => r.attended === null);
  const when = tgl(e.actual_date || e.date), miss = e.reg - e.att;
  const stat = (label, value, title, sub, list, none, muted) => `<div class="ev-stat ${admin() ? 'has-pop' : ''}" ${pop(`${e.name} · ${title}`, `${value} ${title.toLowerCase()}`, sub, list, value, none)}><div class="kpi-desc">${label}</div><b class="num"${muted ? ' style="color:var(--muted)"' : ''}>${value}</b></div>`;
  return `<a class="card click" href="#/event/${e.i}"><div class="card-head"><div><div class="card-title">${esc(e.name)}</div><div class="card-sub">${when}${e.date_note ? ' · tanggal dikoreksi' : ''}</div></div><div style="display:flex;gap:6px;align-items:center">${eventInfo(e)}<span class="kpi-ico">${icon('calendar')}</span></div></div>
    <div class="ev-stats">
      ${stat('Daftar', e.reg, 'Pendaftar', `${when} · member yang mendaftar (non-member tidak ditampilkan).`, eventPeople(e, 'semua'))}
      ${stat('Hadir', e.att, 'Hadir', `${when} · member yang tercatat hadir (non-member tidak ditampilkan).`, eventPeople(e, 'hadir'))}
      ${stat('Tidak hadir', miss, 'Tidak hadir', `${when} · member yang mendaftar tapi tidak datang.`, noCol ? [] : eventPeople(e, 'tidak'), noCol ? 'Tab event ini tidak punya kolom kehadiran, jadi yang tidak hadir tidak bisa diketahui.' : undefined, true)}
    </div>
    ${bar(sr, 100, sr >= 70 ? 'var(--good)' : sr >= 40 ? 'var(--warn)' : 'var(--bad)')}<div class="meter-row"><span>Tingkat kehadiran</span><span>${Math.round(sr)}%</span></div></a>`;
}

function actionMini(a) {
  const m = a.member_id && S.byId?.[a.member_id];
  const pc = a.priority === 'Tinggi' ? 'var(--bad)' : a.priority === 'Sedang' ? 'var(--warn)' : 'var(--muted)';
  return `<div class="card acard" style="--p:${pc}"><div class="chips"><span class="chip">${esc(a.action_type)}</span><span class="chip" style="color:${pc}">${esc(a.priority)}</span></div>
    <div class="card-title">${esc(a.title)}</div><div class="kpi-desc">${esc(a.reason)}</div>${m ? memberRow(m) : ''}</div>`;
}

function tierChart(el, r, ms) {
  const t = T();
  const cats = [...r.tiers].reverse().map(x => x.name);
  const series = SEGMENTS.map(seg => ({
    name: seg, type: 'bar', stack: 'tier', barWidth: 26, itemStyle: { color: t.seg[seg], borderColor: t.surface, borderWidth: 2, borderRadius: 4 },
    emphasis: { focus: 'none', itemStyle: { opacity: 0.85 } },
    data: [...r.tiers].reverse().map(x => x[seg]),
  }));
  const totals = [...r.tiers].reverse().map(x => x.Marketing + x.HR + x['Business Owner']);
  series.push({ type: 'bar', stack: 'tier', data: totals.map(() => 0), label: { show: true, position: 'right', formatter: p => fmt(totals[p.dataIndex]), color: t.ink, fontWeight: 800, fontSize: 13 }, tooltip: { show: false }, silent: true });
  const keyOf = {};
  mountChart(el, baseOpt({
    grid: { left: 8, right: 48, top: 8, bottom: 8, containLabel: true },
    tooltip: richTooltip(p => {
      const tier = cats[p.dataIndex], seg = p.seriesName, n = p.value;
      const known = ms.filter(m => m.tier === tier && m.segment === seg && !m.churn);
      const k = keyOf[`${tier}|${seg}`] ||= group(`${tier} · ${seg}`, `${n} member di blok ini; ${known.length} sudah teridentifikasi namanya dari laporan.`, known);
      return ttHead(`${tier} · ${seg}`, fmt(n), `${pct(n, totals[p.dataIndex], 0)} dari tier ${tier} · kriteria ${TIER_MIN[tier]}${tier === 'Champion' ? '+' : `–${{ Contributor: 249, Engaged: 149, Observer: 79, Passive: 29 }[tier]}`} poin`) + ttMembers(known, k, { total: n }) + '</div>';
    }),
    xAxis: axisVal({ show: false }), yAxis: axisCat(cats), series,
  }), p => { if (!admin() || p.seriesType !== 'bar' || p.seriesName == null) return; const tier = cats[p.dataIndex], seg = p.seriesName; const k = keyOf[`${tier}|${seg}`]; if (k) openDrawer(GROUPS[k]); });
}

function growthChart(el, ms, pdfGrowth) {
  const t = T();
  let months, valueOf, listOf;
  if (admin()) {
    months = [...new Set(ms.map(m => m.join_month).filter(x => /^\d{4}-\d{2}$/.test(x)))].sort();
    listOf = (mo, seg) => ms.filter(m => m.join_month === mo && m.segment === seg);
    valueOf = (mo, seg) => listOf(mo, seg).length;
  } else {
    const items = pdfGrowth?.items || [];
    months = items.map(x => x.month);
    valueOf = (mo, seg) => items.find(x => x.month === mo)?.[seg] ?? 0;
    listOf = () => [];
  }
  const keys = {};
  mountChart(el, baseOpt({
    tooltip: richTooltip(p => {
      const mo = months[p.dataIndex], seg = p.seriesName, list = listOf(mo, seg);
      const k = keys[`${mo}|${seg}`] ||= group(`${seg} · ${monthLabel(mo)}`, 'Mendaftar dan lolos seleksi pada bulan ini.', list);
      const total = SEGMENTS.reduce((s, x) => s + valueOf(mo, x), 0);
      return ttHead(`${seg} · ${monthLabel(mo)}`, fmt(p.value), `Total bulan ini ${total} member`) + ttMembers(list, k) + '</div>';
    }),
    xAxis: axisCat(months.map(monthLabel)), yAxis: axisVal(),
    series: SEGMENTS.map(seg => ({ name: seg, type: 'bar', stack: 'g', barMaxWidth: 34, itemStyle: { color: t.seg[seg], borderColor: t.surface, borderWidth: 2, borderRadius: 4 }, data: months.map(mo => valueOf(mo, seg)) })),
  }), p => { if (!admin()) return; const k = keys[`${months[p.dataIndex]}|${p.seriesName}`]; if (k) openDrawer(GROUPS[k]); });
}

// =====================================================================
// ANGGOTA
// =====================================================================
const MF = { q: '', seg: '', tier: '', status: '', sort: 'score', limit: 24 };
const DIMS = [
  { key: 'segment', title: 'Segmen', sub: 'Kelompok profesi yang dipilih saat mendaftar', seg: true },
  { key: 'tier', title: 'Tier (teridentifikasi)', sub: 'Hanya member yang namanya disebut di laporan bulanan', order: TIERS, missing: 'Belum dihitung' },
  { key: 'stage', title: 'Jenjang karier', sub: 'Posisi saat mendaftar', order: ['Executive / C-Suite', 'Director / Head of Department', 'Manager / Team Lead', 'Senior-Level', 'Mid-Level', 'Entry-Level', 'Business Owner', 'Kosong', 'Tidak valid (perlu cek)'] },
  { key: 'exp', title: 'Pengalaman kerja', sub: 'Lama pengalaman profesional', order: ['Less than 1 year', '1-3 years', '4-7 years', '8-12 years', 'More than 12 years', 'Kosong', 'Tidak valid (perlu cek)'] },
  { key: 'province', title: 'Domisili (provinsi)', sub: '8 provinsi terbanyak', top: 8 },
  { key: 'industry', title: 'Industri', sub: '8 industri terbanyak', top: 8 },
  { key: 'acq', title: 'Asal akuisisi', sub: 'Event tempat member direkrut, dari catatan tim' },
  { key: 'interests', title: 'Minat berkontribusi', sub: 'Bisa lebih dari satu pilihan', multi: true },
  { key: 'motives', title: 'Alasan bergabung', sub: 'Bisa lebih dari satu pilihan', multi: true, top: 8 },
  { key: 'mekari', title: 'Pengguna produk Mekari', sub: 'Jawaban saat registrasi' },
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
  const color = v => d.seg ? t.seg[v] : (['Kosong', 'Tidak valid (perlu cek)', 'Belum dihitung', 'Belum mengisi', 'Tidak dicatat'].includes(v) ? t.line2 : t.brand);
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
  const ms = await members();
  setCrumbs([['Anggota', '#/members']]);
  const active = ms.filter(m => !m.churn);
  const tiered = ms.filter(m => m.tier);
  const contrib = ms.filter(m => m.contributor);
  view.innerHTML = `
  ${pageHead('Database member', 'Anggota KULA', 'Seluruh pendaftar yang lolos seleksi (Eligibility = TRUE). Arahkan kursor ke grafik untuk melihat siapa saja di setiap angka, lalu klik nama untuk membuka profilnya.')}
  <div class="grid g4">
    ${kpi({ label: 'Member eligible', value: fmt(ms.length), pop: pop('Member eligible', fmt(ms.length), 'Semua pendaftar yang lolos seleksi.', ms), ico: 'users', desc: `${fmt(active.length)} belum tercatat churn`, extra: `<a class="link small" data-group="${group('Semua member eligible', '', ms)}" style="margin-top:10px">Lihat semua ${icon('right')}</a>` })}
    ${kpi({ label: 'Tier sudah diketahui', value: fmt(tiered.length), pop: pop('Tier sudah diketahui', fmt(tiered.length), 'Disebut namanya di laporan bulanan, lengkap dengan skor.', tiered), ico: 'layers', desc: 'Disebut namanya di laporan bulanan. Sisanya menunggu data WA & absensi per orang.', extra: `<a class="link small" data-group="${group('Member dengan tier diketahui', '', tiered)}" style="margin-top:10px">Lihat daftar ${icon('right')}</a>` })}
    ${kpi({ label: 'Pernah jadi kontributor', value: fmt(contrib.length), pop: pop('Pernah jadi kontributor', fmt(contrib.length), 'MC, speaker, atau moderator di event KULA.', contrib), ico: 'mic', color: 'var(--good)', desc: 'MC, speaker, atau moderator di event KULA', extra: avatarStack(contrib) })}
    ${kpi({ label: 'Tercatat churn', value: fmt(ms.length - active.length), pop: pop('Tercatat churn', fmt(ms.length - active.length), 'Keluar dari komunitas.', ms.filter(m => m.churn)), ico: 'out', color: 'var(--bad)', desc: 'Keluar dari komunitas (daftar PDF Oktober)', extra: avatarStack(ms.filter(m => m.churn)) })}
  </div>

  <section class="section">
    ${sectionHead('Komposisi Anggota', 'Siapa saja member KULA dilihat dari berbagai sisi. Setiap batang berisi daftar orang yang bisa dibuka.')}
    <div class="grid g2">${DIMS.map((d, i) => `<div class="card"><div class="card-head"><div><div class="card-title">${d.title}</div><div class="card-sub">${d.sub}</div></div></div><div id="dim-${i}" class="chart"></div></div>`).join('')}</div>
  </section>

  <section class="section" id="list-sec">
    ${sectionHead('Daftar Anggota', 'Cari dan saring member, lalu buka profilnya untuk melihat riwayat lengkap.')}
    <div class="toolbar">
      <input class="input search" id="mf-q" placeholder="Cari nama, email, nomor WA, perusahaan…" value="${esc(MF.q)}">
      <div class="chips" id="mf-seg">${['', ...SEGMENTS].map(s => `<button class="filter-chip ${MF.seg === s ? 'on' : ''}" data-v="${s}">${s || 'Semua segmen'}</button>`).join('')}</div>
      <select class="select" id="mf-tier"><option value="">Semua tier</option>${TIERS.map(x => `<option ${MF.tier === x ? 'selected' : ''}>${x}</option>`).join('')}<option value="none" ${MF.tier === 'none' ? 'selected' : ''}>Belum dihitung</option></select>
      <select class="select" id="mf-status"><option value="">Semua status</option><option value="active" ${MF.status === 'active' ? 'selected' : ''}>Aktif</option><option value="churn" ${MF.status === 'churn' ? 'selected' : ''}>Churn</option><option value="contrib" ${MF.status === 'contrib' ? 'selected' : ''}>Kontributor</option></select>
      <select class="select" id="mf-sort"><option value="score">Urut: skor tertinggi</option><option value="name" ${MF.sort === 'name' ? 'selected' : ''}>Urut: nama A–Z</option><option value="join" ${MF.sort === 'join' ? 'selected' : ''}>Urut: terbaru bergabung</option></select>
    </div>
    <div class="kpi-desc" id="mf-count" style="margin-bottom:12px"></div>
    <div class="grid g3" id="mf-list"></div>
    <div style="text-align:center;margin-top:18px"><button class="btn ghost" id="mf-more">Tampilkan lebih banyak</button></div>
  </section>`;
  DIMS.forEach((d, i) => dimChart($(`#dim-${i}`), ms, d));
  const draw = () => {
    const q = MF.q.toLowerCase();
    let l = ms.filter(m => (!MF.seg || m.segment === MF.seg) && (!MF.tier || (MF.tier === 'none' ? !m.tier : m.tier === MF.tier))
      && (!MF.status || (MF.status === 'churn' ? m.churn : MF.status === 'active' ? !m.churn : m.contributor))
      && (!q || `${m.name} ${m.company} ${m.role} ${m.nick}`.toLowerCase().includes(q)));
    l.sort(MF.sort === 'name' ? (a, b) => a.name.localeCompare(b.name) : MF.sort === 'join' ? (a, b) => (b.join || '').localeCompare(a.join || '') : byScore);
    $('#mf-count').textContent = `Menampilkan ${Math.min(MF.limit, l.length)} dari ${l.length} member`;
    $('#mf-list').innerHTML = l.slice(0, MF.limit).map(memberCard).join('') || empty('Tidak ada member yang cocok', 'Coba ubah kata kunci atau filter.');
    $('#mf-more').style.display = l.length > MF.limit ? '' : 'none';
  };
  draw();
  $('#mf-q').oninput = e => { MF.q = e.target.value; MF.limit = 24; draw(); };
  $('#mf-seg').onclick = e => { const b = e.target.closest('button'); if (!b) return; MF.seg = b.dataset.v; $$('#mf-seg button').forEach(x => x.classList.toggle('on', x === b)); MF.limit = 24; draw(); };
  $('#mf-tier').onchange = e => { MF.tier = e.target.value; MF.limit = 24; draw(); };
  $('#mf-status').onchange = e => { MF.status = e.target.value; MF.limit = 24; draw(); };
  $('#mf-sort').onchange = e => { MF.sort = e.target.value; draw(); };
  $('#mf-more').onclick = () => { MF.limit += 24; draw(); };
}

// =====================================================================
// PROFIL MEMBER
// =====================================================================
async function pageMember(view, id) {
  await members();
  const d = await api(`/api/member/${id}`);
  const m = { ...d.member, ...(S.byId[id] || {}) }, pr = d.progress;
  setCrumbs([['Anggota', '#/members'], [m.name, '']]);
  const tenureEnd = m.churn ? new Date(m.churn) : new Date();
  const days = m.join ? Math.round((tenureEnd - new Date(m.join)) / 864e5) : null;
  const same = (field, value, label) => value && !['Kosong', 'Tidak valid (perlu cek)', 'Belum mengisi', 'Tidak dicatat'].includes(value)
    ? `<span class="link" data-same='${esc(JSON.stringify([field, value]))}' data-label="${esc(label)}">${esc(lid(value))}</span>` : `<span class="muted">${esc(lid(value) || '—')}</span>`;
  let progress;
  if (pr.tier && pr.next) {
    const lo = TIER_MIN[pr.tier], p = (pr.score - lo) / (pr.next_at - lo) * 100;
    progress = `<div class="kpi-desc">Skor sekarang</div><div style="font-size:44px;font-weight:800;letter-spacing:-.03em;color:var(--brand-ink)" class="num">${pr.score}</div>
      ${bar(p, 100)}<div class="meter-row"><span>${pr.tier} (${lo})</span><span>${pr.next} (${pr.next_at})</span></div>
      <div class="kpi-desc"><strong style="color:var(--ink)">Kurang ${pr.gap} poin</strong> untuk naik ke ${pr.next}${pr.gap <= 20 ? ' — cukup hadir 1 event lagi.' : '.'}</div>`;
  } else if (pr.tier) {
    progress = `<div class="kpi-desc">Skor sekarang</div><div style="font-size:44px;font-weight:800;color:var(--brand-ink)" class="num">${pr.score}</div><div class="kpi-desc">Sudah di tier tertinggi.</div>`;
  } else {
    progress = `<div class="kpi-desc">Skor</div><div style="font-size:32px;font-weight:800;color:var(--muted)">0</div><div class="kpi-desc">Belum pernah aktif.</div>`;
  }
  view.innerHTML = `
  <a class="link" href="#/members" style="margin-bottom:16px">${icon('back')} Semua anggota</a>
  <div class="hero hero-profile" style="margin-top:12px">
    <div style="display:flex;gap:20px;align-items:center;min-width:0">${avatar(m, 'lg')}<div style="min-width:0">
      <div class="eyebrow">Profil member</div><h1>${esc(m.name)}</h1><div class="lead" style="margin-top:4px">${esc(m.role || '—')}${m.company ? ` · ${esc(m.company)}` : ''}${m.nick ? ` · dipanggil <strong>${esc(m.nick)}</strong>` : ''}</div>
      <div class="chips" style="margin-top:12px">${segChip(m.segment)}${tierChip(m.tier)}${m.churn ? `<span class="chip bad">Churn ${tgl(m.churn)}</span>` : '<span class="chip good">Aktif</span>'}${m.contributor ? '<span class="chip good">Kontributor</span>' : ''}${d.wa_status && d.wa_status.code !== 'di_grup' ? `<span class="chip ${d.wa_status.code === 'keluar_general' ? 'bad' : 'warn'}">${esc(d.wa_status.label)}</span>` : ''}${m.acq && m.acq !== 'Tidak dicatat' ? `<span class="chip">Direkrut dari ${esc(m.acq)}</span>` : ''}</div></div></div>
    <div class="card">${progress}</div>
  </div>

  <div class="grid g4" style="margin-top:16px">
    ${kpi({ label: 'Event dihadiri', value: m.events, ico: 'calendar', color: 'var(--good)', desc: `Kumulatif s/d ${tgl(d.points.cutoff)}${d.missed_events.length ? ` · ${d.missed_events.length} kali mendaftar tapi tidak hadir` : ''}` })}
    ${kpi({ label: 'Pesan WhatsApp', value: m.wa, ico: 'chat', desc: `Kumulatif s/d ${tgl(d.points.cutoff)}${d.wa_last ? ` · terakhir ${tgl(d.wa_last)}` : ' · belum pernah kirim pesan'}` })}
    ${kpi({ label: m.churn ? 'Lama bertahan' : 'Lama bergabung', value: days != null ? fmt(days) : '—', unit: days != null ? 'hari' : '', ico: 'heart', color: m.churn ? 'var(--bad)' : null, desc: m.join ? `Mendaftar ${tgl(m.join)}` : '' })}
    ${kpi({ label: 'Pengalaman kerja', value: esc(lid(m.exp)), ico: 'star', color: 'var(--warn)', desc: esc(m.stage) })}
  </div>

  <section class="section">${sectionHead('Poin &amp; Aktivitas', `Dihitung dari export WhatsApp dan absensi event, dengan aturan yang sama seperti laporan bulanan. Posisi per ${tgl(d.points.cutoff)}.`)}
    <div class="grid g3">
      <div class="card"><div class="card-head"><div><div class="card-title">Rincian poin</div><div class="card-sub">20 poin per event + 20 poin per peran kontributor + 1 poin per pesan WA</div></div>${d.rank ? `<span class="chip tier">Peringkat #${d.rank.pos} dari ${d.rank.of}</span>` : ''}</div>
        ${d.points.total ? `<div id="c-pts" style="height:90px"></div>` : `<div class="empty" style="padding:18px">${icon('info', 'i')}<p>Belum ada poin: tidak pernah mengirim pesan di grup dan tidak pernah tercatat hadir event.</p></div>`}
        <dl class="kv" style="grid-template-columns:1fr auto;margin-top:8px"><dt>${d.points.events} event × 20</dt><dd class="num">${d.points.event_points} poin</dd><dt>${d.points.wa} pesan WA × 1</dt><dd class="num">${d.points.wa_points} poin</dd>${d.points.contrib ? `<dt>${d.points.contrib} peran kontributor × ${d.points.contrib_each}</dt><dd class="num">${d.points.contrib_points} poin</dd>` : ''}<dt style="color:var(--ink);font-weight:800">Total</dt><dd class="num" style="font-weight:800">${d.points.total} poin</dd></dl>
        ${d.points_live && d.points_live.total !== d.points.total ? `<div style="margin-top:12px">${callout(`<strong>Poin terkini: ${fmt(d.points_live.total)} (${esc(d.points_live.tier)}).</strong> Sudah termasuk aktivitas yang dicatat setelah ${tgl(d.points.cutoff)}${d.points_live.contrib ? `, termasuk ${d.points_live.contrib} peran kontributor (+${d.points_live.contrib_points} poin)` : ''}.`, 'good', 'check')}</div>` : ''}
        ${d.snapshots.length ? `<div class="kpi-desc" style="margin-top:10px">Di laporan: ${d.snapshots.map(x => `${esc(x.label)} ${fmt(x.score)} (${esc(x.tier)})`).join(' · ')}</div>` : ''}</div>
      <div class="card" style="grid-column:span 2"><div class="card-head"><div><div class="card-title">Perkembangan poin per bulan</div><div class="card-sub">Poin kumulatif (garis) dan aktivitas tiap bulan (batang). Garis putus-putus = batas tier.</div></div></div>
        ${d.history.length ? `<div id="c-hist" style="height:230px"></div>` : '<div class="kpi-desc">Belum ada aktivitas tercatat.</div>'}</div>
    </div>
    <div class="grid g2" style="margin-top:16px">
      <div class="card"><div class="card-head"><div><div class="card-title">Event yang dihadiri (${d.known_events.length})</div><div class="card-sub">Dari tab absensi Master Event</div></div></div>
        ${d.contributions?.length ? `<div class="card-title" style="margin:4px 0 6px">Menjadi kontributor (${d.contributions.length})</div>${d.contributions.map(c => `<a class="mrow" href="#/${c.event_link}"><span class="kpi-ico" style="background:var(--brand-soft);color:var(--brand)">${icon('mic')}</span><div class="grow"><div style="font-weight:700">${esc(c.name)}</div><div class="kpi-desc">${tgl(c.date)} · ${esc(c.role)} · +${c.points} poin</div></div>${icon('right')}</a>`).join('')}<div class="card-title" style="margin:14px 0 6px">Event yang dihadiri</div>` : ''}
        ${d.known_events.length ? d.known_events.map(x => `<a class="mrow" href="${x.i != null ? `#/event/${x.i}` : '#/events'}"><span class="kpi-ico" style="background:var(--good-soft);color:var(--good)">${icon('check')}</span><div class="grow"><div style="font-weight:700">${esc(x.name)}</div><div class="kpi-desc">${tgl(x.date)} · ${esc(x.role)}</div></div>${icon('right')}</a>`).join('') : '<div class="kpi-desc">Belum pernah tercatat hadir di event.</div>'}</div>
      <div class="card"><div class="card-head"><div><div class="card-title">Mendaftar tapi tidak hadir (${d.missed_events.length})</div><div class="card-sub">Kandidat untuk diingatkan di event berikutnya</div></div></div>
        ${d.missed_events.length ? d.missed_events.map(x => `<div class="mrow" style="cursor:default"><span class="kpi-ico" style="background:var(--bad-soft);color:var(--bad)">${icon('x')}</span><div class="grow"><div style="font-weight:700">${esc(x.name)}</div><div class="kpi-desc">${tgl(x.date)} · kolom kehadiran FALSE</div></div></div>`).join('') : '<div class="kpi-desc">Tidak ada.</div>'}
        ${d.unknown_events.length ? `<div class="card-title" style="margin-top:16px">Status kehadiran kosong (${d.unknown_events.length})</div><div class="kpi-desc">Terdaftar, tetapi kolom kehadirannya kosong di sheet — tidak dianggap tidak hadir.</div>${d.unknown_events.map(x => `<div class="mrow" style="cursor:default"><span class="kpi-ico">${icon('info')}</span><div class="grow"><div style="font-weight:700">${esc(x.name)}</div><div class="kpi-desc">${tgl(x.date)}</div></div></div>`).join('')}` : ''}
        ${d.feedback.length ? `<div class="card-title" style="margin-top:16px">Feedback yang pernah diisi (${d.feedback.length})</div>${d.feedback.map(f => `<div class="mrow" style="cursor:default;align-items:flex-start"><span class="kpi-ico">${icon('star')}</span><div class="grow"><div style="font-weight:700">${esc(f.event)}</div><div class="kpi-desc">Rating ${f.overall}/5${f.enjoy ? ` · "${esc(f.enjoy.slice(0, 140))}"` : ''}</div></div></div>`).join('')}` : ''}</div>
    </div>
  </section>

  <div class="grid g-side" style="margin-top:28px">
    <div class="card"><div class="card-head"><div><h2 style="font-size:17px">Perjalanan Member</h2><div class="card-sub">Semua kejadian yang tercatat tentang member ini, beserta sumbernya</div></div></div>
      ${d.timeline.length > 1 ? '' : callout('Hanya registrasi yang tercatat: belum pernah mengirim pesan di grup dan belum pernah mendaftar event.')}
      <div class="timeline" style="margin-top:12px">${d.timeline.map(x => `<div class="tl ${x.kind}"><div class="tl-date">${x.date ? tgl(x.date) : 'Tanpa tanggal'}</div><div class="tl-title">${esc(x.title)}</div><div class="tl-detail">${esc(x.detail)}</div><div class="tl-src">${esc(x.source)}</div></div>`).join('')}</div></div>
    <div style="display:grid;gap:16px;align-content:start">
      <div class="card"><div class="card-head"><div><h2 style="font-size:17px">Tercatat di Metrik</h2><div class="card-sub">Angka komunitas yang ikut dibentuk oleh member ini</div></div></div>
        ${d.in_metrics.length ? d.in_metrics.map(x => `<a class="mrow" href="#/${x.link}"><span class="kpi-ico">${icon('trend')}</span><div class="grow"><div style="font-weight:700">${esc(x.label)}</div><div class="kpi-desc">${esc(x.detail)}</div></div>${icon('right')}</a>`).join('') : '<div class="kpi-desc">Belum masuk ke metrik mana pun yang punya data per orang.</div>'}</div>
      <div class="card"><div class="card-head"><div><h2 style="font-size:17px">Tindak Lanjut</h2><div class="card-sub">Rekomendasi aksi untuk member ini</div></div></div>
        <div class="card flat acard" style="--p:var(--good);margin-bottom:10px"><div style="font-weight:700">Jadi kontributor di sebuah event?</div><div class="kpi-desc">Catat perannya (MC, speaker, moderator, dan lainnya). Setiap peran langsung menambah ${CONTRIB_PTS} poin, setara hadir 1 event.</div><button class="btn" id="mp-contrib">${icon('mic')} Catat sebagai kontributor</button></div>
        ${m.suggest ? `<div class="card flat acard" style="--p:var(--brand);margin-bottom:10px"><div class="chips"><span class="chip tier">Saran aktivasi</span><span class="chip">Prioritas ${esc(m.suggest.priority)}</span></div><div style="font-weight:700">${esc(m.suggest.action)}</div><div class="kpi-desc">${m.suggest.reasons.map(esc).join(' · ')}</div><button class="btn" data-activate="${m.id}">${icon('plus')} Masukkan ke Action Center</button></div>` : ''}
        ${d.actions.length ? d.actions.map(a => actionEditor(a)).join('') : (m.suggest ? '' : '<div class="kpi-desc">Tidak ada aksi terbuka.</div>')}</div>
    </div>
  </div>

  <div class="grid g2" style="margin-top:16px">
    <div class="card"><div class="card-head"><div><h2 style="font-size:17px">Profil</h2><div class="card-sub">Klik nilai bergaris untuk melihat member lain yang sama</div></div></div>
      <dl class="kv">
        <dt>Perusahaan</dt><dd>${esc(m.company || '—')}</dd><dt>Jabatan</dt><dd>${esc(m.role || '—')}</dd>
        <dt>Email</dt><dd>${esc(d.email || '—')}</dd><dt>WhatsApp</dt><dd>${esc(d.phone || '—')}</dd>
        <dt>LinkedIn</dt><dd>${d.linkedin?.startsWith('http') ? `<a class="link" href="${esc(d.linkedin)}" target="_blank" rel="noopener">Buka profil</a>` : esc(d.linkedin || '—')}</dd>
        <dt>Segmen</dt><dd>${same('segment', m.segment, 'segmen')}</dd><dt>Industri</dt><dd>${same('industry', m.industry, 'industri')}</dd>
        <dt>Jenjang karier</dt><dd>${same('stage', m.stage, 'jenjang karier')}</dd><dt>Domisili</dt><dd>${esc(m.city || '')}${m.city ? ', ' : ''}${same('province', m.province, 'provinsi')}</dd>
        <dt>Jumlah karyawan</dt><dd>${esc(d.employees || '—')}</dd><dt>Enterprise</dt><dd>${same('enterprise', m.enterprise, 'kategori')}</dd>
        <dt>Pengguna Mekari</dt><dd>${same('mekari', m.mekari, 'status pengguna Mekari')}</dd><dt>Asal akuisisi</dt><dd>${same('acq', m.acq, 'asal akuisisi')}</dd>
        <dt>Catatan tim</dt><dd>${esc(d.team_note || '—')}</dd>
        <dt>Nama di WhatsApp</dt><dd>${Object.keys(d.contacts || {}).length ? Object.entries(d.contacts).map(([k, v]) => `${esc(k)} <span class="muted">· ${v} pesan</span>`).join('<br>') : '<span class="muted">Tidak pernah mengirim pesan</span>'}</dd>
      </dl></div>
    <div class="card"><div class="card-head"><div><h2 style="font-size:17px">Motivasi &amp; Minat</h2><div class="card-sub">Jawaban member saat mendaftar</div></div></div>
      <div class="kpi-desc" style="margin-bottom:6px">Alasan bergabung</div><div class="chips">${m.motives.map(x => `<span class="chip" data-same='${esc(JSON.stringify(['motives', x]))}' data-label="alasan bergabung" style="cursor:pointer">${esc(lid(x))}</span>`).join('') || '—'}</div>
      <div class="kpi-desc" style="margin:14px 0 6px">Ingin berkontribusi sebagai</div><div class="chips">${m.interests.map(x => `<span class="chip tier" data-same='${esc(JSON.stringify(['interests', x]))}' data-label="minat kontribusi" style="cursor:pointer">${esc(lid(x))}</span>`).join('') || '—'}</div>
      <div class="kpi-desc" style="margin:14px 0 4px">Request aktivitas</div><div>${esc(d.request || '—')}</div>
      <div class="kpi-desc" style="margin:14px 0 4px">Direferensikan oleh</div><div>${esc(d.referral || '—')}</div></div>
  </div>

  ${d.similar.length ? `<section class="section">${sectionHead('Member Serupa', `Segmen ${esc(m.segment)} dengan jenjang karier ${esc(m.stage)}.`)}<div class="grid g3">${d.similar.map(memberCard).join('')}</div></section>` : ''}

  <section class="section">${sectionHead('Sumber Data Profil Ini', 'Dari mana setiap informasi tentang member ini berasal, dan bagaimana namanya dicocokkan.')}
    ${d.mentions.length ? table([{ t: 'Disebut sebagai' }, { t: 'Konteks' }, { t: 'Sumber' }, { t: 'Cara dicocokkan' }], d.mentions.map(x => [esc(x.name), esc({ tier: 'Tier bulanan', churn: 'Daftar churn', contributor: 'Kontributor event', top10_aug: 'Top 10 (Agustus)' }[x.kind] || x.kind), esc(`${x.source} · ${x.ref}`), x.weak ? `<span class="chip warn">${esc(x.method)}</span>` : esc(x.method)]))
      : callout('Profil ini hanya bersumber dari database registrasi. Nama member belum disebut di laporan bulanan atau PDF.')}
  </section>`;
  bindActionEditors(view);
  $('#mp-contrib').onclick = () => openContributorModal({ memberId: m.id, onDone: () => route() });
  const t = T();
  if (d.points.total) mountChart($('#c-pts'), baseOpt({ grid: { left: 0, right: 0, top: 8, bottom: 8 }, xAxis: { type: 'value', show: false, max: d.points.total }, yAxis: { type: 'category', show: false, data: [''] },
    tooltip: richTooltip(p => ttHead(p.seriesName, `${p.value} poin`, [`${d.points.events} event × 20 poin`, `${d.points.wa} pesan × 1 poin`, `${d.points.contrib} peran × ${d.points.contrib_each} poin`][p.seriesIndex]) + '</div>'),
    series: [{ name: 'Dari event', type: 'bar', stack: 'p', barWidth: 34, itemStyle: { color: t.good, borderColor: t.surface, borderWidth: 2, borderRadius: 6 }, label: { show: true, color: '#fff', fontWeight: 700, formatter: 'Event {c}' }, data: [d.points.event_points] },
      { name: 'Dari pesan WA', type: 'bar', stack: 'p', itemStyle: { color: t.brand, borderColor: t.surface, borderWidth: 2, borderRadius: 6 }, label: { show: true, color: '#fff', fontWeight: 700, formatter: 'WA {c}' }, data: [d.points.wa_points] },
      ...(d.points.contrib_points ? [{ name: 'Dari peran kontributor', type: 'bar', stack: 'p', itemStyle: { color: t.warn, borderColor: t.surface, borderWidth: 2, borderRadius: 6 }, label: { show: true, color: '#fff', fontWeight: 700, formatter: 'Kontributor {c}' }, data: [d.points.contrib_points] }] : [])] }));
  if (d.history.length) {
    const H = d.history, maxP = Math.max(...H.map(h => h.score), 90);
    const marks = [['Observer', 30], ['Engaged', 80], ['Contributor', 150], ['Champion', 250]].filter(x => x[1] <= maxP * 1.15);
    mountChart($('#c-hist'), baseOpt({ grid: { left: 8, right: 70, top: 16, bottom: 8, containLabel: true },
      tooltip: richTooltip(ps => { const h = H[(Array.isArray(ps) ? ps[0] : ps).dataIndex]; return ttHead(monthLabel(h.month), `${fmt(h.score)} poin`, `Tier ${h.tier}`) + `<div style="display:grid;grid-template-columns:1fr auto;gap:2px 16px"><span>Pesan WA bulan ini</span><b>${h.wa}</b><span>Event bulan ini</span><b>${h.events}</b>${h.contrib_points ? `<span>Poin kontributor</span><b>${h.contrib_points}</b>` : ''}</div></div>`; }, 'axis'),
      xAxis: axisCat(H.map(h => monthLabel(h.month))), yAxis: axisVal({ min: 0 }),
      series: [{ name: 'Poin bulan ini', type: 'bar', barMaxWidth: 18, itemStyle: { color: t.tier[3], borderRadius: [3, 3, 0, 0] }, data: H.map(h => h.wa + 20 * h.events + (h.contrib_points || 0)) },
        { name: 'Poin kumulatif', type: 'line', symbolSize: 7, lineStyle: { width: 2, color: t.brand }, itemStyle: { color: t.brand }, data: H.map(h => h.score),
          markLine: { silent: true, symbol: 'none', lineStyle: { type: 'dashed', color: t.line2 }, label: { formatter: p => p.name, color: t.muted, fontSize: 10 }, data: marks.map(([n, v]) => ({ name: n, yAxis: v })) } }] }));
  }
}

function actionEditor(a) {}

function actionEditor(a) {
  const pc = a.priority === 'Tinggi' ? 'var(--bad)' : a.priority === 'Sedang' ? 'var(--warn)' : 'var(--muted)';
  return `<div class="card flat acard" style="--p:${pc};margin-bottom:10px" data-aid="${a.action_id}">
    <div class="chips"><span class="chip">${esc(a.action_type)}</span><span class="chip" style="color:${pc}">Prioritas ${esc(a.priority)}</span></div>
    <div style="font-weight:700">${esc(a.title)}</div><div class="kpi-desc">${esc(a.reason)}</div>
    <div class="row"><select class="select a-status">${['Baru', 'Dijadwalkan', 'Dihubungi', 'Selesai', 'Dibatalkan'].map(s => `<option ${a.status === s ? 'selected' : ''}>${s}</option>`).join('')}</select>
      <input class="input a-owner" placeholder="PIC" value="${esc(a.owner || '')}" style="width:130px"><button class="btn a-save">Simpan</button></div>
    <textarea class="input a-note" placeholder="Catatan tindak lanjut…">${esc(a.note || '')}</textarea></div>`;
}
function bindActionEditors(root) {
  $$('[data-aid]', root).forEach(card => {
    $('.a-save', card).onclick = async () => {
      await api(`/api/actions/${card.dataset.aid}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status: $('.a-status', card).value, owner: $('.a-owner', card).value, note: $('.a-note', card).value }) });
      S.cache.clear(); toast('Tindak lanjut tersimpan');
    };
  });
}

// =====================================================================
// TIER & ENGAGEMENT
// =====================================================================
async function pageTiers(view) {
  const o = await api('/api/overview'); const r = o.report;
  const ms = await members();
  setCrumbs([['Tier & Engagement', '#/tiers']]);
  const total = r.tiers.reduce((s, t) => s + t.Marketing + t.HR + t['Business Owner'], 0);
  const K = known(ms);
  const ER_PEOPLE = { 'WhatsApp ER': K.wa, 'Event ER': K.ev1, 'Overall ER (union)': K.union };
  const ER_TEXT = { 'WhatsApp ER': 'Member aktif yang pernah mengirim pesan di grup WhatsApp.', 'Event ER': 'Member aktif yang pernah hadir minimal satu event.', 'Overall ER (union)': 'Member aktif yang pernah aktif di salah satunya — WhatsApp atau event.' };
  view.innerHTML = `
  ${pageHead(`Laporan ${esc(r.label)}`, 'Tier &amp; Engagement', 'Seberapa terlibat member KULA, dan siapa yang paling dekat untuk naik ke tier berikutnya. Gunakan halaman ini untuk menentukan siapa yang perlu dihubungi lebih dulu, bukan broadcast ke semua orang.')}
  <section class="section" style="margin-top:0">
    ${sectionHead('Engagement Rate', 'Persentase member aktif yang pernah terlibat, dihitung kumulatif sejak Juli 2025.')}
    <div class="grid g3">${r.er_breakdown.map(x => kpi({ label: x.label, value: esc(x.value), pop: pop(x.label, esc(x.value), esc(x.detail[0]), ER_PEOPLE[x.label] || [], +(x.detail[0].match(/\d[\d,]*/)?.[0] || '0').replace?.(',', '') || undefined), ico: x.label.startsWith('WhatsApp') ? 'chat' : x.label.startsWith('Event') ? 'calendar' : 'heart', desc: `${esc(ER_TEXT[x.label] || '')}<br>${esc(x.detail.join(' · '))}` })).join('')}</div>
  </section>
  <section class="section">
    ${sectionHead('Sistem Tier', 'Setiap aktivitas dikonversi menjadi poin: 1 poin per pesan WhatsApp, 20 poin per event yang benar-benar dihadiri, dan 20 poin per peran kontributor (MC, speaker, moderator, dll.). Total poin menentukan tier.')}
    <div class="grid g-side">
      <div class="card"><div class="card-head"><div><div class="card-title">Jumlah member per tier</div><div class="card-sub">${fmt(total)} member aktif</div></div></div><div id="c-tiers" class="chart"></div><div class="legend">${SEGMENTS.map(s => `<span><i style="background:${T().seg[s]}"></i>${s}</span>`).join('')}</div></div>
      <div class="card"><div class="card-head"><div class="card-title">Kriteria tier</div></div>
        ${r.tiers.map(t => { const n = t.Marketing + t.HR + t['Business Owner']; const known = ms.filter(m => m.tier === t.name); return `<div class="mrow" ${pop(`Tier ${t.name}`, fmt(n), `${t.criteria} poin · ${pct(n, total)} member aktif`, known, n)} data-group="${group(`Tier ${t.name}`, `${n} member di tier ini; ${known.length} sudah teridentifikasi namanya.`, known)}"><div class="grow">${tierChip(t.name)}<div class="kpi-desc" style="margin-top:4px">${esc(t.criteria)} poin · ${pct(n, total)} member</div></div><div class="num" style="font-size:20px;font-weight:800">${n}</div></div>`; }).join('')}
      </div>
    </div>
  </section>
  <section class="section">
    ${sectionHead('Siap Naik ke Contributor', 'Member Engaged dengan skor tertinggi. Ajak mereka menjadi speaker, MC, atau host diskusi untuk naik ke Contributor (150 poin).')}
    <div class="grid g3">${ms.filter(m => !m.churn && m.tier === 'Engaged').sort(byScore).slice(0, 9).map(m => nearCard({ ...m, id: m.id }, 150, 80)).join('')}</div>
  </section>
  <section class="section">
    ${sectionHead('Siap Naik ke Engaged', 'Observer dengan 60 poin atau lebih di setiap segmen. Satu kali hadir event (+20 poin) sudah cukup membuat mereka naik tier.')}
    <div class="grid g3">${SEGMENTS.map(seg => `<div class="card segcard" style="--c:${T().seg[seg]}"><div class="card-head"><div class="card-title">${seg}</div><span class="chip">${ms.filter(m => !m.churn && m.segment === seg && m.tier === 'Observer' && m.score >= 60).length} kandidat</span></div>${ms.filter(m => !m.churn && m.segment === seg && m.tier === 'Observer' && m.score >= 60).sort(byScore).map(m => nearRow(m, 80, 30)).join('') || '<div class="kpi-desc">Tidak ada Observer dengan 60 poin atau lebih.</div>'}</div>`).join('')}</div>
  </section>
  <section class="section">
    ${sectionHead('Champion &amp; Contributor', 'Member dengan kontribusi tertinggi bulan ini.')}
    <div class="grid g4">${r.top_members.filter(t => t.id).map(t => memberCard({ ...(S.byId[t.id] || {}), id: t.id, name: t.name, segment: t.segment, tier: t.tier, score: t.score, events: t.events, wa: t.wa })).join('')}</div>
  </section>
  <section class="section">${sectionHead('Catatan Analis', 'Interpretasi dari laporan bulanan.')}
    ${callout(r.tier_note_html)}<div style="height:10px"></div>${callout(r.candidate_note_html, 'warn')}</section>`;
  tierChart($('#c-tiers'), r, ms);
}
function nearCard(x, target, lo) {
  const m = x.id && S.byId?.[x.id] ? S.byId[x.id] : { id: x.id, name: x.name, segment: x.segment };
  const p = (x.score - lo) / (target - lo) * 100;
  return `<a class="card click" href="${x.id ? `#/member/${x.id}` : '#/tiers'}"><div class="mcard-top">${avatar(m)}<div style="min-width:0;flex:1"><div class="mcard-name">${esc(x.name)}</div><div class="mcard-role">${esc(m.role || x.segment || '')}</div></div><div class="num" style="font-size:22px;font-weight:800">${x.score}</div></div>
    <div style="margin-top:14px">${bar(p)}<div class="meter-row"><span>${segChip(x.segment)}</span><span>Kurang ${target - x.score} poin</span></div></div></a>`;
}
function nearRow(x, target, lo) {
  const m = x.id && S.byId?.[x.id] ? S.byId[x.id] : { id: x.id, name: x.name, segment: x.segment };
  const p = (x.score - lo) / (target - lo) * 100;
  return `<a class="mrow" href="${x.id ? `#/member/${x.id}` : '#/tiers'}">${avatar(m, 'sm')}<div class="grow"><div class="mcard-name" style="font-size:13px">${esc(x.name)}</div>${bar(p, 100, 'var(--c)', true)}</div><div style="text-align:right"><div class="num" style="font-weight:800">${x.score}</div><div class="kpi-desc">−${target - x.score}</div></div></a>`;
}

// =====================================================================
// SEGMEN
// =====================================================================
async function pageSegments(view) {
  const o = await api('/api/overview'); const r = o.report;
  S.report = r;
  const ms = await members();
  setCrumbs([['Segmen', '#/segments']]);
  const metrics = [['event_pct', 'Pernah hadir event'], ['wa_pct', 'Pernah kirim pesan'], ['engaged_pct', 'Engaged ke atas'], ['silent_pct', 'Silent (belum aktif)']];
  view.innerHTML = `
  ${pageHead(`Laporan ${esc(r.label)}`, 'Perbandingan Segmen', 'Marketing, HR, dan Business Owner dikelola oleh Community Officer yang berbeda. Halaman ini membandingkan keterlibatan ketiganya agar strategi tiap segmen bisa disesuaikan.')}
  <div class="grid g3">${r.segments.map(s => segmentCard(s, ms)).join('')}</div>
  <section class="section">
    ${sectionHead('Keterlibatan per Segmen', 'Persentase dari member aktif di masing-masing segmen (kumulatif).')}
    <div class="card"><div id="c-seg" class="chart tall"></div><div class="legend">${SEGMENTS.map(s => `<span><i style="background:${T().seg[s]}"></i>${s}</span>`).join('')}</div></div>
  </section>
  ${o.mekari_users ? `<section class="section">${sectionHead('Profil Bisnis per Segmen', 'Seberapa dekat member dengan ekosistem Mekari. Sumber: PDF Monthly Meeting Oktober.')}
    <div class="grid g2"><div class="card"><div class="card-head"><div><div class="card-title">Pengguna produk Mekari</div><div class="card-sub">Jumlah member dan penambahan bulan ini</div></div></div><div id="c-mekari" class="chart short"></div></div>
    <div class="card"><div class="card-head"><div><div class="card-title">Enterprise / C-level</div><div class="card-sub">Member dari perusahaan enterprise atau jabatan C-level</div></div></div><div id="c-ent" class="chart short"></div></div></div></section>` : ''}
  ${segmentIndicators(ms, r)}
  <section class="section">${sectionHead('Catatan', '')}${callout(esc(r.segment_note))}</section>`;
  bindSegmentIndicators(ms, r);
  const t = T();
  const peopleFor = (metric, seg) => { const K = known(ms, seg); return { event_pct: K.ev1, wa_pct: K.wa, engaged_pct: K.engaged, silent_pct: [] }[metric]; };
  const segKeys = {};
  mountChart($('#c-seg'), baseOpt({
    tooltip: richTooltip(p => {
      const [metric, label] = metrics[p.dataIndex], s = r.segments.find(x => x.name === p.seriesName), n = Math.round(s.now * p.value / 100);
      const list = peopleFor(metric, p.seriesName);
      const k = segKeys[`${metric}|${p.seriesName}`] ||= group(`${p.seriesName} · ${label}`, `${p.value}% dari ${s.now} member aktif`, list);
      return ttHead(`${p.seriesName} · ${label}`, `${p.value}%`, `Sekitar ${n} dari ${s.now} member aktif`) + ttMembers(list, k, { total: n }) + '</div>';
    }),
    xAxis: axisCat(metrics.map(x => x[1])), yAxis: axisVal({ max: 100, axisLabel: { formatter: '{value}%', color: t.muted } }),
    series: SEGMENTS.map(seg => ({ name: seg, type: 'bar', barGap: '12%', barMaxWidth: 40, itemStyle: { color: t.seg[seg], borderRadius: [4, 4, 0, 0] }, label: { show: true, position: 'top', formatter: '{c}%', color: t.ink2, fontWeight: 700, fontSize: 11 }, data: metrics.map(([k]) => r.segments.find(s => s.name === seg)[k]) })),
  }), p => { const k = segKeys[`${metrics[p.dataIndex][0]}|${p.seriesName}`]; if (admin() && k) openDrawer(GROUPS[k]); });
  if (o.mekari_users) {
    const simple = (el, data) => mountChart(el, baseOpt({ grid: { left: 8, right: 40, top: 4, bottom: 4, containLabel: true },
      tooltip: richTooltip(p => ttHead(p.name, fmt(p.value), '') + '</div>'), xAxis: axisVal({ show: false }), yAxis: axisCat(SEGMENTS),
      series: [{ type: 'bar', barWidth: 20, data: SEGMENTS.map(s => ({ value: data(s), itemStyle: { color: t.seg[s], borderRadius: [0, 4, 4, 0] } })), label: { show: true, position: 'right', color: t.ink2, fontWeight: 700 } }] }),
      p => { if (admin()) openDrawer(GROUPS[keysOf[el.id][SEGMENTS[p.dataIndex]]]); });
    const keysOf = {};
    const named = (el, title, data, pick, note) => {
      keysOf[el.id] = {};
      const c = simple(el, data);
      const tip = richTooltip(p => {
        const seg = SEGMENTS[p.dataIndex], list = ms.filter(m => m.segment === seg && pick(m));
        const k = keysOf[el.id][seg] ||= group(`${title} · ${seg}`, note(list.length), list);
        return ttHead(`${title} · ${seg}`, fmt(p.value), note(list.length)) + ttMembers(list, k, { total: p.value }) + '</div>';
      });
      c.setOption({ tooltip: boundTip(tip, el) });
    };
    named($('#c-mekari'), 'Pengguna Mekari', s => o.mekari_users[s].n, m => (m.mekari || '').startsWith('Yes'), n => `Angka dari PDF. Di database registrasi ${n} member menjawab "Yes" sebagai pengguna Mekari.`);
    named($('#c-ent'), 'Enterprise / C-level', s => o.enterprise[s], m => m.enterprise === 'Enterprise / C-level', n => `Angka dari PDF. Di database registrasi ${n} member ditandai Enterprise.`);
  }
}

// =====================================================================
// EVENT
// =====================================================================
async function pageEvents(view) {
  await members();
  const ev = await api('/api/events');
  const o = await api('/api/overview');
  const AE = await api('/api/app-events');
  setCrumbs([['Event', '#/events']]);
  const E = ev.events;
  S.eventsAll = E;
  const addBtn = AE.can_write ? `<button class="btn" id="ev-add">${icon('plus')} Tambah event</button>` : '';
  const managed = `<section class="section" style="margin-top:0">${sectionHead('Event yang Dikelola di Aplikasi', 'Event baru beserta checklist persiapan, pendaftar (approve / decline), dan kontributornya. Klik kartu untuk membuka detail.', '')}
    ${AE.events.length ? `<div class="grid g3">${AE.events.map(appEventCard).join('')}</div>` : empty('Belum ada event yang dikelola di aplikasi', AE.can_write ? 'Klik <b>Tambah event</b> untuk membuat event baru lengkap dengan checklist persiapannya.' : 'Tim Communiverse belum menambahkan event baru.', 'calendar')}</section>`;
  const bindAdd = () => { const b = $('#ev-add'); if (b) b.onclick = () => openEventModal(AE); };
  if (!E.length) { view.innerHTML = pageHead('Event', 'Event KULA', '', addBtn) + managed; bindAdd(); return; }
  const reg = E.reduce((s, e) => s + e.reg, 0), att = E.reduce((s, e) => s + e.att, 0);
  const fb = E.filter(e => e.feedback);
  view.innerHTML = `
  ${pageHead('Rekap kumulatif', 'Event KULA', `${E.length} event sejak ${tgl(E[0].date)}. Lihat tingkat kehadiran setiap event dan buka detailnya untuk melihat kontributor, feedback, dan peserta.`, addBtn)}
  ${managed}
  <h2 class="sub-title">Rekap event dari laporan bulanan</h2>
  <div class="grid g4">
    ${kpi({ label: 'Total event', value: E.length, ico: 'calendar', desc: `${tgl(E[0].date)} – ${tgl(E[E.length - 1].date)}` })}
    ${kpi({ label: 'Total pendaftar', value: fmt(reg), ico: 'users', desc: `Rata-rata ${Math.round(reg / E.length)} per event` })}
    ${kpi({ label: 'Total hadir', value: fmt(att), ico: 'check', color: 'var(--good)', desc: `${fmt(reg - att)} pendaftaran tidak hadir` })}
    ${kpi({ label: 'Tingkat kehadiran', value: pct(att, reg), ico: 'target', color: 'var(--warn)', desc: 'Hadir dibagi pendaftar, seluruh event' })}
  </div>
  <section class="section">${sectionHead('Pendaftar vs Kehadiran', 'Setiap pasang batang adalah satu event, diurutkan berdasarkan tanggal.')}
    <div class="card"><div id="c-ev" class="chart tall"></div><div class="legend"><span><i style="background:${T().tier[3]}"></i>Pendaftar</span><span><i style="background:${T().brand}"></i>Hadir</span></div></div></section>
  <section class="section">${sectionHead('Tingkat Kehadiran per Event', 'Persentase pendaftar yang benar-benar hadir.')}
    <div class="card"><div id="c-sr" class="chart short"></div></div></section>
  ${fb.length ? `<section class="section">${sectionHead('Feedback Peserta', 'Rata-rata penilaian peserta (skala 1–5) untuk event bulan ini.')}<div class="card"><div id="c-fb" class="chart"></div><div class="legend">${fb.map((e, i) => `<span><i style="background:${['var(--seg-mkt)', 'var(--seg-hr)', 'var(--seg-bo)'][i % 3]}"></i>${esc(e.name)} (${e.feedback.n} responden)</span>`).join('')}</div></div><p class="kpi-desc" style="margin-top:8px">${esc(ev.feedback_note)}</p></section>` : ''}
  ${admin() && ev.later?.length ? `<section class="section">${sectionHead('Event Setelah Periode Laporan', 'Pendaftaran yang sudah masuk di sheet Master Event untuk event November–Desember. Belum masuk hitungan poin periode ini.')}<div class="grid g3">${ev.later.map(x => { const ms = x.registrants.filter(r => r.id).map(r => S.byId[r.id]).filter(Boolean); return `<div class="card"><div class="card-head"><div><div class="card-title">${esc(x.name)}</div><div class="card-sub">${tgl(x.date)}</div></div><span class="kpi-ico">${icon('calendar')}</span></div><div style="font-size:22px;font-weight:800" class="num has-pop" ${pop(x.name, `${x.rows} pendaftar`, 'Member yang sudah mendaftar.', ms)}>${x.rows} <small class="muted" style="font-size:13px">pendaftar</small></div><div class="kpi-desc">${ms.length} di antaranya member KULA</div></div>`; }).join('')}</div></section>` : ''}
  <section class="section">${sectionHead('Semua Event', 'Diurutkan dari yang terbaru.')}<div class="grid g3">${[...E].reverse().map(eventCard).join('')}</div></section>
  <section class="section">${sectionHead('Catatan', '')}${callout(esc(ev.event_note))}<div style="height:10px"></div>${callout(ev.interest_note_html, 'warn')}</section>`;
  bindAdd();
  const t = T();
  const labels = E.map(e => tgl(e.date));
  const evKeys = {};
  const evTip = richTooltip(ps => {
    const e = E[(Array.isArray(ps) ? ps[0] : ps).dataIndex];
    const people = eventPeople(e);
    const k = evKeys[e.i] ||= group(e.name, `${tgl(e.date)} · member yang hadir`, people);
    const con = admin() ? `<div class="tt-sub" style="margin-top:8px">Member yang hadir</div>${ttMembers(people, k)}` : '';
    return `<div class="tt"><div class="tt-title">${esc(e.name)}</div><div class="tt-sub">${tgl(e.date)}</div>
      <div style="display:grid;grid-template-columns:1fr auto;gap:2px 16px"><span>Pendaftar</span><b>${e.reg}</b><span>Hadir</span><b>${e.att}</b><span>Tidak hadir</span><b>${e.reg - e.att}</b><span>Kehadiran</span><b>${pct(e.att, e.reg, 0)}</b></div>${con}<a class="tt-all" href="#/event/${e.i}" style="background:var(--surface-3);color:var(--ink)!important">Buka halaman event →</a></div>`;
  }, 'axis');
  mountChart($('#c-ev'), baseOpt({ tooltip: evTip, xAxis: axisCat(labels, { axisLabel: { color: t.muted, fontSize: 11, rotate: 45 } }), yAxis: axisVal(),
    series: [{ name: 'Pendaftar', type: 'bar', barGap: '8%', barMaxWidth: 16, itemStyle: { color: t.tier[3], borderRadius: [4, 4, 0, 0] }, data: E.map(e => e.reg) },
      { name: 'Hadir', type: 'bar', barMaxWidth: 16, itemStyle: { color: t.brand, borderRadius: [4, 4, 0, 0] }, data: E.map(e => e.att) }] }), p => { location.hash = `#/event/${E[p.dataIndex].i}`; });
  mountChart($('#c-sr'), baseOpt({ tooltip: evTip, xAxis: axisCat(labels, { axisLabel: { color: t.muted, fontSize: 11, rotate: 45 } }), yAxis: axisVal({ max: 100, axisLabel: { formatter: '{value}%', color: t.muted } }),
    series: [{ type: 'line', smooth: false, symbolSize: 8, lineStyle: { width: 2, color: t.warn }, itemStyle: { color: t.warn }, areaStyle: { color: t.warn, opacity: 0.08 }, data: E.map(e => Math.round(e.att / e.reg * 100)) }] }), p => { location.hash = `#/event/${E[p.dataIndex].i}`; });
  if (fb.length) {
    const aspects = [['overall', 'Keseluruhan'], ['konten', 'Konten'], ['moderator', 'Moderator'], ['networking', 'Networking'], ['venue', 'Venue & logistik']];
    mountChart($('#c-fb'), baseOpt({ tooltip: richTooltip(ps => `<div class="tt"><div class="tt-title" style="margin-bottom:6px">${esc(ps[0].axisValue)}</div>${ps.map(p => `<div style="display:flex;justify-content:space-between;gap:16px"><span><i class="tt-key" style="background:${p.color}"></i>${esc(p.seriesName)}</span><b>${p.value} / 5</b></div>`).join('')}<div class="tt-none" style="margin-top:6px">Survei feedback diisi anonim, jadi nilainya tidak bisa ditautkan ke nama responden.</div></div>`, 'axis'),
      xAxis: axisCat(aspects.map(a => a[1])), yAxis: axisVal({ min: 0, max: 5 }),
      series: fb.map((e, i) => ({ name: e.name, type: 'bar', barMaxWidth: 34, itemStyle: { color: [t.seg.Marketing, t.seg.HR, t.seg['Business Owner']][i % 3], borderRadius: [4, 4, 0, 0] }, label: { show: true, position: 'top', color: t.ink2, fontSize: 11, fontWeight: 700 }, data: aspects.map(a => e.feedback[a[0]]) })) }));
  }
}

async function pageEvent(view, i) {
  const ev = await api('/api/events'); await members();
  const e = ev.events[+i];
  if (!e) { view.innerHTML = empty('Event tidak ditemukan', ''); return; }
  setCrumbs([['Event', '#/events'], [e.name, '']]);
  S.eventsAll = ev.events;
  const sr = e.att / e.reg * 100;
  const R = e.registrants || [];
  const came = R.filter(r => r.attended !== false), missed = R.filter(r => r.status === 'tidak_hadir' && !r.attended), unknown = R.filter(r => r.status === 'kosong' && !r.attended);
  const mem = l => l.filter(r => r.id), non = l => l.filter(r => !r.id);
  const hadir = eventPeople(e, 'hadir'), tidak = eventPeople(e, 'tidak');
  const noCol = R.length && R.every(r => r.attended === null);
  view.innerHTML = `
  <a class="link" href="#/events">${icon('back')} Semua event</a>
  <div class="page-head" style="margin-top:12px"><div><div class="eyebrow">${tgl(e.actual_date || e.date)}</div><h1>${esc(e.name)}</h1>${admin() && e.definition ? `<p class="lead">Kehadiran dihitung dari: ${esc(e.definition)}.</p>` : ''}</div>${eventInfo(e)}</div>
  <div class="grid g4">
    ${kpi({ label: 'Pendaftar', value: e.reg, ico: 'users', desc: admin() && R.length ? `${mem(R).length} member · ${non(R).length} non-member di sheet` : '', pop: pop('Pendaftar', e.reg, 'Member yang mendaftar.', eventPeople(e, 'semua'), mem(R).length || undefined) })}
    ${kpi({ label: 'Hadir', value: e.att, ico: 'check', color: 'var(--good)', desc: admin() && R.length ? `${mem(came).length} member · ${non(came).length} non-member` : '', pop: pop('Hadir', e.att, 'Member yang tercatat hadir.', hadir, mem(came).length || undefined) })}
    ${kpi({ label: 'Tidak hadir', value: e.reg - e.att, ico: 'out', color: 'var(--bad)', desc: noCol ? 'Tab event ini tidak punya kolom kehadiran' : (admin() && R.length ? `${mem(missed).length} member tercatat FALSE${unknown.length ? ` · ${unknown.length} baris status kosong` : ''}` : 'Pendaftar dikurangi yang hadir'), pop: pop('Tidak hadir', e.reg - e.att, 'Member yang mendaftar tapi tidak datang.', tidak, mem(missed).length || undefined, noCol ? 'Tab event ini tidak punya kolom kehadiran, jadi yang tidak hadir tidak bisa diketahui.' : undefined) })}
    ${kpi({ label: 'Tingkat kehadiran', value: `${Math.round(sr)}%`, ico: 'target', color: 'var(--warn)', extra: `<div style="margin-top:10px">${bar(sr, 100, 'var(--warn)')}</div>` })}
  </div>
  ${e.date_note ? `<div style="margin-top:16px">${callout(`<strong>Tanggal dikoreksi menjadi ${tgl(e.actual_date)}.</strong> ${esc(e.date_note)}`, 'warn', 'alert')}</div>` : ''}
  ${admin() && e.qualified != null ? `<div style="margin-top:16px">${callout(`<strong>Definisi hadir di laporan berbeda untuk event ini.</strong> Laporan menghitung ${e.att} orang berdasarkan kolom <em>Qualified</em>, sedangkan kolom kehadiran di sheet mencatat ${e.strict_attended} orang yang benar-benar hadir. Poin member mengikuti definisi laporan agar angkanya sama.`, 'warn', 'alert')}</div>` : ''}
  ${admin() && e.pdf && (e.pdf.reg !== e.reg || e.pdf.att !== e.att) ? `<div style="margin-top:16px">${callout(`<strong>Dua sumber mencatat angka berbeda.</strong> Laporan bulanan (HTML) mencatat ${e.reg} pendaftar / ${e.att} hadir, sedangkan PDF Monthly Meeting mencatat ${e.pdf.reg} pendaftar / ${e.pdf.att} hadir. Sheet Master Event berisi ${e.sheet_rows ?? '—'} baris pendaftar.`, 'warn', 'alert')}</div>` : ''}
  ${e.feedback || e.responses?.length ? `<section class="section">${sectionHead('Feedback Peserta', `${e.responses?.length || e.feedback.n} responden · skala 1–5`)}<div class="grid g4" style="grid-template-columns:repeat(5,minmax(0,1fr))">${[['overall', 'Keseluruhan'], ['konten', 'Konten'], ['moderator', 'Moderator'], ['networking', 'Networking'], ['venue', 'Venue & logistik']].map(([k, l]) => { const vals = (e.responses || []).map(x => x[k]).filter(v => v != null); const v = vals.length ? +(vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(2) : e.feedback?.[k]; return `<div class="card"><div class="kpi-desc">${l}</div><div class="kpi-value num" style="margin-top:6px">${v ?? '—'}<small>/ 5</small></div>${bar(v || 0, 5, 'var(--good)')}</div>`; }).join('')}</div>
    ${e.responses?.some(x => x.enjoy || x.improve) ? `<div class="grid g2" style="margin-top:16px"><div class="card"><div class="card-title">Yang paling disukai</div>${e.responses.filter(x => x.enjoy).slice(0, 8).map(x => `<div class="mrow" style="cursor:default;align-items:flex-start"><span class="kpi-ico">${icon('heart')}</span><div class="grow"><div class="kpi-desc" style="color:var(--ink-2)">"${esc(x.enjoy.slice(0, 220))}"</div>${admin() && x.name ? `<div class="kpi-desc">${x.id ? `<a class="link" href="#/member/${x.id}">${esc(x.name)}</a>` : esc(x.name)}</div>` : ''}</div></div>`).join('')}</div>
      <div class="card"><div class="card-title">Saran perbaikan</div>${e.responses.filter(x => x.improve).slice(0, 8).map(x => `<div class="mrow" style="cursor:default;align-items:flex-start"><span class="kpi-ico">${icon('spark')}</span><div class="grow"><div class="kpi-desc" style="color:var(--ink-2)">"${esc(x.improve.slice(0, 220))}"</div>${admin() && x.name ? `<div class="kpi-desc">${x.id ? `<a class="link" href="#/member/${x.id}">${esc(x.name)}</a>` : esc(x.name)}</div>` : ''}</div></div>`).join('')}</div></div>` : ''}</section>` : ''}
  ${admin() ? `<section class="section">${sectionHead('Kontributor', `Member yang menjadi MC, speaker, moderator, atau peran lain di event ini. Ketik nama di kolom perannya; setiap peran mendapat +${CONTRIB_PTS} poin.`)}
    ${e.contributors?.length ? `<div class="kpi-desc" style="margin-bottom:8px">Dari PDF Monthly Meeting</div><div class="grid g3">${e.contributors.map(c => c.id ? memberCard({ ...(S.byId[c.id] || {}), id: c.id, name: c.name, segment: c.segment, role: c.role }) : '').join('')}</div>` : ''}
    <div class="kpi-desc" style="margin:14px 0 8px">Dicatat di aplikasi</div><div class="card" id="rep-board">${contribBoardHtml((e.app_contributors || []).map(c => ({ ...c, member_id: c.id, member: S.byId[c.id] })), ROLES_ORDER, true)}</div></section>
  <section class="section">${sectionHead('Daftar Peserta', R.length ? `${R.length} baris di sheet Master Event. Member tertaut ke profilnya lewat email, nomor WhatsApp, atau nama lengkap.` : '')}
    ${R.length ? `<div class="tabs" id="ev-tabs"><button class="tab on" data-k="hadir">Hadir<span class="count">${came.length}</span></button>${noCol ? '' : `<button class="tab" data-k="tidak">Tidak hadir<span class="count">${missed.length}</span></button>${unknown.length ? `<button class="tab" data-k="kosong">Status kosong<span class="count">${unknown.length}</span></button>` : ''}`}<button class="tab" data-k="semua">Semua pendaftar<span class="count">${R.length}</span></button></div><div id="ev-list" style="margin-top:12px"></div>`
      : empty('Daftar peserta tidak tersedia', 'Tab event ini tidak ada di sheet Master Event.', 'users')}</section>` : ''}`;
  if (admin()) {
    bindContribBoard($('#rep-board'), e.event_key, (e.app_contributors || []).map(c => ({ ...c, member_id: c.id })), () => route());
  }
  if (admin() && R.length) {
    const draw = k => {
      const l = k === 'hadir' ? came : k === 'tidak' ? missed : k === 'kosong' ? unknown : R;
      $('#ev-list').innerHTML = table([{ t: 'Nama' }, { t: 'Status' }, { t: 'Segmen' }, { t: 'Poin' }, { t: 'Hadir' }], [...l].sort((a, b) => (b.id ? 1 : 0) - (a.id ? 1 : 0)).map(r => {
        const m = r.id && S.byId[r.id];
        return [m ? `<b>${esc(m.name)}</b>${m.name.toLowerCase() !== r.name.toLowerCase() ? `<div class="kpi-desc">di sheet: ${esc(r.name)}</div>` : ''}` : esc(r.name || '—'), m ? (m.churn ? '<span class="chip bad">Member · churn</span>' : '<span class="chip good">Member</span>') : '<span class="chip">Non-member / tidak tertaut</span>', m ? segChip(m.segment) : '—', m ? `${fmt(m.score)} · ${esc(m.tier)}` : '—', r.status === 'daftar_setelah_event' ? '<span class="chip warn">Daftar setelah event</span>' : r.attended === null ? '<span class="muted">tidak ada kolom</span>' : r.attended ? '<span class="chip good">Hadir</span>' : r.status === 'kosong' ? '<span class="chip">Kosong</span>' : '<span class="chip bad">Tidak hadir</span>'];
      }), { links: [...l].sort((a, b) => (b.id ? 1 : 0) - (a.id ? 1 : 0)).map(r => r.id ? `#/member/${r.id}` : null) });
    };
    draw('hadir');
    $$('#ev-tabs .tab').forEach(b => b.onclick = () => { $$('#ev-tabs .tab').forEach(x => x.classList.toggle('on', x === b)); draw(b.dataset.k); });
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
const MODAL = (() => {
  const bd = Object.assign(document.createElement('div'), { className: 'modal-bd' });
  bd.innerHTML = '<div class="modal" role="dialog" aria-modal="true"></div>';
  document.body.appendChild(bd);
  bd.addEventListener('mousedown', e => { if (e.target === bd) closeModal(); });
  return bd;
})();
function closeModal() { MODAL.classList.remove('open'); }
function openModal(title, body, { submit = 'Simpan', onSubmit, wide = false, sub = '' } = {}) {
  const m = $('.modal', MODAL);
  m.classList.toggle('wide', wide);
  m.innerHTML = `<div class="modal-head"><div><h2>${title}</h2>${sub ? `<p class="section-desc">${sub}</p>` : ''}</div><button class="icon-btn" type="button" data-close aria-label="Tutup">${icon('x')}</button></div>
    <form class="modal-body" novalidate>${body}<div class="modal-err" hidden></div></form>
    <div class="modal-foot"><button class="btn ghost" type="button" data-close>${onSubmit ? 'Batal' : 'Tutup'}</button>${onSubmit ? `<button class="btn" type="button" data-submit>${submit}</button>` : ''}</div>`;
  MODAL.classList.add('open');
  $$('[data-close]', m).forEach(b => b.onclick = closeModal);
  const form = $('form', m);
  if (onSubmit) {
    const btn = $('[data-submit]', m), err = $('.modal-err', m);
    const go = async () => {
      err.hidden = true; btn.disabled = true;
      try { if (await onSubmit(form, m) !== false) closeModal(); } catch (ex) { err.textContent = ex.message; err.hidden = false; } finally { btn.disabled = false; }
    };
    btn.onclick = go;
    form.onsubmit = e => { e.preventDefault(); go(); };
  }
  setTimeout(() => $('input:not([type=checkbox]):not([type=hidden]),select,textarea', form)?.focus(), 40);
  return m;
}
const formData = form => Object.fromEntries([...new FormData(form).entries()].filter(([k]) => !k.startsWith('_')));
const STATUS_CLS = { Rencana: '', Persiapan: 'warn', Berjalan: 'tier', Selesai: 'good', Dibatalkan: 'bad' };
const DECISION_CLS = { pending: 'warn', approved: 'good', declined: 'bad' };
const statusChip = st => `<span class="chip ${STATUS_CLS[st] || ''}">${esc(st || 'Rencana')}</span>`;

// ---------- event info form ----------
function eventFormHtml(e, meta) {
  const v = k => esc(e[k] ?? '');
  const opt = (list, cur) => list.map(x => `<option ${x === cur ? 'selected' : ''}>${esc(x)}</option>`).join('');
  return `<div class="form-grid">
    <label class="fld span2"><span>Nama event *</span><input class="input" name="name" value="${v('name')}" placeholder="mis. KULA HR Talks &amp; Connect" maxlength="200"></label>
    <label class="fld"><span>Jam</span><input class="input" name="time" value="${v('time')}" placeholder="mis. 14.00–17.00 WIB"></label>
    <label class="fld"><span>Format</span><select class="select" name="format">${opt(meta.formats, e.format)}</select></label>
    <label class="fld span2"><span>Segmen sasaran</span><select class="select" name="segment">${opt(['Semua segmen', ...SEGMENTS], e.segment)}</select></label>
    <label class="fld span2"><span>Deskripsi</span><textarea class="input" name="description" rows="3" placeholder="Tema, tujuan, dan siapa yang cocok ikut">${v('description')}</textarea></label>
    ${e.event_id ? `<label class="fld"><span>Status event</span><select class="select" name="status">${opt(meta.statuses, e.status)}</select></label>
    <label class="fld"><span>Kapasitas peserta</span><input class="input" type="number" min="0" name="capacity" value="${v('capacity')}" placeholder="mis. 40"></label>` : ''}
  </div>`;
}

function openEventModal(meta, e = null) {
  if (e) {
    openModal('Ubah informasi event', eventFormHtml(e, meta), { onSubmit: async form => { await post(`/api/app-events/${e.event_id}`, formData(form)); toast('Informasi event tersimpan'); route(); } });
    return;
  }
  openModal('Tambah event', eventFormHtml({ format: 'Offline', segment: 'Semua segmen' }, meta), {
    submit: 'Buat event', sub: 'Tanggal, lokasi, PIC, dan form pendaftaran diatur di checklist setelah event dibuat.',
    onSubmit: async form => { const r = await post('/api/app-events', formData(form)); toast('Event dibuat · checklist siap diisi'); location.hash = `#/ev/${r.event_id}`; },
  });
}
const formLink = token => (window.CV_FORM_URL ? window.CV_FORM_URL(token) : `${location.origin}/daftar/${token}`);

// ---------- event card on the Events page ----------
function appEventCard(e) {
  const p = e.progress, col = p.pct === 100 ? 'var(--good)' : p.pct >= 50 ? 'var(--brand)' : 'var(--warn)';
  const st = (l, v, c) => `<div class="ev-stat"><div class="kpi-desc">${l}</div><b class="num"${c ? ` style="color:${c}"` : ''}>${v}</b></div>`;
  return `<a class="card click" href="#/ev/${e.event_id}"><div class="card-head"><div><div class="card-title">${esc(e.name)}</div><div class="card-sub">${e.date ? tgl(e.date) : 'Tanggal belum ditentukan'}${e.time ? ` · ${esc(e.time)}` : ''}${e.format ? ` · ${esc(e.format)}` : ''}</div></div>${statusChip(e.status)}</div>
    <div class="ev-stats">${st('Pendaftar', e.reg)}${st('Menunggu', e.pending, e.pending ? 'var(--warn)' : '')}${st('Disetujui', e.approved, 'var(--good)')}</div>
    ${bar(p.pct, 100, col)}<div class="meter-row"><span>Checklist</span><span>${p.total ? `${p.done}/${p.total} · ${p.pct}%` : 'belum ada item'}</span></div></a>`;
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
      : '<div class="kpi-desc" style="padding:8px">Tidak ada member yang cocok.</div>';
  };
  inp.oninput = draw;
  inp.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); $('.mp-opt', res)?.click(); } };
  res.onclick = e => { const b = e.target.closest('[data-mid]'); if (!b) return; onPick(S.byId[b.dataset.mid]); inp.value = ''; res.innerHTML = ''; inp.focus(); };
}

// ---------- contributors ----------
function contribRow(c, removable) {
  const m = c.member || { name: '(member tidak aktif)', segment: '' };
  const name = admin() && m.id ? `<a class="link" href="#/member/${m.id}">${esc(m.name)}</a>` : esc(m.name);
  return `<div class="mrow contrib-row" style="cursor:default">${avatar(m)}<div class="grow"><div class="mcard-name">${name}</div><div class="mcard-role">${esc([m.role, m.company].filter(Boolean).join(' · ') || m.segment || '')}</div></div>
    <span class="chip tier">${esc(c.role)}</span><span class="chip good">+${c.points} poin</span>${removable ? `<button class="icon-btn sm" type="button" data-rm-c="${c.contrib_id}" data-tip="Hapus kontributor" aria-label="Hapus kontributor">${icon('x')}</button>` : ''}</div>`;
}
function bindContribRemove(root, done) {
  $$('[data-rm-c]', root).forEach(b => b.onclick = async () => {
    if (!confirm('Hapus kontributor ini? Poin kontributornya (+20) ikut dicabut.')) return;
    try { await post('/api/contributors', { remove: b.dataset.rmC }); toast('Kontributor dihapus'); done(); } catch (ex) { toast(ex.message); }
  });
}
// one column per role (MC, Moderator, Speaker, ...): type a name, pick it, done (+20 points each)
function contribBoardHtml(list, roles, W) {
  const shown = W ? roles : roles.filter(r => list.some(c => c.role === r));
  const extra = [...new Set(list.map(c => c.role).filter(r => !roles.includes(r)))];
  const col = r => { const l = list.filter(c => c.role === r);
    return `<div class="cb-col" data-role="${esc(r)}"><div class="cb-head"><span>${esc(r)}</span><span class="kpi-desc">${l.length || ''}</span></div>
      ${l.map(c => { const m = c.member || { name: '(member tidak aktif)' }; return `<div class="cb-person">${avatar(m, 'sm')}<span class="grow">${admin() && m.id ? `<a class="link" href="#/member/${m.id}">${esc(m.name)}</a>` : esc(m.name)}<span class="kpi-desc">${esc(m.company || m.segment || '')}</span></span>${W ? `<button class="icon-btn sm" type="button" data-rm-c="${c.contrib_id}" aria-label="Hapus" data-tip="Hapus">${icon('x')}</button>` : ''}</div>`; }).join('')}
      ${W ? `<div class="cb-add"><input class="input" data-mp-q placeholder="Ketik nama…" autocomplete="off"><div class="mp-res" data-mp-res></div></div>` : (l.length ? '' : '<div class="kpi-desc">—</div>')}</div>`; };
  return (shown.length || extra.length) ? `<div class="cb-grid">${[...shown, ...extra].map(col).join('')}</div>` : '<div class="kpi-desc">Belum ada kontributor tercatat.</div>';
}
function bindContribBoard(root, eventKey, list, reload) {
  $$('.cb-col', root).forEach(colEl => {
    if (!$('[data-mp-q]', colEl)) return;
    const role = colEl.dataset.role;
    bindPicker(colEl, async m => {
      try { const r = await post('/api/contributors', { event_key: eventKey, people: [{ member_id: m.id, role }] }); toast(r.added ? `${m.name} dicatat sebagai ${role} · +${r.points_each} poin` : 'Sudah tercatat'); reload(); } catch (ex) { toast(ex.message); }
    }, () => new Set(list.filter(c => c.role === role).map(c => c.member_id || c.id)));
  });
  bindContribRemove(root, reload);
}
async function openContributorModal({ eventKey, eventName, memberId, onDone }) {
  await members();
  const opts = await api('/api/event-options');
  const sel = memberId ? [{ m: S.byId[memberId], role: opts.roles[0] }] : [];
  const roleList = `<datalist id="roles-dl">${opts.roles.map(r => `<option value="${esc(r)}">`).join('')}</datalist>`;
  const body = `${roleList}
    ${eventKey ? `<div class="fld"><span>Event</span><div class="fixed-val">${esc(eventName)}</div></div>`
      : `<label class="fld"><span>Event *</span><select class="select" name="event_key">${opts.events.map(e => `<option value="${esc(e.key)}">${tgl(e.date)} · ${esc(e.name)}${e.kind === 'Event aplikasi' ? '' : ' (laporan)'}</option>`).join('')}</select></label>`}
    ${memberId ? '' : `<div class="fld" style="margin-top:12px"><span>Cari member</span><input class="input" data-mp-q placeholder="Ketik nama atau perusahaan (min. 2 huruf)…" autocomplete="off"><div class="mp-res" data-mp-res></div></div>`}
    <div class="fld" style="margin-top:12px"><span>Kontributor terpilih &amp; perannya</span><div id="cm-sel"></div></div>
    <div style="margin-top:14px">${callout(`Setiap peran langsung menambah <strong>+${opts.contrib_points} poin</strong> ke skor member (setara hadir 1 event). Peran bisa dipilih dari daftar atau diketik sendiri.`, 'good', 'mic')}</div>`;
  const m = openModal('Tambah kontributor', body, {
    submit: 'Simpan kontributor',
    onSubmit: async form => {
      const key = eventKey || form.elements.event_key.value;
      $$('#cm-sel [data-i]', form).forEach(r => { sel[+r.dataset.i].role = $('input', r).value.trim(); });
      if (!sel.length) throw new Error('Pilih minimal satu member.');
      if (sel.some(x => !x.role)) throw new Error('Isi peran untuk setiap orang.');
      const r = await post('/api/contributors', { event_key: key, people: sel.map(x => ({ member_id: x.m.id, role: x.role })) });
      toast(r.added ? `${r.added} kontributor dicatat · +${r.points_each} poin masing-masing` : 'Sudah tercatat sebelumnya, tidak ada yang ditambahkan');
      onDone?.();
    },
  });
  const draw = () => {
    $('#cm-sel', m).innerHTML = sel.length ? sel.map((x, i) => `<div class="cm-row" data-i="${i}">${avatar(x.m, 'sm')}<div class="grow"><b>${esc(x.m.name)}</b><div class="kpi-desc">${esc([x.m.role, x.m.company].filter(Boolean).join(' · '))}</div></div>
      <input class="input cm-role" list="roles-dl" value="${esc(x.role)}" placeholder="Peran" aria-label="Peran">${memberId ? '' : `<button type="button" class="icon-btn sm" data-rm="${i}" aria-label="Hapus">${icon('x')}</button>`}</div>`).join('')
      : '<div class="kpi-desc">Belum ada yang dipilih. Cari nama di atas lalu klik untuk menambahkan; bisa lebih dari satu orang.</div>';
    $$('[data-rm]', m).forEach(b => b.onclick = () => { sync(); sel.splice(+b.dataset.rm, 1); draw(); });
  };
  const sync = () => $$('#cm-sel [data-i]', m).forEach(r => { sel[+r.dataset.i].role = $('input', r).value; });
  if (!memberId) bindPicker(m, mm => { sync(); sel.push({ m: mm, role: opts.roles[0] }); draw(); }, () => new Set(sel.map(x => x.m.id)));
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
  return m ? `<span class="chip good">Member KULA</span> ${segChip(m.segment)}` : '<span class="chip">Non-member / tidak tertaut</span>';
}
function regFlagsChip(r) {
  const f = r.bg.flags, bad = f.filter(x => x.kind === 'bad').length, warn = f.filter(x => x.kind === 'warn').length;
  return bad ? `<span class="chip bad">${icon('alert')} ${bad + warn} perlu dicek</span>` : warn ? `<span class="chip warn">${icon('alert')} ${warn} perlu dicek</span>` : '<span class="chip good">Aman</span>';
}
function decisionButtons(r) {
  return `<div class="dec-btns">${r.decision !== 'approved' ? `<button class="btn sm good" type="button" data-dec="approved" data-rid="${r.reg_id}">Setujui</button>` : ''}${r.decision !== 'declined' ? `<button class="btn sm bad" type="button" data-dec="declined" data-rid="${r.reg_id}">Tolak</button>` : ''}${r.decision !== 'pending' ? `<button class="btn sm ghost" type="button" data-dec="pending" data-rid="${r.reg_id}">Batalkan</button>` : ''}</div>`;
}
function openBackground(r, d, reload) {
  const m = r.bg.member, W = d.can_write;
  const kv = rows => `<dl class="kv">${rows.filter(x => x[1] != null && x[1] !== '').map(([k, v]) => `<dt>${esc(k)}</dt><dd>${v}</dd>`).join('')}</dl>`;
  const ans = Object.entries(r.answers || {});
  const dr = $('#drawer');
  dr.innerHTML = `<div class="drawer-head"><div class="row"><div style="flex:1;min-width:0"><div class="eyebrow">Background check pendaftar</div><h2 style="font-size:18px">${esc(r.name || m?.name || '—')}</h2>
      <div class="kpi-desc">${esc([r.job_role || m?.role, r.company || m?.company].filter(Boolean).join(' · ') || '—')}</div>
      <div class="chips" style="margin-top:8px">${regOrigin(r)}${m ? tierChip(m.tier) : ''}<span class="chip ${DECISION_CLS[r.decision]}">${esc(d.decisions[r.decision])}</span></div></div>
    <button class="icon-btn" id="drawer-close" aria-label="Tutup">${icon('x')}</button></div></div>
    <div class="drawer-body bg-body">
      ${r.bg.flags.length ? `<div class="bg-sec">Catatan pengecekan</div>${flagList(r.bg.flags)}` : ''}
      <div class="bg-sec">Data dari form pendaftaran</div>
      ${kv([['Email', esc(r.email)], ['WhatsApp', esc(r.phone)], ['Perusahaan', esc(r.company)], ['Jabatan', esc(r.job_role)], ['Tahu event dari', esc(r.heard_from)], ['Waktu daftar', esc(r.submitted_at)], ['Sumber data', esc(r.source)], ['Cara dicocokkan', esc(r.match_method || '—')]])}
      ${ans.length ? `<div class="bg-sec">Jawaban lain di form</div>${kv(ans.map(([k, v]) => [k, esc(v)]))}` : ''}
      ${m ? `<div class="bg-sec">Profil member KULA</div>
      ${kv([['Segmen', esc(m.segment)], ['Tier & poin', `${esc(m.tier)} · ${fmt(m.score)} poin`], ['Event dihadiri', `${m.events} event${m.missed ? ` · ${m.missed}× daftar tidak hadir` : ''}`], ['Pesan WhatsApp', `${fmt(m.wa)}${m.wa_last ? ` · terakhir ${tgl(m.wa_last)}` : ''}`],
        ['Status grup WA', esc(m.wa_status || '—')], ['Bergabung', m.join ? tgl(m.join) : '—'], ['Churn', m.churn ? `<span class="chip bad">${tgl(m.churn)}</span>` : 'Tidak'], ['Kontributor', m.contributor ? 'Pernah' : 'Belum'],
        ['Jenjang karier', esc(m.stage)], ['Pengalaman', esc(lid(m.exp))], ['Industri', esc(m.industry)], ['Domisili', esc([m.city, m.province].filter(Boolean).join(', '))], ['Pengguna Mekari', esc(m.mekari)], ['Enterprise', esc(m.enterprise)],
        ['Ingin berkontribusi', esc((m.interests || []).map(lid).join(', '))]])}
      ${r.bg.history.length ? `<div class="bg-sec">Riwayat di KULA</div>${r.bg.history.map(h => `<div class="mrow" style="cursor:default"><span class="kpi-ico">${icon(h.what.startsWith('Hadir') ? 'check' : h.what.startsWith('Kontributor') ? 'mic' : 'x')}</span><div class="grow"><div style="font-weight:700">${esc(h.name)}</div><div class="kpi-desc">${tgl(h.date)} · ${esc(h.what)}</div></div></div>`).join('')}` : ''}
      ${r.bg.other_app_events?.length ? `<div class="bg-sec">Event lain di aplikasi</div>${r.bg.other_app_events.map(p => `<div class="kpi-desc">${tgl(p.date)} · ${esc(p.name)} · <b>${esc(d.decisions[p.decision])}</b></div>`).join('')}` : ''}` : ''}
      ${r.decision_note ? `<div class="bg-sec">Catatan keputusan</div><div class="kpi-desc">"${esc(r.decision_note)}" — ${esc(r.decided_by || '')}</div>` : ''}
    </div>
    <div class="drawer-nav bg-foot">${decisionButtons(r)}${admin() && m ? `<a class="link" href="#/member/${m.id}">Profil lengkap ${icon('right')}</a>` : ''}${W ? `<button class="btn sm ghost" type="button" id="bg-del">Hapus</button>` : ''}</div>`;
  $('#drawer-close').onclick = closeDrawer;
  bindDecisions(dr, d, () => { closeDrawer(); reload(); });
  const del = $('#bg-del');
  if (del) del.onclick = async () => { if (!confirm('Hapus pendaftar ini dari event?')) return; await post(`/api/registrations/${r.reg_id}`, { delete: true }); closeDrawer(); toast('Pendaftar dihapus'); reload(); };
  dr.classList.add('open'); dr.setAttribute('aria-hidden', 'false'); $('#drawer-backdrop').classList.add('open');
}
function bindDecisions(root, d, reload) {
  $$('[data-dec]', root).forEach(b => b.onclick = async ev => {
    ev.stopPropagation();
    const rid = b.dataset.rid, dec = b.dataset.dec;
    const save = async note => { await post(`/api/registrations/${rid}`, { decision: dec, note: note || '' }); toast(dec === 'approved' ? 'Pendaftar disetujui' : dec === 'declined' ? 'Pendaftar ditolak' : 'Keputusan dibatalkan'); reload(); };
    if (dec === 'declined') {
      openModal('Tolak pendaftar', '<label class="fld"><span>Alasan (opsional, hanya terlihat oleh tim)</span><textarea class="input" name="note" rows="3" placeholder="mis. bukan target segmen, kuota penuh"></textarea></label>',
        { submit: 'Tolak', onSubmit: async form => save(form.elements.note.value) });
    } else {
      try { await save(); } catch (ex) { toast(ex.message); }
    }
  });
  $$('[data-att]', root).forEach(s => {
    s.onclick = e => e.stopPropagation();
    s.onchange = async () => {
      try { await post(`/api/registrations/${s.dataset.att}`, { attended: s.value === '' ? null : s.value === '1' }); toast(s.value === '1' ? `Tercatat hadir · +20 poin` : 'Kehadiran disimpan'); reload(); } catch (ex) { toast(ex.message); }
    };
  });
}
function openImportModal(e, reload) {
  openModal('Import pendaftar dari Google Form', `
    ${callout('Di Google Form: buka tab <b>Responses</b> → ikon Google Sheets → di Sheets pilih <b>File › Download › CSV</b>. Kolom nama, email, nomor WhatsApp, perusahaan, jabatan, dan "tahu event dari mana" dikenali otomatis. Kolom lain ikut disimpan dan masuk ke analisis. Pendaftar yang sudah ada (email / nomor sama) dilewati, jadi file yang sama aman di-import ulang.')}
    <label class="fld" style="margin-top:14px"><span>File CSV</span><input class="input" type="file" name="_file" accept=".csv,text/csv"></label>`, {
    submit: 'Import',
    onSubmit: async form => {
      const f = form.elements._file.files[0];
      if (!f) throw new Error('Pilih file CSV dulu.');
      const r = await api(`/api/app-events/${e.event_id}/registrants`, { method: 'POST', headers: { 'Content-Type': 'text/csv', 'x-filename': encodeURIComponent(f.name) }, body: await f.text() });
      resetData();
      toast(`${r.added} pendaftar ditambahkan${r.duplicates ? ` · ${r.duplicates} duplikat dilewati` : ''}`);
      reload();
    },
  });
}
function openManualModal(e, reload) {
  let picked = null;
  const m = openModal('Tambah pendaftar', `
    <div class="fld"><span>Member KULA? Cari dulu (opsional)</span><input class="input" data-mp-q placeholder="Ketik nama member…" autocomplete="off"><div class="mp-res" data-mp-res></div><div id="mm-picked"></div></div>
    <div class="form-grid" style="margin-top:12px">
      <label class="fld span2"><span>Nama *</span><input class="input" name="name"></label>
      <label class="fld"><span>Email</span><input class="input" name="email" type="email"></label>
      <label class="fld"><span>Nomor WhatsApp</span><input class="input" name="phone"></label>
      <label class="fld"><span>Perusahaan</span><input class="input" name="company"></label>
      <label class="fld"><span>Jabatan</span><input class="input" name="job_role"></label>
      <label class="fld span2"><span>Tahu event dari</span><input class="input" name="heard_from" placeholder="mis. Grup WhatsApp KULA, Instagram, teman"></label>
    </div>`, {
    onSubmit: async form => { await post(`/api/app-events/${e.event_id}/registrants`, { ...formData(form), member_id: picked?.id || '' }); toast('Pendaftar ditambahkan'); reload(); },
  });
  if (admin()) members().then(() => bindPicker(m, mm => {
    picked = mm;
    const f = $('form', m).elements;
    f.name.value = mm.name; f.company.value = mm.company || ''; f.job_role.value = mm.role || '';
    $('#mm-picked', m).innerHTML = `<div class="cm-row">${avatar(mm, 'sm')}<div class="grow"><b>${esc(mm.name)}</b><div class="kpi-desc">Email &amp; nomor diambil dari data registrasi member</div></div></div>`;
  }));
}

// ---------- analysis ----------
function countBars(items) {
  const max = Math.max(...items.map(x => x.n), 1), tot = items.reduce((a, x) => a + x.n, 0);
  return items.map(x => `<div class="cbar"><div class="meter-row"><span class="cbar-l">${esc(x.label)}</span><span>${x.n} <span class="muted">(${pct(x.n, tot, 0)})</span></span></div>${bar(x.n, max, 'var(--brand)', true)}</div>`).join('');
}
function analysisHtml(a) {
  if (!a.n) return empty('Belum ada data untuk dianalisis', 'Analisis muncul otomatis setelah pendaftar di-import dari Google Form atau ditambahkan manual.', 'pie');
  return `<div class="card"><div class="card-title" style="margin-bottom:8px">Ringkasan</div><ul class="facts">${a.facts.map(f => `<li>${esc(f)}</li>`).join('')}</ul></div>
    <div class="grid g3" style="margin-top:16px">${a.breakdowns.map(b => `<div class="card"><div class="card-title" style="margin-bottom:6px">${esc(b.title)}</div>${countBars(b.items)}</div>`).join('')}</div>
    ${a.questions.length ? `<h3 class="sub-title">Jawaban pertanyaan di form</h3><div class="grid g2">${a.questions.map(q => `<div class="card"><div class="card-title">${esc(q.q)}</div><div class="card-sub" style="margin-bottom:8px">${q.answered} menjawab${q.multi ? ' · bisa pilih lebih dari satu' : ''}</div>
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
    const e = d.event, W = d.can_write, R = d.registrants, p = e.progress;
    setCrumbs([['Event', '#/events'], [e.name, '']]);
    const counts = { pending: R.filter(r => r.decision === 'pending').length, approved: R.filter(r => r.decision === 'approved').length, declined: R.filter(r => r.decision === 'declined').length, all: R.length };
    const ck = d.checklist;
    const loc = e.location && /^https?:\/\//.test(e.location) ? `<a class="link" href="${esc(e.location)}" target="_blank" rel="noopener">Buka link</a>` : esc(e.location || '—');
    view.innerHTML = `
    <a class="link" href="#/events">${icon('back')} Semua event</a>
    <div class="page-head" style="margin-top:12px"><div><div class="eyebrow">${e.date ? tgl(e.date) : 'Tanggal belum ditentukan'}${e.time ? ` · ${esc(e.time)}` : ''}${e.format ? ` · ${esc(e.format)}` : ''}</div><h1>${esc(e.name)}</h1>
      <div class="chips" style="margin-top:10px">${statusChip(e.status)}${e.segment ? `<span class="chip">${esc(e.segment)}</span>` : ''}${e.pic ? `<span class="chip">PIC: ${esc(e.pic)}</span>` : ''}</div>
      ${e.description ? `<p class="lead" style="margin-top:10px">${esc(e.description)}</p>` : ''}</div>
      ${W ? `<div class="head-actions"><button class="btn ghost" id="ae-edit">Ubah info</button><button class="btn ghost" id="ae-del">Hapus event</button></div>` : ''}</div>
    <div class="grid g4">
      ${kpi({ label: 'Pendaftar', value: e.reg, ico: 'users', desc: `${e.members} member KULA · ${e.reg - e.members} non-member${e.capacity ? ` · kapasitas ${e.capacity}` : ''}` })}
      ${kpi({ label: 'Menunggu review', value: e.pending, ico: 'info', color: 'var(--warn)', desc: e.pending ? 'Perlu di-approve atau di-decline' : 'Semua pendaftar sudah direview' })}
      ${kpi({ label: 'Disetujui', value: e.approved, ico: 'check', color: 'var(--good)', desc: `${e.declined} ditolak` })}
      ${kpi({ label: 'Hadir', value: e.attended, ico: 'calendar', color: 'var(--brand)', desc: e.approved ? `${pct(e.attended, e.approved, 0)} dari yang disetujui · +20 poin per member hadir` : 'Diisi setelah event berlangsung' })}
    </div>
    <div class="grid g-side" style="margin-top:16px">
      <div class="card"><div class="card-head"><div><div class="card-title">Checklist event</div><div class="card-sub">${p.total ? `${p.done} dari ${p.total} item selesai` : 'Belum ada item'}</div></div><span class="ck-pct num">${p.pct}%</span></div>
        ${bar(p.pct, 100, p.pct === 100 ? 'var(--good)' : 'var(--brand)')}
        <datalist id="pic-dl">${[...new Set([e.pic, ...ck.map(x => x.pic)].filter(Boolean))].map(x => `<option value="${esc(x)}">`).join('')}</datalist>
        <div class="ck-group"><div class="ck-phase-head">Detail event<span class="kpi-desc">${e.details.filter(x => x.done).length}/${e.details.length}</span></div>
          ${e.details.map(x => { const ic = `<span class="det-ico ${x.done ? 'on' : ''}">${x.done ? icon('check') : ''}</span>`;
            if (x.key === 'form') return `<div class="ck-row det ${x.done ? 'done' : ''}">${ic}<span class="det-l">${esc(x.label)}</span><span class="det-v">${e.form_token ? `<a class="link" href="#ae-form" data-goto-form>Lihat form</a>` : W ? `<button class="btn sm" type="button" data-form-create>Buat form</button>` : 'Belum dibuat'}</span></div>`;
            const val = e[x.key] || '', show = x.key === 'date' ? (val ? tgl(val) : '—') : (val || '—');
            const ph = { time: 'mis. 14.00–17.00 WIB', location: 'Nama venue / alamat, atau link Zoom', pic: 'Nama penanggung jawab' }[x.key] || '';
            return `<div class="ck-row det ${x.done ? 'done' : ''}">${ic}<span class="det-l">${esc(x.label)}</span>${W ? `<input class="input det-in" ${x.key === 'date' ? 'type="date"' : ''} ${x.key === 'pic' ? 'list="pic-dl"' : ''} data-det="${x.key}" value="${esc(val)}" placeholder="${esc(ph)}">` : `<span class="det-v">${esc(show)}</span>`}</div>`; }).join('')}</div>
        ${d.phases.map(ph => { const l = ck.filter(x => x.phase === ph); if (!l.length && !W) return ''; const dn = l.filter(x => x.done).length;
          return `<div class="ck-group"><div class="ck-phase-head">${esc(ph)}<span class="kpi-desc">${dn}/${l.length}</span></div>
          ${l.map(x => `<div class="ck-row ${x.done ? 'done' : ''}"><label class="ck-item"><input type="checkbox" data-ck-id="${x.item_id}" ${x.done ? 'checked' : ''} ${W ? '' : 'disabled'}><span>${esc(x.label)}</span></label>${W ? `<input class="input ck-pic" list="pic-dl" data-ck-pic="${x.item_id}" value="${esc(x.pic || '')}" placeholder="PIC" aria-label="PIC">` : (x.pic ? `<span class="chip">PIC: ${esc(x.pic)}</span>` : '<span class="kpi-desc">PIC belum diisi</span>')}${W ? `<button class="icon-btn sm" type="button" data-ck-del="${x.item_id}" aria-label="Hapus item" data-tip="Hapus item">${icon('x')}</button>` : ''}</div>`).join('')}
          ${W ? `<div class="ck-add"><input class="input" placeholder="Tambah item ${esc(ph.toLowerCase())}…" data-ck-new="${esc(ph)}"><button class="btn ghost" type="button" data-ck-addp="${esc(ph)}" aria-label="Tambah item">${icon('plus')}</button></div>` : ''}</div>`; }).join('')}</div>
      <div style="display:grid;gap:16px;align-content:start">
        <div class="card" id="ae-form"><div class="card-head"><div><div class="card-title">Form pendaftaran</div><div class="card-sub">Form buatan Communiverse untuk dibagikan ke audiens. Isian langsung masuk ke daftar pendaftar di bawah.</div></div>${e.form_token ? `<span class="chip ${d.form.open ? 'good' : 'bad'}">${d.form.open ? 'Dibuka' : 'Ditutup'}</span>` : ''}</div>
          ${e.form_token ? `<div class="form-link"><input class="input" readonly value="${esc(formLink(e.form_token))}" id="fl-url" aria-label="Link form"><button class="btn sm" type="button" id="fl-copy">Salin</button><a class="btn sm ghost" href="${esc(formLink(e.form_token))}" target="_blank" rel="noopener">Buka</a></div>
            <div class="kpi-desc" style="margin-top:8px">Isian standar: nama, email, WhatsApp, perusahaan, jabatan, tahu event dari mana${d.form.questions.length ? ` + ${d.form.questions.length} pertanyaan tambahan` : ''}.</div>
            ${W ? `<div class="head-actions" style="margin-top:10px"><button class="btn sm ghost" type="button" id="fl-q">Atur pertanyaan</button><button class="btn sm ghost" type="button" id="fl-toggle">${d.form.open ? 'Tutup pendaftaran' : 'Buka pendaftaran'}</button></div>` : ''}`
            : (W ? `<button class="btn" type="button" data-form-create>${icon('plus')} Buat form pendaftaran</button>` : '<div class="kpi-desc">Form belum dibuat.</div>')}</div>
        <div class="card"><div class="card-title" style="margin-bottom:10px">Informasi event</div><dl class="kv">
          <dt>Tanggal</dt><dd>${e.date ? tgl(e.date) : '—'}${e.time ? `, ${esc(e.time)}` : ''}</dd><dt>Format</dt><dd>${esc(e.format || '—')}</dd><dt>Lokasi / link</dt><dd>${loc}</dd>
          <dt>Segmen sasaran</dt><dd>${esc(e.segment || '—')}</dd><dt>Kapasitas</dt><dd>${e.capacity ? `${e.capacity} orang` : '—'}</dd><dt>PIC</dt><dd>${esc(e.pic || '—')}</dd>
          <dt>Dibuat oleh</dt><dd>${esc(e.created_by || '—')} · ${tgl(e.created_at)}</dd></dl></div>
      </div>
    </div>
    <section class="section">${sectionHead('Kontributor', `Tinggal ketik nama di kolom perannya. Setiap peran langsung menambah +${d.contrib_points} poin ke skor member.`)}<div class="card">${contribBoardHtml(d.contributors, d.roles, W)}</div></section>
    <section class="section">${sectionHead('Pendaftar', 'Setiap pendaftar perlu di-approve atau di-decline. Klik baris untuk melihat background check: data form, profil, dan riwayatnya di KULA.', W ? `<div class="head-actions"><button class="btn ghost" type="button" id="ae-manual">${icon('plus')} Tambah manual</button><button class="btn" type="button" id="ae-import">${icon('upload')} Import CSV</button></div>` : '')}
      ${R.length ? `<div class="toolbar"><div class="tabs" id="ae-tabs">${[['pending', 'Menunggu'], ['approved', 'Disetujui'], ['declined', 'Ditolak'], ['all', 'Semua']].map(([k, l]) => `<button class="tab ${AEV.tab === k ? 'on' : ''}" data-k="${k}">${l}<span class="count">${counts[k]}</span></button>`).join('')}</div>
        <input class="input search" id="ae-q" placeholder="Cari nama, perusahaan, atau email…" value="${esc(AEV.q)}"></div><div id="ae-list"></div>`
        : empty('Belum ada pendaftar', W ? 'Bagikan link form pendaftaran ke audiens, import CSV, atau tambah pendaftar satu per satu.' : 'Tim Communiverse belum memasukkan data pendaftar.', 'users')}</section>
    <section class="section">${sectionHead('Analisis Singkat Pendaftaran', 'Dihitung otomatis dari isian form pendaftaran dan data member KULA.')}${analysisHtml(d.analysis)}</section>`;
    const drawList = () => {
      const q = AEV.q.trim().toLowerCase();
      const l = R.filter(r => (AEV.tab === 'all' || r.decision === AEV.tab) && (!q || `${r.name} ${r.company} ${r.email} ${r.bg.member?.company || ''}`.toLowerCase().includes(q)));
      $('#ae-list').innerHTML = l.length ? table([{ t: 'Pendaftar' }, { t: 'Asal' }, { t: 'Tahu dari / sumber' }, { t: 'Tier & poin' }, { t: 'Cek' }, { t: 'Status' }, { t: 'Kehadiran' }],
        l.map(r => { const m = r.bg.member; return [
          `<b>${esc(r.name || m?.name || '—')}</b><div class="kpi-desc">${esc([r.job_role || m?.role, r.company || m?.company].filter(Boolean).join(' · ') || '—')}</div>`,
          regOrigin(r), `${esc(r.heard_from || '—')}<div class="kpi-desc">${esc(r.source)}</div>`, m ? `${tierChip(m.tier)} <span class="num">${fmt(m.score)}</span>` : '—', regFlagsChip(r),
          `<span class="chip ${DECISION_CLS[r.decision]}">${esc(d.decisions[r.decision])}</span>${decisionButtons(r)}`,
          r.decision !== 'approved' ? '<span class="muted">—</span>' : W ? `<select class="select sm" data-att="${r.reg_id}"><option value="" ${r.attended == null ? 'selected' : ''}>Belum diisi</option><option value="1" ${r.attended === true ? 'selected' : ''}>Hadir</option><option value="0" ${r.attended === false ? 'selected' : ''}>Tidak hadir</option></select>` : esc(r.attended == null ? 'Belum diisi' : r.attended ? 'Hadir' : 'Tidak hadir')]; }))
        : `<div class="kpi-desc" style="padding:12px 0">Tidak ada pendaftar di tab ini.</div>`;
      $$('#ae-list tbody tr').forEach((tr, i) => { tr.classList.add('rowlink'); tr.onclick = ev => { if (ev.target.closest('button,select,a')) return; openBackground(l[i], d, load); }; });
      bindDecisions($('#ae-list'), d, load);
    };
    if (R.length) {
      drawList();
      $$('#ae-tabs .tab').forEach(b => b.onclick = () => { AEV.tab = b.dataset.k; $$('#ae-tabs .tab').forEach(x => x.classList.toggle('on', x === b)); drawList(); });
      $('#ae-q').oninput = ev => { AEV.q = ev.target.value; drawList(); };
    }
    if (!W) return;
    $('#ae-edit').onclick = () => openEventModal(d, e);
    $('#ae-del').onclick = async () => {
      if (!confirm(`Hapus event "${e.name}"? Checklist, pendaftar, dan kontributornya ikut terhapus (poin kontributor dicabut).`)) return;
      await post(`/api/app-events/${e.event_id}`, { delete: true }); toast('Event dihapus'); location.hash = '#/events';
    };
    $('#ae-import').onclick = () => openImportModal(e, load);
    $('#ae-manual').onclick = () => openManualModal(e, load);
    bindContribBoard(view, `app:${e.event_id}`, d.contributors, load);
    $$('[data-det]', view).forEach(inp => inp.onchange = async () => { try { await post(`/api/app-events/${e.event_id}`, { [inp.dataset.det]: inp.value.trim() }); toast('Tersimpan'); load(); } catch (ex) { toast(ex.message); } });
    $$('[data-ck-pic]', view).forEach(inp => inp.onchange = async () => { try { await post(`/api/app-events/${e.event_id}/checklist`, { op: 'pic', item_id: inp.dataset.ckPic, pic: inp.value }); toast('PIC tersimpan'); load(); } catch (ex) { toast(ex.message); } });
    $$('[data-form-create]', view).forEach(b => b.onclick = async () => { await post(`/api/app-events/${e.event_id}/form`, { op: 'create' }); toast('Form pendaftaran dibuat'); load(); });
    if ($('#fl-toggle')) $('#fl-toggle').onclick = async () => { await post(`/api/app-events/${e.event_id}/form`, { op: d.form.open ? 'close' : 'open' }); toast(d.form.open ? 'Pendaftaran ditutup' : 'Pendaftaran dibuka'); load(); };
    if ($('#fl-q')) $('#fl-q').onclick = () => openQuestionsModal(e, d.form.questions, load);
    $$('[data-ck-id]', view).forEach(c => c.onchange = async () => { try { await post(`/api/app-events/${e.event_id}/checklist`, { op: 'toggle', item_id: c.dataset.ckId, done: c.checked }); load(); } catch (ex) { toast(ex.message); } });
    $$('[data-ck-del]', view).forEach(b => b.onclick = async () => { await post(`/api/app-events/${e.event_id}/checklist`, { op: 'delete', item_id: b.dataset.ckDel }); load(); });
    $$('[data-ck-new]', view).forEach(inp => {
      const add = async () => { const v = inp.value.trim(); if (!v) return; await post(`/api/app-events/${e.event_id}/checklist`, { op: 'add', phase: inp.dataset.ckNew, label: v }); await load(); $(`[data-ck-new="${CSS.escape(inp.dataset.ckNew)}"]`)?.focus(); };
      inp.onkeydown = ev => { if (ev.key === 'Enter') { ev.preventDefault(); add(); } };
      $(`[data-ck-addp="${CSS.escape(inp.dataset.ckNew)}"]`, view).onclick = add;
    });
  };
  render(await api(`/api/app-events/${id}`));
}
// shared by admin and client: copy the form link, jump to the form card
document.addEventListener('click', ev => {
  if (ev.target.closest('#fl-copy')) { const i = $('#fl-url'); i.select(); (navigator.clipboard?.writeText(i.value) || Promise.reject()).then(() => toast('Link form disalin'), () => { document.execCommand('copy'); toast('Link form disalin'); }); }
  if (ev.target.closest('[data-goto-form]')) { ev.preventDefault(); $('#ae-form')?.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
});
const QTYPE = { text: 'Jawaban singkat', long: 'Paragraf', choice: 'Pilihan ganda (pilih satu)', multi: 'Kotak centang (boleh lebih dari satu)' };
function openQuestionsModal(e, qs, reload) {
  const Q = qs.map(q => ({ ...q, options: [...(q.options || [])] }));
  const m = openModal('Pertanyaan tambahan di form', '<div id="qe"></div><button class="btn ghost" type="button" id="qe-add">' + icon('plus') + ' Tambah pertanyaan</button>', {
    wide: true, sub: 'Nama, email, WhatsApp, perusahaan, jabatan, dan "tahu event dari mana" sudah otomatis ada. Tambahkan pertanyaan khusus untuk event ini; jawabannya masuk ke analisis pendaftaran.',
    onSubmit: async () => { sync(); await post(`/api/app-events/${e.event_id}/form`, { questions: Q.map(q => ({ ...q, options: q.options.filter(Boolean) })) }); toast('Pertanyaan form tersimpan'); reload(); },
  });
  const sync = () => $$('.qe-row', m).forEach((r, i) => { Q[i].label = $('.qe-label', r).value; Q[i].type = $('.qe-type', r).value; Q[i].required = $('.qe-req', r).checked; Q[i].options = ($('.qe-opts', r)?.value || '').split('\n').map(x => x.trim()); });
  const draw = () => {
    $('#qe', m).innerHTML = Q.length ? Q.map((q, i) => `<div class="qe-row card flat"><div class="form-grid">
      <label class="fld span2"><span>Pertanyaan ${i + 1}</span><input class="input qe-label" value="${esc(q.label)}" placeholder="mis. Topik apa yang paling ingin kamu bahas?"></label>
      <label class="fld"><span>Jenis jawaban</span><select class="select qe-type">${Object.entries(QTYPE).map(([k, l]) => `<option value="${k}" ${q.type === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      <label class="fld qe-reqw"><span>&nbsp;</span><label class="ck-item"><input type="checkbox" class="qe-req" ${q.required ? 'checked' : ''}><span>Wajib diisi</span></label></label>
      ${['choice', 'multi'].includes(q.type) ? `<label class="fld span2"><span>Pilihan jawaban (satu per baris)</span><textarea class="input qe-opts" rows="4">${esc(q.options.join('\n'))}</textarea></label>` : ''}
      </div><button class="btn sm ghost" type="button" data-qe-del="${i}">Hapus pertanyaan</button></div>`).join('') : '<p class="kpi-desc">Belum ada pertanyaan tambahan.</p>';
    $$('.qe-type', m).forEach(s => s.onchange = () => { sync(); draw(); });
    $$('[data-qe-del]', m).forEach(b => b.onclick = () => { sync(); Q.splice(+b.dataset.qeDel, 1); draw(); });
  };
  $('#qe-add', m).onclick = () => { sync(); Q.push({ label: '', type: 'text', options: [], required: false }); draw(); $$('.qe-label', m).at(-1)?.focus(); };
  draw();
}

// =====================================================================
// ACTION CENTER
// =====================================================================
const AF = { type: '', status: 'open', prio: '' };
async function pageActions(view) {
  await members();
  const acts = (await api('/api/actions')).actions;
  S.openActions = acts.filter(a => !['Selesai', 'Dibatalkan'].includes(a.status)).length; renderNav('actions');
  setCrumbs([['Action Center', '#/actions']]);
  const types = [...new Set(acts.map(a => a.action_type))];
  const TYPE_TEXT = { 'Naikkan ke Engaged': 'Observer yang hampir naik tier', 'Naikkan ke Contributor': 'Engaged yang siap jadi kontributor', 'Win-back / exit insight': 'Member yang keluar dari komunitas', 'Verifikasi data': 'Data yang perlu dicek tim', 'Pipeline speaker/mentor': 'Calon mentor dari form registrasi' };
  view.innerHTML = `
  ${pageHead('Operasional', 'Action Center', 'Daftar tindak lanjut yang disusun otomatis dari data, bukan tebakan. Setiap aksi mencantumkan alasannya. Ubah status, isi PIC dan catatan, lalu simpan agar progres tim tercatat.')}
  <div class="grid g4" style="grid-template-columns:repeat(auto-fit,minmax(200px,1fr))">${types.map(ty => { const l = acts.filter(a => a.action_type === ty); const done = l.filter(a => a.status === 'Selesai').length; return `<div class="card click ${AF.type === ty ? '' : ''}" data-type="${esc(ty)}"><div class="kpi-desc">${esc(TYPE_TEXT[ty] || '')}</div><div class="card-title" style="margin-top:4px">${esc(ty)}</div><div class="kpi-value num" style="margin-top:8px">${l.length}</div>${bar(done, l.length || 1, 'var(--good)', true)}<div class="meter-row"><span>Selesai</span><span>${done}/${l.length}</span></div></div>`; }).join('')}</div>
  <section class="section">
    <div class="toolbar">
      <div class="chips" id="af-type">${['', ...types].map(ty => `<button class="filter-chip ${AF.type === ty ? 'on' : ''}" data-v="${esc(ty)}">${esc(ty || 'Semua jenis')}</button>`).join('')}</div>
      <select class="select" id="af-status"><option value="open">Belum selesai</option><option value="">Semua status</option>${['Baru', 'Dijadwalkan', 'Dihubungi', 'Selesai', 'Dibatalkan'].map(s => `<option ${AF.status === s ? 'selected' : ''}>${s}</option>`).join('')}</select>
      <select class="select" id="af-prio"><option value="">Semua prioritas</option>${['Tinggi', 'Sedang', 'Rendah'].map(s => `<option ${AF.prio === s ? 'selected' : ''}>${s}</option>`).join('')}</select>
    </div>
    <div class="kpi-desc" id="af-count" style="margin-bottom:12px"></div>
    <div class="grid g2" id="af-list"></div>
  </section>`;
  $('#af-status').value = AF.status;
  const draw = () => {
    const l = acts.filter(a => (!AF.type || a.action_type === AF.type) && (!AF.prio || a.priority === AF.prio) && (!AF.status || (AF.status === 'open' ? !['Selesai', 'Dibatalkan'].includes(a.status) : a.status === AF.status)));
    $('#af-count').textContent = `${l.length} aksi`;
    $('#af-list').innerHTML = l.slice(0, 80).map(a => { const m = a.member_id && S.byId[a.member_id]; return `<div>${actionEditor(a).replace('card flat acard', 'card acard')}${''}</div>`.replace('<div class="row">', `${m ? memberRow(m) : ''}<div class="row">`); }).join('') || empty('Tidak ada aksi', 'Tidak ada aksi yang cocok dengan filter ini.');
    bindActionEditors($('#af-list'));
  };
  draw();
  $('#af-type').onclick = e => { const b = e.target.closest('button'); if (!b) return; AF.type = b.dataset.v; $$('#af-type button').forEach(x => x.classList.toggle('on', x === b)); draw(); };
  $$('[data-type]', view).forEach(c => c.onclick = () => { AF.type = c.dataset.type; $$('#af-type button').forEach(x => x.classList.toggle('on', x.dataset.v === AF.type)); draw(); $('#af-list').scrollIntoView({ behavior: 'smooth' }); });
  $('#af-status').onchange = e => { AF.status = e.target.value; draw(); };
  $('#af-prio').onchange = e => { AF.prio = e.target.value; draw(); };
}

// =====================================================================
// DATA & SUMBER
// =====================================================================
async function pageData(view) {
  await members();
  const q = await api('/api/quality');
  setCrumbs([['Data & Sumber', '#/data']]);
  const c = q.checks;
  const mcount = k => q.links.filter(x => x.method === k).length;
  const METHOD_CHIP = { exact: 'good', token: '', firstname: 'warn', company: '', nickname: '', ambiguous: 'warn', none: 'bad' };
  view.innerHTML = `
  ${pageHead('Operasional', 'Data &amp; Sumber', 'Dari mana data aplikasi ini berasal, seberapa bersih datanya, dan bagaimana nama di laporan dicocokkan ke database member. Semua data disimpan dan diproses lokal.')}
  <div class="grid g4">
    <div class="card"><span class="kpi-ico">${icon('file')}</span><h3 style="margin-top:12px">Database registrasi</h3><p class="kpi-desc">Google Form pendaftaran KULA (versi 14 Nov). 734 baris; ${c.eligible} lolos seleksi (Eligibility = TRUE) dan menjadi dasar profil member.</p></div>
    <div class="card"><span class="kpi-ico">${icon('chat')}</span><h3 style="margin-top:12px">Export WhatsApp 4 grup</h3><p class="kpi-desc">General, HR, Marketers, Entrepreneur — export 8 Nov 2026 (${q.validation.wa ? fmt(q.validation.wa.kinds.message + q.validation.wa.kinds.media + q.validation.wa.kinds.deleted) : '—'} baris chat, ${q.validation.wa ? esc(q.validation.wa.from.slice(0, 10)) : ''} s/d ${q.validation.wa ? esc(q.validation.wa.to.slice(0, 10)) : ''}). Export 1 Sep, 3 Okt, dan Mei dipakai untuk membuktikan kelengkapannya.</p></div>
    <div class="card"><span class="kpi-ico">${icon('calendar')}</span><h3 style="margin-top:12px">Master Event & Feedback</h3><p class="kpi-desc">Sheet Master Event (36 tab, satu per event) yang dipublikasikan tim — dibaca dari alamat di KULA Community Intelligence OS. Master Feedback: 76 respons bernama.</p></div>
    <div class="card"><span class="kpi-ico">${icon('book')}</span><h3 style="margin-top:12px">7 deck Monthly Meeting</h3><p class="kpi-desc">April–Oktober 2026: tren health score, jumlah member, tier, churn, kontributor. Laporan HTML Oktober untuk rincian segmen. Setiap angka menyimpan halamannya.</p></div>
  </div>

  <section class="section">${sectionHead('Validasi terhadap Laporan Oktober', 'Poin, tier, dan kehadiran dihitung ulang dari data mentah lalu dibandingkan dengan angka yang dipresentasikan. Selisih tidak disembunyikan.')}
    ${table([{ t: 'Ukuran' }, { t: 'Hitung ulang dari data mentah', r: true }, { t: 'Laporan', r: true }, { t: 'Hasil' }], q.validation.rows.map(v => [esc(v.metric), fmt(v.raw), fmt(v.report), v.raw === v.report ? `<span class="chip good">${esc(v.unit || 'Sama')}</span>` : `<span class="chip warn">Selisih ${v.raw - v.report > 0 ? '+' : ''}${v.raw - v.report}</span>`]))}
    <div class="grid g2" style="margin-top:16px">
      ${callout('<strong>Aturan poin yang terbukti sama dengan laporan:</strong> 1 poin per baris chat di grup WhatsApp KULA (teks, media, maupun pesan yang kemudian dihapus) + 20 poin per event yang dihadiri. Untuk KULA Talks F&amp;B (22 Mei), HR Talks &amp; Connect (12 Jun), dan Workshop Building Clarity (18 Jul) laporan memakai kolom Qualified; event yang tab-nya tidak punya kolom kehadiran (2 webinar, RTM Running, Pickle, Boardgame) dihitung dari semua pendaftar.', 'good', 'check')}
      ${callout('<strong>Selisih 1 orang</strong> di Observer (86 vs 87) dan pengirim pesan (320 vs 321) kemungkinan satu member yang ditautkan tim secara manual — misalnya pendaftar on-the-spot tanpa email/nomor. <strong>Passive</strong> berbeda karena basis: laporan memakai 475 member yang sudah onboard ke grup (data Master CRM), aplikasi memakai semua member eligible yang belum churn.', 'warn', 'alert')}
    </div>
    ${q.validation.wa ? `<h3 style="margin:22px 0 10px">Kelengkapan export WhatsApp</h3>${table([{ t: 'Export pembanding' }, { t: 'Format' }, { t: 'Baris chat', r: true }, { t: 'Baris export 8 Nov di hari yang sama', r: true }, { t: 'Kesimpulan' }], Object.entries(q.validation.wa.checks).map(([k, v]) => [esc(k), esc(v.format), fmt(v.chat_lines), fmt(v.canonical_same_days), v.days_where_older_has_more ? `<span class="chip warn">iOS menulis "joined/pinned/added" sebagai pesan</span>` : '<span class="chip good">Tercakup 100%</span>']))}` : ''}
    ${Object.keys(q.validation.unlinked_senders).length ? `<h3 style="margin:22px 0 10px">Pengirim WhatsApp yang tidak tertaut ke member eligible</h3>${table([{ t: 'Nama kontak / nomor di WhatsApp' }, { t: 'Baris chat', r: true }], Object.entries(q.validation.unlinked_senders).map(([k, v]) => [esc(k), fmt(v)]))}<p class="kpi-desc" style="margin-top:6px">Sebagian terdaftar dengan Eligibility FALSE atau tidak ada di form registrasi. Pesannya tidak dihitung ke poin member mana pun.</p>` : ''}
    ${q.validation.conflicts.length ? `<h3 style="margin:22px 0 10px">Pendaftaran event dengan email milik member lain</h3>${table([{ t: 'Event' }, { t: 'Nama di sheet' }, { t: 'Keputusan' }], q.validation.conflicts.map(x => [esc(`${x.event} (${tgl(x.date)})`), esc(x.name), esc(x.method)]))}` : ''}
  </section>
  <section class="section">${sectionHead('Kualitas Data Registrasi', 'Masalah yang ditemukan di database member. Tidak ada yang diperbaiki diam-diam; semuanya ditandai untuk dicek tim.')}
    <div class="grid g4">
      ${kpi({ label: 'Tanpa email', value: c.no_email, ico: 'alert', color: 'var(--warn)' })}${kpi({ label: 'Nomor WA duplikat', value: c.dup_phone, ico: 'alert', color: 'var(--bad)', desc: 'Tidak digabung otomatis' })}
      ${kpi({ label: 'Provinsi tidak valid', value: c.bad_province, ico: 'alert', color: 'var(--warn)', desc: 'Kolom form tampak bergeser' })}${kpi({ label: 'Pengalaman tidak valid', value: c.bad_exp, ico: 'alert', color: 'var(--warn)', desc: 'Kolom form tampak bergeser' })}
    </div>
    ${q.dup_phone.length ? `<h3 style="margin:22px 0 10px">Nomor WhatsApp yang dipakai lebih dari satu member</h3>${table([{ t: 'Nama' }, { t: 'Email' }, { t: 'Nomor' }, { t: 'Segmen' }], q.dup_phone.map(x => [esc(x.name), esc(x.email || '—'), esc(x.phone), segChip(x.segment)]), { links: q.dup_phone.map(x => `#/member/${x.id}`) })}` : ''}
  </section>
  <section class="section">${sectionHead('Status Grup WhatsApp vs Daftar Churn', 'Pemberitahuan sistem di export WhatsApp dibandingkan dengan daftar churn resmi (PDF). Daftar churn resmi tidak diubah; selisihnya ditandai untuk dicek tim.')}
    <div class="grid g2">
      ${kpi({ label: 'Keluar dari General, tidak di daftar churn', value: q.wa_presence.filter(x => x.code === 'keluar_general').length, ico: 'out', color: 'var(--bad)', desc: 'Tercatat left/removed dari grup General dan tidak tercatat masuk lagi' })}
      ${kpi({ label: 'Belum tercatat di grup WhatsApp', value: q.wa_presence.filter(x => x.code === 'tidak_tercatat').length, ico: 'alert', color: 'var(--warn)', desc: 'Eligible, belum churn, tidak pernah join/request/kirim pesan — kemungkinan belum onboard' })}
    </div>
    <div style="margin-top:16px">${table([{ t: 'Nama' }, { t: 'Segmen' }, { t: 'Status di WhatsApp' }, { t: 'Pesan terakhir' }], q.wa_presence.sort((a, b) => a.code.localeCompare(b.code) || (a.date || '').localeCompare(b.date || '')).map(x => [`<b>${esc(x.name)}</b>`, segChip(x.segment), x.code === 'keluar_general' ? `<span class="chip bad">${esc(x.label)}</span>${x.messages_after ? ' <span class="chip warn">masih ada pesan sesudahnya</span>' : ''}` : `<span class="chip warn">${esc(x.label)}</span>`, x.last_message ? tgl(x.last_message) : '—']), { links: q.wa_presence.map(x => `#/member/${x.id}`) })}</div>
    <div style="margin-top:12px">${callout(`<strong>Kolom "Group" di database registrasi belum bisa dipakai</strong> sebagai penanda masuk grup WhatsApp: ${Object.entries(q.group_column).map(([k, v]) => `${esc(k)} = ${v}`).join(', ')} member, padahal ratusan member bernilai FALSE terbukti aktif di grup. Artinya kolom ini perlu dikonfirmasi tim.`, 'warn', 'alert')}</div>
  </section>
  ${q.segment_conflicts?.length ? `<section class="section">${sectionHead('Segmen Berbeda antara Database dan WhatsApp', 'Segmen yang dipilih saat registrasi dibandingkan dengan kode segmen (MK/HR/BO) di nama kontak WhatsApp. Aplikasi memakai segmen database; tim perlu memastikan mana yang benar.')}${table([{ t: 'Nama' }, { t: 'Segmen di database' }, { t: 'Kode di kontak WA' }, { t: 'Nama kontak' }], q.segment_conflicts.map(x => [`<b>${esc(x.name)}</b>`, segChip(x.db_segment), segChip(x.wa_segment), `<span class="small">${esc(x.contact)}</span>`]), { links: q.segment_conflicts.map(x => `#/member/${x.id}`) })}</section>` : ''}
  <section class="section">${sectionHead('Konflik Data Churn', 'Catatan tim di database dibandingkan dengan daftar churn resmi di PDF.')}
    ${table([{ t: 'Nama' }, { t: 'Segmen' }, { t: 'Catatan tim' }, { t: 'Churn di PDF' }, { t: 'Status' }], q.exits.map(x => [`<b>${esc(x.name)}</b>`, segChip(x.segment), esc(x.note), x.churn ? tgl(x.churn) : '—', x.churn ? '<span class="chip good">Konsisten</span>' : '<span class="chip bad">Tidak ada di PDF</span>']), { links: q.exits.map(x => `#/member/${x.id}`) })}
  </section>
  <section class="section">${sectionHead('Pencocokan Nama ke Member', 'Laporan dan PDF hanya menulis nama. Setiap nama dicocokkan ke database dengan aturan ketat; tautan yang lemah ditandai untuk dikonfirmasi.')}
    <div class="grid g4" style="margin-bottom:16px">
      ${kpi({ label: 'Nama lengkap sama persis', value: mcount('exact'), ico: 'check', color: 'var(--good)' })}${kpi({ label: 'Semua kata nama cocok', value: mcount('token') + mcount('company') + mcount('nickname'), ico: 'check' })}
      ${kpi({ label: 'Nama depan saja', value: mcount('firstname'), ico: 'alert', color: 'var(--warn)', desc: 'Tertaut, perlu konfirmasi tim' })}${kpi({ label: 'Ambigu / tidak ditemukan', value: mcount('ambiguous') + mcount('none'), ico: 'alert', color: 'var(--bad)', desc: 'Tidak ditautkan' })}
    </div>
    ${table([{ t: 'Nama di sumber' }, { t: 'Konteks' }, { t: 'Sumber' }, { t: 'Cara dicocokkan' }, { t: 'Member' }], q.links.map(x => [esc(x.name), esc({ tier: 'Tier', churn: 'Churn', contributor: 'Kontributor', top10_aug: 'Top 10 Agu' }[x.kind] || x.kind), `<span class="small">${esc(x.source)}</span>`, `<span class="chip ${METHOD_CHIP[x.method] || ''}">${esc(x.method_label)}</span>`, x.linked.map(l => `<a class="link" href="#/member/${l.id}">${esc(l.name)}</a>`).join(', ') || '—']))}
  </section>
  <section class="section">${sectionHead('Import Data Baru', 'File yang sama tidak akan terimpor dua kali. Setiap import tercatat di jejak audit.')}
    <div class="grid g2">
      <div class="card"><span class="kpi-ico">${icon('upload')}</span><h3 style="margin-top:12px">Registrasi member (CSV)</h3><p class="kpi-desc">Export Google Form pendaftaran KULA.</p><input type="file" accept=".csv" id="up-members" class="input" style="width:100%;margin-top:8px"></div>
      <div class="card"><span class="kpi-ico">${icon('chat')}</span><h3 style="margin-top:12px">Export chat WhatsApp</h3><p class="kpi-desc">Diolah lewat pipeline yang tervalidasi, bukan upload di sini: taruh file export (.zip/.txt) di folder data, lalu jalankan <code>wa_build.py</code> dan restart server. Hasilnya otomatis dibandingkan dengan export sebelumnya dan laporan bulanan (lihat HANDOFF.md).</p></div>
    </div>
    <div style="margin-top:12px">${callout('Import <strong>master absensi event</strong> akan diaktifkan setelah contoh file sheet Master Event tersedia, agar kolom hadir/tidak hadir tidak ditebak.', 'warn')}</div>
  </section>
  <section class="section">${sectionHead('Jejak Audit', 'Riwayat import dan perubahan yang dilakukan di aplikasi.')}
    ${table([{ t: 'Waktu' }, { t: 'Oleh' }, { t: 'Aksi' }, { t: 'Detail' }], q.audit.slice(0, 30).map(a => [esc(a.created_at.replace('T', ' ')), esc(a.actor), esc(a.action), `<span class="small muted">${esc(a.details_json)}</span>`]))}
  </section>`;
  const up = (id, kind) => $(id).onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    try { const r = await api(`/api/import/${kind}`, { method: 'POST', headers: { 'x-filename': f.name }, body: await f.arrayBuffer() }); resetData(); toast(r.status === 'already_imported' ? 'File ini sudah pernah diimpor' : 'Import berhasil'); route(); }
    catch (err) { toast(`Gagal: ${err.message}`); }
  };
  up('#up-members', 'members');
}

// =====================================================================
// METODOLOGI & CATATAN
// =====================================================================
async function pageMethod(view) {
  const o = await api('/api/overview'); const r = o.report;
  const ms = await members(); const K = known(ms);
  setCrumbs([['Metodologi & Catatan', '#/method']]);
  const dims = r.dimensions;
  const terms = dims.map(d => +(d.value * d.weight).toFixed(2));
  view.innerHTML = `
  ${pageHead('Referensi', 'Metodologi &amp; Catatan', 'Penjelasan cara setiap angka dihitung, definisi yang dipakai, dan catatan tim untuk laporan ini.')}
  <section class="section" style="margin-top:0">${sectionHead('1. Community Health Score', 'Skor kesehatan komunitas 0–100. Setiap dimensi dinilai dalam persen, lalu dikalikan bobotnya. Jumlah keempat hasil perkalian itulah skornya.')}
    <div class="grid g4">${dims.map((d, i) => `<div class="card dim-card"><div class="dim-key">${d.key} · ${esc(DIM_TEXT[d.key]?.[0] || d.name)}</div><p style="margin-top:6px">${esc(DIM_TEXT[d.key]?.[1] || '')}</p>
      <div class="formula has-pop" style="margin-top:12px" ${dimPop(d, K)}>${d.value}% × bobot ${d.weight.toFixed(2)}<br>= <b>${terms[i].toFixed(2)} poin</b></div><div class="kpi-desc" style="margin-top:8px">${esc(d.detail.join(' '))}</div></div>`).join('')}</div>
    <div class="card" style="margin-top:16px"><div class="card-head"><div><div class="card-title">Bagaimana ${r.chs.value} terbentuk</div><div class="card-sub">Sumbangan setiap dimensi terhadap skor akhir</div></div><div class="hero-score" style="font-size:40px">${r.chs.value}</div></div><div id="c-chs" style="height:110px"></div>
      <div class="legend">${dims.map(d => `<span><i style="background:${d.color}"></i>${d.key} ${esc(DIM_TEXT[d.key]?.[0] || '')}: ${(d.value * d.weight).toFixed(2)}</span>`).join('')}</div></div>
  </section>
  <section class="section">${sectionHead('2. Sistem Poin &amp; Tier', 'Skor = (20 × event yang dihadiri) + (20 × peran kontributor) + (1 × pesan WA). Dihitung kumulatif sejak awal, bukan per bulan.')}
    <div class="grid g3">
      <div class="card"><span class="kpi-ico">${icon('chat')}</span><h3 style="margin-top:12px">1 poin per pesan</h3><p class="kpi-desc">Setiap pesan member di grup WhatsApp KULA yang terbaca dari export chat bulanan.</p></div>
      <div class="card"><span class="kpi-ico">${icon('calendar')}</span><h3 style="margin-top:12px">20 poin per event</h3><p class="kpi-desc">Hanya untuk event yang benar-benar dihadiri (kolom Attend), bukan sekadar mendaftar.</p></div>
      <div class="card"><span class="kpi-ico">${icon('mic')}</span><h3 style="margin-top:12px">20 poin per peran kontributor</h3><p class="kpi-desc">MC, speaker, moderator, host, panelis, dan peran lain yang dicatat di aplikasi (halaman event atau profil member). Setara hadir 1 event; jika juga hadir, keduanya dihitung.</p></div>
    </div>
    <div style="margin-top:16px">${table([{ t: 'Tier' }, { t: 'Rentang poin' }, { t: 'Arti' }], [
      [tierChip('Champion'), '250+', 'Penggerak komunitas, sangat aktif di event dan diskusi.'],
      [tierChip('Contributor'), '150–249', 'Rutin berkontribusi dan mulai mengambil peran.'],
      [tierChip('Engaged'), '80–149', 'Aktif secara konsisten di event atau WhatsApp.'],
      [tierChip('Observer'), '30–79', 'Sesekali terlibat; paling mudah didorong naik tier.'],
      [tierChip('Passive'), '0–29', 'Belum atau jarang terlibat.']])}</div>
  </section>
  <section class="section">${sectionHead('3. Definisi yang Dipakai Laporan', '')}<div class="card prose">${r.methodology_html}</div></section>
  <section class="section">${sectionHead('4. Keterbatasan Data', 'Hal yang belum bisa dihitung di aplikasi ini dan apa yang dibutuhkan.')}
    <div class="grid g2">
      ${callout('<strong>Poin dan tier seluruh member</strong> kini dihitung dari export WhatsApp (8 Nov) dan sheet Master Event. Hasilnya mereproduksi 37 dari 37 skor yang tercantum di laporan Oktober — rinciannya di Data &amp; Sumber.', 'good', 'check')}
      ${callout('<strong>Status keanggotaan</strong> (Pending, General, Fully onboard) dan tanggal join grup ada di tab Master CRM, yang belum tersedia. Karena itu basis "member aktif" aplikasi (eligible belum churn) sedikit lebih besar dari basis laporan (475).', 'warn', 'alert')}
      ${callout('<strong>Slide yang tidak diperbarui</strong> di deck bulanan: tier Juni identik dengan Mei, dan slide Health Score Agustus identik kata per kata dengan Juli. Angka itu tidak dipakai di grafik tren.', 'warn', 'alert')}
      ${callout('<strong>Perbedaan definisi antar-sumber</strong>: PDF mencatat 480 existing member, sedangkan laporan HTML memakai base 475 member aktif (499 onboard − 24 churn). Keduanya ditampilkan apa adanya.')}
      ${callout('<strong>Pencocokan nama</strong> dilakukan dengan aturan ketat. Nama yang hanya berupa nama depan ditandai untuk dikonfirmasi; nama yang ambigu tidak ditautkan.')}
    </div>
  </section>
  <section class="section">${sectionHead('5. Catatan Tim', 'Catatan internal tim analis untuk laporan ini.')}
    <div class="card prose"><ol style="margin:0;padding-left:20px">${r.team_notes_html.map(n => `<li style="margin-bottom:10px">${n}</li>`).join('')}</ol></div>
  </section>`;
  const t = T();
  mountChart($('#c-chs'), baseOpt({ grid: { left: 0, right: 0, top: 10, bottom: 10 }, xAxis: { type: 'value', show: false, max: 100 }, yAxis: { type: 'category', show: false, data: [''] },
    tooltip: richTooltip(p => { const d = dims[p.seriesIndex]; const g = GROUPS[(dimPop(d, K).match(/g\d+/) || [])[0]]; const k = (dimPop(d, K).match(/g\d+/) || [])[0]; return ttHead(`${d.key} ${DIM_TEXT[d.key]?.[0] || ''}`, `${p.value} poin`, `${d.value}% × bobot ${d.weight}`) + (g ? ttMembers(g.list, k, { total: g.total }) : '') + '</div>'; }),
    series: dims.map((d, i) => ({ type: 'bar', stack: 'x', barWidth: 44, itemStyle: { color: d.color, borderColor: t.surface, borderWidth: 2, borderRadius: 6 }, label: { show: true, formatter: `${d.key}\n${terms[i].toFixed(1)}`, color: '#fff', fontWeight: 700, fontSize: 11, lineHeight: 14 }, data: [terms[i]] })).concat([{ type: 'bar', stack: 'x', data: [100 - terms.reduce((a, b) => a + b, 0)], itemStyle: { color: t.surface3, borderRadius: 6 }, silent: true, tooltip: { show: false } }]) }));
}

// =====================================================================
// DYNAMIC EXPLANATIONS for the (i) buttons — rebuilt from the data on every render
// =====================================================================
const b = v => `<strong>${v}</strong>`;
function overviewInfo(r, o, K, ma, regNow, churnNow, tiersTotal, engagedPlus, ms, evs) {
  const c = r.chs, dims = r.dimensions, delta = +(c.value - c.prev).toFixed(1);
  const terms = dims.map(d => ({ ...d, t: d.value * d.weight }));
  const top = [...terms].sort((a, z) => z.t - a.t)[0], low = [...terms].sort((a, z) => a.value - z.value)[0];
  const er = r.er, segs = r.segments, tot = r.segment_total;
  const tierNow = t => t.Marketing + t.HR + t['Business Owner'];
  const shifts = r.tiers.map(t => ({ name: t.name, d: tierNow(t) - t.prev, now: tierNow(t), prev: t.prev }));
  const biggest = [...shifts].filter(x => x.name !== 'Passive').sort((a, z) => z.d - a.d)[0];
  const passive = r.tiers.find(t => t.name === 'Passive');
  const months = [...new Set(ms.map(m => m.join_month).filter(x => /^\d{4}-\d{2}$/.test(x)))].sort();
  const perMonth = months.map(mo => [mo, ms.filter(m => m.join_month === mo).length]);
  const peak = [...perMonth].sort((a, z) => z[1] - a[1])[0];
  const lastM = perMonth[perMonth.length - 1], prevM = perMonth[perMonth.length - 2];
  const curEv = evs.filter(e => e.date.startsWith(r.period));
  const reg = curEv.reduce((s, e) => s + e.reg, 0), att = curEv.reduce((s, e) => s + e.att, 0);
  const segBest = k => [...segs].sort((a, z) => z[k] - a[k])[0];
  const IX = {
    chs: `Skor gabungan 0–100 dari empat dimensi berbobot. Bulan ini ${b(c.value)} (${c.status}), ${delta >= 0 ? 'naik' : 'turun'} ${b(Math.abs(delta))} poin dari ${c.prev} di ${esc(r.prev_label)}.<br><br>Penyumbang terbesar: ${b(`${top.key} ${DIM_TEXT[top.key][0]}`)} (${top.t.toFixed(1)} poin). Dimensi paling rendah: ${b(`${low.key} ${DIM_TEXT[low.key][0]}`)} di ${low.value}% — menaikkannya 10 poin persen akan menambah skor ${(low.weight * 10).toFixed(1)} poin.`,
    er: `Persentase member aktif yang ${b('pernah')} aktif di WhatsApp atau event sejak Juli 2025. Saat ini ${b(`${er.num} dari ${er.den}`)} (${er.value}%).<br><br>Sisanya ${b(er.den - er.num)} member (${(100 - er.value).toFixed(1)}%) belum pernah aktif sama sekali — mereka ada di halaman ${b('Perlu Diaktifkan')}.`,
    active: `Base member aktif = member yang sudah onboard dikurangi yang churn. Bulan ini ${b(tot.now)}, ${tot.now - tot.prev >= 0 ? 'bertambah' : 'berkurang'} ${b(Math.abs(tot.now - tot.prev))} dari ${tot.prev}.<br><br>Database registrasi mencatat ${b(K.active.length)} member eligible yang belum churn. Selisih ${K.active.length - tot.now} orang adalah pendaftar eligible yang belum tercatat onboard di grup.`,
    ret: `Persentase member yang masih bertahan dari semua yang pernah onboard. Total churn kumulatif ${b(K.churn.length)} orang; bulan ini ${b(ma['Churn']?.value ?? 0)}.<br><br>${churnNow.length ? `Yang keluar bulan ini: ${churnNow.map(m => esc(m.name)).join(', ')}.` : 'Tidak ada yang keluar bulan ini.'}`,
    month: {
      'Member baru': `Member yang onboard bulan ini: ${b(ma['Member baru']?.value)} (${esc((ma['Member baru']?.detail || [])[0] || '')}). ${esc((ma['Member baru']?.detail || [])[1] || '')}.<br><br>Di database tercatat ${b(regNow.length)} registrasi eligible bulan ini${lastM && prevM ? `, dibanding ${prevM[1]} di ${monthLabel(prevM[0])}` : ''}.`,
      'Churn': `Member yang keluar dari grup bulan ini: ${b(ma['Churn']?.value)}. ${esc((ma['Churn']?.detail || []).join(' · '))}.<br><br>Churn kumulatif ${b(K.churn.length)} orang, retensi ${b(`${dims.find(d => d.key === 'D3')?.value}%`)}.`,
      'Member kirim pesan': `Jumlah member berbeda yang mengirim minimal satu pesan di grup bulan ini: ${b(ma['Member kirim pesan']?.value)}. ${esc((ma['Member kirim pesan']?.detail || []).join(' · '))}.<br><br>Ini ${pct(ma['Member kirim pesan']?.value || 0, tot.now)} dari member aktif.`,
      'Member hadir event': `Member berbeda yang hadir di event bulan ini: ${b(ma['Member hadir event']?.value)}. ${esc((ma['Member hadir event']?.detail || []).join(' · '))}.<br><br>${curEv.length} event bulan ini, ${reg} pendaftar, ${att} hadir (${pct(att, reg, 0)}).`,
    },
    dim: Object.fromEntries(terms.map(d => [d.key, `${esc(DIM_TEXT[d.key][1])}<br><br>Nilai ${b(`${d.value}%`)} × bobot ${d.weight} = ${b(`${d.t.toFixed(2)} poin`)} dari total skor ${c.value}. ${esc(d.detail.join(' '))}.<br><br>Setiap kenaikan 1 poin persen di dimensi ini menambah skor ${d.weight.toFixed(2)} poin.`])),
    tiers: `Tier dihitung dari poin: 1 poin per pesan WA, 20 poin per event yang dihadiri, 20 poin per peran kontributor. Dari ${b(tiersTotal)} member aktif, ${b(`${engagedPlus} (${pct(engagedPlus, tiersTotal)})`)} sudah Engaged ke atas, sementara ${b(`${tierNow(passive)} (${pct(tierNow(passive), tiersTotal)})`)} masih Passive.<br><br>Arahkan kursor ke batang untuk melihat siapa orangnya.`,
    shift: `Perubahan jumlah member per tier dibanding ${esc(r.prev_label)}. ${biggest ? `Kenaikan terbesar di tier ${b(biggest.name)} (${biggest.d >= 0 ? '+' : ''}${biggest.d}, dari ${biggest.prev} ke ${biggest.now}).` : ''} Passive ${shifts.find(x => x.name === 'Passive').d >= 0 ? 'bertambah' : 'berkurang'} ${b(Math.abs(shifts.find(x => x.name === 'Passive').d))} — sebagian besar dari member baru yang belum aktif.`,
    growth: admin()
      ? `Pendaftar yang lolos seleksi per bulan, dari database registrasi. Bulan tertinggi: ${b(monthLabel(peak[0]))} dengan ${b(peak[1])} registrasi. Bulan terakhir (${monthLabel(lastM[0])}): ${b(lastM[1])}${prevM ? `, ${lastM[1] >= prevM[1] ? 'naik' : 'turun'} dari ${prevM[1]} bulan sebelumnya` : ''}.`
      : `Member yang onboard per bulan sesuai laporan bulanan, dipisah per segmen.`,
    target: x => { const p = x.actual / x.target * 100; return `Target periode Juli–November: ${b(fmt(x.target))}. Tercapai ${b(fmt(x.actual))} (${Math.round(p)}%).<br><br>${p >= 100 ? `Target sudah terlampaui ${fmt(x.actual - x.target)}.` : `Masih kurang ${b(fmt(x.target - x.actual))} untuk mencapai target.`}`; },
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
  return info(e.name, `${tgl(e.date)}: ${b(e.reg)} pendaftar, ${b(e.att)} hadir, ${b(e.reg - e.att)} tidak hadir.<br><br>Tingkat kehadiran ${b(`${Math.round(sr)}%`)}, ${sr >= avg ? 'di atas' : 'di bawah'} rata-rata semua event (${Math.round(avg)}%).${e.feedback ? `<br><br>Rating keseluruhan ${b(e.feedback.overall)} / 5 dari ${e.feedback.n} responden.` : ''}`);
}

// =====================================================================
// SHORTCUTS, COMMAND PALETTE, BACK-TO-TOP
// =====================================================================
const drawerOf = (title, sub, pick, none) => async () => { const ms = await members(); openDrawer({ title, sub, list: ms.filter(pick), none }); };
const nearNext = m => m.tier && NEXT[m.tier] && m.score != null && NEXT[m.tier][1] - m.score <= 20;
const SHORTCUTS = [
  { label: 'Semua member', icon: 'users', run: drawerOf('Semua member eligible', 'Seluruh pendaftar yang lolos seleksi.', () => true) },
  { label: 'Hampir naik tier', icon: 'trend', run: drawerOf('Hampir naik tier', 'Kurang 20 poin atau kurang dari tier berikutnya — cukup 1 kali hadir event.', nearNext) },
  { label: 'Baru bergabung, belum aktif', icon: 'spark', run: drawerOf('Baru bergabung, belum aktif', 'Bergabung ≤45 hari sebelum akhir periode dan belum ada catatan aktivitas.', m => !m.churn && !(m.evidence || []).length && m.days != null && m.days <= 45) },
  { label: 'Siap jadi mentor (belum kontribusi)', icon: 'target', run: drawerOf('Siap jadi mentor', 'Menyatakan siap jadi mentor, belum pernah tercatat sebagai kontributor.', m => !m.churn && m.interests.includes('Being a mentor') && !m.contributor) },
  { label: 'Champion & Contributor', icon: 'star', run: drawerOf('Champion & Contributor', 'Member dengan poin tertinggi.', m => ['Champion', 'Contributor'].includes(m.tier)) },
  { label: 'Pernah jadi kontributor', icon: 'mic', run: drawerOf('Kontributor event', 'MC, speaker, atau moderator.', m => m.contributor) },
  { label: 'Member churn', icon: 'out', run: drawerOf('Member churn', 'Keluar dari komunitas.', m => m.churn) },
  { label: 'Aksi prioritas tinggi', icon: 'bolt', run: () => { AF.prio = 'Tinggi'; AF.status = 'open'; AF.type = ''; if (location.hash === '#/actions') route(); else location.hash = '#/actions'; } },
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
  btn.disabled = true;
  await api('/api/actions/new', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ member_id: m.id, title: `${m.suggest.action} — ${m.name}`, reason: m.suggest.reasons.join(' · '), priority: m.suggest.priority, action_type: 'Aktivasi member' }) });
  S.cache.clear(); btn.innerHTML = `${icon('check')} Sudah di Action Center`; toast(`${m.name} masuk Action Center`);
}

let PAL = null;
function openPalette() {
  if (!PAL) {
    PAL = Object.assign(document.createElement('div'), { className: 'palette-wrap' });
    PAL.innerHTML = `<div class="palette" role="dialog" aria-label="Akses cepat"><div class="palette-in">${icon('search')}<input id="pal-q" placeholder="Cari member, halaman, atau daftar penting…" autocomplete="off"><kbd>Esc</kbd></div><div class="palette-list" id="pal-list"></div></div>`;
    document.body.appendChild(PAL);
    PAL.addEventListener('click', e => { if (e.target === PAL) closePalette(); });
    $('#pal-q').addEventListener('input', drawPalette);
    $('#pal-q').addEventListener('keydown', e => {
      const items = $$('.pal-item', PAL); let i = items.findIndex(x => x.classList.contains('on'));
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); i = (i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length; items.forEach((x, j) => x.classList.toggle('on', j === i)); items[i]?.scrollIntoView({ block: 'nearest' }); }
      if (e.key === 'Enter' && items[i]) items[i].click();
      if (e.key === 'Escape') closePalette();
    });
  }
  PAL.classList.add('open'); $('#pal-q').value = ''; drawPalette(); setTimeout(() => $('#pal-q').focus(), 30);
  if (admin()) members().then(drawPalette);
}
function closePalette() { PAL?.classList.remove('open'); }
function drawPalette() {
  const q = ($('#pal-q').value || '').toLowerCase().trim();
  const pages = ROUTES.filter(r => admin() || r.client).filter(r => !q || r.label.toLowerCase().includes(q)).map(r => ({ group: 'Halaman', label: r.label, icon: r.icon, run: () => { location.hash = `#/${r.id}`; } }));
  const lists = admin() ? SHORTCUTS.filter(x => !q || x.label.toLowerCase().includes(q)).map(x => ({ group: 'Daftar penting', ...x })) : [];
  const people = admin() && q.length >= 2 && S.members ? S.members.filter(m => `${m.name} ${m.company}`.toLowerCase().includes(q)).sort(byScore).slice(0, 8).map(m => ({ group: 'Member', label: m.name, sub: `${m.segment} · ${m.tier || 'tier belum dihitung'}${m.score != null ? ` · ${m.score} poin` : ''}`, m, run: () => { location.hash = `#/member/${m.id}`; } })) : [];
  const all = [...people, ...lists, ...pages];
  let grp = '';
  $('#pal-list').innerHTML = all.map((x, i) => { const h = x.group !== grp ? `<div class="pal-group">${(grp = x.group)}</div>` : ''; return `${h}<button class="pal-item ${i === 0 ? 'on' : ''}" data-i="${i}">${x.m ? avatar(x.m, 'sm') : `<span class="kpi-ico">${icon(x.icon)}</span>`}<span class="grow"><b>${esc(x.label)}</b>${x.sub ? `<span class="kpi-desc">${esc(x.sub)}</span>` : ''}</span>${icon('right')}</button>`; }).join('') || '<div class="kpi-desc" style="padding:16px">Tidak ada hasil.</div>';
  $$('.pal-item', PAL).forEach(btn => btn.onclick = () => { closePalette(); all[+btn.dataset.i].run(); });
}
addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); PAL?.classList.contains('open') ? closePalette() : openPalette(); } });

const FAB = Object.assign(document.createElement('button'), { className: 'fab-top', title: 'Kembali ke atas', innerHTML: icon('up') });
FAB.setAttribute('aria-label', 'Kembali ke atas');
FAB.onclick = () => scrollTo({ top: 0, behavior: 'smooth' });
document.body.appendChild(FAB);
addEventListener('scroll', () => FAB.classList.toggle('show', scrollY > 500), { passive: true });

// =====================================================================
// PERLU DIAKTIFKAN — members with no recorded activity, with a next step each
// =====================================================================
const ACT = { seg: '', prio: '', q: '', limit: 30 };
function activationCard(m) {
  const pc = m.suggest.priority === 'Tinggi' ? 'var(--bad)' : m.suggest.priority === 'Sedang' ? 'var(--warn)' : 'var(--muted)';
  return `<div class="card acard" style="--p:${pc}">
    <a class="mcard-top" href="#/member/${m.id}">${avatar(m)}<div style="min-width:0;flex:1"><div class="mcard-name">${esc(m.name)}</div><div class="mcard-role">${esc(m.role || '—')}${m.company ? ` · ${esc(m.company)}` : ''}</div></div><span class="chip" style="color:${pc}">${esc(m.suggest.priority)}</span></a>
    <div class="chips">${segChip(m.segment)}<span class="chip">${m.join ? `Join ${tgl(m.join)}` : 'Tanggal join kosong'}</span>${m.stage && !m.stage.startsWith('Tidak') && m.stage !== 'Kosong' ? `<span class="chip">${esc(m.stage)}</span>` : ''}</div>
    <div><div class="kpi-desc">Saran langkah</div><div style="font-weight:700">${esc(m.suggest.action)}</div></div>
    <div class="kpi-desc">${m.suggest.reasons.map(esc).join(' · ')}</div>
    <div class="row"><a class="btn ghost" href="#/member/${m.id}">Lihat profil</a><button class="btn" data-activate="${m.id}">${icon('plus')} Masukkan ke Action Center</button></div></div>`;
}
async function pageActivate(view) {
  const ms = await members();
  setCrumbs([['Perlu Diaktifkan', '#/activate']]);
  const K = known(ms), L = [...K.noev, ...K.notInGroup.filter(m => m.suggest)];  // never in a group and never active
  S.noevCount = L.length; renderNav('activate');
  const o = await api('/api/overview'); const r = o.report;
  const silentReport = r ? Math.round(r.segment_total.now * r.segment_total.silent_pct / 100) : null;
  const hi = L.filter(m => m.suggest?.priority === 'Tinggi'), fresh = L.filter(m => m.days != null && m.days <= 45);
  const ready = L.filter(m => m.interests.includes('Being a mentor') || m.interests.includes('Sharing my experience/case studies'));
  view.innerHTML = `
  ${pageHead('Fokus aktivasi', 'Perlu Diaktifkan', 'Member silent: belum pernah mengirim pesan di grup WhatsApp dan belum pernah hadir di event. Mereka kelompok yang paling menahan Health Score; setiap orang di sini punya saran langkah berdasarkan jawabannya saat mendaftar.')}
  <div class="grid g4">
    ${kpi({ label: 'Silent (belum pernah aktif)', value: fmt(L.length), ico: 'rocket', color: 'var(--bad)', pop: pop('Silent', fmt(L.length), 'Member eligible, belum churn, tidak pernah kirim pesan & tidak pernah hadir event.', L), info: info('Silent', `${b(L.length)} dari ${K.active.length} member eligible yang belum churn (${pct(L.length, K.active.length)}) tidak pernah mengirim pesan dan tidak pernah hadir event.${silentReport != null ? `<br><br>Sebagai pembanding, laporan bulanan mencatat ${b(`${r.segment_total.silent_pct}% silent`)} (±${silentReport} orang) dan ${b(r.tiers.find(t => t.name === 'Passive') ? r.tiers.find(t => t.name === 'Passive').Marketing + r.tiers.find(t => t.name === 'Passive').HR + r.tiers.find(t => t.name === 'Passive')['Business Owner'] : '—')} Passive.` : ''}<br><br>${NOEV_NOTE}`) })}
    ${kpi({ label: 'Prioritas tinggi', value: fmt(hi.length), ico: 'bolt', color: 'var(--warn)', pop: pop('Prioritas tinggi', fmt(hi.length), 'Baru bergabung atau menyatakan siap jadi mentor/berbagi.', hi), desc: 'Baru bergabung atau sangat siap berkontribusi' })}
    ${kpi({ label: 'Belum tercatat di grup WA', value: fmt(K.notInGroup.length), ico: 'alert', color: 'var(--warn)', pop: pop('Belum tercatat di grup WA', fmt(K.notInGroup.length), 'Tidak pernah tercatat join, request, atau kirim pesan di 4 grup. Kemungkinan belum onboard.', K.notInGroup), desc: 'Kemungkinan belum onboard — pastikan sudah diundang' })}
    ${kpi({ label: 'Baru bergabung ≤45 hari', value: fmt(fresh.length), ico: 'spark', color: 'var(--good)', pop: pop('Baru bergabung ≤45 hari', fmt(fresh.length), 'Momen terbaik untuk sambutan personal.', fresh), desc: 'Momen terbaik untuk sambutan personal' })}
    ${kpi({ label: 'Siap berbagi atau jadi mentor', value: fmt(ready.length), ico: 'mic', pop: pop('Siap berbagi atau mentor', fmt(ready.length), 'Dari jawaban form registrasi.', ready), desc: 'Calon pengisi sesi WAG Discuss atau speaker' })}
  </div>
  <section class="section">${sectionHead('Di Mana Mereka Berada', 'Sebaran member yang belum aktif menurut segmen dan lama bergabung. Arahkan kursor untuk melihat orangnya.')}
    <div class="grid g2">
      <div class="card"><div class="card-head"><div><div class="card-title">Per segmen dan lama bergabung</div><div class="card-sub">Semakin lama tanpa aktivitas, semakin sulit diaktifkan</div></div></div><div id="c-act-age" class="chart"></div><div class="legend">${SEGMENTS.map(x => `<span><i style="background:${T().seg[x]}"></i>${x}</span>`).join('')}</div></div>
      <div class="card"><div class="card-head"><div><div class="card-title">Saran langkah yang paling cocok</div><div class="card-sub">Dari minat dan motivasi saat mendaftar</div></div></div><div id="c-act-step" class="chart"></div></div>
    </div></section>
  <section class="section">${sectionHead('Daftar Member', 'Diurutkan dari prioritas tertinggi. Masukkan ke Action Center untuk mencatat siapa yang menghubungi dan hasilnya.')}
    <div class="toolbar"><input class="input search" id="act-q" placeholder="Cari nama atau perusahaan…">
      <div class="chips" id="act-seg">${['', ...SEGMENTS].map(x => `<button class="filter-chip ${ACT.seg === x ? 'on' : ''}" data-v="${x}">${x || 'Semua segmen'}</button>`).join('')}</div>
      <select class="select" id="act-prio"><option value="">Semua prioritas</option>${['Tinggi', 'Sedang', 'Rendah'].map(x => `<option ${ACT.prio === x ? 'selected' : ''}>${x}</option>`).join('')}</select></div>
    <div class="kpi-desc" id="act-count" style="margin-bottom:12px"></div><div class="grid g2" id="act-list"></div>
    <div style="text-align:center;margin-top:18px"><button class="btn ghost" id="act-more">Tampilkan lebih banyak</button></div></section>
  <section class="section">${sectionHead('Bagaimana Daftar Ini Dibuat', '')}
    <div class="grid g2">${callout(`<strong>Definisi.</strong> ${NOEV_NOTE}`)}${callout('<strong>Saran langkah</strong> dipilih dari jawaban form: member baru (≤45 hari) disambut personal; yang siap jadi mentor atau berbagi diajak mengisi sesi; yang siap membantu event dilibatkan sebagai volunteer; sisanya diundang personal ke event segmennya. Prioritas naik untuk member baru, pengguna Mekari, enterprise, dan yang punya request aktivitas.')}</div></section>`;
  const t = T();
  const buckets = [['≤45 hari', 0, 45], ['46–90 hari', 46, 90], ['3–6 bulan', 91, 180], ['6–12 bulan', 181, 365], ['> 1 tahun', 366, 1e9]];
  const inB = (m, bk) => m.days != null && m.days >= bk[1] && m.days <= bk[2];
  const ak = {};
  mountChart($('#c-act-age'), baseOpt({
    tooltip: richTooltip(p => { const bk = buckets[p.dataIndex], seg = p.seriesName, l = L.filter(m => m.segment === seg && inB(m, bk)); const k = ak[`${bk[0]}|${seg}`] ||= group(`${seg} · ${bk[0]}`, 'Belum ada catatan aktivitas.', l); return ttHead(`${seg} · bergabung ${bk[0]}`, fmt(l.length), 'Belum ada catatan aktivitas') + ttMembers(l, k) + '</div>'; }),
    xAxis: axisCat(buckets.map(x => x[0])), yAxis: axisVal(),
    series: SEGMENTS.map(seg => ({ name: seg, type: 'bar', stack: 'a', barMaxWidth: 46, itemStyle: { color: t.seg[seg], borderColor: t.surface, borderWidth: 2, borderRadius: 4 }, data: buckets.map(bk => L.filter(m => m.segment === seg && inB(m, bk)).length) })),
  }), p => { const k = ak[`${buckets[p.dataIndex][0]}|${p.seriesName}`]; if (k) openDrawer(GROUPS[k]); });
  const steps = [...new Set(L.map(m => m.suggest.action.replace(/ (Marketing|HR|Business Owner).*$/, ' (segmennya)')))];
  const stepOf = m => m.suggest.action.replace(/ (Marketing|HR|Business Owner).*$/, ' (segmennya)');
  const cnt = steps.map(x => [x, L.filter(m => stepOf(m) === x).length]).sort((a, z) => a[1] - z[1]);
  const sk = {};
  $('#c-act-step').style.height = `${Math.max(180, cnt.length * 40 + 30)}px`;
  mountChart($('#c-act-step'), baseOpt({ grid: { left: 8, right: 40, top: 4, bottom: 4, containLabel: true },
    tooltip: richTooltip(p => { const x = cnt[p.dataIndex][0], l = L.filter(m => stepOf(m) === x); const k = sk[x] ||= group(x, 'Member dengan saran langkah ini.', l); return ttHead(x, fmt(l.length), 'Saran langkah') + ttMembers(l, k) + '</div>'; }),
    xAxis: axisVal({ show: false }), yAxis: axisCat(cnt.map(x => x[0]), { axisLabel: { color: t.ink2, fontSize: 11.5, fontWeight: 600, width: 230, overflow: 'truncate' } }),
    series: [{ type: 'bar', barWidth: 18, itemStyle: { color: t.brand, borderRadius: [0, 4, 4, 0] }, label: { show: true, position: 'right', color: t.ink2, fontWeight: 700 }, data: cnt.map(x => x[1]) }] }),
    p => { const k = sk[cnt[p.dataIndex][0]]; if (k) openDrawer(GROUPS[k]); });
  const PR = { Tinggi: 0, Sedang: 1, Rendah: 2 };
  const draw = () => {
    const q = ACT.q.toLowerCase();
    const l = L.filter(m => (!ACT.seg || m.segment === ACT.seg) && (!ACT.prio || m.suggest.priority === ACT.prio) && (!q || `${m.name} ${m.company}`.toLowerCase().includes(q)))
      .sort((a, z) => PR[a.suggest.priority] - PR[z.suggest.priority] || z.suggest.score - a.suggest.score || (a.days ?? 1e9) - (z.days ?? 1e9));
    $('#act-count').textContent = `Menampilkan ${Math.min(ACT.limit, l.length)} dari ${l.length} member`;
    $('#act-list').innerHTML = l.slice(0, ACT.limit).map(activationCard).join('') || empty('Tidak ada yang cocok', 'Ubah filter atau kata kunci.');
    $('#act-more').style.display = l.length > ACT.limit ? '' : 'none';
  };
  draw();
  $('#act-q').oninput = e => { ACT.q = e.target.value; ACT.limit = 30; draw(); };
  $('#act-seg').onclick = e => { const x = e.target.closest('button'); if (!x) return; ACT.seg = x.dataset.v; $$('#act-seg button').forEach(y => y.classList.toggle('on', y === x)); ACT.limit = 30; draw(); };
  $('#act-prio').onchange = e => { ACT.prio = e.target.value; ACT.limit = 30; draw(); };
  $('#act-more').onclick = () => { ACT.limit += 30; draw(); };
}

// Segment page: who is behind every indicator, per segment
const SEGI = { seg: '', ind: 'noev' };
function segmentIndicators(ms, r) {
  if (!admin()) return '';
  return `<section class="section" id="seg-ind">${sectionHead('Siapa di Setiap Indikator', 'Pilih segmen dan indikator untuk melihat orang-orangnya. Kelompok yang belum aktif ditampilkan lengkap dengan saran langkah agar bisa langsung ditindaklanjuti.')}
    <div class="toolbar"><div class="chips" id="si-seg">${['', ...SEGMENTS].map(x => `<button class="filter-chip ${SEGI.seg === x ? 'on' : ''}" data-v="${x}">${x || 'Semua segmen'}</button>`).join('')}</div></div>
    <div class="tabs" id="si-ind"></div><div class="kpi-desc" id="si-note" style="margin:12px 0"></div><div class="grid g3" id="si-list"></div>
    <div style="text-align:center;margin-top:16px"><button class="btn ghost" id="si-all">Buka semua di panel</button></div></section>`;
}
function bindSegmentIndicators(ms, r) {
  if (!admin() || !$('#seg-ind')) return;
  const IND = [
    ['noev', 'Silent (belum pernah aktif)', K => K.noev, s => `Laporan: ${s ? `${s.silent_pct}% silent` : `${r.segment_total.silent_pct}% silent`}. ${NOEV_NOTE}`],
    ['ev1', 'Pernah hadir event', K => K.ev1, s => `Laporan: ${s ? s.event_pct : r.segment_total.event_pct}% pernah hadir event. Daftar ini dihitung dari absensi per event.`],
    ['wa', 'Pernah kirim pesan WA', K => K.wa, s => `Laporan: ${s ? s.wa_pct : r.segment_total.wa_pct}% pernah kirim pesan. Daftar ini dihitung dari export WhatsApp 4 grup.`],
    ['engaged', 'Engaged ke atas', K => K.engaged, s => `Laporan: ${s ? s.engaged_n : r.segment_total.engaged_n} orang Engaged ke atas.`],
    ['contrib', 'Kontributor', K => K.contrib, () => 'Pernah menjadi MC, speaker, atau moderator.'],
    ['churn', 'Churn', K => K.churn, () => 'Sudah keluar dari komunitas.'],
  ];
  const draw = () => {
    const K = known(ms, SEGI.seg), s = r.segments.find(x => x.name === SEGI.seg);
    $('#si-ind').innerHTML = IND.map(([k, l, f]) => `<button class="tab ${SEGI.ind === k ? 'on' : ''}" data-k="${k}">${l}<span class="count">${f(K).length}</span></button>`).join('');
    const [, label, f, note] = IND.find(x => x[0] === SEGI.ind), list = [...f(K)].sort(SEGI.ind === 'noev' ? (a, z) => ({ Tinggi: 0, Sedang: 1, Rendah: 2 }[a.suggest.priority] - { Tinggi: 0, Sedang: 1, Rendah: 2 }[z.suggest.priority]) : byScore);
    $('#si-note').innerHTML = esc(note(s));
    $('#si-list').innerHTML = list.slice(0, 24).map(SEGI.ind === 'noev' ? activationCard : memberCard).join('') || empty('Belum ada nama', 'Belum ada member yang teridentifikasi untuk indikator ini.');
    $('#si-all').style.display = list.length > 24 ? '' : 'none';
    $('#si-all').textContent = `Buka semua ${list.length} di panel`;
    $('#si-all').onclick = () => openDrawer({ title: `${label}${SEGI.seg ? ` · ${SEGI.seg}` : ''}`, sub: note(s), list });
    $$('#si-ind .tab').forEach(x => x.onclick = () => { SEGI.ind = x.dataset.k; draw(); });
  };
  $('#si-seg').onclick = e => { const x = e.target.closest('button'); if (!x) return; SEGI.seg = x.dataset.v; $$('#si-seg button').forEach(y => y.classList.toggle('on', y === x)); draw(); };
  draw();
}

// =====================================================================
// PERCAKAPAN WHATSAPP
// =====================================================================
const GROUP_LABEL = { General: 'General', HR: 'HR', Marketers: 'Marketing', Entrepreneur: 'Business Owner' };
const CONV = { range: 'recent' };
async function pageConversations(view) {
  const ms = await members();
  const c = await api('/api/conversations');
  setCrumbs([['Percakapan WhatsApp', '#/conversations']]);
  const t = T();
  const months = c.months, total = Object.values(c.volume).reduce((a, v) => a + v.reduce((x, y) => x + y, 0), 0);
  const team = c.team_volume.reduce((a, b) => a + b, 0);
  const everMsg = ms.filter(m => m.wa > 0 && !m.churn), recentIds = Object.keys(c.recent_by_member);
  const recent = recentIds.map(id => S.byId[id]).filter(Boolean);
  const left = ms.filter(m => (m.left_group || []).length);
  const gColor = { General: t.brand, HR: t.seg.HR, Marketers: t.seg.Marketing, Entrepreneur: t.seg['Business Owner'] };
  gColor.Marketers = t.tier[2];
  view.innerHTML = `
  ${pageHead('Analitik', 'Percakapan WhatsApp', `Aktivitas di 4 grup WhatsApp KULA (General, HR, Marketers, Entrepreneur) dari export 8 Nov 2026. Pesan akun tim Communiverse/Mekari dipisahkan dari pesan member. Posisi per ${tgl(c.cutoff)}.`)}
  <div class="grid g4">
    ${kpi({ label: 'Pesan dari member', value: fmt(total), ico: 'chat', desc: `${fmt(team)} pesan lain dari akun tim (tidak dihitung ke poin)`, info: info('Pesan dari member', `Setiap baris chat (teks, media, atau pesan yang kemudian dihapus) dari member di 4 grup. Ini dasar poin WhatsApp: 1 baris = 1 poin. Total ${b(fmt(total))} baris dari member dan ${b(fmt(team))} dari akun tim.`) })}
    ${kpi({ label: 'Pernah mengirim pesan', value: fmt(everMsg.length), ico: 'users', pop: pop('Pernah mengirim pesan', fmt(everMsg.length), 'Member yang pernah mengirim minimal 1 pesan.', everMsg), desc: `dari ${ms.filter(m => !m.churn).length} member eligible yang belum churn` })}
    ${kpi({ label: 'Aktif 90 hari terakhir', value: fmt(recent.length), ico: 'spark', color: 'var(--good)', pop: pop('Aktif 90 hari terakhir', fmt(recent.length), `Mengirim pesan sejak ${tgl(c.recent_from)}.`, recent), desc: `Sejak ${tgl(c.recent_from)}` })}
    ${kpi({ label: 'Keluar dari grup', value: fmt(left.length), ico: 'out', color: 'var(--bad)', pop: pop('Keluar dari grup', fmt(left.length), 'Tercatat "left" atau "removed" di pemberitahuan grup.', left), desc: 'Member yang tercatat left/removed di salah satu grup' })}
  </div>

  <section class="section">${sectionHead('Volume Pesan per Bulan', 'Jumlah pesan member di setiap grup. Arahkan kursor ke batang untuk melihat siapa saja yang mengirim pesan di bulan itu.')}
    <div class="card"><div id="c-vol" class="chart tall"></div><div class="legend">${c.groups.map(g => `<span><i style="background:${gColor[g]}"></i>${GROUP_LABEL[g]}</span>`).join('')}</div></div></section>

  <section class="section">${sectionHead('Paling Aktif 90 Hari Terakhir', `Member dengan pesan terbanyak sejak ${tgl(c.recent_from)}.`)}
    <div class="grid g-side">
      <div class="card"><div id="c-top" class="chart tall"></div></div>
      <div class="card"><div class="card-head"><div><div class="card-title">Jam paling ramai</div><div class="card-sub">Jumlah pesan member per jam (WIB, sepanjang periode)</div></div></div><div id="c-hour" class="chart"></div></div>
    </div></section>

  <section class="section">${sectionHead('Masuk dan Keluar Grup', 'Pemberitahuan sistem WhatsApp per bulan: member masuk (joined/added) dan keluar (left/removed).')}
    <div class="card"><div id="c-join" class="chart short"></div><div class="legend"><span><i style="background:${t.good}"></i>Masuk</span><span><i style="background:${t.bad}"></i>Keluar</span></div></div></section>

  <section class="section">${sectionHead(`Topik yang Sering Dibahas ${info('Cara topik dihitung', 'Kata dan hashtag di pesan member (bukan akun tim) dihitung sekali per pesan, setelah membuang kata umum, sapaan, dan kata yang merupakan bagian nama orang. Ini <strong>kata yang paling sering muncul</strong>, bukan ringkasan AI — arahkan kursor ke kata untuk membaca contoh pesannya.')}`, 'Kata yang paling sering muncul di pesan member per grup.', `<div class="seg-ctrl" id="tp-range"><button data-r="recent" class="${CONV.range === 'recent' ? 'on' : ''}">90 hari</button><button data-r="all" class="${CONV.range === 'all' ? 'on' : ''}">Sejak awal</button></div>`)}
    <div class="grid g2" id="tp-grid"></div></section>`;

  const keysVol = {};
  const monthSenders = (mo) => ms.filter(m => (m.wa_months || {})[mo]).map(m => ({ ...m, msgs: m.wa_months[mo] }));
  mountChart($('#c-vol'), baseOpt({
    tooltip: richTooltip(ps => {
      const i = (Array.isArray(ps) ? ps[0] : ps).dataIndex, mo = months[i], list = monthSenders(mo);
      const k = keysVol[mo] ||= group(`Pengirim pesan · ${monthLabel(mo)}`, 'Member yang mengirim pesan bulan ini (angka = jumlah pesan).', list);
      return `<div class="tt"><div class="tt-head"><span class="tt-title">${monthLabel(mo)}</span><span class="tt-val">${fmt(c.groups.reduce((a, g) => a + c.volume[g][i], 0))}</span></div>${c.groups.map(g => `<div style="display:flex;justify-content:space-between;gap:16px"><span><i class="tt-key" style="background:${gColor[g]}"></i>${GROUP_LABEL[g]}</span><b>${c.volume[g][i]}</b></div>`).join('')}<div class="tt-sub" style="margin-top:8px">${list.length} member mengirim pesan bulan ini</div>${ttMembers(list, k, { val: m => `${m.msgs} pesan`, sort: (a, z) => z.msgs - a.msgs })}</div>`;
    }, 'axis'),
    xAxis: axisCat(months.map(monthLabel)), yAxis: axisVal(),
    series: c.groups.map(g => ({ name: GROUP_LABEL[g], type: 'bar', stack: 'v', barMaxWidth: 36, itemStyle: { color: gColor[g], borderColor: t.surface, borderWidth: 1 }, data: c.volume[g] })),
  }), p => { const k = keysVol[months[p.dataIndex]]; if (k) openDrawer(GROUPS[k]); });

  const top = Object.entries(c.recent_by_member).sort((a, z) => z[1] - a[1]).slice(0, 15).reverse().map(([id, n]) => ({ m: S.byId[id], n })).filter(x => x.m);
  mountChart($('#c-top'), baseOpt({ grid: { left: 8, right: 40, top: 4, bottom: 4, containLabel: true },
    tooltip: richTooltip(p => { const x = top[p.dataIndex]; return ttHead(x.m.name, `${x.n} pesan`, `90 hari terakhir · ${esc(x.m.segment)}`) + ttMembers([x.m], group(x.m.name, '', [x.m])) + '</div>'; }),
    xAxis: axisVal({ show: false }), yAxis: axisCat(top.map(x => x.m.name), { axisLabel: { color: t.ink2, fontSize: 12, fontWeight: 600, width: 170, overflow: 'truncate' } }),
    series: [{ type: 'bar', barWidth: 16, data: top.map(x => ({ value: x.n, itemStyle: { color: t.seg[x.m.segment] || t.brand, borderRadius: [0, 4, 4, 0] } })), label: { show: true, position: 'right', color: t.ink2, fontWeight: 700 } }] }),
    p => { location.hash = `#/member/${top[p.dataIndex].m.id}`; });

  const hk = {};
  const hourPeople = h => Object.entries(c.hours_members?.[h] || {}).map(([id, n]) => S.byId[id] && { ...S.byId[id], msgs: n }).filter(Boolean);
  mountChart($('#c-hour'), baseOpt({ tooltip: richTooltip(p => { const l = hourPeople(p.dataIndex), k = hk[p.dataIndex] ||= group(`Pengirim pesan pukul ${String(p.dataIndex).padStart(2, '0')}.00`, 'Member yang mengirim pesan pada jam ini.', l); return ttHead(`Pukul ${String(p.dataIndex).padStart(2, '0')}.00–${String(p.dataIndex).padStart(2, '0')}.59`, `${fmt(p.value)} pesan`, `${l.length} member mengirim pesan pada jam ini`) + ttMembers(l, k, { val: m => `${m.msgs} pesan`, sort: (a, z) => z.msgs - a.msgs }) + '</div>'; }),
    xAxis: axisCat([...Array(24).keys()].map(h => String(h).padStart(2, '0'))), yAxis: axisVal(),
    series: [{ type: 'bar', barMaxWidth: 14, itemStyle: { color: t.brand, borderRadius: [3, 3, 0, 0] }, data: c.hours }] }), p => { const k = hk[p.dataIndex]; if (k) openDrawer(GROUPS[k]); });

  const leftBy = mo => ms.filter(m => (m.left_group || []).some(g => g.date.startsWith(mo)));
  const keysJ = {};
  mountChart($('#c-join'), baseOpt({
    tooltip: richTooltip(ps => { const i = (Array.isArray(ps) ? ps[0] : ps).dataIndex, mo = months[i], l = leftBy(mo); const k = keysJ[mo] ||= group(`Keluar grup · ${monthLabel(mo)}`, 'Member eligible yang tercatat left/removed bulan ini.', l);
      return `<div class="tt"><div class="tt-title" style="margin-bottom:6px">${monthLabel(mo)}</div><div style="display:grid;grid-template-columns:1fr auto;gap:2px 16px"><span>Masuk grup</span><b>${c.joins[i]}</b><span>Keluar grup</span><b>${c.lefts[i]}</b></div><div class="tt-sub" style="margin-top:8px">Member eligible yang keluar</div>${ttMembers(l, k, { none: 'Tidak ada member eligible yang keluar bulan ini (yang keluar mungkin non-member atau tim).' })}</div>`; }, 'axis'),
    xAxis: axisCat(months.map(monthLabel)), yAxis: axisVal(),
    series: [{ name: 'Masuk', type: 'bar', barMaxWidth: 16, itemStyle: { color: t.good, borderRadius: [3, 3, 0, 0] }, data: c.joins }, { name: 'Keluar', type: 'bar', barMaxWidth: 16, itemStyle: { color: t.bad, borderRadius: [3, 3, 0, 0] }, data: c.lefts }] }),
    p => { const k = keysJ[months[p.dataIndex]]; if (k && GROUPS[k].list.length) openDrawer(GROUPS[k]); });

  const drawTopics = () => {
    const src = CONV.range === 'recent' ? c.topics_recent : c.topics_all;
    $('#tp-grid').innerHTML = c.groups.map(g => {
      const items = src[g] || [], mx = Math.max(1, ...items.map(x => x.count));
      return `<div class="card"><div class="card-head"><div><div class="card-title">Grup ${GROUP_LABEL[g]}</div><div class="card-sub">${CONV.range === 'recent' ? `Sejak ${tgl(c.recent_from)}` : 'Sejak grup dibuat'}</div></div></div>
        <div class="chips" style="gap:8px">${items.length ? items.map(x => `<span class="chip topic" style="font-size:${12 + Math.round(x.count / mx * 6)}px" ${topicInfo(g, x)}>${esc(x.word)} <b>${x.count}</b></span>`).join('') : '<span class="kpi-desc">Belum cukup percakapan.</span>'}</div></div>`;
    }).join('');
  };
  drawTopics();
  $('#tp-range').onclick = e => { const x = e.target.closest('button'); if (!x) return; CONV.range = x.dataset.r; $$('#tp-range button').forEach(y => y.classList.toggle('on', y === x)); drawTopics(); };
}
function topicInfo(g, x) {
  const ex = (x.examples || []).map(e => { const m = e.member_id && S.byId?.[e.member_id]; return `<div style="margin-top:8px"><div class="kpi-desc">${tgl(e.date)}${m ? ` · <a class="link" href="#/member/${m.id}">${esc(m.name)}</a>` : ''}</div><div>"${esc(e.text)}"</div></div>`; }).join('');
  const k = `i${++iseq}`; INFO[k] = { title: `"${x.word}" · ${x.count} pesan`, html: `Muncul di ${b(x.count)} pesan member di grup ${GROUP_LABEL[g]}.${ex ? `<br>${ex}` : ''}` };
  return `data-info="${k}"`;
}

// =====================================================================
// LOGIN & PENGGUNA
// =====================================================================
function showAuth(me = {}) {
  document.body.classList.add('auth-mode');
  const setup = me.setup_required;
  const box = document.createElement('div');
  box.className = 'auth-wrap';
  box.innerHTML = `<form class="auth-card" id="auth-form" autocomplete="on">
    <div class="brand" style="padding:0;margin-bottom:18px"><div class="brand-mark">C</div><div><div class="brand-name">Communiverse</div><div class="brand-sub">Community Intelligence · KULA by Mekari</div></div></div>
    ${setup ? (me.setup_allowed ? `<h1 style="font-size:22px">Buat akun admin pertama</h1><p class="lead" style="font-size:13.5px">Belum ada akun. Akun ini bisa melihat seluruh data dan membuat akun lain (admin tim atau client KULA).</p>
      <label class="fld">Nama tampilan<input class="input" name="display_name" required placeholder="mis. Obi"></label>
      <label class="fld">Username<input class="input" name="username" required autocomplete="username" placeholder="mis. obi.admin"></label>
      <label class="fld">Password<input class="input" type="password" name="password" required autocomplete="new-password" minlength="10" placeholder="minimal 10 karakter"></label>
      <label class="fld">Ulangi password<input class="input" type="password" name="password2" required autocomplete="new-password"></label>`
      : `<h1 style="font-size:22px">Aplikasi belum disiapkan</h1><p class="lead" style="font-size:13.5px">Akun admin pertama hanya bisa dibuat dari komputer yang menjalankan server.</p>`)
    : `<h1 style="font-size:22px">Masuk</h1><p class="lead" style="font-size:13.5px">${me.expired ? 'Sesi kamu sudah berakhir. ' : ''}Masuk dengan akun yang diberikan admin Communiverse.</p>
      <label class="fld">Username<input class="input" name="username" required autocomplete="username" autofocus></label>
      <label class="fld">Password<input class="input" type="password" name="password" required autocomplete="current-password"></label>`}
    <div class="auth-err" id="auth-err" role="alert"></div>
    ${setup && !me.setup_allowed ? '' : `<button class="btn" type="submit" style="width:100%;padding:11px">${setup ? 'Buat akun & masuk' : 'Masuk'}</button>`}
    <p class="kpi-desc" style="margin-top:14px;text-align:center">Data member bersifat pribadi. Jangan bagikan akun.</p></form>`;
  document.querySelectorAll('.auth-wrap').forEach(x => x.remove());
  document.body.appendChild(box);
  const f = $('#auth-form');
  f.onsubmit = async e => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(f));
    if (setup && d.password !== d.password2) { $('#auth-err').textContent = 'Kedua password tidak sama.'; return; }
    const btn = $('button[type=submit]', f); btn.disabled = true; $('#auth-err').textContent = '';
    try {
      const res = await fetch(setup ? '/api/setup' : '/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-cv': '1' }, body: JSON.stringify(d) });
      const r = await res.json();
      if (!res.ok) throw new Error(r.error || 'Gagal masuk.');
      location.reload();
    } catch (err) { $('#auth-err').textContent = err.message; btn.disabled = false; }
  };
}

async function pageUsers(view) {
  setCrumbs([['Pengguna', '#/users']]);
  const d = await api('/api/users', { method: 'GET' });
  const draw = data => {
    view.innerHTML = `
    ${pageHead('Operasional', 'Pengguna', 'Siapa saja yang bisa membuka aplikasi ini. Admin melihat semua data member; Client hanya melihat ringkasan komunitas (Ringkasan, Segmen, Event, Metodologi) tanpa nama member.')}
    <div class="grid g-side">
      <div class="card"><div class="card-head"><div><div class="card-title">Daftar akun (${data.users.length})</div><div class="card-sub">Reset password atau menonaktifkan akun langsung mengakhiri semua sesi akun itu</div></div></div>
        ${table([{ t: 'Akun' }, { t: 'Peran' }, { t: 'Status' }, { t: 'Login terakhir' }, { t: '' }], data.users.map(u => [
          `<b>${esc(u.display_name)}</b><div class="kpi-desc">${esc(u.username)}${u.username === data.me ? ' · kamu' : ''}</div>`,
          u.role === 'admin' ? '<span class="chip tier">Admin</span>' : '<span class="chip">Client</span>',
          u.active ? '<span class="chip good">Aktif</span>' : '<span class="chip bad">Nonaktif</span>',
          u.last_login ? esc(u.last_login.replace('T', ' ').slice(0, 16)) : '<span class="muted">belum pernah</span>',
          `<div class="row" style="display:flex;gap:6px;justify-content:flex-end"><button class="btn ghost" data-reset="${esc(u.username)}">Reset password</button>${u.username === data.me ? '' : `<button class="btn ghost" data-active="${esc(u.username)}" data-to="${u.active ? 0 : 1}">${u.active ? 'Nonaktifkan' : 'Aktifkan'}</button>`}</div>`]))}</div>
      <form class="card" id="new-user"><div class="card-title">Tambah akun</div><div class="card-sub" style="margin-bottom:12px">Berikan username & password ke orangnya lewat jalur pribadi.</div>
        <label class="fld">Nama tampilan<input class="input" name="display_name" required placeholder="mis. Tim KULA Mekari"></label>
        <label class="fld">Username<input class="input" name="username" required placeholder="mis. kula.client"></label>
        <label class="fld">Peran<select class="select" name="role"><option value="client">Client — ringkasan komunitas saja</option><option value="admin">Admin — semua data</option></select></label>
        <label class="fld">Password awal<input class="input" type="password" name="password" required minlength="10" autocomplete="new-password" placeholder="minimal 10 karakter"></label>
        <div class="auth-err" id="nu-err"></div><button class="btn" type="submit">${icon('plus')} Tambah akun</button></form>
    </div>
    <section class="section">${sectionHead('Keamanan', '')}${callout('Password disimpan dalam bentuk hash (PBKDF2), bukan teks asli. Sesi berakhir otomatis setelah 12 jam. Setelah 5 kali salah password, login dikunci 15 menit. Akun Client tidak bisa membuka data per member walaupun alamat halaman diubah — pembatasannya dilakukan di server. Semua login, pembuatan akun, dan reset password tercatat di Jejak Audit (Data & Sumber).', 'good', 'check')}</section>`;
    $('#new-user').onsubmit = async e => {
      e.preventDefault();
      try { draw(await api('/api/users', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.fromEntries(new FormData(e.target))) })); toast('Akun ditambahkan'); }
      catch (err) { $('#nu-err').textContent = err.message; }
    };
    $$('[data-reset]', view).forEach(b => b.onclick = async () => {
      const pw = prompt(`Password baru untuk ${b.dataset.reset} (minimal 10 karakter):`);
      if (!pw) return;
      try { draw(await api(`/api/users/${encodeURIComponent(b.dataset.reset)}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: pw }) })); toast('Password diganti; semua sesi akun itu diakhiri'); }
      catch (err) { toast(err.message); }
    });
    $$('[data-active]', view).forEach(b => b.onclick = async () => {
      try { draw(await api(`/api/users/${encodeURIComponent(b.dataset.active)}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ active: b.dataset.to === '1' }) })); toast('Status akun diperbarui'); }
      catch (err) { toast(err.message); }
    });
  };
  draw(d);
}

// ---------- boot ----------
function applyMode() { $$('#mode-ctrl button').forEach(b => b.classList.toggle('on', b.dataset.mode === S.mode)); }
function applyThemeIcon() { const dark = T().dark; $('#theme-btn').innerHTML = icon(dark ? 'sun' : 'moon'); $('#theme-btn').title = dark ? 'Mode terang' : 'Mode gelap'; }
async function boot() {
  const me = await (await fetch('/api/me')).json();
  if (!me.user) { showAuth(me); return; }
  S.user = me.user;
  if (S.user.role !== 'admin') { S.mode = 'client'; $('#mode-ctrl').style.display = 'none'; }
  $('#menu-btn').innerHTML = icon('menu');
  $('#menu-btn').onclick = () => $('#sidebar').classList.toggle('open');
  $('#theme-btn').onclick = () => { const next = T().dark ? 'light' : 'dark'; document.documentElement.dataset.theme = next; store.set('cv-theme', next); applyThemeIcon(); route(); };
  $('#mode-ctrl').onclick = e => { const b = e.target.closest('button'); if (!b || b.dataset.mode === S.mode) return; S.mode = b.dataset.mode; store.set('cv-mode', S.mode); resetData(); applyMode(); route(); };
  S.meta = await api('/api/meta');
  if (!S.period) S.period = S.meta.period || '';
  $('#period').innerHTML = S.meta.periods.map(p => `<option value="${p.id}" ${p.id === S.period ? 'selected' : ''}>${esc(p.label)}</option>`).join('');
  $('#period').onchange = e => { S.period = e.target.value; store.set('cv-period', S.period); resetData(); route(); };
  applyMode(); applyThemeIcon();
  addEventListener('hashchange', route);
  route();
}
boot();
