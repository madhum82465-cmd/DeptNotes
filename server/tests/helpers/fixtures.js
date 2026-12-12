const JSZip = require('jszip');
const { PDFDocument, StandardFonts } = require('pdf-lib');

async function createValidTextPdfBuffer(text = 'Operating Systems Lecture Notes: Deadlocks and Memory Paging') {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const page = doc.addPage([600, 800]);
  page.drawText(text, { x: 50, y: 720, size: 14, font });
  const bytes = await doc.save();
  return Buffer.from(bytes);
}

function createImageHeavyPdfBuffer() {
  // Minimal valid PDF containing an embedded /Subtype /Image XObject and zero text operators
  const content = [
    '%PDF-1.4',
    '1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj',
    '2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj',
    '3 0 obj << /Type /Page /Parent 2 0 R /Resources << /XObject << /Im0 4 0 R >> >> /MediaBox [0 0 200 200] /Contents 5 0 R >> endobj',
    '4 0 obj << /Type /XObject /Subtype /Image /Width 1 /Height 1 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Length 3 >> stream\n\xff\x00\x00\nendstream endobj',
    '5 0 obj << /Length 26 >> stream\nq 100 0 0 100 0 0 cm /Im0 Do Q\nendstream endobj',
    'trailer << /Root 1 0 R >>',
    '%%EOF',
  ].join('\n');
  return Buffer.from(content, 'latin1');
}

async function createValidDocxBuffer(text = 'Database Normalization Lecture Notes') {
  const zip = new JSZip();
  zip.file(
    '[Content_Types].xml',
    '<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="xml" ContentType="application/xml"/></Types>'
  );
  zip.file(
    'word/document.xml',
    `<?xml version="1.0" encoding="UTF-8"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>${text}</w:t></w:r></w:p></w:body></w:document>`
  );
  return zip.generateAsync({ type: 'nodebuffer' });
}

async function createValidPptxBuffer(text = 'Computer Networks Slide Deck') {
  const zip = new JSZip();
  zip.file(
    '[Content_Types].xml',
    '<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="xml" ContentType="application/xml"/></Types>'
  );
  zip.file(
    'ppt/presentation.xml',
    '<?xml version="1.0" encoding="UTF-8"?><p:presentation xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"></p:presentation>'
  );
  zip.file(
    'ppt/slides/slide1.xml',
    `<?xml version="1.0" encoding="UTF-8"?><p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"><a:t>${text}</a:t></p:sld>`
  );
  return zip.generateAsync({ type: 'nodebuffer' });
}

function createOle2Buffer() {
  const buf = Buffer.alloc(512, 0);
  Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]).copy(buf, 0);
  return buf;
}

function createJpegBuffer() {
  // Valid JPEG SOI + APP0 JFIF header + minimal EOI
  return Buffer.from([
    0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01,
    0x01, 0x00, 0x00, 0x01, 0x00, 0x01, 0x00, 0x00, 0xff, 0xd9,
  ]);
}

function createPngBuffer() {
  // Valid 1x1 PNG header + IHDR + IDAT + IEND
  return Buffer.from([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
    0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
    0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,
    0x08, 0x02, 0x00, 0x00, 0x00, 0x90, 0x77, 0x53, 0xde,
    0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82,
  ]);
}

async function createPlainZipBuffer() {
  const zip = new JSZip();
  zip.file('hello.txt', 'just a zip archive');
  return zip.generateAsync({ type: 'nodebuffer' });
}

module.exports = {
  createValidTextPdfBuffer,
  createImageHeavyPdfBuffer,
  createValidDocxBuffer,
  createValidPptxBuffer,
  createOle2Buffer,
  createJpegBuffer,
  createPngBuffer,
  createPlainZipBuffer,
};
