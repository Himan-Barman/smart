import React from 'react';
import { ArrowUpRight } from 'lucide-react';

export const Card: React.FC<{
  children: React.ReactNode;
  interactive?: boolean;
  className?: string;
}> = ({ children, interactive = false, className = '' }) => (
  <section className={`ui-card ${interactive ? 'ui-card--interactive' : ''} ${className}`}>
    {children}
  </section>
);

export const CardHeader: React.FC<{
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  icon?: React.ReactNode;
  action?: React.ReactNode;
}> = ({ title, subtitle, icon, action }) => (
  <div className="ui-card__header">
    <div className="ui-card__lead">
      {icon ? (
        <span className="ui-card__title-icon" aria-hidden="true">
          {icon}
        </span>
      ) : null}
      <div className="ui-card__title-group">
        <h3 className="ui-card__title">{title}</h3>
        {subtitle ? <p className="ui-card__subtitle">{subtitle}</p> : null}
      </div>
    </div>
    {action ? <div className="ui-card__header-action">{action}</div> : null}
  </div>
);

export const CardBody: React.FC<{
  children: React.ReactNode;
  flush?: boolean;
  className?: string;
}> = ({ children, flush = false, className = '' }) => (
  <div className={`ui-card__body ${flush ? 'ui-card__body--flush' : ''} ${className}`}>
    {children}
  </div>
);

export const CardFooter: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className = '' }) => (
  <div className={`ui-card__footer ${className}`}>{children}</div>
);

export type StatTone = 'primary' | 'teal' | 'amber' | 'success' | 'danger';

export const StatCard: React.FC<{
  label: string;
  value: React.ReactNode;
  meta?: React.ReactNode;
  icon: React.ReactNode;
  tone?: StatTone;
  badge?: React.ReactNode;
  progress?: { value: number; tone?: StatTone };
  onClick?: () => void;
}> = ({ label, value, meta, icon, tone = 'primary', badge, progress, onClick }) => {
  const iconToneClass = tone === 'primary' ? '' : `ui-stat-card__icon--${tone}`;
  const progressTone = progress?.tone ?? tone;
  const clampedProgress = progress ? Math.max(0, Math.min(100, progress.value)) : 0;

  const content = (
    <>
      <div className="ui-stat-card__top">
        <span className={`ui-stat-card__icon ${iconToneClass}`} aria-hidden="true">
          {icon}
        </span>
        {badge ?? (onClick ? (
          <span className="ui-stat-card__arrow" aria-hidden="true">
            <ArrowUpRight size={15} />
          </span>
        ) : null)}
      </div>
      <div className="ui-stat-card__content">
        <div className="ui-stat-card__label">{label}</div>
        <div className="ui-stat-card__value">{value}</div>
        {meta ? <div className="ui-stat-card__meta">{meta}</div> : null}
      </div>
      {progress ? (
        <div className="ui-stat-card__progress" aria-hidden="true">
          <div
            className={`ui-stat-card__progress-fill ui-stat-card__progress-fill--${progressTone}`}
            style={{ width: `${clampedProgress}%` }}
          />
        </div>
      ) : null}
    </>
  );

  if (onClick) {
    return (
      <button type="button" className="ui-stat-card" onClick={onClick}>
        {content}
      </button>
    );
  }

  return <div className="ui-stat-card">{content}</div>;
};
