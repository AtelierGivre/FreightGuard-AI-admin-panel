import Link from 'next/link';
import styles from './landing.module.css';

const processCards = [
  {
    image: '/landing/card-process-1.png',
    title: 'Bring in the invoice',
    desc: 'Add carrier invoce lines, port and container details- or upload a statement for review.',
  },
  {
    image: '/landing/card-process-2.png',
    title: 'Audit againtst the traiff',
    desc: 'Free days, rates and duplicate charges are checked line by line against the signed contract.',
  },
  {
    image: '/landing/card-process-3.png',
    title: 'Recover with a paper trail',
    desc: 'Low-confidence flags go to an operator first. Confirmed findings become a defensible dispute.',
  },
];

const featureCards = [
  {
    image: '/landing/card-feature-1.png',
    title: 'Line-by-line verdicts',
    desc: 'Every charge is marked OK, overcharged or invalid_ith the rule and reasoning attached.',
  },
  {
    image: '/landing/card-feature-2.png',
    title: 'One source of truth',
    desc: 'Tariff contracts hold rates, free days and calendar rules so noinvoice is judged by guesswork.',
  },
  {
    image: '/landing/card-feature-3.png',
    title: 'Human review gate',
    desc: 'Nothing goes out to a carrier until an operator confirms the finding and its confidence.',
  },
];

export default function Landing() {
  return (
    <div className={styles.page}>
      <nav className={styles.nav} aria-label="Primary">
        <Link href="/" className={styles.brand}>
          <img src="/landing/brand-mark.png" alt="" className={styles.brandMark} />
          <span>
            <span className={styles.brandName}>FreightGuard AI</span>
            <span className={styles.brandSub}>RECOVERY DESK</span>
          </span>
        </Link>

        <div className={styles.navLinks}>
          <a href="#how-it-works" className={styles.navLink}>
            How it works
          </a>
          <a href="#features" className={styles.navLink}>
            Features
          </a>
          <a
            href="https://github.com/AtelierGivre/FreightGuard-AI-admin-panel"
            className={styles.navLink}
            target="_blank"
            rel="noreferrer"
          >
            Source
          </a>
        </div>

        <Link href="/login" className={styles.navCta}>
          Open app
        </Link>
      </nav>

      <main>
        <section className={styles.hero} aria-label="Hero">
          <div className={styles.heroLeft}>
            <div className={styles.pill}>CONTAINR DEMURRAGE &amp; DETENTION RECOVERY</div>

            <h1 className={styles.heroTitle}>
              Find the charges that
              <span className={styles.heroTitleAccent}>don&apos;t add up.</span>
            </h1>

            <p className={styles.heroCopy}>
              <span className={styles.heroCopyLine}>
                FreightGuard audits every invoice line against your tariff contract, flags what is
              </span>{' '}
              <span className={styles.heroCopyLine}>
                wrong, and routes low-confidence findings to a human reviewer. No recovery, no
              </span>{' '}
              <span className={styles.heroCopyLine}>fee.</span>
            </p>

            <div className={styles.heroActions}>
              <Link href="/login" className={styles.heroActionLink} aria-label="Open workspace">
                <img
                  src="/landing/hero-open-workspace.png"
                  alt="Open workspace"
                  className={`${styles.heroActionImg} ${styles.heroActionImgOpen}`}
                />
              </Link>
              <a
                href="#how-it-works"
                className={styles.heroActionLink}
                aria-label="See how it works"
              >
                <img
                  src="/landing/hero-see-how.png"
                  alt="See how it works"
                  className={`${styles.heroActionImg} ${styles.heroActionImgSee}`}
                />
              </a>
            </div>

            <div className={styles.capabilities} aria-label="Capabilities">
              <div className={styles.capability}>RULES ENGINE</div>
              <div className={styles.capability}>OPERATOR REVIEW</div>
              <div className={`${styles.capability} ${styles.capabilitySmall}`}>
                AUDITABLE DISPUTES
              </div>
            </div>
          </div>

          <div className={styles.heroArt}>
            <img src="/landing/hero.png" alt="FreightGuard audit workspace illustration" />
          </div>
        </section>

        <section id="how-it-works" className={`${styles.section} ${styles.howSection}`}>
          <p className={styles.eyebrow}>HOW IT WORKS</p>
          <h2 className={styles.sectionTitle}>
            From invoice to recovery in three
            <br />
            steps.
          </h2>
          <p className={styles.sectionDesc}>
            Built for the boring, high-stakes work of proving a carrier got the number wrong.
          </p>

          <div className={styles.cardRow}>
            {processCards.map((card) => (
              <article className={styles.card} key={card.title}>
                <img src={card.image} alt="" className={styles.cardImg} />
                <div className={styles.srOnly}>
                  <h3>{card.title}</h3>
                  <p>{card.desc}</p>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section id="features" className={`${styles.section} ${styles.featureSection}`}>
          <p className={styles.eyebrow}>Built for the dispute</p>
          <h2 className={`${styles.sectionTitle} ${styles.sectionTitleLarge}`}>
            Every flag has a reason.
          </h2>
          <p className={`${styles.sectionDesc} ${styles.sectionDescLarge}`}>
            No black-box scores. Each finding carries the rule, the billed amount and the fix.
          </p>

          <div className={`${styles.cardRow} ${styles.cardRowFeatures}`}>
            {featureCards.map((card) => (
              <article className={styles.card} key={card.title}>
                <img src={card.image} alt="" className={styles.cardImg} />
                <div className={styles.srOnly}>
                  <h3>{card.title}</h3>
                  <p>{card.desc}</p>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className={styles.ctaSection} aria-label="Open workspace">
          <div className={styles.ctaPanel}>
            <div>
              <p className={styles.ctaEyebrow}>Ready when you are</p>
              <h2 className={styles.ctaTitle}>Open the workspace.</h2>
              <p className={styles.ctaDesc}>
                Sign in with your team account to audit invoices, review flags and manage disputes.
              </p>
            </div>
            <Link href="/login" className={styles.ctaAction} aria-label="Open workspace">
              <img
                src="/landing/cta-open-workspace.png"
                alt="Open workspace"
                className={styles.ctaActionImg}
              />
            </Link>
          </div>
        </section>
      </main>

      <footer className={styles.footer}>
        <p className={styles.footerLeft}>© 2026 FreightGuard AI · Demurrage recovery workspace</p>
        <p className={styles.footerRight}>Rules-based audit · Operator-reviewed disputes</p>
      </footer>
    </div>
  );
}
