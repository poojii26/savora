import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  LogOut,
  Mail,
  MapPin,
  ShieldCheck,
  User,
  UserPlus,
} from 'lucide-react';
import { ALLERGEN_OPTIONS, TASTE_OPTIONS } from '../data/seedData';
import { ActiveWorkspace, UserAccount, UserRole } from '../types';

interface LoginViewProps {
  currentUser: UserAccount | null;
  allUsers: UserAccount[];
  onSignIn: (user: UserAccount) => Promise<void>;
  onEmailLogin: (email: string, password: string) => Promise<void>;
  onGoogleSignIn: () => Promise<void>;
  onRegisterUser: (payload: {
    name: string;
    email: string;
    phone: string;
    address: string;
    role: UserRole;
    tastePreferences: string[];
    allergies: string[];
  }) => Promise<void>;
  onUpdateUser: (id: string, patch: Partial<UserAccount>) => Promise<void>;
  onLogout: () => Promise<void>;
  onNavigate: (workspace: ActiveWorkspace) => void;
}

export const LoginView: React.FC<LoginViewProps> = ({
  currentUser,
  allUsers,
  onSignIn,
  onEmailLogin,
  onGoogleSignIn,
  onRegisterUser,
  onUpdateUser,
  onLogout,
  onNavigate,
}) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [loginEmail, setLoginEmail] = useState('adonipoojitha@gmail.com');
  const [loginPassword, setLoginPassword] = useState('savora2026');
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [googleBusy, setGoogleBusy] = useState(false);

  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regAddress, setRegAddress] = useState('');
  const [regRole, setRegRole] = useState<UserRole>('customer');
  const [regTastes, setRegTastes] = useState<string[]>(['Spicy', 'Umami']);
  const [regAllergies, setRegAllergies] = useState<string[]>([]);
  const [regError, setRegError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [newAddress, setNewAddress] = useState('');

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    if (!loginEmail.trim() || !loginPassword.trim()) {
      setLoginError('Please enter both your email and password.');
      return;
    }
    setSubmitting(true);
    try {
      await onEmailLogin(loginEmail.trim(), loginPassword);
    } catch (err) {
      setLoginError(
        err instanceof Error
          ? err.message
          : 'No account found with that email. Use Google Sign-In, a demo card, or create a new account.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleClick = async () => {
    setLoginError('');
    setGoogleBusy(true);
    try {
      await onGoogleSignIn();
    } catch (err) {
      setLoginError(
        err instanceof Error ? err.message : 'Google Sign-In was cancelled or failed.'
      );
    } finally {
      setGoogleBusy(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegError('');
    if (!regName.trim() || !regEmail.trim() || !regPassword.trim()) {
      setRegError('Full name, email, and password are required.');
      return;
    }
    setSubmitting(true);
    try {
      await onRegisterUser({
        name: regName.trim(),
        email: regEmail.trim(),
        phone: regPhone.trim() || '+91 98450 22190',
        address:
          regAddress.trim() ||
          '42, 12th Main Road, HAL 2nd Stage, Indiranagar, Bengaluru 560038',
        role: regRole,
        tastePreferences: regTastes,
        allergies: regAllergies,
      });
      setRegName('');
      setRegEmail('');
      setRegPassword('');
      setRegPhone('');
      setRegAddress('');
      setMode('login');
    } catch (err) {
      setRegError(err instanceof Error ? err.message : 'Unable to create account.');
    } finally {
      setSubmitting(false);
    }
  };

  const toggleAllergy = async (allergen: string) => {
    if (!currentUser) return;
    const exists = currentUser.allergies.includes(allergen);
    const next = exists
      ? currentUser.allergies.filter((a) => a !== allergen)
      : [...currentUser.allergies, allergen];
    await onUpdateUser(currentUser.id, { allergies: next });
  };

  const toggleTaste = async (taste: string) => {
    if (!currentUser) return;
    const exists = currentUser.tastePreferences.includes(taste);
    const next = exists
      ? currentUser.tastePreferences.filter((t) => t !== taste)
      : [...currentUser.tastePreferences, taste];
    await onUpdateUser(currentUser.id, { tastePreferences: next });
  };

  const handleSaveAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !newAddress.trim()) return;
    const trimmed = newAddress.trim();
    const updated = currentUser.addresses.includes(trimmed)
      ? currentUser.addresses
      : [...currentUser.addresses, trimmed];
    await onUpdateUser(currentUser.id, {
      addresses: updated,
      activeAddress: trimmed,
    });
    setNewAddress('');
  };

  const demoAccounts = [
    allUsers.find((u) => u.role === 'customer'),
    allUsers.find((u) => u.role === 'restaurant_owner'),
    allUsers.find((u) => u.role === 'admin'),
  ].filter(Boolean) as UserAccount[];

  const inputClass =
    'w-full px-3 py-2 text-sm bg-white dark:bg-[#11151D] border border-[#E4E7EC] dark:border-[#232B38] text-[#101828] dark:text-[#F2F4F7] placeholder:text-zinc-400 dark:placeholder:text-[#828C9E] rounded-lg focus:outline-none focus:border-[#161B26] dark:focus:border-[#FB7185]';

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        {/* Left Column: Brand & Role-Based Quick Authentication */}
        <section className="lg:col-span-5 bg-[#161B26] dark:bg-[#12161F] text-[#FFFFFF] rounded-2xl border border-[#232B38] dark:border-[#232B38] p-8 sm:p-10 flex flex-col justify-between gap-8">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#FB7185]">
              <ShieldCheck className="w-4 h-4" />
              <span>FR1 · Authentication & Account Portal</span>
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-white leading-tight text-balance">
              Sign in to Savora Bengaluru.
            </h1>
            <p className="text-sm text-[#CBD5E1] leading-relaxed">
              Sign in with Google or access personalized taste recommendations, allergy guardrails, saved Bengaluru delivery addresses, and Restaurant or Admin consoles.
            </p>
          </div>

          {/* 1-Click Role Switcher for Demo / Assignment Walkthrough */}
          <div className="space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#FB7185]">
              Quick Role Sign-In (Demo Accounts)
            </p>
            <div className="space-y-2.5">
              {demoAccounts.map((acc) => {
                const isCurrent = currentUser?.id === acc.id;
                return (
                  <button
                    key={acc.id}
                    type="button"
                    onClick={() => {
                      setLoginEmail(acc.email);
                      onSignIn(acc);
                    }}
                    className={`w-full text-left p-3.5 rounded-xl border transition-colors cursor-pointer flex items-center justify-between gap-3 ${
                      isCurrent
                        ? 'bg-[#FB7185] border-[#FB7185] text-[#161B26]'
                        : 'bg-white/5 border-white/15 text-white hover:bg-white/10'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-bold truncate">{acc.name}</p>
                      <p
                        className={`text-xs truncate mt-0.5 ${
                          isCurrent ? 'text-[#161B26]/80' : 'text-[#CBD5E1]'
                        }`}
                      >
                        {acc.email} ·{' '}
                        <span className="capitalize">
                          {acc.role.replace('_', ' ')}
                        </span>
                      </p>
                    </div>
                    <span
                      className={`text-xs font-bold px-2.5 py-1 rounded-md shrink-0 ${
                        isCurrent
                          ? 'bg-[#161B26] text-white'
                          : 'bg-white/10 text-[#FB7185]'
                      }`}
                    >
                      {isCurrent ? 'Active' : 'Sign In'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-4 border-t border-white/15 text-xs text-[#CBD5E1] flex items-center justify-between gap-4">
            <span>Activity Flow: Step 01 · Authenticate User</span>
            <button
              type="button"
              onClick={() => onNavigate('storefront')}
              className="text-[#FB7185] font-semibold hover:underline cursor-pointer"
            >
              Back to Menu →
            </button>
          </div>
        </section>

        {/* Right Column: Dedicated Sign In, Registration, or Active Session Dashboard */}
        <section className="lg:col-span-7 bg-white dark:bg-[#151B24] border border-[#E4E7EC] dark:border-[#232B38] rounded-2xl p-6 sm:p-10 space-y-8">
          {/* Active Session Banner if signed in */}
          {currentUser && (
            <div className="p-5 rounded-xl bg-[#F7F8FA] dark:bg-[#1D2430] border border-[#E4E7EC] dark:border-[#232B38] flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-[#15803D] dark:text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-bold text-[#101828] dark:text-[#F2F4F7]">
                    Signed in as {currentUser.name}
                  </p>
                  <p className="text-xs text-zinc-600 dark:text-[#98A2B3] mt-0.5">
                    {currentUser.email} · {currentUser.phone} · Role:{' '}
                    <span className="capitalize font-semibold text-[#101828] dark:text-[#FB7185]">
                      {currentUser.role.replace('_', ' ')}
                    </span>
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    onNavigate(
                      currentUser.role === 'admin'
                        ? 'admin'
                        : currentUser.role === 'restaurant_owner'
                        ? 'kitchen'
                        : 'storefront'
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#161B26] dark:bg-[#FB7185] text-white dark:text-[#0C0F14] text-xs font-semibold hover:bg-[#E11D48] dark:hover:bg-[#F43F5E] transition-colors cursor-pointer"
                >
                  <span>Go to Workspace</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={onLogout}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#E4E7EC] dark:border-[#232B38] bg-white dark:bg-[#151B24] hover:bg-zinc-100 dark:hover:bg-[#16362C] text-xs font-semibold text-[#101828] dark:text-[#F2F4F7] cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Log Out</span>
                </button>
              </div>
            </div>
          )}

          {/* Google Sign-In Bar + Segmented Mode Toggle */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-1 p-1 bg-[#EAECF0] dark:bg-[#1D2430] rounded-xl w-fit">
              <button
                type="button"
                onClick={() => setMode('login')}
                className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  mode === 'login'
                    ? 'bg-[#161B26] dark:bg-[#FB7185] text-white dark:text-[#0C0F14]'
                    : 'text-zinc-700 dark:text-[#98A2B3] hover:text-[#101828] dark:hover:text-white'
                }`}
              >
                <User className="w-3.5 h-3.5" />
                <span>User Login</span>
              </button>
              <button
                type="button"
                onClick={() => setMode('register')}
                className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  mode === 'register'
                    ? 'bg-[#161B26] dark:bg-[#FB7185] text-white dark:text-[#0C0F14]'
                    : 'text-zinc-700 dark:text-[#98A2B3] hover:text-[#101828] dark:hover:text-white'
                }`}
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>New User Registration</span>
              </button>
            </div>

            <button
              type="button"
              disabled={googleBusy}
              onClick={handleGoogleClick}
              className="inline-flex items-center gap-2.5 px-4 py-2 rounded-xl border border-[#E4E7EC] dark:border-[#232B38] bg-white dark:bg-[#1D2430] hover:bg-[#F7F8FA] dark:hover:bg-[#252D3D] text-xs font-semibold text-[#101828] dark:text-[#F2F4F7] transition-colors cursor-pointer disabled:opacity-50"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                />
              </svg>
              <span>{googleBusy ? 'Connecting...' : 'Continue with Google'}</span>
            </button>
          </div>

          {/* Login Form */}
          {mode === 'login' && (
            <form onSubmit={handleLoginSubmit} className="space-y-5">
              <div>
                <h2 className="font-display text-2xl font-bold text-[#101828] dark:text-[#F2F4F7]">
                  Login with Credentials
                </h2>
                <p className="text-sm text-zinc-600 dark:text-[#98A2B3] mt-1">
                  Enter your registered email and password to authenticate.
                </p>
              </div>

              {loginError && (
                <div className="p-3.5 rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900/70 text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{loginError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#101828] dark:text-[#F2F4F7] mb-1.5">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-zinc-400 dark:text-[#828C9E] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      required
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      placeholder="name@example.in"
                      className={`${inputClass} pl-9 py-2.5`}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#101828] dark:text-[#F2F4F7] mb-1.5">
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-zinc-400 dark:text-[#828C9E] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="Enter password"
                      className={`${inputClass} pl-9 pr-10 py-2.5`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-[#101828] dark:hover:text-white cursor-pointer"
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4">
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-[#E11D48] hover:bg-[#BE123C] dark:bg-[#FB7185] dark:hover:bg-[#F43F5E] text-white dark:text-[#0C0F14] text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50"
                >
                  <span>{submitting ? 'Signing In...' : 'Authenticate & Sign In'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <span className="text-xs text-zinc-500 dark:text-[#98A2B3]">
                  Demo password: <span className="font-mono text-[#101828] dark:text-[#F2F4F7]">savora2026</span>
                </span>
              </div>
            </form>
          )}

          {/* Register Form */}
          {mode === 'register' && (
            <form onSubmit={handleRegisterSubmit} className="space-y-4">
              <div>
                <h2 className="font-display text-2xl font-bold text-[#101828] dark:text-[#F2F4F7]">
                  Create a Savora Account
                </h2>
                <p className="text-sm text-zinc-600 dark:text-[#98A2B3] mt-1">
                  Register as a Bengaluru customer or partner restaurant owner.
                </p>
              </div>

              {regError && (
                <div className="p-3.5 rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900/70 text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{regError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#101828] dark:text-[#F2F4F7] mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                    placeholder="Kavya Deshpande"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#101828] dark:text-[#F2F4F7] mb-1">
                    Email Address
                  </label>
                  <input
                    type="email"
                    required
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder="kavya@example.in"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#101828] dark:text-[#F2F4F7] mb-1">
                    Create Password
                  </label>
                  <input
                    type="password"
                    required
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#101828] dark:text-[#F2F4F7] mb-1">
                    Phone Number (+91)
                  </label>
                  <input
                    type="tel"
                    value={regPhone}
                    onChange={(e) => setRegPhone(e.target.value)}
                    placeholder="+91 98450 22190"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#101828] dark:text-[#F2F4F7] mb-1">
                    Account Role
                  </label>
                  <select
                    value={regRole}
                    onChange={(e) => setRegRole(e.target.value as UserRole)}
                    className={inputClass}
                  >
                    <option value="customer">Customer</option>
                    <option value="restaurant_owner">Restaurant Staff / Owner</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#101828] dark:text-[#F2F4F7] mb-1">
                    Bengaluru Delivery Address
                  </label>
                  <input
                    type="text"
                    value={regAddress}
                    onChange={(e) => setRegAddress(e.target.value)}
                    placeholder="100 Feet Road, Indiranagar, Bengaluru 560038"
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="space-y-2 pt-1">
                <p className="text-xs font-semibold text-[#101828] dark:text-[#F2F4F7]">
                  Taste Preferences
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {TASTE_OPTIONS.map((taste) => {
                    const active = regTastes.includes(taste);
                    return (
                      <button
                        key={taste}
                        type="button"
                        onClick={() =>
                          setRegTastes((prev) =>
                            prev.includes(taste)
                              ? prev.filter((t) => t !== taste)
                              : [...prev, taste]
                          )
                        }
                        className={`px-2.5 py-1 rounded-md text-xs font-medium border cursor-pointer ${
                          active
                            ? 'bg-[#161B26] dark:bg-[#FB7185] border-[#161B26] dark:border-[#FB7185] text-white dark:text-[#0C0F14]'
                            : 'bg-white dark:bg-[#11151D] border-[#E4E7EC] dark:border-[#232B38] text-zinc-700 dark:text-[#98A2B3]'
                        }`}
                      >
                        {taste}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold text-[#101828] dark:text-[#F2F4F7]">
                  Allergy Alerts (Optional)
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {ALLERGEN_OPTIONS.map((allergen) => {
                    const active = regAllergies.includes(allergen);
                    return (
                      <button
                        key={allergen}
                        type="button"
                        onClick={() =>
                          setRegAllergies((prev) =>
                            prev.includes(allergen)
                              ? prev.filter((a) => a !== allergen)
                              : [...prev, allergen]
                          )
                        }
                        className={`px-2.5 py-1 rounded-md text-xs font-medium border cursor-pointer ${
                          active
                            ? 'bg-red-50 dark:bg-red-950/60 border-red-300 dark:border-red-800 text-red-800 dark:text-red-300'
                            : 'bg-white dark:bg-[#11151D] border-[#E4E7EC] dark:border-[#232B38] text-zinc-700 dark:text-[#98A2B3]'
                        }`}
                      >
                        {allergen}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-2.5 rounded-lg bg-[#E11D48] hover:bg-[#BE123C] dark:bg-[#FB7185] dark:hover:bg-[#F43F5E] text-white dark:text-[#0C0F14] text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50"
                >
                  {submitting ? 'Creating Account...' : 'Register & Sign In'}
                </button>
              </div>
            </form>
          )}

          {/* Profile Preferences & Address Editor when Signed In */}
          {currentUser && mode === 'login' && (
            <div className="pt-6 border-t border-[#E4E7EC] dark:border-[#232B38] space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-[#98A2B3] mb-2">
                    Active Allergy Guardrails
                  </h3>
                  <div className="flex flex-wrap gap-1.5">
                    {ALLERGEN_OPTIONS.map((allergen) => {
                      const active = currentUser.allergies.includes(allergen);
                      return (
                        <button
                          key={allergen}
                          type="button"
                          onClick={() => toggleAllergy(allergen)}
                          className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors cursor-pointer ${
                            active
                              ? 'bg-red-50 dark:bg-red-950/60 border-red-300 dark:border-red-800 text-red-800 dark:text-red-300'
                              : 'bg-white dark:bg-[#11151D] border-[#E4E7EC] dark:border-[#232B38] text-zinc-700 dark:text-[#98A2B3]'
                          }`}
                        >
                          {active ? `Alert: ${allergen}` : allergen}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-[#98A2B3] mb-2">
                    Taste Profile
                  </h3>
                  <div className="flex flex-wrap gap-1.5">
                    {TASTE_OPTIONS.map((taste) => {
                      const active = currentUser.tastePreferences.includes(taste);
                      return (
                        <button
                          key={taste}
                          type="button"
                          onClick={() => toggleTaste(taste)}
                          className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#161B26] dark:bg-[#FB7185] border-[#161B26] dark:border-[#FB7185] text-white dark:text-[#0C0F14]'
                              : 'bg-white dark:bg-[#11151D] border-[#E4E7EC] dark:border-[#232B38] text-zinc-700 dark:text-[#98A2B3]'
                          }`}
                        >
                          {taste}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-[#98A2B3] mb-2">
                  Saved Bengaluru Addresses
                </h3>
                <div className="space-y-2 mb-3">
                  {currentUser.addresses.map((addr) => {
                    const selected = currentUser.activeAddress === addr;
                    return (
                      <button
                        key={addr}
                        type="button"
                        onClick={() => onUpdateUser(currentUser.id, { activeAddress: addr })}
                        className={`w-full text-left px-3.5 py-2.5 rounded-lg border text-xs flex items-center justify-between gap-3 cursor-pointer ${
                          selected
                            ? 'border-[#E11D48] dark:border-[#FB7185] bg-[#E11D48]/5 dark:bg-[#FB7185]/10 text-[#101828] dark:text-white font-semibold'
                            : 'border-[#E4E7EC] dark:border-[#232B38] text-zinc-700 dark:text-[#98A2B3] hover:border-zinc-300 dark:hover:border-[#333E50]'
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <MapPin className="w-3.5 h-3.5 text-[#E11D48] dark:text-[#FB7185] shrink-0" />
                          {addr}
                        </span>
                        <span className="text-[11px] text-zinc-500 dark:text-[#98A2B3] shrink-0">
                          {selected ? 'Default' : 'Use'}
                        </span>
                      </button>
                    );
                  })}
                </div>
                <form onSubmit={handleSaveAddress} className="flex gap-2">
                  <input
                    type="text"
                    value={newAddress}
                    onChange={(e) => setNewAddress(e.target.value)}
                    placeholder="Add Bengaluru address (e.g. 5th Block, Koramangala...)"
                    className={`${inputClass} flex-1 text-xs`}
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 text-xs font-semibold bg-[#161B26] dark:bg-[#FB7185] text-white dark:text-[#0C0F14] rounded-lg hover:bg-[#232B38] dark:hover:bg-[#F43F5E] cursor-pointer"
                  >
                    Save Address
                  </button>
                </form>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
