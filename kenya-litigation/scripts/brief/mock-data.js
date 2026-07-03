// Mock data for preview + tests. Field keys here match the LOGICAL token names
// after substitution would resolve them; in tests we pass explicit field-id maps.
const DL = { desc:'desc', due:'due', type:'type', priority:'priority', status:'status', matter:'matter' };
const TSK = { desc:'desc', due:'due', priority:'priority', status:'status', matter:'matter', assigned:'assigned' };

// today is fixed for deterministic tests
const TODAY = '2026-05-29';      // a Friday
const TOMORROW = '2026-05-30';

function dl(desc, due, type, priority, status, matter){
  return { cellValuesByFieldId: {
    desc, due, type: type?{name:type}:null, priority: priority?{name:priority}:null,
    status:{name:status}, matter: matter?[{name:matter}]:null } };
}
function tsk(desc, due, priority, status, assigned){
  return { cellValuesByFieldId: {
    desc, due, priority: priority?{name:priority}:null, status:{name:status},
    assigned: assigned?[{name:assigned}]:null, matter:null } };
}

const deadlines = [
  dl('File replying affidavit', '2026-05-27', null, 'High', 'Pending', 'Kathure v Happyland'),
  dl('Mention', '2026-05-29T06:30:00Z', 'Hearing', 'High', 'Pending', 'Republic v Mutea'),
  dl('Serve hearing bundle', '2026-05-29', null, 'Medium', 'Pending', 'MAK Conveyance 014'),
  dl('Pay filing fees', '2026-05-30', null, 'Low', 'Pending', 'Muriuki Trust'),
  dl('Old closed item', '2026-05-20', null, 'Low', 'Complete', 'Done Matter'),
];
const tasks = [
  tsk('Call client re documents', '2026-05-28', 'High', 'To Do', 'Robin'),
  tsk('Draft list of documents', '2026-05-29', 'Medium', 'In Progress', 'Robin'),
  // rejected: status is Done (not To Do / In Progress)
  tsk('File court bundle', '2026-05-28', 'High', 'Done', 'Robin'),
  // rejected: due date is in the future
  tsk('Follow up with client', '2026-05-31', 'Low', 'To Do', 'Robin'),
  // rejected: no due date
  tsk('General admin task', null, 'Low', 'In Progress', 'Robin'),
  // rejected: no status field
  { cellValuesByFieldId: { desc: 'No status task', due: '2026-05-28', priority: null, assigned: null, matter: null } },
];
const events = [
  { summary:'Hearing - Republic v Mutea', start:{dateTime:'2026-05-29T09:30:00+03:00'},
    end:{dateTime:'2026-05-29T10:30:00+03:00'}, location:'Milimani Law Courts', attendees:[] },
  { summary:'Lunch - Tabitha', start:{dateTime:'2026-05-29T14:30:00+03:00'},
    end:{dateTime:'2026-05-29T15:30:00+03:00'}, location:'Mint & Salt', attendees:[] },
];
const threads = [
  { messages:[{ sender:'Ken Ashimosi <ken@makpartners.co.ke>', subject:'Re: Conveyance update',
    snippet:'Could you confirm the completion date?', date:'2026-05-28T08:00:00+03:00' }] },
];
const briefsRows = [
  { cellValuesByFieldId: { date:'2026-05-29',
    note:'Morning, Robin. Two hearings before eleven and the Kathure affidavit is two days late. Clear Mutea first and the afternoon is yours. Ken has been waiting since Tuesday.',
    status:{name:'composed'}, composedAt:'2026-05-29T06:12:00+03:00', editionNo:412, health:'{"airtable":true,"calendar":true,"gmail":true}' } },
];

module.exports = { DL, TSK, TODAY, TOMORROW, deadlines, tasks, events, threads, briefsRows };
