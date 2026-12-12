import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Eye,
  FileSpreadsheet,
  UserCheck,
  XCircle,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../api';
import type { CounsellingRequest } from '../api/admissions';
import { useApp, useBreadcrumbs, type NavTrailStep } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import type { AdmissionApplication } from '../types';
import {
  Button,
  ConfirmDialog,
  DataTable,
  Modal,
  SearchInput,
  StatCard,
  StatusBadge,
  type TableColumn,
} from '../components/ui';

const AdmissionsPage: React.FC = () => {
  const { admissions, updateAdmissionStatus } = useApp();
  const { isDemoSession } = useAuth();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | AdmissionApplication['status']>('all');
  const [inspectTarget, setInspectTarget] = useState<AdmissionApplication | null>(null);
  const [rejectTarget, setRejectTarget] = useState<AdmissionApplication | null>(null);
  const [counsellingRequests, setCounsellingRequests] = useState<CounsellingRequest[]>([]);
  const [counsellingLoading, setCounsellingLoading] = useState(true);
  const [counsellingError, setCounsellingError] = useState('');
  const [counsellingTarget, setCounsellingTarget] = useState<CounsellingRequest | null>(null);
  const [counsellingNotes, setCounsellingNotes] = useState('');
  const [counsellingSaving, setCounsellingSaving] = useState(false);

  useEffect(() => {
    if (isDemoSession) {
      setCounsellingLoading(false);
      return;
    }
    let active = true;
    api.admissions.counselling().then((items) => {
      if (active) setCounsellingRequests(items);
    }).catch((cause) => {
      if (active) setCounsellingError(cause instanceof Error ? cause.message : 'Counselling requests could not be loaded.');
    }).finally(() => {
      if (active) setCounsellingLoading(false);
    });
    return () => { active = false; };
  }, [isDemoSession]);

  const openCounselling = (item: CounsellingRequest) => {
    setCounsellingTarget(item);
    setCounsellingNotes(item.notes ?? '');
  };
  const updateCounselling = async (status: CounsellingRequest['status']) => {
    if (!counsellingTarget || counsellingSaving) return;
    setCounsellingSaving(true);
    try {
      const updated = await api.admissions.updateCounselling(counsellingTarget.id, status, counsellingNotes.trim());
      setCounsellingRequests((items) => items.map((item) => item.id === updated.id ? updated : item));
      setCounsellingTarget(null);
      toast.success('Counselling request updated');
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : 'Could not update the request');
    } finally {
      setCounsellingSaving(false);
    }
  };

  useBreadcrumbs(
    (() => {
      const statusLabels: Record<'all' | AdmissionApplication['status'], string> = {
        all: 'All Applications',
        pending: 'Pending',
        approved: 'Approved',
        waitlisted: 'Waitlisted',
        rejected: 'Rejected',
      };
      const steps: NavTrailStep[] = [
        {
          label: 'Admissions',
          onClick: () => {
            setStatusFilter('all');
            setSearch('');
            setInspectTarget(null);
            setRejectTarget(null);
          },
        },
        {
          label: statusLabels[statusFilter],
          onClick: inspectTarget ? () => setInspectTarget(null) : undefined,
        },
      ];
      if (inspectTarget) {
        steps.push({ label: inspectTarget.applicantName });
      }
      return steps;
    })(),
    [statusFilter, inspectTarget],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return admissions.filter((app) => {
      const matchStatus = statusFilter === 'all' || app.status === statusFilter;
      const matchSearch =
        !q ||
        app.applicantName.toLowerCase().includes(q) ||
        app.applicationNo.toLowerCase().includes(q) ||
        app.program.toLowerCase().includes(q) ||
        app.department.toLowerCase().includes(q);
      return matchStatus && matchSearch;
    });
  }, [admissions, search, statusFilter]);

  const counts = {
    total: admissions.length,
    pending: admissions.filter((a) => a.status === 'pending').length,
    approved: admissions.filter((a) => a.status === 'approved').length,
    waitlisted: admissions.filter((a) => a.status === 'waitlisted').length,
  };

  const columns: TableColumn<AdmissionApplication>[] = [
    {
      key: 'applicant',
      header: 'Applicant',
      sortable: true,
      sortValue: (row) => row.applicantName,
      render: (row) => (
        <div>
          <strong style={{ display: 'block' }}>{row.applicantName}</strong>
          <span style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>
            {row.applicationNo} • {row.email}
          </span>
        </div>
      ),
    },
    {
      key: 'program',
      header: 'Program & Department',
      sortable: true,
      sortValue: (row) => row.program,
      render: (row) => (
        <div>
          <strong style={{ display: 'block' }}>{row.program}</strong>
          <span style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>
            {row.department} • {row.category}
          </span>
        </div>
      ),
    },
    {
      key: 'scores',
      header: 'Merit Metrics',
      sortable: true,
      sortValue: (row) => row.entranceScore,
      render: (row) => (
        <div>
          <strong>Reported entrance score: {row.entranceScore}%</strong>
          <div style={{ fontSize: '12px', color: 'var(--color-text-secondary)' }}>
            Reported qualifying exam: {row.boardPercent}%
          </div>
        </div>
      ),
    },
    {
      key: 'appliedDate',
      header: 'Applied On',
      sortable: true,
      sortValue: (row) => row.appliedDate,
      render: (row) => row.appliedDate,
    },
    {
      key: 'status',
      header: 'Status',
      sortable: true,
      sortValue: (row) => row.status,
      render: (row) => (
        <StatusBadge
          variant={
            row.status === 'approved'
              ? 'success'
              : row.status === 'rejected'
                ? 'danger'
                : row.status === 'waitlisted'
                  ? 'warning'
                  : 'pending'
          }
          label={row.status.charAt(0).toUpperCase() + row.status.slice(1)}
        />
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => (
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <Button size="sm" variant="outline" leftIcon={<Eye size={13} />} onClick={() => setInspectTarget(row)}>
            Review
          </Button>
          {row.status === 'pending' ? (
            <Button size="sm" variant="primary" onClick={() => updateAdmissionStatus(row.id, 'approved')}>
              Approve
            </Button>
          ) : null}
        </div>
      ),
    },
  ];

  return (
    <div className="page">
      <div className="page__header">
        <div>
          <h1 className="page__title">Admissions Management</h1>
          <p className="page__subtitle">
            Review incoming program applications, verify academic merit scores, and issue admission decisions.
          </p>
        </div>
      </div>

      <div className="dash__stats-grid">
        <StatCard label="Total Applications" value={counts.total} meta="All recorded intakes" icon={<FileSpreadsheet size={18} />} tone="primary" />
        <StatCard label="Pending Review" value={counts.pending} meta="Requires committee decision" icon={<Clock size={18} />} tone="amber" />
        <StatCard label="Approved" value={counts.approved} meta="Offers issued" icon={<UserCheck size={18} />} tone="success" />
        <StatCard label="Waitlisted" value={counts.waitlisted} meta="Round 2 allotment queue" icon={<CheckCircle2 size={18} />} tone="teal" />
      </div>

      <div className="page__toolbar">
        <div className="page__filters">
          {(['all', 'pending', 'approved', 'waitlisted', 'rejected'] as const).map((status) => (
            <button
              key={status}
              type="button"
              className={`filter-chip ${statusFilter === status ? 'filter-chip--active' : ''}`}
              onClick={() => setStatusFilter(status)}
            >
              {status === 'all' ? 'All Applications' : status.charAt(0).toUpperCase() + status.slice(1)}
            </button>
          ))}
        </div>
        <div className="admissions-search">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search applicant, ID, or program..."
            ariaLabel="Search admission applications"
          />
        </div>
      </div>

      <DataTable
        data={filtered}
        columns={columns}
        pageSize={8}
        caption="University Admission Applications"
      />

      <section className="admissions-counselling" aria-labelledby="admissions-counselling-title">
        <div className="page__header">
          <div><h2 id="admissions-counselling-title" className="page__title">Counselling requests</h2><p className="page__subtitle">Follow up with prospective students who asked for guidance.</p></div>
          <span className="admissions-counselling__count">{counsellingRequests.filter((item) => item.status === 'new').length} new</span>
        </div>
        {isDemoSession ? <p className="admissions-counselling__state">Public counselling requests are available in the live administrator account.</p> : counsellingLoading ? <p className="admissions-counselling__state">Loading counselling requests…</p> : counsellingError ? <p className="admissions-counselling__state" role="alert">{counsellingError}</p> : counsellingRequests.length === 0 ? <p className="admissions-counselling__state">No counselling requests have been submitted yet.</p> : <div className="admissions-counselling__list">{counsellingRequests.map((item) => <article key={item.id} className="admissions-counselling__item"><div><div className="admissions-counselling__item-head"><strong>{item.name}</strong><StatusBadge variant={item.status === 'new' ? 'pending' : item.status === 'contacted' ? 'success' : 'neutral'} label={item.status.charAt(0).toUpperCase() + item.status.slice(1)} /></div><p>{item.program || 'Program not selected'} · {item.reference}</p><small>{new Date(item.createdAt).toLocaleDateString()}</small></div><Button size="sm" variant="outline" onClick={() => openCounselling(item)} leftIcon={<Eye size={14} />}>Review</Button></article>)}</div>}
      </section>

      <Modal open={Boolean(counsellingTarget)} onClose={() => setCounsellingTarget(null)} title={counsellingTarget ? `Counselling · ${counsellingTarget.reference}` : 'Counselling request'} footer={counsellingTarget ? <div className="admissions-counselling__modal-actions"><Button variant="outline" size="sm" disabled={counsellingSaving} onClick={() => setCounsellingTarget(null)}>Cancel</Button><Button variant="outline" size="sm" disabled={counsellingSaving} onClick={() => void updateCounselling('contacted')}>Mark contacted</Button><Button variant="primary" size="sm" disabled={counsellingSaving} onClick={() => void updateCounselling('closed')}>Close request</Button></div> : null}>
        {counsellingTarget ? <div className="admissions-counselling__details"><div className="fee-receipt-box"><div className="fee-receipt-row"><span>Name</span><strong>{counsellingTarget.name}</strong></div><div className="fee-receipt-row"><span>Email</span><strong>{counsellingTarget.email}</strong></div><div className="fee-receipt-row"><span>Phone</span><strong>{counsellingTarget.phone}</strong></div><div className="fee-receipt-row"><span>Preferred contact</span><strong>{counsellingTarget.preferredContact}</strong></div><div className="fee-receipt-row"><span>Program</span><strong>{counsellingTarget.program || 'Still exploring'}</strong></div><div className="fee-receipt-row"><span>Question</span><strong>{counsellingTarget.question || 'No question supplied'}</strong></div></div><label className="admissions-counselling__notes">Follow up notes<textarea rows={3} maxLength={5000} value={counsellingNotes} onChange={(event) => setCounsellingNotes(event.target.value)} placeholder="Record your conversation or next step" /></label></div> : null}
      </Modal>

      <Modal
        open={Boolean(inspectTarget)}
        onClose={() => setInspectTarget(null)}
        title={inspectTarget ? `Application Review — ${inspectTarget.applicationNo}` : 'Application Review'}
        footer={
          inspectTarget ? (
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <Button
                variant="destructive"
                size="sm"
                leftIcon={<XCircle size={14} />}
                onClick={() => {
                  setRejectTarget(inspectTarget);
                  setInspectTarget(null);
                }}
              >
                Reject
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={async () => {
                  if (await updateAdmissionStatus(inspectTarget.id, 'waitlisted')) setInspectTarget(null);
                }}
              >
                Waitlist
              </Button>
              <Button
                variant="primary"
                size="sm"
                leftIcon={<CheckCircle2 size={14} />}
                onClick={async () => {
                  if (await updateAdmissionStatus(inspectTarget.id, 'approved')) setInspectTarget(null);
                }}
              >
                Approve Admission
              </Button>
            </div>
          ) : null
        }
      >
        {inspectTarget ? (
          <div className="fee-receipt-box">
            <div className="fee-receipt-row"><span>Applicant Name</span><strong>{inspectTarget.applicantName}</strong></div>
            <div className="fee-receipt-row"><span>Email</span><strong>{inspectTarget.email}</strong></div>
            <div className="fee-receipt-row"><span>Phone</span><strong>{inspectTarget.phone}</strong></div>
            <div className="fee-receipt-row"><span>Program</span><strong>{inspectTarget.program} ({inspectTarget.department})</strong></div>
            <div className="fee-receipt-row"><span>Admission Category</span><strong>{inspectTarget.category}</strong></div>
            <div className="fee-receipt-row"><span>Reported Entrance Score</span><strong>{inspectTarget.entranceScore}%</strong></div>
            <div className="fee-receipt-row"><span>Reported Qualifying Exam</span><strong>{inspectTarget.boardPercent}%</strong></div>
            <div className="fee-receipt-row"><span>Reviewer Notes</span><strong>{inspectTarget.notes || 'None'}</strong></div>
          </div>
        ) : null}
      </Modal>

      <ConfirmDialog
        open={Boolean(rejectTarget)}
        onClose={() => setRejectTarget(null)}
        onConfirm={async () => {
          if (rejectTarget && await updateAdmissionStatus(rejectTarget.id, 'rejected')) setRejectTarget(null);
        }}
        title="Reject Admission Application"
        description={
          rejectTarget
            ? `Are you sure you want to reject ${rejectTarget.applicantName}'s application (${rejectTarget.applicationNo})?`
            : ''
        }
        confirmLabel="Reject Application"
        tone="danger"
      />
    </div>
  );
};

export default AdmissionsPage;
