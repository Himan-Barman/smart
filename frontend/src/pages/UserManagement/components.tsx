import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { Department, RegisteredPerson, UserRole } from '../../types';
import SuggestInput, { type SuggestOption } from '../../components/SuggestInput';
import { getInitials, getAvatarGradient, formatDate } from './constants';
import {
  Users, GraduationCap, User as UserIcon, ShieldCheck, Clock,
  Building2, BookOpen, UserPlus, MoreVertical, Eye, Pencil, ArrowLeftRight,
  KeyRound, Trash2, Mail, CheckCircle, AlertCircle, X, ChevronLeft, ChevronRight,
} from 'lucide-react';
import { Button, ConfirmDialog, Modal } from '../../components/ui';
import type { UserStats } from './constants';

const roleLabel = (role: UserRole): string => (role === 'teacher' ? 'Faculty' : 'Student');

/* ── Metrics Row ── */
export const MetricsRow: React.FC<{ stats: UserStats }> = ({ stats }) => {
  const items = [
    { label: 'Added Users', val: stats.totalUsers, icon: <Users size={18}/>, cls: 'blue' },
    { label: 'Students', val: stats.students, icon: <GraduationCap size={18}/>, cls: 'green' },
    { label: 'Faculty', val: stats.teachers, icon: <UserIcon size={18}/>, cls: 'purple' },
    { label: 'Pending Signup', val: stats.pendingVerification, icon: <Clock size={18}/>, cls: 'orange' },
    { label: 'Verified Accounts', val: stats.verified, icon: <ShieldCheck size={18}/>, cls: 'green' },
    { label: 'Signed Up', val: stats.registeredAccounts, icon: <UserPlus size={18}/>, cls: 'blue' },
    { label: 'Recent (7d)', val: stats.recentlyAdded, icon: <Clock size={18}/>, cls: 'purple' },
    { label: 'Departments', val: stats.departmentCount, icon: <Building2 size={18}/>, cls: 'blue' },
  ];
  return (
    <div className="um-metrics">
      {items.map(m => (
        <div key={m.label} className="um-metric">
          <div className={`um-metric__icon um-metric__icon--${m.cls}`}>{m.icon}</div>
          <div><span className="um-metric__val">{m.val}</span><span className="um-metric__lbl">{m.label}</span></div>
        </div>
      ))}
    </div>
  );
};

/* ── User Table ── */
interface TableProps {
  data: RegisteredPerson[];
  selected: Set<string>;
  onToggle: (id: string) => void;
  onToggleAll: () => void;
  allSelected: boolean;
  onAction: (action: string, person: RegisteredPerson) => void;
}

const ActionMenu: React.FC<{ person: RegisteredPerson; onAction: (a: string, p: RegisteredPerson) => void }> = ({ person, onAction }) => {
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [position, setPosition] = useState({ top: 0, left: 0 });
  const act = (a: string) => { setOpen(false); onAction(a, person); };
  const reposition = () => {
    const rect = buttonRef.current?.getBoundingClientRect();
    if (!rect) return;
    const width = 208;
    const height = 248;
    const below = window.innerHeight - rect.bottom;
    setPosition({
      top: below >= height + 12 ? rect.bottom + 6 : Math.max(8, rect.top - height - 6),
      left: Math.max(8, Math.min(rect.right - width, window.innerWidth - width - 8)),
    });
  };
  const toggle = () => {
    if (open) { setOpen(false); return; }
    reposition();
    setOpen(true);
  };
  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') close(); };
    window.addEventListener('resize', reposition);
    window.addEventListener('scroll', reposition, true);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('resize', reposition);
      window.removeEventListener('scroll', reposition, true);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);
  return (
    <div className="um-actions-cell">
      <button ref={buttonRef} type="button" className="um-actions-btn" aria-label={`Actions for ${person.name}`} aria-expanded={open} aria-haspopup="menu" onClick={toggle}><MoreVertical size={16}/></button>
      {open && createPortal(<>
        <div className="um-actions-backdrop" onClick={() => setOpen(false)}/>
        <div className="um-actions-menu" role="menu" style={{ top: position.top, left: position.left }}>
          <button onClick={() => act('view')}><Eye size={14}/> View Profile</button>
          <button onClick={() => act('edit')}><Pencil size={14}/> Edit User</button>
          <button onClick={() => act('role')}><ArrowLeftRight size={14}/> Change role</button>
          <button onClick={() => act('reset')}><KeyRound size={14}/> Reset Password</button>
          <button onClick={() => act('email')}><Mail size={14}/> Send Email</button>
          <button className="um-actions-menu__danger" onClick={() => act('delete')}><Trash2 size={14}/> Delete</button>
        </div>
      </>, document.body)}
    </div>
  );
};

export const UserTable: React.FC<TableProps> = ({ data, selected, onToggle, onToggleAll, allSelected, onAction }) => (
  <div className="um-table-scroll">
    <table className="um-table">
      <thead><tr>
        <th><input type="checkbox" className="um-checkbox" checked={allSelected} onChange={onToggleAll}/></th>
        <th>User</th><th>Role</th><th>Department</th><th>Account</th><th>Added On</th><th>Actions</th>
      </tr></thead>
      <tbody>
        {data.map(p => (
          <tr key={p.id} className={selected.has(p.id) ? 'um-row--selected' : ''}>
            <td data-label="Select"><input type="checkbox" className="um-checkbox" checked={selected.has(p.id)} onChange={() => onToggle(p.id)}/></td>
            <td data-label="User">
              <div className="um-user-cell">
                <div className="um-user-cell__avatar" style={{background: getAvatarGradient(p.role)}}>{getInitials(p.name)}</div>
                <div><span className="um-user-cell__name">{p.name}</span><span className="um-user-cell__email">{p.email}</span></div>
              </div>
            </td>
            <td data-label="Role"><span className={`um-badge um-badge--${p.role}`}>{roleLabel(p.role)}</span></td>
            <td style={{fontSize:'13px'}}>{p.department || '—'}</td>
            <td data-label="Account">{p.isVerified ? <span className="um-badge um-badge--verified"><CheckCircle size={11}/> Verified</span> : <span className="um-badge um-badge--pending"><Clock size={11}/> Pending Signup</span>}</td>
            <td data-label="Added On" style={{fontSize:'12px',color:'var(--text-muted)'}}>{formatDate(p.createdAt)}</td>
            <td data-label="Actions"><ActionMenu person={p} onAction={onAction}/></td>
          </tr>
        ))}
        {data.length === 0 && <tr><td colSpan={7} style={{textAlign:'center',padding:'40px',color:'var(--text-muted)'}}>No users found</td></tr>}
      </tbody>
    </table>
  </div>
);

/* ── Pagination ── */
interface PaginationProps { page: number; totalPages: number; total: number; perPage: number; onChange: (p: number) => void; }
export const Pagination: React.FC<PaginationProps> = ({ page, totalPages, total, perPage, onChange }) => {
  const start = (page - 1) * perPage + 1;
  const end = Math.min(page * perPage, total);
  return (
    <div className="um-pagination">
      <span className="um-pagination__info">Showing {start}–{end} of {total}</span>
      <div className="um-pagination__controls">
        <button className="um-pagination__btn" disabled={page <= 1} onClick={() => onChange(page - 1)}><ChevronLeft size={14}/></button>
        {Array.from({length: Math.min(totalPages, 5)}, (_, i) => {
          const p = i + 1;
          return <button key={p} className={`um-pagination__btn ${p === page ? 'um-pagination__btn--active' : ''}`} onClick={() => onChange(p)}>{p}</button>;
        })}
        {totalPages > 5 && <span style={{padding:'0 4px',color:'var(--text-muted)'}}>…</span>}
        <button className="um-pagination__btn" disabled={page >= totalPages} onClick={() => onChange(page + 1)}><ChevronRight size={14}/></button>
      </div>
    </div>
  );
};

/* ── View Profile Drawer ── */
export const ProfileDrawer: React.FC<{ person: RegisteredPerson; departments: Department[]; onClose: () => void }> = ({ person, departments, onClose }) => (
  <>
    <div className="um-actions-backdrop" style={{background:'rgba(0,0,0,0.2)',zIndex:199}} onClick={onClose}/>
    <div className="um-profile-drawer">
      <div className="um-profile-drawer__header"><h3>User Profile</h3><button className="modal__close" onClick={onClose}><X size={18}/></button></div>
      <div className="um-profile-drawer__body">
        <div className="um-profile-drawer__avatar" style={{background: getAvatarGradient(person.role)}}>{getInitials(person.name)}</div>
        <div className="um-profile-drawer__name">{person.name}</div>
        <div className="um-profile-drawer__email">{person.email}</div>
        <div style={{display:'flex',justifyContent:'center',gap:8,marginBottom:20}}>
          <span className={`um-badge um-badge--${person.role}`}>{roleLabel(person.role)}</span>
          {person.isVerified ? <span className="um-badge um-badge--verified"><CheckCircle size={11}/> Verified</span> : <span className="um-badge um-badge--pending">Pending Signup</span>}
        </div>
        <div className="um-profile-drawer__section">
          <h4>Details</h4>
          <div className="um-profile-detail"><span className="um-profile-detail__label">ID</span><span className="um-profile-detail__value">{person.enrollmentNo || person.employeeId || person.id}</span></div>
          <div className="um-profile-detail"><span className="um-profile-detail__label">Department</span><span className="um-profile-detail__value">{person.department}</span></div>
          {person.semester && <div className="um-profile-detail"><span className="um-profile-detail__label">Semester</span><span className="um-profile-detail__value">{person.semester}</span></div>}
          {person.course && <div className="um-profile-detail"><span className="um-profile-detail__label">Course</span><span className="um-profile-detail__value">{person.course}</span></div>}
          {person.phone && <div className="um-profile-detail"><span className="um-profile-detail__label">Phone</span><span className="um-profile-detail__value">{person.phone}</span></div>}
          <div className="um-profile-detail"><span className="um-profile-detail__label">Added On</span><span className="um-profile-detail__value">{formatDate(person.createdAt)}</span></div>
          {person.role === 'teacher' ? <div className="um-profile-detail"><span className="um-profile-detail__label">Teaching</span><span className="um-profile-detail__value">{departments.flatMap((department) => department.semesters.flatMap((semester) => semester.subjects.filter((subject) => subject.facultyPersonId === person.id).map((subject) => `${subject.code} · ${department.code} Sem ${semester.semester}`))).join(', ') || 'No subjects assigned yet'}</span></div> : null}
        </div>
      </div>
    </div>
  </>
);

/* ── Delete Confirm Modal ── */
export const DeleteModal: React.FC<{ person: RegisteredPerson; onConfirm: () => void | Promise<void>; onCancel: () => void }> = ({ person, onConfirm, onCancel }) => (
  <ConfirmDialog open onClose={onCancel} onConfirm={onConfirm}
    title="Delete this user?"
    description={person.isVerified ? 'The account and its registration record will be removed. This user will lose access to the campus workspace.' : 'This registration record will be removed. The user will no longer be able to create an account using it.'}
    itemName={person.name} itemDetail={`${person.email} / ${roleLabel(person.role)}`}
    confirmLabel="Delete user" tone="danger" />
);

/* ── Add User Modal ── */
export const ChangeRoleModal: React.FC<{
  person: RegisteredPerson;
  departments: Department[];
  saving: boolean;
  error: string;
  onConfirm: (role: 'student' | 'teacher', semester?: number) => void;
  onClose: () => void;
}> = ({ person, departments, saving, error, onConfirm, onClose }) => {
  const targetRole = person.role === 'student' ? 'teacher' : 'student';
  const department = departments.find((item) => item.name === person.department);
  const [semester, setSemester] = useState('');
  return <Modal open onClose={onClose} size="sm" title="Change campus role" subtitle="Review the new access for this person" icon={<ArrowLeftRight size={19} />}
    footer={<><Button variant="ghost" disabled={saving} onClick={onClose}>Cancel</Button><Button loading={saving} onClick={() => onConfirm(targetRole, targetRole === 'student' ? Number(semester) : undefined)} disabled={targetRole === 'student' && (!semester || Number(semester) > (department?.totalSemesters ?? 0))}>Confirm change</Button></>}>
    <div className="um-role-change">
      <div className="um-role-change__person"><div className="um-user-cell__avatar" style={{background: getAvatarGradient(person.role)}}>{getInitials(person.name)}</div><div><strong>{person.name}</strong><span title={person.email}>{person.email}</span></div></div>
      <div className="um-role-change__transition"><span>{roleLabel(person.role)}</span><ArrowLeftRight size={17} /><strong>{roleLabel(targetRole)}</strong></div>
      {targetRole === 'student' && <div className="form-group"><label htmlFor="um-role-semester">Starting semester</label><select id="um-role-semester" value={semester} onChange={(event) => setSemester(event.target.value)} required><option value="">Choose semester</option>{Array.from({ length: department?.totalSemesters ?? 0 }, (_, index) => <option key={index + 1} value={index + 1}>Semester {index + 1}</option>)}</select>{!department && <small>Assign a valid department before changing this role.</small>}</div>}
      <p className="um-role-change__note">{targetRole === 'student' ? 'Faculty subjects, timetable classes, and active attendance sessions must be reassigned first.' : 'Student academic and fee history stays on record.'} {person.isVerified ? 'Active sessions will end. The user can sign in again with their existing password and updated access.' : 'The user will activate their account with the updated role.'}</p>
      {error && <div className="um-user-modal__error" role="alert"><AlertCircle size={16} />{error}</div>}
    </div>
  </Modal>;
};

export const AddUserModal: React.FC<{
  departments: Department[];
  onSubmit: (p: RegisteredPerson) => void;
  onClose: () => void;
  initialPerson?: RegisteredPerson | null;
  error?: string;
  saving?: boolean;
}> = ({ departments, onSubmit, onClose, initialPerson, error, saving }) => {
  const isEdit = Boolean(initialPerson);
  const emailDomain = '@technoindiaeducation.com';
  const useFixedEmailDomain = !isEdit || Boolean(initialPerson?.email.toLowerCase().endsWith(emailDomain));
  const titleId = useId();
  const [f, setF] = useState({
    name: initialPerson?.name ?? '',
    email: initialPerson?.email ?? '',
    role: initialPerson?.role ?? 'student' as UserRole,
    department: initialPerson?.department ?? '',
    identifier: initialPerson?.enrollmentNo ?? initialPerson?.employeeId ?? initialPerson?.id ?? '',
    semester: initialPerson?.semester ? String(initialPerson.semester) : '',
    course: initialPerson?.course ?? '',
    phone: initialPerson?.phone ?? '',
  });
  const [localError, setLocalError] = useState('');
  const emailLocalPart = f.email.toLowerCase().endsWith(emailDomain)
    ? f.email.slice(0, -emailDomain.length)
    : f.email;
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !saving) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, saving]);
  const departmentOptions = useMemo<SuggestOption[]>(() => (
    departments.map((department) => ({
      id: department.id,
      label: department.name,
      sub: department.code,
      meta: department.course,
      badge: `${department.totalSemesters} sem`,
    }))
  ), [departments]);
  const selectedDepartment = useMemo(
    () => departments.find((department) => department.name === f.department) ?? null,
    [departments, f.department],
  );
  const selectDepartment = (option: SuggestOption) => {
    const department = departments.find((candidate) => candidate.id === option.id);
    setLocalError('');
    setF((value) => ({
      ...value,
      department: option.label,
      course: department?.course ?? value.course,
      semester: value.semester && department && Number(value.semester) > department.totalSemesters ? '' : value.semester,
    }));
  };
  const changeDepartment = (value: string) => {
    setLocalError('');
    setF((current) => ({ ...current, department: value, course: '' }));
  };
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^[^\s@]+@technoindiaeducation\.com$/.test(f.email.trim().toLowerCase())) {
      setLocalError('Use an @technoindiaeducation.com email address.');
      return;
    }
    if (!selectedDepartment) {
      setLocalError(departments.length > 0
        ? 'Select a department from the Departments page list.'
        : 'Add a department first from the Departments page.');
      return;
    }
    const identifier = f.identifier.trim();
    if (!/^\d{12}$/.test(identifier)) {
      setLocalError('University ID must be exactly 12 digits.');
      return;
    }
    const person: RegisteredPerson = {
      id: initialPerson?.id ?? identifier,
      name: f.name.trim(),
      email: f.email.trim().toLowerCase(),
      role: f.role,
      department: selectedDepartment.name,
      phone: f.phone.trim() || undefined,
      ...(f.role === 'student' ? {
        enrollmentNo: initialPerson?.enrollmentNo ?? identifier,
        semester: parseInt(f.semester) || undefined,
        course: selectedDepartment.course,
      } : {
        employeeId: initialPerson?.employeeId ?? identifier,
      }),
    };
    onSubmit(person);
  };
  return (
    <div className="modal-overlay um-user-modal-overlay" onClick={() => { if (!saving) onClose(); }}>
      <div className="modal um-user-modal" role="dialog" aria-modal="true" aria-labelledby={titleId} onClick={e => e.stopPropagation()}>
        <div className="um-user-modal__header">
          <span className="um-user-modal__icon"><UserPlus size={20} aria-hidden="true" /></span>
          <div className="um-user-modal__heading"><h3 id={titleId}>{isEdit ? 'Edit user' : 'Add a campus user'}</h3><p>{isEdit ? 'Update this directory record.' : 'Add a person to the directory before they activate their account.'}</p></div>
          <button type="button" className="modal__close" onClick={onClose} disabled={saving} aria-label="Close"><X size={18}/></button>
        </div>
        <form className="um-user-modal__form" onSubmit={submit}>
          <div className="um-user-modal__body">
          {(localError || error) && <div className="um-user-modal__error" role="alert"><AlertCircle size={16} aria-hidden="true" />{localError || error}</div>}
          <fieldset className="um-user-modal__roles" disabled={isEdit || saving}>
            <legend>Account type</legend>
            <label className={f.role === 'student' ? 'is-selected' : ''}><input type="radio" name="user-role" value="student" checked={f.role === 'student'} onChange={() => setF(v=>({...v,role:'student'}))}/><GraduationCap size={19} aria-hidden="true"/><span><strong>Student</strong><small>Enrollment record</small></span></label>
            <label className={f.role === 'teacher' ? 'is-selected' : ''}><input type="radio" name="user-role" value="teacher" checked={f.role === 'teacher'} onChange={() => setF(v=>({...v,role:'teacher'}))}/><UserIcon size={19} aria-hidden="true"/><span><strong>Faculty</strong><small>Teaching record</small></span></label>
          </fieldset>
          <div className="um-user-modal__section"><h4>Identity</h4><p>Use the details assigned by the institution.</p></div>
          <div className="form-row">
            <div className="form-group"><label htmlFor="um-user-name">Full name</label><input id="um-user-name" autoFocus required autoComplete="name" placeholder="e.g. Ananya Sharma" value={f.name} onChange={e => {setLocalError('');setF(v=>({...v,name:e.target.value}));}}/></div>
            <div className="form-group"><label htmlFor="um-user-identifier">{f.role==='student'?'University ID':'Employee ID'}</label><input id="um-user-identifier" required disabled={isEdit} inputMode="numeric" maxLength={12} pattern="\d{12}" title="Enter the 12-digit ID used during activation" placeholder="12 digits" value={f.identifier} onChange={e => setF(v=>({...v,identifier:e.target.value.replace(/\D/g, '').slice(0, 12)}))}/><small>Must match the ID used during activation.</small></div>
          </div>
          <div className="form-group"><label htmlFor="um-user-email">Institutional email</label>
            {useFixedEmailDomain ? (
              <div className="um-user-modal__email-field">
                <input id="um-user-email" type="text" required inputMode="email" autoComplete="off" autoCapitalize="none" spellCheck={false} pattern="[^@\s]+" placeholder="name" aria-describedby="um-user-email-hint" value={emailLocalPart} onChange={e => {setLocalError('');const localPart=e.target.value.replace(/@technoindiaeducation\.com$/i, '');setF(v=>({...v,email:localPart ? `${localPart}${emailDomain}` : ''}));}}/>
                <span aria-hidden="true">{emailDomain}</span>
              </div>
            ) : (
              <input id="um-user-email" type="email" required autoComplete="email" aria-describedby="um-user-email-hint" value={f.email} onChange={e => {setLocalError('');setF(v=>({...v,email:e.target.value}));}}/>
            )}
            <small id="um-user-email-hint">{useFixedEmailDomain ? 'The domain is added automatically for account activation.' : 'Use a @technoindiaeducation.com address for account activation.'}</small>
          </div>
          <div className="form-group"><label htmlFor="um-user-phone">Phone <span className="um-user-modal__optional">Optional</span></label><input id="um-user-phone" type="tel" autoComplete="tel" placeholder="Phone number" value={f.phone} onChange={e => setF(v=>({...v,phone:e.target.value}))}/></div>
          <div className="um-user-modal__section"><h4>Academic details</h4><p>Associate the person with a department.</p></div>
          <div className="form-row">
            <div className="form-group"><label htmlFor="um-user-department">Department</label>
              <div className="um-department-picker">
                <SuggestInput
                  options={departmentOptions}
                  value={f.department}
                  onSelect={selectDepartment}
                  onChange={changeDepartment}
                  placeholder={departments.length > 0 ? 'Search department' : 'No departments available'}
                  emptyText="No departments found"
                  hintLabel="departments"
                  inputId="um-user-department"
                />
              </div>
            </div>
            {f.role==='student' && <div className="form-group"><label htmlFor="um-user-semester">Semester <span className="um-user-modal__optional">Optional</span></label><input id="um-user-semester" type="number" min="1" max={selectedDepartment?.totalSemesters ?? 16} placeholder="Select semester" value={f.semester} onChange={e => setF(v=>({...v,semester:e.target.value}))}/></div>}
            {f.role==='teacher' && <div className="form-group"><label>Teaching subjects</label><small>Assign semester subjects to this faculty member in Courses → Edit department.</small></div>}
          </div>
          {f.role==='student' && selectedDepartment && <div className="um-user-modal__course"><BookOpen size={16} aria-hidden="true"/><span>Course</span><strong>{selectedDepartment.course}</strong></div>}
          </div>
          <div className="um-user-modal__footer"><span>Users activate their own account with an email code.</span><div><button type="button" className="btn btn--outline" onClick={onClose} disabled={saving}>Cancel</button><button type="submit" className="btn btn--primary" disabled={saving}><UserPlus size={16}/> {saving ? 'Saving...' : isEdit ? 'Save changes' : 'Add user'}</button></div></div>
        </form>
      </div>
    </div>
  );
};

/* ── Reset Password Modal ── */
export const ResetPasswordModal: React.FC<{ person: RegisteredPerson; tempPassword: string|null; loading: boolean; onConfirm: () => void; onClose: () => void }> = ({ person, tempPassword, loading, onConfirm, onClose }) => (
  <div className="modal-overlay" onClick={onClose}>
    <div className="modal modal--sm" onClick={e => e.stopPropagation()}>
      <div className="modal__header"><h3><KeyRound size={18}/> Reset Password</h3><button className="modal__close" onClick={onClose}><X size={18}/></button></div>
      <div className="modal__body">
        {tempPassword ? <>
          <p>Password reset for <strong>{person.name}</strong>:</p>
          <div style={{padding:'12px 16px',background:'var(--surface-2)',borderRadius:10,margin:'12px 0',fontFamily:'monospace',fontSize:16,fontWeight:700,textAlign:'center',letterSpacing:1}}>{tempPassword}</div>
          <p style={{fontSize:11,color:'var(--text-muted)'}}>Share this temporary password securely. The user should change it after login.</p>
        </> : <p>Generate a temporary password for <strong>{person.name}</strong>?</p>}
      </div>
      <div className="modal__actions">
        <button className="btn btn--outline" onClick={onClose}>{tempPassword ? 'Done' : 'Cancel'}</button>
        {!tempPassword && <button className="btn btn--primary" onClick={onConfirm} disabled={loading}><KeyRound size={14}/> Reset</button>}
      </div>
    </div>
  </div>
);
