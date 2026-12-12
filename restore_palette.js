const fs = require('fs');
const path = require('path');
const cssPath = path.join(__dirname, 'frontend/src/styles/global.css');
let css = fs.readFileSync(cssPath, 'utf8');

const oldDark = `.dark {
  --bg-primary: #050608;
  --bg-secondary: #090B10;
  --bg-page: #050608;
  --surface-1: #101218;
  --surface-2: #171A22;
  --surface-3: #20242F;
  --glass: #101218;
  --glass-border: #2A2F3A;
  --card-border: #2A2F3A;
  --sidebar-bg: #101218;
  --sidebar-surface: #050608;
  --sidebar-border: #2A2F3A;
  --sidebar-text: #ABB2C0;
  --sidebar-text-active: #8B6CFF;
  --text-primary: #F6F7FB;
  --text-secondary: #ABB2C0;
  --text-muted: #747D8E;
  
  --accent-blue: #6EA8FF;
  --accent-blue-bg: #10213F;
  --accent-green: #35D6C4;
  --accent-green-bg: #102A1A;
  --accent-red: #EF4444;
  --accent-red-bg: #351414;
  --accent-orange: #F59E0B;
  --accent-orange-bg: #33240A;
  --accent-purple: #A58BFF;
  --accent-purple-bg: #241D49;
  --accent-platinum: #E8EBF2;
}`;

css = css.replace(/\.dark\s*\{[^}]+\}/, oldDark);

fs.writeFileSync(cssPath, css, 'utf8');
console.log('Restored Aeon Ultra Premium Design System colors');
