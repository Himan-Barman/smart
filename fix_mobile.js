const fs = require('fs');
const path = require('path');
const cssPath = path.join(__dirname, 'frontend/src/styles/global.css');
let css = fs.readFileSync(cssPath, 'utf8');

// Fix the mobile sidebar transform to account for the 24px left offset
css = css.replace(
  /\.sidebar\s*\{\s*transform:\s*translateX\(-100%\);/g,
  '.sidebar { transform: translateX(calc(-100% - 24px));'
);

// Also fix app__main mobile padding so it matches the right side
css = css.replace(
  /\.app__main\s*\{\s*margin-left:\s*0;\s*\}/g,
  '.app__main { margin-left: 0; padding-left: 24px; }'
);

fs.writeFileSync(cssPath, css, 'utf8');
console.log('Fixed mobile layout for floating sidebar');
