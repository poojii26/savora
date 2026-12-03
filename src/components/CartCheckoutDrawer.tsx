import React, { useMemo, useState } from 'react';
import {
  Banknote,
  CheckCircle2,
  CreditCard,
  Leaf,
  MapPin,
  Minus,
  Plus,
  ShoppingBag,
  Smartphone,
  Tag,
  Trash2,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import {
  CartItem,
  Coupon,
  Order,
  PaymentMethod,
  Restaurant,
  UserAccount,
} from '../types';
import { DishVisual } from './DishVisual';

interface CartCheckoutDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  cart: CartItem[];
  restaurants: Restaurant[];
  coupons: Coupon[];
  currentUser: UserAccount | null;
  onUpdateQty: (itemId: string, delta: number) => void;
  onRemoveItem: (itemId: string) => void;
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
  onTrackOrder: (orderId: string) => void;
  onProceedToPayment?: () => void;
}

export const CartCheckoutDrawer: React.FC<CartCheckoutDrawerProps> = ({
  isOpen,
  onClose,
  cart,
  restaurants,
  coupons,
  currentUser,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onPlaceOrder,
  onTrackOrder,
  onProceedToPayment,
}) => {
  const [step, setStep] = useState<'cart' | 'checkout' | 'confirmed'>('cart');
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);
  const [couponFeedback, setCouponFeedback] = useState('');

  const [ecoDelivery, setEcoDelivery] = useState(true);
  const [groupEnabled, setGroupEnabled] = useState(false);
  const [groupMembersInput, setGroupMembersInput] = useState('Adoni Poojitha, Rohan');

  const [useCustomAddress, setUseCustomAddress] = useState(false);
  const [customAddress, setCustomAddress] = useState('');
  const [contactPhone, setContactPhone] = useState(
    currentUser?.phone || '+91 98450 44120'
  );
  const [contactName, setContactName] = useState(
    currentUser?.name || 'Guest Diner'
  );

  const [paymentMode, setPaymentMode] = useState<'online' | 'offline'>('online');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI');
  const [upiId, setUpiId] = useState('adoni@okicici');
  const [cardNumber, setCardNumber] = useState('4532 •••• •••• 8821');
  const [submitting, setSubmitting] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);
  const [checkoutError, setCheckoutError] = useState('');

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

  const deliveryFee = primaryRestaurant ? primaryRestaurant.deliveryFee : 35;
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

  if (!isOpen) return null;

  const handleApplyCoupon = (codeToApply: string) => {
    const clean = codeToApply.trim().toUpperCase();
    const match = coupons.find((c) => c.code === clean);
    if (!match) {
      setCouponFeedback('Coupon code not recognized. Try SAVORA20, FIRSTBITE, or ZEROWASTE.');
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

  const handleConfirmOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setCheckoutError('');
    if (cart.length === 0 || !primaryRestaurant) return;

    const finalAddress =
      useCustomAddress || !currentUser
        ? customAddress.trim() ||
          '42, 12th Main Road, HAL 2nd Stage, Indiranagar, Bengaluru 560038'
        : currentUser.activeAddress;

    if (!finalAddress) {
      setCheckoutError('Please enter a delivery address.');
      return;
    }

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
      setStep('confirmed');
    } catch (err) {
      setCheckoutError(
        err instanceof Error ? err.message : 'Unable to place order. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const resetAndClose = () => {
    setStep('cart');
    setConfirmedOrder(null);
    setCheckoutError('');
    onClose();
  };

  const inputClass =
    'px-3 py-2 text-sm bg-white dark:bg-[#11151D] border border-[#E4E7EC] dark:border-[#232B38] text-[#101828] dark:text-[#F2F4F7] placeholder:text-zinc-400 dark:placeholder:text-[#828C9E] rounded-lg focus:outline-none focus:border-[#161B26] dark:focus:border-[#FB7185]';

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Order bag and checkout"
    >
      <div className="bg-white dark:bg-[#151B24] w-full max-w-lg h-full border-l border-[#E4E7EC] dark:border-[#232B38] flex flex-col">
        {/* Drawer Header */}
        <div className="px-6 py-4 border-b border-[#E4E7EC] dark:border-[#232B38] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[#E11D48] dark:text-[#FB7185]" />
            <h2 className="font-display text-lg font-semibold text-[#101828] dark:text-[#F2F4F7]">
              {step === 'cart'
                ? `Your Order Bag (${cart.reduce((s, i) => s + i.quantity, 0)})`
                : step === 'checkout'
                ? 'Confirm Delivery & Payment'
                : 'Order Confirmation'}
            </h2>
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            aria-label="Close bag drawer"
            className="p-2 rounded-lg text-zinc-500 dark:text-[#98A2B3] hover:bg-zinc-100 dark:hover:bg-[#1D2430] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Step 1: Cart View & Edit */}
        {step === 'cart' && (
          <>
            <div className="flex-1 overflow-y-auto p-6 space-y-5">
              {cart.length === 0 ? (
                <div className="py-16 text-center space-y-3">
                  <p className="font-display text-xl font-semibold text-[#101828] dark:text-[#F2F4F7]">
                    Your order bag is empty
                  </p>
                  <p className="text-sm text-zinc-500 dark:text-[#98A2B3] max-w-xs mx-auto">
                    Browse partner kitchens and add dishes to start an individual or group order.
                  </p>
                </div>
              ) : (
                <>
                  <div className="divide-y divide-[#E4E7EC] dark:divide-[#232B38] border border-[#E4E7EC] dark:border-[#232B38] rounded-xl bg-white dark:bg-[#11151D]">
                    {cart.map(({ item, quantity, kitchenNote }) => (
                      <div key={item.id} className="p-4 flex items-center gap-3.5">
                        <div className="w-16 h-14 rounded-lg overflow-hidden border border-[#E4E7EC] dark:border-[#232B38] shrink-0">
                          <DishVisual item={item} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-[#101828] dark:text-[#F2F4F7] truncate">
                            {item.name}
                          </p>
                          <p className="text-xs text-zinc-500 dark:text-[#98A2B3] tabular-nums mt-0.5">
                            ₹{item.price.toFixed(2)} each
                          </p>
                          {kitchenNote && (
                            <p className="text-xs text-zinc-600 dark:text-[#98A2B3] mt-1 italic truncate">
                              Note: {kitchenNote}
                            </p>
                          )}
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <div className="inline-flex items-center gap-2 border border-[#E4E7EC] dark:border-[#232B38] rounded-lg px-2.5 py-1 text-xs font-semibold tabular-nums text-[#101828] dark:text-[#F2F4F7]">
                            <button
                              type="button"
                              onClick={() => onUpdateQty(item.id, -1)}
                              aria-label="Decrease quantity"
                              className="hover:text-[#E11D48] dark:hover:text-[#FB7185] cursor-pointer"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span>{quantity}</span>
                            <button
                              type="button"
                              onClick={() => onUpdateQty(item.id, 1)}
                              aria-label="Increase quantity"
                              className="hover:text-[#E11D48] dark:hover:text-[#FB7185] cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() => onRemoveItem(item.id)}
                            aria-label={`Remove ${item.name}`}
                            className="p-1.5 text-zinc-400 hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Group Ordering Split */}
                  <div className="p-4 border border-[#E4E7EC] dark:border-[#232B38] rounded-xl space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <Users className="w-4 h-4 text-[#E11D48] dark:text-[#FB7185]" />
                        <div>
                          <p className="text-sm font-semibold text-[#101828] dark:text-[#F2F4F7]">
                            Group Ordering Split
                          </p>
                          <p className="text-xs text-zinc-500 dark:text-[#98A2B3]">
                            Split bill automatically across team or friends
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setGroupEnabled((v) => !v)}
                        className={`px-3 py-1 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
                          groupEnabled
                            ? 'bg-[#161B26] dark:bg-[#FB7185] text-white dark:text-[#0C0F14]'
                            : 'bg-zinc-100 dark:bg-[#1D2430] text-zinc-700 dark:text-[#98A2B3] hover:bg-zinc-200 dark:hover:bg-[#252D3D]'
                        }`}
                      >
                        {groupEnabled ? 'Enabled' : 'Enable'}
                      </button>
                    </div>
                    {groupEnabled && (
                      <div className="space-y-2 pt-1">
                        <input
                          type="text"
                          value={groupMembersInput}
                          onChange={(e) => setGroupMembersInput(e.target.value)}
                          placeholder="Names separated by commas"
                          className={`${inputClass} w-full text-xs`}
                        />
                        <p className="text-xs text-zinc-600 dark:text-[#98A2B3] tabular-nums">
                          Split across <strong>{groupMembers.length || 1}</strong> people:{' '}
                          <strong className="text-[#101828] dark:text-[#F2F4F7]">
                            ₹{perPersonCost.toFixed(2)} / person
                          </strong>
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Eco-Friendly Delivery Toggle */}
                  <div className="p-4 border border-[#E4E7EC] dark:border-[#232B38] rounded-xl flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <Leaf className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
                      <div>
                        <p className="text-sm font-semibold text-[#101828] dark:text-[#F2F4F7]">
                          Eco-Friendly Delivery
                        </p>
                        <p className="text-xs text-zinc-500 dark:text-[#98A2B3]">
                          Zero-plastic fiber containers & EV bike dispatch
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setEcoDelivery((v) => !v)}
                      className={`px-3 py-1 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
                        ecoDelivery
                          ? 'bg-emerald-700 text-white'
                          : 'bg-zinc-100 dark:bg-[#1D2430] text-zinc-700 dark:text-[#98A2B3]'
                      }`}
                    >
                      {ecoDelivery ? 'Selected' : 'Standard'}
                    </button>
                  </div>

                  {/* Coupons */}
                  <div className="p-4 border border-[#E4E7EC] dark:border-[#232B38] rounded-xl space-y-3">
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#101828] dark:text-[#F2F4F7]">
                      <Tag className="w-4 h-4 text-[#E11D48] dark:text-[#FB7185]" />
                      <span>Promo & Rescue Coupons</span>
                    </div>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={couponInput}
                        onChange={(e) => setCouponInput(e.target.value)}
                        placeholder="Enter code (e.g. SAVORA20)"
                        className={`${inputClass} flex-1 text-xs uppercase font-mono`}
                      />
                      <button
                        type="button"
                        onClick={() => handleApplyCoupon(couponInput)}
                        className="px-4 py-2 bg-[#161B26] dark:bg-[#FB7185] text-white dark:text-[#0C0F14] text-xs font-semibold rounded-lg hover:bg-zinc-800 dark:hover:bg-[#F43F5E] cursor-pointer"
                      >
                        Apply
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {coupons.map((c) => (
                        <button
                          key={c.code}
                          type="button"
                          onClick={() => handleApplyCoupon(c.code)}
                          className="px-2.5 py-1 text-[11px] font-mono font-medium bg-[#F7F8FA] dark:bg-[#1D2430] hover:bg-zinc-200 dark:hover:bg-[#252D3D] text-zinc-700 dark:text-[#CBD5E1] border border-[#E4E7EC] dark:border-[#232B38] rounded cursor-pointer"
                        >
                          {c.code}
                        </button>
                      ))}
                    </div>
                    {couponFeedback && (
                      <p className="text-xs text-zinc-600 dark:text-[#98A2B3]">{couponFeedback}</p>
                    )}
                  </div>
                </>
              )}
            </div>

            {cart.length > 0 && (
              <div className="p-6 border-t border-[#E4E7EC] dark:border-[#232B38] bg-[#F7F8FA] dark:bg-[#11151D] space-y-4">
                <div className="space-y-1.5 text-sm tabular-nums">
                  <div className="flex justify-between text-zinc-600 dark:text-[#98A2B3]">
                    <span>Subtotal</span>
                    <span>₹{subtotal.toFixed(2)}</span>
                  </div>
                  {discountAmount > 0 && (
                    <div className="flex justify-between text-emerald-700 dark:text-emerald-400 font-medium">
                      <span>Coupon ({appliedCoupon?.code})</span>
                      <span>−₹{discountAmount.toFixed(2)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-zinc-600 dark:text-[#98A2B3]">
                    <span>Delivery Fee ({primaryRestaurant?.name})</span>
                    <span>₹{deliveryFee.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-base font-bold text-[#101828] dark:text-[#F2F4F7] pt-2 border-t border-[#E4E7EC] dark:border-[#232B38]">
                    <span>Total Amount</span>
                    <span>₹{totalAmount.toFixed(2)}</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    if (onProceedToPayment) {
                      onClose();
                      onProceedToPayment();
                    } else {
                      setStep('checkout');
                    }
                  }}
                  className="w-full py-3 rounded-lg bg-[#E11D48] hover:bg-[#BE123C] dark:bg-[#FB7185] dark:hover:bg-[#F43F5E] text-white dark:text-[#0C0F14] text-sm font-semibold transition-colors cursor-pointer"
                >
                  Confirm Order & Go to Payment →
                </button>
              </div>
            )}
          </>
        )}

        {/* Step 2: Delivery Details & Payment Method */}
        {step === 'checkout' && (
          <form onSubmit={handleConfirmOrder} className="flex-1 flex flex-col overflow-hidden">
            <div className="flex-1 overflow-y-auto p-6 space-y-5">
              {checkoutError && (
                <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300">
                  {checkoutError}
                </div>
              )}

              {/* Delivery Address */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-[#101828] dark:text-[#F2F4F7]">
                    Delivery Details
                  </h3>
                  {currentUser && (
                    <button
                      type="button"
                      onClick={() => setUseCustomAddress((v) => !v)}
                      className="text-xs font-semibold text-[#E11D48] dark:text-[#FB7185] hover:underline cursor-pointer"
                    >
                      {useCustomAddress ? 'Use Saved Address' : 'Enter New Address'}
                    </button>
                  )}
                </div>

                {!useCustomAddress && currentUser ? (
                  <div className="p-3.5 rounded-xl border border-[#E4E7EC] dark:border-[#232B38] bg-[#F7F8FA] dark:bg-[#1D2430] flex items-start gap-2.5 text-sm">
                    <MapPin className="w-4 h-4 text-[#E11D48] dark:text-[#FB7185] mt-0.5 shrink-0" />
                    <div>
                      <p className="font-medium text-[#101828] dark:text-[#F2F4F7]">
                        {currentUser.activeAddress}
                      </p>
                      <p className="text-xs text-zinc-500 dark:text-[#98A2B3] mt-0.5">
                        {currentUser.name} · {currentUser.phone}
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {!currentUser && (
                      <div className="grid grid-cols-2 gap-3">
                        <input
                          type="text"
                          required
                          value={contactName}
                          onChange={(e) => setContactName(e.target.value)}
                          placeholder="Full Name"
                          className={inputClass}
                        />
                        <input
                          type="tel"
                          required
                          value={contactPhone}
                          onChange={(e) => setContactPhone(e.target.value)}
                          placeholder="Phone Number"
                          className={inputClass}
                        />
                      </div>
                    )}
                    <input
                      type="text"
                      required
                      value={customAddress}
                      onChange={(e) => setCustomAddress(e.target.value)}
                      placeholder="House/flat no, street, locality, Bengaluru PIN..."
                      className={`${inputClass} w-full`}
                    />
                  </div>
                )}
              </div>

              {/* Payment Mode Switch */}
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-[#101828] dark:text-[#F2F4F7]">
                  Payment Method
                </h3>
                <div className="grid grid-cols-2 gap-2 p-1 bg-[#EAECF0] dark:bg-[#1D2430] rounded-lg">
                  <button
                    type="button"
                    onClick={() => setPaymentMode('online')}
                    className={`py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                      paymentMode === 'online'
                        ? 'bg-white dark:bg-[#FB7185] text-[#101828] dark:text-[#0C0F14] shadow-xs'
                        : 'text-zinc-600 dark:text-[#98A2B3]'
                    }`}
                  >
                    Online Payment
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMode('offline')}
                    className={`py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                      paymentMode === 'offline'
                        ? 'bg-white dark:bg-[#FB7185] text-[#101828] dark:text-[#0C0F14] shadow-xs'
                        : 'text-zinc-600 dark:text-[#98A2B3]'
                    }`}
                  >
                    Offline (Cash on Delivery)
                  </button>
                </div>

                {paymentMode === 'online' ? (
                  <div className="space-y-3">
                    <div className="grid grid-cols-3 gap-2">
                      {(
                        [
                          { id: 'UPI', label: 'UPI', icon: Smartphone },
                          { id: 'Credit/Debit Card', label: 'Card', icon: CreditCard },
                          { id: 'Digital Wallet', label: 'Wallet', icon: Wallet },
                        ] as const
                      ).map(({ id, label, icon: Icon }) => {
                        const active = paymentMethod === id;
                        return (
                          <button
                            key={id}
                            type="button"
                            onClick={() => setPaymentMethod(id)}
                            className={`p-3 rounded-xl border text-xs font-semibold flex flex-col items-center gap-1.5 cursor-pointer transition-colors ${
                              active
                                ? 'border-[#E11D48] dark:border-[#FB7185] bg-[#E11D48]/5 dark:bg-[#FB7185]/10 text-[#101828] dark:text-white'
                                : 'border-[#E4E7EC] dark:border-[#232B38] text-zinc-600 dark:text-[#98A2B3]'
                            }`}
                          >
                            <Icon className="w-4 h-4" />
                            <span>{label}</span>
                          </button>
                        );
                      })}
                    </div>

                    {paymentMethod === 'UPI' && (
                      <div>
                        <label className="block text-xs font-medium text-zinc-600 dark:text-[#98A2B3] mb-1">
                          UPI ID
                        </label>
                        <input
                          type="text"
                          required
                          value={upiId}
                          onChange={(e) => setUpiId(e.target.value)}
                          placeholder="name@okbank"
                          className={`${inputClass} w-full font-mono`}
                        />
                      </div>
                    )}

                    {paymentMethod === 'Credit/Debit Card' && (
                      <div className="space-y-2.5">
                        <input
                          type="text"
                          required
                          value={cardNumber}
                          onChange={(e) => setCardNumber(e.target.value)}
                          placeholder="Card number"
                          className={`${inputClass} w-full font-mono`}
                        />
                        <div className="grid grid-cols-2 gap-2.5">
                          <input
                            type="text"
                            defaultValue="09/29"
                            placeholder="MM/YY"
                            className={`${inputClass} font-mono`}
                          />
                          <input
                            type="password"
                            defaultValue="412"
                            placeholder="CVV"
                            className={`${inputClass} font-mono`}
                          />
                        </div>
                      </div>
                    )}

                    {paymentMethod === 'Digital Wallet' && (
                      <div className="p-3 rounded-lg border border-[#E4E7EC] dark:border-[#232B38] bg-[#F7F8FA] dark:bg-[#1D2430] text-xs text-zinc-600 dark:text-[#98A2B3]">
                        Instant one-tap verification via Savora Wallet / Google Pay / PhonePe.
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="p-4 rounded-xl border border-[#E4E7EC] dark:border-[#232B38] bg-[#F7F8FA] dark:bg-[#1D2430] space-y-2">
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#101828] dark:text-[#F2F4F7]">
                      <Banknote className="w-4 h-4 text-[#E11D48] dark:text-[#FB7185]" />
                      <span>Cash on Delivery Verification</span>
                    </div>
                    <p className="text-xs text-zinc-600 dark:text-[#98A2B3] leading-relaxed">
                      Pay <strong className="tabular-nums">₹{totalAmount.toFixed(2)}</strong> in cash or courier UPI QR upon doorstep arrival. Phone verification:{' '}
                      <span className="font-mono">{currentUser?.phone || contactPhone}</span>.
                    </p>
                  </div>
                )}
              </div>
            </div>

            <div className="p-6 border-t border-[#E4E7EC] dark:border-[#232B38] bg-[#F7F8FA] dark:bg-[#11151D] flex items-center gap-3">
              <button
                type="button"
                onClick={() => setStep('cart')}
                className="px-4 py-3 rounded-lg border border-[#E4E7EC] dark:border-[#232B38] bg-white dark:bg-[#151B24] text-sm font-semibold text-[#101828] dark:text-[#F2F4F7] hover:bg-zinc-100 dark:hover:bg-[#1D2430] cursor-pointer"
              >
                Back
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="flex-1 py-3 rounded-lg bg-[#E11D48] hover:bg-[#BE123C] dark:bg-[#FB7185] dark:hover:bg-[#F43F5E] text-white dark:text-[#0C0F14] text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50 tabular-nums"
              >
                {submitting
                  ? 'Processing Order...'
                  : `Place Order · ₹${totalAmount.toFixed(2)}`}
              </button>
            </div>
          </form>
        )}

        {/* Step 3: Order Confirmation */}
        {step === 'confirmed' && confirmedOrder && (
          <div className="flex-1 p-6 overflow-y-auto flex flex-col justify-between gap-6">
            <div className="space-y-5">
              <div className="p-5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-900 space-y-2">
                <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-300 font-semibold text-base">
                  <CheckCircle2 className="w-5 h-5" />
                  <span>Order {confirmedOrder.orderId} Confirmed</span>
                </div>
                <p className="text-sm text-emerald-900/80 dark:text-emerald-200/80">
                  Sent to <strong>{confirmedOrder.restaurantName}</strong>. Estimated arrival in{' '}
                  <strong className="tabular-nums">{confirmedOrder.estimatedMinutes} min</strong>.
                </p>
              </div>

              <div className="border border-[#E4E7EC] dark:border-[#232B38] rounded-xl divide-y divide-[#E4E7EC] dark:divide-[#232B38] text-sm">
                <div className="p-4 flex justify-between">
                  <span className="text-zinc-500 dark:text-[#98A2B3]">Payment Reference</span>
                  <span className="font-mono font-medium text-[#101828] dark:text-[#F2F4F7]">
                    {confirmedOrder.paymentId} · {confirmedOrder.paymentStatus}
                  </span>
                </div>
                <div className="p-4 flex justify-between">
                  <span className="text-zinc-500 dark:text-[#98A2B3]">Method</span>
                  <span className="font-medium text-[#101828] dark:text-[#F2F4F7]">
                    {confirmedOrder.paymentMethod}
                  </span>
                </div>
                <div className="p-4 flex justify-between">
                  <span className="text-zinc-500 dark:text-[#98A2B3]">Total Paid</span>
                  <span className="font-bold text-[#101828] dark:text-[#F2F4F7] tabular-nums">
                    ₹{confirmedOrder.totalAmount.toFixed(2)}
                  </span>
                </div>
                <div className="p-4">
                  <span className="text-zinc-500 dark:text-[#98A2B3] block text-xs mb-1">
                    Delivery Address
                  </span>
                  <span className="font-medium text-[#101828] dark:text-[#F2F4F7]">
                    {confirmedOrder.deliveryAddress}
                  </span>
                </div>
              </div>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => {
                  const id = confirmedOrder.orderId;
                  resetAndClose();
                  onTrackOrder(id);
                }}
                className="w-full py-3 rounded-lg bg-[#161B26] hover:bg-[#232B38] dark:bg-[#FB7185] dark:hover:bg-[#F43F5E] text-white dark:text-[#0C0F14] text-sm font-semibold cursor-pointer"
              >
                Track Live Order Status
              </button>
              <button
                type="button"
                onClick={resetAndClose}
                className="w-full py-2.5 rounded-lg border border-[#E4E7EC] dark:border-[#232B38] text-sm font-medium text-zinc-700 dark:text-[#CBD5E1] hover:bg-zinc-50 dark:hover:bg-[#1D2430] cursor-pointer"
              >
                Continue Browsing
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
