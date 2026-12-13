import { z } from 'zod';
import { db, nowIso, randomUUID } from '../db/database.js';
import { generateHealthcareChatReply } from '../services/ai/geminiService.js';
import {
  STANDARD_DISCLAIMER,
  detectEmergency,
  detectRestrictedMedicalRequest,
  sanitizeInputText,
} from '../services/safety/safetyService.js';

const chatSchema = z.object({
  message: z
    .string({ required_error: 'Message is required.' })
    .min(1, 'Please enter a healthcare education question.')
    .max(2000, 'Message is too long (maximum 2,000 characters).'),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().max(4000),
      })
    )
    .max(20)
    .optional()
    .default([]),
});

function mapMessageRow(row) {
  return {
    id: row.id,
    role: row.role,
    content: row.content,
    isEmergency: Boolean(row.is_emergency),
    isRefusal: Boolean(row.is_refusal),
    modelUsed: row.model_used || undefined,
    createdAt: row.created_at,
  };
}

function loadHistory(userId, limit = 20) {
  const rows = db
    .prepare(
      `SELECT * FROM chat_messages
       WHERE user_id = ?
       ORDER BY created_at DESC
       LIMIT ?`
    )
    .all(userId, limit);
  return rows.reverse();
}

function saveTurn(userId, userContent, assistant) {
  const timestamp = nowIso();
  const insert = db.prepare(
    `INSERT INTO chat_messages
      (id, user_id, role, content, is_emergency, is_refusal, model_used, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  );
  const run = db.transaction(() => {
    insert.run(
      randomUUID(),
      userId,
      'user',
      userContent,
      0,
      0,
      null,
      timestamp
    );
    insert.run(
      randomUUID(),
      userId,
      'assistant',
      assistant.content,
      assistant.isEmergency ? 1 : 0,
      assistant.isRefusal ? 1 : 0,
      assistant.modelUsed || null,
      timestamp
    );
  });
  run();
}

export async function postChatMessage(req, res, next) {
  try {
    const parsed = chatSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        error: parsed.error.issues[0]?.message || 'Invalid chat request.',
      });
    }

    const sanitizedMessage = sanitizeInputText(parsed.data.message, 2000);
    if (!sanitizedMessage) {
      return res.status(400).json({
        success: false,
        error: 'Please enter a non-empty question.',
      });
    }

    // Conversation memory is stored per user in the database so every profile
    // keeps its own chat history and context.
    const storedHistory = loadHistory(req.user.id, 20).map((row) => ({
      role: row.role === 'assistant' ? 'assistant' : 'user',
      content: row.content,
    }));

    // 1. Emergency detection guardrail
    const emergencyCheck = detectEmergency(sanitizedMessage);
    if (emergencyCheck.isEmergency) {
      saveTurn(req.user.id, sanitizedMessage, {
        content: emergencyCheck.message,
        isEmergency: true,
        modelUsed: 'safety-guardrail',
      });
      return res.status(200).json({
        success: true,
        reply: emergencyCheck.message,
        isEmergency: true,
        emergencyCategory: emergencyCheck.category,
        isRefusal: false,
        modelUsed: 'safety-guardrail',
        disclaimer: STANDARD_DISCLAIMER,
      });
    }

    // 2. Diagnosis / Prescription refusal guardrail
    const restrictedCheck = detectRestrictedMedicalRequest(sanitizedMessage);
    if (restrictedCheck.isRestricted) {
      saveTurn(req.user.id, sanitizedMessage, {
        content: restrictedCheck.message,
        isRefusal: true,
        modelUsed: 'safety-guardrail',
      });
      return res.status(200).json({
        success: true,
        reply: restrictedCheck.message,
        isEmergency: false,
        isRefusal: true,
        refusalReason: restrictedCheck.reason,
        modelUsed: 'safety-guardrail',
        disclaimer: STANDARD_DISCLAIMER,
      });
    }

    // 3. Generate safe educational response via the AI service
    const aiResult = await generateHealthcareChatReply({
      message: sanitizedMessage,
      history: storedHistory,
    });

    saveTurn(req.user.id, sanitizedMessage, {
      content: aiResult.reply,
      modelUsed: aiResult.modelUsed,
    });

    return res.status(200).json({
      success: true,
      reply: aiResult.reply,
      isEmergency: false,
      isRefusal: false,
      modelUsed: aiResult.modelUsed,
      disclaimer: STANDARD_DISCLAIMER,
    });
  } catch (err) {
    return next(err);
  }
}

export function getChatHistory(req, res) {
  const limit = Math.min(
    Math.max(Number(req.query.limit) || 50, 1),
    200
  );
  const rows = db
    .prepare(
      `SELECT * FROM chat_messages
       WHERE user_id = ?
       ORDER BY created_at ASC
       LIMIT ?`
    )
    .all(req.user.id, limit);
  return res.status(200).json({
    success: true,
    total: rows.length,
    messages: rows.map(mapMessageRow),
  });
}

export function deleteChatHistory(req, res) {
  db.prepare('DELETE FROM chat_messages WHERE user_id = ?').run(req.user.id);
  return res.status(200).json({
    success: true,
    message: 'Chat history cleared for this profile.',
  });
}
