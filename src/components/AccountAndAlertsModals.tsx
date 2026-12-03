import React, { useState } from 'react';
import {
  AlertTriangle,
  Bell,
  CheckCheck,
  Heart,
  LogOut,
  MapPin,
  Plus,
  ShoppingBag,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { ALLERGEN_OPTIONS, TASTE_OPTIONS } from '../data/seedData';
import { FoodItem, SystemNotification, UserAccount, UserRole } from '../types';
import { DishVisual } from './DishVisual';

interface AccountModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: UserAccount | null;
  allUsers: UserAccount[];
  onSelectUser: (user: UserAccount) => void | Promise<void>;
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
  onLogout: () => void | Promise<void>;
}

export const AccountModal: React.FC<AccountModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  allUsers,
  onSelectUser,
  onRegisterUser,
  onUpdateUser,
  onLogout,
}) => {
  const [tab, setTab] = useState<'profile' | 'switch' | 'register'>(
    currentUser ? 'profile' : 'switch'
  );
  const [newAddress, setNewAddress] = useState('');
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regAddress, setRegAddress] = useState('');
  const [regRole, setRegRole] = useState<UserRole>('customer');
  const [regError, setRegError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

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

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !newAddress.trim()) return;
    const trimmed = newAddress.trim();
    const updatedList = currentUser.addresses.includes(trimmed)
      ? currentUser.addresses
      : [...currentUser.addresses, trimmed];
    await onUpdateUser(currentUser.id, {
      addresses: updatedList,
      activeAddress: trimmed,
    });
    setNewAddress('');
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegError('');
    if (!regName.trim() || !regEmail.trim()) {
      setRegError('Please provide both full name and email address.');
      return;
    }
    setSubmitting(true);
    try {
      await onRegisterUser({
        name: regName.trim(),
        email: regEmail.trim(),
        phone: regPhone.trim() || '+91 98450 22190',
        address: regAddress.trim() || '100 Feet Road, Indiranagar, Bengaluru 560038',
        role: regRole,
        tastePreferences: ['Umami', 'Fresh Herbs'],
        allergies: [],
      });
      setRegName('');
      setRegEmail('');
      setRegPhone('');
      setRegAddress('');
      setTab('profile');
    } catch (err) {
      setRegError(err instanceof Error ? err.message : 'Unable to register account.');
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    'w-full px-3 py-2 text-sm bg-white dark:bg-[#11151D] border border-[#E4E7EC] dark:border-[#232B38] text-[#101828] dark:text-[#F2F4F7] placeholder:text-zinc-400 dark:placeholder:text-[#828C9E] rounded-lg focus:outline-none focus:border-[#161B26] dark:focus:border-[#FB7185]';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="account-modal-title"
    >
      <div className="bg-white dark:bg-[#151B24] border border-[#E4E7EC] dark:border-[#232B38] rounded-xl w-full max-w-2xl max-h-[88vh] overflow-hidden flex flex-col shadow-2xl">
        <div className="px-6 py-4 border-b border-[#E4E7EC] dark:border-[#232B38] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <User className="w-5 h-5 text-[#E11D48] dark:text-[#FB7185]" />
            <h2
              id="account-modal-title"
              className="font-display text-lg font-semibold text-[#101828] dark:text-[#F2F4F7]"
            >
              Account, Taste & Allergy Profile
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close account modal"
            className="p-2 rounded-lg text-zinc-500 dark:text-[#98A2B3] hover:text-[#101828] dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-[#1D2430] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-6 pt-3 border-b border-[#E4E7EC] dark:border-[#232B38] flex items-center gap-2">
          {currentUser && (
            <button
              type="button"
              onClick={() => setTab('profile')}
              className={`px-3 py-2 text-sm font-medium border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                tab === 'profile'
                  ? 'border-[#E11D48] dark:border-[#FB7185] text-[#101828] dark:text-white'
                  : 'border-transparent text-zinc-500 dark:text-[#98A2B3] hover:text-[#101828] dark:hover:text-white'
              }`}
            >
              My Profile & Preferences
            </button>
          )}
          <button
            type="button"
            onClick={() => setTab('switch')}
            className={`px-3 py-2 text-sm font-medium border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
              tab === 'switch'
                ? 'border-[#E11D48] dark:border-[#FB7185] text-[#101828] dark:text-white'
                : 'border-transparent text-zinc-500 dark:text-[#98A2B3] hover:text-[#101828] dark:hover:text-white'
            }`}
          >
            Sign In / Switch User
          </button>
          <button
            type="button"
            onClick={() => setTab('register')}
            className={`px-3 py-2 text-sm font-medium border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
              tab === 'register'
                ? 'border-[#E11D48] dark:border-[#FB7185] text-[#101828] dark:text-white'
                : 'border-transparent text-zinc-500 dark:text-[#98A2B3] hover:text-[#101828] dark:hover:text-white'
            }`}
          >
            Create Account
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-6">
          {tab === 'profile' && currentUser && (
            <>
              <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-[#E4E7EC] dark:border-[#232B38]">
                <div>
                  <p className="text-lg font-semibold text-[#101828] dark:text-[#F2F4F7]">
                    {currentUser.name}
                  </p>
                  <p className="text-sm text-zinc-600 dark:text-[#98A2B3] mt-0.5">
                    {currentUser.email} · {currentUser.phone} ·{' '}
                    <span className="capitalize font-medium text-[#101828] dark:text-[#FB7185]">
                      {currentUser.role.replace('_', ' ')}
                    </span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onLogout();
                    setTab('switch');
                  }}
                  className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-zinc-700 dark:text-[#F2F4F7] bg-zinc-100 dark:bg-[#1D2430] hover:bg-zinc-200 dark:hover:bg-[#252D3D] rounded-lg cursor-pointer transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                  Log Out
                </button>
              </div>

              <div>
                <h3 className="text-sm font-semibold text-[#101828] dark:text-[#F2F4F7] mb-1.5">
                  Allergy Guardrails
                </h3>
                <p className="text-xs text-zinc-500 dark:text-[#98A2B3] mb-3">
                  Select allergens to trigger automatic ingredient alerts across all restaurant menus.
                </p>
                <div className="flex flex-wrap gap-2">
                  {ALLERGEN_OPTIONS.map((allergen) => {
                    const active = currentUser.allergies.includes(allergen);
                    return (
                      <button
                        key={allergen}
                        type="button"
                        onClick={() => toggleAllergy(allergen)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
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
                <h3 className="text-sm font-semibold text-[#101828] dark:text-[#F2F4F7] mb-1.5">
                  Smart Taste Preferences
                </h3>
                <p className="text-xs text-zinc-500 dark:text-[#98A2B3] mb-3">
                  Used to tailor recommended dishes on the storefront.
                </p>
                <div className="flex flex-wrap gap-2">
                  {TASTE_OPTIONS.map((taste) => {
                    const active = currentUser.tastePreferences.includes(taste);
                    return (
                      <button
                        key={taste}
                        type="button"
                        onClick={() => toggleTaste(taste)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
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

              <div>
                <h3 className="text-sm font-semibold text-[#101828] dark:text-[#F2F4F7] mb-2">
                  Saved Delivery Addresses
                </h3>
                <div className="space-y-2 mb-3">
                  {currentUser.addresses.map((addr) => {
                    const selected = currentUser.activeAddress === addr;
                    return (
                      <button
                        key={addr}
                        type="button"
                        onClick={() => onUpdateUser(currentUser.id, { activeAddress: addr })}
                        className={`w-full text-left px-3.5 py-2.5 rounded-lg border text-sm flex items-center justify-between gap-3 cursor-pointer transition-colors ${
                          selected
                            ? 'border-[#E11D48] dark:border-[#FB7185] bg-[#E11D48]/5 dark:bg-[#FB7185]/10 text-[#101828] dark:text-white font-medium'
                            : 'border-[#E4E7EC] dark:border-[#232B38] text-zinc-700 dark:text-[#98A2B3]'
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <MapPin className="w-4 h-4 shrink-0 text-[#E11D48] dark:text-[#FB7185]" />
                          {addr}
                        </span>
                        <span className="text-xs text-zinc-500 dark:text-[#98A2B3] shrink-0">
                          {selected ? 'Default' : 'Set active'}
                        </span>
                      </button>
                    );
                  })}
                </div>
                <form onSubmit={handleAddAddress} className="flex gap-2">
                  <input
                    type="text"
                    value={newAddress}
                    onChange={(e) => setNewAddress(e.target.value)}
                    placeholder="Add a new street address, apt, zip..."
                    className={`${inputClass} flex-1`}
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium bg-[#161B26] dark:bg-[#FB7185] text-white dark:text-[#0C0F14] rounded-lg hover:bg-[#232B38] dark:hover:bg-[#F43F5E] cursor-pointer shrink-0"
                  >
                    <Plus className="w-4 h-4" />
                    Save
                  </button>
                </form>
              </div>
            </>
          )}

          {tab === 'switch' && (
            <div className="space-y-3">
              <p className="text-sm text-zinc-600 dark:text-[#98A2B3]">
                Choose an account to sign in and test Customer, Restaurant Staff, or Admin workflows.
              </p>
              <div className="divide-y divide-[#E4E7EC] dark:divide-[#232B38] border border-[#E4E7EC] dark:border-[#232B38] rounded-lg overflow-hidden">
                {allUsers.map((u) => {
                  const isCurrent = currentUser?.id === u.id;
                  return (
                    <div
                      key={u.id}
                      className="p-3.5 flex items-center justify-between gap-4 bg-white dark:bg-[#11151D]"
                    >
                      <div>
                        <p className="text-sm font-semibold text-[#101828] dark:text-[#F2F4F7]">
                          {u.name}
                        </p>
                        <p className="text-xs text-zinc-500 dark:text-[#98A2B3] mt-0.5">
                          {u.email} · {u.role.replace('_', ' ')} ·{' '}
                          {u.allergies.length > 0
                            ? `Allergies: ${u.allergies.join(', ')}`
                            : 'No allergies'}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={u.status === 'Suspended'}
                        onClick={() => {
                          onSelectUser(u);
                          onClose();
                        }}
                        className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                          u.status === 'Suspended'
                            ? 'bg-zinc-100 dark:bg-[#1D2430] text-zinc-400 cursor-not-allowed'
                            : isCurrent
                            ? 'bg-zinc-100 dark:bg-[#1D2430] text-[#101828] dark:text-[#F2F4F7]'
                            : 'bg-[#E11D48] hover:bg-[#BE123C] dark:bg-[#FB7185] dark:hover:bg-[#F43F5E] text-white dark:text-[#0C0F14]'
                        }`}
                      >
                        {u.status === 'Suspended'
                          ? 'Suspended'
                          : isCurrent
                          ? 'Active'
                          : 'Sign In'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'register' && (
            <form onSubmit={handleRegister} className="space-y-4">
              {regError && (
                <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{regError}</span>
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-zinc-700 dark:text-[#98A2B3] mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                    placeholder="Priya Sharma"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 dark:text-[#98A2B3] mb-1">
                    Email Address
                  </label>
                  <input
                    type="email"
                    required
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder="priya@example.com"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 dark:text-[#98A2B3] mb-1">
                    Phone Number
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
                  <label className="block text-xs font-medium text-zinc-700 dark:text-[#98A2B3] mb-1">
                    Account Type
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
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-700 dark:text-[#98A2B3] mb-1">
                  Primary Delivery Address
                </label>
                <input
                  type="text"
                  value={regAddress}
                  onChange={(e) => setRegAddress(e.target.value)}
                  placeholder="42, 12th Main Road, Indiranagar, Bengaluru 560038"
                  className={inputClass}
                />
              </div>
              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 bg-[#E11D48] hover:bg-[#BE123C] dark:bg-[#FB7185] dark:hover:bg-[#F43F5E] text-white dark:text-[#0C0F14] text-sm font-semibold rounded-lg cursor-pointer transition-colors disabled:opacity-50"
                >
                  {submitting ? 'Creating Account...' : 'Register & Sign In'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

interface NotificationsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  notifications: SystemNotification[];
  onMarkAllRead: () => void;
  onInspectOrder: (orderId: string) => void;
}

export const NotificationsDrawer: React.FC<NotificationsDrawerProps> = ({
  isOpen,
  onClose,
  notifications,
  onMarkAllRead,
  onInspectOrder,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs">
      <div className="bg-white dark:bg-[#151B24] w-full max-w-md h-full border-l border-[#E4E7EC] dark:border-[#232B38] flex flex-col">
        <div className="px-6 py-4 border-b border-[#E4E7EC] dark:border-[#232B38] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Bell className="w-4 h-4 text-[#E11D48] dark:text-[#FB7185]" />
            <h2 className="font-display text-lg font-semibold text-[#101828] dark:text-[#F2F4F7]">
              Order Notifications
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onMarkAllRead}
              className="inline-flex items-center gap-1 text-xs font-medium text-zinc-600 dark:text-[#98A2B3] hover:text-[#101828] dark:hover:text-white px-2.5 py-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-[#1D2430] cursor-pointer"
            >
              <CheckCheck className="w-3.5 h-3.5" />
              Mark read
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close notifications"
              className="p-2 rounded-lg text-zinc-500 dark:text-[#98A2B3] hover:text-[#101828] dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-[#1D2430] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-[#E4E7EC] dark:divide-[#232B38]">
          {notifications.length === 0 ? (
            <div className="p-10 text-center text-sm text-zinc-500 dark:text-[#98A2B3]">
              No notifications yet. Place an order to receive live confirmation, prep, and dispatch updates.
            </div>
          ) : (
            notifications.map((note) => (
              <div
                key={note.id}
                className={`p-4 transition-colors ${
                  note.read
                    ? 'bg-white dark:bg-[#151B24]'
                    : 'bg-[#E11D48]/[0.04] dark:bg-[#FB7185]/[0.06]'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <p className="text-sm font-semibold text-[#101828] dark:text-[#F2F4F7]">
                    {note.title}
                  </p>
                  <span className="text-xs text-zinc-400 dark:text-[#828C9E] shrink-0 tabular-nums">
                    {note.createdAt}
                  </span>
                </div>
                <p className="text-sm text-zinc-600 dark:text-[#98A2B3] mt-1 leading-relaxed">
                  {note.message}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    onInspectOrder(note.orderId);
                    onClose();
                  }}
                  className="mt-2.5 text-xs font-semibold text-[#E11D48] dark:text-[#FB7185] hover:underline cursor-pointer"
                >
                  Track {note.orderId} →
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

interface WishlistDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  items: FoodItem[];
  onRemove: (itemId: string) => void;
  onAddToCart: (item: FoodItem) => void;
}

export const WishlistDrawer: React.FC<WishlistDrawerProps> = ({
  isOpen,
  onClose,
  items,
  onRemove,
  onAddToCart,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs">
      <div className="bg-white dark:bg-[#151B24] w-full max-w-md h-full border-l border-[#E4E7EC] dark:border-[#232B38] flex flex-col">
        <div className="px-6 py-4 border-b border-[#E4E7EC] dark:border-[#232B38] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Heart className="w-4 h-4 text-[#E11D48] dark:text-[#FB7185]" />
            <h2 className="font-display text-lg font-semibold text-[#101828] dark:text-[#F2F4F7]">
              Saved Wishlist ({items.length})
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close wishlist"
            className="p-2 rounded-lg text-zinc-500 dark:text-[#98A2B3] hover:text-[#101828] dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-[#1D2430] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-[#E4E7EC] dark:divide-[#232B38]">
          {items.length === 0 ? (
            <div className="p-10 text-center text-sm text-zinc-500 dark:text-[#98A2B3]">
              Your wishlist is empty. Click the heart icon on any dish to save it for later.
            </div>
          ) : (
            items.map((item) => (
              <div key={item.id} className="p-4 flex items-center gap-4">
                <div className="w-20 h-16 rounded-lg overflow-hidden border border-[#E4E7EC] dark:border-[#232B38] shrink-0">
                  <DishVisual item={item} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-[#101828] dark:text-[#F2F4F7] truncate">
                    {item.name}
                  </p>
                  <p className="text-xs text-zinc-500 dark:text-[#98A2B3] mt-0.5 tabular-nums">
                    ₹{item.price.toFixed(2)} · {item.category}
                  </p>
                  <div className="mt-2 flex items-center gap-2">
                    <button
                      type="button"
                      disabled={!item.available}
                      onClick={() => onAddToCart(item)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold bg-[#161B26] dark:bg-[#FB7185] text-white dark:text-[#0C0F14] rounded-md hover:bg-[#232B38] dark:hover:bg-[#F43F5E] cursor-pointer disabled:opacity-40"
                    >
                      <ShoppingBag className="w-3 h-3" />
                      {item.available ? 'Add to Bag' : 'Sold Out'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemove(item.id)}
                      aria-label={`Remove ${item.name} from wishlist`}
                      className="p-1.5 text-zinc-400 hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
