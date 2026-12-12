const fs = require('fs');
const path = require('path');
const JSZip = require('jszip');
const { MAX_FILE_SIZE_BYTES } = require('./storageService');

const ALLOWED_EXTENSIONS = new Set(['.pdf', '.ppt', '.pptx', '.doc', '.docx']);

const CANONICAL_MIME_BY_EXT = {
  '.pdf': 'application/pdf',
  '.ppt': 'application/vnd.ms-powerpoint',
  '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  '.doc': 'application/msword',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
};

const IMAGE_EXTENSIONS = new Set([
  '.jpg',
  '.jpeg',
  '.png',
  '.gif',
  '.webp',
  '.bmp',
  '.svg',
  '.heic',
  '.heif',
  '.tif',
  '.tiff',
  '.ico',
  '.avif',
]);

const OLE2_MAGIC = Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]);

let fileTypeLoader = null;
async function getFileTypeFromBuffer(buffer) {
  if (!fileTypeLoader) {
    fileTypeLoader = import('file-type');
  }
  const mod = await fileTypeLoader;
  return mod.fileTypeFromBuffer(buffer);
}

function createValidationError(message, statusCode = 400) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

function looksLikeSvg(buffer) {
  const sample = buffer.subarray(0, 4096).toString('utf8').toLowerCase();
  return sample.includes('<svg') || sample.includes('<!doctype svg');
}

function hasPdfSignature(buffer) {
  const head = buffer.subarray(0, 1024).toString('latin1');
  return head.includes('%PDF-');
}

function hasOle2Signature(buffer) {
  return buffer.length >= 8 && buffer.subarray(0, 8).equals(OLE2_MAGIC);
}

async function verifyOoxmlStructure(buffer, ext) {
  let zip;
  try {
    zip = await JSZip.loadAsync(buffer);
  } catch {
    return false;
  }

  const hasContentTypes = Boolean(zip.file('[Content_Types].xml'));
  if (!hasContentTypes) return false;

  if (ext === '.docx') {
    return Boolean(zip.file('word/document.xml'));
  }
  if (ext === '.pptx') {
    return Boolean(zip.file('ppt/presentation.xml'));
  }
  return false;
}

async function validateUploadedFile(filePath, originalName) {
  const ext = path.extname(String(originalName || '')).toLowerCase();

  if (IMAGE_EXTENSIONS.has(ext)) {
    throw createValidationError(
      'Image files are not permitted. Upload only PDF, PPT, PPTX, DOC, or DOCX documents.'
    );
  }

  if (!ALLOWED_EXTENSIONS.has(ext)) {
    throw createValidationError(
      'Unsupported file type. Allowed types are .pdf, .ppt, .pptx, .doc, and .docx.'
    );
  }

  const stats = await fs.promises.stat(filePath);
  if (stats.size <= 0) {
    throw createValidationError('Uploaded file is empty.');
  }
  if (stats.size > MAX_FILE_SIZE_BYTES) {
    throw createValidationError('File exceeds the 20 MB maximum size limit.');
  }

  const buffer = await fs.promises.readFile(filePath);

  if (looksLikeSvg(buffer)) {
    throw createValidationError(
      'Image files (SVG) are not permitted, even if renamed to a document extension.'
    );
  }

  const detected = await getFileTypeFromBuffer(buffer);

  if (detected?.mime?.startsWith('image/')) {
    throw createValidationError(
      `Rejected disguised image file (${detected.ext.toUpperCase()}). Images are not allowed.`
    );
  }

  if (ext === '.pdf') {
    if (detected?.mime !== 'application/pdf' || !hasPdfSignature(buffer)) {
      throw createValidationError(
        'File signature does not match a valid PDF document.'
      );
    }
    return { extension: ext, mimeType: CANONICAL_MIME_BY_EXT[ext] };
  }

  if (ext === '.docx' || ext === '.pptx') {
    const allowedZipMimes = new Set([
      CANONICAL_MIME_BY_EXT[ext],
      'application/zip',
    ]);
    if (!detected || !allowedZipMimes.has(detected.mime)) {
      throw createValidationError(
        `File signature does not match a valid ${ext.toUpperCase()} document.`
      );
    }
    const validOoxml = await verifyOoxmlStructure(buffer, ext);
    if (!validOoxml) {
      throw createValidationError(
        `File structure is not a valid ${ext.toUpperCase()} Office document.`
      );
    }
    return { extension: ext, mimeType: CANONICAL_MIME_BY_EXT[ext] };
  }

  // Legacy .doc / .ppt (OLE2 Compound File Binary)
  const ole2Allowed =
    hasOle2Signature(buffer) &&
    (!detected ||
      detected.mime === 'application/x-cfb' ||
      detected.mime === CANONICAL_MIME_BY_EXT[ext]);

  if (!ole2Allowed) {
    throw createValidationError(
      `File signature does not match a valid ${ext.toUpperCase()} document.`
    );
  }

  return { extension: ext, mimeType: CANONICAL_MIME_BY_EXT[ext] };
}

module.exports = {
  ALLOWED_EXTENSIONS,
  CANONICAL_MIME_BY_EXT,
  IMAGE_EXTENSIONS,
  validateUploadedFile,
};
