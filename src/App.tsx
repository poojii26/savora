import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import {
  SEED_COUPONS,
  SEED_MENU_ITEMS,
  SEED_NOTIFICATIONS,
  SEED_ORDERS,
  SEED_RESTAURANTS,
  SEED_REVIEWS,
  SEED_USERS,
} from './data/seedData';
import { auth, googleAuthProvider } from './lib/firebase';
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
import { ProfileView } from './components/ProfileView';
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
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof document !== 'undefined') {
      return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
    }
    return 'light';
  });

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

  // In-memory auth session token (never stored in localStorage)
  const bearerTokenRef = useRef<string | null>(null);
  const tokenTypeRef = useRef<'firebase' | 'demo' | null>(null);
  const explicitLogoutRef = useRef(false);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3200);
  }, []);

  const handleToggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark';
      if (typeof document !== 'undefined') {
        document.documentElement.classList.toggle('dark', next === 'dark');
      }
      try {
        window.localStorage.setItem('savora_theme_v1', next);
      } catch {
        // Ignore storage quota errors
      }
      return next;
    });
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

  const getAuthHeaders = useCallback(
    async (extra?: Record<string, string>): Promise<Record<string, string>> => {
      if (tokenTypeRef.current === 'firebase' && auth.currentUser) {
        try {
          bearerTokenRef.current = await auth.currentUser.getIdToken();
        } catch {
          // Keep existing token if refresh fails
        }
      }
      return {
        ...(extra || {}),
        ...(bearerTokenRef.current
          ? { Authorization: `Bearer ${bearerTokenRef.current}` }
          : {}),
      };
    },
    []
  );

  const refreshState = useCallback(async () => {
    try {
      const headers = await getAuthHeaders();
      const res = await fetch('/api/state', { headers });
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
          return data.users.find((u: UserAccount) => u.id === prev.id) || prev;
        });
        return;
      }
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
  }, [getAuthHeaders]);

  const startDemoSession = useCallback(async (userId: string) => {
    try {
      const res = await fetch('/api/auth/demo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId }),
      });
      const ct = res.headers.get('content-type') || '';
      if (res.ok && ct.includes('application/json')) {
        const data = (await res.json()) as { user: UserAccount; token: string };
        bearerTokenRef.current = data.token;
        tokenTypeRef.current = 'demo';
        explicitLogoutRef.current = false;
        setCurrentUser(data.user);
        return data.user;
      }
    } catch {
      // Static fallback handled by caller if needed
    }
    return null;
  }, []);

  useEffect(() => {
    let active = true;
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (!active) return;
      if (fbUser) {
        try {
          const idToken = await fbUser.getIdToken();
          bearerTokenRef.current = idToken;
          tokenTypeRef.current = 'firebase';
          explicitLogoutRef.current = false;
          const res = await fetch('/api/auth/sync', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${idToken}`,
            },
            body: JSON.stringify({ name: fbUser.displayName || undefined }),
          });
          const ct = res.headers.get('content-type') || '';
          if (res.ok && ct.includes('application/json')) {
            const data = (await res.json()) as { user: UserAccount };
            if (active && data.user) {
              setCurrentUser(data.user);
            }
          }
        } catch {
          // Keep session fallback
        }
        await refreshState();
      } else {
        if (!bearerTokenRef.current && !explicitLogoutRef.current) {
          await startDemoSession('USR-101');
        }
        await refreshState();
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [refreshState, startDemoSession]);

  const cartCount = useMemo(
    () => cart.reduce((sum, entry) => sum + entry.quantity, 0),
    [cart]
  );

  const cartTotal = useMemo(
    () => cart.reduce((sum, entry) => sum + entry.item.price * entry.quantity, 0),
    [cart]
  );

  const activeOrderCount = useMemo(() => {
    if (!currentUser) return 0;
    const scoped =
      currentUser.role === 'admin'
        ? orders
        : orders.filter((o) => o.customerId === currentUser.id);
    return scoped.filter((o) =>
      ['Pending', 'Confirmed', 'Preparing', 'Dispatched', 'Out for Delivery'].includes(
        o.status
      )
    ).length;
  }, [orders, currentUser]);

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

  const handleReorder = (order: Order) => {
    const restored: CartItem[] = [];
    for (const snap of order.items) {
      const matched = menuItems.find(
        (m) =>
          (m.id === snap.itemId || m.name.toLowerCase() === snap.name.toLowerCase()) &&
          m.available
      );
      if (matched) {
        restored.push({
          item: matched,
          quantity: Math.max(1, snap.quantity),
          kitchenNote: snap.kitchenNote,
        });
      }
    }
    if (restored.length === 0) {
      showToast('Dishes from this order are currently unavailable.');
      return;
    }
    setCart(restored);
    setIsCartOpen(true);
    showToast(
      `Loaded ${restored.length} dish${restored.length > 1 ? 'es' : ''} from ${order.orderId} into bag`
    );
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

  // Auth & Account Handlers
  const handleSignIn = async (user: UserAccount) => {
    if (auth.currentUser) {
      try {
        await signOut(auth);
      } catch {
        // Ignore signOut error
      }
    }
    const synced = await startDemoSession(user.id);
    if (synced) {
      await refreshState();
      showToast(`Signed in as ${synced.name}`);
      return;
    }
    explicitLogoutRef.current = false;
    setCurrentUser(user);
    showToast(`Signed in as ${user.name}`);
  };

  const handleEmailLogin = async (email: string, password: string) => {
    if (auth.currentUser) {
      try {
        await signOut(auth);
      } catch {
        // Ignore signOut error
      }
    }
    let apiError: string | null = null;
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const { isJson, data } = await safeJson<{
        user?: UserAccount;
        token?: string;
        error?: string;
      }>(res);
      if (isJson && data) {
        if (!res.ok || !data.user || !data.token) {
          apiError = data.error || 'Unable to sign in with those credentials.';
        } else {
          bearerTokenRef.current = data.token;
          tokenTypeRef.current = 'demo';
          explicitLogoutRef.current = false;
          setCurrentUser(data.user);
          await refreshState();
          showToast(`Signed in as ${data.user.name}`);
          return;
        }
      }
    } catch {
      // Static fallback below
    }
    if (apiError) {
      throw new Error(apiError);
    }

    const match = users.find((u) => u.email.toLowerCase() === email.toLowerCase());
    if (!match) {
      throw new Error(
        'No account found with that email. Use Google Sign-In, a quick demo card, or create an account.'
      );
    }
    if (match.status === 'Suspended') {
      throw new Error('This account is suspended by an administrator.');
    }
    explicitLogoutRef.current = false;
    setCurrentUser(match);
    showToast(`Signed in as ${match.name}`);
  };

  const handleGoogleSignIn = async () => {
    const cred = await signInWithPopup(auth, googleAuthProvider);
    const idToken = await cred.user.getIdToken();
    bearerTokenRef.current = idToken;
    tokenTypeRef.current = 'firebase';
    explicitLogoutRef.current = false;
    const res = await fetch('/api/auth/sync', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({ name: cred.user.displayName || undefined }),
    });
    const { isJson, data } = await safeJson<{ user?: UserAccount; error?: string }>(res);
    if (isJson && data) {
      if (!res.ok || !data.user) {
        throw new Error(data.error || 'Unable to complete Google Sign-In.');
      }
      setCurrentUser(data.user);
      await refreshState();
      showToast(`Signed in with Google as ${data.user.name}`);
      return;
    }
    const fallbackUser: UserAccount = {
      id: `USR-G-${cred.user.uid.slice(0, 6)}`,
      name: cred.user.displayName || cred.user.email?.split('@')[0] || 'Google Diner',
      email: cred.user.email || '',
      phone: '+91 98450 22190',
      role: 'customer',
      status: 'Active',
      addresses: ['100 Feet Road, Indiranagar, Bengaluru 560038'],
      activeAddress: '100 Feet Road, Indiranagar, Bengaluru 560038',
      tastePreferences: ['Umami', 'Fresh Herbs'],
      allergies: [],
      joinedDate: new Date().toISOString().slice(0, 10),
    };
    setCurrentUser(fallbackUser);
    showToast(`Signed in with Google as ${fallbackUser.name}`);
  };

  const handleLogout = async () => {
    explicitLogoutRef.current = true;
    bearerTokenRef.current = null;
    tokenTypeRef.current = null;
    if (auth.currentUser) {
      try {
        await signOut(auth);
      } catch {
        // Ignore signOut error
      }
    }
    setCurrentUser(null);
    showToast('Logged out');
  };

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
      const { isJson, data } = await safeJson<{
        user?: UserAccount;
        token?: string;
        error?: string;
      }>(res);
      if (isJson && data) {
        if (!res.ok || !data.user || !data.token) {
          apiError = data.error || 'Registration failed';
        } else {
          bearerTokenRef.current = data.token;
          tokenTypeRef.current = 'demo';
          explicitLogoutRef.current = false;
          setUsers((prev) => [data.user!, ...prev]);
          setCurrentUser(data.user);
          await refreshState();
          showToast(`Welcome, ${data.user.name}`);
          return;
        }
      }
    } catch {
      // Fall through to static fallback
    }
    if (apiError) {
      throw new Error(apiError);
    }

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
      addresses: payload.address
        ? [payload.address]
        : ['100 Feet Road, Indiranagar, Bengaluru 560038'],
      activeAddress:
        payload.address || '100 Feet Road, Indiranagar, Bengaluru 560038',
      tastePreferences: payload.tastePreferences.length
        ? payload.tastePreferences
        : ['Umami'],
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
      const headers = await getAuthHeaders({ 'Content-Type': 'application/json' });
      const res = await fetch(`/api/users/${id}`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify(patch),
      });
      const { isJson, data } = await safeJson<UserAccount & { error?: string }>(res);
      if (isJson && data) {
        if (!res.ok) {
          showToast(data.error || 'Unable to update account');
          return;
        }
        setUsers((prev) => prev.map((u) => (u.id === id ? data : u)));
        if (currentUser?.id === id) setCurrentUser(data);
        showToast('Account updated');
        return;
      }
    } catch {
      // Static fallback below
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
    if (!bearerTokenRef.current) {
      await startDemoSession(currentUser?.id || 'USR-101');
    }

    let apiError: string | null = null;
    try {
      const headers = await getAuthHeaders({ 'Content-Type': 'application/json' });
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers,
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
      // Static fallback below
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
      const headers = await getAuthHeaders({ 'Content-Type': 'application/json' });
      const res = await fetch(`/api/orders/${orderId}/status`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({ status, note }),
      });
      const { isJson, data } = await safeJson<{ error?: string }>(res);
      if (isJson) {
        if (!res.ok) {
          showToast(data?.error || 'Sign in as Kitchen Staff or Admin to update orders');
          return;
        }
        await refreshState();
        showToast(`${orderId} marked as ${status}`);
        return;
      }
    } catch {
      // Static fallback below
    }
    const timeLabel = new Date().toTimeString().slice(0, 5);
    const nextOrders = orders.map((o) =>
      o.orderId === orderId
        ? {
            ...o,
            status,
            timeline: [
              ...o.timeline,
              { status, timestamp: timeLabel, note: note || `Marked as ${status}` },
            ],
          }
        : o
    );
    setOrders(nextOrders);
    persistLocalSnapshot({ orders: nextOrders });
    showToast(`${orderId} marked as ${status}`);
  };

  const handleCancelOrder = async (orderId: string, reason: string) => {
    try {
      const headers = await getAuthHeaders({ 'Content-Type': 'application/json' });
      const res = await fetch(`/api/orders/${orderId}/cancel`, {
        method: 'POST',
        headers,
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
      // Static fallback below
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
            paymentStatus: (
              o.paymentStatus === 'Paid' ? 'Refunded' : 'Pending COD'
            ) as Order['paymentStatus'],
            timeline: [
              ...o.timeline,
              { status: 'Cancelled' as OrderStatus, timestamp: timeLabel, note: reason },
            ],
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
      const headers = await getAuthHeaders({ 'Content-Type': 'application/json' });
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers,
        body: JSON.stringify(payload),
      });
      const { isJson, data } = await safeJson<{ error?: string }>(res);
      if (isJson) {
        if (!res.ok) {
          showToast(data?.error || 'Unable to publish review');
          return;
        }
        await refreshState();
        showToast('Thank you for your feedback');
        return;
      }
    } catch {
      // Static fallback below
    }
    const newRev: Review = {
      id: `REV-${Math.floor(100 + Math.random() * 899)}`,
      ...payload,
      createdAt: 'Just now',
    };
    const nextReviews = [newRev, ...reviews];
    const nextOrders = orders.map((o) =>
      o.orderId === payload.orderId ? { ...o, reviewed: true } : o
    );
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
      const headers = await getAuthHeaders({ 'Content-Type': 'application/json' });
      const res = await fetch('/api/menu', {
        method: 'POST',
        headers,
        body: JSON.stringify(payload),
      });
      const { isJson, data } = await safeJson<{ error?: string }>(res);
      if (isJson) {
        if (!res.ok) {
          showToast(data?.error || 'Sign in as Kitchen Staff or Admin to add items');
          return;
        }
        await refreshState();
        showToast(`Added ${payload.name} to menu`);
        return;
      }
    } catch {
      // Static fallback below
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
      const headers = await getAuthHeaders({ 'Content-Type': 'application/json' });
      const res = await fetch(`/api/menu/${id}`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify(patch),
      });
      const { isJson, data } = await safeJson<{ error?: string }>(res);
      if (isJson) {
        if (!res.ok) {
          showToast(data?.error || 'Sign in as Kitchen Staff or Admin to update menu');
          return;
        }
        await refreshState();
        showToast('Menu item updated');
        return;
      }
    } catch {
      // Static fallback below
    }
    const nextMenu = menuItems.map((m) => (m.id === id ? { ...m, ...patch } : m));
    setMenuItems(nextMenu);
    persistLocalSnapshot({ menuItems: nextMenu });
    showToast('Menu item updated');
  };

  const handleDeleteMenuItem = async (id: string) => {
    try {
      const headers = await getAuthHeaders();
      const res = await fetch(`/api/menu/${id}`, {
        method: 'DELETE',
        headers,
      });
      const { isJson, data } = await safeJson<{ error?: string }>(res);
      if (isJson) {
        if (!res.ok) {
          showToast(data?.error || 'Sign in as Kitchen Staff or Admin to remove items');
          return;
        }
        await refreshState();
        showToast('Menu item removed');
        return;
      }
    } catch {
      // Static fallback below
    }
    const nextMenu = menuItems.filter((m) => m.id !== id);
    setMenuItems(nextMenu);
    persistLocalSnapshot({ menuItems: nextMenu });
    showToast('Menu item removed');
  };

  const handleAddRestaurant = async (payload: Partial<Restaurant>) => {
    try {
      const headers = await getAuthHeaders({ 'Content-Type': 'application/json' });
      const res = await fetch('/api/restaurants', {
        method: 'POST',
        headers,
        body: JSON.stringify(payload),
      });
      const { isJson, data } = await safeJson<{ error?: string }>(res);
      if (isJson) {
        if (!res.ok) {
          showToast(data?.error || 'Switch to Admin account to onboard restaurants');
          return;
        }
        await refreshState();
        showToast(`Onboarded ${payload.name}`);
        return;
      }
    } catch {
      // Static fallback below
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
      ownerId: payload.ownerId || currentUser?.id || 'USR-201',
      accentTone: payload.accentTone || '#EA580C',
    };
    const nextRest = [...restaurants, newRest];
    setRestaurants(nextRest);
    persistLocalSnapshot({ restaurants: nextRest });
    showToast(`Onboarded ${newRest.name}`);
  };

  const handleUpdateRestaurant = async (id: string, patch: Partial<Restaurant>) => {
    try {
      const headers = await getAuthHeaders({ 'Content-Type': 'application/json' });
      const res = await fetch(`/api/restaurants/${id}`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify(patch),
      });
      const { isJson, data } = await safeJson<{ error?: string }>(res);
      if (isJson) {
        if (!res.ok) {
          showToast(data?.error || 'Switch to Admin account to update restaurants');
          return;
        }
        await refreshState();
        showToast('Restaurant updated');
        return;
      }
    } catch {
      // Static fallback below
    }
    const nextRest = restaurants.map((r) => (r.id === id ? { ...r, ...patch } : r));
    setRestaurants(nextRest);
    persistLocalSnapshot({ restaurants: nextRest });
    showToast('Restaurant updated');
  };

  const handleMarkAllRead = async () => {
    try {
      const headers = await getAuthHeaders({ 'Content-Type': 'application/json' });
      const res = await fetch('/api/notifications/read-all', {
        method: 'POST',
        headers,
        body: JSON.stringify({ userId: currentUser?.id }),
      });
      const { isJson } = await safeJson(res);
      if (res.ok && isJson) {
        await refreshState();
        return;
      }
    } catch {
      // Static fallback below
    }
    const nextNotes = notifications.map((n) =>
      !currentUser || n.userId === currentUser.id ? { ...n, read: true } : n
    );
    setNotifications(nextNotes);
    persistLocalSnapshot({ notifications: nextNotes });
  };

  const handleSwitchToKitchenStaff = async () => {
    const kitchenUser =
      users.find((u) => u.role === 'restaurant_owner') ||
      SEED_USERS.find((u) => u.role === 'restaurant_owner');
    if (kitchenUser) {
      await handleSignIn(kitchenUser);
    }
  };

  const handleSwitchToAdmin = async () => {
    const adminUser =
      users.find((u) => u.role === 'admin') ||
      SEED_USERS.find((u) => u.role === 'admin');
    if (adminUser) {
      await handleSignIn(adminUser);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F8FA] dark:bg-[#0C0F14] text-[#101828] dark:text-[#F2F4F7] transition-colors duration-200">
      <TopBar
        activeWorkspace={workspace}
        onNavigate={setWorkspace}
        cartCount={cartCount}
        cartTotal={cartTotal}
        onOpenCart={() => setIsCartOpen(true)}
        activeOrderCount={activeOrderCount}
        theme={theme}
        onToggleTheme={handleToggleTheme}
      />

      <main className="flex-1">
        {loading ? (
          <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-12 space-y-6">
            <div className="h-80 bg-zinc-200/70 dark:bg-[#1D2430] rounded-3xl" />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="h-72 bg-zinc-200/70 dark:bg-[#1D2430] rounded-2xl" />
              <div className="h-72 bg-zinc-200/70 dark:bg-[#1D2430] rounded-2xl" />
              <div className="h-72 bg-zinc-200/70 dark:bg-[#1D2430] rounded-2xl" />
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
                onOpenAccount={() => setWorkspace(currentUser ? 'profile' : 'login')}
                onOpenNotifications={() => setIsNotificationsOpen(true)}
                onOpenWishlist={() => setIsWishlistOpen(true)}
              />
            )}

            {workspace === 'login' && (
              <LoginView
                currentUser={currentUser}
                allUsers={users}
                onSignIn={handleSignIn}
                onEmailLogin={handleEmailLogin}
                onGoogleSignIn={handleGoogleSignIn}
                onRegisterUser={handleRegisterUser}
                onUpdateUser={handleUpdateUser}
                onLogout={handleLogout}
                onNavigate={setWorkspace}
              />
            )}

            {workspace === 'profile' && (
              <ProfileView
                currentUser={currentUser}
                orders={orders}
                onUpdateUser={handleUpdateUser}
                onLogout={handleLogout}
                onNavigate={setWorkspace}
                onTrackOrder={(orderId) => {
                  setFocusedOrderId(orderId);
                  setWorkspace('orders');
                }}
                onReorder={handleReorder}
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
                currentUser={currentUser}
                onSwitchToKitchenStaff={handleSwitchToKitchenStaff}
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
                currentUser={currentUser}
                onSwitchToAdmin={handleSwitchToAdmin}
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

      <footer className="border-t border-[#1D2430] bg-[#101828] dark:bg-[#090B10] text-[#98A2B3] mt-14">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-8 flex flex-wrap items-center justify-between gap-4 text-xs">
          <p className="font-display font-bold text-sm text-white">
            Savora · Online Food Delivery & Restaurant Management System · Bengaluru, India
          </p>
          <div className="flex flex-wrap items-center gap-6">
            <button
              type="button"
              onClick={() => setWorkspace('storefront')}
              className="hover:text-[#FB7185] transition-colors cursor-pointer"
            >
              Customer Storefront
            </button>
            <button
              type="button"
              onClick={() => setWorkspace('login')}
              className="hover:text-[#FB7185] transition-colors cursor-pointer"
            >
              Login & Account
            </button>
            <button
              type="button"
              onClick={() => setWorkspace('profile')}
              className="hover:text-[#FB7185] transition-colors cursor-pointer"
            >
              Customer Profile
            </button>
            <button
              type="button"
              onClick={() => setWorkspace('payment')}
              className="hover:text-[#FB7185] transition-colors cursor-pointer"
            >
              Payment Portal
            </button>
            <button
              type="button"
              onClick={() => setWorkspace('orders')}
              className="hover:text-[#FB7185] transition-colors cursor-pointer"
            >
              Live Tracking
            </button>
            <button
              type="button"
              onClick={() => setWorkspace('kitchen')}
              className="hover:text-[#FB7185] transition-colors cursor-pointer"
            >
              Kitchen Portal
            </button>
            <button
              type="button"
              onClick={() => setWorkspace('admin')}
              className="hover:text-[#FB7185] transition-colors cursor-pointer"
            >
              Admin Console
            </button>
            <button
              type="button"
              onClick={() => setWorkspace('guide')}
              className="hover:text-[#FB7185] transition-colors cursor-pointer"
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
          className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-xl bg-[#101828] dark:bg-[#1D2430] text-white text-xs font-bold shadow-lg border border-[#FB7185]/50"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
