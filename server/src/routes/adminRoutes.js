const express = require('express');
const adminController = require('../controllers/adminController');
const { requireAuth } = require('../middleware/auth');
const { requireRole } = require('../middleware/rbac');
const { validate } = require('../middleware/validate');
const {
  userIdParamSchema,
  listUsersQuerySchema,
  updateUserStatusSchema,
} = require('../validators/adminSchemas');

const router = express.Router();

router.use(requireAuth, requireRole('hod', 'super_admin'));

router.get('/users', validate({ query: listUsersQuerySchema }), adminController.listUsers);
router.patch(
  '/users/:id/status',
  validate({ params: userIdParamSchema, body: updateUserStatusSchema }),
  adminController.updateUserStatus
);

module.exports = router;
