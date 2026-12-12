const fs = require('fs');
const path = require('path');
const cssPath = path.join(__dirname, 'frontend/src/styles/global.css');
let css = fs.readFileSync(cssPath, 'utf8');

css = css.replace(
  /background: var\(--glass\);/g,
  'background: var(--glass); backdrop-filter: saturate(180%) blur(20px); -webkit-backdrop-filter: saturate(180%) blur(20px);'
);

fs.writeFileSync(cssPath, css, 'utf8');
console.log('Restored glass effect for light mode compatibility');
