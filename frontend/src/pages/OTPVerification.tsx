import React, { useEffect, useId, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { AlertCircle, ArrowRight, RefreshCw } from 'lucide-react';
import AuthSplitShell from '../components/AuthSplitShell';

const OTP_LENGTH = 6;

const OTPVerification: React.FC = () => {
  const { verifyOTPOnly, resendOTP, otpEmail, setAuthStep } = useAuth();
  const [digits, setDigits] = useState<string[]>(Array.from({ length: OTP_LENGTH }, () => ''));
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [resendTimer, setResendTimer] = useState(60);
  const [canResend, setCanResend] = useState(false);

  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const groupId = useId();
  const otp = digits.join('');

  useEffect(() => {
    if (resendTimer > 0) {
      const timer = setTimeout(() => setResendTimer((prev) => prev - 1), 1000);
      return () => clearTimeout(timer);
    }
    setCanResend(true);
    return undefined;
  }, [resendTimer]);

  const setOtpFromString = (raw: string, focusIndex?: number) => {
    const clean = raw.replace(/\D/g, '').slice(0, OTP_LENGTH);
    const next = Array.from({ length: OTP_LENGTH }, (_, idx) => clean[idx] ?? '');
    setDigits(next);
    if (focusIndex !== undefined) {
      const targetIdx = Math.min(Math.max(focusIndex, 0), OTP_LENGTH - 1);
      inputRefs.current[targetIdx]?.focus();
    }
  };

  const handleDigitChange = (index: number, raw: string) => {
    const clean = raw.replace(/\D/g, '');
    if (clean.length > 1) {
      setOtpFromString(clean, Math.min(index + clean.length, OTP_LENGTH - 1));
      return;
    }

    const next = [...digits];
    next[index] = clean;
    setDigits(next);

    if (clean && index < OTP_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace') {
      if (!digits[index] && index > 0) {
        const next = [...digits];
        next[index - 1] = '';
        setDigits(next);
        inputRefs.current[index - 1]?.focus();
        e.preventDefault();
      }
      return;
    }

    if (e.key === 'ArrowLeft' && index > 0) {
      e.preventDefault();
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowRight' && index < OTP_LENGTH - 1) {
      e.preventDefault();
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '');
    if (!pasted) return;
    e.preventDefault();
    setOtpFromString(pasted, Math.min(pasted.length, OTP_LENGTH - 1));
  };

  const handleResend = async () => {
    try { await resendOTP(); } catch (error) {
      setError(error instanceof Error ? error.message : 'Unable to resend code. Try again.');
      return;
    }
    setDigits(Array.from({ length: OTP_LENGTH }, () => ''));
    setResendTimer(60);
    setCanResend(false);
    setError('');
    inputRefs.current[0]?.focus();
  };

  const handleVerify = (event: React.FormEvent) => {
    event.preventDefault();
    setError('');

    if (otp.length !== OTP_LENGTH) {
      setError('Enter all 6 digits of your verification code.');
      return;
    }

    setLoading(true);
    setTimeout(async () => {
      const result = await verifyOTPOnly(otp);
      if (!result.success) setError(result.message);
      setLoading(false);
    }, 300);
  };

  const masked = otpEmail
    ? otpEmail.replace(
        /(.{2})(.*)(@)/,
        (_match, prefix, middle, suffix) =>
          `${prefix}${'*'.repeat(Math.min(middle.length, 4))}${suffix}`,
      )
    : 'your university email';

  return (
    <AuthSplitShell
      mode="otp"
      onHome={() => setAuthStep('landing')}
      onSwitch={() => setAuthStep('signup')}
      switchDirection="back"
      switchLabel="Back to Step 1"
    >
      <div className="auth-form-card" key="otp">
        <div className="auth-form-card__header">
          <h2>Verify Email OTP</h2>
          <p>
            Enter the 6-digit code sent to <strong>{masked}</strong>.
          </p>
        </div>

        <form onSubmit={handleVerify} className="auth-form" noValidate>
          {error ? (
            <div className="auth-err" role="alert">
              <AlertCircle size={15} aria-hidden="true" />
              <span>{error}</span>
            </div>
          ) : null}

          <div className="auth-field">
            <div className="auth-field__label-row">
              <label htmlFor={`${groupId}-0`}>6-Digit Verification Code</label>
              <span className={`auth-field__hint ${otp.length === OTP_LENGTH ? 'auth-field__hint--ready' : ''}`}>
                {otp.length}/{OTP_LENGTH} entered
              </span>
            </div>

            <div className="auth-otp-grid" role="group" aria-label="6-digit verification code">
              {digits.map((digit, index) => (
                <input
                  key={index}
                  id={`${groupId}-${index}`}
                  ref={(el) => {
                    inputRefs.current[index] = el;
                  }}
                  type="text"
                  inputMode="numeric"
                  autoComplete={index === 0 ? 'one-time-code' : 'off'}
                  maxLength={6}
                  aria-label={`Digit ${index + 1}`}
                  className={`auth-otp-cell ${digit ? 'is-filled' : ''}`}
                  value={digit}
                  autoFocus={index === 0}
                  onChange={(e) => handleDigitChange(index, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(index, e)}
                  onPaste={handlePaste}
                />
              ))}
            </div>
          </div>

          <div className="auth-form-card__meta">
            {canResend ? (
              <button type="button" onClick={handleResend}>
                <RefreshCw size={13} /> Resend OTP
              </button>
            ) : (
              <span>Resend available in {resendTimer}s</span>
            )}
            <button type="button" onClick={() => setAuthStep('signup')}>
              Change email
            </button>
          </div>

          <button type="submit" className="auth-submit" disabled={loading || otp.length !== OTP_LENGTH}>
            {loading ? (
              <span className="auth-spinner" aria-hidden="true" />
            ) : (
              <>
                <span>Verify &amp; Continue</span>
                <ArrowRight size={16} />
              </>
            )}
          </button>
        </form>

        <div className="auth-form-card__footer">
          <p>
            Wrong account?{' '}
            <button type="button" onClick={() => setAuthStep('signup')}>
              Start again
            </button>
          </p>
        </div>
      </div>
    </AuthSplitShell>
  );
};

export default OTPVerification;
