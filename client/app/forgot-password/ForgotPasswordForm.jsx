'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import AuthShell from '@/components/AuthShell';
import PasswordInput from '@/components/PasswordInput';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';

export default function ForgotPasswordForm({ initialEmail = '' }) {
  const router = useRouter();
  const { login } = useAuth();
  const [step, setStep] = useState('request');
  const [email, setEmail] = useState(initialEmail);
  const [code, setCode] = useState('');
  const [issuedCode, setIssuedCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (!cooldown) return undefined;
    const timer = setInterval(() => setCooldown((seconds) => Math.max(0, seconds - 1)), 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  const requestCode = async (event) => {
    event.preventDefault();
    setError('');
    setNotice('');
    setBusy(true);
    try {
      const result = await api.requestPasswordReset(email.trim());
      setIssuedCode(result.code || '');
      setNotice(result.message || 'Your recovery code is ready.');
      setStep('reset');
      setCooldown(45);
    } catch (err) {
      setError(err.message || 'Could not start recovery');
    } finally {
      setBusy(false);
    }
  };

  const completeReset = async (event) => {
    event.preventDefault();
    setError('');
    if (password !== confirm) {
      setError('The two passwords do not match');
      return;
    }
    setBusy(true);
    try {
      await api.resetPassword(email.trim(), code.trim(), password);
      try {
        await login(email.trim(), password);
        router.push('/dashboard');
      } catch {
        setNotice('Password updated. You can sign in now.');
        setStep('done');
      }
    } catch (err) {
      setError(err.message || 'Could not reset password');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell>
      <span className="mono-label">Account recovery</span>

      {step === 'request' && (
        <>
          <h2>Forgot your password?</h2>
          <p className="sub">
            Enter the email you used to sign up. We will generate a one time recovery code so you
            can set a new password.
          </p>
          {error && <div className="alert error mb-16">{error}</div>}
          <form onSubmit={requestCode}>
            <div className="field">
              <label htmlFor="forgot-email">Email address</label>
              <input
                id="forgot-email"
                className="form-control"
                type="email"
                autoComplete="email"
                autoCapitalize="none"
                spellCheck={false}
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@company.com"
              />
            </div>
            <button className="btn btn-primary" disabled={busy || cooldown > 0}>
              {busy
                ? 'Preparing code...'
                : cooldown > 0
                  ? `Wait ${cooldown}s before requesting another code`
                  : 'Get recovery code'}
            </button>
          </form>
          <div className="auth-switch">
            Remembered it? <Link href="/login">Back to sign in</Link>
          </div>
        </>
      )}

      {step === 'reset' && (
        <>
          <h2>Set a new password</h2>
          <p className="sub">{notice || 'Enter the six digit code for your account.'}</p>
          {issuedCode && (
            <div className="auth-code">
              <span className="mono-label">YOUR ONE TIME CODE</span>
              <strong>{issuedCode}</strong>
              <small>
                Until email delivery is connected, your code appears right here. It expires in 15
                minutes and works once.
              </small>
            </div>
          )}
          {error && <div className="alert error mb-16">{error}</div>}
          <form onSubmit={completeReset}>
            <div className="field">
              <label htmlFor="reset-code">Six digit code</label>
              <input
                id="reset-code"
                className="form-control"
                inputMode="numeric"
                pattern="[0-9]{6}"
                maxLength={6}
                autoComplete="one-time-code"
                required
                value={code}
                onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="123456"
              />
            </div>
            <div className="field">
              <label htmlFor="reset-password">New password</label>
              <PasswordInput
                id="reset-password"
                autoComplete="new-password"
                required
                minLength={8}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="At least 8 characters"
              />
            </div>
            <div className="field">
              <label htmlFor="reset-confirm">Confirm new password</label>
              <PasswordInput
                id="reset-confirm"
                autoComplete="new-password"
                required
                minLength={8}
                value={confirm}
                onChange={(event) => setConfirm(event.target.value)}
                placeholder="Repeat your new password"
              />
            </div>
            <button className="btn btn-primary" disabled={busy}>
              {busy ? 'Updating password...' : 'Reset password'}
            </button>
          </form>
          <div className="auth-switch">
            Need a fresh code?{' '}
            <button type="button" className="auth-inline-btn" onClick={() => setStep('request')}>
              Start again
            </button>
          </div>
        </>
      )}

      {step === 'done' && (
        <>
          <h2>All set</h2>
          <p className="sub">{notice}</p>
          <Link href="/login" className="btn btn-primary">
            Go to sign in
          </Link>
        </>
      )}
    </AuthShell>
  );
}
