const Department = require('../models/Department');
const { logAudit } = require('../services/auditService');

async function listDepartments(req, res, next) {
  try {
    const includeInactive =
      req.query.includeInactive === 'true' && req.user?.role === 'super_admin';
    const filter = includeInactive ? {} : { isActive: true };
    const departments = await Department.find(filter)
      .select('code name accentColor isActive')
      .sort({ code: 1 })
      .lean();
    return res.json({ departments });
  } catch (err) {
    return next(err);
  }
}

async function createDepartment(req, res, next) {
  try {
    const { code, name, accentColor } = req.body;
    const existing = await Department.findOne({ code });
    if (existing) {
      return res.status(409).json({ error: 'Department code already exists' });
    }

    const department = await Department.create({ code, name, accentColor });

    await logAudit({
      action: 'department_created',
      actor: req.user._id,
      targetType: 'Department',
      targetId: department._id,
      department: department._id,
      req,
      metadata: { code: department.code },
    });

    return res.status(201).json({ department });
  } catch (err) {
    return next(err);
  }
}

async function updateDepartment(req, res, next) {
  try {
    const department = await Department.findById(req.params.id);
    if (!department) {
      return res.status(404).json({ error: 'Department not found' });
    }

    if (req.body.name !== undefined) department.name = req.body.name;
    if (req.body.accentColor !== undefined) department.accentColor = req.body.accentColor;
    if (req.body.isActive !== undefined) department.isActive = req.body.isActive;

    await department.save();

    await logAudit({
      action: 'department_updated',
      actor: req.user._id,
      targetType: 'Department',
      targetId: department._id,
      department: department._id,
      req,
      metadata: req.body,
    });

    return res.json({ department });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  listDepartments,
  createDepartment,
  updateDepartment,
};
