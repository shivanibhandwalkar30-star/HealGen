import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Building2,
  Check,
  CheckCircle2,
  Clock,
  FileCheck2,
  Loader2,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  Plus,
  Search,
  ShieldCheck,
  Star,
  Stethoscope,
  Trash2,
  UserCheck,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import {
  approveAdminDoctor,
  createAdminDoctor,
  deleteAdminDoctor,
  fetchAdminDoctors,
  fetchAdminNetworkActivity,
  fetchAdminOverview,
  rejectAdminDoctor,
  updateAdminDoctor,
} from '../services/api';

const SPECIALTY_SUGGESTIONS = [
  'General Medicine',
  'Cardiology',
  'Endocrinology',
  'Dermatology',
  'Pediatrics',
  'Orthopedics',
  'Neurology',
  'Gastroenterology',
  'Pulmonology',
  'Gynecology',
  'Psychiatry',
  'Ophthalmology',
  'ENT',
  'Nephrology',
];

const ACCENT_OPTIONS = [
  'teal',
  'emerald',
  'sky',
  'indigo',
  'rose',
  'amber',
  'violet',
  'cyan',
];

const EMPTY_DOCTOR_FORM = {
  name: '',
  email: '',
  password: '',
  specialty: 'General Medicine',
  qualification: '',
  clinic: '',
  city: '',
  phone: '',
  experienceYears: '5',
  languages: 'English',
  availability: 'Mon–Fri, 9:00 AM – 5:00 PM',
  about: '',
  accent: 'teal',
};

export default function AdminPanelPage() {
  const [tab, setTab] = useState('doctors'); // 'doctors' | 'activity'
  const [overview, setOverview] = useState(null);
  const [doctors, setDoctors] = useState([]);
  const [activity, setActivity] = useState({ users: [], feedback: [] });
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');

  const [showAddForm, setShowAddForm] = useState(false);
  const [form, setForm] = useState(EMPTY_DOCTOR_FORM);
  const [isCreating, setIsCreating] = useState(false);
  const [createdBanner, setCreatedBanner] = useState(null);

  const [busyId, setBusyId] = useState('');
  const [confirmRemove, setConfirmRemove] = useState(null);
  const [error, setError] = useState('');

  const loadAll = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const [ovRes, docRes, actRes] = await Promise.all([
        fetchAdminOverview(),
        fetchAdminDoctors(),
        fetchAdminNetworkActivity(),
      ]);
      setOverview(ovRes.overview || null);
      setDoctors(docRes.doctors || []);
      setActivity({
        users: actRes.users || [],
        feedback: actRes.feedback || [],
      });
    } catch (err) {
      setError(err.message || 'Unable to load admin network data.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const pendingDoctors = useMemo(
    () => doctors.filter((d) => d.approvalStatus === 'pending'),
    [doctors]
  );

  const filteredDoctors = useMemo(() => {
    const q = search.trim().toLowerCase();
    return doctors.filter((d) => {
      if (d.approvalStatus === 'pending') return false;
      if (!q) return true;
      return (
        d.name.toLowerCase().includes(q) ||
        (d.email || '').toLowerCase().includes(q) ||
        (d.specialty || '').toLowerCase().includes(q) ||
        (d.clinic || '').toLowerCase().includes(q) ||
        (d.city || '').toLowerCase().includes(q)
      );
    });
  }, [doctors, search]);

  const handleCreateDoctor = async (e) => {
    e.preventDefault();
    if (isCreating) return;
    setError('');
    setCreatedBanner(null);

    if (form.name.trim().length < 2) {
      setError('Please enter the doctor’s full name.');
      return;
    }
    if (!form.email.trim()) {
      setError('Please enter the doctor’s login email.');
      return;
    }
    if (form.password.length < 8) {
      setError('Doctor password must be at least 8 characters.');
      return;
    }

    setIsCreating(true);
    try {
      const payload = {
        ...form,
        name: form.name.trim(),
        email: form.email.trim(),
        specialty: form.specialty.trim() || 'General Medicine',
        qualification: form.qualification.trim(),
        clinic: form.clinic.trim(),
        city: form.city.trim(),
        phone: form.phone.trim(),
        experienceYears: Number(form.experienceYears) || 0,
        languages: form.languages
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        availability: form.availability.trim(),
        about: form.about.trim(),
      };
      const res = await createAdminDoctor(payload);
      setCreatedBanner({
        name: res.doctor.name,
        email: payload.email,
      });
      setForm(EMPTY_DOCTOR_FORM);
      setShowAddForm(false);
      await loadAll();
    } catch (err) {
      setError(err.message || 'Could not add doctor to network.');
    } finally {
      setIsCreating(false);
    }
  };

  const handleToggleActive = async (doctor) => {
    setBusyId(doctor.id);
    setError('');
    try {
      await updateAdminDoctor(doctor.id, { isActive: !doctor.isActive });
      await loadAll();
    } catch (err) {
      setError(err.message || 'Could not update doctor status.');
    } finally {
      setBusyId('');
    }
  };

  const handleDeleteDoctor = async (doctor) => {
    setBusyId(doctor.id);
    setError('');
    try {
      await deleteAdminDoctor(doctor.id);
      setConfirmRemove(null);
      await loadAll();
    } catch (err) {
      setError(err.message || 'Could not remove doctor.');
    } finally {
      setBusyId('');
    }
  };

  const handleApproveDoctor = async (doctor) => {
    setBusyId(doctor.id);
    setError('');
    try {
      await approveAdminDoctor(doctor.id);
      setCreatedBanner({
        name: doctor.name,
        email: doctor.email,
      });
      await loadAll();
    } catch (err) {
      setError(err.message || 'Could not approve doctor.');
    } finally {
      setBusyId('');
    }
  };

  const handleRejectDoctor = async (doctor) => {
    setBusyId(doctor.id);
    setError('');
    try {
      await rejectAdminDoctor(doctor.id);
      await loadAll();
    } catch (err) {
      setError(err.message || 'Could not decline doctor application.');
    } finally {
      setBusyId('');
    }
  };

  const inputClass =
    'w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-heal-500';

  return (
    <div className="space-y-5">
      {/* Header & Overview */}
      <div className="heal-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-slate-800 to-heal-700 text-white flex items-center justify-center shrink-0 shadow-sm">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
                Admin Network Panel
              </h1>
              <p className="text-xs sm:text-sm text-slate-600">
                Only the administrator can add or remove doctors in the HEALGEN network. Added doctors
                appear automatically in the User panel and can sign in to their Doctor panel.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100">
              <button
                type="button"
                onClick={() => setTab('doctors')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  tab === 'doctors'
                    ? 'bg-white text-heal-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-800'
                }`}
              >
                Doctors ({doctors.length})
              </button>
              <button
                type="button"
                onClick={() => setTab('activity')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  tab === 'activity'
                    ? 'bg-white text-heal-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-800'
                }`}
              >
                Patients & Feedback
              </button>
            </div>
          </div>
        </div>

        {overview && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            <div className="rounded-2xl border border-sky-100 bg-sky-50/50 p-3.5">
              <div className="text-[11px] font-semibold text-slate-500">Active Doctors</div>
              <div className="text-xl font-bold text-slate-900 mt-1">
                {overview.activeDoctors} / {overview.totalDoctors}
              </div>
            </div>
            <div className="rounded-2xl border border-teal-100 bg-teal-50/50 p-3.5">
              <div className="text-[11px] font-semibold text-slate-500">Registered Patients</div>
              <div className="text-xl font-bold text-slate-900 mt-1">{overview.totalUsers}</div>
            </div>
            <div className="rounded-2xl border border-indigo-100 bg-indigo-50/50 p-3.5">
              <div className="text-[11px] font-semibold text-slate-500">Consultations</div>
              <div className="text-xl font-bold text-slate-900 mt-1">
                {overview.totalConsultations}
              </div>
            </div>
            <div className="rounded-2xl border border-emerald-100 bg-emerald-50/50 p-3.5">
              <div className="text-[11px] font-semibold text-slate-500">Doctor Reports</div>
              <div className="text-xl font-bold text-slate-900 mt-1">
                {overview.totalDoctorReports}
              </div>
            </div>
            <div className="rounded-2xl border border-amber-100 bg-amber-50/50 p-3.5">
              <div className="text-[11px] font-semibold text-slate-500">Average Rating</div>
              <div className="text-xl font-bold text-slate-900 mt-1 flex items-center gap-1">
                <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                {overview.averageRating > 0 ? overview.averageRating : '—'}
              </div>
            </div>
          </div>
        )}

        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span className="flex-1">{error}</span>
            <button type="button" onClick={() => setError('')}>
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {createdBanner && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-900 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>
                <strong>{createdBanner.name}</strong> has been added to the network and is now visible
                in the User panel. Doctor login email: <strong>{createdBanner.email}</strong>
              </span>
            </div>
            <button type="button" onClick={() => setCreatedBanner(null)}>
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {tab === 'doctors' ? (
        <>
          {/* Pending Doctor Applications */}
          {pendingDoctors.length > 0 && (
            <div className="heal-card p-5 border-2 border-amber-200 bg-amber-50/40 space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold text-amber-950 flex items-center gap-2">
                    <Clock className="w-4 h-4 text-amber-600" />
                    Pending Doctor Sign-Up Requests ({pendingDoctors.length})
                  </h2>
                  <p className="text-xs text-amber-800">
                    Accept a doctor to allow them to sign in and make them visible in the User panel.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {pendingDoctors.map((doc) => (
                  <div
                    key={doc.id}
                    className="rounded-2xl border border-amber-200 bg-white p-4 space-y-2.5 shadow-2xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="text-sm font-bold text-slate-900 truncate">{doc.name}</h3>
                        <p className="text-xs font-semibold text-teal-700">
                          {doc.specialty} {doc.qualification ? `• ${doc.qualification}` : ''}
                        </p>
                      </div>
                      <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold shrink-0">
                        Pending Approval
                      </span>
                    </div>

                    <div className="text-xs text-slate-600 space-y-1">
                      <div className="flex items-center gap-1.5">
                        <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="truncate">{doc.email}</span>
                      </div>
                      {(doc.clinic || doc.city) && (
                        <div className="flex items-center gap-1.5">
                          <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span className="truncate">
                            {[doc.clinic, doc.city].filter(Boolean).join(' • ')}
                          </span>
                        </div>
                      )}
                      {doc.phone && (
                        <div className="flex items-center gap-1.5">
                          <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span>{doc.phone}</span>
                        </div>
                      )}
                    </div>

                    {doc.about && <p className="text-xs text-slate-600 line-clamp-2">{doc.about}</p>}

                    <div className="pt-2 border-t border-slate-100 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleApproveDoctor(doc)}
                        disabled={busyId === doc.id}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold disabled:opacity-60"
                      >
                        {busyId === doc.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Check className="w-3.5 h-3.5" />
                        )}
                        Accept Doctor
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRejectDoctor(doc)}
                        disabled={busyId === doc.id}
                        className="inline-flex items-center justify-center gap-1 py-2 px-3 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold disabled:opacity-60"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        Decline
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Search + Add Doctor Button */}
          <div className="heal-card p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search network doctors by name, email, specialty, clinic..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-heal-500"
                />
              </div>

              <button
                type="button"
                onClick={() => setShowAddForm((v) => !v)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-heal-600 hover:bg-heal-700 text-white text-xs font-semibold shrink-0"
              >
                {showAddForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                {showAddForm ? 'Close Form' : 'Add Doctor to Network'}
              </button>
            </div>

            {showAddForm && (
              <form
                onSubmit={handleCreateDoctor}
                className="rounded-2xl border border-sky-200 bg-sky-50/40 p-5 space-y-4"
              >
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <Stethoscope className="w-4 h-4 text-heal-600" />
                    Register New Network Doctor
                  </h2>
                  <span className="text-[11px] text-slate-500">
                    Creates both Doctor Portal credentials & public directory profile
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Doctor Name *
                    </label>
                    <input
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      placeholder="Dr. Ananya Rao"
                      className={inputClass}
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Login Email *
                    </label>
                    <input
                      type="email"
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      placeholder="doctor@healgen.org"
                      className={inputClass}
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Login Password (8+ chars) *
                    </label>
                    <input
                      type="password"
                      value={form.password}
                      onChange={(e) => setForm({ ...form, password: e.target.value })}
                      placeholder="Minimum 8 characters"
                      className={inputClass}
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Specialty *
                    </label>
                    <select
                      value={form.specialty}
                      onChange={(e) => setForm({ ...form, specialty: e.target.value })}
                      className={inputClass}
                    >
                      {SPECIALTY_SUGGESTIONS.map((sp) => (
                        <option key={sp} value={sp}>
                          {sp}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Qualification
                    </label>
                    <input
                      value={form.qualification}
                      onChange={(e) => setForm({ ...form, qualification: e.target.value })}
                      placeholder="MBBS, MD (Internal Medicine)"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Clinic / Hospital
                    </label>
                    <input
                      value={form.clinic}
                      onChange={(e) => setForm({ ...form, clinic: e.target.value })}
                      placeholder="City Care Medical Center"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      City
                    </label>
                    <input
                      value={form.city}
                      onChange={(e) => setForm({ ...form, city: e.target.value })}
                      placeholder="Mumbai"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Phone
                    </label>
                    <input
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      placeholder="+91 98765 43210"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Experience (Years)
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="80"
                      value={form.experienceYears}
                      onChange={(e) => setForm({ ...form, experienceYears: e.target.value })}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Languages (comma-separated)
                    </label>
                    <input
                      value={form.languages}
                      onChange={(e) => setForm({ ...form, languages: e.target.value })}
                      placeholder="English, Hindi"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Availability
                    </label>
                    <input
                      value={form.availability}
                      onChange={(e) => setForm({ ...form, availability: e.target.value })}
                      placeholder="Mon–Fri, 9:00 AM – 5:00 PM"
                      className={inputClass}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3.5">
                  <div className="sm:col-span-3">
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      About Doctor
                    </label>
                    <textarea
                      rows={2}
                      value={form.about}
                      onChange={(e) => setForm({ ...form, about: e.target.value })}
                      placeholder="Clinical focus and patient care approach..."
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Badge Color
                    </label>
                    <select
                      value={form.accent}
                      onChange={(e) => setForm({ ...form, accent: e.target.value })}
                      className={inputClass}
                    >
                      {ACCENT_OPTIONS.map((color) => (
                        <option key={color} value={color}>
                          {color}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={isCreating}
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-heal-600 hover:bg-heal-700 text-white text-xs font-semibold disabled:opacity-60"
                  >
                    {isCreating ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Plus className="w-4 h-4" />
                    )}
                    Add Doctor to Network
                  </button>
                </div>
              </form>
            )}
          </div>

          {isLoading ? (
            <div className="heal-card py-14 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
              <Loader2 className="w-5 h-5 animate-spin text-heal-600" />
              Loading doctors...
            </div>
          ) : filteredDoctors.length === 0 ? (
            <div className="heal-card py-14 text-center space-y-2">
              <p className="text-sm font-semibold text-slate-700">No network doctors yet.</p>
              <p className="text-xs text-slate-500">
                Click “Add Doctor to Network” above to onboard a doctor.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredDoctors.map((doc) => (
                <article
                  key={doc.id}
                  className={`heal-card p-5 space-y-3 ${
                    !doc.isActive ? 'opacity-70 border-slate-300' : ''
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-sm font-bold text-slate-900">{doc.name}</h3>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                            doc.isActive
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-slate-100 text-slate-600 border-slate-200'
                          }`}
                        >
                          {doc.isActive ? 'Active' : 'Disabled'}
                        </span>
                      </div>
                      <p className="text-xs text-teal-700 font-semibold mt-0.5">
                        {doc.specialty} {doc.qualification ? `• ${doc.qualification}` : ''}
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-xs font-bold text-amber-700 shrink-0">
                      <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                      {doc.rating > 0 ? doc.rating : 'New'} ({doc.feedbackCount})
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs text-slate-600">
                    <div className="flex items-center gap-1.5 truncate">
                      <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">{doc.email}</span>
                    </div>
                    {doc.phone && (
                      <div className="flex items-center gap-1.5">
                        <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>{doc.phone}</span>
                      </div>
                    )}
                    {doc.clinic && (
                      <div className="flex items-center gap-1.5 truncate">
                        <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="truncate">{doc.clinic}</span>
                      </div>
                    )}
                    {doc.city && (
                      <div className="flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>{doc.city}</span>
                      </div>
                    )}
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="text-slate-500">
                      {doc.consultationCount} consultations • {doc.activePatientCount} active
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleToggleActive(doc)}
                        disabled={busyId === doc.id}
                        className="px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 disabled:opacity-60"
                      >
                        {doc.isActive ? 'Disable' : 'Enable'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmRemove(doc)}
                        disabled={busyId === doc.id}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold disabled:opacity-60"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Remove
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Patients */}
          <div className="heal-card p-5 space-y-3">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Users className="w-4 h-4 text-heal-600" />
              Registered Patients ({activity.users.length})
            </h2>
            {activity.users.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">No patients registered yet.</p>
            ) : (
              <div className="divide-y divide-slate-100 max-h-[420px] overflow-y-auto">
                {activity.users.map((u) => (
                  <div key={u.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-900 truncate">{u.name}</div>
                      <div className="text-[11px] text-slate-500 truncate">{u.email}</div>
                    </div>
                    <div className="text-right text-[11px] text-slate-600 shrink-0">
                      <div>{u.consultationCount} consultations</div>
                      <div>{u.doctorReportsCount} doctor reports</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Feedback */}
          <div className="heal-card p-5 space-y-3">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-amber-500" />
              Recent Patient Feedback ({activity.feedback.length})
            </h2>
            {activity.feedback.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">
                No consultation feedback submitted yet.
              </p>
            ) : (
              <div className="space-y-2.5 max-h-[420px] overflow-y-auto">
                {activity.feedback.map((fb) => (
                  <div
                    key={fb.id}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-1"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-900">
                        {fb.patientName} → {fb.doctorName}
                      </span>
                      <span className="inline-flex items-center gap-1 font-bold text-amber-700">
                        <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                        {fb.rating}/5
                      </span>
                    </div>
                    {fb.comment && <p className="text-xs text-slate-600">{fb.comment}</p>}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Remove Doctor Confirmation Modal */}
      {confirmRemove && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-5 space-y-4 shadow-xl">
            <h3 className="text-base font-bold text-slate-900">
              Remove {confirmRemove.name}?
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              This will permanently remove <strong>{confirmRemove.name}</strong> from the network
              directory, delete their Doctor Portal login, and remove their consultations.
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleDeleteDoctor(confirmRemove)}
                disabled={busyId === confirmRemove.id}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold disabled:opacity-60"
              >
                {busyId === confirmRemove.id ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Trash2 className="w-3.5 h-3.5" />
                )}
                Remove Doctor
              </button>
              <button
                type="button"
                onClick={() => setConfirmRemove(null)}
                className="flex-1 px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
