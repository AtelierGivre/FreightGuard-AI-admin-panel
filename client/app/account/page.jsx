'use client';

import { useState } from 'react';
import Link from 'next/link';
import { KeyRound, ShieldCheck } from 'lucide-react';
import Layout from '@/components/Layout';
import PasswordInput from '@/components/PasswordInput';
import Protected from '@/components/Protected';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { api } from '@/lib/api';

const emptyForm = { currentPassword: '', password: '', confirm: '' };

export default function AccountPage() {
  const { user } = useAuth();
  const notify = useToast();
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setSuccess('');
    if (form.password !== form.confirm) {
      setError('The two new passwords do not match');
      return;
    }
    if (form.password === form.currentPassword) {
      setError('Choose a new password you have not used before');
      return;
    }
    setBusy(true);
    try {
      const result = await api.changePassword(form.currentPassword, form.password);
      const message = result.message || 'Password changed. Your current session stays active.';
      setSuccess(message);
      setForm(emptyForm);
      notify(message);
    } catch (err) {
      setError(err.message || 'Could not change password');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Protected>
      <Layout title="Account" subtitle="Your profile and password">
        <div className="grid-2">
          <div className="card">
            <div className="card-header">
              <h3>Change password</h3>
            </div>
            <div className="card-body">
              <p className="text-sm text-muted mb-16">
                Confirm your current password, then choose a new one with at least 8 characters.
              </p>
              {error && (
                <div className="alert error mb-16" role="alert">
                  {error}
                  {error.toLowerCase().includes('current password') && (
                    <>
                      {' '}
                      Not sure what it is?{' '}
                      <Link href="/forgot-password">Reset your password instead</Link>.
                    </>
                  )}
                </div>
              )}
              {success && (
                <div className="alert success mb-16" role="status">
                  {success}
                </div>
              )}
              <form className="form-stack" onSubmit={submit}>
                <div className="form-group">
                  <label htmlFor="account-current">Current password</label>
                  <PasswordInput
                    id="account-current"
                    autoComplete="current-password"
                    required
                    value={form.currentPassword}
                    onChange={(event) => setForm({ ...form, currentPassword: event.target.value })}
                    placeholder="Your current password"
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="account-new">New password</label>
                  <PasswordInput
                    id="account-new"
                    autoComplete="new-password"
                    required
                    minLength={8}
                    value={form.password}
                    onChange={(event) => setForm({ ...form, password: event.target.value })}
                    placeholder="At least 8 characters"
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="account-confirm">Confirm new password</label>
                  <PasswordInput
                    id="account-confirm"
                    autoComplete="new-password"
                    required
                    minLength={8}
                    value={form.confirm}
                    onChange={(event) => setForm({ ...form, confirm: event.target.value })}
                    placeholder="Repeat your new password"
                  />
                </div>
                <div>
                  <button className="btn btn-primary" type="submit" disabled={busy}>
                    <KeyRound size={15} /> {busy ? 'Updating password...' : 'Update password'}
                  </button>
                </div>
              </form>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h3>Your account</h3>
            </div>
            <div className="card-body">
              <dl className="account-details">
                <div>
                  <dt>Name</dt>
                  <dd>{user?.name || '—'}</dd>
                </div>
                <div>
                  <dt>Email</dt>
                  <dd>{user?.email || '—'}</dd>
                </div>
                <div>
                  <dt>Role</dt>
                  <dd className="capitalize">{user?.role || 'user'}</dd>
                </div>
                <div>
                  <dt>Company</dt>
                  <dd>{user?.company?.name || '—'}</dd>
                </div>
              </dl>
              <div className="alert info mt-16">
                <ShieldCheck size={16} aria-hidden="true" />
                <div>
                  Need a fresh start instead?{' '}
                  <Link href="/forgot-password">Use the recovery code flow</Link> to set a new
                  password without your current one.
                </div>
              </div>
              <div className="alert info mt-16">
                <div>
                  Questions about your account? Email{' '}
                  <a href="mailto:hello@freightguard.cv">hello@freightguard.cv</a>.
                </div>
              </div>
            </div>
          </div>
        </div>
      </Layout>
    </Protected>
  );
}
