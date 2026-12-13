import React, { useState } from "react";
import { ConfirmDialog } from "./ui";
import { BookOpen, FlaskConical, Layers, Star, Trash2 } from "lucide-react";
import { StatusBadge, type BadgeVariant } from "./ui";
import type { DepartmentSubject } from "../types";

export type SubjectType = DepartmentSubject["type"];

export const SUBJECT_TYPE_META: Record<
  SubjectType,
  { label: string; variant: BadgeVariant; icon: React.ReactNode }
> = {
  core: {
    label: "Core",
    variant: "info",
    icon: <BookOpen size={12} aria-hidden="true" />,
  },
  elective: {
    label: "Elective",
    variant: "warning",
    icon: <Star size={12} aria-hidden="true" />,
  },
  lab: {
    label: "Lab",
    variant: "teal",
    icon: <FlaskConical size={12} aria-hidden="true" />,
  },
  project: {
    label: "Project",
    variant: "neutral",
    icon: <Layers size={12} aria-hidden="true" />,
  },
};

export const SubjectTypeBadge: React.FC<{ type: SubjectType }> = ({ type }) => {
  const cfg = SUBJECT_TYPE_META[type];
  return (
    <StatusBadge variant={cfg.variant} label={cfg.label} icon={cfg.icon} />
  );
};

export interface CourseHeroMetric {
  label: string;
  value: React.ReactNode;
  icon: React.ReactNode;
}

/** Shared split hero card used across Courses, Department Detail, and Program Detail views. */
export const CourseHero: React.FC<{
  wide?: boolean;
  meta: React.ReactNode;
  icon?: React.ReactNode;
  title: string;
  subtitle?: string;
  details?: React.ReactNode;
  actions?: React.ReactNode;
  metrics: CourseHeroMetric[];
}> = ({
  wide = false,
  meta,
  icon,
  title,
  subtitle,
  details,
  actions,
  metrics,
}) => (
  <section className={`crs-hero ${wide ? "crs-hero--wide" : ""}`}>
    <div className="crs-hero__left">
      <div className="crs-hero__body">
        <div className="crs-hero__meta">{meta}</div>
        <div className="crs-hero__heading">
          {icon ? (
            <span className="crs-hero__icon" aria-hidden="true">
              {icon}
            </span>
          ) : null}
          <h1>{title}</h1>
        </div>
        {subtitle ? <p className="crs-hero__subtitle">{subtitle}</p> : null}
        {details ? <div className="crs-hero__details">{details}</div> : null}
      </div>
      {actions ? <div className="crs-hero__actions">{actions}</div> : null}
    </div>
    <div className="crs-hero__right">
      <div className={`crs-rail ${metrics.length > 4 ? "crs-rail--3" : ""}`}>
        {metrics.map((item) => (
          <div key={item.label} className="crs-rail__cell">
            <div className="crs-rail__top">
              <span aria-hidden="true">{item.icon}</span>
              <span className="crs-rail__label">{item.label}</span>
            </div>
            <strong className="crs-rail__value">{item.value}</strong>
          </div>
        ))}
      </div>
    </div>
  </section>
);

export interface CurriculumSubjectRow {
  key: string;
  name: string;
  code: string;
  credits: number;
  type: SubjectType;
  facultyName?: string | null;
}

/** Unified semester subject table for curriculum views and the admin department editor. */
export const SubjectCurriculumTable: React.FC<{
  subjects: CurriculumSubjectRow[];
  onRemove?: (key: string) => void;
  renderFaculty?: (subject: CurriculumSubjectRow) => React.ReactNode;
}> = ({ subjects, onRemove, renderFaculty }) => {
  const [removeTarget, setRemoveTarget] = useState<CurriculumSubjectRow | null>(
    null,
  );
  return (
    <>
      <div className="crs-sub-table-wrap">
        <table className={`crs-sub-table ${onRemove ? 'crs-sub-table--editable' : ''}`}>
          <thead>
            <tr>
              <th>Subject</th>
              <th>Code</th>
              <th>Credits</th>
              <th>Type</th>
              <th>Teaching faculty</th>
              {onRemove ? <th aria-label="Actions" /> : null}
            </tr>
          </thead>
          <tbody>
            {subjects.map((subject) => (
              <tr key={subject.key}>
                <td>
                  <span className="crs-sub-name">
                    {SUBJECT_TYPE_META[subject.type].icon}
                    <span className="crs-sub-name__text"><span>{subject.name}</span></span>
                  </span>
                </td>
                <td>
                  <code className="crs-sub-code">{subject.code}</code>
                </td>
                <td>
                  <span className="crs-sub-credits">{subject.credits}</span>
                </td>
                <td>
                  <SubjectTypeBadge type={subject.type} />
                </td>
                <td className="crs-sub-faculty-cell">
                  <span className="crs-sub-faculty-cell__label">Teaching faculty</span>
                  {renderFaculty ? renderFaculty(subject) : (
                    <span className={subject.facultyName ? 'crs-sub-faculty' : 'crs-sub-faculty crs-sub-faculty--empty'}>
                      {subject.facultyName || 'To be assigned'}
                    </span>
                  )}
                </td>
                {onRemove ? (
                  <td style={{ textAlign: "right" }}>
                    <button
                      type="button"
                      className="crs-sub-del"
                      aria-label={`Remove ${subject.name}`}
                      onClick={() => setRemoveTarget(subject)}
                    >
                      <Trash2 size={14} />
                    </button>
                  </td>
                ) : null}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ConfirmDialog
        open={Boolean(removeTarget)}
        onClose={() => setRemoveTarget(null)}
        onConfirm={() => {
          if (removeTarget) onRemove?.(removeTarget.key);
          setRemoveTarget(null);
        }}
        title="Remove this subject?"
        description="This subject will be removed from the curriculum draft. Save the department to apply the change."
        itemName={removeTarget?.name}
        itemDetail={
          removeTarget
            ? `${removeTarget.code} / ${removeTarget.credits} credits`
            : undefined
        }
        confirmLabel="Remove subject"
        tone="danger"
      />
    </>
  );
};
