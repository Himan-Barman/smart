import { DEMO_ENABLED } from '../config/features';
import React, { useId, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import type { UserRole } from '../types';
import {
  AlertCircle,
  ArrowRight,
  AtSign,
  Eye,
  EyeOff,
  GraduationCap,
  Lock,
  ShieldCheck,
  User as UserIcon,
  UserPlus,
} from 'lucide-react';
import AuthSplitShell from '../components/AuthSplitShell';

const EMAIL_DOMAIN = '@technoindiaeducation.com';

const DEMO_ROLES: Array<{
  role: UserRole;
  label: string;
  Icon: React.FC<{ size?: number }>;
}> = [
  { role: 'admin', label: 'Admin', Icon: ShieldCheck },
  { role: 'teacher', label: 'Faculty', Icon: GraduationCap },
  { role: 'student', label: 'Student', Icon: UserIcon },
];

const LoginPage: React.FC = () => {
  const { login, loginAsDemoRole, setAuthStep } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const loginInFlightRef = useRef(false);

  const userFieldId = useId();
  const passFieldId = useId();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loginInFlightRef.current) return;

    setError('');
    if (!username.trim()) {
      setError('Please enter your institutional email or username.');
      return;
    }
    if (!password.trim()) {
      setError('Please enter your password.');
      return;
    }

    const normalizedUsername = username.trim().toLowerCase();
    const fullEmail = normalizedUsername.includes('@')
      ? normalizedUsername
      : normalizedUsername + EMAIL_DOMAIN;
    loginInFlightRef.current = true;
    setLoading(true);

    const result = await login(fullEmail, password);
    if (!result.success) {
      setError(result.message);
      setLoading(false);
      loginInFlightRef.current = false;
    }
  };

  return (
    <AuthSplitShell
      mode="login"
      onHome={() => setAuthStep('landing')}
      onSwitch={() => setAuthStep('signup')}
    >
      <div className="auth-form-card" key="login">
        <div className="auth-mode-switch" role="tablist" aria-label="Authentication mode">
          <button type="button" role="tab" aria-selected className="is-active">
            Sign In
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={false}
            onClick={() => setAuthStep('signup')}
          >
            <UserPlus size={14} aria-hidden="true" />
            Activate Account
          </button>
        </div>

        <div className="auth-form-card__header">
          <h2>Sign In</h2>
          <p>Use your institutional email and password.</p>
        </div>

        <form onSubmit={handleLogin} className="auth-form" noValidate>
          {error ? (
            <div className="auth-err" role="alert">
              <AlertCircle size={15} aria-hidden="true" />
              <span>{error}</span>
            </div>
          ) : null}

          <div className="auth-field">
            <label htmlFor={userFieldId}>Email or Username</label>
            <div className="auth-input-wrap auth-input-wrap--domain">
              <AtSign size={16} className="auth-input-icon" aria-hidden="true" />
              <input
                id={userFieldId}
                type="text"
                placeholder="Username or institutional email"
                value={username}
                onChange={(e) => setUsername(e.target.value.replace(/\s/g, ''))}
                autoComplete="username"
                autoFocus
                required
              />
              {!username.includes('@') ? (
                <span className="auth-domain-suffix auth-domain-suffix--subtle" aria-hidden="true">
                  {EMAIL_DOMAIN}
                </span>
              ) : null}
            </div>
            {!username.includes('@') && <small className="auth-field__hint auth-field__domain-hint">{EMAIL_DOMAIN} is added to usernames automatically.</small>}
          </div>

          <div className="auth-field">
            <div className="auth-field__label-row">
              <label htmlFor={passFieldId}>Password</label>
              <button
                type="button"
                className="auth-field__action-link"
                onClick={() => setAuthStep('signup')}
              >
                First-time user?
              </button>
            </div>
            <div className="auth-input-wrap">
              <Lock size={16} className="auth-input-icon" aria-hidden="true" />
              <input
                id={passFieldId}
                type={showPassword ? 'text' : 'password'}
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                required
              />
              <button
                type="button"
                className="auth-eye"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </div>

          <button type="submit" className="auth-submit" disabled={loading}>
            {loading ? (
              <span className="auth-spinner" aria-hidden="true" />
            ) : (
              <>
                <span>Sign In</span>
                <ArrowRight size={15} />
              </>
            )}
          </button>
        </form>

        {DEMO_ENABLED && <div className="auth-demo-panel">
          <div className="auth-demo-panel__head">
            <span className="auth-demo-panel__label">Explore a demo</span>
            <span className="auth-demo-panel__badge">Sample data</span>
          </div>

          <div className="auth-demo-grid">
            {DEMO_ROLES.map((item) => {
              const Icon = item.Icon;
              return (
                <button
                  key={item.role}
                  type="button"
                  className="auth-demo-btn"
                  onClick={() => loginAsDemoRole(item.role)}
                  disabled={loading}
                >
                  <Icon size={14} aria-hidden="true" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>}
      </div>
    </AuthSplitShell>
  );
};

export default LoginPage;
