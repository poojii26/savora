import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Leaf,
  MapPin,
  MessageSquarePlus,
  Package,
  Star,
  Truck,
  Users,
  XCircle,
} from 'lucide-react';
import { Order, OrderStatus, UserAccount } from '../types';

interface OrdersTrackerViewProps {
  orders: Order[];
  currentUser: UserAccount | null;
  focusedOrderId: string | null;
  onSelectOrder: (orderId: string) => void;
  onCancelOrder: (orderId: string, reason: string) => Promise<void>;
  onSubmitReview: (payload: {
    orderId: string;
    itemId?: string;
    restaurantId: string;
    customerName: string;
    rating: number;
    comment: string;
  }) => Promise<void>;
}

const TRACKING_STEPS: OrderStatus[] = [
  'Confirmed',
  'Preparing',
  'Dispatched',
  'Out for Delivery',
  'Delivered',
];

function statusStyle(status: OrderStatus): string {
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

export const OrdersTrackerView: React.FC<OrdersTrackerViewProps> = ({
  orders,
  currentUser,
  focusedOrderId,
  onSelectOrder,
  onCancelOrder,
  onSubmitReview,
}) => {
  const [cancelReason, setCancelReason] = useState('Changed delivery plan');
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const visibleOrders = useMemo(() => {
    if (!currentUser) return [];
    if (currentUser.role === 'admin') return orders;
    return orders.filter((o) => o.customerId === currentUser.id);
  }, [orders, currentUser]);

  const activeOrder = useMemo(() => {
    if (focusedOrderId) {
      const found = visibleOrders.find((o) => o.orderId === focusedOrderId);
      if (found) return found;
    }
    return visibleOrders[0] || null;
  }, [focusedOrderId, visibleOrders]);

  useEffect(() => {
    setShowCancelConfirm(false);
    setReviewComment('');
    setReviewRating(5);
  }, [activeOrder?.orderId]);

  const isCancellable = (status: OrderStatus) =>
    status === 'Pending' || status === 'Confirmed' || status === 'Preparing';

  const progressIndex = activeOrder
    ? Math.max(0, TRACKING_STEPS.indexOf(activeOrder.status))
    : 0;

  const progressPercent = activeOrder
    ? activeOrder.status === 'Pending'
      ? 10
      : activeOrder.status === 'Cancelled' || activeOrder.status === 'Rejected'
      ? 0
      : Math.round(((progressIndex + 1) / TRACKING_STEPS.length) * 100)
    : 0;

  const handleConfirmCancel = async () => {
    if (!activeOrder) return;
    setCancelling(true);
    try {
      await onCancelOrder(activeOrder.orderId, cancelReason);
      setShowCancelConfirm(false);
    } finally {
      setCancelling(false);
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeOrder || !reviewComment.trim()) return;
    setSubmittingReview(true);
    try {
      await onSubmitReview({
        orderId: activeOrder.orderId,
        itemId: activeOrder.items[0]?.itemId,
        restaurantId: activeOrder.restaurantId,
        customerName: activeOrder.customerName,
        rating: reviewRating,
        comment: reviewComment.trim(),
      });
      setReviewComment('');
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-8 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#101828] dark:text-[#F2F4F7]">
            Live Order Tracking & History
          </h1>
          <p className="text-sm text-zinc-600 dark:text-[#98A2B3] mt-1">
            Monitor active kitchen dispatch, manage cancellations before dispatch, and rate delivered meals.
          </p>
        </div>

        <p className="text-xs font-semibold text-zinc-600 dark:text-[#98A2B3] tabular-nums">
          {currentUser?.role === 'admin' ? 'Orders' : 'My Orders'} ({visibleOrders.length})
        </p>
      </div>

      {visibleOrders.length === 0 ? (
        <div className="bg-white dark:bg-[#151B24] border border-[#E4E7EC] dark:border-[#232B38] rounded-xl p-12 text-center">
          <p className="font-display text-xl font-semibold text-[#101828] dark:text-[#F2F4F7]">
            No orders placed yet
          </p>
          <p className="text-sm text-zinc-500 dark:text-[#98A2B3] mt-1">
            Add dishes from the Menu to place and track your first live order.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Orders List (FR11) */}
          <div className="lg:col-span-5 bg-white dark:bg-[#151B24] border border-[#E4E7EC] dark:border-[#232B38] rounded-xl divide-y divide-zinc-200 dark:divide-[#232B38] overflow-hidden">
            {visibleOrders.map((order) => {
              const selected = activeOrder?.orderId === order.orderId;
              return (
                <button
                  key={order.orderId}
                  type="button"
                  onClick={() => onSelectOrder(order.orderId)}
                  className={`w-full text-left p-4 transition-colors cursor-pointer ${
                    selected
                      ? 'bg-[#F7F8FA] dark:bg-[#1D2430]'
                      : 'hover:bg-zinc-50/70 dark:hover:bg-[#11241E]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-[#101828] dark:text-[#FB7185]">
                      {order.orderId}
                    </span>
                    <span
                      className={`px-2 py-0.5 text-[11px] font-semibold rounded border ${statusStyle(
                        order.status
                      )}`}
                    >
                      {order.status}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-[#101828] dark:text-[#F2F4F7] mt-1.5">
                    {order.restaurantName}
                  </p>
                  <div className="mt-1 flex items-center justify-between text-xs text-zinc-500 dark:text-[#98A2B3] tabular-nums">
                    <span>
                      {order.items.reduce((s, i) => s + i.quantity, 0)} items ·{' '}
                      {order.paymentMethod}
                    </span>
                    <span className="font-semibold text-[#101828] dark:text-[#F2F4F7]">
                      ₹{order.totalAmount.toFixed(2)}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right Column: Live Tracker & Actions (FR9, FR10, FR12) */}
          {activeOrder && (
            <div className="lg:col-span-7 bg-white dark:bg-[#151B24] border border-[#E4E7EC] dark:border-[#232B38] rounded-xl p-6 space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-zinc-200 dark:border-[#232B38]">
                <div>
                  <div className="flex items-center gap-2.5 text-xs text-zinc-500 dark:text-[#98A2B3]">
                    <span className="font-mono font-semibold text-[#101828] dark:text-[#FB7185]">
                      {activeOrder.orderId}
                    </span>
                    <span>·</span>
                    <span className="tabular-nums">
                      {new Date(activeOrder.orderDate).toLocaleString()}
                    </span>
                  </div>
                  <h2 className="font-display text-2xl font-bold text-[#101828] dark:text-[#F2F4F7] mt-1">
                    {activeOrder.restaurantName}
                  </h2>
                  <p className="text-xs text-zinc-500 dark:text-[#98A2B3] mt-1 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#E11D48] dark:text-[#FB7185]" />
                    <span>{activeOrder.deliveryAddress}</span>
                  </p>
                </div>

                <div className="text-right">
                  <span
                    className={`inline-block px-3 py-1 text-xs font-semibold rounded border ${statusStyle(
                      activeOrder.status
                    )}`}
                  >
                    {activeOrder.status}
                  </span>
                  {activeOrder.estimatedMinutes > 0 &&
                    activeOrder.status !== 'Cancelled' &&
                    activeOrder.status !== 'Rejected' && (
                      <p className="text-xs text-zinc-600 dark:text-[#98A2B3] mt-1.5 tabular-nums flex items-center justify-end gap-1">
                        <Clock className="w-3.5 h-3.5 text-[#E11D48] dark:text-[#FB7185]" />
                        <span>ETA ~{activeOrder.estimatedMinutes} min</span>
                      </p>
                    )}
                </div>
              </div>

              {/* Interactive SVG Delivery Progress Track */}
              {activeOrder.status !== 'Cancelled' && activeOrder.status !== 'Rejected' ? (
                <div className="p-5 rounded-xl bg-[#161B26] dark:bg-[#091612] text-white border border-[#232B38] dark:border-[#232B38] space-y-4">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="inline-flex items-center gap-1.5 text-[#FB7185]">
                      <Truck className="w-4 h-4" />
                      Live Delivery Stage
                    </span>
                    <span className="tabular-nums text-[#CBD5E1]">{progressPercent}% complete</span>
                  </div>

                  {/* Visual Route SVG */}
                  <svg viewBox="0 0 600 48" className="w-full h-12" aria-label="Order progress route">
                    <line
                      x1="28"
                      y1="24"
                      x2="572"
                      y2="24"
                      stroke="#232B38"
                      strokeWidth="4"
                      strokeLinecap="round"
                    />
                    <line
                      x1="28"
                      y1="24"
                      x2={28 + ((572 - 28) * progressPercent) / 100}
                      y2="24"
                      stroke="#FB7185"
                      strokeWidth="4"
                      strokeLinecap="round"
                    />
                    {TRACKING_STEPS.map((st, idx) => {
                      const cx = 28 + (idx * (572 - 28)) / (TRACKING_STEPS.length - 1);
                      const reached =
                        activeOrder.status !== 'Pending' && idx <= progressIndex;
                      return (
                        <g key={st}>
                          <circle
                            cx={cx}
                            cy="24"
                            r="9"
                            fill={reached ? '#FB7185' : '#161B26'}
                            stroke={reached ? '#FB7185' : '#333E50'}
                            strokeWidth="2.5"
                          />
                          {reached && (
                            <circle cx={cx} cy="24" r="3" fill="#161B26" />
                          )}
                        </g>
                      );
                    })}
                  </svg>

                  <div className="grid grid-cols-5 gap-1 text-center text-[11px] font-medium">
                    {TRACKING_STEPS.map((st, idx) => {
                      const reached =
                        activeOrder.status !== 'Pending' && idx <= progressIndex;
                      return (
                        <span
                          key={st}
                          className={reached ? 'text-white font-semibold' : 'text-[#828C9E]'}
                        >
                          {st}
                        </span>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 flex items-start gap-3 text-sm text-red-800 dark:text-red-300">
                  <XCircle className="w-5 h-5 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold">Order {activeOrder.status}</p>
                    <p className="text-xs mt-0.5">
                      {activeOrder.cancelReason || 'Order was closed.'} · Payment status:{' '}
                      <strong>{activeOrder.paymentStatus}</strong>
                    </p>
                  </div>
                </div>
              )}

              {/* Order Items & Receipt */}
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-[#101828] dark:text-[#F2F4F7]">Itemized Summary</h3>
                <div className="border border-zinc-200 dark:border-[#232B38] rounded-xl divide-y divide-zinc-200 dark:divide-[#232B38] text-sm">
                  {activeOrder.items.map((item, i) => (
                    <div key={`${item.itemId}-${i}`} className="p-3.5 flex items-center justify-between gap-4">
                      <div>
                        <p className="font-medium text-[#101828] dark:text-[#F2F4F7]">
                          {item.quantity} × {item.name}
                        </p>
                        {item.kitchenNote && (
                          <p className="text-xs text-zinc-500 dark:text-[#98A2B3] mt-0.5">Note: {item.kitchenNote}</p>
                        )}
                      </div>
                      <span className="font-medium text-[#101828] dark:text-[#F2F4F7] tabular-nums">
                        ₹{(item.price * item.quantity).toFixed(2)}
                      </span>
                    </div>
                  ))}
                  <div className="p-3.5 bg-zinc-50 dark:bg-[#1D2430] flex flex-wrap items-center justify-between gap-3 text-xs text-zinc-600 dark:text-[#98A2B3] tabular-nums">
                    <div className="flex flex-wrap items-center gap-3">
                      <span>
                        Payment: <strong className="text-[#101828] dark:text-[#F2F4F7]">{activeOrder.paymentMethod}</strong> (
                        {activeOrder.paymentStatus})
                      </span>
                      {activeOrder.ecoDelivery && (
                        <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-medium">
                          <Leaf className="w-3.5 h-3.5" />
                          Eco-Courier
                        </span>
                      )}
                      {activeOrder.groupOrder.enabled && (
                        <span className="inline-flex items-center gap-1 text-[#101828] dark:text-[#F2F4F7] font-medium">
                          <Users className="w-3.5 h-3.5" />
                          Split ({activeOrder.groupOrder.members.length})
                        </span>
                      )}
                    </div>
                    <span className="text-sm font-bold text-[#101828] dark:text-[#FB7185]">
                      Total: ₹{activeOrder.totalAmount.toFixed(2)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Event Timeline */}
              <div className="space-y-2.5">
                <h3 className="text-sm font-semibold text-[#101828] dark:text-[#F2F4F7]">Status Log</h3>
                <div className="border border-zinc-200 dark:border-[#232B38] rounded-xl divide-y divide-zinc-100 dark:divide-[#232B38]">
                  {activeOrder.timeline.map((entry, idx) => (
                    <div key={idx} className="px-4 py-2.5 flex items-center justify-between gap-4 text-xs">
                      <div className="flex items-center gap-2.5">
                        <Package className="w-3.5 h-3.5 text-zinc-400 dark:text-[#828C9E] shrink-0" />
                        <span className="font-semibold text-[#101828] dark:text-[#F2F4F7]">{entry.status}</span>
                        <span className="text-zinc-600 dark:text-[#98A2B3]">{entry.note}</span>
                      </div>
                      <span className="font-mono text-zinc-400 dark:text-[#828C9E] shrink-0 tabular-nums">
                        {entry.timestamp}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Cancellation Policy & Control (FR10) */}
              {activeOrder.status !== 'Cancelled' &&
                activeOrder.status !== 'Rejected' &&
                activeOrder.status !== 'Delivered' && (
                  <div className="pt-3 border-t border-zinc-200 dark:border-[#232B38]">
                    {isCancellable(activeOrder.status) ? (
                      !showCancelConfirm ? (
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <p className="text-xs text-zinc-500 dark:text-[#98A2B3]">
                            Free cancellation available before kitchen dispatch.
                          </p>
                          <button
                            type="button"
                            onClick={() => setShowCancelConfirm(true)}
                            className="px-4 py-2 rounded-lg border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-950/50 text-xs font-semibold cursor-pointer"
                          >
                            Cancel Order
                          </button>
                        </div>
                      ) : (
                        <div className="p-4 rounded-xl bg-red-50/70 dark:bg-red-950/40 border border-red-200 dark:border-red-900 space-y-3">
                          <p className="text-xs font-semibold text-red-900 dark:text-red-200">
                            Confirm Order Cancellation ({activeOrder.orderId})
                          </p>
                          <select
                            value={cancelReason}
                            onChange={(e) => setCancelReason(e.target.value)}
                            className="w-full px-3 py-2 text-xs bg-white dark:bg-[#11151D] border border-red-200 dark:border-red-900 text-[#101828] dark:text-[#F2F4F7] rounded-lg"
                          >
                            <option value="Changed delivery plan">Changed delivery plan</option>
                            <option value="Ordered wrong dish or quantity">
                              Ordered wrong dish or quantity
                            </option>
                            <option value="Wait time is longer than expected">
                              Wait time is longer than expected
                            </option>
                          </select>
                          <div className="flex items-center gap-2 justify-end">
                            <button
                              type="button"
                              onClick={() => setShowCancelConfirm(false)}
                              className="px-3 py-1.5 text-xs font-medium text-zinc-700 dark:text-[#98A2B3] bg-white dark:bg-[#151B24] border border-zinc-200 dark:border-[#232B38] rounded-lg cursor-pointer"
                            >
                              Keep Order
                            </button>
                            <button
                              type="button"
                              disabled={cancelling}
                              onClick={handleConfirmCancel}
                              className="px-3.5 py-1.5 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg cursor-pointer"
                            >
                              {cancelling ? 'Cancelling...' : 'Confirm Cancellation'}
                            </button>
                          </div>
                        </div>
                      )
                    ) : (
                      <div className="flex items-center gap-2 text-xs text-zinc-500 dark:text-[#98A2B3]">
                        <AlertCircle className="w-4 h-4 shrink-0" />
                        <span>
                          Cancellation policy: This order has already been dispatched and can no longer be cancelled online.
                        </span>
                      </div>
                    )}
                  </div>
                )}

              {/* Feedback & Rating for Delivered Orders (FR12 + Activity Diagram) */}
              {activeOrder.status === 'Delivered' && (
                <div className="pt-4 border-t border-zinc-200 dark:border-[#232B38]">
                  {activeOrder.reviewed ? (
                    <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-900 text-xs text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>Thank you! Your dish rating & feedback has been published.</span>
                    </div>
                  ) : (
                    <form
                      onSubmit={handleReviewSubmit}
                      className="p-4 rounded-xl bg-zinc-50 dark:bg-[#1D2430] border border-zinc-200 dark:border-[#232B38] space-y-3"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2 text-sm font-semibold text-[#101828] dark:text-[#F2F4F7]">
                          <MessageSquarePlus className="w-4 h-4 text-[#E11D48] dark:text-[#FB7185]" />
                          <span>Rate Your Food & Delivery</span>
                        </div>
                        <div className="flex items-center gap-1">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <button
                              key={star}
                              type="button"
                              onClick={() => setReviewRating(star)}
                              aria-label={`Rate ${star} stars`}
                              className="p-1 cursor-pointer"
                            >
                              <Star
                                className={`w-4 h-4 ${
                                  star <= reviewRating
                                    ? 'fill-amber-400 text-amber-400'
                                    : 'text-zinc-300 dark:text-zinc-600'
                                }`}
                              />
                            </button>
                          ))}
                        </div>
                      </div>
                      <textarea
                        rows={2}
                        required
                        value={reviewComment}
                        onChange={(e) => setReviewComment(e.target.value)}
                        placeholder="Share feedback on flavor, packaging, and courier arrival..."
                        className="w-full px-3 py-2 text-sm bg-white dark:bg-[#11151D] border border-zinc-200 dark:border-[#232B38] text-[#101828] dark:text-[#F2F4F7] rounded-lg focus:outline-none focus:border-[#161B26] dark:focus:border-[#FB7185]"
                      />
                      <div className="flex justify-end">
                        <button
                          type="submit"
                          disabled={submittingReview}
                          className="px-4 py-2 rounded-lg bg-[#161B26] hover:bg-[#232B38] dark:bg-[#FB7185] dark:hover:bg-[#F43F5E] text-white dark:text-[#0C0F14] text-xs font-semibold cursor-pointer"
                        >
                          {submittingReview ? 'Submitting...' : 'Submit Feedback'}
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
