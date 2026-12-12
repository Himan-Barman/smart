import React, { useMemo, useState } from 'react';
import { useApp, useBreadcrumbs, type NavTrailStep } from '../context/AppContext';
import {
  BookOpen,
  Calendar,
  CheckCircle,
  Clock,
  Eye,
  Lock,
  MessageSquare,
  Plus,
  Star,
  User,
  Wrench,
} from 'lucide-react';
import type { Feedback } from '../types';
import {
  Button,
  EmptyState,
  Input,
  Modal,
  SearchInput,
  Select,
  StatusBadge,
  Textarea,
} from '../components/ui';

const typeConfig: Record<Feedback['type'], { icon: React.ReactNode; label: string }> = {
  course: { icon: <BookOpen size={13} />, label: 'Course' },
  faculty: { icon: <User size={13} />, label: 'Faculty' },
  infrastructure: { icon: <Wrench size={13} />, label: 'Infrastructure' },
  general: { icon: <MessageSquare size={13} />, label: 'General' },
};

const statusConfig: Record<
  Feedback['status'],
  { icon: React.ReactNode; label: string; variant: 'pending' | 'info' | 'success' }
> = {
  pending: { icon: <Clock size={13} />, label: 'Pending', variant: 'pending' },
  reviewed: { icon: <Eye size={13} />, label: 'Reviewed', variant: 'info' },
  resolved: { icon: <CheckCircle size={13} />, label: 'Resolved', variant: 'success' },
};

const RATING_LABELS: Record<number, string> = {
  1: '1/5 · Poor',
  2: '2/5 · Fair',
  3: '3/5 · Good',
  4: '4/5 · Very Good',
  5: '5/5 · Excellent',
};

const fmtFeedbackDate = (iso: string): string => {
  const parsed = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
};

const FeedbackPage: React.FC = () => {
  const { feedbacks, addFeedback } = useApp();
  const [showForm, setShowForm] = useState(false);
  const [filterType, setFilterType] = useState<'all' | Feedback['type']>('all');
  const [filterStatus, setFilterStatus] = useState<'all' | Feedback['status']>('all');
  const [search, setSearch] = useState('');

  useBreadcrumbs(
    (() => {
      const typeLabels: Record<string, string> = {
        all: 'All Feedback',
        course: 'Course',
        faculty: 'Faculty',
        infrastructure: 'Infrastructure',
        general: 'General',
      };
      const steps: NavTrailStep[] = [
        {
          label: 'Feedback',
          onClick: () => {
            setFilterType('all');
            setFilterStatus('all');
            setSearch('');
            setShowForm(false);
          },
        },
        {
          label: typeLabels[filterType] ?? filterType,
          onClick: showForm ? () => setShowForm(false) : undefined,
        },
      ];
      if (showForm) {
        steps.push({ label: 'Submit Feedback' });
      }
      return steps;
    })(),
    [filterType, showForm],
  );

  const [form, setForm] = useState({
    type: 'general' as Feedback['type'],
    subject: '',
    message: '',
    rating: 0,
    anonymous: false,
  });

  const [hoverRating, setHoverRating] = useState(0);

  const counts = useMemo(
    () => ({
      all: feedbacks.length,
      course: feedbacks.filter((f) => f.type === 'course').length,
      faculty: feedbacks.filter((f) => f.type === 'faculty').length,
      infrastructure: feedbacks.filter((f) => f.type === 'infrastructure').length,
      general: feedbacks.filter((f) => f.type === 'general').length,
      resolved: feedbacks.filter((f) => f.status === 'resolved').length,
      pending: feedbacks.filter((f) => f.status === 'pending').length,
    }),
    [feedbacks],
  );

  const avgRating = useMemo(
    () =>
      feedbacks.length
        ? (feedbacks.reduce((sum, item) => sum + item.rating, 0) / feedbacks.length).toFixed(1)
        : '0.0',
    [feedbacks],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return feedbacks.filter((fb) => {
      if (filterType !== 'all' && fb.type !== filterType) return false;
      if (filterStatus !== 'all' && fb.status !== filterStatus) return false;
      if (!q) return true;
      return (
        fb.subject.toLowerCase().includes(q) ||
        fb.message.toLowerCase().includes(q) ||
        typeConfig[fb.type].label.toLowerCase().includes(q)
      );
    });
  }, [feedbacks, filterType, filterStatus, search]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.subject.trim() || !form.message.trim() || form.rating === 0) return;
    addFeedback({
      ...form,
      subject: form.subject.trim(),
      message: form.message.trim(),
    });
    setForm({ type: 'general', subject: '', message: '', rating: 0, anonymous: false });
    setHoverRating(0);
    setShowForm(false);
  };

  const activeRating = hoverRating || form.rating;

  return (
    <div className="page ops-page feedback-page">
      <section className="ops-hero">
        <div className="ops-hero__top">
          <div className="ops-hero__content">
            <h1>Campus Feedback</h1>
            <p>Share structured ratings and constructive suggestions across courses, faculty, and infrastructure.</p>
          </div>
          <div className="ops-hero__actions">
            <Button variant="primary" size="md" leftIcon={<Plus size={15} />} onClick={() => setShowForm(true)}>
              Submit Feedback
            </Button>
          </div>
        </div>

        <div className="ops-hero__stats">
          <div className="ops-stat">
            <div className="ops-stat__icon" aria-hidden="true">
              <MessageSquare size={18} />
            </div>
            <div className="ops-stat__copy">
              <strong>{counts.all}</strong>
              <span>Total Responses</span>
            </div>
          </div>

          <div className="ops-stat">
            <div className="ops-stat__icon ops-stat__icon--amber" aria-hidden="true">
              <Star size={18} />
            </div>
            <div className="ops-stat__copy">
              <strong>{avgRating} / 5</strong>
              <span className="ops-stat__stars" aria-label={`Average rating ${avgRating} out of 5`}>
                {[1, 2, 3, 4, 5].map((idx) => (
                  <Star
                    key={idx}
                    size={12}
                    fill={idx <= Math.round(Number(avgRating)) ? 'var(--color-amber)' : 'none'}
                    color="var(--color-amber)"
                  />
                ))}
              </span>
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

          <div className="ops-stat">
            <div className="ops-stat__icon ops-stat__icon--info" aria-hidden="true">
              <Clock size={18} />
            </div>
            <div className="ops-stat__copy">
              <strong>{counts.pending}</strong>
              <span>Pending Review</span>
            </div>
          </div>
        </div>
      </section>

      <div className="ops-toolbar">
        <div className="ops-filter-pills" role="group" aria-label="Filter feedback by category">
          {(['all', 'course', 'faculty', 'infrastructure', 'general'] as const).map((type) => (
            <button
              key={type}
              type="button"
              className={`ops-pill ${filterType === type ? 'is-active' : ''}`}
              onClick={() => setFilterType(type)}
              aria-pressed={filterType === type}
            >
              {type === 'all' ? (
                <span>All ({counts.all})</span>
              ) : (
                <>
                  {typeConfig[type].icon}
                  <span>
                    {typeConfig[type].label} ({counts[type]})
                  </span>
                </>
              )}
            </button>
          ))}
        </div>

        <div className="ops-toolbar__right">
          <div className="ops-select-wrap">
            <Select
              size="sm"
              aria-label="Filter by status"
              value={filterStatus}
              onChange={(event) => setFilterStatus(event.target.value as 'all' | Feedback['status'])}
            >
              <option value="all">All statuses</option>
              <option value="pending">Pending</option>
              <option value="reviewed">Reviewed</option>
              <option value="resolved">Resolved</option>
            </Select>
          </div>

          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search subject or feedback..."
            ariaLabel="Search feedback"
            className="ops-search-box"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="ops-empty-card">
          <EmptyState
            icon={<MessageSquare size={22} />}
            title="No feedback found"
            description="Adjust your category filter or submit new feedback to help improve campus quality."
          />
        </div>
      ) : (
        <div className="feedback-grid">
          {filtered.map((fb) => {
            const tc = typeConfig[fb.type];
            const sc = statusConfig[fb.status];
            return (
              <article key={fb.id} className="feedback-card">
                <div className="feedback-card__header">
                  <span className="feedback-card__type">
                    {tc.icon}
                    <span>{tc.label}</span>
                  </span>
                  <StatusBadge variant={sc.variant} label={sc.label} icon={sc.icon} />
                </div>

                <h4 className="feedback-card__subject">{fb.subject}</h4>
                <p className="feedback-card__message">{fb.message}</p>

                <div className="feedback-card__footer">
                  <div className="feedback-card__rating">
                    <span className="feedback-card__stars" aria-label={`Rated ${fb.rating} out of 5 stars`}>
                      {[1, 2, 3, 4, 5].map((idx) => (
                        <Star
                          key={idx}
                          size={14}
                          fill={idx <= fb.rating ? 'var(--color-amber)' : 'none'}
                          color="var(--color-amber)"
                        />
                      ))}
                    </span>
                    <span className="feedback-card__score">{fb.rating}/5</span>
                  </div>

                  <span className="feedback-card__date">
                    {fb.anonymous ? (
                      <span className="feedback-card__anon">
                        <Lock size={11} aria-hidden="true" />
                        <span>Anonymous</span>
                      </span>
                    ) : null}
                    <Calendar size={12} aria-hidden="true" />
                    <span>{fmtFeedbackDate(fb.date)}</span>
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <Modal
        open={showForm}
        onClose={() => setShowForm(false)}
        title="Submit Feedback"
        subtitle="Share structured course, faculty, or campus facility feedback"
        icon={<MessageSquare size={18} />}
        footer={
          <>
            <Button variant="outline" onClick={() => setShowForm(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="feedback-create-form"
              variant="primary"
              disabled={!form.subject.trim() || !form.message.trim() || form.rating === 0}
            >
              Submit Feedback
            </Button>
          </>
        }
      >
        <form id="feedback-create-form" onSubmit={handleSubmit} className="ui-form-stack">
          <div className="ui-field">
            <span className="ui-field__label">Category</span>
            <div className="ops-filter-pills">
              {(['course', 'faculty', 'infrastructure', 'general'] as const).map((type) => (
                <button
                  key={type}
                  type="button"
                  className={`ops-pill ${form.type === type ? 'is-active' : ''}`}
                  onClick={() => setForm({ ...form, type })}
                  aria-pressed={form.type === type}
                >
                  {typeConfig[type].icon}
                  <span>{typeConfig[type].label}</span>
                </button>
              ))}
            </div>
          </div>

          <Input
            label="Subject"
            required
            placeholder="e.g. Lab Equipment Maintenance or Course Pace"
            value={form.subject}
            onChange={(e) => setForm({ ...form, subject: e.target.value })}
          />

          <Textarea
            label="Message"
            required
            placeholder="Share your feedback and suggestions in detail..."
            value={form.message}
            onChange={(e) => setForm({ ...form, message: e.target.value })}
            rows={4}
          />

          <div className="ui-field">
            <span className="ui-field__label">Rating</span>
            <div className="star-rating">
              {[1, 2, 3, 4, 5].map((idx) => (
                <button
                  type="button"
                  key={idx}
                  className="star-rating__star"
                  onMouseEnter={() => setHoverRating(idx)}
                  onMouseLeave={() => setHoverRating(0)}
                  onClick={() => setForm({ ...form, rating: idx })}
                  aria-label={`Rate ${idx} out of 5`}
                  aria-pressed={form.rating === idx}
                >
                  <Star
                    size={24}
                    fill={idx <= activeRating ? 'var(--color-amber)' : 'none'}
                    color="var(--color-amber)"
                  />
                </button>
              ))}
              <span className="star-rating__label">
                {activeRating > 0 ? RATING_LABELS[activeRating] : 'Select rating'}
              </span>
            </div>
          </div>

          <label className="checkbox-group fb-anon-toggle">
            <input
              type="checkbox"
              checked={form.anonymous}
              onChange={(e) => setForm({ ...form, anonymous: e.target.checked })}
            />
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Lock size={13} aria-hidden="true" />
              Submit anonymously
            </span>
          </label>
        </form>
      </Modal>
    </div>
  );
};

export default FeedbackPage;
