import Link from 'next/link';
import {
  ArrowRight,
  BadgeCheck,
  Calculator,
  CalendarClock,
  Check,
  CheckCircle2,
  Clock,
  FileSearch,
  Scale,
} from 'lucide-react';
import AppLink from '@/components/AppLink';
import styles from './landing.module.css';

const processCards = [
  {
    title: 'Bring in the invoice',
    desc: 'Add carrier invoice lines, port and container details, then keep the bill and the audit together in one workspace.',
  },
  {
    title: 'Audit against the tariff',
    desc: 'Free days, rates, calendar rules, and duplicate charges are checked line by line against the signed contract.',
  },
  {
    title: 'Recover with a paper trail',
    desc: 'Low confidence flags go to an operator first. Confirmed findings become a defensible dispute with the evidence attached.',
  },
];

const coverage = [
  {
    icon: CalendarClock,
    title: 'Demurrage charges',
    text: 'Check container dwell at the terminal against free time and daily rates before the charge is accepted.',
  },
  {
    icon: Clock,
    title: 'Detention charges',
    text: 'Review out of gate time and return timing so extra days are only paid when the contract allows it.',
  },
  {
    icon: Calculator,
    title: 'Rate mismatches',
    text: 'Compare billed rates with the tariff contract line by line and surface the exact difference.',
  },
  {
    icon: BadgeCheck,
    title: 'Free time errors',
    text: 'Catch charges that start before free days were actually used up, including calendar rule mistakes.',
  },
  {
    icon: FileSearch,
    title: 'Duplicate charges',
    text: 'Spot repeated containers, dates, or invoice lines that quietly inflate the total.',
  },
  {
    icon: Scale,
    title: 'Rule exceptions',
    text: 'Route unclear cases to an operator instead of guessing, so the team stays in control.',
  },
];

const deliverables = [
  'A clear verdict for every invoice line',
  'The rule and reasoning behind each flag',
  'Billed versus expected amount for overcharges',
  'A review queue for low confidence findings',
  'Dispute records tied to the original invoice',
  'Recovery tracking for confirmed outcomes',
];

const featureCards = [
  {
    title: 'Line by line verdicts',
    desc: 'Every charge is marked OK, overcharged, or invalid with the rule and reasoning attached.',
  },
  {
    title: 'One source of truth',
    desc: 'Tariff contracts hold rates, free days, and calendar rules so no invoice is judged by guesswork.',
  },
  {
    title: 'Human review gate',
    desc: 'Nothing goes out to a carrier until an operator confirms the finding and its confidence.',
  },
  {
    title: 'Dispute ready records',
    desc: 'Findings carry the reason, amounts, and context needed for a clean, defensible dispute.',
  },
  {
    title: 'Recovery visibility',
    desc: 'See billed, flagged, disputed, and recovered value in one place so finance can trust the outcome.',
  },
  {
    title: 'Built for teams',
    desc: 'Operators, reviewers, and admins each get the access they need with a clear audit trail.',
  },
];

const audiences = [
  {
    title: 'For operations teams',
    text: 'Audit incoming carrier invoices quickly, catch bad charges early, and keep reviews moving without losing context.',
    points: ['Invoice and contract workspace', 'Clear flag reasons', 'Review before dispute'],
  },
  {
    title: 'For finance leaders',
    text: 'Understand how much was billed, how much was wrong, and what was actually recovered, with evidence behind every number.',
    points: ['Recovery visibility', 'Audit trail for every decision', 'No recovery, no fee'],
  },
];

const faqs = [
  {
    q: 'What does FreightGuard audit?',
    a: 'FreightGuard audits container demurrage and detention invoice lines against your tariff contract. It checks values like free days, rates, dates, and duplicate charges.',
  },
  {
    q: 'Does it send disputes automatically?',
    a: 'No. Findings can be reviewed by an operator first. Low confidence cases are meant to be confirmed by a person before they move forward.',
  },
  {
    q: 'What makes a finding useful?',
    a: 'Each finding includes the line verdict, the reason, and the amounts involved, so your team can see why a charge was flagged and what the expected amount should be.',
  },
  {
    q: 'Can my team track recoveries?',
    a: 'Yes. The workspace tracks invoices, disputes, and recoveries so you can see what was billed, flagged, disputed, and recovered.',
  },
  {
    q: 'Who is FreightGuard for?',
    a: 'It is built for logistics and finance teams that handle carrier invoices and need a clear, defensible way to challenge overcharges.',
  },
];

function HeroScene() {
  return (
    <div className={styles.scene} aria-hidden="true">
      <div className={styles.sceneGlow} />
      <div className={styles.sceneGlowMint} />
      <div className={styles.sceneArt}>
        <img src="/landing/hero-specimen.jpg" alt="" className={styles.sceneArtImg} />
      </div>
    </div>
  );
}

export default function Landing() {
  return (
    <div className={styles.page}>
      <HeroScene />

      <nav className={styles.nav} aria-label="Primary">
        <Link href="/" className={styles.brand}>
          <img src="/landing/brand-mark.svg" alt="" className={styles.brandMark} />
          <span>
            <span className={styles.brandName}>FreightGuard AI</span>
            <span className={styles.brandSub}>RECOVERY DESK</span>
          </span>
        </Link>

        <div className={styles.navLinks}>
          <a href="#coverage" className={styles.navLink}>
            Coverage
          </a>
          <a href="#how-it-works" className={styles.navLink}>
            How it works
          </a>
          <a href="#features" className={styles.navLink}>
            Features
          </a>
          <Link href="/pricing" className={styles.navLink}>
            Pricing
          </Link>
          <a href="#faq" className={styles.navLink}>
            FAQ
          </a>
        </div>

        <AppLink href="/login" className={styles.navCta}>
          Open app
        </AppLink>
      </nav>

      <main className={styles.main}>
        <section className={styles.hero} aria-label="Hero">
          <div className={styles.heroLeft}>
            <div className={styles.pill}>CONTAINER DEMURRAGE &amp; DETENTION RECOVERY</div>

            <h1 className={styles.heroTitle}>
              Find the charges that
              <span className={styles.heroTitleAccent}>don&apos;t add up.</span>
            </h1>

            <p className={styles.heroCopy}>
              FreightGuard audits every invoice line against your tariff contract, flags what is
              wrong, and routes low confidence findings to a human reviewer. No recovery, no fee.
            </p>

            <div className={styles.heroActions}>
              <AppLink href="/login" className={styles.primaryBtn}>
                Open workspace
              </AppLink>
              <a href="#how-it-works" className={styles.secondaryBtn}>
                See how it works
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
            {processCards.map((card, index) => (
              <article className={styles.card} key={card.title}>
                <div className={styles.cardBody}>
                  <span className={styles.cardNum}>0{index + 1}</span>
                  <h3 className={styles.cardTitle}>{card.title}</h3>
                  <p className={styles.cardText}>{card.desc}</p>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section id="coverage" className={`${styles.section} ${styles.coverageSection}`}>
          <p className={styles.eyebrow}>WHAT WE AUDIT</p>
          <div className={styles.sectionHeadRow}>
            <div>
              <h2 className={styles.sectionTitle}>Coverage for the charges that drain margins.</h2>
              <p className={styles.sectionDesc}>
                Demurrage and detention invoices are full of small rules. FreightGuard checks the
                ones that matter before you pay.
              </p>
            </div>
            <AppLink href="/login" className={styles.textLink}>
              Open workspace <ArrowRight size={15} aria-hidden="true" />
            </AppLink>
          </div>

          <div className={styles.coverageGrid}>
            {coverage.map((item) => {
              const Icon = item.icon;
              return (
                <article className={styles.coverageCard} key={item.title}>
                  <div className={styles.coverageIcon}>
                    <Icon size={20} />
                  </div>
                  <h3 className={styles.cardTitle}>{item.title}</h3>
                  <p className={styles.cardText}>{item.text}</p>
                </article>
              );
            })}
          </div>
        </section>

        <section
          className={`${styles.section} ${styles.sampleSection}`}
          aria-label="Sample finding"
        >
          <div className={styles.sampleGrid}>
            <div>
              <p className={styles.eyebrow}>SAMPLE FINDING</p>
              <h2 className={styles.sectionTitle}>Every flag shows its work.</h2>
              <p className={styles.sectionDesc}>
                No black box scores. When a charge is flagged, your team sees the rule, the billed
                amount, the expected amount, and the reason in plain language.
              </p>
              <ul className={styles.checkList}>
                {deliverables.map((item) => (
                  <li key={item}>
                    <CheckCircle2 size={16} className={styles.checkIcon} aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className={styles.sampleCard}>
              <div className={styles.sampleCardHead}>
                <span className={styles.sampleBadge}>Example audit</span>
                <span className={styles.sampleStatus}>Flagged for review</span>
              </div>
              <div className={styles.sampleRow}>
                <span className={styles.sampleLabel}>Charge</span>
                <span className={styles.sampleValue}>Demurrage, 6 days</span>
              </div>
              <div className={styles.sampleRow}>
                <span className={styles.sampleLabel}>Billed amount</span>
                <span className={styles.sampleValue}>$900</span>
              </div>
              <div className={styles.sampleRow}>
                <span className={styles.sampleLabel}>Expected amount</span>
                <span className={styles.sampleValue}>$450</span>
              </div>
              <div className={styles.sampleRow}>
                <span className={styles.sampleLabel}>Rule</span>
                <span className={styles.sampleValue}>5 free days, $150 per day after</span>
              </div>
              <div className={styles.sampleReason}>
                <span className={styles.sampleLabel}>Reason</span>
                <p className={styles.sampleReasonText}>
                  The invoice billed 6 chargeable days. Based on the contract free time, only 3 days
                  should be charged.
                </p>
              </div>
              <div className={styles.sampleFoot}>
                <span className={styles.sampleFootLabel}>Suggested action</span>
                <span className={styles.sampleFootValue}>Send to operator review</span>
              </div>
            </div>
          </div>
        </section>

        <section id="features" className={`${styles.section} ${styles.featureSection}`}>
          <p className={styles.eyebrow}>BUILT FOR THE DISPUTE</p>
          <h2 className={styles.sectionTitle}>Every flag has a reason.</h2>
          <p className={styles.sectionDesc}>
            No black box scores. Each finding carries the rule, the billed amount, and the fix, so
            your team can act with confidence.
          </p>

          <div className={`${styles.cardRow} ${styles.featureGrid}`}>
            {featureCards.map((card) => (
              <article className={styles.card} key={card.title}>
                <div className={styles.cardBody}>
                  <span className={`${styles.cardNum} ${styles.cardNumIcon}`}>
                    <Check size={16} aria-hidden="true" />
                  </span>
                  <h3 className={styles.cardTitle}>{card.title}</h3>
                  <p className={styles.cardText}>{card.desc}</p>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section
          className={`${styles.section} ${styles.audienceSection}`}
          aria-label="Who it is for"
        >
          <div className={styles.audienceGrid}>
            <div className={styles.audienceIntro}>
              <p className={styles.eyebrow}>BUILT FOR RECOVERY TEAMS</p>
              <h2 className={styles.sectionTitle}>One workspace for operations and finance.</h2>
              <p className={styles.sectionDesc}>
                FreightGuard gives operators the detail they need to review a charge, and gives
                leaders the visibility they need to trust the outcome.
              </p>
              <AppLink href="/login" className={styles.primaryBtn}>
                Open workspace
              </AppLink>
            </div>
            <div className={styles.audienceCards}>
              {audiences.map((item) => (
                <article className={styles.audienceCard} key={item.title}>
                  <h3 className={styles.audienceTitle}>{item.title}</h3>
                  <p className={styles.cardText}>{item.text}</p>
                  <ul className={styles.miniList}>
                    {item.points.map((point) => (
                      <li key={point}>
                        <span className={styles.miniDot} aria-hidden="true" />
                        {point}
                      </li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="faq" className={`${styles.section} ${styles.faqSection}`}>
          <p className={styles.eyebrow}>COMMON QUESTIONS</p>
          <h2 className={styles.sectionTitle}>Answers before you start.</h2>
          <div className={styles.faqGrid}>
            {faqs.map((item) => (
              <details className={styles.faqItem} key={item.q}>
                <summary className={styles.faqQuestion}>{item.q}</summary>
                <p className={styles.faqAnswer}>{item.a}</p>
              </details>
            ))}
          </div>
        </section>

        <section className={styles.ctaSection} aria-label="Open workspace">
          <div className={styles.ctaPanel}>
            <div>
              <p className={styles.ctaEyebrow}>READY WHEN YOU ARE</p>
              <h2 className={styles.ctaTitle}>Open the recovery workspace.</h2>
              <p className={styles.ctaDesc}>
                Sign in with your team account to audit invoices, review flags, manage disputes, and
                track recoveries.
              </p>
            </div>
            <AppLink href="/login" className={styles.ctaButton}>
              Open workspace
            </AppLink>
          </div>
        </section>
      </main>

      <footer className={styles.footer}>
        <div className={styles.footerBrand}>
          <div className={styles.footerName}>FreightGuard AI</div>
          <p className={styles.footerTagline}>
            A demurrage and detention recovery workspace for teams that want clear audits and
            defensible disputes.
          </p>
        </div>
        <div className={styles.footerCols}>
          <div className={styles.footerCol}>
            <h3 className={styles.footerHead}>Product</h3>
            <a href="#coverage" className={styles.footerLink}>
              Coverage
            </a>
            <a href="#how-it-works" className={styles.footerLink}>
              How it works
            </a>
            <a href="#features" className={styles.footerLink}>
              Features
            </a>
            <Link href="/pricing" className={styles.footerLink}>
              Pricing
            </Link>
            <a href="#faq" className={styles.footerLink}>
              FAQ
            </a>
          </div>
          <div className={styles.footerCol}>
            <h3 className={styles.footerHead}>Workspace</h3>
            <AppLink href="/login" className={styles.footerLink}>
              Sign in
            </AppLink>
            <Link href="/register" className={styles.footerLink}>
              Create account
            </Link>
            <a
              href="https://github.com/AtelierGivre/FreightGuard-AI-admin-panel"
              className={styles.footerLink}
              target="_blank"
              rel="noreferrer"
            >
              Source
            </a>
          </div>
        </div>
        <div className={styles.footerBottom}>
          <p>© 2026 FreightGuard AI. Demurrage recovery workspace.</p>
          <p>Rules based audit. Operator reviewed disputes.</p>
        </div>
      </footer>
    </div>
  );
}
