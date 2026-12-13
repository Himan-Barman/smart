import React, { useEffect, useMemo, useState } from 'react';
import { useApp, useBreadcrumbs } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { BookOpen, BriefcaseBusiness, Building2, CalendarDays, Check, CheckCircle2, GraduationCap, Hash, LockKeyhole, LogOut, Mail, MapPin, Pencil, Phone, ShieldCheck, UserRound, X } from 'lucide-react';
import { Button } from '../components/ui';
import './ProfilePage.css';

const roleNames = { admin: 'Administrator', teacher: 'Faculty member', student: 'Student' };
const initials = (name: string) => name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase() || 'SC';
const joinedDate = (value?: string) => value ? new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric' }).format(new Date(value)) : 'Not available';

const Detail: React.FC<{ icon: React.ReactNode; label: string; value?: React.ReactNode; muted?: boolean }> = ({ icon, label, value, muted }) => (
  <div className="profile-detail">
    <span className="profile-detail__icon" aria-hidden="true">{icon}</span>
    <div className="profile-detail__copy"><span className="profile-detail__label">{label}</span><span className={`profile-detail__value${muted ? ' profile-detail__value--muted' : ''}`}>{value || 'Not provided'}</span></div>
  </div>
);

const ProfilePage: React.FC = () => {
  const { setCurrentPage, departments } = useApp();
  const { currentUser, updateProfile, logoutAllDevices } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [sessionActionLoading, setSessionActionLoading] = useState(false);
  const [error, setError] = useState('');
  const [draft, setDraft] = useState({ name: '', phone: '', bio: '', officeLocation: '' });

  useBreadcrumbs([{ label: 'My profile', onClick: () => setCurrentPage('profile') }], [setCurrentPage]);
  useEffect(() => {
    if (currentUser && !isEditing) setDraft({ name: currentUser.name, phone: currentUser.phone || '', bio: currentUser.bio || '', officeLocation: currentUser.officeLocation || '' });
  }, [currentUser, isEditing]);

  const assignedSubjects = useMemo(() => departments.flatMap((department) => department.semesters.flatMap((semester) => semester.subjects
    .filter((subject) => subject.facultyPersonId === currentUser?.id)
    .map((subject) => ({ id: `${department.id}-${semester.semester}-${subject.code}`, name: subject.name, code: subject.code, department: department.code, semester: semester.semester })))), [departments, currentUser?.id]);

  if (!currentUser) return null;
  const isStaff = currentUser.role !== 'student';
  const roleIcon = currentUser.role === 'admin' ? <ShieldCheck size={16} /> : currentUser.role === 'teacher' ? <BriefcaseBusiness size={16} /> : <GraduationCap size={16} />;
  const identifier = currentUser.role === 'student' ? currentUser.enrollmentNo : currentUser.role === 'teacher' ? currentUser.employeeId : undefined;

  const cancelEdit = () => {
    setDraft({ name: currentUser.name, phone: currentUser.phone || '', bio: currentUser.bio || '', officeLocation: currentUser.officeLocation || '' });
    setError('');
    setIsEditing(false);
  };
  const handleSave = async () => {
    if (!draft.name.trim()) { setError('Please enter your full name.'); return; }
    setSaving(true);
    setError('');
    try {
      await updateProfile({ name: draft.name.trim(), phone: draft.phone.trim(), bio: draft.bio.trim(), ...(isStaff ? { officeLocation: draft.officeLocation.trim() } : {}) });
      setIsEditing(false);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Profile changes could not be saved. Please try again.');
    } finally { setSaving(false); }
  };
  const handleLogoutAllDevices = async () => {
    setSessionActionLoading(true);
    try { await logoutAllDevices(); } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not end your sessions. Please try again.');
    } finally { setSessionActionLoading(false); }
  };

  return (
    <div className="page profile-page">
      <div className="page__header profile-page__header">
        <div><span className="profile-page__eyebrow">Campus account</span><h2 className="page__title">My profile</h2><p className="page__subtitle">Your identity, academic details, and account settings in one place.</p></div>
        <div className="profile-page__actions">
          {isEditing ? <><Button variant="ghost" leftIcon={<X size={16} />} onClick={cancelEdit}>Cancel</Button><Button leftIcon={<Check size={16} />} loading={saving} onClick={handleSave}>Save changes</Button></> : <Button variant="outline" leftIcon={<Pencil size={16} />} onClick={() => setIsEditing(true)}>Edit profile</Button>}
        </div>
      </div>
      {error && <div className="profile-page__error" role="alert">{error}</div>}

      <section className="profile-hero" aria-label="Profile overview">
        <div className="profile-hero__avatar" aria-hidden="true">{initials(currentUser.name)}</div>
        <div className="profile-hero__identity">
          <div className="profile-hero__badges"><span className="profile-hero__role">{roleIcon}{roleNames[currentUser.role]}</span><span className="profile-hero__verified"><CheckCircle2 size={14} /> Active account</span></div>
          <h3>{currentUser.name}</h3>
          <p>{currentUser.department || 'Campus administration'}{currentUser.role === 'student' && currentUser.course ? ` · ${currentUser.course}` : ''}</p>
        </div>
        <div className="profile-hero__institution"><span>Academic workspace</span><strong>Techno India University</strong><small>Kolkata</small></div>
      </section>

      <div className="profile-layout">
        <aside className="profile-sidebar">
          <section className="profile-section profile-summary">
            <div className="profile-section__heading"><span className="profile-section__heading-icon"><UserRound size={17} /></span><div><h4>About me</h4><p>A short introduction for your profile</p></div></div>
            {isEditing ? <><label className="profile-field__label" htmlFor="profile-bio">Introduction</label><textarea id="profile-bio" className="profile-field__input profile-field__textarea" maxLength={300} rows={5} value={draft.bio} onChange={(event) => setDraft({ ...draft, bio: event.target.value })} placeholder="Share your academic interests or role on campus."/><span className="profile-field__hint">{draft.bio.length}/300 characters</span></> : <p className={`profile-summary__text${currentUser.bio ? '' : ' profile-summary__text--empty'}`}>{currentUser.bio || 'Add a short introduction to make this profile your own.'}</p>}
          </section>
          <section className="profile-section profile-status">
            <div className="profile-section__heading"><span className="profile-section__heading-icon"><ShieldCheck size={17} /></span><div><h4>Account</h4><p>Verified campus access</p></div></div>
            <div className="profile-status__row"><span><CheckCircle2 size={16} /> Account status</span><strong>Active</strong></div>
            <div className="profile-status__row"><span><CalendarDays size={16} /> Member since</span><strong>{joinedDate(currentUser.createdAt)}</strong></div>
          </section>
        </aside>

        <div className="profile-main">
          <section className="profile-section">
            <div className="profile-section__heading"><span className="profile-section__heading-icon"><UserRound size={17} /></span><div><h4>Personal information</h4><p>How the university identifies and contacts you</p></div></div>
            <div className="profile-detail-grid">
              {isEditing ? <div className="profile-field"><label className="profile-field__label" htmlFor="profile-name">Full name</label><input id="profile-name" className="profile-field__input" maxLength={160} value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} autoComplete="name" required /></div> : <Detail icon={<UserRound size={17}/>} label="Full name" value={currentUser.name} />}
              <Detail icon={<Mail size={17}/>} label="Institutional email" value={currentUser.email} />
              {isEditing ? <div className="profile-field"><label className="profile-field__label" htmlFor="profile-phone">Phone number</label><input id="profile-phone" className="profile-field__input" type="tel" maxLength={40} value={draft.phone} onChange={(event) => setDraft({ ...draft, phone: event.target.value })} autoComplete="tel" placeholder="Add a contact number" /></div> : <Detail icon={<Phone size={17}/>} label="Phone number" value={currentUser.phone} muted={!currentUser.phone} />}
              {isStaff && (isEditing ? <div className="profile-field"><label className="profile-field__label" htmlFor="profile-office">Office / campus location</label><input id="profile-office" className="profile-field__input" maxLength={120} value={draft.officeLocation} onChange={(event) => setDraft({ ...draft, officeLocation: event.target.value })} placeholder="For example, Academic Block, Room 204" /></div> : <Detail icon={<MapPin size={17}/>} label="Office / campus location" value={currentUser.officeLocation} muted={!currentUser.officeLocation} />)}
            </div>
            {isEditing && <p className="profile-section__note"><LockKeyhole size={14}/> Institutional email and academic records are managed by an administrator.</p>}
          </section>

          <section className="profile-section">
            <div className="profile-section__heading"><span className="profile-section__heading-icon">{roleIcon}</span><div><h4>{currentUser.role === 'admin' ? 'Campus role' : currentUser.role === 'teacher' ? 'Faculty appointment' : 'Academic record'}</h4><p>Official details maintained by your institution</p></div></div>
            <div className="profile-detail-grid">
              <Detail icon={roleIcon} label="Role" value={roleNames[currentUser.role]} />
              <Detail icon={<Building2 size={17}/>} label="Department" value={currentUser.department} muted={!currentUser.department} />
              {identifier && <Detail icon={<Hash size={17}/>} label={currentUser.role === 'student' ? 'Enrollment number' : 'Employee ID'} value={identifier} />}
              {currentUser.role === 'student' && <><Detail icon={<BookOpen size={17}/>} label="Program" value={currentUser.course} muted={!currentUser.course} /><Detail icon={<CalendarDays size={17}/>} label="Current semester" value={currentUser.semester ? `Semester ${currentUser.semester}` : undefined} muted={!currentUser.semester} /></>}
              {currentUser.role === 'admin' && <Detail icon={<ShieldCheck size={17}/>} label="Access level" value="Campus administration" />}
            </div>
          </section>

          {currentUser.role === 'teacher' && <section className="profile-section">
            <div className="profile-section__heading"><span className="profile-section__heading-icon"><BookOpen size={17}/></span><div><h4>Assigned teaching</h4><p>Subjects linked to your faculty account</p></div></div>
            {assignedSubjects.length ? <div className="profile-subjects">{assignedSubjects.map((subject) => <div className="profile-subject" key={subject.id}><span className="profile-subject__icon"><BookOpen size={17}/></span><div><strong>{subject.name}</strong><span>{subject.code} · {subject.department} · Semester {subject.semester}</span></div></div>)}</div> : <div className="profile-empty">No subjects have been assigned yet. Your department administrator can assign them.</div>}
          </section>}

          <section className="profile-section profile-security">
            <div className="profile-section__heading"><span className="profile-section__heading-icon"><LockKeyhole size={17}/></span><div><h4>Security</h4><p>Protect access to your academic workspace</p></div></div>
            <div className="profile-security__action"><div><strong>Signed-in devices</strong><p>End all active sessions if you no longer recognize a device.</p></div><Button variant="outline" size="sm" leftIcon={<LogOut size={15}/>} loading={sessionActionLoading} onClick={handleLogoutAllDevices}>Log out everywhere</Button></div>
          </section>
        </div>
      </div>
    </div>
  );
};

export default ProfilePage;
