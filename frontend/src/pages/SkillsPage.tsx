import React, { useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import {
  Award,
  Briefcase,
  Building2,
  Check,
  Clock,
  ExternalLink,
  Globe,
  Layers,
  MapPin,
  Plus,
  Repeat,
  Sparkles,
  Target,
  TrendingUp,
  X,
} from 'lucide-react';
import { useApp, useBreadcrumbs, type NavTrailStep } from '../context/AppContext';
import { allSkillOptions, skillCategories } from '../data/sampleData';
import type { Internship, Skill } from '../types';
import { Button, ConfirmDialog, EmptyState, Modal, SearchInput, Select, StatusBadge } from '../components/ui';

type SkillLevel = Skill['level'];
type WorkTypeFilter = 'all' | Internship['type'];

const LEVEL_STYLES: Record<SkillLevel, { bg: string; color: string }> = {
  beginner: { bg: 'var(--color-success-bg)', color: 'var(--color-success)' },
  intermediate: { bg: 'var(--color-info-bg)', color: 'var(--color-info)' },
  advanced: { bg: 'var(--color-amber-light)', color: 'var(--color-amber-text)' },
};

const WORK_TYPE_META: Record<
  Internship['type'],
  { label: string; bg: string; color: string; Icon: React.FC<{ size?: number }> }
> = {
  remote: { label: 'Remote', bg: 'var(--color-success-bg)', color: 'var(--color-success)', Icon: Globe },
  onsite: { label: 'On-site', bg: 'var(--color-info-bg)', color: 'var(--color-info)', Icon: Building2 },
  hybrid: { label: 'Hybrid', bg: 'var(--color-amber-light)', color: 'var(--color-amber-text)', Icon: Repeat },
};

const SKILL_CATEGORY_MAP: Record<string, string> = {
  Python: 'Programming',
  JavaScript: 'Programming',
  Java: 'Programming',
  'C++': 'Programming',
  Go: 'Programming',
  Rust: 'Programming',
  TypeScript: 'Web Development',
  React: 'Web Development',
  Angular: 'Web Development',
  'Vue.js': 'Web Development',
  'Next.js': 'Web Development',
  Svelte: 'Web Development',
  'Machine Learning': 'AI/ML',
  'Deep Learning': 'AI/ML',
  NLP: 'AI/ML',
  'Computer Vision': 'AI/ML',
  PyTorch: 'AI/ML',
  TensorFlow: 'AI/ML',
  SQL: 'Database',
  MongoDB: 'Database',
  PostgreSQL: 'Database',
  Redis: 'Database',
  Docker: 'DevOps',
  Kubernetes: 'DevOps',
  Terraform: 'DevOps',
  AWS: 'Cloud Computing',
  Azure: 'Cloud Computing',
  GCP: 'Cloud Computing',
  'Node.js': 'Backend',
  Express: 'Backend',
  Django: 'Backend',
  FastAPI: 'Backend',
  'Spring Boot': 'Backend',
  Figma: 'Design',
  'Adobe XD': 'Design',
  Sketch: 'Design',
  'React Native': 'Mobile Development',
  Flutter: 'Mobile Development',
  Swift: 'Mobile Development',
  Kotlin: 'Mobile Development',
};

const inferCategory = (skillName: string): string => SKILL_CATEGORY_MAP[skillName] ?? 'Programming';

const formatDeadline = (raw: string): string => {
  if (!raw) return 'Open';
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return raw;
  return parsed.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
};

const MatchRing: React.FC<{ percent: number; size?: number }> = ({ percent, size = 54 }) => {
  const radius = size === 54 ? 22 : 26;
  const center = size / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.min(100, Math.max(0, percent));
  const offset = circumference - (clamped / 100) * circumference;
  const stroke =
    clamped >= 70
      ? 'var(--color-success)'
      : clamped >= 40
        ? 'var(--color-primary)'
        : 'var(--color-warning)';

  return (
    <div className="sk-match-ring" style={{ width: size, height: size }} aria-label={`${clamped}% skill match`}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke="var(--color-surface-subtle)"
          strokeWidth="5"
        />
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke={stroke}
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
        />
      </svg>
      <div className="sk-match-ring__label">{clamped}%</div>
    </div>
  );
};

interface MatchedInternship extends Internship {
  matchCount: number;
  matchPercent: number;
}

const SkillsPage: React.FC = () => {
  const { userSkills, internships, addSkill, removeSkill } = useApp();

  const [removeTarget, setRemoveTarget] = useState<Skill | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState(skillCategories[0] ?? 'Programming');
  const [selectedSkillName, setSelectedSkillName] = useState('');
  const [selectedLevel, setSelectedLevel] = useState<SkillLevel>('intermediate');

  const [levelFilter, setLevelFilter] = useState<'all' | SkillLevel>('all');
  const [workTypeFilter, setWorkTypeFilter] = useState<WorkTypeFilter>('all');
  const [highMatchOnly, setHighMatchOnly] = useState(false);
  const [query, setQuery] = useState('');

  const [activeInternship, setActiveInternship] = useState<MatchedInternship | null>(null);
  const [appliedIds, setAppliedIds] = useState<string[]>([]);

  useBreadcrumbs(
    (() => {
      const steps: NavTrailStep[] = [
        {
          label: 'Skills & Internships',
          onClick: () => {
            setShowAddModal(false);
            setActiveInternship(null);
            setWorkTypeFilter('all');
            setQuery('');
          },
        },
      ];
      if (showAddModal) steps.push({ label: 'Add Skill' });
      else if (activeInternship) steps.push({ label: activeInternship.company });
      return steps;
    })(),
    [showAddModal, activeInternship],
  );

  const userSkillKeys = useMemo(
    () => new Set(userSkills.map((s) => s.name.trim().toLowerCase())),
    [userSkills],
  );

  const matchedInternships = useMemo<MatchedInternship[]>(() => {
    return internships
      .map((intern) => {
        const matchCount = intern.skills.filter((s) => userSkillKeys.has(s.trim().toLowerCase())).length;
        const matchPercent = intern.skills.length > 0 ? Math.round((matchCount / intern.skills.length) * 100) : 0;
        return { ...intern, matchCount, matchPercent };
      })
      .sort((a, b) => b.matchPercent - a.matchPercent || a.company.localeCompare(b.company));
  }, [internships, userSkillKeys]);

  const filteredInternships = useMemo(() => {
    const q = query.trim().toLowerCase();
    return matchedInternships.filter((intern) => {
      if (workTypeFilter !== 'all' && intern.type !== workTypeFilter) return false;
      if (highMatchOnly && intern.matchPercent < 50) return false;
      if (q) {
        const hay = `${intern.title} ${intern.company} ${intern.location} ${intern.skills.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [highMatchOnly, matchedInternships, query, workTypeFilter]);

  const missingSkillRecommendations = useMemo(() => {
    const counts = new Map<string, number>();
    for (const intern of matchedInternships) {
      for (const skill of intern.skills) {
        if (!userSkillKeys.has(skill.trim().toLowerCase())) {
          counts.set(skill, (counts.get(skill) ?? 0) + 1);
        }
      }
    }
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 6)
      .map(([name]) => name);
  }, [matchedInternships, userSkillKeys]);

  const visibleSkills = useMemo(
    () => (levelFilter === 'all' ? userSkills : userSkills.filter((s) => s.level === levelFilter)),
    [levelFilter, userSkills],
  );

  const groupedSkills = useMemo(() => {
    const groups: Record<string, Skill[]> = {};
    for (const skill of visibleSkills) {
      if (!groups[skill.category]) groups[skill.category] = [];
      groups[skill.category].push(skill);
    }
    return Object.entries(groups).sort((a, b) => a[0].localeCompare(b[0]));
  }, [visibleSkills]);

  const categoryCount = useMemo(
    () => new Set(userSkills.map((s) => s.category)).size,
    [userSkills],
  );

  const topMatchPercent = matchedInternships[0]?.matchPercent ?? 0;
  const strongMatchesCount = matchedInternships.filter((i) => i.matchPercent >= 50).length;

  const availableSkillsToAdd = useMemo(
    () => allSkillOptions.filter((name) => !userSkillKeys.has(name.toLowerCase())),
    [userSkillKeys],
  );

  const openAddSkillModal = () => {
    const firstSkill = availableSkillsToAdd[0] ?? '';
    setSelectedSkillName(firstSkill);
    setSelectedCategory(firstSkill ? inferCategory(firstSkill) : skillCategories[0] ?? 'Programming');
    setSelectedLevel('intermediate');
    setShowAddModal(true);
  };

  const handleSaveSkill = () => {
    if (!selectedSkillName || !selectedCategory) return;
    if (userSkillKeys.has(selectedSkillName.toLowerCase())) {
      toast.error(`${selectedSkillName} is already in your skills list`);
      return;
    }
    addSkill({ name: selectedSkillName, category: selectedCategory, level: selectedLevel });
    setShowAddModal(false);
  };

  const handleQuickAddSkill = (skillName: string) => {
    if (userSkillKeys.has(skillName.toLowerCase())) return;
    addSkill({
      name: skillName,
      category: inferCategory(skillName),
      level: 'beginner',
    });
  };

  const toggleApply = (intern: MatchedInternship) => {
    if (appliedIds.includes(intern.id)) return;
    setAppliedIds((prev) => [...prev, intern.id]);
    toast.success(`Application submitted for ${intern.title} at ${intern.company}`);
  };

  return (
    <div className="page skills-page">
      <section className="sk-hero">
        <div className="sk-hero__top">
          <div className="sk-hero__content">
            <h1>Skills &amp; Internships</h1>
            <p>Manage your verified skill profile and match with curated industry internships.</p>
          </div>
          <div className="sk-hero__actions">
            <Button variant="primary" size="md" leftIcon={<Plus size={15} />} onClick={openAddSkillModal}>
              Add Skill
            </Button>
          </div>
        </div>

        <div className="sk-hero__stats">
          <div className="sk-stat">
            <div className="sk-stat__icon" aria-hidden="true">
              <Target size={18} />
            </div>
            <div className="sk-stat__copy">
              <strong>{userSkills.length}</strong>
              <span>Verified Skills</span>
            </div>
          </div>

          <div className="sk-stat">
            <div className="sk-stat__icon sk-stat__icon--teal" aria-hidden="true">
              <Layers size={18} />
            </div>
            <div className="sk-stat__copy">
              <strong>{categoryCount}</strong>
              <span>Skill Disciplines</span>
            </div>
          </div>

          <div className="sk-stat">
            <div className="sk-stat__icon sk-stat__icon--green" aria-hidden="true">
              <TrendingUp size={18} />
            </div>
            <div className="sk-stat__copy">
              <strong>{topMatchPercent}%</strong>
              <span>Top Match Score</span>
            </div>
          </div>

          <div className="sk-stat">
            <div className="sk-stat__icon sk-stat__icon--amber" aria-hidden="true">
              <Award size={18} />
            </div>
            <div className="sk-stat__copy">
              <strong>{strongMatchesCount} / {internships.length}</strong>
              <span>Strong Matches (50%+)</span>
            </div>
          </div>
        </div>
      </section>

      <div className="skills-layout">
        <section className="skills-panel" aria-label="My skills inventory">
          <div className="skills-panel__header">
            <div className="skills-panel__header-copy">
              <h3>My Skills ({userSkills.length})</h3>
              <span className="skills-panel__sub">Grouped by specialization</span>
            </div>
            <Button size="sm" variant="outline" leftIcon={<Plus size={14} />} onClick={openAddSkillModal}>
              Add
            </Button>
          </div>

          <div className="sk-filter-pills" role="group" aria-label="Filter skills by level">
            {(['all', 'beginner', 'intermediate', 'advanced'] as const).map((lvl) => (
              <button
                key={lvl}
                type="button"
                className={`sk-pill-btn ${levelFilter === lvl ? 'is-active' : ''}`}
                onClick={() => setLevelFilter(lvl)}
              >
                {lvl === 'all' ? 'All Levels' : lvl.charAt(0).toUpperCase() + lvl.slice(1)}
              </button>
            ))}
          </div>

          <div className="skills-body">
            {userSkills.length === 0 ? (
              <EmptyState
                icon={<Target size={20} />}
                title="No skills added yet"
                description="Add your programming, design, or core domain skills to unlock live internship match scores."
                action={
                  <Button size="sm" variant="primary" leftIcon={<Plus size={14} />} onClick={openAddSkillModal}>
                    Add First Skill
                  </Button>
                }
              />
            ) : groupedSkills.length === 0 ? (
              <EmptyState
                icon={<Target size={20} />}
                title={`No ${levelFilter} skills`}
                description="Switch to All Levels or add a skill at this proficiency."
              />
            ) : (
              groupedSkills.map(([category, skills]) => (
                <div key={category}>
                  <h4 className="skills-category__title">{category}</h4>
                  <div className="skills-tags">
                    {skills.map((skill) => {
                      const lc = LEVEL_STYLES[skill.level];
                      return (
                        <div key={skill.id} className="skill-tag">
                          <span>{skill.name}</span>
                          <span
                            className="skill-tag__level"
                            style={{ background: lc.bg, color: lc.color }}
                          >
                            {skill.level}
                          </span>
                          <button
                            type="button"
                            className="skill-tag__remove"
                            onClick={() => setRemoveTarget(skill)}
                            aria-label={`Remove ${skill.name}`}
                            title="Remove skill"
                          >
                            <X size={12} />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))
            )}
          </div>

          {missingSkillRecommendations.length > 0 ? (
            <div className="skills-boost">
              <div className="skills-boost__head">
                <strong>Recommended to Boost Matches</strong>
                <span>Click to add</span>
              </div>
              <div className="skills-boost__chips">
                {missingSkillRecommendations.map((skillName) => (
                  <button
                    key={skillName}
                    type="button"
                    className="skills-boost-chip"
                    onClick={() => handleQuickAddSkill(skillName)}
                  >
                    <Plus size={12} aria-hidden="true" />
                    <span>{skillName}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : null}
        </section>

        <section className="internships-panel" aria-label="Curated internships">
          <div className="internships-panel__header">
            <div className="internships-panel__header-copy">
              <h3>Internship Opportunities</h3>
              <span className="internships-panel__sub">
                {filteredInternships.length} of {internships.length} roles · Ranked by skill compatibility
              </span>
            </div>
            <div className="internships-panel__controls">
              <SearchInput
                value={query}
                onChange={setQuery}
                placeholder="Search role, company, skill..."
                ariaLabel="Search internships"
                className="sk-search-box"
              />
            </div>
          </div>

          <div className="sk-filter-pills" role="group" aria-label="Filter internships">
            {(
              [
                { id: 'all', label: 'All Roles' },
                { id: 'remote', label: 'Remote' },
                { id: 'hybrid', label: 'Hybrid' },
                { id: 'onsite', label: 'On-site' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                className={`sk-pill-btn ${workTypeFilter === opt.id ? 'is-active' : ''}`}
                onClick={() => setWorkTypeFilter(opt.id)}
              >
                {opt.label}
              </button>
            ))}

            <button
              type="button"
              className={`sk-pill-btn ${highMatchOnly ? 'is-active' : ''}`}
              onClick={() => setHighMatchOnly((prev) => !prev)}
            >
              <Sparkles size={12} aria-hidden="true" /> 50%+ Match
            </button>
          </div>

          {filteredInternships.length === 0 ? (
            <div style={{ padding: 24 }}>
              <EmptyState
                icon={<Briefcase size={22} />}
                title="No internships match your filters"
                description="Try clearing your search or switching work-mode filters."
              />
            </div>
          ) : (
            <div className="internship-list">
              {filteredInternships.map((intern) => {
                const wt = WORK_TYPE_META[intern.type];
                const WtIcon = wt.Icon;
                const applied = appliedIds.includes(intern.id);

                return (
                  <article key={intern.id} className="internship-card">
                    <div className="internship-card__header">
                      <div className="internship-card__company">
                        <div className="internship-card__logo" aria-hidden="true">
                          {intern.company.slice(0, 1).toUpperCase()}
                        </div>
                        <div>
                          <h4 className="internship-card__title">{intern.title}</h4>
                          <span className="internship-card__company-name">
                            <span>{intern.company}</span>
                            <span
                              className="internship-card__type"
                              style={{ background: wt.bg, color: wt.color }}
                            >
                              <WtIcon size={11} /> {wt.label}
                            </span>
                          </span>
                        </div>
                      </div>

                      <MatchRing percent={intern.matchPercent} />
                    </div>

                    <div className="internship-card__meta">
                      <span>
                        <MapPin size={13} aria-hidden="true" /> {intern.location}
                      </span>
                      <span>
                        <Clock size={13} aria-hidden="true" /> {intern.duration}
                      </span>
                      <span>
                        <Briefcase size={13} aria-hidden="true" /> {intern.stipend}
                      </span>
                    </div>

                    <div className="internship-card__skills">
                      {intern.skills.map((skill) => {
                        const isMatched = userSkillKeys.has(skill.trim().toLowerCase());
                        return (
                          <button
                            key={skill}
                            type="button"
                            className={`internship-skill ${isMatched ? 'internship-skill--matched' : ''}`}
                            onClick={() => !isMatched && handleQuickAddSkill(skill)}
                            title={isMatched ? 'In your skill profile' : `Click to add ${skill} to your skills`}
                          >
                            {isMatched ? <Check size={11} aria-hidden="true" /> : <Plus size={11} aria-hidden="true" />}
                            <span>{skill}</span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="internship-card__foot">
                      <span className="internship-card__deadline">
                        <Clock size={12} aria-hidden="true" /> Due {formatDeadline(intern.deadline)}
                      </span>

                      <div className="internship-card__actions">
                        <Button variant="ghost" size="sm" onClick={() => setActiveInternship(intern)}>
                          Details
                        </Button>
                        <Button
                          variant={applied ? 'outline' : 'primary'}
                          size="sm"
                          leftIcon={applied ? <Check size={13} /> : undefined}
                          rightIcon={!applied ? <ExternalLink size={13} /> : undefined}
                          onClick={() => toggleApply(intern)}
                          disabled={applied}
                        >
                          {applied ? 'Applied' : 'Apply'}
                        </Button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>

      <Modal
        open={showAddModal}
        onClose={() => setShowAddModal(false)}
        title="Add Skill"
        subtitle="Add a skill and proficiency level to refine your internship matches"
        icon={<Target size={18} />}
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setShowAddModal(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              leftIcon={<Check size={15} />}
              onClick={handleSaveSkill}
              disabled={!selectedCategory || !selectedSkillName}
            >
              Add Skill
            </Button>
          </>
        }
      >
        <div className="ui-form-stack">
          <Select
            label="Skill"
            value={selectedSkillName}
            onChange={(e) => {
              const name = e.target.value;
              setSelectedSkillName(name);
              if (name) setSelectedCategory(inferCategory(name));
            }}
          >
            <option value="">Select skill...</option>
            {availableSkillsToAdd.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </Select>

          <Select
            label="Discipline Category"
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
          >
            {skillCategories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>

          <div className="ui-field">
            <span className="ui-field__label">Proficiency Level</span>
            <div className="sk-level-segment" role="group" aria-label="Proficiency level">
              {(['beginner', 'intermediate', 'advanced'] as const).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  className={selectedLevel === lvl ? 'is-active' : ''}
                  onClick={() => setSelectedLevel(lvl)}
                >
                  {lvl}
                </button>
              ))}
            </div>
          </div>
        </div>
      </Modal>

      {activeInternship ? (
        <Modal
          open
          onClose={() => setActiveInternship(null)}
          title={activeInternship.title}
          subtitle={`${activeInternship.company} · ${activeInternship.location}`}
          icon={<Briefcase size={18} />}
          size="md"
          footer={
            <>
              <Button variant="outline" onClick={() => setActiveInternship(null)}>
                Close
              </Button>
              <Button
                variant={appliedIds.includes(activeInternship.id) ? 'outline' : 'primary'}
                leftIcon={appliedIds.includes(activeInternship.id) ? <Check size={14} /> : undefined}
                rightIcon={!appliedIds.includes(activeInternship.id) ? <ExternalLink size={14} /> : undefined}
                onClick={() => toggleApply(activeInternship)}
                disabled={appliedIds.includes(activeInternship.id)}
              >
                {appliedIds.includes(activeInternship.id) ? 'Application Submitted' : 'Apply Now'}
              </Button>
            </>
          }
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <StatusBadge
                variant={activeInternship.matchPercent >= 70 ? 'success' : activeInternship.matchPercent >= 40 ? 'info' : 'warning'}
                label={`${activeInternship.matchPercent}% Skill Match (${activeInternship.matchCount}/${activeInternship.skills.length})`}
              />
              <StatusBadge variant="neutral" label={WORK_TYPE_META[activeInternship.type].label} />
              <StatusBadge variant="teal" label={activeInternship.stipend} />
            </div>

            <p style={{ fontSize: 13.5, lineHeight: 1.6, color: 'var(--color-text-secondary)', margin: 0 }}>
              {activeInternship.description}
            </p>

            <div className="sk-detail-grid">
              <div className="sk-detail-field">
                <span>Duration</span>
                <strong>{activeInternship.duration}</strong>
              </div>
              <div className="sk-detail-field">
                <span>Application Deadline</span>
                <strong>{formatDeadline(activeInternship.deadline)}</strong>
              </div>
            </div>

            <div className="ui-field">
              <span className="ui-field__label">Required Skills (click missing skills to add)</span>
              <div className="internship-card__skills">
                {activeInternship.skills.map((skill) => {
                  const isMatched = userSkillKeys.has(skill.trim().toLowerCase());
                  return (
                    <button
                      key={skill}
                      type="button"
                      className={`internship-skill ${isMatched ? 'internship-skill--matched' : ''}`}
                      onClick={() => !isMatched && handleQuickAddSkill(skill)}
                    >
                      {isMatched ? <Check size={11} aria-hidden="true" /> : <Plus size={11} aria-hidden="true" />}
                      <span>{skill}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </Modal>
      ) : null}
      <ConfirmDialog
        open={Boolean(removeTarget)} onClose={() => setRemoveTarget(null)}
        onConfirm={() => { if (removeTarget) removeSkill(removeTarget.id); setRemoveTarget(null); }}
        title="Remove this skill?" description="This skill will be removed from your profile and internship matching. You can add it again later."
        itemName={removeTarget?.name} itemDetail={removeTarget?.level}
        confirmLabel="Remove skill" tone="danger"
      />
    </div>
  );
};

export default SkillsPage;
