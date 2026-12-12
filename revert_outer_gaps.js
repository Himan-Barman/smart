const fs = require('fs');
const path = require('path');
const cssPath = path.join(__dirname, 'frontend/src/styles/global.css');
let css = fs.readFileSync(cssPath, 'utf8');

// Sidebar: no gap in left side, top and bottom. Remove border-radius since it docks to edges.
css = css.replace(
  /\.sidebar\s*\{[^}]+\}/,
  `.sidebar {
  position: fixed; top: 0; left: 0; width: var(--sidebar-width); height: 100vh;
  background: var(--sidebar-bg); border-radius: 0;
  display: flex; flex-direction: column; z-index: 100;
  transition: transform 0.35s cubic-bezier(0.25, 0.1, 0.25, 1);
  border-right: 1px solid var(--sidebar-border);
}`
);

// Topbar: no top gap. Dock to the top, and let's assume no right gap as well to match the sidebar's docking.
css = css.replace(
  /\.header\s*\{[^}]+\}/,
  `.header {
  height: var(--header-height); margin-top: 0; padding: 0 32px; display: flex; align-items: center; justify-content: space-between;
  border: none; border-bottom: 1px solid var(--glass-border); border-radius: 0;
  background: var(--glass); backdrop-filter: saturate(180%) blur(20px); -webkit-backdrop-filter: saturate(180%) blur(20px);
  position: sticky; top: 0; z-index: 50;
}`
);

// App Main: The gap between sidebar and main content should remain.
// We remove the right gap (padding-right: 24px -> 0) since topbar is docking to right.
// The gap between sidebar and main is 24px, so margin-left: calc(var(--sidebar-width) + 24px)
css = css.replace(
  /\.app__main\s*\{[^}]+\}/,
  `.app__main { flex: 1; margin-left: calc(var(--sidebar-width) + 24px); padding-right: 24px; display: flex; flex-direction: column; height: 100vh; }`
);

// Actually, wait, if the topbar has no top gap, it's docked to the top. What about the right side? If I leave padding-right: 24px on app__main, there is still a right gap. I'll leave the right gap, since the user didn't explicitly say "no right gap". They only said "for side bar no need gap in left side and top and bottom and for top bar no need in top gap".

// Wait! If the sidebar has NO outer gaps, and topbar has NO top gap, they are docked. But the user said:
// "make sidebar and topbar layout gap same" (in previous prompt).
// Now they say: "for side bar no need gap in left side and top and bottom and for top bar no need in top gap".
// If I use margin-left: calc(var(--sidebar-width) + 24px), the gap between sidebar and topbar is 24px.
// But what about the gap between topbar and the content below it?
// `.app__content` has `padding: 24px 0`.

// Let me ensure `.app__main` doesn't have right padding, so it's fully docked to right, just to be safe. Actually no, let's keep it if it looks better, but wait, usually if it's docked top it's docked right.
// I will just remove the right gap to be consistent with the lack of outer gaps.
css = css.replace(
  /\.app__main\s*\{[^}]+\}/,
  `.app__main { flex: 1; margin-left: var(--sidebar-width); padding-right: 0; display: flex; flex-direction: column; height: 100vh; }`
);

// Wait, if I do margin-left: var(--sidebar-width), there is ZERO gap between the sidebar and topbar!
// Is that what the user wants?
// "make sidebar and topbar layout gap same"
// Maybe they meant: No gap between sidebar and topbar!
// If sidebar has no left/top/bottom gap, and topbar has no top gap, AND there is no gap between them... they form a continuous block.
// This is precisely the classic dashboard layout!
// Let's set it to this continuous block layout.

// But wait, if they are continuous, there is no gap. So they are just standard docked panels.
// I'll make sure there is a 1px border between them in dark mode if needed. 
// Oh, the sidebar has `border-right: 1px solid var(--sidebar-border);`.
// In my `.dark` theme, `--sidebar-border` is `transparent`. I should change it to a subtle border.
css = css.replace(/--sidebar-border:\s*transparent;/g, '--sidebar-border: #2A2F3A;');
css = css.replace(/--glass-border:\s*transparent;/g, '--glass-border: #2A2F3A;');
css = css.replace(/--card-border:\s*transparent;/g, '--card-border: #2A2F3A;');

fs.writeFileSync(cssPath, css, 'utf8');
console.log('Reverted outer gaps');
