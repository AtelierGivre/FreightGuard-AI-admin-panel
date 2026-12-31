import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import styles from './fallback.module.css';

export default function NotFound() {
  return (
    <main className={styles.page}>
      <div className={styles.card}>
        <div className={styles.brand}>
          <img src="/landing/brand-mark.svg" alt="" className={styles.brandMark} />
          <span className={styles.brandName}>FreightGuard AI</span>
        </div>
        <span className={styles.code}>404 · PAGE NOT FOUND</span>
        <h1 className={styles.title}>We could not find that page.</h1>
        <p className={styles.copy}>
          The link may be out of date or have a small typo. Head back to your workspace or the
          homepage to keep going.
        </p>
        <div className={styles.actions}>
          <Link href="/dashboard" className={styles.primary}>
            Open workspace <ArrowRight size={14} aria-hidden="true" />
          </Link>
          <Link href="/" className={styles.secondary}>
            Go to homepage
          </Link>
        </div>
        <p className={styles.help}>
          Need a hand? <a href="mailto:hello@freightguard.cv">Email our team</a>.
        </p>
      </div>
    </main>
  );
}
