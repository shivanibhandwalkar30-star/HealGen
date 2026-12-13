import React from 'react';
import {
  FileText,
  MessageSquareHeart,
  BookOpenCheck,
  ShieldCheck,
  Sparkles,
  ArrowRight,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Stethoscope,
  FlaskConical,
  Pill,
} from 'lucide-react';
import StatCard from '../components/StatCard';
import { FICTIONAL_SAMPLE_REPORTS } from '../data/sampleReports';

export default function DashboardPage({
  healthStatus,
  dictionaryCount,
  recentAnalyses,
  chatMessageCount,
  onNavigate,
  onLoadSampleReport,
  onOpenRecentAnalysis,
  user,
}) {
  const isAiReady = healthStatus?.aiConfigured === true;
  const firstName = user?.name?.split(/\s+/)[0] || 'there';

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-heal-700 via-heal-600 to-tealcare-600 text-white p-6 sm:p-8 shadow-card-hover">
        <div className="absolute -right-12 -top-12 w-64 h-64 rounded-full bg-white/10 blur-2xl pointer-events-none" />
        <div className="absolute right-16 -bottom-16 w-48 h-48 rounded-full bg-tealcare-300/20 blur-2xl pointer-events-none" />

        <div className="relative z-10 max-w-3xl space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 border border-white/20 text-xs font-semibold backdrop-blur-xs">
            <Sparkles className="w-3.5 h-3.5 text-teal-200" />
            Welcome back, {firstName} • Your private health workspace
          </div>

          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-display font-extrabold text-white leading-tight">
            Understand Medical Reports in Clear, Everyday Language
          </h1>

          <p className="text-sm sm:text-base text-sky-50/95 leading-relaxed max-w-2xl">
            HEALGEN helps you extract text from PDF or scanned reports, review every measurement
            before analysis, and receive plain-English educational explanations powered by AI—while
            preserving exact lab values and strict safety guardrails.
          </p>

          <div className="pt-2 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => onNavigate('analyzer')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white text-heal-700 font-semibold text-sm shadow-sm hover:bg-sky-50 transition-colors"
            >
              <FileText className="w-4 h-4" />
              Upload & Explain Report
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('chatbot')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/25 font-semibold text-sm backdrop-blur-xs transition-colors"
            >
              <MessageSquareHeart className="w-4 h-4" />
              Ask Health Chatbot
            </button>

            <button
              type="button"
              onClick={() => onNavigate('dictionary')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-tealcare-700/50 hover:bg-tealcare-700/70 text-white border border-white/20 font-semibold text-sm transition-colors"
            >
              <BookOpenCheck className="w-4 h-4" />
              Medical Dictionary
            </button>

            <button
              type="button"
              onClick={() => onNavigate('medicines')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/25 font-semibold text-sm backdrop-blur-xs transition-colors"
            >
              <Pill className="w-4 h-4" />
              Medicine Guide
            </button>

            <button
              type="button"
              onClick={() => onNavigate('doctors')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/25 font-semibold text-sm backdrop-blur-xs transition-colors"
            >
              <Stethoscope className="w-4 h-4" />
              Doctors & Chat
            </button>
          </div>
        </div>
      </section>

      {/* API key configuration notice if not set */}
      {healthStatus && !isAiReady && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="text-xs sm:text-sm text-amber-900">
            <span className="font-semibold">AI Service Setup Required: </span>
            The backend server is running, but the AI API key is not configured in{' '}
            <code className="font-mono bg-amber-100 px-1.5 py-0.5 rounded">server/.env</code>. PDF
            extraction, OCR, and the curated Medical Dictionary work immediately; add your AI API
            key to enable live AI report explanation and chatbot responses.
          </div>
        </div>
      )}

      {/* Dashboard Statistics */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          title="Reports Explained"
          value={recentAnalyses.length}
          subtitle="Current browser session"
          icon={FileText}
          accent="blue"
          badge="In-Memory"
        />
        <StatCard
          title="Medical Dictionary"
          value={dictionaryCount}
          subtitle="Curated terms & units"
          icon={BookOpenCheck}
          accent="teal"
          badge="5 Categories"
        />
        <StatCard
          title="Chatbot Questions"
          value={chatMessageCount}
          subtitle="Safe education turns"
          icon={MessageSquareHeart}
          accent="indigo"
          badge="Guardrailed"
        />
        <StatCard
          title="AI Engine Status"
          value={isAiReady ? 'Ready' : 'Setup Needed'}
          subtitle="AI Engine"
          icon={CheckCircle2}
          accent="emerald"
          badge={healthStatus?.status === 'ok' ? 'API Online' : 'Checking'}
        />
      </section>

      {/* Main 2-column grid: Recent Analysis + Quick Access */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Analyses */}
        <div className="lg:col-span-2 heal-card p-6 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Recent Session Analyses</h2>
              <p className="text-xs text-slate-500">
                Reports are kept only in your active browser session and are never permanently saved on the server.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('analyzer')}
              className="text-xs font-semibold text-heal-600 hover:text-heal-700 inline-flex items-center gap-1 shrink-0"
            >
              New Analysis
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {recentAnalyses.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-sky-200 bg-sky-50/50 p-6 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-white border border-sky-100 text-heal-600 flex items-center justify-center mx-auto shadow-xs">
                <FlaskConical className="w-6 h-6" />
              </div>
              <div className="space-y-1 max-w-md mx-auto">
                <h3 className="text-sm font-semibold text-slate-900">
                  No reports analyzed in this session yet
                </h3>
                <p className="text-xs text-slate-600">
                  Upload a PDF, JPG, or PNG medical report, or load one of the fictional sample
                  reports on the right to see HEALGEN in action.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('analyzer')}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-heal-600 hover:bg-heal-700 text-white text-xs font-semibold transition-colors"
              >
                Open Report Explainer
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {recentAnalyses.map((item) => (
                <div
                  key={item.id}
                  className="p-4 rounded-xl border border-sky-100 bg-sky-50/30 hover:bg-sky-50/70 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-semibold text-slate-900 truncate">
                        {item.title}
                      </span>
                      <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-tealcare-50 text-tealcare-700 border border-tealcare-100">
                        {item.itemCount} items explained
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 line-clamp-2">{item.summary}</p>
                    <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                      <Clock className="w-3 h-3" />
                      {new Date(item.analyzedAt).toLocaleString()}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenRecentAnalysis(item)}
                    className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-sky-200 text-heal-700 hover:bg-heal-50 text-xs font-semibold"
                  >
                    View Explanation
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Fictional Sample Reports & Quick Access */}
        <div className="heal-card p-6 space-y-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Try a Fictional Sample</h2>
            <p className="text-xs text-slate-500">
              Safe, synthetic sample reports for testing without sharing personal health info.
            </p>
          </div>

          <div className="space-y-2.5">
            {FICTIONAL_SAMPLE_REPORTS.map((sample) => (
              <button
                key={sample.id}
                type="button"
                onClick={() => onLoadSampleReport(sample)}
                className="w-full text-left p-3.5 rounded-xl border border-slate-200 hover:border-tealcare-300 hover:bg-tealcare-50/40 transition-all group"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-tealcare-700 bg-tealcare-50 px-2 py-0.5 rounded-md border border-tealcare-100">
                      {sample.category}
                    </span>
                    <div className="mt-1.5 text-sm font-semibold text-slate-900 group-hover:text-heal-700">
                      {sample.title}
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5">{sample.subtitle}</div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-heal-600 shrink-0 mt-1" />
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Quick Feature Cards */}
      <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('analyzer')}
          className="heal-card-interactive p-5 text-left space-y-2"
        >
          <div className="w-10 h-10 rounded-xl bg-heal-50 text-heal-600 flex items-center justify-center">
            <FileText className="w-5 h-5" />
          </div>
          <h3 className="text-base font-bold text-slate-900">PDF & Scanned OCR Extraction</h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            Drag and drop PDF, JPG, or PNG reports. Inspect extracted text first, then generate a
            structured explanation distinguishing reported values from AI notes.
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('chatbot')}
          className="heal-card-interactive p-5 text-left space-y-2"
        >
          <div className="w-10 h-10 rounded-xl bg-tealcare-50 text-tealcare-600 flex items-center justify-center">
            <Stethoscope className="w-5 h-5" />
          </div>
          <h3 className="text-base font-bold text-slate-900">Context-Aware Health Q&A</h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            Ask general health education questions in simple English with built-in emergency
            detection and refusal of diagnosis or prescription requests.
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('medicines')}
          className="heal-card-interactive p-5 text-left space-y-2"
        >
          <div className="w-10 h-10 rounded-xl bg-violet-50 text-violet-600 flex items-center justify-center">
            <Pill className="w-5 h-5" />
          </div>
          <h3 className="text-base font-bold text-slate-900">Medicine & Usage Guide</h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            Search common medicines for general uses, numbered how-to-take steps, labeled dose
            ranges, warnings, side effects, and interactions.
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('doctors')}
          className="heal-card-interactive p-5 text-left space-y-2"
        >
          <div className="w-10 h-10 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center">
            <Stethoscope className="w-5 h-5" />
          </div>
          <h3 className="text-base font-bold text-slate-900">Network Doctors & Consultations</h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            Browse admin-verified doctors, send consultation requests, chat in a WhatsApp-style
            panel, share reports, and download doctor-issued reports.
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('safety')}
          className="heal-card-interactive p-5 text-left space-y-2"
        >
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <h3 className="text-base font-bold text-slate-900">Privacy-First Architecture</h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            Reports are processed in memory and never saved. Each account has its own local profile,
            saved doctors, and chat history behind password-protected sign-in.
          </p>
        </button>
      </section>
    </div>
  );
}
