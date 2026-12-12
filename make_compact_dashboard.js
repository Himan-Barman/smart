const fs = require('fs');
const path = require('path');
const cssPath = path.join(__dirname, 'frontend/src/styles/dashboard.css');
let css = fs.readFileSync(cssPath, 'utf8');

css = css.replace(/padding: 36px 40px;/g, 'padding: 24px 32px;');
css = css.replace(/gap: 24px;/g, 'gap: 16px;');
css = css.replace(/padding: 22px;/g, 'padding: 16px;');
css = css.replace(/gap: 28px;/g, 'gap: 16px;');
css = css.replace(/padding: 20px 14px;/g, 'padding: 16px 12px;');

fs.writeFileSync(cssPath, css, 'utf8');
console.log('Made dashboard more compact');
