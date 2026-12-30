const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const { slaFor, toCsv, isSlaActive } = require('../utils/ops');
const controller = require('../controllers/adminController');
const User = require('../models/User');
const Invoice = require('../models/Invoice');
const InvoiceLine = require('../models/InvoiceLine');
const Dispute = require('../models/Dispute');
const AuditLog = require('../models/AuditLog');

const withStubs = async (stubs, fn) => {
  const originals = stubs.map(([model, key]) => [model, key, model[key]]);
  stubs.forEach(([model, key, value]) => {
    model[key] = value;
  });
  try {
    return await fn();
  } finally {
    originals.forEach(([model, key, value]) => {
      model[key] = value;
    });
  }
};

test('SLA states classify overdue, due soon and on track work', () => {
  const now = new Date('2026-12-30T12:00:00.000Z');
  const created = new Date(now.getTime() - 25 * 60 * 60 * 1000);
  assert.equal(slaFor('review', { createdAt: created }, now).state, 'overdue');
  assert.equal(
    slaFor('review', { createdAt: new Date(now.getTime() - 20 * 60 * 60 * 1000) }, now).state,
    'due_soon',
  );
  assert.equal(
    slaFor('review', { createdAt: new Date(now.getTime() - 60 * 60 * 1000) }, now).state,
    'on_track',
  );
  assert.equal(isSlaActive('invoice', { auditStatus: 'pending' }), true);
  assert.equal(isSlaActive('invoice', { auditStatus: 'audited' }), false);
  assert.equal(isSlaActive('dispute', { status: 'sent' }), true);
  assert.equal(
    isSlaActive('review', { operatorDecision: 'confirmed', customerDecision: null }),
    false,
  );
});

test('CSV export escapes quotes and commas', () => {
  const csv = toCsv(
    [
      { label: 'Name', value: (r) => r.name },
      { label: 'Note', value: (r) => r.note },
    ],
    [{ name: 'A, B', note: 'said "yes"' }],
  );
  assert.equal(csv, '"Name","Note"\r\n"A, B","said ""yes"""');
});

test('invoice assignment rejects non staff and logs successful changes', async () => {
  const staffId = new mongoose.Types.ObjectId();
  const invoiceId = new mongoose.Types.ObjectId();
  let loggedAction = null;

  const res = {
    status(code) {
      this.code = code;
      return this;
    },
    json(payload) {
      this.payload = payload;
      return this;
    },
  };

  await withStubs(
    [
      [User, 'findById', async () => ({ _id: staffId, role: 'operator', isActive: true })],
      [
        Invoice,
        'findByIdAndUpdate',
        () => ({
          populate() {
            return this;
          },
          then(resolve) {
            return Promise.resolve({
              _id: invoiceId,
              assignedTo: staffId,
              company: { _id: 'co-1' },
            }).then(resolve);
          },
        }),
      ],
      [
        AuditLog,
        'create',
        async (doc) => {
          loggedAction = doc.action;
        },
      ],
    ],
    async () => {
      await controller.assignInvoice(
        {
          user: { _id: new mongoose.Types.ObjectId(), company: 'co-1' },
          params: { id: String(invoiceId) },
          body: { assignedTo: String(staffId) },
        },
        res,
      );
    },
  );

  assert.equal(res.payload.success, true);
  assert.equal(loggedAction, 'invoice.assign');

  await withStubs(
    [[User, 'findById', async () => ({ _id: staffId, role: 'user', isActive: true })]],
    async () => {
      await assert.rejects(
        () =>
          controller.assignInvoice(
            {
              user: { _id: new mongoose.Types.ObjectId() },
              params: { id: String(invoiceId) },
              body: { assignedTo: String(staffId) },
            },
            res,
          ),
        (error) => error.statusCode === 400,
      );
    },
  );
});

test('allInvoices returns paginated SLA data with a summary', async () => {
  const chain = (result) => ({
    populate() {
      return this;
    },
    sort() {
      return this;
    },
    limit() {
      return this;
    },
    skip() {
      return this;
    },
    then(resolve) {
      return Promise.resolve(result).then(resolve);
    },
  });

  const invoice = {
    _id: 'inv-1',
    invoiceNumber: 'INV-1',
    totalBilled: 250,
    auditStatus: 'audited',
    createdAt: new Date(),
  };

  await withStubs(
    [
      [Invoice, 'find', () => chain([invoice])],
      [Invoice, 'aggregate', async () => [{ totalBilled: 250, audited: 1 }]],
    ],
    async () => {
      const res = {
        json(payload) {
          this.payload = payload;
          return this;
        },
      };
      await controller.allInvoices({ query: { q: 'INV-1', status: 'audited' } }, res);
      assert.equal(res.payload.success, true);
      assert.equal(res.payload.meta.total, 1);
      assert.equal(res.payload.meta.summary.totalBilled, 250);
      assert.equal(res.payload.data[0].sla.state, 'on_track');
    },
  );
});

test('exportReport users returns a CSV with account columns', async () => {
  const chain = (result) => ({
    populate() {
      return this;
    },
    sort() {
      return this;
    },
    skip() {
      return this;
    },
    limit: async () => result,
  });

  let csv = '';
  const res = {
    setHeader() {
      return this;
    },
    send(payload) {
      csv = payload;
      return this;
    },
  };

  await withStubs(
    [
      [
        User,
        'find',
        () =>
          chain([
            { name: 'Khushi', email: 'khushi@example.com', role: 'operator', isActive: true },
          ]),
      ],
      [User, 'countDocuments', async () => 1],
    ],
    async () => {
      await controller.exportReport({ query: { type: 'users' } }, res);
    },
  );

  assert.ok(csv.includes('"Name","Email","Role"'));
  assert.ok(csv.includes('"khushi@example.com"'));
});

test('admin password reset saves through the user model and logs the action', async () => {
  let saved = false;
  let loggedAction = null;
  const user = {
    _id: 'u-1',
    email: 'khushi@example.com',
    set password(value) {
      this._password = value;
    },
    get password() {
      return this._password;
    },
    save: async () => {
      saved = true;
    },
  };

  await withStubs(
    [
      [User, 'findById', async () => user],
      [
        AuditLog,
        'create',
        async (doc) => {
          loggedAction = doc.action;
        },
      ],
    ],
    async () => {
      const res = {
        json(payload) {
          this.payload = payload;
          return this;
        },
      };
      await controller.resetUserPassword(
        { user: { _id: 'admin-1' }, params: { id: 'u-1' }, body: { password: 'Temporary@123' } },
        res,
      );
      assert.equal(res.payload.success, true);
    },
  );

  assert.equal(saved, true);
  assert.equal(user.password, 'Temporary@123');
  assert.equal(loggedAction, 'user.password_reset');
});

test('attention summary counts overdue and unassigned items and respects buckets', async () => {
  const old = new Date(Date.now() - 72 * 60 * 60 * 1000);
  const recent = new Date();
  const chain = (result) => ({ populate: () => chain(result), limit: async () => result });

  await withStubs(
    [
      [
        Invoice,
        'find',
        () =>
          chain([
            {
              _id: 'inv-1',
              invoiceNumber: 'INV-1',
              carrierName: 'Carrier',
              auditStatus: 'pending',
              totalBilled: 100,
              createdAt: old,
              assignedTo: null,
              company: { name: 'Co' },
            },
          ]),
      ],
      [
        Dispute,
        'find',
        () =>
          chain([
            {
              _id: 'd-1',
              status: 'sent',
              disputedAmount: 50,
              createdAt: recent,
              sentAt: recent,
              assignedTo: null,
              company: { name: 'Co' },
              invoice: { invoiceNumber: 'INV-1' },
            },
          ]),
      ],
      [InvoiceLine, 'find', () => chain([])],
    ],
    async () => {
      const res = {
        json(payload) {
          this.payload = payload;
          return this;
        },
      };
      await controller.getAttention({ query: { bucket: 'overdue' } }, res);
      assert.equal(res.payload.data.summary.overdue, 1);
      assert.equal(res.payload.data.summary.unassigned, 2);
      assert.equal(res.payload.data.items.length, 1);
      assert.equal(res.payload.data.items[0].type, 'invoice');
    },
  );
});
