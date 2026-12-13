import React from 'react';
import { ShieldAlert, PhoneCall } from 'lucide-react';

export function EmergencyAlertBanner({ message, category }) {
  return (
    <div className="rounded-2xl border-2 border-rose-300 bg-rose-50 p-4 sm:p-5 shadow-sm">
      <div className="flex items-start gap-3.5">
        <div className="w-10 h-10 rounded-xl bg-rose-600 text-white flex items-center justify-center shrink-0">
          <ShieldAlert className="w-5 h-5" />
        </div>
        <div className="space-y-2 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm sm:text-base font-bold text-rose-900">
              Urgent Medical Attention Notice
            </h3>
            {category && (
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 border border-rose-200">
                {category}
              </span>
            )}
          </div>
          <p className="text-xs sm:text-sm text-rose-900 leading-relaxed">{message}</p>
          <div className="pt-1 flex flex-wrap items-center gap-2 text-xs font-semibold text-rose-800">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-rose-200">
              <PhoneCall className="w-3.5 h-3.5 text-rose-600" />
              Call Local Emergency Services (911 / 112 / 999)
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
