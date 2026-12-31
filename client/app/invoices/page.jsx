'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Check, Play, Plus, Search, X } from 'lucide-react';
import Layout from '@/components/Layout';
import Protected from '@/components/Protected';
import StatusPill from '@/components/StatusPill';
import DataTable from '@/components/DataTable';
import Pagination from '@/components/Pagination';
import { api } from '@/lib/api';
import { money, confidencePct } from '@/lib/format';
import { useApiData } from '@/hooks/useApiData';
import { useToast } from '@/context/ToastContext';

const emptyForm = { invoiceNumber: '', carrierName: '', port: '', totalBilled: '' };
const isFlaggedLine = (line) => !['ok', 'skipped'].includes(line.verdict);
const PAGE_SIZE = 50;

export default function Invoices() {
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

  const {
    data: invoices,
    meta,
    loading,
    error,
    reload,
  } = useApiData(
    () =>
      api.getInvoices({
        q: query,
        status: status || undefined,
        limit: PAGE_SIZE,
        skip: (page - 1) * PAGE_SIZE,
      }),
    [page, query, status],
  );
  const [selected, setSelected] = useState(null);
  const [lines, setLines] = useState([]);
  const [busy, setBusy] = useState({ add: false, audit: false, review: '' });
  const [formError, setFormError] = useState('');
  const [lineError, setLineError] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState(emptyForm);

  const openInvoice = async (invoice) => {
    setSelected(invoice);
    setLines([]);
    setLineError('');
    try {
      const res = await api.getInvoice(invoice._id);
      setLines(res.data?.lines || []);
    } catch (err) {
      setLineError(err.message);
    }
  };

  const addInvoice = async (event) => {
    event.preventDefault();
    if (busy.add) return;
    setFormError('');
    setBusy((current) => ({ ...current, add: true }));
    try {
      await api.createInvoice({ ...form, totalBilled: Number(form.totalBilled) });
      setShowAdd(false);
      setForm(emptyForm);
      setPage(1);
      await reload();
      notify('Invoice added. You can run an audit when you are ready.');
    } catch (err) {
      setFormError(err.message);
    } finally {
      setBusy((current) => ({ ...current, add: false }));
    }
  };

  const runAudit = async (id) => {
    if (busy.audit) return;
    setFormError('');
    setBusy((current) => ({ ...current, audit: true }));
    try {
      const result = await api.auditInvoice(id);
      await reload();
      if (selected?._id === id) await openInvoice({ ...selected, _id: id });
      const count = result?.data?.flaggedCount ?? 0;
      notify(
        count > 0
          ? `Audit complete. ${count} line${count === 1 ? '' : 's'} flagged for review.`
          : 'Audit complete. No issues were flagged.',
      );
    } catch (err) {
      setFormError(err.message);
      notify(err.message, 'error');
    } finally {
      setBusy((current) => ({ ...current, audit: false }));
    }
  };

  const reviewFlag = async (lineId, decision) => {
    if (busy.review) return;
    setLineError('');
    setBusy((current) => ({ ...current, review: `${lineId}:${decision}` }));
    try {
      await api.reviewFlag(selected._id, lineId, decision);
      await openInvoice(selected);
      await reload();
      notify(
        decision === 'accept'
          ? 'Flag accepted. You can include it in a dispute.'
          : 'Flag rejected and kept out of disputes.',
      );
    } catch (err) {
      setLineError(err.message);
      notify(err.message, 'error');
    } finally {
      setBusy((current) => ({ ...current, review: '' }));
    }
  };

  const hasFilters = Boolean(query || status);
  const emptyMessage = hasFilters
    ? 'No invoices match this search or status. Try clearing the filters.'
    : 'No invoices yet. Add your first carrier invoice to start an audit.';

  return (
    <Protected>
      <Layout
        title="Invoices"
        subtitle="Upload, audit, and review carrier invoices"
        actions={
          <button className="btn btn-primary" onClick={() => setShowAdd((current) => !current)}>
            <Plus size={15} /> Add invoice
          </button>
        }
      >
        {error && <div className="alert error mb-20">{error}</div>}

        {showAdd && (
          <div className="card mb-20">
            <div className="card-header">
              <h3>New invoice</h3>
            </div>
            <div className="card-body">
              {formError && <div className="alert error mb-16">{formError}</div>}
              <form className="form-grid" onSubmit={addInvoice}>
                <div className="form-group">
                  <label>Invoice number</label>
                  <input
                    className="form-control"
                    required
                    value={form.invoiceNumber}
                    onChange={(e) => setForm({ ...form, invoiceNumber: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label>Carrier name</label>
                  <input
                    className="form-control"
                    required
                    value={form.carrierName}
                    onChange={(e) => setForm({ ...form, carrierName: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label>Port</label>
                  <input
                    className="form-control"
                    required
                    value={form.port}
                    onChange={(e) => setForm({ ...form, port: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label>Total billed (USD)</label>
                  <input
                    className="form-control"
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={form.totalBilled}
                    onChange={(e) => setForm({ ...form, totalBilled: e.target.value })}
                  />
                </div>
                <div className="form-group full">
                  <button className="btn btn-primary" type="submit" disabled={busy.add}>
                    {busy.add ? 'Saving...' : 'Save invoice'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        <div className="card">
          <div className="filter-bar">
            <div className="filter-bar-input">
              <Search size={15} aria-hidden="true" />
              <input
                className="form-control"
                type="search"
                aria-label="Search invoices"
                placeholder="Search invoice, carrier, port, container"
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
            </div>
            <select
              className="form-control filter-select"
              aria-label="Filter by audit status"
              value={status}
              onChange={(e) => {
                setPage(1);
                setStatus(e.target.value);
              }}
            >
              <option value="">All statuses</option>
              <option value="pending">Pending</option>
              <option value="processing">Processing</option>
              <option value="audited">Audited</option>
              <option value="failed">Failed</option>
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
            columns={['Invoice #', 'Carrier', 'Port', 'Billed', 'Flagged', 'Status', '']}
            rows={(invoices || []).map((inv) => [
              <span className="mono" key="n">
                {inv.invoiceNumber}
              </span>,
              inv.carrierName,
              inv.port,
              money(inv.totalBilled),
              money(inv.flaggedAmount),
              <StatusPill key="s" value={inv.auditStatus} />,
              <div className="row-actions" key="a">
                <button className="btn btn-ghost btn-sm" onClick={() => openInvoice(inv)}>
                  View
                </button>
                {inv.auditStatus === 'pending' && (
                  <button
                    className="btn btn-outline btn-sm"
                    disabled={busy.audit}
                    onClick={() => runAudit(inv._id)}
                  >
                    <Play size={13} /> {busy.audit ? 'Running...' : 'Audit'}
                  </button>
                )}
              </div>,
            ])}
            empty={emptyMessage}
          />
          <Pagination page={page} total={meta?.total || 0} pageSize={PAGE_SIZE} onPage={setPage} />
        </div>

        {selected && (
          <div className="card mt-24">
            <div className="card-header">
              <h3>
                Invoice {selected.invoiceNumber} · {selected.carrierName}
              </h3>
              <div className="row-actions">
                {selected.auditStatus === 'pending' && (
                  <button
                    className="btn btn-primary btn-sm"
                    disabled={busy.audit}
                    onClick={() => runAudit(selected._id)}
                  >
                    <Play size={13} /> {busy.audit ? 'Running audit...' : 'Run audit'}
                  </button>
                )}
                <button
                  className="btn btn-ghost btn-sm"
                  aria-label="Close"
                  onClick={() => setSelected(null)}
                >
                  <X size={16} />
                </button>
              </div>
            </div>
            {lineError && <div className="alert error">{lineError}</div>}
            <DataTable
              columns={['Description', 'Billed', 'Expected', 'Verdict', 'Confidence', 'Reason', '']}
              rows={lines.map((line) => [
                line.description,
                money(line.billedAmount),
                money(line.expectedAmount),
                <StatusPill key="v" value={line.verdict} />,
                confidencePct(line.confidence),
                <span className="text-muted text-sm" key="r">
                  {line.reason || '—'}
                </span>,
                line.reviewStatus === 'needs_review' ? (
                  <div className="row-actions" key="d">
                    <button
                      className="btn btn-outline btn-sm"
                      disabled={Boolean(busy.review)}
                      onClick={() => reviewFlag(line._id, 'accept')}
                    >
                      <Check size={13} />{' '}
                      {busy.review === `${line._id}:accept` ? 'Saving...' : 'Accept'}
                    </button>
                    <button
                      className="btn btn-ghost btn-sm"
                      disabled={Boolean(busy.review)}
                      onClick={() => reviewFlag(line._id, 'reject')}
                    >
                      <X size={13} />{' '}
                      {busy.review === `${line._id}:reject` ? 'Saving...' : 'Reject'}
                    </button>
                  </div>
                ) : isFlaggedLine(line) ? (
                  <StatusPill key="d" value={line.reviewStatus} />
                ) : (
                  <span className="text-muted" key="d">
                    —
                  </span>
                ),
              ])}
              empty="No audit lines yet. Run the audit to check this invoice against your contract."
            />
            {lines.some((line) => line.reviewStatus === 'accepted') && (
              <div className="card-body" style={{ borderTop: '1px solid var(--border-soft)' }}>
                <div className="alert info">
                  Accepted flags are ready.{' '}
                  <Link href={`/disputes?invoiceId=${selected._id}`}>
                    Create a dispute letter from this invoice
                  </Link>
                  .
                </div>
              </div>
            )}
          </div>
        )}
      </Layout>
    </Protected>
  );
}
