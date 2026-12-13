import { createRequire } from 'module';

const require = createRequire(import.meta.url);
// Load core parser directly to avoid pdf-parse index.js self-test side effect in non-CommonJS contexts
const pdfParse = require('pdf-parse/lib/pdf-parse.js');

/**
 * Extract readable text from an in-memory PDF buffer.
 */
export async function extractTextFromPdfBuffer(pdfBuffer) {
  if (!pdfBuffer || !Buffer.isBuffer(pdfBuffer)) {
    throw new Error('Invalid PDF buffer provided for extraction.');
  }

  // Copy into a dedicated Uint8Array (byteOffset = 0) because pdf-parse's bundled pdf.js
  // reads buffer.buffer directly and breaks on Node.js slab-pooled Buffers (< 4KB).
  const isolatedPdfBytes = new Uint8Array(pdfBuffer);
  const parsed = await pdfParse(isolatedPdfBytes);
  const extractedText = (parsed?.text || '').trim();

  return {
    text: extractedText,
    pageCount: parsed?.numpages || 1,
    method: 'pdf-parse',
  };
}
