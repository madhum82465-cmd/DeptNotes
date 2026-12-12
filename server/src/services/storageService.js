const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const env = require('../config/env');

const MAX_FILE_SIZE_BYTES = 20 * 1024 * 1024;
const STORED_NAME_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(pdf|ppt|pptx|doc|docx)$/i;

function getQuarantineDir() {
  const dir = path.join(env.uploadDir, 'quarantine');
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

function getNotesDir() {
  const dir = path.join(env.uploadDir, 'notes');
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

function sanitizeOriginalFilename(rawName) {
  const base = path.basename(String(rawName || 'document'));
  const cleaned = base
    .replace(/\0/g, '')
    .replace(/[\x00-\x1F\x7F"<>|:*?\\/]/g, '_')
    .replace(/\.\.+/g, '.')
    .trim();
  if (!cleaned || cleaned === '.' || cleaned === '..') {
    return 'document';
  }
  return cleaned.slice(0, 120);
}

function resolveSafeNotePath(storedName) {
  if (!storedName || typeof storedName !== 'string' || !STORED_NAME_REGEX.test(storedName)) {
    const err = new Error('Invalid stored file reference');
    err.statusCode = 400;
    throw err;
  }
  const notesDir = path.resolve(getNotesDir());
  const resolved = path.resolve(notesDir, storedName);
  if (!resolved.startsWith(notesDir + path.sep)) {
    const err = new Error('Invalid file path');
    err.statusCode = 400;
    throw err;
  }
  return resolved;
}

async function computeFileSha256(filePath) {
  return new Promise((resolve, reject) => {
    const hash = crypto.createHash('sha256');
    const stream = fs.createReadStream(filePath);
    stream.on('data', (chunk) => hash.update(chunk));
    stream.on('end', () => resolve(hash.digest('hex')));
    stream.on('error', reject);
  });
}

async function moveToPrivateStorage(quarantinePath, extension) {
  const ext = extension.toLowerCase();
  const storedName = `${crypto.randomUUID()}${ext}`;
  const destinationPath = resolveSafeNotePath(storedName);
  const stats = await fs.promises.stat(quarantinePath);
  const sha256 = await computeFileSha256(quarantinePath);

  try {
    await fs.promises.rename(quarantinePath, destinationPath);
  } catch (err) {
    if (err.code === 'EXDEV') {
      await fs.promises.copyFile(quarantinePath, destinationPath);
      await safeUnlink(quarantinePath);
    } else {
      throw err;
    }
  }

  return {
    storedName,
    sizeBytes: stats.size,
    sha256,
  };
}

async function deleteStoredFile(storedName) {
  if (!storedName) return;
  try {
    const filePath = resolveSafeNotePath(storedName);
    await safeUnlink(filePath);
  } catch {
    // Ignore invalid/missing files during cleanup
  }
}

async function safeUnlink(filePath) {
  if (!filePath) return;
  try {
    await fs.promises.unlink(filePath);
  } catch (err) {
    if (err.code !== 'ENOENT') {
      throw err;
    }
  }
}

module.exports = {
  MAX_FILE_SIZE_BYTES,
  getQuarantineDir,
  getNotesDir,
  sanitizeOriginalFilename,
  resolveSafeNotePath,
  moveToPrivateStorage,
  deleteStoredFile,
  safeUnlink,
};
