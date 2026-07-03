// logic.test.js
const test = require('node:test');
const assert = require('node:assert');
const L = require('./logic.js');
const M = require('./mock-data.js');

test('categoriseDeadlines splits pending items by due date', () => {
  const r = L.categoriseDeadlines(M.deadlines, { today: M.TODAY, tomorrow: M.TOMORROW, DL: M.DL, tz: 'Africa/Nairobi' });
  assert.equal(r.overdue.length, 1, 'one overdue');
  assert.equal(r.hearingsToday.length, 1, 'one hearing today');
  assert.equal(r.dueToday.length, 1, 'one non-hearing due today');
  assert.equal(r.dueTomorrow.length, 1, 'one due tomorrow');
  // the Complete item is excluded entirely
  const all = [...r.overdue, ...r.hearingsToday, ...r.dueToday, ...r.dueTomorrow];
  assert.ok(!all.some(x => x.cellValuesByFieldId.desc === 'Old closed item'));
});

test('filterOpenTasks keeps To Do / In Progress due today or earlier', () => {
  // M.tasks has 6 entries: 2 open+due, 1 Done, 1 future due date, 1 no due date, 1 no status
  const t = L.filterOpenTasks(M.tasks, { today: M.TODAY, TSK: M.TSK });
  assert.equal(t.length, 2, 'only 2 tasks pass all four filter conditions');
  // the two that survive must be the open ones due on or before today
  const descs = t.map(r => r.cellValuesByFieldId[M.TSK.desc]);
  assert.ok(descs.includes('Call client re documents'), 'To Do task kept');
  assert.ok(descs.includes('Draft list of documents'), 'In Progress task kept');
  // verify each reject branch
  const allDescs = t.map(r => r.cellValuesByFieldId.desc);
  assert.ok(!allDescs.includes('File court bundle'),    'Done status rejected');
  assert.ok(!allDescs.includes('Follow up with client'), 'future due date rejected');
  assert.ok(!allDescs.includes('General admin task'),   'missing due date rejected');
  assert.ok(!allDescs.includes('No status task'),       'missing status rejected');
});

test('splitFirmAmpersand wraps the ampersand in a styled span', () => {
  assert.equal(L.splitFirmAmpersand('Muthomi Mutiga & Co Advocates'),
    'Muthomi Mutiga <span class="amp">&amp;</span> Co Advocates');
  // no ampersand: html-escaped, unchanged otherwise
  assert.equal(L.splitFirmAmpersand('Mutea & Co'), 'Mutea <span class="amp">&amp;</span> Co');
  assert.equal(L.splitFirmAmpersand('Orende Associates'), 'Orende Associates');
});

test('selectEdition returns today row when present', () => {
  const e = L.selectEdition(M.briefsRows, { today: M.TODAY, F: { date:'date', note:'note', status:'status', composedAt:'composedAt', editionNo:'editionNo', health:'health' } });
  assert.equal(e.stale, false);
  assert.equal(e.editionNo, 412);
  assert.match(e.note, /Clear Mutea/);
});

test('selectEdition falls back to most recent prior row and flags stale', () => {
  const e = L.selectEdition(M.briefsRows, { today: '2026-05-30', F: { date:'date', note:'note', status:'status', composedAt:'composedAt', editionNo:'editionNo', health:'health' } });
  assert.equal(e.stale, true, 'no row for 2026-05-30, so prior is stale');
  assert.equal(e.editionNo, 412);
});

test('selectEdition returns null note when there are no rows at all', () => {
  const e = L.selectEdition([], { today: M.TODAY, F: { date:'date', note:'note', status:'status', composedAt:'composedAt', editionNo:'editionNo', health:'health' } });
  assert.equal(e.note, null);
});

test('sourceHealth parses JSON into up/down lists', () => {
  const h = L.sourceHealth('{"airtable":true,"calendar":false,"gmail":true}');
  assert.deepEqual(h.down, ['calendar']);
});
