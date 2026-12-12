const fs = require('fs');
const path = require('path');
const tsxPath = path.join(__dirname, 'frontend/src/pages/LandingPage.tsx');

let tsxCode = fs.readFileSync(tsxPath, 'utf8');

// Replace all occurrences of Agomoni with Smart Campus
tsxCode = tsxCode.replace(/Agomoni/g, 'Smart Campus');

fs.writeFileSync(tsxPath, tsxCode, 'utf8');
console.log('Rebranded back to Smart Campus');
