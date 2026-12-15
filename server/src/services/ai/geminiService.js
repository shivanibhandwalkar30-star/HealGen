import { GoogleGenAI } from '@google/genai';
import {
  config,
  isGeminiConfigured,
  resolveGeminiApiKey,
  resolveGeminiModel,
} from '../../config/env.js';
import {
  REPORT_EXPLANATION_SYSTEM_PROMPT,
  REPORT_SUMMARIZATION_SYSTEM_PROMPT,
  TERMINOLOGY_EXPLANATION_SYSTEM_PROMPT,
  HEALTHCARE_CHATBOT_SYSTEM_PROMPT,
  MEDICINE_EXPLANATION_SYSTEM_PROMPT,
  PATIENT_MENTALITY_BRIEF_SYSTEM_PROMPT,
} from './prompts.js';

const FALLBACK_MODELS = [
  'gemini-3.5-flash',
  'gemini-3.5-flash-lite',
  'gemini-2.5-flash',
  'gemini-2.5-flash-lite',
  'gemini-2.0-flash',
];
let genAIClient = null;
let lastUsedApiKey = '';

function getClient() {
  if (!isGeminiConfigured()) {
    const err = new Error(
      'The AI service is not configured on the server. Add the AI API key to server/.env.'
    );
    err.statusCode = 503;
    err.code = 'GEMINI_NOT_CONFIGURED';
    throw err;
  }

  const activeKey = resolveGeminiApiKey();
  if (!genAIClient || lastUsedApiKey !== activeKey) {
    genAIClient = new GoogleGenAI({ apiKey: activeKey });
    lastUsedApiKey = activeKey;
  }
  return genAIClient;
}

async function generateWithFallback(ai, { contents, config: genConfig }) {
  const preferred = resolveGeminiModel();
  const candidates = [preferred, ...FALLBACK_MODELS.filter((m) => m !== preferred)];
  let lastError = null;

  for (let pass = 0; pass < 2; pass += 1) {
    let sawRateLimit = false;

    for (const model of candidates) {
      try {
        const response = await ai.models.generateContent({
          model,
          contents,
          config: genConfig,
        });
        return { response, modelUsed: model };
      } catch (err) {
        lastError = err;
        const status = err?.status || err?.statusCode;
        const msg = String(err?.message || '');
        const isRateLimit =
          status === 429 || /quota|resource_exhausted|rate limit/i.test(msg);
        const isRetryableModelIssue =
          isRateLimit ||
          status === 404 ||
          status === 503 ||
          /not found|no longer available|unavailable|high demand/i.test(msg);

        if (isRateLimit) sawRateLimit = true;
        if (!isRetryableModelIssue) {
          throw err;
        }
      }
    }

    if (!sawRateLimit || pass === 1) break;
    await new Promise((resolve) => setTimeout(resolve, 1200));
  }

  throw lastError;
}

function parseJsonSafely(rawText) {
  if (!rawText || typeof rawText !== 'string') {
    throw new Error('Empty AI response received.');
  }
  const trimmed = rawText.trim();
  // Strip accidental markdown code fences if present
  const cleaned = trimmed
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  return JSON.parse(cleaned);
}

function wrapGeminiError(err) {
  if (err?.code === 'GEMINI_NOT_CONFIGURED') {
    return err;
  }
  const msg = String(err?.message || '');
  const status = err?.status || err?.statusCode;

  if (
    status === 401 ||
    status === 403 ||
    /api_key_invalid|api key.*not valid|api key.*invalid|permission_denied|unauthenticated/i.test(
      msg
    ) ||
    (status === 400 && /api key/i.test(msg))
  ) {
    const wrapped = new Error(
      'The AI service rejected the API key. Set a valid Google AI Studio GEMINI_API_KEY (starts with "AIza") in server/.env.'
    );
    wrapped.statusCode = 502;
    wrapped.code = 'GEMINI_AUTH_ERROR';
    return wrapped;
  }

  if (status === 429 || /quota|resource_exhausted|rate limit/i.test(msg)) {
    const wrapped = new Error(
      'The AI service rate limit or quota was exceeded. Please wait a moment and try again.'
    );
    wrapped.statusCode = 429;
    wrapped.code = 'GEMINI_QUOTA_EXCEEDED';
    return wrapped;
  }

  if (status === 404 || /model.*not found/i.test(msg)) {
    const wrapped = new Error(
      `The configured AI model was not found. Check the AI model setting in server/.env.`
    );
    wrapped.statusCode = 502;
    wrapped.code = 'GEMINI_MODEL_ERROR';
    return wrapped;
  }

  const wrapped = new Error(
    msg || 'Failed to communicate with the AI service.'
  );
  wrapped.statusCode = 502;
  wrapped.code = 'GEMINI_UPSTREAM_ERROR';
  return wrapped;
}

/**
 * Analyze and explain a reviewed medical report using separate AI calls/prompts
 * for structured explanation and patient-friendly summarization.
 */
export async function analyzeMedicalReport(reportText) {
  const ai = getClient();

  const explanationPrompt = `Analyze the following medical report text strictly according to your instructions. Preserve exact numbers, units, and reference ranges from the text, and never invent values or reference ranges.

--- BEGIN SUPPLIED MEDICAL REPORT TEXT ---
${reportText}
--- END SUPPLIED MEDICAL REPORT TEXT ---`;

  const summaryPrompt = `Provide a clear, 3-5 sentence plain-English educational summary of the following medical report text. Do not diagnose or recommend treatments.

--- BEGIN SUPPLIED MEDICAL REPORT TEXT ---
${reportText}
--- END SUPPLIED MEDICAL REPORT TEXT ---`;

  try {
    const [explanationResult, summaryResult] = await Promise.all([
      generateWithFallback(ai, {
        contents: explanationPrompt,
        config: {
          systemInstruction: REPORT_EXPLANATION_SYSTEM_PROMPT,
          temperature: 0.15,
          responseMimeType: 'application/json',
        },
      }),
      generateWithFallback(ai, {
        contents: summaryPrompt,
        config: {
          systemInstruction: REPORT_SUMMARIZATION_SYSTEM_PROMPT,
          temperature: 0.2,
        },
      }),
    ]);

    const structuredExplanation = parseJsonSafely(explanationResult.response.text);
    const dedicatedSummary = (summaryResult.response.text || '').trim();

    return {
      reportOverview: structuredExplanation.reportOverview || {
        documentType: 'Medical Report',
        patientContextNotice: 'Educational explanation only. Not a medical diagnosis.',
      },
      plainEnglishSummary:
        dedicatedSummary || structuredExplanation.plainEnglishSummary || '',
      structuredSummary: structuredExplanation.plainEnglishSummary || '',
      reportedItems: Array.isArray(structuredExplanation.reportedItems)
        ? structuredExplanation.reportedItems
        : [],
      terminologyGlossary: Array.isArray(structuredExplanation.terminologyGlossary)
        ? structuredExplanation.terminologyGlossary
        : [],
      missingOrUnclear: Array.isArray(structuredExplanation.missingOrUnclear)
        ? structuredExplanation.missingOrUnclear
        : [],
      questionsForDoctor: Array.isArray(structuredExplanation.questionsForDoctor)
        ? structuredExplanation.questionsForDoctor
        : [],
      modelUsed: explanationResult.modelUsed,
    };
  } catch (err) {
    throw wrapGeminiError(err);
  }
}

/**
 * Explain a medical term in simple English using AI.
 */
export async function explainMedicalTerm(term, contextNote = '') {
  const ai = getClient();

  const userPrompt = contextNote
    ? `Explain the medical term "${term}" in simple educational English. Additional context: ${contextNote}`
    : `Explain the medical term "${term}" in simple educational English.`;

  try {
    const { response, modelUsed } = await generateWithFallback(ai, {
      contents: userPrompt,
      config: {
        systemInstruction: TERMINOLOGY_EXPLANATION_SYSTEM_PROMPT,
        temperature: 0.2,
        responseMimeType: 'application/json',
      },
    });

    const parsed = parseJsonSafely(response.text);
    return {
      term: parsed.term || term,
      simpleDefinition: parsed.simpleDefinition || '',
      educationalExample: parsed.educationalExample || '',
      typicalContext: parsed.typicalContext || '',
      commonUnits: parsed.commonUnits || 'N/A',
      relatedTerms: Array.isArray(parsed.relatedTerms) ? parsed.relatedTerms : [],
      modelUsed,
    };
  } catch (err) {
    throw wrapGeminiError(err);
  }
}

/**
 * Explain a medicine in structured educational terms using AI.
 * Used as a fallback when the curated local medicine reference has no match.
 */
export async function explainMedicine(medicineName) {
  const ai = getClient();

  const userPrompt = `Explain the medicine "${medicineName}" in structured educational terms. If the name is ambiguous or not a medicine, set confidence to low and explain the uncertainty instead of inventing facts.`;

  try {
    const { response, modelUsed } = await generateWithFallback(ai, {
      contents: userPrompt,
      config: {
        systemInstruction: MEDICINE_EXPLANATION_SYSTEM_PROMPT,
        temperature: 0.15,
        responseMimeType: 'application/json',
      },
    });

    const parsed = parseJsonSafely(response.text);
    const steps = Array.isArray(parsed.howToUse) ? parsed.howToUse : [];
    return {
      id: `ai-${String(medicineName).toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 60)}`,
      name: parsed.name || medicineName,
      genericName: parsed.genericName || 'Not sure',
      brandNames: Array.isArray(parsed.brandNames) ? parsed.brandNames : [],
      category: parsed.category || 'General Medicine',
      prescriptionRequired: Boolean(parsed.prescriptionRequired),
      forms: Array.isArray(parsed.forms) ? parsed.forms : [],
      uses: Array.isArray(parsed.uses) ? parsed.uses : [],
      howToUse: steps
        .map((step) => ({
          title: String(step?.title || '').trim(),
          detail: String(step?.detail || '').trim(),
        }))
        .filter((step) => step.title || step.detail),
      generalDosage: parsed.generalDosage || '',
      avoid: Array.isArray(parsed.avoid) ? parsed.avoid : [],
      warnings: Array.isArray(parsed.warnings) ? parsed.warnings : [],
      sideEffects: Array.isArray(parsed.sideEffects) ? parsed.sideEffects : [],
      interactions: Array.isArray(parsed.interactions) ? parsed.interactions : [],
      storage: parsed.storage || '',
      whenToSeekHelp: Array.isArray(parsed.whenToSeekHelp) ? parsed.whenToSeekHelp : [],
      confidence: parsed.confidence || 'low',
      disclaimer:
        parsed.disclaimer ||
        'General education only. Follow your prescription and pharmacist instructions.',
      source: 'ai',
      modelUsed,
    };
  } catch (err) {
    throw wrapGeminiError(err);
  }
}

/**
 * Generate a safe educational healthcare chatbot response preserving conversation context.
 */
export async function generateHealthcareChatReply({ message, history = [] }) {
  const ai = getClient();

  const contents = [
    ...history.map((item) => ({
      role: item.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: item.content }],
    })),
    {
      role: 'user',
      parts: [{ text: message }],
    },
  ];

  try {
    const { response, modelUsed } = await generateWithFallback(ai, {
      contents,
      config: {
        systemInstruction: HEALTHCARE_CHATBOT_SYSTEM_PROMPT,
        temperature: 0.35,
      },
    });

    const replyText = (response.text || '').trim();
    if (!replyText) {
      throw new Error('Empty response returned from the AI chatbot.');
    }

    return {
      reply: replyText,
      modelUsed,
    };
  } catch (err) {
    throw wrapGeminiError(err);
  }
}

function buildFallbackPatientBrief({
  patientName,
  reason,
  consultationMessages,
  chatbotMessages,
  sharedReports,
}) {
  const allTexts = [
    reason,
    ...consultationMessages.map((m) => m.content),
    ...chatbotMessages.map((m) => m.content),
  ]
    .filter(Boolean)
    .join('\n');

  const lower = allTexts.toLowerCase();
  const urgentRe = /\b(chest pain|can'?t breathe|shortness of breath|severe|bleeding|emergency|panic|terrified|fainting|suicid)\b/i;
  const anxiousRe = /\b(worried|anxious|scared|fear|nervous|stress|overwhelmed|afraid|serious|danger|high|abnormal|confused|don'?t understand)\b/i;

  let mentalityLabel = 'Calm & Seeking Clarity';
  let distressLevel = 'low';
  const emotionalCues = [];

  if (urgentRe.test(lower)) {
    mentalityLabel = 'Urgent / High Distress';
    distressLevel = 'high';
    emotionalCues.push('Urgent or severe symptom keywords mentioned');
  } else if (anxiousRe.test(lower)) {
    mentalityLabel = 'Anxious & Seeking Reassurance';
    distressLevel = 'moderate';
    emotionalCues.push('Expressing worry or uncertainty about results');
  } else if (allTexts.trim()) {
    emotionalCues.push('Proactive health inquiry');
  } else {
    mentalityLabel = 'Minimal Input So Far';
    emotionalCues.push('Patient has not sent detailed messages yet');
  }

  const latestQuestions = [...consultationMessages, ...chatbotMessages]
    .map((m) => m.content)
    .filter(Boolean)
    .slice(-3);

  const patientConcernsSummary = latestQuestions.length
    ? `${patientName || 'The patient'} raised ${latestQuestions.length} recent note(s)/question(s): "${latestQuestions.join(' | ').slice(0, 260)}".`
    : reason
    ? `Consultation reason: "${reason}". No detailed chat messages yet.`
    : 'No chat messages or questions recorded yet.';

  const reportSnapshot = sharedReports.length
    ? `${sharedReports.length} report(s) uploaded (${sharedReports.map((r) => r.fileName).join(', ')}). ${
        sharedReports[0]?.extractedText
          ? `Excerpt: ${sharedReports[0].extractedText.slice(0, 220).replace(/\s+/g, ' ')}...`
          : 'No selectable text extracted; review attached file.'
      }`
    : 'No medical report uploaded in this consultation yet.';

  const communicationTip =
    distressLevel === 'high'
      ? 'Check for urgent red-flag symptoms immediately, reassure calmly, and advise emergency care if needed.'
      : distressLevel === 'moderate'
      ? 'Start with calm reassurance in simple language before walking through individual numbers and next steps.'
      : 'Provide a clear, structured review of their questions and uploaded report findings.';

  return {
    mentalityLabel,
    distressLevel,
    emotionalCues,
    patientConcernsSummary,
    reportSnapshot,
    communicationTip,
    suggestedReportOutline: `Consultation Summary for ${patientName || 'Patient'}\n\n1. Concerns Discussed:\n- ${
      reason || latestQuestions[0] || 'General report review'
    }\n\n2. Findings Reviewed:\n- ${
      sharedReports.length ? sharedReports.map((r) => r.fileName).join(', ') : 'Pending report review'
    }\n\n3. Doctor Guidance & Next Steps:\n- `,
    source: 'heuristic-fallback',
    modelUsed: 'local-fallback',
  };
}

/**
 * Summarize a patient's mentality, concerns, and uploaded reports in short,
 * readable form strictly for the assigned doctor.
 */
export async function analyzePatientMentalityForDoctor({
  patient,
  reason = '',
  consultationMessages = [],
  chatbotMessages = [],
  sharedReports = [],
}) {
  const hasAnySignal =
    Boolean(reason?.trim()) ||
    consultationMessages.length > 0 ||
    chatbotMessages.length > 0 ||
    sharedReports.length > 0;

  if (!hasAnySignal || !isGeminiConfigured()) {
    return buildFallbackPatientBrief({
      patientName: patient?.name,
      reason,
      consultationMessages,
      chatbotMessages,
      sharedReports,
    });
  }

  const ai = getClient();

  const consultLines = consultationMessages
    .slice(-25)
    .map((m) => `- [${m.createdAt || ''}] ${m.content}`)
    .join('\n');

  const chatbotLines = chatbotMessages
    .slice(-15)
    .map((m) => `- [${m.createdAt || ''}] ${m.content}`)
    .join('\n');

  const reportSections = sharedReports
    .slice(0, 5)
    .map(
      (r, idx) =>
        `Report ${idx + 1}: ${r.fileName}\n${
          r.extractedText ? r.extractedText.slice(0, 4000) : '[No extracted text — image/scanned file]'
        }`
    )
    .join('\n\n---\n\n');

  const prompt = `Prepare a short doctor-readable patient mentality & clinical context brief.

PATIENT PROFILE:
- Name: ${patient?.name || 'Patient'}
- Age / Sex: ${patient?.age ?? 'N/A'} / ${patient?.sex || 'N/A'}
- Known Conditions: ${patient?.conditions || 'None listed'}
- Allergies: ${patient?.allergies || 'None listed'}
- Current Medications: ${patient?.medications || 'None listed'}
- Initial Consultation Reason: ${reason || 'Not specified'}

PATIENT MESSAGES IN THIS CONSULTATION:
${consultLines || 'None yet'}

PATIENT'S RECENT AI HEALTH CHATBOT QUESTIONS:
${chatbotLines || 'None'}

PATIENT'S UPLOADED REPORTS TO THIS DOCTOR:
${reportSections || 'No reports uploaded yet'}`;

  try {
    const { response, modelUsed } = await generateWithFallback(ai, {
      contents: prompt,
      config: {
        systemInstruction: PATIENT_MENTALITY_BRIEF_SYSTEM_PROMPT,
        temperature: 0.2,
        responseMimeType: 'application/json',
      },
    });

    const parsed = parseJsonSafely(response.text);
    const level = ['low', 'moderate', 'high'].includes(parsed.distressLevel)
      ? parsed.distressLevel
      : 'low';

    return {
      mentalityLabel: String(parsed.mentalityLabel || 'Calm & Seeking Clarity').trim(),
      distressLevel: level,
      emotionalCues: Array.isArray(parsed.emotionalCues)
        ? parsed.emotionalCues.map((c) => String(c || '').trim()).filter(Boolean).slice(0, 5)
        : [],
      patientConcernsSummary: String(parsed.patientConcernsSummary || '').trim(),
      reportSnapshot: String(parsed.reportSnapshot || '').trim(),
      communicationTip: String(parsed.communicationTip || '').trim(),
      suggestedReportOutline: String(parsed.suggestedReportOutline || '').trim(),
      source: 'ai',
      modelUsed,
    };
  } catch {
    return buildFallbackPatientBrief({
      patientName: patient?.name,
      reason,
      consultationMessages,
      chatbotMessages,
      sharedReports,
    });
  }
}
