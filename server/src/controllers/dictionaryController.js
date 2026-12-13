import { z } from 'zod';
import {
  DICTIONARY_CATEGORIES,
  MEDICAL_DICTIONARY,
} from '../data/medicalDictionary.js';
import { explainMedicalTerm } from '../services/ai/geminiService.js';
import {
  STANDARD_DISCLAIMER,
  detectEmergency,
  detectRestrictedMedicalRequest,
  sanitizeInputText,
} from '../services/safety/safetyService.js';

const explainSchema = z.object({
  term: z
    .string({ required_error: 'A medical term is required.' })
    .min(1, 'Please enter a medical term to explain.')
    .max(120, 'Term must be 120 characters or fewer.'),
  context: z.string().max(300).optional().default(''),
});

export function getDictionaryEntries(req, res) {
  const search =
    typeof req.query.search === 'string'
      ? req.query.search.trim().toLowerCase()
      : '';
  const category =
    typeof req.query.category === 'string' ? req.query.category.trim() : 'All';

  const filtered = MEDICAL_DICTIONARY.filter((entry) => {
    const matchesCategory =
      !category || category === 'All' || entry.category === category;

    if (!matchesCategory) return false;
    if (!search) return true;

    return (
      entry.term.toLowerCase().includes(search) ||
      entry.abbreviation.toLowerCase().includes(search) ||
      entry.simpleDefinition.toLowerCase().includes(search) ||
      entry.category.toLowerCase().includes(search)
    );
  });

  return res.status(200).json({
    success: true,
    total: filtered.length,
    categories: DICTIONARY_CATEGORIES,
    entries: filtered,
    disclaimer: STANDARD_DISCLAIMER,
  });
}

export async function postExplainDictionaryTerm(req, res, next) {
  try {
    const parsed = explainSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        error: parsed.error.issues[0]?.message || 'Invalid term explanation request.',
      });
    }

    const term = sanitizeInputText(parsed.data.term, 120);
    const context = sanitizeInputText(parsed.data.context, 300);

    const emergencyCheck = detectEmergency(`${term} ${context}`);
    if (emergencyCheck.isEmergency) {
      return res.status(200).json({
        success: true,
        isEmergency: true,
        emergencyMessage: emergencyCheck.message,
        explanation: null,
        disclaimer: STANDARD_DISCLAIMER,
      });
    }

    const restrictedCheck = detectRestrictedMedicalRequest(`${term} ${context}`);
    if (restrictedCheck.isRestricted) {
      return res.status(400).json({
        success: false,
        error: restrictedCheck.message,
      });
    }

    const explanation = await explainMedicalTerm(term, context);

    return res.status(200).json({
      success: true,
      isEmergency: false,
      explanation,
      disclaimer: STANDARD_DISCLAIMER,
    });
  } catch (err) {
    return next(err);
  }
}
