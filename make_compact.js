const fs = require('fs');
const path = require('path');
const cssPath = path.join(__dirname, 'frontend/src/styles/global.css');
let css = fs.readFileSync(cssPath, 'utf8');

css = css.replace(/--sidebar-width: 260px;/, '--sidebar-width: 220px;');
css = css.replace(/--header-height: 54px;/, '--header-height: 48px;');

css = css.replace(/--radius-sm: 10px;/, '--radius-sm: 6px;');
css = css.replace(/--radius-md: 14px;/, '--radius-md: 10px;');
css = css.replace(/--radius-lg: 18px;/, '--radius-lg: 12px;');
css = css.replace(/--radius-xl: 22px;/, '--radius-xl: 16px;');

// Fix app__main gap to be 16px instead of 24px
css = css.replace(/margin-left: calc\(var\(--sidebar-width\) \+ 24px\);/, 'margin-left: calc(var(--sidebar-width) + 16px);');

// Fix app__content padding to 16px
css = css.replace(/padding: 24px 0;/, 'padding: 16px 0;');

// Fix header padding
css = css.replace(/padding: 0 32px;/, 'padding: 0 16px;');

// Fix sidebar__nav-item
css = css.replace(/padding: 12px 14px;/g, 'padding: 8px 12px;');
css = css.replace(/gap: 12px;/g, 'gap: 10px;');

// Search bar padding
css = css.replace(/padding: 10px 18px;/g, 'padding: 8px 14px;');

// Sidebar header padding
css = css.replace(/padding: 0 20px;/g, 'padding: 0 16px;');

// Compact the font sizes slightly for headers if they are too big
css = css.replace(/h1 \{ font-size: 28px;/g, 'h1 { font-size: 24px;');
css = css.replace(/h2 \{ font-size: 22px;/g, 'h2 { font-size: 20px;');
css = css.replace(/h3 \{ font-size: 18px;/g, 'h3 { font-size: 16px;');

fs.writeFileSync(cssPath, css, 'utf8');
console.log('Made components more compact');
