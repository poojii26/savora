import React from 'react';
import { ShoppingBag } from 'lucide-react';
import { ActiveWorkspace } from '../types';

interface TopBarProps {
  activeWorkspace: ActiveWorkspace;
  onNavigate: (workspace: ActiveWorkspace) => void;
  cartCount: number;
  cartTotal: number;
  onOpenCart: () => void;
  activeOrderCount: number;
}

export const TopBar: React.FC<TopBarProps> = ({
  activeWorkspace,
  onNavigate,
  cartCount,
  cartTotal,
  onOpenCart,
  activeOrderCount,
}) => {
  const navItems: { id: ActiveWorkspace; label: string }[] = [
    { id: 'storefront', label: 'Menu' },
    {
      id: 'orders',
      label: activeOrderCount > 0 ? `Orders (${activeOrderCount})` : 'My Orders',
    },
    { id: 'kitchen', label: 'Kitchen Portal' },
    { id: 'admin', label: 'Admin Console' },
    { id: 'guide', label: 'System Guide' },
  ];

  return (
    <header className="sticky top-0 z-40 bg-[#0D241E]/95 backdrop-blur-md border-b border-emerald-950">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('storefront')}
          className="font-display text-2xl font-bold tracking-tight text-[#F9FAF7] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#F59E0B]"
        >
          Savora
        </button>

        {/* Zone 2: 5 single-line text navigation links */}
        <nav
          aria-label="Primary navigation"
          className="flex items-center gap-5 sm:gap-8 overflow-x-auto no-scrollbar"
        >
          {navItems.map((item) => {
            const isActive = activeWorkspace === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`relative py-2 text-sm font-medium tracking-wide whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#F59E0B] ${
                  isActive
                    ? 'text-white font-semibold'
                    : 'text-[#B8C9C2] hover:text-white'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[1px] h-[2px] bg-[#F59E0B]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onOpenCart}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#F59E0B] hover:bg-[#D97706] text-[#0D241E] text-sm font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F59E0B]"
          >
            <ShoppingBag className="w-4 h-4" />
            <span className="tabular-nums">
              {cartCount > 0 ? `Bag · ${cartCount} (₹${cartTotal.toFixed(0)})` : 'Order Bag'}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
};
