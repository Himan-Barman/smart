const fs = require('fs');
const path = require('path');
const cssPath = path.join(__dirname, 'frontend/src/styles/global.css');
let css = fs.readFileSync(cssPath, 'utf8');

// Apply 24px left gap and 24px right gap for the main section, which will space the topbar and content.
css = css.replace(
  /\.app__main\s*\{[^}]+\}/,
  `.app__main { flex: 1; margin-left: calc(var(--sidebar-width) + 24px); padding-right: 24px; display: flex; flex-direction: column; height: 100vh; }`
);

// Modify header to have rounded bottom corners, since it docks to the top but has space on left and right.
css = css.replace(
  /\.header\s*\{[^}]+\}/,
  `.header {
  height: var(--header-height); margin-top: 0; padding: 0 32px; display: flex; align-items: center; justify-content: space-between;
  border: none; border-bottom: 1px solid var(--glass-border); border-radius: 0 0 24px 24px;
  background: var(--glass); backdrop-filter: saturate(180%) blur(20px); -webkit-backdrop-filter: saturate(180%) blur(20px);
  position: sticky; top: 0; z-index: 50;
}`
);

fs.writeFileSync(cssPath, css, 'utf8');
console.log('Applied gap between sidebar and main/topbar');
