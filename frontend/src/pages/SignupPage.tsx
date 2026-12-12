import React, { useId, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  AlertCircle,
  AtSign,
  CheckCircle2,
  Hash,
  Send,
  UserPlus,
} from 'lucide-react';
import AuthSplitShell from '../components/AuthSplitShell';

const EMAIL_DOMAIN = '@technoindiaeducation.com';

const SignupPage: React.FC = () => {
  const { startSignup, setAuthStep } = useAuth();
  const [username, setUsername] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const emailId = useId();
  const idFieldId = useId();

  const handleIdChange = (val: string) => {
    const digits = val.replace(/\D/g, '').slice(0, 12);
    setIdentifier(digits);
  };

  const handleSignup = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!username.trim()) {
      setError('Please enter your university email username.');
      return;
    }
    if (identifier.length !== 12) {
      setError('University ID must be exactly 12 digits.');
      return;
    }

    const fullEmail = username.trim().toLowerCase().includes('@')
      ? username.trim().toLowerCase()
      : username.trim().toLowerCase() + EMAIL_DOMAIN;
    if (!fullEmail.endsWith(EMAIL_DOMAIN)) {
      setError(`Use your ${EMAIL_DOMAIN} email address.`);
      return;
    }
    setLoading(true);
    setTimeout(async () => {
      const r = await startSignup(fullEmail, identifier);
      if (!r.success) setError(r.message);
      setLoading(false);
    }, 300);
  };

  const idComplete = identifier.length === 12;

  return (
    <AuthSplitShell
      mode="signup"
      onHome={() => setAuthStep('landing')}
      onSwitch={() => setAuthStep('login')}
    >
      <div className="auth-form-card" key="signup">
        <div className="auth-mode-switch" role="tablist" aria-label="Authentication mode">
          <button
            type="button"
            role="tab"
            aria-selected={false}
            onClick={() => setAuthStep('login')}
          >
            Sign In
          </button>
          <button type="button" role="tab" aria-selected className="is-active">
            <UserPlus size={14} aria-hidden="true" />
            Activate Account
          </button>
        </div>

        <div className="auth-form-card__header">
          <h2>Activate Account</h2>
          <p>Use the email and 12-digit ID assigned by your university.</p>
        </div>

        <form onSubmit={handleSignup} className="auth-form" noValidate>
          {error ? (
            <div className="auth-err" role="alert">
              <AlertCircle size={15} aria-hidden="true" />
              <span>{error}</span>
            </div>
          ) : null}

          <div className="auth-field">
            <label htmlFor={emailId}>University Email</label>
            <div className="auth-input-wrap auth-input-wrap--domain">
              <AtSign size={16} className="auth-input-icon" aria-hidden="true" />
              <input
                id={emailId}
                type="text"
                placeholder="username"
                value={username}
                onChange={(e) => setUsername(e.target.value.replace(/\s/g, ''))}
                autoComplete="email"
                autoFocus
                required
              />
              {!username.includes('@') ? (
                <span className="auth-domain-suffix">{EMAIL_DOMAIN}</span>
              ) : null}
            </div>
            {!username.includes('@') && <small className="auth-field__hint auth-field__domain-hint">{EMAIL_DOMAIN} is added to usernames automatically.</small>}
          </div>

          <div className="auth-field">
            <div className="auth-field__label-row">
              <label htmlFor={idFieldId}>University ID (12 Digits)</label>
              <span
                className={`auth-field__hint ${idComplete ? 'auth-field__hint--ready' : ''}`}
                aria-live="polite"
              >
                {idComplete ? (
                  <>
                    <CheckCircle2 size={12} aria-hidden="true" /> 12/12 Ready
                  </>
                ) : (
                  `${identifier.length}/12`
                )}
              </span>
            </div>
            <div className="auth-input-wrap">
              <Hash size={16} className="auth-input-icon" aria-hidden="true" />
              <input
                id={idFieldId}
                type="text"
                inputMode="numeric"
                placeholder="12-digit enrollment or employee ID"
                value={identifier}
                onChange={(e) => handleIdChange(e.target.value)}
                maxLength={12}
                required
              />
            </div>
          </div>

          <button type="submit" className="auth-submit" disabled={loading}>
            {loading ? (
              <span className="auth-spinner" aria-hidden="true" />
            ) : (
              <>
                <Send size={15} />
                <span>Verify &amp; Send OTP</span>
              </>
            )}
          </button>
        </form>

        <div className="auth-form-card__footer">
          <p>
            Already activated?{' '}
            <button type="button" onClick={() => setAuthStep('login')}>
              Sign In
            </button>
          </p>
        </div>
      </div>
    </AuthSplitShell>
  );
};

export default SignupPage;
