import React, { useEffect, useState } from 'react';
import {
  Pill,
  Search,
  Sparkles,
  ShieldAlert,
  AlertTriangle,
  Loader2,
  X,
  Package,
  Utensils,
  ListChecks,
  Ban,
  Activity,
  Layers,
  Snowflake,
  PhoneCall,
  BadgeCheck,
  Bot,
  Info,
} from 'lucide-react';
import { explainMedicineAI, fetchMedicines } from '../services/api';

const DEFAULT_CATEGORIES = [
  'All',
  'Pain & Fever',
  'Antibiotics',
  'Diabetes',
  'Blood Pressure',
  'Heart Health',
  'Cholesterol',
  'Allergy',
  'Respiratory',
  'Digestive',
  'Vitamins & Supplements',
  'Skin Care',
];

function Badge({ children, tone = 'slate' }) {
  const tones = {
    slate: 'bg-slate-100 text-slate-600 border-slate-200',
    teal: 'bg-tealcare-50 text-tealcare-700 border-tealcare-100',
    amber: 'bg-amber-50 text-amber-700 border-amber-200',
    rose: 'bg-rose-50 text-rose-700 border-rose-200',
    sky: 'bg-sky-50 text-sky-700 border-sky-200',
  };
  return (
    <span
      className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full border ${tones[tone]}`}
    >
      {children}
    </span>
  );
}

function Section({ icon: Icon, title, tone = 'slate', children }) {
  const tones = {
    slate: 'text-slate-500',
    amber: 'text-amber-600',
    rose: 'text-rose-600',
    teal: 'text-tealcare-600',
    sky: 'text-sky-600',
  };
  return (
    <section className="space-y-2">
      <h4 className="text-xs font-bold uppercase tracking-wide text-slate-500 flex items-center gap-1.5">
        <Icon className={`w-3.5 h-3.5 ${tones[tone]}`} />
        {title}
      </h4>
      {children}
    </section>
  );
}

function MedicineDetail({ medicine, onClose }) {
  const steps = medicine.howToUse || [];
  return (
    <div className="fixed inset-0 z-50 flex items-start sm:items-center justify-center p-3 sm:p-6">
      <div
        className="absolute inset-0 bg-slate-900/45 backdrop-blur-xs"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="relative w-full max-w-3xl max-h-[92vh] overflow-y-auto bg-white rounded-3xl border border-sky-100 shadow-xl">
        <div className="sticky top-0 z-10 bg-white/95 backdrop-blur border-b border-sky-100 px-5 sm:px-6 py-4 flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-tealcare-500 to-heal-600 text-white flex items-center justify-center shrink-0">
              <Pill className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-lg sm:text-xl font-bold text-slate-900 leading-tight">
                {medicine.name}
              </h2>
              <p className="text-xs text-slate-500">
                {medicine.genericName}
                {medicine.brandNames?.length > 0 &&
                  ` • Brands: ${medicine.brandNames.slice(0, 4).join(', ')}`}
              </p>
              <div className="flex flex-wrap gap-1.5 mt-2">
                <Badge tone="teal">{medicine.category}</Badge>
                {medicine.prescriptionRequired ? (
                  <Badge tone="rose">
                    <ShieldAlert className="w-3 h-3" />
                    Prescription only
                  </Badge>
                ) : (
                  <Badge tone="sky">Over the counter</Badge>
                )}
                {medicine.source === 'ai' && (
                  <Badge tone="amber">
                    <Bot className="w-3 h-3" />
                    AI-generated
                  </Badge>
                )}
                {medicine.confidence && medicine.source === 'ai' && (
                  <Badge>Confidence: {medicine.confidence}</Badge>
                )}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 shrink-0"
            aria-label="Close medicine details"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-6">
          {medicine.forms?.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <Package className="w-3.5 h-3.5 text-slate-400" />
              {medicine.forms.map((form) => (
                <span
                  key={form}
                  className="text-[11px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-600"
                >
                  {form}
                </span>
              ))}
            </div>
          )}

          {medicine.uses?.length > 0 && (
            <Section icon={BadgeCheck} title="What it is commonly used for" tone="teal">
              <ul className="space-y-1.5">
                {medicine.uses.map((use, index) => (
                  <li key={index} className="text-xs sm:text-sm text-slate-700 leading-relaxed flex items-start gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-tealcare-500 mt-1.5 shrink-0" />
                    {use}
                  </li>
                ))}
              </ul>
            </Section>
          )}

          {steps.length > 0 && (
            <Section icon={ListChecks} title="How to take or use it (general steps)" tone="sky">
              <ol className="space-y-2.5">
                {steps.map((step, index) => (
                  <li
                    key={index}
                    className="flex items-start gap-3 rounded-2xl border border-sky-100 bg-sky-50/50 p-3"
                  >
                    <span className="w-6 h-6 rounded-full bg-heal-600 text-white text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                      {index + 1}
                    </span>
                    <div>
                      {step.title && (
                        <div className="text-xs font-bold text-slate-900">{step.title}</div>
                      )}
                      <p className="text-xs text-slate-600 leading-relaxed">{step.detail}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </Section>
          )}

          {medicine.generalDosage && (
            <div className="rounded-2xl border border-tealcare-200 bg-tealcare-50/60 p-4 flex items-start gap-3">
              <Utensils className="w-4 h-4 text-tealcare-700 shrink-0 mt-0.5" />
              <div>
                <div className="text-xs font-bold text-tealcare-900 mb-0.5">
                  Typical labeled dose (not a personal prescription)
                </div>
                <p className="text-xs text-slate-700 leading-relaxed">{medicine.generalDosage}</p>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {medicine.avoid?.length > 0 && (
              <Section icon={Ban} title="Avoid / check first" tone="amber">
                <ul className="space-y-1">
                  {medicine.avoid.map((item, index) => (
                    <li key={index} className="text-xs text-slate-700 flex items-start gap-1.5">
                      <span className="w-1 h-1 rounded-full bg-amber-500 mt-1.5 shrink-0" />
                      {item}
                    </li>
                  ))}
                </ul>
              </Section>
            )}

            {medicine.sideEffects?.length > 0 && (
              <Section icon={Activity} title="Common side effects" tone="slate">
                <ul className="space-y-1">
                  {medicine.sideEffects.map((item, index) => (
                    <li key={index} className="text-xs text-slate-700 flex items-start gap-1.5">
                      <span className="w-1 h-1 rounded-full bg-slate-400 mt-1.5 shrink-0" />
                      {item}
                    </li>
                  ))}
                </ul>
              </Section>
            )}
          </div>

          {medicine.warnings?.length > 0 && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
              <div className="flex items-center gap-1.5 text-xs font-bold text-amber-900 mb-2">
                <AlertTriangle className="w-4 h-4" />
                Important warnings
              </div>
              <ul className="space-y-1.5">
                {medicine.warnings.map((item, index) => (
                  <li key={index} className="text-xs text-amber-950 flex items-start gap-1.5">
                    <span className="w-1 h-1 rounded-full bg-amber-600 mt-1.5 shrink-0" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {medicine.interactions?.length > 0 && (
              <Section icon={Layers} title="Notable interactions" tone="slate">
                <ul className="space-y-1">
                  {medicine.interactions.map((item, index) => (
                    <li key={index} className="text-xs text-slate-700 flex items-start gap-1.5">
                      <span className="w-1 h-1 rounded-full bg-slate-400 mt-1.5 shrink-0" />
                      {item}
                    </li>
                  ))}
                </ul>
              </Section>
            )}

            {medicine.storage && (
              <Section icon={Snowflake} title="Storage" tone="sky">
                <p className="text-xs text-slate-700 leading-relaxed">{medicine.storage}</p>
              </Section>
            )}
          </div>

          {medicine.whenToSeekHelp?.length > 0 && (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4">
              <div className="flex items-center gap-1.5 text-xs font-bold text-rose-900 mb-2">
                <PhoneCall className="w-4 h-4" />
                When to get medical help
              </div>
              <ul className="space-y-1.5">
                {medicine.whenToSeekHelp.map((item, index) => (
                  <li key={index} className="text-xs text-rose-950 flex items-start gap-1.5">
                    <span className="w-1 h-1 rounded-full bg-rose-500 mt-1.5 shrink-0" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="rounded-2xl border border-sky-200 bg-sky-50/70 p-4 flex items-start gap-2.5">
            <Info className="w-4 h-4 text-sky-700 shrink-0 mt-0.5" />
            <p className="text-[11px] text-slate-600 leading-relaxed">
              {medicine.disclaimer ||
                'General education only. Always follow your prescription, medicine label, and pharmacist instructions.'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function MedicinesPage() {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [categories, setCategories] = useState(DEFAULT_CATEGORIES);
  const [medicines, setMedicines] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [listError, setListError] = useState('');
  const [selected, setSelected] = useState(null);
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [aiError, setAiError] = useState('');

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setListError('');

    const timer = setTimeout(async () => {
      try {
        const data = await fetchMedicines({ search, category });
        if (!active) return;
        setMedicines(data.medicines || []);
        if (Array.isArray(data.categories) && data.categories.length) {
          setCategories(data.categories);
        }
      } catch (err) {
        if (!active) return;
        setListError(err.message || 'Unable to load the medicine reference.');
      } finally {
        if (active) setIsLoading(false);
      }
    }, 150);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [search, category]);

  const handleAskAI = async (override) => {
    const query = (override ?? search).trim();
    if (!query || isAiLoading) return;
    setAiError('');
    setIsAiLoading(true);
    try {
      const data = await explainMedicineAI(query);
      if (data.isEmergency) {
        setAiError(data.emergencyMessage);
      } else if (data.medicine) {
        setSelected(data.medicine);
      }
    } catch (err) {
      setAiError(err.message || 'Could not generate medicine information.');
    } finally {
      setIsAiLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header + AI lookup */}
      <div className="heal-card p-5 sm:p-6 space-y-4">
        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-tealcare-500 to-heal-600 text-white flex items-center justify-center shrink-0">
            <Pill className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900">Medicine Dictionary</h1>
            <p className="text-xs sm:text-sm text-slate-600">
              Search common medicines for general uses, step-by-step usage, warnings, side
              effects, and interactions.
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleAskAI();
              }}
              placeholder="Search a medicine, brand, or use (e.g., paracetamol, antibiotic, inhaler)..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/60 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-heal-500"
            />
          </div>
          <button
            type="button"
            onClick={() => handleAskAI()}
            disabled={isAiLoading || !search.trim()}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-heal-600 hover:bg-heal-700 disabled:opacity-50 text-white text-sm font-semibold transition-colors shrink-0"
          >
            {isAiLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Looking up...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                Ask AI
              </>
            )}
          </button>
        </div>

        {aiError && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span className="flex-1">{aiError}</span>
            <button
              type="button"
              onClick={() => setAiError('')}
              className="text-rose-500 hover:text-rose-700"
              aria-label="Dismiss"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        <div className="flex flex-wrap gap-1.5">
          {categories.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setCategory(item)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                category === item
                  ? 'bg-heal-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-sky-50 hover:text-heal-700'
              }`}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      {listError && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-800">
          {listError}
        </div>
      )}

      {isLoading ? (
        <div className="heal-card py-14 text-center text-sm text-slate-500 flex items-center justify-center gap-2">
          <Loader2 className="w-5 h-5 animate-spin text-heal-600" />
          Loading medicine reference...
        </div>
      ) : medicines.length === 0 ? (
        <div className="heal-card py-12 px-6 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-sky-50 border border-sky-100 text-heal-600 flex items-center justify-center mx-auto">
            <Pill className="w-6 h-6" />
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-700">
              No curated medicine matched &ldquo;{search}&rdquo;.
            </p>
            <p className="text-xs text-slate-500 mt-1">
              You can ask HEALGEN AI for a general educational explanation instead.
            </p>
          </div>
          <button
            type="button"
            onClick={() => handleAskAI()}
            disabled={isAiLoading || !search.trim()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-heal-600 hover:bg-heal-700 disabled:opacity-50 text-white text-xs font-semibold"
          >
            {isAiLoading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Sparkles className="w-3.5 h-3.5" />
            )}
            Ask AI about &ldquo;{search}&rdquo;
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {medicines.map((medicine) => (
            <article
              key={medicine.id}
              className="heal-card-interactive p-5 flex flex-col gap-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-slate-900 leading-snug">{medicine.name}</h3>
                  <p className="text-[11px] text-slate-500 truncate">{medicine.genericName}</p>
                </div>
                <div className="w-9 h-9 rounded-xl bg-tealcare-50 border border-tealcare-100 text-tealcare-700 flex items-center justify-center shrink-0">
                  <Pill className="w-4 h-4" />
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                <Badge tone="teal">{medicine.category}</Badge>
                {medicine.prescriptionRequired ? (
                  <Badge tone="rose">Rx only</Badge>
                ) : (
                  <Badge tone="sky">OTC</Badge>
                )}
              </div>

              <ul className="space-y-1">
                {(medicine.uses || []).slice(0, 2).map((use, index) => (
                  <li key={index} className="text-xs text-slate-600 leading-relaxed flex items-start gap-1.5">
                    <span className="w-1 h-1 rounded-full bg-slate-400 mt-1.5 shrink-0" />
                    <span className="line-clamp-2">{use}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-auto pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                <span className="text-[11px] text-slate-400">
                  {(medicine.forms || []).slice(0, 2).join(' • ') || 'Multiple forms'}
                </span>
                <button
                  type="button"
                  onClick={() => setSelected(medicine)}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-heal-600 hover:text-heal-700"
                >
                  View details
                  <Sparkles className="w-3 h-3" />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {selected && (
        <MedicineDetail
          medicine={selected}
          onClose={() => setSelected(null)}
        />
      )}
    </div>
  );
}
