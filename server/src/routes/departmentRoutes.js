const express = require('express');
const departmentController = require('../controllers/departmentController');
const { requireAuth } = require('../middleware/auth');
const { requireRole } = require('../middleware/rbac');
const { validate } = require('../middleware/validate');
const {
  userIdParamSchema,
  createDepartmentSchema,
  updateDepartmentSchema,
} = require('../validators/adminSchemas');

const router = express.Router();

router.get('/', departmentController.listDepartments);
router.post(
  '/',
  requireAuth,
  requireRole('super_admin'),
  validate({ body: createDepartmentSchema }),
  departmentController.createDepartment
);
router.patch(
  '/:id',
  requireAuth,
  requireRole('super_admin'),
  validate({ params: userIdParamSchema, body: updateDepartmentSchema }),
  departmentController.updateDepartment
);

module.exports = router;
