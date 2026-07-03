// view.js — The Litigation Brief domain view on the Live Artifact Kit.
// Ported from scripts/assets/brief-template.html (the two-column docket /
// schedule / correspondence / tasks middle). The shell owns the masthead,
// Leader, banner, fetch, and registration; this view owns only the domain
// section, its data shaping, its actions, and its modals.
(function (factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') window.ArtifactView = api;
})(function () {
  'use strict';

  /* ── litigation tokens (resolved at install by apply-ids) ───────── */
  const DL  = { desc:'__F_DL_DESC__', due:'__F_DL_DUE__', type:'__F_DL_TYPE__', priority:'__F_DL_PRIORITY__', status:'__F_DL_STATUS__', matter:'__F_DL_MATTER__' };
  const TSK = { desc:'__F_TSK_DESC__', due:'__F_TSK_DUE__', priority:'__F_TSK_PRIORITY__', status:'__F_TSK_STATUS__', matter:'__F_TSK_MATTER__', assigned:'__F_TSK_ASSIGNED__' };
  const DL_TBL = '__AT_DL_TBL__', TSK_TBL = '__AT_TSK_TBL__';
  // The Gmail server UUID is resolved at install by apply-ids (or left as the
  // absent sentinel when Gmail is not connected). The view keeps its own copy
  // because the shell does not pass server UUIDs into the modal ctx; modals get
  // only { ...ctx, shaped }. Gating the "Mark Handled" button on ctx.GMAIL would
  // therefore always be false. This module-level const restores the original
  // brief-template.html behaviour (button shows only when Gmail is wired).
  const GMAIL_UUID = '__GMAIL_SERVER_UUID__';
  const GMAIL_ON = GMAIL_UUID && GMAIL_UUID !== '__GMAIL_UUID_ABSENT__';

  /* ═════════ DOMAIN LOGIC (pure, tested in view.test.js) ═════════ */

  function categoriseDeadlines(records, { today, tomorrow, tz, K }) {
    const overdue = [], hearingsToday = [], dueToday = [], dueTomorrow = [];
    for (const r of records) {
      const c = r.cellValuesByFieldId;
      if (c[DL.status] && c[DL.status].name !== 'Pending') continue;
      const due = c[DL.due]; if (!due) continue;
      const d = K.nairobiDate(due, tz);
      const isH = c[DL.type] && c[DL.type].name === 'Hearing';
      if (d < today) overdue.push(r);
      else if (d === today) (isH ? hearingsToday : dueToday).push(r);
      else if (d === tomorrow) dueTomorrow.push(r);
    }
    return { overdue, hearingsToday, dueToday, dueTomorrow };
  }

  function filterOpenTasks(records, { today }) {
    return records.filter(r => {
      const c = r.cellValuesByFieldId;
      const s = c[TSK.status];
      if (!s || (s.name !== 'To Do' && s.name !== 'In Progress')) return false;
      const d = c[TSK.due];
      return d && d <= today;
    });
  }

  function isAutoSender(sender) {
    return /no-?reply|noreply|notifications?@|mailer-?daemon|support@|info@|hello@|newsletter|bounce|donotreply|alert@/i.test(sender || '');
  }

  function shape(raw, ctx) {
    const { today, tomorrow, tz, K } = ctx;

    const dlData = raw.deadlines;
    const tskData = raw.tasks;
    // The kit passes query args verbatim (no today-substitution), so the
    // calendar query fetches a window and we narrow to today here, where
    // ctx.today is available.
    const calEvts = (raw.calendar || [])
      .filter(ev => {
        const t = ev.start && (ev.start.dateTime || ev.start.date);
        return t && K.nairobiDate(t, tz) === today;
      })
      .sort((a, b) => (a.start && (a.start.dateTime || a.start.date) || '').localeCompare(b.start && (b.start.dateTime || b.start.date) || ''));
    const allThreads = raw.mail || [];

    const mailThreads = allThreads.filter(t => {
      const lastMsg = t.messages && t.messages[t.messages.length - 1];
      return lastMsg && !isAutoSender(lastMsg.sender);
    }).slice(0, 6);

    const records = (dlData && dlData.records) || [];
    const pending = records.filter(r => r.cellValuesByFieldId[DL.status] && r.cellValuesByFieldId[DL.status].name === 'Pending');
    const cat = categoriseDeadlines(records, { today, tomorrow, tz, K });
    const { overdue, hearingsToday, dueToday, dueTomorrow } = cat;
    overdue.sort((a, b) => (a.cellValuesByFieldId[DL.due] || '').localeCompare(b.cellValuesByFieldId[DL.due] || ''));
    hearingsToday.sort((a, b) => (a.cellValuesByFieldId[DL.due] || '').localeCompare(b.cellValuesByFieldId[DL.due] || ''));

    const tasks = filterOpenTasks((tskData && tskData.records) || [], { today })
      .sort((a, b) => (a.cellValuesByFieldId[TSK.due] || '').localeCompare(b.cellValuesByFieldId[TSK.due] || ''));

    return {
      calEvts, mailThreads, allThreads,
      overdue, hearingsToday, dueToday, dueTomorrow,
      pending, tasks,
      hasAirtable: !!dlData,
    };
  }

  /* ═════════ PRESENTATION HELPERS ═════════ */

  function isVideo(loc) { return /zoom|meet\.google|cal\.com\/video|teams\.microsoft|whereby/i.test(loc || ''); }

  function fmtDeadlineTime(iso, tz) {
    if (!iso) return '';
    const d = new Date(iso);
    if (d.getUTCHours() === 0 && d.getUTCMinutes() === 0) return '';
    return new Intl.DateTimeFormat('en-KE', { timeZone: tz, hour: 'numeric', minute: '2-digit', hour12: true }).format(d);
  }
  function fmtCalTime(start, tz) {
    if (!start || (!start.dateTime && !start.date)) return 'All day';
    if (start.date && !start.dateTime) return 'All day';
    return new Intl.DateTimeFormat('en-KE', { timeZone: tz, hour: 'numeric', minute: '2-digit', hour12: true }).format(new Date(start.dateTime));
  }
  function durationMin(ev) {
    if (!ev || !ev.start || !ev.start.dateTime || !ev.end || !ev.end.dateTime) return null;
    return Math.round((new Date(ev.end.dateTime) - new Date(ev.start.dateTime)) / 60000);
  }
  function fmtDur(mins) { if (mins == null) return 'All day'; if (mins < 60) return mins + ' min'; const h = Math.floor(mins / 60), m = mins % 60; return m ? `${h}h ${m}m` : `${h}h`; }
  function totalFocusMinsRemaining(events) {
    const now = new Date();
    const endOfDay = new Date(now); endOfDay.setHours(18, 0, 0, 0);
    if (now >= endOfDay) return 0;
    let busy = 0;
    for (const ev of events) {
      if (!ev || !ev.start || !ev.start.dateTime || !ev.end || !ev.end.dateTime) continue;
      const s = new Date(Math.max(new Date(ev.start.dateTime), now));
      const e = new Date(Math.min(new Date(ev.end.dateTime), endOfDay));
      if (e > s) busy += (e - s) / 60000;
    }
    return Math.max(0, Math.round((endOfDay - now) / 60000 - busy));
  }
  function fmtFocus(mins) { if (!mins) return '0m'; const h = Math.floor(mins / 60), m = mins % 60; return h ? (m ? `${h}h ${m}m` : `${h}h`) : `${m}m`; }
  function fmtLongDate(ymd, tz) {
    if (!ymd) return '';
    return new Intl.DateTimeFormat('en-KE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: tz }).format(new Date(ymd + 'T12:00:00Z'));
  }
  function fmtFullDate(isoStr, tz) {
    if (!isoStr) return '';
    return new Intl.DateTimeFormat('en-KE', { timeZone: tz, weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true }).format(new Date(isoStr));
  }
  function senderDisplay(raw) {
    if (!raw) return { name: 'Unknown', initial: '?', email: '' };
    const m = raw.match(/^"?([^"<]+)"?\s*<([^>]+)>/);
    if (m) {
      const full = m[1].trim();
      const email = m[2].trim();
      const parts = full.split(/\s+/);
      const initials = parts.length >= 2 ? (parts[0][0] + parts[parts.length - 1][0]) : full.slice(0, 2);
      return { name: full, initial: initials, email };
    }
    const atIdx = raw.indexOf('@');
    if (atIdx > 0) { const n = raw.substring(0, atIdx); return { name: n, initial: n.slice(0, 2), email: raw }; }
    return { name: raw, initial: (raw[0] || '?'), email: '' };
  }
  function avatarColor(name) {
    const palette = ['#7a8c6d', '#8a6d4e', '#6b7a9e', '#8a5d5d', '#6e5d8a', '#5d8a8a', '#a88a5a', '#8a7055'];
    let h = 0; for (const c of name) h = (h * 31 + c.charCodeAt(0)) | 0;
    return palette[Math.abs(h) % palette.length];
  }
  function needsReply(msg) {
    const subj = (msg && msg.subject || '').toLowerCase();
    const snip = (msg && msg.snippet || '').toLowerCase();
    if (/\?$|\?\s/.test(subj) || /\?/.test(snip.slice(0, 180))) return true;
    if (/please (confirm|advise|review|respond|reply)|awaiting your|let me know|could you|can you|would you|by (end of|cob|eod)/i.test(snip)) return true;
    return false;
  }

  /* ═════════ DOMAIN STYLES ═════════ */
  // The shell ships only shared chrome CSS (masthead, banner, leader, sec,
  // modal, btn). The litigation middle's CSS — hero stats, schedule rows,
  // correspondence rows, docket card, deadline rows, the clickable hover —
  // is domain-specific and lives with the view. Ported verbatim from
  // brief-template.html so the re-based Brief matches the prior one.
  const DOMAIN_STYLES = `
  /* ═════════ GREETING + STATS ═════════ */
  .hero { display: grid; grid-template-columns: minmax(0,1fr) auto; gap: 28px; align-items: center; padding: 16px 0 18px; border-bottom: 1px solid var(--rule); }
  .hero-greet { font-style: italic; font-size: 15px; color: var(--ink-soft); line-height: 1.5; }
  .hero-greet b { font-style: normal; font-weight: 600; color: var(--ink); }
  .hero-stats { display: flex; gap: 8px; flex-wrap: wrap; justify-content: flex-end; }
  .hstat { text-align: left; min-width: 70px; padding: 8px 12px; border-radius: 5px; cursor: pointer; transition: background 200ms var(--ease), transform 200ms var(--ease); position: relative; }
  .hstat:hover { background: var(--accent-soft); transform: translateY(-1px); }
  .hstat:hover .hstat-num { color: var(--accent); }
  .hstat:hover .hstat-num.alert { color: var(--alert); }
  .hstat:hover .hstat-num.ok { color: var(--ok); }
  .hstat:active { transform: translateY(0); }
  .hstat-num { display: block; font-size: 26px; font-weight: 300; line-height: 1; color: var(--ink); letter-spacing: -0.3px; transition: color 180ms ease; }
  .hstat-num.alert { color: var(--alert); }
  .hstat-num.ok    { color: var(--ok); }
  .hstat-label { display: block; font-family: var(--sans); font-size: 8.5px; font-weight: 700; letter-spacing: 1.6px; text-transform: uppercase; color: var(--muted); margin-top: 6px; }

  /* ═════════ CLICKABLE ROW BASE ═════════ */
  .clickable { cursor: pointer; position: relative; transition: background 180ms var(--ease), transform 180ms var(--ease), padding 180ms var(--ease); margin-left: -12px; margin-right: -12px; padding-left: 12px; padding-right: 12px; border-radius: 4px; }
  .clickable::after { content: '→'; position: absolute; right: 10px; top: 50%; transform: translateY(-50%) translateX(-4px); font-family: var(--sans); font-size: 14px; color: var(--accent); opacity: 0; transition: opacity 220ms var(--ease), transform 220ms var(--ease); pointer-events: none; }
  .clickable:hover { background: var(--accent-soft); }
  .clickable:hover::after { opacity: 1; transform: translateY(-50%) translateX(0); }
  .clickable:active { transform: scale(0.998); }

  /* ═════════ SCHEDULE ═════════ */
  .cal-row { display: grid; grid-template-columns: 70px auto 1fr; gap: 14px; padding: 14px 12px; border-bottom: 1px solid var(--rule-soft); align-items: flex-start; }
  .cal-row:last-child { border-bottom: none; }
  .cal-when { text-align: left; }
  .cal-when .t { font-size: 15px; font-weight: 400; color: var(--ink); line-height: 1; font-feature-settings: "lnum"; transition: color 180ms ease; }
  .cal-when .d { display: block; margin-top: 5px; font-family: var(--sans); font-size: 9px; font-weight: 500; color: var(--muted); letter-spacing: 0.6px; }
  .cal-marker { width: 9px; height: 9px; border-radius: 50%; background: transparent; border: 1.5px solid var(--muted-2); margin-top: 7px; transition: transform 220ms var(--ease), box-shadow 220ms var(--ease); }
  .cal-row:hover .cal-marker { transform: scale(1.35); box-shadow: 0 0 0 4px rgba(184,130,90,0.12); }
  .cal-marker.solid { background: var(--ink); border-color: var(--ink); }
  .cal-marker.present { background: var(--alert); border-color: var(--alert); }
  .cal-marker.video { background: var(--plum); border-color: var(--plum); }
  .cal-info { min-width: 0; }
  .cal-title { font-size: 17px; font-weight: 500; color: var(--ink); line-height: 1.25; letter-spacing: -0.2px; display: flex; align-items: center; gap: 8px; flex-wrap: wrap; transition: color 180ms ease; }
  .cal-row:hover .cal-title { color: var(--accent); }
  .cal-desc { font-style: italic; color: var(--ink-soft); font-size: 13px; line-height: 1.45; margin-top: 4px; }
  .cal-meta { font-family: var(--sans); font-size: 9px; font-weight: 600; letter-spacing: 1.4px; text-transform: uppercase; color: var(--muted); margin-top: 6px; }
  .cal-meta .sep { margin: 0 6px; color: var(--muted-2); }

  .badge { display: inline-block; font-family: var(--sans); font-size: 8px; font-weight: 800; letter-spacing: 1.2px; text-transform: uppercase; padding: 3px 7px; border-radius: 11px; border: 1px solid; line-height: 1; vertical-align: 2px; }
  .badge-present { color: var(--alert); border-color: #e9c0c0; background: #fbefef; }
  .badge-reply   { color: var(--accent); border-color: #e6cdb4; background: #faf1e4; }
  .badge-video   { color: var(--plum); border-color: #d7c6ea; background: #f3ecfa; }

  /* ═════════ CORRESPONDENCE ═════════ */
  .mail-row { display: grid; grid-template-columns: 36px 1fr auto; gap: 14px; padding: 14px 12px; border-bottom: 1px solid var(--rule-soft); align-items: flex-start; }
  .mail-row:last-child { border-bottom: none; }
  .mail-avatar { width: 36px; height: 36px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-family: var(--sans); font-size: 12px; font-weight: 700; color: #fff; text-transform: uppercase; letter-spacing: 0.3px; transition: transform 240ms var(--ease), box-shadow 240ms var(--ease); }
  .mail-row:hover .mail-avatar { transform: scale(1.08) rotate(-3deg); box-shadow: 0 4px 14px rgba(28,21,16,0.18); }
  .mail-body { min-width: 0; }
  .mail-head { display: flex; align-items: center; gap: 8px; margin-bottom: 3px; flex-wrap: wrap; }
  .mail-sender { font-family: var(--sans); font-size: 12.5px; font-weight: 700; color: var(--ink); }
  .mail-subject { font-size: 14.5px; font-weight: 500; color: var(--ink); line-height: 1.3; margin-bottom: 3px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; transition: color 180ms ease; }
  .mail-row:hover .mail-subject { color: var(--accent); }
  .mail-snippet { font-style: italic; font-size: 12.5px; color: var(--ink-soft); line-height: 1.4; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .mail-time { font-family: var(--sans); font-size: 10px; color: var(--muted); letter-spacing: 0.3px; white-space: nowrap; padding-top: 3px; }

  /* ═════════ DOCKET (deadlines) ═════════ */
  .docket-card { background: var(--paper-2); border: 1px solid var(--rule); padding: 16px 18px; border-radius: 3px; transition: border-color 200ms ease, box-shadow 200ms ease; }
  .docket-card:hover { border-color: var(--muted-2); }
  .docket-group { margin-bottom: 14px; }
  .docket-group:last-child { margin-bottom: 0; }
  .docket-group-label { font-family: var(--sans); font-size: 9px; font-weight: 800; letter-spacing: 1.8px; text-transform: uppercase; margin-bottom: 6px; }
  .docket-group-label.alert { color: var(--alert); }
  .docket-group-label.hearing { color: var(--info); }
  .docket-group-label.today { color: var(--ink-soft); }
  .docket-group-label.tomorrow { color: var(--muted); }
  .dl-row { display: grid; grid-template-columns: auto 1fr; gap: 14px; padding: 11px 12px; border-bottom: 1px solid var(--rule-soft); align-items: baseline; }
  .dl-row:last-child { border-bottom: none; }
  .dl-when { font-family: var(--sans); font-size: 10px; font-weight: 700; letter-spacing: 1.4px; text-transform: uppercase; color: var(--muted); min-width: 62px; transition: color 180ms ease; }
  .dl-when.alert { color: var(--alert); }
  .dl-title { font-size: 14px; color: var(--ink); line-height: 1.35; display: flex; flex-wrap: wrap; align-items: baseline; gap: 6px; transition: color 180ms ease; }
  .dl-row:hover .dl-title { color: var(--accent); }
  .dl-matter { font-style: italic; color: var(--muted); font-size: 12px; margin-left: 2px; }
  .chip { display: inline-block; font-family: var(--sans); font-size: 8px; font-weight: 800; letter-spacing: 1px; text-transform: uppercase; padding: 2px 6px; border-radius: 3px; line-height: 1.3; vertical-align: 1px; }
  .chip-high    { background: #fde8e8; color: #b83030; }
  .chip-medium  { background: #fef3d0; color: #9a6a00; }
  .chip-low     { background: #e8f5ee; color: var(--ok); }
  .chip-type    { background: #e8eeff; color: var(--info); }
  .chip-overdue { background: #b83030; color: #fff; }
  .chip-hearing { background: var(--info); color: #fff; }
  `;

  /* ═════════ RENDER MIDDLE ═════════ */

  function renderMiddle(s, ctx) {
    const { today, tz, K } = ctx;
    const esc = K.esc;

    const priorityChip = p => { if (!p) return ''; const n = p.name || p, cls = n === 'High' ? 'chip-high' : n === 'Medium' ? 'chip-medium' : 'chip-low'; return `<span class="chip ${cls}">${esc(n)}</span>`; };
    const typeChip = t => t ? `<span class="chip chip-type">${esc(t.name || t)}</span>` : '';
    const matterName = m => m && m.length ? esc(m[0].name) : '';

    function calRow(ev, id) {
      const time = fmtCalTime(ev.start, tz);
      const dur = durationMin(ev);
      const title = ev.summary || 'Untitled event';
      const loc = ev.location || '';
      const vid = isVideo(loc);
      const guests = (ev.attendees || []).filter(a => !a.self).length;
      const userPresents = (ev.attendees || []).some(a => a.self && a.organizer) || /present|demo|review|pitch/i.test(title);
      const isPast = ev.start && ev.start.dateTime && new Date(ev.start.dateTime) < new Date();
      let marker = 'cal-marker';
      if (userPresents) marker += ' present';
      else if (vid) marker += ' video';
      else if (isPast) marker += ' solid';
      const desc = ev.description ? ev.description.replace(/<[^>]+>/g, '').split('\n')[0].slice(0, 90) : '';
      const metaParts = [];
      if (vid) metaParts.push('Video call');
      else if (loc) metaParts.push(esc(loc.slice(0, 36)));
      if (guests > 0) metaParts.push(`${guests} guest${guests > 1 ? 's' : ''}`);
      return `<div class="cal-row clickable" data-modal="cal" data-id="${id}" role="button" tabindex="0">
        <div class="cal-when"><span class="t">${esc(time)}</span><span class="d">${esc(fmtDur(dur))}</span></div>
        <div class="${marker}"></div>
        <div class="cal-info">
          <div class="cal-title">${esc(title)}${userPresents ? '<span class="badge badge-present">You Present</span>' : ''}</div>
          ${desc ? `<div class="cal-desc">${esc(desc)}</div>` : ''}
          ${metaParts.length ? `<div class="cal-meta">${metaParts.join(' <span class="sep">·</span> ')}</div>` : ''}
        </div>
      </div>`;
    }

    function mailRow(thread, id) {
      const msg = thread.messages && thread.messages[thread.messages.length - 1]; if (!msg) return '';
      const sd = senderDisplay(msg.sender);
      const color = avatarColor(sd.name);
      const snippet = (msg.snippet || '').replace(/&#39;/g, "'").replace(/&amp;/g, '&').replace(/&quot;/g, '"');
      const reply = needsReply(msg);
      return `<div class="mail-row clickable" data-modal="mail" data-id="${id}" role="button" tabindex="0">
        <div class="mail-avatar" style="background:${color}">${esc(sd.initial)}</div>
        <div class="mail-body">
          <div class="mail-head"><span class="mail-sender">${esc(sd.name)}</span>${reply ? '<span class="badge badge-reply">Needs Reply</span>' : ''}</div>
          <div class="mail-subject">${esc(msg.subject || '(no subject)')}</div>
          <div class="mail-snippet">${esc(snippet.slice(0, 140))}</div>
        </div>
        <div class="mail-time">${K.relTime(msg.date, tz)}</div>
      </div>`;
    }

    function dlRowDocket(r, mode, id) {
      const f = r.cellValuesByFieldId;
      const desc = f[DL.desc] || 'Untitled';
      const due = f[DL.due];
      const time = due ? fmtDeadlineTime(due, tz) : '';
      const d = due ? K.nairobiDate(due, tz) : null;
      const ov = d && d < today ? K.daysDiff(d, today) : 0;
      const matter = matterName(f[DL.matter]);
      const typ = f[DL.type];
      const isHearing = typ && typ.name === 'Hearing';
      let when = '';
      if (mode === 'overdue') when = `<span class="dl-when alert">${ov}d late</span>`;
      else if (mode === 'hearing') when = `<span class="dl-when">${esc(time || 'Hearing')}</span>`;
      else if (mode === 'today') when = `<span class="dl-when">${esc(time || 'Today')}</span>`;
      else when = `<span class="dl-when">Tomorrow</span>`;
      const chips = [];
      if (isHearing && mode !== 'hearing') chips.push('<span class="chip chip-hearing">Hearing</span>');
      else if (typ && mode !== 'hearing') chips.push(typeChip(typ));
      if (f[DL.priority]) chips.push(priorityChip(f[DL.priority]));
      return `<div class="dl-row clickable" data-modal="dl" data-id="${mode}:${id}" role="button" tabindex="0">
        ${when}
        <div class="dl-title">${esc(desc)}${matter ? `<span class="dl-matter">— ${matter}</span>` : ''}${chips.length ? '&nbsp;' + chips.join(' ') : ''}</div>
      </div>`;
    }

    function tskRowDocket(r, id) {
      const f = r.cellValuesByFieldId;
      const desc = f[TSK.desc] || 'Untitled';
      const due = f[TSK.due];
      const ov = due ? K.daysDiff(due, today) : 0;
      const asgn = f[TSK.assigned];
      const when = ov > 0 ? `<span class="dl-when alert">${ov}d late</span>` : `<span class="dl-when">Today</span>`;
      const chips = [];
      if (f[TSK.priority]) chips.push(priorityChip(f[TSK.priority]));
      return `<div class="dl-row clickable" data-modal="tsk" data-id="${id}" role="button" tabindex="0">
        ${when}
        <div class="dl-title">${esc(desc)}${asgn && asgn.length ? `<span class="dl-matter">— ${esc(asgn[0].name)}</span>` : ''}${chips.length ? '&nbsp;' + chips.join(' ') : ''}</div>
      </div>`;
    }

    function secHead(title, right, cls) {
      return `<div class="sec-head ${cls || ''}"><span class="l">${esc(title)}</span>${right ? `<span class="r">${esc(right)}</span>` : ''}</div>`;
    }
    function section(title, rightText, items, renderFn, emptyMsg, cls, secId) {
      return `<div class="sec" ${secId ? `id="${secId}"` : ''}>
        ${secHead(title, rightText, cls)}
        ${items.length ? items.map((it, i) => renderFn(it, i)).join('') : `<div class="empty-text">${esc(emptyMsg)}</div>`}
      </div>`;
    }

    const { calEvts, mailThreads, allThreads, overdue, hearingsToday, dueToday, dueTomorrow, pending, tasks } = s;

    const needsReplyCount = mailThreads.filter(t => {
      const msg = t.messages && t.messages[t.messages.length - 1];
      return needsReply(msg);
    }).length;
    const focusMin = totalFocusMinsRemaining(calEvts);
    const pendingCount = pending.length;
    const overdueCount = overdue.length;

    const scheduleRight = calEvts.length ? (focusMin > 0 ? `${fmtFocus(focusMin)} focus remaining` : `${calEvts.length} events`) : 'Clear day';
    const mailRight = allThreads.length ? (needsReplyCount ? `${allThreads.length} unread · ${needsReplyCount} need reply` : `${allThreads.length} unread`) : 'Inbox clear';
    const docketRight = overdueCount ? `${overdueCount} overdue · ${pendingCount} pending` : `${pendingCount} pending`;
    const tasksRight = tasks.length ? `${tasks.length} open` : 'All clear';

    return `
      <style>${DOMAIN_STYLES}</style>
      <div class="hero">
        <div class="hero-greet">Here is everything that matters today.</div>
        <div class="hero-stats">
          <div class="hstat" data-scroll="sec-schedule" role="button" tabindex="0" title="Today's Schedule"><span class="hstat-num">${calEvts.length}</span><span class="hstat-label">Meetings</span></div>
          <div class="hstat" data-scroll="sec-mail" role="button" tabindex="0" title="Correspondence"><span class="hstat-num">${allThreads.length}</span><span class="hstat-label">Unread</span></div>
          <div class="hstat" data-scroll="sec-docket" role="button" tabindex="0" title="Hearings Today"><span class="hstat-num">${hearingsToday.length}</span><span class="hstat-label">Hearings</span></div>
          <div class="hstat" data-scroll="sec-docket" role="button" tabindex="0" title="${overdueCount ? 'Overdue' : 'Pending'}"><span class="hstat-num ${overdueCount ? 'alert' : 'ok'}">${overdueCount || pendingCount}</span><span class="hstat-label">${overdueCount ? 'Overdue' : 'Pending'}</span></div>
        </div>
      </div>

      <div class="cols">
        <div class="col">
          <div id="sec-schedule">${section("Today's Schedule", scheduleRight, calEvts, calRow, 'No calendar events today', '')}</div>
          ${section("Docket", docketRight, [], () => {}, '', 'red')}
          <div class="sec" id="sec-docket" style="margin-top:-16px;">
            <div class="docket-card">
              ${overdue.length ? `<div class="docket-group"><div class="docket-group-label alert">Overdue</div>${overdue.map((r, i) => dlRowDocket(r, 'overdue', i)).join('')}</div>` : ''}
              ${hearingsToday.length ? `<div class="docket-group"><div class="docket-group-label hearing">Hearings Today</div>${hearingsToday.map((r, i) => dlRowDocket(r, 'hearing', i)).join('')}</div>` : ''}
              ${dueToday.length ? `<div class="docket-group"><div class="docket-group-label today">Due Today</div>${dueToday.map((r, i) => dlRowDocket(r, 'today', i)).join('')}</div>` : ''}
              ${dueTomorrow.length ? `<div class="docket-group"><div class="docket-group-label tomorrow">Due Tomorrow</div>${dueTomorrow.map((r, i) => dlRowDocket(r, 'tomorrow', i)).join('')}</div>` : ''}
              ${!overdue.length && !hearingsToday.length && !dueToday.length && !dueTomorrow.length ? '<div class="empty-text">Docket clear through tomorrow.</div>' : ''}
            </div>
          </div>
        </div>
        <div class="col">
          <div id="sec-mail">${section('Correspondence', mailRight, mailThreads, mailRow, 'Inbox clear — no unread messages', '')}</div>
          <div id="sec-tasks">${section('Outstanding Tasks', tasksRight, tasks, tskRowDocket, 'No outstanding tasks due today', '')}</div>
        </div>
      </div>`;
  }

  /* ═════════ MODALS ═════════ */
  // Each builder receives (id, ctx) where id indexes a docket group within
  // the shaped store. The row's data-id carries "<bucket>:<index>" so a single
  // delegated handler can resolve the record.

  function pickDl(shaped, mode, idx) {
    const map = { overdue: shaped.overdue, hearing: shaped.hearingsToday, today: shaped.dueToday, tomorrow: shaped.dueTomorrow };
    return (map[mode] || [])[idx];
  }

  const modals = {
    dl(id, ctx) {
      const { tz, today, K, shaped } = ctx;
      const [mode, idxStr] = (id || '').split(':');
      const r = pickDl(shaped, mode, parseInt(idxStr, 10));
      if (!r) return '';
      const esc = K.esc;
      const f = r.cellValuesByFieldId;
      const desc = f[DL.desc] || 'Untitled';
      const due = f[DL.due];
      const time = due ? fmtDeadlineTime(due, tz) : '';
      const d = due ? K.nairobiDate(due, tz) : null;
      const ov = d && d < today ? K.daysDiff(d, today) : 0;
      const matter = f[DL.matter] && f[DL.matter].length ? esc(f[DL.matter][0].name) : '';
      const typ = f[DL.type];
      const prio = f[DL.priority];
      const isHearing = typ && typ.name === 'Hearing';
      const eyebrow = mode === 'overdue' ? 'Docket · Overdue' : mode === 'hearing' ? 'Docket · Hearing Today' : mode === 'today' ? 'Docket · Due Today' : 'Docket · Due Tomorrow';
      const dateLine = fmtLongDate(d, tz) + (time ? ' · ' + time : '');
      const prioChip = prio ? `<span class="chip ${(prio.name || prio) === 'High' ? 'chip-high' : (prio.name || prio) === 'Medium' ? 'chip-medium' : 'chip-low'}">${esc(prio.name || prio)}</span>` : '';
      return `
        <div class="modal-eyebrow">${eyebrow}</div>
        <div class="modal-title">${esc(desc)}${isHearing ? ' <span class="chip chip-hearing">Hearing</span>' : ''}</div>
        <div class="modal-subtitle">${esc(dateLine)}${ov > 0 ? ` <span style="color:var(--alert);font-style:normal;font-weight:600;">· ${ov} days late</span>` : ''}</div>
        <dl class="modal-meta">
          ${matter ? `<dt>Matter</dt><dd>${matter}</dd>` : ''}
          ${typ ? `<dt>Type</dt><dd>${esc(typ.name || typ)}</dd>` : ''}
          ${prio ? `<dt>Priority</dt><dd>${prioChip}</dd>` : ''}
          <dt>Status</dt><dd>${ov > 0 ? '<span style="color:var(--alert);font-weight:600;">Overdue</span>' : 'Pending'}</dd>
        </dl>
        <div class="modal-actions">
          <button class="btn btn-primary" data-act="complete" data-table="${DL_TBL}" data-field="${DL.status}" data-value="Complete" data-id="${r.id}">Mark Complete</button>
          <button class="btn btn-ghost" data-act="snooze" data-table="${DL_TBL}" data-field="${DL.due}" data-id="${r.id}">Snooze 1 day</button>
          <button class="btn btn-ghost" data-modal-close>Close</button>
        </div>`;
    },

    tsk(id, ctx) {
      const { tz, today, K, shaped } = ctx;
      const r = (shaped.tasks || [])[parseInt(id, 10)];
      if (!r) return '';
      const esc = K.esc;
      const f = r.cellValuesByFieldId;
      const desc = f[TSK.desc] || 'Untitled';
      const due = f[TSK.due];
      const ov = due ? K.daysDiff(due, today) : 0;
      const matter = f[TSK.matter] && f[TSK.matter].length ? esc(f[TSK.matter][0].name) : '';
      const asgn = f[TSK.assigned];
      const prio = f[TSK.priority];
      const status = f[TSK.status];
      const dateLine = due ? fmtLongDate(due, tz) : 'No date';
      const prioChip = prio ? `<span class="chip ${(prio.name || prio) === 'High' ? 'chip-high' : (prio.name || prio) === 'Medium' ? 'chip-medium' : 'chip-low'}">${esc(prio.name || prio)}</span>` : '';
      return `
        <div class="modal-eyebrow">Outstanding Task</div>
        <div class="modal-title">${esc(desc)}</div>
        <div class="modal-subtitle">${esc(dateLine)}${ov > 0 ? ` <span style="color:var(--alert);font-style:normal;font-weight:600;">· ${ov} days late</span>` : ''}</div>
        <dl class="modal-meta">
          ${matter ? `<dt>Matter</dt><dd>${matter}</dd>` : ''}
          ${asgn && asgn.length ? `<dt>Assigned</dt><dd>${esc(asgn[0].name)}</dd>` : ''}
          ${prio ? `<dt>Priority</dt><dd>${prioChip}</dd>` : ''}
          ${status ? `<dt>Status</dt><dd>${esc(status.name || status)}</dd>` : ''}
        </dl>
        <div class="modal-actions">
          <button class="btn btn-primary" data-act="complete" data-table="${TSK_TBL}" data-field="${TSK.status}" data-value="Done" data-id="${r.id}">Mark Complete</button>
          <button class="btn btn-ghost" data-act="snooze" data-table="${TSK_TBL}" data-field="${TSK.due}" data-id="${r.id}">Snooze 1 day</button>
          <button class="btn btn-ghost" data-modal-close>Close</button>
        </div>`;
    },

    cal(id, ctx) {
      const { tz, K, shaped } = ctx;
      const ev = (shaped.calEvts || [])[parseInt(id, 10)];
      if (!ev) return '';
      const esc = K.esc;
      const time = fmtCalTime(ev.start, tz);
      const endTime = ev.end ? fmtCalTime(ev.end, tz) : '';
      const dur = fmtDur(durationMin(ev));
      const loc = ev.location || '';
      const vid = isVideo(loc);
      const desc = ev.description ? ev.description.replace(/<[^>]+>/g, '').trim() : '';
      const attendees = (ev.attendees || []).filter(a => !a.self);
      const link = ev.htmlLink || '';
      const organizer = ev.organizer;
      const userPresents = (ev.attendees || []).some(a => a.self && a.organizer) || /present|demo|review|pitch/i.test(ev.summary || '');
      const attList = attendees.slice(0, 8).map(a => esc(a.displayName || (a.email ? a.email.split('@')[0] : 'guest'))).join(', ') + (attendees.length > 8 ? ` <span style="color:var(--muted);">+${attendees.length - 8} more</span>` : '');
      return `
        <div class="modal-eyebrow">Today's Schedule</div>
        <div class="modal-title">${esc(ev.summary || 'Untitled event')}${userPresents ? ' <span class="badge badge-present">You Present</span>' : ''}</div>
        <div class="modal-subtitle">${esc(time)}${endTime && endTime !== time ? ' – ' + esc(endTime) : ''} · ${esc(dur)}</div>
        <dl class="modal-meta">
          ${loc ? `<dt>Location</dt><dd>${vid ? '<span class="badge badge-video">Video</span> ' : ''}${esc(loc.slice(0, 160))}</dd>` : ''}
          ${organizer && (organizer.displayName || organizer.email) ? `<dt>Organizer</dt><dd>${esc(organizer.displayName || organizer.email)}</dd>` : ''}
          ${attendees.length ? `<dt>Attendees</dt><dd>${attList}</dd>` : ''}
        </dl>
        ${desc ? `<div class="modal-body">${esc(desc.slice(0, 600))}${desc.length > 600 ? '…' : ''}</div>` : ''}
        <div class="modal-actions">
          ${link ? `<a href="${esc(link)}" target="_blank" rel="noopener" class="btn btn-primary">Open in Calendar</a>` : ''}
          <button class="btn btn-ghost" data-modal-close>Close</button>
        </div>`;
    },

    mail(id, ctx) {
      const { tz, K, shaped } = ctx;
      const thread = (shaped.mailThreads || [])[parseInt(id, 10)];
      if (!thread) return '';
      const esc = K.esc;
      const msg = thread.messages && thread.messages[thread.messages.length - 1];
      if (!msg) return '';
      const sd = senderDisplay(msg.sender);
      const snippet = (msg.snippet || '').replace(/&#39;/g, "'").replace(/&amp;/g, '&').replace(/&quot;/g, '"');
      const reply = needsReply(msg);
      const threadLen = (thread.messages && thread.messages.length) || 1;
      // GMAIL_ON is the module-level gate (the shell does not pass GMAIL into
      // modal ctx). Resolved at install by apply-ids on __GMAIL_SERVER_UUID__.
      const gmailOn = GMAIL_ON;
      return `
        <div class="modal-eyebrow">Correspondence</div>
        <div class="modal-title">${esc(msg.subject || '(no subject)')}${reply ? ' <span class="badge badge-reply">Needs Reply</span>' : ''}</div>
        <div class="modal-subtitle">From ${esc(sd.name)}${sd.email ? ' · ' + esc(sd.email) : ''}</div>
        <dl class="modal-meta">
          <dt>Received</dt><dd>${esc(fmtFullDate(msg.date, tz))}</dd>
          ${threadLen > 1 ? `<dt>Thread</dt><dd>${threadLen} messages</dd>` : ''}
          <dt>Status</dt><dd>${reply ? 'Awaiting reply' : 'Unread'}</dd>
        </dl>
        <div class="modal-body">${esc(snippet)}</div>
        <div class="modal-actions">
          ${gmailOn ? `<button class="btn btn-primary" data-act="mail-handled" data-thread="${thread.id || ''}">Mark Handled</button>` : ''}
          <button class="btn btn-ghost" data-modal-close>Close</button>
        </div>`;
    },
  };

  /* ═════════ ACTIONS (write-backs) ═════════ */

  const actions = {
    async complete(el, ctx) {
      const tool = `mcp__${ctx.AT}__update_records_for_table`;
      return ctx.doWrite(ctx.cowork, tool, {
        baseId: '__AT_BASE_ID__',
        tableId: el.getAttribute('data-table'),
        records: [{ id: el.getAttribute('data-id'), fields: { [el.getAttribute('data-field')]: el.getAttribute('data-value') } }],
      });
    },
    async snooze(el, ctx) {
      const tool = `mcp__${ctx.AT}__update_records_for_table`;
      return ctx.doWrite(ctx.cowork, tool, {
        baseId: '__AT_BASE_ID__',
        tableId: el.getAttribute('data-table'),
        records: [{ id: el.getAttribute('data-id'), fields: { [el.getAttribute('data-field')]: ctx.K.addDays(ctx.today, 1) } }],
      });
    },
    async 'mail-handled'(el, ctx) {
      const threadId = el.getAttribute('data-thread');
      if (!threadId) return false;
      // The shell passes GMAIL into the actions ctx; fall back to the view's own
      // install-resolved GMAIL_UUID so the write-back works regardless.
      const gmail = ctx.GMAIL || GMAIL_UUID;
      if (!gmail || gmail === '__GMAIL_UUID_ABSENT__') return false;
      const tool = `mcp__${gmail}__unlabel_thread`;
      return ctx.doWrite(ctx.cowork, tool, { threadId, labelIds: ['UNREAD'] });
    },
  };

  return {
    title: 'The Litigation Brief',
    mcpTools: [
      'mcp____AT_SERVER_UUID____list_records_for_table',
      'mcp____AT_SERVER_UUID____update_records_for_table',
      'mcp____GCAL_SERVER_UUID____list_events',
      'mcp____GMAIL_SERVER_UUID____search_threads',
      'mcp____GMAIL_SERVER_UUID____unlabel_thread',
    ],
    queries: [
      { id: 'deadlines', server: 'AT', baseId: '__AT_BASE_ID__', tool: 'list_records_for_table',
        args: { tableId: '__AT_DL_TBL__', fieldIds: [DL.desc, DL.due, DL.type, DL.priority, DL.status, DL.matter], pageSize: 8000 } },
      { id: 'tasks', server: 'AT', baseId: '__AT_BASE_ID__', tool: 'list_records_for_table',
        args: { tableId: '__AT_TSK_TBL__', fieldIds: [TSK.desc, TSK.due, TSK.priority, TSK.status, TSK.matter, TSK.assigned], pageSize: 8000 } },
      { id: 'calendar', server: 'GCAL', tool: 'list_events',
        args: { timeMin: 'now-12h', timeMax: 'now+36h', orderBy: 'startTime', timeZone: '__BRIEF_TZ__', pageSize: 50 } },
      { id: 'mail', server: 'GMAIL', tool: 'search_threads',
        args: { query: 'is:unread -category:promotions -category:social -category:updates newer_than:7d', pageSize: 20 } },
      { id: 'briefs', server: 'AT', baseId: '__AT_BASE_ID__', tool: 'list_records_for_table',
        args: { tableId: '__AT_BRIEFS_TBL__', fieldIds: ['__F_BRIEF_DATE__', '__F_BRIEF_NOTE__', '__F_BRIEF_STATUS__', '__F_BRIEF_COMPOSEDAT__', '__F_BRIEF_EDITIONNO__', '__F_BRIEF_HEALTH__'], pageSize: 60 } },
    ],
    edition: { id: 'briefs', fields: { date: '__F_BRIEF_DATE__', note: '__F_BRIEF_NOTE__', status: '__F_BRIEF_STATUS__', composedAt: '__F_BRIEF_COMPOSEDAT__', editionNo: '__F_BRIEF_EDITIONNO__', health: '__F_BRIEF_HEALTH__' } },
    shape,
    renderMiddle,
    actions,
    modals,
  };
});
