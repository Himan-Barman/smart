import React from 'react';
import { ChevronRight } from 'lucide-react';

export interface TabItem {
  id: string;
  label: string;
  icon?: React.ReactNode;
  badge?: React.ReactNode;
}

export const Tabs: React.FC<{
  tabs: TabItem[];
  activeTab: string;
  onChange: (id: string) => void;
  ariaLabel?: string;
}> = ({ tabs, activeTab, onChange, ariaLabel = 'Section tabs' }) => (
  <div className="ui-tabs" role="tablist" aria-label={ariaLabel}>
    {tabs.map((tab) => {
      const selected = tab.id === activeTab;
      return (
        <button
          key={tab.id}
          type="button"
          role="tab"
          aria-selected={selected}
          className={`ui-tab ${selected ? 'ui-tab--active' : ''}`}
          onClick={() => onChange(tab.id)}
        >
          {tab.icon}
          <span>{tab.label}</span>
          {tab.badge !== undefined ? (
            <span
              style={{
                fontSize: '11px',
                padding: '1px 7px',
                borderRadius: '9999px',
                background: selected ? 'var(--color-primary-light)' : 'var(--color-surface)',
                color: selected ? 'var(--color-primary)' : 'var(--color-text-secondary)',
              }}
            >
              {tab.badge}
            </span>
          ) : null}
        </button>
      );
    })}
  </div>
);

export interface BreadcrumbItem {
  label: string;
  icon?: React.ReactNode;
  onClick?: () => void;
}

export const Breadcrumbs: React.FC<{ items: BreadcrumbItem[] }> = ({ items }) => (
  <nav className="ui-breadcrumbs" aria-label="Breadcrumb">
    {items.map((item, idx) => {
      const isLast = idx === items.length - 1;
      const isRoot = idx === 0;
      return (
        <span key={`${item.label}-${idx}`} className="ui-breadcrumbs__item">
          {idx > 0 ? <ChevronRight size={13} className="ui-breadcrumbs__sep" aria-hidden="true" /> : null}
          {!isLast && item.onClick ? (
            <button
              type="button"
              className={`ui-breadcrumbs__link ${isRoot ? 'ui-breadcrumbs__link--root' : ''}`}
              onClick={item.onClick}
              title={`Go to ${item.label}`}
            >
              {item.icon ? <span className="ui-breadcrumbs__icon" aria-hidden="true">{item.icon}</span> : null}
              <span className="ui-breadcrumbs__label">{item.label}</span>
            </button>
          ) : (
            <span
              className={`ui-breadcrumbs__current ${isRoot ? 'ui-breadcrumbs__current--root' : ''}`}
              aria-current={isLast ? 'page' : undefined}
            >
              {item.icon ? <span className="ui-breadcrumbs__icon" aria-hidden="true">{item.icon}</span> : null}
              <span className="ui-breadcrumbs__label">{item.label}</span>
            </span>
          )}
        </span>
      );
    })}
  </nav>
);

export const Tooltip: React.FC<{
  content: string;
  children: React.ReactNode;
}> = ({ content, children }) => (
  <span className="ui-tooltip-wrap">
    {children}
    <span className="ui-tooltip" role="tooltip">
      {content}
    </span>
  </span>
);
