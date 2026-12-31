const test = require('node:test');
const assert = require('node:assert/strict');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const AuditLog = require('../models/AuditLog');
const Invoice = require('../models/Invoice');
const { textRegex } = require('../utils/ops');
const authController = require('../controllers/authController');
const invoiceController = require('../controllers/invoiceController');
const contractController = require('../controllers/contractController');
const Contract = require('../models/Contract');

const mockRes = () => ({
  statusCode: null,
  body: null,
  status(code) {
    this.statusCode = code;
    return this;
  },
  json(payload) {
    this.body = payload;
    return this;
  },
});

const queryOf = (value) => ({
  select() {
    return this;
  },
  populate() {
    return this;
  },
  sort() {
    return this;
  },
  skip() {
    return this;
  },
  limit() {
    return this;
  },
  then(resolve, reject) {
    return Promise.resolve(value).then(resolve, reject);
  },
});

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

test('changePassword verifies the current password and writes an audit log', async () => {
  const hash = await bcrypt.hash('OldPassword1', 4);
  const user = {
    _id: 'user-1',
    email: 'khushi@example.com',
    company: 'co-1',
    password: hash,
    comparePassword: function (candidate) {
      return bcrypt.compare(candidate, this.password);
    },
    save: async function () {
      this.password = await bcrypt.hash(this.password, 4);
    },
  };
  const logs = [];

  await withStubs(
    [
      [User, 'findById', () => queryOf(user)],
      [
        AuditLog,
        'create',
        async (payload) => {
          logs.push(payload);
        },
      ],
    ],
    async () => {
      const wrong = mockRes();
      await authController.changePassword(
        {
          user: { _id: 'user-1' },
          body: { currentPassword: 'WrongPassword', password: 'NewPassword1' },
        },
        wrong,
      );
      assert.equal(wrong.statusCode, 400);
      assert.match(wrong.body.message, /Current password is incorrect/);

      const reused = mockRes();
      await authController.changePassword(
        {
          user: { _id: 'user-1' },
          body: { currentPassword: 'OldPassword1', password: 'OldPassword1' },
        },
        reused,
      );
      assert.equal(reused.statusCode, 400);
      assert.equal(logs.length, 0);

      const ok = mockRes();
      await authController.changePassword(
        {
          user: { _id: 'user-1' },
          body: { currentPassword: 'OldPassword1', password: 'NewPassword1' },
        },
        ok,
      );
      assert.equal(ok.body.success, true);
      assert.equal(await user.comparePassword('NewPassword1'), true);
      assert.equal(logs[0].action, 'auth.password_changed');
    },
  );
});

test('textRegex escapes special characters and ignores empty input', () => {
  assert.equal(textRegex('   '), null);
  assert.equal(textRegex(undefined), null);
  assert.equal(textRegex('CMA.*').test('CMA.*'), true);
  assert.equal(textRegex('CMA.*').test('CMAABC'), false);
});

test('workspace invoice search stays company scoped and supports status', async () => {
  let capturedFilter = null;
  await withStubs(
    [
      [
        Invoice,
        'find',
        (filter) => {
          capturedFilter = filter;
          return queryOf([]);
        },
      ],
      [Invoice, 'countDocuments', async () => 0],
    ],
    async () => {
      const res = mockRes();
      await invoiceController.list(
        {
          user: { company: 'co-1' },
          query: { q: 'CMA CGM', status: 'pending', limit: '25', skip: '0' },
        },
        res,
      );
      assert.equal(res.body.success, true);
      assert.equal(capturedFilter.company, 'co-1');
      assert.equal(capturedFilter.auditStatus, 'pending');
      assert.equal(capturedFilter.$or.length, 4);
      assert.equal(capturedFilter.$or[0].invoiceNumber.test('INV-CMA CGM-1'), true);
    },
  );
});

test('workspace contract search escapes user input', async () => {
  let capturedFilter = null;
  await withStubs(
    [
      [
        Contract,
        'find',
        (filter) => {
          capturedFilter = filter;
          return queryOf([]);
        },
      ],
    ],
    async () => {
      const res = mockRes();
      await contractController.list({ user: { company: 'co-1' }, query: { q: 'Maersk+[1]' } }, res);
      assert.equal(res.body.success, true);
      assert.equal(capturedFilter.company, 'co-1');
      assert.equal(capturedFilter.$or[0].carrierName.test('Maersk+[1]'), true);
      assert.equal(capturedFilter.$or[0].carrierName.test('Maersk11'), false);
    },
  );
});
