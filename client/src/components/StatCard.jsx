import React from 'react';

export default function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  accent = 'blue',
  badge,
}) {
  const accentStyles = {
    blue: 'bg-heal-50 text-heal-600 border-heal-100',
    teal: 'bg-tealcare-50 text-tealcare-600 border-tealcare-100',
    indigo: 'bg-indigo-50 text-indigo-600 border-indigo-100',
    emerald: 'bg-emerald-50 text-emerald-600 border-emerald-100',
  };

  return (
    <div className="heal-card p-5 flex flex-col justify-between gap-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            {title}
          </p>
          <p className="mt-1.5 text-2xl sm:text-3xl font-display font-bold text-slate-900">
            {value}
          </p>
        </div>
        <div
          className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 ${
            accentStyles[accent] || accentStyles.blue
          }`}
        >
          <Icon className="w-5 h-5" />
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
        <span className="text-xs text-slate-500">{subtitle}</span>
        {badge && (
          <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-sky-50 text-heal-700 border border-sky-100">
            {badge}
          </span>
        )}
      </div>
    </div>
  );
}
