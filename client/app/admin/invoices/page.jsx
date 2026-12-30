'use client';

import { useState } from 'react';
import Layout from '@/components/Layout';
import Protected from '@/components/Protected';
import StatusPill from '@/components/StatusPill';
import DataTable from '@/components/DataTable';
import Pagination from '@/components/Pagination';
import { AssignmentSelect, FilterBar, SlaPill } from '@/components/OpsControls';
import { api } from '@/lib/api';
import { money } from '@/lib/format';
import { STAFF_ROLES } from '@/lib/constants';
import { useApiData } from '@/hooks/useApiData';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';

const PAGE_SIZE = 50;
const sumBy = (rows, key) => (rows || []).reduce((sum, row) => sum + (Number(row[key]) || 0), 0);

const statusOptions = [
  { value: 'pending', label: 'Pending' },
  { value: 'processing', label: 'Processing' },
  { value: 'audited', label: 'Audited' },
  { value: 'failed', label: 'Failed' },
];
const slaOptions = [
  { value: 'overdue', label: 'Overdue' },
  { value: 'due_soon', label: 'Due soon' },
  { value: 'on_track', label: 'On track' },
];

export default function AdminInvoices() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [assignee, setAssignee] = useState('');
  const [sla, setSla] = useState('');
  const [exporting, setExporting] = useState(false);
  const [actionError, setActionError] = useState('');

  const q = useDebouncedValue(search);
  const params = { limit: PAGE_SIZE, skip: (page - 1) * PAGE_SIZE, q, status, assignee, sla };

  const {
    data: invoices,
    meta,
    loading,
    error,
    reload,
  } = useApiData(() => api.getAllInvoices(params), [page, q, status, assignee, sla]);
  const { data: staff } = useApiData(() => api.getStaff(), []);

  const summary = meta?.summary || {};
  const total = summary.totalBilled ?? sumBy(invoices, 'totalBilled');

  const handleFilter = (setter) => (value) => {
    setPage(1);
    setter(value);
  };

  const assign = async (id, assignedTo) => {
    setActionError('');
    try {
      await api.assignInvoice(id, assignedTo);
      await reload();
    } catch (err) {
      setActionError(err.message);
    }
  };

  const exportCsv = async () => {
    setExporting(true);
    setActionError('');
    try {
      await api.downloadReport('invoices', { q, status, assignee, sla });
    } catch (err) {
      setActionError(err.message);
    } finally {
      setExporting(false);
    }
  };

  return (
    <Protected roles={STAFF_ROLES}>
      <Layout title="All Invoices" subtitle="Platform-wide invoice oversight">
        {error && (
          <div className="alert error mb-16">
            {error}{' '}
            <button className="btn btn-ghost btn-sm" onClick={reload}>
              Retry
            </button>
          </div>
        )}
        {actionError && <div className="alert error mb-16">{actionError}</div>}

        <div className="kpi-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
          <div className="kpi-card">
            <div className="kpi-label">Total invoices</div>
            <div className="kpi-value">
              {loading ? '—' : (meta?.total ?? invoices?.length ?? 0)}
            </div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Total billed</div>
            <div className="kpi-value">{money(total)}</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Audited</div>
            <div className="kpi-value">
              {summary.audited ??
                (invoices || []).filter((invoice) => invoice.auditStatus === 'audited').length}
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3>Invoices</h3>
            <span className="text-sm text-muted">
              {loading ? 'Loading…' : `${meta?.total ?? invoices?.length ?? 0} records`}
            </span>
          </div>
          <FilterBar
            search={search}
            onSearch={handleFilter(setSearch)}
            onExport={exportCsv}
            exporting={exporting}
            filters={[
              {
                key: 'status',
                label: 'All statuses',
                value: status,
                onChange: handleFilter(setStatus),
                options: statusOptions,
              },
              {
                key: 'assignee',
                label: 'All owners',
                value: assignee,
                onChange: handleFilter(setAssignee),
                options: [
                  { value: 'unassigned', label: 'Unassigned' },
                  ...(staff || []).map((person) => ({ value: person._id, label: person.name })),
                ],
              },
              {
                key: 'sla',
                label: 'All SLA',
                value: sla,
                onChange: handleFilter(setSla),
                options: slaOptions,
              },
            ]}
          />
          <DataTable
            columns={[
              {
                header: 'Invoice #',
                key: 'invoiceNumber',
                render: (row) => <span className="mono strong">{row.invoiceNumber}</span>,
              },
              { header: 'Company', key: 'company', render: (row) => row.company?.name || '—' },
              { header: 'Carrier', key: 'carrierName' },
              { header: 'Port', key: 'port' },
              {
                header: 'Billed',
                key: 'totalBilled',
                numeric: true,
                render: (row) => <span className="num strong">{money(row.totalBilled)}</span>,
              },
              {
                header: 'Status',
                key: 'auditStatus',
                render: (row) => <StatusPill value={row.auditStatus} />,
              },
              { header: 'SLA', key: 'sla', render: (row) => <SlaPill sla={row.sla} /> },
              {
                header: 'Owner',
                key: 'assignedTo',
                render: (row) => (
                  <AssignmentSelect
                    value={row.assignedTo?._id || row.assignedTo}
                    staff={staff}
                    disabled={loading}
                    onChange={(value) => assign(row._id, value)}
                  />
                ),
              },
            ]}
            rows={invoices || []}
            loading={loading}
          />
          <Pagination meta={meta} onPage={setPage} disabled={loading} />
        </div>
      </Layout>
    </Protected>
  );
}
