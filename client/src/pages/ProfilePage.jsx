import React, { useEffect, useState } from 'react';
import {
  UserRound,
  Mail,
  MapPin,
  CalendarDays,
  HeartPulse,
  Save,
  Loader2,
  CheckCircle2,
  AlertCircle,
  KeyRound,
  Stethoscope,
  MessageSquareHeart,
  FileText,
  LogOut,
  Droplets,
  Phone,
  ShieldAlert,
  Trash2,
  IdCard,
  NotebookText,
  Download,
  Lock,
  FileCheck2,
  Building2,
} from 'lucide-react';
import {
  changePassword,
  deleteAccount,
  downloadDoctorReport,
  fetchMyDoctorReports,
  updateProfile,
} from '../services/api';

const SEX_OPTIONS = ['', 'Female', 'Male', 'Other', 'Prefer not to say'];
const BLOOD_GROUPS = ['', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'Unknown'];

function initials(name = '') {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');
}

function toForm(user) {
  return {
    name: user?.name || '',
    age: user?.age ?? '',
    sex: user?.sex || '',
    bloodGroup: user?.bloodGroup || '',
    heightCm: user?.heightCm ?? '',
    weightKg: user?.weightKg ?? '',
    phone: user?.phone || '',
    city: user?.city || '',
    allergies: user?.allergies || '',
    conditions: user?.conditions || '',
    medications: user?.medications || '',
    emergencyContactName: user?.emergencyContactName || '',
    emergencyContactPhone: user?.emergencyContactPhone || '',
  };
}

export default function ProfilePage({
  user,
  onUserUpdated,
  onLogout,
  onNavigate,
  reportsThisSession = 0,
}) {
  const [form, setForm] = useState(() => toForm(user));
  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');
  const [saveError, setSaveError] = useState('');

  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [isChangingPw, setIsChangingPw] = useState(false);
  const [pwMessage, setPwMessage] = useState('');
  const [pwError, setPwError] = useState('');

  const [confirmDelete, setConfirmDelete] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const [doctorReports, setDoctorReports] = useState([]);
  const [isLoadingReports, setIsLoadingReports] = useState(false);
  const [doctorFilter, setDoctorFilter] = useState('All');
  const [downloadError, setDownloadError] = useState('');

  useEffect(() => {
    setForm(toForm(user));
  }, [user]);

  useEffect(() => {
    if (user?.role !== 'user') return undefined;
    let active = true;
    setIsLoadingReports(true);
    fetchMyDoctorReports()
      .then((data) => {
        if (active) setDoctorReports(data.reports || []);
      })
      .catch(() => {
        if (active) setDoctorReports([]);
      })
      .finally(() => {
        if (active) setIsLoadingReports(false);
      });
    return () => {
      active = false;
    };
  }, [user?.role]);

  const update = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const handleSave = async (event) => {
    event.preventDefault();
    if (isSaving) return;
    setSaveError('');
    setSaveMessage('');

    const payload = {
      name: form.name.trim(),
      age: form.age === '' ? null : Number(form.age),
      sex: form.sex,
      bloodGroup: form.bloodGroup,
      heightCm: form.heightCm === '' ? null : Number(form.heightCm),
      weightKg: form.weightKg === '' ? null : Number(form.weightKg),
      phone: form.phone.trim(),
      city: form.city.trim(),
      allergies: form.allergies.trim(),
      conditions: form.conditions.trim(),
      medications: form.medications.trim(),
      emergencyContactName: form.emergencyContactName.trim(),
      emergencyContactPhone: form.emergencyContactPhone.trim(),
    };

    if (!payload.name || payload.name.length < 2) {
      setSaveError('Please enter your name.');
      return;
    }

    setIsSaving(true);
    try {
      const data = await updateProfile(payload);
      onUserUpdated?.(data.user);
      setSaveMessage('Profile updated successfully.');
    } catch (err) {
      setSaveError(err.message || 'Could not update your profile.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleChangePassword = async (event) => {
    event.preventDefault();
    if (isChangingPw) return;
    setPwError('');
    setPwMessage('');

    if (pwForm.newPassword.length < 8) {
      setPwError('New password must be at least 8 characters.');
      return;
    }
    if (pwForm.newPassword !== pwForm.confirm) {
      setPwError('New passwords do not match.');
      return;
    }

    setIsChangingPw(true);
    try {
      await changePassword({
        currentPassword: pwForm.currentPassword,
        newPassword: pwForm.newPassword,
      });
      setPwMessage('Password changed successfully.');
      setPwForm({ currentPassword: '', newPassword: '', confirm: '' });
    } catch (err) {
      setPwError(err.message || 'Could not change your password.');
    } finally {
      setIsChangingPw(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (isDeleting) return;
    setDeleteError('');
    setIsDeleting(true);
    try {
      await deleteAccount();
      onLogout?.();
    } catch (err) {
      setDeleteError(err.message || 'Could not delete your account.');
      setIsDeleting(false);
    }
  };

  const memberSince = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : '';

  const doctorNames = ['All', ...new Set(doctorReports.map((r) => r.doctorName).filter(Boolean))];
  const filteredDoctorReports =
    doctorFilter === 'All'
      ? doctorReports
      : doctorReports.filter((r) => r.doctorName === doctorFilter);

  const handleDownloadReport = async (rep) => {
    setDownloadError('');
    try {
      await downloadDoctorReport(
        rep.id,
        rep.fileName || `${rep.title}-${rep.doctorName}.pdf`
      );
    } catch (err) {
      setDownloadError(err.message || 'Could not download report.');
    }
  };

  const stats =
    user?.role === 'user'
      ? [
          {
            label: 'Consultations',
            value: user?.stats?.consultations ?? 0,
            icon: Stethoscope,
            action: () => onNavigate?.('doctors'),
          },
          {
            label: 'Doctor reports',
            value: doctorReports.length || (user?.stats?.doctorReports ?? 0),
            icon: FileCheck2,
            action: () => {
              document.getElementById('doctor-reports-section')?.scrollIntoView({ behavior: 'smooth' });
            },
          },
          {
            label: 'Chat questions',
            value: user?.stats?.chatMessages ?? 0,
            icon: MessageSquareHeart,
            action: () => onNavigate?.('chatbot'),
          },
        ]
      : [
          {
            label: 'Chat questions',
            value: user?.stats?.chatMessages ?? 0,
            icon: MessageSquareHeart,
            action: () => onNavigate?.('chatbot'),
          },
          {
            label: 'Reports this session',
            value: reportsThisSession,
            icon: FileText,
            action: () => onNavigate?.('analyzer'),
          },
        ];

  const inputClass =
    'w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-heal-500';

  return (
    <div className="space-y-5">
      {/* Profile header */}
      <div className="heal-card overflow-hidden">
        <div className="h-24 bg-gradient-to-r from-heal-700 via-heal-600 to-tealcare-600 relative">
          <div className="absolute -right-8 -top-10 w-44 h-44 rounded-full bg-white/10 blur-2xl" />
        </div>
        <div className="px-5 sm:px-6 pb-5 -mt-9">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div className="flex items-end gap-4">
              <div className="w-20 h-20 rounded-2xl bg-white border-4 border-white shadow-md bg-gradient-to-br from-heal-600 to-tealcare-500 text-white flex items-center justify-center text-2xl font-bold shrink-0">
                {initials(user?.name)}
              </div>
              <div className="pb-1 min-w-0">
                <h1 className="text-xl sm:text-2xl font-bold text-slate-900 truncate">
                  {user?.name}
                </h1>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 mt-1">
                  <span className="inline-flex items-center gap-1">
                    <Mail className="w-3.5 h-3.5" />
                    {user?.email}
                  </span>
                  {user?.city && (
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5" />
                      {user.city}
                    </span>
                  )}
                  {memberSince && (
                    <span className="inline-flex items-center gap-1">
                      <CalendarDays className="w-3.5 h-3.5" />
                      Member since {memberSince}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 self-start sm:self-auto"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign out
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-5">
            {stats.map((stat) => {
              const Icon = stat.icon;
              return (
                <button
                  key={stat.label}
                  type="button"
                  onClick={stat.action}
                  className="rounded-2xl border border-sky-100 bg-sky-50/50 hover:bg-sky-50 p-3.5 flex items-center gap-3 text-left transition-colors"
                >
                  <div className="w-9 h-9 rounded-xl bg-white border border-sky-100 text-heal-600 flex items-center justify-center shrink-0">
                    <Icon className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-lg font-bold text-slate-900 leading-none">{stat.value}</div>
                    <div className="text-[11px] text-slate-500 mt-0.5">{stat.label}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Personal & health details */}
        <form onSubmit={handleSave} className="lg:col-span-2 heal-card p-5 sm:p-6 space-y-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <IdCard className="w-4 h-4 text-heal-600" />
                Personal & health details
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                These details stay in your profile and help you keep your own records organized.
              </p>
            </div>
          </div>

          {saveError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              {saveError}
            </div>
          )}
          {saveMessage && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-800 flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              {saveMessage}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1.5">
                Full name *
              </label>
              <input
                value={form.name}
                onChange={(e) => update('name', e.target.value)}
                className={inputClass}
                placeholder="Your name"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1.5">
                Email (sign-in)
              </label>
              <input value={user?.email || ''} disabled className={`${inputClass} opacity-70`} />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1.5">Age</label>
              <input
                type="number"
                min="0"
                max="120"
                value={form.age}
                onChange={(e) => update('age', e.target.value)}
                className={inputClass}
                placeholder="e.g., 34"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1.5">Sex</label>
              <select
                value={form.sex}
                onChange={(e) => update('sex', e.target.value)}
                className={inputClass}
              >
                {SEX_OPTIONS.map((option) => (
                  <option key={option || 'blank'} value={option}>
                    {option || 'Select'}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1.5">
                Height (cm)
              </label>
              <input
                type="number"
                min="30"
                max="260"
                value={form.heightCm}
                onChange={(e) => update('heightCm', e.target.value)}
                className={inputClass}
                placeholder="e.g., 170"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1.5">
                Weight (kg)
              </label>
              <input
                type="number"
                min="2"
                max="400"
                value={form.weightKg}
                onChange={(e) => update('weightKg', e.target.value)}
                className={inputClass}
                placeholder="e.g., 68"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1.5">
                Blood group
              </label>
              <select
                value={form.bloodGroup}
                onChange={(e) => update('bloodGroup', e.target.value)}
                className={inputClass}
              >
                {BLOOD_GROUPS.map((group) => (
                  <option key={group || 'blank'} value={group}>
                    {group || 'Select'}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1.5">City</label>
              <input
                value={form.city}
                onChange={(e) => update('city', e.target.value)}
                className={inputClass}
                placeholder="City"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1.5">Phone</label>
              <input
                value={form.phone}
                onChange={(e) => update('phone', e.target.value)}
                className={inputClass}
                placeholder="Contact number"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1.5">
                Emergency contact name
              </label>
              <input
                value={form.emergencyContactName}
                onChange={(e) => update('emergencyContactName', e.target.value)}
                className={inputClass}
                placeholder="Family member or friend"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1.5">
                Emergency contact phone
              </label>
              <input
                value={form.emergencyContactPhone}
                onChange={(e) => update('emergencyContactPhone', e.target.value)}
                className={inputClass}
                placeholder="Emergency number"
              />
            </div>
          </div>

          <div className="space-y-3.5">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1.5 flex items-center gap-1.5">
                <ShieldAlert className="w-3.5 h-3.5 text-amber-500" />
                Allergies
              </label>
              <textarea
                rows={2}
                value={form.allergies}
                onChange={(e) => update('allergies', e.target.value)}
                className={`${inputClass} resize-none`}
                placeholder="Medicine or food allergies (e.g., penicillin)"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1.5 flex items-center gap-1.5">
                <HeartPulse className="w-3.5 h-3.5 text-rose-500" />
                Ongoing conditions
              </label>
              <textarea
                rows={2}
                value={form.conditions}
                onChange={(e) => update('conditions', e.target.value)}
                className={`${inputClass} resize-none`}
                placeholder="Conditions you are monitoring (optional)"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1.5 flex items-center gap-1.5">
                <NotebookText className="w-3.5 h-3.5 text-tealcare-500" />
                Current medicines
              </label>
              <textarea
                rows={2}
                value={form.medications}
                onChange={(e) => update('medications', e.target.value)}
                className={`${inputClass} resize-none`}
                placeholder="Medicines you currently take (optional)"
              />
            </div>
          </div>

          <div className="flex items-center justify-end pt-1">
            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-heal-600 hover:bg-heal-700 disabled:opacity-60 text-white text-sm font-semibold transition-colors"
            >
              {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              Save profile
            </button>
          </div>
        </form>

        {/* Side column */}
        <div className="space-y-5">
          <form onSubmit={handleChangePassword} className="heal-card p-5 space-y-3.5">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-heal-600" />
              Change password
            </h2>

            {pwError && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
                {pwError}
              </div>
            )}
            {pwMessage && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
                {pwMessage}
              </div>
            )}

            <input
              type="password"
              autoComplete="current-password"
              value={pwForm.currentPassword}
              onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
              placeholder="Current password"
              className={inputClass}
            />
            <input
              type="password"
              autoComplete="new-password"
              value={pwForm.newPassword}
              onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
              placeholder="New password (8+ characters)"
              className={inputClass}
            />
            <input
              type="password"
              autoComplete="new-password"
              value={pwForm.confirm}
              onChange={(e) => setPwForm({ ...pwForm, confirm: e.target.value })}
              placeholder="Confirm new password"
              className={inputClass}
            />
            <button
              type="submit"
              disabled={isChangingPw}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white text-xs font-semibold"
            >
              {isChangingPw ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <KeyRound className="w-3.5 h-3.5" />
              )}
              Update password
            </button>
          </form>

          <div className="heal-card p-5 space-y-3">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Droplets className="w-4 h-4 text-rose-500" />
              Quick links
            </h2>
            <button
              type="button"
              onClick={() => onNavigate?.(user?.role === 'doctor' ? 'doctor-consultations' : 'doctors')}
              className="w-full inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700"
            >
              <Stethoscope className="w-3.5 h-3.5 text-heal-600" />
              {user?.role === 'doctor' ? 'Patient consultations' : 'Network doctors & chats'}
            </button>
            <button
              type="button"
              onClick={() => onNavigate?.('medicines')}
              className="w-full inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700"
            >
              <Phone className="w-3.5 h-3.5 text-tealcare-600" />
              Search medicines
            </button>
          </div>

          {user?.role === 'user' && (
            <div className="rounded-2xl border border-rose-200 bg-rose-50/60 p-5 space-y-2.5">
              <h2 className="text-sm font-bold text-rose-900 flex items-center gap-2">
                <Trash2 className="w-4 h-4" />
                Delete account
              </h2>
              <p className="text-[11px] text-rose-800 leading-relaxed">
                This removes your profile, consultations, and chat history from the local database.
                This cannot be undone.
              </p>
            {deleteError && (
              <div className="rounded-lg border border-rose-300 bg-white px-2.5 py-2 text-[11px] text-rose-700">
                {deleteError}
              </div>
            )}
            {!confirmDelete ? (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="w-full px-3.5 py-2 rounded-xl border border-rose-300 bg-white hover:bg-rose-50 text-xs font-semibold text-rose-700"
              >
                Delete my account
              </button>
            ) : (
              <div className="space-y-2">
                <p className="text-[11px] font-semibold text-rose-900">
                  Are you sure? This is permanent.
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={handleDeleteAccount}
                    disabled={isDeleting}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-60 text-white text-xs font-semibold"
                  >
                    {isDeleting ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Trash2 className="w-3.5 h-3.5" />
                    )}
                    Yes, delete
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
          )}
        </div>
      </div>

      {/* Doctor-Issued Reports (Read-Only, Download-Only) */}
      {user?.role === 'user' && (
        <div id="doctor-reports-section" className="heal-card p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <FileCheck2 className="w-4 h-4 text-teal-600" />
                Reports Given by Your Doctors
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-semibold">
                  <Lock className="w-2.5 h-2.5" />
                  Read-Only • Download Only
                </span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Reports issued by doctors after your consultations are saved here with the doctor’s name. Patients cannot edit or delete them.
              </p>
            </div>
            {doctorNames.length > 2 && (
              <div className="flex flex-wrap gap-1.5">
                {doctorNames.map((name) => (
                  <button
                    key={name}
                    type="button"
                    onClick={() => setDoctorFilter(name)}
                    className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors ${
                      doctorFilter === name
                        ? 'bg-teal-600 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-teal-50 hover:text-teal-700'
                    }`}
                  >
                    {name}
                  </button>
                ))}
              </div>
            )}
          </div>

          {downloadError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800">
              {downloadError}
            </div>
          )}

          {isLoadingReports ? (
            <div className="py-10 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin text-teal-600" />
              Loading doctor reports...
            </div>
          ) : filteredDoctorReports.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 p-8 text-center space-y-2">
              <p className="text-xs font-semibold text-slate-700">
                No doctor-issued reports yet.
              </p>
              <p className="text-[11px] text-slate-500">
                When a doctor issues a consultation report for you, it will appear here with the doctor’s name and a download option.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredDoctorReports.map((rep) => (
                <article
                  key={rep.id}
                  className="rounded-2xl border border-teal-200 bg-gradient-to-br from-white to-teal-50/30 p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <h3 className="text-sm font-bold text-slate-900">{rep.title}</h3>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-teal-50 text-teal-800 border border-teal-200 text-[11px] font-bold">
                          <Stethoscope className="w-3 h-3" />
                          {rep.doctorName}
                        </span>
                        {rep.doctorSpecialty && (
                          <span className="text-[11px] text-slate-500">
                            {rep.doctorSpecialty}
                          </span>
                        )}
                      </div>
                      {rep.doctorClinic && (
                        <div className="text-[11px] text-slate-500 flex items-center gap-1">
                          <Building2 className="w-3 h-3 text-slate-400" />
                          {rep.doctorClinic}
                        </div>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDownloadReport(rep)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold shrink-0"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Download
                    </button>
                  </div>

                  {rep.content && (
                    <div className="rounded-xl bg-white border border-slate-200/80 p-3 text-xs text-slate-700 whitespace-pre-wrap max-h-40 overflow-y-auto">
                      {rep.content}
                    </div>
                  )}

                  <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1 border-t border-slate-100">
                    <span>Issued {new Date(rep.createdAt).toLocaleString()}</span>
                    {rep.fileName && <span className="truncate max-w-[160px]">{rep.fileName}</span>}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
