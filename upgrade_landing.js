const fs = require('fs');
const path = require('path');

// 1. Rewrite landing.css entirely
const cssPath = path.join(__dirname, 'frontend/src/styles/landing.css');
const premiumCSS = `
/* Premium Dark Landing Page - Aeon Design System */
.landing-page {
  min-height: 100vh;
  background: #050608;
  color: #F6F7FB;
  font-family: var(--font-body, 'Manrope', sans-serif);
  overflow-x: hidden;
  position: relative;
}

/* Background Glow Effects */
.landing-page::before {
  content: ''; position: absolute; top: -10%; left: -10%; width: 40%; height: 50vh;
  background: radial-gradient(circle, rgba(139, 108, 255, 0.15) 0%, transparent 70%);
  filter: blur(80px); pointer-events: none; z-index: 0;
}

.landing-page::after {
  content: ''; position: absolute; top: 40%; right: -10%; width: 50%; height: 60vh;
  background: radial-gradient(circle, rgba(79, 140, 255, 0.1) 0%, transparent 60%);
  filter: blur(100px); pointer-events: none; z-index: 0;
}

/* Navbar */
.landing-nav {
  width: min(1200px, calc(100% - 48px));
  height: 64px; position: fixed; top: 24px; left: 50%; z-index: 50;
  display: flex; align-items: center; justify-content: space-between;
  padding: 0 24px; border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 100px; background: rgba(16, 18, 24, 0.6);
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.4);
  backdrop-filter: blur(24px); -webkit-backdrop-filter: blur(24px);
  transform: translateX(-50%);
}

.landing-brand {
  display: flex; align-items: center; gap: 12px; border: 0;
  background: transparent; color: #fff; cursor: pointer;
}

.landing-brand__mark {
  width: 36px; height: 36px; display: inline-flex; align-items: center; justify-content: center;
  border-radius: 10px; background: linear-gradient(135deg, #8B6CFF 0%, #4F8CFF 100%);
  color: #fff; box-shadow: 0 4px 12px rgba(139, 108, 255, 0.3);
}

.landing-brand strong { font-size: 18px; font-weight: 800; letter-spacing: -0.5px; }
.landing-brand small { display: none; }

.landing-nav__links { display: flex; align-items: center; gap: 32px; }
.landing-nav__links a { color: rgba(255, 255, 255, 0.7); font-size: 14px; font-weight: 600; text-decoration: none; transition: color 0.3s ease; }
.landing-nav__links a:hover { color: #fff; }

.landing-nav__login {
  height: 40px; padding: 0 20px; border-radius: 100px;
  background: #fff; color: #050608; font-size: 14px; font-weight: 700;
  border: none; cursor: pointer; display: flex; align-items: center; gap: 8px; transition: all 0.3s ease;
}
.landing-nav__login:hover { transform: translateY(-2px); box-shadow: 0 4px 12px rgba(255, 255, 255, 0.2); }

/* Hero Section */
.landing-hero {
  min-height: 100vh; position: relative; display: flex; align-items: center; justify-content: center;
  text-align: center; padding-top: 80px; z-index: 10;
}

.landing-hero__content { max-width: 800px; padding: 0 24px; display: flex; flex-direction: column; align-items: center; }

.landing-eyebrow {
  display: inline-flex; align-items: center; gap: 8px; padding: 6px 16px; border-radius: 100px;
  background: rgba(139, 108, 255, 0.1); border: 1px solid rgba(139, 108, 255, 0.2);
  color: #8B6CFF; font-size: 13px; font-weight: 700; margin-bottom: 24px;
}

.landing-hero h1 {
  font-size: 72px; font-weight: 800; line-height: 1.1; letter-spacing: -2px; margin-bottom: 24px;
  background: linear-gradient(180deg, #FFFFFF 0%, rgba(255, 255, 255, 0.6) 100%);
  -webkit-background-clip: text; -webkit-text-fill-color: transparent;
}

.landing-hero p {
  font-size: 20px; color: rgba(255, 255, 255, 0.6); line-height: 1.6; max-width: 600px; margin-bottom: 40px;
}

.landing-hero__actions { display: flex; align-items: center; gap: 16px; }

.landing-btn {
  height: 56px; padding: 0 32px; border-radius: 100px; font-size: 16px; font-weight: 700;
  display: inline-flex; align-items: center; justify-content: center; gap: 10px;
  border: none; cursor: pointer; transition: all 0.3s ease;
}

.landing-btn--primary { background: #8B6CFF; color: #fff; box-shadow: 0 8px 24px rgba(139, 108, 255, 0.4); }
.landing-btn--primary:hover { transform: translateY(-2px); box-shadow: 0 12px 32px rgba(139, 108, 255, 0.5); }
.landing-btn--secondary { background: rgba(255, 255, 255, 0.05); border: 1px solid rgba(255, 255, 255, 0.1); color: #fff; }
.landing-btn--secondary:hover { background: rgba(255, 255, 255, 0.1); }

.landing-hero__facts {
  display: flex; align-items: center; gap: 24px; margin-top: 48px;
  color: rgba(255, 255, 255, 0.5); font-size: 14px; font-weight: 600;
}
.landing-hero__facts span { display: flex; align-items: center; gap: 8px; }

/* Sections */
.landing-band, .landing-split, .landing-security {
  width: min(1200px, calc(100% - 48px)); margin: 0 auto; padding: 100px 0; position: relative; z-index: 10;
}

.landing-band__head { text-align: center; max-width: 600px; margin: 0 auto 60px; }
.landing-section-kicker, .landing-band__head span { color: #8B6CFF; font-size: 14px; font-weight: 700; text-transform: uppercase; letter-spacing: 1px; }

.landing-band__head h2, .landing-split h2 {
  font-size: 42px; font-weight: 800; letter-spacing: -1px; margin-top: 16px;
  background: linear-gradient(180deg, #FFFFFF 0%, rgba(255, 255, 255, 0.7) 100%);
  -webkit-background-clip: text; -webkit-text-fill-color: transparent;
}

.landing-feature-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 24px; }
.landing-feature {
  background: rgba(16, 18, 24, 0.4); border: 1px solid rgba(255, 255, 255, 0.05); border-radius: 24px;
  padding: 40px 32px; transition: all 0.3s ease; backdrop-filter: blur(20px);
}
.landing-feature:hover {
  transform: translateY(-8px); background: rgba(255, 255, 255, 0.03); border-color: rgba(139, 108, 255, 0.3);
  box-shadow: 0 20px 40px rgba(0, 0, 0, 0.4), inset 0 0 0 1px rgba(139, 108, 255, 0.1);
}

.landing-feature__icon {
  width: 56px; height: 56px; border-radius: 16px; background: rgba(139, 108, 255, 0.1); color: #8B6CFF;
  display: flex; align-items: center; justify-content: center; margin-bottom: 24px;
}
.landing-feature h3 { font-size: 20px; font-weight: 700; color: #fff; margin-bottom: 12px; }
.landing-feature p { color: rgba(255, 255, 255, 0.6); font-size: 15px; line-height: 1.6; }

/* Split Section */
.landing-split { display: grid; grid-template-columns: 1fr 1fr; gap: 60px; align-items: center; }
.landing-split > div:first-child p { color: rgba(255, 255, 255, 0.6); font-size: 18px; line-height: 1.6; margin-top: 24px; }

.landing-role-list { display: flex; flex-direction: column; gap: 16px; }
.landing-role {
  background: rgba(16, 18, 24, 0.4); border: 1px solid rgba(255, 255, 255, 0.05); border-radius: 20px;
  padding: 24px; display: flex; gap: 20px; transition: all 0.3s ease;
}
.landing-role:hover { background: rgba(255, 255, 255, 0.03); border-color: rgba(255, 255, 255, 0.1); }
.landing-role > span {
  width: 48px; height: 48px; border-radius: 14px; background: #8B6CFF; color: #fff;
  display: flex; align-items: center; justify-content: center; font-size: 20px; font-weight: 800; flex-shrink: 0;
}
.landing-role h3 { color: #fff; font-size: 18px; font-weight: 700; margin-bottom: 8px; }
.landing-role p { color: rgba(255, 255, 255, 0.6); font-size: 14px; line-height: 1.5; }

/* Security */
.landing-security { display: grid; grid-template-columns: repeat(3, 1fr); gap: 24px; padding-bottom: 100px; }
.landing-security__item {
  background: rgba(16, 18, 24, 0.4); border: 1px solid rgba(255, 255, 255, 0.05); border-radius: 20px;
  padding: 32px; display: flex; flex-direction: column; gap: 20px;
}
.landing-security__item > svg { color: #4F8CFF; width: 32px; height: 32px; }
.landing-security__item h3 { color: #fff; font-size: 18px; font-weight: 700; }
.landing-security__item p { color: rgba(255, 255, 255, 0.6); font-size: 14px; line-height: 1.6; }

@media (max-width: 900px) {
  .landing-hero h1 { font-size: 48px; }
  .landing-split { grid-template-columns: 1fr; }
  .landing-feature-grid, .landing-security { grid-template-columns: 1fr; }
  .landing-hero__facts { flex-direction: column; gap: 12px; align-items: flex-start; }
  .landing-nav__links { display: none; }
}
`;
fs.writeFileSync(cssPath, premiumCSS, 'utf8');
console.log('Updated landing.css');

// 2. Modify LandingPage.tsx to remove heroImage background style and clean up the structure slightly if needed.
const tsxPath = path.join(__dirname, 'frontend/src/pages/LandingPage.tsx');
let tsxCode = fs.readFileSync(tsxPath, 'utf8');

// Remove backgroundImage style from landing-hero
tsxCode = tsxCode.replace(/style=\{\{\s*backgroundImage:\s*`url\(\$\{heroImage\}\)`\s*\}\}/, '');
// Remove the <div className="landing-hero__shade" />
tsxCode = tsxCode.replace(/<div className="landing-hero__shade" \/>/, '');

fs.writeFileSync(tsxPath, tsxCode, 'utf8');
console.log('Updated LandingPage.tsx');
