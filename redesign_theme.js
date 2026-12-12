const fs = require('fs');
const path = require('path');

const globalCssPath = path.join(__dirname, 'frontend/src/styles/global.css');
let css = fs.readFileSync(globalCssPath, 'utf8');

// Replace .dark block
const darkRegex = /\.dark\s*\{[^}]+\}/;
const newDark = `.dark {
  --bg-primary: #1E2025;
  --bg-secondary: #1A1C23;
  --bg-page: #1E2025;
  --surface-1: #242730;
  --surface-2: #242730;
  --surface-3: #1A1C23;
  --glass: #1A1C23;
  --glass-border: transparent;
  --card-border: transparent;
  --sidebar-bg: #1A1C23;
  --sidebar-surface: #242730;
  --sidebar-border: transparent;
  --sidebar-text: #8F94A1;
  --sidebar-text-active: #FF3B3B;
  --text-primary: #FFFFFF;
  --text-secondary: #8F94A1;
  --text-muted: #8F94A1;
  
  --accent-blue: #3B82F6;
  --accent-blue-bg: rgba(59, 130, 246, 0.15);
  --accent-green: #4ADE80;
  --accent-green-bg: rgba(74, 222, 128, 0.15);
  --accent-red: #FF3B3B;
  --accent-red-bg: rgba(255, 59, 59, 0.15);
  --accent-orange: #F5C643;
  --accent-orange-bg: rgba(245, 198, 67, 0.15);
  --accent-purple: #8B5CF6;
  --accent-purple-bg: rgba(139, 92, 246, 0.15);
  --accent-platinum: #E5E7EB;
}`;
css = css.replace(darkRegex, newDark);

// Replace Sidebar Nav styles for dark mode matching the image
// (we will add a body.dark selector for these to override light mode gracefully, or just change them for both)

// Let's modify sidebar__nav-item directly since it's cleaner.
const navItemRegex = /\.sidebar__nav-item\s*\{[^}]+\}/;
const navItemNew = `.sidebar__nav-item {
  width: 100%; display: flex; align-items: center; gap: 12px; padding: 12px 14px;
  border: none; background: transparent;
  color: var(--sidebar-text); cursor: pointer; font-size: 13px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px;
  font-family: var(--font-body); transition: all 0.2s ease; position: relative; text-align: left;
}`;
css = css.replace(navItemRegex, navItemNew);

const navItemHoverRegex = /\.sidebar__nav-item:hover\s*\{[^}]+\}/;
const navItemHoverNew = `.sidebar__nav-item:hover {
  color: var(--text-primary);
}`;
css = css.replace(navItemHoverRegex, navItemHoverNew);

const navItemActiveRegex = /\.sidebar__nav-item--active\s*\{[^}]+\}/;
const navItemActiveNew = `.sidebar__nav-item--active {
  color: var(--sidebar-text-active);
}`;
css = css.replace(navItemActiveRegex, navItemActiveNew);

const navIndicatorRegex = /\.sidebar__nav-indicator\s*\{[^}]+\}/;
const navIndicatorNew = `.sidebar__nav-indicator {
  position: absolute; right: -12px; top: 0px; bottom: 0px;
  width: 3px; background: var(--sidebar-text-active); border-radius: 4px 0 0 4px;
}`;
css = css.replace(navIndicatorRegex, navIndicatorNew);

const navIconRegex = /\.sidebar__nav-icon\s*\{[^}]+\}/;
const navIconNew = `.sidebar__nav-icon {
  width: 24px; height: 24px;
  display: flex; align-items: center; justify-content: center;
  font-size: 18px; flex-shrink: 0;
  color: currentColor;
  background: transparent;
  transition: inherit;
}`;
css = css.replace(navIconRegex, navIconNew);

// Remove the hover icon background
css = css.replace(/\.sidebar__nav-item:hover \.sidebar__nav-icon\s*\{[^}]+\}/, '.sidebar__nav-item:hover .sidebar__nav-icon { color: var(--text-primary); }');
// Remove active icon background
css = css.replace(/\.sidebar__nav-item--active \.sidebar__nav-icon\s*\{[^}]+\}/, '.sidebar__nav-item--active .sidebar__nav-icon { color: var(--sidebar-text-active); }');


// Also for search bar to be perfectly rounded pill
const searchRegex = /\.header__search\s*\{[^}]+\}/;
const searchNew = `.header__search {
  display: flex; align-items: center; gap: 8px; padding: 10px 18px;
  background: var(--surface-3); border-radius: 20px; border: 1px solid var(--glass-border);
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  width: 280px;
}`;
css = css.replace(searchRegex, searchNew);

fs.writeFileSync(globalCssPath, css, 'utf8');
console.log('Successfully updated global.css for new Dark theme.');
