import React from 'react';
import {
  ArrowLeft,
  Check,
  KeyRound,
  LockKeyhole,
  UserCheck,
} from 'lucide-react';
import CampusMark from './CampusMark';

export type AuthShellMode = 'login' | 'signup' | 'otp' | 'password';

interface AuthSplitShellProps {
  mode: AuthShellMode;
  children: React.ReactNode;
  onHome: () => void;
  onSwitch?: () => void;
  switchDirection?: 'back' | 'next';
  switchLabel?: string;
}

const ONBOARDING_STEPS: Array<{
  key: 'signup' | 'otp' | 'password';
  title: string;
  Icon: React.FC<{ size?: number }>;
}> = [
  { key: 'signup', title: 'Directory ID', Icon: UserCheck },
  { key: 'otp', title: 'Email OTP', Icon: KeyRound },
  { key: 'password', title: 'Set Password', Icon: LockKeyhole },
];

const AuthSplitShell: React.FC<AuthSplitShellProps> = ({
  mode,
  children,
  onHome,
  onSwitch,
  switchDirection = 'back',
  switchLabel,
}) => {
  const isOnboarding = mode !== 'login';
  const activeStepIndex = mode === 'signup' ? 0 : mode === 'otp' ? 1 : mode === 'password' ? 2 : -1;

  return (
    <div className={`auth-page auth-page--split auth-page--${mode}`}>
      <div className="auth-shell">
        <aside className="auth-shell__visual" aria-label="Smart Campus UMS">
          <div className="auth-shell__visual-glow" aria-hidden="true" />

          <div className="auth-shell__visual-top">
            <button type="button" className="auth-shell__visual-brand" onClick={onHome}>
              <span className="auth-shell__visual-mark" aria-hidden="true">
                <CampusMark size={36} inverse />
              </span>
              <span className="auth-shell__visual-brand-copy">
                <strong>Smart Campus UMS</strong>
                <small>University Management System</small>
              </span>
            </button>
          </div>

          <div className="auth-shell__visual-content">
            {isOnboarding ? (
              <>
                <span className="auth-shell__eyebrow">Account Activation</span>
                <h1>Verify &amp; Activate.</h1>
                <p>
                  Enter your institutional email and 12-digit university ID to unlock your portal.
                </p>

                <div className="auth-stepper" aria-label="Activation steps">
                  {ONBOARDING_STEPS.map((item, idx) => {
                    const done = idx < activeStepIndex;
                    const active = idx === activeStepIndex;
                    const StepIcon = item.Icon;
                    return (
                      <div
                        key={item.key}
                        className={[
                          'auth-stepper__item',
                          active ? 'is-active' : '',
                          done ? 'is-done' : '',
                        ]
                          .filter(Boolean)
                          .join(' ')}
                      >
                        <span className="auth-stepper__indicator" aria-hidden="true">
                          {done ? <Check size={13} /> : <StepIcon size={13} />}
                        </span>
                        <strong>{item.title}</strong>
                      </div>
                    );
                  })}
                </div>
              </>
            ) : (
              <>
                <span className="auth-shell__eyebrow">Institutional Portal</span>
                <h1>Welcome to your campus.</h1>
                <p>
                  Your classes, campus updates, and everyday essentials. Together in one place.
                </p>
              </>
            )}
          </div>

          <div className="auth-shell__visual-foot">
            <span>Session 2026–27</span>
            <span>Role-Based Access</span>
          </div>
        </aside>

        <section className="auth-shell__panel" aria-label={`${mode} form`}>
          <div className="auth-shell__topbar">
            <button className="auth-shell__brand" type="button" onClick={onHome}>
              <span aria-hidden="true">
                <CampusMark size={30} />
              </span>
              <strong>Smart Campus UMS</strong>
            </button>

            <button
              className="auth-shell__back-btn"
              type="button"
              onClick={onSwitch && switchDirection === 'back' ? onSwitch : onHome}
            >
              <ArrowLeft size={14} />
              <span>{onSwitch && switchDirection === 'back' && switchLabel ? switchLabel : 'Overview'}</span>
            </button>
          </div>

          <div className="auth-shell__form-wrap">{children}</div>

          <div className="auth-shell__panel-footer">
            <span>&copy; {new Date().getFullYear()} Smart Campus UMS</span>
            <button type="button" onClick={onHome}>
              Campus Home
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};

export default AuthSplitShell;
