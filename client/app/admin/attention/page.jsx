'use client';

import { useState } from 'react';
import Link from 'next/link';
import { AlertCircle, Clock3, UserX, Download } from 'lucide-react';
import Layout from '@/components/Layout';
import Protected from '@/components/Protected';
import DataTable from '@/components/DataTable';
import { AssignmentSelect, SlaPill } from '@/components/OpsControls';
import { api } from '@/lib/api';
import { money } from '@/lib/format';
import { STAFF_ROLES } from '@/lib/constants';
import { useApiData } from '@/hooks/useApiData';

const tabs = [
  { key: '', label: 'All active' },
  { key: 'overdue', label: 'Overdue' },
  { key: 'due_soon', label: 'Due soon' },
  { key: 'unassigned', label: 'Unassigned' },
];

const assignByType = {
  review: (id, assignedTo) => api.assignReviewLine(id, assignedTo),
  invoice: (id, assignedTo) => api.assignInvoice(id, assignedTo),
  dispute: (id, assignedTo) => api.assignDispute(id, assignedTo),
};

export default function AttentionPage() {
  const [bucket, setBucket] = useState('');
  const [exporting, setExporting] = useState(false);
  const [actionError, setActionError] = useState('');

  const { data, loading, error, reload } = useApiData(() => api.getAttention({ bucket }), [bucket]);
  const { data: staff } = useApiData(() => api.getStaff(), []);
  const summary = data?.summary || {};
  const items = data?.items || [];

  const assign = async (item, assignedTo) => {
    setActionError('');
    try {
      await assignByType[item.type](item.id, assignedTo);
      await reload();
    } catch (err) {
      setActionError(err.message);
    }
  };

  const exportCsv = async () => {
    setExporting(true);
    setActionError('');
    try {
      await api.downloadReport('attention', { bucket });
    } catch (err) {
      setActionError(err.message);
    } finally {
      setExporting(false);
    }
  };

  return (
    <Protected roles={STAFF_ROLES}>
      <Layout
        title="Needs Attention"
        subtitle="SLA breaches, upcoming deadlines, and unassigned work"
      >
        {error && (
          <div className="alert error mb-16">
            {error}{' '}
            <button className="btn btn-ghost btn-sm" onClick={reload}>
              Retry
            </button>
          </div>
        )}
        {actionError && <div className="alert error mb-16">{actionError}</div>}

        <div className="kpi-grid" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
          <div className="kpi-card">
            <div className="kpi-label">Overdue</div>
            <div className="kpi-value">{loading ? '—' : (summary.overdue ?? 0)}</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Due soon</div>
            <div className="kpi-value">{loading ? '—' : (summary.dueSoon ?? 0)}</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Unassigned</div>
            <div className="kpi-value">{loading ? '—' : (summary.unassigned ?? 0)}</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Active items</div>
            <div className="kpi-value">{loading ? '—' : (summary.total ?? 0)}</div>
          </div>
        </div>

        <div className="card mb-22">
          <div
            className="card-body"
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              gap: 16,
              flexWrap: 'wrap',
              alignItems: 'center',
            }}
          >
            <div>
              <div className="eyebrow" style={{ marginBottom: 8 }}>
                SLA MONITOR
              </div>
              <h3 style={{ fontSize: 18, margin: 0 }}>Work that needs an owner or a decision</h3>
              <p
                className="text-sm text-muted"
                style={{ marginTop: 6, maxWidth: 680, lineHeight: 1.7 }}
              >
                Reviews are due within 24 hours, invoice audits within 48 hours, and active disputes
                within 7 days or their response due date.
              </p>
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
              <AlertCircle size={15} className="text-muted" />
              <Clock3 size={15} className="text-muted" />
              <UserX size={15} className="text-muted" />
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3>Priority list</h3>
            <button className="btn btn-outline btn-sm" onClick={exportCsv} disabled={exporting}>
              <Download size={13} /> {exporting ? 'Exporting...' : 'Export CSV'}
            </button>
          </div>
          <div className="filter-bar">
            <div className="ops-tabs">
              {tabs.map((tab) => (
                <button
                  key={tab.key}
                  className={`btn btn-sm ${bucket === tab.key ? 'btn-primary' : 'btn-outline'}`}
                  onClick={() => setBucket(tab.key)}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
          <DataTable
            columns={[
              {
                header: 'Type',
                key: 'type',
                render: (row) => <span className="pill slate">{row.type}</span>,
              },
              {
                header: 'Reference',
                key: 'title',
                render: (row) => (
                  <Link href={row.href} className="mono strong">
                    {row.title}
                  </Link>
                ),
              },
              { header: 'Company', key: 'company' },
              { header: 'Detail', key: 'subtitle' },
              {
                header: 'Amount',
                key: 'amount',
                numeric: true,
                render: (row) => <span className="num">{money(row.amount)}</span>,
              },
              { header: 'SLA', key: 'sla', render: (row) => <SlaPill sla={row.sla} /> },
              {
                header: 'Due',
                key: 'dueAt',
                render: (row) => (
                  <span className="text-sm text-muted">
                    {row.sla?.dueAt ? new Date(row.sla.dueAt).toLocaleDateString() : '—'}
                  </span>
                ),
              },
              {
                header: 'Owner',
                key: 'assignedTo',
                render: (row) => (
                  <AssignmentSelect
                    value={row.assignedTo?._id || row.assignedTo}
                    staff={staff}
                    disabled={loading}
                    onChange={(value) => assign(row, value)}
                  />
                ),
              },
            ]}
            rows={items}
            loading={loading}
            empty="Nothing in this bucket."
          />
        </div>
      </Layout>
    </Protected>
  );
}
