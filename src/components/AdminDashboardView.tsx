import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  Download,
  FileSpreadsheet,
  LayoutDashboard,
  MapPin,
  Plus,
  Search,
  ShieldAlert,
  Store,
  Truck,
  Users,
  X,
} from 'lucide-react';
import {
  ActiveWorkspace,
  Order,
  OrderStatus,
  Restaurant,
  UserAccount,
} from '../types';

interface AdminDashboardViewProps {
  orders: Order[];
  restaurants: Restaurant[];
  users: UserAccount[];
  currentUser?: UserAccount | null;
  onSwitchToAdmin?: () => Promise<void>;
  onUpdateOrderStatus: (orderId: string, status: OrderStatus, note?: string) => Promise<void>;
  onAddRestaurant: (payload: Partial<Restaurant>) => Promise<void>;
  onUpdateRestaurant: (id: string, patch: Partial<Restaurant>) => Promise<void>;
  onUpdateUser: (id: string, patch: Partial<UserAccount>) => Promise<void>;
  onNavigate?: (workspace: ActiveWorkspace) => void;
}

type AdminSection = 'overview' | 'tracking' | 'restaurants' | 'accounts' | 'reports';

const ALL_STATUSES: ('All' | OrderStatus)[] = [
  'All',
  'Pending',
  'Confirmed',
  'Preparing',
  'Dispatched',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
  'Rejected',
];

function downloadCsv(filename: string, headers: string[], rows: (string | number)[][]) {
  const escape = (val: string | number) => {
    const str = String(val ?? '');
    return str.includes(',') || str.includes('"') || str.includes('\n')
      ? `"${str.replace(/"/g, '""')}"`
      : str;
  };
  const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function statusBadgeClass(status: OrderStatus): string {
  switch (status) {
    case 'Delivered':
      return 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-900';
    case 'Cancelled':
    case 'Rejected':
      return 'bg-red-50 dark:bg-red-950/60 text-red-700 dark:text-red-300 border-red-200 dark:border-red-900';
    case 'Out for Delivery':
    case 'Dispatched':
      return 'bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-900';
    default:
      return 'bg-zinc-100 dark:bg-[#1D2430] text-[#101828] dark:text-[#F2F4F7] border-zinc-200 dark:border-[#232B38]';
  }
}

export const AdminDashboardView: React.FC<AdminDashboardViewProps> = ({
  orders,
  restaurants,
  users,
  currentUser,
  onSwitchToAdmin,
  onUpdateOrderStatus,
  onAddRestaurant,
  onUpdateRestaurant,
  onUpdateUser,
  onNavigate,
}) => {
  const [section, setSection] = useState<AdminSection>('tracking');
  const [orderSearch, setOrderSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | OrderStatus>('All');
  const [restFilter, setRestFilter] = useState<string>('ALL');
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(
    orders[0]?.orderId || null
  );

  // Add Restaurant Modal
  const [showAddRest, setShowAddRest] = useState(false);
  const [restName, setRestName] = useState('');
  const [restLocation, setRestLocation] = useState('');
  const [restCuisine, setRestCuisine] = useState('');
  const [restFee, setRestFee] = useState('35');
  const [restPrep, setRestPrep] = useState('20');
  const [switchingAdmin, setSwitchingAdmin] = useState(false);

  const isAdmin = currentUser?.role === 'admin';

  const kpis = useMemo(() => {
    const validOrders = orders.filter(
      (o) => o.status !== 'Cancelled' && o.status !== 'Rejected'
    );
    const grossRevenue = validOrders.reduce((s, o) => s + o.totalAmount, 0);
    const activeOrders = orders.filter((o) =>
      ['Pending', 'Confirmed', 'Preparing', 'Dispatched', 'Out for Delivery'].includes(
        o.status
      )
    ).length;
    const deliveredCount = orders.filter((o) => o.status === 'Delivered').length;
    const rescueMeals = validOrders.reduce(
      (sum, o) =>
        sum +
        o.items.filter((i) => i.name.toLowerCase().includes('rescue')).reduce((a, b) => a + b.quantity, 0),
      0
    );
    return {
      grossRevenue,
      activeOrders,
      deliveredCount,
      rescueMeals: rescueMeals + 14,
    };
  }, [orders]);

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return orders.filter((o) => {
      if (statusFilter !== 'All' && o.status !== statusFilter) return false;
      if (restFilter !== 'ALL' && o.restaurantId !== restFilter) return false;
      if (q) {
        const hay = `${o.orderId} ${o.customerName} ${o.restaurantName} ${o.paymentMethod}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [orders, orderSearch, statusFilter, restFilter]);

  const inspectedOrder = useMemo(
    () => orders.find((o) => o.orderId === selectedOrderId) || filteredOrders[0] || null,
    [orders, selectedOrderId, filteredOrders]
  );

  const restaurantSales = useMemo(() => {
    return restaurants.map((r) => {
      const rOrders = orders.filter(
        (o) => o.restaurantId === r.id && o.status !== 'Cancelled' && o.status !== 'Rejected'
      );
      const revenue = rOrders.reduce((s, o) => s + o.totalAmount, 0);
      return {
        ...r,
        orderCount: rOrders.length,
        revenue,
      };
    });
  }, [restaurants, orders]);

  const paymentBreakdown = useMemo(() => {
    const methods = ['UPI', 'Credit/Debit Card', 'Digital Wallet', 'Cash on Delivery'] as const;
    return methods.map((m) => {
      const matching = orders.filter((o) => o.paymentMethod === m);
      return {
        method: m,
        count: matching.length,
        amount: matching.reduce((s, o) => s + o.totalAmount, 0),
      };
    });
  }, [orders]);

  const weeklyChartSeries = useMemo(() => {
    const base = [
      { day: 'Sat', total: 14200 },
      { day: 'Sun', total: 18650 },
      { day: 'Mon', total: 11840 },
      { day: 'Tue', total: 13920 },
      { day: 'Wed', total: 16480 },
      { day: 'Thu', total: 19240 },
      { day: 'Fri', total: Math.max(15000, Math.round(kpis.grossRevenue * 4.5)) },
    ];
    const maxVal = Math.max(...base.map((b) => b.total), 1);
    return base.map((b) => ({ ...b, pct: Math.round((b.total / maxVal) * 100) }));
  }, [kpis.grossRevenue]);

  const handleCreateRestaurant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!restName.trim()) return;
    await onAddRestaurant({
      name: restName.trim(),
      location: restLocation.trim() || 'Koramangala 5th Block · 1.5 km',
      cuisine: restCuisine.trim() || 'Contemporary Indian Kitchen',
      deliveryFee: Number(restFee) || 35,
      prepTimeMinutes: Number(restPrep) || 20,
      isOpen: true,
      ecoCertified: true,
    });
    setRestName('');
    setRestLocation('');
    setRestCuisine('');
    setShowAddRest(false);
  };

  const handleSwitchAdmin = async () => {
    if (!onSwitchToAdmin) return;
    setSwitchingAdmin(true);
    try {
      await onSwitchToAdmin();
    } finally {
      setSwitchingAdmin(false);
    }
  };

  const sidebarLinks: { id: AdminSection; label: string; icon: React.ElementType }[] = [
    { id: 'tracking', label: 'Order Tracking', icon: Truck },
    { id: 'overview', label: 'Sales & Analytics', icon: LayoutDashboard },
    { id: 'restaurants', label: 'Restaurants', icon: Store },
    { id: 'accounts', label: 'Users & Accounts', icon: Users },
    { id: 'reports', label: 'Reports & Exports', icon: FileSpreadsheet },
  ];

  const exportOrdersReport = () => {
    downloadCsv(
      'savora-bengaluru-orders-report.csv',
      ['Order ID', 'Date', 'Customer', 'Restaurant', 'Status', 'Payment Method', 'Payment Status', 'Total (INR)', 'Delivery Address'],
      orders.map((o) => [
        o.orderId,
        o.orderDate,
        o.customerName,
        o.restaurantName,
        o.status,
        o.paymentMethod,
        o.paymentStatus,
        o.totalAmount.toFixed(2),
        o.deliveryAddress,
      ])
    );
  };

  const exportRestaurantSales = () => {
    downloadCsv(
      'savora-bengaluru-restaurant-sales.csv',
      ['Restaurant ID', 'Name', 'Cuisine', 'Rating', 'Orders', 'Revenue (INR)', 'Status'],
      restaurantSales.map((r) => [
        r.id,
        r.name,
        r.cuisine,
        r.rating,
        r.orderCount,
        r.revenue.toFixed(2),
        r.isOpen ? 'Open' : 'Closed',
      ])
    );
  };

  const exportPaymentsLedger = () => {
    downloadCsv(
      'savora-bengaluru-payments-ledger.csv',
      ['Payment ID', 'Order ID', 'Customer', 'Method', 'Status', 'Subtotal (INR)', 'Discount (INR)', 'Total (INR)'],
      orders.map((o) => [
        o.paymentId,
        o.orderId,
        o.customerName,
        o.paymentMethod,
        o.paymentStatus,
        o.subtotal.toFixed(2),
        o.discountAmount.toFixed(2),
        o.totalAmount.toFixed(2),
      ])
    );
  };

  const inputClass =
    'w-full px-3 py-2 text-sm bg-white dark:bg-[#11151D] border border-[#E4E7EC] dark:border-[#232B38] text-[#101828] dark:text-[#F2F4F7] placeholder:text-zinc-400 dark:placeholder:text-[#828C9E] rounded-lg focus:outline-none focus:border-[#161B26] dark:focus:border-[#FB7185]';

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Sidebar Navigation (Deep Botanical Pine) */}
        <aside className="lg:col-span-3 xl:col-span-2 bg-[#161B26] dark:bg-[#12161F] text-[#FFFFFF] border border-[#232B38] dark:border-[#232B38] rounded-2xl p-3 space-y-1">
          <div className="px-3 py-2.5 border-b border-white/15 mb-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#FB7185]">
              Administration
            </p>
            <p className="font-display text-base font-bold text-white mt-0.5">Control Console</p>
          </div>
          {sidebarLinks.map(({ id, label, icon: Icon }) => {
            const active = section === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setSection(id)}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#FB7185] text-[#161B26] font-bold'
                    : 'text-[#CBD5E1] hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{label}</span>
              </button>
            );
          })}
          {onNavigate && (
            <div className="pt-3 mt-3 border-t border-white/15 space-y-1">
              <p className="px-3 text-[10px] font-semibold uppercase tracking-wider text-[#98A2B3]">
                Related Portals
              </p>
              <button
                type="button"
                onClick={() => onNavigate('kitchen')}
                className="w-full text-left px-3 py-2 rounded-lg text-xs font-medium text-[#CBD5E1] hover:bg-white/10 hover:text-white cursor-pointer"
              >
                Kitchen Portal →
              </button>
              <button
                type="button"
                onClick={() => onNavigate('guide')}
                className="w-full text-left px-3 py-2 rounded-lg text-xs font-medium text-[#CBD5E1] hover:bg-white/10 hover:text-white cursor-pointer"
              >
                System & UML Guide →
              </button>
            </div>
          )}
        </aside>

        {/* Main Viewport */}
        <div className="lg:col-span-9 xl:col-span-10 space-y-6">
          {!isAdmin && onSwitchToAdmin && (
            <div className="p-4 rounded-2xl bg-amber-50 dark:bg-[#1B2318] border border-amber-200 dark:border-[#FB7185]/40 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-start gap-2.5 text-xs text-amber-900 dark:text-[#FDA4AF]">
                <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-[#E11D48] dark:text-[#FB7185]" />
                <div>
                  <p className="font-semibold">
                    Viewing Console as {currentUser ? `${currentUser.name} (${currentUser.role.replace('_', ' ')})` : 'Guest'}.
                  </p>
                  <p className="text-amber-800/80 dark:text-[#CBD5E1] mt-0.5">
                    Onboarding kitchens, suspending accounts, or changing delivery statuses requires an Administrator session.
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={switchingAdmin}
                onClick={handleSwitchAdmin}
                className="px-3.5 py-2 rounded-lg bg-[#161B26] hover:bg-[#E11D48] dark:bg-[#FB7185] dark:hover:bg-[#F43F5E] text-white dark:text-[#0C0F14] text-xs font-bold cursor-pointer transition-colors disabled:opacity-50"
              >
                {switchingAdmin ? 'Switching...' : 'Switch to Admin Account'}
              </button>
            </div>
          )}

          {/* Top Contextual Header */}
          <div className="flex flex-wrap items-center justify-between gap-4 bg-white dark:bg-[#151B24] border border-[#E4E7EC] dark:border-[#232B38] rounded-2xl px-6 py-4">
            <div>
              <p className="text-xs text-zinc-500 dark:text-[#98A2B3]">
                Admin Console /{' '}
                <span className="text-[#101828] dark:text-[#F2F4F7] font-semibold">
                  {sidebarLinks.find((s) => s.id === section)?.label}
                </span>
              </p>
              <h1 className="font-display text-2xl font-bold text-[#101828] dark:text-[#F2F4F7] mt-0.5">
                {sidebarLinks.find((s) => s.id === section)?.label}
              </h1>
            </div>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={exportOrdersReport}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#E4E7EC] dark:border-[#232B38] bg-white dark:bg-[#1D2430] hover:bg-[#F1F3F6] dark:hover:bg-[#252D3D] text-xs font-semibold text-[#101828] dark:text-[#F2F4F7] cursor-pointer whitespace-nowrap transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                Download CSV
              </button>
              <button
                type="button"
                onClick={() => setShowAddRest(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#161B26] hover:bg-[#E11D48] dark:bg-[#FB7185] dark:hover:bg-[#F43F5E] text-white dark:text-[#0C0F14] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Restaurant
              </button>
            </div>
          </div>

          {/* 4-Column KPI Strip */}
          <div className="grid grid-cols-2 xl:grid-cols-4 border border-[#E4E7EC] dark:border-[#232B38] rounded-2xl bg-white dark:bg-[#151B24] divide-y sm:divide-y-0 sm:divide-x divide-[#E4E7EC] dark:divide-[#232B38] overflow-hidden">
            <div className="p-5">
              <p className="text-xs font-medium text-zinc-500 dark:text-[#98A2B3]">
                Gross Order Volume
              </p>
              <p className="font-display text-2xl font-bold text-[#101828] dark:text-[#F2F4F7] mt-1 tabular-nums">
                ₹{kpis.grossRevenue.toFixed(2)}
              </p>
              <p className="text-xs text-zinc-500 dark:text-[#98A2B3] mt-1 tabular-nums">
                Across {orders.length} Bengaluru orders
              </p>
            </div>
            <div className="p-5">
              <p className="text-xs font-medium text-zinc-500 dark:text-[#98A2B3]">
                Active In-Flight Orders
              </p>
              <p className="font-display text-2xl font-bold text-[#E11D48] dark:text-[#FB7185] mt-1 tabular-nums">
                {kpis.activeOrders}
              </p>
              <p className="text-xs text-zinc-500 dark:text-[#98A2B3] mt-1">
                Pending, prepping & out for delivery
              </p>
            </div>
            <div className="p-5">
              <p className="text-xs font-medium text-zinc-500 dark:text-[#98A2B3]">
                Completed Deliveries
              </p>
              <p className="font-display text-2xl font-bold text-[#101828] dark:text-[#F2F4F7] mt-1 tabular-nums">
                {kpis.deliveredCount}
              </p>
              <p className="text-xs text-zinc-500 dark:text-[#98A2B3] mt-1">
                100% verified delivery proof
              </p>
            </div>
            <div className="p-5">
              <p className="text-xs font-medium text-zinc-500 dark:text-[#98A2B3]">
                Surplus Meals Rescued
              </p>
              <p className="font-display text-2xl font-bold text-[#15803D] dark:text-emerald-400 mt-1 tabular-nums">
                {kpis.rescueMeals}
              </p>
              <p className="text-xs text-zinc-500 dark:text-[#98A2B3] mt-1">
                Zero-waste evening rescue boxes
              </p>
            </div>
          </div>

          {/* SECTION 1: Live Order Tracking Table & Inspector */}
          {section === 'tracking' && (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
              <div className="xl:col-span-8 bg-white dark:bg-[#151B24] border border-[#E4E7EC] dark:border-[#232B38] rounded-xl overflow-hidden">
                <div className="p-4 border-b border-[#E4E7EC] dark:border-[#232B38] flex flex-wrap items-center justify-between gap-3">
                  <div className="relative flex-1 min-w-[200px]">
                    <Search className="w-4 h-4 text-zinc-400 dark:text-[#828C9E] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={orderSearch}
                      onChange={(e) => setOrderSearch(e.target.value)}
                      placeholder="Search Order ID, customer, kitchen..."
                      className="w-full pl-9 pr-3 py-1.5 text-xs bg-white dark:bg-[#11151D] border border-[#E4E7EC] dark:border-[#232B38] text-[#101828] dark:text-[#F2F4F7] placeholder:text-zinc-400 dark:placeholder:text-[#828C9E] rounded-lg focus:outline-none focus:border-[#161B26] dark:focus:border-[#FB7185]"
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      aria-label="Filter by order status"
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value as 'All' | OrderStatus)}
                      className="px-2.5 py-1.5 text-xs border border-[#E4E7EC] dark:border-[#232B38] rounded-lg bg-white dark:bg-[#11151D] text-[#101828] dark:text-[#F2F4F7]"
                    >
                      {ALL_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st === 'All' ? 'All Statuses' : st}
                        </option>
                      ))}
                    </select>
                    <select
                      aria-label="Filter by restaurant"
                      value={restFilter}
                      onChange={(e) => setRestFilter(e.target.value)}
                      className="px-2.5 py-1.5 text-xs border border-[#E4E7EC] dark:border-[#232B38] rounded-lg bg-white dark:bg-[#11151D] text-[#101828] dark:text-[#F2F4F7]"
                    >
                      <option value="ALL">All Kitchens</option>
                      {restaurants.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-[#E4E7EC] dark:border-[#232B38] bg-[#F7F8FA] dark:bg-[#1D2430] text-zinc-600 dark:text-[#98A2B3] font-semibold">
                        <th className="py-3 px-4">Order ID</th>
                        <th className="py-3 px-4">Customer</th>
                        <th className="py-3 px-4">Restaurant</th>
                        <th className="py-3 px-4">Payment</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4 text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E4E7EC] dark:divide-[#232B38]">
                      {filteredOrders.length === 0 ? (
                        <tr>
                          <td
                            colSpan={6}
                            className="py-10 text-center text-zinc-500 dark:text-[#98A2B3]"
                          >
                            No orders match the current filter criteria.
                          </td>
                        </tr>
                      ) : (
                        filteredOrders.map((order) => {
                          const isSelected = inspectedOrder?.orderId === order.orderId;
                          return (
                            <tr
                              key={order.orderId}
                              onClick={() => setSelectedOrderId(order.orderId)}
                              className={`cursor-pointer transition-colors ${
                                isSelected
                                  ? 'bg-[#EAECF0]/70 dark:bg-[#16362C]'
                                  : 'hover:bg-[#F7F8FA] dark:hover:bg-[#1D2430]/60'
                              }`}
                            >
                              <td className="py-3 px-4 font-mono font-semibold text-[#101828] dark:text-[#F2F4F7]">
                                {order.orderId}
                              </td>
                              <td className="py-3 px-4 font-medium text-[#101828] dark:text-[#F2F4F7]">
                                {order.customerName}
                              </td>
                              <td className="py-3 px-4 text-zinc-600 dark:text-[#98A2B3]">
                                {order.restaurantName}
                              </td>
                              <td className="py-3 px-4 text-zinc-600 dark:text-[#98A2B3]">
                                {order.paymentMethod} · {order.paymentStatus}
                              </td>
                              <td className="py-3 px-4">
                                <span
                                  className={`px-2 py-0.5 rounded border font-semibold ${statusBadgeClass(
                                    order.status
                                  )}`}
                                >
                                  {order.status}
                                </span>
                              </td>
                              <td className="py-3 px-4 text-right font-semibold text-[#101828] dark:text-[#F2F4F7] tabular-nums">
                                ₹{order.totalAmount.toFixed(2)}
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Order Inspector Drawer Card */}
              <div className="xl:col-span-4 bg-white dark:bg-[#151B24] border border-[#E4E7EC] dark:border-[#232B38] rounded-xl p-5 space-y-4">
                {inspectedOrder ? (
                  <>
                    <div className="pb-3 border-b border-[#E4E7EC] dark:border-[#232B38] flex items-start justify-between gap-2">
                      <div>
                        <p className="font-mono text-xs font-semibold text-zinc-500 dark:text-[#98A2B3]">
                          {inspectedOrder.orderId}
                        </p>
                        <h3 className="font-display text-lg font-bold text-[#101828] dark:text-[#F2F4F7] mt-0.5">
                          {inspectedOrder.customerName}
                        </h3>
                        <p className="text-xs text-zinc-500 dark:text-[#98A2B3]">
                          {inspectedOrder.customerPhone}
                        </p>
                      </div>
                      <span
                        className={`px-2.5 py-1 text-[11px] font-semibold rounded border ${statusBadgeClass(
                          inspectedOrder.status
                        )}`}
                      >
                        {inspectedOrder.status}
                      </span>
                    </div>

                    <div className="text-xs space-y-1.5">
                      <p className="font-semibold text-[#101828] dark:text-[#F2F4F7]">
                        Delivery Destination
                      </p>
                      <p className="text-zinc-600 dark:text-[#98A2B3] flex items-start gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-[#E11D48] dark:text-[#FB7185] shrink-0 mt-0.5" />
                        <span>{inspectedOrder.deliveryAddress}</span>
                      </p>
                    </div>

                    <div className="space-y-1.5 text-xs">
                      <p className="font-semibold text-[#101828] dark:text-[#F2F4F7]">Items</p>
                      <div className="divide-y divide-[#E4E7EC] dark:divide-[#232B38] border border-[#E4E7EC] dark:border-[#232B38] rounded-lg">
                        {inspectedOrder.items.map((it, idx) => (
                          <div
                            key={idx}
                            className="px-3 py-2 flex justify-between tabular-nums text-[#101828] dark:text-[#F2F4F7]"
                          >
                            <span>
                              {it.quantity}× {it.name}
                            </span>
                            <span className="font-semibold">
                              ₹{(it.price * it.quantity).toFixed(2)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-2 pt-1">
                      <label className="block text-xs font-semibold text-[#101828] dark:text-[#F2F4F7]">
                        Admin Delivery Status Control
                      </label>
                      <select
                        aria-label="Update order status"
                        value={inspectedOrder.status}
                        onChange={(e) =>
                          onUpdateOrderStatus(
                            inspectedOrder.orderId,
                            e.target.value as OrderStatus,
                            `Admin updated status to ${e.target.value}`
                          )
                        }
                        className="w-full px-3 py-2 text-xs font-medium border border-[#E4E7EC] dark:border-[#232B38] rounded-lg bg-white dark:bg-[#11151D] text-[#101828] dark:text-[#F2F4F7]"
                      >
                        {ALL_STATUSES.filter((s) => s !== 'All').map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1.5 pt-2 border-t border-[#E4E7EC] dark:border-[#232B38]">
                      <p className="text-xs font-semibold text-[#101828] dark:text-[#F2F4F7]">
                        Dispatch Audit Log
                      </p>
                      <div className="space-y-1.5 max-h-40 overflow-y-auto">
                        {inspectedOrder.timeline.map((t, i) => (
                          <div
                            key={i}
                            className="text-[11px] text-zinc-600 dark:text-[#98A2B3] flex justify-between gap-2"
                          >
                            <span>
                              <strong className="text-[#101828] dark:text-[#F2F4F7]">
                                {t.status}:
                              </strong>{' '}
                              {t.note}
                            </span>
                            <span className="font-mono text-zinc-400 dark:text-[#828C9E] shrink-0 tabular-nums">
                              {t.timestamp}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </>
                ) : (
                  <p className="text-sm text-zinc-500 dark:text-[#98A2B3] py-8 text-center">
                    Select an order row to inspect delivery details and update status.
                  </p>
                )}
              </div>
            </div>
          )}

          {/* SECTION 2: Sales & Analytics Charts */}
          {section === 'overview' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 bg-white dark:bg-[#151B24] border border-[#E4E7EC] dark:border-[#232B38] rounded-xl p-6 space-y-5">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="font-display text-lg font-bold text-[#101828] dark:text-[#F2F4F7]">
                      7-Day Order Revenue Trend
                    </h2>
                    <p className="text-xs text-zinc-500 dark:text-[#98A2B3]">
                      Daily platform gross sales in INR (₹)
                    </p>
                  </div>
                  <BarChart3 className="w-5 h-5 text-[#E11D48] dark:text-[#FB7185]" />
                </div>

                <div className="h-56 flex items-end justify-between gap-3 pt-4 border-b border-[#E4E7EC] dark:border-[#232B38] pb-3">
                  {weeklyChartSeries.map((bar) => (
                    <div
                      key={bar.day}
                      className="flex-1 flex flex-col items-center gap-2 h-full justify-end"
                    >
                      <span className="text-[11px] font-mono text-zinc-600 dark:text-[#98A2B3] tabular-nums">
                        ₹{bar.total.toLocaleString('en-IN')}
                      </span>
                      <div className="w-full max-w-[44px] bg-[#EAECF0] dark:bg-[#1D2430] rounded-t-md h-40 flex items-end overflow-hidden">
                        <div
                          className="w-full bg-[#161B26] hover:bg-[#E11D48] dark:bg-[#FB7185] dark:hover:bg-[#F43F5E] rounded-t-md transition-all duration-300"
                          style={{ height: `${bar.pct}%` }}
                        />
                      </div>
                      <span className="text-xs font-medium text-zinc-600 dark:text-[#98A2B3]">
                        {bar.day}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-5 bg-white dark:bg-[#151B24] border border-[#E4E7EC] dark:border-[#232B38] rounded-xl p-6 space-y-5">
                <div>
                  <h2 className="font-display text-lg font-bold text-[#101828] dark:text-[#F2F4F7]">
                    Payment Channel Mix
                  </h2>
                  <p className="text-xs text-zinc-500 dark:text-[#98A2B3]">
                    Online vs Cash on Delivery volume
                  </p>
                </div>

                <div className="space-y-4">
                  {paymentBreakdown.map((pm) => {
                    const share =
                      orders.length > 0 ? Math.round((pm.count / orders.length) * 100) : 0;
                    return (
                      <div key={pm.method} className="space-y-1.5">
                        <div className="flex justify-between text-xs tabular-nums">
                          <span className="font-semibold text-[#101828] dark:text-[#F2F4F7]">
                            {pm.method}
                          </span>
                          <span className="text-zinc-600 dark:text-[#98A2B3]">
                            {pm.count} orders · ₹{pm.amount.toFixed(2)} ({share}%)
                          </span>
                        </div>
                        <div className="w-full h-2 bg-[#EAECF0] dark:bg-[#1D2430] rounded-full overflow-hidden">
                          <div
                            className="h-full bg-[#161B26] dark:bg-[#FB7185] rounded-full"
                            style={{ width: `${share}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* SECTION 3: Restaurants Management */}
          {section === 'restaurants' && (
            <div className="bg-white dark:bg-[#151B24] border border-[#E4E7EC] dark:border-[#232B38] rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-[#E4E7EC] dark:border-[#232B38] flex items-center justify-between">
                <div>
                  <h2 className="font-display text-lg font-semibold text-[#101828] dark:text-[#F2F4F7]">
                    Registered Partner Restaurants ({restaurants.length})
                  </h2>
                  <p className="text-xs text-zinc-500 dark:text-[#98A2B3]">
                    Manage active kitchens, delivery fees, and operational status.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAddRest(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#161B26] hover:bg-[#E11D48] dark:bg-[#FB7185] dark:hover:bg-[#F43F5E] text-white dark:text-[#0C0F14] text-xs font-semibold cursor-pointer transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  New Restaurant
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[#E4E7EC] dark:border-[#232B38] bg-[#F7F8FA] dark:bg-[#1D2430] text-zinc-600 dark:text-[#98A2B3] font-semibold">
                      <th className="py-3 px-4">ID</th>
                      <th className="py-3 px-4">Restaurant</th>
                      <th className="py-3 px-4">Location</th>
                      <th className="py-3 px-4">Cuisine</th>
                      <th className="py-3 px-4 text-right">Orders</th>
                      <th className="py-3 px-4 text-right">Revenue</th>
                      <th className="py-3 px-4">Operational Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E4E7EC] dark:divide-[#232B38]">
                    {restaurantSales.map((r) => (
                      <tr
                        key={r.id}
                        className="hover:bg-[#F7F8FA] dark:hover:bg-[#1D2430]/60 transition-colors"
                      >
                        <td className="py-3 px-4 font-mono text-zinc-500 dark:text-[#98A2B3]">
                          {r.id}
                        </td>
                        <td className="py-3 px-4 font-semibold text-[#101828] dark:text-[#F2F4F7]">
                          {r.name}
                        </td>
                        <td className="py-3 px-4 text-zinc-600 dark:text-[#98A2B3]">
                          {r.location}
                        </td>
                        <td className="py-3 px-4 text-zinc-600 dark:text-[#98A2B3]">
                          {r.cuisine}
                        </td>
                        <td className="py-3 px-4 text-right tabular-nums text-[#101828] dark:text-[#F2F4F7]">
                          {r.orderCount}
                        </td>
                        <td className="py-3 px-4 text-right font-semibold tabular-nums text-[#101828] dark:text-[#F2F4F7]">
                          ₹{r.revenue.toFixed(2)}
                        </td>
                        <td className="py-3 px-4">
                          <button
                            type="button"
                            onClick={() => onUpdateRestaurant(r.id, { isOpen: !r.isOpen })}
                            className={`px-2.5 py-1 rounded border text-[11px] font-semibold cursor-pointer ${
                              r.isOpen
                                ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-900'
                                : 'bg-zinc-100 dark:bg-[#1D2430] text-zinc-600 dark:text-[#98A2B3] border-zinc-200 dark:border-[#232B38]'
                            }`}
                          >
                            {r.isOpen ? 'Open for Orders' : 'Paused'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* SECTION 4: Users & Accounts Management */}
          {section === 'accounts' && (
            <div className="bg-white dark:bg-[#151B24] border border-[#E4E7EC] dark:border-[#232B38] rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-[#E4E7EC] dark:border-[#232B38]">
                <h2 className="font-display text-lg font-semibold text-[#101828] dark:text-[#F2F4F7]">
                  Customer & Restaurant Staff Accounts ({users.length})
                </h2>
                <p className="text-xs text-zinc-500 dark:text-[#98A2B3]">
                  Audit account roles, order activity, and toggle access status.
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[#E4E7EC] dark:border-[#232B38] bg-[#F7F8FA] dark:bg-[#1D2430] text-zinc-600 dark:text-[#98A2B3] font-semibold">
                      <th className="py-3 px-4">Account ID</th>
                      <th className="py-3 px-4">Name</th>
                      <th className="py-3 px-4">Email & Phone</th>
                      <th className="py-3 px-4">Role</th>
                      <th className="py-3 px-4 text-right">Orders Placed</th>
                      <th className="py-3 px-4">Account Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E4E7EC] dark:divide-[#232B38]">
                    {users.map((u) => {
                      const orderCount = orders.filter((o) => o.customerId === u.id).length;
                      return (
                        <tr
                          key={u.id}
                          className="hover:bg-[#F7F8FA] dark:hover:bg-[#1D2430]/60 transition-colors"
                        >
                          <td className="py-3 px-4 font-mono text-zinc-500 dark:text-[#98A2B3]">
                            {u.id}
                          </td>
                          <td className="py-3 px-4 font-semibold text-[#101828] dark:text-[#F2F4F7]">
                            {u.name}
                          </td>
                          <td className="py-3 px-4 text-zinc-600 dark:text-[#98A2B3]">
                            {u.email} · {u.phone}
                          </td>
                          <td className="py-3 px-4 capitalize text-zinc-700 dark:text-[#CBD5E1]">
                            {u.role.replace('_', ' ')}
                          </td>
                          <td className="py-3 px-4 text-right tabular-nums text-[#101828] dark:text-[#F2F4F7]">
                            {orderCount}
                          </td>
                          <td className="py-3 px-4">
                            <button
                              type="button"
                              disabled={u.role === 'admin'}
                              onClick={() =>
                                onUpdateUser(u.id, {
                                  status: u.status === 'Active' ? 'Suspended' : 'Active',
                                })
                              }
                              className={`px-2.5 py-1 rounded border text-[11px] font-semibold cursor-pointer disabled:opacity-50 ${
                                u.status === 'Active'
                                  ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-900'
                                  : 'bg-red-50 dark:bg-red-950/60 text-red-700 dark:text-red-300 border-red-200 dark:border-red-900'
                              }`}
                            >
                              {u.status}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* SECTION 5: Reports & Exports */}
          {section === 'reports' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                <div className="bg-white dark:bg-[#151B24] border border-[#E4E7EC] dark:border-[#232B38] rounded-xl p-5 space-y-3">
                  <p className="text-xs font-medium text-zinc-500 dark:text-[#98A2B3]">
                    Report 01
                  </p>
                  <h3 className="font-display text-lg font-bold text-[#101828] dark:text-[#F2F4F7]">
                    Orders & Delivery Summary
                  </h3>
                  <p className="text-xs text-zinc-600 dark:text-[#98A2B3] leading-relaxed">
                    Complete breakdown of all {orders.length} orders, timestamps, statuses, and delivery addresses.
                  </p>
                  <button
                    type="button"
                    onClick={exportOrdersReport}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#161B26] hover:bg-[#E11D48] dark:bg-[#FB7185] dark:hover:bg-[#F43F5E] text-white dark:text-[#0C0F14] text-xs font-semibold cursor-pointer transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Export Orders CSV
                  </button>
                </div>

                <div className="bg-white dark:bg-[#151B24] border border-[#E4E7EC] dark:border-[#232B38] rounded-xl p-5 space-y-3">
                  <p className="text-xs font-medium text-zinc-500 dark:text-[#98A2B3]">
                    Report 02
                  </p>
                  <h3 className="font-display text-lg font-bold text-[#101828] dark:text-[#F2F4F7]">
                    Sales by Restaurant
                  </h3>
                  <p className="text-xs text-zinc-600 dark:text-[#98A2B3] leading-relaxed">
                    Kitchen-by-kitchen order volume, ratings, and gross revenue across {restaurants.length} partner kitchens.
                  </p>
                  <button
                    type="button"
                    onClick={exportRestaurantSales}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#161B26] hover:bg-[#E11D48] dark:bg-[#FB7185] dark:hover:bg-[#F43F5E] text-white dark:text-[#0C0F14] text-xs font-semibold cursor-pointer transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Export Sales CSV
                  </button>
                </div>

                <div className="bg-white dark:bg-[#151B24] border border-[#E4E7EC] dark:border-[#232B38] rounded-xl p-5 space-y-3">
                  <p className="text-xs font-medium text-zinc-500 dark:text-[#98A2B3]">
                    Report 03
                  </p>
                  <h3 className="font-display text-lg font-bold text-[#101828] dark:text-[#F2F4F7]">
                    Payments & Coupons Ledger
                  </h3>
                  <p className="text-xs text-zinc-600 dark:text-[#98A2B3] leading-relaxed">
                    Transaction references, payment channels (Card, UPI, Wallet, COD), and refund audit log.
                  </p>
                  <button
                    type="button"
                    onClick={exportPaymentsLedger}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#161B26] hover:bg-[#E11D48] dark:bg-[#FB7185] dark:hover:bg-[#F43F5E] text-white dark:text-[#0C0F14] text-xs font-semibold cursor-pointer transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Export Payments CSV
                  </button>
                </div>
              </div>

              <div className="bg-white dark:bg-[#151B24] border border-[#E4E7EC] dark:border-[#232B38] rounded-xl overflow-hidden">
                <div className="px-5 py-4 border-b border-[#E4E7EC] dark:border-[#232B38]">
                  <h3 className="font-display text-base font-bold text-[#101828] dark:text-[#F2F4F7]">
                    Restaurant Revenue Ledger Preview
                  </h3>
                </div>
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[#E4E7EC] dark:border-[#232B38] bg-[#F7F8FA] dark:bg-[#1D2430] text-zinc-600 dark:text-[#98A2B3] font-semibold">
                      <th className="py-3 px-4">Restaurant</th>
                      <th className="py-3 px-4">Cuisine</th>
                      <th className="py-3 px-4 text-right">Orders</th>
                      <th className="py-3 px-4 text-right">Avg Ticket</th>
                      <th className="py-3 px-4 text-right">Gross Revenue</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E4E7EC] dark:divide-[#232B38]">
                    {restaurantSales.map((r) => (
                      <tr key={r.id}>
                        <td className="py-3 px-4 font-semibold text-[#101828] dark:text-[#F2F4F7]">
                          {r.name}
                        </td>
                        <td className="py-3 px-4 text-zinc-600 dark:text-[#98A2B3]">
                          {r.cuisine}
                        </td>
                        <td className="py-3 px-4 text-right tabular-nums text-[#101828] dark:text-[#F2F4F7]">
                          {r.orderCount}
                        </td>
                        <td className="py-3 px-4 text-right tabular-nums text-zinc-600 dark:text-[#98A2B3]">
                          ₹{r.orderCount > 0 ? (r.revenue / r.orderCount).toFixed(2) : '0.00'}
                        </td>
                        <td className="py-3 px-4 text-right font-semibold tabular-nums text-[#101828] dark:text-[#F2F4F7]">
                          ₹{r.revenue.toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Add Restaurant Modal */}
      {showAddRest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-[#151B24] border border-[#E4E7EC] dark:border-[#232B38] rounded-xl w-full max-w-md overflow-hidden shadow-2xl">
            <div className="px-6 py-4 border-b border-[#E4E7EC] dark:border-[#232B38] flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold text-[#101828] dark:text-[#F2F4F7]">
                Onboard Partner Restaurant
              </h3>
              <button
                type="button"
                onClick={() => setShowAddRest(false)}
                className="p-1.5 rounded-lg text-zinc-500 dark:text-[#98A2B3] hover:bg-zinc-100 dark:hover:bg-[#1D2430] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateRestaurant} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-zinc-600 dark:text-[#98A2B3] mb-1">
                  Restaurant Name
                </label>
                <input
                  type="text"
                  required
                  value={restName}
                  onChange={(e) => setRestName(e.target.value)}
                  placeholder="e.g. Terra Mezze Grill"
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-600 dark:text-[#98A2B3] mb-1">
                  Location & Distance (Bengaluru)
                </label>
                <input
                  type="text"
                  required
                  value={restLocation}
                  onChange={(e) => setRestLocation(e.target.value)}
                  placeholder="Koramangala 5th Block · 1.4 km"
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-600 dark:text-[#98A2B3] mb-1">
                  Cuisine Specialty
                </label>
                <input
                  type="text"
                  required
                  value={restCuisine}
                  onChange={(e) => setRestCuisine(e.target.value)}
                  placeholder="Coastal Karnataka & Wood-Fired"
                  className={inputClass}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-zinc-600 dark:text-[#98A2B3] mb-1">
                    Delivery Fee (₹)
                  </label>
                  <input
                    type="number"
                    step="0.50"
                    value={restFee}
                    onChange={(e) => setRestFee(e.target.value)}
                    className={`${inputClass} tabular-nums`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-600 dark:text-[#98A2B3] mb-1">
                    Prep Time (min)
                  </label>
                  <input
                    type="number"
                    value={restPrep}
                    onChange={(e) => setRestPrep(e.target.value)}
                    className={`${inputClass} tabular-nums`}
                  />
                </div>
              </div>
              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddRest(false)}
                  className="px-4 py-2 text-xs font-semibold text-zinc-600 dark:text-[#98A2B3] border border-[#E4E7EC] dark:border-[#232B38] rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-semibold text-white dark:text-[#0C0F14] bg-[#E11D48] hover:bg-[#BE123C] dark:bg-[#FB7185] dark:hover:bg-[#F43F5E] rounded-lg cursor-pointer"
                >
                  Register Restaurant
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
