/* Demo-only stand-in for the event-management API (server: events_app.py).
   GitHub Pages has no server, so events, checklist, registrants, decisions and contributors are kept in THIS
   browser's localStorage. Nothing is uploaded anywhere. Member matching / background check / points use the
   decrypted Admin bundle when it is unlocked; the public Client view has no member data, so registrants stay unlinked. */
(() => {
  'use strict';
  const KEY = 'cv-demo-events-v1', PTS = 20;
  const ROLES = ['MC', 'Moderator', 'Speaker', 'Narasumber', 'Panelis', 'Host', 'Fasilitator', 'Volunteer / Panitia'];
  const FORMATS = ['Offline', 'Online', 'Hybrid'], STATUSES = ['Rencana', 'Persiapan', 'Berjalan', 'Selesai', 'Dibatalkan'];
  const PHASES = ['Pra-event', 'Hari H', 'Pasca-event'];
  const DECISIONS = { pending: 'Pending review', approved: 'Approved', declined: 'Declined' };
  const TEMPLATE = {
    'Pra-event': ['Tentukan tema, tujuan, dan target peserta', 'Konfirmasi speaker / narasumber', 'Tentukan MC dan moderator', 'Booking venue atau siapkan link meeting',
      'Desain dan sebar poster', 'Bagikan link form pendaftaran ke audiens', 'Umumkan di grup WhatsApp KULA', 'Review dan approve pendaftar', 'Kirim reminder H-1 ke peserta'],
    'Hari H': ['Cek venue, peralatan, dan link', 'Absensi peserta', 'Dokumentasi foto / video'],
    'Pasca-event': ['Kirim form feedback', 'Update kehadiran di aplikasi', 'Catat kontributor di aplikasi', 'Bagikan materi dan dokumentasi', 'Rekap dan laporan event'],
  };
  const DETAIL_STEPS = [['date', 'Set the date'], ['time', 'Set the time'], ['location', 'Set location / meeting link'], ['pic', 'Assign the activity PIC'], ['form', 'Create the registration form']];
  const HEARD = ['KULA WhatsApp group', 'Instagram', 'LinkedIn', 'Friend / colleague', 'Email / newsletter', 'Other'];
  const STD = [['name', 'Full name', true], ['email', 'Email', true], ['phone', 'WhatsApp number', true], ['origin', 'Which city / regency are you coming from?', true], ['company', 'Company', false], ['job_role', 'Job title', false], ['heard_from', 'Where did you hear about this activity?', false]];
  const details = e => DETAIL_STEPS.map(([k, label]) => ({ key: k, label, done: k === 'form' ? !!e.form_token : !!String(e[k] || '').trim() }));
  const TIERS = [['Champion', 250], ['Contributor', 150], ['Engaged', 80], ['Observer', 30], ['Passive', 0]];
  const tierOf = p => TIERS.find(([, lo]) => p >= lo)[0];
  const now = () => new Date().toISOString().slice(0, 19);
  const id = () => [...crypto.getRandomValues(new Uint8Array(6))].map(b => b.toString(16).padStart(2, '0')).join('');
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || { events: {}, contributors: [] }; } catch (e) { return { events: {}, contributors: [] }; } };
  const save = db => localStorage.setItem(KEY, JSON.stringify(db));
  const ok = (body, status = 200) => ({ body, status });
  const err = (msg, status = 400) => ({ body: { error: msg }, status });
  const normEmail = v => { const s = String(v || '').trim().toLowerCase(); return s.includes('@') ? s : ''; };
  const normPhone = v => { let s = String(v || '').replace(/[^0-9]/g, ''); if (s.startsWith('0')) s = '62' + s.slice(1); if (s.startsWith('8')) s = '62' + s; return s.length >= 9 ? s : ''; };
  const normName = v => String(v || '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(Boolean).join(' ');

  // ---------- member data from the unlocked Admin bundle ----------
  let ctx = { bundle: null, period: null };
  const B = ep => ctx.bundle?.data[`${ep}|admin|${ctx.period || ctx.bundle.default_period}`];
  const memberList = () => B('members')?.members || [];
  const memberById = mid => memberList().find(m => m.id === mid);
  const detail = mid => B(`member/${mid}`);
  let index = null;
  function matcher() {
    if (index) return index;
    index = { email: {}, phone: {}, name: {} };
    for (const m of memberList()) {
      const d = detail(m.id) || {};
      if (d.email) (index.email[normEmail(d.email)] ||= []).push(m.id);
      if (d.phone) (index.phone[normPhone(d.phone)] ||= []).push(m.id);
      (index.name[normName(m.name)] ||= []).push(m.id);
    }
    return index;
  }
  function link(email, phone, name) {
    if (!ctx.bundle) return { member_id: null, match_method: 'belum dicocokkan' };
    const ix = matcher(), e = ix.email[normEmail(email)] || [], p = ix.phone[normPhone(phone)] || [], n = ix.name[normName(name)] || [];
    if (e.length === 1 && p[0] === e[0]) return { member_id: e[0], match_method: 'email+phone' };
    if (e.length === 1 && !p.length) return { member_id: e[0], match_method: 'email' };
    if (p.length === 1 && !e.length) return { member_id: p[0], match_method: 'phone' };
    if (e.length && p.length && e[0] !== p[0]) return { member_id: null, match_method: 'conflict' };
    if (n.length === 1) return { member_id: n[0], match_method: 'name:exact_name' };
    return { member_id: null, match_method: n.length ? 'ambiguous' : 'none' };
  }

  // ---------- points: contributor roles and app-event attendance (+20 each) ----------
  function extra(db, mid) {
    const c = db.contributors.filter(x => x.member_id === mid);
    const att = Object.values(db.events).flatMap(e => e.registrants.filter(r => r.member_id === mid && r.attended === true && r.decision !== 'declined').map(r => ({ name: e.name, date: e.date })));
    return { c, att, pts: PTS * (c.length + att.length) };
  }
  function liveMember(db, mid) {
    const m = memberById(mid); if (!m) return null;
    const x = extra(db, mid), score = (m.score || 0) + x.pts;
    return { ...m, score, tier: tierOf(score), events: (m.events || 0) + x.att.length, contributor: m.contributor || x.c.length > 0, contrib_n: x.c.length };
  }
  function background(db, e, r) {
    const m = r.member_id && liveMember(db, r.member_id), flags = [];
    if (!m) {
      if (r.match_method === 'conflict') flags.push({ kind: 'bad', text: 'Email atau nomor WhatsApp yang dipakai tercatat milik member lain dengan nama berbeda.' });
      flags.push({ kind: 'warn', text: ctx.bundle ? 'Tidak ditemukan di database member KULA (email, nomor WA, dan nama tidak cocok). Cek manual.' : 'Demo tampilan Client tidak memuat data member. Masuk Admin untuk background check lengkap.' });
      return { member: null, flags, history: [] };
    }
    const d = detail(m.id) || {}, missed = d.missed_events || [];
    if (m.churn) flags.push({ kind: 'bad', text: `Tercatat churn (keluar dari komunitas) pada ${m.churn}.` });
    if (m.wa_status?.code === 'keluar_general') flags.push({ kind: 'warn', text: m.wa_status.label + '.' });
    if (missed.length >= 2) flags.push({ kind: 'warn', text: `${missed.length} kali mendaftar event tapi tidak hadir.` });
    if (!m.events) flags.push({ kind: 'info', text: 'Belum pernah hadir event KULA — kesempatan aktivasi.' });
    if (m.contributor) flags.push({ kind: 'good', text: 'Pernah menjadi kontributor event (MC/speaker/moderator).' });
    if (['Champion', 'Contributor'].includes(m.tier)) flags.push({ kind: 'good', text: `Tier ${m.tier} — member paling aktif.` });
    if ((r.match_method || '').startsWith('name:')) flags.push({ kind: 'info', text: 'Dicocokkan lewat nama saja (email/nomor berbeda dari data registrasi). Pastikan orangnya sama.' });
    const prev = Object.values(db.events).filter(x => x.event_id !== e.event_id).flatMap(x => x.registrants.filter(y => y.member_id === m.id).map(y => ({ name: x.name, date: x.date, decision: y.decision })));
    if (prev.some(p => p.decision === 'declined')) flags.push({ kind: 'warn', text: 'Pernah ditolak di event lain: ' + prev.filter(p => p.decision === 'declined').map(p => p.name).join(', ') + '.' });
    const hist = [...(d.known_events || []).map(x => ({ date: x.date, name: x.name, what: 'Hadir' })), ...missed.map(x => ({ date: x.date, name: x.name, what: 'Daftar, tidak hadir' })),
      ...db.contributors.filter(c => c.member_id === m.id).map(c => ({ date: c.event_date, name: c.event_name, what: `Kontributor: ${c.role}` }))].sort((a, b) => b.date.localeCompare(a.date));
    const keep = ['id', 'name', 'nick', 'segment', 'tier', 'score', 'events', 'wa', 'wa_last', 'company', 'role', 'stage', 'exp', 'province', 'city', 'industry', 'join', 'churn', 'contributor', 'contrib_n', 'mekari', 'enterprise', 'interests', 'motives'];
    return { member: { ...Object.fromEntries(keep.map(k => [k, m[k]])), missed: missed.length, wa_status: m.wa_status?.label }, flags, history: hist.slice(0, 12), other_app_events: prev };
  }

  // ---------- registration analysis (same rules as events_app.analyze) ----------
  const count = arr => { const c = new Map(); for (const v of arr) c.set(v, (c.get(v) || 0) + 1); return [...c.entries()].sort((a, b) => b[1] - a[1]); };
  function splitMulti(vals) {
    const parts = vals.flatMap(v => v.split(', ').map(s => s.trim()).filter(Boolean));
    if (parts.length <= vals.length) return null;
    const c = count(parts);
    return c.length <= 15 && c.filter(([, n]) => n >= 2).reduce((a, [, n]) => a + n, 0) >= parts.length * 0.6 ? parts : null;
  }
  function analyze(regs, qdefs = []) {
    const n = regs.length;
    if (!n) return { n: 0, facts: [], breakdowns: [], questions: [] };
    const mem = regs.filter(r => r.bg.member), M = r => r.bg.member;
    const seg = count(mem.map(r => M(r).segment)), tier = count(mem.map(r => M(r).tier)), heard = count(regs.map(r => r.heard_from).filter(Boolean));
    const cap = o => o.split(/\s+/).filter(Boolean).map(w => w === w.toLowerCase() || w === w.toUpperCase() ? w[0].toUpperCase() + w.slice(1).toLowerCase() : w).join(' ');
    const origin = count(regs.map(r => cap((r.origin || (M(r) ? (M(r).city || M(r).province || '') : '')).trim())).filter(Boolean));
    const company = count(regs.map(r => (r.company || M(r)?.company || '').trim()).filter(Boolean));
    const tc = Object.fromEntries(tier), dec = Object.fromEntries(count(regs.map(r => r.decision)));
    const facts = [`${n} pendaftar: ${mem.length} member KULA (${Math.round(mem.length / n * 100)}%) dan ${n - mem.length} non-member / belum tertaut.`];
    if (seg.length) facts.push(`Segmen terbanyak dari member: ${seg[0][0]} (${seg[0][1]} orang).`);
    if (mem.length) {
      facts.push(`${mem.filter(r => !M(r).events).length} member belum pernah hadir event KULA sebelumnya — kesempatan aktivasi.`);
      facts.push(`${(tc.Champion || 0) + (tc.Contributor || 0) + (tc.Engaged || 0)} member sudah Engaged ke atas; ${tc.Passive || 0} masih Passive.`);
    }
    const ch = mem.filter(r => M(r).churn).length;
    if (ch) facts.push(`${ch} pendaftar tercatat sudah churn dari komunitas — perlu dicek sebelum di-approve.`);
    if (heard.length) facts.push(`Sumber informasi terbanyak: "${heard[0][0]}" (${heard[0][1]} orang).`);
    if (origin.length) facts.push('Asal daerah terbanyak: ' + origin.slice(0, 3).map(([o, k]) => `${o} (${k})`).join(', ') + ` — dari ${origin.length} daerah berbeda.`);
    const dup = company.filter(([, k]) => k >= 2).slice(0, 3);
    if (dup.length) facts.push('Perusahaan dengan lebih dari satu pendaftar: ' + dup.map(([c, k]) => `${c} (${k})`).join(', ') + '.');
    facts.push(`Status review: ${dec.approved || 0} disetujui, ${dec.pending || 0} menunggu, ${dec.declined || 0} ditolak.`);
    const bd = (title, c) => ({ title, items: c.slice(0, 8).map(([label, k]) => ({ label, n: k })) });
    const breakdowns = [bd('Membership', [['Member KULA', mem.length], ['Non-member / not linked', n - mem.length]])];
    if (seg.length) breakdowns.push(bd('Segment (members)', seg));
    if (tier.length) breakdowns.push(bd('Current tier (members)', tier));
    if (origin.length) breakdowns.push(bd('Home region', origin));
    if (heard.length) breakdowns.push(bd('Heard about it from', heard));
    if (company.length) breakdowns.push(bd('Company', company));
    const keys = [...new Set(regs.flatMap(r => Object.keys(r.answers || {})))], questions = [];
    for (const k of keys) {
      const vals = regs.map(r => r.answers?.[k]).filter(Boolean);
      if (!vals.length) continue;
      const qd = qdefs.find(q => q.label === k);
      if (qd && ['choice', 'multi'].includes(qd.type)) {
        const parts = vals.flatMap(v => qd.type === 'multi' ? v.split(', ') : [v]), cnt = Object.fromEntries(count(parts));
        questions.push({ q: k, answered: vals.length, kind: 'choice', multi: qd.type === 'multi', items: [...qd.options.map(o => ({ label: o, n: cnt[o] || 0 })), ...Object.entries(cnt).filter(([o]) => !qd.options.includes(o)).map(([label, n2]) => ({ label, n: n2 }))] });
        continue;
      }
      const multi = vals.some(v => v.includes(', ')) ? splitMulti(vals) : null;
      const c = count(multi || vals), avg = vals.reduce((a, v) => a + v.length, 0) / vals.length;
      if (multi || (c.length <= 12 && vals.length >= 3 && c.length <= vals.length * 0.7 && avg < 60)) questions.push({ q: k, answered: vals.length, kind: 'choice', multi: !!multi, items: c.slice(0, 10).map(([label, k2]) => ({ label, n: k2 })) });
      else questions.push({ q: k, answered: vals.length, kind: 'text', samples: [...new Set(vals)].sort((a, b) => b.length - a.length).slice(0, 5) });
    }
    return { n, facts, breakdowns, questions };
  }

  // ---------- CSV (Google Form export) ----------
  function parseCsv(text) {
    const rows = []; let row = [], f = '', q = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (q) { if (ch === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += ch; }
      else if (ch === '"') q = true;
      else if (ch === ',') { row.push(f); f = ''; }
      else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(f); rows.push(row); row = []; f = ''; }
      else f += ch;
    }
    if (f || row.length) { row.push(f); rows.push(row); }
    return rows.filter(r => r.some(x => x.trim()));
  }
  const COLS = { submitted_at: ['timestamp', 'waktu', 'submitted'], email: ['email', 'e-mail', 'surel'], phone: ['whatsapp', 'no wa', 'nomor wa', 'no. wa', 'phone', 'telepon', 'no hp', 'nomor hp', 'handphone'],
    name: ['full name', 'nama lengkap', 'your name', 'nama', 'name'], company: ['company', 'perusahaan', 'brand', 'instansi', 'organisasi', 'organization'],
    job_role: ['job role', 'jabatan', 'position', 'posisi', 'job title', 'role', 'pekerjaan'],
    origin: ['berangkat dari', 'asal kota', 'asal daerah', 'domisili', 'kota', 'kabupaten', 'city', 'where are you from', 'daerah', 'location', 'lokasi'],
    heard_from: ['tahu event', 'tahu informasi', 'mengetahui', 'dari mana', 'where did you hear', 'how did you hear', 'how did you know', 'source', 'sumber info', 'referral', 'referensi'] };
  function mapColumns(header) {
    const h = header.map(x => x.trim().toLowerCase()), out = {}, used = new Set();
    for (const f of ['submitted_at', 'email', 'phone', 'heard_from', 'origin', 'company', 'job_role', 'name']) {
      for (const nd of COLS[f]) { const i = h.findIndex((c, j) => c.includes(nd) && !used.has(j)); if (i >= 0) { out[f] = i; used.add(i); break; } }
    }
    return out;
  }
  function addReg(db, e, rec, source) {
    const em = normEmail(rec.email), ph = normPhone(rec.phone);
    if ((em && e.registrants.some(r => r.email === em)) || (ph && e.registrants.some(r => r.phone === ph))) return false;
    e.registrants.push({ reg_id: id(), event_id: e.event_id, ...link(rec.email, rec.phone, rec.name), name: rec.name || '', email: em || rec.email || '', phone: ph || rec.phone || '',
      company: rec.company || '', job_role: rec.job_role || '', origin: rec.origin || '', heard_from: rec.heard_from || '', answers: rec.answers || {}, source, submitted_at: rec.submitted_at || now().slice(0, 10),
      decision: 'pending', decided_by: null, decided_at: null, decision_note: '', attended: null, created_at: now() });
    return true;
  }

  // ---------- endpoints ----------
  const summary = (db, e) => {
    const R = e.registrants, steps = [...e.checklist.map(x => !!x.done), ...details(e).map(x => x.done)], done = steps.filter(Boolean).length;
    return { ...Object.fromEntries(Object.entries(e).filter(([k]) => !['checklist', 'registrants', 'form_questions'].includes(k))),
      progress: { done, total: steps.length, pct: steps.length ? Math.round(done / steps.length * 100) : 0 }, details: details(e),
      reg: R.length, approved: R.filter(r => r.decision === 'approved').length, pending: R.filter(r => r.decision === 'pending').length, declined: R.filter(r => r.decision === 'declined').length,
      attended: R.filter(r => r.attended === true).length, members: R.filter(r => r.member_id).length, contributors: db.contributors.filter(c => c.event_key === `app:${e.event_id}`).length };
  };
  function cleanInfo(b, partial) {
    const keys = ['name', 'date', 'time', 'format', 'location', 'segment', 'capacity', 'pic', 'description', 'status'], out = {};
    for (const k of keys) if (k in b) out[k] = String(b[k] ?? '').trim().slice(0, 2000);
    if ((!partial || 'name' in out) && !out.name) return [out, 'Nama event wajib diisi.'];
    if (out.date && !/^\d{4}-\d{2}-\d{2}$/.test(out.date)) return [out, 'Format tanggal harus YYYY-MM-DD.'];
    if (!partial) out.date ||= '';
    if (out.capacity) { if (!/^\d+$/.test(out.capacity)) return [out, 'Kapasitas harus berupa angka.']; out.capacity = +out.capacity; } else if ('capacity' in out) out.capacity = null;
    return [out, null];
  }
  async function reportEvents() {
    const ev = B('events') || await (await fetch('api/events__default.json')).json().catch(() => ({ events: [] }));
    return ev.events || [];
  }

  async function handle(ep, method, body, rawBody, canWrite, actor) {
    const db = load();
    const W = () => canWrite ? null : err('Hanya admin yang bisa mengubah ini. Di demo: klik "Masuk Admin".', 403);
    if (ep === 'app-events' && method === 'GET') {
      return ok({ events: Object.values(db.events).sort((a, b) => b.date.localeCompare(a.date)).map(e => summary(db, e)), template: TEMPLATE, phases: PHASES, roles: ROLES, formats: FORMATS, statuses: STATUSES, contrib_points: PTS, can_write: canWrite });
    }
    if (ep === 'app-events' && method === 'POST') {
      if (W()) return W();
      const [info, e1] = cleanInfo(body, false); if (e1) return err(e1);
      const eid = id();
      db.events[eid] = { event_id: eid, status: 'Rencana', ...info, created_by: actor, created_at: now(), updated_at: now(),
        form_token: null, form_open: 0, form_questions: [],
        checklist: (body.checklist || Object.entries(TEMPLATE).flatMap(([phase, ls]) => ls.map(label => ({ phase, label })))).filter(x => String(x.label || '').trim()).map((x, i) => ({ item_id: id(), event_id: eid, phase: PHASES.includes(x.phase) ? x.phase : 'Pra-event', label: String(x.label).trim().slice(0, 300), sort: i, done: 0, done_by: null, done_at: null })),
        registrants: [] };
      save(db); return ok({ event_id: eid });
    }
    if (ep === 'event-options') {
      const rep = (await reportEvents()).map(e => ({ key: `rep:${e.date}`, name: e.name, date: e.date, kind: 'Laporan bulanan' }));
      const app = Object.values(db.events).map(e => ({ key: `app:${e.event_id}`, name: e.name, date: e.date, kind: 'Event aplikasi' }));
      return ok({ events: [...app, ...rep].sort((a, b) => b.date.localeCompare(a.date)), roles: ROLES, contrib_points: PTS, can_write: canWrite });
    }
    if (ep === 'contributors') {
      if (W()) return W();
      if (body.remove) { db.contributors = db.contributors.filter(c => c.contrib_id !== body.remove); save(db); return ok({ saved: true }); }
      const key = String(body.event_key || ''); let ref = null;
      if (key.startsWith('app:') && db.events[key.slice(4)]) ref = [db.events[key.slice(4)].name, db.events[key.slice(4)].date];
      if (key.startsWith('rep:')) { const r = (await reportEvents()).find(e => e.date === key.slice(4)); if (r) ref = [r.name, r.date]; }
      if (!ref) return err('Event tidak ditemukan.');
      const people = body.people || []; if (!people.length) return err('Pilih minimal satu orang.');
      let added = 0;
      for (const p of people) {
        if (!memberById(p.member_id)) return err('Member tidak ditemukan.');
        const role = String(p.role || '').trim().slice(0, 60); if (!role) return err('Pilih peran untuk setiap orang.');
        if (db.contributors.some(c => c.event_key === key && c.member_id === p.member_id && c.role === role)) continue;
        db.contributors.push({ contrib_id: id(), event_key: key, event_name: ref[0], event_date: ref[1], member_id: p.member_id, role, points: PTS, note: '', created_by: actor, created_at: now() }); added++;
      }
      save(db); return ok({ added, points_each: PTS });
    }
    let m;
    if ((m = ep.match(/^registrations\/([\w]+)$/))) {
      const e = Object.values(db.events).find(x => x.registrants.some(r => r.reg_id === m[1])); if (!e) return err('Pendaftar tidak ditemukan.');
      const r = e.registrants.find(x => x.reg_id === m[1]);
      if (body.delete) { if (W()) return W(); e.registrants = e.registrants.filter(x => x !== r); save(db); return ok({ saved: true }); }
      if ('attended' in body) { if (!canWrite) return err('Hanya admin yang bisa mengubah kehadiran.'); r.attended = body.attended === null ? null : !!body.attended; }
      if ('decision' in body) { if (!DECISIONS[body.decision]) return err('Keputusan tidak dikenal.'); Object.assign(r, { decision: body.decision, decided_by: body.decision === 'pending' ? null : actor, decided_at: body.decision === 'pending' ? null : now(), decision_note: String(body.note || '').slice(0, 500) }); }
      save(db); return ok({ saved: true });
    }
    if ((m = ep.match(/^public\/form\/([\w]+)$/))) {
      const e = Object.values(db.events).find(x => x.form_token === m[1]); if (!e) return err('Form tidak ditemukan.', 404);
      const pf = { name: e.name, date: e.date, time: e.time, format: e.format, location: e.location, segment: e.segment, description: e.description,
        open: !!e.form_open && !['Selesai', 'Dibatalkan'].includes(e.status), fields: STD.map(([key, label, required]) => ({ key, label, required, ...(key === 'heard_from' ? { options: HEARD } : {}) })), questions: e.form_questions || [] };
      if (method === 'GET') return ok(pf);
      if (!pf.open) return err('Pendaftaran untuk event ini sudah ditutup.');
      if (String(body.website || '').trim()) return ok({ saved: true });
      const rec = Object.fromEntries(STD.map(([k]) => [k, String(body[k] || '').trim().slice(0, 200)]));
      for (const [k, label, req] of STD) if (req && !rec[k]) return err(`${label} wajib diisi.`);
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(rec.email)) return err('Format email tidak valid.');
      if (!normPhone(rec.phone)) return err('Nomor WhatsApp tidak valid.');
      const answers = {}, given = body.answers || {};
      for (const q of pf.questions) {
        let v = given[q.id];
        v = q.type === 'multi' ? (Array.isArray(v) ? v.filter(x => q.options.includes(x)) : []).join(', ') : q.type === 'choice' ? (q.options.includes(v) ? v : '') : String(v || '').trim().slice(0, 1000);
        if (q.required && !v) return err(`Pertanyaan "${q.label}" wajib diisi.`);
        if (v) answers[q.label] = v;
      }
      addReg(db, e, { ...rec, answers, submitted_at: now() }, 'Form pendaftaran Communiverse');
      save(db); return ok({ saved: true });
    }
    if (!(m = ep.match(/^app-events\/([\w]+)(?:\/(checklist|registrants|form))?$/))) return null;
    const e = db.events[m[1]]; if (!e) return err('Event tidak ditemukan.', 404);
    if (!m[2] && method === 'GET') {
      if (ctx.bundle && e.registrants.some(r => r.match_method === 'belum dicocokkan')) {
        e.registrants.filter(r => r.match_method === 'belum dicocokkan').forEach(r => Object.assign(r, link(r.email, r.phone, r.name))); save(db);
      }
      const regs = e.registrants.map(r => ({ ...r, bg: background(db, e, r) }));
      const contributors = db.contributors.filter(c => c.event_key === `app:${e.event_id}`).map(c => { const x = liveMember(db, c.member_id); return { ...c, member: x && { id: x.id, name: x.name, segment: x.segment, company: x.company, role: x.role, tier: x.tier, score: x.score } }; });
      return ok({ event: summary(db, e), checklist: [...e.checklist].sort((a, b) => a.sort - b.sort), registrants: regs, contributors, analysis: analyze(regs, e.form_questions || []), can_write: canWrite, roles: ROLES, phases: PHASES, formats: FORMATS, statuses: STATUSES, contrib_points: PTS, decisions: DECISIONS,
        form: { token: e.form_token, open: !!e.form_open, questions: e.form_questions || [] } });
    }
    if (W()) return W();
    if (!m[2]) {
      if (body.delete) { delete db.events[e.event_id]; db.contributors = db.contributors.filter(c => c.event_key !== `app:${e.event_id}`); save(db); return ok({ saved: true }); }
      const [info, e1] = cleanInfo(body, true); if (e1) return err(e1);
      Object.assign(e, info, { updated_at: now() });
      db.contributors.filter(c => c.event_key === `app:${e.event_id}`).forEach(c => { c.event_name = e.name; c.event_date = e.date; });
      save(db); return ok({ saved: true });
    }
    if (m[2] === 'form') {
      if (body.op === 'create' || (body.op === 'open' && !e.form_token)) { e.form_token ||= id().slice(0, 10); e.form_open = 1; }
      if (body.op === 'open' || body.op === 'close') e.form_open = body.op === 'open' ? 1 : 0;
      if (body.questions) {
        const qs = [];
        for (const q of body.questions.slice(0, 15)) {
          const label = String(q.label || '').trim().slice(0, 200), type = ['text', 'long', 'choice', 'multi'].includes(q.type) ? q.type : 'text';
          const options = (q.options || []).map(o => String(o).trim()).filter(Boolean).slice(0, 15);
          if (!label) continue;
          if (['choice', 'multi'].includes(type) && options.length < 2) return err(`Pertanyaan "${label}": isi minimal 2 pilihan jawaban.`);
          qs.push({ id: q.id || id().slice(0, 6), label, type, options: ['choice', 'multi'].includes(type) ? options : [], required: !!q.required });
        }
        e.form_questions = qs;
      }
      save(db); return ok({ saved: true });
    }
    if (m[2] === 'checklist') {
      if (body.op === 'add') { const l = String(body.label || '').trim(); if (!l) return err('Isi nama item checklist.'); e.checklist.push({ item_id: id(), event_id: e.event_id, phase: PHASES.includes(body.phase) ? body.phase : 'Pra-event', label: l.slice(0, 300), sort: e.checklist.length + 1, done: 0 }); }
      else if (body.op === 'toggle') { const it = e.checklist.find(x => x.item_id === body.item_id); if (!it) return err('Item tidak ditemukan.'); Object.assign(it, body.done ? { done: 1, done_by: actor, done_at: now() } : { done: 0, done_by: null, done_at: null }); }
      else if (body.op === 'pic') { const it = e.checklist.find(x => x.item_id === body.item_id); if (!it) return err('Item tidak ditemukan.'); it.pic = String(body.pic || '').trim().slice(0, 80); }
      else if (body.op === 'delete') e.checklist = e.checklist.filter(x => x.item_id !== body.item_id);
      else return err('Operasi checklist tidak dikenal.');
      save(db); return ok({ saved: true });
    }
    if (body) {   // manual registrant (JSON)
      if (!String(body.name || '').trim()) return err('Nama pendaftar wajib diisi.');
      const rec = { ...body };
      if (body.member_id && detail(body.member_id)) { const d = detail(body.member_id); rec.email ||= d.email; rec.phone ||= d.phone; }
      if (!addReg(db, e, rec, `Input manual oleh ${actor}`)) return err('Orang ini sudah terdaftar di event ini.');
      save(db); return ok({ saved: true });
    }
    const rows = parseCsv(rawBody || '');
    if (rows.length < 2) return err('File CSV kosong atau hanya berisi judul kolom.');
    const header = rows[0], cm = mapColumns(header);
    if (!('name' in cm) && !('email' in cm)) return err('Kolom nama atau email tidak ditemukan. Pastikan baris pertama berisi judul kolom form.');
    let added = 0, dup = 0, skipped = 0;
    const used = new Set(Object.values(cm));
    for (const r0 of rows.slice(1)) {
      const r = [...r0, ...Array(Math.max(0, header.length - r0.length)).fill('')];
      const rec = Object.fromEntries(Object.entries(cm).map(([f, i]) => [f, r[i].trim()]));
      if (!rec.name && !rec.email) { skipped++; continue; }
      rec.answers = Object.fromEntries(header.map((h, i) => [h.trim(), (r[i] || '').trim()]).filter(([h, v], i) => !used.has(i) && h && v));
      addReg(db, e, rec, 'Import CSV di demo') ? added++ : dup++;
    }
    save(db); return ok({ added, duplicates: dup, skipped });
  }

  // patch existing (frozen) API responses so recorded contributors / attendance show up in scores and profiles
  function patch(ep, data) {
    const db = load();
    if (ep === 'conversations') return data.recent_by_member ? topics(data) : data;
    if (ctx.period && ctx.bundle && ctx.period !== ctx.bundle.default_period) return data;  // earlier months stay as recorded
    if (!db.contributors.length && !Object.values(db.events).some(e => e.registrants.some(r => r.attended))) return data;
    if (ep === 'members' && data.members) return { ...data, members: data.members.map(m => liveMember(db, m.id) || m) };
    if (ep.startsWith('member/') && data.member) {
      const mid = ep.slice(7), x = extra(db, mid), L = liveMember(db, mid);
      return { ...data, member: { ...data.member, contributor: L?.contributor || data.member.contributor },
        contributions: x.c.map(c => ({ date: c.event_date, name: c.event_name, role: c.role, points: c.points, event_key: c.event_key, id: c.contrib_id, event_link: c.event_key.startsWith('app:') ? `ev/${c.event_key.slice(4)}` : 'events' })),
        points_live: { total: L?.score ?? data.points.total, tier: L?.tier, contrib: x.c.length, contrib_points: PTS * x.c.length } };
    }
    if (ep === 'events' && data.events) return { ...data, events: data.events.map(e => ({ ...e, event_key: `rep:${e.date}`, app_contributors: db.contributors.filter(c => c.event_key === `rep:${e.date}`).map(c => ({ contrib_id: c.contrib_id, id: c.member_id, role: c.role, points: c.points, created_by: c.created_by })) })) };
    return data;
  }


  // ---- pages added 29-30 Nov 2026 (Action Center CRM, Topics, Living Documents, Ask AI) built from the Admin bundle ----
  const FKEY = 'cv-demo-followups-v1';
  const loadF = () => { try { return JSON.parse(localStorage.getItem(FKEY)) || {}; } catch (e) { return {}; } };
  const NEXT = { Passive: ['Observer', 30], Observer: ['Engaged', 80], Engaged: ['Contributor', 150], Contributor: ['Champion', 250] };
  function crm(canWrite) {
    const db = load(), ms = memberList();
    const contacts = Object.fromEntries(ms.map(m => { const d = detail(m.id) || {}; return [m.id, { email: d.email || '', phone: normPhone(d.phone) || '' }]; }));
    const live = m => liveMember(db, m.id) || m;
    const levelup = ms.filter(m => !m.churn).map(live).filter(m => NEXT[m.tier] && m.score > 0 && NEXT[m.tier][1] - m.score > 0 && NEXT[m.tier][1] - m.score <= 20)
      .map(m => ({ id: m.id, tier: m.tier, next: NEXT[m.tier][0], score: m.score, gap: NEXT[m.tier][1] - m.score })).sort((a, b) => a.gap - b.gap);
    const leads = {};
    Object.values(db.events).forEach(e => e.registrants.filter(r => !r.member_id).forEach(r => {
      const k = 'lead:' + (r.email || r.phone || r.name.toLowerCase());
      const x = leads[k] ||= { key: k, name: r.name, email: r.email, phone: r.phone, company: r.company, activities: [], source: ['Activity di aplikasi (demo)'] };
      x.activities.push({ name: e.name, date: e.date, status: DECISIONS[r.decision] });
    }));
    const L = Object.values(leads).map(x => ({ ...x, count: x.activities.length, last: x.activities.map(a => a.date).sort().pop() || '' }));
    const today = now().slice(0, 10), activity = [];
    Object.values(db.events).forEach(e => {
      const p = e.registrants.filter(r => r.decision === 'pending');
      if (p.length) activity.push({ key: `act:${e.event_id}:pending`, kind: 'Review registrants', event_id: e.event_id, activity: e.name, date: e.date, count: p.length, text: `${p.length} pendaftar menunggu approve/decline.` });
      if (e.date && e.date < today) e.registrants.filter(r => r.decision === 'approved' && r.attended === false).forEach(r => activity.push({ key: `act:${r.reg_id}:absent`, kind: 'Approved, absent', event_id: e.event_id, activity: e.name, date: e.date, member_id: r.member_id, name: r.name, email: r.email, phone: r.phone, text: 'Sudah disetujui tapi tidak hadir — tanyakan alasannya & undang ke activity berikutnya.' }));
    });
    const acts = (B('actions')?.actions || []).filter(a => a.action_type === 'Verifikasi data');
    return { statuses: ['To do', 'Contacted', 'Replied', 'Converted', 'Not interested'], can_followup: canWrite, followups: loadF(),
      inactive: ms.filter(m => m.suggest).map(m => ({ id: m.id, suggest: m.suggest })), levelup, winback: ms.filter(m => m.churn).map(m => ({ id: m.id, churn: m.churn, exit_note: m.exit_note })),
      leads: L, activity, checks: acts.map(a => ({ action_id: a.action_id, title: a.title, reason: a.reason, member_id: a.member_id, priority: a.priority })), contacts,
      app_events: Object.values(db.events).map(e => ({ event_id: e.event_id, name: e.name, date: e.date, registrants: e.registrants })) };
  }
  function topics(c) {   // old bundle shape -> aggregated shape (no message examples, no per-person data)
    const strip = d => Object.fromEntries(Object.entries(d).map(([g, l]) => [g, l.map(x => ({ word: x.word, count: x.count }))]));
    const rising = Object.fromEntries(c.groups.map(g => { const rec = c.topics_recent[g] || [], all = c.topics_all[g] || []; const tr = rec.reduce((a, x) => a + x.count, 0) || 1, ta = all.reduce((a, x) => a + x.count, 0) || 1;
      return [g, rec.filter(x => x.count >= 3 && x.count / tr >= 1.5 * ((all.find(y => y.word === x.word)?.count || 0) / ta)).map(x => x.word)]; }));
    return { cutoff: c.cutoff, recent_from: c.recent_from, groups: c.groups, months: c.months, volume: c.volume, team_volume: c.team_volume, joins: c.joins, lefts: c.lefts,
      recent_active: Object.keys(c.recent_by_member || {}).length, topics_recent: strip(c.topics_recent), topics_all: strip(c.topics_all), rising, assistant: false };
  }
  function extraApi(ep, method, body, canWrite) {
    if (ep === 'crm') return ctx.bundle ? ok(crm(canWrite)) : err('Masuk Admin untuk membuka Action Center.', 403);
    if (ep.startsWith('followups/')) {
      if (!canWrite) return err('Peran kamu tidak bisa mengubah follow-up.', 403);
      const f = loadF(); f[decodeURIComponent(ep.slice(10))] = { ...body, updated_by: 'admin', updated_at: now() }; localStorage.setItem(FKEY, JSON.stringify(f)); return ok({ saved: true });
    }
    if (ep === 'integrations') return ok({ claude: { connected: false, source: null }, gmail: { connected: false, user: 'communiverse.id@gmail.com', sender_name: 'Communiverse', sent_today: 0, daily_limit: 400 }, can_manage: false });
    if (ep.startsWith('integrations/') || ep.startsWith('mail/')) return err('Integrasi akun hanya tersedia di aplikasi dengan server.', 403);
    if (ep === 'livedocs') return ok({ last: null, can_sync: false, sources: { members: 'https://docs.google.com/spreadsheets/', activities: 'https://docs.google.com/spreadsheets/' } });
    if (ep.startsWith('livedocs/')) return err('Sync living documents hanya tersedia di aplikasi dengan server.', 403);
    if (ep === 'assistant') return method === 'GET' ? ok({ enabled: false, prepared: ctx.bundle?.data['assistant|prepared'] || null }) : err('Ask AI hanya tersedia di aplikasi dengan server (butuh kredensial Anthropic).', 503);
    return null;
  }
  window.DemoEvents = {
    isEventApi: ep => ['app-events', 'event-options', 'contributors', 'crm', 'livedocs', 'assistant', 'integrations'].includes(ep) || /^(app-events|registrations|public|followups|livedocs|integrations|mail)\//.test(ep),
    async call(ep, method, opts, { bundle, period, canWrite, actor }) {
      ctx = { bundle, period }; if (!bundle) index = null;
      const ct = (opts?.headers?.['Content-Type'] || opts?.headers?.['content-type'] || '').toLowerCase();
      const body = method === 'POST' && ct.includes('json') ? JSON.parse(opts.body || '{}') : (method === 'POST' && !ct.includes('csv') ? {} : null);
      const x = extraApi(ep, method, method === 'POST' && ct.includes('json') ? JSON.parse(opts.body || '{}') : {}, canWrite);
      if (x) return x;
      const r = await handle(ep, method, method === 'POST' && ct.includes('csv') ? null : (body || (method === 'POST' ? {} : null)), ct.includes('csv') ? opts.body : null, canWrite, actor);
      return r;
    },
    patch(ep, data, { bundle, period }) { ctx = { bundle, period }; return patch(ep, data); },
  };
})();
