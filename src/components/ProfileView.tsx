import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Leaf,
  LogOut,
  Mail,
  MapPin,
  Package,
  Phone,
  RotateCcw,
  ShieldCheck,
  User,
} from 'lucide-react';
import { ALLERGEN_OPTIONS, TASTE_OPTIONS } from '../data/seedData';
import { ActiveWorkspace, Order, OrderStatus, UserAccount } from '../types';

interface ProfileViewProps {
  currentUser: UserAccount | null;
  orders: Order[];
  onUpdateUser: (id: string, patch: Partial<UserAccount>) => Promise<void>;
  onLogout: () => Promise<void>;
  onNavigate: (workspace: ActiveWorkspace) => void;
  onTrackOrder: (orderId: string) => void;
  onReorder: (order: Order) => void;
}

function getInitials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();
}

function formatOrderDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso.slice(0, 10);
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function statusClass(status: OrderStatus): string {
  switch (status) {
    case 'Delivered':
      return 'text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800';
    case 'Cancelled':
    case 'Rejected':
      return 'text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/60 border-red-200 dark:border-red-800';
    case 'Out for Delivery':
    case 'Dispatched':
      return 'text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/60 border-amber-200 dark:border-amber-800';
    default:
      return 'text-[#101828] dark:text-[#F2F4F7] bg-zinc-100 dark:bg-[#1D2430] border-zinc-200 dark:border-[#232B38]';
  }
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  currentUser,
  orders,
  onUpdateUser,
  onLogout,
  onNavigate,
  onTrackOrder,
  onReorder,
}) => {
  const [nameInput, setNameInput] = useState(currentUser?.name || '');
  const [phoneInput, setPhoneInput] = useState(currentUser?.phone || '');
  const [newAddress, setNewAddress] = useState('');
  const [savingDetails, setSavingDetails] = useState(false);
  const [detailsSaved, setDetailsSaved] = useState(false);
  const [historyFilter, setHistoryFilter] = useState<'all' | 'active' | 'delivered'>('all');

  useEffect(() => {
    setNameInput(currentUser?.name || '');
    setPhoneInput(currentUser?.phone || '');
    setDetailsSaved(false);
  }, [currentUser?.id, currentUser?.name, currentUser?.phone]);

  const myOrders = useMemo(() => {
    if (!currentUser) return [];
    return orders.filter((o) => o.customerId === currentUser.id);
  }, [orders, currentUser]);

  const filteredOrders = useMemo(() => {
    if (historyFilter === 'all') return myOrders;
    if (historyFilter === 'delivered') {
      return myOrders.filter((o) => o.status === 'Delivered');
    }
    return myOrders.filter((o) =>
      ['Pending', 'Confirmed', 'Preparing', 'Dispatched', 'Out for Delivery'].includes(o.status)
    );
  }, [myOrders, historyFilter]);

  const stats = useMemo(() => {
    const validOrders = myOrders.filter(
      (o) => o.status !== 'Cancelled' && o.status !== 'Rejected'
    );
    const totalSpent = validOrders.reduce((sum, o) => sum + o.totalAmount, 0);
    const ecoCount = myOrders.filter((o) => o.ecoDelivery).length;
    return {
      totalOrders: myOrders.length,
      totalSpent,
      ecoCount,
    };
  }, [myOrders]);

  const handleSaveDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !nameInput.trim()) return;
    setSavingDetails(true);
    setDetailsSaved(false);
    try {
      await onUpdateUser(currentUser.id, {
        name: nameInput.trim(),
        phone: phoneInput.trim() || currentUser.phone,
      });
      setDetailsSaved(true);
    } finally {
      setSavingDetails(false);
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !newAddress.trim()) return;
    const trimmed = newAddress.trim();
    const updatedAddresses = currentUser.addresses.includes(trimmed)
      ? currentUser.addresses
      : [trimmed, ...currentUser.addresses];
    await onUpdateUser(currentUser.id, {
      addresses: updatedAddresses,
      activeAddress: trimmed,
    });
    setNewAddress('');
  };

  const toggleAllergy = async (allergen: string) => {
    if (!currentUser) return;
    const next = currentUser.allergies.includes(allergen)
      ? currentUser.allergies.filter((a) => a !== allergen)
      : [...currentUser.allergies, allergen];
    await onUpdateUser(currentUser.id, { allergies: next });
  };

  const toggleTaste = async (taste: string) => {
    if (!currentUser) return;
    const next = currentUser.tastePreferences.includes(taste)
      ? currentUser.tastePreferences.filter((t) => t !== taste)
      : [...currentUser.tastePreferences, taste];
    await onUpdateUser(currentUser.id, { tastePreferences: next });
  };

  const inputClass =
    'w-full px-3 py-2 text-sm bg-white dark:bg-[#11151D] border border-[#E4E7EC] dark:border-[#232B38] text-[#101828] dark:text-[#F2F4F7] placeholder:text-zinc-400 dark:placeholder:text-[#828C9E] rounded-lg focus:outline-none focus:border-[#161B26] dark:focus:border-[#FB7185]';

  if (!currentUser) {
    return (
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-12">
        <div className="max-w-xl mx-auto bg-white dark:bg-[#151B24] border border-[#E4E7EC] dark:border-[#232B38] rounded-2xl p-8 sm:p-10 text-center space-y-4">
          <div className="w-12 h-12 rounded-xl bg-[#F1F3F6] dark:bg-[#1D2430] border border-[#E4E7EC] dark:border-[#232B38] flex items-center justify-center mx-auto">
            <User className="w-6 h-6 text-[#101828] dark:text-[#FB7185]" />
          </div>
          <h1 className="font-display text-2xl font-bold text-[#101828] dark:text-[#F2F4F7]">
            Sign in to view your Profile
          </h1>
          <p className="text-sm text-zinc-600 dark:text-[#98A2B3]">
            Access your personal details, saved Bengaluru delivery addresses, taste and allergy preferences, and complete order history.
          </p>
          <div className="pt-2 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('login')}
              className="px-5 py-2.5 rounded-lg bg-[#161B26] hover:bg-[#E11D48] dark:bg-[#FB7185] dark:hover:bg-[#F43F5E] text-white dark:text-[#0C0F14] text-sm font-semibold transition-colors cursor-pointer"
            >
              Go to Login
            </button>
            <button
              type="button"
              onClick={() => onNavigate('storefront')}
              className="px-5 py-2.5 rounded-lg border border-[#E4E7EC] dark:border-[#232B38] text-sm font-semibold text-[#101828] dark:text-[#F2F4F7] hover:bg-[#F1F3F6] dark:hover:bg-[#1D2430] transition-colors cursor-pointer"
            >
              Browse Menu
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-8 space-y-6">
      {/* Profile Identity Header */}
      <section className="bg-[#161B26] dark:bg-[#12161F] text-[#FFFFFF] rounded-2xl border border-[#232B38] dark:border-[#232B38] p-6 sm:p-8 flex flex-wrap items-center justify-between gap-6">
        <div className="flex items-center gap-4 sm:gap-5">
          <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-[#FB7185] text-[#161B26] font-display text-xl sm:text-2xl font-bold flex items-center justify-center shrink-0">
            {getInitials(currentUser.name)}
          </div>
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#CBD5E1]">
              <span className="inline-flex items-center gap-1 text-[#FB7185] font-semibold">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span className="capitalize">{currentUser.role.replace('_', ' ')}</span>
              </span>
              <span aria-hidden="true">·</span>
              <span>Member since {currentUser.joinedDate}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono">{currentUser.id}</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
              {currentUser.name}
            </h1>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#CBD5E1]">
              <span className="inline-flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-[#FB7185]" />
                {currentUser.email}
              </span>
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <Phone className="w-3.5 h-3.5 text-[#FB7185]" />
                {currentUser.phone}
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate('storefront')}
            className="px-4 py-2 rounded-lg bg-[#FB7185] hover:bg-[#F43F5E] text-[#161B26] text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
          >
            Browse Menu
          </button>
          <button
            type="button"
            onClick={() => onNavigate('login')}
            className="px-4 py-2 rounded-lg border border-white/20 bg-white/10 hover:bg-white/20 text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
          >
            Switch Account
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-white/20 hover:bg-white/10 text-xs font-semibold text-[#CBD5E1] hover:text-white transition-colors cursor-pointer whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </section>

      {/* Summary Metrics Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-3 border border-[#E4E7EC] dark:border-[#232B38] rounded-2xl bg-white dark:bg-[#151B24] divide-y sm:divide-y-0 sm:divide-x divide-[#E4E7EC] dark:divide-[#232B38] overflow-hidden">
        <div className="p-5">
          <p className="text-xs font-medium text-zinc-500 dark:text-[#98A2B3]">Orders Placed</p>
          <p className="font-display text-2xl font-bold text-[#101828] dark:text-[#F2F4F7] mt-1 tabular-nums">
            {stats.totalOrders}
          </p>
          <p className="text-xs text-zinc-500 dark:text-[#98A2B3] mt-0.5">
            Personal order history
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs font-medium text-zinc-500 dark:text-[#98A2B3]">Total Spent</p>
          <p className="font-display text-2xl font-bold text-[#E11D48] dark:text-[#FB7185] mt-1 tabular-nums">
            ₹{stats.totalSpent.toFixed(2)}
          </p>
          <p className="text-xs text-zinc-500 dark:text-[#98A2B3] mt-0.5">
            Across completed & active orders
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs font-medium text-zinc-500 dark:text-[#98A2B3]">
            Zero-Plastic Eco Deliveries
          </p>
          <p className="font-display text-2xl font-bold text-emerald-700 dark:text-emerald-400 mt-1 tabular-nums">
            {stats.ecoCount}
          </p>
          <p className="text-xs text-zinc-500 dark:text-[#98A2B3] mt-0.5">
            Bagasse & EV courier orders
          </p>
        </div>
      </section>

      {/* Main 2-Column Workspace: Customer Details + Order History */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Personal Details, Saved Addresses & Preferences */}
        <section className="lg:col-span-5 bg-white dark:bg-[#151B24] border border-[#E4E7EC] dark:border-[#232B38] rounded-2xl p-6 space-y-6">
          <div>
            <h2 className="font-display text-xl font-bold text-[#101828] dark:text-[#F2F4F7]">
              Customer Details
            </h2>
            <p className="text-xs text-zinc-500 dark:text-[#98A2B3] mt-0.5">
              Update your contact info, delivery addresses, and dietary guardrails.
            </p>
          </div>

          <form onSubmit={handleSaveDetails} className="space-y-3.5">
            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-[#98A2B3] mb-1">
                Full Name
              </label>
              <input
                type="text"
                required
                value={nameInput}
                onChange={(e) => {
                  setNameInput(e.target.value);
                  setDetailsSaved(false);
                }}
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-[#98A2B3] mb-1">
                Email Address
              </label>
              <input
                type="email"
                readOnly
                value={currentUser.email}
                className={`${inputClass} opacity-75 cursor-not-allowed`}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-[#98A2B3] mb-1">
                Phone Number
              </label>
              <input
                type="text"
                value={phoneInput}
                onChange={(e) => {
                  setPhoneInput(e.target.value);
                  setDetailsSaved(false);
                }}
                placeholder="+91 98450 44120"
                className={`${inputClass} tabular-nums`}
              />
            </div>

            <div className="flex items-center justify-between gap-3 pt-1">
              <button
                type="submit"
                disabled={savingDetails}
                className="px-4 py-2 rounded-lg bg-[#161B26] hover:bg-[#E11D48] dark:bg-[#FB7185] dark:hover:bg-[#F43F5E] text-white dark:text-[#0C0F14] text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
              >
                {savingDetails ? 'Saving...' : 'Save Details'}
              </button>
              {detailsSaved && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                  <Check className="w-3.5 h-3.5" />
                  Details updated
                </span>
              )}
            </div>
          </form>

          {/* Saved Bengaluru Delivery Addresses */}
          <div className="pt-5 border-t border-[#E4E7EC] dark:border-[#232B38] space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-[#98A2B3]">
              Saved Bengaluru Addresses
            </h3>
            <div className="space-y-2">
              {currentUser.addresses.map((addr) => {
                const isDefault = currentUser.activeAddress === addr;
                return (
                  <button
                    key={addr}
                    type="button"
                    onClick={() => onUpdateUser(currentUser.id, { activeAddress: addr })}
                    className={`w-full text-left px-3.5 py-2.5 rounded-lg border text-xs flex items-center justify-between gap-3 cursor-pointer transition-colors ${
                      isDefault
                        ? 'border-[#E11D48] dark:border-[#FB7185] bg-[#E11D48]/5 dark:bg-[#FB7185]/10 text-[#101828] dark:text-white font-semibold'
                        : 'border-[#E4E7EC] dark:border-[#232B38] text-zinc-700 dark:text-[#98A2B3] hover:border-zinc-300 dark:hover:border-[#333E50]'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <MapPin className="w-3.5 h-3.5 text-[#E11D48] dark:text-[#FB7185] shrink-0" />
                      <span>{addr}</span>
                    </span>
                    <span className="text-[11px] text-zinc-500 dark:text-[#98A2B3] shrink-0">
                      {isDefault ? 'Default' : 'Set Default'}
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
                placeholder="Add Bengaluru delivery address..."
                className={`${inputClass} flex-1 text-xs`}
              />
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold bg-[#161B26] dark:bg-[#FB7185] text-white dark:text-[#0C0F14] rounded-lg hover:bg-[#232B38] dark:hover:bg-[#F43F5E] cursor-pointer whitespace-nowrap"
              >
                Add
              </button>
            </form>
          </div>

          {/* Taste & Allergy Preferences */}
          <div className="pt-5 border-t border-[#E4E7EC] dark:border-[#232B38] space-y-4">
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-[#98A2B3] mb-2">
                Taste Preferences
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

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-[#98A2B3] mb-2">
                Allergy Guardrails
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
          </div>
        </section>

        {/* Right: Customer Order History */}
        <section className="lg:col-span-7 bg-white dark:bg-[#151B24] border border-[#E4E7EC] dark:border-[#232B38] rounded-2xl overflow-hidden">
          <div className="px-6 py-5 border-b border-[#E4E7EC] dark:border-[#232B38] flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-xl font-bold text-[#101828] dark:text-[#F2F4F7]">
                Order History
              </h2>
              <p className="text-xs text-zinc-500 dark:text-[#98A2B3] mt-0.5 tabular-nums">
                Showing {filteredOrders.length} of {myOrders.length} orders for {currentUser.name}
              </p>
            </div>

            <div className="flex items-center gap-1 p-1 bg-[#EAECF0] dark:bg-[#1D2430] rounded-lg">
              {(['all', 'active', 'delivered'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setHistoryFilter(tab)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md capitalize cursor-pointer transition-colors whitespace-nowrap ${
                    historyFilter === tab
                      ? 'bg-[#161B26] dark:bg-[#FB7185] text-white dark:text-[#0C0F14]'
                      : 'text-zinc-700 dark:text-[#98A2B3] hover:text-[#101828] dark:hover:text-white'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          {filteredOrders.length === 0 ? (
            <div className="p-12 text-center space-y-3">
              <Package className="w-8 h-8 text-zinc-400 dark:text-[#828C9E] mx-auto" />
              <p className="font-display text-lg font-semibold text-[#101828] dark:text-[#F2F4F7]">
                {myOrders.length === 0 ? 'No orders placed yet' : 'No matching orders'}
              </p>
              <p className="text-sm text-zinc-500 dark:text-[#98A2B3]">
                {myOrders.length === 0
                  ? 'Explore our Bengaluru partner kitchens to place your first order.'
                  : 'Switch the filter above to view your other orders.'}
              </p>
              {myOrders.length === 0 && (
                <button
                  type="button"
                  onClick={() => onNavigate('storefront')}
                  className="mt-2 px-5 py-2 rounded-lg bg-[#161B26] dark:bg-[#FB7185] text-white dark:text-[#0C0F14] text-xs font-semibold cursor-pointer"
                >
                  Explore Menu
                </button>
              )}
            </div>
          ) : (
            <div className="divide-y divide-[#E4E7EC] dark:divide-[#232B38]">
              {filteredOrders.map((order) => (
                <article key={order.orderId} className="p-6 space-y-3.5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500 dark:text-[#98A2B3]">
                        <span className="font-mono font-semibold text-[#101828] dark:text-[#FB7185]">
                          {order.orderId}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{formatOrderDate(order.orderDate)}</span>
                        <span aria-hidden="true">·</span>
                        <span>{order.paymentMethod} ({order.paymentStatus})</span>
                      </div>
                      <h3 className="font-display text-lg font-bold text-[#101828] dark:text-[#F2F4F7] mt-1">
                        {order.restaurantName}
                      </h3>
                    </div>

                    <span
                      className={`px-2.5 py-1 rounded text-xs font-semibold border whitespace-nowrap ${statusClass(
                        order.status
                      )}`}
                    >
                      {order.status}
                    </span>
                  </div>

                  <ul className="space-y-1 text-sm text-zinc-700 dark:text-[#CBD5E1]">
                    {order.items.map((item, idx) => (
                      <li key={idx} className="flex items-center justify-between gap-4">
                        <span>
                          {item.quantity} × {item.name}
                          {item.kitchenNote && (
                            <span className="text-xs text-zinc-500 dark:text-[#98A2B3] ml-2">
                              ({item.kitchenNote})
                            </span>
                          )}
                        </span>
                        <span className="tabular-nums text-xs font-medium text-zinc-600 dark:text-[#98A2B3]">
                          ₹{(item.price * item.quantity).toFixed(2)}
                        </span>
                      </li>
                    ))}
                  </ul>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-500 dark:text-[#98A2B3]">
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[#E11D48] dark:text-[#FB7185] shrink-0" />
                      <span className="truncate max-w-md">{order.deliveryAddress}</span>
                    </span>
                    {order.ecoDelivery && (
                      <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-medium">
                        <Leaf className="w-3.5 h-3.5" />
                        Eco-packaging
                      </span>
                    )}
                  </div>

                  <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-[#E4E7EC] dark:border-[#232B38]">
                    <p className="text-sm font-bold text-[#101828] dark:text-[#F2F4F7] tabular-nums">
                      Total: ₹{order.totalAmount.toFixed(2)}
                    </p>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onTrackOrder(order.orderId)}
                        className="px-3.5 py-1.5 rounded-lg border border-[#E4E7EC] dark:border-[#232B38] bg-white dark:bg-[#1D2430] hover:bg-[#F1F3F6] dark:hover:bg-[#252D3D] text-xs font-semibold text-[#101828] dark:text-[#F2F4F7] cursor-pointer transition-colors whitespace-nowrap"
                      >
                        Track Details
                      </button>
                      <button
                        type="button"
                        onClick={() => onReorder(order)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#161B26] hover:bg-[#E11D48] dark:bg-[#FB7185] dark:hover:bg-[#F43F5E] text-white dark:text-[#0C0F14] text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Reorder
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
