import { desc, eq, sql } from 'drizzle-orm';
import { db } from './index.ts';
import {
  menuItems,
  notifications,
  orders,
  restaurants,
  reviews,
  users,
} from './schema.ts';
import {
  CATEGORY_DEFAULT_IMAGES,
  SEED_MENU_ITEMS,
  SEED_NOTIFICATIONS,
  SEED_ORDERS,
  SEED_RESTAURANTS,
  SEED_REVIEWS,
  SEED_USERS,
} from '../data/seedData.ts';
import type {
  AccountStatus,
  DietaryTag,
  FoodCategory,
  FoodItem,
  Order,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  Restaurant,
  Review,
  SystemNotification,
  UserAccount,
  UserRole,
} from '../types.ts';

let seededOnce = false;

function mapUser(row: typeof users.$inferSelect): UserAccount {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone,
    role: row.role as UserRole,
    status: row.status as AccountStatus,
    addresses: row.addresses,
    activeAddress: row.activeAddress,
    tastePreferences: row.tastePreferences,
    allergies: row.allergies,
    restaurantId: row.restaurantId || undefined,
    joinedDate: row.joinedDate,
  };
}

function mapRestaurant(row: typeof restaurants.$inferSelect): Restaurant {
  return {
    id: row.id,
    name: row.name,
    location: row.location,
    cuisine: row.cuisine,
    rating: row.rating,
    reviewCount: row.reviewCount,
    prepTimeMinutes: row.prepTimeMinutes,
    deliveryFee: row.deliveryFee,
    isOpen: row.isOpen,
    ecoCertified: row.ecoCertified,
    description: row.description,
    ownerId: row.ownerId,
    accentTone: row.accentTone,
  };
}

function mapMenuItem(row: typeof menuItems.$inferSelect): FoodItem {
  return {
    id: row.id,
    restaurantId: row.restaurantId,
    menuName: row.menuName,
    name: row.name,
    description: row.description,
    price: row.price,
    originalPrice: row.originalPrice ?? undefined,
    category: row.category as FoodCategory,
    image: row.image ?? undefined,
    illustrationKey: (row.illustrationKey as FoodItem['illustrationKey']) ?? undefined,
    ingredients: row.ingredients,
    allergens: row.allergens,
    dietaryTags: row.dietaryTags as DietaryTag[],
    tasteProfile: row.tasteProfile,
    calories: row.calories,
    rating: row.rating,
    reviewCount: row.reviewCount,
    available: row.available,
    isSurplusRescue: row.isSurplusRescue,
  };
}

function mapOrder(row: typeof orders.$inferSelect): Order {
  return {
    orderId: row.orderId,
    customerId: row.customerId,
    customerName: row.customerName,
    customerPhone: row.customerPhone,
    restaurantId: row.restaurantId,
    restaurantName: row.restaurantName,
    items: row.items,
    orderDate: row.orderDate,
    status: row.status as OrderStatus,
    subtotal: row.subtotal,
    discountAmount: row.discountAmount,
    couponCode: row.couponCode ?? undefined,
    deliveryFee: row.deliveryFee,
    totalAmount: row.totalAmount,
    paymentId: row.paymentId,
    paymentMethod: row.paymentMethod as PaymentMethod,
    paymentStatus: row.paymentStatus as PaymentStatus,
    deliveryAddress: row.deliveryAddress,
    ecoDelivery: row.ecoDelivery,
    groupOrder: row.groupOrder,
    estimatedMinutes: row.estimatedMinutes,
    cancelReason: row.cancelReason ?? undefined,
    reviewed: row.reviewed,
    timeline: row.timeline,
  };
}

function mapReview(row: typeof reviews.$inferSelect): Review {
  return {
    id: row.id,
    orderId: row.orderId,
    itemId: row.itemId ?? undefined,
    restaurantId: row.restaurantId,
    customerName: row.customerName,
    rating: row.rating,
    comment: row.comment,
    createdAt: row.createdAt,
  };
}

function mapNotification(row: typeof notifications.$inferSelect): SystemNotification {
  return {
    id: row.id,
    userId: row.userId,
    title: row.title,
    message: row.message,
    type: row.type as SystemNotification['type'],
    orderId: row.orderId,
    read: row.read,
    createdAt: row.createdAt,
  };
}

export async function ensureSeeded(): Promise<void> {
  if (seededOnce) return;
  try {
    const [{ count }] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(restaurants);

    if (count === 0) {
      await db
        .insert(users)
        .values(
          SEED_USERS.map((u) => ({
            id: u.id,
            name: u.name,
            email: u.email.toLowerCase(),
            phone: u.phone,
            role: u.role,
            status: u.status,
            addresses: u.addresses,
            activeAddress: u.activeAddress,
            tastePreferences: u.tastePreferences,
            allergies: u.allergies,
            restaurantId: u.restaurantId ?? null,
            joinedDate: u.joinedDate,
          }))
        )
        .onConflictDoNothing();

      await db
        .insert(restaurants)
        .values(SEED_RESTAURANTS)
        .onConflictDoNothing();

      await db
        .insert(menuItems)
        .values(
          SEED_MENU_ITEMS.map((m) => ({
            ...m,
            originalPrice: m.originalPrice ?? null,
            image: m.image ?? null,
            illustrationKey: m.illustrationKey ?? null,
            isSurplusRescue: Boolean(m.isSurplusRescue),
          }))
        )
        .onConflictDoNothing();

      await db
        .insert(orders)
        .values(
          SEED_ORDERS.map((o) => ({
            ...o,
            couponCode: o.couponCode ?? null,
            cancelReason: o.cancelReason ?? null,
            reviewed: Boolean(o.reviewed),
          }))
        )
        .onConflictDoNothing();

      await db
        .insert(reviews)
        .values(
          SEED_REVIEWS.map((r) => ({
            ...r,
            itemId: r.itemId ?? null,
          }))
        )
        .onConflictDoNothing();

      await db
        .insert(notifications)
        .values(SEED_NOTIFICATIONS)
        .onConflictDoNothing();
    } else {
      await Promise.all(
        SEED_MENU_ITEMS.filter((m) => Boolean(m.image)).map((m) =>
          db
            .update(menuItems)
            .set({ image: m.image! })
            .where(
              sql`${menuItems.id} = ${m.id} AND (${menuItems.image} IS NULL OR ${menuItems.image} = '')`
            )
        )
      );
    }
    seededOnce = true;
  } catch (error) {
    console.error('Database seed check failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function fetchAllState() {
  try {
    await ensureSeeded();
    const [uRows, rRows, mRows, oRows, revRows, nRows] = await Promise.all([
      db.select().from(users).orderBy(desc(users.createdAt)),
      db.select().from(restaurants),
      db.select().from(menuItems).orderBy(desc(menuItems.createdAt)),
      db.select().from(orders).orderBy(desc(orders.orderDate)),
      db.select().from(reviews).orderBy(desc(reviews.createdAt)),
      db.select().from(notifications).orderBy(desc(notifications.insertedAt)),
    ]);

    return {
      users: uRows.map(mapUser),
      restaurants: rRows.map(mapRestaurant),
      menuItems: mRows.map(mapMenuItem),
      orders: oRows.map(mapOrder),
      reviews: revRows.map(mapReview),
      notifications: nRows.map(mapNotification),
    };
  } catch (error) {
    console.error('Database query failed in fetchAllState:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function registerUserInDb(input: {
  name: string;
  email: string;
  phone: string;
  address: string;
  role: UserRole;
  tastePreferences: string[];
  allergies: string[];
}): Promise<UserAccount> {
  try {
    await ensureSeeded();
    const cleanEmail = input.email.trim().toLowerCase();
    const existing = await db
      .select()
      .from(users)
      .where(eq(users.email, cleanEmail))
      .limit(1);

    if (existing.length > 0) {
      throw new Error('EMAIL_EXISTS');
    }

    const safeRole: UserRole =
      input.role === 'restaurant_owner' ? 'restaurant_owner' : 'customer';

    const newAddress =
      input.address?.trim() || '100 Feet Road, Indiranagar, Bengaluru 560038';

    const inserted = await db
      .insert(users)
      .values({
        id: `USR-${Math.floor(300 + Math.random() * 600)}`,
        name: input.name.trim(),
        email: cleanEmail,
        phone: input.phone.trim() || '+91 98450 22190',
        role: safeRole,
        status: 'Active',
        addresses: [newAddress],
        activeAddress: newAddress,
        tastePreferences: input.tastePreferences.length
          ? input.tastePreferences
          : ['Umami'],
        allergies: input.allergies,
        joinedDate: new Date().toISOString().slice(0, 10),
      })
      .returning();

    return mapUser(inserted[0]);
  } catch (error) {
    if (error instanceof Error && error.message === 'EMAIL_EXISTS') {
      throw error;
    }
    console.error('Database query failed in registerUserInDb:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function updateUserInDb(
  id: string,
  patch: Partial<UserAccount>
): Promise<UserAccount | null> {
  try {
    await ensureSeeded();
    const updatePayload: Partial<typeof users.$inferInsert> = {};
    if (patch.name !== undefined) updatePayload.name = patch.name;
    if (patch.phone !== undefined) updatePayload.phone = patch.phone;
    if (patch.addresses !== undefined) updatePayload.addresses = patch.addresses;
    if (patch.activeAddress !== undefined) updatePayload.activeAddress = patch.activeAddress;
    if (patch.tastePreferences !== undefined)
      updatePayload.tastePreferences = patch.tastePreferences;
    if (patch.allergies !== undefined) updatePayload.allergies = patch.allergies;
    if (patch.status !== undefined) updatePayload.status = patch.status;

    const updated = await db
      .update(users)
      .set(updatePayload)
      .where(eq(users.id, id))
      .returning();

    return updated.length > 0 ? mapUser(updated[0]) : null;
  } catch (error) {
    console.error('Database query failed in updateUserInDb:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function createOrderInDb(order: Order, customerUid?: string): Promise<Order> {
  try {
    await ensureSeeded();
    const inserted = await db
      .insert(orders)
      .values({
        orderId: order.orderId,
        customerId: order.customerId,
        customerUid: customerUid ?? null,
        customerName: order.customerName,
        customerPhone: order.customerPhone,
        restaurantId: order.restaurantId,
        restaurantName: order.restaurantName,
        items: order.items,
        orderDate: order.orderDate,
        status: order.status,
        subtotal: order.subtotal,
        discountAmount: order.discountAmount,
        couponCode: order.couponCode ?? null,
        deliveryFee: order.deliveryFee,
        totalAmount: order.totalAmount,
        paymentId: order.paymentId,
        paymentMethod: order.paymentMethod,
        paymentStatus: order.paymentStatus,
        deliveryAddress: order.deliveryAddress,
        ecoDelivery: order.ecoDelivery,
        groupOrder: order.groupOrder,
        estimatedMinutes: order.estimatedMinutes,
        cancelReason: order.cancelReason ?? null,
        reviewed: Boolean(order.reviewed),
        timeline: order.timeline,
      })
      .returning();

    return mapOrder(inserted[0]);
  } catch (error) {
    console.error('Database query failed in createOrderInDb:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function getOrderById(orderId: string): Promise<Order | null> {
  try {
    await ensureSeeded();
    const rows = await db
      .select()
      .from(orders)
      .where(eq(orders.orderId, orderId))
      .limit(1);
    return rows.length > 0 ? mapOrder(rows[0]) : null;
  } catch (error) {
    console.error('Database query failed in getOrderById:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function updateOrderInDb(
  orderId: string,
  patch: Partial<typeof orders.$inferInsert>
): Promise<Order | null> {
  try {
    const updated = await db
      .update(orders)
      .set(patch)
      .where(eq(orders.orderId, orderId))
      .returning();
    return updated.length > 0 ? mapOrder(updated[0]) : null;
  } catch (error) {
    console.error('Database query failed in updateOrderInDb:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function pushNotificationInDb(note: SystemNotification): Promise<void> {
  try {
    await db.insert(notifications).values(note).onConflictDoNothing();
  } catch (error) {
    console.error('Database query failed in pushNotificationInDb:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function markNotificationsReadInDb(userId?: string): Promise<void> {
  try {
    if (userId) {
      await db
        .update(notifications)
        .set({ read: true })
        .where(eq(notifications.userId, userId));
    } else {
      await db.update(notifications).set({ read: true });
    }
  } catch (error) {
    console.error('Database query failed in markNotificationsReadInDb:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function addMenuItemInDb(item: FoodItem): Promise<FoodItem> {
  try {
    const inserted = await db
      .insert(menuItems)
      .values({
        id: item.id,
        restaurantId: item.restaurantId,
        menuName: item.menuName,
        name: item.name,
        description: item.description,
        price: item.price,
        originalPrice: item.originalPrice ?? null,
        category: item.category,
        image: item.image || CATEGORY_DEFAULT_IMAGES[item.category] || null,
        illustrationKey: item.illustrationKey ?? null,
        ingredients: item.ingredients,
        allergens: item.allergens,
        dietaryTags: item.dietaryTags,
        tasteProfile: item.tasteProfile,
        calories: item.calories,
        rating: item.rating,
        reviewCount: item.reviewCount,
        available: item.available,
        isSurplusRescue: Boolean(item.isSurplusRescue),
      })
      .returning();
    return mapMenuItem(inserted[0]);
  } catch (error) {
    console.error('Database query failed in addMenuItemInDb:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function updateMenuItemInDb(
  id: string,
  patch: Partial<FoodItem>
): Promise<FoodItem | null> {
  try {
    const updatePayload: Partial<typeof menuItems.$inferInsert> = {};
    if (patch.name !== undefined) updatePayload.name = patch.name;
    if (patch.description !== undefined) updatePayload.description = patch.description;
    if (patch.price !== undefined) updatePayload.price = patch.price;
    if (patch.category !== undefined) updatePayload.category = patch.category;
    if (patch.ingredients !== undefined) updatePayload.ingredients = patch.ingredients;
    if (patch.allergens !== undefined) updatePayload.allergens = patch.allergens;
    if (patch.dietaryTags !== undefined) updatePayload.dietaryTags = patch.dietaryTags;
    if (patch.available !== undefined) updatePayload.available = patch.available;
    if (patch.isSurplusRescue !== undefined)
      updatePayload.isSurplusRescue = patch.isSurplusRescue;

    const updated = await db
      .update(menuItems)
      .set(updatePayload)
      .where(eq(menuItems.id, id))
      .returning();
    return updated.length > 0 ? mapMenuItem(updated[0]) : null;
  } catch (error) {
    console.error('Database query failed in updateMenuItemInDb:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function deleteMenuItemInDb(id: string): Promise<void> {
  try {
    await db.delete(menuItems).where(eq(menuItems.id, id));
  } catch (error) {
    console.error('Database query failed in deleteMenuItemInDb:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function addRestaurantInDb(rest: Restaurant): Promise<Restaurant> {
  try {
    const inserted = await db.insert(restaurants).values(rest).returning();
    return mapRestaurant(inserted[0]);
  } catch (error) {
    console.error('Database query failed in addRestaurantInDb:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function updateRestaurantInDb(
  id: string,
  patch: Partial<Restaurant>
): Promise<Restaurant | null> {
  try {
    const updatePayload: Partial<typeof restaurants.$inferInsert> = {};
    if (patch.name !== undefined) updatePayload.name = patch.name;
    if (patch.location !== undefined) updatePayload.location = patch.location;
    if (patch.cuisine !== undefined) updatePayload.cuisine = patch.cuisine;
    if (patch.deliveryFee !== undefined) updatePayload.deliveryFee = patch.deliveryFee;
    if (patch.prepTimeMinutes !== undefined)
      updatePayload.prepTimeMinutes = patch.prepTimeMinutes;
    if (patch.isOpen !== undefined) updatePayload.isOpen = patch.isOpen;

    const updated = await db
      .update(restaurants)
      .set(updatePayload)
      .where(eq(restaurants.id, id))
      .returning();
    return updated.length > 0 ? mapRestaurant(updated[0]) : null;
  } catch (error) {
    console.error('Database query failed in updateRestaurantInDb:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function createReviewInDb(review: Review): Promise<Review> {
  try {
    const inserted = await db
      .insert(reviews)
      .values({
        id: review.id,
        orderId: review.orderId,
        itemId: review.itemId ?? null,
        restaurantId: review.restaurantId,
        customerName: review.customerName,
        rating: review.rating,
        comment: review.comment,
        createdAt: review.createdAt,
      })
      .returning();

    await db
      .update(orders)
      .set({ reviewed: true })
      .where(eq(orders.orderId, review.orderId));

    const rReviews = await db
      .select()
      .from(reviews)
      .where(eq(reviews.restaurantId, review.restaurantId));

    const restRows = await db
      .select()
      .from(restaurants)
      .where(eq(restaurants.id, review.restaurantId))
      .limit(1);

    if (restRows.length > 0 && rReviews.length > 0) {
      const avg =
        rReviews.reduce((sum, r) => sum + r.rating, 0) / rReviews.length;
      await db
        .update(restaurants)
        .set({
          rating: Number(avg.toFixed(1)),
          reviewCount: restRows[0].reviewCount + 1,
        })
        .where(eq(restaurants.id, review.restaurantId));
    }

    return mapReview(inserted[0]);
  } catch (error) {
    console.error('Database query failed in createReviewInDb:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}
