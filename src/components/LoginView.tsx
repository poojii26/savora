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
  onSignIn: (user: UserAccount) => void;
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
  onLogout: () => void;
  onNavigate: (workspace: ActiveWorkspace) => void;
}

export const LoginView: React.FC<LoginViewProps> = ({
  currentUser,
  allUsers,
  onSignIn,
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

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    const matched = allUsers.find(
      (u) => u.email.toLowerCase() === loginEmail.trim().toLowerCase()
    );
    if (!matched) {
      setLoginError(
        'No account found with that email. Use a demo role card on the left or create a new account.'
      );
      return;
    }
    if (matched.status === 'Suspended') {
      setLoginError('This account is currently suspended by an administrator.');
      return;
    }
    if (!loginPassword.trim()) {
      setLoginError('Please enter your password.');
      return;
    }
    onSignIn(matched);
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

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        {/* Left Column: Brand & Role-Based Quick Authentication */}
        <section className="lg:col-span-5 bg-[#0D241E] text-[#F9FAF7] rounded-2xl border border-emerald-950 p-8 sm:p-10 flex flex-col justify-between gap-8">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#F59E0B]">
              <ShieldCheck className="w-4 h-4" />
              <span>FR1 · Authentication & Account Portal</span>
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-white leading-tight text-balance">
              Sign in to Savora Bengaluru.
            </h1>
            <p className="text-sm text-[#C4D3CD] leading-relaxed">
              Access personalized taste recommendations, allergy guardrails, saved Bengaluru delivery addresses, or switch into Restaurant Staff and Administrator portals.
            </p>
          </div>

          {/* 1-Click Role Switcher for Demo / Assignment Walkthrough */}
          <div className="space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#F59E0B]">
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
                        ? 'bg-[#F59E0B] border-[#F59E0B] text-[#0D241E]'
                        : 'bg-white/5 border-white/15 text-white hover:bg-white/10'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-bold truncate">{acc.name}</p>
                      <p
                        className={`text-xs truncate mt-0.5 ${
                          isCurrent ? 'text-[#0D241E]/80' : 'text-[#B8C9C2]'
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
                          ? 'bg-[#0D241E] text-white'
                          : 'bg-white/10 text-[#F59E0B]'
                      }`}
                    >
                      {isCurrent ? 'Active' : 'Sign In'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-4 border-t border-white/15 text-xs text-[#B8C9C2] flex items-center justify-between gap-4">
            <span>Activity Flow: Step 01 · Authenticate User</span>
            <button
              type="button"
              onClick={() => onNavigate('storefront')}
              className="text-[#F59E0B] font-semibold hover:underline cursor-pointer"
            >
              Back to Menu →
            </button>
          </div>
        </section>

        {/* Right Column: Dedicated Sign In, Registration, or Active Session Dashboard */}
        <section className="lg:col-span-7 bg-white border border-[#DCE2DD] rounded-2xl p-6 sm:p-10 space-y-8">
          {/* Active Session Banner if signed in */}
          {currentUser && (
            <div className="p-5 rounded-xl bg-[#F6F7F4] border border-[#DCE2DD] flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-[#15803D] shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-bold text-[#0F241E]">
                    Signed in as {currentUser.name}
                  </p>
                  <p className="text-xs text-zinc-600 mt-0.5">
                    {currentUser.email} · {currentUser.phone} · Role:{' '}
                    <span className="capitalize font-semibold text-[#0F241E]">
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
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0D241E] text-white text-xs font-semibold hover:bg-[#C83E1B] transition-colors cursor-pointer"
                >
                  <span>Go to Workspace</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={onLogout}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#DCE2DD] bg-white hover:bg-zinc-100 text-xs font-semibold text-[#0F241E] cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Log Out</span>
                </button>
              </div>
            </div>
          )}

          {/* Segmented Mode Toggle: Login vs Register */}
          <div className="flex items-center gap-1 p-1 bg-[#E7ECE8] rounded-xl w-fit">
            <button
              type="button"
              onClick={() => setMode('login')}
              className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                mode === 'login'
                  ? 'bg-[#0D241E] text-white'
                  : 'text-zinc-700 hover:text-[#0F241E]'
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
                  ? 'bg-[#0D241E] text-white'
                  : 'text-zinc-700 hover:text-[#0F241E]'
              }`}
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>New User Registration</span>
            </button>
          </div>

          {/* Login Form */}
          {mode === 'login' && (
            <form onSubmit={handleLoginSubmit} className="space-y-5">
              <div>
                <h2 className="font-display text-2xl font-bold text-[#0F241E]">
                  Login with Credentials
                </h2>
                <p className="text-sm text-zinc-600 mt-1">
                  Enter your registered email and password to authenticate.
                </p>
              </div>

              {loginError && (
                <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{loginError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#0F241E] mb-1.5">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      required
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      placeholder="name@example.in"
                      className="w-full pl-9 pr-3 py-2.5 text-sm border border-[#DCE2DD] rounded-lg focus:outline-none focus:border-[#0D241E]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#0F241E] mb-1.5">
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="Enter password"
                      className="w-full pl-9 pr-10 py-2.5 text-sm border border-[#DCE2DD] rounded-lg focus:outline-none focus:border-[#0D241E]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-[#0F241E] cursor-pointer"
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
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-[#C83E1B] hover:bg-[#A63013] text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  <span>Authenticate & Sign In</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <span className="text-xs text-zinc-500">
                  Demo password: <span className="font-mono text-[#0F241E]">savora2026</span>
                </span>
              </div>
            </form>
          )}

          {/* Register Form */}
          {mode === 'register' && (
            <form onSubmit={handleRegisterSubmit} className="space-y-4">
              <div>
                <h2 className="font-display text-2xl font-bold text-[#0F241E]">
                  Create a Savora Account
                </h2>
                <p className="text-sm text-zinc-600 mt-1">
                  Register as a Bengaluru customer or partner restaurant owner.
                </p>
              </div>

              {regError && (
                <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{regError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#0F241E] mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                    placeholder="Kavya Deshpande"
                    className="w-full px-3 py-2 text-sm border border-[#DCE2DD] rounded-lg focus:outline-none focus:border-[#0D241E]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0F241E] mb-1">
                    Email Address
                  </label>
                  <input
                    type="email"
                    required
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder="kavya@example.in"
                    className="w-full px-3 py-2 text-sm border border-[#DCE2DD] rounded-lg focus:outline-none focus:border-[#0D241E]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0F241E] mb-1">
                    Create Password
                  </label>
                  <input
                    type="password"
                    required
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="w-full px-3 py-2 text-sm border border-[#DCE2DD] rounded-lg focus:outline-none focus:border-[#0D241E]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0F241E] mb-1">
                    Phone Number (+91)
                  </label>
                  <input
                    type="tel"
                    value={regPhone}
                    onChange={(e) => setRegPhone(e.target.value)}
                    placeholder="+91 98450 22190"
                    className="w-full px-3 py-2 text-sm border border-[#DCE2DD] rounded-lg focus:outline-none focus:border-[#0D241E]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0F241E] mb-1">
                    Account Role
                  </label>
                  <select
                    value={regRole}
                    onChange={(e) => setRegRole(e.target.value as UserRole)}
                    className="w-full px-3 py-2 text-sm border border-[#DCE2DD] rounded-lg bg-white focus:outline-none focus:border-[#0D241E]"
                  >
                    <option value="customer">Customer</option>
                    <option value="restaurant_owner">Restaurant Staff / Owner</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0F241E] mb-1">
                    Bengaluru Delivery Address
                  </label>
                  <input
                    type="text"
                    value={regAddress}
                    onChange={(e) => setRegAddress(e.target.value)}
                    placeholder="100 Feet Road, Indiranagar, Bengaluru 560038"
                    className="w-full px-3 py-2 text-sm border border-[#DCE2DD] rounded-lg focus:outline-none focus:border-[#0D241E]"
                  />
                </div>
              </div>

              <div className="space-y-2 pt-1">
                <p className="text-xs font-semibold text-[#0F241E]">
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
                            ? 'bg-[#0D241E] border-[#0D241E] text-white'
                            : 'bg-white border-[#DCE2DD] text-zinc-700'
                        }`}
                      >
                        {taste}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold text-[#0F241E]">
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
                            ? 'bg-red-50 border-red-300 text-red-800'
                            : 'bg-white border-[#DCE2DD] text-zinc-700'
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
                  className="px-6 py-2.5 rounded-lg bg-[#C83E1B] hover:bg-[#A63013] text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50"
                >
                  {submitting ? 'Creating Account...' : 'Register & Sign In'}
                </button>
              </div>
            </form>
          )}

          {/* Profile Preferences & Address Editor when Signed In */}
          {currentUser && mode === 'login' && (
            <div className="pt-6 border-t border-[#E6EBE7] space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-2">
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
                              ? 'bg-red-50 border-red-300 text-red-800'
                              : 'bg-white border-[#DCE2DD] text-zinc-700'
                          }`}
                        >
                          {active ? `Alert: ${allergen}` : allergen}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-2">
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
                              ? 'bg-[#0D241E] border-[#0D241E] text-white'
                              : 'bg-white border-[#DCE2DD] text-zinc-700'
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
                <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-2">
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
                            ? 'border-[#C83E1B] bg-[#C83E1B]/5 text-[#0F241E] font-semibold'
                            : 'border-[#DCE2DD] text-zinc-700 hover:border-zinc-300'
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <MapPin className="w-3.5 h-3.5 text-[#C83E1B] shrink-0" />
                          {addr}
                        </span>
                        <span className="text-[11px] text-zinc-500 shrink-0">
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
                    className="flex-1 px-3 py-2 text-xs border border-[#DCE2DD] rounded-lg focus:outline-none focus:border-[#0D241E]"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 text-xs font-semibold bg-[#0D241E] text-white rounded-lg hover:bg-[#143A2F] cursor-pointer"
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
