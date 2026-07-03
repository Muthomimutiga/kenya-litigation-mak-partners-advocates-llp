// render-preview.js — local preview of the kit-built Litigation Brief.
// Resolves the install tokens in the built artifact-template.html with demo
// values, then injects a fake window.cowork.callMcpTool so the shell's real
// runQueries path executes against mock-data.js (no CoWork, no live MCP).
// Writes preview.html for the human-review gate.
const fs = require('fs');
const path = require('path');
const { applyIds } = require('./apply-ids.js');
const M = require('../brief/mock-data.js');

const builtPath = path.join(__dirname, '..', 'assets', 'artifact-template.html');
let html = fs.readFileSync(builtPath, 'utf8');

// Demo token values for preview. Table tokens get DISTINCT markers so the mock
// router can tell deadlines / tasks / briefs apart — runQueries fires the AT
// calls in parallel (Promise.all), so call-order routing is unreliable.
const demo = {
  '__FIRM_NAME__': 'Muthomi Mutiga & Co Advocates',
  '__BRIEF_TZ__': 'Africa/Nairobi',
  '__AT_SERVER_UUID__': 'demoAT', '__GCAL_SERVER_UUID__': 'demoGCAL', '__GMAIL_SERVER_UUID__': 'demoGMAIL',
  '__AT_BASE_ID__': 'demoBase',
  '__AT_DL_TBL__': 'tblDeadlines', '__AT_TSK_TBL__': 'tblTasks', '__AT_BRIEFS_TBL__': 'tblBriefs',
  '__F_DL_DESC__': 'desc', '__F_DL_DUE__': 'due', '__F_DL_TYPE__': 'type', '__F_DL_PRIORITY__': 'priority', '__F_DL_STATUS__': 'status', '__F_DL_MATTER__': 'matter',
  '__F_TSK_DESC__': 'desc', '__F_TSK_DUE__': 'due', '__F_TSK_PRIORITY__': 'priority', '__F_TSK_STATUS__': 'status', '__F_TSK_MATTER__': 'matter', '__F_TSK_ASSIGNED__': 'assigned',
  '__F_BRIEF_DATE__': 'date', '__F_BRIEF_NOTE__': 'note', '__F_BRIEF_STATUS__': 'status', '__F_BRIEF_COMPOSEDAT__': 'composedAt', '__F_BRIEF_EDITIONNO__': 'editionNo', '__F_BRIEF_HEALTH__': 'health',
};
html = applyIds(html, demo);

// Fake CoWork. Routes by tool name and AT tableId, returns MCP-shaped responses
// so the shell's runQueries + kit parsers run for real against mock-data.js.
const mock = `<script>
window.cowork = { callMcpTool: async (tool, args) => {
  const M = ${JSON.stringify({ deadlines: M.deadlines, tasks: M.tasks, events: M.events, threads: M.threads, briefsRows: M.briefsRows })};
  const at = (records) => ({ structuredContent: { records } });
  if (tool.includes('list_events')) return { structuredContent: { events: M.events } };
  if (tool.includes('search_threads')) return { structuredContent: { threads: M.threads } };
  if (tool.includes('list_records_for_table')) {
    if (args && args.tableId === 'tblDeadlines') return at(M.deadlines);
    if (args && args.tableId === 'tblTasks') return at(M.tasks);
    if (args && args.tableId === 'tblBriefs') return at(M.briefsRows);
  }
  return {};
} };
</script>`;
html = html.replace('</head>', mock + '</head>');

const outPath = path.join(__dirname, 'preview.html');
fs.writeFileSync(outPath, html);
console.log('Wrote', outPath);
