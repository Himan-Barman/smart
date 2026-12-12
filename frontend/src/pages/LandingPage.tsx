import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  GraduationCap,
  QrCode,
  ShieldCheck,
  Users,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { DEMO_ENABLED } from "../config/features";
import campusImage from "../assets/landing-campus-hero.jpg";
import CampusMark from "../components/CampusMark";

const services = [
  {
    Icon: CalendarDays,
    title: "Your day, planned.",
    copy: "Find your classes, rooms, and academic calendar in one place.",
  },
  {
    Icon: QrCode,
    title: "Every class counts.",
    copy: "Check in to class and keep track of your attendance.",
  },
  {
    Icon: BookOpen,
    title: "Stay in the know.",
    copy: "Follow department notices and the updates that matter to you.",
  },
];

export default function LandingPage() {
  const { setAuthStep, loginAsDemoRole } = useAuth();
  return (
    <div className="campus-home">
      <a className="skip-link" href="#campus-main">
        Skip to main content
      </a>
      <header className="campus-nav">
        <a className="campus-brand" href="#" aria-label="Smart Campus home">
          <span className="campus-brand__mark">
            <CampusMark size={44} />
          </span>
          <span>
            <strong>Smart Campus</strong>
            <small>THE UNIVERSITY WORKSPACE</small>
          </span>
        </a>
        <nav aria-label="Main navigation">
          <a href="#campus-services">Campus services</a>
          <button
            type="button"
            className="campus-nav__activate"
            onClick={() => setAuthStep("signup")}
          >
            Activate account
          </button>
          <button
            type="button"
            className="campus-button"
            onClick={() => setAuthStep("login")}
          >
            Sign in <ArrowRight size={16} />
          </button>
        </nav>
      </header>
      <main id="campus-main" tabIndex={-1}>
        <section className="campus-hero" aria-labelledby="campus-title">
          <div className="campus-hero__copy">
            <span className="campus-eyebrow">
              <span /> CONNECTED CAMPUS. CLEARER DAYS.
            </span>
            <h1 id="campus-title">
              A little less admin.
              <br />A lot more <em>learning.</em>
            </h1>
            <p>
              Your timetable, attendance, and campus updates.
              <br className="campus-desktop-break" /> One thoughtful space for
              university life.
            </p>
            <div className="campus-hero__actions">
              <button
                type="button"
                className="campus-button campus-button--large"
                onClick={() => setAuthStep("login")}
              >
                Enter your workspace <ArrowRight size={18} />
              </button>
              <button
                type="button"
                className="campus-text-link"
                onClick={() => setAuthStep("signup")}
              >
                New here? Activate your account <ArrowRight size={15} />
              </button>
              <a className="campus-text-link" href="#/apply" onClick={() => setAuthStep("apply")}>
                Applying to the university? Start an application <ArrowRight size={15} />
              </a>
            </div>
            <div className="campus-hero__audience">
              <Users size={17} />
              <span>For students, faculty, and campus teams.</span>
            </div>
          </div>
          <div className="campus-hero__visual">
            <img
              src={campusImage}
              alt="An illustration of a contemporary campus with students and collaborative learning spaces"
              fetchPriority="high"
              width="1536"
              height="1024"
            />
            <div className="campus-hero__caption">
              <span>SPACE TO LEARN. ROOM TO GROW.</span>
              <strong>
                Your campus.
                <br />
                Connected.
              </strong>
              <span className="campus-hero__caption-icon">
                <GraduationCap size={24} />
              </span>
            </div>
          </div>
        </section>
        <section
          className="campus-services"
          id="campus-services"
          aria-labelledby="services-title"
        >
          <div className="campus-section-heading">
            <div>
              <span className="campus-eyebrow">MADE FOR YOUR EVERYDAY</span>
              <h2 id="services-title">Everything you need to keep moving.</h2>
            </div>
            <p>Less searching. More time for what matters.</p>
          </div>
          <div className="campus-services__grid">
            {services.map(({ Icon, title, copy }, index) => (
              <article key={title} className="campus-service">
                <div className="campus-service__top">
                  <Icon size={23} strokeWidth={1.5} />
                  <span>0{index + 1}</span>
                </div>
                <h3>{title}</h3>
                <p>{copy}</p>
              </article>
            ))}
          </div>
        </section>
        {DEMO_ENABLED && (
          <section className="campus-preview" aria-labelledby="preview-title">
            <div>
              <span className="campus-eyebrow">TAKE A LOOK AROUND</span>
              <h2 id="preview-title">A workspace for every role.</h2>
              <p>Explore with sample data. No account needed.</p>
            </div>
            <div className="campus-preview__roles">
              {(
                [
                  { role: "student", label: "Student", Icon: GraduationCap },
                  { role: "teacher", label: "Faculty", Icon: BookOpen },
                  { role: "admin", label: "Administrator", Icon: ShieldCheck },
                ] as const
              ).map(({ role, label, Icon }) => (
                <button
                  type="button"
                  key={role}
                  onClick={() => loginAsDemoRole(role)}
                >
                  <Icon size={19} />
                  <span>{label}</span>
                  <ArrowRight size={16} />
                </button>
              ))}
            </div>
          </section>
        )}
      </main>
      <footer className="campus-footer">
        <span>
          <CampusMark size={25} />
          <strong>Smart Campus</strong>
        </span>
        <p>A simpler way through your academic day.</p>
        <small>© {new Date().getFullYear()} Smart Campus</small>
      </footer>
    </div>
  );
}
