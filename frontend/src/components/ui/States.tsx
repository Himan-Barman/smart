import React from 'react';
import { AlertCircle, Inbox, RefreshCw } from 'lucide-react';
import { Button } from './Button';

export const EmptyState: React.FC<{
  title: string;
  description: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
}> = ({ title, description, icon, action }) => (
  <div className="ui-state">
    <div className="ui-state__icon" aria-hidden="true">
      {icon ?? <Inbox size={20} />}
    </div>
    <h3 className="ui-state__title">{title}</h3>
    <p className="ui-state__desc">{description}</p>
    {action ? <div style={{ marginTop: 6 }}>{action}</div> : null}
  </div>
);

export const LoadingState: React.FC<{ rows?: number }> = ({ rows = 4 }) => (
  <div className="ui-skeleton-list" role="status" aria-label="Loading content">
    {Array.from({ length: rows }, (_, i) => (
      <div
        key={i}
        className="ui-skeleton"
        style={{ width: i === 0 ? '42%' : i % 2 === 0 ? '92%' : '78%' }}
      />
    ))}
  </div>
);

export const ErrorState: React.FC<{
  title?: string;
  description: string;
  onRetry?: () => void;
}> = ({ title = 'Something went wrong', description, onRetry }) => (
  <div className="ui-state ui-state--error" role="alert">
    <div className="ui-state__icon" aria-hidden="true">
      <AlertCircle size={20} />
    </div>
    <h3 className="ui-state__title">{title}</h3>
    <p className="ui-state__desc">{description}</p>
    {onRetry ? (
      <Button variant="outline" size="sm" leftIcon={<RefreshCw size={14} />} onClick={onRetry}>
        Retry
      </Button>
    ) : null}
  </div>
);
