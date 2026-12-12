const fs = require('fs');
const path = require('path');

function walkDir(dir, callback) {
  fs.readdirSync(dir).forEach(f => {
    let dirPath = path.join(dir, f);
    let isDirectory = fs.statSync(dirPath).isDirectory();
    isDirectory ? walkDir(dirPath, callback) : callback(path.join(dir, f));
  });
}

const frontendSrc = path.join(__dirname, 'frontend/src');

walkDir(frontendSrc, (filePath) => {
  if (filePath.endsWith('.css')) {
    let content = fs.readFileSync(filePath, 'utf8');
    let original = content;

    // Replace background: rgba(255,255,255, >0.5) with var(--surface-1)
    content = content.replace(/background(-color)?:\s*rgba\(\s*255\s*,\s*255\s*,\s*255\s*,\s*0\.[5-9][0-9]*\)\s*(?:!important)?\s*;/gi, 'background$1: var(--surface-1);');

    // Replace background: rgba(255,255,255, 1) with var(--surface-1)
    content = content.replace(/background(-color)?:\s*rgba\(\s*255\s*,\s*255\s*,\s*255\s*,\s*1\)\s*(?:!important)?\s*;/gi, 'background$1: var(--surface-1);');

    if (content !== original) {
      fs.writeFileSync(filePath, content, 'utf8');
      console.log('Fixed rgba whites in', filePath);
    }
  }
});
