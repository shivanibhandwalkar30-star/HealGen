import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Loader2,
  MessageCircle,
  MessageSquareHeart,
  Star,
  Stethoscope,
  Users,
  X,
} from 'lucide-react';
import ConsultationChatPanel from '../components/ConsultationChatPanel';
import { fetchDoctorConsultations, fetchDoctorFeedback } from '../services/api';

export default function DoctorPanelPage({ user, onOpenChatbot }) {
  const [tab, setTab] = useState('consultations'); // 'consultations' | 'feedback'
  const [consultations, setConsultations] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedId, setSelectedId] = useState('');
  const [error, setError] = useState('');

  const [feedbackData, setFeedbackData] = useState({ averageRating: 0, total: 0, feedback: [] });
  const [isLoadingFeedback, setIsLoadingFeedback] = useState(false);

  const doctorProfile = user?.doctorProfile || null;

  const loadConsultations = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setIsLoading(true);
    try {
      const data = await fetchDoctorConsultations();
      const list = data.consultations || [];
      setConsultations(list);
      setSelectedId((prev) => {
        if (prev && list.some((c) => c.id === prev)) return prev;
        const firstAccepted = list.find((c) => c.status === 'accepted');
        return firstAccepted?.id || list[0]?.id || '';
      });
    } catch (err) {
      if (!silent) setError(err.message || 'Unable to load patient consultations.');
    } finally {
      if (!silent) setIsLoading(false);
    }
  }, []);

  const loadFeedback = useCallback(async () => {
    setIsLoadingFeedback(true);
    try {
      const data = await fetchDoctorFeedback();
      setFeedbackData({
        averageRating: data.averageRating || 0,
        total: data.total || 0,
        feedback: data.feedback || [],
      });
    } catch {
      // Ignore non-fatal feedback load failure
    } finally {
      setIsLoadingFeedback(false);
    }
  }, []);

  useEffect(() => {
    loadConsultations();
    loadFeedback();
  }, [loadConsultations, loadFeedback]);

  const counts = useMemo(() => {
    return {
      pending: consultations.filter((c) => c.status === 'pending').length,
      accepted: consultations.filter((c) => c.status === 'accepted').length,
      completed: consultations.filter((c) => c.status === 'completed').length,
    };
  }, [consultations]);

  return (
    <div className="space-y-5">
      {/* Doctor Header & Stats */}
      <div className="heal-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-teal-600 to-emerald-600 text-white flex items-center justify-center shrink-0 shadow-sm">
              <Stethoscope className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
                  {doctorProfile?.name || user?.name}
                </h1>
                {doctorProfile?.specialty && (
                  <span className="px-2.5 py-0.5 rounded-full bg-teal-50 text-teal-700 border border-teal-200 text-xs font-semibold">
                    {doctorProfile.specialty}
                  </span>
                )}
              </div>
              <p className="text-xs sm:text-sm text-slate-600">
                {[doctorProfile?.qualification, doctorProfile?.clinic, doctorProfile?.city]
                  .filter(Boolean)
                  .join(' • ') || 'Doctor Workspace — Review patient reports, chat, and issue reports'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => onOpenChatbot?.('')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-heal-600 hover:bg-heal-700 text-white text-xs font-semibold"
            >
              <MessageSquareHeart className="w-3.5 h-3.5" />
              Open AI Chatbot
            </button>
            <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100">
              <button
                type="button"
                onClick={() => setTab('consultations')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  tab === 'consultations'
                    ? 'bg-white text-teal-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-800'
                }`}
              >
                <MessageCircle className="w-3.5 h-3.5" />
                Patient Chats
              </button>
              <button
                type="button"
                onClick={() => {
                  setTab('feedback');
                  loadFeedback();
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  tab === 'feedback'
                    ? 'bg-white text-amber-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-800'
                }`}
              >
                <Star className="w-3.5 h-3.5" />
                Feedback ({feedbackData.total})
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-3.5 flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-white text-amber-600 flex items-center justify-center shrink-0">
              <Clock className="w-4 h-4" />
            </div>
            <div>
              <div className="text-lg font-bold text-slate-900 leading-none">{counts.pending}</div>
              <div className="text-[11px] text-slate-600 mt-0.5">Pending Requests</div>
            </div>
          </div>
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-3.5 flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-white text-emerald-600 flex items-center justify-center shrink-0">
              <Users className="w-4 h-4" />
            </div>
            <div>
              <div className="text-lg font-bold text-slate-900 leading-none">{counts.accepted}</div>
              <div className="text-[11px] text-slate-600 mt-0.5">Accepted Chats</div>
            </div>
          </div>
          <div className="rounded-2xl border border-sky-200 bg-sky-50/60 p-3.5 flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-white text-sky-600 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-4 h-4" />
            </div>
            <div>
              <div className="text-lg font-bold text-slate-900 leading-none">{counts.completed}</div>
              <div className="text-[11px] text-slate-600 mt-0.5">Completed</div>
            </div>
          </div>
          <div className="rounded-2xl border border-teal-200 bg-teal-50/60 p-3.5 flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-white text-amber-500 flex items-center justify-center shrink-0">
              <Star className="w-4 h-4 fill-amber-400" />
            </div>
            <div>
              <div className="text-lg font-bold text-slate-900 leading-none">
                {feedbackData.averageRating > 0 ? `${feedbackData.averageRating}/5` : '—'}
              </div>
              <div className="text-[11px] text-slate-600 mt-0.5">
                {feedbackData.total} Patient Reviews
              </div>
            </div>
          </div>
        </div>

        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span className="flex-1">{error}</span>
            <button type="button" onClick={() => setError('')}>
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {tab === 'consultations' ? (
        <ConsultationChatPanel
          role="doctor"
          consultations={consultations}
          selectedId={selectedId}
          onSelectId={setSelectedId}
          onRefreshList={loadConsultations}
          isLoadingList={isLoading}
          onAskChatbotWithReport={(reportText) =>
            onOpenChatbot?.(
              `Please summarize and explain the key clinical terms and measurements in this patient report:\n\n${reportText.slice(0, 1400)}`
            )
          }
        />
      ) : (
        <div className="heal-card p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900">Patient Feedback</h2>
              <p className="text-xs text-slate-500">
                Ratings and comments submitted by patients after consultations.
              </p>
            </div>
          </div>

          {isLoadingFeedback ? (
            <div className="py-10 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin text-teal-600" />
              Loading feedback...
            </div>
          ) : feedbackData.feedback.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 p-8 text-center text-xs text-slate-500">
              No patient feedback received yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {feedbackData.feedback.map((fb) => (
                <div
                  key={fb.id}
                  className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-slate-900">{fb.patientName}</span>
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-xs font-bold text-amber-700">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      {fb.rating} / 5
                    </span>
                  </div>
                  {fb.comment && <p className="text-xs text-slate-700">{fb.comment}</p>}
                  <div className="text-[11px] text-slate-400">
                    {new Date(fb.createdAt).toLocaleString()}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
