const fs = require('fs');
const path = require('path');
const cssPath = path.join(__dirname, 'frontend/src/styles/global.css');
let css = fs.readFileSync(cssPath, 'utf8');
css = css.replace(/color:\s*#0B0B0F;/g, 'color: var(--text-primary);');
fs.writeFileSync(cssPath, css, 'utf8');
console.log('Fixed sidebar logo text color');
