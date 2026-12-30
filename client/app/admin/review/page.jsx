'use client';

import { useState } from 'react';
import { ClipboardCheck, Check, X, Eye } from 'lucide-react';
import Layout from '@/components/Layout';
import Protected from '@/components/Protected';
import StatusPill from '@/components/StatusPill';
import Pagination from '@/components/Pagination';
import { AssignmentSelect, FilterBar, SlaPill } from '@/components/OpsControls';
import { api } from '@/lib/api';
import { money, confidencePct } from '@/lib/format';
import { STAFF_ROLES, REVIEW_CONFIDENCE_THRESHOLD } from '@/lib/constants';
import { useApiData } from '@/hooks/useApiData';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';

const PAGE_SIZE = 50;

const statusOptions = [
  { value: 'unreviewed', label: 'Awaiting review' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'rejected', label: 'Rejected' },
];
const verdictOptions = [
  { value: 'overcharged', label: 'Overcharged' },
  { value: 'invalid', label: 'Invalid' },
  { value: 'ok', label: 'OK' },
  { value: 'skipped', label: 'Skipped' },
];
const slaOptions = [
  { value: 'overdue', label: 'Overdue' },
  { value: 'due_soon', label: 'Due soon' },
  { value: 'on_track', label: 'On track' },
];

export default function ReviewQueue() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('unreviewed');
  const [assignee, setAssignee] = useState('');
  const [sla, setSla] = useState('');
  const [verdict, setVerdict] = useState('');
  const [exporting, setExporting] = useState(false);
  const [notes, setNotes] = useState({});
  const [actionError, setActionError] = useState('');

  const q = useDebouncedValue(search);
  const params = {
    limit: PAGE_SIZE,
    skip: (page - 1) * PAGE_SIZE,
    q,
    status,
    assignee,
    sla,
    verdict,
  };

  const {
    data: items,
    meta,
    loading,
    error,
    reload,
  } = useApiData(() => api.getReviewQueue(params), [page, q, status, assignee, sla, verdict]);
  const { data: staff } = useApiData(() => api.getStaff(), []);

  const handleFilter = (setter) => (value) => {
    setPage(1);
    setter(value);
  };

  const review = async (id, reviewStatus) => {
    setActionError('');
    try {
      await api.reviewLine(id, { reviewStatus, reviewNote: notes[id] || '' });
      await reload();
    } catch (err) {
      setActionError(err.message);
    }
  };

  const assign = async (id, assignedTo) => {
    setActionError('');
    try {
      await api.assignReviewLine(id, assignedTo);
      await reload();
    } catch (err) {
      setActionError(err.message);
    }
  };

  const exportCsv = async () => {
    setExporting(true);
    setActionError('');
    try {
      await api.downloadReport('review-queue', { q, status, assignee, sla, verdict });
    } catch (err) {
      setActionError(err.message);
    } finally {
      setExporting(false);
    }
  };

  return (
    <Protected roles={STAFF_ROLES}>
      <Layout
        title="Review Queue"
        subtitle="Confirm or reject low-confidence flags before dispute letters go out"
      >
        <div className="alert info mb-16">
          <Eye size={16} />
          <div>
            <strong>Operator gate.</strong> Flags below{' '}
            {Math.round(REVIEW_CONFIDENCE_THRESHOLD * 100)}% confidence require human review.
            Confirming a flag makes it eligible for a dispute letter; rejecting removes it.
          </div>
        </div>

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
            <h3>Flagged lines</h3>
            <span className="pill amber">{meta?.total ?? (items || []).length} items</span>
          </div>

          <FilterBar
            search={search}
            onSearch={handleFilter(setSearch)}
            onExport={exportCsv}
            exporting={exporting}
            filters={[
              {
                key: 'status',
                label: 'All reviews',
                value: status,
                onChange: handleFilter(setStatus),
                options: statusOptions,
              },
              {
                key: 'verdict',
                label: 'All verdicts',
                value: verdict,
                onChange: handleFilter(setVerdict),
                options: verdictOptions,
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

          {loading && <div className="empty">Loading queue...</div>}
          {!loading && (!items || items.length === 0) && (
            <div className="empty">
              <ClipboardCheck size={30} style={{ margin: '0 auto 10px' }} />
              No flags match these filters.
            </div>
          )}

          {(items || []).map((item) => (
            <div key={item._id} className="review-row">
              <div className="review-detail">
                <div className="review-heading">
                  <span className="mono strong">
                    {item.invoiceRef?.invoiceNumber || item.invoice?.invoiceNumber || 'Invoice'}
                  </span>
                  <StatusPill value={item.verdict} />
                  <SlaPill sla={item.sla} />
                  <span
                    className={`text-sm ${item.confidence < REVIEW_CONFIDENCE_THRESHOLD ? 'text-indigo' : 'text-muted'}`}
                  >
                    Confidence: {confidencePct(item.confidence)}
                  </span>
                </div>
                <div className="text-sm text-slate">
                  {item.description} · {item.invoiceRef?.carrierName || 'N/A'} ·{' '}
                  {item.invoiceRef?.port || 'Unknown port'}
                </div>
                <div className="text-sm text-muted" style={{ marginTop: 6 }}>
                  {item.reason}
                </div>
                <div className="flex gap-16 text-sm" style={{ marginTop: 8 }}>
                  <span>
                    Billed <span className="num">{money(item.billedAmount)}</span>
                  </span>
                  <span>
                    Correct <span className="num">{money(item.correctAmount)}</span>
                  </span>
                  <span>
                    Recoverable{' '}
                    <span className="num strong text-indigo">
                      {money((item.billedAmount || 0) - (item.correctAmount || 0))}
                    </span>
                  </span>
                </div>
              </div>

              <div className="review-actions">
                <div className="text-sm text-muted" style={{ marginBottom: 6 }}>
                  Owner
                </div>
                <AssignmentSelect
                  value={item.assignedTo?._id || item.assignedTo}
                  staff={staff}
                  disabled={loading}
                  onChange={(value) => assign(item._id, value)}
                />
                <input
                  className="form-control"
                  style={{ marginTop: 8 }}
                  aria-label={`Review note for ${item._id}`}
                  placeholder="Review note (optional)"
                  value={notes[item._id] || ''}
                  onChange={(event) => setNotes({ ...notes, [item._id]: event.target.value })}
                />
                <div className="flex gap-8" style={{ marginTop: 8 }}>
                  <button
                    className="btn btn-primary btn-sm"
                    onClick={() => review(item._id, 'confirmed')}
                  >
                    <Check size={12} /> Confirm
                  </button>
                  <button
                    className="btn btn-outline btn-sm"
                    onClick={() => review(item._id, 'rejected')}
                  >
                    <X size={12} /> Reject
                  </button>
                </div>
              </div>
            </div>
          ))}
          <Pagination meta={meta} onPage={setPage} disabled={loading} />
        </div>
      </Layout>
    </Protected>
  );
}
