'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import AppLink from '@/components/AppLink';
import AuthShell from '@/components/AuthShell';
import PasswordInput from '@/components/PasswordInput';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';

export default function Register() {
  const router = useRouter();
  const { register, user } = useAuth();
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirm: '',
    companyName: '',
  });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (user) router.replace('/dashboard');
  }, [user, router]);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.password !== form.confirm) {
      setError('The two passwords do not match. Check them before creating your account.');
      return;
    }
    setBusy(true);
    try {
      await register(form);
      router.push('/dashboard');
    } catch (err) {
      setError(err.message || 'Registration failed');
    } finally {
      setBusy(false);
    }
  };

  if (api.isPreview) {
    return (
      <AuthShell>
        <span className="mono-label">Temporary preview</span>
        <h2>Preview mode is on.</h2>
        <p className="sub">
          Account creation is disabled while sample data is active. Use the preview login to explore
          the workspace.
        </p>
        <Link href="/login" className="btn btn-primary">
          Go to preview login
        </Link>
      </AuthShell>
    );
  }

  return (
    <AuthShell>
      <h2>Create your account</h2>
      <p className="sub">Start auditing invoices in under five minutes.</p>
      {error && (
        <div className="alert error mb-16">
          <div>
            {error}
            {error.toLowerCase().includes('already registered') && (
              <>
                {' '}
                No need to register again.{' '}
                <Link href={`/forgot-password?email=${encodeURIComponent(form.email)}`}>
                  Recover your password
                </Link>
                .
              </>
            )}
          </div>
        </div>
      )}
      <form onSubmit={submit}>
        <div className="field">
          <label htmlFor="register-name">Full name</label>
          <input
            id="register-name"
            className="form-control"
            autoComplete="name"
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="Priya Nair"
          />
        </div>
        <div className="field">
          <label htmlFor="register-company">Company name</label>
          <input
            id="register-company"
            className="form-control"
            autoComplete="organization"
            value={form.companyName}
            onChange={(e) => setForm({ ...form, companyName: e.target.value })}
            placeholder="Harborline Imports"
          />
        </div>
        <div className="field">
          <label htmlFor="register-email">Email address</label>
          <input
            id="register-email"
            className="form-control"
            type="email"
            autoComplete="email"
            required
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            placeholder="you@company.com"
          />
        </div>
        <div className="field">
          <label htmlFor="register-password">Password</label>
          <PasswordInput
            id="register-password"
            autoComplete="new-password"
            required
            minLength={8}
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            placeholder="At least 8 characters"
          />
        </div>
        <div className="field">
          <label htmlFor="register-confirm">Confirm password</label>
          <PasswordInput
            id="register-confirm"
            autoComplete="new-password"
            required
            minLength={8}
            value={form.confirm}
            onChange={(e) => setForm({ ...form, confirm: e.target.value })}
            placeholder="Repeat your password"
          />
        </div>
        <button className="btn btn-primary" disabled={busy}>
          {busy ? 'Creating account...' : 'Create account'}
        </button>
      </form>
      <div className="auth-recovery">
        Already registered?{' '}
        <Link
          href={`/forgot-password${form.email ? `?email=${encodeURIComponent(form.email)}` : ''}`}
        >
          Forgot your password?
        </Link>
      </div>
      <div className="auth-switch">
        Already have an account? <AppLink href="/login">Sign in</AppLink>
      </div>
    </AuthShell>
  );
}
