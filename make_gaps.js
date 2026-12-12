const fs = require('fs');
const path = require('path');
const cssPath = path.join(__dirname, 'frontend/src/styles/global.css');
let css = fs.readFileSync(cssPath, 'utf8');

// Update .dark colors for the floating panel look
css = css.replace(/--bg-page:\s*[^;]+;/g, '--bg-page: #1A1D24;');
css = css.replace(/--sidebar-bg:\s*[^;]+;/g, '--sidebar-bg: #242731;');
css = css.replace(/--glass:\s*[^;]+;/g, '--glass: #242731;');
css = css.replace(/--surface-1:\s*[^;]+;/g, '--surface-1: #242731;');
css = css.replace(/--surface-2:\s*[^;]+;/g, '--surface-2: #242731;');
css = css.replace(/--surface-3:\s*[^;]+;/g, '--surface-3: #1A1D24;');

// Update Layout gaps
// .app__main
css = css.replace(
  /\.app__main\s*\{[^}]+\}/,
  `.app__main { flex: 1; margin-left: calc(var(--sidebar-width) + 48px); padding-right: 24px; display: flex; flex-direction: column; height: 100vh; }`
);

// .app__content
css = css.replace(
  /\.app__content\s*\{[^}]+\}/,
  `.app__content { flex: 1; padding: 24px 0; overflow-y: auto; }`
);

// .sidebar
css = css.replace(
  /\.sidebar\s*\{[^}]+\}/,
  `.sidebar {
  position: fixed; top: 24px; left: 24px; width: var(--sidebar-width); height: calc(100vh - 48px);
  background: var(--sidebar-bg); border-radius: 24px;
  display: flex; flex-direction: column; z-index: 100;
  transition: transform 0.35s cubic-bezier(0.25, 0.1, 0.25, 1);
}`
);

// .header
css = css.replace(
  /\.header\s*\{[^}]+\}/,
  `.header {
  height: var(--header-height); margin-top: 24px; padding: 0 32px; display: flex; align-items: center; justify-content: space-between;
  border: none; border-radius: 24px;
  background: var(--glass);
  position: sticky; top: 24px; z-index: 50;
}`
);

fs.writeFileSync(cssPath, css, 'utf8');
console.log('Successfully updated global.css for floating layout gaps.');
