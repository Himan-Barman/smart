import React, { useMemo, useState } from 'react';
import { useApp, useBreadcrumbs, type NavTrailStep } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import {
  AlertTriangle,
  ArrowUpRight,
  BookOpen,
  Building2,
  Calendar,
  CheckCircle,
  ChevronDown,
  ClipboardList,
  Clock,
  Layers,
  MessageCircle,
  Plus,
  Scale,
  Send,
  Shield,
  User,
  XCircle,
} from 'lucide-react';
import type { Grievance } from '../types';
import {
  Button,
  ConfirmDialog,
  EmptyState,
  Input,
  Modal,
  SearchInput,
  Select,
  StatusBadge,
  Textarea,
} from '../components/ui';

const typeConfig: Record<Grievance['type'], { icon: React.ReactNode; label: string }> = {
  academic: { icon: <BookOpen size={13} />, label: 'Academic' },
  infrastructure: { icon: <Building2 size={13} />, label: 'Infrastructure' },
  administrative: { icon: <ClipboardList size={13} />, label: 'Administrative' },
  harassment: { icon: <Shield size={13} />, label: 'Harassment' },
  other: { icon: <Layers size={13} />, label: 'Other' },
};

const priorityConfig: Record<
  Grievance['priority'],
  { label: string; variant: 'success' | 'warning' | 'danger' }
> = {
  low: { label: 'Low', variant: 'success' },
  medium: { label: 'Medium', variant: 'warning' },
  high: { label: 'High', variant: 'danger' },
  critical: { label: 'Critical', variant: 'danger' },
};

const statusConfig: Record<
  Grievance['status'],
  { icon: React.ReactNode; label: string; variant: 'pending' | 'info' | 'success' | 'danger' }
> = {
  submitted: { icon: <Clock size={13} />, label: 'Submitted', variant: 'pending' },
  in_progress: { icon: <AlertTriangle size={13} />, label: 'In Progress', variant: 'info' },
  resolved: { icon: <CheckCircle size={13} />, label: 'Resolved', variant: 'success' },
  rejected: { icon: <XCircle size={13} />, label: 'Rejected', variant: 'danger' },
};

const fmtGrievanceDate = (iso: string): string => {
  const parsed = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
};

const GrievancePage: React.FC = () => {
  const { grievances, addGrievance, updateGrievance } = useApp();
  const { currentUser } = useAuth();
  const role = currentUser?.role || 'student';

  const [showForm, setShowForm] = useState(false);
  const [filterStatus, setFilterStatus] = useState<'all' | Grievance['status']>('all');
  const [search, setSearch] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [resolveId, setResolveId] = useState<string | null>(null);
  const [rejectTarget, setRejectTarget] = useState<Grievance | null>(null);
  const [resolutionText, setResolutionText] = useState('');

  useBreadcrumbs(
    (() => {
      const statusLabels: Record<string, string> = {
        all: 'All Grievances',
        submitted: 'Submitted',
        in_progress: 'In Progress',
        resolved: 'Resolved',
        rejected: 'Rejected',
      };
      const steps: NavTrailStep[] = [
        {
          label: 'Grievances',
          onClick: () => {
            setFilterStatus('all');
            setSearch('');
            setExpandedId(null);
            setShowForm(false);
          },
        },
        {
          label: statusLabels[filterStatus] ?? filterStatus,
          onClick: showForm ? () => setShowForm(false) : undefined,
        },
      ];
      if (showForm) {
        steps.push({ label: 'File Grievance' });
      }
      return steps;
    })(),
    [filterStatus, showForm],
  );

  const [form, setForm] = useState({
    type: 'academic' as Grievance['type'],
    subject: '',
    description: '',
    priority: 'medium' as Grievance['priority'],
  });

  const roleScoped = useMemo(() => {
    if (role === 'student') {
      return grievances.filter((g) => g.submittedBy === currentUser?.name);
    }
    if (role === 'teacher') {
      return grievances.filter((g) => g.assignedTo === 'teacher');
    }
    return grievances;
  }, [grievances, role, currentUser]);

  const counts = useMemo(
    () => ({
      all: roleScoped.length,
      submitted: roleScoped.filter((g) => g.status === 'submitted').length,
      in_progress: roleScoped.filter((g) => g.status === 'in_progress').length,
      resolved: roleScoped.filter((g) => g.status === 'resolved').length,
      rejected: roleScoped.filter((g) => g.status === 'rejected').length,
    }),
    [roleScoped],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return roleScoped.filter((grv) => {
      if (filterStatus !== 'all' && grv.status !== filterStatus) return false;
      if (!q) return true;
      return (
        grv.subject.toLowerCase().includes(q) ||
        grv.description.toLowerCase().includes(q) ||
        grv.submittedBy.toLowerCase().includes(q) ||
        typeConfig[grv.type].label.toLowerCase().includes(q)
      );
    });
  }, [roleScoped, filterStatus, search]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.subject.trim() || !form.description.trim()) return;
    addGrievance({
      ...form,
      submittedBy: currentUser?.name || 'Anonymous',
      submitterRole: role as 'student' | 'teacher' | 'admin',
      assignedTo: role === 'student' ? 'teacher' : 'admin',
    });
    setForm({ type: 'academic', subject: '', description: '', priority: 'medium' });
    setShowForm(false);
  };

  const handleResolve = (id: string) => {
    if (!resolutionText.trim()) return;
    updateGrievance(id, {
      status: 'resolved',
      resolution: resolutionText.trim(),
    });
    setResolveId(null);
    setResolutionText('');
  };

  const handleEscalate = (id: string) => {
    updateGrievance(id, {
      assignedTo: 'admin',
      status: 'in_progress',
    });
  };

  const canAct = (grv: Grievance) => {
    if (grv.status === 'resolved' || grv.status === 'rejected') return false;
    if (role === 'admin') return true;
    if (role === 'teacher' && grv.assignedTo === 'teacher') return true;
    return false;
  };

  const canFile = role === 'student' || role === 'teacher';

  return (
    <div className="page ops-page grievance-page">
      <section className="ops-hero">
        <div className="ops-hero__top">
          <div className="ops-hero__content">
            <h1>Grievance Redressal</h1>
            <p>
              {role === 'student'
                ? 'Submit formal academic or facility concerns and track faculty review to closure.'
                : role === 'teacher'
                  ? 'Resolve departmental tickets directly or escalate complex cases to administration.'
                  : 'Monitor campus grievance queues, priority triage, escalations, and final resolutions.'}
            </p>
          </div>
          {canFile ? (
            <div className="ops-hero__actions">
              <Button variant="primary" size="md" leftIcon={<Plus size={15} />} onClick={() => setShowForm(true)}>
                File Grievance
              </Button>
            </div>
          ) : null}
        </div>

        <div className="ops-hero__stats">
          <div className="ops-stat">
            <div className="ops-stat__icon" aria-hidden="true">
              <Scale size={18} />
            </div>
            <div className="ops-stat__copy">
              <strong>{counts.all}</strong>
              <span>Total Tickets</span>
            </div>
          </div>

          <div className="ops-stat">
            <div className="ops-stat__icon ops-stat__icon--amber" aria-hidden="true">
              <Clock size={18} />
            </div>
            <div className="ops-stat__copy">
              <strong>{counts.submitted}</strong>
              <span>Awaiting Review</span>
            </div>
          </div>

          <div className="ops-stat">
            <div className="ops-stat__icon ops-stat__icon--info" aria-hidden="true">
              <AlertTriangle size={18} />
            </div>
            <div className="ops-stat__copy">
              <strong>{counts.in_progress}</strong>
              <span>In Progress</span>
            </div>
          </div>

          <div className="ops-stat">
            <div className="ops-stat__icon ops-stat__icon--green" aria-hidden="true">
              <CheckCircle size={18} />
            </div>
            <div className="ops-stat__copy">
              <strong>{counts.resolved}</strong>
              <span>Resolved</span>
            </div>
          </div>
        </div>
      </section>

      <div className="ops-toolbar">
        <div className="ops-filter-pills" role="group" aria-label="Filter grievances by status">
          {(['all', 'submitted', 'in_progress', 'resolved', 'rejected'] as const).map((status) => (
            <button
              key={status}
              type="button"
              className={`ops-pill ${filterStatus === status ? 'is-active' : ''}`}
              onClick={() => setFilterStatus(status)}
              aria-pressed={filterStatus === status}
            >
              {status === 'all' ? (
                <span>All ({counts.all})</span>
              ) : (
                <>
                  {statusConfig[status].icon}
                  <span>
                    {statusConfig[status].label} ({counts[status]})
                  </span>
                </>
              )}
            </button>
          ))}
        </div>

        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search subject, category, author..."
          ariaLabel="Search grievances"
          className="ops-search-box"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="ops-empty-card">
          <EmptyState
            icon={<Scale size={22} />}
            title="No grievances found"
            description={
              role === 'student'
                ? 'No grievances match the active filter. Use File Grievance to submit a new concern.'
                : 'No grievances match the active filter or search term.'
            }
          />
        </div>
      ) : (
        <div className="grievance-list">
          {filtered.map((grv) => {
            const tc = typeConfig[grv.type];
            const pc = priorityConfig[grv.priority];
            const sc = statusConfig[grv.status];
            const expanded = expandedId === grv.id;
            const isResolving = resolveId === grv.id;

            return (
              <article
                key={grv.id}
                className={`grievance-card grievance-card--${grv.priority} ${expanded ? 'grievance-card--expanded' : ''}`}
              >
                <button
                  type="button"
                  className="grievance-card__main"
                  aria-expanded={expanded}
                  onClick={() => setExpandedId(expanded ? null : grv.id)}
                >
                  <div className="grievance-card__left">
                    <StatusBadge variant={pc.variant} label={pc.label} />
                    <div className="grievance-card__info">
                      <h4>{grv.subject}</h4>
                      <div className="grievance-card__meta">
                        <span className="grievance-card__meta-item">
                          {tc.icon}
                          <span>{tc.label}</span>
                        </span>
                        <span className="grievance-card__meta-item">
                          <User size={12} aria-hidden="true" />
                          <span>{grv.submittedBy}</span>
                        </span>
                        <span className="grievance-card__meta-item">
                          <Calendar size={12} aria-hidden="true" />
                          <span>{fmtGrievanceDate(grv.date)}</span>
                        </span>
                        <span className="grv-assigned-badge">
                          {grv.assignedTo === 'teacher' ? (
                            <>
                              <User size={11} aria-hidden="true" />
                              <span>Faculty</span>
                            </>
                          ) : (
                            <>
                              <Shield size={11} aria-hidden="true" />
                              <span>Admin</span>
                            </>
                          )}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="grievance-card__right">
                    <StatusBadge variant={sc.variant} label={sc.label} icon={sc.icon} />
                    <ChevronDown size={16} className="grievance-card__chevron" aria-hidden="true" />
                  </div>
                </button>

                {expanded ? (
                  <div className="grievance-card__detail">
                    <p className="grievance-card__desc">{grv.description}</p>

                    {grv.resolution ? (
                      <div className="grievance-card__resolution">
                        <MessageCircle size={15} aria-hidden="true" />
                        <div>
                          <strong>Official Resolution</strong>
                          <p>{grv.resolution}</p>
                        </div>
                      </div>
                    ) : null}

                    {canAct(grv) && !isResolving ? (
                      <div className="grv-actions">
                        <Button
                          size="sm"
                          variant="primary"
                          leftIcon={<CheckCircle size={14} />}
                          onClick={() => {
                            setResolveId(grv.id);
                            setResolutionText('');
                          }}
                        >
                          Resolve
                        </Button>
                        {role === 'teacher' && grv.assignedTo === 'teacher' ? (
                          <Button
                            size="sm"
                            variant="outline"
                            leftIcon={<ArrowUpRight size={14} />}
                            onClick={() => handleEscalate(grv.id)}
                          >
                            Escalate to Admin
                          </Button>
                        ) : null}
                        <Button
                          size="sm"
                          variant="destructive"
                          leftIcon={<XCircle size={14} />}
                          onClick={() => setRejectTarget(grv)}
                        >
                          Reject
                        </Button>
                      </div>
                    ) : null}

                    {isResolving ? (
                      <div className="grv-resolve-form">
                        <Textarea
                          label="Resolution Notes"
                          value={resolutionText}
                          onChange={(e) => setResolutionText(e.target.value)}
                          placeholder="Enter resolution summary or corrective action taken..."
                          rows={3}
                          autoFocus
                        />
                        <div className="grv-resolve-form__actions">
                          <Button variant="ghost" size="sm" onClick={() => setResolveId(null)}>
                            Cancel
                          </Button>
                          <Button
                            variant="primary"
                            size="sm"
                            leftIcon={<CheckCircle size={14} />}
                            onClick={() => handleResolve(grv.id)}
                            disabled={!resolutionText.trim()}
                          >
                            Submit Resolution
                          </Button>
                        </div>
                      </div>
                    ) : null}
                  </div>
                ) : null}
              </article>
            );
          })}
        </div>
      )}

      <Modal
        open={showForm}
        onClose={() => setShowForm(false)}
        title="File a Grievance"
        subtitle={role === 'student' ? 'Routed to department faculty for initial review' : 'Routed directly to university administration'}
        icon={<Scale size={18} />}
        footer={
          <>
            <Button variant="outline" onClick={() => setShowForm(false)}>
              Cancel
            </Button>
            <Button type="submit" form="grievance-create-form" variant="primary" leftIcon={<Send size={15} />}>
              Submit Grievance
            </Button>
          </>
        }
      >
        <form id="grievance-create-form" onSubmit={handleSubmit} className="ui-form-stack">
          <div className="grv-routing-info">
            <Shield size={15} aria-hidden="true" />
            <span>
              {role === 'student'
                ? 'Your grievance will be routed to your department faculty for review.'
                : 'Your grievance will be routed to university administration for review.'}
            </span>
          </div>

          <div className="form-row">
            <Select
              label="Category"
              value={form.type}
              onChange={(e) => setForm({ ...form, type: e.target.value as Grievance['type'] })}
            >
              {Object.entries(typeConfig).map(([key, cfg]) => (
                <option key={key} value={key}>
                  {cfg.label}
                </option>
              ))}
            </Select>
            <Select
              label="Priority"
              value={form.priority}
              onChange={(e) => setForm({ ...form, priority: e.target.value as Grievance['priority'] })}
            >
              {Object.entries(priorityConfig).map(([key, cfg]) => (
                <option key={key} value={key}>
                  {cfg.label}
                </option>
              ))}
            </Select>
          </div>

          <Input
            label="Subject"
            required
            placeholder="Brief grievance summary..."
            value={form.subject}
            onChange={(e) => setForm({ ...form, subject: e.target.value })}
          />

          <Textarea
            label="Detailed Description"
            required
            placeholder="Explain the issue, dates, and context in detail..."
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            rows={4}
          />
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(rejectTarget)}
        onClose={() => setRejectTarget(null)}
        onConfirm={() => {
          if (rejectTarget) {
            updateGrievance(rejectTarget.id, { status: 'rejected' });
          }
          setRejectTarget(null);
        }}
        title="Reject Grievance"
        description={
          rejectTarget
            ? `Mark "${rejectTarget.subject}" as rejected? This will close the grievance without resolution.`
            : ''
        }
        confirmLabel="Reject Ticket"
        tone="danger"
      />
    </div>
  );
};

export default GrievancePage;
