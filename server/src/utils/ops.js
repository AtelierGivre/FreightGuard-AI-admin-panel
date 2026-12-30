/** Shared operations helpers: text search, SLA state, and CSV export. */

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

const SLA_HOURS = Object.freeze({
  review: { overdue: 24, soon: 12 },
  invoice: { overdue: 48, soon: 24 },
  dispute: { overdue: 24 * 7, soon: 24 * 5 },
});

const escapeRegex = (value = '') => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const textRegex = (value) => {
  const trimmed = String(value || '').trim();
  return trimmed ? new RegExp(escapeRegex(trimmed), 'i') : null;
};

/** Due date for an operations item based on its type and timestamps. */
const dueDateFor = (type, doc) => {
  const created = doc.createdAt ? new Date(doc.createdAt) : new Date();
  if (type === 'review') return new Date(created.getTime() + SLA_HOURS.review.overdue * HOUR);
  if (type === 'invoice') return new Date(created.getTime() + SLA_HOURS.invoice.overdue * HOUR);
  if (type === 'dispute') {
    if (doc.responseDueDate) return new Date(doc.responseDueDate);
    const start = doc.sentAt ? new Date(doc.sentAt) : created;
    return new Date(start.getTime() + SLA_HOURS.dispute.overdue * HOUR);
  }
  return null;
};

/**
 * Classify an item as overdue, due soon, or on track.
 * `dueSoon` means due within one day (reviews within 6 hours).
 */
const slaFor = (type, doc, now = new Date()) => {
  const dueAt = dueDateFor(type, doc);
  if (!dueAt) return { state: 'on_track', dueAt: null, hoursLeft: null };
  const hoursLeft = Math.round((dueAt.getTime() - now.getTime()) / HOUR);
  const soonWindow = type === 'review' ? 6 : 24;
  const state = hoursLeft < 0 ? 'overdue' : hoursLeft <= soonWindow ? 'due_soon' : 'on_track';
  return { state, dueAt, hoursLeft };
};

const isSlaActive = (type, doc) => {
  if (type === 'review') return doc.operatorDecision == null && doc.customerDecision == null;
  if (type === 'invoice') return ['pending', 'processing', 'failed'].includes(doc.auditStatus);
  if (type === 'dispute') return ['sent', 'under_review'].includes(doc.status);
  return false;
};

const csvCell = (value) => {
  if (value === undefined || value === null) return '';
  const text = typeof value === 'object' ? JSON.stringify(value) : String(value);
  return `"${text.replace(/"/g, '""')}"`;
};

const toCsv = (columns, rows) =>
  [
    columns.map((column) => csvCell(column.label)).join(','),
    ...rows.map((row) => columns.map((column) => csvCell(column.value(row))).join(',')),
  ].join('\r\n');

const fileNameStamp = () => new Date().toISOString().slice(0, 10);

module.exports = {
  DAY,
  HOUR,
  SLA_HOURS,
  escapeRegex,
  textRegex,
  dueDateFor,
  slaFor,
  isSlaActive,
  csvCell,
  toCsv,
  fileNameStamp,
};
