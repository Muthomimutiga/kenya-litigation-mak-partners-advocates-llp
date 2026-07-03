const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const logic = fs.readFileSync(path.join(__dirname, 'logic.js'), 'utf8');
const tmplPath = path.join(root, 'assets', 'brief-template.html');
let html = fs.readFileSync(tmplPath, 'utf8');
html = html.replace(
  /<script id="brief-logic">[\s\S]*?<\/script>/,
  `<script id="brief-logic">\n${logic}\n</script>`);
fs.writeFileSync(tmplPath, html);
console.log('Inlined logic.js into brief-template.html');
