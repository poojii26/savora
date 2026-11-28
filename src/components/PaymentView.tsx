import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Banknote,
  CheckCircle2,
  CreditCard,
  Leaf,
  Lock,
  MapPin,
  Receipt,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Tag,
  Users,
  Wallet,
} from 'lucide-react';
import {
  ActiveWorkspace,
  CartItem,
  Coupon,
  FoodItem,
  Order,
  PaymentMethod,
  Restaurant,
  UserAccount,
} from '../types';
import { DishVisual } from './DishVisual';

interface PaymentViewProps {
  cart: CartItem[];
  restaurants: Restaurant[];
  menuItems: FoodItem[];
  coupons: Coupon[];
  orders: Order[];
  currentUser: UserAccount | null;
  onAddToCart: (item: FoodItem) => void;
  onClearCart: () => void;
  onPlaceOrder: (payload: {
    customerId: string;
    customerName: string;
    customerPhone: string;
    restaurantId: string;
    restaurantName: string;
    items: {
      itemId: string;
      name: string;
      price: number;
      quantity: number;
      kitchenNote?: string;
    }[];
    subtotal: number;
    discountAmount: number;
    couponCode?: string;
    deliveryFee: number;
    totalAmount: number;
    paymentMethod: PaymentMethod;
    deliveryAddress: string;
    ecoDelivery: boolean;
    groupOrder: { enabled: boolean; members: string[] };
  }) => Promise<Order>;
  onNavigate: (workspace: ActiveWorkspace) => void;
  onTrackOrder: (orderId: string) => void;
}

export const PaymentView: React.FC<PaymentViewProps> = ({
  cart,
  restaurants,
  menuItems,
  coupons,
  orders,
  currentUser,
  onAddToCart,
  onClearCart,
  onPlaceOrder,
  onNavigate,
  onTrackOrder,
}) => {
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);
  const [couponFeedback, setCouponFeedback] = useState('');

  const [ecoDelivery, setEcoDelivery] = useState(true);
  const [groupEnabled, setGroupEnabled] = useState(false);
  const [groupMembersInput, setGroupMembersInput] = useState('Adoni Poojitha, Rohan');

  const [useCustomAddress, setUseCustomAddress] = useState(false);
  const [customAddress, setCustomAddress] = useState('');
  const [contactName, setContactName] = useState(currentUser?.name || 'Adoni Poojitha');
  const [contactPhone, setContactPhone] = useState(
    currentUser?.phone || '+91 98450 44120'
  );

  const [paymentMode, setPaymentMode] = useState<'online' | 'offline'>('online');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI');
  const [upiId, setUpiId] = useState('adoni@okicici');
  const [upiApp, setUpiApp] = useState<'GPay' | 'PhonePe' | 'Paytm' | 'BHIM'>('GPay');

  const [cardNumber, setCardNumber] = useState('4532 8910 3402 8821');
  const [cardHolder, setCardHolder] = useState(
    (currentUser?.name || 'ADONI POOJITHA').toUpperCase()
  );
  const [cardExpiry, setCardExpiry] = useState('09/29');
  const [cardCvv, setCardCvv] = useState('412');
  const [walletProvider, setWalletProvider] = useState('Savora Pay Wallet');

  const [submitting, setSubmitting] = useState(false);
  const [paymentError, setPaymentError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  const primaryRestaurant = useMemo(() => {
    if (cart.length === 0) return null;
    const rid = cart[0].item.restaurantId;
    return restaurants.find((r) => r.id === rid) || restaurants[0];
  }, [cart, restaurants]);

  const subtotal = useMemo(
    () => cart.reduce((sum, entry) => sum + entry.item.price * entry.quantity, 0),
    [cart]
  );

  const discountAmount = useMemo(() => {
    if (!appliedCoupon || subtotal < appliedCoupon.minSubtotal) return 0;
    if (appliedCoupon.discountType === 'percent') {
      return Number(((subtotal * appliedCoupon.value) / 100).toFixed(2));
    }
    return Math.min(subtotal, appliedCoupon.value);
  }, [appliedCoupon, subtotal]);

  const deliveryFee = cart.length > 0 ? primaryRestaurant?.deliveryFee ?? 35 : 0;
  const totalAmount = Math.max(0, subtotal - discountAmount + deliveryFee);

  const groupMembers = useMemo(
    () =>
      groupMembersInput
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    [groupMembersInput]
  );

  const perPersonCost =
    groupEnabled && groupMembers.length > 0
      ? totalAmount / groupMembers.length
      : totalAmount;

  const handleApplyCoupon = (codeToApply: string) => {
    const clean = codeToApply.trim().toUpperCase();
    const match = coupons.find((c) => c.code === clean);
    if (!match) {
      setCouponFeedback('Coupon not found. Try SAVORA20, FIRSTBITE, or ZEROWASTE.');
      setAppliedCoupon(null);
      return;
    }
    if (subtotal < match.minSubtotal) {
      setCouponFeedback(
        `${match.code} requires a minimum subtotal of ₹${match.minSubtotal.toFixed(2)}.`
      );
      setAppliedCoupon(null);
      return;
    }
    setAppliedCoupon(match);
    setCouponInput(match.code);
    setCouponFeedback(`Applied ${match.code}: ${match.description}`);
  };

  const handleProcessPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setPaymentError('');
    if (cart.length === 0 || !primaryRestaurant) {
      setPaymentError('Your order bag is empty. Add a dish first or load a sample dish on the right.');
      return;
    }

    const finalAddress =
      useCustomAddress || !currentUser
        ? customAddress.trim() ||
          '42, 12th Main Road, HAL 2nd Stage, Indiranagar, Bengaluru 560038'
        : currentUser.activeAddress;

    const resolvedMethod: PaymentMethod =
      paymentMode === 'offline' ? 'Cash on Delivery' : paymentMethod;

    setSubmitting(true);
    try {
      const order = await onPlaceOrder({
        customerId: currentUser?.id || 'USR-101',
        customerName: currentUser?.name || contactName,
        customerPhone: currentUser?.phone || contactPhone,
        restaurantId: primaryRestaurant.id,
        restaurantName: primaryRestaurant.name,
        items: cart.map((c) => ({
          itemId: c.item.id,
          name: c.item.name,
          price: c.item.price,
          quantity: c.quantity,
          kitchenNote: c.kitchenNote,
        })),
        subtotal,
        discountAmount,
        couponCode: appliedCoupon?.code,
        deliveryFee,
        totalAmount,
        paymentMethod: resolvedMethod,
        deliveryAddress: finalAddress,
        ecoDelivery,
        groupOrder: {
          enabled: groupEnabled,
          members: groupEnabled ? groupMembers : [],
        },
      });
      setConfirmedOrder(order);
      onClearCart();
    } catch (err) {
      setPaymentError(
        err instanceof Error ? err.message : 'Payment processing failed. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const maskedCardDisplay = useMemo(() => {
    const clean = cardNumber.replace(/\s+/g, '');
    if (clean.length < 4) return '•••• •••• •••• ••••';
    const last4 = clean.slice(-4);
    return `4532 •••• •••• ${last4}`;
  }, [cardNumber]);

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="bg-[#0D241E] text-[#F9FAF7] rounded-2xl border border-emerald-950 p-6 sm:p-8 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#F59E0B]">
            <Lock className="w-3.5 h-3.5" />
            <span>FR6 & FR7 · Dedicated Payment & Settlement Gateway</span>
          </div>
          <h1 className="font-display text-3xl font-bold text-white">
            Payment & Order Confirmation
          </h1>
          <p className="text-sm text-[#C4D3CD]">
            Choose Online Payment (UPI, Credit/Debit Card, Digital Wallet) or Offline Cash on Delivery (COD) with coupon verification.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('storefront')}
          className="px-4 py-2 rounded-lg border border-white/20 bg-white/10 hover:bg-white/20 text-xs font-semibold text-white cursor-pointer"
        >
          ← Add More Dishes
        </button>
      </div>

      {confirmedOrder ? (
        /* Dedicated Payment Confirmation & Receipt View (FR8) */
        <section className="max-w-2xl mx-auto bg-white border border-[#DCE2DD] rounded-2xl p-8 space-y-6">
          <div className="p-5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-start gap-3">
            <CheckCircle2 className="w-6 h-6 text-emerald-700 shrink-0 mt-0.5" />
            <div>
              <h2 className="font-display text-2xl font-bold text-emerald-950">
                Payment Verified · Order {confirmedOrder.orderId}
              </h2>
              <p className="text-sm text-emerald-900 mt-1">
                Sent to <strong>{confirmedOrder.restaurantName}</strong>. Estimated delivery in{' '}
                <strong className="tabular-nums">{confirmedOrder.estimatedMinutes} minutes</strong>.
              </p>
            </div>
          </div>

          <div className="border border-[#DCE2DD] rounded-xl divide-y divide-zinc-200 text-sm">
            <div className="p-4 flex justify-between">
              <span className="text-zinc-500">Payment Reference ID</span>
              <span className="font-mono font-semibold text-[#0F241E]">
                {confirmedOrder.paymentId}
              </span>
            </div>
            <div className="p-4 flex justify-between">
              <span className="text-zinc-500">Payment Channel</span>
              <span className="font-semibold text-[#0F241E]">
                {confirmedOrder.paymentMethod} · {confirmedOrder.paymentStatus}
              </span>
            </div>
            <div className="p-4 flex justify-between">
              <span className="text-zinc-500">Total Amount</span>
              <span className="font-bold text-lg text-[#0F241E] tabular-nums">
                ₹{confirmedOrder.totalAmount.toFixed(2)}
              </span>
            </div>
            <div className="p-4">
              <span className="text-xs text-zinc-500 block mb-1">Bengaluru Delivery Address</span>
              <span className="font-medium text-[#0F241E]">
                {confirmedOrder.deliveryAddress}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => {
                const id = confirmedOrder.orderId;
                setConfirmedOrder(null);
                onTrackOrder(id);
              }}
              className="flex-1 py-3 px-5 rounded-lg bg-[#0D241E] hover:bg-[#C83E1B] text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              Track Live Delivery →
            </button>
            <button
              type="button"
              onClick={() => {
                setConfirmedOrder(null);
                onNavigate('storefront');
              }}
              className="py-3 px-5 rounded-lg border border-[#DCE2DD] text-sm font-semibold text-[#0F241E] hover:bg-zinc-50 cursor-pointer"
            >
              Back to Menu
            </button>
          </div>
        </section>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Full Payment Form & Channel Selector */}
          <form
            onSubmit={handleProcessPayment}
            className="lg:col-span-7 bg-white border border-[#DCE2DD] rounded-2xl p-6 sm:p-8 space-y-6"
          >
            {paymentError && (
              <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                {paymentError}
              </div>
            )}

            {/* 1. Delivery Details */}
            <div className="space-y-3 pb-5 border-b border-zinc-200">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold text-[#0F241E]">
                  1. Delivery Details & Preferences
                </h2>
                {currentUser && (
                  <button
                    type="button"
                    onClick={() => setUseCustomAddress((v) => !v)}
                    className="text-xs font-semibold text-[#C83E1B] hover:underline cursor-pointer"
                  >
                    {useCustomAddress ? 'Use Saved Address' : 'Enter Different Address'}
                  </button>
                )}
              </div>

              {!useCustomAddress && currentUser ? (
                <div className="p-3.5 rounded-xl bg-[#F6F7F4] border border-[#DCE2DD] flex items-start gap-2.5 text-sm">
                  <MapPin className="w-4 h-4 text-[#C83E1B] mt-0.5 shrink-0" />
                  <div>
                    <p className="font-semibold text-[#0F241E]">{currentUser.activeAddress}</p>
                    <p className="text-xs text-zinc-600 mt-0.5">
                      {currentUser.name} · {currentUser.phone}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      required
                      value={contactName}
                      onChange={(e) => setContactName(e.target.value)}
                      placeholder="Recipient Name"
                      className="px-3 py-2 text-sm border border-[#DCE2DD] rounded-lg"
                    />
                    <input
                      type="tel"
                      required
                      value={contactPhone}
                      onChange={(e) => setContactPhone(e.target.value)}
                      placeholder="+91 98450 44120"
                      className="px-3 py-2 text-sm border border-[#DCE2DD] rounded-lg"
                    />
                  </div>
                  <input
                    type="text"
                    required
                    value={customAddress}
                    onChange={(e) => setCustomAddress(e.target.value)}
                    placeholder="House/flat no, road, Bengaluru locality & PIN..."
                    className="w-full px-3 py-2 text-sm border border-[#DCE2DD] rounded-lg"
                  />
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setEcoDelivery((v) => !v)}
                  className={`p-3 rounded-xl border text-left transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                    ecoDelivery
                      ? 'border-emerald-300 bg-emerald-50/70'
                      : 'border-[#DCE2DD] bg-white'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Leaf className="w-4 h-4 text-[#15803D] shrink-0" />
                    <div>
                      <p className="text-xs font-bold text-[#0F241E]">Eco-Friendly Dispatch</p>
                      <p className="text-[11px] text-zinc-500">Bagasse boxes + EV bike</p>
                    </div>
                  </div>
                  <span className="text-[11px] font-semibold text-[#15803D]">
                    {ecoDelivery ? 'On' : 'Off'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setGroupEnabled((v) => !v)}
                  className={`p-3 rounded-xl border text-left transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                    groupEnabled
                      ? 'border-[#0D241E] bg-[#0D241E]/5'
                      : 'border-[#DCE2DD] bg-white'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Users className="w-4 h-4 text-[#C83E1B] shrink-0" />
                    <div>
                      <p className="text-xs font-bold text-[#0F241E]">Group Bill Split</p>
                      <p className="text-[11px] text-zinc-500">Split total across members</p>
                    </div>
                  </div>
                  <span className="text-[11px] font-semibold text-[#0F241E]">
                    {groupEnabled ? 'On' : 'Off'}
                  </span>
                </button>
              </div>

              {groupEnabled && (
                <div className="p-3 rounded-xl bg-[#F6F7F4] border border-[#DCE2DD] space-y-2">
                  <input
                    type="text"
                    value={groupMembersInput}
                    onChange={(e) => setGroupMembersInput(e.target.value)}
                    placeholder="Comma-separated names"
                    className="w-full px-3 py-1.5 text-xs bg-white border border-[#DCE2DD] rounded-lg"
                  />
                  <p className="text-xs text-zinc-600 tabular-nums">
                    Split across <strong>{groupMembers.length || 1}</strong> members:{' '}
                    <strong className="text-[#0F241E]">
                      ₹{perPersonCost.toFixed(2)} / person
                    </strong>
                  </p>
                </div>
              )}
            </div>

            {/* 2. Coupons */}
            <div className="space-y-3 pb-5 border-b border-zinc-200">
              <div className="flex items-center gap-2">
                <Tag className="w-4 h-4 text-[#C83E1B]" />
                <h2 className="font-display text-lg font-bold text-[#0F241E]">
                  2. Apply Promo or Rescue Coupon
                </h2>
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value)}
                  placeholder="Enter code (SAVORA20, FIRSTBITE, ZEROWASTE)"
                  className="flex-1 px-3 py-2 text-xs uppercase font-mono border border-[#DCE2DD] rounded-lg"
                />
                <button
                  type="button"
                  onClick={() => handleApplyCoupon(couponInput)}
                  className="px-4 py-2 bg-[#0D241E] text-white text-xs font-semibold rounded-lg hover:bg-[#143A2F] cursor-pointer"
                >
                  Apply
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {coupons.map((c) => (
                  <button
                    key={c.code}
                    type="button"
                    onClick={() => handleApplyCoupon(c.code)}
                    className="px-2.5 py-1 text-[11px] font-mono font-semibold bg-[#F6F7F4] border border-[#DCE2DD] hover:border-[#0D241E] text-[#0F241E] rounded cursor-pointer"
                  >
                    {c.code} · {c.description}
                  </button>
                ))}
              </div>
              {couponFeedback && (
                <p className="text-xs font-medium text-[#15803D]">{couponFeedback}</p>
              )}
            </div>

            {/* 3. Payment Decision: Online vs Offline (COD) */}
            <div className="space-y-4">
              <h2 className="font-display text-lg font-bold text-[#0F241E]">
                3. Select Payment Method
              </h2>

              <div className="grid grid-cols-2 gap-2 p-1 bg-[#E7ECE8] rounded-xl">
                <button
                  type="button"
                  onClick={() => setPaymentMode('online')}
                  className={`py-2.5 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                    paymentMode === 'online'
                      ? 'bg-[#0D241E] text-white'
                      : 'text-zinc-700'
                  }`}
                >
                  Online Payment (UPI / Card / Wallet)
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentMode('offline')}
                  className={`py-2.5 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                    paymentMode === 'offline'
                      ? 'bg-[#0D241E] text-white'
                      : 'text-zinc-700'
                  }`}
                >
                  Offline (Cash on Delivery)
                </button>
              </div>

              {paymentMode === 'online' ? (
                <div className="space-y-4">
                  <div className="grid grid-cols-3 gap-3">
                    {(
                      [
                        { id: 'UPI', label: 'UPI / QR', icon: Smartphone },
                        { id: 'Credit/Debit Card', label: 'Credit / Debit Card', icon: CreditCard },
                        { id: 'Digital Wallet', label: 'Digital Wallet', icon: Wallet },
                      ] as const
                    ).map(({ id, label, icon: Icon }) => {
                      const active = paymentMethod === id;
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => setPaymentMethod(id)}
                          className={`p-3.5 rounded-xl border text-xs font-semibold flex flex-col items-center gap-2 cursor-pointer transition-colors ${
                            active
                              ? 'border-[#C83E1B] bg-[#C83E1B]/5 text-[#0F241E]'
                              : 'border-[#DCE2DD] text-zinc-600 hover:border-zinc-300'
                          }`}
                        >
                          <Icon className="w-4 h-4 text-[#C83E1B]" />
                          <span className="text-center">{label}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* UPI Panel with QR Preview */}
                  {paymentMethod === 'UPI' && (
                    <div className="p-4 rounded-xl border border-[#DCE2DD] bg-[#F6F7F4] grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                      <div className="sm:col-span-8 space-y-3">
                        <div className="flex flex-wrap gap-1.5">
                          {(['GPay', 'PhonePe', 'Paytm', 'BHIM'] as const).map((app) => (
                            <button
                              key={app}
                              type="button"
                              onClick={() => setUpiApp(app)}
                              className={`px-3 py-1 rounded-md text-xs font-semibold border cursor-pointer ${
                                upiApp === app
                                  ? 'bg-[#0D241E] border-[#0D241E] text-white'
                                  : 'bg-white border-[#DCE2DD] text-zinc-700'
                              }`}
                            >
                              {app}
                            </button>
                          ))}
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-[#0F241E] mb-1">
                            Enter {upiApp} UPI ID
                          </label>
                          <input
                            type="text"
                            required
                            value={upiId}
                            onChange={(e) => setUpiId(e.target.value)}
                            placeholder="yourname@okicici"
                            className="w-full px-3 py-2 text-sm font-mono bg-white border border-[#DCE2DD] rounded-lg"
                          />
                        </div>
                      </div>

                      <div className="sm:col-span-4 flex flex-col items-center justify-center bg-white border border-[#DCE2DD] rounded-xl p-3">
                        <svg viewBox="0 0 80 80" className="w-20 h-20" aria-label="UPI QR Code">
                          <rect width="80" height="80" fill="#FFFFFF" />
                          <rect x="6" y="6" width="22" height="22" fill="none" stroke="#0D241E" strokeWidth="4" />
                          <rect x="13" y="13" width="8" height="8" fill="#0D241E" />
                          <rect x="52" y="6" width="22" height="22" fill="none" stroke="#0D241E" strokeWidth="4" />
                          <rect x="59" y="13" width="8" height="8" fill="#0D241E" />
                          <rect x="6" y="52" width="22" height="22" fill="none" stroke="#0D241E" strokeWidth="4" />
                          <rect x="13" y="59" width="8" height="8" fill="#0D241E" />
                          <rect x="35" y="10" width="6" height="6" fill="#0D241E" />
                          <rect x="35" y="22" width="10" height="6" fill="#C83E1B" />
                          <rect x="12" y="35" width="14" height="6" fill="#0D241E" />
                          <rect x="35" y="35" width="12" height="12" fill="#0D241E" />
                          <rect x="54" y="36" width="14" height="6" fill="#0D241E" />
                          <rect x="36" y="54" width="12" height="8" fill="#0D241E" />
                          <rect x="56" y="52" width="16" height="10" fill="#0D241E" />
                          <rect x="52" y="68" width="18" height="6" fill="#C83E1B" />
                        </svg>
                        <span className="text-[10px] font-mono text-zinc-500 mt-1">
                          Scan with {upiApp}
                        </span>
                      </div>
                    </div>
                  )}

                  {/* Card Panel with Live Visual Card */}
                  {paymentMethod === 'Credit/Debit Card' && (
                    <div className="space-y-4">
                      <div className="p-5 rounded-xl bg-[#0D241E] text-white border border-emerald-950 flex flex-col justify-between gap-6">
                        <div className="flex items-center justify-between">
                          <div className="w-9 h-6 rounded bg-[#F59E0B]/90" />
                          <span className="text-xs font-mono text-[#F59E0B]">
                            SAVORA SECURE PAY
                          </span>
                        </div>
                        <p className="font-mono text-lg tracking-widest">
                          {maskedCardDisplay}
                        </p>
                        <div className="flex items-center justify-between text-xs">
                          <span className="uppercase tracking-wider text-[#C4D3CD]">
                            {cardHolder || 'CARDHOLDER NAME'}
                          </span>
                          <span className="font-mono tabular-nums">{cardExpiry}</span>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <input
                          type="text"
                          required
                          value={cardNumber}
                          onChange={(e) => setCardNumber(e.target.value)}
                          placeholder="Card Number"
                          className="sm:col-span-2 px-3 py-2 text-sm font-mono border border-[#DCE2DD] rounded-lg"
                        />
                        <input
                          type="text"
                          required
                          value={cardHolder}
                          onChange={(e) => setCardHolder(e.target.value)}
                          placeholder="Cardholder Name"
                          className="px-3 py-2 text-sm border border-[#DCE2DD] rounded-lg"
                        />
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            type="text"
                            required
                            value={cardExpiry}
                            onChange={(e) => setCardExpiry(e.target.value)}
                            placeholder="MM/YY"
                            className="px-3 py-2 text-sm font-mono border border-[#DCE2DD] rounded-lg"
                          />
                          <input
                            type="password"
                            required
                            value={cardCvv}
                            onChange={(e) => setCardCvv(e.target.value)}
                            placeholder="CVV"
                            className="px-3 py-2 text-sm font-mono border border-[#DCE2DD] rounded-lg"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Digital Wallet */}
                  {paymentMethod === 'Digital Wallet' && (
                    <div className="p-4 rounded-xl border border-[#DCE2DD] bg-[#F6F7F4] space-y-2.5">
                      <p className="text-xs font-semibold text-[#0F241E]">
                        Choose Linked Wallet
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {['Savora Pay Wallet', 'Amazon Pay', 'Paytm Wallet'].map((w) => (
                          <button
                            key={w}
                            type="button"
                            onClick={() => setWalletProvider(w)}
                            className={`px-3.5 py-2 rounded-lg text-xs font-semibold border cursor-pointer ${
                              walletProvider === w
                                ? 'bg-[#0D241E] border-[#0D241E] text-white'
                                : 'bg-white border-[#DCE2DD] text-zinc-700'
                            }`}
                          >
                            {w}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="p-5 rounded-xl border border-[#DCE2DD] bg-[#F6F7F4] space-y-2">
                  <div className="flex items-center gap-2 text-sm font-bold text-[#0F241E]">
                    <Banknote className="w-4 h-4 text-[#C83E1B]" />
                    <span>Cash on Delivery (COD) Verification</span>
                  </div>
                  <p className="text-xs text-zinc-600 leading-relaxed">
                    Pay <strong className="tabular-nums text-[#0F241E]">₹{totalAmount.toFixed(2)}</strong> in cash or scan our courier’s UPI QR at your Bengaluru doorstep. Verified phone:{' '}
                    <span className="font-mono text-[#0F241E]">
                      {currentUser?.phone || contactPhone}
                    </span>.
                  </p>
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting || cart.length === 0}
              className="w-full py-3.5 rounded-xl bg-[#C83E1B] hover:bg-[#A63013] text-white text-sm font-bold transition-colors cursor-pointer disabled:opacity-45 flex items-center justify-center gap-2 tabular-nums"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>
                {submitting
                  ? 'Verifying Payment...'
                  : paymentMode === 'offline'
                  ? `Confirm COD Order · ₹${totalAmount.toFixed(2)}`
                  : `Verify & Pay ₹${totalAmount.toFixed(2)}`}
              </span>
            </button>
          </form>

          {/* Right Column: Live Order Summary & Recent Payment Ledger */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-white border border-[#DCE2DD] rounded-2xl p-6 space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold text-[#0F241E]">
                  Order Bag Summary
                </h2>
                <ShoppingBag className="w-4 h-4 text-[#C83E1B]" />
              </div>

              {cart.length === 0 ? (
                <div className="py-6 text-center space-y-4">
                  <p className="text-sm text-zinc-600">
                    No dishes in your bag right now. Load a sample dish below or browse the menu to test payment.
                  </p>
                  <div className="flex flex-wrap justify-center gap-2">
                    {menuItems.slice(0, 2).map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onAddToCart(item)}
                        className="px-3 py-2 rounded-lg bg-[#0D241E] text-white text-xs font-semibold hover:bg-[#C83E1B] transition-colors cursor-pointer"
                      >
                        + Add {item.name} (₹{item.price})
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <>
                  <div className="divide-y divide-zinc-200 border border-[#DCE2DD] rounded-xl">
                    {cart.map(({ item, quantity }) => (
                      <div key={item.id} className="p-3.5 flex items-center gap-3">
                        <div className="w-14 h-12 rounded-lg overflow-hidden border border-zinc-200 shrink-0">
                          <DishVisual item={item} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-bold text-[#0F241E] truncate">
                            {quantity} × {item.name}
                          </p>
                          <p className="text-[11px] text-zinc-500">{primaryRestaurant?.name}</p>
                        </div>
                        <span className="text-xs font-bold text-[#0F241E] tabular-nums">
                          ₹{(item.price * quantity).toFixed(2)}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="space-y-2 text-sm tabular-nums pt-2">
                    <div className="flex justify-between text-zinc-600">
                      <span>Subtotal</span>
                      <span>₹{subtotal.toFixed(2)}</span>
                    </div>
                    {discountAmount > 0 && (
                      <div className="flex justify-between text-[#15803D] font-medium">
                        <span>Coupon ({appliedCoupon?.code})</span>
                        <span>−₹{discountAmount.toFixed(2)}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-zinc-600">
                      <span>Delivery Fee</span>
                      <span>₹{deliveryFee.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-base font-bold text-[#0F241E] pt-3 border-t border-zinc-200">
                      <span>Payable Total</span>
                      <span>₹{totalAmount.toFixed(2)}</span>
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Recent Payment Transactions Ledger */}
            <div className="bg-white border border-[#DCE2DD] rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-base font-bold text-[#0F241E]">
                  Recent Payment Transactions
                </h3>
                <Receipt className="w-4 h-4 text-zinc-400" />
              </div>

              <div className="divide-y divide-zinc-200 border border-[#DCE2DD] rounded-xl text-xs">
                {orders.slice(0, 4).map((o) => (
                  <div key={o.orderId} className="p-3 flex items-center justify-between gap-3">
                    <div>
                      <p className="font-mono font-semibold text-[#0F241E]">
                        {o.paymentId} · {o.orderId}
                      </p>
                      <p className="text-zinc-500 mt-0.5">
                        {o.paymentMethod} · {o.paymentStatus}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-[#0F241E] tabular-nums">
                        ₹{o.totalAmount.toFixed(2)}
                      </p>
                      <button
                        type="button"
                        onClick={() => onTrackOrder(o.orderId)}
                        className="text-[11px] font-semibold text-[#C83E1B] hover:underline cursor-pointer inline-flex items-center gap-0.5"
                      >
                        <span>Track</span>
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
