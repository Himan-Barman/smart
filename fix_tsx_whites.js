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
  if (filePath.endsWith('.tsx') || filePath.endsWith('.ts')) {
    let content = fs.readFileSync(filePath, 'utf8');
    let original = content;

    // Replace background: '#fff' or '#FFFFFF'
    content = content.replace(/background:\s*'(#fff|#ffffff|#FFF|#FFFFFF)'/g, "background: 'var(--surface-1)'");
    
    // Replace background: isSpecialDay ? 'rgba(..)' : '#fff'
    content = content.replace(/background:\s*isSpecialDay\s*\?\s*'([^']+)'\s*:\s*'(#fff|#FFF|#ffffff|#FFFFFF)'/g, "background: isSpecialDay ? '$1' : 'var(--surface-1)'");
    
    // Replace background: activeTab === 'current' ? '#fff' : 'transparent'
    content = content.replace(/background:\s*([a-zA-Z0-9_]+)\s*===\s*'([^']+)'\s*\?\s*'(#fff|#FFF|#ffffff|#FFFFFF)'\s*:\s*'([^']+)'/g, "background: $1 === '$2' ? 'var(--surface-1)' : '$4'");

    if (content !== original) {
      fs.writeFileSync(filePath, content, 'utf8');
      console.log('Fixed inline white backgrounds in', filePath);
    }
  }
});
