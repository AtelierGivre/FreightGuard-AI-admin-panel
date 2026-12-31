const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const config = require('../config/env');
const User = require('../models/User');
const Company = require('../models/Company');
const PasswordReset = require('../models/PasswordReset');
const AuditLog = require('../models/AuditLog');

const CODE_MINUTES = 15;
const COOLDOWN_SECONDS = 45;
const MAX_ATTEMPTS = 5;

const signToken = (id) => jwt.sign({ id }, config.jwt.secret, { expiresIn: config.jwt.expire });

const register = async (req, res) => {
  const { name, email, password, companyName } = req.body;

  const existing = await User.findOne({ email });
  if (existing) {
    return res.status(400).json({ success: false, message: 'Email already registered' });
  }

  let company;
  try {
    // Share one id so the company owner is valid before either write lands.
    // If user creation fails, remove the company in the catch below.
    const userId = new mongoose.Types.ObjectId();
    company = await Company.create({
      name: companyName || `${name}'s Company`,
      email,
      owner: userId,
    });

    const user = await User.create({
      _id: userId,
      name,
      email,
      password,
      company: company._id,
    });

    const token = signToken(user._id);
    return res.status(201).json({
      success: true,
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        company: company._id,
      },
    });
  } catch (error) {
    if (company) await Company.deleteOne({ _id: company._id });
    if (error.code === 11000) {
      return res.status(400).json({ success: false, message: 'Email already registered' });
    }
    throw error;
  }
};

const login = async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select('+password');

  if (!user || !(await user.comparePassword(password))) {
    return res.status(401).json({ success: false, message: 'Invalid email or password' });
  }
  if (!user.isActive) {
    return res.status(403).json({ success: false, message: 'Account is inactive' });
  }

  user.lastLogin = new Date();
  await user.save({ validateBeforeSave: false });

  const token = signToken(user._id);
  res.json({
    success: true,
    token,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      company: user.company,
    },
  });
};

const getMe = async (req, res) => {
  const company = req.user.company ? await Company.findById(req.user.company) : null;
  res.json({
    success: true,
    user: {
      id: req.user._id,
      name: req.user.name,
      email: req.user.email,
      role: req.user.role,
      company,
      isActive: req.user.isActive,
    },
  });
};

/**
 * Start self-service password recovery.
 *
 * Returns a neutral response for unknown emails to avoid account enumeration.
 * Until an outbound mail provider is connected, the one-time code is returned
 * on screen so account recovery works without waiting on email delivery.
 */
const forgotPassword = async (req, res) => {
  const { email } = req.body;
  const generic = {
    success: true,
    message: 'If an account exists for that email, a recovery code is ready.',
    delivery: 'none',
  };

  const user = await User.findOne({ email });
  if (!user || !user.isActive) return res.json(generic);

  const cooldownFrom = new Date(Date.now() - COOLDOWN_SECONDS * 1000);
  const recent = await PasswordReset.findOne({ user: user._id, createdAt: { $gte: cooldownFrom } });
  if (recent) {
    return res.status(429).json({
      success: false,
      message: 'Please wait a moment before requesting another recovery code',
    });
  }

  const code = String(crypto.randomInt(100000, 1000000));
  const codeHash = await bcrypt.hash(code, 10);
  const expiresAt = new Date(Date.now() + CODE_MINUTES * 60 * 1000);

  // One active code per account at a time.
  await PasswordReset.updateMany(
    { user: user._id, usedAt: null },
    { $set: { usedAt: new Date() } },
  );
  await PasswordReset.create({
    user: user._id,
    email: user.email,
    codeHash,
    expiresAt,
  });

  await AuditLog.create({
    actor: user._id,
    action: 'auth.recovery_requested',
    company: user.company || null,
    details: { email: user.email },
  });

  return res.json({
    success: true,
    message: 'Your recovery code is ready. It expires in 15 minutes.',
    delivery: 'onscreen',
    code,
    expiresInMinutes: CODE_MINUTES,
  });
};

/** Complete recovery with a valid one-time code and set a new password. */
const resetPassword = async (req, res) => {
  const { email, code, password } = req.body;
  const invalid = () =>
    res.status(400).json({
      success: false,
      message: 'That recovery code is invalid or expired. Request a new one.',
    });

  const user = await User.findOne({ email });
  if (!user || !user.isActive) return invalid();

  const reset = await PasswordReset.findOne({ user: user._id, usedAt: null })
    .select('+codeHash')
    .sort({ createdAt: -1 });
  if (!reset || reset.expiresAt.getTime() < Date.now() || reset.attempts >= MAX_ATTEMPTS) {
    return invalid();
  }

  const matches = await bcrypt.compare(String(code), reset.codeHash);
  if (!matches) {
    await PasswordReset.updateOne({ _id: reset._id }, { $inc: { attempts: 1 } });
    return res.status(400).json({
      success: false,
      message: 'That code does not match. Check the six digits and try again.',
    });
  }

  user.password = password;
  await user.save();
  reset.usedAt = new Date();
  await reset.save();

  await AuditLog.create({
    actor: user._id,
    action: 'auth.password_reset',
    company: user.company || null,
    details: { email: user.email },
  });

  return res.json({ success: true, message: 'Password updated. You can sign in now.' });
};

/** Let a signed-in user change their password after confirming the current one. */
const changePassword = async (req, res) => {
  const { currentPassword, password } = req.body;
  const user = await User.findById(req.user._id).select('+password');
  if (!user) {
    return res.status(404).json({ success: false, message: 'Account not found' });
  }

  if (!(await user.comparePassword(currentPassword))) {
    return res.status(400).json({ success: false, message: 'Current password is incorrect' });
  }
  if (await user.comparePassword(password)) {
    return res
      .status(400)
      .json({ success: false, message: 'Choose a new password you have not used before' });
  }

  user.password = password;
  await user.save();

  await AuditLog.create({
    actor: user._id,
    action: 'auth.password_changed',
    company: user.company || null,
    details: { email: user.email },
  });

  return res.json({
    success: true,
    message: 'Password changed. Your current session stays active.',
  });
};

module.exports = { register, login, getMe, forgotPassword, resetPassword, changePassword };
