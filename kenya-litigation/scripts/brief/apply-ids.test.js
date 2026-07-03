const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { applyIds } = require('./apply-ids.js');

// Values setup writes when an optional integration is not connected. These are
// sentinels, never install-map KEYS, so they must be excluded when building the map.
const ABSENT_SENTINELS = ['__GMAIL_UUID_ABSENT__', '__GCAL_UUID_ABSENT__'];

// Build a complete token map for the real template by collecting the BARE
// install tokens it contains (exactly what /setup-brief writes to
// /tmp/brief-ids.json) and assigning each a dummy value.
//
// The token regex is anchored so it does NOT over-capture the meta block's
// abutted forms. The meta block renders `mcp____GCAL_SERVER_UUID____list_events`
// (four underscores on each side of the bare token). A greedy /__[A-Z0-9_]+__/g
// would grab the whole `____GCAL_SERVER_UUID____` blob as ONE spurious super-key;
// substituting that key first would swallow the abutting underscores and prevent
// the abutted `____GCAL_UUID_ABSENT____` leftover that actually broke real installs
// from ever forming. Collecting only the documented bare tokens reproduces the real
// install map and lets this test genuinely catch the regression.
function buildTemplateMap(template, overrides) {
  const tokens = [...new Set(
    template.match(/(?<![A-Z0-9_])__[A-Z0-9]+(?:_[A-Z0-9]+)*__(?![A-Z0-9_])/g) || []
  )].filter((t) => !ABSENT_SENTINELS.includes(t));
  const map = {};
  for (const t of tokens) {
    if (/SERVER_UUID/.test(t)) map[t] = 'srv1';
    else if (/BASE_ID/.test(t)) map[t] = 'appX';
    else if (/_TBL__$/.test(t)) map[t] = 'tblX';
    else if (/^__F_/.test(t)) map[t] = 'fldX';
    else if (t === '__FIRM_NAME__') map[t] = 'Mutea & Co';
    else if (t === '__BRIEF_TZ__') map[t] = 'Africa/Nairobi';
    else if (t === '__EDITION_VOICE__') map[t] = 'calm clerk';
    else map[t] = 'X';
  }
  return Object.assign(map, overrides || {});
}

test('applyIds replaces every token and leaves none behind', () => {
  const tmpl = 'Firm: __FIRM_NAME__ base __AT_BASE_ID__ tz __BRIEF_TZ__';
  const out = applyIds(tmpl, { '__FIRM_NAME__': 'Mutea & Co', '__AT_BASE_ID__': 'appX', '__BRIEF_TZ__': 'Africa/Nairobi' });
  assert.equal(out, 'Firm: Mutea & Co base appX tz Africa/Nairobi');
  assert.ok(!/__[A-Z_]+__/.test(out), 'no tokens remain');
});

test('applyIds throws if a token is left unmapped', () => {
  assert.throws(() => applyIds('x __AT_DL_TBL__', { '__FIRM_NAME__': 'A' }), /unmapped token/i);
});

test('applyIds permits the absent-integration sentinels without throwing', () => {
  const out = applyIds('uuid __GMAIL_SERVER_UUID__ end', { '__GMAIL_SERVER_UUID__': '__GMAIL_UUID_ABSENT__' });
  assert.equal(out, 'uuid __GMAIL_UUID_ABSENT__ end');
});

test('applyIds runs the real template (all integrations connected) without throwing', () => {
  const template = fs.readFileSync(path.join(__dirname, '..', 'assets', 'brief-template.html'), 'utf8');
  const map = buildTemplateMap(template);
  let out;
  assert.doesNotThrow(() => { out = applyIds(template, map); });
  for (const key of Object.keys(map)) {
    assert.ok(!out.includes(key), 'no original token key remains: ' + key);
  }
});

test('applyIds runs the real template on the absent path without throwing', () => {
  const template = fs.readFileSync(path.join(__dirname, '..', 'assets', 'brief-template.html'), 'utf8');
  const map = buildTemplateMap(template, {
    '__GMAIL_SERVER_UUID__': '__GMAIL_UUID_ABSENT__',
    '__GCAL_SERVER_UUID__': '__GCAL_UUID_ABSENT__',
  });
  assert.doesNotThrow(() => { applyIds(template, map); });
});
