'use client';

import { useState } from 'react';
import Layout from '@/components/Layout';
import Protected from '@/components/Protected';
import DataTable from '@/components/DataTable';
import Pagination from '@/components/Pagination';
import { FilterBar } from '@/components/OpsControls';
import { api } from '@/lib/api';
import { STAFF_ROLES } from '@/lib/constants';
import { useApiData } from '@/hooks/useApiData';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';

const PAGE_SIZE = 50;

const actionOptions = [
  { value: 'review.line', label: 'Review decision' },
  { value: 'review.assign', label: 'Review assignment' },
  { value: 'invoice.assign', label: 'Invoice assignment' },
  { value: 'dispute.assign', label: 'Dispute assignment' },
  { value: 'user.create', label: 'User created' },
  { value: 'user.update', label: 'User updated' },
  { value: 'user.delete', label: 'User deleted' },
  { value: 'company.delete', label: 'Company deleted' },
];

export default function AuditLogsPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [action, setAction] = useState('');
  const [exporting, setExporting] = useState(false);
  const [actionError, setActionError] = useState('');

  const q = useDebouncedValue(search);
  const params = { limit: PAGE_SIZE, skip: (page - 1) * PAGE_SIZE, q, action };

  const {
    data: logs,
    meta,
    loading,
    error,
    reload,
  } = useApiData(() => api.getAuditLogs(params), [page, q, action]);

  const handleFilter = (setter) => (value) => {
    setPage(1);
    setter(value);
  };

  const exportCsv = async () => {
    setExporting(true);
    setActionError('');
    try {
      await api.downloadReport('audit-logs', { q, action });
    } catch (err) {
      setActionError(err.message);
    } finally {
      setExporting(false);
    }
  };

  return (
    <Protected roles={STAFF_ROLES}>
      <Layout title="Audit Logs" subtitle="Track decisions, assignments, and access changes">
        {error && (
          <div className="alert error mb-16">
            {error}{' '}
            <button className="btn btn-ghost btn-sm" onClick={reload}>
              Retry
            </button>
          </div>
        )}
        {actionError && <div className="alert error mb-16">{actionError}</div>}

        <div className="card">
          <div className="card-header">
            <h3>Activity trail</h3>
            <span className="text-sm text-muted">
              {loading ? 'Loading…' : `${meta?.total ?? logs?.length ?? 0} events`}
            </span>
          </div>
          <FilterBar
            search={search}
            onSearch={handleFilter(setSearch)}
            onExport={exportCsv}
            exporting={exporting}
            filters={[
              {
                key: 'action',
                label: 'All actions',
                value: action,
                onChange: handleFilter(setAction),
                options: actionOptions,
              },
            ]}
          />
          <DataTable
            columns={[
              {
                header: 'When',
                key: 'createdAt',
                render: (row) => (
                  <span className="text-sm text-muted">
                    {row.createdAt ? new Date(row.createdAt).toLocaleString() : '—'}
                  </span>
                ),
              },
              {
                header: 'Actor',
                key: 'actor',
                render: (row) => (
                  <div>
                    <div className="strong">{row.actor?.name || 'System'}</div>
                    <div className="text-sm text-muted">{row.actor?.email || ''}</div>
                  </div>
                ),
              },
              {
                header: 'Action',
                key: 'action',
                render: (row) => <span className="pill blue">{row.action}</span>,
              },
              { header: 'Company', key: 'company', render: (row) => row.company?.name || '—' },
              {
                header: 'Details',
                key: 'details',
                render: (row) => (
                  <span className="text-sm text-muted">
                    {row.details ? JSON.stringify(row.details) : '—'}
                  </span>
                ),
              },
            ]}
            rows={logs || []}
            loading={loading}
            empty="No activity matches these filters."
          />
          <Pagination meta={meta} onPage={setPage} disabled={loading} />
        </div>
      </Layout>
    </Protected>
  );
}
