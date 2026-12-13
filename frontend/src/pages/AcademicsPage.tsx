import React, { useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  Plus,
  Printer,
  Send,
  Users,
} from 'lucide-react';
import { useApp, useBreadcrumbs } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import type { Assignment, ExamScheduleItem, StudentMarkRecord } from '../types';
import {
  Button,
  Card,
  CardBody,
  CardHeader,
  DataTable,
  DatePicker,
  EmptyState,
  Input,
  Modal,
  SearchInput,
  Select,
  StatCard,
  StatusBadge,
  Tabs,
  Textarea,
  type TableColumn,
} from '../components/ui';

const AcademicsPage: React.FC = () => {
  const {
    assignments,
    createAssignment,
    submitAssignment,
    gradeAssignment,
    exams,
    addExamSchedule,
    updateExamStatus,
    marks,
    academicRoster,
    upsertStudentMark,
    publishDepartmentMarks,
    departments,
    schedule,
  } = useApp();
  const { currentUser } = useAuth();

  const role = currentUser?.role ?? 'student';
  const canTeach = role === 'teacher' || role === 'admin';
  const availableDepartments = useMemo(() => {
    if (role === 'admin') return departments;
    const key = currentUser?.department.trim().toLowerCase() ?? '';
    const matching = departments.filter((department) =>
      [department.name, department.code, department.course, `${department.name} (${department.code})`]
        .some((alias) => alias.toLowerCase() === key) || department.semesters.some((semester) => semester.subjects.some((subject) => subject.facultyPersonId === currentUser?.id)));
    const facultyIds = [currentUser?.id, currentUser?.employeeId].filter(Boolean);
    return matching.map((department) => ({
      ...department,
      semesters: department.semesters.map((semester) => ({
        ...semester,
        subjects: semester.subjects.filter((subject) => subject.facultyPersonId === currentUser?.id || schedule.some((slot) =>
          facultyIds.includes(slot.facultyId) && slot.semester === semester.semester && slot.courseCode === subject.code)),
      })).filter((semester) => semester.subjects.length > 0),
    })).filter((department) => department.semesters.length > 0);
  }, [currentUser?.department, currentUser?.employeeId, currentUser?.id, departments, role, schedule]);

  const [activeTab, setActiveTab] = useState<'assignments' | 'exams' | 'results' | 'roster'>('assignments');
  const [search, setSearch] = useState('');

  useBreadcrumbs(
    (() => {
      const tabLabels: Record<'assignments' | 'exams' | 'results' | 'roster', string> = {
        assignments: 'Assignments',
        exams: 'Exam Schedule',
        results: canTeach ? 'Marks Entry & Results' : 'Results & Transcript',
        roster: 'Student Roster',
      };
      return [
        {
          label: 'Assessments',
          onClick: () => {
            setActiveTab('assignments');
            setSearch('');
          },
        },
        { label: tabLabels[activeTab] },
      ];
    })(),
    [activeTab, canTeach],
  );

  // Create Assignment Modal (Teacher/Admin)
  const [showCreateAssignment, setShowCreateAssignment] = useState(false);
  const [asgForm, setAsgForm] = useState({
    courseCode: 'CS301',
    courseName: 'Data Structures',
    department: currentUser?.department || 'Computer Science',
    semester: '4',
    title: '',
    description: '',
    dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
    maxMarks: '25',
  });

  // Student Submit Assignment Modal
  const [submitTarget, setSubmitTarget] = useState<Assignment | null>(null);
  const [submissionNote, setSubmissionNote] = useState('');

  // Teacher Grade Submission Modal
  const [gradeTarget, setGradeTarget] = useState<{
    assignment: Assignment;
    studentId: string;
    studentName: string;
    marks: string;
    feedback: string;
  } | null>(null);

  // Schedule Exam Modal
  const [showExamModal, setShowExamModal] = useState(false);
  const [examForm, setExamForm] = useState({
    courseCode: 'CS301',
    courseName: 'Data Structures',
    department: currentUser?.department || 'Computer Science',
    semester: '4',
    examType: 'End-Semester' as ExamScheduleItem['examType'],
    date: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
    startTime: '10:00',
    endTime: '13:00',
    room: 'Examination Hall A-101',
    invigilator: currentUser?.name || 'Dr. Rajesh Kumar',
  });

  // Inline mark edits
  const [markDrafts, setMarkDrafts] = useState<Record<string, { internal: number; external: number }>>({});
  const [publishSelection, setPublishSelection] = useState('');
  const draftGroups = useMemo(() => Array.from(new Map(marks.filter((mark) => mark.status === 'draft').map((mark) => {
    const key = `${mark.courseCode}|${mark.department}|${mark.semester}`;
    return [key, { key, courseCode: mark.courseCode, department: mark.department, semester: mark.semester }] as const;
  })).values()), [marks]);
  const selectedDraftGroup = draftGroups.find((group) => group.key === publishSelection) ?? draftGroups[0];

  const initialCourse = () => {
    const department = availableDepartments[0];
    const semester = department?.semesters.find((item) => item.subjects.length > 0);
    const subject = semester?.subjects[0];
    return department && semester && subject
      ? { department: department.name, semester: String(semester.semester), courseCode: subject.code, courseName: subject.name }
      : null;
  };

  const updateCourseSelection = (departmentName: string, semesterValue?: string, subjectCode?: string) => {
    const department = availableDepartments.find((item) => item.name === departmentName);
    const semester = department?.semesters.find((item) => String(item.semester) === semesterValue && item.subjects.length > 0)
      ?? department?.semesters.find((item) => item.subjects.length > 0);
    const subject = semester?.subjects.find((item) => item.code === subjectCode) ?? semester?.subjects[0];
    return { department: department?.name ?? '', semester: semester ? String(semester.semester) : '', courseCode: subject?.code ?? '', courseName: subject?.name ?? '' };
  };

  const openAssignmentForm = () => {
    const course = initialCourse();
    if (!course) return;
    setAsgForm((previous) => ({ ...previous, ...course }));
    setShowCreateAssignment(true);
  };

  const openExamForm = () => {
    const course = initialCourse();
    if (!course) return;
    setExamForm((previous) => ({ ...previous, ...course }));
    setShowExamModal(true);
  };

  const asgDepartment = availableDepartments.find((item) => item.name === asgForm.department);
  const asgSemester = asgDepartment?.semesters.find((item) => String(item.semester) === asgForm.semester);
  const examDepartment = availableDepartments.find((item) => item.name === examForm.department);
  const examSemester = examDepartment?.semesters.find((item) => String(item.semester) === examForm.semester);

  const studentId = currentUser?.id ?? 'STU001';
  const enrollmentNo = currentUser?.enrollmentNo ?? 'CS2024001';

  const filteredAssignments = useMemo(() => {
    const q = search.trim().toLowerCase();
    return assignments.filter(
      (a) =>
        !q ||
        a.title.toLowerCase().includes(q) ||
        a.courseCode.toLowerCase().includes(q) ||
        a.courseName.toLowerCase().includes(q),
    );
  }, [assignments, search]);

  const filteredExams = useMemo(() => {
    const q = search.trim().toLowerCase();
    return exams.filter(
      (e) =>
        !q ||
        e.courseCode.toLowerCase().includes(q) ||
        e.courseName.toLowerCase().includes(q) ||
        e.room.toLowerCase().includes(q),
    );
  }, [exams, search]);

  const visibleMarks = useMemo(() => {
    const q = search.trim().toLowerCase();
    const base =
      role === 'student'
        ? marks.filter(
            (m) =>
              m.status === 'published' &&
              (m.studentId === studentId || m.enrollmentNo === enrollmentNo),
          )
        : marks;
    return base.filter(
      (m) =>
        !q ||
        m.studentName.toLowerCase().includes(q) ||
        m.enrollmentNo.toLowerCase().includes(q) ||
        m.courseCode.toLowerCase().includes(q) ||
        m.courseName.toLowerCase().includes(q),
    );
  }, [enrollmentNo, marks, role, search, studentId]);

  const studentSgpa = useMemo(() => {
    const studentRows = marks.filter(
      (m) => m.status === 'published' && (m.studentId === studentId || m.enrollmentNo === enrollmentNo),
    );
    const credits = studentRows.reduce((s, m) => s + m.credits, 0);
    if (credits === 0) return '0.00';
    return (studentRows.reduce((s, m) => s + m.gradePoints * m.credits, 0) / credits).toFixed(2);
  }, [enrollmentNo, marks, studentId]);

  const handleCreateAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!asgForm.title.trim()) return;
    const saved = await createAssignment({
      courseCode: asgForm.courseCode.trim().toUpperCase(),
      courseName: asgForm.courseName.trim(),
      department: asgForm.department,
      semester: Number(asgForm.semester) || 4,
      title: asgForm.title.trim(),
      description: asgForm.description.trim() || 'Complete the assignment guidelines and submit before deadline.',
      dueDate: asgForm.dueDate,
      maxMarks: Number(asgForm.maxMarks) || 25,
      facultyName: currentUser?.name || 'Faculty',
      facultyId: currentUser?.id || 'TCH001',
    });
    if (saved) {
      setAsgForm((prev) => ({ ...prev, title: '', description: '' }));
      setShowCreateAssignment(false);
    }
  };

  const handleSubmitWork = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!submitTarget || !submissionNote.trim()) return;
    if (await submitAssignment(submitTarget.id, submissionNote.trim())) {
      setSubmitTarget(null);
      setSubmissionNote('');
    }
  };

  const handleSaveGrade = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!gradeTarget) return;
    const score = Math.min(gradeTarget.assignment.maxMarks, Math.max(0, Number(gradeTarget.marks) || 0));
    if (await gradeAssignment(gradeTarget.assignment.id, gradeTarget.studentId, score, gradeTarget.feedback.trim())) {
      setGradeTarget(null);
    }
  };

  const handleCreateExam = async (e: React.FormEvent) => {
    e.preventDefault();
    const saved = await addExamSchedule({
      courseCode: examForm.courseCode.trim().toUpperCase(),
      courseName: examForm.courseName.trim(),
      department: examForm.department,
      semester: Number(examForm.semester) || 4,
      examType: examForm.examType,
      date: examForm.date,
      startTime: examForm.startTime,
      endTime: examForm.endTime,
      room: examForm.room.trim(),
      invigilator: examForm.invigilator.trim(),
      status: 'scheduled',
    });
    if (saved) setShowExamModal(false);
  };

  const examColumns: TableColumn<ExamScheduleItem>[] = [
    {
      key: 'course',
      header: 'Course',
      sortable: true,
      sortValue: (row) => row.courseCode,
      render: (row) => (
        <div>
          <strong style={{ display: 'block', color: 'var(--color-text-primary)' }}>{row.courseCode}</strong>
          <span style={{ fontSize: '12px', color: 'var(--color-text-secondary)' }}>{row.courseName}</span>
        </div>
      ),
    },
    {
      key: 'type',
      header: 'Assessment',
      sortable: true,
      sortValue: (row) => row.examType,
      render: (row) => (
        <div>
          <span style={{ fontWeight: 600 }}>{row.examType}</span>
          <div style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>
            {row.department} • Sem {row.semester}
          </div>
        </div>
      ),
    },
    {
      key: 'date',
      header: 'Date & Time',
      sortable: true,
      sortValue: (row) => row.date,
      render: (row) => (
        <div>
          <strong style={{ display: 'block' }}>{row.date}</strong>
          <span style={{ fontSize: '12px', color: 'var(--color-text-secondary)' }}>
            {row.startTime} – {row.endTime}
          </span>
        </div>
      ),
    },
    {
      key: 'room',
      header: 'Venue & Invigilator',
      render: (row) => (
        <div>
          <span style={{ display: 'block', fontWeight: 500 }}>{row.room}</span>
          <span style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>{row.invigilator}</span>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      sortable: true,
      sortValue: (row) => row.status,
      render: (row) => (
        <StatusBadge
          variant={
            row.status === 'completed'
              ? 'success'
              : row.status === 'evaluation_pending'
                ? 'warning'
                : 'info'
          }
          label={
            row.status === 'completed'
              ? 'Completed'
              : row.status === 'evaluation_pending'
                ? 'Evaluation Pending'
                : 'Scheduled'
          }
        />
      ),
    },
    ...(canTeach
      ? [
          {
            key: 'actions',
            header: 'Action',
            render: (row: ExamScheduleItem) =>
              row.status !== 'completed' ? (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => updateExamStatus(row.id, 'completed')}
                >
                  Mark Completed
                </Button>
              ) : (
                <span style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>Finalized</span>
              ),
          },
        ]
      : []),
  ];

  const markColumns: TableColumn<StudentMarkRecord>[] = [
    ...(canTeach
      ? [
          {
            key: 'student',
            header: 'Student',
            sortable: true,
            sortValue: (row: StudentMarkRecord) => row.studentName,
            render: (row: StudentMarkRecord) => (
              <div>
                <strong style={{ display: 'block' }}>{row.studentName}</strong>
                <span style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>{row.enrollmentNo}</span>
              </div>
            ),
          },
        ]
      : []),
    {
      key: 'course',
      header: 'Subject',
      sortable: true,
      sortValue: (row) => row.courseCode,
      render: (row) => (
        <div>
          <strong style={{ display: 'block' }}>{row.courseCode} — {row.courseName}</strong>
          <span style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>{row.credits} Credits</span>
        </div>
      ),
    },
    {
      key: 'internal',
      header: 'Internal (30)',
      sortable: true,
      sortValue: (row) => row.internalMarks,
      render: (row) =>
        canTeach ? (
          <input
            type="number"
            min={0}
            max={30}
            aria-label={`Internal marks for ${row.studentName} ${row.courseCode}`}
            className="ops-inline-input"
            value={markDrafts[row.id]?.internal ?? row.internalMarks}
            onChange={(e) =>
              setMarkDrafts((prev) => ({
                ...prev,
                [row.id]: {
                  internal: Math.min(30, Math.max(0, Number(e.target.value) || 0)),
                  external: prev[row.id]?.external ?? row.externalMarks,
                },
              }))
            }
          />
        ) : (
          <span>{row.internalMarks}</span>
        ),
    },
    {
      key: 'external',
      header: 'External (70)',
      sortable: true,
      sortValue: (row) => row.externalMarks,
      render: (row) =>
        canTeach ? (
          <input
            type="number"
            min={0}
            max={70}
            aria-label={`External marks for ${row.studentName} ${row.courseCode}`}
            className="ops-inline-input"
            value={markDrafts[row.id]?.external ?? row.externalMarks}
            onChange={(e) =>
              setMarkDrafts((prev) => ({
                ...prev,
                [row.id]: {
                  internal: prev[row.id]?.internal ?? row.internalMarks,
                  external: Math.min(70, Math.max(0, Number(e.target.value) || 0)),
                },
              }))
            }
          />
        ) : (
          <span>{row.externalMarks}</span>
        ),
    },
    {
      key: 'total',
      header: 'Total & Grade',
      sortable: true,
      sortValue: (row) => row.totalMarks,
      render: (row) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <strong>{row.totalMarks}/100</strong>
          <StatusBadge
            variant={row.gradePoints >= 8 ? 'success' : row.gradePoints >= 6 ? 'info' : 'warning'}
            label={`Grade ${row.grade}`}
          />
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Publication',
      render: (row) => (
        <StatusBadge
          variant={row.status === 'published' ? 'success' : 'pending'}
          label={row.status === 'published' ? 'Published' : 'Draft'}
        />
      ),
    },
    ...(canTeach
      ? [
          {
            key: 'save',
            header: 'Action',
            render: (row: StudentMarkRecord) => {
              const draft = markDrafts[row.id];
              return (
                <Button
                  size="sm"
                  variant={draft ? 'primary' : 'outline'}
                  onClick={async () => {
                    const internalMarks = draft?.internal ?? row.internalMarks;
                    const externalMarks = draft?.external ?? row.externalMarks;
                    const saved = await upsertStudentMark(row.id, {
                      internalMarks,
                      externalMarks,
                      status: 'published',
                    });
                    if (saved) {
                      setMarkDrafts((prev) => {
                        const next = { ...prev };
                        delete next[row.id];
                        return next;
                      });
                    }
                  }}
                >
                  Save &amp; Publish
                </Button>
              );
            },
          },
        ]
      : []),
  ];

  const tabs = [
    { id: 'assignments', label: 'Assignments', icon: <ClipboardCheck size={15} />, badge: assignments.length },
    { id: 'exams', label: 'Exam Schedule', icon: <Calendar size={15} />, badge: exams.length },
    { id: 'results', label: canTeach ? 'Marks Entry & Results' : 'Results & Transcript', icon: <Award size={15} /> },
    ...(canTeach ? [{ id: 'roster', label: 'Student Roster', icon: <Users size={15} /> }] : []),
  ];

  return (
    <div className="page">
      <div className="page__header">
        <div>
          <h1 className="page__title">
            {role === 'student' ? 'Academics, Exams & Results' : 'Academic Operations & Evaluation'}
          </h1>
          <p className="page__subtitle">
            {role === 'student'
              ? `Coursework submissions, examination schedule, and verified semester results (${currentUser?.course || 'B.Tech CSE'}).`
              : 'Manage coursework assignments, examination schedules, marks entry, and student academic rosters.'}
          </p>
        </div>

        <div className="page__actions">
          {role === 'student' ? (
            <Button variant="outline" leftIcon={<Printer size={15} />} onClick={() => window.print()}>
              Print Grade Report
            </Button>
          ) : (
            <>
              <Button variant="outline" leftIcon={<Plus size={15} />} onClick={openExamForm} disabled={availableDepartments.length === 0}>
                Schedule Exam
              </Button>
              <Button variant="primary" leftIcon={<Plus size={15} />} onClick={openAssignmentForm} disabled={availableDepartments.length === 0}>
                Create Assignment
              </Button>
            </>
          )}
        </div>
      </div>

      <div className="dash__stats-grid">
        <StatCard
          label="Active Assignments"
          value={assignments.filter((a) => a.status === 'active').length}
          meta={`${assignments.length} total coursework tasks`}
          icon={<ClipboardCheck size={18} />}
          tone="primary"
        />
        <StatCard
          label="Scheduled Exams"
          value={exams.filter((e) => e.status === 'scheduled').length}
          meta="Odd Semester 2026–27"
          icon={<Calendar size={18} />}
          tone="teal"
        />
        {role === 'student' ? (
          <StatCard
            label="Semester SGPA"
            value={studentSgpa}
            meta={`${visibleMarks.length} subjects published`}
            icon={<Award size={18} />}
            tone="success"
          />
        ) : (
          <StatCard
            label="Marks Records"
            value={marks.filter((m) => m.status === 'published').length}
            meta={`${marks.filter((m) => m.status === 'draft').length} draft entries`}
            icon={<Award size={18} />}
            tone="success"
          />
        )}
        <StatCard
          label="Evaluation Pending"
          value={
            canTeach
              ? assignments.reduce((s, a) => s + a.submissions.filter((sub) => sub.status === 'submitted').length, 0)
              : assignments.filter((a) => a.submissions.some((s) => s.studentId === studentId && s.status === 'pending')).length
          }
          meta={canTeach ? 'Submissions ready to grade' : 'Assignments pending submission'}
          icon={<FileText size={18} />}
          tone="amber"
        />
      </div>

      <div className="page__toolbar">
        <Tabs
          tabs={tabs}
          activeTab={activeTab}
          onChange={(id) => setActiveTab(id as typeof activeTab)}
          ariaLabel="Academic workflows"
        />
        <div className="academics-search">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Filter by course, title, or student..."
            ariaLabel="Filter academic records"
          />
        </div>
      </div>

      {activeTab === 'assignments' ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
          {filteredAssignments.map((asg) => {
            const mySub = asg.submissions.find((s) => s.studentId === studentId || s.enrollmentNo === enrollmentNo);
            const myStatus = mySub?.status ?? 'pending';
            const gradedCount = asg.submissions.filter((s) => s.status === 'graded').length;
            const submittedCount = asg.submissions.filter((s) => s.status === 'submitted').length;

            return (
              <Card key={asg.id}>
                <CardHeader
                  title={`${asg.courseCode} — ${asg.title}`}
                  subtitle={`${asg.courseName} • Faculty: ${asg.facultyName} • Due ${asg.dueDate} • Max Marks: ${asg.maxMarks}`}
                  icon={<BookOpen size={17} color="var(--color-primary)" />}
                  action={
                    role === 'student' ? (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <StatusBadge
                          variant={
                            myStatus === 'graded'
                              ? 'success'
                              : myStatus === 'submitted'
                                ? 'info'
                                : 'pending'
                          }
                          label={
                            myStatus === 'graded'
                              ? `Graded (${mySub?.marksObtained}/${asg.maxMarks})`
                              : myStatus === 'submitted'
                                ? 'Submitted'
                                : 'Pending Submission'
                          }
                        />
                        {myStatus === 'pending' ? (
                          <Button size="sm" variant="primary" leftIcon={<Send size={13} />} onClick={() => setSubmitTarget(asg)}>
                            Submit Work
                          </Button>
                        ) : null}
                      </div>
                    ) : (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <StatusBadge variant="info" label={`${submittedCount} To Grade`} />
                        <StatusBadge variant="success" label={`${gradedCount}/${asg.submissions.length} Graded`} />
                      </div>
                    )
                  }
                />
                <CardBody>
                  <p style={{ fontSize: '14px', color: 'var(--color-text-secondary)', marginBottom: canTeach ? 16 : 0 }}>
                    {asg.description}
                  </p>
                  {role === 'student' && mySub?.feedback ? (
                    <div
                      style={{
                        marginTop: 12,
                        padding: '10px 14px',
                        borderRadius: 'var(--radius-md)',
                        background: 'var(--color-success-bg)',
                        color: 'var(--color-success)',
                        fontSize: '13px',
                        fontWeight: 500,
                      }}
                    >
                      <strong>Faculty Feedback:</strong> {mySub.feedback}
                    </div>
                  ) : null}

                  {canTeach ? (
                    <div className="ui-table-wrap">
                      <div className="ui-table-scroll">
                        <table className="ui-table">
                          <thead>
                            <tr>
                              <th>Student</th>
                              <th>Enrollment</th>
                              <th>Submission</th>
                              <th>Status</th>
                              <th>Marks</th>
                              <th>Action</th>
                            </tr>
                          </thead>
                          <tbody>
                            {asg.submissions.map((sub) => (
                              <tr key={sub.studentId}>
                                <td><strong>{sub.studentName}</strong></td>
                                <td>{sub.enrollmentNo}</td>
                                <td style={{ color: 'var(--color-text-secondary)' }}>
                                  {sub.submissionNote || 'No submission uploaded yet'}
                                </td>
                                <td>
                                  <StatusBadge
                                    variant={
                                      sub.status === 'graded'
                                        ? 'success'
                                        : sub.status === 'submitted'
                                          ? 'info'
                                          : 'pending'
                                    }
                                    label={sub.status}
                                  />
                                </td>
                                <td>
                                  {sub.marksObtained !== undefined ? `${sub.marksObtained}/${asg.maxMarks}` : '—'}
                                </td>
                                <td>
                                  <Button
                                    size="sm"
                                    variant={sub.status === 'submitted' ? 'primary' : 'outline'}
                                    onClick={() =>
                                      setGradeTarget({
                                        assignment: asg,
                                        studentId: sub.studentId,
                                        studentName: sub.studentName,
                                        marks: String(sub.marksObtained ?? asg.maxMarks),
                                        feedback: sub.feedback ?? '',
                                      })
                                    }
                                  >
                                    {sub.status === 'graded' ? 'Edit Grade' : 'Grade'}
                                  </Button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  ) : null}
                </CardBody>
              </Card>
            );
          })}
          {filteredAssignments.length === 0 ? (
            <EmptyState title="No matching assignments" description="Try clearing the search filter or create a new assignment." />
          ) : null}
        </div>
      ) : null}

      {activeTab === 'exams' ? (
        <DataTable
          data={filteredExams}
          columns={examColumns}
          pageSize={8}
          caption="University Examination Schedule"
          emptyTitle="No scheduled examinations"
          emptyDescription="Upcoming mid-semester, practical, and end-semester examinations appear here."
        />
      ) : null}

      {activeTab === 'results' ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
          {canTeach ? (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
              <p style={{ fontSize: '13.5px', color: 'var(--color-text-secondary)' }}>
                Edit internal (max 30) and external (max 70) marks inline and save to publish student grades automatically.
              </p>
              {selectedDraftGroup ? <div className="ops-results-publish">
                <Select aria-label="Choose course results to publish" value={selectedDraftGroup.key} onChange={(event) => setPublishSelection(event.target.value)}>
                  {draftGroups.map((group) => <option key={group.key} value={group.key}>{group.courseCode} · {group.department} · Sem {group.semester}</option>)}
                </Select>
                <Button variant="outline" size="sm" leftIcon={<CheckCircle2 size={14} />} onClick={() => publishDepartmentMarks(selectedDraftGroup.courseCode, selectedDraftGroup.department, selectedDraftGroup.semester)}>
                  Publish Drafts
                </Button>
              </div> : null}
            </div>
          ) : null}
          <DataTable
            data={visibleMarks}
            columns={markColumns}
            pageSize={10}
            caption="Examination Marks and Results"
            emptyTitle="No published results found"
            emptyDescription="Published semester grades will appear once evaluated by faculty."
          />
        </div>
      ) : null}

      {activeTab === 'roster' && canTeach ? (
        <DataTable
          data={academicRoster.filter((s) => {
            const q = search.trim().toLowerCase();
            return (
              !q ||
              s.name.toLowerCase().includes(q) ||
              (s.enrollmentNo ?? '').toLowerCase().includes(q) ||
              s.department.toLowerCase().includes(q)
            );
          })}
          columns={[
            {
              key: 'name',
              header: 'Student',
              sortable: true,
              sortValue: (r) => r.name,
              render: (r) => (
                <div>
                  <strong style={{ display: 'block' }}>{r.name}</strong>
                  <span style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>{r.email}</span>
                </div>
              ),
            },
            {
              key: 'enrollment',
              header: 'Enrollment No',
              sortable: true,
              sortValue: (r) => r.enrollmentNo ?? '',
              render: (r) => <code>{r.enrollmentNo ?? r.id}</code>,
            },
            {
              key: 'program',
              header: 'Program & Semester',
              render: (r) => `${r.course ?? r.department} • Sem ${r.semester ?? '-'}`,
            },
            {
              key: 'account',
              header: 'Portal Status',
              render: (r) => (
                <StatusBadge
                  variant={r.hasAccount ? 'success' : 'pending'}
                  label={r.hasAccount ? 'Verified' : 'Pending Signup'}
                />
              ),
            },
          ]}
          pageSize={10}
          caption="Enrolled Student Roster"
        />
      ) : null}

      <Modal
        open={showCreateAssignment}
        onClose={() => setShowCreateAssignment(false)}
        title="Publish New Assignment"
      >
        <form onSubmit={handleCreateAssignment} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="form-row">
            <Select label="Department" required value={asgForm.department} onChange={(event) => setAsgForm((previous) => ({ ...previous, ...updateCourseSelection(event.target.value) }))}>
              {availableDepartments.map((department) => <option key={department.id} value={department.name}>{department.name}</option>)}
            </Select>
            <Select label="Semester" required value={asgForm.semester} onChange={(event) => setAsgForm((previous) => ({ ...previous, ...updateCourseSelection(previous.department, event.target.value) }))}>
              {asgDepartment?.semesters.filter((semester) => semester.subjects.length > 0).map((semester) => <option key={semester.semester} value={semester.semester}>Semester {semester.semester}</option>)}
            </Select>
          </div>
          <Select label="Course in curriculum" required value={asgForm.courseCode} onChange={(event) => setAsgForm((previous) => ({ ...previous, ...updateCourseSelection(previous.department, previous.semester, event.target.value) }))}>
            {asgSemester?.subjects.map((subject) => <option key={subject.id} value={subject.code}>{subject.code} · {subject.name}</option>)}
          </Select>
          <Input
            label="Assignment Title"
            required
            placeholder="e.g. Graph Traversal & Shortest Paths Lab"
            value={asgForm.title}
            onChange={(e) => setAsgForm({ ...asgForm, title: e.target.value })}
          />
          <Textarea
            label="Instructions"
            placeholder="Specify deliverables, format, and rubric expectations..."
            value={asgForm.description}
            onChange={(e) => setAsgForm({ ...asgForm, description: e.target.value })}
          />
          <div className="form-row">
            <DatePicker
              label="Due Date"
              required
              value={asgForm.dueDate}
              onChange={(e) => setAsgForm({ ...asgForm, dueDate: e.target.value })}
            />
            <Input
              label="Max Marks"
              type="number"
              min={5}
              max={100}
              required
              value={asgForm.maxMarks}
              onChange={(e) => setAsgForm({ ...asgForm, maxMarks: e.target.value })}
            />
          </div>
          <div className="modal__actions">
            <Button variant="outline" onClick={() => setShowCreateAssignment(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Publish Assignment
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(submitTarget)}
        onClose={() => setSubmitTarget(null)}
        title={submitTarget ? `Submit: ${submitTarget.title}` : 'Submit Assignment'}
      >
        <form onSubmit={handleSubmitWork} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <Textarea
            label="Submission Summary / Repository or File Link"
            required
            placeholder="Describe your solution or paste your submission link..."
            value={submissionNote}
            onChange={(e) => setSubmissionNote(e.target.value)}
          />
          <div className="modal__actions">
            <Button variant="outline" onClick={() => setSubmitTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" leftIcon={<Send size={14} />}>
              Confirm Submission
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(gradeTarget)}
        onClose={() => setGradeTarget(null)}
        title={gradeTarget ? `Grade Submission — ${gradeTarget.studentName}` : 'Grade Submission'}
        size="sm"
      >
        <form onSubmit={handleSaveGrade} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <Input
            label={`Marks Obtained (Max ${gradeTarget?.assignment.maxMarks ?? 25})`}
            type="number"
            min={0}
            max={gradeTarget?.assignment.maxMarks ?? 100}
            required
            value={gradeTarget?.marks ?? ''}
            onChange={(e) => setGradeTarget((prev) => (prev ? { ...prev, marks: e.target.value } : null))}
          />
          <Textarea
            label="Faculty Feedback"
            placeholder="Provide constructive evaluation comments..."
            value={gradeTarget?.feedback ?? ''}
            onChange={(e) => setGradeTarget((prev) => (prev ? { ...prev, feedback: e.target.value } : null))}
          />
          <div className="modal__actions">
            <Button variant="outline" onClick={() => setGradeTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Save Grade
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={showExamModal}
        onClose={() => setShowExamModal(false)}
        title="Schedule Examination"
      >
        <form onSubmit={handleCreateExam} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="form-row">
            <Select
              label="Department"
              value={examForm.department}
              onChange={(event) => setExamForm((previous) => ({ ...previous, ...updateCourseSelection(event.target.value) }))}
            >
              {availableDepartments.map((d) => (
                <option key={d.id} value={d.name}>
                  {d.name}
                </option>
              ))}
            </Select>
            <Select label="Semester" required value={examForm.semester} onChange={(event) => setExamForm((previous) => ({ ...previous, ...updateCourseSelection(previous.department, event.target.value) }))}>
              {examDepartment?.semesters.filter((semester) => semester.subjects.length > 0).map((semester) => <option key={semester.semester} value={semester.semester}>Semester {semester.semester}</option>)}
            </Select>
          </div>
          <Select label="Course in curriculum" required value={examForm.courseCode} onChange={(event) => setExamForm((previous) => ({ ...previous, ...updateCourseSelection(previous.department, previous.semester, event.target.value) }))}>
            {examSemester?.subjects.map((subject) => <option key={subject.id} value={subject.code}>{subject.code} · {subject.name}</option>)}
          </Select>
          <div className="form-row">
            <Select label="Examination Type" value={examForm.examType} onChange={(e) => setExamForm({ ...examForm, examType: e.target.value as ExamScheduleItem['examType'] })}>
              <option value="Mid-Semester">Mid-Semester</option>
              <option value="End-Semester">End-Semester</option>
              <option value="Practical">Practical</option>
            </Select>
          </div>
          <div className="form-row">
            <DatePicker
              label="Exam Date"
              required
              value={examForm.date}
              onChange={(e) => setExamForm({ ...examForm, date: e.target.value })}
            />
            <Input
              label="Examination Room"
              required
              value={examForm.room}
              onChange={(e) => setExamForm({ ...examForm, room: e.target.value })}
            />
          </div>
          <div className="form-row">
            <Input
              label="Start Time"
              type="time"
              required
              value={examForm.startTime}
              onChange={(e) => setExamForm({ ...examForm, startTime: e.target.value })}
            />
            <Input
              label="End Time"
              type="time"
              required
              value={examForm.endTime}
              onChange={(e) => setExamForm({ ...examForm, endTime: e.target.value })}
            />
          </div>
          <div className="modal__actions">
            <Button variant="outline" onClick={() => setShowExamModal(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Save Exam Schedule
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default AcademicsPage;
