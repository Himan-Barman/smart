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

    // Replace background: #fff or #FFFFFF with var(--surface-1)
    content = content.replace(/background(-color)?:\s*#(?:fff|FFFFFF)(?![a-zA-Z0-9])/gi, 'background$1: var(--surface-1)');
    
    // Replace border colors that might be hardcoded to #DDE3EC or #E9EDF4 with var(--glass-border)
    content = content.replace(/border(-color)?:\s*#(?:DDE3EC|E9EDF4)(?![a-zA-Z0-9])/gi, 'border$1: var(--glass-border)');

    if (content !== original) {
      fs.writeFileSync(filePath, content, 'utf8');
      console.log('Updated', filePath);
    }
  }
});
