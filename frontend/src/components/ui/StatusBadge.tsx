import React from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Info,
  MinusCircle,
} from 'lucide-react';

export type BadgeVariant =
  | 'success'
  | 'warning'
  | 'danger'
  | 'info'
  | 'pending'
  | 'teal'
  | 'neutral';

const DEFAULT_ICONS: Record<BadgeVariant, React.ReactNode> = {
  success: <CheckCircle2 size={13} aria-hidden="true" />,
  warning: <AlertTriangle size={13} aria-hidden="true" />,
  danger: <AlertCircle size={13} aria-hidden="true" />,
  info: <Info size={13} aria-hidden="true" />,
  pending: <Clock size={13} aria-hidden="true" />,
  teal: <CheckCircle2 size={13} aria-hidden="true" />,
  neutral: <MinusCircle size={13} aria-hidden="true" />,
};

export const StatusBadge: React.FC<{
  variant?: BadgeVariant;
  label: React.ReactNode;
  icon?: React.ReactNode;
  className?: string;
}> = ({ variant = 'neutral', label, icon, className = '' }) => (
  <span className={`ui-badge ui-badge--${variant} ${className}`}>
    {icon ?? DEFAULT_ICONS[variant]}
    <span>{label}</span>
  </span>
);
