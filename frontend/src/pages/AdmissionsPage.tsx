import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Eye,
  FileSpreadsheet,
  UserCheck,
  XCircle,
} from 'lucide-react';
import { useApp, useBreadcrumbs, type NavTrailStep } from '../context/AppContext';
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
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | AdmissionApplication['status']>('all');
  const [inspectTarget, setInspectTarget] = useState<AdmissionApplication | null>(null);
  const [rejectTarget, setRejectTarget] = useState<AdmissionApplication | null>(null);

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
        <StatCard label="Total Applications" value={counts.total} meta="2027 Intake Cycle" icon={<FileSpreadsheet size={18} />} tone="primary" />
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
