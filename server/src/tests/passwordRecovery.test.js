const test = require('node:test');
const assert = require('node:assert/strict');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const PasswordReset = require('../models/PasswordReset');
const AuditLog = require('../models/AuditLog');
const controller = require('../controllers/authController');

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

/** Mimics a Mongoose query that supports select and sort before awaiting. */
const queryOf = (value) => ({
  select() {
    return this;
  },
  sort() {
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

test('forgotPassword issues a hashed single-use code and hides unknown accounts', async () => {
  const created = [];
  const logs = [];
  let invalidated = false;
  const user = { _id: 'user-1', email: 'khushi@example.com', isActive: true, company: 'co-1' };

  await withStubs(
    [
      [User, 'findOne', async ({ email }) => (email === user.email ? user : null)],
      [PasswordReset, 'findOne', async () => null],
      [
        PasswordReset,
        'updateMany',
        async () => {
          invalidated = true;
        },
      ],
      [
        PasswordReset,
        'create',
        async (payload) => {
          created.push(payload);
          return payload;
        },
      ],
      [
        AuditLog,
        'create',
        async (payload) => {
          logs.push(payload);
        },
      ],
    ],
    async () => {
      const unknown = mockRes();
      await controller.forgotPassword({ body: { email: 'nobody@example.com' } }, unknown);
      assert.equal(unknown.body.success, true);
      assert.equal(unknown.body.code, undefined);
      assert.equal(unknown.body.delivery, 'none');

      const res = mockRes();
      await controller.forgotPassword({ body: { email: user.email } }, res);
      assert.equal(res.body.success, true);
      assert.match(res.body.code, /^\d{6}$/);
      assert.equal(res.body.delivery, 'onscreen');
      assert.equal(invalidated, true);
      assert.equal(logs[0].action, 'auth.recovery_requested');
      assert.notEqual(created[0].codeHash, res.body.code);
      assert.equal(await bcrypt.compare(res.body.code, created[0].codeHash), true);
    },
  );
});

test('forgotPassword enforces a cooldown between code requests', async () => {
  const user = { _id: 'user-1', email: 'khushi@example.com', isActive: true };
  await withStubs(
    [
      [User, 'findOne', async () => user],
      [PasswordReset, 'findOne', async () => ({ _id: 'reset-1' })],
    ],
    async () => {
      const res = mockRes();
      await controller.forgotPassword({ body: { email: user.email } }, res);
      assert.equal(res.statusCode, 429);
      assert.equal(res.body.success, false);
    },
  );
});

test('resetPassword rejects wrong codes and accepts a valid code once', async () => {
  const code = '482913';
  const codeHash = await bcrypt.hash(code, 10);
  let attemptsIncremented = 0;
  let savedPassword = null;
  let resetUsed = false;
  const logs = [];
  const user = {
    _id: 'user-1',
    email: 'khushi@example.com',
    isActive: true,
    set password(value) {
      savedPassword = value;
    },
    save: async () => {},
  };
  const reset = {
    _id: 'reset-1',
    user: user._id,
    codeHash,
    expiresAt: new Date(Date.now() + 10 * 60 * 1000),
    attempts: 0,
    usedAt: null,
    save: async () => {
      resetUsed = true;
    },
  };

  await withStubs(
    [
      [User, 'findOne', async () => user],
      [PasswordReset, 'findOne', () => queryOf(reset)],
      [
        PasswordReset,
        'updateOne',
        async () => {
          attemptsIncremented += 1;
        },
      ],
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
      await controller.resetPassword(
        { body: { email: user.email, code: '000000', password: 'NewPass@2026' } },
        wrong,
      );
      assert.equal(wrong.statusCode, 400);
      assert.equal(attemptsIncremented, 1);
      assert.equal(savedPassword, null);

      const ok = mockRes();
      await controller.resetPassword(
        { body: { email: user.email, code, password: 'NewPass@2026' } },
        ok,
      );
      assert.equal(ok.body.success, true);
      assert.equal(savedPassword, 'NewPass@2026');
      assert.equal(resetUsed, true);
      assert.equal(logs[0].action, 'auth.password_reset');
    },
  );
});

test('resetPassword rejects expired codes', async () => {
  const codeHash = await bcrypt.hash('123456', 10);
  const reset = {
    codeHash,
    expiresAt: new Date(Date.now() - 60 * 1000),
    attempts: 0,
  };
  await withStubs(
    [
      [User, 'findOne', async () => ({ _id: 'user-1', isActive: true })],
      [PasswordReset, 'findOne', () => queryOf(reset)],
    ],
    async () => {
      const res = mockRes();
      await controller.resetPassword(
        { body: { email: 'khushi@example.com', code: '123456', password: 'NewPass@2026' } },
        res,
      );
      assert.equal(res.statusCode, 400);
    },
  );
});
