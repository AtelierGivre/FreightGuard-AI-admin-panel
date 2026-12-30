const express = require('express');
const { body, param, query } = require('express-validator');
const router = express.Router();
const controller = require('../controllers/adminController');
const { protect, authorize } = require('../middleware/auth');
const { validate, asyncHandler } = require('../middleware/errorHandler');
const { ENUMS, STAFF_ROLES } = require('../config/constants');

// The whole admin panel is restricted to staff; user-management routes add an
// extra admin-only check below.
router.use(protect, authorize(...STAFF_ROLES));

const idRule = [param('id').isMongoId().withMessage('Invalid resource ID')];

const listRules = [
  query('q').optional().isString().trim().isLength({ max: 120 }),
  query('status').optional().isString().trim(),
  query('assignee').optional().isString().trim(),
  query('company').optional().isMongoId(),
  query('sla').optional().isIn(['overdue', 'due_soon', 'on_track', 'all']),
  query('page').optional().isInt({ min: 1 }).toInt(),
  query('skip').optional().isInt({ min: 0 }).toInt(),
  query('limit').optional().isInt({ min: 1, max: 200 }).toInt(),
];

const queueRules = [
  ...listRules,
  query('status').optional().isIn(ENUMS.REVIEW_STATUS),
  query('verdict').optional().isIn(ENUMS.VERDICT),
  query('invoiceId').optional().isMongoId(),
];

const reviewRules = [
  ...idRule,
  body('reviewStatus').isIn(ENUMS.REVIEW_STATUS).withMessage('Invalid review status'),
  body('reviewNote').optional().isString().trim(),
  body('correctAmount').optional().isFloat({ min: 0 }),
  body('verdict').optional().isIn(ENUMS.VERDICT),
];

const assignRules = [
  ...idRule,
  body('assignedTo').optional({ values: 'null' }).isMongoId().withMessage('Invalid assignee ID'),
];

const userCreateRules = [
  body('name').trim().notEmpty().withMessage('Name is required'),
  body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
  body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
  body('role').optional().isIn(ENUMS.ROLE),
  body('companyName').optional().isString().trim(),
];

const userUpdateRules = [
  ...idRule,
  body('role').optional().isIn(ENUMS.ROLE),
  body('isActive').optional().isBoolean(),
  body('name').optional().trim().notEmpty(),
];

router.get('/stats', asyncHandler(controller.getStats));
router.get('/staff', asyncHandler(controller.listStaff));
router.get('/attention', asyncHandler(controller.getAttention));
router.get('/audit-logs', listRules, validate, asyncHandler(controller.getAuditLogs));
router.get('/export', listRules, validate, asyncHandler(controller.exportReport));

router.get('/review-queue', queueRules, validate, asyncHandler(controller.getReviewQueue));
router.put('/review/:id', reviewRules, validate, asyncHandler(controller.reviewLine));
router.put('/review/:id/assign', assignRules, validate, asyncHandler(controller.assignReviewLine));

router.get('/users', listRules, validate, asyncHandler(controller.listUsers));
router.post(
  '/users',
  authorize('admin'),
  userCreateRules,
  validate,
  asyncHandler(controller.createUser),
);
router.put(
  '/users/:id',
  authorize('admin'),
  userUpdateRules,
  validate,
  asyncHandler(controller.updateUser),
);
router.put(
  '/users/:id/password',
  authorize('admin'),
  ...idRule,
  body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
  validate,
  asyncHandler(controller.resetUserPassword),
);
router.delete(
  '/users/:id',
  authorize('admin'),
  idRule,
  validate,
  asyncHandler(controller.deleteUser),
);
router.delete(
  '/companies/:id',
  authorize('admin'),
  idRule,
  validate,
  asyncHandler(controller.deleteCompany),
);

router.get('/invoices', listRules, validate, asyncHandler(controller.allInvoices));
router.put('/invoices/:id/assign', assignRules, validate, asyncHandler(controller.assignInvoice));
router.get('/disputes', listRules, validate, asyncHandler(controller.allDisputes));
router.put('/disputes/:id/assign', assignRules, validate, asyncHandler(controller.assignDispute));
router.get('/settings', asyncHandler(controller.getSettings));

module.exports = router;
