const { safeUnlink } = require('../services/storageService');

function validate({ body, query, params } = {}) {
  return async (req, res, next) => {
    try {
      if (params) {
        const result = params.safeParse(req.params);
        if (!result.success) {
          await safeUnlink(req.file?.path);
          return res.status(400).json({
            error: 'Invalid route parameters',
            details: result.error.issues.map((i) => ({
              path: i.path.join('.'),
              message: i.message,
            })),
          });
        }
        req.params = result.data;
      }

      if (query) {
        const result = query.safeParse(req.query);
        if (!result.success) {
          await safeUnlink(req.file?.path);
          return res.status(400).json({
            error: 'Invalid query parameters',
            details: result.error.issues.map((i) => ({
              path: i.path.join('.'),
              message: i.message,
            })),
          });
        }
        req.query = result.data;
      }

      if (body) {
        const result = body.safeParse(req.body);
        if (!result.success) {
          await safeUnlink(req.file?.path);
          return res.status(400).json({
            error: 'Validation failed',
            details: result.error.issues.map((i) => ({
              path: i.path.join('.'),
              message: i.message,
            })),
          });
        }
        req.body = result.data;
      }

      return next();
    } catch (err) {
      await safeUnlink(req.file?.path);
      return next(err);
    }
  };
}

module.exports = { validate };
