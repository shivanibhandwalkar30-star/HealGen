import { z } from 'zod';
import { validateFileMagicBytes } from '../middleware/uploadMiddleware.js';
import { extractTextFromPdfBuffer } from '../services/pdf/pdfService.js';
import { extractTextFromImageBuffer } from '../services/ocr/ocrService.js';
import { analyzeMedicalReport } from '../services/ai/geminiService.js';
import {
  STANDARD_DISCLAIMER,
  detectEmergency,
  sanitizeInputText,
  validateReportText,
} from '../services/safety/safetyService.js';

const analyzeSchema = z.object({
  reportText: z
    .string({ required_error: 'Report text is required for analysis.' })
    .min(15, 'Please provide at least 15 characters of medical report text.')
    .max(30000, 'Report text exceeds the maximum allowed length of 30,000 characters.'),
  consentConfirmed: z
    .boolean({ required_error: 'User consent confirmation is required before AI analysis.' })
    .refine((val) => val === true, {
      message:
        'Please confirm consent to send the reviewed report text for educational AI explanation.',
    }),
});

export async function uploadReport(req, res, next) {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: 'No medical report file was uploaded. Please select a PDF, JPG, or PNG file.',
      });
    }

    const { originalname, mimetype, size, buffer } = req.file;
    const signatureCheck = validateFileMagicBytes(buffer, originalname);
    if (!signatureCheck.valid) {
      return res.status(400).json({
        success: false,
        error: signatureCheck.error,
      });
    }

    let extractionResult;
    if (signatureCheck.detectedType === 'pdf') {
      extractionResult = await extractTextFromPdfBuffer(buffer);
    } else {
      extractionResult = await extractTextFromImageBuffer(buffer);
    }

    // Release reference to uploaded buffer immediately after extraction
    req.file.buffer = null;

    const cleanedText = sanitizeInputText(extractionResult.text, 30000);
    const lineCount = cleanedText ? cleanedText.split('\n').length : 0;

    let warning = null;
    if (!cleanedText) {
      warning =
        signatureCheck.detectedType === 'pdf'
          ? 'No selectable text was found in this PDF (it may be a scanned image PDF). Please upload a JPG/PNG screenshot of the page for OCR extraction or paste the text directly.'
          : 'OCR could not detect readable text in this image. Please try a clearer, well-lit image or edit the text manually below.';
    } else if (
      typeof extractionResult.confidence === 'number' &&
      extractionResult.confidence < 60
    ) {
      warning = `OCR completed with moderate confidence (${extractionResult.confidence}%). Please carefully review and correct any misread numbers or units before AI analysis.`;
    }

    return res.status(200).json({
      success: true,
      fileName: originalname,
      fileType: signatureCheck.detectedType,
      mimeType: mimetype,
      fileSizeBytes: size,
      extractionMethod: extractionResult.method,
      pageCount: extractionResult.pageCount || null,
      ocrConfidence: extractionResult.confidence ?? null,
      extractedText: cleanedText,
      characterCount: cleanedText.length,
      lineCount,
      warning,
      privacyNotice:
        'Your file was processed strictly in memory and has not been permanently stored on the server.',
      disclaimer: STANDARD_DISCLAIMER,
    });
  } catch (err) {
    return next(err);
  }
}

export async function analyzeReport(req, res, next) {
  try {
    const parsed = analyzeSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        error: parsed.error.issues[0]?.message || 'Invalid report analysis request.',
      });
    }

    const validation = validateReportText(parsed.data.reportText);
    if (!validation.valid) {
      return res.status(400).json({
        success: false,
        error: validation.error,
      });
    }

    const emergencyCheck = detectEmergency(validation.sanitizedText);
    const analysis = await analyzeMedicalReport(validation.sanitizedText);

    return res.status(200).json({
      success: true,
      analyzedAt: new Date().toISOString(),
      emergencyAlert: emergencyCheck.isEmergency
        ? {
            category: emergencyCheck.category,
            message: emergencyCheck.message,
          }
        : null,
      analysis,
      disclaimer: STANDARD_DISCLAIMER,
    });
  } catch (err) {
    return next(err);
  }
}
