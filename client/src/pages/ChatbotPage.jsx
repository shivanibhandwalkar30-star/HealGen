import React, { useState, useRef, useEffect } from 'react';
import {
  Send,
  MessageSquareHeart,
  Sparkles,
  Trash2,
  ShieldAlert,
  ShieldCheck,
  Loader2,
  User,
  Bot,
  AlertTriangle,
} from 'lucide-react';
import { sendChatMessage, fetchChatHistory, clearChatHistory } from '../services/api';

const STARTER_QUESTIONS = [
  'What can you do?',
  'What does Hemoglobin A1c (HbA1c) measure?',
  'How is a metformin tablet usually taken, and what should I avoid?',
  'What is the difference between LDL and HDL cholesterol?',
  'Why is blood pressure written as two numbers like 120/80 mmHg?',
  'What are common side effects and warnings for ibuprofen?',
];

const INITIAL_ASSISTANT_MESSAGE = {
  id: 'welcome-msg',
  role: 'assistant',
  content:
    'Hello! I am HEALGEN, your health and medication education assistant. Ask me about a medicine, a lab test, or a medical term — or type "hi" to get started.',
  isEmergency: false,
  isRefusal: false,
};

function FormattedLines({ text }) {
  return (
    <div className="mt-1 space-y-1">
      {String(text || '')
        .split('\n')
        .map((line, index) => {
          const bulletMatch = line.match(/^\s*[-•*]\s+(.*)$/);
          if (bulletMatch) {
            return (
              <div key={`${line}-${index}`} className="flex items-start gap-1.5">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-heal-500" />
                <span className="whitespace-pre-line">{bulletMatch[1]}</span>
              </div>
            );
          }
          if (!line.trim()) return null;
          return (
            <p key={`${line}-${index}`} className="whitespace-pre-line">
              {line}
            </p>
          );
        })}
    </div>
  );
}

function AssistantMessageBody({ content }) {
  const raw = String(content || '').replace(/\r\n/g, '\n');

  const cleanLine = (line) =>
    line
      .replace(/\*\*/g, '')
      .replace(/^#{1,6}\s*/, '')
      .trim();

  const sections = [];
  let currentLines = [];
  let sawBlank = false;

  const pushSection = () => {
    const text = currentLines.join('\n').trim();
    if (text) sections.push(text);
    currentLines = [];
    sawBlank = false;
  };

  for (const rawLine of raw.split('\n')) {
    const line = cleanLine(rawLine);
    if (!line) {
      if (currentLines.length > 0) sawBlank = true;
      continue;
    }

    const startsNewStage =
      /^Step\s*\d+/i.test(line) ||
      /^(Short description|Short answer|Quick answer|Summary)\b/i.test(line);

    if (currentLines.length > 0 && (sawBlank || startsNewStage)) {
      pushSection();
    }

    currentLines.push(line);
    sawBlank = false;
  }
  pushSection();

  const renderedBlocks = sections
    .map((section, sectionIndex) => {
      const lines = section.split('\n');
      const first = lines[0];
      const stepMatch = first.match(/^Step\s*(\d+)\s*[—–:.)\-]?\s*(.+)$/i);
      const summaryMatch = first.match(
        /^(Short description|Short answer|Quick answer|Summary)\s*[—–:.)\-]?\s*(.*)$/i
      );

      if (stepMatch) {
        return {
          type: 'step',
          number: stepMatch[1],
          title: stepMatch[2],
          text: lines.slice(1).join('\n').trim(),
        };
      }

      if (summaryMatch) {
        return {
          type: 'summary',
          text: [summaryMatch[2], ...lines.slice(1)].filter(Boolean).join('\n').trim(),
        };
      }

      if (sectionIndex === 0) {
        return { type: 'summary', text: section };
      }

      return { type: 'paragraph', text: section };
    })
    .filter((block) => block.type === 'step' || block.text);

  if (renderedBlocks.length === 0) {
    return <span className="whitespace-pre-wrap">{raw}</span>;
  }

  return (
    <div className="space-y-2.5">
      {renderedBlocks.map((block, index) => {
        if (block.type === 'summary') {
          return (
            <div
              key={`${block.type}-${index}`}
              className="whitespace-pre-line rounded-xl border border-sky-200 bg-white/80 px-3 py-2 text-slate-800"
            >
              {block.text}
            </div>
          );
        }

        if (block.type === 'step') {
          return (
            <div key={`${block.type}-${index}`} className="flex items-start gap-2.5">
              <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-heal-600 text-[11px] font-bold text-white">
                {block.number}
              </span>
              <div className="min-w-0">
                <div className="font-semibold text-slate-900">{block.title}</div>
                {block.text && <FormattedLines text={block.text} />}
              </div>
            </div>
          );
        }

        return (
          <FormattedLines key={`${block.type}-${index}`} text={block.text} />
        );
      })}
    </div>
  );
}

export default function ChatbotPage({
  onChatTurn,
  onHistoryCleared,
  aiConfigured = true,
  initialDraft = '',
  onClearInitialDraft,
}) {
  const [messages, setMessages] = useState([INITIAL_ASSISTANT_MESSAGE]);
  const [input, setInput] = useState('');

  useEffect(() => {
    if (initialDraft) {
      setInput(initialDraft);
      onClearInitialDraft?.();
    }
  }, [initialDraft, onClearInitialDraft]);
  const [isSending, setIsSending] = useState(false);
  const [isLoadingHistory, setIsLoadingHistory] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const messagesContainerRef = useRef(null);

  useEffect(() => {
    let active = true;

    async function loadHistory() {
      try {
        const data = await fetchChatHistory(100);
        if (!active) return;
        const stored = (data.messages || []).map((msg) => ({
          id: msg.id,
          role: msg.role,
          content: msg.content,
          isEmergency: Boolean(msg.isEmergency),
          isRefusal: Boolean(msg.isRefusal),
          modelUsed: msg.modelUsed,
        }));
        setMessages([INITIAL_ASSISTANT_MESSAGE, ...stored]);
      } catch (err) {
        if (!active) return;
        // A missing history should not block chatting; show a gentle notice.
        setErrorMsg(err.message || 'Could not load your saved chat history.');
      } finally {
        if (active) setIsLoadingHistory(false);
      }
    }

    loadHistory();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const el = messagesContainerRef.current;
    if (el) {
      el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
    }
  }, [messages, isSending]);

  const handleSend = async (overrideText) => {
    const text = (overrideText ?? input).trim();
    if (!text || isSending) return;

    setErrorMsg('');
    const userMsg = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: text,
    };

    const historyForApi = messages
      .filter((m) => m.id !== 'welcome-msg')
      .map((m) => ({ role: m.role, content: m.content }));

    setMessages((prev) => [...prev, userMsg]);
    if (!overrideText) setInput('');
    setIsSending(true);

    try {
      const data = await sendChatMessage(text, historyForApi);
      const botMsg = {
        id: `bot-${Date.now()}`,
        role: 'assistant',
        content: data.reply,
        isEmergency: Boolean(data.isEmergency),
        emergencyCategory: data.emergencyCategory || null,
        isRefusal: Boolean(data.isRefusal),
        modelUsed: data.modelUsed,
      };
      setMessages((prev) => [...prev, botMsg]);
      onChatTurn?.();
    } catch (err) {
      setErrorMsg(err.message || 'Could not reach the HEALGEN chatbot service.');
    } finally {
      setIsSending(false);
    }
  };

  const handleClear = async () => {
    if (isSending) return;
    setErrorMsg('');
    try {
      await clearChatHistory();
      setMessages([INITIAL_ASSISTANT_MESSAGE]);
      onHistoryCleared?.();
    } catch (err) {
      setErrorMsg(err.message || 'Could not clear your saved chat history.');
    }
  };

  return (
    <div className="space-y-4">
      <div className="heal-card p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-heal-600 to-tealcare-500 text-white flex items-center justify-center shrink-0">
            <MessageSquareHeart className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
              AI Healthcare Education Chatbot
            </h1>
            <p className="text-xs sm:text-sm text-slate-600">
              Simple English medical and medication education with a short summary, clear steps,
              multi-turn context, saved privately to your profile, and built-in clinical safety
              guardrails.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleClear}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 shrink-0"
        >
          <Trash2 className="w-3.5 h-3.5" />
          New Conversation
        </button>
      </div>

      {/* Setup notice if the AI key is not yet configured */}
      {aiConfigured === false && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="text-xs sm:text-sm text-amber-900">
            <span className="font-semibold">AI API Key Needed: </span>
            Open <code className="font-mono bg-amber-100 px-1.5 py-0.5 rounded">server/.env</code>{' '}
            and add your AI API key, then save the file (the dev server auto-restarts).
          </div>
        </div>
      )}

      {/* Starter prompt chips */}
      <div className="flex flex-wrap gap-2">
        {STARTER_QUESTIONS.map((q) => (
          <button
            key={q}
            type="button"
            onClick={() => handleSend(q)}
            disabled={isSending}
            className="text-xs px-3.5 py-2 rounded-full bg-white border border-sky-200 text-heal-700 hover:bg-heal-50 hover:border-heal-300 font-medium transition-colors disabled:opacity-50"
          >
            <Sparkles className="w-3 h-3 inline mr-1.5 text-tealcare-600" />
            {q}
          </button>
        ))}
      </div>

      {/* Chat Transcript Container */}
      <div className="heal-card flex flex-col h-[520px] overflow-hidden">
        <div ref={messagesContainerRef} className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 space-y-4">
          {isLoadingHistory && (
            <div className="text-center text-xs text-slate-500 flex items-center justify-center gap-2 py-2">
              <Loader2 className="w-4 h-4 animate-spin text-heal-600" />
              Loading your saved conversation...
            </div>
          )}

          {messages.map((msg) => {
            const isUser = msg.role === 'user';
            return (
              <div
                key={msg.id}
                className={`flex items-start gap-3 ${isUser ? 'flex-row-reverse' : ''}`}
              >
                <div
                  className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                    isUser
                      ? 'bg-heal-600 text-white'
                      : msg.isEmergency
                      ? 'bg-rose-600 text-white'
                      : msg.isRefusal
                      ? 'bg-amber-500 text-white'
                      : 'bg-tealcare-600 text-white'
                  }`}
                >
                  {isUser ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                </div>

                <div
                  className={`max-w-[82%] rounded-2xl px-4 py-3 text-xs sm:text-sm leading-relaxed ${
                    isUser
                      ? 'bg-heal-600 text-white rounded-tr-sm'
                      : msg.isEmergency
                      ? 'bg-rose-50 border-2 border-rose-300 text-rose-950 rounded-tl-sm'
                      : msg.isRefusal
                      ? 'bg-amber-50 border border-amber-200 text-amber-950 rounded-tl-sm'
                      : 'bg-sky-50/70 border border-sky-100 text-slate-800 rounded-tl-sm'
                  }`}
                >
                  {msg.isEmergency && (
                    <div className="flex items-center gap-1.5 text-xs font-bold text-rose-700 mb-1.5">
                      <ShieldAlert className="w-4 h-4" />
                      Emergency Safety Alert ({msg.emergencyCategory || 'Urgent'})
                    </div>
                  )}
                  {msg.isRefusal && (
                    <div className="flex items-center gap-1.5 text-xs font-bold text-amber-800 mb-1.5">
                      <ShieldCheck className="w-4 h-4" />
                      Clinical Safety Boundary
                    </div>
                  )}
                  {isUser ? (
                    <span className="whitespace-pre-wrap">{msg.content}</span>
                  ) : (
                    <AssistantMessageBody content={msg.content} />
                  )}
                </div>
              </div>
            );
          })}

          {isSending && (
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-xl bg-tealcare-600 text-white flex items-center justify-center shrink-0">
                <Bot className="w-4 h-4" />
              </div>
              <div className="rounded-2xl rounded-tl-sm px-4 py-3 bg-sky-50/70 border border-sky-100 text-xs sm:text-sm text-slate-600 inline-flex items-center gap-2">
                <span className="animate-pulse font-semibold text-heal-700">HEALGEN....</span>
              </div>
            </div>
          )}
        </div>

        {errorMsg && (
          <div className="mx-4 mb-2 px-3.5 py-2 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800">
            {errorMsg}
          </div>
        )}

        {/* Input Composer */}
        <div className="shrink-0 p-3 sm:p-4 border-t border-sky-100 bg-slate-50/60 rounded-b-2xl">
          <div className="flex items-end gap-2.5">
            <textarea
              rows={2}
              maxLength={2000}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSend();
                }
              }}
              placeholder="Ask a general health education question (e.g., What does eGFR measure?)..."
              className="flex-1 resize-none rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-heal-500"
            />
            <button
              type="button"
              onClick={() => handleSend()}
              disabled={isSending || !input.trim()}
              className="h-11 px-4 rounded-xl bg-heal-600 hover:bg-heal-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold text-sm inline-flex items-center gap-2 transition-colors shrink-0"
            >
              <Send className="w-4 h-4" />
              <span className="hidden sm:inline">Send</span>
            </button>
          </div>
          <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-400 px-1">
            <span>Press Enter to send • Shift+Enter for new line</span>
            <span>{input.length}/2000</span>
          </div>
        </div>
      </div>
    </div>
  );
}
