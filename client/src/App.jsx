import React, { useState, useEffect, useCallback } from 'react';
import { Menu, HeartPulse, ShieldCheck, Loader2, UserRound, LogOut } from 'lucide-react';
import Sidebar from './components/Sidebar';
import AuthPage from './pages/AuthPage';
import DashboardPage from './pages/DashboardPage';
import ReportAnalyzerPage from './pages/ReportAnalyzerPage';
import ChatbotPage from './pages/ChatbotPage';
import DictionaryPage from './pages/DictionaryPage';
import DoctorsPage from './pages/DoctorsPage';
import MedicinesPage from './pages/MedicinesPage';
import ProfilePage from './pages/ProfilePage';
import SafetyPrivacyPage from './pages/SafetyPrivacyPage';
import DoctorPanelPage from './pages/DoctorPanelPage';
import AdminPanelPage from './pages/AdminPanelPage';
import {
  getHealthStatus,
  fetchDictionaryEntries,
  fetchCurrentUser,
  getToken,
  setToken,
  clearToken,
} from './services/api';

const TAB_LABELS = {
  dashboard: 'Dashboard',
  analyzer: 'Report Explainer',
  chatbot: 'AI Health Chatbot',
  doctors: 'Doctors & Chat',
  medicines: 'Medicine Dictionary',
  dictionary: 'Medical Dictionary',
  profile: 'My Profile',
  safety: 'Safety & Privacy',
  'doctor-consultations': 'Doctor Workspace',
  'admin-doctors': 'Admin Network Panel',
};

function defaultTabForRole(role) {
  if (role === 'admin') return 'admin-doctors';
  if (role === 'doctor') return 'doctor-consultations';
  return 'dashboard';
}

function initials(name = '') {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');
}

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [user, setUser] = useState(null);
  const [isAuthLoading, setIsAuthLoading] = useState(true);

  const [healthStatus, setHealthStatus] = useState(null);
  const [dictionaryCount, setDictionaryCount] = useState(0);
  const [recentAnalyses, setRecentAnalyses] = useState([]);
  const [chatMessageCount, setChatMessageCount] = useState(0);

  const [pendingSample, setPendingSample] = useState(null);
  const [pendingRecentItem, setPendingRecentItem] = useState(null);
  const [pendingTermToExplain, setPendingTermToExplain] = useState('');
  const [pendingChatDraft, setPendingChatDraft] = useState('');

  const resetSessionState = useCallback(() => {
    setActiveTab('dashboard');
    setSidebarOpen(false);
    setRecentAnalyses([]);
    setChatMessageCount(0);
    setPendingSample(null);
    setPendingRecentItem(null);
    setPendingTermToExplain('');
    setPendingChatDraft('');
  }, []);

  const handleLogout = useCallback(() => {
    clearToken();
    setUser(null);
    resetSessionState();
  }, [resetSessionState]);

  // Load the signed-in user (if a token exists).
  useEffect(() => {
    let active = true;

    async function restoreSession() {
      if (!getToken()) {
        setIsAuthLoading(false);
        return;
      }
      try {
        const data = await fetchCurrentUser();
        if (!active) return;
        setUser(data.user);
        setChatMessageCount(data.user?.stats?.chatMessages || 0);
        setActiveTab(defaultTabForRole(data.user?.role));
      } catch {
        if (!active) return;
        clearToken();
        setUser(null);
      } finally {
        if (active) setIsAuthLoading(false);
      }
    }

    restoreSession();
    return () => {
      active = false;
    };
  }, []);

  // React to expired or invalid tokens from any API call.
  useEffect(() => {
    const handleUnauthorized = () => {
      setUser(null);
      resetSessionState();
    };
    window.addEventListener('healgen:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('healgen:unauthorized', handleUnauthorized);
  }, [resetSessionState]);

  useEffect(() => {
    let active = true;

    async function loadInitialStatus() {
      try {
        const [health, dict] = await Promise.all([
          getHealthStatus().catch(() => ({ status: 'offline', aiConfigured: false })),
          fetchDictionaryEntries().catch(() => ({ total: 0 })),
        ]);
        if (!active) return;
        setHealthStatus(health);
        setDictionaryCount(dict.total || 0);
      } catch {
        // Handled cleanly via catch fallbacks above
      }
    }

    loadInitialStatus();
    return () => {
      active = false;
    };
  }, []);

  const handleAuthenticated = useCallback(({ token, user: nextUser }) => {
    setToken(token);
    setUser(nextUser);
    setChatMessageCount(nextUser?.stats?.chatMessages || 0);
    setActiveTab(defaultTabForRole(nextUser?.role));
  }, []);

  const handleUserUpdated = useCallback((nextUser) => {
    setUser(nextUser);
  }, []);

  const handleLoadSampleReport = (sample) => {
    setPendingRecentItem(null);
    setPendingSample(sample);
    setActiveTab('analyzer');
  };

  const handleOpenRecentAnalysis = (item) => {
    setPendingSample(null);
    setPendingRecentItem(item);
    setActiveTab('analyzer');
  };

  const handleClearInitialSelection = useCallback(() => {
    setPendingSample(null);
    setPendingRecentItem(null);
  }, []);

  const handleAnalysisComplete = useCallback((record) => {
    setRecentAnalyses((prev) => [record, ...prev].slice(0, 8));
  }, []);

  const handleAskAboutTerm = useCallback((term) => {
    setPendingTermToExplain(term);
    setActiveTab('dictionary');
  }, []);

  const handleClearInitialTerm = useCallback(() => {
    setPendingTermToExplain('');
  }, []);

  if (isAuthLoading) {
    return (
      <div className="min-h-screen bg-[#f4f9fc] flex flex-col items-center justify-center gap-3">
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-heal-600 to-tealcare-500 text-white flex items-center justify-center">
          <HeartPulse className="w-6 h-6" />
        </div>
        <div className="flex items-center gap-2 text-sm text-slate-500">
          <Loader2 className="w-4 h-4 animate-spin text-heal-600" />
          Opening HEALGEN...
        </div>
      </div>
    );
  }

  if (!user) {
    return <AuthPage onAuthenticated={handleAuthenticated} />;
  }

  return (
    <div className="min-h-screen flex bg-[#f4f9fc]">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        healthStatus={healthStatus}
        user={user}
        onLogout={handleLogout}
      />

      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar (Mobile menu + Clinical Disclaimer Pill) */}
        <header className="sticky top-0 z-20 bg-white/85 backdrop-blur-md border-b border-sky-100 px-4 sm:px-6 lg:px-8 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2 lg:hidden">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-heal-600 to-tealcare-500 text-white flex items-center justify-center">
                <HeartPulse className="w-4 h-4" />
              </div>
              <span className="font-display font-extrabold text-base text-slate-900">
                HEALGEN
              </span>
            </div>

            <div className="hidden lg:flex items-center gap-2 text-xs font-medium text-slate-500 min-w-0">
              <span className="shrink-0">HEALGEN Workspace</span>
              <span>/</span>
              <span className="text-slate-900 font-semibold truncate">
                {TAB_LABELS[activeTab] || 'Dashboard'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setActiveTab('safety')}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-tealcare-50 border border-tealcare-200 text-tealcare-800 text-xs font-semibold hover:bg-tealcare-100 transition-colors"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-tealcare-600" />
              <span className="hidden lg:inline">Educational Only</span>
              <span className="lg:hidden">Safe Mode</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('profile')}
              className="inline-flex items-center gap-2 px-2 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 transition-colors"
              title="Open my profile"
            >
              <span className="w-7 h-7 rounded-lg bg-gradient-to-br from-heal-600 to-tealcare-500 text-white text-[10px] font-bold flex items-center justify-center">
                {initials(user.name)}
              </span>
              <span className="hidden md:block max-w-[120px] truncate text-xs font-semibold text-slate-700">
                {user.name}
              </span>
              <UserRound className="w-3.5 h-3.5 text-slate-400 md:hidden" />
            </button>

            <button
              type="button"
              onClick={handleLogout}
              className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
              aria-label="Sign out"
              title="Sign out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {activeTab === 'dashboard' && user.role === 'user' && (
            <DashboardPage
              healthStatus={healthStatus}
              dictionaryCount={dictionaryCount}
              recentAnalyses={recentAnalyses}
              chatMessageCount={chatMessageCount}
              onNavigate={setActiveTab}
              onLoadSampleReport={handleLoadSampleReport}
              onOpenRecentAnalysis={handleOpenRecentAnalysis}
              user={user}
            />
          )}

          {activeTab === 'admin-doctors' && user.role === 'admin' && <AdminPanelPage />}

          {activeTab === 'doctor-consultations' && user.role === 'doctor' && (
            <DoctorPanelPage
              user={user}
              onOpenChatbot={(draft) => {
                if (draft) setPendingChatDraft(draft);
                setActiveTab('chatbot');
              }}
            />
          )}

          {activeTab === 'analyzer' && (
            <ReportAnalyzerPage
              initialSample={pendingSample}
              initialRecentItem={pendingRecentItem}
              onClearInitialSelection={handleClearInitialSelection}
              onAnalysisComplete={handleAnalysisComplete}
              onAskAboutTerm={handleAskAboutTerm}
            />
          )}

          {activeTab === 'chatbot' && (
            <ChatbotPage
              aiConfigured={healthStatus?.aiConfigured}
              initialDraft={pendingChatDraft}
              onClearInitialDraft={() => setPendingChatDraft('')}
              onChatTurn={() => {
                setChatMessageCount((c) => c + 1);
                setUser((prev) =>
                  prev
                    ? {
                        ...prev,
                        stats: {
                          ...(prev.stats || {}),
                          chatMessages: (prev.stats?.chatMessages || 0) + 1,
                        },
                      }
                    : prev
                );
              }}
              onHistoryCleared={() => {
                setChatMessageCount(0);
                setUser((prev) =>
                  prev
                    ? {
                        ...prev,
                        stats: { ...(prev.stats || {}), chatMessages: 0 },
                      }
                    : prev
                );
              }}
            />
          )}

          {activeTab === 'doctors' && user.role === 'user' && <DoctorsPage />}

          {activeTab === 'medicines' && <MedicinesPage />}

          {activeTab === 'dictionary' && (
            <DictionaryPage
              initialTermToExplain={pendingTermToExplain}
              onClearInitialTerm={handleClearInitialTerm}
            />
          )}

          {activeTab === 'profile' && (
            <ProfilePage
              user={user}
              onUserUpdated={handleUserUpdated}
              onLogout={handleLogout}
              onNavigate={setActiveTab}
              reportsThisSession={recentAnalyses.length}
            />
          )}

          {activeTab === 'safety' && <SafetyPrivacyPage />}
        </main>
      </div>
    </div>
  );
}
