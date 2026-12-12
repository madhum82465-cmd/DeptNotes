const express = require('express');
const noteController = require('../controllers/noteController');
const { requireAuth } = require('../middleware/auth');
const { uploadLimiter } = require('../middleware/rateLimiters');
const { uploadSingleDocument } = require('../middleware/upload');
const { sanitizeRequest } = require('../middleware/sanitize');
const { validate } = require('../middleware/validate');
const { noteIdParamSchema, createNoteSchema } = require('../validators/noteSchemas');

const router = express.Router();

router.use(requireAuth);

router.get('/', noteController.listNotes);

router.post(
  '/',
  uploadLimiter,
  uploadSingleDocument,
  sanitizeRequest,
  validate({ body: createNoteSchema }),
  noteController.createNote
);

router.get('/:id', validate({ params: noteIdParamSchema }), noteController.getNoteById);
router.get('/:id/preview', validate({ params: noteIdParamSchema }), noteController.previewNote);
router.get('/:id/download', validate({ params: noteIdParamSchema }), noteController.downloadNote);

module.exports = router;
