import React, { useEffect, useState } from 'react';
import {
  HeartPulse,
  Mail,
  Lock,
  User,
  MapPin,
  Eye,
  EyeOff,
  Loader2,
  Stethoscope,
  BookOpenCheck,
  MessageSquareHeart,
  ArrowRight,
  Sparkles,
  AlertCircle,
  KeyRound,
  CheckCircle2,
  ArrowLeft,
} from 'lucide-react';
import {
  loginUser,
  registerUser,
  verifyRegistrationOtp,
  requestLoginOtp,
  verifyLoginOtp,
  requestPasswordReset,
  confirmPasswordReset,
} from '../services/api';

const FEATURES = [
  {
    icon: MessageSquareHeart,
    title: 'Private health chat',
    desc: 'Each profile keeps its own conversation history and context.',
  },
  {
    icon: Stethoscope,
    title: '3-Panel Care Network',
    desc: 'Patients chat with admin-verified doctors, share reports, and receive download-only doctor reports.',
  },
  {
    icon: BookOpenCheck,
    title: 'Medicine guidance',
    desc: 'Search uses, step-by-step usage, warnings, and interactions.',
  },
];

const SPECIALTIES = [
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

const emptyDoctorFields = {
  specialty: 'General Medicine',
  qualification: '',
  clinic: '',
  phone: '',
  experienceYears: '5',
  languages: 'English',
  availability: 'Mon–Fri, 9:00 AM – 5:00 PM',
  fee: '0',
  about: '',
};

const emptyResetForm = { code: '', password: '', confirmPassword: '' };

const COMMON_EMAIL_DOMAIN_TYPOS = {
  'gamil.com': 'gmail.com',
  'gmial.com': 'gmail.com',
  'gmal.com': 'gmail.com',
  'gnail.com': 'gmail.com',
  'gmaill.com': 'gmail.com',
  'gmai.com': 'gmail.com',
  'gimail.com': 'gmail.com',
  'gmail.con': 'gmail.com',
  'gmail.cm': 'gmail.com',
  'gmail.om': 'gmail.com',
  'gmail.cpm': 'gmail.com',
  'gmail.co': 'gmail.com',
  'yaho.com': 'yahoo.com',
  'yahooo.com': 'yahoo.com',
  'yhoo.com': 'yahoo.com',
  'yahoo.con': 'yahoo.com',
  'yahoo.cm': 'yahoo.com',
  'hotmal.com': 'hotmail.com',
  'hotmai.com': 'hotmail.com',
  'hotamil.com': 'hotmail.com',
  'hotmail.con': 'hotmail.com',
  'hotmail.cm': 'hotmail.com',
  'outlok.com': 'outlook.com',
  'outllok.com': 'outlook.com',
  'oulook.com': 'outlook.com',
  'outlook.con': 'outlook.com',
  'outlook.cm': 'outlook.com',
  'icloud.con': 'icloud.com',
  'icoud.com': 'icloud.com',
  'protonmail.con': 'protonmail.com',
  'proton.con': 'proton.me',
};

function getEmailTypoSuggestion(email) {
  const trimmed = String(email || '').trim();
  const atIndex = trimmed.lastIndexOf('@');
  if (atIndex <= 0) return null;
  const localPart = trimmed.slice(0, atIndex);
  const domain = trimmed.slice(atIndex + 1).toLowerCase();
  const suggestedDomain = COMMON_EMAIL_DOMAIN_TYPOS[domain];
  if (!suggestedDomain) return null;
  return {
    domain,
    suggestedDomain,
    suggestedEmail: `${localPart}@${suggestedDomain}`,
  };
}

export default function AuthPage({ onAuthenticated }) {
  const [mode, setMode] = useState('login');
  const [view, setView] = useState('auth');
  const [accountType, setAccountType] = useState('user'); // 'user' | 'doctor'
  const [loginMethod, setLoginMethod] = useState('password'); // 'password' | 'otp'
  const [loginOtpStage, setLoginOtpStage] = useState(false);
  const [loginOtpCode, setLoginOtpCode] = useState('');
  const [form, setForm] = useState({
    name: '',
    email: '',
    city: '',
    password: '',
    confirmPassword: '',
  });
  const [doctorFields, setDoctorFields] = useState(emptyDoctorFields);
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Registration OTP step
  const [otpStage, setOtpStage] = useState(false);
  const [registrationId, setRegistrationId] = useState('');
  const [otpEmail, setOtpEmail] = useState('');
  const [otpDelivery, setOtpDelivery] = useState('email');
  const [otp, setOtp] = useState('');
  const [resendIn, setResendIn] = useState(0);

  // Password reset flow
  const [resetStage, setResetStage] = useState('request');
  const [resetEmail, setResetEmail] = useState('');
  const [resetForm, setResetForm] = useState(emptyResetForm);

  useEffect(() => {
    if (resendIn <= 0) return undefined;
    const timer = setTimeout(() => setResendIn((value) => Math.max(0, value - 1)), 1000);
    return () => clearTimeout(timer);
  }, [resendIn]);

  const update = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));
  const updateReset = (key, value) => setResetForm((prev) => ({ ...prev, [key]: value }));

  const clearMessages = () => {
    setError('');
    setNotice('');
  };

  const finishAuth = (data) => {
    onAuthenticated({ token: data.token, user: data.user });
  };

  const startPasswordReset = () => {
    clearMessages();
    setLoginOtpStage(false);
    setLoginOtpCode('');
    setOtpDelivery('email');
    setResetEmail(form.email.trim());
    setResetForm(emptyResetForm);
    setResetStage('request');
    setResendIn(0);
    setView('reset');
  };

  const backToLogin = () => {
    clearMessages();
    setView('auth');
    setMode('login');
    setLoginOtpStage(false);
    setLoginOtpCode('');
    setOtpDelivery('email');
    setResetStage('request');
    setResetForm(emptyResetForm);
    setResendIn(0);
  };

  const buildRegistrationPayload = () => {
    const payload = {
      name: form.name.trim(),
      email: form.email.trim(),
      city: form.city.trim(),
      password: form.password,
      accountType,
    };
    if (accountType === 'doctor') {
      payload.doctorProfile = {
        specialty: doctorFields.specialty.trim() || 'General Medicine',
        qualification: doctorFields.qualification.trim(),
        clinic: doctorFields.clinic.trim(),
        phone: doctorFields.phone.trim(),
        experienceYears: Number(doctorFields.experienceYears) || 0,
        languages: doctorFields.languages
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        availability: doctorFields.availability.trim(),
        fee: Number(doctorFields.fee) || 0,
        about: doctorFields.about.trim(),
      };
    }
    return payload;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (isSubmitting) return;
    clearMessages();

    if (mode === 'register' || loginMethod === 'otp') {
      const typo = getEmailTypoSuggestion(form.email);
      if (typo) {
        setError(
          `It looks like there is a typo in your email domain ("@${typo.domain}"). Did you mean "${typo.suggestedEmail}"?`
        );
        return;
      }
    }

    if (mode === 'register') {
      if (form.name.trim().length < 2) {
        setError('Please enter your full name.');
        return;
      }
      if (form.password.length < 8) {
        setError('Password must be at least 8 characters.');
        return;
      }
      if (form.password !== form.confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
    }

    setIsSubmitting(true);
    try {
      if (mode === 'login') {
        if (loginMethod === 'otp') {
          const data = await requestLoginOtp({ email: form.email.trim() });
          setOtpEmail(data.email || form.email.trim());
          setOtpDelivery(data.delivery || 'email');
          setLoginOtpCode('');
          setLoginOtpStage(true);
          setResendIn(Number(data.resendAfterSeconds) || 60);
          setNotice(
            data.message || `We sent a 6-digit sign-in code to ${data.email || form.email.trim()}.`
          );
          return;
        }
        const data = await loginUser({
          email: form.email.trim(),
          password: form.password,
        });
        finishAuth(data);
        return;
      }

      const data = await registerUser(buildRegistrationPayload());

      // Fallback if email OTP is disabled server-side.
      if (data?.token) {
        finishAuth(data);
        return;
      }

      setRegistrationId(data.registrationId || '');
      setOtpEmail(data.email || form.email.trim());
      setOtpDelivery(data.delivery || 'email');
      setOtp('');
      setOtpStage(true);
      setResendIn(Number(data.resendAfterSeconds) || 60);
      setNotice(
        data.message ||
          `We sent a 6-digit verification code to ${data.email || form.email.trim()}.`
      );
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerifyLoginOtp = async (event) => {
    event.preventDefault();
    if (isSubmitting) return;
    clearMessages();

    if (!/^\d{6}$/.test(loginOtpCode.trim())) {
      setError('Enter the 6-digit sign-in code.');
      return;
    }

    setIsSubmitting(true);
    try {
      const data = await verifyLoginOtp({
        email: otpEmail || form.email.trim(),
        code: loginOtpCode.trim(),
      });
      setLoginOtpStage(false);
      setLoginOtpCode('');
      finishAuth(data);
    } catch (err) {
      setError(err.message || 'Could not verify that code. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResendLoginOtp = async () => {
    if (isSubmitting || resendIn > 0) return;
    clearMessages();
    setIsSubmitting(true);
    try {
      const data = await requestLoginOtp({ email: otpEmail || form.email.trim() });
      setOtpDelivery(data.delivery || 'email');
      setResendIn(Number(data.resendAfterSeconds) || 60);
      setNotice(data.message || 'A new sign-in code has been sent to your email.');
    } catch (err) {
      setError(err.message || 'Could not resend the sign-in code.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerifyRegistration = async (event) => {
    event.preventDefault();
    if (isSubmitting) return;
    clearMessages();

    if (!/^\d{6}$/.test(otp.trim())) {
      setError('Enter the 6-digit code from your email.');
      return;
    }
    if (!registrationId) {
      setError('Your registration session expired. Please go back and start again.');
      return;
    }

    setIsSubmitting(true);
    try {
      const data = await verifyRegistrationOtp({
        registrationId,
        code: otp.trim(),
      });
      if (data?.pendingApproval) {
        setOtpStage(false);
        setOtp('');
        setRegistrationId('');
        setMode('login');
        setNotice(
          data.message ||
            'Email verified! Your doctor registration is awaiting Administrator approval. You can sign in once approved.'
        );
        return;
      }
      finishAuth(data);
    } catch (err) {
      setError(err.message || 'Could not verify that code. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResendRegistration = async () => {
    if (isSubmitting || resendIn > 0) return;
    clearMessages();
    setIsSubmitting(true);
    try {
      const data = await registerUser(buildRegistrationPayload());

      if (data?.token) {
        finishAuth(data);
        return;
      }

      setRegistrationId(data.registrationId || registrationId);
      setOtpEmail(data.email || form.email.trim());
      setOtpDelivery(data.delivery || 'email');
      setResendIn(Number(data.resendAfterSeconds) || 60);
      setNotice(data.message || 'A new verification code is on its way.');
    } catch (err) {
      setError(err.message || 'Could not resend the code. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const backToRegistrationForm = () => {
    clearMessages();
    setOtpStage(false);
    setOtp('');
    setOtpDelivery('email');
    setRegistrationId('');
    setResendIn(0);
  };

  const handleResetRequest = async (event) => {
    if (event) event.preventDefault();
    if (isSubmitting) return;
    clearMessages();

    if (!resetEmail.trim()) {
      setError('Enter the email address for your account.');
      return;
    }

    const typo = getEmailTypoSuggestion(resetEmail);
    if (typo) {
      setError(
        `It looks like there is a typo in your email domain ("@${typo.domain}"). Did you mean "${typo.suggestedEmail}"?`
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const data = await requestPasswordReset({ email: resetEmail.trim() });
      setResetStage('verify');
      setResendIn(Number(data.resendAfterSeconds) || 60);
      setNotice(
        data.message ||
          'If an account exists for that email, a password reset code has been sent.'
      );
    } catch (err) {
      setError(err.message || 'Could not send the reset code. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetResend = async () => {
    if (isSubmitting || resendIn > 0) return;
    clearMessages();
    setIsSubmitting(true);
    try {
      const data = await requestPasswordReset({ email: resetEmail.trim() });
      setResendIn(Number(data.resendAfterSeconds) || 60);
      setNotice(data.message || 'A new password reset code is on its way.');
    } catch (err) {
      setError(err.message || 'Could not resend the code. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetConfirm = async (event) => {
    event.preventDefault();
    if (isSubmitting) return;
    clearMessages();

    if (!/^\d{6}$/.test(resetForm.code.trim())) {
      setError('Enter the 6-digit code from your email.');
      return;
    }
    if (resetForm.password.length < 8) {
      setError('New password must be at least 8 characters.');
      return;
    }
    if (resetForm.password !== resetForm.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setIsSubmitting(true);
    try {
      const data = await confirmPasswordReset({
        email: resetEmail.trim(),
        code: resetForm.code.trim(),
        newPassword: resetForm.password,
      });
      setView('auth');
      setMode('login');
      setResetStage('request');
      setResetForm(emptyResetForm);
      setResendIn(0);
      setForm((prev) => ({ ...prev, password: '', confirmPassword: '' }));
      setNotice(data.message || 'Password updated. Sign in with your new password.');
    } catch (err) {
      setError(err.message || 'Could not reset your password. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const inputClass =
    'w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-10 pr-3.5 py-2.5 text-sm text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-heal-500';

  const renderEmailTypoHint = (emailValue, onFix) => {
    const typo = getEmailTypoSuggestion(emailValue);
    if (!typo) return null;
    return (
      <div className="mt-1.5 flex items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-[11px] text-amber-800">
        <span>
          Did you mean <strong className="font-semibold">{typo.suggestedEmail}</strong>?
        </span>
        <button
          type="button"
          onClick={() => {
            onFix(typo.suggestedEmail);
            clearMessages();
          }}
          className="shrink-0 font-semibold text-amber-900 underline hover:no-underline"
        >
          Use {typo.suggestedDomain}
        </button>
      </div>
    );
  };

  const renderMessages = () => (
    <>
      {notice && (
        <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-800 flex items-start gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{notice}</span>
        </div>
      )}
      {error && (
        <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800 flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}
    </>
  );

  const passwordInput = (value, onChange, autoComplete, placeholder) => (
    <div className="relative">
      <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
      <input
        type={showPassword ? 'text' : 'password'}
        required
        autoComplete={autoComplete}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        className={`${inputClass} pr-10`}
      />
      <button
        type="button"
        onClick={() => setShowPassword((value) => !value)}
        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
        aria-label={showPassword ? 'Hide password' : 'Show password'}
      >
        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
      </button>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#f4f9fc] flex flex-col lg:flex-row">
      {/* Brand / marketing panel */}
      <div className="relative lg:w-[46%] overflow-hidden bg-gradient-to-br from-heal-700 via-heal-600 to-tealcare-600 text-white p-8 sm:p-12 flex flex-col justify-between">
        <div className="absolute -right-16 -top-16 w-72 h-72 rounded-full bg-white/10 blur-2xl" />
        <div className="absolute right-10 -bottom-24 w-72 h-72 rounded-full bg-tealcare-300/20 blur-2xl" />

        <div className="relative z-10">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center">
              <HeartPulse className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-display font-extrabold text-2xl tracking-tight">HEALGEN</span>
                <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-md bg-white/20 border border-white/25">
                  AI
                </span>
              </div>
              <p className="text-xs text-sky-100/90">Healthcare education workspace</p>
            </div>
          </div>

          <div className="mt-10 max-w-md space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 border border-white/20 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5 text-teal-200" />
              Multi-user • Private profiles
            </div>
            <h1 className="text-3xl sm:text-4xl font-display font-extrabold leading-tight">
              Your health explained clearly—and kept personal.
            </h1>
            <p className="text-sm text-sky-50/95 leading-relaxed">
              Sign in to keep your reports, saved doctors, and chatbot conversations organized
              under your own profile. Every account has separate data.
            </p>
          </div>

          <div className="mt-9 space-y-3.5 max-w-md">
            {FEATURES.map((feature) => {
              const Icon = feature.icon;
              return (
                <div key={feature.title} className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-white/15 border border-white/20 flex items-center justify-center shrink-0">
                    <Icon className="w-4.5 h-4.5" />
                  </div>
                  <div>
                    <div className="text-sm font-semibold">{feature.title}</div>
                    <div className="text-xs text-sky-100/85 leading-relaxed">{feature.desc}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

      </div>

      {/* Form panel */}
      <div className="flex-1 flex items-center justify-center p-4 sm:p-8">
        <div className="w-full max-w-md">
          <div className="lg:hidden flex items-center gap-2 mb-6 justify-center">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-heal-600 to-tealcare-500 text-white flex items-center justify-center">
              <HeartPulse className="w-5 h-5" />
            </div>
            <span className="font-display font-extrabold text-xl text-slate-900">HEALGEN</span>
          </div>

          <div className="bg-white rounded-3xl border border-sky-100 shadow-card-hover p-6 sm:p-8">
            {view === 'auth' ? (
              <>
                {!otpStage && !loginOtpStage && (
                  <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-100 mb-6">
                    {[
                      { id: 'login', label: 'Sign in' },
                      { id: 'register', label: 'Create account' },
                    ].map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => {
                          setMode(tab.id);
                          setLoginOtpStage(false);
                          clearMessages();
                        }}
                        className={`py-2 rounded-lg text-sm font-semibold transition-colors ${
                          mode === tab.id
                            ? 'bg-white text-heal-700 shadow-xs'
                            : 'text-slate-500 hover:text-slate-700'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                )}

                {loginOtpStage ? (
                  <>
                    <div className="w-12 h-12 rounded-2xl bg-teal-50 text-teal-600 flex items-center justify-center mb-4">
                      <KeyRound className="w-6 h-6" />
                    </div>
                    <h2 className="text-xl font-bold text-slate-900">Enter sign-in code</h2>
                    <p className="text-xs text-slate-500 mt-1 mb-5 leading-relaxed">
                      Enter the 6-digit code for{' '}
                      <span className="font-semibold text-slate-700">{otpEmail}</span> to sign in
                      as a Patient, Doctor, or Admin.
                    </p>

                    {renderMessages()}

                    <form onSubmit={handleVerifyLoginOtp} className="space-y-3.5">
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                          Sign-in OTP code
                        </label>
                        <div className="relative">
                          <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                          <input
                            type="text"
                            required
                            inputMode="numeric"
                            autoComplete="one-time-code"
                            maxLength={6}
                            value={loginOtpCode}
                            onChange={(event) =>
                              setLoginOtpCode(event.target.value.replace(/\D/g, '').slice(0, 6))
                            }
                            placeholder="000000"
                            className={`${inputClass} tracking-[0.45em] font-mono text-center text-base`}
                          />
                        </div>
                      </div>

                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-heal-600 hover:bg-heal-700 disabled:opacity-60 text-white font-semibold text-sm py-2.5 transition-colors"
                      >
                        {isSubmitting ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            Signing in...
                          </>
                        ) : (
                          <>
                            Verify & Sign in
                            <ArrowRight className="w-4 h-4" />
                          </>
                        )}
                      </button>
                    </form>

                    <div className="mt-4 flex items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          setLoginOtpStage(false);
                          setLoginOtpCode('');
                          clearMessages();
                        }}
                        disabled={isSubmitting}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-700 disabled:opacity-60"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" />
                        Back
                      </button>
                      <button
                        type="button"
                        onClick={handleResendLoginOtp}
                        disabled={isSubmitting || resendIn > 0}
                        className="text-xs font-semibold text-heal-700 hover:underline disabled:text-slate-400 disabled:no-underline"
                      >
                        {resendIn > 0 ? `Resend code in ${resendIn}s` : 'Resend code'}
                      </button>
                    </div>
                  </>
                ) : otpStage ? (
                  <>
                    <div className="w-12 h-12 rounded-2xl bg-heal-50 text-heal-600 flex items-center justify-center mb-4">
                      <Mail className="w-6 h-6" />
                    </div>
                    <h2 className="text-xl font-bold text-slate-900">
                      {otpDelivery === 'console' ? 'Check the server terminal' : 'Check your email'}
                    </h2>
                    <p
                      className={`text-xs text-slate-500 mt-1 ${
                        otpDelivery === 'console' ? 'mb-5' : 'mb-2'
                      } leading-relaxed`}
                    >
                      {otpDelivery === 'console' ? (
                        <>
                          SMTP email is not configured on the server, so the 6-digit code for{' '}
                          <span className="font-semibold text-slate-700">{otpEmail}</span> was
                          printed in the backend terminal.
                        </>
                      ) : (
                        <>
                          We sent a 6-digit verification code to{' '}
                          <span className="font-semibold text-slate-700">{otpEmail}</span>. The code
                          expires in 10 minutes.
                        </>
                      )}
                    </p>
                    {otpDelivery !== 'console' && (
                      <p className="text-[11px] text-slate-400 mb-5 leading-relaxed">
                        Don&apos;t see it? Check Spam, Promotions, Updates, or Trash, or search
                        Gmail for &ldquo;HEALGEN&rdquo; (or check the sender&apos;s Sent folder).
                      </p>
                    )}

                    {renderMessages()}

                    <form onSubmit={handleVerifyRegistration} className="space-y-3.5">
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                          Verification code
                        </label>
                        <div className="relative">
                          <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                          <input
                            type="text"
                            required
                            inputMode="numeric"
                            autoComplete="one-time-code"
                            maxLength={6}
                            value={otp}
                            onChange={(event) =>
                              setOtp(event.target.value.replace(/\D/g, '').slice(0, 6))
                            }
                            placeholder="000000"
                            className={`${inputClass} tracking-[0.45em] font-mono text-center text-base`}
                          />
                        </div>
                      </div>

                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="w-full mt-1 inline-flex items-center justify-center gap-2 rounded-xl bg-heal-600 hover:bg-heal-700 disabled:opacity-60 text-white font-semibold text-sm py-2.5 transition-colors"
                      >
                        {isSubmitting ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            Verifying...
                          </>
                        ) : (
                          <>
                            Verify and create account
                            <ArrowRight className="w-4 h-4" />
                          </>
                        )}
                      </button>
                    </form>

                    <div className="mt-4 flex items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={backToRegistrationForm}
                        disabled={isSubmitting}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-700 disabled:opacity-60"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" />
                        Back
                      </button>
                      <button
                        type="button"
                        onClick={handleResendRegistration}
                        disabled={isSubmitting || resendIn > 0}
                        className="text-xs font-semibold text-heal-700 hover:underline disabled:text-slate-400 disabled:no-underline"
                      >
                        {resendIn > 0 ? `Resend code in ${resendIn}s` : 'Resend code'}
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <h2 className="text-xl font-bold text-slate-900">
                      {mode === 'login' ? 'Welcome back' : 'Create your profile'}
                    </h2>
                    <p className="text-xs text-slate-500 mt-1 mb-5">
                      {mode === 'login'
                        ? 'Patients, Doctors, and Admins sign in here — your panel loads automatically.'
                        : accountType === 'doctor'
                        ? 'Apply for a Doctor account. After email verification, the Admin must approve you before sign-in.'
                        : 'One account per person. We verify your email before creating the profile.'}
                    </p>

                    {renderMessages()}

                    {mode === 'login' && (
                      <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-100 mb-4">
                        <button
                          type="button"
                          onClick={() => {
                            setLoginMethod('password');
                            clearMessages();
                          }}
                          className={`py-1.5 px-3 rounded-lg text-xs font-semibold transition-colors ${
                            loginMethod === 'password'
                              ? 'bg-white text-heal-700 shadow-xs'
                              : 'text-slate-500 hover:text-slate-700'
                          }`}
                        >
                          Password Login
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setLoginMethod('otp');
                            clearMessages();
                          }}
                          className={`py-1.5 px-3 rounded-lg text-xs font-semibold transition-colors ${
                            loginMethod === 'otp'
                              ? 'bg-white text-teal-700 shadow-xs'
                              : 'text-slate-500 hover:text-slate-700'
                          }`}
                        >
                          Email OTP Login
                        </button>
                      </div>
                    )}

                    {mode === 'register' && (
                      <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-100 mb-4">
                        <button
                          type="button"
                          onClick={() => setAccountType('user')}
                          className={`py-2 px-3 rounded-lg text-xs font-semibold transition-colors ${
                            accountType === 'user'
                              ? 'bg-white text-heal-700 shadow-xs'
                              : 'text-slate-500 hover:text-slate-700'
                          }`}
                        >
                          Patient Sign Up
                        </button>
                        <button
                          type="button"
                          onClick={() => setAccountType('doctor')}
                          className={`py-2 px-3 rounded-lg text-xs font-semibold transition-colors ${
                            accountType === 'doctor'
                              ? 'bg-white text-teal-700 shadow-xs'
                              : 'text-slate-500 hover:text-slate-700'
                          }`}
                        >
                          Doctor Sign Up
                        </button>
                      </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-3.5">
                      {mode === 'register' && (
                        <div>
                          <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                            Full name
                          </label>
                          <div className="relative">
                            <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                            <input
                              type="text"
                              required
                              autoComplete="name"
                              value={form.name}
                              onChange={(event) => update('name', event.target.value)}
                              placeholder="Jordan Rivera"
                              className={inputClass}
                            />
                          </div>
                        </div>
                      )}

                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                          Email address
                        </label>
                        <div className="relative">
                          <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                          <input
                            type="email"
                            required
                            autoComplete="email"
                            value={form.email}
                            onChange={(event) => update('email', event.target.value)}
                            placeholder="you@example.com"
                            className={inputClass}
                          />
                        </div>
                        {renderEmailTypoHint(form.email, (fixed) => update('email', fixed))}
                      </div>

                      {mode === 'register' && (
                        <div>
                          <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                            City <span className="font-normal text-slate-400">(optional)</span>
                          </label>
                          <div className="relative">
                            <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                            <input
                              type="text"
                              autoComplete="address-level2"
                              value={form.city}
                              onChange={(event) => update('city', event.target.value)}
                              placeholder="Seattle"
                              className={inputClass}
                            />
                          </div>
                        </div>
                      )}

                      {mode === 'register' && accountType === 'doctor' && (
                        <div className="rounded-xl border border-teal-200 bg-teal-50/50 p-3.5 space-y-2.5">
                          <div className="text-[11px] font-bold text-teal-800 uppercase tracking-wider">
                            Doctor Application Details (Admin Approval Required)
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            <div>
                              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                                Specialty *
                              </label>
                              <select
                                value={doctorFields.specialty}
                                onChange={(e) =>
                                  setDoctorFields((p) => ({ ...p, specialty: e.target.value }))
                                }
                                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500"
                              >
                                {SPECIALTIES.map((sp) => (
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
                                type="text"
                                value={doctorFields.qualification}
                                onChange={(e) =>
                                  setDoctorFields((p) => ({ ...p, qualification: e.target.value }))
                                }
                                placeholder="MBBS, MD"
                                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                                Clinic / Hospital
                              </label>
                              <input
                                type="text"
                                value={doctorFields.clinic}
                                onChange={(e) =>
                                  setDoctorFields((p) => ({ ...p, clinic: e.target.value }))
                                }
                                placeholder="City Care Hospital"
                                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                                Phone
                              </label>
                              <input
                                type="text"
                                value={doctorFields.phone}
                                onChange={(e) =>
                                  setDoctorFields((p) => ({ ...p, phone: e.target.value }))
                                }
                                placeholder="+91 98765 43210"
                                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500"
                              />
                            </div>
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                              About / Clinical Focus
                            </label>
                            <textarea
                              rows={2}
                              value={doctorFields.about}
                              onChange={(e) =>
                                setDoctorFields((p) => ({ ...p, about: e.target.value }))
                              }
                              placeholder="Brief summary of your practice and experience..."
                              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500"
                            />
                          </div>
                        </div>
                      )}

                      {(mode === 'register' || loginMethod === 'password') && (
                        <div>
                          <div className="flex items-center justify-between mb-1.5">
                            <label className="block text-xs font-semibold text-slate-600">
                              Password
                            </label>
                            {mode === 'login' && (
                              <button
                                type="button"
                                onClick={startPasswordReset}
                                className="text-[11px] font-semibold text-heal-700 hover:underline"
                              >
                                Forgot password?
                              </button>
                            )}
                          </div>
                          {passwordInput(
                            form.password,
                            (event) => update('password', event.target.value),
                            mode === 'login' ? 'current-password' : 'new-password',
                            mode === 'register' ? 'At least 8 characters' : 'Your password'
                          )}
                        </div>
                      )}

                      {mode === 'register' && (
                        <div>
                          <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                            Confirm password
                          </label>
                          {passwordInput(
                            form.confirmPassword,
                            (event) => update('confirmPassword', event.target.value),
                            'new-password',
                            'Repeat your password'
                          )}
                        </div>
                      )}

                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="w-full mt-1 inline-flex items-center justify-center gap-2 rounded-xl bg-heal-600 hover:bg-heal-700 disabled:opacity-60 text-white font-semibold text-sm py-2.5 transition-colors"
                      >
                        {isSubmitting ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            Please wait...
                          </>
                        ) : (
                          <>
                            {mode === 'login'
                              ? loginMethod === 'otp'
                                ? 'Send login OTP'
                                : 'Sign in'
                              : 'Send verification code'}
                            <ArrowRight className="w-4 h-4" />
                          </>
                        )}
                      </button>
                    </form>
                  </>
                )}
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={backToLogin}
                  disabled={isSubmitting}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-700 disabled:opacity-60 mb-5"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Back to sign in
                </button>

                <div className="w-12 h-12 rounded-2xl bg-heal-50 text-heal-600 flex items-center justify-center mb-4">
                  <KeyRound className="w-6 h-6" />
                </div>
                <h2 className="text-xl font-bold text-slate-900">
                  {resetStage === 'request' ? 'Reset your password' : 'Enter your reset code'}
                </h2>
                <p className="text-xs text-slate-500 mt-1 mb-5 leading-relaxed">
                  {resetStage === 'request'
                    ? 'Enter the email on your account. If it exists, we will send a 6-digit reset code.'
                    : `Enter the code sent to ${resetEmail} and choose a new password. Check Spam or Promotions if it doesn't arrive.`}
                </p>

                {renderMessages()}

                {resetStage === 'request' ? (
                  <form onSubmit={handleResetRequest} className="space-y-3.5">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                        Email address
                      </label>
                      <div className="relative">
                        <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="email"
                          required
                          autoComplete="email"
                          value={resetEmail}
                          onChange={(event) => setResetEmail(event.target.value)}
                          placeholder="you@example.com"
                          className={inputClass}
                        />
                      </div>
                      {renderEmailTypoHint(resetEmail, (fixed) => setResetEmail(fixed))}
                    </div>

                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="w-full mt-1 inline-flex items-center justify-center gap-2 rounded-xl bg-heal-600 hover:bg-heal-700 disabled:opacity-60 text-white font-semibold text-sm py-2.5 transition-colors"
                    >
                      {isSubmitting ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          Sending...
                        </>
                      ) : (
                        <>
                          Send reset code
                          <ArrowRight className="w-4 h-4" />
                        </>
                      )}
                    </button>
                  </form>
                ) : (
                  <form onSubmit={handleResetConfirm} className="space-y-3.5">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                        Reset code
                      </label>
                      <div className="relative">
                        <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          required
                          inputMode="numeric"
                          autoComplete="one-time-code"
                          maxLength={6}
                          value={resetForm.code}
                          onChange={(event) =>
                            updateReset('code', event.target.value.replace(/\D/g, '').slice(0, 6))
                          }
                          placeholder="000000"
                          className={`${inputClass} tracking-[0.45em] font-mono text-center text-base`}
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                        New password
                      </label>
                      {passwordInput(
                        resetForm.password,
                        (event) => updateReset('password', event.target.value),
                        'new-password',
                        'At least 8 characters'
                      )}
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                        Confirm new password
                      </label>
                      {passwordInput(
                        resetForm.confirmPassword,
                        (event) => updateReset('confirmPassword', event.target.value),
                        'new-password',
                        'Repeat your new password'
                      )}
                    </div>

                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="w-full mt-1 inline-flex items-center justify-center gap-2 rounded-xl bg-heal-600 hover:bg-heal-700 disabled:opacity-60 text-white font-semibold text-sm py-2.5 transition-colors"
                    >
                      {isSubmitting ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          Updating...
                        </>
                      ) : (
                        <>
                          Reset password
                          <ArrowRight className="w-4 h-4" />
                        </>
                      )}
                    </button>

                    <div className="flex items-center justify-end">
                      <button
                        type="button"
                        onClick={handleResetResend}
                        disabled={isSubmitting || resendIn > 0}
                        className="text-xs font-semibold text-heal-700 hover:underline disabled:text-slate-400 disabled:no-underline"
                      >
                        {resendIn > 0 ? `Resend code in ${resendIn}s` : 'Resend code'}
                      </button>
                    </div>
                  </form>
                )}
              </>
            )}
          </div>

          <p className="text-center text-[11px] text-slate-400 mt-5 leading-relaxed">
            By continuing you agree to use HEALGEN for education only. Reports are processed in
            memory; account details and chat history are stored locally in the app database.
          </p>
        </div>
      </div>
    </div>
  );
}
