import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Clock,
  Download,
  FileCheck2,
  FileText,
  FileUp,
  Loader2,
  MessageCircle,
  Paperclip,
  Phone,
  PhoneCall,
  Search,
  Send,
  ShieldCheck,
  Star,
  Stethoscope,
  UserCheck,
  X,
  XCircle,
  AlertCircle,
  Eye,
  Lock,
  Brain,
  RefreshCw,
} from 'lucide-react';
import {
  acceptConsultation,
  completeConsultation,
  downloadDoctorReport,
  downloadSharedReport,
  fetchConsultationDetails,
  fetchConsultationPatientBrief,
  issueDoctorReport,
  rejectConsultation,
  sendConsultationMessage,
  shareReportToDoctor,
  submitConsultationFeedback,
} from '../services/api';

const ACCENTS = {
  teal: 'from-teal-500 to-emerald-600',
  rose: 'from-rose-500 to-pink-600',
  indigo: 'from-indigo-500 to-violet-600',
  amber: 'from-amber-500 to-orange-600',
  emerald: 'from-emerald-500 to-teal-600',
  sky: 'from-sky-500 to-blue-600',
  violet: 'from-violet-500 to-purple-600',
  orange: 'from-orange-500 to-amber-600',
  cyan: 'from-cyan-500 to-sky-600',
  pink: 'from-pink-500 to-rose-600',
  slate: 'from-slate-500 to-slate-700',
  blue: 'from-blue-500 to-indigo-600',
};

function initials(name = '') {
  return name
    .replace(/^Dr\.?\s*/i, '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');
}

function formatTime(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function formatDate(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
}

function StatusPill({ status }) {
  const styles = {
    pending: 'bg-amber-50 text-amber-700 border-amber-200',
    accepted: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    completed: 'bg-sky-50 text-sky-700 border-sky-200',
    rejected: 'bg-rose-50 text-rose-700 border-rose-200',
  };
  const labels = {
    pending: 'Pending',
    accepted: 'Active Chat',
    completed: 'Completed',
    rejected: 'Declined',
  };
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
        styles[status] || styles.pending
      }`}
    >
      {labels[status] || status}
    </span>
  );
}

export default function ConsultationChatPanel({
  role, // 'user' | 'doctor'
  consultations,
  selectedId,
  onSelectId,
  onRefreshList,
  isLoadingList = false,
  onAskChatbotWithReport,
}) {
  const [search, setSearch] = useState('');
  const [doctorTab, setDoctorTab] = useState('chats'); // 'chats' | 'requests'
  const [details, setDetails] = useState(null);
  const [isLoadingChat, setIsLoadingChat] = useState(false);
  const [actionError, setActionError] = useState('');
  const [busyAction, setBusyAction] = useState('');

  const [messageText, setMessageText] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isUploadingReport, setIsUploadingReport] = useState(false);

  // Doctor report issuance modal/drawer
  const [showIssueReport, setShowIssueReport] = useState(false);
  const [reportTitle, setReportTitle] = useState('');
  const [reportContent, setReportContent] = useState('');
  const [reportFile, setReportFile] = useState(null);
  const [isIssuingReport, setIsIssuingReport] = useState(false);

  // Preview modal for extracted report text
  const [previewSharedReport, setPreviewSharedReport] = useState(null);

  // Call modal
  const [showCallModal, setShowCallModal] = useState(false);

  // Feedback form (user side)
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [feedbackComment, setFeedbackComment] = useState('');
  const [isSubmittingFeedback, setIsSubmittingFeedback] = useState(false);
  const [feedbackSuccess, setFeedbackSuccess] = useState('');

  // Panel switcher inside chat header (chat vs shared reports vs doctor reports vs doctor brief)
  const [viewDrawer, setViewDrawer] = useState('chat'); // 'chat' | 'shared' | 'issued' | 'brief'

  // Doctor-only Patient Mentality & Brief
  const [patientBriefData, setPatientBriefData] = useState(null);
  const [isLoadingBrief, setIsLoadingBrief] = useState(false);

  const fileInputRef = useRef(null);
  const messagesContainerRef = useRef(null);

  const loadPatientBrief = useCallback(
    async (consultationId, { refresh = false } = {}) => {
      if (role !== 'doctor' || !consultationId) {
        setPatientBriefData(null);
        return;
      }
      setIsLoadingBrief(true);
      try {
        const data = await fetchConsultationPatientBrief(consultationId, refresh);
        setPatientBriefData(data);
      } catch {
        // Non-fatal: chat remains fully functional
      } finally {
        setIsLoadingBrief(false);
      }
    },
    [role]
  );

  const loadDetails = useCallback(
    async (consultationId, { silent = false } = {}) => {
      if (!consultationId) {
        setDetails(null);
        return;
      }
      if (!silent) setIsLoadingChat(true);
      try {
        const data = await fetchConsultationDetails(consultationId);
        setDetails(data);
      } catch (err) {
        if (!silent) setActionError(err.message || 'Unable to load consultation.');
      } finally {
        if (!silent) setIsLoadingChat(false);
      }
    },
    []
  );

  useEffect(() => {
    setViewDrawer('chat');
    setShowIssueReport(false);
    setFeedbackSuccess('');
    setActionError('');
    setPatientBriefData(null);
    if (selectedId) {
      loadDetails(selectedId);
    } else {
      setDetails(null);
    }
  }, [selectedId, loadDetails]);

  useEffect(() => {
    if (role !== 'doctor' || !selectedId || !details?.consultation) return;
    loadPatientBrief(selectedId);
  }, [
    role,
    selectedId,
    details?.consultation?.id,
    details?.messages?.length,
    details?.sharedReports?.length,
    loadPatientBrief,
  ]);

  // Poll active consultation every 4 seconds for WhatsApp-like live updates
  useEffect(() => {
    if (!selectedId) return undefined;
    const timer = setInterval(() => {
      loadDetails(selectedId, { silent: true });
      onRefreshList?.({ silent: true });
    }, 4000);
    return () => clearInterval(timer);
  }, [selectedId, loadDetails, onRefreshList]);

  useEffect(() => {
    if (viewDrawer === 'chat' && details?.messages?.length && messagesContainerRef.current) {
      const el = messagesContainerRef.current;
      el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
    }
  }, [details?.messages?.length, viewDrawer, selectedId]);

  const pendingRequests = useMemo(
    () => consultations.filter((c) => c.status === 'pending'),
    [consultations]
  );

  const visibleList = useMemo(() => {
    const q = search.trim().toLowerCase();
    return consultations.filter((c) => {
      if (role === 'doctor') {
        if (doctorTab === 'requests' && c.status !== 'pending') return false;
        if (doctorTab === 'chats' && c.status !== 'accepted' && c.status !== 'completed') return false;
      }
      if (!q) return true;
      const targetName = role === 'doctor' ? c.patient.name : c.doctor.name;
      const extra = role === 'doctor' ? c.patient.city : c.doctor.specialty;
      return (
        targetName.toLowerCase().includes(q) ||
        (extra || '').toLowerCase().includes(q) ||
        (c.reason || '').toLowerCase().includes(q)
      );
    });
  }, [consultations, search, role, doctorTab]);

  const activeConsultation = details?.consultation || consultations.find((c) => c.id === selectedId) || null;
  const messages = details?.messages || [];
  const sharedReports = details?.sharedReports || [];
  const doctorReports = details?.doctorReports || [];

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!selectedId || !messageText.trim() || isSending) return;
    setIsSending(true);
    setActionError('');
    try {
      await sendConsultationMessage(selectedId, messageText.trim());
      setMessageText('');
      await loadDetails(selectedId, { silent: true });
      onRefreshList?.({ silent: true });
    } catch (err) {
      setActionError(err.message || 'Could not send message.');
    } finally {
      setIsSending(false);
    }
  };

  const handleUserUploadReport = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !selectedId) return;
    setIsUploadingReport(true);
    setActionError('');
    try {
      await shareReportToDoctor(selectedId, file);
      await loadDetails(selectedId, { silent: true });
      onRefreshList?.({ silent: true });
    } catch (err) {
      setActionError(err.message || 'Could not upload report.');
    } finally {
      setIsUploadingReport(false);
    }
  };

  const handleAccept = async (id) => {
    setBusyAction(id);
    setActionError('');
    try {
      await acceptConsultation(id);
      await onRefreshList?.();
      setDoctorTab('chats');
      onSelectId?.(id);
    } catch (err) {
      setActionError(err.message || 'Could not accept request.');
    } finally {
      setBusyAction('');
    }
  };

  const handleReject = async (id) => {
    setBusyAction(id);
    setActionError('');
    try {
      await rejectConsultation(id);
      await onRefreshList?.();
      if (selectedId === id) onSelectId?.('');
    } catch (err) {
      setActionError(err.message || 'Could not decline request.');
    } finally {
      setBusyAction('');
    }
  };

  const handleComplete = async () => {
    if (!selectedId) return;
    setBusyAction('complete');
    setActionError('');
    try {
      await completeConsultation(selectedId);
      await loadDetails(selectedId, { silent: true });
      await onRefreshList?.({ silent: true });
    } catch (err) {
      setActionError(err.message || 'Could not mark consultation completed.');
    } finally {
      setBusyAction('');
    }
  };

  const handleIssueDoctorReport = async (e) => {
    e.preventDefault();
    if (!selectedId || isIssuingReport) return;
    setActionError('');
    if (reportTitle.trim().length < 2) {
      setActionError('Please enter a report title.');
      return;
    }
    if (!reportContent.trim() && !reportFile) {
      setActionError('Please enter report notes or attach a PDF/image file.');
      return;
    }
    setIsIssuingReport(true);
    try {
      await issueDoctorReport(selectedId, {
        title: reportTitle.trim(),
        content: reportContent.trim(),
        file: reportFile,
      });
      setReportTitle('');
      setReportContent('');
      setReportFile(null);
      setShowIssueReport(false);
      await loadDetails(selectedId, { silent: true });
      await onRefreshList?.({ silent: true });
    } catch (err) {
      setActionError(err.message || 'Could not issue doctor report.');
    } finally {
      setIsIssuingReport(false);
    }
  };

  const handleSubmitFeedback = async (e) => {
    e.preventDefault();
    if (!selectedId || isSubmittingFeedback) return;
    setIsSubmittingFeedback(true);
    setActionError('');
    try {
      await submitConsultationFeedback(selectedId, {
        rating,
        comment: feedbackComment.trim(),
      });
      setFeedbackComment('');
      setFeedbackSuccess('Thank you! Your feedback has been saved.');
      await loadDetails(selectedId, { silent: true });
      await onRefreshList?.({ silent: true });
    } catch (err) {
      setActionError(err.message || 'Could not submit feedback.');
    } finally {
      setIsSubmittingFeedback(false);
    }
  };

  const handleLogCall = async () => {
    setShowCallModal(true);
    if (activeConsultation?.status === 'accepted') {
      try {
        await sendConsultationMessage(
          activeConsultation.id,
          `${role === 'doctor' ? 'Doctor' : 'Patient'} initiated a direct phone call.`,
          'call_log'
        );
        await loadDetails(activeConsultation.id, { silent: true });
      } catch {
        // Non-blocking
      }
    }
  };

  const handleDownloadShared = async (report) => {
    try {
      await downloadSharedReport(activeConsultation.id, report.id, report.fileName);
    } catch (err) {
      setActionError(err.message || 'Could not download report.');
    }
  };

  const handleDownloadDoctorRep = async (report) => {
    try {
      await downloadDoctorReport(
        report.id,
        report.fileName || `${report.title}-${report.doctorName}.pdf`
      );
    } catch (err) {
      setActionError(err.message || 'Could not download report.');
    }
  };

  const peerName = activeConsultation
    ? role === 'doctor'
      ? activeConsultation.patient.name
      : activeConsultation.doctor.name
    : '';
  const peerPhone = activeConsultation
    ? role === 'doctor'
      ? activeConsultation.patient.phone
      : activeConsultation.doctor.phone
    : '';

  return (
    <div className="heal-card overflow-hidden border border-sky-100">
      {actionError && (
        <div className="bg-rose-50 border-b border-rose-200 px-4 py-2.5 text-xs text-rose-800 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span className="flex-1">{actionError}</span>
          <button type="button" onClick={() => setActionError('')} className="text-rose-500 hover:text-rose-700">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 grid-rows-[minmax(0,1fr)] h-[560px] sm:h-[620px] lg:h-[clamp(520px,calc(100vh-17rem),720px)]">
        {/* LEFT PANE: WhatsApp-style conversation list */}
        <aside
          className={`lg:col-span-4 border-r border-slate-200 bg-white flex flex-col min-h-0 h-full overflow-hidden ${
            selectedId ? 'hidden lg:flex' : 'flex'
          }`}
        >
          <div className="shrink-0 p-3.5 border-b border-slate-100 bg-slate-50/70 space-y-2.5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <MessageCircle className="w-4 h-4 text-teal-600" />
                {role === 'doctor' ? 'Patient Consultations' : 'Doctor Chats'}
              </h2>
              {role === 'doctor' && pendingRequests.length > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[11px] font-bold">
                  {pendingRequests.length} Pending
                </span>
              )}
            </div>

            {role === 'doctor' && (
              <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-200/70">
                <button
                  type="button"
                  onClick={() => setDoctorTab('chats')}
                  className={`py-1.5 px-2 rounded-lg text-xs font-semibold transition-colors ${
                    doctorTab === 'chats'
                      ? 'bg-white text-teal-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-800'
                  }`}
                >
                  Accepted Chats
                </button>
                <button
                  type="button"
                  onClick={() => setDoctorTab('requests')}
                  className={`py-1.5 px-2 rounded-lg text-xs font-semibold transition-colors flex items-center justify-center gap-1 ${
                    doctorTab === 'requests'
                      ? 'bg-white text-amber-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-800'
                  }`}
                >
                  Requests
                  {pendingRequests.length > 0 && (
                    <span className="px-1.5 rounded-full bg-amber-500 text-white text-[10px]">
                      {pendingRequests.length}
                    </span>
                  )}
                </button>
              </div>
            )}

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={role === 'doctor' ? 'Search patients...' : 'Search doctors...'}
                className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto divide-y divide-slate-100">
            {isLoadingList ? (
              <div className="py-12 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-teal-600" />
                Loading conversations...
              </div>
            ) : visibleList.length === 0 ? (
              <div className="p-6 text-center space-y-2">
                <p className="text-xs font-semibold text-slate-700">
                  {role === 'doctor'
                    ? doctorTab === 'requests'
                      ? 'No pending patient requests.'
                      : 'No accepted patient chats yet.'
                    : 'No doctor consultations yet.'}
                </p>
                <p className="text-[11px] text-slate-500">
                  {role === 'doctor'
                    ? doctorTab === 'requests'
                      ? 'New consultation requests from patients will appear here.'
                      : 'Accept a patient request to start chatting and reviewing reports.'
                    : 'Find a doctor in the directory and send a consultation request.'}
                </p>
              </div>
            ) : (
              visibleList.map((item) => {
                const isSelected = item.id === selectedId;
                const displayName = role === 'doctor' ? item.patient.name : item.doctor.name;
                const subText =
                  role === 'doctor'
                    ? [
                        item.patient.age ? `${item.patient.age} yrs` : null,
                        item.patient.sex || null,
                        item.patient.city || null,
                      ]
                        .filter(Boolean)
                        .join(' • ') || item.patient.email
                    : `${item.doctor.specialty}${item.doctor.clinic ? ` • ${item.doctor.clinic}` : ''}`;

                return (
                  <div
                    key={item.id}
                    className={`p-3.5 transition-colors ${
                      isSelected ? 'bg-teal-50/80 border-l-4 border-l-teal-600' : 'hover:bg-slate-50'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onSelectId?.(item.id)}
                      className="w-full text-left flex items-start gap-3"
                    >
                      <div
                        className={`w-10 h-10 rounded-full bg-gradient-to-br ${
                          ACCENTS[item.doctor.accent] || ACCENTS.teal
                        } text-white font-bold text-xs flex items-center justify-center shrink-0`}
                      >
                        {initials(displayName)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-bold text-slate-900 truncate">
                            {displayName}
                          </span>
                          <span className="text-[10px] text-slate-400 shrink-0">
                            {formatTime(item.lastMessageAt)}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500 truncate">{subText}</div>
                        <div className="mt-1.5 flex items-center justify-between gap-2">
                          <p className="text-[11px] text-slate-600 truncate">
                            {item.lastMessage || item.reason || 'Consultation started'}
                          </p>
                          <StatusPill status={item.status} />
                        </div>
                      </div>
                    </button>

                    {role === 'doctor' && item.status === 'pending' && (
                      <div className="mt-2.5 flex items-center gap-2 pl-13">
                        <button
                          type="button"
                          onClick={() => handleAccept(item.id)}
                          disabled={busyAction === item.id}
                          className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 px-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold disabled:opacity-60"
                        >
                          {busyAction === item.id ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Check className="w-3.5 h-3.5" />
                          )}
                          Accept
                        </button>
                        <button
                          type="button"
                          onClick={() => handleReject(item.id)}
                          disabled={busyAction === item.id}
                          className="inline-flex items-center justify-center gap-1 py-1.5 px-2.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold disabled:opacity-60"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          Decline
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </aside>

        {/* RIGHT PANE: WhatsApp-style Chat & Reports */}
        <section
          className={`lg:col-span-8 flex flex-col min-h-0 h-full overflow-hidden bg-[#efeae2]/50 ${
            selectedId ? 'flex' : 'hidden lg:flex'
          }`}
        >
          {!activeConsultation ? (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-3 bg-slate-50/70">
              <div className="w-14 h-14 rounded-2xl bg-teal-50 border border-teal-100 text-teal-600 flex items-center justify-center">
                <MessageCircle className="w-7 h-7" />
              </div>
              <div className="max-w-sm space-y-1">
                <h3 className="text-base font-bold text-slate-900">
                  {role === 'doctor' ? 'Select an accepted patient' : 'Select a doctor conversation'}
                </h3>
                <p className="text-xs text-slate-500">
                  {role === 'doctor'
                    ? 'Click any accepted patient on the left to open their WhatsApp-style chat, review uploaded reports, or issue a doctor report.'
                    : 'Choose a doctor on the left to chat, call directly, share your reports, or download reports issued by the doctor.'}
                </p>
              </div>
            </div>
          ) : (
            <>
              {/* Chat Header */}
              <div className="shrink-0 px-4 py-3 bg-white border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => onSelectId?.('')}
                    className="lg:hidden p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
                    aria-label="Back to chats"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  <div
                    className={`w-10 h-10 rounded-full bg-gradient-to-br ${
                      ACCENTS[activeConsultation.doctor.accent] || ACCENTS.teal
                    } text-white font-bold text-xs flex items-center justify-center shrink-0`}
                  >
                    {initials(peerName)}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-bold text-slate-900 truncate">{peerName}</h3>
                      <StatusPill status={activeConsultation.status} />
                    </div>
                    <p className="text-[11px] text-slate-500 truncate">
                      {role === 'doctor'
                        ? [
                            activeConsultation.patient.age
                              ? `Age ${activeConsultation.patient.age}`
                              : null,
                            activeConsultation.patient.sex || null,
                            activeConsultation.patient.bloodGroup
                              ? `Blood: ${activeConsultation.patient.bloodGroup}`
                              : null,
                            activeConsultation.patient.allergies
                              ? `Allergies: ${activeConsultation.patient.allergies}`
                              : null,
                          ]
                            .filter(Boolean)
                            .join(' • ') || activeConsultation.patient.email
                        : `${activeConsultation.doctor.specialty}${
                            activeConsultation.doctor.clinic
                              ? ` • ${activeConsultation.doctor.clinic}`
                              : ''
                          }`}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 flex-wrap">
                  {activeConsultation.status === 'accepted' && (
                    <button
                      type="button"
                      onClick={handleLogCall}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-semibold"
                    >
                      <PhoneCall className="w-3.5 h-3.5" />
                      Call
                    </button>
                  )}

                  {role === 'doctor' && (
                    <button
                      type="button"
                      onClick={() => setViewDrawer(viewDrawer === 'brief' ? 'chat' : 'brief')}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-semibold transition-colors ${
                        viewDrawer === 'brief'
                          ? 'bg-violet-600 text-white border-violet-600'
                          : 'bg-violet-50 text-violet-700 border-violet-200 hover:bg-violet-100'
                      }`}
                    >
                      <Brain className="w-3.5 h-3.5" />
                      Patient Mentality
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setViewDrawer(viewDrawer === 'shared' ? 'chat' : 'shared')}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-semibold transition-colors ${
                      viewDrawer === 'shared'
                        ? 'bg-heal-600 text-white border-heal-600'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <FileUp className="w-3.5 h-3.5" />
                    Patient Reports ({sharedReports.length})
                  </button>

                  <button
                    type="button"
                    onClick={() => setViewDrawer(viewDrawer === 'issued' ? 'chat' : 'issued')}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-semibold transition-colors ${
                      viewDrawer === 'issued'
                        ? 'bg-teal-600 text-white border-teal-600'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <FileCheck2 className="w-3.5 h-3.5" />
                    Doctor Reports ({doctorReports.length})
                  </button>

                  {activeConsultation.status === 'accepted' && (
                    <button
                      type="button"
                      onClick={handleComplete}
                      disabled={busyAction === 'complete'}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 text-xs font-semibold disabled:opacity-60"
                    >
                      {busyAction === 'complete' ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      )}
                      {role === 'user' ? 'End Meeting & Rate' : 'Mark Completed'}
                    </button>
                  )}
                </div>
              </div>

              {/* Doctor-only compact Patient Mentality strip */}
              {role === 'doctor' && viewDrawer === 'chat' && (patientBriefData?.brief || isLoadingBrief) && (
                <div className="shrink-0 px-4 py-2 bg-violet-50/90 border-b border-violet-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                  {isLoadingBrief && !patientBriefData?.brief ? (
                    <span className="inline-flex items-center gap-1.5 text-violet-700 font-medium">
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      Analyzing patient mentality from chats & reports...
                    </span>
                  ) : (
                    <>
                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-bold border shrink-0 ${
                            patientBriefData.brief.distressLevel === 'high'
                              ? 'bg-rose-100 text-rose-800 border-rose-300'
                              : patientBriefData.brief.distressLevel === 'moderate'
                              ? 'bg-amber-100 text-amber-800 border-amber-300'
                              : 'bg-emerald-100 text-emerald-800 border-emerald-300'
                          }`}
                        >
                          <Brain className="w-3 h-3" />
                          {patientBriefData.brief.mentalityLabel}
                        </span>
                        <span className="text-slate-700 truncate">
                          {patientBriefData.brief.patientConcernsSummary}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setViewDrawer('brief')}
                        className="text-[11px] font-bold text-violet-700 hover:underline shrink-0"
                      >
                        Read Short Brief →
                      </button>
                    </>
                  )}
                </div>
              )}

              {/* Drawer Views: Patient Mentality Brief OR Shared Reports OR Doctor Reports */}
              {viewDrawer === 'brief' && role === 'doctor' ? (
                <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 space-y-3.5 bg-slate-50">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                        <Brain className="w-4 h-4 text-violet-600" />
                        Patient Mentality & Clinical Brief (Doctor Only)
                      </h4>
                      <p className="text-xs text-slate-500">
                        Short summary of the patient’s mindset, chats, AI questions, and uploaded reports so you can analyze and share your report.
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => loadPatientBrief(activeConsultation.id, { refresh: true })}
                        disabled={isLoadingBrief}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 disabled:opacity-60"
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${isLoadingBrief ? 'animate-spin' : ''}`} />
                        Refresh
                      </button>
                      <button
                        type="button"
                        onClick={() => setViewDrawer('chat')}
                        className="text-xs font-semibold text-heal-600 hover:text-heal-700"
                      >
                        Back to chat
                      </button>
                    </div>
                  </div>

                  {isLoadingBrief && !patientBriefData?.brief ? (
                    <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin text-violet-600" />
                      Generating patient mentality brief...
                    </div>
                  ) : !patientBriefData?.brief ? (
                    <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-xs text-slate-500">
                      Click Refresh to generate the patient mentality brief.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div className="rounded-2xl border border-violet-200 bg-white p-4 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-xs font-semibold text-slate-500">Detected Mentality:</span>
                            <span
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold border ${
                                patientBriefData.brief.distressLevel === 'high'
                                  ? 'bg-rose-100 text-rose-800 border-rose-300'
                                  : patientBriefData.brief.distressLevel === 'moderate'
                                  ? 'bg-amber-100 text-amber-800 border-amber-300'
                                  : 'bg-emerald-100 text-emerald-800 border-emerald-300'
                              }`}
                            >
                              {patientBriefData.brief.mentalityLabel}
                            </span>
                            <span className="text-[11px] text-slate-500 uppercase font-semibold">
                              Distress: {patientBriefData.brief.distressLevel}
                            </span>
                          </div>
                          {patientBriefData.stats && (
                            <span className="text-[11px] text-slate-400">
                              Analyzed {patientBriefData.stats.consultationMessages} chat msg(s),{' '}
                              {patientBriefData.stats.chatbotQuestions} AI question(s),{' '}
                              {patientBriefData.stats.sharedReports} report(s)
                            </span>
                          )}
                        </div>

                        {patientBriefData.brief.emotionalCues?.length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {patientBriefData.brief.emotionalCues.map((cue) => (
                              <span
                                key={cue}
                                className="px-2.5 py-0.5 rounded-full bg-violet-50 text-violet-800 border border-violet-200 text-[11px] font-medium"
                              >
                                {cue}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-1.5">
                        <h5 className="text-xs font-bold text-slate-900">
                          Patient Concerns & Questions
                        </h5>
                        <p className="text-xs text-slate-700 leading-relaxed">
                          {patientBriefData.brief.patientConcernsSummary}
                        </p>
                      </div>

                      <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-1.5">
                        <h5 className="text-xs font-bold text-slate-900">
                          Uploaded Report Snapshot
                        </h5>
                        <p className="text-xs text-slate-700 leading-relaxed">
                          {patientBriefData.brief.reportSnapshot}
                        </p>
                      </div>

                      <div className="rounded-2xl border border-teal-200 bg-teal-50/50 p-4 space-y-1.5">
                        <h5 className="text-xs font-bold text-teal-900">
                          Suggested Doctor Approach
                        </h5>
                        <p className="text-xs text-teal-800 leading-relaxed">
                          {patientBriefData.brief.communicationTip}
                        </p>
                      </div>

                      {activeConsultation.status === 'accepted' && (
                        <div className="flex justify-end pt-1">
                          <button
                            type="button"
                            onClick={() => {
                              setReportTitle(`Consultation Report — ${activeConsultation.patient.name}`);
                              setReportContent(patientBriefData.brief.suggestedReportOutline || '');
                              setViewDrawer('chat');
                              setShowIssueReport(true);
                            }}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold"
                          >
                            <FileCheck2 className="w-3.5 h-3.5" />
                            Use Brief to Draft & Share Report
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ) : viewDrawer === 'shared' ? (
                <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 space-y-3 bg-slate-50">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-sm font-bold text-slate-900">
                        Reports Uploaded by Patient
                      </h4>
                      <p className="text-xs text-slate-500">
                        {role === 'doctor'
                          ? 'Review the extracted text or download the original report to discuss with your patient.'
                          : 'Reports you shared with this doctor during consultation.'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setViewDrawer('chat')}
                      className="text-xs font-semibold text-heal-600 hover:text-heal-700"
                    >
                      Back to chat
                    </button>
                  </div>

                  {sharedReports.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-xs text-slate-500">
                      No patient reports uploaded in this consultation yet.
                    </div>
                  ) : (
                    sharedReports.map((rep) => (
                      <div key={rep.id} className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2.5">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <div className="text-sm font-bold text-slate-900 truncate flex items-center gap-2">
                              <FileText className="w-4 h-4 text-heal-600 shrink-0" />
                              {rep.fileName}
                            </div>
                            <div className="text-[11px] text-slate-500 mt-0.5">
                              Uploaded {formatDate(rep.createdAt)} at {formatTime(rep.createdAt)}
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            {rep.extractedText && (
                              <button
                                type="button"
                                onClick={() => setPreviewSharedReport(rep)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 text-heal-700 text-xs font-semibold"
                              >
                                <Eye className="w-3.5 h-3.5" />
                                Read Text
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleDownloadShared(rep)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold"
                            >
                              <Download className="w-3.5 h-3.5" />
                              Download
                            </button>
                          </div>
                        </div>

                        {rep.extractedText && (
                          <div className="rounded-xl bg-slate-50 border border-slate-100 p-3 text-xs text-slate-700 whitespace-pre-wrap max-h-36 overflow-y-auto font-mono">
                            {rep.extractedText}
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              ) : viewDrawer === 'issued' ? (
                <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 space-y-3 bg-slate-50">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h4 className="text-sm font-bold text-slate-900">
                        Reports Issued by Doctor
                      </h4>
                      <p className="text-xs text-slate-500">
                        {role === 'user'
                          ? 'Added to your profile automatically. Read-only and download-only.'
                          : 'Reports you have issued to this patient.'}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {role === 'doctor' && activeConsultation.status === 'accepted' && (
                        <button
                          type="button"
                          onClick={() => {
                            setViewDrawer('chat');
                            setShowIssueReport(true);
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold"
                        >
                          <FileCheck2 className="w-3.5 h-3.5" />
                          Issue New Report
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setViewDrawer('chat')}
                        className="text-xs font-semibold text-heal-600 hover:text-heal-700"
                      >
                        Back to chat
                      </button>
                    </div>
                  </div>

                  {doctorReports.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-xs text-slate-500">
                      No doctor reports issued in this consultation yet.
                    </div>
                  ) : (
                    doctorReports.map((rep) => (
                      <div key={rep.id} className="rounded-2xl border border-teal-200 bg-white p-4 space-y-2.5">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-sm font-bold text-slate-900">{rep.title}</span>
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-teal-50 text-teal-700 border border-teal-200 text-[10px] font-semibold">
                                <Stethoscope className="w-3 h-3" />
                                {rep.doctorName}
                              </span>
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-semibold">
                                <Lock className="w-2.5 h-2.5" />
                                Read-Only
                              </span>
                            </div>
                            <div className="text-[11px] text-slate-500 mt-0.5">
                              Issued {formatDate(rep.createdAt)} at {formatTime(rep.createdAt)}
                              {rep.fileName ? ` • Attachment: ${rep.fileName}` : ''}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleDownloadDoctorRep(rep)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold shrink-0"
                          >
                            <Download className="w-3.5 h-3.5" />
                            Download
                          </button>
                        </div>
                        {rep.content && (
                          <div className="rounded-xl bg-slate-50 border border-slate-100 p-3 text-xs text-slate-700 whitespace-pre-wrap">
                            {rep.content}
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              ) : (
                /* MAIN WHATSAPP CHAT STREAM */
                <>
                  <div
                    ref={messagesContainerRef}
                    className="flex-1 min-h-0 overflow-y-auto p-4 space-y-3"
                  >
                    {isLoadingChat ? (
                      <div className="py-12 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
                        <Loader2 className="w-4 h-4 animate-spin text-teal-600" />
                        Loading messages...
                      </div>
                    ) : (
                      <>
                        {activeConsultation.status === 'pending' && (
                          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900 flex items-start gap-2.5">
                            <Clock className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                            <div className="space-y-1">
                              <div className="font-bold">
                                {role === 'doctor'
                                  ? 'Pending Patient Request'
                                  : `Request sent to ${activeConsultation.doctor.name}`}
                              </div>
                              <p>
                                {role === 'doctor'
                                  ? 'Accept this request from the Requests list on the left to unlock chat, patient report review, and issuing reports.'
                                  : 'Once the doctor accepts your request, this WhatsApp-style chat, direct calling, and report sharing will become active.'}
                              </p>
                            </div>
                          </div>
                        )}

                        {messages.map((msg) => {
                          const isMine = msg.senderRole === role;

                          if (msg.messageType === 'call_log') {
                            return (
                              <div key={msg.id} className="flex justify-center">
                                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/90 border border-slate-200 text-[11px] text-slate-600 shadow-2xs">
                                  <Phone className="w-3 h-3 text-emerald-600" />
                                  {msg.content} • {formatTime(msg.createdAt)}
                                </span>
                              </div>
                            );
                          }

                          if (msg.messageType === 'report_shared') {
                            const rep = sharedReports.find((r) => r.id === msg.reportId);
                            return (
                              <div
                                key={msg.id}
                                className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}
                              >
                                <div
                                  className={`max-w-[85%] sm:max-w-[75%] rounded-2xl p-3.5 shadow-xs border ${
                                    isMine
                                      ? 'bg-[#d9fdd3] border-emerald-200 text-slate-900'
                                      : 'bg-white border-slate-200 text-slate-900'
                                  }`}
                                >
                                  <div className="flex items-center gap-2 text-xs font-bold text-heal-700">
                                    <FileUp className="w-4 h-4 shrink-0" />
                                    Patient Uploaded Report
                                  </div>
                                  <div className="mt-1 text-xs font-semibold text-slate-900">
                                    {rep?.fileName || msg.content}
                                  </div>
                                  {rep?.extractedText && (
                                    <p className="mt-1.5 text-[11px] text-slate-600 line-clamp-3 bg-white/70 rounded-lg p-2 border border-slate-200/70">
                                      {rep.extractedText}
                                    </p>
                                  )}
                                  <div className="mt-2 flex flex-wrap items-center gap-2">
                                    {rep?.extractedText && (
                                      <button
                                        type="button"
                                        onClick={() => setPreviewSharedReport(rep)}
                                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-[11px] font-semibold text-slate-700"
                                      >
                                        <Eye className="w-3 h-3" />
                                        Read Text
                                      </button>
                                    )}
                                    {rep && (
                                      <button
                                        type="button"
                                        onClick={() => handleDownloadShared(rep)}
                                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-heal-600 hover:bg-heal-700 text-white text-[11px] font-semibold"
                                      >
                                        <Download className="w-3 h-3" />
                                        Download
                                      </button>
                                    )}
                                    <span className="ml-auto text-[10px] text-slate-500">
                                      {formatTime(msg.createdAt)}
                                    </span>
                                  </div>
                                </div>
                              </div>
                            );
                          }

                          if (msg.messageType === 'doctor_report') {
                            const rep = doctorReports.find((r) => r.id === msg.reportId);
                            return (
                              <div
                                key={msg.id}
                                className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}
                              >
                                <div
                                  className={`max-w-[85%] sm:max-w-[75%] rounded-2xl p-3.5 shadow-xs border ${
                                    isMine
                                      ? 'bg-[#d9fdd3] border-emerald-200 text-slate-900'
                                      : 'bg-white border-teal-200 text-slate-900'
                                  }`}
                                >
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-700">
                                      <FileCheck2 className="w-4 h-4 shrink-0" />
                                      Doctor Report Issued
                                    </span>
                                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-500">
                                      <Lock className="w-2.5 h-2.5" />
                                      Read-Only
                                    </span>
                                  </div>
                                  <div className="mt-1 text-xs font-bold text-slate-900">
                                    {rep?.title || msg.content}
                                  </div>
                                  <div className="text-[11px] font-semibold text-teal-700 mt-0.5">
                                    By {rep?.doctorName || activeConsultation.doctor.name}
                                  </div>
                                  {rep?.content && (
                                    <p className="mt-1.5 text-xs text-slate-700 whitespace-pre-wrap bg-white/75 rounded-lg p-2.5 border border-slate-200/70">
                                      {rep.content}
                                    </p>
                                  )}
                                  <div className="mt-2 flex items-center gap-2">
                                    {rep && (
                                      <button
                                        type="button"
                                        onClick={() => handleDownloadDoctorRep(rep)}
                                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-[11px] font-semibold"
                                      >
                                        <Download className="w-3 h-3" />
                                        Download Report
                                      </button>
                                    )}
                                    <span className="ml-auto text-[10px] text-slate-500">
                                      {formatTime(msg.createdAt)}
                                    </span>
                                  </div>
                                </div>
                              </div>
                            );
                          }

                          return (
                            <div
                              key={msg.id}
                              className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}
                            >
                              <div
                                className={`max-w-[82%] sm:max-w-[72%] rounded-2xl px-3.5 py-2.5 shadow-xs text-xs leading-relaxed ${
                                  isMine
                                    ? 'bg-[#d9fdd3] text-slate-900 rounded-tr-xs'
                                    : 'bg-white text-slate-900 rounded-tl-xs border border-slate-200/70'
                                }`}
                              >
                                <p className="whitespace-pre-wrap">{msg.content}</p>
                                <div className="mt-1 text-[10px] text-slate-500 text-right">
                                  {formatTime(msg.createdAt)}
                                </div>
                              </div>
                            </div>
                          );
                        })}

                        {/* Completed / Feedback area for User */}
                        {role === 'user' &&
                          activeConsultation.status === 'completed' &&
                          !activeConsultation.feedback && (
                            <form
                              onSubmit={handleSubmitFeedback}
                              className="rounded-2xl border border-sky-200 bg-white p-4 space-y-3 shadow-xs"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <div>
                                  <h4 className="text-sm font-bold text-slate-900">
                                    Rate Your Consultation with {activeConsultation.doctor.name}
                                  </h4>
                                  <p className="text-[11px] text-slate-500">
                                    Share your feedback after the doctor meeting.
                                  </p>
                                </div>
                              </div>
                              <div className="flex items-center gap-1">
                                {[1, 2, 3, 4, 5].map((star) => (
                                  <button
                                    key={star}
                                    type="button"
                                    onMouseEnter={() => setHoverRating(star)}
                                    onMouseLeave={() => setHoverRating(0)}
                                    onClick={() => setRating(star)}
                                    className="p-1"
                                    aria-label={`Rate ${star} star`}
                                  >
                                    <Star
                                      className={`w-6 h-6 transition-colors ${
                                        star <= (hoverRating || rating)
                                          ? 'fill-amber-400 text-amber-400'
                                          : 'text-slate-300'
                                      }`}
                                    />
                                  </button>
                                ))}
                                <span className="ml-2 text-xs font-semibold text-slate-700">
                                  {rating} / 5
                                </span>
                              </div>
                              <textarea
                                rows={2}
                                value={feedbackComment}
                                onChange={(e) => setFeedbackComment(e.target.value)}
                                placeholder="How was your experience with the doctor? (optional)"
                                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                              />
                              <button
                                type="submit"
                                disabled={isSubmittingFeedback}
                                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold disabled:opacity-60"
                              >
                                {isSubmittingFeedback ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                )}
                                Submit Feedback
                              </button>
                            </form>
                          )}

                        {(activeConsultation.feedback || feedbackSuccess) && (
                          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-emerald-900 space-y-1">
                            <div className="font-bold flex items-center gap-1.5">
                              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                              Patient Feedback ({activeConsultation.feedback?.rating || rating}/5)
                            </div>
                            {(activeConsultation.feedback?.comment || feedbackComment) && (
                              <p className="text-emerald-800">
                                “{activeConsultation.feedback?.comment || feedbackComment}”
                              </p>
                            )}
                          </div>
                        )}

                      </>
                    )}
                  </div>

                  {/* Doctor Issue Report Inline Drawer */}
                  {role === 'doctor' && showIssueReport && (
                    <form
                      onSubmit={handleIssueDoctorReport}
                      className="shrink-0 max-h-[45%] overflow-y-auto p-4 bg-teal-50/80 border-t border-teal-200 space-y-2.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-teal-900 flex items-center gap-1.5">
                          <FileCheck2 className="w-4 h-4 text-teal-700" />
                          Issue Consultation Report to {activeConsultation.patient.name} (Added to Patient Profile — Download Only)
                        </span>
                        <button
                          type="button"
                          onClick={() => setShowIssueReport(false)}
                          className="text-slate-500 hover:text-slate-700"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                      <input
                        value={reportTitle}
                        onChange={(e) => setReportTitle(e.target.value)}
                        placeholder="Report title (e.g., Blood Test Review & Follow-up Notes)"
                        className="w-full rounded-xl border border-teal-200 bg-white px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-teal-500"
                      />
                      <textarea
                        rows={3}
                        value={reportContent}
                        onChange={(e) => setReportContent(e.target.value)}
                        placeholder="Write clinical observations, findings discussed, and follow-up guidance..."
                        className="w-full rounded-xl border border-teal-200 bg-white px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-teal-500"
                      />
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label className="inline-flex items-center gap-1.5 text-xs text-teal-800 cursor-pointer">
                          <Paperclip className="w-3.5 h-3.5" />
                          <span>{reportFile ? reportFile.name : 'Attach PDF / JPG / PNG (optional)'}</span>
                          <input
                            type="file"
                            accept=".pdf,.jpg,.jpeg,.png"
                            onChange={(e) => setReportFile(e.target.files?.[0] || null)}
                            className="hidden"
                          />
                        </label>
                        <button
                          type="submit"
                          disabled={isIssuingReport}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold disabled:opacity-60"
                        >
                          {isIssuingReport ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <FileCheck2 className="w-3.5 h-3.5" />
                          )}
                          Send & Save to Patient Profile
                        </button>
                      </div>
                    </form>
                  )}

                  {/* Message Composer */}
                  {activeConsultation.status === 'accepted' ? (
                    <form
                      onSubmit={handleSendMessage}
                      className="shrink-0 p-3 bg-[#f0f2f5] border-t border-slate-200 flex items-center gap-2"
                    >
                      {role === 'user' && (
                        <>
                          <input
                            ref={fileInputRef}
                            type="file"
                            accept=".pdf,.jpg,.jpeg,.png"
                            onChange={handleUserUploadReport}
                            className="hidden"
                          />
                          <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            disabled={isUploadingReport}
                            title="Upload & send medical report to doctor"
                            className="p-2.5 rounded-xl bg-white border border-slate-200 text-slate-600 hover:text-heal-700 hover:bg-sky-50 disabled:opacity-60 shrink-0"
                          >
                            {isUploadingReport ? (
                              <Loader2 className="w-4 h-4 animate-spin text-heal-600" />
                            ) : (
                              <Paperclip className="w-4 h-4" />
                            )}
                          </button>
                        </>
                      )}

                      {role === 'doctor' && (
                        <button
                          type="button"
                          onClick={() => setShowIssueReport((v) => !v)}
                          title="Issue report to patient profile"
                          className={`inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl border text-xs font-semibold shrink-0 ${
                            showIssueReport
                              ? 'bg-teal-600 text-white border-teal-600'
                              : 'bg-white text-teal-700 border-teal-200 hover:bg-teal-50'
                          }`}
                        >
                          <FileCheck2 className="w-4 h-4" />
                          <span className="hidden sm:inline">Give Report</span>
                        </button>
                      )}

                      <input
                        type="text"
                        value={messageText}
                        onChange={(e) => setMessageText(e.target.value)}
                        placeholder={
                          role === 'user'
                            ? 'Type a message or attach a report...'
                            : 'Message your patient...'
                        }
                        className="flex-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                      />

                      <button
                        type="submit"
                        disabled={!messageText.trim() || isSending}
                        className="p-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white shrink-0"
                        aria-label="Send message"
                      >
                        {isSending ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Send className="w-4 h-4" />
                        )}
                      </button>
                    </form>
                  ) : (
                    <div className="shrink-0 px-4 py-3 bg-white border-t border-slate-200 text-center text-xs text-slate-500">
                      {activeConsultation.status === 'pending'
                        ? 'Chat unlocks once the doctor accepts the request.'
                        : activeConsultation.status === 'completed'
                        ? 'This consultation has been completed. You can still view & download reports above.'
                        : 'This consultation request was declined.'}
                    </div>
                  )}
                </>
              )}
            </>
          )}
        </section>
      </div>

      {/* Extracted Report Text Modal (for Doctor & Patient review) */}
      {previewSharedReport && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[85vh] flex flex-col shadow-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-slate-900 truncate">
                  {previewSharedReport.fileName}
                </h3>
                <p className="text-[11px] text-slate-500">
                  Extracted report text • Uploaded {formatDate(previewSharedReport.createdAt)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewSharedReport(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 overflow-y-auto flex-1">
              <pre className="whitespace-pre-wrap text-xs text-slate-800 font-mono bg-slate-50 border border-slate-200 rounded-xl p-4">
                {previewSharedReport.extractedText || 'No selectable text extracted.'}
              </pre>
            </div>
            <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-2">
              {role === 'doctor' && onAskChatbotWithReport && (
                <button
                  type="button"
                  onClick={() => {
                    const text = previewSharedReport.extractedText || previewSharedReport.fileName;
                    setPreviewSharedReport(null);
                    onAskChatbotWithReport(text);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-heal-600 hover:bg-heal-700 text-white text-xs font-semibold"
                >
                  Discuss with AI Chatbot
                </button>
              )}
              <div className="flex items-center gap-2 ml-auto">
                <button
                  type="button"
                  onClick={() => handleDownloadShared(previewSharedReport)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download Original
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewSharedReport(null)}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Direct Call Modal */}
      {showCallModal && activeConsultation && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-5 space-y-4 shadow-xl text-center">
            <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
              <PhoneCall className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h3 className="text-base font-bold text-slate-900">Direct Call — {peerName}</h3>
              <p className="text-xs text-slate-500">
                {peerPhone
                  ? 'Use the number below to call directly from your phone or calling app.'
                  : 'No phone number is listed on this profile yet. Continue messaging in chat.'}
              </p>
            </div>
            {peerPhone && (
              <div className="rounded-xl bg-slate-50 border border-slate-200 py-3 px-4 text-base font-bold text-slate-900 tracking-wide">
                {peerPhone}
              </div>
            )}
            <div className="flex items-center gap-2">
              {peerPhone && (
                <a
                  href={`tel:${peerPhone}`}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                >
                  <Phone className="w-3.5 h-3.5" />
                  Call Now
                </a>
              )}
              <button
                type="button"
                onClick={() => setShowCallModal(false)}
                className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
