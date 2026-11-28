import express from 'express';
import fs from 'fs';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import {
  SEED_COUPONS,
  SEED_MENU_ITEMS,
  SEED_NOTIFICATIONS,
  SEED_ORDERS,
  SEED_RESTAURANTS,
  SEED_REVIEWS,
  SEED_USERS,
} from './src/data/seedData';
import {
  FoodItem,
  Order,
  OrderStatus,
  Restaurant,
  Review,
  SystemNotification,
  UserAccount,
} from './src/types';

interface AppStore {
  users: UserAccount[];
  restaurants: Restaurant[];
  menuItems: FoodItem[];
  orders: Order[];
  reviews: Review[];
  notifications: SystemNotification[];
}

const DATA_FILE = path.resolve('/tmp/savora_store_v2_blr.json');

function loadInitialStore(): AppStore {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, 'utf-8');
      return JSON.parse(raw) as AppStore;
    }
  } catch {
    // Fallback to seed data if disk cache is unavailable
  }
  return {
    users: structuredClone(SEED_USERS),
    restaurants: structuredClone(SEED_RESTAURANTS),
    menuItems: structuredClone(SEED_MENU_ITEMS),
    orders: structuredClone(SEED_ORDERS),
    reviews: structuredClone(SEED_REVIEWS),
    notifications: structuredClone(SEED_NOTIFICATIONS),
  };
}

let store: AppStore = loadInitialStore();

function saveStore() {
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(store), 'utf-8');
  } catch {
    // Non-fatal in restricted environments
  }
}

function nowTimeLabel(): string {
  const now = new Date();
  return now.toTimeString().slice(0, 5);
}

function pushNotification(
  userId: string,
  title: string,
  message: string,
  type: SystemNotification['type'],
  orderId: string
) {
  const note: SystemNotification = {
    id: `NTF-${Date.now()}-${Math.floor(Math.random() * 100)}`,
    userId,
    title,
    message,
    type,
    orderId,
    read: false,
    createdAt: 'Just now',
  };
  store.notifications = [note, ...store.notifications].slice(0, 40);
}

async function startServer() {
  const app = express();
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/api/state', (_req, res) => {
    res.json({
      ...store,
      coupons: SEED_COUPONS,
    });
  });

  app.post('/api/auth/register', (req, res) => {
    const { name, email, phone, address, role, tastePreferences, allergies } = req.body;
    if (!name || !email) {
      res.status(400).json({ error: 'Name and email are required.' });
      return;
    }
    const existing = store.users.find(
      (u) => u.email.toLowerCase() === String(email).toLowerCase()
    );
    if (existing) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }
    const newUser: UserAccount = {
      id: `USR-${Math.floor(300 + Math.random() * 600)}`,
      name: String(name).trim(),
      email: String(email).trim(),
      phone: String(phone || '+91 98450 22190').trim(),
      role: role === 'restaurant_owner' || role === 'admin' ? role : 'customer',
      status: 'Active',
      addresses: address ? [String(address)] : ['100 Feet Road, Indiranagar, Bengaluru 560038'],
      activeAddress: String(address || '100 Feet Road, Indiranagar, Bengaluru 560038'),
      tastePreferences: Array.isArray(tastePreferences) ? tastePreferences : ['Umami'],
      allergies: Array.isArray(allergies) ? allergies : [],
      joinedDate: new Date().toISOString().slice(0, 10),
    };
    store.users = [newUser, ...store.users];
    saveStore();
    res.status(201).json(newUser);
  });

  app.patch('/api/users/:id', (req, res) => {
    const { id } = req.params;
    const idx = store.users.findIndex((u) => u.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    store.users[idx] = { ...store.users[idx], ...req.body };
    saveStore();
    res.json(store.users[idx]);
  });

  app.post('/api/orders', (req, res) => {
    const {
      customerId,
      customerName,
      customerPhone,
      restaurantId,
      restaurantName,
      items,
      subtotal,
      discountAmount,
      couponCode,
      deliveryFee,
      totalAmount,
      paymentMethod,
      deliveryAddress,
      ecoDelivery,
      groupOrder,
    } = req.body;

    if (!items || !Array.isArray(items) || items.length === 0) {
      res.status(400).json({ error: 'Order must contain at least one item.' });
      return;
    }

    const orderNum = Math.floor(4830 + Math.random() * 5000);
    const orderId = `ORD-${orderNum}`;
    const paymentId = `PAY-${Math.floor(99400 + Math.random() * 5000)}`;
    const isCOD = paymentMethod === 'Cash on Delivery';

    const newOrder: Order = {
      orderId,
      customerId,
      customerName,
      customerPhone,
      restaurantId,
      restaurantName,
      items,
      orderDate: new Date().toISOString(),
      status: 'Pending',
      subtotal: Number(subtotal),
      discountAmount: Number(discountAmount || 0),
      couponCode: couponCode || undefined,
      deliveryFee: Number(deliveryFee || 0),
      totalAmount: Number(totalAmount),
      paymentId,
      paymentMethod,
      paymentStatus: isCOD ? 'Pending COD' : 'Paid',
      deliveryAddress,
      ecoDelivery: Boolean(ecoDelivery),
      groupOrder: groupOrder || { enabled: false, members: [] },
      estimatedMinutes: 25,
      timeline: [
        {
          status: 'Pending',
          timestamp: nowTimeLabel(),
          note: isCOD
            ? 'Order placed with Cash on Delivery verification'
            : `Order placed & ${paymentMethod} payment verified (${paymentId})`,
        },
      ],
    };

    store.orders = [newOrder, ...store.orders];

    pushNotification(
      customerId,
      `Order Placed · ${orderId}`,
      `Your order from ${restaurantName} (₹${newOrder.totalAmount.toFixed(2)}) has been sent to the kitchen.`,
      'order',
      orderId
    );
    pushNotification(
      customerId,
      isCOD ? `COD Verification · ${orderId}` : `Payment Confirmed · ${orderId}`,
      isCOD
        ? `Pay ₹${newOrder.totalAmount.toFixed(2)} upon delivery.`
        : `₹${newOrder.totalAmount.toFixed(2)} processed via ${paymentMethod} (${paymentId}).`,
      'payment',
      orderId
    );

    saveStore();
    res.status(201).json(newOrder);
  });

  app.patch('/api/orders/:orderId/status', (req, res) => {
    const { orderId } = req.params;
    const { status, note } = req.body as { status: OrderStatus; note?: string };
    const idx = store.orders.findIndex((o) => o.orderId === orderId);
    if (idx === -1) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }

    const order = store.orders[idx];
    const etaMap: Record<OrderStatus, number> = {
      Pending: 25,
      Confirmed: 22,
      Preparing: 16,
      Dispatched: 10,
      'Out for Delivery': 6,
      Delivered: 0,
      Rejected: 0,
      Cancelled: 0,
    };

    const defaultNote: Record<OrderStatus, string> = {
      Pending: 'Order queued',
      Confirmed: 'Kitchen accepted your order',
      Preparing: 'Chefs are preparing your dishes',
      Dispatched: 'Order packed and handed to courier',
      'Out for Delivery': 'Courier is en route to your address',
      Delivered: 'Order delivered to your doorstep',
      Rejected: 'Restaurant was unable to fulfill this order; payment refunded',
      Cancelled: 'Order cancelled',
    };

    const nextPaymentStatus =
      status === 'Delivered'
        ? 'Paid'
        : status === 'Rejected' && order.paymentStatus === 'Paid'
        ? 'Refunded'
        : order.paymentStatus;

    const updated: Order = {
      ...order,
      status,
      paymentStatus: nextPaymentStatus,
      estimatedMinutes: etaMap[status] ?? order.estimatedMinutes,
      timeline: [
        ...order.timeline,
        {
          status,
          timestamp: nowTimeLabel(),
          note: note || defaultNote[status],
        },
      ],
    };

    store.orders[idx] = updated;

    const notifType =
      status === 'Dispatched' || status === 'Out for Delivery'
        ? 'dispatch'
        : status === 'Cancelled' || status === 'Rejected'
        ? 'cancellation'
        : 'order';

    pushNotification(
      order.customerId,
      `${status} · ${orderId}`,
      note || defaultNote[status],
      notifType,
      orderId
    );

    saveStore();
    res.json(updated);
  });

  app.post('/api/orders/:orderId/cancel', (req, res) => {
    const { orderId } = req.params;
    const { reason } = req.body as { reason?: string };
    const idx = store.orders.findIndex((o) => o.orderId === orderId);
    if (idx === -1) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }

    const order = store.orders[idx];
    if (
      order.status === 'Dispatched' ||
      order.status === 'Out for Delivery' ||
      order.status === 'Delivered'
    ) {
      res.status(400).json({
        error: 'Cancellation policy allows cancelling only before the order is dispatched.',
      });
      return;
    }

    const updated: Order = {
      ...order,
      status: 'Cancelled',
      estimatedMinutes: 0,
      cancelReason: reason || 'Customer requested cancellation',
      paymentStatus: order.paymentStatus === 'Paid' ? 'Refunded' : order.paymentStatus,
      timeline: [
        ...order.timeline,
        {
          status: 'Cancelled',
          timestamp: nowTimeLabel(),
          note: `Cancelled: ${reason || 'Customer requested cancellation'}${
            order.paymentStatus === 'Paid' ? ' · Instant refund initiated' : ''
          }`,
        },
      ],
    };

    store.orders[idx] = updated;
    pushNotification(
      order.customerId,
      `Order Cancelled · ${orderId}`,
      `${orderId} cancelled.${order.paymentStatus === 'Paid' ? ' Refund initiated to original method.' : ''}`,
      'cancellation',
      orderId
    );

    saveStore();
    res.json(updated);
  });

  app.post('/api/menu', (req, res) => {
    const payload = req.body as Omit<FoodItem, 'id' | 'rating' | 'reviewCount'>;
    if (!payload.name || !payload.restaurantId || !payload.price) {
      res.status(400).json({ error: 'Name, restaurant, and price are required.' });
      return;
    }
    const newItem: FoodItem = {
      ...payload,
      id: `ITM-${Math.floor(100 + Math.random() * 899)}`,
      rating: 4.8,
      reviewCount: 1,
      illustrationKey: payload.illustrationKey || 'katsu',
    };
    store.menuItems = [newItem, ...store.menuItems];
    saveStore();
    res.status(201).json(newItem);
  });

  app.patch('/api/menu/:id', (req, res) => {
    const { id } = req.params;
    const idx = store.menuItems.findIndex((i) => i.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'Menu item not found.' });
      return;
    }
    store.menuItems[idx] = { ...store.menuItems[idx], ...req.body };
    saveStore();
    res.json(store.menuItems[idx]);
  });

  app.delete('/api/menu/:id', (req, res) => {
    const { id } = req.params;
    store.menuItems = store.menuItems.filter((i) => i.id !== id);
    saveStore();
    res.json({ deleted: id });
  });

  app.post('/api/restaurants', (req, res) => {
    const payload = req.body as Partial<Restaurant>;
    if (!payload.name || !payload.location || !payload.cuisine) {
      res.status(400).json({ error: 'Restaurant name, location, and cuisine are required.' });
      return;
    }
    const created: Restaurant = {
      id: `RST-${Math.floor(10 + Math.random() * 89)}`,
      name: payload.name,
      location: payload.location,
      cuisine: payload.cuisine,
      rating: 4.7,
      reviewCount: 1,
      prepTimeMinutes: Number(payload.prepTimeMinutes || 20),
      deliveryFee: Number(payload.deliveryFee ?? 2.5),
      isOpen: payload.isOpen ?? true,
      ecoCertified: payload.ecoCertified ?? true,
      description: payload.description || 'Freshly prepared artisan dishes.',
      ownerId: payload.ownerId || 'USR-201',
      accentTone: '#E84A27',
    };
    store.restaurants = [...store.restaurants, created];
    saveStore();
    res.status(201).json(created);
  });

  app.patch('/api/restaurants/:id', (req, res) => {
    const { id } = req.params;
    const idx = store.restaurants.findIndex((r) => r.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'Restaurant not found.' });
      return;
    }
    store.restaurants[idx] = { ...store.restaurants[idx], ...req.body };
    saveStore();
    res.json(store.restaurants[idx]);
  });

  app.post('/api/reviews', (req, res) => {
    const { orderId, itemId, restaurantId, customerName, rating, comment } = req.body;
    const review: Review = {
      id: `REV-${Date.now()}`,
      orderId,
      itemId,
      restaurantId,
      customerName,
      rating: Number(rating),
      comment,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    store.reviews = [review, ...store.reviews];

    const orderIdx = store.orders.findIndex((o) => o.orderId === orderId);
    if (orderIdx !== -1) {
      store.orders[orderIdx] = { ...store.orders[orderIdx], reviewed: true };
    }

    const rReviews = store.reviews.filter((r) => r.restaurantId === restaurantId);
    const rIdx = store.restaurants.findIndex((r) => r.id === restaurantId);
    if (rIdx !== -1 && rReviews.length > 0) {
      const avg =
        rReviews.reduce((sum, r) => sum + r.rating, 0) / rReviews.length;
      store.restaurants[rIdx] = {
        ...store.restaurants[rIdx],
        rating: Number(avg.toFixed(1)),
        reviewCount: store.restaurants[rIdx].reviewCount + 1,
      };
    }

    saveStore();
    res.status(201).json(review);
  });

  app.post('/api/notifications/read-all', (req, res) => {
    const { userId } = req.body;
    store.notifications = store.notifications.map((n) =>
      !userId || n.userId === userId ? { ...n, read: true } : n
    );
    saveStore();
    res.json({ ok: true });
  });

  app.use(express.static(path.resolve(process.cwd(), 'public')));

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const PORT = 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Savora server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
