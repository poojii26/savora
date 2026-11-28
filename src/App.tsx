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

  async function safeJson<T>(res: Response): Promise<{ isJson: boolean; data: T | null }> {
    const ct = res.headers.get('content-type') || '';
    if (!ct.includes('application/json')) {
      return { isJson: false, data: null };
    }
    try {
      const data = (await res.json()) as T;
      return { isJson: true, data };
    } catch {
      return { isJson: false, data: null };
    }
  }

  const refreshState = useCallback(async () => {
    try {
      const res = await fetch('/api/state');
      const ct = res.headers.get('content-type') || '';
      if (res.ok && ct.includes('application/json')) {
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
        return;
      }
      // Static/shared fallback hydration from localStorage if available
      const saved = window.localStorage.getItem('savora_local_fallback_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.users) setUsers(parsed.users);
        if (parsed.restaurants) setRestaurants(parsed.restaurants);
        if (parsed.menuItems) setMenuItems(parsed.menuItems);
        if (parsed.orders) setOrders(parsed.orders);
        if (parsed.reviews) setReviews(parsed.reviews);
        if (parsed.notifications) setNotifications(parsed.notifications);
      }
    } catch {
      // Hydrate from localStorage fallback if backend is unreachable
      try {
        const saved = window.localStorage.getItem('savora_local_fallback_v1');
        if (saved) {
          const parsed = JSON.parse(saved);
          if (parsed.users) setUsers(parsed.users);
          if (parsed.restaurants) setRestaurants(parsed.restaurants);
          if (parsed.menuItems) setMenuItems(parsed.menuItems);
          if (parsed.orders) setOrders(parsed.orders);
          if (parsed.reviews) setReviews(parsed.reviews);
          if (parsed.notifications) setNotifications(parsed.notifications);
        }
      } catch {
        // Keep local seed state
      }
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

  const persistLocalSnapshot = useCallback(
    (patch: Partial<{
      users: UserAccount[];
      restaurants: Restaurant[];
      menuItems: FoodItem[];
      orders: Order[];
      reviews: Review[];
      notifications: SystemNotification[];
    }>) => {
      try {
        window.localStorage.setItem(
          'savora_local_fallback_v1',
          JSON.stringify({
            users: patch.users ?? users,
            restaurants: patch.restaurants ?? restaurants,
            menuItems: patch.menuItems ?? menuItems,
            orders: patch.orders ?? orders,
            reviews: patch.reviews ?? reviews,
            notifications: patch.notifications ?? notifications,
          })
        );
      } catch {
        // Ignore storage quota errors
      }
    },
    [users, restaurants, menuItems, orders, reviews, notifications]
  );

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
    const existingLocal = users.find(
      (u) => u.email.toLowerCase() === payload.email.trim().toLowerCase()
    );
    let apiError: string | null = null;
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const { isJson, data } = await safeJson<UserAccount & { error?: string }>(res);
      if (isJson && data) {
        if (!res.ok) {
          apiError = data.error || 'Registration failed';
        } else {
          setUsers((prev) => [data, ...prev]);
          setCurrentUser(data);
          showToast(`Welcome, ${data.name}`);
          return;
        }
      }
    } catch {
      // Network or CORS error — fall through to client-side fallback
    }
    if (apiError) {
      throw new Error(apiError);
    }

    // Fallback when running on static shared preview without backend /api
    if (existingLocal) {
      throw new Error('An account with this email already exists.');
    }
    const newUser: UserAccount = {
      id: `USR-${Math.floor(300 + Math.random() * 600)}`,
      name: payload.name.trim(),
      email: payload.email.trim(),
      phone: payload.phone.trim() || '+91 98450 22190',
      role: payload.role === 'restaurant_owner' || payload.role === 'admin' ? payload.role : 'customer',
      status: 'Active',
      addresses: payload.address ? [payload.address] : ['100 Feet Road, Indiranagar, Bengaluru 560038'],
      activeAddress: payload.address || '100 Feet Road, Indiranagar, Bengaluru 560038',
      tastePreferences: payload.tastePreferences.length ? payload.tastePreferences : ['Umami'],
      allergies: payload.allergies,
      joinedDate: new Date().toISOString().slice(0, 10),
    };
    const nextUsers = [newUser, ...users];
    setUsers(nextUsers);
    setCurrentUser(newUser);
    persistLocalSnapshot({ users: nextUsers });
    showToast(`Welcome, ${newUser.name}`);
  };

  const handleUpdateUser = async (id: string, patch: Partial<UserAccount>) => {
    try {
      const res = await fetch(`/api/users/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      });
      const { isJson, data } = await safeJson<UserAccount>(res);
      if (res.ok && isJson && data) {
        setUsers((prev) => prev.map((u) => (u.id === id ? data : u)));
        if (currentUser?.id === id) setCurrentUser(data);
        showToast('Account updated');
        return;
      }
    } catch {
      // Fallback below
    }
    const nextUsers = users.map((u) => (u.id === id ? { ...u, ...patch } : u));
    setUsers(nextUsers);
    if (currentUser?.id === id) setCurrentUser({ ...currentUser, ...patch });
    persistLocalSnapshot({ users: nextUsers });
    showToast('Account updated');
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
    let apiError: string | null = null;
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const { isJson, data } = await safeJson<Order & { error?: string }>(res);
      if (isJson && data) {
        if (!res.ok) {
          apiError = data.error || 'Failed to place order';
        } else {
          await refreshState();
          return data;
        }
      }
    } catch {
      // Network error — fall through to client-side fallback
    }
    if (apiError) {
      throw new Error(apiError);
    }

    const orderId = `ORD-${Math.floor(4830 + Math.random() * 5000)}`;
    const paymentId = `PAY-${Math.floor(100000 + Math.random() * 899999)}`;
    const isCOD = payload.paymentMethod === 'Cash on Delivery';
    const timeLabel = new Date().toTimeString().slice(0, 5);
    const localOrder: Order = {
      orderId,
      customerId: payload.customerId,
      customerName: payload.customerName,
      customerPhone: payload.customerPhone,
      restaurantId: payload.restaurantId,
      restaurantName: payload.restaurantName,
      items: payload.items,
      orderDate: new Date().toISOString(),
      status: 'Pending',
      subtotal: payload.subtotal,
      discountAmount: payload.discountAmount,
      couponCode: payload.couponCode,
      deliveryFee: payload.deliveryFee,
      totalAmount: payload.totalAmount,
      paymentId,
      paymentMethod: payload.paymentMethod,
      paymentStatus: isCOD ? 'Pending COD' : 'Paid',
      deliveryAddress: payload.deliveryAddress,
      ecoDelivery: payload.ecoDelivery,
      groupOrder: payload.groupOrder,
      estimatedMinutes: 25,
      timeline: [
        {
          status: 'Pending',
          timestamp: timeLabel,
          note: isCOD
            ? 'Order placed with Cash on Delivery verification'
            : `Order placed & ${payload.paymentMethod} verified (${paymentId})`,
        },
      ],
    };
    const nextOrders = [localOrder, ...orders];
    setOrders(nextOrders);
    persistLocalSnapshot({ orders: nextOrders });
    return localOrder;
  };

  const handleUpdateOrderStatus = async (
    orderId: string,
    status: OrderStatus,
    note?: string
  ) => {
    try {
      const res = await fetch(`/api/orders/${orderId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, note }),
      });
      const { isJson } = await safeJson(res);
      if (res.ok && isJson) {
        await refreshState();
        showToast(`${orderId} marked as ${status}`);
        return;
      }
    } catch {
      // Fallback below
    }
    const timeLabel = new Date().toTimeString().slice(0, 5);
    const nextOrders = orders.map((o) =>
      o.orderId === orderId
        ? {
            ...o,
            status,
            timeline: [...o.timeline, { status, timestamp: timeLabel, note: note || `Marked as ${status}` }],
          }
        : o
    );
    setOrders(nextOrders);
    persistLocalSnapshot({ orders: nextOrders });
    showToast(`${orderId} marked as ${status}`);
  };

  const handleCancelOrder = async (orderId: string, reason: string) => {
    try {
      const res = await fetch(`/api/orders/${orderId}/cancel`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason }),
      });
      const { isJson, data } = await safeJson<{ error?: string }>(res);
      if (isJson) {
        if (res.ok) {
          await refreshState();
          showToast(`Cancelled ${orderId}`);
        } else {
          showToast(data?.error || 'Unable to cancel order');
        }
        return;
      }
    } catch {
      // Fallback below
    }
    const target = orders.find((o) => o.orderId === orderId);
    if (!target || !['Pending', 'Confirmed', 'Preparing'].includes(target.status)) {
      showToast(`Cannot cancel order once ${target?.status || 'dispatched'}.`);
      return;
    }
    const timeLabel = new Date().toTimeString().slice(0, 5);
    const nextOrders = orders.map((o) =>
      o.orderId === orderId
        ? {
            ...o,
            status: 'Cancelled' as OrderStatus,
            paymentStatus: (o.paymentStatus === 'Paid' ? 'Refunded' : 'Pending COD') as Order['paymentStatus'],
            timeline: [...o.timeline, { status: 'Cancelled' as OrderStatus, timestamp: timeLabel, note: reason }],
          }
        : o
    );
    setOrders(nextOrders);
    persistLocalSnapshot({ orders: nextOrders });
    showToast(`Cancelled ${orderId}`);
  };

  const handleSubmitReview = async (payload: {
    orderId: string;
    itemId?: string;
    restaurantId: string;
    customerName: string;
    rating: number;
    comment: string;
  }) => {
    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const { isJson } = await safeJson(res);
      if (res.ok && isJson) {
        await refreshState();
        showToast('Thank you for your feedback');
        return;
      }
    } catch {
      // Fallback below
    }
    const newRev: Review = {
      id: `REV-${Math.floor(100 + Math.random() * 899)}`,
      ...payload,
      createdAt: 'Just now',
    };
    const nextReviews = [newRev, ...reviews];
    const nextOrders = orders.map((o) => (o.orderId === payload.orderId ? { ...o, reviewed: true } : o));
    setReviews(nextReviews);
    setOrders(nextOrders);
    persistLocalSnapshot({ reviews: nextReviews, orders: nextOrders });
    showToast('Thank you for your feedback');
  };

  // Menu & Restaurant Management Handlers
  const handleAddMenuItem = async (
    payload: Omit<FoodItem, 'id' | 'rating' | 'reviewCount'>
  ) => {
    try {
      const res = await fetch('/api/menu', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const { isJson } = await safeJson(res);
      if (res.ok && isJson) {
        await refreshState();
        showToast(`Added ${payload.name} to menu`);
        return;
      }
    } catch {
      // Fallback below
    }
    const newItem: FoodItem = {
      ...payload,
      id: `ITM-${Math.floor(100 + Math.random() * 899)}`,
      rating: 4.8,
      reviewCount: 1,
    };
    const nextMenu = [newItem, ...menuItems];
    setMenuItems(nextMenu);
    persistLocalSnapshot({ menuItems: nextMenu });
    showToast(`Added ${payload.name} to menu`);
  };

  const handleUpdateMenuItem = async (id: string, patch: Partial<FoodItem>) => {
    try {
      const res = await fetch(`/api/menu/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      });
      const { isJson } = await safeJson(res);
      if (res.ok && isJson) {
        await refreshState();
        showToast('Menu item updated');
        return;
      }
    } catch {
      // Fallback below
    }
    const nextMenu = menuItems.map((m) => (m.id === id ? { ...m, ...patch } : m));
    setMenuItems(nextMenu);
    persistLocalSnapshot({ menuItems: nextMenu });
    showToast('Menu item updated');
  };

  const handleDeleteMenuItem = async (id: string) => {
    try {
      const res = await fetch(`/api/menu/${id}`, { method: 'DELETE' });
      const { isJson } = await safeJson(res);
      if (res.ok && isJson) {
        await refreshState();
        showToast('Menu item removed');
        return;
      }
    } catch {
      // Fallback below
    }
    const nextMenu = menuItems.filter((m) => m.id !== id);
    setMenuItems(nextMenu);
    persistLocalSnapshot({ menuItems: nextMenu });
    showToast('Menu item removed');
  };

  const handleAddRestaurant = async (payload: Partial<Restaurant>) => {
    try {
      const res = await fetch('/api/restaurants', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const { isJson } = await safeJson(res);
      if (res.ok && isJson) {
        await refreshState();
        showToast(`Onboarded ${payload.name}`);
        return;
      }
    } catch {
      // Fallback below
    }
    const newRest: Restaurant = {
      id: `RST-${Math.floor(10 + Math.random() * 89)}`,
      name: payload.name || 'New Bengaluru Kitchen',
      location: payload.location || 'Indiranagar, Bengaluru',
      cuisine: payload.cuisine || 'Indian Contemporary',
      rating: 4.8,
      reviewCount: 1,
      prepTimeMinutes: payload.prepTimeMinutes || 20,
      deliveryFee: payload.deliveryFee || 35,
      isOpen: payload.isOpen ?? true,
      ecoCertified: Boolean(payload.ecoCertified ?? true),
      description: payload.description || 'Freshly prepared Bengaluru cuisine',
      ownerId: payload.ownerId || currentUser?.id || 'USR-102',
      accentTone: payload.accentTone || '#EA580C',
    };
    const nextRest = [...restaurants, newRest];
    setRestaurants(nextRest);
    persistLocalSnapshot({ restaurants: nextRest });
    showToast(`Onboarded ${newRest.name}`);
  };

  const handleUpdateRestaurant = async (id: string, patch: Partial<Restaurant>) => {
    try {
      const res = await fetch(`/api/restaurants/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      });
      const { isJson } = await safeJson(res);
      if (res.ok && isJson) {
        await refreshState();
        showToast('Restaurant updated');
        return;
      }
    } catch {
      // Fallback below
    }
    const nextRest = restaurants.map((r) => (r.id === id ? { ...r, ...patch } : r));
    setRestaurants(nextRest);
    persistLocalSnapshot({ restaurants: nextRest });
    showToast('Restaurant updated');
  };

  const handleMarkAllRead = async () => {
    try {
      const res = await fetch('/api/notifications/read-all', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: currentUser?.id }),
      });
      const { isJson } = await safeJson(res);
      if (res.ok && isJson) {
        await refreshState();
        return;
      }
    } catch {
      // Fallback below
    }
    const nextNotes = notifications.map((n) =>
      !currentUser || n.userId === currentUser.id ? { ...n, read: true } : n
    );
    setNotifications(nextNotes);
    persistLocalSnapshot({ notifications: nextNotes });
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
