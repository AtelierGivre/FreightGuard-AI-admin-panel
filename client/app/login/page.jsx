'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
// Brand mark uses the shared landing asset for consistency.
import PasswordInput from '@/components/PasswordInput';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
import styles from './login.module.css';

export default function Login() {
  const router = useRouter();
  const { login, user } = useAuth();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [sessionExpired] = useState(
    () =>
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('expired') === '1',
  );

  useEffect(() => {
    if (user) router.replace('/dashboard');
  }, [user, router]);

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (api.isPreview) {
        await login('admin@freightguard.ai', 'preview');
        router.push('/admin');
        return;
      }
      await login(form.email, form.password);
      router.push('/dashboard');
    } catch (err) {
      setError(err.message || 'Login failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className={styles.page}>
      {sessionExpired && (
        <div className={styles.sessionBanner} role="status">
          Your session ended. Sign in again to keep working.
        </div>
      )}
      <div className={styles.canvas}>
        <div className={styles.brand}>
          <img src="/landing/brand-mark.svg" alt="" className={styles.brandMark} />
          <span className={styles.brandText}>FreightGuard AI</span>
        </div>

        <section className={styles.pitch} aria-label="Product introduction">
          <div className={styles.eyebrow}>Demurrage &amp; detention recovery</div>
          <h1 className={styles.headline}>
            Every overcharge leaves a <br className={styles.headlineBreak} />
            paper trail.
          </h1>
          <p className={styles.description}>
            Audit carrier invoices line by line against your tariff contracts, flag what does not
            add up, and put low-confidence findings in front of a human reviewer.
          </p>
          <ul className={styles.proofList}>
            <li>Rules-based audit with per-line verdicts</li>
            <li>Operator review before any dispute goes out</li>
            <li>Fees charged only on money recovered</li>
          </ul>
        </section>

        <section className={styles.formCard} aria-label="Sign in">
          <h2 className={styles.formTitle}>Welcome back</h2>
          <p className={styles.formSubtitle}>Sign in to your recovery workspace.</p>

          <form onSubmit={submit}>
            <label className={styles.fieldLabel} htmlFor="login-email">
              Email address
            </label>
            <input
              id="login-email"
              className={`${styles.input} ${styles.emailInput}`}
              type="email"
              autoComplete="email"
              autoCapitalize="none"
              spellCheck={false}
              required
              value={form.email}
              onChange={(event) => setForm({ ...form, email: event.target.value })}
              placeholder="you@company.com"
            />

            <label className={styles.fieldLabel} htmlFor="login-password">
              Password
            </label>
            <PasswordInput
              id="login-password"
              className={styles.passwordWrap}
              inputClassName={`${styles.input} ${styles.passwordInput}`}
              autoComplete="current-password"
              required
              value={form.password}
              onChange={(event) => setForm({ ...form, password: event.target.value })}
              placeholder="........"
            />

            <button className={styles.submitButton} type="submit" disabled={busy}>
              {busy ? 'Signing in...' : 'Sign in'}
            </button>
          </form>

          <div className={styles.forgotRow}>
            <Link
              href={`/forgot-password${form.email ? `?email=${encodeURIComponent(form.email)}` : ''}`}
            >
              Forgot password?
            </Link>
          </div>

          <p className={styles.switch}>
            New here? <Link href="/register">Create an account</Link>
          </p>

          {!api.isConfigured && !api.isPreview && (
            <p className={styles.configError} role="alert">
              Backend is not configured. Set NEXT_PUBLIC_API_URL and rebuild the client.
            </p>
          )}
          {error && (
            <p className={styles.formError} role="alert">
              {error}{' '}
              {error.toLowerCase().includes('invalid email or password') && (
                <Link
                  className={styles.errorLink}
                  href={`/forgot-password${form.email ? `?email=${encodeURIComponent(form.email)}` : ''}`}
                >
                  Reset it here
                </Link>
              )}
              {error.toLowerCase().includes('inactive') && (
                <>
                  Ask an administrator to reactivate your account, or{' '}
                  <a className={styles.errorLink} href="mailto:hello@freightguard.cv">
                    contact our team
                  </a>
                  .
                </>
              )}
            </p>
          )}
        </section>

        <p className={styles.footnote}>
          Built for teams that pay too much for container dwell time.
        </p>
      </div>
    </main>
  );
}
