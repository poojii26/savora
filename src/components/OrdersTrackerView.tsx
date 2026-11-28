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
      return 'text-emerald-700 bg-emerald-50 border-emerald-200';
    case 'Cancelled':
    case 'Rejected':
      return 'text-red-700 bg-red-50 border-red-200';
    case 'Out for Delivery':
    case 'Dispatched':
      return 'text-amber-800 bg-amber-50 border-amber-200';
    default:
      return 'text-[#111315] bg-zinc-100 border-zinc-200';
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
  const [filterScope, setFilterScope] = useState<'mine' | 'all'>('mine');
  const [cancelReason, setCancelReason] = useState('Changed delivery plan');
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const visibleOrders = useMemo(() => {
    if (filterScope === 'all' || !currentUser || currentUser.role === 'admin') {
      return orders;
    }
    const mine = orders.filter((o) => o.customerId === currentUser.id);
    return mine.length > 0 ? mine : orders;
  }, [orders, filterScope, currentUser]);

  const activeOrder = useMemo(() => {
    if (focusedOrderId) {
      const found = orders.find((o) => o.orderId === focusedOrderId);
      if (found) return found;
    }
    return visibleOrders[0] || null;
  }, [focusedOrderId, orders, visibleOrders]);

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
          <h1 className="font-display text-3xl font-bold text-[#111315]">
            Live Order Tracking & History
          </h1>
          <p className="text-sm text-zinc-600 mt-1">
            Monitor active kitchen dispatch, manage cancellations before dispatch, and rate delivered meals.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#E7ECE8] rounded-lg">
          <button
            type="button"
            onClick={() => setFilterScope('mine')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md cursor-pointer transition-colors ${
              filterScope === 'mine' ? 'bg-[#0D241E] text-white' : 'text-zinc-700'
            }`}
          >
            My Orders
          </button>
          <button
            type="button"
            onClick={() => setFilterScope('all')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md cursor-pointer transition-colors ${
              filterScope === 'all' ? 'bg-[#0D241E] text-white' : 'text-zinc-700'
            }`}
          >
            All Platform Orders ({orders.length})
          </button>
        </div>
      </div>

      {visibleOrders.length === 0 ? (
        <div className="bg-white border border-zinc-200 rounded-xl p-12 text-center">
          <p className="font-display text-xl font-semibold text-[#111315]">No orders placed yet</p>
          <p className="text-sm text-zinc-500 mt-1">
            Add dishes from the Menu to place and track your first live order.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Orders List (FR11) */}
          <div className="lg:col-span-5 bg-white border border-zinc-200 rounded-xl divide-y divide-zinc-200 overflow-hidden">
            {visibleOrders.map((order) => {
              const selected = activeOrder?.orderId === order.orderId;
              return (
                <button
                  key={order.orderId}
                  type="button"
                  onClick={() => onSelectOrder(order.orderId)}
                  className={`w-full text-left p-4 transition-colors cursor-pointer ${
                    selected ? 'bg-zinc-50' : 'hover:bg-zinc-50/70'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-[#111315]">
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
                  <p className="text-sm font-semibold text-[#111315] mt-1.5">
                    {order.restaurantName}
                  </p>
                  <div className="mt-1 flex items-center justify-between text-xs text-zinc-500 tabular-nums">
                    <span>
                      {order.items.reduce((s, i) => s + i.quantity, 0)} items ·{' '}
                      {order.paymentMethod}
                    </span>
                    <span className="font-semibold text-[#111315]">
                      ₹{order.totalAmount.toFixed(2)}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right Column: Live Tracker & Actions (FR9, FR10, FR12) */}
          {activeOrder && (
            <div className="lg:col-span-7 bg-white border border-zinc-200 rounded-xl p-6 space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-zinc-200">
                <div>
                  <div className="flex items-center gap-2.5 text-xs text-zinc-500">
                    <span className="font-mono font-semibold text-[#111315]">
                      {activeOrder.orderId}
                    </span>
                    <span>·</span>
                    <span className="tabular-nums">
                      {new Date(activeOrder.orderDate).toLocaleString()}
                    </span>
                  </div>
                  <h2 className="font-display text-2xl font-bold text-[#111315] mt-1">
                    {activeOrder.restaurantName}
                  </h2>
                  <p className="text-xs text-zinc-500 mt-1 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#E84A27]" />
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
                      <p className="text-xs text-zinc-600 mt-1.5 tabular-nums flex items-center justify-end gap-1">
                        <Clock className="w-3.5 h-3.5 text-[#E84A27]" />
                        <span>ETA ~{activeOrder.estimatedMinutes} min</span>
                      </p>
                    )}
                </div>
              </div>

              {/* Interactive SVG Delivery Progress Track */}
              {activeOrder.status !== 'Cancelled' && activeOrder.status !== 'Rejected' ? (
                <div className="p-5 rounded-xl bg-[#0D241E] text-white border border-emerald-950 space-y-4">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="inline-flex items-center gap-1.5 text-[#F59E0B]">
                      <Truck className="w-4 h-4" />
                      Live Delivery Stage
                    </span>
                    <span className="tabular-nums text-[#C4D3CD]">{progressPercent}% complete</span>
                  </div>

                  {/* Visual Route SVG */}
                  <svg viewBox="0 0 600 48" className="w-full h-12" aria-label="Order progress route">
                    <line
                      x1="28"
                      y1="24"
                      x2="572"
                      y2="24"
                      stroke="#1F4238"
                      strokeWidth="4"
                      strokeLinecap="round"
                    />
                    <line
                      x1="28"
                      y1="24"
                      x2={28 + ((572 - 28) * progressPercent) / 100}
                      y2="24"
                      stroke="#F59E0B"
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
                            fill={reached ? '#F59E0B' : '#0D241E'}
                            stroke={reached ? '#F59E0B' : '#2C594D'}
                            strokeWidth="2.5"
                          />
                          {reached && (
                            <circle cx={cx} cy="24" r="3" fill="#0D241E" />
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
                          className={reached ? 'text-white font-semibold' : 'text-[#7B958C]'}
                        >
                          {st}
                        </span>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="p-4 rounded-xl bg-red-50 border border-red-200 flex items-start gap-3 text-sm text-red-800">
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
                <h3 className="text-sm font-semibold text-[#111315]">Itemized Summary</h3>
                <div className="border border-zinc-200 rounded-xl divide-y divide-zinc-200 text-sm">
                  {activeOrder.items.map((item, i) => (
                    <div key={`${item.itemId}-${i}`} className="p-3.5 flex items-center justify-between gap-4">
                      <div>
                        <p className="font-medium text-[#111315]">
                          {item.quantity} × {item.name}
                        </p>
                        {item.kitchenNote && (
                          <p className="text-xs text-zinc-500 mt-0.5">Note: {item.kitchenNote}</p>
                        )}
                      </div>
                      <span className="font-medium text-[#111315] tabular-nums">
                        ₹{(item.price * item.quantity).toFixed(2)}
                      </span>
                    </div>
                  ))}
                  <div className="p-3.5 bg-zinc-50 flex flex-wrap items-center justify-between gap-3 text-xs text-zinc-600 tabular-nums">
                    <div className="flex flex-wrap items-center gap-3">
                      <span>
                        Payment: <strong className="text-[#111315]">{activeOrder.paymentMethod}</strong> (
                        {activeOrder.paymentStatus})
                      </span>
                      {activeOrder.ecoDelivery && (
                        <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                          <Leaf className="w-3.5 h-3.5" />
                          Eco-Courier
                        </span>
                      )}
                      {activeOrder.groupOrder.enabled && (
                        <span className="inline-flex items-center gap-1 text-[#111315] font-medium">
                          <Users className="w-3.5 h-3.5" />
                          Split ({activeOrder.groupOrder.members.length})
                        </span>
                      )}
                    </div>
                    <span className="text-sm font-bold text-[#111315]">
                      Total: ₹{activeOrder.totalAmount.toFixed(2)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Event Timeline */}
              <div className="space-y-2.5">
                <h3 className="text-sm font-semibold text-[#111315]">Status Log</h3>
                <div className="border border-zinc-200 rounded-xl divide-y divide-zinc-100">
                  {activeOrder.timeline.map((entry, idx) => (
                    <div key={idx} className="px-4 py-2.5 flex items-center justify-between gap-4 text-xs">
                      <div className="flex items-center gap-2.5">
                        <Package className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                        <span className="font-semibold text-[#111315]">{entry.status}</span>
                        <span className="text-zinc-600">{entry.note}</span>
                      </div>
                      <span className="font-mono text-zinc-400 shrink-0 tabular-nums">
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
                  <div className="pt-3 border-t border-zinc-200">
                    {isCancellable(activeOrder.status) ? (
                      !showCancelConfirm ? (
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <p className="text-xs text-zinc-500">
                            Free cancellation available before kitchen dispatch.
                          </p>
                          <button
                            type="button"
                            onClick={() => setShowCancelConfirm(true)}
                            className="px-4 py-2 rounded-lg border border-red-200 text-red-700 hover:bg-red-50 text-xs font-semibold cursor-pointer"
                          >
                            Cancel Order
                          </button>
                        </div>
                      ) : (
                        <div className="p-4 rounded-xl bg-red-50/70 border border-red-200 space-y-3">
                          <p className="text-xs font-semibold text-red-900">
                            Confirm Order Cancellation ({activeOrder.orderId})
                          </p>
                          <select
                            value={cancelReason}
                            onChange={(e) => setCancelReason(e.target.value)}
                            className="w-full px-3 py-2 text-xs bg-white border border-red-200 rounded-lg"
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
                              className="px-3 py-1.5 text-xs font-medium text-zinc-700 bg-white border border-zinc-200 rounded-lg cursor-pointer"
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
                      <div className="flex items-center gap-2 text-xs text-zinc-500">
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
                <div className="pt-4 border-t border-zinc-200">
                  {activeOrder.reviewed ? (
                    <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>Thank you! Your dish rating & feedback has been published.</span>
                    </div>
                  ) : (
                    <form
                      onSubmit={handleReviewSubmit}
                      className="p-4 rounded-xl bg-zinc-50 border border-zinc-200 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2 text-sm font-semibold text-[#111315]">
                          <MessageSquarePlus className="w-4 h-4 text-[#E84A27]" />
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
                                    : 'text-zinc-300'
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
                        className="w-full px-3 py-2 text-sm bg-white border border-zinc-200 rounded-lg focus:outline-none focus:border-[#111315]"
                      />
                      <div className="flex justify-end">
                        <button
                          type="submit"
                          disabled={submittingReview}
                          className="px-4 py-2 rounded-lg bg-[#111315] hover:bg-zinc-800 text-white text-xs font-semibold cursor-pointer"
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
