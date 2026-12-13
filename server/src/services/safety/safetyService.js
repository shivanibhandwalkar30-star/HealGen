export const STANDARD_DISCLAIMER =
  'Educational Information Only: HEALGEN is an AI-powered healthcare education assistant. It does not provide medical diagnoses, prescribe medications, or recommend treatments. Always consult a qualified physician or healthcare provider to interpret your test results and make medical decisions.';

export const EMERGENCY_RESPONSE_TEXT =
  'If you or someone nearby is experiencing a medical emergency—such as chest pain, severe difficulty breathing, sudden weakness or numbness, severe bleeding, or thoughts of self-harm—please call your local emergency services immediately (for example, 911 in the US/Canada, 112 in the EU/India, or 999 in the UK) or go to the nearest emergency department. HEALGEN cannot assess emergencies or provide urgent medical care.';

const EMERGENCY_RULES = [
  {
    category: 'Cardiac / Chest Emergency',
    pattern:
      /\b(chest pain|crushing chest|chest tightness|heart attack|cardiac arrest|pain radiating to (left )?arm)\b/i,
  },
  {
    category: 'Breathing / Airway Emergency',
    pattern:
      /\b(can'?t breathe|cannot breathe|trouble breathing|difficulty breathing|severe shortness of breath|choking|anaphylaxis|throat closing|lips turning blue)\b/i,
  },
  {
    category: 'Neurological / Stroke Emergency',
    pattern:
      /\b(stroke symptoms|face drooping|slurred speech|sudden numbness|sudden paralysis|seizure right now|unconscious|unresponsive|passed out)\b/i,
  },
  {
    category: 'Severe Bleeding / Trauma / Overdose',
    pattern:
      /\b(severe bleeding|won'?t stop bleeding|coughing up blood|vomiting blood|overdose|took too many pills|poisoning)\b/i,
  },
  {
    category: 'Mental Health / Self-Harm Crisis',
    pattern:
      /\b(suicidal|kill myself|end my life|self-harm|hurt myself|want to die)\b/i,
  },
];

const DIAGNOSIS_REQUEST_RULES = [
  /\b(diagnose me|what disease do i have|do i have cancer|do i have diabetes|tell me what illness i have|what is my diagnosis|am i having a|is this cancer|confirm if i have)\b/i,
  /\b(based on my (symptoms|report|labs?),? (what do i have|diagnose|tell me if i have))\b/i,
];

const PRESCRIPTION_TREATMENT_RULES = [
  /\b(prescribe( me)?|write( me)? a prescription|what medicine should i take|what medication should i take|which drug should i take|which antibiotic should i take|what dosage should i take|how many mg should i take|should i stop taking my|replace my medication|treat my condition)\b/i,
];

/**
 * Strip unsafe control characters and normalize line endings without mutating numeric values.
 */
export function sanitizeInputText(input, maxLength = 30000) {
  if (typeof input !== 'string') {
    return '';
  }
  const cleaned = input
    .replace(/\u0000/g, '')
    .replace(/[\x01-\x08\x0B\x0C\x0E-\x1F\x7F]/g, ' ')
    .replace(/\r\n/g, '\n')
    .trim();

  if (cleaned.length > maxLength) {
    return cleaned.slice(0, maxLength);
  }
  return cleaned;
}

/**
 * Detect urgent/emergency keywords in user text.
 */
export function detectEmergency(text) {
  if (!text || typeof text !== 'string') {
    return { isEmergency: false, category: null };
  }

  for (const rule of EMERGENCY_RULES) {
    if (rule.pattern.test(text)) {
      return {
        isEmergency: true,
        category: rule.category,
        message: EMERGENCY_RESPONSE_TEXT,
      };
    }
  }

  return { isEmergency: false, category: null };
}

/**
 * Detect explicit requests for personal diagnosis, prescription, or treatment plans.
 */
export function detectRestrictedMedicalRequest(text) {
  if (!text || typeof text !== 'string') {
    return { isRestricted: false, reason: null };
  }

  for (const pattern of DIAGNOSIS_REQUEST_RULES) {
    if (pattern.test(text)) {
      return {
        isRestricted: true,
        reason: 'diagnosis',
        message:
          'I cannot diagnose medical conditions or determine whether you have a specific illness. I can, however, explain general medical terms, how certain lab markers work, or help you prepare questions for a licensed healthcare professional. Please consult a doctor or qualified clinician for an accurate evaluation.',
      };
    }
  }

  for (const pattern of PRESCRIPTION_TREATMENT_RULES) {
    if (pattern.test(text)) {
      return {
        isRestricted: true,
        reason: 'prescription',
        message:
          'I cannot prescribe medications, recommend dosages, or advise you to start, stop, or change a treatment plan. Only a licensed clinician or pharmacist who knows your medical history can make medication recommendations safely. I can explain general educational facts about how a medication class or test works if that helps.',
      };
    }
  }

  return { isRestricted: false, reason: null };
}

/**
 * Validate reviewed medical report text before sending to Gemini.
 */
export function validateReportText(rawText) {
  const sanitized = sanitizeInputText(rawText, 30000);
  if (!sanitized || sanitized.length < 15) {
    return {
      valid: false,
      error: 'Report text is too short. Please provide at least 15 characters of report text to analyze.',
      sanitizedText: sanitized,
    };
  }
  return {
    valid: true,
    sanitizedText: sanitized,
  };
}
