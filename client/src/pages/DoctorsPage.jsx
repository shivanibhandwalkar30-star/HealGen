import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Building2,
  CalendarDays,
  CheckCircle2,
  Clock,
  Languages,
  Loader2,
  MapPin,
  MessageCircle,
  Phone,
  Search,
  Send,
  Star,
  Stethoscope,
  Users,
  X,
} from 'lucide-react';
import ConsultationChatPanel from '../components/ConsultationChatPanel';
import {
  fetchDoctorById,
  fetchDoctors,
  fetchMyConsultations,
  requestConsultation,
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
    .map((part) => part[0]?.toUpperCase())
    .join('');
}

function Avatar({ name, accent = 'teal', size = 'md' }) {
  const sizeClass = size === 'lg' ? 'w-14 h-14 text-lg' : 'w-11 h-11 text-sm';
  return (
    <div
      className={`${sizeClass} rounded-2xl bg-gradient-to-br ${
        ACCENTS[accent] || ACCENTS.teal
      } text-white flex items-center justify-center font-bold shrink-0 shadow-xs`}
    >
      {initials(name)}
    </div>
  );
}

export default function DoctorsPage() {
  const [tab, setTab] = useState('directory'); // 'directory' | 'consultations'
  const [directory, setDirectory] = useState([]);
  const [specialties, setSpecialties] = useState(['All']);
  const [search, setSearch] = useState('');
  const [specialty, setSpecialty] = useState('All');
  const [isLoadingDirectory, setIsLoadingDirectory] = useState(true);

  const [consultations, setConsultations] = useState([]);
  const [isLoadingConsultations, setIsLoadingConsultations] = useState(true);
  const [selectedConsultationId, setSelectedConsultationId] = useState('');

  const [error, setError] = useState('');
  const [requestTarget, setRequestTarget] = useState(null);
  const [requestReason, setRequestReason] = useState('');
  const [isSendingRequest, setIsSendingRequest] = useState(false);

  const [reviewsDoctor, setReviewsDoctor] = useState(null);
  const [reviewsList, setReviewsList] = useState([]);
  const [isLoadingReviews, setIsLoadingReviews] = useState(false);

  const loadConsultations = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setIsLoadingConsultations(true);
    try {
      const data = await fetchMyConsultations();
      const list = data.consultations || [];
      setConsultations(list);
      setSelectedConsultationId((prev) => prev || list[0]?.id || '');
    } catch (err) {
      if (!silent) setError(err.message || 'Unable to load your consultations.');
    } finally {
      if (!silent) setIsLoadingConsultations(false);
    }
  }, []);

  useEffect(() => {
    loadConsultations();
  }, [loadConsultations]);

  useEffect(() => {
    let active = true;
    setIsLoadingDirectory(true);
    setError('');

    const timer = setTimeout(async () => {
      try {
        const data = await fetchDoctors({ search, specialty });
        if (!active) return;
        setDirectory(data.doctors || []);
        if (Array.isArray(data.specialties) && data.specialties.length) {
          setSpecialties(data.specialties);
        }
      } catch (err) {
        if (!active) return;
        setError(err.message || 'Unable to load network doctors.');
      } finally {
        if (active) setIsLoadingDirectory(false);
      }
    }, 150);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [search, specialty]);

  const activeByDoctorId = useMemo(() => {
    const map = new Map();
    for (const c of consultations) {
      if (c.status === 'pending' || c.status === 'accepted') {
        map.set(c.doctorId, c);
      }
    }
    return map;
  }, [consultations]);

  const activeChatsCount = useMemo(
    () => consultations.filter((c) => c.status === 'accepted' || c.status === 'pending').length,
    [consultations]
  );

  const handleSendRequest = async (e) => {
    e.preventDefault();
    if (!requestTarget || isSendingRequest) return;
    setIsSendingRequest(true);
    setError('');
    try {
      const data = await requestConsultation(requestTarget.id, requestReason.trim());
      setRequestTarget(null);
      setRequestReason('');
      await loadConsultations();
      if (data.consultation?.id) {
        setSelectedConsultationId(data.consultation.id);
      }
      setTab('consultations');
    } catch (err) {
      setError(err.message || 'Could not send consultation request.');
    } finally {
      setIsSendingRequest(false);
    }
  };

  const openReviews = async (doctor) => {
    setReviewsDoctor(doctor);
    setReviewsList([]);
    setIsLoadingReviews(true);
    try {
      const data = await fetchDoctorById(doctor.id);
      setReviewsList(data.feedback || []);
    } catch {
      setReviewsList([]);
    } finally {
      setIsLoadingReviews(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="heal-card p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-heal-600 to-tealcare-500 text-white flex items-center justify-center shrink-0">
              <Stethoscope className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
                Network Doctors & Consultations
              </h1>
              <p className="text-xs sm:text-sm text-slate-600">
                Browse verified doctors added by the HEALGEN administrator, request consultations,
                chat, share reports, and submit feedback.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setTab('directory')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
                tab === 'directory'
                  ? 'bg-white text-heal-700 shadow-xs'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              Find Doctors
            </button>
            <button
              type="button"
              onClick={() => setTab('consultations')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
                tab === 'consultations'
                  ? 'bg-white text-teal-700 shadow-xs'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              <MessageCircle className="w-3.5 h-3.5" />
              Chats & Requests
              {activeChatsCount > 0 && (
                <span className="ml-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-teal-600 text-white text-[10px] flex items-center justify-center">
                  {activeChatsCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {error && (
          <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
            <button
              type="button"
              onClick={() => setError('')}
              className="ml-auto text-rose-500 hover:text-rose-700"
              aria-label="Dismiss error"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {tab === 'directory' ? (
        <>
          {/* Filters */}
          <div className="heal-card p-5 space-y-3.5">
            <div className="relative max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by doctor name, specialty, clinic, or city..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/60 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-heal-500"
              />
            </div>
            <div className="flex flex-wrap gap-1.5">
              {specialties.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setSpecialty(item)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                    specialty === item
                      ? 'bg-heal-600 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-sky-50 hover:text-heal-700'
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          {isLoadingDirectory ? (
            <div className="heal-card py-14 text-center text-sm text-slate-500 flex items-center justify-center gap-2">
              <Loader2 className="w-5 h-5 animate-spin text-heal-600" />
              Loading network doctors...
            </div>
          ) : directory.length === 0 ? (
            <div className="heal-card py-14 text-center space-y-2">
              <p className="text-sm font-semibold text-slate-700">
                No doctors available in the network yet.
              </p>
              <p className="text-xs text-slate-500">
                Doctors appear here once the HEALGEN administrator adds them to the network.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {directory.map((doctor) => {
                const existing = activeByDoctorId.get(doctor.id);
                return (
                  <article
                    key={doctor.id}
                    className="heal-card-interactive p-5 flex flex-col gap-3.5"
                  >
                    <div className="flex items-start gap-3">
                      <Avatar name={doctor.name} accent={doctor.accent} />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <h3 className="text-sm font-bold text-slate-900 truncate">
                              {doctor.name}
                            </h3>
                            <p className="text-[11px] text-slate-500 truncate">
                              {doctor.qualification || 'Medical Practitioner'}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => openReviews(doctor)}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-100 shrink-0"
                            title="View patient feedback"
                          >
                            <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                            {doctor.rating > 0 ? doctor.rating : 'New'}
                            {doctor.feedbackCount > 0 && (
                              <span className="text-amber-600/80">({doctor.feedbackCount})</span>
                            )}
                          </button>
                        </div>
                        <span className="inline-flex mt-1.5 items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-tealcare-50 text-tealcare-700 border border-tealcare-100">
                          {doctor.specialty}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-1.5 text-xs text-slate-600">
                      {doctor.clinic && (
                        <div className="flex items-center gap-1.5">
                          <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span className="truncate">{doctor.clinic}</span>
                        </div>
                      )}
                      {(doctor.city || doctor.experienceYears > 0) && (
                        <div className="flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span>{doctor.city || 'Network'}</span>
                          {doctor.experienceYears > 0 && (
                            <>
                              <span className="text-slate-300">•</span>
                              <span>{doctor.experienceYears} yrs experience</span>
                            </>
                          )}
                        </div>
                      )}
                      {doctor.phone && (
                        <div className="flex items-center gap-1.5">
                          <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span>{doctor.phone}</span>
                        </div>
                      )}
                      {doctor.availability && (
                        <div className="flex items-center gap-1.5">
                          <CalendarDays className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span className="truncate">{doctor.availability}</span>
                        </div>
                      )}
                      {doctor.languages?.length > 0 && (
                        <div className="flex items-center gap-1.5">
                          <Languages className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span className="truncate">{doctor.languages.join(', ')}</span>
                        </div>
                      )}
                    </div>

                    {doctor.about && (
                      <p className="text-xs text-slate-600 leading-relaxed line-clamp-3">
                        {doctor.about}
                      </p>
                    )}

                    <div className="mt-auto pt-3 border-t border-slate-100 flex items-center justify-end gap-2">

                      {existing ? (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedConsultationId(existing.id);
                            setTab('consultations');
                          }}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                            existing.status === 'accepted'
                              ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                              : 'bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100'
                          }`}
                        >
                          {existing.status === 'accepted' ? (
                            <>
                              <MessageCircle className="w-3.5 h-3.5" />
                              Open Chat
                            </>
                          ) : (
                            <>
                              <Clock className="w-3.5 h-3.5" />
                              Pending
                            </>
                          )}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setRequestTarget(doctor);
                            setRequestReason('');
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-heal-600 hover:bg-heal-700 text-white text-xs font-semibold transition-colors"
                        >
                          <Send className="w-3.5 h-3.5" />
                          Request Consultation
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      ) : (
        <ConsultationChatPanel
          role="user"
          consultations={consultations}
          selectedId={selectedConsultationId}
          onSelectId={setSelectedConsultationId}
          onRefreshList={loadConsultations}
          isLoadingList={isLoadingConsultations}
        />
      )}

      {/* Request Consultation Modal */}
      {requestTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleSendRequest}
            className="bg-white rounded-2xl max-w-md w-full p-5 space-y-4 shadow-xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <Avatar name={requestTarget.name} accent={requestTarget.accent} />
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Request Consultation
                  </h3>
                  <p className="text-xs text-slate-500">
                    {requestTarget.name} • {requestTarget.specialty}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setRequestTarget(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Reason / Note for the Doctor (optional)
              </label>
              <textarea
                rows={3}
                value={requestReason}
                onChange={(e) => setRequestReason(e.target.value)}
                placeholder="Briefly describe what you'd like to discuss or review (e.g., recent blood test report)..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-heal-500"
              />
            </div>

            <div className="text-[11px] text-slate-500 bg-sky-50 border border-sky-100 rounded-xl p-3 flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-heal-600 shrink-0 mt-0.5" />
              <span>
                Once {requestTarget.name} accepts your request, you can chat in the WhatsApp-style
                panel, call directly, upload your reports, and download reports issued by the doctor.
              </span>
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setRequestTarget(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSendingRequest}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-heal-600 hover:bg-heal-700 text-white text-xs font-semibold disabled:opacity-60"
              >
                {isSendingRequest ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Send className="w-3.5 h-3.5" />
                )}
                Send Request
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Doctor Reviews Modal */}
      {reviewsDoctor && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 space-y-4 shadow-xl max-h-[80vh] flex flex-col">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Patient Feedback — {reviewsDoctor.name}
                </h3>
                <p className="text-xs text-slate-500">{reviewsDoctor.specialty}</p>
              </div>
              <button
                type="button"
                onClick={() => setReviewsDoctor(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-2.5">
              {isLoadingReviews ? (
                <div className="py-8 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-heal-600" />
                  Loading reviews...
                </div>
              ) : reviewsList.length === 0 ? (
                <p className="py-8 text-center text-xs text-slate-500">
                  No patient feedback submitted yet.
                </p>
              ) : (
                reviewsList.map((fb) => (
                  <div
                    key={fb.id}
                    className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-1"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-800">{fb.patientName}</span>
                      <span className="inline-flex items-center gap-1 text-amber-700 font-bold">
                        <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                        {fb.rating}/5
                      </span>
                    </div>
                    {fb.comment && <p className="text-xs text-slate-600">{fb.comment}</p>}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
