const fs = require('fs');
const path = require('path');
const dir = path.join(__dirname, 'frontend/src/api');
const files = fs.readdirSync(dir);
for (const file of files) {
  if (file.endsWith('.ts') && file !== 'index.ts' && file !== 'core.ts' && file !== 'types.ts') {
    const fullPath = path.join(dir, file);
    let content = fs.readFileSync(fullPath, 'utf8');
    // The files end with:
    //   }
    // };
    content = content.replace(/\s*\}\s*\};\s*$/, '\n};\n');
    fs.writeFileSync(fullPath, content);
    console.log('Fixed', file);
  }
}
