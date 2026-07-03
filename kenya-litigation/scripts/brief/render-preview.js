const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const M = require('./mock-data.js');
let html = fs.readFileSync(path.join(root, 'assets', 'brief-template.html'), 'utf8');

// demo token values for preview
const demo = {
  '__FIRM_NAME__': 'Muthomi Mutiga & Co Advocates',
  '__BRIEF_TZ__': 'Africa/Nairobi',
  '__AT_SERVER_UUID__':'demo','__GCAL_SERVER_UUID__':'demo','__GMAIL_SERVER_UUID__':'demo',
  '__AT_BASE_ID__':'demo','__AT_DL_TBL__':'demo','__AT_TSK_TBL__':'demo','__AT_BRIEFS_TBL__':'briefs',
  '__F_DL_DESC__':'desc','__F_DL_DUE__':'due','__F_DL_TYPE__':'type','__F_DL_PRIORITY__':'priority','__F_DL_STATUS__':'status','__F_DL_MATTER__':'matter',
  '__F_TSK_DESC__':'desc','__F_TSK_DUE__':'due','__F_TSK_PRIORITY__':'priority','__F_TSK_STATUS__':'status','__F_TSK_MATTER__':'matter','__F_TSK_ASSIGNED__':'assigned',
  '__F_BRIEF_DATE__':'date','__F_BRIEF_NOTE__':'note','__F_BRIEF_STATUS__':'status','__F_BRIEF_COMPOSEDAT__':'composedAt','__F_BRIEF_EDITIONNO__':'editionNo','__F_BRIEF_HEALTH__':'health',
};
for (const [k, v] of Object.entries(demo)) html = html.split(k).join(v);

const inject = `<script>window.BRIEF_MOCK=${JSON.stringify(M)};window.BRIEFS_TBL_MARK='briefs';</script>`;
html = html.replace('</head>', inject + '</head>');
fs.writeFileSync(path.join(__dirname, 'preview.html'), html);
console.log('Wrote', path.join(__dirname, 'preview.html'));
