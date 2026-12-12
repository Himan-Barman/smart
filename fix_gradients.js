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

    // Replace any background containing linear-gradient and a bright white color with var(--surface-1)
    // Matches across multiple lines up to the semicolon
    const regex = /background:\s*[^;]*?linear-gradient[^;]*?(?:#fff|#FFFFFF|rgba\(\s*255\s*,\s*255\s*,\s*255\s*,\s*0\.[789]|rgba\(\s*255\s*,\s*255\s*,\s*255\s*\))[^;]*?;/gi;
    
    content = content.replace(regex, 'background: var(--surface-1);');

    // Also replace direct backgrounds that might have been missed, like background: #FFFFFF !important;
    content = content.replace(/background:\s*#(?:fff|FFFFFF)\s*!important\s*;/gi, 'background: var(--surface-1) !important;');

    if (content !== original) {
      fs.writeFileSync(filePath, content, 'utf8');
      console.log('Fixed gradients in', filePath);
    }
  }
});
