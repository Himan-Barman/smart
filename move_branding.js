const fs = require('fs');
const path = require('path');
const cssPath = path.join(__dirname, 'frontend/src/styles/global.css');
let css = fs.readFileSync(cssPath, 'utf8');

// Push sidebar branding down
css = css.replace(
  /\.sidebar__header\s*\{[^}]+\}/,
  `.sidebar__header {
  min-height: 80px;
  padding: 24px 16px 16px 16px;
  border-bottom: 1px solid var(--glass-border);
  display: flex; align-items: center; justify-content: space-between;
  box-sizing: border-box;
  background: var(--sidebar-bg);
  backdrop-filter: saturate(180%) blur(18px);
}`
);

fs.writeFileSync(cssPath, css, 'utf8');
console.log('Moved sidebar branding down');
