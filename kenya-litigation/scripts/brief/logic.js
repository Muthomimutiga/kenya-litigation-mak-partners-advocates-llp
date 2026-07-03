// logic.js
(function (factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') window.BriefLogic = api;
})(function () {
  'use strict';

  const DEFAULT_TZ = 'Africa/Nairobi';

  function nairobiDate(d, tz) {
    return new Intl.DateTimeFormat('en-CA', { timeZone: tz || DEFAULT_TZ })
      .format(typeof d === 'string' ? new Date(d) : d);
  }

  function categoriseDeadlines(records, { today, tomorrow, DL, tz }) {
    const overdue = [], hearingsToday = [], dueToday = [], dueTomorrow = [];
    for (const r of records) {
      const c = r.cellValuesByFieldId;
      if (c[DL.status] && c[DL.status].name !== 'Pending') continue;
      const due = c[DL.due]; if (!due) continue;
      const d = nairobiDate(due, tz);
      const isH = c[DL.type] && c[DL.type].name === 'Hearing';
      if (d < today) overdue.push(r);
      else if (d === today) (isH ? hearingsToday : dueToday).push(r);
      else if (d === tomorrow) dueTomorrow.push(r);
    }
    return { overdue, hearingsToday, dueToday, dueTomorrow };
  }

  function filterOpenTasks(records, { today, TSK }) {
    return records.filter(r => {
      const c = r.cellValuesByFieldId;
      const s = c[TSK.status];
      if (!s || (s.name !== 'To Do' && s.name !== 'In Progress')) return false;
      const d = c[TSK.due];
      return d && d <= today;
    });
  }

  function esc(s) {
    return (s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function splitFirmAmpersand(name) {
    const safe = esc(name);
    return safe.replace(/&amp;/g, '<span class="amp">&amp;</span>');
  }

  function selectEdition(rows, { today, F }) {
    const sorted = [...(rows || [])].sort((a, b) =>
      (b.cellValuesByFieldId[F.date] || '').localeCompare(a.cellValuesByFieldId[F.date] || ''));
    if (!sorted.length) return { note: null, stale: false, status: null, composedAt: null, editionNo: null, health: null };
    const todayRow = sorted.find(r => r.cellValuesByFieldId[F.date] === today);
    const row = todayRow || sorted[0];
    const c = row.cellValuesByFieldId;
    return {
      note: c[F.note] || null,
      stale: !todayRow,
      status: c[F.status] ? (c[F.status].name || c[F.status]) : null,
      composedAt: c[F.composedAt] || null,
      editionNo: c[F.editionNo] != null ? c[F.editionNo] : null,
      health: c[F.health] || null,
    };
  }

  function sourceHealth(raw) {
    let obj = {}; try { obj = JSON.parse(raw || '{}'); } catch (e) { obj = {}; }
    const up = [], down = [];
    for (const k of Object.keys(obj)) (obj[k] ? up : down).push(k);
    return { up, down };
  }

  return { nairobiDate, categoriseDeadlines, filterOpenTasks, esc, splitFirmAmpersand, selectEdition, sourceHealth };
});
