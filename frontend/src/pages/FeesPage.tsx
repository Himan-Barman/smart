import React, { useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import {
  CheckCircle2,
  CreditCard,
  Download,
  FileText,
  Plus,
  Printer,
  Receipt,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { useApp, useBreadcrumbs, type NavTrailStep } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import type { FeeRecord } from '../types';
import {
  Button,
  DataTable,
  DatePicker,
  Input,
  Modal,
  SearchInput,
  Select,
  StatusBadge,
  type TableColumn,
} from '../components/ui';

const formatINR = (val: number) => `₹${val.toLocaleString('en-IN')}`;

const fmtFeeDate = (raw?: string): string => {
  if (!raw) return '—';
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return raw;
  return parsed.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
};

const csvCell = (val: unknown): string => `"${String(val ?? '').replace(/"/g, '""')}"`;

const downloadCsv = (filename: string, headers: string[], rows: Array<Array<unknown>>) => {
  const lines = [headers.map(csvCell).join(','), ...rows.map((row) => row.map(csvCell).join(','))];
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

const STATUS_BADGE_VARIANT: Record<FeeRecord['status'], 'success' | 'danger' | 'warning' | 'pending'> = {
  paid: 'success',
  overdue: 'danger',
  partial: 'warning',
  pending: 'pending',
};

const STATUS_LABEL: Record<FeeRecord['status'], string> = {
  paid: 'Paid',
  partial: 'Partial',
  pending: 'Pending',
  overdue: 'Overdue',
};

const FeesPage: React.FC = () => {
  const { fees, recordFeePayment, issueFeeRecord } = useApp();
  const { currentUser, registeredPersons, isDemoSession } = useAuth();

  const role = currentUser?.role ?? 'student';
  const isAdmin = role === 'admin';

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | FeeRecord['status']>('all');
  const [deptFilter, setDeptFilter] = useState('all');
  const [receiptTarget, setReceiptTarget] = useState<FeeRecord | null>(null);
  const [payConfirmTarget, setPayConfirmTarget] = useState<FeeRecord | null>(null);
  const [paymentReference, setPaymentReference] = useState('');
  const [showIssueModal, setShowIssueModal] = useState(false);

  useBreadcrumbs(
    (() => {
      const statusLabels: Record<'all' | FeeRecord['status'], string> = {
        all: 'All Invoices',
        paid: 'Paid',
        partial: 'Partial',
        pending: 'Pending',
        overdue: 'Overdue',
      };
      const steps: NavTrailStep[] = [
        {
          label: 'Fees',
          onClick: () => {
            setStatusFilter('all');
            setDeptFilter('all');
            setSearch('');
            setReceiptTarget(null);
            setPayConfirmTarget(null);
            setShowIssueModal(false);
          },
        },
        {
          label: statusLabels[statusFilter],
          onClick:
            receiptTarget || payConfirmTarget || showIssueModal
              ? () => {
                  setReceiptTarget(null);
                  setPayConfirmTarget(null);
                  setShowIssueModal(false);
                }
              : undefined,
        },
      ];
      if (showIssueModal) {
        steps.push({ label: 'Issue Invoice' });
      } else if (receiptTarget) {
        steps.push({ label: receiptTarget.receiptNo ? `Receipt ${receiptTarget.receiptNo}` : 'Breakdown' });
      } else if (payConfirmTarget) {
        steps.push({ label: 'Confirm Payment' });
      }
      return steps;
    })(),
    [statusFilter, receiptTarget, payConfirmTarget, showIssueModal],
  );

  const [issueForm, setIssueForm] = useState({
    studentId: '',
    studentName: '',
    enrollmentNo: '',
    department: '',
    course: '',
    semester: '',
    term: isDemoSession ? `${new Date().getFullYear()} Tuition & Lab Fee` : '',
    tuitionFee: isDemoSession ? '78000' : '',
    labFee: isDemoSession ? '8500' : '',
    examFee: isDemoSession ? '3500' : '',
    libraryFee: isDemoSession ? '2000' : '',
    dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
  });
  const eligibleStudents = useMemo(() => registeredPersons.filter((person) => person.role === 'student'), [registeredPersons]);

  const scopedFees = useMemo(() => {
    if (isAdmin) return fees;
    return fees.filter(
      (f) => f.studentId === currentUser?.id || f.enrollmentNo === currentUser?.enrollmentNo,
    );
  }, [currentUser?.enrollmentNo, currentUser?.id, fees, isAdmin]);

  const deptOptions = useMemo(
    () => Array.from(new Set(scopedFees.map((f) => f.department).filter(Boolean))).sort(),
    [scopedFees],
  );

  const statusCounts = useMemo(() => {
    const counts: Record<'all' | FeeRecord['status'], number> = {
      all: scopedFees.length,
      paid: 0,
      partial: 0,
      pending: 0,
      overdue: 0,
    };
    scopedFees.forEach((f) => {
      counts[f.status] += 1;
    });
    return counts;
  }, [scopedFees]);

  const filteredFees = useMemo(() => {
    const q = search.trim().toLowerCase();
    return scopedFees.filter((f) => {
      if (statusFilter !== 'all' && f.status !== statusFilter) return false;
      if (isAdmin && deptFilter !== 'all' && f.department !== deptFilter) return false;
      if (q) {
        const hay = `${f.studentName} ${f.enrollmentNo} ${f.term} ${f.department} ${f.receiptNo ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [deptFilter, isAdmin, scopedFees, search, statusFilter]);

  const totalBilled = scopedFees.reduce((s, f) => s + f.totalAmount, 0);
  const totalCollected = scopedFees.reduce((s, f) => s + f.paidAmount, 0);
  const totalDue = Math.max(0, totalBilled - totalCollected);
  const collectionPct = totalBilled > 0 ? Math.round((totalCollected / totalBilled) * 100) : 100;
  const pendingDueCount = scopedFees.filter((f) => f.status !== 'paid').length;
  const nextDueInvoice = useMemo(
    () => scopedFees.find((f) => f.status !== 'paid' && f.totalAmount > f.paidAmount),
    [scopedFees],
  );

  const computedIssueTotal =
    (Number(issueForm.tuitionFee) || 0) +
    (Number(issueForm.labFee) || 0) +
    (Number(issueForm.examFee) || 0) +
    (Number(issueForm.libraryFee) || 0);

  const handleIssueInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!issueForm.studentId) {
      toast.error('Choose a student from the university directory.');
      return;
    }
    if (computedIssueTotal <= 0) {
      toast.error('Invoice total amount must be greater than ₹0.');
      return;
    }
    const tuitionFee = Math.max(0, Number(issueForm.tuitionFee) || 0);
    const labFee = Math.max(0, Number(issueForm.labFee) || 0);
    const examFee = Math.max(0, Number(issueForm.examFee) || 0);
    const libraryFee = Math.max(0, Number(issueForm.libraryFee) || 0);
    const saved = await issueFeeRecord({
      studentId: issueForm.studentId.trim() || issueForm.enrollmentNo.trim(),
      studentName: issueForm.studentName.trim(),
      enrollmentNo: issueForm.enrollmentNo.trim(),
      department: issueForm.department,
      course: issueForm.course.trim(),
      semester: Number(issueForm.semester) || 4,
      term: issueForm.term.trim(),
      tuitionFee,
      labFee,
      examFee,
      libraryFee,
      totalAmount: tuitionFee + labFee + examFee + libraryFee,
      dueDate: issueForm.dueDate,
    });
    if (saved) setShowIssueModal(false);
  };

  const handleExportCsv = () => {
    downloadCsv(
      'institutional-fee-ledger.csv',
      ['Invoice ID', 'Student', 'Enrollment', 'Department', 'Program', 'Semester', 'Fee Term', 'Billed', 'Paid', 'Status', 'Due Date', 'Receipt No'],
      filteredFees.map((f) => [
        f.id,
        f.studentName,
        f.enrollmentNo,
        f.department,
        f.course,
        f.semester,
        f.term,
        f.totalAmount,
        f.paidAmount,
        f.status,
        f.dueDate,
        f.receiptNo ?? '-',
      ]),
    );
    toast.success(`Exported ${filteredFees.length} fee records`);
  };

  const columns: TableColumn<FeeRecord>[] = [
    ...(isAdmin
      ? [
          {
            key: 'student',
            header: 'Student',
            sortable: true,
            sortValue: (row: FeeRecord) => row.studentName,
            render: (row: FeeRecord) => (
              <div className="fee-student-cell">
                <div className="fee-avatar" aria-hidden="true">
                  {row.studentName.slice(0, 1).toUpperCase()}
                </div>
                <div>
                  <strong className="fee-cell-title">{row.studentName}</strong>
                  <span className="fee-cell-sub">
                    {row.enrollmentNo} · {row.department}
                  </span>
                </div>
              </div>
            ),
          },
        ]
      : []),
    {
      key: 'term',
      header: 'Fee Term & Program',
      sortable: true,
      sortValue: (row) => row.term,
      render: (row) => (
        <div>
          <strong className="fee-cell-title">{row.term}</strong>
          <span className="fee-cell-sub">
            {row.course} · Semester {row.semester}
          </span>
        </div>
      ),
    },
    {
      key: 'amount',
      header: 'Settlement',
      sortable: true,
      sortValue: (row) => row.totalAmount,
      render: (row) => {
        const pct = row.totalAmount > 0 ? Math.min(100, Math.round((row.paidAmount / row.totalAmount) * 100)) : 100;
        const due = Math.max(0, row.totalAmount - row.paidAmount);
        return (
          <div className="fee-ratio">
            <div className="fee-ratio__top">
              <strong>{formatINR(row.totalAmount)}</strong>
              <span>{due === 0 ? 'Settled' : `Due ${formatINR(due)}`}</span>
            </div>
            <div className="fee-ratio__bar" aria-hidden="true">
              <div
                className={`fee-ratio__fill ${
                  row.status === 'paid' ? 'is-paid' : row.status === 'overdue' ? 'is-overdue' : ''
                }`}
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        );
      },
    },
    {
      key: 'dueDate',
      header: 'Due Date & Receipt',
      sortable: true,
      sortValue: (row) => row.dueDate,
      render: (row) => (
        <div>
          <span className="fee-cell-title">{fmtFeeDate(row.dueDate)}</span>
          {row.receiptNo ? (
            <span className="fee-receipt-code">{row.receiptNo}</span>
          ) : (
            <span className="fee-cell-sub">Awaiting settlement</span>
          )}
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      sortable: true,
      sortValue: (row) => row.status,
      render: (row) => (
        <StatusBadge variant={STATUS_BADGE_VARIANT[row.status]} label={STATUS_LABEL[row.status]} />
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => (
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {row.status === 'paid' ? (
            <Button size="sm" variant="outline" leftIcon={<Receipt size={13} />} onClick={() => setReceiptTarget(row)}>
              Receipt
            </Button>
          ) : (
            <>
              <Button size="sm" variant="outline" onClick={() => setReceiptTarget(row)}>
                Breakdown
              </Button>
              {isAdmin ? <Button size="sm" variant="primary" onClick={() => setPayConfirmTarget(row)}>Record Payment</Button> : null}
            </>
          )}
        </div>
      ),
    },
  ];

  const receiptBalanceDue = receiptTarget ? Math.max(0, receiptTarget.totalAmount - receiptTarget.paidAmount) : 0;

  return (
    <div className="page fees-page">
      <section className="fee-hero">
        <div className="fee-hero__top">
          <div className="fee-hero__content">
            <h1>{isAdmin ? 'Fee Collection & Ledger' : 'Student Fee Portal'}</h1>
            <p>
              {isAdmin
                ? 'Reconcile tuition invoices, monitor settlement efficiency, and manage overdue balances.'
                : 'Review semester tuition breakdowns, due dates, and download verified payment receipts.'}
            </p>
          </div>
          <div className="fee-hero__actions">
            {isAdmin ? (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  leftIcon={<Download size={14} />}
                  onClick={handleExportCsv}
                  disabled={filteredFees.length === 0}
                >
                  Export CSV
                </Button>
                <Button variant="primary" size="md" leftIcon={<Plus size={15} />} onClick={() => setShowIssueModal(true)}>
                  Issue Invoice
                </Button>
              </>
            ) : nextDueInvoice ? (
              <span className="fee-payment-guidance">Payments are recorded by the campus accounts office.</span>
            ) : null}
          </div>
        </div>

        <div className="fee-hero__stats">
          <div className="fee-stat">
            <div className="fee-stat__icon" aria-hidden="true">
              <FileText size={18} />
            </div>
            <div className="fee-stat__copy">
              <strong>{formatINR(totalBilled)}</strong>
              <span>{scopedFees.length} {scopedFees.length === 1 ? 'Invoice Billed' : 'Invoices Billed'}</span>
            </div>
          </div>

          <div className="fee-stat">
            <div className="fee-stat__icon fee-stat__icon--green" aria-hidden="true">
              <CheckCircle2 size={18} />
            </div>
            <div className="fee-stat__copy">
              <strong>{formatINR(totalCollected)}</strong>
              <span>{isAdmin ? 'Total Collected' : 'Amount Settled'}</span>
            </div>
          </div>

          <div className="fee-stat">
            <div className={`fee-stat__icon ${totalDue > 0 ? 'fee-stat__icon--red' : 'fee-stat__icon--green'}`} aria-hidden="true">
              <Wallet size={18} />
            </div>
            <div className="fee-stat__copy">
              <strong>{formatINR(totalDue)}</strong>
              <span>{totalDue === 0 ? 'All Dues Settled' : `${pendingDueCount} Unsettled ${pendingDueCount === 1 ? 'Invoice' : 'Invoices'}`}</span>
            </div>
          </div>

          <div className="fee-stat">
            <div className="fee-stat__icon fee-stat__icon--teal" aria-hidden="true">
              <TrendingUp size={18} />
            </div>
            <div className="fee-stat__copy">
              <strong>{collectionPct}%</strong>
              <span>{isAdmin ? 'Collection Rate' : 'Settlement Rate'}</span>
            </div>
          </div>
        </div>
      </section>

      <div className="fee-toolbar">
        <div className="fee-filter-pills" role="group" aria-label="Filter fee status">
          {(['all', 'paid', 'partial', 'pending', 'overdue'] as const).map((status) => {
            if (status === 'partial' && statusCounts.partial === 0 && statusFilter !== 'partial') return null;
            return (
              <button
                key={status}
                type="button"
                className={`fee-pill ${statusFilter === status ? 'is-active' : ''}`}
                onClick={() => setStatusFilter(status)}
              >
                <span>{status === 'all' ? 'All Invoices' : STATUS_LABEL[status]}</span>
                <span>({statusCounts[status]})</span>
              </button>
            );
          })}
        </div>

        <div className="fee-toolbar__right">
          {isAdmin && deptOptions.length > 1 ? (
            <div className="fee-dept-select">
              <Select
                size="sm"
                aria-label="Filter by department"
                value={deptFilter}
                onChange={(e) => setDeptFilter(e.target.value)}
              >
                <option value="all">All Departments</option>
                {deptOptions.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </Select>
            </div>
          ) : null}

          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder={isAdmin ? 'Search student, enrollment, receipt...' : 'Search term or receipt...'}
            ariaLabel="Search fee records"
            className="fee-search-box"
          />
        </div>
      </div>

      <DataTable
        data={filteredFees}
        columns={columns}
        pageSize={8}
        caption="University Fee Records"
        emptyTitle="No fee records match your filters"
        emptyDescription="Clear your search query or change the payment status filter."
      />

      <Modal
        open={Boolean(receiptTarget)}
        onClose={() => setReceiptTarget(null)}
        title={receiptTarget?.status === 'paid' ? `Official Fee Receipt · ${receiptTarget.receiptNo}` : 'Fee Invoice Breakdown'}
        subtitle={receiptTarget ? receiptTarget.term : undefined}
        icon={<Receipt size={18} />}
        size="md"
        footer={
          <>
            <Button variant="outline" leftIcon={<Printer size={14} />} onClick={() => window.print()}>
              Print
            </Button>
            {isAdmin && receiptTarget && receiptTarget.status !== 'paid' ? (
              <Button
                variant="primary"
                leftIcon={<CreditCard size={14} />}
                onClick={() => {
                  const target = receiptTarget;
                  setReceiptTarget(null);
                  setPayConfirmTarget(target);
                }}
              >
                Record {formatINR(receiptBalanceDue)}
              </Button>
            ) : (
              <Button variant="primary" onClick={() => setReceiptTarget(null)}>
                Close
              </Button>
            )}
          </>
        }
      >
        {receiptTarget ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="fee-modal-student">
              <div>
                <strong style={{ fontSize: '15px', display: 'block', color: 'var(--color-text-primary)' }}>
                  {receiptTarget.studentName}
                </strong>
                <span style={{ fontSize: '12.5px', color: 'var(--color-text-secondary)' }}>
                  {receiptTarget.enrollmentNo} · {receiptTarget.department} · {receiptTarget.course} (Sem {receiptTarget.semester})
                </span>
              </div>
              <StatusBadge
                variant={STATUS_BADGE_VARIANT[receiptTarget.status]}
                label={STATUS_LABEL[receiptTarget.status]}
              />
            </div>

            <div className="fee-modal-meta-grid">
              <div className="fee-modal-meta-item">
                <span>Due Date</span>
                <strong>{fmtFeeDate(receiptTarget.dueDate)}</strong>
              </div>
              <div className="fee-modal-meta-item">
                <span>{receiptTarget.paidDate ? 'Settled On' : 'Receipt Reference'}</span>
                <strong>{receiptTarget.paidDate ? fmtFeeDate(receiptTarget.paidDate) : receiptTarget.receiptNo ?? receiptTarget.id}</strong>
              </div>
            </div>

            <div className="fee-receipt-box">
              <div className="fee-receipt-row">
                <span>Tuition Fee</span>
                <strong>{formatINR(receiptTarget.tuitionFee)}</strong>
              </div>
              <div className="fee-receipt-row">
                <span>Laboratory &amp; Workshop Fee</span>
                <strong>{formatINR(receiptTarget.labFee)}</strong>
              </div>
              <div className="fee-receipt-row">
                <span>Examination Fee</span>
                <strong>{formatINR(receiptTarget.examFee)}</strong>
              </div>
              <div className="fee-receipt-row">
                <span>Library &amp; Digital Resources</span>
                <strong>{formatINR(receiptTarget.libraryFee)}</strong>
              </div>
              <div className="fee-receipt-row fee-receipt-total">
                <span>Total Billed</span>
                <span>{formatINR(receiptTarget.totalAmount)}</span>
              </div>
              <div className="fee-receipt-row">
                <span>Amount Paid</span>
                <strong style={{ color: 'var(--color-success)' }}>{formatINR(receiptTarget.paidAmount)}</strong>
              </div>
              {receiptTarget.paymentReference ? <div className="fee-receipt-row"><span>Payment Reference</span><strong>{receiptTarget.paymentReference}</strong></div> : null}
              {receiptBalanceDue > 0 ? (
                <div className="fee-receipt-row">
                  <span>Balance Remaining</span>
                  <strong style={{ color: 'var(--color-danger)' }}>{formatINR(receiptBalanceDue)}</strong>
                </div>
              ) : null}
            </div>
          </div>
        ) : null}
      </Modal>

      <Modal
        open={Boolean(payConfirmTarget)}
        onClose={() => { setPayConfirmTarget(null); setPaymentReference(''); }}
        title="Record Verified Offline Payment"
        subtitle={payConfirmTarget ? `${payConfirmTarget.studentName} · ${payConfirmTarget.term}` : undefined}
        icon={<Receipt size={18} />}
        size="sm"
        footer={<>
          <Button variant="outline" onClick={() => { setPayConfirmTarget(null); setPaymentReference(''); }}>Cancel</Button>
          <Button variant="primary" disabled={paymentReference.trim().length < 4} onClick={async () => {
            if (!payConfirmTarget) return;
            if (await recordFeePayment(payConfirmTarget.id, paymentReference.trim())) {
              setPayConfirmTarget(null);
              setPaymentReference('');
            }
          }}>Record Payment</Button>
        </>}
      >
        <div className="ui-form-stack">
          <p>Confirm the accounts office has received {payConfirmTarget ? formatINR(payConfirmTarget.totalAmount - payConfirmTarget.paidAmount) : ''} before issuing a receipt.</p>
          <Input label="Bank / cash receipt reference" required value={paymentReference} onChange={(event) => setPaymentReference(event.target.value)} placeholder="Enter a verified transaction reference" />
        </div>
      </Modal>

      <Modal
        open={showIssueModal}
        onClose={() => setShowIssueModal(false)}
        title="Issue Student Fee Invoice"
        subtitle="Generate an itemized fee invoice for a student enrollment"
        icon={<FileText size={18} />}
        size="md"
      >
        <form onSubmit={handleIssueInvoice} className="ui-form-stack">
          <Select label="Student in university directory" required value={issueForm.studentId} onChange={(event) => {
            const student = eligibleStudents.find((person) => person.id === event.target.value);
            setIssueForm((previous) => ({ ...previous, studentId: student?.id ?? '', studentName: student?.name ?? '', enrollmentNo: student?.enrollmentNo ?? '', department: student?.department ?? '', course: student?.course ?? '', semester: student?.semester ? String(student.semester) : '' }));
          }}>
            <option value="">Choose a student</option>
            {eligibleStudents.map((student) => <option key={student.id} value={student.id}>{student.name} · {student.enrollmentNo ?? student.id}</option>)}
          </Select>
          {issueForm.studentId ? <div className="fee-student-summary">{issueForm.department} · {issueForm.course} · Semester {issueForm.semester}</div> : null}

          <Input
            label="Fee Term"
            required
            value={issueForm.term}
            onChange={(e) => setIssueForm({ ...issueForm, term: e.target.value })}
          />

          <div className="form-row">
            <Input
              label="Tuition Fee (INR)"
              type="number"
              min="0"
              required
              value={issueForm.tuitionFee}
              onChange={(e) => setIssueForm({ ...issueForm, tuitionFee: e.target.value })}
            />
            <Input
              label="Lab Fee (INR)"
              type="number"
              min="0"
              required
              value={issueForm.labFee}
              onChange={(e) => setIssueForm({ ...issueForm, labFee: e.target.value })}
            />
          </div>

          <div className="form-row">
            <Input
              label="Examination Fee (INR)"
              type="number"
              min="0"
              required
              value={issueForm.examFee}
              onChange={(e) => setIssueForm({ ...issueForm, examFee: e.target.value })}
            />
            <Input
              label="Library Fee (INR)"
              type="number"
              min="0"
              required
              value={issueForm.libraryFee}
              onChange={(e) => setIssueForm({ ...issueForm, libraryFee: e.target.value })}
            />
          </div>

          <DatePicker
            label="Payment Due Date"
            required
            value={issueForm.dueDate}
            onChange={(e) => setIssueForm({ ...issueForm, dueDate: e.target.value })}
          />

          <div className="fee-issue-total">
            <span>Total Invoice Payable</span>
            <strong>{formatINR(computedIssueTotal)}</strong>
          </div>

          <div className="modal__actions">
            <Button variant="outline" onClick={() => setShowIssueModal(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" leftIcon={<CreditCard size={14} />}>
              Issue Invoice
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default FeesPage;
