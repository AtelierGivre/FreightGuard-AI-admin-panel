import Link from 'next/link';
import { ArrowRight, Check, ShieldCheck, Sparkles } from 'lucide-react';
import AppLink from '@/components/AppLink';
import styles from '../landing.module.css';
import p from './pricing.module.css';

const plans = [
  {
    name: 'Starter',
    price: 'Free',
    priceNote: 'on your first $2,500 recovered',
    desc: 'For smaller teams getting started with recovery. Try it with no monthly fee and no recovery fee on your first $2,500 recovered.',
    featured: false,
    items: [
      'Free on your first $2,500 recovered',
      'Then 20% of recovered amount',
      'Up to 50 invoices per month',
      'Demurrage and detention audit',
      'Line by line verdicts and reasons',
      'Email support',
    ],
    cta: 'Start for free',
    href: '/login',
  },
  {
    name: 'Team',
    price: '$149/mo',
    priceNote: '+ 12% of recovered amount',
    desc: 'For growing operations that need shared workflows, faster reviews, and team controls.',
    featured: true,
    items: [
      '14-day free trial',
      'Everything in Starter',
      'Up to 300 invoices per month',
      'Team roles and admin controls',
      'Review queue and approvals',
      'Priority support',
    ],
    cta: 'Choose Team',
    href: '/login',
  },
  {
    name: 'Enterprise',
    price: 'Custom',
    priceNote: 'pricing for high volume teams',
    desc: 'For larger organizations that need higher volume, tailored workflows, and dedicated support.',
    featured: false,
    items: [
      'Everything in Team',
      'Unlimited invoices',
      'Dedicated onboarding',
      'Custom reporting and exports',
      'Security and access review',
      'Dedicated support channel',
    ],
    cta: 'Talk to us',
    href: 'mailto:hello@freightguard.cv',
  },
];

const faqs = [
  {
    q: 'What does no recovery, no fee mean?',
    a: 'You pay a fee only when money is actually recovered. If there is no recovery, there is no recovery fee.',
  },
  {
    q: 'What charges can FreightGuard audit?',
    a: 'FreightGuard audits container demurrage and detention invoice lines against your tariff contract, including free time, rates, dates, and duplicate charges.',
  },
  {
    q: 'Do you send disputes automatically?',
    a: 'No. Findings can be reviewed by an operator first, so your team stays in control before anything goes to a carrier.',
  },
  {
    q: 'Can we use this with our team?',
    a: 'Yes. The workspace supports team access with roles, so operators, reviewers, and admins can work in the same place.',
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

export default function PricingPage() {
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
          <Link href="/#coverage" className={styles.navLink}>
            Coverage
          </Link>
          <Link href="/#how-it-works" className={styles.navLink}>
            How it works
          </Link>
          <Link href="/pricing" className={styles.navLink} aria-current="page">
            Pricing
          </Link>
          <Link href="/#faq" className={styles.navLink}>
            FAQ
          </Link>
        </div>

        <AppLink href="/login" className={styles.navCta}>
          Open app
        </AppLink>
      </nav>

      <main className={styles.main}>
        <section className={p.hero} aria-label="Pricing">
          <div className={styles.pill}>SIMPLE, FAIR PRICING</div>
          <h1 className={p.title}>
            Pay when you recover.
            <span className={p.titleAccent}>Not before.</span>
          </h1>
          <p className={p.copy}>
            FreightGuard is built around outcomes. Start free, try Team with a 14-day free trial,
            then scale when your operations need more control.
          </p>
        </section>

        <section className={p.section} aria-label="Plans">
          <div className={p.grid}>
            {plans.map((plan) => (
              <article
                key={plan.name}
                className={`${p.card} ${plan.featured ? p.cardFeatured : ''}`}
              >
                {plan.featured && (
                  <div className={p.badge}>
                    <Sparkles size={12} /> Most popular
                  </div>
                )}
                <p className={p.planName}>{plan.name}</p>
                <div className={p.priceRow}>
                  <span className={p.price}>{plan.price}</span>
                  <span className={p.priceNote}>{plan.priceNote}</span>
                </div>
                <p className={p.desc}>{plan.desc}</p>
                <ul className={p.list}>
                  {plan.items.map((item) => (
                    <li key={item}>
                      <Check size={15} className={p.check} aria-hidden="true" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
                {plan.href.startsWith('mailto:') ? (
                  <a
                    href={plan.href}
                    className={plan.featured ? styles.primaryBtn : styles.secondaryBtn}
                  >
                    {plan.cta}
                  </a>
                ) : (
                  <AppLink
                    href={plan.href}
                    className={plan.featured ? styles.primaryBtn : styles.secondaryBtn}
                  >
                    {plan.cta}
                  </AppLink>
                )}
              </article>
            ))}
          </div>
        </section>

        <section className={p.section} aria-label="What is included">
          <div className={p.includePanel}>
            <div>
              <p className={styles.eyebrow}>WHAT EVERY PLAN INCLUDES</p>
              <h2 className={p.sectionTitle}>The essentials, from audit to recovery.</h2>
              <p className={p.sectionDesc}>
                Every plan includes the core workflow your team needs to catch wrong charges and act
                with confidence.
              </p>
            </div>
            <div className={p.includeGrid}>
              {[
                'Invoice line audit',
                'Tariff contract checks',
                'Clear flag reasons',
                'Human review gate',
                'Dispute records',
                'Recovery tracking',
              ].map((item) => (
                <div key={item} className={p.includeItem}>
                  <ShieldCheck size={16} className={p.check} aria-hidden="true" />
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className={p.section} aria-label="Pricing questions">
          <p className={styles.eyebrow}>PRICING QUESTIONS</p>
          <h2 className={p.sectionTitle}>A few quick answers.</h2>
          <div className={p.faqGrid}>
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
              <h2 className={styles.ctaTitle}>Start with the recovery workspace.</h2>
              <p className={styles.ctaDesc}>
                Sign in to audit invoices, review flags, and track recoveries in one place.
              </p>
            </div>
            <AppLink href="/login" className={styles.ctaButton}>
              Open workspace <ArrowRight size={14} aria-hidden="true" />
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
            <Link href="/#coverage" className={styles.footerLink}>
              Coverage
            </Link>
            <Link href="/#how-it-works" className={styles.footerLink}>
              How it works
            </Link>
            <Link href="/pricing" className={styles.footerLink}>
              Pricing
            </Link>
            <Link href="/#faq" className={styles.footerLink}>
              FAQ
            </Link>
          </div>
          <div className={styles.footerCol}>
            <h3 className={styles.footerHead}>Workspace</h3>
            <AppLink href="/login" className={styles.footerLink}>
              Sign in
            </AppLink>
            <AppLink href="/register" className={styles.footerLink}>
              Create account
            </AppLink>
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
