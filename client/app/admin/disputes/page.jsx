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

const statusOptions = [
  { value: 'draft', label: 'Draft' },
  { value: 'sent', label: 'Sent' },
  { value: 'under_review', label: 'Under review' },
  { value: 'won', label: 'Won' },
  { value: 'lost', label: 'Lost' },
];
const slaOptions = [
  { value: 'overdue', label: 'Overdue' },
  { value: 'due_soon', label: 'Due soon' },
  { value: 'on_track', label: 'On track' },
];

export default function AdminDisputes() {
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
    data: disputes,
    meta,
    loading,
    error,
    reload,
  } = useApiData(() => api.getAllDisputes(params), [page, q, status, assignee, sla]);
  const { data: staff } = useApiData(() => api.getStaff(), []);

  const handleFilter = (setter) => (value) => {
    setPage(1);
    setter(value);
  };

  const assign = async (id, assignedTo) => {
    setActionError('');
    try {
      await api.assignDispute(id, assignedTo);
      await reload();
    } catch (err) {
      setActionError(err.message);
    }
  };

  const exportCsv = async () => {
    setExporting(true);
    setActionError('');
    try {
      await api.downloadReport('disputes', { q, status, assignee, sla });
    } catch (err) {
      setActionError(err.message);
    } finally {
      setExporting(false);
    }
  };

  return (
    <Protected roles={STAFF_ROLES}>
      <Layout title="All Disputes" subtitle="Platform-wide dispute oversight">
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
            <h3>Disputes</h3>
            <span className="text-sm text-muted">
              {loading ? 'Loading…' : `${meta?.total ?? disputes?.length ?? 0} records`}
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
                render: (row) => (
                  <span className="mono strong">
                    {row.invoice?.invoiceNumber || row.invoiceNumber || '—'}
                  </span>
                ),
              },
              { header: 'Company', key: 'company', render: (row) => row.company?.name || '—' },
              {
                header: 'Carrier',
                key: 'carrierName',
                render: (row) => row.invoice?.carrierName || row.carrierName || '—',
              },
              {
                header: 'Status',
                key: 'status',
                render: (row) => <StatusPill value={row.status} />,
              },
              {
                header: 'Disputed',
                key: 'disputedAmount',
                numeric: true,
                render: (row) => <span className="num strong">{money(row.disputedAmount)}</span>,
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
            rows={disputes || []}
            loading={loading}
          />
          <Pagination meta={meta} onPage={setPage} disabled={loading} />
        </div>
      </Layout>
    </Protected>
  );
}
