import { z } from 'zod';
import {
  MEDICINE_CATEGORIES,
  MEDICINE_DISCLAIMER,
  MEDICINES,
} from '../data/medicines.js';
import { explainMedicine } from '../services/ai/geminiService.js';
import {
  STANDARD_DISCLAIMER,
  detectEmergency,
  sanitizeInputText,
} from '../services/safety/safetyService.js';

const explainSchema = z.object({
  query: z
    .string({ required_error: 'A medicine name is required.' })
    .trim()
    .min(2, 'Please enter a medicine name.')
    .max(120, 'Medicine name must be 120 characters or fewer.'),
});

function summaryOf(entry) {
  return {
    id: entry.id,
    name: entry.name,
    genericName: entry.genericName,
    brandNames: entry.brandNames || [],
    category: entry.category,
    prescriptionRequired: Boolean(entry.prescriptionRequired),
    forms: entry.forms || [],
    uses: entry.uses || [],
    source: entry.source || 'curated',
  };
}

export function getMedicines(req, res) {
  const search =
    typeof req.query.search === 'string' ? req.query.search.trim().toLowerCase() : '';
  const category =
    typeof req.query.category === 'string' ? req.query.category.trim() : 'All';

  const filtered = MEDICINES.filter((entry) => {
    const matchesCategory =
      !category || category === 'All' || entry.category === category;
    if (!matchesCategory) return false;
    if (!search) return true;

    const haystack = [
      entry.name,
      entry.genericName,
      entry.category,
      ...(entry.brandNames || []),
      ...(entry.uses || []),
      ...(entry.forms || []),
    ]
      .join(' ')
      .toLowerCase();

    return haystack.includes(search);
  });

  return res.status(200).json({
    success: true,
    total: filtered.length,
    categories: MEDICINE_CATEGORIES,
    medicines: filtered.map(summaryOf),
    disclaimer: MEDICINE_DISCLAIMER,
  });
}

export function getMedicineById(req, res) {
  const entry = MEDICINES.find((item) => item.id === req.params.id);
  if (!entry) {
    return res.status(404).json({
      success: false,
      error: 'Medicine not found in the curated reference.',
    });
  }
  return res.status(200).json({
    success: true,
    medicine: { ...entry, source: 'curated' },
    disclaimer: MEDICINE_DISCLAIMER,
  });
}

export async function postExplainMedicine(req, res, next) {
  try {
    const parsed = explainSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        error: parsed.error.issues[0]?.message || 'Invalid medicine lookup request.',
      });
    }

    const query = sanitizeInputText(parsed.data.query, 120);

    const emergencyCheck = detectEmergency(query);
    if (emergencyCheck.isEmergency) {
      return res.status(200).json({
        success: true,
        isEmergency: true,
        emergencyMessage: emergencyCheck.message,
        medicine: null,
        disclaimer: STANDARD_DISCLAIMER,
      });
    }

    // Prefer an exact curated match before calling the AI.
    const normalized = query.toLowerCase();
    const localMatch =
      MEDICINES.find((item) => item.id === normalized) ||
      MEDICINES.find(
        (item) =>
          item.name.toLowerCase() === normalized ||
          item.genericName.toLowerCase() === normalized ||
          (item.brandNames || []).some((brand) => brand.toLowerCase() === normalized)
      );

    if (localMatch) {
      return res.status(200).json({
        success: true,
        isEmergency: false,
        medicine: { ...localMatch, source: 'curated' },
        disclaimer: MEDICINE_DISCLAIMER,
      });
    }

    const medicine = await explainMedicine(query);

    return res.status(200).json({
      success: true,
      isEmergency: false,
      medicine,
      disclaimer: MEDICINE_DISCLAIMER,
    });
  } catch (err) {
    return next(err);
  }
}
