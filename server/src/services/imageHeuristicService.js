const fs = require('fs');
const zlib = require('zlib');
const JSZip = require('jszip');

const MEDIA_EXT_REGEX = /\.(png|jpe?g|gif|webp|bmp|tiff?|emf|wmf)$/i;

function extractPdfTextEstimate(buffer) {
  const raw = buffer.toString('latin1');
  let textChars = 0;

  // Inspect uncompressed text operators (BT...ET / (...)Tj)
  const tjMatches = raw.match(/\(([^()]{1,200})\)\s*Tj/g) || [];
  for (const m of tjMatches) {
    textChars += Math.max(0, m.length - 5);
  }

  // Inspect compressed FlateDecode content streams safely
  const streamRegex = /stream\r?\n([\s\S]*?)\r?\nendstream/g;
  let match;
  let streamsChecked = 0;
  while ((match = streamRegex.exec(raw)) !== null && streamsChecked < 40) {
    streamsChecked += 1;
    const chunk = Buffer.from(match[1], 'latin1');
    if (chunk.length > 512 * 1024) continue;
    try {
      const inflated = zlib.inflateSync(chunk).toString('latin1');
      if (inflated.includes('BT') || inflated.includes('Tj') || inflated.includes('TJ')) {
        const innerMatches = inflated.match(/\(([^()]{1,200})\)\s*Tj/g) || [];
        for (const im of innerMatches) {
          textChars += Math.max(0, im.length - 5);
        }
      }
    } catch {
      // Not a FlateDecode stream or non-zlib binary stream (e.g., DCTDecode JPEG stream)
    }
  }

  const imageCount = (raw.match(/\/Subtype\s*\/Image\b/g) || []).length;
  return { imageCount, textChars };
}

async function analyzePdf(buffer) {
  const { imageCount, textChars } = extractPdfTextEstimate(buffer);
  if (imageCount >= 1 && textChars < 40) {
    return {
      flaggedForReview: true,
      flagReason: `PDF contains ${imageCount} embedded image(s) with minimal extractable text (${textChars} chars).`,
    };
  }
  if (imageCount >= 4 && textChars / imageCount < 35) {
    return {
      flaggedForReview: true,
      flagReason: `PDF is image-heavy (${imageCount} embedded images, ~${textChars} text chars).`,
    };
  }
  return { flaggedForReview: false, flagReason: '' };
}

async function analyzeOoxml(buffer, ext) {
  const zip = await JSZip.loadAsync(buffer);
  const mediaPrefix = ext === '.pptx' ? 'ppt/media/' : 'word/media/';
  const textGlob = ext === '.pptx' ? /^ppt\/slides\/slide\d+\.xml$/ : /^word\/document\.xml$/;
  const textTagRegex = ext === '.pptx' ? /<a:t[^>]*>([\s\S]*?)<\/a:t>/g : /<w:t[^>]*>([\s\S]*?)<\/w:t>/g;

  let mediaCount = 0;
  let mediaBytes = 0;
  const mediaPromises = [];

  zip.forEach((relativePath, entry) => {
    if (!entry.dir && relativePath.startsWith(mediaPrefix) && MEDIA_EXT_REGEX.test(relativePath)) {
      mediaCount += 1;
      mediaPromises.push(
        entry.async('nodebuffer').then((b) => {
          mediaBytes += b.length;
        })
      );
    }
  });
  await Promise.all(mediaPromises);

  let textChars = 0;
  const xmlFiles = [];
  zip.forEach((relativePath, entry) => {
    if (!entry.dir && textGlob.test(relativePath)) {
      xmlFiles.push(entry);
    }
  });

  for (const xmlEntry of xmlFiles) {
    const xml = await xmlEntry.async('string');
    let m;
    while ((m = textTagRegex.exec(xml)) !== null) {
      textChars += m[1].trim().length;
    }
  }

  if (mediaCount >= 1 && textChars < 40) {
    return {
      flaggedForReview: true,
      flagReason: `${ext.toUpperCase()} contains ${mediaCount} embedded image(s) with minimal text (${textChars} chars).`,
    };
  }

  if (mediaCount >= 3 && (mediaBytes > buffer.length * 0.65 || textChars / mediaCount < 35)) {
    return {
      flaggedForReview: true,
      flagReason: `${ext.toUpperCase()} appears image-dominated (${mediaCount} media files, ${textChars} text chars).`,
    };
  }

  return { flaggedForReview: false, flagReason: '' };
}

async function analyzeImageHeavyContent(filePath, extension) {
  try {
    const buffer = await fs.promises.readFile(filePath);
    if (extension === '.pdf') {
      return await analyzePdf(buffer);
    }
    if (extension === '.pptx' || extension === '.docx') {
      return await analyzeOoxml(buffer, extension);
    }
    return { flaggedForReview: false, flagReason: '' };
  } catch {
    return { flaggedForReview: false, flagReason: '' };
  }
}

module.exports = { analyzeImageHeavyContent };
