import React, { useId, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { AlertCircle, ArrowRight, Check, Eye, EyeOff, Lock, X } from 'lucide-react';
import AuthSplitShell from '../components/AuthSplitShell';

const RULES = [
  { test: (password: string) => password.length >= 6, label: '6+ characters' },
  { test: (password: string) => /[A-Z]/.test(password), label: '1 uppercase' },
  { test: (password: string) => /[0-9]/.test(password), label: '1 number' },
];

const SetPasswordPage: React.FC = () => {
  const { completeSignup, setAuthStep } = useAuth();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const passId = useId();
  const confirmId = useId();

  const passedCount = RULES.filter((rule) => rule.test(password)).length;
  const allRulesPass = passedCount === RULES.length;
  const passwordsMatch = password.length > 0 && password === confirmPassword;
  const showMatchState = confirmPassword.length > 0;

  const strengthTone =
    passedCount === 0
      ? ''
      : passedCount === 1
        ? 'weak'
        : passedCount === 2
          ? 'fair'
          : 'strong';

  const strengthLabel =
    passedCount === 0
      ? 'Enter password'
      : passedCount === 1
        ? 'Weak'
        : passedCount === 2
          ? 'Fair'
          : 'Strong';

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    setError('');

    if (!allRulesPass) {
      setError('Password must include at least 6 characters, one uppercase letter, and one number.');
      return;
    }

    if (!passwordsMatch) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    setTimeout(async () => {
      const result = await completeSignup(password);
      if (!result.success) setError(result.message);
      setLoading(false);
    }, 300);
  };

  return (
    <AuthSplitShell
      mode="password"
      onHome={() => setAuthStep('landing')}
      onSwitch={() => setAuthStep('otp')}
      switchDirection="back"
      switchLabel="Back to OTP"
    >
      <div className="auth-form-card" key="password">
        <div className="auth-form-card__header">
          <h2>Set Password</h2>
          <p>Create a password to complete activation.</p>
        </div>

        <form onSubmit={handleSubmit} className="auth-form" noValidate>
          {error ? (
            <div className="auth-err" role="alert">
              <AlertCircle size={15} aria-hidden="true" />
              <span>{error}</span>
            </div>
          ) : null}

          <div className="auth-field">
            <div className="auth-field__label-row">
              <label htmlFor={passId}>Password</label>
              <span className={`auth-field__hint ${allRulesPass ? 'auth-field__hint--ready' : ''}`}>
                {strengthLabel}
              </span>
            </div>
            <div className="auth-input-wrap">
              <Lock size={16} className="auth-input-icon" aria-hidden="true" />
              <input
                id={passId}
                type={showPassword ? 'text' : 'password'}
                placeholder="Create a strong password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete="new-password"
                autoFocus
                required
              />
              <button
                type="button"
                className="auth-eye"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </div>

          <div className="auth-strength">
            <div className="auth-strength__bars" aria-hidden="true">
              {[0, 1, 2].map((barIndex) => (
                <div
                  key={barIndex}
                  className={`auth-strength__seg ${
                    barIndex < passedCount && strengthTone ? `auth-strength__seg--${strengthTone}` : ''
                  }`}
                />
              ))}
            </div>

            <div className="auth-form-card__meta auth-form-card__meta--rules">
              {RULES.map((rule) => {
                const passed = rule.test(password);
                return (
                  <span key={rule.label} className={passed ? 'auth-rule--pass' : 'auth-rule--muted'}>
                    {passed ? <Check size={12} /> : <X size={12} />}
                    {rule.label}
                  </span>
                );
              })}
            </div>
          </div>

          <div className="auth-field">
            <label htmlFor={confirmId}>Confirm Password</label>
            <div className="auth-input-wrap">
              <Lock size={16} className="auth-input-icon" aria-hidden="true" />
              <input
                id={confirmId}
                type={showPassword ? 'text' : 'password'}
                placeholder="Re-enter your password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                autoComplete="new-password"
                required
              />
              {showMatchState ? (
                <span
                  className={`auth-match-icon ${passwordsMatch ? 'auth-match--yes' : 'auth-match--no'}`}
                  aria-label={passwordsMatch ? 'Passwords match' : 'Passwords do not match'}
                >
                  {passwordsMatch ? <Check size={15} /> : <X size={15} />}
                </span>
              ) : null}
            </div>
          </div>

          <button type="submit" className="auth-submit" disabled={loading || !allRulesPass || !passwordsMatch}>
            {loading ? (
              <span className="auth-spinner" aria-hidden="true" />
            ) : (
              <>
                <span>Create Account &amp; Sign In</span>
                <ArrowRight size={16} />
              </>
            )}
          </button>
        </form>
      </div>
    </AuthSplitShell>
  );
};

export default SetPasswordPage;
