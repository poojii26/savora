import React from 'react';
import { Moon, ShoppingBag, Sun } from 'lucide-react';
import { ActiveWorkspace } from '../types';

interface TopBarProps {
  activeWorkspace: ActiveWorkspace;
  onNavigate: (workspace: ActiveWorkspace) => void;
  cartCount: number;
  cartTotal: number;
  onOpenCart: () => void;
  activeOrderCount: number;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
}

type TopBarNavItem = {
  key: string;
  label: string;
  isActive: boolean;
  onClick: () => void;
};

export const TopBar: React.FC<TopBarProps> = ({
  activeWorkspace,
  onNavigate,
  cartCount,
  cartTotal,
  onOpenCart,
  activeOrderCount,
  theme,
  onToggleTheme,
}) => {
  const navItems: TopBarNavItem[] = [
    {
      key: 'storefront',
      label: 'Menu',
      isActive: activeWorkspace === 'storefront',
      onClick: () => onNavigate('storefront'),
    },
    {
      key: 'login',
      label: 'Login',
      isActive: activeWorkspace === 'login',
      onClick: () => onNavigate('login'),
    },
    {
      key: 'profile',
      label: 'Profile',
      isActive: activeWorkspace === 'profile',
      onClick: () => onNavigate('profile'),
    },
    {
      key: 'cart',
      label: cartCount > 0 ? `Cart (${cartCount})` : 'Cart',
      isActive: false,
      onClick: onOpenCart,
    },
    {
      key: 'payment',
      label: 'Payment',
      isActive: activeWorkspace === 'payment',
      onClick: () => onNavigate('payment'),
    },
    {
      key: 'orders',
      label: activeOrderCount > 0 ? `Orders (${activeOrderCount})` : 'Orders',
      isActive: activeWorkspace === 'orders',
      onClick: () => onNavigate('orders'),
    },
    {
      key: 'admin',
      label: 'Admin',
      isActive: activeWorkspace === 'admin',
      onClick: () => onNavigate('admin'),
    },
  ];

  return (
    <header className="sticky top-0 z-40 bg-white/95 dark:bg-[#11151D]/95 backdrop-blur-md border-b border-[#E4E7EC] dark:border-[#232B38] shadow-[0_2px_12px_rgba(2,6,12,0.04)] transition-colors duration-200">
      <div className="max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2 sm:gap-5 lg:gap-8">
        {/* Zone 1: Brand mark */}
        <button
          type="button"
          onClick={() => onNavigate('storefront')}
          className="inline-flex items-center gap-2 font-display text-lg sm:text-xl lg:text-2xl font-extrabold tracking-tight text-[#101828] dark:text-[#F2F4F7] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E11D48] dark:focus-visible:outline-[#FB7185]"
        >
          <span
            aria-hidden="true"
            className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-[#E11D48] dark:bg-[#FB7185] flex items-center justify-center text-white dark:text-[#0C0F14] shrink-0 shadow-xs"
          >
            <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current">
              <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5A2.5 2.5 0 1 1 12 6a2.5 2.5 0 0 1 0 5.5z" />
            </svg>
          </span>
          <span>Savora</span>
        </button>

        {/* Zone 2: Navigation links strictly between Savora and Checkout */}
        <nav
          aria-label="Primary navigation"
          className="flex-1 min-w-0 flex items-center justify-start sm:justify-center gap-2.5 sm:gap-4 lg:gap-7 overflow-x-auto sm:overflow-visible"
        >
          {navItems.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={item.onClick}
              className={`relative py-2 text-xs sm:text-sm font-semibold tracking-tight whitespace-nowrap shrink-0 tabular-nums transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E11D48] dark:focus-visible:outline-[#FB7185] ${
                item.isActive
                  ? 'text-[#E11D48] dark:text-[#FB7185]'
                  : 'text-[#475467] hover:text-[#E11D48] dark:text-[#CBD5E1] dark:hover:text-[#FB7185]'
              }`}
            >
              {item.label}
              {item.isActive && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 -bottom-[1px] h-[2.5px] rounded-full bg-[#FB7185]"
                />
              )}
            </button>
          ))}
        </nav>

        {/* Zone 3: Theme Switch + Checkout CTA */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            className="w-8 h-8 sm:w-9 sm:h-9 lg:w-10 lg:h-10 rounded-lg border border-[#E4E7EC] dark:border-[#2A3342] bg-[#F7F8FA] dark:bg-[#1D2430] text-[#475467] dark:text-[#FB7185] hover:border-[#FB7185]/50 flex items-center justify-center transition-colors cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E11D48] dark:focus-visible:outline-[#FB7185]"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => onNavigate('payment')}
            className="inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-3.5 lg:px-4 py-1.5 sm:py-2 rounded-lg bg-[#E11D48] hover:bg-[#BE123C] text-white dark:bg-[#FB7185] dark:hover:bg-[#F43F5E] dark:text-[#0C0F14] text-xs lg:text-sm font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer shadow-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E11D48] dark:focus-visible:outline-[#FB7185]"
          >
            <ShoppingBag className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            <span className="tabular-nums">
              {cartCount > 0 ? `Checkout · ₹${cartTotal.toFixed(0)}` : 'Checkout'}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
};
