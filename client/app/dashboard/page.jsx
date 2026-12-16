'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Activity,
  AlertTriangle,
  CircleDollarSign,
  ClipboardCheck,
  Clock,
  FileSignature,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  Percent,
  Scale,
  Server,
  Settings,
  ShieldCheck,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import Protected from '@/components/Protected';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
import { DEFAULT_FEE_PCT } from '@/lib/constants';
import { initials, money } from '@/lib/format';
import { useApiData } from '@/hooks/useApiData';
import styles from './dashboard.module.css';

const workspaceNav = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/invoices', label: 'Invoices', icon: FileText },
  { href: '/contracts', label: 'Contracts', icon: FileSignature },
  { href: '/disputes', label: 'Disputes', icon: Scale },
  { href: '/recoveries', label: 'Recoveries', icon: CircleDollarSign },
];

const staffNav = [
  { href: '/admin', label: 'Overview', icon: ShieldCheck },
  { href: '/admin/review', label: 'Review Queue', icon: ClipboardCheck },
  { href: '/admin/users', label: 'User Management', icon: Users, adminOnly: true },
  { href: '/admin/invoices', label: 'All Invoices', icon: Server },
  { href: '/admin/disputes', label: 'All Disputes', icon: Scale },
  { href: '/admin/settings', label: 'Settings', icon: Settings, adminOnly: true },
];

const kpiColors = {
  indigo: '#3f9fc2',
  blue: '#4f93b8',
  amber: '#d97706',
  green: '#059669',
  purple: '#5f8fa8',
  orange: '#64748b',
};

const share = (part, total) => (total ? Math.round((part / total) * 100) : 0);

function Kpi({ label, value, foot, icon: Icon, color }) {
  return (
    <article className={styles.kpiCard} style={{ '--kpi-color': kpiColors[color] }}>
      <div className={styles.kpiTop}>
        <div>
          <div className={styles.kpiLabel}>{label}</div>
          <div className={styles.kpiValue}>{value}</div>
        </div>
        <span className={styles.kpiIcon} style={{ color: kpiColors[color] }}>
          <Icon size={20} strokeWidth={2.2} aria-hidden="true" />
        </span>
      </div>
      <div className={styles.kpiFoot}>{foot}</div>
    </article>
  );
}

export default function Dashboard() {
  const router = useRouter();
  const { user, logout, isStaff } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const { data, error, reload } = useApiData(api.getDashboard);

  const k = data?.kpis || {};
  const weeklySource = data?.weekly?.length
    ? data.weekly
    : [
        { week: 'W41', recovered: 0 },
        { week: 'W42', recovered: 0 },
        { week: 'W43', recovered: 0 },
        { week: 'W44', recovered: 0 },
      ];
  const weekly = weeklySource.slice(-4).reverse();
  const invoices = data?.invoices || [];
  const recentInvoices = invoices.slice(0, 2);
  const maxRecovered = Math.max(1, ...weekly.map((week) => week.recovered || 0));
  const auditShares = [
    { label: 'Invoices audited', value: share(k.auditedInvoices || 0, k.totalInvoices || 0) },
    { label: 'Value recovered', value: Math.max(0, Number(k.recoveryRate) || 0) },
    { label: 'Value flagged', value: share(k.flaggedAmount || 0, k.totalBilled || 0) },
  ];

  const closeMenu = () => setMenuOpen(false);
  const handleLogout = () => {
    logout();
    router.push('/login');
  };

  return (
    <Protected>
      <div className={styles.shell}>
        {menuOpen && (
          <button
            className={styles.overlay}
            aria-label="Close navigation menu"
            onClick={closeMenu}
          />
        )}

        <aside className={`${styles.sidebar}${menuOpen ? ` ${styles.sidebarOpen}` : ''}`}>
          <div className={styles.brandHeader}>
            <img src="/landing/brand-mark.svg" alt="" className={styles.brandMarkImg} />
            <span className={styles.brandName}>
              FreightGuard AI
              <span className={styles.brandSub}>Recovery Desk</span>
            </span>
            <button
              className={styles.mobileClose}
              aria-label="Close navigation menu"
              onClick={closeMenu}
            >
              <X size={20} />
            </button>
          </div>

          <nav className={styles.sidebarNav} aria-label="Main navigation">
            <div className={styles.navLabel}>Workspace</div>
            {workspaceNav.map((item) => (
              <NavItem
                key={item.href}
                item={item}
                active={item.href === '/dashboard'}
                onClick={closeMenu}
              />
            ))}

            {isStaff && (
              <>
                <div className={styles.navLabel}>Admin Panel</div>
                {staffNav
                  .filter((item) => !item.adminOnly || user?.role === 'admin')
                  .map((item) => (
                    <NavItem key={item.href} item={item} onClick={closeMenu} />
                  ))}
              </>
            )}
          </nav>

          <div className={styles.sidebarFooter}>
            <div className={styles.userCard}>
              <span className={styles.avatar}>{initials(user?.name)}</span>
              <span className={styles.userDetails}>
                <strong>{user?.name || 'User'}</strong>
                <small>{user?.email}</small>
              </span>
              <button
                className={styles.logout}
                onClick={handleLogout}
                aria-label="Sign out"
                title="Sign out"
              >
                <LogOut size={17} />
              </button>
            </div>
          </div>
        </aside>

        <div className={styles.main}>
          <header className={styles.topbar}>
            <button
              className={styles.mobileMenu}
              aria-label="Open navigation menu"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen(true)}
            >
              <Menu size={20} />
            </button>
            <div className={styles.topbarTitle}>
              <h1>Dashboard</h1>
              <p>Your recovery workspace at a glance</p>
            </div>
            <div className={styles.userChip}>{user?.role || 'user'}</div>
          </header>

          <main className={styles.content}>
            {error && (
              <div className={styles.errorBar} role="alert">
                {error}
                <button onClick={reload}>Retry</button>
              </div>
            )}

            <section className={styles.kpiGrid} aria-label="Workspace metrics">
              <Kpi
                label="AUDITED INVOICES"
                value={k.auditedInvoices ?? 0}
                foot={`${k.totalInvoices ?? 0} total invoices`}
                icon={FileText}
                color="indigo"
              />
              <Kpi
                label="TOTAL BILLED"
                value={money(k.totalBilled)}
                foot="Across all invoices"
                icon={CircleDollarSign}
                color="blue"
              />
              <Kpi
                label="FLAGGED AMOUNT"
                value={money(k.flaggedAmount)}
                foot="Potentially recoverable"
                icon={AlertTriangle}
                color="amber"
              />
              <Kpi
                label="Recovered"
                value={money(k.recoveredAmount)}
                foot={`${k.recoveryRate ?? 0}% recovery rate`}
                icon={TrendingUp}
                color="green"
              />
              <Kpi
                label={`FEED DUE (${k.feePct ?? DEFAULT_FEE_PCT}%)`}
                value={money(k.feeDue)}
                foot="Billed on recovery only"
                icon={Percent}
                color="purple"
              />
              <Kpi
                label="PENDING AUDITS"
                value={Math.max(0, (k.totalInvoices ?? 0) - (k.auditedInvoices ?? 0))}
                foot="Awaiting rules engine"
                icon={Clock}
                color="orange"
              />
            </section>

            <section className={styles.insightGrid}>
              <article className={styles.insightCard}>
                <div className={styles.insightHead}>
                  <div>
                    <h2>Recovery trend</h2>
                    <p>Weekly recovered amount across audited invoices</p>
                  </div>
                  <span className={styles.totalPill}>{money(k.recoveredAmount)} total</span>
                </div>
                <RecoveryTrendChart weeks={weekly.slice(0, 4)} maxRecovered={maxRecovered} />
              </article>

              <article className={styles.insightCard}>
                <div className={styles.insightHead}>
                  <div>
                    <h2>Audit health</h2>
                    <p>How much of the billed value is accounted for</p>
                  </div>
                  <Activity size={18} color="#4f46e5" aria-hidden="true" />
                </div>
                <div className={styles.healthRows}>
                  {auditShares.map((row) => (
                    <div className={styles.healthRow} key={row.label}>
                      <div className={styles.healthMeta}>
                        <span>{row.label}</span>
                        <span>{Math.round(row.value)}%</span>
                      </div>
                      <span className={styles.healthTrack}>
                        <span
                          className={styles.healthFill}
                          style={{ width: `${Math.min(100, Math.max(0, row.value))}%` }}
                        />
                      </span>
                    </div>
                  ))}
                </div>
              </article>
            </section>

            <section className={styles.recentCard}>
              <div className={styles.recentHead}>
                <h2>Recent invoices</h2>
                <button onClick={() => router.push('/invoices')}>View All</button>
              </div>
              {invoices.length === 0 ? (
                <div className={styles.emptyState}>No records found</div>
              ) : (
                <table className={styles.invoiceTable}>
                  <thead>
                    <tr>
                      <th>Invoice #</th>
                      <th>Carrier</th>
                      <th>Billed</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentInvoices.map((invoice) => (
                      <tr key={invoice.id || invoice._id}>
                        <td className={styles.mono}>{invoice.invoiceNumber}</td>
                        <td>{invoice.carrierName}</td>
                        <td>{money(invoice.totalBilled)}</td>
                        <td>{invoice.auditStatus}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </section>
          </main>
        </div>
      </div>
    </Protected>
  );
}

function RecoveryTrendChart({ weeks, maxRecovered }) {
  const width = 496;
  const height = 128;
  const padX = 26;
  const padTop = 12;
  const padBottom = 18;
  const step = (width - padX * 2) / Math.max(1, weeks.length - 1);
  const points = weeks.map((week, index) => {
    const value = Math.max(0, Number(week.recovered) || 0);
    return {
      week: week.week,
      x: padX + step * index,
      y: height - padBottom - (value / maxRecovered) * (height - padTop - padBottom),
    };
  });
  const path = points.map((point) => `${point.x} ${point.y}`).join(' L ');

  return (
    <div className={styles.chart}>
      <svg
        className={styles.chartSvg}
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label="Weekly recovered amount"
      >
        <text className={styles.chartZero} x="0" y={height - padBottom + 2}>
          0
        </text>
        {[0.25, 0.5, 0.75, 1].map((ratio) => {
          const y = height - padBottom - (height - padTop - padBottom) * ratio;
          return (
            <line
              key={ratio}
              className={styles.chartGrid}
              x1={padX}
              x2={width - padX}
              y1={y}
              y2={y}
            />
          );
        })}
        <path className={styles.chartLine} d={`M ${path}`} />
        {points.map((point) => (
          <circle key={point.week} className={styles.chartMarker} cx={point.x} cy={point.y} r="4" />
        ))}
      </svg>
      <div className={styles.chartAxis}>
        {weeks.map((week) => (
          <span key={week.week} className={styles.chartWeek}>
            {week.week}
          </span>
        ))}
      </div>
    </div>
  );
}

function NavItem({ item, active, onClick }) {
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      className={`${styles.navItem}${active ? ` ${styles.navItemActive}` : ''}`}
      aria-current={active ? 'page' : undefined}
      onClick={onClick}
    >
      <Icon size={22} aria-hidden="true" />
      <span>{item.label}</span>
    </Link>
  );
}
