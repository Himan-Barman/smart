import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  Award,
  BookOpen,
  Briefcase,
  CheckCircle2,
  ChevronRight,
  Clock,
  CreditCard,
  FileText,
  FolderOpen,
  GraduationCap,
  Layers,
  MapPin,
  Shield,
  Sparkles,
  Target,
  TrendingUp,
  Users,
  Zap,
} from 'lucide-react';
import { useApp, useBreadcrumbs, type NavTrailStep } from '../context/AppContext';
import { courseCategories } from '../data/coursesData';
import {
  Button,
  Card,
  CardBody,
  CardHeader,
  EmptyState,
  StatusBadge,
  Tabs,
} from '../components/ui';
import { CourseHero, SubjectCurriculumTable } from '../components/CoursePrimitives';
import { COURSE_ICON_MAP } from '../utils/courseIconMap';

type CourseTabId = 'overview' | 'curriculum' | 'faculty' | 'careers';

const CourseDetailPage: React.FC = () => {
  const { selectedCourseKey, setCurrentPage } = useApp();
  const [activeTab, setActiveTab] = useState<CourseTabId>('overview');
  const [expandedSems, setExpandedSems] = useState<number[]>([1]);

  const courseData = useMemo(() => {
    if (!selectedCourseKey) return null;
    for (const cat of courseCategories) {
      for (const course of cat.courses) {
        if (`${cat.id}-${course.abbreviation}` === selectedCourseKey) {
          return { course, category: cat };
        }
      }
    }
    return null;
  }, [selectedCourseKey]);

  const goBack = () => setCurrentPage('departments');

  useBreadcrumbs(
    (() => {
      const tabLabelMap: Record<CourseTabId, string> = {
        overview: 'Overview',
        curriculum: 'Curriculum',
        faculty: 'Faculty',
        careers: 'Careers',
      };
      const steps: NavTrailStep[] = [
        { label: 'Courses', onClick: () => setCurrentPage('departments') },
      ];
      if (!courseData) {
        steps.push({ label: 'Program Not Found' });
        return steps;
      }
      steps.push({
        label: courseData.course.abbreviation,
        onClick: () => {
          setActiveTab('overview');
          setExpandedSems([1]);
        },
      });
      if (activeTab === 'curriculum' && expandedSems.length === 1) {
        steps.push({
          label: 'Curriculum',
          onClick: () => setExpandedSems([]),
        });
        steps.push({ label: `Semester ${expandedSems[0]}` });
      } else {
        steps.push({ label: tabLabelMap[activeTab] });
      }
      return steps;
    })(),
    [courseData, activeTab, expandedSems, setCurrentPage],
  );

  if (!courseData) {
    return (
      <div className="page crs-page">
        <EmptyState
          icon={<GraduationCap size={20} />}
          title="Program not found"
          description="Select a degree program from the Courses catalog to view curriculum, faculty, and career outcomes."
          action={
            <Button variant="primary" size="sm" leftIcon={<ArrowLeft size={15} />} onClick={goBack}>
              Back to Courses
            </Button>
          }
        />
      </div>
    );
  }

  const { course, category } = courseData;
  const totalSyllabusSubjects = course.semesterData.reduce((sum, sem) => sum + sem.subjects.length, 0);
  const allExpanded =
    course.semesterData.length > 0 &&
    course.semesterData.every((sem) => expandedSems.includes(sem.semester));

  const toggleSemester = (semNum: number) => {
    setExpandedSems((current) =>
      current.includes(semNum) ? current.filter((n) => n !== semNum) : [...current, semNum],
    );
  };

  const toggleAllSemesters = () => {
    setExpandedSems(allExpanded ? [] : course.semesterData.map((sem) => sem.semester));
  };

  const categoryShort = category.title.replace(' Courses', '').replace(' Programs', '');

  return (
    <div className="page crs-page">
      <div className="crs-back-row">
        <Button variant="ghost" size="sm" leftIcon={<ArrowLeft size={15} />} onClick={goBack}>
          Back to Courses
        </Button>
      </div>

      <CourseHero
        wide
        meta={
          <>
            <StatusBadge variant="info" label={course.accreditation} icon={<Shield size={12} />} />
            <span className="crs-hero__tag">{categoryShort}</span>
            <span className="crs-hero__tag">{course.abbreviation}</span>
          </>
        }
        icon={COURSE_ICON_MAP[course.icon] || COURSE_ICON_MAP.default}
        title={course.name}
        subtitle={course.description}
        metrics={[
          { label: 'Duration', value: course.duration, icon: <Clock size={14} /> },
          { label: 'Semesters', value: course.semesters, icon: <Layers size={14} /> },
          { label: 'Credits', value: course.totalCredits, icon: <Award size={14} /> },
          { label: 'Annual Fee', value: course.annualFee, icon: <CreditCard size={14} /> },
          { label: 'Faculty', value: course.faculty.length, icon: <Users size={14} /> },
          { label: 'Careers', value: `${course.careerPaths.length}+`, icon: <TrendingUp size={14} /> },
        ]}
      />

      <Tabs
        ariaLabel="Program detail sections"
        activeTab={activeTab}
        onChange={(id) => setActiveTab(id as CourseTabId)}
        tabs={[
          { id: 'overview', label: 'Overview', icon: <FileText size={14} /> },
          {
            id: 'curriculum',
            label: 'Curriculum',
            icon: <BookOpen size={14} />,
            badge: totalSyllabusSubjects,
          },
          {
            id: 'faculty',
            label: 'Faculty',
            icon: <Users size={14} />,
            badge: course.faculty.length,
          },
          {
            id: 'careers',
            label: 'Careers',
            icon: <Briefcase size={14} />,
            badge: course.careerPaths.length,
          },
        ]}
      />

      <div className="cd-content">
        {activeTab === 'overview' ? (
          <div className="cd-overview">
            <Card>
              <CardHeader
                title="Eligibility Criteria"
                subtitle="Admission prerequisites & qualification standards"
                icon={<CheckCircle2 size={17} color="var(--color-primary)" />}
              />
              <CardBody>
                <p className="cd-elig">{course.eligibility}</p>
              </CardBody>
            </Card>

            <Card>
              <CardHeader
                title="Program Highlights"
                subtitle="Key academic strengths and practical training components"
                icon={<Sparkles size={17} color="var(--color-teal)" />}
              />
              <CardBody>
                <div className="cd-highlights">
                  {course.highlights.map((highlight, idx) => (
                    <div key={idx} className="cd-highlight">
                      <span className="cd-highlight__icon" aria-hidden="true">
                        <Zap size={14} />
                      </span>
                      <span>{highlight}</span>
                    </div>
                  ))}
                </div>
              </CardBody>
            </Card>

            <Card>
              <CardHeader
                title="Program Specifications"
                subtitle="Structured degree parameters and accreditation summary"
                icon={<FileText size={17} color="var(--color-primary)" />}
              />
              <CardBody>
                <div className="cd-info-grid">
                  <div className="cd-info-item">
                    <span className="cd-info-item__label">Degree Name</span>
                    <span className="cd-info-item__value">{course.name}</span>
                  </div>
                  <div className="cd-info-item">
                    <span className="cd-info-item__label">Abbreviation</span>
                    <span className="cd-info-item__value cd-info-item__value--accent">
                      {course.abbreviation}
                    </span>
                  </div>
                  <div className="cd-info-item">
                    <span className="cd-info-item__label">Duration</span>
                    <span className="cd-info-item__value">{course.duration}</span>
                  </div>
                  <div className="cd-info-item">
                    <span className="cd-info-item__label">Semesters</span>
                    <span className="cd-info-item__value">{course.semesters}</span>
                  </div>
                  <div className="cd-info-item">
                    <span className="cd-info-item__label">Total Credits</span>
                    <span className="cd-info-item__value">{course.totalCredits}</span>
                  </div>
                  <div className="cd-info-item">
                    <span className="cd-info-item__label">Annual Tuition</span>
                    <span className="cd-info-item__value">{course.annualFee}</span>
                  </div>
                  <div className="cd-info-item">
                    <span className="cd-info-item__label">Accreditation</span>
                    <span className="cd-info-item__value">{course.accreditation}</span>
                  </div>
                  <div className="cd-info-item">
                    <span className="cd-info-item__label">Program Track</span>
                    <span className="cd-info-item__value">{categoryShort}</span>
                  </div>
                </div>
              </CardBody>
            </Card>
          </div>
        ) : null}

        {activeTab === 'curriculum' ? (
          <div className="cd-curriculum">
            <Card>
              <CardHeader
                title="Semester-wise Subjects"
                subtitle={`${totalSyllabusSubjects} core, elective, lab, and project subjects`}
                icon={<BookOpen size={17} color="var(--color-primary)" />}
                action={
                  <Button variant="outline" size="sm" onClick={toggleAllSemesters}>
                    {allExpanded ? 'Collapse All' : 'Expand All'}
                  </Button>
                }
              />
              <CardBody>
                <div className="crs-sem-list">
                  {course.semesterData.map((sem) => {
                    const isOpen = expandedSems.includes(sem.semester);
                    const totalCredits = sem.subjects.reduce((sum, s) => sum + s.credits, 0);
                    return (
                      <div key={sem.semester} className={`crs-sem ${isOpen ? 'crs-sem--open' : ''}`}>
                        <button
                          type="button"
                          className="crs-sem__head"
                          aria-expanded={isOpen}
                          onClick={() => toggleSemester(sem.semester)}
                        >
                          <div className="crs-sem__left">
                            {isOpen ? <FolderOpen size={15} /> : <ChevronRight size={15} />}
                            <span>Semester {sem.semester}</span>
                          </div>
                          <div className="crs-sem__right">
                            <span>
                              {sem.subjects.length} subjects · {totalCredits} credits
                            </span>
                          </div>
                        </button>
                        {isOpen ? (
                          <div className="crs-sem__body">
                            <SubjectCurriculumTable
                              subjects={sem.subjects.map((sub) => ({
                                key: sub.code,
                                name: sub.name,
                                code: sub.code,
                                credits: sub.credits,
                                type: sub.type,
                              }))}
                            />
                          </div>
                        ) : null}
                      </div>
                    );
                  })}

                  {course.semesters > course.semesterData.length ? (
                    <div className="cd-sem-note">
                      <MapPin size={14} aria-hidden="true" />
                      <span>
                        Semesters {course.semesterData.length + 1}–{course.semesters} detailed syllabus is issued upon semester registration.
                      </span>
                    </div>
                  ) : null}
                </div>
              </CardBody>
            </Card>
          </div>
        ) : null}

        {activeTab === 'faculty' ? (
          <div className="cd-faculty-section">
            <Card>
              <CardHeader
                title="Department Faculty"
                subtitle={`${course.faculty.length} academic leads & mentors`}
                icon={<Users size={17} color="var(--color-primary)" />}
              />
              <CardBody>
                <div className="cd-faculty-grid">
                  {course.faculty.map((member, idx) => (
                    <div key={idx} className="cd-faculty">
                      <div className="cd-faculty__avatar" aria-hidden="true">
                        {member.name.split(' ').slice(-1)[0][0]}
                      </div>
                      <div className="cd-faculty__info">
                        <h4 className="cd-faculty__name">{member.name}</h4>
                        <span className="cd-faculty__desig">{member.designation}</span>
                        <span className="cd-faculty__spec">
                          <Target size={11} aria-hidden="true" /> {member.specialization}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </CardBody>
            </Card>
          </div>
        ) : null}

        {activeTab === 'careers' ? (
          <div className="cd-careers-section">
            <Card>
              <CardHeader
                title="Career Pathways & Roles"
                subtitle="Primary graduate opportunities & industry tracks"
                icon={<Briefcase size={17} color="var(--color-primary)" />}
              />
              <CardBody>
                <div className="cd-careers-grid">
                  {course.careerPaths.map((cp, idx) => (
                    <div key={idx} className="cd-career">
                      <div className="cd-career__rank">{String(idx + 1).padStart(2, '0')}</div>
                      <div className="cd-career__info">
                        <h4>{cp}</h4>
                      </div>
                      <ArrowUpRight size={15} className="cd-career__arrow" aria-hidden="true" />
                    </div>
                  ))}
                </div>
              </CardBody>
            </Card>

            <Card>
              <CardHeader
                title={`Why Choose ${course.abbreviation}?`}
                subtitle="Curriculum advantages and institutional support"
                icon={<Sparkles size={17} color="var(--color-teal)" />}
              />
              <CardBody>
                <div className="cd-highlights">
                  {course.highlights.map((highlight, idx) => (
                    <div key={idx} className="cd-highlight">
                      <span className="cd-highlight__icon" aria-hidden="true">
                        <CheckCircle2 size={14} />
                      </span>
                      <span>{highlight}</span>
                    </div>
                  ))}
                </div>
              </CardBody>
            </Card>
          </div>
        ) : null}
      </div>
    </div>
  );
};

export default CourseDetailPage;
