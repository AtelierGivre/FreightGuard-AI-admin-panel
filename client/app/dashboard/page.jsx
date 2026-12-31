'use client';

import Link from 'next/link';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CircleDollarSign,
  Clock,
  FileText,
  Percent,
  Plus,
  TrendingUp,
} from 'lucide-react';
import Layout from '@/components/Layout';
import Protected from '@/components/Protected';
import KpiCard from '@/components/KpiCard';
import StatusPill from '@/components/StatusPill';
import { api } from '@/lib/api';
import { DEFAULT_FEE_PCT } from '@/lib/constants';
import { formatDate, money } from '@/lib/format';
import { useApiData } from '@/hooks/useApiData';

const share = (part, total) => (total ? Math.round((part / total) * 100) : 0);

export default function Dashboard() {
  const { data, loading, error, reload } = useApiData(api.getDashboard);

  const k = data?.kpis || {};
  const invoices = data?.invoices || [];
  const disputes = data?.disputes || [];
  const recoveries = data?.recoveries || [];
  const recentInvoices = invoices.slice(0, 5);
  const weeklySource = data?.weekly?.length
    ? data.weekly
    : [
        { week: 'W1', recovered: 0 },
        { week: 'W2', recovered: 0 },
        { week: 'W3', recovered: 0 },
        { week: 'W4', recovered: 0 },
      ];
  const weekly = weeklySource.slice(-4);
  const maxRecovered = Math.max(1, ...weekly.map((week) => Number(week.recovered) || 0));
  const auditShares = [
    { label: 'Invoices audited', value: share(k.auditedInvoices || 0, k.totalInvoices || 0) },
    { label: 'Value recovered', value: Math.max(0, Number(k.recoveryRate) || 0) },
    { label: 'Value flagged', value: share(k.flaggedAmount || 0, k.totalBilled || 0) },
  ];

  const setupSteps = [
    {
      label: 'Add a contract',
      done:
        (k.totalInvoices || 0) > 0 || invoices.length > 0 || disputes.length >= 0 ? null : false,
      href: '/contracts',
      cta: 'Add contract',
    },
    { label: 'Add an invoice', done: invoices.length > 0, href: '/invoices', cta: 'Add invoice' },
    {
      label: 'Run an audit',
      done: (k.auditedInvoices || 0) > 0,
      href: '/invoices',
      cta: 'Open invoices',
    },
    {
      label: 'Review a flag',
      done: disputes.length > 0 || recoveries.length > 0,
      href: '/invoices',
      cta: 'Review flags',
    },
    {
      label: 'Create a dispute',
      done: disputes.length > 0,
      href: '/disputes',
      cta: 'Open disputes',
    },
    {
      label: 'Record a recovery',
      done: recoveries.length > 0,
      href: '/recoveries',
      cta: 'Open recoveries',
    },
  ];
  // Infer contract step from activity: if anything exists, contract/setup likely happened.
  setupSteps[0].done =
    setupSteps.some((step, index) => index > 0 && step.done) || invoices.length > 0;
  const completedSteps = setupSteps.filter((step) => step.done).length;
  const showSetup = !loading && completedSteps < setupSteps.length;

  return (
    <Protected>
      <Layout title="Dashboard" subtitle="Your recovery workspace at a glance">
        {error && (
          <div className="alert error mb-20" role="alert">
            {error}
            <button className="btn btn-ghost btn-sm ml-auto" onClick={reload}>
              Retry
            </button>
          </div>
        )}

        {showSetup && (
          <section className="card mb-20">
            <div className="card-header">
              <div>
                <h3>Getting started</h3>
                <p className="text-sm text-muted mt-16" style={{ marginTop: 4 }}>
                  {completedSteps === 0
                    ? 'Start with a contract or invoice. FreightGuard will guide you from audit to recovery.'
                    : `${completedSteps} of ${setupSteps.length} steps complete. Keep going to recover your first overcharge.`}
                </p>
              </div>
              <span className="pill blue">
                <span className="dot" />
                {completedSteps}/{setupSteps.length} complete
              </span>
            </div>
            <div className="card-body">
              <div className="setup-grid">
                {setupSteps.map((step) => (
                  <div className={`setup-step ${step.done ? 'done' : ''}`} key={step.label}>
                    <span className="setup-check" aria-hidden="true">
                      {step.done ? '✓' : '•'}
                    </span>
                    <span className="setup-label">{step.label}</span>
                    {!step.done && (
                      <Link href={step.href} className="setup-link">
                        {step.cta} <ArrowRight size={12} aria-hidden="true" />
                      </Link>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        <div className="kpi-grid">
          <KpiCard
            label="Audited invoices"
            value={k.auditedInvoices ?? 0}
            icon={FileText}
            color="indigo"
            foot={`${k.totalInvoices ?? 0} total invoices`}
            loading={loading}
          />
          <KpiCard
            label="Total billed"
            value={money(k.totalBilled)}
            icon={CircleDollarSign}
            color="blue"
            foot="Across all invoices"
            loading={loading}
          />
          <KpiCard
            label="Flagged amount"
            value={money(k.flaggedAmount)}
            icon={AlertTriangle}
            color="amber"
            foot="Potentially recoverable"
            loading={loading}
          />
          <KpiCard
            label="Recovered"
            value={money(k.recoveredAmount)}
            icon={TrendingUp}
            color="green"
            foot={`${k.recoveryRate ?? 0}% recovery rate`}
            loading={loading}
          />
          <KpiCard
            label={`Fee due (${k.feePct ?? DEFAULT_FEE_PCT}%)`}
            value={money(k.feeDue)}
            icon={Percent}
            color="purple"
            foot="Billed on recovery only"
            loading={loading}
          />
          <KpiCard
            label="Pending audits"
            value={Math.max(0, (k.totalInvoices ?? 0) - (k.auditedInvoices ?? 0))}
            icon={Clock}
            color="red"
            foot="Awaiting the rules engine"
            loading={loading}
          />
        </div>

        <div className="insight-grid">
          <article className="insight-card">
            <div className="insight-head">
              <div>
                <h3>Recovery trend</h3>
                <p>Weekly recovered amount across audited invoices</p>
              </div>
              <span className="pill green">
                <span className="dot" />
                {money(k.recoveredAmount)} total
              </span>
            </div>
            <RecoveryTrendChart weeks={weekly} maxRecovered={maxRecovered} />
          </article>

          <article className="insight-card">
            <div className="insight-head">
              <div>
                <h3>Audit health</h3>
                <p>How much of the billed value is accounted for</p>
              </div>
              <Activity size={18} color="var(--indigo)" aria-hidden="true" />
            </div>
            <div className="health-rows">
              {auditShares.map((row) => (
                <div className="health-row" key={row.label}>
                  <div className="health-meta">
                    <span>{row.label}</span>
                    <span>{Math.round(row.value)}%</span>
                  </div>
                  <span className="health-track">
                    <span
                      className="health-fill"
                      style={{ width: `${Math.min(100, Math.max(0, row.value))}%` }}
                    />
                  </span>
                </div>
              ))}
            </div>
          </article>
        </div>

        <section className="card">
          <div className="card-header">
            <h3>Recent invoices</h3>
            <Link className="btn btn-ghost btn-sm" href="/invoices">
              View all <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </div>
          {loading ? (
            <div className="card-body">
              <div className="skeleton skeleton-block" />
            </div>
          ) : recentInvoices.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">
                <FileText size={22} />
              </div>
              <h3>No invoices yet</h3>
              <p>Add your first carrier invoice to see audits, flags, and recovery value here.</p>
              <div className="empty-actions">
                <Link className="btn btn-primary btn-sm" href="/invoices">
                  <Plus size={14} aria-hidden="true" /> Add an invoice
                </Link>
                <Link className="btn btn-outline btn-sm" href="/contracts">
                  Add a contract
                </Link>
              </div>
            </div>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Invoice</th>
                    <th>Carrier</th>
                    <th>Billed</th>
                    <th>Date</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {recentInvoices.map((invoice) => (
                    <tr key={invoice._id || invoice.id}>
                      <td className="mono">{invoice.invoiceNumber || '—'}</td>
                      <td>{invoice.carrierName || '—'}</td>
                      <td>{money(invoice.totalBilled)}</td>
                      <td>{formatDate(invoice.createdAt || invoice.invoiceDate)}</td>
                      <td>
                        <StatusPill value={invoice.auditStatus} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </Layout>
    </Protected>
  );
}

function RecoveryTrendChart({ weeks, maxRecovered }) {
  const width = 520;
  const height = 150;
  const padX = 28;
  const padTop = 14;
  const padBottom = 24;
  const step = (width - padX * 2) / Math.max(1, weeks.length - 1);
  const points = weeks.map((week, index) => {
    const value = Math.max(0, Number(week.recovered) || 0);
    return {
      week: week.week,
      value,
      x: padX + step * index,
      y: height - padBottom - (value / maxRecovered) * (height - padTop - padBottom),
    };
  });
  const path = points.map((point) => `${point.x} ${point.y}`).join(' L ');
  const area = `${path} L ${points[points.length - 1].x} ${height - padBottom} L ${points[0].x} ${height - padBottom} Z`;

  return (
    <div className="chart">
      <svg
        className="chart-svg"
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label="Weekly recovered amount"
      >
        {[0.25, 0.5, 0.75, 1].map((ratio) => {
          const y = height - padBottom - (height - padTop - padBottom) * ratio;
          return (
            <line key={ratio} className="chart-grid" x1={padX} x2={width - padX} y1={y} y2={y} />
          );
        })}
        <path className="chart-area" d={`M ${area}`} />
        <path className="chart-line" d={`M ${path}`} />
        {points.map((point) => (
          <g key={point.week}>
            <circle className="chart-marker" cx={point.x} cy={point.y} r="4" />
          </g>
        ))}
      </svg>
      <div className="chart-axis">
        {weeks.map((week) => (
          <span key={week.week} className="chart-week">
            {week.week}
          </span>
        ))}
      </div>
    </div>
  );
}
