import 'dotenv/config';
import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { SEED_COUPONS } from './src/data/seedData.ts';
import {
  addMenuItemInDb,
  addRestaurantInDb,
  createOrderInDb,
  createReviewInDb,
  deleteMenuItemInDb,
  fetchAllState,
  getOrderById,
  markNotificationsReadInDb,
  pushNotificationInDb,
  registerUserInDb,
  updateMenuItemInDb,
  updateOrderInDb,
  updateRestaurantInDb,
  updateUserInDb,
} from './src/db/repository.ts';
import { getOrCreateUser, getUserByEmail, getUserById } from './src/db/users.ts';
import {
  AuthRequest,
  issueSessionToken,
  optionalAuth,
  requireAuth,
} from './src/middleware/auth.ts';
import type {
  FoodItem,
  Order,
  OrderStatus,
  Restaurant,
  Review,
  SystemNotification,
  UserAccount,
} from './src/types.ts';

function nowTimeLabel(): string {
  return new Date().toTimeString().slice(0, 5);
}

async function startServer() {
  const app = express();
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/api/state', optionalAuth, async (_req: AuthRequest, res) => {
    try {
      const state = await fetchAllState();
      res.json({
        ...state,
        coupons: SEED_COUPONS,
      });
    } catch (error) {
      console.error('Failed to load state:', error);
      res.status(500).json({ error: 'Unable to load storefront data.' });
    }
  });

  // Sync Firebase Auth user into PostgreSQL
  app.post('/api/auth/sync', requireAuth, async (req: AuthRequest, res) => {
    try {
      if (!req.auth?.uid || !req.auth.email) {
        res.status(400).json({ error: 'Valid Google account credentials required.' });
        return;
      }
      const user = await getOrCreateUser(
        req.auth.uid,
        req.auth.email,
        typeof req.body?.name === 'string' ? req.body.name : undefined
      );
      res.json({ user });
    } catch (error) {
      console.error('Failed to sync user:', error);
      res.status(500).json({ error: 'Unable to sync authenticated profile.' });
    }
  });

  // Register new Customer or Restaurant Owner account
  app.post('/api/auth/register', async (req, res) => {
    try {
      const { name, email, phone, address, role, tastePreferences, allergies } = req.body;
      if (!name || !email) {
        res.status(400).json({ error: 'Name and email are required.' });
        return;
      }
      const newUser = await registerUserInDb({
        name: String(name),
        email: String(email),
        phone: String(phone || '+91 98450 22190'),
        address: String(address || '100 Feet Road, Indiranagar, Bengaluru 560038'),
        role: role === 'restaurant_owner' ? 'restaurant_owner' : 'customer',
        tastePreferences: Array.isArray(tastePreferences) ? tastePreferences : ['Umami'],
        allergies: Array.isArray(allergies) ? allergies : [],
      });
      const token = issueSessionToken(newUser.id, newUser.email, newUser.role);
      res.status(201).json({ user: newUser, token });
    } catch (error) {
      if (error instanceof Error && error.message === 'EMAIL_EXISTS') {
        res.status(409).json({ error: 'An account with this email already exists.' });
        return;
      }
      console.error('Registration error:', error);
      res.status(500).json({ error: 'Unable to register account right now.' });
    }
  });

  // Email login for registered / demo accounts
  app.post('/api/auth/login', async (req, res) => {
    try {
      const { email, password } = req.body as { email?: string; password?: string };
      if (!email || !password) {
        res.status(400).json({ error: 'Email and password are required.' });
        return;
      }
      const user = await getUserByEmail(email);
      if (!user) {
        res.status(404).json({ error: 'No account found with that email.' });
        return;
      }
      if (user.status === 'Suspended') {
        res.status(403).json({ error: 'This account is suspended by an administrator.' });
        return;
      }
      const token = issueSessionToken(user.id, user.email, user.role);
      res.json({ user, token });
    } catch (error) {
      console.error('Login error:', error);
      res.status(500).json({ error: 'Unable to sign in right now.' });
    }
  });

  // Demo role switcher session
  app.post('/api/auth/demo', async (req, res) => {
    try {
      const { userId } = req.body as { userId?: string };
      const targetId = userId || 'USR-101';
      await fetchAllState();
      const user = await getUserById(targetId);
      if (!user) {
        res.status(404).json({ error: 'Demo user not found.' });
        return;
      }
      if (user.status === 'Suspended') {
        res.status(403).json({ error: 'Account is suspended.' });
        return;
      }
      const token = issueSessionToken(user.id, user.email, user.role);
      res.json({ user, token });
    } catch (error) {
      console.error('Demo session error:', error);
      res.status(500).json({ error: 'Unable to switch demo role.' });
    }
  });

  app.patch('/api/users/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const { id } = req.params;
      if (req.auth?.userId !== id && req.auth?.role !== 'admin') {
        res.status(403).json({ error: 'Forbidden: Cannot update another user profile.' });
        return;
      }
      const patch = { ...(req.body as Partial<UserAccount>) };
      if (req.auth?.role !== 'admin') {
        delete patch.status;
        delete patch.role;
      }
      const updated = await updateUserInDb(id, patch);
      if (!updated) {
        res.status(404).json({ error: 'User not found.' });
        return;
      }
      res.json(updated);
    } catch (error) {
      console.error('Failed to update user:', error);
      res.status(500).json({ error: 'Failed to update profile.' });
    }
  });

  app.post('/api/orders', requireAuth, async (req: AuthRequest, res) => {
    try {
      const {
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

      const customerId = req.auth!.userId;
      const orderNum = Math.floor(4830 + Math.random() * 5000);
      const orderId = `ORD-${orderNum}`;
      const paymentId = `PAY-${Math.floor(99400 + Math.random() * 5000)}`;
      const isCOD = paymentMethod === 'Cash on Delivery';

      const newOrder: Order = {
        orderId,
        customerId,
        customerName: String(customerName || 'Savora Diner'),
        customerPhone: String(customerPhone || '+91 98450 44120'),
        restaurantId: String(restaurantId),
        restaurantName: String(restaurantName),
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
        deliveryAddress: String(deliveryAddress),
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

      const created = await createOrderInDb(newOrder, req.auth?.uid);

      const n1: SystemNotification = {
        id: `NTF-${Date.now()}-${Math.floor(Math.random() * 100)}`,
        userId: customerId,
        title: `Order Placed · ${orderId}`,
        message: `Your order from ${restaurantName} (₹${newOrder.totalAmount.toFixed(2)}) has been sent to the kitchen.`,
        type: 'order',
        orderId,
        read: false,
        createdAt: 'Just now',
      };
      const n2: SystemNotification = {
        id: `NTF-${Date.now() + 1}-${Math.floor(Math.random() * 100)}`,
        userId: customerId,
        title: isCOD ? `COD Verification · ${orderId}` : `Payment Confirmed · ${orderId}`,
        message: isCOD
          ? `Pay ₹${newOrder.totalAmount.toFixed(2)} upon delivery.`
          : `₹${newOrder.totalAmount.toFixed(2)} processed via ${paymentMethod} (${paymentId}).`,
        type: 'payment',
        orderId,
        read: false,
        createdAt: 'Just now',
      };
      await Promise.all([pushNotificationInDb(n1), pushNotificationInDb(n2)]);

      res.status(201).json(created);
    } catch (error) {
      console.error('Failed to place order:', error);
      res.status(500).json({ error: 'Unable to save order. Please try again.' });
    }
  });

  app.patch('/api/orders/:orderId/status', requireAuth, async (req: AuthRequest, res) => {
    try {
      if (req.auth?.role !== 'restaurant_owner' && req.auth?.role !== 'admin') {
        res.status(403).json({
          error: 'Only Kitchen Staff or Admin accounts can update order preparation stages.',
        });
        return;
      }

      const { orderId } = req.params;
      const { status, note } = req.body as { status: OrderStatus; note?: string };
      const order = await getOrderById(orderId);
      if (!order) {
        res.status(404).json({ error: 'Order not found.' });
        return;
      }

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

      const updatedTimeline = [
        ...order.timeline,
        {
          status,
          timestamp: nowTimeLabel(),
          note: note || defaultNote[status],
        },
      ];

      const updated = await updateOrderInDb(orderId, {
        status,
        paymentStatus: nextPaymentStatus,
        estimatedMinutes: etaMap[status] ?? order.estimatedMinutes,
        timeline: updatedTimeline,
      });

      const notifType: SystemNotification['type'] =
        status === 'Dispatched' || status === 'Out for Delivery'
          ? 'dispatch'
          : status === 'Cancelled' || status === 'Rejected'
          ? 'cancellation'
          : 'order';

      await pushNotificationInDb({
        id: `NTF-${Date.now()}-${Math.floor(Math.random() * 100)}`,
        userId: order.customerId,
        title: `${status} · ${orderId}`,
        message: note || defaultNote[status],
        type: notifType,
        orderId,
        read: false,
        createdAt: 'Just now',
      });

      res.json(updated);
    } catch (error) {
      console.error('Failed to update order status:', error);
      res.status(500).json({ error: 'Unable to update order status.' });
    }
  });

  app.post('/api/orders/:orderId/cancel', requireAuth, async (req: AuthRequest, res) => {
    try {
      const { orderId } = req.params;
      const { reason } = req.body as { reason?: string };
      const order = await getOrderById(orderId);
      if (!order) {
        res.status(404).json({ error: 'Order not found.' });
        return;
      }

      if (order.customerId !== req.auth?.userId && req.auth?.role !== 'admin') {
        res.status(403).json({ error: 'Forbidden: Cannot cancel another customer’s order.' });
        return;
      }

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

      const nextPaymentStatus =
        order.paymentStatus === 'Paid' ? 'Refunded' : order.paymentStatus;
      const updatedTimeline = [
        ...order.timeline,
        {
          status: 'Cancelled' as OrderStatus,
          timestamp: nowTimeLabel(),
          note: `Cancelled: ${reason || 'Customer requested cancellation'}${
            order.paymentStatus === 'Paid' ? ' · Instant refund initiated' : ''
          }`,
        },
      ];

      const updated = await updateOrderInDb(orderId, {
        status: 'Cancelled',
        estimatedMinutes: 0,
        cancelReason: reason || 'Customer requested cancellation',
        paymentStatus: nextPaymentStatus,
        timeline: updatedTimeline,
      });

      await pushNotificationInDb({
        id: `NTF-${Date.now()}-${Math.floor(Math.random() * 100)}`,
        userId: order.customerId,
        title: `Order Cancelled · ${orderId}`,
        message: `${orderId} cancelled.${
          order.paymentStatus === 'Paid' ? ' Refund initiated to original method.' : ''
        }`,
        type: 'cancellation',
        orderId,
        read: false,
        createdAt: 'Just now',
      });

      res.json(updated);
    } catch (error) {
      console.error('Failed to cancel order:', error);
      res.status(500).json({ error: 'Unable to cancel order right now.' });
    }
  });

  app.post('/api/menu', requireAuth, async (req: AuthRequest, res) => {
    try {
      if (req.auth?.role !== 'restaurant_owner' && req.auth?.role !== 'admin') {
        res.status(403).json({ error: 'Only Kitchen Staff or Admin can add menu items.' });
        return;
      }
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
      const created = await addMenuItemInDb(newItem);
      res.status(201).json(created);
    } catch (error) {
      console.error('Failed to add menu item:', error);
      res.status(500).json({ error: 'Unable to add menu item.' });
    }
  });

  app.patch('/api/menu/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      if (req.auth?.role !== 'restaurant_owner' && req.auth?.role !== 'admin') {
        res.status(403).json({ error: 'Only Kitchen Staff or Admin can edit menu items.' });
        return;
      }
      const { id } = req.params;
      const updated = await updateMenuItemInDb(id, req.body);
      if (!updated) {
        res.status(404).json({ error: 'Menu item not found.' });
        return;
      }
      res.json(updated);
    } catch (error) {
      console.error('Failed to update menu item:', error);
      res.status(500).json({ error: 'Unable to update menu item.' });
    }
  });

  app.delete('/api/menu/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      if (req.auth?.role !== 'restaurant_owner' && req.auth?.role !== 'admin') {
        res.status(403).json({ error: 'Only Kitchen Staff or Admin can remove menu items.' });
        return;
      }
      const { id } = req.params;
      await deleteMenuItemInDb(id);
      res.json({ deleted: id });
    } catch (error) {
      console.error('Failed to delete menu item:', error);
      res.status(500).json({ error: 'Unable to delete menu item.' });
    }
  });

  app.post('/api/restaurants', requireAuth, async (req: AuthRequest, res) => {
    try {
      if (req.auth?.role !== 'admin') {
        res.status(403).json({ error: 'Only Administrators can onboard partner kitchens.' });
        return;
      }
      const payload = req.body as Partial<Restaurant>;
      if (!payload.name || !payload.location || !payload.cuisine) {
        res.status(400).json({ error: 'Restaurant name, location, and cuisine are required.' });
        return;
      }
      const created = await addRestaurantInDb({
        id: `RST-${Math.floor(10 + Math.random() * 89)}`,
        name: payload.name,
        location: payload.location,
        cuisine: payload.cuisine,
        rating: 4.7,
        reviewCount: 1,
        prepTimeMinutes: Number(payload.prepTimeMinutes || 20),
        deliveryFee: Number(payload.deliveryFee ?? 35),
        isOpen: payload.isOpen ?? true,
        ecoCertified: payload.ecoCertified ?? true,
        description: payload.description || 'Freshly prepared artisan dishes.',
        ownerId: payload.ownerId || 'USR-201',
        accentTone: '#C83E1B',
      });
      res.status(201).json(created);
    } catch (error) {
      console.error('Failed to add restaurant:', error);
      res.status(500).json({ error: 'Unable to add restaurant.' });
    }
  });

  app.patch('/api/restaurants/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      if (req.auth?.role !== 'admin') {
        res.status(403).json({ error: 'Only Administrators can update restaurant status.' });
        return;
      }
      const { id } = req.params;
      const updated = await updateRestaurantInDb(id, req.body);
      if (!updated) {
        res.status(404).json({ error: 'Restaurant not found.' });
        return;
      }
      res.json(updated);
    } catch (error) {
      console.error('Failed to update restaurant:', error);
      res.status(500).json({ error: 'Unable to update restaurant.' });
    }
  });

  app.post('/api/reviews', requireAuth, async (req: AuthRequest, res) => {
    try {
      const { orderId, itemId, restaurantId, customerName, rating, comment } = req.body;
      const existingOrder = await getOrderById(String(orderId));
      if (!existingOrder) {
        res.status(404).json({ error: 'Order not found.' });
        return;
      }
      if (existingOrder.customerId !== req.auth?.userId && req.auth?.role !== 'admin') {
        res.status(403).json({ error: 'Forbidden: You can only review your own orders.' });
        return;
      }
      const review: Review = {
        id: `REV-${Date.now()}`,
        orderId: String(orderId),
        itemId,
        restaurantId: String(restaurantId),
        customerName: String(customerName),
        rating: Number(rating),
        comment: String(comment),
        createdAt: new Date().toISOString().slice(0, 10),
      };
      const created = await createReviewInDb(review);
      res.status(201).json(created);
    } catch (error) {
      console.error('Failed to submit review:', error);
      res.status(500).json({ error: 'Unable to publish review.' });
    }
  });

  app.post('/api/notifications/read-all', requireAuth, async (req: AuthRequest, res) => {
    try {
      const targetUserId =
        req.auth?.role === 'admin' && req.body?.userId
          ? String(req.body.userId)
          : req.auth?.userId;
      await markNotificationsReadInDb(targetUserId);
      res.json({ ok: true });
    } catch (error) {
      console.error('Failed to mark notifications read:', error);
      res.status(500).json({ error: 'Unable to update notifications.' });
    }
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
