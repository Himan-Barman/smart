import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowUpRight,
  BookOpen,
  Building2,
  Check,
  ChevronRight,
  Clock,
  Eye,
  FolderOpen,
  GraduationCap,
  Layers,
  Pencil,
  Plus,
  Shield,
  Trash2,
} from 'lucide-react';
import { useApp, useBreadcrumbs, type NavTrailStep } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { courseCategories } from '../data/coursesData';
import type { Department, DepartmentPayload, DepartmentSubject, RegisteredPerson } from '../types';
import {
  Button,
  ConfirmDialog,
  EmptyState,
  Input,
  Modal,
  SearchInput,
  Select,
  StatusBadge,
  Tabs,
} from '../components/ui';
import {
  CourseHero,
  SUBJECT_TYPE_META,
  SubjectCurriculumTable,
  type SubjectType,
} from '../components/CoursePrimitives';
import { CAT_ICON_MAP, COURSE_ICON_MAP } from '../utils/courseIconMap';

type SubjectDraft = Omit<DepartmentSubject, 'id'> & { draftId: string; id?: string };
type SemesterDraft = { semester: number; subjects: SubjectDraft[] };
type DepartmentForm = Omit<DepartmentPayload, 'semesters'> & { semesters: SemesterDraft[] };
type CoursesViewTab = 'departments' | 'catalog';

const ICON_TONE_CLASSES = ['', 'crs-dept-card__icon--teal', 'crs-dept-card__icon--info', 'crs-dept-card__icon--amber'];

const newDraftId = (): string => `draft-${Math.random().toString(36).slice(2, 10)}`;

const makeSemesters = (count: number, existing: SemesterDraft[] = []): SemesterDraft[] => {
  const bySemester = new Map(existing.map((semester) => [semester.semester, semester]));
  return Array.from({ length: count }, (_, index) => {
    const semester = index + 1;
    return bySemester.get(semester) ?? { semester, subjects: [] };
  });
};

const emptyForm = (): DepartmentForm => ({
  name: '',
  code: '',
  course: '',
  overview: '',
  eligibility: '',
  totalSemesters: 8,
  hod: '',
  semesters: makeSemesters(8),
});

const formFromDepartment = (department: Department): DepartmentForm => ({
  name: department.name,
  code: department.code,
  course: department.course,
  overview: department.overview ?? '',
  eligibility: department.eligibility ?? '',
  totalSemesters: department.totalSemesters,
  hod: department.hod,
  semesters: makeSemesters(
    department.totalSemesters,
    department.semesters.map((semester) => ({
      semester: semester.semester,
      subjects: semester.subjects.map((subject) => ({
        ...subject,
        draftId: subject.id,
      })),
    })),
  ),
});

const formToPayload = (form: DepartmentForm): DepartmentPayload => ({
  name: form.name.trim(),
  code: form.code.trim().toUpperCase(),
  course: form.course.trim(),
  overview: form.overview?.trim() ?? '',
  eligibility: form.eligibility?.trim() ?? '',
  totalSemesters: form.totalSemesters,
  hod: form.hod.trim(),
  semesters: form.semesters.map((semester) => ({
    semester: semester.semester,
    subjects: semester.subjects.map(({ draftId: _draftId, facultyName: _facultyName, ...subject }) => ({
      ...subject,
      name: subject.name.trim(),
      code: subject.code.trim().toUpperCase(),
    })),
  })),
});

const totalSubjects = (department: Department): number =>
  department.semesters.reduce((sum, semester) => sum + semester.subjects.length, 0);

const totalCredits = (department: Department): number =>
  department.semesters.reduce(
    (sum, semester) => sum + semester.subjects.reduce((subjectSum, subject) => subjectSum + subject.credits, 0),
    0,
  );

const DepartmentEditorSheet: React.FC<{
  open: boolean;
  mode: 'add' | 'edit';
  initialDepartment?: Department;
  faculty: RegisteredPerson[];
  saving: boolean;
  error: string;
  onClose: () => void;
  onSave: (payload: DepartmentPayload) => Promise<void>;
}> = ({ open, mode, initialDepartment, faculty, saving, error, onClose, onSave }) => {
  const [form, setForm] = useState<DepartmentForm>(() =>
    initialDepartment ? formFromDepartment(initialDepartment) : emptyForm(),
  );
  const [expandedSem, setExpandedSem] = useState(1);
  const [drafts, setDrafts] = useState<Record<number, Omit<SubjectDraft, 'draftId'>>>({});
  const [localError, setLocalError] = useState('');

  const activeError = localError || error;
  const subjectCount = form.semesters.reduce((sum, semester) => sum + semester.subjects.length, 0);
  const assignedCount = form.semesters.reduce((sum, semester) => sum + semester.subjects.filter((subject) => subject.facultyPersonId).length, 0);
  const facultyOptions = useMemo(() => faculty.filter((person) => person.role === 'teacher').sort((a, b) =>
    Number(b.department === form.name) - Number(a.department === form.name) || a.name.localeCompare(b.name),
  ), [faculty, form.name]);

  const assignFaculty = (semesterNumber: number, draftId: string, facultyPersonId: string) => {
    const person = facultyOptions.find((candidate) => candidate.id === facultyPersonId);
    setForm((current) => ({ ...current, semesters: current.semesters.map((semester) =>
      semester.semester === semesterNumber ? { ...semester, subjects: semester.subjects.map((subject) =>
        subject.draftId === draftId ? { ...subject, facultyPersonId: person?.id ?? null, facultyName: person?.name ?? null } : subject,
      ) } : semester,
    ) }));
  };

  const updateTotalSemesters = (count: number) => {
    const safeCount = Math.max(1, Math.min(16, count || 1));
    setForm((current) => ({
      ...current,
      totalSemesters: safeCount,
      semesters: makeSemesters(safeCount, current.semesters),
    }));
    setExpandedSem((current) => Math.min(current, safeCount));
  };

  const updateSubjectDraft = (semester: number, updates: Partial<Omit<SubjectDraft, 'draftId'>>) => {
    setLocalError('');
    setDrafts((current) => ({
      ...current,
      [semester]: { ...(current[semester] ?? { name: '', code: '', credits: 3, type: 'core' }), ...updates },
    }));
  };

  const addSubject = (semester: number) => {
    const draft = drafts[semester] ?? { name: '', code: '', credits: 3, type: 'core' as const };
    const name = draft.name.trim();
    const code = draft.code.trim().toUpperCase();
    if (!name || !code) {
      setLocalError('Subject name and code are required.');
      return;
    }
    if (form.semesters.find((item) => item.semester === semester)?.subjects.some((subject) => subject.code.trim().toUpperCase() === code)) {
      setLocalError(`${code} is already in Semester ${semester}.`);
      return;
    }
    if (!Number.isInteger(Number(draft.credits)) || Number(draft.credits) < 1 || Number(draft.credits) > 10) {
      setLocalError('Credits must be a whole number from 1 to 10.');
      return;
    }
    const selectedFaculty = facultyOptions.find((person) => person.id === draft.facultyPersonId);

    setForm((current) => ({
      ...current,
      semesters: current.semesters.map((item) =>
        item.semester === semester
          ? {
              ...item,
              subjects: [
                ...item.subjects,
                {
                  name,
                  code,
                  credits: Number(draft.credits) || 3,
                  type: draft.type,
                  facultyPersonId: selectedFaculty?.id ?? null,
                  facultyName: selectedFaculty?.name ?? null,
                  draftId: newDraftId(),
                },
              ],
            }
          : item,
      ),
    }));
    setDrafts((current) => ({ ...current, [semester]: { name: '', code: '', credits: 3, type: 'core', facultyPersonId: null } }));
    setLocalError('');
  };

  const removeSubject = (semester: number, draftId: string) => {
    setForm((current) => ({
      ...current,
      semesters: current.semesters.map((item) =>
        item.semester === semester
          ? { ...item, subjects: item.subjects.filter((subject) => subject.draftId !== draftId) }
          : item,
      ),
    }));
  };

  const submit = async () => {
    const payload = formToPayload(form);
    if (!payload.name || !payload.code || !payload.course || !payload.hod) {
      setLocalError('Department name, code, program, and Head of Department are required.');
      return;
    }

    const duplicateSubject = payload.semesters?.some((semester) => {
      const codes = semester.subjects.map((subject) => subject.code);
      return new Set(codes).size !== codes.length;
    });
    if (duplicateSubject) {
      setLocalError('Subject codes must be unique inside each semester.');
      return;
    }

    setLocalError('');
    await onSave(payload);
  };

  return (
    <Modal
      open={open}
      onClose={() => { if (!saving) onClose(); }}
      variant="sheet"
      title={mode === 'edit' ? 'Edit Department & Curriculum' : 'Add Academic Department'}
      subtitle={`${assignedCount} of ${subjectCount} subjects have teaching faculty assigned.`}
      icon={<Building2 size={18} />}
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button variant="primary" leftIcon={<Check size={15} />} onClick={() => void submit()} loading={saving}>
            {mode === 'edit' ? 'Save Changes' : 'Create Department'}
          </Button>
        </>
      }
    >
      {activeError ? (
        <div className="crs-alert" role="alert">
          <AlertCircle size={15} aria-hidden="true" />
          <span>{activeError}</span>
        </div>
      ) : null}

      <div className="crs-editor-section">
        <div className="crs-editor-section__head"><span className="crs-editor-section__label">Academic details</span><span className="crs-count-tag">Required</span></div>
        <div className="crs-editor-grid">
          <Input
            label="Department Name"
            required
            value={form.name}
            onChange={(event) => setForm({ ...form, name: event.target.value })}
            placeholder="e.g. Computer Science & Engineering"
          />
          <Input
            label="Department Code"
            required
            value={form.code}
            onChange={(event) => setForm({ ...form, code: event.target.value.toUpperCase() })}
            placeholder="e.g. CSE"
          />
          <Input
            label="Degree / Program"
            required
            value={form.course}
            onChange={(event) => setForm({ ...form, course: event.target.value })}
            placeholder="e.g. B.Tech CSE"
            hint="Shown on the landing page, counselling form, and admission form."
          />
          <Input
            label="Head of Department"
            required
            value={form.hod}
            onChange={(event) => setForm({ ...form, hod: event.target.value })}
            placeholder="e.g. Dr. Arvind Mehta"
          />
          <Input
            label="Total Semesters"
            type="number"
            min={1}
            max={16}
            value={form.totalSemesters}
            onChange={(event) => updateTotalSemesters(Number(event.target.value))}
          />
        </div>
      </div>

      <div className="crs-editor-section crs-editor-section--public">
        <div className="crs-editor-section__head"><span className="crs-editor-section__label">Public program profile</span><span className="crs-count-tag">Landing page</span></div>
        <p className="crs-editor-section__hint">Write concise, verified information for prospective students. These details appear in the program explorer.</p>
        <label className="crs-editor-textarea"><span>Program overview <small>Optional · {form.overview?.length ?? 0}/600</small></span>
          <textarea value={form.overview ?? ''} maxLength={600} rows={3} placeholder="What does this program cover and who is it for?"
            onChange={(event) => setForm({ ...form, overview: event.target.value })} />
        </label>
        <label className="crs-editor-textarea"><span>Entry requirements <small>Optional · {form.eligibility?.length ?? 0}/500</small></span>
          <textarea value={form.eligibility ?? ''} maxLength={500} rows={3} placeholder="Summarize verified admission requirements, or leave blank."
            onChange={(event) => setForm({ ...form, eligibility: event.target.value })} />
        </label>
      </div>

      <div className="crs-editor-section">
        <div className="crs-editor-section__head">
          <span className="crs-editor-section__label">Semester Curriculum</span>
          <span className="crs-count-tag">{subjectCount} subjects total</span>
        </div>

        <div className="crs-sem-list">
          {form.semesters.map((semester) => {
            const isOpen = expandedSem === semester.semester;
            const draft = drafts[semester.semester] ?? { name: '', code: '', credits: 3, type: 'core' as const };

            return (
              <div key={semester.semester} className={`crs-sem ${isOpen ? 'crs-sem--open' : ''}`}>
                <button
                  type="button"
                  className="crs-sem__head"
                  aria-expanded={isOpen}
                  onClick={() => setExpandedSem(isOpen ? 0 : semester.semester)}
                >
                  <div className="crs-sem__left">
                    {isOpen ? <FolderOpen size={15} /> : <ChevronRight size={15} />}
                    <span>Semester {semester.semester}</span>
                  </div>
                  <div className="crs-sem__right">
                    <span>{semester.subjects.length} subjects</span>
                    <span className="crs-sem__assignment-count">{semester.subjects.filter((subject) => subject.facultyPersonId).length} faculty assigned</span>
                  </div>
                </button>

                {isOpen ? (
                  <div className="crs-sem__body">
                    {semester.subjects.length > 0 ? (
                      <SubjectCurriculumTable
                        subjects={semester.subjects.map((subject) => ({
                          key: subject.draftId,
                          name: subject.name,
                          code: subject.code,
                          credits: subject.credits,
                          type: subject.type,
                          facultyName: subject.facultyName,
                        }))}
                        onRemove={(draftId) => removeSubject(semester.semester, draftId)}
                        renderFaculty={(row) => {
                          const subject = semester.subjects.find((item) => item.draftId === row.key);
                          return <Select
                            size="sm"
                            className="crs-faculty-select"
                            value={subject?.facultyPersonId ?? ''}
                            onChange={(event) => assignFaculty(semester.semester, row.key, event.target.value)}
                            aria-label={`Teaching faculty for ${row.name}, semester ${semester.semester}`}
                            options={[
                              { value: '', label: 'Unassigned' },
                              ...facultyOptions.map((person) => ({ value: person.id, label: `${person.name} · ${person.department}` })),
                            ]}
                          />;
                        }}
                      />
                    ) : (
                      <div className="crs-sem__empty"><BookOpen size={17} /><span>No subjects yet. Add the first subject below.</span></div>
                    )}

                    <div className="crs-sub-form">
                      <div className="crs-sub-form__head">
                        <strong>Add a subject</strong>
                        <span>Semester {semester.semester}</span>
                      </div>
                      <div className="crs-sub-form__fields">
                        <Input label="Subject name" placeholder="e.g. Data Structures" value={draft.name}
                          onChange={(event) => updateSubjectDraft(semester.semester, { name: event.target.value })} />
                        <Input label="Subject code" placeholder="e.g. CS301" value={draft.code}
                          onChange={(event) => updateSubjectDraft(semester.semester, { code: event.target.value.toUpperCase() })} />
                        <Input label="Credits" type="number" min={1} max={10} value={draft.credits}
                          onChange={(event) => updateSubjectDraft(semester.semester, { credits: Number(event.target.value) })} />
                      </div>
                      <div className="crs-sub-form__details">
                        <div className="crs-sub-form__type">
                          <span className="crs-sub-form__label">Subject type</span>
                          <div className="crs-type-group" role="group" aria-label={`Semester ${semester.semester} subject type`}>
                            {(['core', 'elective', 'lab', 'project'] as const).map((type: SubjectType) => {
                              const active = draft.type === type;
                              const meta = SUBJECT_TYPE_META[type];
                              return <button key={type} type="button" aria-pressed={active}
                                className={`crs-type-btn ${active ? 'is-active' : ''}`}
                                onClick={() => updateSubjectDraft(semester.semester, { type })}>
                                {meta.icon}<span>{meta.label}</span>
                              </button>;
                            })}
                          </div>
                        </div>
                        <Select label="Teaching faculty" value={draft.facultyPersonId ?? ''}
                          onChange={(event) => updateSubjectDraft(semester.semester, { facultyPersonId: event.target.value || null })}
                          options={[
                            { value: '', label: 'Assign later' },
                            ...facultyOptions.map((person) => ({ value: person.id, label: `${person.name} · ${person.department}` })),
                          ]}
                          hint={facultyOptions.length === 0 ? 'Add faculty in Users to assign a teacher.' : 'Select the faculty member who will teach this subject.'} />
                      </div>
                      <div className="crs-sub-form__foot">
                        <span>Subjects appear in the timetable and academic records after saving.</span>
                        <Button variant="primary" size="sm" leftIcon={<Plus size={14} />} onClick={() => addSubject(semester.semester)}>Add subject</Button>
                      </div>
                    </div>
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      </div>
    </Modal>
  );
};

const DepartmentsPage: React.FC = () => {
  const {
    departments,
    addDepartment,
    updateDepartment,
    deleteDepartment,
    setCurrentPage,
    setSelectedDepartmentId,
    setSelectedCourseKey,
  } = useApp();
  const { currentUser, registeredPersons } = useAuth();
  const isAdmin = currentUser?.role === 'admin';

  const [activeTab, setActiveTab] = useState<CoursesViewTab>('departments');
  const [search, setSearch] = useState('');
  const [programFilter, setProgramFilter] = useState<string>('all');
  const [catalogCategoryFilter, setCatalogCategoryFilter] = useState<string>('all');
  const [showEditor, setShowEditor] = useState<{ mode: 'add' | 'edit'; department?: Department } | null>(null);
  const [viewDepartment, setViewDepartment] = useState<Department | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Department | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const totalCatalogCourses = useMemo(
    () => courseCategories.reduce((sum, category) => sum + category.courses.length, 0),
    [],
  );

  const uniquePrograms = useMemo(
    () => Array.from(new Set(departments.map((d) => d.course).filter(Boolean))),
    [departments],
  );

  useBreadcrumbs(
    (() => {
      const resetRoot = () => {
        setViewDepartment(null);
        setShowEditor(null);
        setSearch('');
        setProgramFilter('all');
        setCatalogCategoryFilter('all');
      };
      if (showEditor) {
        return [
          { label: 'Courses', onClick: resetRoot },
          {
            label:
              showEditor.mode === 'edit' && showEditor.department
                ? `Edit ${showEditor.department.code}`
                : 'Add Department',
          },
        ];
      }
      if (viewDepartment) {
        return [
          { label: 'Courses', onClick: () => setViewDepartment(null) },
          { label: `${viewDepartment.name} (${viewDepartment.code})` },
        ];
      }
      const trimmed = search.trim();
      const steps: NavTrailStep[] = [
        { label: 'Courses', onClick: resetRoot },
        {
          label: activeTab === 'catalog' ? 'Degree Catalog' : 'Departments',
          onClick: trimmed ? () => setSearch('') : undefined,
        },
      ];
      if (trimmed) {
        steps.push({ label: `Filter: ${trimmed}` });
      }
      return steps;
    })(),
    [showEditor, viewDepartment, search, activeTab],
  );

  const filteredDepartments = useMemo(() => {
    const query = search.trim().toLowerCase();
    return departments.filter((department) => {
      if (programFilter !== 'all' && department.course !== programFilter) return false;
      if (!query) return true;
      return (
        department.name.toLowerCase().includes(query) ||
        department.code.toLowerCase().includes(query) ||
        department.course.toLowerCase().includes(query) ||
        department.hod.toLowerCase().includes(query)
      );
    });
  }, [departments, programFilter, search]);

  const filteredCatalog = useMemo(() => {
    const query = search.trim().toLowerCase();
    return courseCategories
      .filter((category) => catalogCategoryFilter === 'all' || category.id === catalogCategoryFilter)
      .map((category) => ({
        ...category,
        courses: query
          ? category.courses.filter(
              (course) =>
                course.name.toLowerCase().includes(query) ||
                course.abbreviation.toLowerCase().includes(query) ||
                course.accreditation.toLowerCase().includes(query) ||
                course.description.toLowerCase().includes(query),
            )
          : category.courses,
      }))
      .filter((category) => category.courses.length > 0);
  }, [catalogCategoryFilter, search]);

  const filteredCatalogCount = useMemo(
    () => filteredCatalog.reduce((sum, category) => sum + category.courses.length, 0),
    [filteredCatalog],
  );

  const stats = useMemo(
    () => ({
      departments: departments.length,
      programs: uniquePrograms.length,
      semesters: departments.reduce((sum, department) => sum + department.totalSemesters, 0),
      subjects: departments.reduce((sum, department) => sum + totalSubjects(department), 0),
    }),
    [departments, uniquePrograms.length],
  );

  const openDetail = (department: Department) => {
    setSelectedDepartmentId(department.id);
    setCurrentPage('department_detail');
  };

  const openCourseDetail = (categoryId: string, abbreviation: string) => {
    setSelectedCourseKey(`${categoryId}-${abbreviation}`);
    setCurrentPage('course_detail');
  };

  const saveDepartment = async (payload: DepartmentPayload) => {
    if (!showEditor) return;
    setSaving(true);
    setError('');
    try {
      if (showEditor.mode === 'edit' && showEditor.department) {
        await updateDepartment(showEditor.department.id, payload);
      } else {
        await addDepartment(payload);
      }
      setShowEditor(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save department');
    } finally {
      setSaving(false);
    }
  };

  const confirmRemoveDepartment = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    setError('');
    try {
      await deleteDepartment(deleteTarget.id);
      if (viewDepartment?.id === deleteTarget.id) setViewDepartment(null);
      setDeleteTarget(null);
    } catch (err) {
      throw err;
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="page crs-page">
      <CourseHero
        meta={
          <>
            <StatusBadge variant="info" label="Courses & Curriculum" icon={<GraduationCap size={13} />} />
            <span className="crs-hero__tag">
              {stats.departments} Departments · {totalCatalogCourses} Programs
            </span>
          </>
        }
        title="Academic Courses & Departments"
        subtitle={
          isAdmin
            ? 'Manage academic departments, semester credit structures, and university degree catalogs.'
            : 'Browse active university departments, degree programs, and semester-wise syllabi.'
        }
        actions={
          isAdmin ? (
            <Button
              variant="primary"
              size="sm"
              leftIcon={<Plus size={15} />}
              onClick={() => {
                setError('');
                setShowEditor({ mode: 'add' });
              }}
            >
              Add Department
            </Button>
          ) : undefined
        }
        metrics={[
          { label: 'Departments', value: stats.departments, icon: <Building2 size={14} /> },
          { label: 'Programs', value: stats.programs, icon: <GraduationCap size={14} /> },
          { label: 'Semesters', value: stats.semesters, icon: <Layers size={14} /> },
          { label: 'Subjects', value: stats.subjects, icon: <BookOpen size={14} /> },
        ]}
      />

      {error ? (
        <div className="crs-alert" role="alert">
          <AlertCircle size={15} aria-hidden="true" />
          <span>{error}</span>
        </div>
      ) : null}

      <div className="crs-controls">
        <div className="crs-controls__head">
          <Tabs
            ariaLabel="Courses directory views"
            activeTab={activeTab}
            onChange={(tab) => {
              setActiveTab(tab as CoursesViewTab);
              setSearch('');
            }}
            tabs={[
              {
                id: 'departments',
                label: 'Departments & Syllabi',
                icon: <Building2 size={14} />,
                badge: departments.length,
              },
              {
                id: 'catalog',
                label: 'Degree Catalog',
                icon: <GraduationCap size={14} />,
                badge: totalCatalogCourses,
              },
            ]}
          />
          <span className="crs-count-tag">
            {activeTab === 'departments'
              ? `${filteredDepartments.length} of ${departments.length} Departments`
              : `${filteredCatalogCount} of ${totalCatalogCourses} Programs`}
          </span>
        </div>

        <div className="crs-toolbar">
          <div className="crs-toolbar__search">
            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder={
                activeTab === 'departments'
                  ? 'Search departments, codes, or HOD...'
                  : 'Search degree programs, codes, or approvals...'
              }
              ariaLabel={activeTab === 'departments' ? 'Search departments' : 'Search degree programs'}
            />
          </div>

          <div className="crs-toolbar__filters" role="group" aria-label="Category filter">
            {activeTab === 'departments' ? (
              <>
                <button
                  type="button"
                  className={`crs-filter-pill ${programFilter === 'all' ? 'is-active' : ''}`}
                  onClick={() => setProgramFilter('all')}
                >
                  All Programs
                </button>
                {uniquePrograms.map((prog) => (
                  <button
                    key={prog}
                    type="button"
                    className={`crs-filter-pill ${programFilter === prog ? 'is-active' : ''}`}
                    onClick={() => setProgramFilter(prog)}
                  >
                    {prog}
                  </button>
                ))}
              </>
            ) : (
              <>
                <button
                  type="button"
                  className={`crs-filter-pill ${catalogCategoryFilter === 'all' ? 'is-active' : ''}`}
                  onClick={() => setCatalogCategoryFilter('all')}
                >
                  {CAT_ICON_MAP.all}
                  <span>All Tracks</span>
                </button>
                {courseCategories.map((category) => (
                  <button
                    key={category.id}
                    type="button"
                    className={`crs-filter-pill ${catalogCategoryFilter === category.id ? 'is-active' : ''}`}
                    onClick={() => setCatalogCategoryFilter(category.id)}
                  >
                    {CAT_ICON_MAP[category.id]}
                    <span>{category.title.replace(' Courses', '').replace(' Programs', '')}</span>
                  </button>
                ))}
              </>
            )}
          </div>
        </div>
      </div>

      {activeTab === 'departments' ? (
        <div className="crs-section">
          <div className="crs-section__head">
            <h2 className="crs-section__title">Academic Departments</h2>
            <span className="crs-count-tag">{filteredDepartments.length} Showing</span>
          </div>

          {filteredDepartments.length === 0 ? (
            <EmptyState
              icon={<Building2 size={20} />}
              title={departments.length === 0 ? 'No departments configured' : 'No matching departments'}
              description={
                departments.length === 0
                  ? 'Add an academic department to set up its semester curriculum and subjects.'
                  : 'Try adjusting your search query or selected program filter.'
              }
              action={
                departments.length === 0 && isAdmin ? (
                  <Button
                    variant="primary"
                    size="sm"
                    leftIcon={<Plus size={15} />}
                    onClick={() => {
                      setError('');
                      setShowEditor({ mode: 'add' });
                    }}
                  >
                    Add Department
                  </Button>
                ) : search || programFilter !== 'all' ? (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setSearch('');
                      setProgramFilter('all');
                    }}
                  >
                    Clear Filters
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <div className="crs-dept-grid">
              {filteredDepartments.map((department, index) => {
                const subjCount = totalSubjects(department);
                const credCount = totalCredits(department);
                const iconTone = ICON_TONE_CLASSES[index % ICON_TONE_CLASSES.length];

                return (
                  <article key={department.id} className="crs-dept-card">
                    <div className="crs-dept-card__head">
                      <div className="crs-dept-card__lead">
                        <span className={`crs-dept-card__icon ${iconTone}`} aria-hidden="true">
                          <Building2 size={18} />
                        </span>
                        <div className="crs-dept-card__titles">
                          <h3 className="crs-dept-card__title">{department.name}</h3>
                          <p className="crs-dept-card__program">{department.course}</p>
                        </div>
                      </div>
                      <span className="crs-dept-card__code">{department.code}</span>
                    </div>

                    <div className="crs-dept-card__meta">
                      <div className="crs-dept-meta-cell">
                        <span>Head of Dept</span>
                        <strong title={department.hod}>{department.hod}</strong>
                      </div>
                      <div className="crs-dept-meta-cell">
                        <span>Structure</span>
                        <strong>{department.totalSemesters} Semesters</strong>
                      </div>
                      <div className="crs-dept-meta-cell">
                        <span>Curriculum</span>
                        <strong>{subjCount} Subjects</strong>
                      </div>
                      <div className="crs-dept-meta-cell">
                        <span>Load</span>
                        <strong>{credCount} Credits</strong>
                      </div>
                    </div>

                    <div className="crs-dept-card__foot">
                      <div className="crs-dept-card__primary-actions">
                        <Button
                          variant="primary"
                          size="sm"
                          rightIcon={<ChevronRight size={14} />}
                          onClick={() => openDetail(department)}
                        >
                          Syllabus
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          leftIcon={<Eye size={14} />}
                          onClick={() => setViewDepartment(department)}
                        >
                          Preview
                        </Button>
                      </div>

                      {isAdmin ? (
                        <div className="crs-dept-card__admin-actions">
                          <Button
                            variant="ghost"
                            size="sm"
                            leftIcon={<Pencil size={14} />}
                            aria-label={`Edit ${department.name}`}
                            title={`Edit ${department.name}`}
                            onClick={() => {
                              setError('');
                              setShowEditor({ mode: 'edit', department });
                            }}
                          />
                          <Button
                            variant="destructive"
                            size="sm"
                            leftIcon={<Trash2 size={14} />}
                            aria-label={`Delete ${department.name}`}
                            title={`Delete ${department.name}`}
                            disabled={saving}
                            onClick={() => setDeleteTarget(department)}
                          />
                        </div>
                      ) : null}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <div className="crs-controls" style={{ gap: 22 }}>
          {filteredCatalog.length === 0 ? (
            <EmptyState
              icon={<GraduationCap size={20} />}
              title="No matching degree programs"
              description="Try a different keyword or switch back to all program tracks."
              action={
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setSearch('');
                    setCatalogCategoryFilter('all');
                  }}
                >
                  Reset Catalog Filter
                </Button>
              }
            />
          ) : (
            filteredCatalog.map((category) => (
              <section key={category.id} className="crs-section">
                <div className="crs-section__head">
                  <h2 className="crs-section__title">{category.title}</h2>
                  <span className="crs-count-tag">{category.courses.length} Programs</span>
                </div>
                <div className="crs-prog-grid">
                  {category.courses.map((course) => (
                    <button
                      key={`${category.id}-${course.abbreviation}`}
                      type="button"
                      className="crs-prog-card"
                      onClick={() => openCourseDetail(category.id, course.abbreviation)}
                    >
                      <div className="crs-prog-card__top">
                        <span className="crs-prog-card__icon" aria-hidden="true">
                          {COURSE_ICON_MAP[course.icon] || COURSE_ICON_MAP.default}
                        </span>
                        <span className="crs-prog-card__abbr">{course.abbreviation}</span>
                      </div>

                      <div>
                        <h3 className="crs-prog-card__title">{course.name}</h3>
                        <p className="crs-prog-card__desc">{course.description}</p>
                      </div>

                      <div className="crs-prog-card__specs">
                        <span>
                          <Clock size={12} aria-hidden="true" /> {course.duration}
                        </span>
                        <span>
                          <Layers size={12} aria-hidden="true" /> {course.semesters} Semesters
                        </span>
                        <span>
                          <Shield size={12} aria-hidden="true" /> {course.accreditation}
                        </span>
                      </div>

                      <div className="crs-prog-card__foot">
                        <span className="crs-count-tag">{course.annualFee}</span>
                        <span className="crs-prog-card__cta">
                          Explore Program <ArrowUpRight size={14} aria-hidden="true" />
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              </section>
            ))
          )}
        </div>
      )}

      <Modal
        open={Boolean(viewDepartment)}
        onClose={() => setViewDepartment(null)}
        title={viewDepartment?.name ?? 'Curriculum Preview'}
        subtitle={
          viewDepartment
            ? `${viewDepartment.code} · ${viewDepartment.course} · ${totalSubjects(viewDepartment)} Subjects`
            : undefined
        }
        icon={<Building2 size={18} />}
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setViewDepartment(null)}>
              Close
            </Button>
            {viewDepartment ? (
              <Button
                variant="primary"
                rightIcon={<ChevronRight size={14} />}
                onClick={() => {
                  const target = viewDepartment;
                  setViewDepartment(null);
                  openDetail(target);
                }}
              >
                Open Full Syllabus
              </Button>
            ) : null}
          </>
        }
      >
        {viewDepartment ? (
          <div className="crs-sem-list">
            {makeSemesters(
              viewDepartment.totalSemesters,
              viewDepartment.semesters.map((semester) => ({
                semester: semester.semester,
                subjects: semester.subjects.map((subject) => ({ ...subject, draftId: subject.id })),
              })),
            ).map((semester) => (
              <div key={semester.semester} className="crs-sem crs-sem--open">
                <div className="crs-sem__head" style={{ cursor: 'default' }}>
                  <div className="crs-sem__left">
                    <FolderOpen size={14} />
                    <span>Semester {semester.semester}</span>
                  </div>
                  <div className="crs-sem__right">
                    <span>{semester.subjects.length} subjects</span>
                  </div>
                </div>
                <div className="crs-sem__body">
                  {semester.subjects.length === 0 ? (
                    <p className="crs-sem__empty">No subjects added yet.</p>
                  ) : (
                    <SubjectCurriculumTable
                      subjects={semester.subjects.map((subject) => ({
                        key: subject.draftId,
                        name: subject.name,
                        code: subject.code,
                        credits: subject.credits,
                        type: subject.type,
                        facultyName: subject.facultyName,
                      }))}
                    />
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : null}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmRemoveDepartment}
        title="Delete this department?"
        itemName={deleteTarget?.name}
        itemDetail={deleteTarget?.code}
        description="The department and all of its semester subjects will be deleted. Review the department before continuing."
        confirmLabel="Delete Department"
        tone="danger"
        loading={saving}
      />

      {showEditor ? (
        <DepartmentEditorSheet
          open={Boolean(showEditor)}
          mode={showEditor.mode}
          initialDepartment={showEditor.department}
          faculty={registeredPersons}
          saving={saving}
          error={error}
          onClose={() => setShowEditor(null)}
          onSave={saveDepartment}
        />
      ) : null}
    </div>
  );
};

export default DepartmentsPage;
