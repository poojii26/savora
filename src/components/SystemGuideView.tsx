import React, { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Database,
  Eye,
  FileDown,
  GitBranch,
  Layers,
  Users,
} from 'lucide-react';
import {
  ActiveWorkspace,
  FoodItem,
  Order,
  Restaurant,
  UserAccount,
} from '../types';

interface SystemGuideViewProps {
  users: UserAccount[];
  restaurants: Restaurant[];
  menuItems: FoodItem[];
  orders: Order[];
  onNavigate: (workspace: ActiveWorkspace) => void;
  onOpenCart: () => void;
}

const FR_LIST: {
  code: string;
  requirement: string;
  actor: string;
  where: string;
  workspace: ActiveWorkspace;
}[] = [
  { code: 'FR1', requirement: 'Register, log in, log out, and manage user accounts', actor: 'Customer / Staff', where: 'Dedicated Login & Account Page', workspace: 'login' },
  { code: 'FR2', requirement: 'Browse and select available partner restaurants', actor: 'Customer', where: 'Menu → Partner Kitchens Grid', workspace: 'storefront' },
  { code: 'FR3', requirement: 'Search and filter food by name, category, price, rating & diet', actor: 'Customer', where: 'Menu → Search & Filter Bar', workspace: 'storefront' },
  { code: 'FR4', requirement: 'Display name, description, price (₹), ingredients, allergens & stock', actor: 'Customer', where: 'Menu → Dish Card / Detail Modal', workspace: 'storefront' },
  { code: 'FR5', requirement: 'Add, update, and remove food items in shopping bag', actor: 'Customer', where: 'Order Bag Drawer', workspace: 'storefront' },
  { code: 'FR6', requirement: 'Place orders with delivery address & payment method', actor: 'Customer', where: 'Dedicated Payment Interface', workspace: 'payment' },
  { code: 'FR7', requirement: 'Support Credit/Debit Cards, UPI, Digital Wallets, and COD', actor: 'Customer / Payment', where: 'Payment → Online / COD Selector', workspace: 'payment' },
  { code: 'FR8', requirement: 'Generate instant order confirmation & payment reference', actor: 'Customer / System', where: 'Payment → Verified Receipt', workspace: 'payment' },
  { code: 'FR9', requirement: 'Track real-time order and delivery status', actor: 'Customer', where: 'Orders → Live Route Tracker', workspace: 'orders' },
  { code: 'FR10', requirement: 'Cancel orders before dispatch per cancellation policy', actor: 'Customer', where: 'Orders → Cancel Order', workspace: 'orders' },
  { code: 'FR11', requirement: 'Maintain and display customers’ previous orders', actor: 'Customer', where: 'Orders → Order History List', workspace: 'orders' },
  { code: 'FR12', requirement: 'Rate restaurants and dishes and submit reviews', actor: 'Customer', where: 'Orders → Delivered Order Feedback', workspace: 'orders' },
  { code: 'FR13', requirement: 'Send notifications for order, payment, prep, dispatch & cancel', actor: 'System', where: 'Menu → Alerts Notification Drawer', workspace: 'storefront' },
  { code: 'FR14', requirement: 'Restaurant staff add, edit, remove items & stock availability', actor: 'Restaurant Owner', where: 'Kitchen Portal → Menu Items', workspace: 'kitchen' },
  { code: 'FR15', requirement: 'Restaurant staff accept/reject orders and advance kitchen stage', actor: 'Restaurant Owner', where: 'Kitchen Portal → Order Queue', workspace: 'kitchen' },
  { code: 'FR16', requirement: 'Administrators add, update, and manage restaurant details', actor: 'Admin', where: 'Admin → Restaurants', workspace: 'admin' },
  { code: 'FR17', requirement: 'Administrators manage customer and restaurant accounts', actor: 'Admin', where: 'Admin → Users & Accounts', workspace: 'admin' },
  { code: 'FR18', requirement: 'Generate reports on orders, sales, customers & payments (CSV)', actor: 'Admin', where: 'Admin → Reports & Exports', workspace: 'admin' },
];

export const SystemGuideView: React.FC<SystemGuideViewProps> = ({
  users,
  restaurants,
  menuItems,
  orders,
  onNavigate,
  onOpenCart,
}) => {
  const [actorFilter, setActorFilter] = useState<string>('All');
  const [showPdfPreview, setShowPdfPreview] = useState(false);

  const handleDownloadPdf = async () => {
    const res = await fetch('/Savora_CSC203B_Assignment_Report.pdf');
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'Savora_CSC203B_Assignment_Report.pdf';
    a.click();
    URL.revokeObjectURL(url);
  };

  const filteredFrs =
    actorFilter === 'All'
      ? FR_LIST
      : FR_LIST.filter((f) => f.actor.toLowerCase().includes(actorFilter.toLowerCase()));

  const activitySteps: {
    step: string;
    title: string;
    detail: string;
    actionLabel: string;
    onClick: () => void;
  }[] = [
    {
      step: '01',
      title: 'Login & Taste Profile',
      detail: 'Authenticate user, choose Bengaluru delivery address, and configure allergies.',
      actionLabel: 'Open Login Page',
      onClick: () => onNavigate('login'),
    },
    {
      step: '02',
      title: 'Search & Filter Food',
      detail: 'Search dishes or filter by category, dietary tags, and ₹ price (includes Not Found reset).',
      actionLabel: 'Browse Menu',
      onClick: () => onNavigate('storefront'),
    },
    {
      step: '03',
      title: 'View Item & Add to Cart',
      detail: 'Inspect ingredients, allergen warnings, and reviews before adding to bag.',
      actionLabel: 'View Dishes',
      onClick: () => onNavigate('storefront'),
    },
    {
      step: '04',
      title: 'View / Edit Cart & Confirm',
      detail: 'Adjust quantities, review items, and proceed from Order Bag to Payment.',
      actionLabel: 'Open Order Bag',
      onClick: onOpenCart,
    },
    {
      step: '05',
      title: 'Payment (Online or COD)',
      detail: 'Branch between Online (UPI/QR, Card, Digital Wallet) or Offline (Cash on Delivery).',
      actionLabel: 'Open Payment Page',
      onClick: () => onNavigate('payment'),
    },
    {
      step: '06',
      title: 'Kitchen Prep & Shipping',
      detail: 'Restaurant staff accept/reject orders and advance dispatch to EV courier.',
      actionLabel: 'Open Kitchen Portal',
      onClick: () => onNavigate('kitchen'),
    },
    {
      step: '07',
      title: 'Track Delivery & Feedback',
      detail: 'Customer tracks live progress, cancels if pre-dispatch, or rates delivered meal.',
      actionLabel: 'Open Order Tracker',
      onClick: () => onNavigate('orders'),
    },
    {
      step: '08',
      title: 'Admin Oversight & Reports',
      detail: 'Admin tracks all Bengaluru orders, manages accounts, and exports CSV reports.',
      actionLabel: 'Open Admin Console',
      onClick: () => onNavigate('admin'),
    },
  ];

  const classEntities = [
    {
      name: 'Customer & User',
      count: `${users.length} accounts`,
      fields: 'CustomerID, Name, Phone (+91), Address (Bengaluru), Email, Allergies',
      methods: 'Register(), Login(), PlaceOrder()',
    },
    {
      name: 'Restaurant',
      count: `${restaurants.length} kitchens`,
      fields: 'RestaurantId, Name, Location (Bengaluru), Cuisine, DeliveryFee (₹)',
      methods: 'ViewOrders(), ManageMenu()',
    },
    {
      name: 'Menu & Food Items',
      count: `${menuItems.length} dishes`,
      fields: 'ItemId, MenuName, Name, Price (₹), Ingredients, Allergens, Availability',
      methods: 'AddItems(), RemoveItems()',
    },
    {
      name: 'Order',
      count: `${orders.length} orders`,
      fields: 'OrderId, OrderDate, Status, TotalAmount (₹), EcoDelivery, GroupSplit',
      methods: 'CalculateTotal(), CancelOrder()',
    },
    {
      name: 'Payment',
      count: `${orders.length} transactions`,
      fields: 'PaymentId, Amount (₹), PaymentMethod (UPI/Card/Wallet/COD), Status',
      methods: 'ProcessPayments(), ApplyCoupon()',
    },
    {
      name: 'Delivery',
      count: `${orders.filter((o) => o.status === 'Out for Delivery' || o.status === 'Delivered').length} active/done`,
      fields: 'DeliverID, DeliveryStatus, DeliveryAddress, EstimatedMinutes',
      methods: 'TrackDelivery()',
    },
  ];

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-8 space-y-10">
      {/* Header Banner */}
      <section className="bg-[#0D241E] text-[#F9FAF7] border border-emerald-950 rounded-2xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2 max-w-3xl">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#F59E0B] uppercase tracking-wider">
            <BookOpen className="w-4 h-4" />
            <span>CSL202A System Blueprint & Interactive Demo Guide · Bengaluru, India (INR ₹)</span>
          </div>
          <h1 className="font-display text-3xl font-bold text-white text-balance">
            Architecture, UML Mapping & Requirement Walkthrough
          </h1>
          <p className="text-sm text-[#C4D3CD] leading-relaxed">
            Use this guide during evaluation to explain how the Activity Diagram, Class Diagram, Use Case Actors, and all 18 Functional Requirements map directly to live screens in Savora.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleDownloadPdf}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#F59E0B] hover:bg-[#D97706] text-[#0D241E] text-xs font-bold cursor-pointer transition-colors"
          >
            <FileDown className="w-3.5 h-3.5" />
            Download Report (PDF)
          </button>
          <button
            type="button"
            onClick={() => setShowPdfPreview((p) => !p)}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-white/20 bg-white/10 hover:bg-white/20 text-white text-xs font-semibold cursor-pointer transition-colors"
          >
            <Eye className="w-3.5 h-3.5" />
            {showPdfPreview ? 'Hide PDF Preview' : 'Preview PDF'}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('storefront')}
            className="px-4 py-2.5 rounded-lg border border-white/20 bg-white/10 hover:bg-white/20 text-white text-xs font-semibold cursor-pointer transition-colors"
          >
            Demonstrate Customer Flow
          </button>
          <button
            type="button"
            onClick={() => onNavigate('admin')}
            className="px-4 py-2.5 rounded-lg border border-white/20 bg-white/10 hover:bg-white/20 text-white text-xs font-semibold cursor-pointer transition-colors"
          >
            Demonstrate Admin Console
          </button>
        </div>
      </section>

      {showPdfPreview && (
        <section className="bg-white border border-zinc-200 rounded-2xl overflow-hidden">
          <div className="px-5 py-3 border-b border-zinc-200 flex items-center justify-between gap-4 bg-[#F6F7F4]">
            <p className="text-xs font-semibold text-[#0D241E]">
              CSC203B Assignment Report Preview · 9 Pages (Reg.No: 25ETAI410011 · Adoni Poojitha)
            </p>
            <button
              type="button"
              onClick={handleDownloadPdf}
              className="text-xs font-bold text-[#C83E1B] hover:underline cursor-pointer"
            >
              Save PDF Copy →
            </button>
          </div>
          <iframe
            src="/Savora_CSC203B_Assignment_Report.pdf"
            title="Savora CSC203B Assignment Report PDF"
            className="w-full h-[760px] bg-zinc-100"
          />
        </section>
      )}

      {/* 1. Activity Diagram Flow */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <GitBranch className="w-4 h-4 text-[#E84A27]" />
          <h2 className="font-display text-xl font-bold text-[#111315]">
            1. End-to-End Activity Flow (Interactive Walkthrough)
          </h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {activitySteps.map((item) => (
            <div
              key={item.step}
              className="bg-white border border-zinc-200 rounded-xl p-5 flex flex-col justify-between gap-4"
            >
              <div>
                <p className="font-mono text-xs font-semibold text-[#E84A27]">
                  Step {item.step}
                </p>
                <h3 className="font-display text-base font-bold text-[#111315] mt-1">
                  {item.title}
                </h3>
                <p className="text-xs text-zinc-600 mt-1.5 leading-relaxed">
                  {item.detail}
                </p>
              </div>
              <button
                type="button"
                onClick={item.onClick}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#111315] hover:text-[#E84A27] cursor-pointer"
              >
                <span>{item.actionLabel}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* 2. Class Diagram Entities with Live Database Counts */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Database className="w-4 h-4 text-[#E84A27]" />
          <h2 className="font-display text-xl font-bold text-[#111315]">
            2. Class Diagram Domain Entities (Live System State)
          </h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {classEntities.map((cls) => (
            <div
              key={cls.name}
              className="bg-white border border-zinc-200 rounded-xl p-5 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-zinc-100">
                <h3 className="font-display text-base font-bold text-[#111315]">
                  {cls.name}
                </h3>
                <span className="font-mono text-xs font-semibold text-zinc-500 tabular-nums">
                  {cls.count}
                </span>
              </div>
              <p className="text-xs text-zinc-600 leading-relaxed">
                <strong className="text-[#111315]">Attributes:</strong> {cls.fields}
              </p>
              <p className="text-xs font-mono text-zinc-500">
                <strong className="text-[#111315] font-sans">Operations:</strong> {cls.methods}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 3. Use Case Actors */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Users className="w-4 h-4 text-[#E84A27]" />
          <h2 className="font-display text-xl font-bold text-[#111315]">
            3. Use Case Actors & Role Separation
          </h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 border border-zinc-200 rounded-xl bg-white divide-y md:divide-y-0 md:divide-x divide-zinc-200">
          <div className="p-5 space-y-1.5">
            <p className="text-xs font-medium text-zinc-500">Actor 01</p>
            <p className="font-display text-base font-bold text-[#111315]">Customer</p>
            <p className="text-xs text-zinc-600 leading-relaxed">
              Register/login, set taste & allergy preferences, browse Bengaluru kitchens, wishlist/cart, apply coupons, pay online or COD, track, cancel & review.
            </p>
          </div>
          <div className="p-5 space-y-1.5">
            <p className="text-xs font-medium text-zinc-500">Actor 02</p>
            <p className="font-display text-base font-bold text-[#111315]">Restaurant Owner</p>
            <p className="text-xs text-zinc-600 leading-relaxed">
              Manage menus, add/edit/remove dishes, toggle availability & surplus rescue items, view incoming orders, accept/reject & advance prep status.
            </p>
          </div>
          <div className="p-5 space-y-1.5">
            <p className="text-xs font-medium text-zinc-500">Actor 03</p>
            <p className="font-display text-base font-bold text-[#111315]">Administrator</p>
            <p className="text-xs text-zinc-600 leading-relaxed">
              Monitor live order tracking, onboard/manage partner restaurants, audit customer & staff accounts, and export CSV sales & payment reports.
            </p>
          </div>
          <div className="p-5 space-y-1.5">
            <p className="text-xs font-medium text-zinc-500">Actor 04</p>
            <p className="font-display text-base font-bold text-[#111315]">Payment System</p>
            <p className="text-xs text-zinc-600 leading-relaxed">
              Verify UPI, Credit/Debit Card, and Digital Wallet transactions, compute coupon discounts, and log Cash on Delivery verification.
            </p>
          </div>
        </div>
      </section>

      {/* 4. Functional Requirements Traceability Table (FR1 - FR18) */}
      <section className="bg-white border border-zinc-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-zinc-200 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-[#E84A27]" />
            <h2 className="font-display text-lg font-bold text-[#111315]">
              4. SRS Functional Requirements Traceability (FR1 – FR18)
            </h2>
          </div>
          <div className="flex items-center gap-1 p-1 bg-zinc-100 rounded-lg">
            {['All', 'Customer', 'Restaurant', 'Admin'].map((role) => (
              <button
                key={role}
                type="button"
                onClick={() => setActorFilter(role)}
                className={`px-3 py-1 text-xs font-semibold rounded-md cursor-pointer transition-colors ${
                  actorFilter === role
                    ? 'bg-white text-[#111315] shadow-xs'
                    : 'text-zinc-600'
                }`}
              >
                {role}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-zinc-200 bg-zinc-50 text-zinc-600 font-semibold">
                <th className="py-3 px-4">ID</th>
                <th className="py-3 px-4">Requirement Description</th>
                <th className="py-3 px-4">Actor</th>
                <th className="py-3 px-4">Implemented Screen</th>
                <th className="py-3 px-4 text-right">Verify</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200">
              {filteredFrs.map((row) => (
                <tr key={row.code} className="hover:bg-zinc-50/70">
                  <td className="py-3 px-4 font-mono font-semibold text-[#111315]">
                    {row.code}
                  </td>
                  <td className="py-3 px-4 text-zinc-700">{row.requirement}</td>
                  <td className="py-3 px-4 text-zinc-600">{row.actor}</td>
                  <td className="py-3 px-4 font-medium text-[#111315] inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                    <span>{row.where}</span>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => onNavigate(row.workspace)}
                      className="text-xs font-semibold text-[#E84A27] hover:underline cursor-pointer"
                    >
                      Open →
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
