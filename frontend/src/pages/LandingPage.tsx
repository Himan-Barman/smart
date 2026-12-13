import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  ArrowRight, ArrowUpRight, BookOpen, CalendarDays, Check, CheckCircle2,
  ChevronDown, ClipboardList, GraduationCap, Mail, Menu, MessageCircle,
  Search, Send, Sparkles, Users, X,
} from 'lucide-react';
import { api } from '../api';
import type { AdmissionProgram } from '../api/admissions';
import { useAuth } from '../context/AuthContext';
import { DEMO_ENABLED } from '../config/features';
import campusImage from '../assets/landing-campus-hero.jpg';
import CampusMark from '../components/CampusMark';
import ProgramInterestPicker from '../components/ProgramInterestPicker';

const MAX_COUNSELLING_WORDS = 500;
const countWords = (value: string): number => value.match(/\S+/gu)?.length ?? 0;
const limitWords = (value: string): string => {
  const words = [...value.matchAll(/\S+/gu)];
  if (words.length <= MAX_COUNSELLING_WORDS) return value;
  const last = words[MAX_COUNSELLING_WORDS - 1];
  return value.slice(0, (last.index ?? 0) + last[0].length);
};

const steps = [
  { number: '01', title: 'Explore your program', copy: 'Review current programs and any published semester subjects.' },
  { number: '02', title: 'Apply online', copy: 'Share your details, program choice and reported academic scores.' },
  { number: '03', title: 'Project review', copy: 'A Smart Campus administrator can review your project submission.' },
  { number: '04', title: 'Official next steps', copy: 'Confirm requirements and complete any university process through official channels.' },
];

const services = [
  { Icon: CalendarDays, title: 'Timetable & classes', copy: 'A clear view of the academic week, class times and rooms.' },
  { Icon: CheckCircle2, title: 'Attendance', copy: 'Students and faculty can follow attendance in their own workspace.' },
  { Icon: BookOpen, title: 'Academic records', copy: 'Coursework, notices and academic information in one place.' },
  { Icon: MessageCircle, title: 'Campus support', copy: 'Requests, feedback and campus communication stay connected.' },
];

const studyAreas = [
  { title: 'Engineering', href: 'https://www.technoindiauniversity.ac.in/engineeringstreams/' },
  { title: 'Science', href: 'https://www.technoindiauniversity.ac.in/sciences/index.php' },
  { title: 'Computer Applications', href: 'https://www.technoindiauniversity.ac.in/computerapp/index.php' },
  { title: 'Management', href: 'https://www.technoindiauniversity.ac.in/index3.php?id=101' },
  { title: 'Architecture', href: 'https://www.technoindiauniversity.ac.in/architecture/index.php' },
  { title: 'Pharmacy', href: 'https://www.technoindiauniversity.ac.in/pharma/index.php' },
  { title: 'Humanities', href: 'https://www.technoindiauniversity.ac.in/Arts/index.php' },
  { title: 'Law', href: 'https://www.technoindiauniversity.ac.in/lawschool/index.php' },
  { title: 'Commerce', href: 'https://www.technoindiauniversity.ac.in/Commerce/index.php' },
];

const faqs = [
  { question: 'Can I apply before I have a campus account?', answer: 'Yes. The project application form is public. For official university admission, follow the requirements on the Techno India University website. A campus account is activated only after university registration.' },
  { question: 'Does submitting an application guarantee admission?', answer: 'No. A submission here creates a Smart Campus project record. It is not an official university application or admission offer.' },
  { question: 'How do I choose a program?', answer: 'Browse the programs configured in Smart Campus and check the official university catalog for current courses, syllabus, eligibility and fees. You can also request counselling here.' },
  { question: 'What should I do after submitting a form?', answer: 'Keep the reference number shown on screen. A Smart Campus administrator can use it to find your project submission. Confirm official admission steps directly with the university.' },
];

export default function LandingPage() {
  const { setAuthStep, loginAsDemoRole } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [programs, setPrograms] = useState<AdmissionProgram[]>([]);
  const [programLoading, setProgramLoading] = useState(true);
  const [programError, setProgramError] = useState('');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState('');
  const [counselling, setCounselling] = useState({
    name: '', email: '', phone: '', departmentId: '', question: '', preferredContact: 'phone' as 'phone' | 'email',
  });
  const [sending, setSending] = useState(false);
  const [counsellingError, setCounsellingError] = useState('');
  const [reference, setReference] = useState('');

  useEffect(() => {
    if (!menuOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === 'Escape') setMenuOpen(false); };
    const closeOnResize = () => { if (window.innerWidth > 900) setMenuOpen(false); };
    window.addEventListener('keydown', closeOnEscape);
    window.addEventListener('resize', closeOnResize);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', closeOnEscape);
      window.removeEventListener('resize', closeOnResize);
    };
  }, [menuOpen]);

  useEffect(() => {
    let active = true;
    api.admissions.programs().then((items) => {
      if (!active) return;
      setPrograms(items.slice().sort((a, b) =>
        a.program.localeCompare(b.program) || a.department.localeCompare(b.department),
      ));
      setSelectedId((current) => current || items[0]?.id || '');
    }).catch(() => {
      if (active) setProgramError('Programs are temporarily unavailable. Please try again later.');
    }).finally(() => {
      if (active) setProgramLoading(false);
    });
    return () => { active = false; };
  }, []);

  const visiblePrograms = useMemo(() => {
    const query = search.trim().toLowerCase();
    return programs.filter((item) =>
      `${item.program} ${item.department} ${item.code}`.toLowerCase().includes(query),
    );
  }, [programs, search]);
  const selectedProgram = visiblePrograms.find((item) => item.id === selectedId) ?? visiblePrograms[0];
  const messageWordCount = countWords(counselling.question);
  const selectedSubjects = selectedProgram?.curriculum.flatMap((semester) =>
    semester.subjects.map((subject) => ({ ...subject, semester: semester.semester })),
  ) ?? [];

  const apply = (programId?: string) => {
    window.location.hash = programId ? `/apply?program=${encodeURIComponent(programId)}` : '/apply';
    setAuthStep('apply');
  };

  const submitCounselling = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (sending) return;
    setCounsellingError('');
    setSending(true);
    try {
      const result = await api.admissions.requestCounselling({
        name: counselling.name.trim(), email: counselling.email.trim().toLowerCase(),
        phone: counselling.phone.trim(), departmentId: counselling.departmentId || undefined,
        question: counselling.question.trim() || undefined, preferredContact: counselling.preferredContact,
      });
      setReference(result.reference);
    } catch (cause) {
      setCounsellingError(cause instanceof Error ? cause.message : 'Your request could not be sent. Please try again.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="campus-home">
      <a className="skip-link" href="#campus-main">Skip to main content</a>
      <header className="campus-nav">
        <a className="campus-brand" href="#campus-main" aria-label="Smart Campus home" onClick={() => setMenuOpen(false)}>
          <span className="campus-brand__mark"><CampusMark size={44} /></span>
          <span><strong>Smart Campus</strong><small>TECHNO INDIA UNIVERSITY · KOLKATA</small></span>
        </a>
        <button className="campus-nav__menu" type="button" aria-label="Open menu" aria-expanded={menuOpen} aria-controls="campus-mobile-menu" onClick={() => setMenuOpen(true)}>
          <Menu size={22} />
        </button>
        <nav className="campus-nav__links" aria-label="Main navigation">
          <a href="#about" onClick={() => setMenuOpen(false)}>About</a>
          <a href="#programs" onClick={() => setMenuOpen(false)}>Programs</a>
          <a href="#admissions" onClick={() => setMenuOpen(false)}>Admissions</a>
          <a href="#campus-life" onClick={() => setMenuOpen(false)}>Campus life</a>
          <a href="#counselling" onClick={() => setMenuOpen(false)}>Counselling</a>
          <button type="button" className="campus-nav__signin" onClick={() => { setMenuOpen(false); setAuthStep('login'); }}>Sign in</button>
          <button type="button" className="campus-button" onClick={() => { setMenuOpen(false); apply(); }}>Apply online <ArrowUpRight size={16} /></button>
        </nav>
      </header>

      {menuOpen && <>
        <button className="campus-mobile-menu__scrim" type="button" aria-label="Close navigation menu" onClick={() => setMenuOpen(false)} />
        <aside id="campus-mobile-menu" className="campus-mobile-menu" role="dialog" aria-modal="true" aria-label="Site navigation">
          <div className="campus-mobile-menu__head"><div><span className="campus-mobile-menu__eyebrow">Smart Campus</span><strong>Explore the university</strong></div><button type="button" aria-label="Close menu" autoFocus onClick={() => setMenuOpen(false)}><X size={20} /></button></div>
          <nav className="campus-mobile-menu__links" aria-label="Mobile navigation">
            <a href="#about" onClick={() => setMenuOpen(false)}>About <ArrowRight size={17} /></a>
            <a href="#programs" onClick={() => setMenuOpen(false)}>Programs <ArrowRight size={17} /></a>
            <a href="#admissions" onClick={() => setMenuOpen(false)}>Admissions <ArrowRight size={17} /></a>
            <a href="#campus-life" onClick={() => setMenuOpen(false)}>Campus life <ArrowRight size={17} /></a>
            <a href="#counselling" onClick={() => setMenuOpen(false)}>Counselling <ArrowRight size={17} /></a>
          </nav>
          <div className="campus-mobile-menu__actions"><span>Campus access</span><button type="button" className="campus-mobile-menu__signin" onClick={() => { setMenuOpen(false); setAuthStep('login'); }}>Sign in <ArrowRight size={17} /></button><button type="button" className="campus-button" onClick={() => { setMenuOpen(false); apply(); }}>Apply for admission <ArrowUpRight size={17} /></button></div>
        </aside>
      </>}

      <main id="campus-main" tabIndex={-1}>
        <section className="campus-hero" aria-labelledby="campus-title">
          <div className="campus-hero__copy">
            <span className="campus-eyebrow"><span /> TECHNO INDIA UNIVERSITY, WEST BENGAL</span>
            <h1 id="campus-title">Learn with purpose.<br /><em>Belong from day one.</em></h1>
            <p>Explore Techno India University, discover academic pathways, and find the support you need to make a confident choice.</p>
            <div className="campus-hero__actions">
              <button type="button" className="campus-button campus-button--outline campus-hero__signin" onClick={() => setAuthStep('login')}>Sign in <ArrowRight size={18} /></button>
              <button type="button" className="campus-button campus-button--large" onClick={() => apply()}>Apply for admission <ArrowRight size={18} /></button>
              <a className="campus-button campus-button--outline" href="#programs">Explore programs <ArrowRight size={17} /></a>
            </div>
          </div>
          <div className="campus-hero__visual">
            <img src={campusImage} alt="Illustration representing students and a contemporary learning space" fetchPriority="high" width="1536" height="1024" />
            <div className="campus-hero__caption"><span>DISCOVER YOUR PATH</span><strong>Ideas begin here.</strong><small>Illustrative campus imagery</small></div>
          </div>
        </section>

        <section className="campus-intro" id="about" aria-labelledby="about-title">
          <div className="campus-intro__lead"><span className="campus-eyebrow">ABOUT THE UNIVERSITY</span><h2 id="about-title">Learning in the heart of Kolkata.</h2></div>
          <div className="campus-intro__body"><p>Techno India University, West Bengal is a private university in Salt Lake, Kolkata, established under the Techno India University, West Bengal Act, 2012. It is part of the Techno India Group.</p><p>The university's official catalog covers engineering, science, computer applications, management, architecture, pharmacy, humanities, law and commerce. Smart Campus is a student-built academic management project for this university.</p><a className="campus-inline-link" href="https://www.technoindiauniversity.ac.in/about-us.php" target="_blank" rel="noopener noreferrer">About the university on its official site <ArrowUpRight size={17} /></a></div>
        </section>

        <section className="campus-areas" aria-labelledby="areas-title">
          <div className="campus-section-heading"><div><span className="campus-eyebrow">EXPLORE THE UNIVERSITY</span><h2 id="areas-title">Discover your field of study.</h2></div><p>These links open the university's official department pages for current courses and requirements.</p></div>
          <div className="campus-areas__grid">{studyAreas.map((area, index) => <a key={area.title} href={area.href} target="_blank" rel="noopener noreferrer"><span>{String(index + 1).padStart(2, '0')}</span><strong>{area.title}</strong><ArrowUpRight size={18} /></a>)}</div>
        </section>

        <section className="campus-programs" id="programs" aria-labelledby="programs-title">
          <div className="campus-section-heading"><div><span className="campus-eyebrow">EXPLORE WHAT YOU CAN STUDY</span><h2 id="programs-title">Find a program that fits your interests.</h2></div><p>Programs configured in Smart Campus appear below. <a href="https://www.technoindiauniversity.ac.in/" target="_blank" rel="noopener noreferrer">See the full official catalog ↗</a></p></div>
          <div className="campus-programs__shell">
            <div className="campus-programs__list">
              <label className="campus-programs__search"><Search size={19} /><span className="sr-only">Search programs</span><input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search programs or departments" /></label>
              <p className="campus-programs__count">{programLoading ? 'Loading departments…' : `${visiblePrograms.length} of ${programs.length} campus departments`}</p>
              <div className="campus-programs__results" aria-live="polite">
                {programLoading ? <p className="campus-programs__empty">Loading current programs…</p> : programError ? <p className="campus-programs__empty" role="alert">{programError}</p> : visiblePrograms.length === 0 ? <p className="campus-programs__empty">{programs.length === 0 ? 'No programs have been published yet.' : 'No programs match your search.'}</p> : visiblePrograms.map((item) => (
                  <button type="button" className={`campus-program${item.id === selectedProgram?.id ? ' campus-program--active' : ''}`} key={item.id} onClick={() => setSelectedId(item.id)} aria-pressed={item.id === selectedProgram?.id}>
                    <span className="campus-program__icon"><GraduationCap size={22} /></span><span className="campus-program__text"><strong>{item.program}</strong><small>{item.department}</small></span><ArrowRight size={18} />
                  </button>
                ))}
              </div>
            </div>
            <div className="campus-programs__detail">
              {selectedProgram ? <>
                <span className="campus-eyebrow">PROGRAM OVERVIEW</span>
                <h3>{selectedProgram.program}</h3>
                <p className="campus-programs__department">{selectedProgram.department}</p>
                <div className="campus-programs__facts"><span><ClipboardList size={17} /> {selectedSubjects.length ? `${selectedSubjects.length} subjects in this project` : 'Curriculum pending'}</span><span>{selectedProgram.totalSemesters} semesters</span></div>
                {selectedProgram.overview ? <div className="campus-programs__profile"><h4>About this program</h4><p>{selectedProgram.overview}</p></div> : null}
                {selectedProgram.eligibility ? <div className="campus-programs__profile"><h4>Entry requirements</h4><p>{selectedProgram.eligibility}</p></div> : null}
                <div className="campus-programs__curriculum"><h4>What you may study</h4>{selectedSubjects.length ? <><p>Subjects entered in this project. Check the university syllabus for the current curriculum and duration.</p><div className="campus-programs__subjects">{selectedSubjects.slice(0, 6).map((subject) => <span key={`${subject.semester}-${subject.code}`}>{subject.name} <small>Sem {subject.semester}</small></span>)}</div>{selectedSubjects.length > 6 && <small className="campus-programs__more">And {selectedSubjects.length - 6} more listed subjects</small>}</> : <p>Detailed semester subjects have not been entered here. Check the official university catalog for the latest curriculum.</p>}</div>
                <div className="campus-programs__actions"><button type="button" className="campus-button" onClick={() => apply(selectedProgram.id)}>Apply to this program <ArrowRight size={17} /></button><a href="#counselling" className="campus-inline-link" onClick={() => setCounselling((current) => ({ ...current, departmentId: selectedProgram.id }))}>Ask about this program</a></div>
              </> : <div className="campus-programs__placeholder"><GraduationCap size={32} /><h3>Explore your options</h3><p>Current academic programs will appear here when they are published.</p><a href="#counselling" className="campus-inline-link">Ask for guidance <ArrowRight size={16} /></a></div>}
            </div>
          </div>
        </section>

        <section className="campus-official" aria-label="Official university information">
          <div><span className="campus-eyebrow">VISIT THE UNIVERSITY</span><h2>Know the place behind the program.</h2><p>The university's Salt Lake campus and admissions office are at EM-4, Sector V, Kolkata, West Bengal 700091. For confirmed eligibility, fees and the full course list, use its official channels.</p></div>
          <div className="campus-official__links"><a href="https://www.technoindiauniversity.ac.in/" target="_blank" rel="noopener noreferrer">Official university website <ArrowUpRight size={18} /></a><a href="https://www.technoindiauniversity.ac.in/contact.php" target="_blank" rel="noopener noreferrer">Official contact details <ArrowUpRight size={18} /></a><a href="tel:+919836544416">Admissions helpline: +91 98365 44416 <ArrowUpRight size={18} /></a></div>
        </section>

        <section className="campus-admissions" id="admissions" aria-labelledby="admissions-title">
          <div className="campus-admissions__intro"><span className="campus-eyebrow">ADMISSIONS, MADE CLEAR</span><h2 id="admissions-title">Four steps from interest to application.</h2><p>Explore programs, send an enquiry or project application here, and confirm official eligibility and admission steps with Techno India University.</p><button type="button" className="campus-button campus-button--large" onClick={() => apply()}>Start your application <ArrowRight size={18} /></button></div>
          <ol className="campus-admissions__steps">{steps.map((step) => <li key={step.number}><span>{step.number}</span><div><h3>{step.title}</h3><p>{step.copy}</p></div></li>)}</ol>
        </section>

        <section className="campus-life" id="campus-life" aria-labelledby="life-title">
          <div className="campus-section-heading"><div><span className="campus-eyebrow">AFTER YOU JOIN</span><h2 id="life-title">One place for the rhythm of campus life.</h2></div><p>A connected workspace for students, faculty and campus teams.</p></div>
          <div className="campus-life__grid">{services.map(({ Icon, title, copy }) => <article className="campus-life__card" key={title}><span className="campus-life__icon"><Icon size={22} /></span><h3>{title}</h3><p>{copy}</p></article>)}</div>
          <div className="campus-life__account"><div><Sparkles size={21} /><strong>Already part of the campus?</strong><span>Sign in or activate the account assigned by your university.</span></div><div><button type="button" className="campus-inline-link" onClick={() => setAuthStep('signup')}>Activate account <ArrowRight size={16} /></button><button type="button" className="campus-inline-link" onClick={() => setAuthStep('login')}>Sign in <ArrowRight size={16} /></button></div></div>
        </section>

        <section className="campus-counselling" id="counselling" aria-labelledby="counselling-title">
          <div className="campus-counselling__intro"><span className="campus-eyebrow">NEED HELP DECIDING?</span><h2 id="counselling-title">Let’s talk about your next step.</h2><p>Tell the Smart Campus project team what you’re considering. Your request is saved in the administrator's review queue for follow up. For official university counselling, use the university contact details above.</p><div className="campus-counselling__points"><span><Check size={17} /> Ask about programs or the application process</span><span><Check size={17} /> Choose phone or email for follow up</span><span><Check size={17} /> Get a reference number when you submit</span></div></div>
          <div className="campus-counselling__card">
            {reference ? (
              <div className="campus-counselling__success" role="status">
                <span><CheckCircle2 size={31} /></span>
                <h3>Request received</h3>
                <p>Save this reference number for any follow up. A Smart Campus administrator can review your question.</p>
                <strong>{reference}</strong>
                <button type="button" className="campus-inline-link" onClick={() => {
                  setReference('');
                  setCounselling({ name: '', email: '', phone: '', departmentId: '', question: '', preferredContact: 'phone' });
                }}>Send another request <ArrowRight size={16} /></button>
              </div>
            ) : (
              <form onSubmit={submitCounselling}>
                <div className="campus-counselling__form-title">
                  <span><Mail size={21} /></span>
                  <div><h3>Request counselling</h3><p>Fields marked * are required.</p></div>
                </div>
                {counsellingError && <div className="campus-counselling__error" role="alert">{counsellingError}</div>}
                <div className="campus-counselling__fields">
                  <label>Full name *
                    <input required minLength={2} maxLength={160} autoComplete="name" value={counselling.name}
                      onChange={(event) => setCounselling({ ...counselling, name: event.target.value })} placeholder="Your full name" />
                  </label>
                  <label>Email address *
                    <input required type="email" autoComplete="email" maxLength={254} value={counselling.email}
                      onChange={(event) => setCounselling({ ...counselling, email: event.target.value })} placeholder="you@example.com" />
                  </label>
                  <label>Phone number *
                    <input required type="tel" autoComplete="tel" value={counselling.phone}
                      onChange={(event) => setCounselling({ ...counselling, phone: event.target.value })} placeholder="Your contact number" />
                  </label>
                  <ProgramInterestPicker programs={programs} loading={programLoading} value={counselling.departmentId}
                    onChange={(departmentId) => setCounselling((current) => ({ ...current, departmentId }))} />
                  <label className="campus-counselling__wide">
                    <span className="campus-counselling__question-head"><span>Your message</span>
                      <span id="counselling-word-count" className={`campus-counselling__word-count${messageWordCount >= 450 ? ' campus-counselling__word-count--near' : ''}`}>{messageWordCount} / 500 words</span>
                    </span>
                    <textarea rows={4} aria-describedby="counselling-word-count" value={counselling.question}
                      onChange={(event) => setCounselling({ ...counselling, question: limitWords(event.target.value) })}
                      placeholder="Tell us what you would like to know" />
                  </label>
                </div>
                <fieldset>
                  <legend>Preferred way to contact you</legend>
                  <label><input type="radio" name="preferredContact" value="phone" checked={counselling.preferredContact === 'phone'}
                    onChange={() => setCounselling({ ...counselling, preferredContact: 'phone' })} /> Phone</label>
                  <label><input type="radio" name="preferredContact" value="email" checked={counselling.preferredContact === 'email'}
                    onChange={() => setCounselling({ ...counselling, preferredContact: 'email' })} /> Email</label>
                </fieldset>
                <p className="campus-counselling__privacy">We use these details for project follow up. For official counselling, contact the university directly.</p>
                <button type="submit" className="campus-button campus-button--large" disabled={sending}>
                  {sending ? 'Sending request...' : 'Send request'} <Send size={16} />
                </button>
              </form>
            )}
          </div>
        </section>

        <section className="campus-faq" id="faq" aria-labelledby="faq-title"><div className="campus-faq__heading"><span className="campus-eyebrow">GOOD TO KNOW</span><h2 id="faq-title">Questions before you begin?</h2><p>Here are the essentials for prospective applicants.</p></div><div className="campus-faq__items">{faqs.map((item) => <details key={item.question}><summary>{item.question}<ChevronDown size={18} /></summary><p>{item.answer}</p></details>)}</div></section>

        {DEMO_ENABLED && <section className="campus-preview" aria-labelledby="preview-title"><div><span className="campus-eyebrow">EXPLORE THE WORKSPACE</span><h2 id="preview-title">See how each role works.</h2><p>Preview with sample data. No account needed.</p></div><div className="campus-preview__roles">{([{ role: 'student', label: 'Student', Icon: GraduationCap }, { role: 'teacher', label: 'Faculty', Icon: BookOpen }, { role: 'admin', label: 'Administrator', Icon: Users }] as const).map(({ role, label, Icon }) => <button key={role} type="button" onClick={() => loginAsDemoRole(role)}><Icon size={19} />{label}<ArrowRight size={16} /></button>)}</div></section>}

        <section className="campus-final" aria-labelledby="final-title"><div><span className="campus-eyebrow">YOUR FUTURE STARTS WITH A FIRST STEP</span><h2 id="final-title">Ready to begin?</h2><p>Explore a program and send a project application, or ask a question before you decide.</p></div><div><button type="button" className="campus-button campus-button--light" onClick={() => apply()}>Apply online <ArrowRight size={17} /></button><a href="#counselling" className="campus-inline-link">Request counselling <ArrowRight size={17} /></a></div></section>
      </main>
      <footer className="campus-footer"><div className="campus-footer__brand"><CampusMark size={32} /><div><strong>Smart Campus</strong><small>Student academic management project.</small></div></div><nav aria-label="Footer navigation"><a href="#about">About</a><a href="#programs">Programs</a><a href="#admissions">Admissions</a><a href="#counselling">Counselling</a><button type="button" onClick={() => setAuthStep('login')}>Portal sign in</button></nav><div className="campus-footer__bottom"><span>© {new Date().getFullYear()} Smart Campus</span><span>This project is not an official Techno India University admissions channel. <a href="https://www.technoindiauniversity.ac.in/" target="_blank" rel="noopener noreferrer">Verify with the university ↗</a></span></div></footer>
    </div>
  );
}
