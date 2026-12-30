const mongoose = require('mongoose');
const User = require('../models/User');
const Company = require('../models/Company');
const Contract = require('../models/Contract');
const Invoice = require('../models/Invoice');
const InvoiceLine = require('../models/InvoiceLine');
const Dispute = require('../models/Dispute');
const Recovery = require('../models/Recovery');
const AuditJob = require('../models/AuditJob');
const AuditLog = require('../models/AuditLog');
const config = require('../config/env');
const { ROLES, STAFF_ROLES } = require('../config/constants');
const { round2 } = require('../utils/round');
const { isFlagged, syncReviewStatus } = require('../utils/domain');
const { withWriteSession } = require('../utils/writeSession');
const { parsePagination } = require('../utils/pagination');
const { slaFor, isSlaActive, textRegex, toCsv, fileNameStamp } = require('../utils/ops');

const MAX_SCAN = 2000;

const logAction = async (req, action, extra = {}) => {
  try {
    await AuditLog.create({
      actor: req.user._id,
      action,
      company: extra.company || req.user.company || null,
      targetId: extra.targetId || null,
      details: extra.details || {},
    });
  } catch (error) {
    console.error('Audit log write failed:', error.message);
  }
};

const resolveAssignee = async (value) => {
  if (value === null || value === undefined || value === '') return null;
  if (!mongoose.isValidObjectId(value)) {
    const error = new Error('Invalid assignee ID');
    error.statusCode = 400;
    throw error;
  }
  const user = await User.findById(value);
  if (!user || !STAFF_ROLES.includes(user.role) || !user.isActive) {
    const error = new Error('Assignee must be an active operator or admin');
    error.statusCode = 400;
    throw error;
  }
  return user._id;
};

const sliceWithSla = (type, rows, query) => {
  const now = new Date();
  const annotated = rows.map((doc) => {
    const plain = typeof doc.toObject === 'function' ? doc.toObject() : { ...doc };
    return { ...plain, sla: slaFor(type, plain, now) };
  });
  const filtered =
    query.sla && query.sla !== 'all'
      ? annotated.filter((row) => row.sla.state === query.sla)
      : annotated;
  const total = filtered.length;
  const { limit, skip, meta } = parsePagination(query);
  return { items: filtered.slice(skip, skip + limit), total, meta: meta(total) };
};

const buildInvoiceLineTextFilter = async (q) => {
  const rx = textRegex(q);
  if (!rx) return {};
  const invoices = await Invoice.find({
    $or: [{ invoiceNumber: rx }, { carrierName: rx }, { port: rx }, { containerNumber: rx }],
  }).select('_id');
  return {
    $or: [
      { description: rx },
      { reason: rx },
      { invoice: { $in: invoices.map((invoice) => invoice._id) } },
    ],
  };
};

const buildInvoiceFilter = (query) => {
  const filter = {};
  const rx = textRegex(query.q);
  if (rx) {
    filter.$or = [
      { invoiceNumber: rx },
      { carrierName: rx },
      { port: rx },
      { containerNumber: rx },
    ];
  }
  if (query.status) filter.auditStatus = query.status;
  if (query.company && mongoose.isValidObjectId(query.company)) filter.company = query.company;
  if (query.assignee === 'unassigned') filter.assignedTo = null;
  else if (query.assignee && mongoose.isValidObjectId(query.assignee)) {
    filter.assignedTo = query.assignee;
  }
  return filter;
};

const buildDisputeFilter = async (query) => {
  const filter = {};
  if (query.status) filter.status = query.status;
  if (query.company && mongoose.isValidObjectId(query.company)) filter.company = query.company;
  if (query.assignee === 'unassigned') filter.assignedTo = null;
  else if (query.assignee && mongoose.isValidObjectId(query.assignee)) {
    filter.assignedTo = query.assignee;
  }
  const rx = textRegex(query.q);
  if (rx) {
    const invoices = await Invoice.find({
      $or: [{ invoiceNumber: rx }, { carrierName: rx }, { port: rx }, { containerNumber: rx }],
    }).select('_id');
    filter.$or = [{ notes: rx }, { invoice: { $in: invoices.map((invoice) => invoice._id) } }];
  }
  return filter;
};

const buildLineFilter = async (query) => {
  const { status = 'unreviewed', invoiceId } = query;
  const filter = { operatorDecision: status === 'unreviewed' ? null : status };
  if (invoiceId) filter.invoice = invoiceId;
  if (query.assignee === 'unassigned') filter.assignedTo = null;
  else if (query.assignee && mongoose.isValidObjectId(query.assignee)) {
    filter.assignedTo = query.assignee;
  }
  if (query.verdict) filter.verdict = query.verdict;
  const textFilter = await buildInvoiceLineTextFilter(query.q);
  Object.assign(filter, textFilter);
  return filter;
};

const loadInvoices = async (query) => {
  const filter = buildInvoiceFilter(query);
  const rows = await Invoice.find(filter)
    .populate('company', 'name')
    .populate('contract', 'carrierName port')
    .populate('assignedTo', 'name email role')
    .sort({ createdAt: -1 })
    .limit(MAX_SCAN);
  return sliceWithSla('invoice', rows, query);
};

const loadDisputes = async (query) => {
  const filter = await buildDisputeFilter(query);
  const rows = await Dispute.find(filter)
    .populate('company', 'name')
    .populate('invoice', 'invoiceNumber carrierName containerNumber')
    .populate('assignedTo', 'name email role')
    .sort({ createdAt: -1 })
    .limit(MAX_SCAN);
  return sliceWithSla('dispute', rows, query);
};

const loadReviewQueue = async (query) => {
  const filter = await buildLineFilter(query);
  const rows = await InvoiceLine.find(filter)
    .populate({
      path: 'invoice',
      select: 'invoiceNumber carrierName port containerNumber company',
      populate: { path: 'company', select: 'name' },
    })
    .populate('assignedTo', 'name email role')
    .populate('operatorReviewedBy', 'name email')
    .sort({ confidence: 1, createdAt: -1 })
    .limit(MAX_SCAN);
  return sliceWithSla('review', rows, query);
};

const loadRecoveries = async (query) => {
  const rx = textRegex(query.q);
  const filter = {};
  if (rx) {
    const disputes = await Dispute.find({ notes: rx }).select('_id');
    filter.$or = [{ notes: rx }, { dispute: { $in: disputes.map((item) => item._id) } }];
  }
  return Recovery.find(filter)
    .populate({
      path: 'dispute',
      select: 'invoice status disputedAmount',
      populate: { path: 'invoice', select: 'invoiceNumber carrierName' },
    })
    .populate('company', 'name')
    .sort({ createdAt: -1 })
    .limit(MAX_SCAN);
};

const loadAuditLogs = async (query) => {
  const filter = {};
  const rx = textRegex(query.q);
  if (rx) {
    const actors = await User.find({ $or: [{ name: rx }, { email: rx }] }).select('_id');
    filter.$or = [
      { action: rx },
      { 'details.note': rx },
      { actor: { $in: actors.map((actor) => actor._id) } },
    ];
  }
  if (query.action) filter.action = query.action;
  if (query.actor && mongoose.isValidObjectId(query.actor)) filter.actor = query.actor;
  if (query.company && mongoose.isValidObjectId(query.company)) filter.company = query.company;
  return AuditLog.find(filter)
    .populate('actor', 'name email role')
    .populate('company', 'name')
    .sort({ createdAt: -1 })
    .limit(MAX_SCAN);
};

/** Platform-wide statistics for the admin overview. */
const getStats = async (req, res) => {
  const [companyCount, users, invoices, disputes, recoveries, lines] = await Promise.all([
    Company.countDocuments(),
    User.find().select('role'),
    Invoice.find(),
    Dispute.find(),
    Recovery.find(),
    InvoiceLine.find(),
  ]);

  const totalBilled = round2(
    invoices.reduce((sum, invoice) => sum + (invoice.totalBilled || 0), 0),
  );
  const flaggedAmount = round2(
    lines
      .filter(isFlagged)
      .reduce((sum, line) => sum + ((line.billedAmount || 0) - (line.correctAmount || 0)), 0),
  );
  const recoveredAmount = round2(recoveries.reduce((sum, item) => sum + (item.amount || 0), 0));
  const fees = round2(recoveries.reduce((sum, item) => sum + (item.feeAmount || 0), 0));

  const staleInvoices = invoices.filter((invoice) => isSlaActive('invoice', invoice));
  const staleDisputes = disputes.filter((dispute) => isSlaActive('dispute', dispute));
  const staleLines = lines.filter((line) => isSlaActive('review', line));
  const slaItems = [
    ...staleInvoices.map((doc) => slaFor('invoice', doc)),
    ...staleDisputes.map((doc) => slaFor('dispute', doc)),
    ...staleLines.map((doc) => slaFor('review', doc)),
  ];

  res.json({
    success: true,
    data: {
      users: {
        total: users.length,
        operators: users.filter((user) => user.role === ROLES.OPERATOR).length,
        admins: users.filter((user) => user.role === ROLES.ADMIN).length,
      },
      companies: companyCount,
      invoices: {
        total: invoices.length,
        audited: invoices.filter((invoice) => invoice.auditStatus === 'audited').length,
        pending: invoices.filter((invoice) => invoice.auditStatus === 'pending').length,
        totalBilled,
      },
      flags: { total: lines.filter(isFlagged).length, flaggedAmount },
      disputes: {
        total: disputes.length,
        draft: disputes.filter((dispute) => dispute.status === 'draft').length,
        active: disputes.filter((dispute) => ['sent', 'under_review'].includes(dispute.status))
          .length,
        won: disputes.filter((dispute) => dispute.status === 'won').length,
        lost: disputes.filter((dispute) => dispute.status === 'lost').length,
      },
      recoveries: { total: recoveries.length, recoveredAmount, fees },
      ops: {
        overdue: slaItems.filter((item) => item.state === 'overdue').length,
        dueSoon: slaItems.filter((item) => item.state === 'due_soon').length,
        unassigned:
          staleInvoices.filter((doc) => !doc.assignedTo).length +
          staleDisputes.filter((doc) => !doc.assignedTo).length +
          staleLines.filter((doc) => !doc.assignedTo).length,
      },
    },
  });
};

/** Paginated operator review queue (unreviewed flags first). */
const getReviewQueue = async (req, res) => {
  const { items, total, meta } = await loadReviewQueue(req.query);
  res.json({
    success: true,
    count: items.length,
    total,
    page: meta.page,
    pages: meta.pages,
    meta,
    data: items,
  });
};

/** Review a single flagged line. */
const reviewLine = async (req, res) => {
  const { reviewStatus, reviewNote, correctAmount, verdict } = req.body;
  const line = await InvoiceLine.findById(req.params.id);
  if (!line) return res.status(404).json({ success: false, message: 'Line not found' });

  line.operatorDecision = reviewStatus || 'confirmed';
  line.operatorReviewedBy = req.user._id;
  line.operatorReviewedAt = new Date();
  if (!line.assignedTo) line.assignedTo = req.user._id;
  syncReviewStatus(line);
  if (reviewNote !== undefined) line.reviewNote = reviewNote;
  if (correctAmount !== undefined) line.correctAmount = correctAmount;
  if (verdict !== undefined) line.verdict = verdict;
  await line.save();

  await logAction(req, 'review.line', {
    targetId: line._id,
    company: line.invoice?.company,
    details: { reviewStatus: line.operatorDecision, reviewNote: line.reviewNote || '' },
  });

  return res.json({ success: true, data: line });
};

const assignReviewLine = async (req, res) => {
  const assignedTo = await resolveAssignee(req.body.assignedTo);
  const line = await InvoiceLine.findByIdAndUpdate(
    req.params.id,
    { assignedTo },
    { new: true },
  ).populate('assignedTo', 'name email role');
  if (!line) return res.status(404).json({ success: false, message: 'Line not found' });

  await logAction(req, 'review.assign', {
    targetId: line._id,
    details: { assignedTo: assignedTo ? String(assignedTo) : null },
  });
  return res.json({ success: true, data: line });
};

/** Staff roster for assignment dropdowns. */
const listStaff = async (req, res) => {
  const staff = await User.find({ role: { $in: STAFF_ROLES }, isActive: true })
    .select('name email role')
    .sort({ name: 1 });
  res.json({ success: true, count: staff.length, data: staff });
};

const loadUsers = async (query) => {
  const filter = {};
  const rx = textRegex(query.q);
  if (rx) filter.$or = [{ name: rx }, { email: rx }];
  if (query.role) filter.role = query.role;
  if (query.isActive === 'true' || query.isActive === 'false') {
    filter.isActive = query.isActive === 'true';
  }
  const { limit, skip, meta } = parsePagination(query);
  const [users, total] = await Promise.all([
    User.find(filter)
      .populate('company', 'name plan')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    User.countDocuments(filter),
  ]);
  return { users, total, meta: meta(total) };
};

/** User directory with search and role filters. */
const listUsers = async (req, res) => {
  const { users, total, meta } = await loadUsers(req.query);
  res.json({ success: true, count: users.length, total, meta, data: users });
};

/** Create a staff or customer account from the admin panel. */
const createUser = async (req, res) => {
  const { name, email, password, role = ROLES.USER, companyName } = req.body;
  const existing = await User.findOne({ email });
  if (existing) {
    return res.status(400).json({ success: false, message: 'Email already registered' });
  }

  const company =
    req.body.company || (companyName ? await Company.create({ name: companyName, email }) : null);
  try {
    const user = await User.create({
      name,
      email,
      password,
      role,
      company: company ? company._id : undefined,
    });
    await logAction(req, 'user.create', {
      targetId: user._id,
      company: company ? company._id : null,
      details: { name: user.name, email: user.email, role: user.role },
    });
    return res.status(201).json({ success: true, data: user });
  } catch (error) {
    if (company && !req.body.company) await Company.deleteOne({ _id: company._id });
    if (error.code === 11000) {
      return res.status(400).json({ success: false, message: 'Email already registered' });
    }
    throw error;
  }
};

const updateUser = async (req, res) => {
  const update = {};
  if (req.body.role !== undefined) update.role = req.body.role;
  if (req.body.isActive !== undefined) update.isActive = req.body.isActive;
  if (req.body.name !== undefined) update.name = req.body.name;

  // Prevent an admin from locking themselves out by demoting/deactivating self.
  if (String(req.user._id) === req.params.id) {
    if (update.role && update.role !== ROLES.ADMIN) {
      return res
        .status(400)
        .json({ success: false, message: 'You cannot demote your own account' });
    }
    if (update.isActive === false) {
      return res
        .status(400)
        .json({ success: false, message: 'You cannot deactivate your own account' });
    }
  }

  const user = await User.findByIdAndUpdate(req.params.id, update, {
    new: true,
    runValidators: true,
  }).populate('company', 'name');

  if (!user) return res.status(404).json({ success: false, message: 'User not found' });
  await logAction(req, 'user.update', {
    targetId: user._id,
    company: user.company?._id,
    details: update,
  });
  return res.json({ success: true, data: user });
};

/** Admin password reset for team members locked out of their account. */
const resetUserPassword = async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) return res.status(404).json({ success: false, message: 'User not found' });

  user.password = req.body.password;
  await user.save();

  await logAction(req, 'user.password_reset', {
    targetId: user._id,
    company: user.company,
    details: { email: user.email },
  });
  return res.json({ success: true, message: 'Password updated' });
};

const deleteUser = async (req, res) => {
  if (String(req.user._id) === req.params.id) {
    return res.status(400).json({ success: false, message: 'You cannot delete your own account' });
  }
  const user = await User.findByIdAndDelete(req.params.id);
  if (!user) return res.status(404).json({ success: false, message: 'User not found' });
  await logAction(req, 'user.delete', {
    targetId: user._id,
    company: user.company,
    details: { email: user.email },
  });
  return res.json({ success: true, message: 'User deleted' });
};

/** Delete a tenant and its workspace data (admin only). */
const deleteCompany = async (req, res) => {
  if (String(req.user.company) === req.params.id) {
    return res.status(400).json({ success: false, message: 'You cannot delete your own company' });
  }

  try {
    await withWriteSession(async (session) => {
      const options = session ? { session } : {};
      const findById = (id) => {
        const query = Company.findById(id);
        return session ? query.session(session) : query;
      };
      const deleteMany = (model, filter) => model.deleteMany(filter, options);

      const company = await findById(req.params.id);
      if (!company) {
        const error = new Error('Company not found');
        error.statusCode = 404;
        throw error;
      }

      const invoiceQuery = Invoice.find({ company: company._id }).select('_id');
      const invoices = await (session ? invoiceQuery.session(session) : invoiceQuery);
      const invoiceIds = invoices.map((invoice) => invoice._id);

      const deleted = {
        users: (await deleteMany(User, { company: company._id })).deletedCount ?? 0,
        contracts: (await deleteMany(Contract, { company: company._id })).deletedCount ?? 0,
        disputes: (await deleteMany(Dispute, { company: company._id })).deletedCount ?? 0,
        recoveries: (await deleteMany(Recovery, { company: company._id })).deletedCount ?? 0,
        invoiceLines:
          (await deleteMany(InvoiceLine, { invoice: { $in: invoiceIds } })).deletedCount ?? 0,
        auditJobs: (await deleteMany(AuditJob, { invoice: { $in: invoiceIds } })).deletedCount ?? 0,
        invoices: (await deleteMany(Invoice, { company: company._id })).deletedCount ?? 0,
      };

      await Company.findByIdAndDelete(company._id, options);
      await AuditLog.create(
        [
          {
            actor: req.user._id,
            action: 'company.delete',
            company: company._id,
            targetId: company._id,
            details: { companyName: company.name, deleted },
          },
        ],
        options,
      );
    });

    return res.json({ success: true, message: 'Company and workspace data deleted' });
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({ success: false, message: error.message });
    }
    throw error;
  }
};

/** Platform-wide invoice oversight. */
const allInvoices = async (req, res) => {
  const { items, total, meta } = await loadInvoices(req.query);
  const summaryRows = await Invoice.aggregate([
    {
      $group: {
        _id: null,
        totalBilled: { $sum: '$totalBilled' },
        audited: {
          $sum: { $cond: [{ $eq: ['$auditStatus', 'audited'] }, 1, 0] },
        },
      },
    },
  ]);
  const summary = summaryRows[0] || { totalBilled: 0, audited: 0 };
  res.json({
    success: true,
    count: items.length,
    total,
    meta: {
      ...meta,
      summary: {
        totalBilled: round2(summary.totalBilled || 0),
        audited: summary.audited || 0,
      },
    },
    data: items,
  });
};

const assignInvoice = async (req, res) => {
  const assignedTo = await resolveAssignee(req.body.assignedTo);
  const invoice = await Invoice.findByIdAndUpdate(req.params.id, { assignedTo }, { new: true })
    .populate('company', 'name')
    .populate('assignedTo', 'name email role');
  if (!invoice) return res.status(404).json({ success: false, message: 'Invoice not found' });

  await logAction(req, 'invoice.assign', {
    targetId: invoice._id,
    company: invoice.company?._id,
    details: { assignedTo: assignedTo ? String(assignedTo) : null },
  });
  return res.json({ success: true, data: invoice });
};

/** Platform-wide dispute oversight. */
const allDisputes = async (req, res) => {
  const { items, total, meta } = await loadDisputes(req.query);
  res.json({ success: true, count: items.length, total, meta, data: items });
};

const assignDispute = async (req, res) => {
  const assignedTo = await resolveAssignee(req.body.assignedTo);
  const dispute = await Dispute.findByIdAndUpdate(req.params.id, { assignedTo }, { new: true })
    .populate('company', 'name')
    .populate('assignedTo', 'name email role');
  if (!dispute) return res.status(404).json({ success: false, message: 'Dispute not found' });

  await logAction(req, 'dispute.assign', {
    targetId: dispute._id,
    company: dispute.company?._id,
    details: { assignedTo: assignedTo ? String(assignedTo) : null },
  });
  return res.json({ success: true, data: dispute });
};

/** Needs attention view with SLA and ownership gaps. */
const getAttention = async (req, res) => {
  const all = await getAttentionRaw({});
  const items = all.items;
  const summary = {
    overdue: items.filter((item) => item.sla.state === 'overdue').length,
    dueSoon: items.filter((item) => item.sla.state === 'due_soon').length,
    unassigned: items.filter((item) => !item.assignedTo).length,
    total: items.length,
  };
  const bucket = req.query.bucket;
  const filtered =
    bucket === 'overdue'
      ? items.filter((item) => item.sla.state === 'overdue')
      : bucket === 'due_soon'
        ? items.filter((item) => item.sla.state === 'due_soon')
        : bucket === 'unassigned'
          ? items.filter((item) => !item.assignedTo)
          : items;

  res.json({ success: true, count: filtered.length, data: { summary, items: filtered } });
};

/** Activity and audit trail. */
const getAuditLogs = async (req, res) => {
  const rows = await loadAuditLogs(req.query);
  const { limit, skip, meta } = parsePagination(req.query);
  const sliced = rows.slice(skip, skip + limit);
  res.json({
    success: true,
    count: sliced.length,
    total: rows.length,
    meta: meta(rows.length),
    data: sliced.map((row) => (typeof row.toObject === 'function' ? row.toObject() : row)),
  });
};

/** CSV exports for reports and per-view download buttons. */
const exportReport = async (req, res) => {
  const type = String(req.query.type || 'invoices');
  let columns = [];
  let rows = [];

  if (type === 'invoices') {
    const { items } = await loadInvoices({ ...req.query, limit: MAX_SCAN });
    columns = [
      { label: 'Invoice #', value: (r) => r.invoiceNumber },
      { label: 'Company', value: (r) => r.company?.name },
      { label: 'Carrier', value: (r) => r.carrierName },
      { label: 'Port', value: (r) => r.port },
      { label: 'Billed', value: (r) => r.totalBilled },
      { label: 'Status', value: (r) => r.auditStatus },
      { label: 'SLA', value: (r) => r.sla?.state },
      { label: 'Assigned to', value: (r) => r.assignedTo?.name || '' },
      { label: 'Created', value: (r) => r.createdAt },
    ];
    rows = items;
  } else if (type === 'disputes') {
    const { items } = await loadDisputes({ ...req.query, limit: MAX_SCAN });
    columns = [
      { label: 'Invoice #', value: (r) => r.invoice?.invoiceNumber },
      { label: 'Company', value: (r) => r.company?.name },
      { label: 'Status', value: (r) => r.status },
      { label: 'Disputed amount', value: (r) => r.disputedAmount },
      { label: 'SLA', value: (r) => r.sla?.state },
      { label: 'Assigned to', value: (r) => r.assignedTo?.name || '' },
      { label: 'Response due', value: (r) => r.responseDueDate },
      { label: 'Created', value: (r) => r.createdAt },
    ];
    rows = items;
  } else if (type === 'review-queue') {
    const { items } = await loadReviewQueue({ ...req.query, limit: MAX_SCAN });
    columns = [
      { label: 'Invoice #', value: (r) => r.invoice?.invoiceNumber },
      { label: 'Carrier', value: (r) => r.invoice?.carrierName },
      { label: 'Description', value: (r) => r.description },
      { label: 'Billed', value: (r) => r.billedAmount },
      { label: 'Correct', value: (r) => r.correctAmount },
      { label: 'Confidence', value: (r) => r.confidence },
      { label: 'Verdict', value: (r) => r.verdict },
      { label: 'Reason', value: (r) => r.reason },
      { label: 'SLA', value: (r) => r.sla?.state },
      { label: 'Assigned to', value: (r) => r.assignedTo?.name || '' },
    ];
    rows = items;
  } else if (type === 'recoveries') {
    rows = await loadRecoveries(req.query);
    columns = [
      { label: 'Amount', value: (r) => r.amount },
      { label: 'Fee %', value: (r) => r.feePct },
      { label: 'Fee amount', value: (r) => r.feeAmount },
      { label: 'Company', value: (r) => r.company?.name },
      { label: 'Invoice #', value: (r) => r.dispute?.invoice?.invoiceNumber },
      { label: 'Billing status', value: (r) => r.billingStatus },
      { label: 'Recovered at', value: (r) => r.recoveredAt },
    ];
  } else if (type === 'audit-logs') {
    rows = await loadAuditLogs(req.query);
    columns = [
      { label: 'Time', value: (r) => r.createdAt },
      { label: 'Actor', value: (r) => r.actor?.name || '' },
      { label: 'Email', value: (r) => r.actor?.email || '' },
      { label: 'Action', value: (r) => r.action },
      { label: 'Company', value: (r) => r.company?.name || '' },
      { label: 'Target', value: (r) => r.targetId },
      { label: 'Details', value: (r) => JSON.stringify(r.details || {}) },
    ];
  } else if (type === 'attention') {
    const attention = await getAttentionRaw(req.query);
    rows = attention.items;
    columns = [
      { label: 'Type', value: (r) => r.type },
      { label: 'Reference', value: (r) => r.title },
      { label: 'Company', value: (r) => r.company },
      { label: 'Detail', value: (r) => r.subtitle },
      { label: 'Amount', value: (r) => r.amount },
      { label: 'SLA', value: (r) => r.sla.state },
      { label: 'Due at', value: (r) => r.sla.dueAt },
      { label: 'Assigned to', value: (r) => r.assignedTo?.name || '' },
    ];
  } else if (type === 'users') {
    rows = (await loadUsers({ ...req.query, limit: MAX_SCAN })).users;
    columns = [
      { label: 'Name', value: (r) => r.name },
      { label: 'Email', value: (r) => r.email },
      { label: 'Role', value: (r) => r.role },
      { label: 'Company', value: (r) => r.company?.name },
      { label: 'Active', value: (r) => r.isActive },
      { label: 'Last login', value: (r) => r.lastLogin },
    ];
  } else {
    return res.status(400).json({ success: false, message: 'Unknown report type' });
  }

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="freightguard-${type}-${fileNameStamp()}.csv"`,
  );
  return res.send('\ufeff' + toCsv(columns, rows));
};

/** Fee configuration shown in the admin settings screen. */
const getSettings = async (req, res) => {
  const { limit, skip, meta } = parsePagination(req.query, 200);
  const [companies, total] = await Promise.all([
    Company.find().select('name feePct plan').sort({ name: 1 }).skip(skip).limit(limit),
    Company.countDocuments(),
  ]);
  res.json({
    success: true,
    meta: meta(total),
    data: {
      defaultFeePct: config.defaultFeePct,
      staffRoles: STAFF_ROLES,
      companies: companies.map((company) => ({
        id: company._id,
        name: company.name,
        feePct: company.feePct,
        plan: company.plan,
      })),
    },
  });
};

module.exports = {
  getStats,
  getReviewQueue,
  reviewLine,
  assignReviewLine,
  listStaff,
  listUsers,
  createUser,
  updateUser,
  resetUserPassword,
  deleteUser,
  deleteCompany,
  allInvoices,
  assignInvoice,
  allDisputes,
  assignDispute,
  getAttention,
  getAuditLogs,
  exportReport,
  getSettings,
};

/** Internal helper shared by getAttention and exportReport. */
async function getAttentionRaw(query = {}) {
  const [invoices, disputes, lines] = await Promise.all([
    Invoice.find({ auditStatus: { $in: ['pending', 'processing', 'failed'] } })
      .populate('company', 'name')
      .populate('assignedTo', 'name email')
      .limit(MAX_SCAN),
    Dispute.find({ status: { $in: ['sent', 'under_review'] } })
      .populate({ path: 'invoice', select: 'invoiceNumber carrierName' })
      .populate('company', 'name')
      .populate('assignedTo', 'name email')
      .limit(MAX_SCAN),
    InvoiceLine.find({ operatorDecision: null, customerDecision: null })
      .populate({
        path: 'invoice',
        select: 'invoiceNumber carrierName port company',
        populate: { path: 'company', select: 'name' },
      })
      .populate('assignedTo', 'name email')
      .limit(MAX_SCAN),
  ]);

  const now = new Date();
  const items = [
    ...lines.map((line) => ({
      type: 'review',
      id: line._id,
      title: line.invoice?.invoiceNumber || 'Invoice flag',
      subtitle: line.description || line.reason || 'Flag awaiting operator review',
      company: line.invoice?.company?.name || 'Unknown company',
      amount: round2((line.billedAmount || 0) - (line.correctAmount || 0)),
      assignedTo: line.assignedTo || null,
      sla: slaFor('review', line, now),
      href: '/admin/review',
    })),
    ...invoices.map((invoice) => ({
      type: 'invoice',
      id: invoice._id,
      title: invoice.invoiceNumber,
      subtitle: `${invoice.carrierName} · ${invoice.auditStatus} audit`,
      company: invoice.company?.name || 'Unknown company',
      amount: round2(invoice.totalBilled || 0),
      assignedTo: invoice.assignedTo || null,
      sla: slaFor('invoice', invoice, now),
      href: '/admin/invoices',
    })),
    ...disputes.map((dispute) => ({
      type: 'dispute',
      id: dispute._id,
      title: dispute.invoice?.invoiceNumber || 'Dispute',
      subtitle: `${dispute.status.replace('_', ' ')} dispute`,
      company: dispute.company?.name || 'Unknown company',
      amount: round2(dispute.disputedAmount || 0),
      assignedTo: dispute.assignedTo || null,
      sla: slaFor('dispute', dispute, now),
      href: '/admin/disputes',
    })),
  ].sort((a, b) => (a.sla.hoursLeft ?? 999999) - (b.sla.hoursLeft ?? 999999));

  const bucket = query.bucket;
  const filtered =
    bucket === 'overdue'
      ? items.filter((item) => item.sla.state === 'overdue')
      : bucket === 'due_soon'
        ? items.filter((item) => item.sla.state === 'due_soon')
        : bucket === 'unassigned'
          ? items.filter((item) => !item.assignedTo)
          : items;

  return { items: filtered, total: items.length };
}
