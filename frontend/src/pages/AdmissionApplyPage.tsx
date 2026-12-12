import { useEffect, useState, type FormEvent } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2 } from 'lucide-react';
import { api } from '../api';
import type { AdmissionProgram } from '../api/admissions';
import { useAuth } from '../context/AuthContext';
import { Button, Input, Select } from '../components/ui';
import CampusMark from '../components/CampusMark';

export default function AdmissionApplyPage() {
  const { setAuthStep } = useAuth();
  const [programs, setPrograms] = useState<AdmissionProgram[]>([]);
  const [loadingPrograms, setLoadingPrograms] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [reference, setReference] = useState('');
  const [form, setForm] = useState({
    applicantName: '', email: '', phone: '',
    departmentId: new URLSearchParams(window.location.hash.split('?')[1] ?? '').get('program') ?? '',
    entranceScore: '', boardPercent: '',
  });

  useEffect(() => {
    let active = true;
    api.admissions.programs().then((items) => {
      if (active) setPrograms(items);
    }).catch((cause) => {
      if (active) setError(cause instanceof Error ? cause.message : 'Programs could not be loaded.');
    }).finally(() => {
      if (active) setLoadingPrograms(false);
    });
    return () => { active = false; };
  }, []);

  const goHome = () => {
    window.location.hash = '';
    setAuthStep('landing');
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (submitting) return;
    setError('');
    setSubmitting(true);
    try {
      const result = await api.admissions.apply({
        applicantName: form.applicantName.trim(),
        email: form.email.trim().toLowerCase(),
        phone: form.phone.trim(),
        departmentId: form.departmentId,
        entranceScore: Number(form.entranceScore),
        boardPercent: Number(form.boardPercent),
        category: 'Unspecified',
      });
      setReference(result.applicationNo);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Application could not be submitted. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="admission-apply">
      <header className="admission-apply__topbar">
        <a className="admission-apply__brand" href="#" onClick={(event) => { event.preventDefault(); goHome(); }}>
          <span><CampusMark size={38} /></span>
          <strong>Smart Campus</strong>
        </a>
        <button type="button" className="admission-apply__back" onClick={goHome}><ArrowLeft size={16} /> Campus home</button>
      </header>

      <main className="admission-apply__main">
        <div className="admission-apply__intro">
          <span className="admission-apply__eyebrow">SMART CAMPUS PROJECT</span>
          <h1>Begin your application.</h1>
          <p>Share your details and choose a program for review in the Smart Campus academic project.</p>
        </div>

        <section className="admission-apply__card" aria-label="Admission application">
          {reference ? (
            <div className="admission-apply__success" role="status">
              <span className="admission-apply__success-icon"><CheckCircle2 size={26} /></span>
              <h2>Application received</h2>
              <p>Save your reference number. This student project does not issue an official university admission offer. Confirm your application through the university's official channels.</p>
              <div className="admission-apply__reference"><small>Application reference</small><strong>{reference}</strong></div>
              <Button variant="primary" onClick={goHome} rightIcon={<ArrowRight size={15} />}>Return to campus home</Button>
            </div>
          ) : (
            <form className="admission-apply__form" onSubmit={submit}>
              <div className="admission-apply__form-head"><h2>Applicant details</h2><p>All fields are required.</p></div>
              <p className="admission-apply__disclaimer">This form creates a project application record. It does not submit an official application to Techno India University. <a href="https://www.technoindiauniversity.ac.in/" target="_blank" rel="noopener noreferrer">Use the official university site for admission requirements ↗</a></p>
              {error ? <div className="admission-apply__error" role="alert">{error}</div> : null}
              <div className="admission-apply__grid">
                <Input label="Full name" autoComplete="name" required maxLength={160} value={form.applicantName} onChange={(event) => setForm({ ...form, applicantName: event.target.value })} />
                <Input label="Email address" type="email" autoComplete="email" required value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} />
                <Input label="Contact number" type="tel" autoComplete="tel" required value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} />
                <Select label="Program" required disabled={loadingPrograms || programs.length === 0} value={form.departmentId} onChange={(event) => setForm({ ...form, departmentId: event.target.value })}>
                  <option value="">{loadingPrograms ? 'Loading programs…' : 'Choose a program'}</option>
                  {programs.map((program) => <option key={program.id} value={program.id}>{program.program} · {program.department}</option>)}
                </Select>
                <Input label="Entrance score (%)" type="number" min={0} max={100} step="0.01" required value={form.entranceScore} onChange={(event) => setForm({ ...form, entranceScore: event.target.value })} />
                <Input label="Qualifying exam percentage" type="number" min={0} max={100} step="0.01" required value={form.boardPercent} onChange={(event) => setForm({ ...form, boardPercent: event.target.value })} />
              </div>
              <p className="admission-apply__note">Your information is stored in this student project's admin review queue. This is not Techno India University's official admissions channel. <a href="https://www.technoindiauniversity.ac.in/" target="_blank" rel="noopener noreferrer">Visit the official university site ↗</a></p>
              <div className="admission-apply__actions">
                <Button variant="outline" onClick={goHome}>Cancel</Button>
                <Button type="submit" variant="primary" disabled={submitting || loadingPrograms || programs.length === 0} rightIcon={<ArrowRight size={15} />}>
                  {submitting ? 'Submitting…' : 'Submit application'}
                </Button>
              </div>
            </form>
          )}
        </section>
      </main>
    </div>
  );
}
