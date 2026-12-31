'use client';

import Link from 'next/link';
import { RotateCcw } from 'lucide-react';
import styles from './fallback.module.css';

export default function GlobalError({ reset }) {
  return (
    <main className={styles.page}>
      <div className={styles.card}>
        <div className={styles.brand}>
          <img src="/landing/brand-mark.svg" alt="" className={styles.brandMark} />
          <span className={styles.brandName}>FreightGuard AI</span>
        </div>
        <span className={styles.code}>SOMETHING WENT WRONG</span>
        <h1 className={styles.title}>That screen hit a snag.</h1>
        <p className={styles.copy}>
          Your data is safe. Try loading the screen again, or return to your workspace and pick up
          where you left off.
        </p>
        <div className={styles.actions}>
          <button type="button" className={styles.primary} onClick={reset}>
            <RotateCcw size={14} aria-hidden="true" /> Try again
          </button>
          <Link href="/dashboard" className={styles.secondary}>
            Open workspace
          </Link>
        </div>
        <p className={styles.help}>
          Still stuck? <a href="mailto:hello@freightguard.cv">Email our team</a>.
        </p>
      </div>
    </main>
  );
}
