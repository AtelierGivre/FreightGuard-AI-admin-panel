'use client';

import { useEffect, useState } from 'react';
import { CircleDollarSign, Percent, Search, Wallet } from 'lucide-react';
import Layout from '@/components/Layout';
import Protected from '@/components/Protected';
import KpiCard from '@/components/KpiCard';
import DataTable from '@/components/DataTable';
import Pagination from '@/components/Pagination';
import { api } from '@/lib/api';
import { formatDate, money } from '@/lib/format';
import { useApiData } from '@/hooks/useApiData';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';

const PAGE_SIZE = 50;

export default function Recoveries() {
  const notify = useToast();
  const [page, setPage] = useState(1);
  const [q, setQ] = useState('');
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => {
      setPage(1);
      setQuery(q.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [q]);

  const { data, meta, loading, error, reload } = useApiData(
    () =>
      api.getRecoveries({
        q: query,
        status: status || undefined,
        limit: PAGE_SIZE,
        skip: (page - 1) * PAGE_SIZE,
      }),
    [page, query, status],
  );
  const { isStaff } = useAuth();
  const [actionError, setActionError] = useState('');
  const [busyId, setBusyId] = useState('');

  const recoveries = data?.items || [];
  const summary = data?.summary || { amount: 0, fees: 0, due: 0, paid: 0 };
  const hasFilters = Boolean(query || status);

  const mark = async (id, billingStatus) => {
    if (busyId) return;
    setBusyId(id);
    setActionError('');
    try {
      await api.updateRecoveryBilling(id, { billingStatus });
      await reload();
      notify(billingStatus === 'paid' ? 'Recovery marked as paid.' : 'Recovery marked as due.');
    } catch (err) {
      setActionError(err.message);
      notify(err.message, 'error');
    } finally {
      setBusyId('');
    }
  };

  return (
    <Protected>
      <Layout title="Recoveries" subtitle="Realized recoveries and billing status">
        {error && <div className="alert error mb-20">{error}</div>}
        {actionError && <div className="alert error mb-20">{actionError}</div>}

        <div className="kpi-grid">
          <KpiCard
            label="Recovered amount"
            value={money(summary.amount)}
            icon={CircleDollarSign}
            color="green"
            loading={loading}
          />
          <KpiCard
            label="Fees recorded"
            value={money(summary.fees)}
            icon={Percent}
            color="indigo"
            loading={loading}
          />
          <KpiCard
            label="Fees due"
            value={money(summary.due)}
            icon={Wallet}
            color="amber"
            loading={loading}
          />
          <KpiCard
            label="Fees paid"
            value={money(summary.paid)}
            icon={Wallet}
            color="blue"
            loading={loading}
          />
        </div>

        <div className="card mt-24">
          <div className="filter-bar">
            <div className="filter-bar-input">
              <Search size={15} aria-hidden="true" />
              <input
                className="form-control"
                type="search"
                aria-label="Search recoveries"
                placeholder="Search by invoice or carrier"
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
            </div>
            <select
              className="form-control filter-select"
              aria-label="Filter by billing status"
              value={status}
              onChange={(e) => {
                setPage(1);
                setStatus(e.target.value);
              }}
            >
              <option value="">All billing statuses</option>
              <option value="due">Due</option>
              <option value="paid">Paid</option>
            </select>
            {hasFilters && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  setQ('');
                  setQuery('');
                  setStatus('');
                  setPage(1);
                }}
              >
                Clear
              </button>
            )}
          </div>
          <DataTable
            loading={loading}
            columns={['Invoice', 'Carrier', 'Recovered', 'Fee', 'Billing', 'Recovered at', '']}
            rows={recoveries.map((r) => [
              <span className="mono" key="inv">
                {r.dispute?.invoice?.invoiceNumber || '—'}
              </span>,
              r.dispute?.invoice?.carrierName || '—',
              money(r.amount),
              `${money(r.feeAmount)} (${r.feePct}%)`,
              <span key="b" className={r.billingStatus === 'paid' ? 'text-success' : 'text-muted'}>
                {r.billingStatus || 'due'}
              </span>,
              formatDate(r.recoveredAt),
              isStaff ? (
                <div className="row-actions" key="a">
                  {r.billingStatus !== 'paid' ? (
                    <button
                      className="btn btn-outline btn-sm"
                      disabled={busyId === r._id}
                      onClick={() => mark(r._id, 'paid')}
                    >
                      {busyId === r._id ? 'Saving...' : 'Mark paid'}
                    </button>
                  ) : (
                    <button
                      className="btn btn-ghost btn-sm"
                      disabled={busyId === r._id}
                      onClick={() => mark(r._id, 'due')}
                    >
                      {busyId === r._id ? 'Saving...' : 'Mark due'}
                    </button>
                  )}
                </div>
              ) : (
                <span className="text-muted" key="a">
                  —
                </span>
              ),
            ])}
            empty={
              hasFilters
                ? 'No recoveries match this search or status. Try clearing the filters.'
                : 'No recoveries recorded yet. When a dispute is won, record the recovered amount to track fees here.'
            }
          />
          <Pagination page={page} total={meta?.total || 0} pageSize={PAGE_SIZE} onPage={setPage} />
        </div>
      </Layout>
    </Protected>
  );
}
