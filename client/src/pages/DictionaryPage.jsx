import React, { useState, useEffect } from 'react';
import {
  Search,
  BookOpenCheck,
  Sparkles,
  Loader2,
  AlertCircle,
  Tag,
  Lightbulb,
} from 'lucide-react';
import { fetchDictionaryEntries, explainMedicalTermAI } from '../services/api';
import { EmergencyAlertBanner } from '../components/DisclaimerBanner';

export default function DictionaryPage({
  initialTermToExplain,
  onClearInitialTerm,
}) {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [categories, setCategories] = useState([
    'All',
    'Blood Tests',
    'Body Systems',
    'Medical Measurements',
    'Vital Signs',
    'Organ Function',
  ]);
  const [entries, setEntries] = useState([]);
  const [isLoadingList, setIsLoadingList] = useState(true);
  const [listError, setListError] = useState('');

  // AI Explain Any Term State
  const [customTerm, setCustomTerm] = useState('');
  const [isExplaining, setIsExplaining] = useState(false);
  const [aiError, setAiError] = useState('');
  const [aiEmergency, setAiEmergency] = useState(null);
  const [aiExplanation, setAiExplanation] = useState(null);

  useEffect(() => {
    let active = true;
    setIsLoadingList(true);
    setListError('');

    const timer = setTimeout(async () => {
      try {
        const data = await fetchDictionaryEntries({
          search,
          category: selectedCategory,
        });
        if (!active) return;
        setEntries(data.entries || []);
        if (Array.isArray(data.categories) && data.categories.length > 0) {
          setCategories(data.categories);
        }
      } catch (err) {
        if (!active) return;
        setListError(err.message || 'Unable to load medical dictionary.');
      } finally {
        if (active) setIsLoadingList(false);
      }
    }, 150);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [search, selectedCategory]);

  const handleExplainTerm = async (termToAsk) => {
    const query = (termToAsk ?? customTerm).trim();
    if (!query || isExplaining) return;

    setCustomTerm(query);
    setAiError('');
    setAiEmergency(null);
    setIsExplaining(true);

    try {
      const data = await explainMedicalTermAI(query);
      if (data.isEmergency) {
        setAiEmergency(data.emergencyMessage);
        setAiExplanation(null);
      } else {
        setAiExplanation(data.explanation);
      }
    } catch (err) {
      setAiError(err.message || 'Failed to get AI explanation for this term.');
    } finally {
      setIsExplaining(false);
    }
  };

  useEffect(() => {
    if (initialTermToExplain) {
      handleExplainTerm(initialTermToExplain);
      onClearInitialTerm?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialTermToExplain]);

  return (
    <div className="space-y-6">
      {/* Header & AI Term Explainer */}
      <div className="heal-card p-6 space-y-5">
        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-tealcare-500 to-heal-600 text-white flex items-center justify-center shrink-0">
            <BookOpenCheck className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Medical Terminology Dictionary</h1>
            <p className="text-sm text-slate-600 mt-0.5">
              Browse curated terms across Blood Tests, Body Systems, Vital Signs, and Medical
              Measurements—or ask AI to explain any term in simple English.
            </p>
          </div>
        </div>

        {/* Ask AI to Explain Any Term */}
        <div className="rounded-2xl bg-gradient-to-r from-sky-50 to-teal-50/70 border border-sky-200 p-4 sm:p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <Sparkles className="w-4 h-4 text-heal-600" />
            Ask HEALGEN AI to Explain Any Medical Term
          </div>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              value={customTerm}
              onChange={(e) => setCustomTerm(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleExplainTerm();
              }}
              placeholder="Enter any medical term or abbreviation (e.g., Bilirubin, Neutrophils, mEq/L)..."
              className="flex-1 rounded-xl border border-sky-200 bg-white px-4 py-2.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-heal-500"
            />
            <button
              type="button"
              onClick={() => handleExplainTerm()}
              disabled={isExplaining || !customTerm.trim()}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-heal-600 hover:bg-heal-700 disabled:opacity-50 text-white font-semibold text-sm shrink-0 transition-colors"
            >
              {isExplaining ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Explaining...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  Explain with AI
                </>
              )}
            </button>
          </div>

          {aiError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              {aiError}
            </div>
          )}

          {aiEmergency && <EmergencyAlertBanner message={aiEmergency} />}

          {aiExplanation && (
            <div className="rounded-2xl bg-white border border-sky-200 p-5 space-y-3 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-bold text-slate-900">{aiExplanation.term}</h2>
                <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-heal-50 text-heal-700 border border-heal-100">
                  AI Educational Explanation • {aiExplanation.commonUnits || 'N/A'}
                </span>
              </div>
              <p className="text-sm text-slate-700 leading-relaxed">
                {aiExplanation.simpleDefinition}
              </p>
              {aiExplanation.educationalExample && (
                <div className="p-3 rounded-xl bg-tealcare-50/70 border border-tealcare-100 text-xs sm:text-sm text-slate-700">
                  <strong className="text-tealcare-800">Example: </strong>
                  {aiExplanation.educationalExample}
                </div>
              )}
              {aiExplanation.typicalContext && (
                <p className="text-xs text-slate-600">
                  <strong>Why clinicians review it:</strong> {aiExplanation.typicalContext}
                </p>
              )}
              {aiExplanation.relatedTerms?.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  <span className="text-xs font-semibold text-slate-500 mr-1">Related:</span>
                  {aiExplanation.relatedTerms.map((rel) => (
                    <button
                      key={rel}
                      type="button"
                      onClick={() => handleExplainTerm(rel)}
                      className="text-xs px-2.5 py-1 rounded-full bg-slate-100 hover:bg-heal-50 text-slate-700 hover:text-heal-700 transition-colors"
                    >
                      {rel}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="heal-card p-5 space-y-4">
        <div className="flex flex-col md:flex-row gap-3 md:items-center justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search dictionary terms, abbreviations, or definitions..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/60 focus:bg-white text-sm focus:outline-none focus:ring-2 focus:ring-heal-500"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {categories.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-heal-600 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-sky-50 hover:text-heal-700'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        {listError && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
            {listError}
          </div>
        )}

        {isLoadingList ? (
          <div className="py-12 text-center text-slate-500 text-sm flex items-center justify-center gap-2">
            <Loader2 className="w-5 h-5 animate-spin text-heal-600" />
            Loading medical dictionary...
          </div>
        ) : entries.length === 0 ? (
          <div className="py-10 text-center space-y-2">
            <p className="text-sm font-semibold text-slate-700">
              No curated entries matched &ldquo;{search}&rdquo;.
            </p>
            <p className="text-xs text-slate-500">
              Try asking the AI Term Explainer above to explain &ldquo;{search}&rdquo;!
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {entries.map((entry) => (
              <article
                key={entry.id}
                className="rounded-2xl border border-sky-100 bg-white p-5 hover:border-sky-200 hover:shadow-card transition-all flex flex-col justify-between gap-3"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-base font-bold text-slate-900">{entry.term}</h3>
                      <span className="text-xs font-semibold text-heal-700">
                        {entry.abbreviation}
                      </span>
                    </div>
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-tealcare-50 text-tealcare-700 border border-tealcare-100 shrink-0">
                      <Tag className="w-3 h-3" />
                      {entry.category}
                    </span>
                  </div>

                  <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                    {entry.simpleDefinition}
                  </p>

                  <div className="p-3 rounded-xl bg-sky-50/60 border border-sky-100 text-xs text-slate-700 flex items-start gap-2">
                    <Lightbulb className="w-4 h-4 text-tealcare-600 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-semibold text-slate-900">Example: </span>
                      {entry.example}
                    </div>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2 text-[11px]">
                  <span className="text-slate-500">
                    Typical units: <strong className="text-slate-700">{entry.typicalUnits}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => handleExplainTerm(entry.term)}
                    className="inline-flex items-center gap-1 font-semibold text-heal-600 hover:text-heal-700"
                  >
                    <Sparkles className="w-3 h-3" />
                    AI Deep Dive
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
