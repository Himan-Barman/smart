const fs = require('fs');
const path = require('path');

const tsxPath = path.join(__dirname, 'frontend/src/pages/LandingPage.tsx');
const cssPath = path.join(__dirname, 'frontend/src/styles/landing.css');

const tsxContent = `
import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight, Bell, CalendarDays, CheckCircle, DoorOpen,
  GraduationCap, LockKeyhole, QrCode, ShieldCheck, Users,
  Zap, Database, Smartphone, Globe, ChevronRight
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const useScrollReveal = () => {
  const [isVisible, setIsVisible] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.unobserve(entry.target);
        }
      },
      { threshold: 0.1, rootMargin: '0px 0px -50px 0px' }
    );
    if (ref.current) {
      observer.observe(ref.current);
    }
    return () => observer.disconnect();
  }, []);

  return { ref, isVisible };
};

const RevealSection: React.FC<{ children: React.ReactNode; className?: string; delay?: number }> = ({ children, className = '', delay = 0 }) => {
  const { ref, isVisible } = useScrollReveal();
  return (
    <div
      ref={ref}
      className={\`reveal-section \${isVisible ? 'is-visible' : ''} \${className}\`}
      style={{ transitionDelay: \`\${delay}ms\` }}
    >
      {children}
    </div>
  );
};

const featureItems = [
  { icon: <CalendarDays size={24} />, title: 'Live Academic Operations', copy: 'Schedules, departments, semesters, rooms, and calendar data stay connected across every role in real-time.' },
  { icon: <QrCode size={24} />, title: 'Smart Attendance', copy: 'QR-based and manual attendance records map directly back to department, semester, subject, faculty, and schedule.' },
  { icon: <Bell size={24} />, title: 'Targeted Communication', copy: 'Admins and faculty publish notices instantly to exact target groups: specific students, teachers, departments, or semesters.' },
  { icon: <Zap size={24} />, title: 'Real-time Analytics', copy: 'Generate comprehensive reports and insights instantly for management review and performance tracking.' },
  { icon: <Database size={24} />, title: 'Unified Data Core', copy: 'A single source of truth for all campus information, eliminating silos and synchronizing workflows automatically.' },
  { icon: <Smartphone size={24} />, title: 'Mobile Optimized', copy: 'Every dashboard and interface is rigorously tested to perform flawlessly on phones and tablets.' },
];

const stats = [
  { value: '10x', label: 'Faster Operations' },
  { value: '99.9%', label: 'Uptime Reliability' },
  { value: '0', label: 'Data Silos' },
  { value: '100%', label: 'Role Security' },
];

const LandingPage: React.FC = () => {
  const { setAuthStep } = useAuth();

  const scrollTo = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="landing-page">
      <header className="landing-nav" aria-label="Public navigation">
        <button className="landing-brand" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} type="button">
          <span className="landing-brand__mark"><GraduationCap size={20} /></span>
          <span>
            <strong>Agomoni</strong>
          </span>
        </button>
        <nav className="landing-nav__links" aria-label="Landing sections">
          <button onClick={() => scrollTo('features')} type="button">Platform</button>
          <button onClick={() => scrollTo('roles')} type="button">Roles</button>
          <button onClick={() => scrollTo('security')} type="button">Security</button>
        </nav>
        <button className="landing-nav__login" onClick={() => setAuthStep('login')} type="button">
          Access Portal
          <ArrowRight size={16} />
        </button>
      </header>

      <main>
        {/* HERO SECTION */}
        <section className="landing-hero">
          <div className="landing-hero__content">
            <RevealSection>
              <span className="landing-eyebrow"><ShieldCheck size={16} /> Agomoni Ultra Premium</span>
            </RevealSection>
            
            <RevealSection delay={100}>
              <h1>The Intelligent OS<br />for Modern Campuses.</h1>
            </RevealSection>
            
            <RevealSection delay={200}>
              <p>
                A secure, beautifully designed university management platform that unifies students, 
                faculty, and administrators into one synchronized ecosystem.
              </p>
            </RevealSection>

            <RevealSection delay={300}>
              <div className="landing-hero__actions">
                <button className="landing-btn landing-btn--primary" onClick={() => setAuthStep('login')} type="button">
                  Enter Workspace
                  <ArrowRight size={18} />
                </button>
                <button className="landing-btn landing-btn--secondary" onClick={() => setAuthStep('signup')} type="button">
                  Request Access
                </button>
              </div>
            </RevealSection>

            <RevealSection delay={400}>
              <div className="landing-hero__facts">
                <span><CheckCircle size={15} /> End-to-end encryption</span>
                <span><CheckCircle size={15} /> Real-time sync</span>
                <span><CheckCircle size={15} /> Role-based access control</span>
              </div>
            </RevealSection>
          </div>
        </section>

        {/* METRICS SECTION */}
        <section className="landing-metrics">
          <RevealSection className="landing-metrics__grid">
            {stats.map((stat, i) => (
              <div key={i} className="landing-metric-card">
                <h3>{stat.value}</h3>
                <p>{stat.label}</p>
              </div>
            ))}
          </RevealSection>
        </section>

        {/* FEATURES GRID */}
        <section className="landing-band" id="features">
          <RevealSection className="landing-band__head">
            <span>Platform Capabilities</span>
            <h2>Everything you need to run a digital campus smoothly.</h2>
          </RevealSection>
          <div className="landing-feature-grid">
            {featureItems.map((item, i) => (
              <RevealSection key={item.title} delay={i * 100}>
                <article className="landing-feature">
                  <div className="landing-feature__icon">{item.icon}</div>
                  <h3>{item.title}</h3>
                  <p>{item.copy}</p>
                </article>
              </RevealSection>
            ))}
          </div>
        </section>

        {/* DEEP DIVE SECTION */}
        <section className="landing-deepdive">
          <div className="landing-deepdive__inner">
            <RevealSection className="landing-deepdive__text">
              <span>Intelligent Architecture</span>
              <h2>Flawless design meets uncompromising performance.</h2>
              <p>Built on a modern technology stack, Agomoni ensures that complex operations like scheduling conflicts, attendance tracking, and grading analytics are processed instantly without breaking a sweat.</p>
              <ul>
                <li><CheckCircle size={18} /> Automated timetable conflict resolution</li>
                <li><CheckCircle size={18} /> High-frequency QR attendance streaming</li>
                <li><CheckCircle size={18} /> Cloud-native horizontal scaling</li>
              </ul>
            </RevealSection>
            <RevealSection className="landing-deepdive__visual" delay={200}>
              <div className="landing-mockup">
                 <div className="mockup-header">
                    <div className="mockup-dots"><span></span><span></span><span></span></div>
                 </div>
                 <div className="mockup-body">
                    <div className="mockup-line w-3-4"></div>
                    <div className="mockup-line w-1-2"></div>
                    <div className="mockup-line w-full"></div>
                    <div className="mockup-block"></div>
                 </div>
              </div>
            </RevealSection>
          </div>
        </section>

        {/* ROLES SECTION */}
        <section className="landing-split" id="roles">
          <RevealSection>
            <span className="landing-section-kicker">Role Based Ecosystem</span>
            <h2>Personalized dashboards for every single user.</h2>
            <p>
              Agomoni dynamically adapts its entire interface based on who logs in. 
              Data is strictly scoped so users only see exactly what they need to execute their daily tasks efficiently.
            </p>
          </RevealSection>
          <div className="landing-role-list">
            {[
              { label: 'Students', text: 'View schedules, submit assignments, track attendance, and receive instant department notices.', icon: <Users size={20}/> },
              { label: 'Faculty', text: 'Manage class routines, execute QR attendance sessions, grade students, and book rooms.', icon: <GraduationCap size={20}/> },
              { label: 'Admins', text: 'Global oversight of users, departments, schedules, and advanced audit capabilities.', icon: <ShieldCheck size={20}/> },
            ].map((role, i) => (
              <RevealSection key={role.label} delay={i * 150}>
                <article className="landing-role">
                  <span className="landing-role__icon">{role.icon}</span>
                  <div>
                    <h3>{role.label}</h3>
                    <p>{role.text}</p>
                  </div>
                </article>
              </RevealSection>
            ))}
          </div>
        </section>

        {/* SECURITY */}
        <section className="landing-security" id="security">
          <RevealSection className="landing-band__head">
            <span>Enterprise Security</span>
            <h2>Your institution's data is locked down.</h2>
          </RevealSection>
          <div className="landing-feature-grid">
            {[
              { icon: <LockKeyhole size={24}/>, title: 'Persistent Secure Sessions', text: 'Access tokens stay in memory while refresh tokens remain protected in HttpOnly cookies.' },
              { icon: <ShieldCheck size={24}/>, title: 'Admin-Approved Accounts', text: 'Only users added by administration can complete signup and access campus services.' },
              { icon: <Globe size={24}/>, title: 'Global Edge Network', text: 'Hosted on top-tier infrastructure ensuring fast delivery and DDoS protection globally.' },
            ].map((sec, i) => (
              <RevealSection key={sec.title} delay={i * 100}>
                <div className="landing-security__item">
                  {sec.icon}
                  <h3>{sec.title}</h3>
                  <p>{sec.text}</p>
                </div>
              </RevealSection>
            ))}
          </div>
        </section>

        {/* CTA FOOTER */}
        <section className="landing-cta">
          <RevealSection className="landing-cta__content">
            <h2>Ready to transform your institution?</h2>
            <p>Join the next generation of academic management. Secure, lightning fast, and beautifully designed.</p>
            <button className="landing-btn landing-btn--primary" onClick={() => setAuthStep('login')} type="button">
              Access the Portal Now
            </button>
          </RevealSection>
        </section>
      </main>
    </div>
  );
};

export default LandingPage;
`;

const cssContent = `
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

/* Reveal Animations */
.reveal-section {
  opacity: 0;
  transform: translateY(30px);
  transition: opacity 0.8s cubic-bezier(0.16, 1, 0.3, 1), transform 0.8s cubic-bezier(0.16, 1, 0.3, 1);
}
.reveal-section.is-visible {
  opacity: 1;
  transform: translateY(0);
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
.landing-nav__links button {
  background: none; border: none; cursor: pointer;
  color: rgba(255, 255, 255, 0.7); font-size: 14px; font-weight: 600; text-decoration: none; transition: color 0.3s ease; 
}
.landing-nav__links button:hover { color: #fff; }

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

.landing-hero__actions { display: flex; align-items: center; gap: 16px; justify-content: center; width: 100%; }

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
  display: flex; align-items: center; justify-content: center; flex-wrap: wrap; gap: 24px; margin-top: 48px;
  color: rgba(255, 255, 255, 0.5); font-size: 14px; font-weight: 600;
}
.landing-hero__facts span { display: flex; align-items: center; gap: 8px; }

/* Metrics */
.landing-metrics {
  padding: 60px 24px; width: min(1200px, 100%); margin: 0 auto; z-index: 10; position: relative;
}
.landing-metrics__grid {
  display: grid; grid-template-columns: repeat(4, 1fr); gap: 24px;
  background: rgba(16, 18, 24, 0.4); border: 1px solid rgba(255, 255, 255, 0.05);
  border-radius: 24px; padding: 40px; backdrop-filter: blur(20px);
}
.landing-metric-card { text-align: center; }
.landing-metric-card h3 { font-size: 42px; font-weight: 800; color: #fff; margin-bottom: 8px; }
.landing-metric-card p { font-size: 14px; color: rgba(255, 255, 255, 0.6); font-weight: 600; text-transform: uppercase; letter-spacing: 1px; }

/* Sections */
.landing-band, .landing-split, .landing-security, .landing-deepdive, .landing-cta {
  width: min(1200px, calc(100% - 48px)); margin: 0 auto; padding: 100px 0; position: relative; z-index: 10;
}

.landing-band__head { text-align: center; max-width: 600px; margin: 0 auto 60px; }
.landing-section-kicker, .landing-band__head span, .landing-deepdive__text span { color: #8B6CFF; font-size: 14px; font-weight: 700; text-transform: uppercase; letter-spacing: 1px; }

.landing-band__head h2, .landing-split h2, .landing-deepdive__text h2 {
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

/* Deep Dive */
.landing-deepdive__inner {
  display: grid; grid-template-columns: 1fr 1fr; gap: 60px; align-items: center;
  background: rgba(16, 18, 24, 0.4); border: 1px solid rgba(255, 255, 255, 0.05);
  border-radius: 32px; padding: 60px; backdrop-filter: blur(20px);
}
.landing-deepdive__text p { color: rgba(255, 255, 255, 0.6); font-size: 18px; line-height: 1.6; margin: 24px 0; }
.landing-deepdive__text ul { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 16px; }
.landing-deepdive__text li { display: flex; align-items: center; gap: 12px; color: #fff; font-size: 16px; font-weight: 600; }
.landing-deepdive__text li svg { color: #20C7B4; }

.landing-mockup {
  background: #101218; border: 1px solid rgba(255, 255, 255, 0.08); border-radius: 16px;
  overflow: hidden; box-shadow: 0 20px 40px rgba(0, 0, 0, 0.5); width: 100%; aspect-ratio: 4/3;
  display: flex; flex-direction: column;
}
.mockup-header { background: #1A1C23; height: 40px; display: flex; align-items: center; padding: 0 16px; border-bottom: 1px solid rgba(255,255,255,0.05); }
.mockup-dots { display: flex; gap: 6px; }
.mockup-dots span { width: 10px; height: 10px; border-radius: 50%; background: rgba(255,255,255,0.2); }
.mockup-body { padding: 24px; flex: 1; display: flex; flex-direction: column; gap: 16px; }
.mockup-line { height: 12px; border-radius: 6px; background: rgba(255,255,255,0.05); }
.w-3-4 { width: 75%; }
.w-1-2 { width: 50%; }
.w-full { width: 100%; }
.mockup-block { flex: 1; border-radius: 12px; background: rgba(139, 108, 255, 0.1); border: 1px solid rgba(139, 108, 255, 0.2); margin-top: 16px; }

/* Split Section */
.landing-split { display: grid; grid-template-columns: 1fr 1fr; gap: 60px; align-items: center; }
.landing-split > div:first-child p { color: rgba(255, 255, 255, 0.6); font-size: 18px; line-height: 1.6; margin-top: 24px; }

.landing-role-list { display: flex; flex-direction: column; gap: 16px; }
.landing-role {
  background: rgba(16, 18, 24, 0.4); border: 1px solid rgba(255, 255, 255, 0.05); border-radius: 20px;
  padding: 24px; display: flex; gap: 20px; transition: all 0.3s ease;
}
.landing-role:hover { background: rgba(255, 255, 255, 0.03); border-color: rgba(255, 255, 255, 0.1); }
.landing-role__icon {
  width: 48px; height: 48px; border-radius: 14px; background: #8B6CFF; color: #fff;
  display: flex; align-items: center; justify-content: center; flex-shrink: 0;
}
.landing-role h3 { color: #fff; font-size: 18px; font-weight: 700; margin-bottom: 8px; }
.landing-role p { color: rgba(255, 255, 255, 0.6); font-size: 14px; line-height: 1.5; }

/* Security */
.landing-security__item {
  background: rgba(16, 18, 24, 0.4); border: 1px solid rgba(255, 255, 255, 0.05); border-radius: 20px;
  padding: 32px; display: flex; flex-direction: column; gap: 20px; transition: all 0.3s ease;
}
.landing-security__item:hover { transform: translateY(-4px); background: rgba(255, 255, 255, 0.03); border-color: rgba(79, 140, 255, 0.3); }
.landing-security__item > svg { color: #4F8CFF; }
.landing-security__item h3 { color: #fff; font-size: 18px; font-weight: 700; }
.landing-security__item p { color: rgba(255, 255, 255, 0.6); font-size: 14px; line-height: 1.6; }

/* CTA Footer */
.landing-cta { padding: 120px 0; text-align: center; }
.landing-cta__content { max-width: 600px; margin: 0 auto; display: flex; flex-direction: column; align-items: center; }
.landing-cta__content h2 { font-size: 48px; font-weight: 800; letter-spacing: -1px; margin-bottom: 24px; background: linear-gradient(180deg, #FFFFFF 0%, rgba(255, 255, 255, 0.7) 100%); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
.landing-cta__content p { font-size: 18px; color: rgba(255, 255, 255, 0.6); margin-bottom: 40px; }

@media (max-width: 900px) {
  .landing-hero h1 { font-size: 48px; }
  .landing-metrics__grid { grid-template-columns: 1fr 1fr; }
  .landing-split { grid-template-columns: 1fr; }
  .landing-deepdive__inner { grid-template-columns: 1fr; padding: 32px; }
  .landing-feature-grid, .landing-security .landing-feature-grid { grid-template-columns: 1fr; }
  .landing-hero__facts { flex-direction: column; gap: 12px; }
  .landing-nav__links { display: none; }
}
`;

fs.writeFileSync(tsxPath, tsxContent, 'utf8');
fs.writeFileSync(cssPath, cssContent, 'utf8');
console.log('Built comprehensive landing page');
