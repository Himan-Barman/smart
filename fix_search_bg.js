const fs = require('fs');
const path = require('path');
const cssPath = path.join(__dirname, 'frontend/src/styles/global.css');
let css = fs.readFileSync(cssPath, 'utf8');

// Replace --surface-3 in .dark to #15171C
css = css.replace(/--surface-3:\s*#1A1C23;/g, '--surface-3: #15171C;');

fs.writeFileSync(cssPath, css, 'utf8');
console.log('Fixed search bar background color');
