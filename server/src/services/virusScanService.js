const env = require('../config/env');

let clamInstance = null;

async function getClamScanner() {
  if (clamInstance) return clamInstance;
  const NodeClam = require('clamscan');
  clamInstance = await new NodeClam().init({
    removeInfected: false,
    quarantineInfected: false,
    scanRecursively: false,
    clamdscan: {
      active: true,
    },
  });
  return clamInstance;
}

async function scanFileForViruses(filePath) {
  if (!env.clamavEnabled) {
    return { clean: true, skipped: true };
  }

  let scanner;
  try {
    scanner = await getClamScanner();
  } catch {
    const err = new Error('Virus scanner is enabled but unavailable. Upload blocked.');
    err.statusCode = 503;
    throw err;
  }

  const result = await scanner.isInfected(filePath);
  if (result.isInfected) {
    const err = new Error('File failed malware scan and was rejected.');
    err.statusCode = 400;
    throw err;
  }

  return { clean: true, skipped: false };
}

module.exports = { scanFileForViruses };
