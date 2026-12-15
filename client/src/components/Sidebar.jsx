import React from 'react';
import {
  LayoutDashboard,
  FileText,
  MessageSquareHeart,
  BookOpenCheck,
  ShieldCheck,
  HeartPulse,
  X,
  Activity,
  Stethoscope,
  Pill,
  UserRound,
  LogOut,
} from 'lucide-react';

const USER_NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, desc: 'Overview & insights' },
  { id: 'analyzer', label: 'Report Explainer', icon: FileText, desc: 'PDF, OCR & AI summary' },
  { id: 'chatbot', label: 'AI Health Chatbot', icon: MessageSquareHeart, desc: 'Medical & medicine Q&A' },
  { id: 'doctors', label: 'Doctors & Chat', icon: Stethoscope, desc: 'Network doctors & consults' },
  { id: 'medicines', label: 'Medicine Dictionary', icon: Pill, desc: 'Uses, steps & warnings' },
  { id: 'dictionary', label: 'Medical Dictionary', icon: BookOpenCheck, desc: 'Terms & measurements' },
  { id: 'profile', label: 'My Profile', icon: UserRound, desc: 'Details & doctor reports' },
  { id: 'safety', label: 'Safety & Privacy', icon: ShieldCheck, desc: 'Guardrails & policy' },
];

const DOCTOR_NAV_ITEMS = [
  { id: 'doctor-consultations', label: 'Doctor Workspace', icon: Stethoscope, desc: 'Requests, chat & reports' },
  { id: 'chatbot', label: 'AI Clinical Chatbot', icon: MessageSquareHeart, desc: 'AI medical reference' },
  { id: 'analyzer', label: 'Report Explainer', icon: FileText, desc: 'PDF, OCR & AI summary' },
  { id: 'medicines', label: 'Medicine Dictionary', icon: Pill, desc: 'Uses, steps & warnings' },
  { id: 'dictionary', label: 'Medical Dictionary', icon: BookOpenCheck, desc: 'Terms & measurements' },
  { id: 'profile', label: 'My Profile', icon: UserRound, desc: 'Details & password' },
  { id: 'safety', label: 'Safety & Privacy', icon: ShieldCheck, desc: 'Guardrails & policy' },
];

const ADMIN_NAV_ITEMS = [
  { id: 'admin-doctors', label: 'Admin Network Panel', icon: ShieldCheck, desc: 'Add & remove doctors' },
  { id: 'profile', label: 'My Profile', icon: UserRound, desc: 'Admin account settings' },
  { id: 'safety', label: 'Safety & Privacy', icon: Activity, desc: 'Guardrails & policy' },
];

function getNavItems(role) {
  if (role === 'admin') return ADMIN_NAV_ITEMS;
  if (role === 'doctor') return DOCTOR_NAV_ITEMS;
  return USER_NAV_ITEMS;
}

function getDefaultTab(role) {
  if (role === 'admin') return 'admin-doctors';
  if (role === 'doctor') return 'doctor-consultations';
  return 'dashboard';
}

function roleLabel(role) {
  if (role === 'admin') return 'Admin';
  if (role === 'doctor') return 'Doctor';
  return 'Patient';
}

function initials(name = '') {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');
}

export default function Sidebar({
  activeTab,
  onSelectTab,
  isOpen,
  onClose,
  healthStatus,
  user,
  onLogout,
}) {
  const isBackendOnline = healthStatus?.status === 'ok';
  const isAiReady = healthStatus?.aiConfigured === true;
  const navItems = getNavItems(user?.role);
  const homeTab = getDefaultTab(user?.role);

  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/40 backdrop-blur-xs lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 w-72 shrink-0 bg-white border-r border-sky-100 flex flex-col transition-transform duration-200 ease-out lg:translate-x-0 lg:static lg:inset-auto ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand header */}
        <div className="px-6 py-5 border-b border-sky-100 flex items-center justify-between">
          <button
            type="button"
            onClick={() => {
              onSelectTab(homeTab);
              onClose();
            }}
            className="flex items-center gap-3 text-left group"
          >
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-heal-600 to-tealcare-500 flex items-center justify-center text-white shadow-sm group-hover:scale-105 transition-transform">
              <HeartPulse className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-display font-extrabold text-lg tracking-tight text-slate-900">
                  HEALGEN
                </span>
                <span className="text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded-md bg-tealcare-50 text-tealcare-700 border border-tealcare-100">
                  AI
                </span>
              </div>
              <p className="text-xs text-slate-500">Healthcare Education</p>
            </div>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 lg:hidden"
            aria-label="Close navigation"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation links */}
        <nav className="flex-1 px-3.5 py-5 space-y-1.5 overflow-y-auto">
          <p className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            {roleLabel(user?.role)} Panel
          </p>
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectTab(item.id);
                  onClose();
                }}
                className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-xl text-left transition-all ${
                  active
                    ? 'bg-gradient-to-r from-heal-50 to-tealcare-50/70 text-heal-700 border border-heal-200/80 shadow-xs'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 border border-transparent'
                }`}
              >
                <div
                  className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                    active
                      ? 'bg-heal-600 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  <Icon className="w-4.5 h-4.5" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-semibold truncate">{item.label}</div>
                  <div className="text-[11px] text-slate-500 truncate">{item.desc}</div>
                </div>
              </button>
            );
          })}
        </nav>

        {/* Signed-in user */}
        {user && (
          <div className="px-3.5 pb-1">
            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3 flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-heal-600 to-tealcare-500 text-white text-xs font-bold flex items-center justify-center shrink-0">
                {initials(user.name)}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-semibold text-slate-900 truncate">{user.name}</span>
                  <span className="px-1.5 py-0.5 rounded bg-heal-50 text-heal-700 border border-heal-200 text-[9px] font-bold uppercase shrink-0">
                    {roleLabel(user.role)}
                  </span>
                </div>
                <div className="text-[10.5px] text-slate-500 truncate">{user.email}</div>
              </div>
              <button
                type="button"
                onClick={onLogout}
                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 shrink-0"
                aria-label="Sign out"
                title="Sign out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* System Status & Privacy Pill */}
        <div className="p-4 m-3.5 rounded-2xl bg-gradient-to-br from-sky-50 to-teal-50/60 border border-sky-100 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-tealcare-600" />
              System Status
            </span>
            <span
              className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                isBackendOnline
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  : 'bg-rose-50 text-rose-700 border border-rose-200'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  isBackendOnline ? 'bg-emerald-500' : 'bg-rose-500'
                }`}
              />
              {isBackendOnline ? 'API Online' : 'API Offline'}
            </span>
          </div>

          <div className="text-[11px] text-slate-600 space-y-1">
            <div className="flex items-center justify-between">
              <span>AI Engine</span>
              <span
                className={`font-semibold ${
                  isAiReady ? 'text-tealcare-700' : 'text-amber-700'
                }`}
              >
                {isAiReady ? 'Ready' : 'Key Needed'}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span>Profile & chat</span>
              <span className="font-semibold text-slate-700">Local DB</span>
            </div>
          </div>

          <p className="text-[10.5px] leading-relaxed text-slate-500 pt-1 border-t border-sky-200/60">
            Educational tool only. Never substitutes for licensed medical advice.
          </p>
        </div>
      </aside>
    </>
  );
}
