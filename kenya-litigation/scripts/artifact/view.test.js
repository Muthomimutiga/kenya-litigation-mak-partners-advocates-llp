// view.test.js — exercises the litigation view's pure `shape` logic.
// `shape` reads its records through the litigation field-id TOKENS (the
// module-level DL/TSK maps inside view.js, e.g. __F_DL_DUE__), because those
// are the field ids the artifact runs on after apply-ids. So the test builds
// raw records keyed by those same token strings, feeds them through the kit's
// real helpers in ctx, and asserts the categorisation/filtering — mirroring the
// original scripts/brief/logic.test.js assertions.
const test = require('node:test');
const assert = require('node:assert');
const V = require('./view.js');
const K = require('../../../../artifact-kit/shell/kit.js');

const TODAY = '2026-05-29';      // a Friday
const TOMORROW = '2026-05-30';
const TZ = 'Africa/Nairobi';

// Litigation field-id tokens — must match the DL/TSK maps in view.js.
const DL = { desc: '__F_DL_DESC__', due: '__F_DL_DUE__', type: '__F_DL_TYPE__', priority: '__F_DL_PRIORITY__', status: '__F_DL_STATUS__', matter: '__F_DL_MATTER__' };
const TSK = { desc: '__F_TSK_DESC__', due: '__F_TSK_DUE__', priority: '__F_TSK_PRIORITY__', status: '__F_TSK_STATUS__', matter: '__F_TSK_MATTER__', assigned: '__F_TSK_ASSIGNED__' };

function dl(desc, due, type, priority, status, matter) {
  return { id: 'rec-' + desc.slice(0, 6), cellValuesByFieldId: {
    [DL.desc]: desc, [DL.due]: due, [DL.type]: type ? { name: type } : null,
    [DL.priority]: priority ? { name: priority } : null, [DL.status]: { name: status },
    [DL.matter]: matter ? [{ name: matter }] : null } };
}
function tsk(desc, due, priority, status, assigned) {
  return { id: 'tsk-' + desc.slice(0, 6), cellValuesByFieldId: {
    [TSK.desc]: desc, [TSK.due]: due, [TSK.priority]: priority ? { name: priority } : null,
    [TSK.status]: { name: status }, [TSK.assigned]: assigned ? [{ name: assigned }] : null, [TSK.matter]: null } };
}

const deadlines = [
  dl('File replying affidavit', '2026-05-27', null, 'High', 'Pending', 'Kathure v Happyland'), // overdue
  dl('Mention', '2026-05-29T06:30:00Z', 'Hearing', 'High', 'Pending', 'Republic v Mutea'),     // hearing today (09:30 EAT)
  dl('Serve hearing bundle', '2026-05-29', null, 'Medium', 'Pending', 'MAK Conveyance 014'),    // due today (non-hearing)
  dl('Pay filing fees', '2026-05-30', null, 'Low', 'Pending', 'Muriuki Trust'),                 // due tomorrow
  dl('Old closed item', '2026-05-20', null, 'Low', 'Complete', 'Done Matter'),                  // excluded (not Pending)
];
const tasks = [
  tsk('Call client re documents', '2026-05-28', 'High', 'To Do', 'Robin'),       // kept
  tsk('Draft list of documents', '2026-05-29', 'Medium', 'In Progress', 'Robin'), // kept
  tsk('File court bundle', '2026-05-28', 'High', 'Done', 'Robin'),                // rejected: Done
  tsk('Follow up with client', '2026-05-31', 'Low', 'To Do', 'Robin'),           // rejected: future due
  tsk('General admin task', null, 'Low', 'In Progress', 'Robin'),                // rejected: no due
  { id: 'tsk-nostatus', cellValuesByFieldId: { [TSK.desc]: 'No status task', [TSK.due]: '2026-05-28' } }, // rejected: no status
];
const briefsRow = { id: 'recb', cellValuesByFieldId: {
  '__F_BRIEF_DATE__': '2026-05-29', '__F_BRIEF_NOTE__': 'Clear Mutea first.',
  '__F_BRIEF_STATUS__': { name: 'composed' }, '__F_BRIEF_COMPOSEDAT__': '2026-05-29T06:12:00+03:00',
  '__F_BRIEF_EDITIONNO__': 412, '__F_BRIEF_HEALTH__': '{"airtable":true,"calendar":true,"gmail":true}' } };

function build() {
  // raw mirrors the runQueries output: each query id maps to its parsed result.
  // AT queries parse to { records: [...] }; calendar/mail to arrays.
  const raw = {
    deadlines: { records: deadlines },
    tasks: { records: tasks },
    calendar: [],
    mail: [],
    briefs: { records: [briefsRow] },
  };
  const ctx = { today: TODAY, tomorrow: TOMORROW, tz: TZ, K };
  return V.shape(raw, ctx);
}

test('shape categorises pending deadlines into overdue / hearings / due today / due tomorrow', () => {
  const s = build();
  assert.equal(s.overdue.length, 1, 'one overdue');
  assert.equal(s.hearingsToday.length, 1, 'one hearing today');
  assert.equal(s.dueToday.length, 1, 'one non-hearing due today');
  assert.equal(s.dueTomorrow.length, 1, 'one due tomorrow');
  // the Complete item is excluded entirely
  const all = [...s.overdue, ...s.hearingsToday, ...s.dueToday, ...s.dueTomorrow];
  assert.ok(!all.some(x => x.cellValuesByFieldId[DL.desc] === 'Old closed item'), 'Complete item excluded');
});

test('shape pending excludes non-Pending deadlines', () => {
  const s = build();
  // four pending items survive into the docket; the Complete one does not
  assert.equal(s.pending.length, 4, 'four Pending deadlines');
});

test('shape filters open tasks to To Do / In Progress due today or earlier', () => {
  const s = build();
  assert.equal(s.tasks.length, 2, 'only 2 tasks pass all four filter conditions');
  const descs = s.tasks.map(r => r.cellValuesByFieldId[TSK.desc]);
  assert.ok(descs.includes('Call client re documents'), 'To Do task kept');
  assert.ok(descs.includes('Draft list of documents'), 'In Progress task kept');
  assert.ok(!descs.includes('File court bundle'), 'Done status rejected');
  assert.ok(!descs.includes('Follow up with client'), 'future due date rejected');
  assert.ok(!descs.includes('General admin task'), 'missing due date rejected');
  assert.ok(!descs.includes('No status task'), 'missing status rejected');
});

test('shape reports hasAirtable when deadlines parsed', () => {
  const s = build();
  assert.equal(s.hasAirtable, true);
});
