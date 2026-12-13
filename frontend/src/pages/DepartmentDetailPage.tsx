import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Award,
  BookOpen,
  Building2,
  ChevronRight,
  Clock,
  FolderOpen,
  Hash,
  Layers,
  Users,
} from 'lucide-react';
import { useApp, useBreadcrumbs, type NavTrailStep } from '../context/AppContext';
import {
  Button,
  Card,
  CardBody,
  CardHeader,
  EmptyState,
  SearchInput,
  StatusBadge,
} from '../components/ui';
import {
  CourseHero,
  SUBJECT_TYPE_META,
  SubjectCurriculumTable,
  type SubjectType,
} from '../components/CoursePrimitives';

const DepartmentDetailPage: React.FC = () => {
  const { departments, selectedDepartmentId, setCurrentPage } = useApp();
  const dept = departments.find((department) => department.id === selectedDepartmentId);
  const [expandedSems, setExpandedSems] = useState<number[]>([1]);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | SubjectType>('all');

  const goBack = () => setCurrentPage('departments');

  useBreadcrumbs(
    (() => {
      const steps: NavTrailStep[] = [
        { label: 'Courses', onClick: () => setCurrentPage('departments') },
      ];
      if (!dept) {
        steps.push({ label: 'Department Not Found' });
        return steps;
      }
      steps.push({
        label: `${dept.name} (${dept.code})`,
        onClick:
          expandedSems.length === 1
            ? () => {
                setExpandedSems([]);
                setSearch('');
              }
            : undefined,
      });
      if (expandedSems.length === 1) {
        steps.push({ label: `Semester ${expandedSems[0]}` });
      }
      return steps;
    })(),
    [dept, expandedSems, setCurrentPage],
  );

  const semesters = useMemo(() => {
    if (!dept) return [];
    const q = search.trim().toLowerCase();
    return Array.from({ length: dept.totalSemesters }, (_, index) => {
      const semester = index + 1;
      const data = dept.semesters.find((item) => item.semester === semester);
      const subjects = (data?.subjects ?? []).filter((subject) => {
        if (typeFilter !== 'all' && subject.type !== typeFilter) return false;
        if (!q) return true;
        return (
          subject.name.toLowerCase().includes(q) ||
          subject.code.toLowerCase().includes(q) ||
          subject.type.toLowerCase().includes(q) ||
          subject.facultyName?.toLowerCase().includes(q)
        );
      });
      return { semester, subjects };
    }).filter((semester) => (!q && typeFilter === 'all') || semester.subjects.length > 0);
  }, [dept, search, typeFilter]);

  if (!dept) {
    return (
      <div className="page crs-page">
        <EmptyState
          icon={<Building2 size={20} />}
          title="Department not found"
          description="Select an academic department from the Courses catalog to inspect its syllabus."
          action={
            <Button variant="primary" size="sm" leftIcon={<ArrowLeft size={15} />} onClick={goBack}>
              Back to Courses
            </Button>
          }
        />
      </div>
    );
  }

  const totalSubjects = dept.semesters.reduce((sum, semester) => sum + semester.subjects.length, 0);
  const totalCredits = dept.semesters.reduce(
    (sum, semester) => sum + semester.subjects.reduce((subjectSum, subject) => subjectSum + subject.credits, 0),
    0,
  );
  const visibleSubjects = semesters.reduce((sum, semester) => sum + semester.subjects.length, 0);
  const allExpanded = semesters.length > 0 && semesters.every((sem) => expandedSems.includes(sem.semester));

  const toggleSemester = (semesterNum: number) => {
    setExpandedSems((current) =>
      current.includes(semesterNum)
        ? current.filter((item) => item !== semesterNum)
        : [...current, semesterNum],
    );
  };

  const toggleAllSemesters = () => {
    setExpandedSems(allExpanded ? [] : semesters.map((sem) => sem.semester));
  };

  return (
    <div className="page crs-page">
      <div className="crs-back-row">
        <Button variant="ghost" size="sm" leftIcon={<ArrowLeft size={15} />} onClick={goBack}>
          Back to Courses
        </Button>
      </div>

      <CourseHero
        meta={
          <>
            <StatusBadge variant="info" label={dept.code} icon={<Building2 size={13} />} />
            <span className="crs-hero__tag">{dept.course}</span>
          </>
        }
        title={dept.name}
        subtitle={`Department curriculum & semester-wise course structure for ${dept.course}.`}
        details={
          <>
            <span>
              <Users size={14} /> Head of Department: {dept.hod}
            </span>
            <span>
              <Layers size={14} /> {dept.totalSemesters} Semesters
            </span>
            <span>
              <BookOpen size={14} /> {totalSubjects} Subjects
            </span>
          </>
        }
        metrics={[
          { label: 'Code', value: dept.code, icon: <Hash size={14} /> },
          { label: 'Semesters', value: dept.totalSemesters, icon: <Clock size={14} /> },
          { label: 'Subjects', value: totalSubjects, icon: <BookOpen size={14} /> },
          { label: 'Credits', value: totalCredits, icon: <Award size={14} /> },
        ]}
      />

      <div className="crs-toolbar">
        <div className="crs-toolbar__search">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search subjects or course codes..."
            ariaLabel="Search department subjects"
          />
        </div>

        <div className="crs-toolbar__filters" role="group" aria-label="Filter by subject type">
          <button
            type="button"
            className={`crs-filter-pill ${typeFilter === 'all' ? 'is-active' : ''}`}
            onClick={() => setTypeFilter('all')}
          >
            All Types
          </button>
          {(['core', 'elective', 'lab', 'project'] as const).map((type) => {
            const meta = SUBJECT_TYPE_META[type];
            return (
              <button
                key={type}
                type="button"
                className={`crs-filter-pill ${typeFilter === type ? 'is-active' : ''}`}
                onClick={() => setTypeFilter(type)}
              >
                {meta.icon}
                <span>{meta.label}</span>
              </button>
            );
          })}
        </div>

        <div className="crs-toolbar__right">
          <Button variant="outline" size="sm" onClick={toggleAllSemesters} disabled={semesters.length === 0}>
            {allExpanded ? 'Collapse All' : 'Expand All'}
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader
          title="Semester-wise Curriculum"
          subtitle={`Showing ${visibleSubjects} of ${totalSubjects} subjects across ${semesters.length} semesters`}
          icon={<BookOpen size={17} color="var(--color-primary)" />}
          action={<span className="crs-count-tag">{totalCredits} Total Credits</span>}
        />
        <CardBody>
          {semesters.length === 0 ? (
            <EmptyState
              icon={<BookOpen size={20} />}
              title="No matching subjects"
              description="Try clearing your search term or switching back to all subject types."
              action={
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setSearch('');
                    setTypeFilter('all');
                  }}
                >
                  Reset Filters
                </Button>
              }
            />
          ) : (
            <div className="crs-sem-list">
              {semesters.map((semester) => {
                const isOpen = expandedSems.includes(semester.semester);
                const credits = semester.subjects.reduce((sum, subject) => sum + subject.credits, 0);
                return (
                  <div key={semester.semester} className={`crs-sem ${isOpen ? 'crs-sem--open' : ''}`}>
                    <button
                      type="button"
                      className="crs-sem__head"
                      aria-expanded={isOpen}
                      onClick={() => toggleSemester(semester.semester)}
                    >
                      <div className="crs-sem__left">
                        {isOpen ? <FolderOpen size={15} /> : <ChevronRight size={15} />}
                        <span>Semester {semester.semester}</span>
                      </div>
                      <div className="crs-sem__right">
                        <span>
                          {semester.subjects.length} subjects · {credits} credits
                        </span>
                      </div>
                    </button>

                    {isOpen ? (
                      <div className="crs-sem__body">
                        {semester.subjects.length === 0 ? (
                          <p className="crs-sem__empty">No subjects added to Semester {semester.semester}.</p>
                        ) : (
                          <SubjectCurriculumTable
                            subjects={semester.subjects.map((subject) => ({
                              key: subject.id,
                              name: subject.name,
                              code: subject.code,
                              credits: subject.credits,
                              type: subject.type,
                              facultyName: subject.facultyName,
                            }))}
                          />
                        )}
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          )}
        </CardBody>
      </Card>
    </div>
  );
};

export default DepartmentDetailPage;
