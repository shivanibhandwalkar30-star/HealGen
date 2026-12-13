import React from 'react';
import {
  ShieldCheck,
  Lock,
  Trash2,
  FileCheck2,
  PhoneCall,
  AlertOctagon,
  UserCheck,
  Database,
  KeyRound,
} from 'lucide-react';

export default function SafetyPrivacyPage() {
  const pillars = [
    {
      icon: Lock,
      title: 'In-Memory Ephemeral Processing',
      description:
        'Uploaded PDF and image files are held strictly in volatile server memory during text extraction and released immediately afterward. HEALGEN does not write your medical reports to a permanent database or disk storage.',
      color: 'bg-heal-50 text-heal-600',
    },
    {
      icon: Database,
      title: 'Separate Profile Storage',
      description:
        'Account details, saved doctors, and chatbot history are stored in a local SQLite database so each user has a separate profile. Medical report files and extracted report text are never stored in that database.',
      color: 'bg-sky-50 text-sky-600',
    },
    {
      icon: KeyRound,
      title: 'Password-Protected Accounts',
      description:
        'Passwords are stored only as salted bcrypt hashes, never as plain text. Each API request is authorized with a signed session token so one user cannot read another user’s saved doctors or chat history.',
      color: 'bg-amber-50 text-amber-600',
    },
    {
      icon: FileCheck2,
      title: 'Extension & Magic-Byte Validation',
      description:
        'Every upload is verified for allowed extensions (PDF, JPG, PNG), MIME type, file size limits (10 MB max), and actual binary file signatures before parsing.',
      color: 'bg-tealcare-50 text-tealcare-600',
    },
    {
      icon: Trash2,
      title: 'Zero Medical Payload Logging',
      description:
        'Server logs record only HTTP method, endpoint path, status code, and response timing. Uploaded report text and chat contents are never written to server log files.',
      color: 'bg-indigo-50 text-indigo-600',
    },
    {
      icon: UserCheck,
      title: 'Review & Consent Before AI Analysis',
      description:
        'After text is extracted via PDF parsing or Tesseract OCR, HEALGEN displays the exact text so you can edit OCR errors or remove personal identifiers and confirm consent before sending it to the AI service.',
      color: 'bg-emerald-50 text-emerald-600',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="heal-card p-6 sm:p-7">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-heal-600 to-tealcare-500 text-white flex items-center justify-center shrink-0">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <h1 className="text-2xl font-bold text-slate-900">Safety Guardrails & Privacy</h1>
            <p className="text-sm text-slate-600">
              How HEALGEN protects educational integrity, prevents unsafe medical advice, and handles
              uploaded documents responsibly.
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {pillars.map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.title} className="heal-card p-5 space-y-3">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${item.color}`}>
                <Icon className="w-5 h-5" />
              </div>
              <h2 className="text-base font-bold text-slate-900">{item.title}</h2>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                {item.description}
              </p>
            </div>
          );
        })}
      </div>

      {/* Clinical Guardrails */}
      <div className="heal-card p-6 space-y-4">
        <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
          <AlertOctagon className="w-5 h-5 text-amber-600" />
          What HEALGEN Will Never Do
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
          {[
            'Diagnose diseases or tell you what condition you have',
            'Prescribe a medicine, calculate a personal dose, or tell you to start or stop a treatment',
            'Invent missing lab numbers, units, reference ranges, or medicine details',
            'Replace a physical examination, pharmacist, or licensed physician consultation',
          ].map((rule) => (
            <div
              key={rule}
              className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 text-slate-700 text-xs sm:text-sm font-medium"
            >
              {rule}
            </div>
          ))}
        </div>
      </div>

      {/* Emergency Resources */}
      <div className="rounded-2xl border border-rose-200 bg-rose-50/70 p-6 space-y-3">
        <div className="flex items-center gap-2 text-rose-900 font-bold text-base">
          <PhoneCall className="w-5 h-5 text-rose-600" />
          Emergency Services Guidance
        </div>
        <p className="text-xs sm:text-sm text-rose-900 leading-relaxed">
          If you or someone nearby experiences sudden chest pain, severe shortness of breath,
          stroke warning signs (face drooping, arm weakness, speech difficulty), severe bleeding, or
          a mental health crisis, do not use an AI assistant. Contact your local emergency number
          immediately (e.g., <strong>911</strong> in US/Canada, <strong>112</strong> in India/EU,{' '}
          <strong>999</strong> in the UK).
        </p>
      </div>
    </div>
  );
}
