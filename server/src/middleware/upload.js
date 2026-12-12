const crypto = require('crypto');
const multer = require('multer');
const { MAX_FILE_SIZE_BYTES, getQuarantineDir } = require('../services/storageService');

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, getQuarantineDir());
  },
  filename: (_req, _file, cb) => {
    cb(null, `${crypto.randomUUID()}.part`);
  },
});

const upload = multer({
  storage,
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
    files: 1,
  },
});

const uploadSingleDocument = upload.single('file');

module.exports = { uploadSingleDocument };
