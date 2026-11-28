import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  SEED_COUPONS,
  SEED_MENU_ITEMS,
  SEED_NOTIFICATIONS,
  SEED_ORDERS,
  SEED_RESTAURANTS,
  SEED_REVIEWS,
  SEED_USERS,
} from './data/seedData';
import {
  ActiveWorkspace,
  CartItem,
  Coupon,
  FoodItem,
  Order,
  OrderStatus,
  PaymentMethod,
  Restaurant,
  Review,
  SystemNotification,
  UserAccount,
  UserRole,
} from './types';
import { TopBar } from './components/TopBar';
import { StorefrontView } from './components/StorefrontView';
import { LoginView } from './components/LoginView';
import { PaymentView } from './components/PaymentView';
import { OrdersTrackerView } from './components/OrdersTrackerView';
import { KitchenPortalView } from './components/KitchenPortalView';
import { AdminDashboardView } from './components/AdminDashboardView';
import { SystemGuideView } from './components/SystemGuideView';
import { CartCheckoutDrawer } from './components/CartCheckoutDrawer';
import {
  NotificationsDrawer,
  WishlistDrawer,
} from './components/AccountAndAlertsModals';

export default function App() {
  const [workspace, setWorkspace] = useState<ActiveWorkspace>('storefront');
  const [loading, setLoading] = useState(true);

  const [users, setUsers] = useState<UserAccount[]>(SEED_USERS);
  const [currentUser, setCurrentUser] = useState<UserAccount | null>(SEED_USERS[0]);
  const [restaurants, setRestaurants] = useState<Restaurant[]>(SEED_RESTAURANTS);
  const [menuItems, setMenuItems] = useState<FoodItem[]>(SEED_MENU_ITEMS);
  const [orders, setOrders] = useState<Order[]>(SEED_ORDERS);
  const [reviews, setReviews] = useState<Review[]>(SEED_REVIEWS);
  const [notifications, setNotifications] = useState<SystemNotification[]>(SEED_NOTIFICATIONS);
  const [coupons, setCoupons] = useState<Coupon[]>(SEED_COUPONS);

  const [cart, setCart] = useState<CartItem[]>([
    { item: SEED_MENU_ITEMS[0], quantity: 1 },
  ]);
  const [wishlistIds, setWishlistIds] = useState<string[]>(['ITM-02', 'ITM-05']);

  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isWishlistOpen, setIsWishlistOpen] = useState(false);
  const [focusedOrderId, setFocusedOrderId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3000);
  }, []);

  const refreshState = useCallback(async () => {
    try {
      const res = await fetch('/api/state');
      if (!res.ok) return;
      const data = await res.json();
      setUsers(data.users);
      setRestaurants(data.restaurants);
      setMenuItems(data.menuItems);
      setOrders(data.orders);
      setReviews(data.reviews);
      setNotifications(data.notifications);
      if (data.coupons) setCoupons(data.coupons);
      setCurrentUser((prev) => {
        if (!prev) return null;
        return data.users.find((u: UserAccount) => u.id === prev.id) || data.users[0] || null;
      });
    } catch {
      // Keep local seed state if backend is unreachable
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshState();
  }, [refreshState]);

  const cartCount = useMemo(
    () => cart.reduce((sum, entry) => sum + entry.quantity, 0),
    [cart]
  );

  const cartTotal = useMemo(
    () => cart.reduce((sum, entry) => sum + entry.item.price * entry.quantity, 0),
    [cart]
  );

  const activeOrderCount = useMemo(
    () =>
      orders.filter((o) =>
        ['Pending', 'Confirmed', 'Preparing', 'Dispatched', 'Out for Delivery'].includes(
          o.status
        )
      ).length,
    [orders]
  );

  const userNotifications = useMemo(() => {
    if (!currentUser) return notifications;
    const filtered = notifications.filter((n) => n.userId === currentUser.id);
    return filtered.length > 0 ? filtered : notifications;
  }, [notifications, currentUser]);

  const unreadAlertsCount = useMemo(
    () => userNotifications.filter((n) => !n.read).length,
    [userNotifications]
  );

  const wishlistItems = useMemo(
    () => menuItems.filter((m) => wishlistIds.includes(m.id)),
    [menuItems, wishlistIds]
  );

  // Cart Handlers
  const handleAddToCart = (item: FoodItem, kitchenNote?: string) => {
    setCart((prev) => {
      // Single-kitchen cart guardrail for clean order dispatch, or replace promptless with clear notification
      if (prev.length > 0 && prev[0].item.restaurantId !== item.restaurantId) {
        const restName =
          restaurants.find((r) => r.id === item.restaurantId)?.name || 'this kitchen';
        showToast(`Switched order bag to ${restName}`);
        return [{ item, quantity: 1, kitchenNote }];
      }
      const idx = prev.findIndex((c) => c.item.id === item.id);
      if (idx !== -1) {
        const next = [...prev];
        next[idx] = {
          ...next[idx],
          quantity: next[idx].quantity + 1,
          kitchenNote: kitchenNote || next[idx].kitchenNote,
        };
        return next;
      }
      return [...prev, { item, quantity: 1, kitchenNote }];
    });
    showToast(`Added ${item.name} to bag`);
  };

  const handleUpdateCartQty = (itemId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((c) =>
          c.item.id === itemId ? { ...c, quantity: c.quantity + delta } : c
        )
        .filter((c) => c.quantity > 0)
    );
  };

  const handleRemoveCartItem = (itemId: string) => {
    setCart((prev) => prev.filter((c) => c.item.id !== itemId));
  };

  const handleToggleWishlist = (itemId: string) => {
    setWishlistIds((prev) =>
      prev.includes(itemId) ? prev.filter((id) => id !== itemId) : [...prev, itemId]
    );
  };

  // Account Handlers
  const handleRegisterUser = async (payload: {
    name: string;
    email: string;
    phone: string;
    address: string;
    role: UserRole;
    tastePreferences: string[];
    allergies: string[];
  }) => {
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Registration failed');
    }
    setUsers((prev) => [data, ...prev]);
    setCurrentUser(data);
    showToast(`Welcome, ${data.name}`);
  };

  const handleUpdateUser = async (id: string, patch: Partial<UserAccount>) => {
    const res = await fetch(`/api/users/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    });
    if (res.ok) {
      const updated: UserAccount = await res.json();
      setUsers((prev) => prev.map((u) => (u.id === id ? updated : u)));
      if (currentUser?.id === id) setCurrentUser(updated);
      showToast('Account updated');
    }
  };

  // Order Handlers
  const handlePlaceOrder = async (payload: {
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
  }): Promise<Order> => {
    const res = await fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Failed to place order');
    }
    await refreshState();
    return data;
  };

  const handleUpdateOrderStatus = async (
    orderId: string,
    status: OrderStatus,
    note?: string
  ) => {
    const res = await fetch(`/api/orders/${orderId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status, note }),
    });
    if (res.ok) {
      await refreshState();
      showToast(`${orderId} marked as ${status}`);
    }
  };

  const handleCancelOrder = async (orderId: string, reason: string) => {
    const res = await fetch(`/api/orders/${orderId}/cancel`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reason }),
    });
    if (res.ok) {
      await refreshState();
      showToast(`Cancelled ${orderId}`);
    } else {
      const err = await res.json();
      showToast(err.error || 'Unable to cancel order');
    }
  };

  const handleSubmitReview = async (payload: {
    orderId: string;
    itemId?: string;
    restaurantId: string;
    customerName: string;
    rating: number;
    comment: string;
  }) => {
    const res = await fetch('/api/reviews', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      await refreshState();
      showToast('Thank you for your feedback');
    }
  };

  // Menu & Restaurant Management Handlers
  const handleAddMenuItem = async (
    payload: Omit<FoodItem, 'id' | 'rating' | 'reviewCount'>
  ) => {
    const res = await fetch('/api/menu', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      await refreshState();
      showToast(`Added ${payload.name} to menu`);
    }
  };

  const handleUpdateMenuItem = async (id: string, patch: Partial<FoodItem>) => {
    const res = await fetch(`/api/menu/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    });
    if (res.ok) {
      await refreshState();
      showToast('Menu item updated');
    }
  };

  const handleDeleteMenuItem = async (id: string) => {
    const res = await fetch(`/api/menu/${id}`, { method: 'DELETE' });
    if (res.ok) {
      await refreshState();
      showToast('Menu item removed');
    }
  };

  const handleAddRestaurant = async (payload: Partial<Restaurant>) => {
    const res = await fetch('/api/restaurants', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      await refreshState();
      showToast(`Onboarded ${payload.name}`);
    }
  };

  const handleUpdateRestaurant = async (id: string, patch: Partial<Restaurant>) => {
    const res = await fetch(`/api/restaurants/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    });
    if (res.ok) {
      await refreshState();
      showToast('Restaurant updated');
    }
  };

  const handleMarkAllRead = async () => {
    await fetch('/api/notifications/read-all', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: currentUser?.id }),
    });
    await refreshState();
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F7F4] text-[#0F241E]">
      <TopBar
        activeWorkspace={workspace}
        onNavigate={setWorkspace}
        cartCount={cartCount}
        cartTotal={cartTotal}
        onOpenCart={() => setIsCartOpen(true)}
        activeOrderCount={activeOrderCount}
      />

      <main className="flex-1">
        {loading ? (
          <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-12 space-y-6">
            <div className="h-80 bg-zinc-200/70 rounded-2xl animate-pulse" />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="h-72 bg-zinc-200/70 rounded-xl animate-pulse" />
              <div className="h-72 bg-zinc-200/70 rounded-xl animate-pulse" />
              <div className="h-72 bg-zinc-200/70 rounded-xl animate-pulse" />
            </div>
          </div>
        ) : (
          <>
            {workspace === 'storefront' && (
              <StorefrontView
                currentUser={currentUser}
                restaurants={restaurants}
                menuItems={menuItems}
                reviews={reviews}
                cart={cart}
                wishlistIds={wishlistIds}
                unreadAlertsCount={unreadAlertsCount}
                onAddToCart={handleAddToCart}
                onUpdateCartQty={handleUpdateCartQty}
                onToggleWishlist={handleToggleWishlist}
                onOpenAccount={() => setWorkspace('login')}
                onOpenNotifications={() => setIsNotificationsOpen(true)}
                onOpenWishlist={() => setIsWishlistOpen(true)}
              />
            )}

            {workspace === 'login' && (
              <LoginView
                currentUser={currentUser}
                allUsers={users}
                onSignIn={(u) => {
                  setCurrentUser(u);
                  showToast(`Signed in as ${u.name}`);
                }}
                onRegisterUser={handleRegisterUser}
                onUpdateUser={handleUpdateUser}
                onLogout={() => {
                  setCurrentUser(null);
                  showToast('Logged out');
                }}
                onNavigate={setWorkspace}
              />
            )}

            {workspace === 'payment' && (
              <PaymentView
                cart={cart}
                restaurants={restaurants}
                menuItems={menuItems}
                coupons={coupons}
                orders={orders}
                currentUser={currentUser}
                onAddToCart={(item) => handleAddToCart(item)}
                onClearCart={() => setCart([])}
                onPlaceOrder={handlePlaceOrder}
                onNavigate={setWorkspace}
                onTrackOrder={(orderId) => {
                  setFocusedOrderId(orderId);
                  setWorkspace('orders');
                }}
              />
            )}

            {workspace === 'orders' && (
              <OrdersTrackerView
                orders={orders}
                currentUser={currentUser}
                focusedOrderId={focusedOrderId}
                onSelectOrder={setFocusedOrderId}
                onCancelOrder={handleCancelOrder}
                onSubmitReview={handleSubmitReview}
              />
            )}

            {workspace === 'kitchen' && (
              <KitchenPortalView
                restaurants={restaurants}
                menuItems={menuItems}
                orders={orders}
                onUpdateOrderStatus={handleUpdateOrderStatus}
                onAddMenuItem={handleAddMenuItem}
                onUpdateMenuItem={handleUpdateMenuItem}
                onDeleteMenuItem={handleDeleteMenuItem}
                onNavigate={setWorkspace}
              />
            )}

            {workspace === 'admin' && (
              <AdminDashboardView
                orders={orders}
                restaurants={restaurants}
                users={users}
                onUpdateOrderStatus={handleUpdateOrderStatus}
                onAddRestaurant={handleAddRestaurant}
                onUpdateRestaurant={handleUpdateRestaurant}
                onUpdateUser={handleUpdateUser}
                onNavigate={setWorkspace}
              />
            )}

            {workspace === 'guide' && (
              <SystemGuideView
                users={users}
                restaurants={restaurants}
                menuItems={menuItems}
                orders={orders}
                onNavigate={setWorkspace}
                onOpenCart={() => setIsCartOpen(true)}
              />
            )}
          </>
        )}
      </main>

      <footer className="border-t border-emerald-950 bg-[#0D241E] text-[#C4D3CD] mt-14">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-7 flex flex-wrap items-center justify-between gap-4 text-xs">
          <p className="font-display font-semibold text-sm text-white">
            Savora · Online Food Delivery & Restaurant Management System · Bengaluru, India
          </p>
          <div className="flex flex-wrap items-center gap-6">
            <button
              type="button"
              onClick={() => setWorkspace('storefront')}
              className="hover:text-[#F59E0B] transition-colors cursor-pointer"
            >
              Customer Storefront
            </button>
            <button
              type="button"
              onClick={() => setWorkspace('login')}
              className="hover:text-[#F59E0B] transition-colors cursor-pointer"
            >
              Login & Account
            </button>
            <button
              type="button"
              onClick={() => setWorkspace('payment')}
              className="hover:text-[#F59E0B] transition-colors cursor-pointer"
            >
              Payment Portal
            </button>
            <button
              type="button"
              onClick={() => setWorkspace('orders')}
              className="hover:text-[#F59E0B] transition-colors cursor-pointer"
            >
              Live Tracking
            </button>
            <button
              type="button"
              onClick={() => setWorkspace('kitchen')}
              className="hover:text-[#F59E0B] transition-colors cursor-pointer"
            >
              Kitchen Portal
            </button>
            <button
              type="button"
              onClick={() => setWorkspace('admin')}
              className="hover:text-[#F59E0B] transition-colors cursor-pointer"
            >
              Admin Console
            </button>
            <button
              type="button"
              onClick={() => setWorkspace('guide')}
              className="hover:text-[#F59E0B] transition-colors cursor-pointer"
            >
              System Guide
            </button>
          </div>
        </div>
      </footer>

      {/* Drawers & Modals */}
      <CartCheckoutDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        cart={cart}
        restaurants={restaurants}
        coupons={coupons}
        currentUser={currentUser}
        onUpdateQty={handleUpdateCartQty}
        onRemoveItem={handleRemoveCartItem}
        onClearCart={() => setCart([])}
        onPlaceOrder={handlePlaceOrder}
        onProceedToPayment={() => setWorkspace('payment')}
        onTrackOrder={(orderId) => {
          setFocusedOrderId(orderId);
          setWorkspace('orders');
        }}
      />

      <NotificationsDrawer
        isOpen={isNotificationsOpen}
        onClose={() => setIsNotificationsOpen(false)}
        notifications={userNotifications}
        onMarkAllRead={handleMarkAllRead}
        onInspectOrder={(orderId) => {
          setFocusedOrderId(orderId);
          setWorkspace('orders');
        }}
      />

      <WishlistDrawer
        isOpen={isWishlistOpen}
        onClose={() => setIsWishlistOpen(false)}
        items={wishlistItems}
        onRemove={handleToggleWishlist}
        onAddToCart={(item) => handleAddToCart(item)}
      />

      {/* Non-intrusive Action Feedback Toast */}
      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-lg bg-[#0D241E] text-[#F9FAF7] text-xs font-semibold shadow-lg border border-[#F59E0B]/40"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
