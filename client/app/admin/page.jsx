'use client';

import Link from 'next/link';
import {
  Users,
  Building2,
  FileText,
  AlertTriangle,
  Scale,
  BadgeIndianRupee,
  ClipboardCheck,
  ArrowRight,
  ShieldCheck,
  Clock3,
  AlertCircle,
  History,
  BarChart3,
} from 'lucide-react';
import Layout from '@/components/Layout';
import Protected from '@/components/Protected';
import KpiCard from '@/components/KpiCard';
import DataTable from '@/components/DataTable';
import StatusPill from '@/components/StatusPill';
import { api } from '@/lib/api';
import { money, confidencePct } from '@/lib/format';
import { REVIEW_CONFIDENCE_THRESHOLD, STAFF_ROLES } from '@/lib/constants';
import { useApiData } from '@/hooks/useApiData';

const loadOverview = async () => {
  const [stats, queue] = await Promise.all([api.getAdminStats(), api.getReviewQueue()]);
  return { data: { stats: stats.data, queue: queue.data } };
};

export default function AdminOverview() {
  const { data, loading, error, reload } = useApiData(loadOverview);
  const s = data?.stats || {};
  const queue = data?.queue || [];

  const needsAttention = [
    {
      label: 'Flags awaiting review',
      value: queue.length,
      note: 'Low confidence findings that need an operator decision',
      href: '/admin/review',
      icon: ClipboardCheck,
      tone: 'amber',
    },
    {
      label: 'Pending invoices',
      value: s.invoices?.pending ?? 0,
      note: 'Invoices still waiting to move through audit',
      href: '/admin/invoices',
      icon: Clock3,
      tone: 'blue',
    },
    {
      label: 'Active disputes',
      value: s.disputes?.active ?? 0,
      note: 'Open disputes that need tracking',
      href: '/admin/disputes',
      icon: Scale,
      tone: 'purple',
    },
  ];

  return (
    <Protected roles={STAFF_ROLES}>
      <Layout title="Operations Admin" subtitle="Manage, monitor, and keep recovery work moving">
        {error && (
          <div className="alert error mb-16">
            {error}{' '}
            <button className="btn btn-ghost btn-sm" onClick={reload}>
              Retry
            </button>
          </div>
        )}

        <div className="card mb-22">
          <div
            className="card-body"
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              gap: 20,
              alignItems: 'flex-start',
              flexWrap: 'wrap',
            }}
          >
            <div>
              <div className="eyebrow" style={{ marginBottom: 10 }}>
                Operations control center
              </div>
              <h3 style={{ fontSize: 24, marginBottom: 8, letterSpacing: '-0.02em' }}>
                A clear view of what needs attention.
              </h3>
              <p className="text-sm text-muted" style={{ maxWidth: 760, lineHeight: 1.8 }}>
                Monitor team activity, review flagged charges, and keep invoices, disputes, and
                recoveries on track from one place.
              </p>
            </div>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <Link href="/admin/attention" className="btn btn-primary btn-sm">
                Needs attention
              </Link>
              <Link href="/admin/review" className="btn btn-outline btn-sm">
                Open review queue
              </Link>
              <Link href="/admin/reports" className="btn btn-outline btn-sm">
                Reports
              </Link>
            </div>
          </div>
        </div>

        <div className="kpi-grid">
          <KpiCard
            label="Total users"
            value={loading ? '...' : (s.users?.total ?? 0)}
            icon={Users}
            color="indigo"
            foot={`${s.users?.operators ?? 0} operators · ${s.users?.admins ?? 0} admins`}
            loading={loading}
          />
          <KpiCard
            label="Companies"
            value={loading ? '...' : (s.companies ?? 0)}
            icon={Building2}
            color="blue"
            loading={loading}
          />
          <KpiCard
            label="Invoices"
            value={loading ? '...' : (s.invoices?.total ?? 0)}
            icon={FileText}
            color="indigo"
            foot={`${s.invoices?.audited ?? 0} audited · ${s.invoices?.pending ?? 0} pending`}
            loading={loading}
          />
          <KpiCard
            label="Flags raised"
            value={loading ? '...' : (s.flags?.total ?? 0)}
            icon={AlertTriangle}
            color="amber"
            foot={`${money(s.flags?.flaggedAmount)} flagged`}
            loading={loading}
          />
          <KpiCard
            label="Disputes"
            value={loading ? '...' : (s.disputes?.total ?? 0)}
            icon={Scale}
            color="purple"
            foot={`${s.disputes?.active ?? 0} active · ${s.disputes?.won ?? 0} won`}
            loading={loading}
          />
          <KpiCard
            label="Recovered"
            value={money(s.recoveries?.recoveredAmount)}
            icon={BadgeIndianRupee}
            color="green"
            foot={`${money(s.recoveries?.fees)} in fees`}
            loading={loading}
          />
          <KpiCard
            label="SLA overdue"
            value={loading ? '...' : (s.ops?.overdue ?? 0)}
            icon={AlertCircle}
            color="red"
            foot={`${s.ops?.dueSoon ?? 0} due soon · ${s.ops?.unassigned ?? 0} unassigned`}
            loading={loading}
          />
        </div>

        <div className="grid-2 mb-22">
          <div className="card">
            <div className="card-header">
              <h3>Needs attention</h3>
              <span className="text-sm text-muted">Operations priorities</span>
            </div>
            <div className="card-body" style={{ display: 'grid', gap: 12 }}>
              {needsAttention.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.label}
                    href={item.href}
                    className="review-row"
                    style={{ textDecoration: 'none', color: 'inherit', alignItems: 'center' }}
                  >
                    <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
                      <div
                        className="kpi-icon"
                        style={{
                          width: 40,
                          height: 40,
                          borderRadius: 12,
                          display: 'grid',
                          placeItems: 'center',
                          background: 'var(--indigo-light)',
                          color: 'var(--indigo)',
                          flex: 'none',
                        }}
                      >
                        <Icon size={18} />
                      </div>
                      <div>
                        <div className="strong">{item.label}</div>
                        <div className="text-sm text-muted" style={{ marginTop: 4 }}>
                          {item.note}
                        </div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <span
                        className="pill amber"
                        style={{ minWidth: 42, justifyContent: 'center' }}
                      >
                        {loading ? '...' : item.value}
                      </span>
                      <ArrowRight size={16} className="text-muted" />
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h3>Operations checklist</h3>
              <span className="pill slate">
                <ShieldCheck size={11} /> Admin
              </span>
            </div>
            <div className="card-body" style={{ display: 'grid', gap: 14 }}>
              <div className="alert info">
                <ClipboardCheck size={16} />
                <div>
                  <strong>Review first.</strong> Confirm or reject low confidence flags before a
                  dispute is sent.
                </div>
              </div>
              <div className="alert info">
                <FileText size={16} />
                <div>
                  <strong>Monitor invoices.</strong> Keep an eye on pending audits and flagged
                  amounts so nothing sits unnoticed.
                </div>
              </div>
              <div className="alert info">
                <Scale size={16} />
                <div>
                  <strong>Track disputes.</strong> Follow active disputes through to a clear outcome
                  and recovery.
                </div>
              </div>
              <div className="alert info">
                <Users size={16} />
                <div>
                  <strong>Manage access.</strong> Keep roles and account status up to date for the
                  right people.
                </div>
              </div>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 2 }}>
                <Link href="/admin/audit" className="btn btn-outline btn-sm">
                  <History size={13} /> Audit logs
                </Link>
                <Link href="/admin/reports" className="btn btn-outline btn-sm">
                  <BarChart3 size={13} /> Export reports
                </Link>
              </div>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3>Operator review queue</h3>
            <span className="pill amber">
              <ClipboardCheck size={11} /> {queue.length} awaiting review
            </span>
          </div>
          <DataTable
            columns={[
              {
                header: 'Invoice',
                key: 'invoice',
                render: (row) => (
                  <span className="mono strong">
                    {row.invoiceRef?.invoiceNumber || row.invoice?.invoiceNumber || 'Invoice'}
                  </span>
                ),
              },
              {
                header: 'Carrier',
                key: 'carrier',
                render: (row) =>
                  row.invoiceRef?.carrierName || row.invoice?.carrierName || 'Unknown carrier',
              },
              { header: 'Description', key: 'description' },
              {
                header: 'Billed',
                key: 'billedAmount',
                numeric: true,
                render: (row) => <span className="num">{money(row.billedAmount)}</span>,
              },
              {
                header: 'Confidence',
                key: 'confidence',
                numeric: true,
                render: (row) => (
                  <span
                    className={`num ${row.confidence < REVIEW_CONFIDENCE_THRESHOLD ? 'text-indigo' : ''}`}
                  >
                    {confidencePct(row.confidence)}
                  </span>
                ),
              },
              {
                header: 'Verdict',
                key: 'verdict',
                render: (row) => <StatusPill value={row.verdict} />,
              },
              {
                header: 'Review',
                key: 'reviewStatus',
                render: (row) => <StatusPill value={row.reviewStatus} />,
              },
            ]}
            rows={queue.slice(0, 8)}
            empty="No flags are awaiting review."
            loading={loading}
          />
        </div>
      </Layout>
    </Protected>
  );
}
