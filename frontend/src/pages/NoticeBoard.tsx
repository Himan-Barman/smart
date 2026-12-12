import React, { useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  BookOpen,
  Building2,
  Calendar,
  GraduationCap,
  Megaphone,
  Pin,
  Plus,
  Printer,
  RefreshCw,
  Sparkles,
  Trash2,
  Users,
} from 'lucide-react';
import { useApp, useBreadcrumbs, type NavTrailStep } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import type { Notice } from '../types';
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
  type BadgeVariant,
} from '../components/ui';

type NoticeTargetRole = NonNullable<Notice['targetRole']>;

type NoticeFormState = {
  title: string;
  content: string;
  category: Notice['category'];
  author: string;
  pinned: boolean;
  targetRole: NoticeTargetRole;
  targetDepartment: string;
  targetSemester: string;
  targetCourse: string;
};

const CATEGORY_CONFIG: Record<
  Notice['category'],
  { label: string; badgeVariant: BadgeVariant; icon: React.ReactNode }
> = {
  academic: { label: 'Academic', badgeVariant: 'info', icon: <BookOpen size={12} /> },
  event: { label: 'Event', badgeVariant: 'teal', icon: <Sparkles size={12} /> },
  urgent: { label: 'Urgent', badgeVariant: 'danger', icon: <AlertTriangle size={12} /> },
  general: { label: 'General', badgeVariant: 'success', icon: <Megaphone size={12} /> },
};

const fmtNoticeDate = (raw: string): string => {
  if (!raw) return '—';
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return raw;
  return parsed.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
};

const emptyForm = (name = '', department = '', role: NoticeTargetRole = 'all'): NoticeFormState => ({
  title: '',
  content: '',
  category: 'general',
  author: name,
  pinned: false,
  targetRole: role,
  targetDepartment: department,
  targetSemester: '',
  targetCourse: '',
});

const NoticeBoard: React.FC = () => {
  const { notices, addNotice, deleteNotice, refreshNotices, departments } = useApp();
  const { currentUser, isDemoSession } = useAuth();

  const [showForm, setShowForm] = useState(false);
  const [activeNotice, setActiveNotice] = useState<Notice | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Notice | null>(null);
  const [search, setSearch] = useState('');
  const [filterCategory, setFilterCategory] = useState<'all' | Notice['category']>('all');
  const [pinnedOnly, setPinnedOnly] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [form, setForm] = useState<NoticeFormState>(() => emptyForm());

  const canPost = currentUser?.role === 'admin' || currentUser?.role === 'teacher';
  const isTeacher = currentUser?.role === 'teacher';

  useBreadcrumbs(
    (() => {
      const steps: NavTrailStep[] = [
        {
          label: 'Notices',
          onClick: () => {
            setFilterCategory('all');
            setPinnedOnly(false);
            setSearch('');
            setShowForm(false);
            setActiveNotice(null);
          },
        },
        {
          label: filterCategory === 'all' ? 'All Circulars' : CATEGORY_CONFIG[filterCategory].label,
          onClick:
            showForm || activeNotice
              ? () => {
                  setShowForm(false);
                  setActiveNotice(null);
                }
              : undefined,
        },
      ];
      if (showForm) steps.push({ label: 'Post Notice' });
      else if (activeNotice) steps.push({ label: activeNotice.title });
      return steps;
    })(),
    [filterCategory, showForm, activeNotice],
  );

  const selectedDepartment = useMemo(
    () =>
      departments.find(
        (department) =>
          department.name === form.targetDepartment ||
          department.code === form.targetDepartment ||
          department.course === form.targetDepartment,
      ),
    [departments, form.targetDepartment],
  );

  const courseOptions = useMemo(
    () => [...new Set(departments.map((department) => department.course).filter(Boolean))],
    [departments],
  );

  const semesterOptions = useMemo(() => {
    const total = selectedDepartment?.totalSemesters ?? 8;
    return Array.from({ length: total }, (_, index) => index + 1);
  }, [selectedDepartment]);

  const categoryCounts = useMemo(() => {
    const counts: Record<'all' | Notice['category'], number> = {
      all: notices.length,
      academic: 0,
      event: 0,
      urgent: 0,
      general: 0,
    };
    notices.forEach((n) => {
      counts[n.category] += 1;
    });
    return counts;
  }, [notices]);

  const pinnedTotal = useMemo(() => notices.filter((n) => n.pinned).length, [notices]);

  const filteredNotices = useMemo(() => {
    const q = search.trim().toLowerCase();
    return notices.filter((notice) => {
      if (filterCategory !== 'all' && notice.category !== filterCategory) return false;
      if (pinnedOnly && !notice.pinned) return false;
      if (q) {
        const hay = `${notice.title} ${notice.content} ${notice.author} ${notice.targetLabel ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [filterCategory, notices, pinnedOnly, search]);

  const pinnedNotices = filteredNotices.filter((notice) => notice.pinned);
  const regularNotices = filteredNotices.filter((notice) => !notice.pinned);

  const openForm = () => {
    const teacherDepartment = isTeacher ? currentUser?.department ?? '' : '';
    setForm(emptyForm(currentUser?.name ?? '', teacherDepartment, isTeacher ? 'student' : 'all'));
    setShowForm(true);
  };

  const handleRefresh = async () => {
    if (isDemoSession) {
      toast.success('Notices are up to date');
      return;
    }
    setRefreshing(true);
    try {
      await refreshNotices();
      toast.success('Notices refreshed');
    } catch {
      toast.error('Unable to refresh notices');
    } finally {
      setRefreshing(false);
    }
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!form.title.trim() || !form.content.trim() || !currentUser) return;

    addNotice({
      title: form.title.trim(),
      content: form.content.trim(),
      category: form.category,
      author: currentUser.name,
      pinned: form.pinned,
      targetRole: isTeacher ? 'student' : form.targetRole,
      targetDepartment: form.targetDepartment.trim() || undefined,
      targetSemester: form.targetSemester ? Number(form.targetSemester) : undefined,
      targetCourse: form.targetCourse.trim() || undefined,
    });

    setForm(emptyForm(currentUser.name, isTeacher ? currentUser.department : '', isTeacher ? 'student' : 'all'));
    setShowForm(false);
  };

  return (
    <div className="page notices-page">
      <section className="ntc-hero">
        <div className="ntc-hero__top">
          <div className="ntc-hero__content">
            <h1>Notice Board</h1>
            <p>Official university circulars, academic directives, event updates, and urgent announcements.</p>
          </div>
          <div className="ntc-hero__actions">
            <Button
              variant="outline"
              size="sm"
              leftIcon={<RefreshCw size={14} />}
              onClick={handleRefresh}
              disabled={refreshing}
            >
              Refresh
            </Button>
            {canPost ? (
              <Button variant="primary" size="md" leftIcon={<Plus size={15} />} onClick={openForm}>
                Post Notice
              </Button>
            ) : null}
          </div>
        </div>

        <div className="ntc-hero__stats">
          <div className="ntc-stat">
            <div className="ntc-stat__icon" aria-hidden="true">
              <Bell size={18} />
            </div>
            <div className="ntc-stat__copy">
              <strong>{notices.length}</strong>
              <span>Active Circulars</span>
            </div>
          </div>

          <div className="ntc-stat">
            <div className="ntc-stat__icon ntc-stat__icon--amber" aria-hidden="true">
              <Pin size={18} />
            </div>
            <div className="ntc-stat__copy">
              <strong>{pinnedTotal}</strong>
              <span>Pinned Priority</span>
            </div>
          </div>

          <div className="ntc-stat">
            <div className="ntc-stat__icon ntc-stat__icon--red" aria-hidden="true">
              <AlertTriangle size={18} />
            </div>
            <div className="ntc-stat__copy">
              <strong>{categoryCounts.urgent}</strong>
              <span>Urgent Notices</span>
            </div>
          </div>

          <div className="ntc-stat">
            <div className="ntc-stat__icon ntc-stat__icon--green" aria-hidden="true">
              <BookOpen size={18} />
            </div>
            <div className="ntc-stat__copy">
              <strong>{categoryCounts.academic + categoryCounts.event}</strong>
              <span>Academic &amp; Events</span>
            </div>
          </div>
        </div>
      </section>

      <div className="ntc-toolbar">
        <div className="ntc-filter-pills" role="group" aria-label="Filter notice categories">
          {(['all', 'academic', 'event', 'urgent', 'general'] as const).map((cat) => (
            <button
              key={cat}
              className={`ntc-pill ${filterCategory === cat ? 'is-active' : ''}`}
              onClick={() => setFilterCategory(cat)}
              aria-pressed={filterCategory === cat}
              type="button"
            >
              {cat === 'all' ? (
                <span>All ({categoryCounts.all})</span>
              ) : (
                <>
                  {CATEGORY_CONFIG[cat].icon}
                  <span>
                    {CATEGORY_CONFIG[cat].label} ({categoryCounts[cat]})
                  </span>
                </>
              )}
            </button>
          ))}

          {pinnedTotal > 0 ? (
            <button
              type="button"
              className={`ntc-pill ${pinnedOnly ? 'is-active' : ''}`}
              onClick={() => setPinnedOnly((prev) => !prev)}
              aria-pressed={pinnedOnly}
            >
              <Pin size={12} aria-hidden="true" />
              <span>Pinned Only</span>
            </button>
          ) : null}
        </div>

        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search circular, author, audience..."
          ariaLabel="Search notices"
          className="ntc-search-box"
        />
      </div>

      {filteredNotices.length === 0 ? (
        <div className="ntc-empty-card">
          <EmptyState
            icon={<Bell size={22} />}
            title="No notices found"
            description="Try adjusting your category filter or clearing the search term."
          />
        </div>
      ) : (
        <>
          {pinnedNotices.length > 0 ? (
            <section className="notice-section" aria-label="Pinned notices">
              <div className="notice-section__head">
                <h2 className="notice-section__title">
                  <Pin size={15} color="var(--color-primary)" aria-hidden="true" />
                  <span>Pinned Circulars</span>
                </h2>
                <span className="notice-section__count">{pinnedNotices.length} pinned</span>
              </div>
              <div className="notice-grid">
                {pinnedNotices.map((notice) => (
                  <NoticeCard
                    key={notice.id}
                    notice={notice}
                    onInspect={() => setActiveNotice(notice)}
                    onDelete={() => setDeleteTarget(notice)}
                    currentUserId={currentUser?.id}
                    currentUserRole={currentUser?.role}
                  />
                ))}
              </div>
            </section>
          ) : null}

          {regularNotices.length > 0 ? (
            <section className="notice-section" aria-label="Recent notices">
              <div className="notice-section__head">
                <h2 className="notice-section__title">
                  <Megaphone size={15} color="var(--color-secondary)" aria-hidden="true" />
                  <span>{pinnedNotices.length > 0 ? 'All Other Notices' : 'All Notices'}</span>
                </h2>
                <span className="notice-section__count">
                  {regularNotices.length} {regularNotices.length === 1 ? 'notice' : 'notices'}
                </span>
              </div>
              <div className="notice-grid">
                {regularNotices.map((notice) => (
                  <NoticeCard
                    key={notice.id}
                    notice={notice}
                    onInspect={() => setActiveNotice(notice)}
                    onDelete={() => setDeleteTarget(notice)}
                    currentUserId={currentUser?.id}
                    currentUserRole={currentUser?.role}
                  />
                ))}
              </div>
            </section>
          ) : null}
        </>
      )}

      {activeNotice ? (
        <Modal
          open
          onClose={() => setActiveNotice(null)}
          title={activeNotice.title}
          subtitle={`Issued on ${fmtNoticeDate(activeNotice.date)} by ${activeNotice.author}`}
          icon={<Megaphone size={18} />}
          size="md"
          footer={
            <>
              {(currentUser?.role === 'admin' || activeNotice.authorId === currentUser?.id) ? (
                <Button
                  variant="destructive"
                  size="sm"
                  leftIcon={<Trash2 size={14} />}
                  onClick={() => {
                    const target = activeNotice;
                    setActiveNotice(null);
                    setDeleteTarget(target);
                  }}
                  style={{ marginRight: 'auto' }}
                >
                  Delete
                </Button>
              ) : null}
              <Button variant="outline" size="sm" leftIcon={<Printer size={14} />} onClick={() => window.print()}>
                Print
              </Button>
              <Button variant="primary" size="sm" onClick={() => setActiveNotice(null)}>
                Close
              </Button>
            </>
          }
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="ntc-detail-meta">
              <StatusBadge
                variant={CATEGORY_CONFIG[activeNotice.category].badgeVariant}
                label={CATEGORY_CONFIG[activeNotice.category].label}
                icon={CATEGORY_CONFIG[activeNotice.category].icon}
              />
              {activeNotice.pinned ? <StatusBadge variant="warning" label="Pinned" icon={<Pin size={12} />} /> : null}
              <StatusBadge
                variant="neutral"
                label={activeNotice.targetLabel ?? 'All University Members'}
                icon={<Users size={12} />}
              />
            </div>

            <div className="ntc-detail-body">{activeNotice.content}</div>

            <div className="ntc-detail-info-grid">
              <div className="ntc-detail-info-cell">
                <span>Issued By</span>
                <strong>{activeNotice.author}</strong>
              </div>
              <div className="ntc-detail-info-cell">
                <span>Published Date</span>
                <strong>{fmtNoticeDate(activeNotice.date)}</strong>
              </div>
            </div>
          </div>
        </Modal>
      ) : null}

      <Modal
        open={showForm}
        onClose={() => setShowForm(false)}
        title="Publish Official Notice"
        subtitle="Broadcast updates to selected roles, departments, or semesters"
        icon={<Megaphone size={18} />}
        footer={
          <>
            <Button variant="outline" onClick={() => setShowForm(false)}>
              Cancel
            </Button>
            <Button type="submit" form="notice-create-form" variant="primary" leftIcon={<Plus size={14} />}>
              Publish Notice
            </Button>
          </>
        }
      >
        <form id="notice-create-form" onSubmit={handleSubmit} className="ui-form-stack">
          <div className="ui-field">
            <span className="ui-field__label">Category</span>
            <div className="ntc-filter-pills">
              {(['academic', 'event', 'urgent', 'general'] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  className={`ntc-pill ${form.category === cat ? 'is-active' : ''}`}
                  onClick={() => setForm({ ...form, category: cat })}
                  aria-pressed={form.category === cat}
                >
                  {CATEGORY_CONFIG[cat].icon}
                  <span>{CATEGORY_CONFIG[cat].label}</span>
                </button>
              ))}
            </div>
          </div>

          <Input
            label="Headline"
            required
            placeholder="e.g. End-Semester Examination Schedule"
            value={form.title}
            onChange={(event) => setForm({ ...form, title: event.target.value })}
          />

          <Textarea
            label="Circular Details"
            required
            placeholder="Write complete announcement details..."
            value={form.content}
            onChange={(event) => setForm({ ...form, content: event.target.value })}
            rows={4}
          />

          <div className="notice-target-box">
            <div className="notice-target-box__head">
              <Users size={16} />
              <div>
                <strong>Target Audience</strong>
                <span>Notifications are delivered immediately to matching signed-up accounts.</span>
              </div>
            </div>
            <div className="form-row">
              <Select
                label="Send To"
                value={form.targetRole}
                onChange={(event) => {
                  const targetRole = event.target.value as NoticeTargetRole;
                  setForm({
                    ...form,
                    targetRole,
                    targetSemester: targetRole === 'student' ? form.targetSemester : '',
                    targetCourse: targetRole === 'student' ? form.targetCourse : '',
                  });
                }}
                disabled={isTeacher}
              >
                <option value="all">All users</option>
                <option value="student">Students</option>
                <option value="teacher">Faculty</option>
                <option value="admin">Admins</option>
              </Select>
              {isTeacher ? (
                <Input label="Department" value={currentUser?.department ?? ''} disabled />
              ) : (
                <Select
                  label="Department"
                  value={form.targetDepartment}
                  onChange={(event) => setForm({ ...form, targetDepartment: event.target.value, targetSemester: '' })}
                >
                  <option value="">All departments</option>
                  {departments.map((department) => (
                    <option key={department.id} value={department.name}>
                      {department.name}
                    </option>
                  ))}
                </Select>
              )}
            </div>
            <div className="form-row">
              <Select
                label="Semester"
                value={form.targetSemester}
                onChange={(event) => setForm({ ...form, targetSemester: event.target.value })}
                disabled={form.targetRole !== 'student'}
              >
                <option value="">All semesters</option>
                {semesterOptions.map((semester) => (
                  <option key={semester} value={String(semester)}>
                    Semester {semester}
                  </option>
                ))}
              </Select>
              <Select
                label="Program / Course"
                value={form.targetCourse}
                onChange={(event) => setForm({ ...form, targetCourse: event.target.value })}
                disabled={form.targetRole !== 'student'}
              >
                <option value="">All courses</option>
                {courseOptions.map((course) => (
                  <option key={course} value={course}>
                    {course}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <label className="checkbox-group">
            <input
              type="checkbox"
              checked={form.pinned}
              onChange={(event) => setForm({ ...form, pinned: event.target.checked })}
            />
            <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Pin size={13} /> Pin notice to top of board
            </span>
          </label>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteNotice(deleteTarget.id);
          setDeleteTarget(null);
        }}
        title="Delete this notice?"
        itemName={deleteTarget?.title}
        itemDetail={deleteTarget?.author}
        description={
          'This notice will be removed from the institutional notice board.'
        }
        confirmLabel="Delete Notice"
        tone="danger"
      />
    </div>
  );
};

const NoticeCard: React.FC<{
  notice: Notice;
  onInspect: () => void;
  onDelete: () => void;
  currentUserId?: string;
  currentUserRole?: string;
}> = ({ notice, onInspect, onDelete, currentUserId, currentUserRole }) => {
  const cat = CATEGORY_CONFIG[notice.category];
  const canDelete = currentUserRole === 'admin' || notice.authorId === currentUserId;

  return (
    <article
      className={`notice-card ${notice.pinned ? 'notice-card--pinned' : ''} ${notice.category === 'urgent' ? 'notice-card--urgent' : ''}`}
    >
      <div className="notice-card__header">
        <StatusBadge variant={cat.badgeVariant} label={cat.label} icon={cat.icon} />
        <span className="notice-card__audience">
          {notice.targetRole === 'student' ? (
            <GraduationCap size={12} />
          ) : notice.targetRole === 'teacher' ? (
            <Building2 size={12} />
          ) : (
            <Users size={12} />
          )}
          <span>{notice.targetLabel ?? 'All University Members'}</span>
        </span>
        {notice.pinned ? (
          <span className="notice-card__pin">
            <Pin size={11} /> Pinned
          </span>
        ) : null}
        {canDelete ? (
          <button
            className="notice-card__delete"
            onClick={onDelete}
            aria-label={`Delete ${notice.title}`}
            title="Delete notice"
            type="button"
          >
            <Trash2 size={14} />
          </button>
        ) : null}
      </div>

      <h4 className="notice-card__title">
        <button type="button" className="notice-card__title-btn" onClick={onInspect}>
          {notice.title}
        </button>
      </h4>
      <p className="notice-card__content">{notice.content}</p>

      <div className="notice-card__footer">
        <span className="notice-card__author">
          <span className="notice-card__avatar" aria-hidden="true">
            {notice.author.slice(0, 1).toUpperCase()}
          </span>
          <span>{notice.author}</span>
        </span>

        <span className="notice-card__meta-right">
          <span className="notice-card__date">
            <Calendar size={12} aria-hidden="true" />
            {fmtNoticeDate(notice.date)}
          </span>
          <span className="notice-card__read">
            Read <ArrowRight size={12} aria-hidden="true" />
          </span>
        </span>
      </div>
    </article>
  );
};

export default NoticeBoard;
