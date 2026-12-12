const fs = require('fs');
const path = require('path');

// 1. Update Sidebar.tsx icons
const sidebarPath = path.join(__dirname, 'frontend/src/components/Sidebar.tsx');
let sidebarCode = fs.readFileSync(sidebarPath, 'utf8');
sidebarCode = sidebarCode.replace(/size=\{20\}/g, 'size={16}');
fs.writeFileSync(sidebarPath, sidebarCode, 'utf8');
console.log('Made sidebar icons smaller in Sidebar.tsx');

// 2. Update global.css layout
const cssPath = path.join(__dirname, 'frontend/src/styles/global.css');
let css = fs.readFileSync(cssPath, 'utf8');

// Sidebar nav item compactness
css = css.replace(
  /\.sidebar__nav-item\s*\{[^}]+\}/,
  `.sidebar__nav-item {
  width: 100%; display: flex; align-items: center; gap: 10px; padding: 6px 12px;
  border: none; background: transparent;
  color: var(--sidebar-text); cursor: pointer; font-size: 12px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px;
  font-family: var(--font-body); transition: all 0.2s ease; position: relative; text-align: left;
}`
);

// Sidebar nav icon compactness
css = css.replace(
  /\.sidebar__nav-icon\s*\{[^}]+\}/,
  `.sidebar__nav-icon {
  width: 20px; height: 20px;
  display: flex; align-items: center; justify-content: center;
  flex-shrink: 0;
  color: currentColor;
  background: transparent;
  transition: inherit;
}`
);

// Remove border-bottom from sidebar header
css = css.replace(
  /border-bottom: 1px solid var\(--glass-border\);/g,
  'border-bottom: none;'
);

// Also remove border-bottom from .header specifically if it wasn't caught
css = css.replace(
  /\.header\s*\{[^}]+\}/,
  `.header {
  height: var(--header-height); margin-top: 0; padding: 0 32px; display: flex; align-items: center; justify-content: space-between;
  border: none; border-radius: 0;
  background: var(--glass); backdrop-filter: saturate(180%) blur(20px); -webkit-backdrop-filter: saturate(180%) blur(20px);
  position: sticky; top: 0; z-index: 50;
}`
);

fs.writeFileSync(cssPath, css, 'utf8');
console.log('Made sidebar text compact and removed borders');
