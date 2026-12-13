import os from 'os';
import sharp from 'sharp';
import { createWorker } from 'tesseract.js';

/**
 * Preprocess an uploaded medical report image with Sharp and extract text via Tesseract.js OCR.
 * Operates strictly in memory; no files are persisted to disk.
 */
export async function extractTextFromImageBuffer(imageBuffer) {
  if (!imageBuffer || !Buffer.isBuffer(imageBuffer)) {
    throw new Error('Invalid image buffer provided for OCR.');
  }

  // Inspect metadata and preprocess for higher OCR accuracy
  const metadata = await sharp(imageBuffer).metadata();
  const targetWidth =
    metadata.width && metadata.width < 1400 ? Math.min(metadata.width * 2, 2200) : metadata.width;

  const processedBuffer = await sharp(imageBuffer)
    .rotate() // Respect EXIF orientation
    .resize({ width: targetWidth, withoutEnlargement: false })
    .grayscale()
    .normalize()
    .sharpen()
    .png()
    .toBuffer();

  const worker = await createWorker(
    'eng',
    1,
    process.env.VERCEL ? { cachePath: os.tmpdir() } : {}
  );
  try {
    const result = await worker.recognize(processedBuffer);
    const extractedText = (result?.data?.text || '').trim();
    const confidence =
      typeof result?.data?.confidence === 'number'
        ? Math.round(result.data.confidence)
        : null;

    return {
      text: extractedText,
      confidence,
      imageDimensions: {
        width: metadata.width || null,
        height: metadata.height || null,
      },
      method: 'tesseract-ocr-with-sharp',
    };
  } finally {
    await worker.terminate();
  }
}
