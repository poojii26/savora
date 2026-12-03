import { relations } from 'drizzle-orm';
import {
  boolean,
  doublePrecision,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';
import type {
  DietaryTag,
  OrderItemSnapshot,
  OrderTimelineEntry,
} from '../types.ts';

export const users = pgTable('users', {
  id: text('id').primaryKey(),
  uid: text('uid').unique(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  phone: text('phone').notNull(),
  role: text('role').notNull().default('customer'),
  status: text('status').notNull().default('Active'),
  addresses: jsonb('addresses').$type<string[]>().notNull().default([]),
  activeAddress: text('active_address').notNull(),
  tastePreferences: jsonb('taste_preferences').$type<string[]>().notNull().default([]),
  allergies: jsonb('allergies').$type<string[]>().notNull().default([]),
  restaurantId: text('restaurant_id'),
  joinedDate: text('joined_date').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
});

export const restaurants = pgTable('restaurants', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  location: text('location').notNull(),
  cuisine: text('cuisine').notNull(),
  rating: doublePrecision('rating').notNull().default(4.8),
  reviewCount: integer('review_count').notNull().default(1),
  prepTimeMinutes: integer('prep_time_minutes').notNull().default(20),
  deliveryFee: doublePrecision('delivery_fee').notNull().default(35),
  isOpen: boolean('is_open').notNull().default(true),
  ecoCertified: boolean('eco_certified').notNull().default(true),
  description: text('description').notNull(),
  ownerId: text('owner_id').notNull(),
  accentTone: text('accent_tone').notNull().default('#C83E1B'),
  createdAt: timestamp('created_at').defaultNow(),
});

export const menuItems = pgTable('menu_items', {
  id: text('id').primaryKey(),
  restaurantId: text('restaurant_id')
    .references(() => restaurants.id, { onDelete: 'cascade' })
    .notNull(),
  menuName: text('menu_name').notNull(),
  name: text('name').notNull(),
  description: text('description').notNull(),
  price: doublePrecision('price').notNull(),
  originalPrice: doublePrecision('original_price'),
  category: text('category').notNull(),
  image: text('image'),
  illustrationKey: text('illustration_key'),
  ingredients: jsonb('ingredients').$type<string[]>().notNull().default([]),
  allergens: jsonb('allergens').$type<string[]>().notNull().default([]),
  dietaryTags: jsonb('dietary_tags').$type<DietaryTag[]>().notNull().default([]),
  tasteProfile: jsonb('taste_profile').$type<string[]>().notNull().default([]),
  calories: integer('calories').notNull().default(500),
  rating: doublePrecision('rating').notNull().default(4.8),
  reviewCount: integer('review_count').notNull().default(1),
  available: boolean('available').notNull().default(true),
  isSurplusRescue: boolean('is_surplus_rescue').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow(),
});

export const orders = pgTable('orders', {
  orderId: text('order_id').primaryKey(),
  customerId: text('customer_id').notNull(),
  customerUid: text('customer_uid'),
  customerName: text('customer_name').notNull(),
  customerPhone: text('customer_phone').notNull(),
  restaurantId: text('restaurant_id').notNull(),
  restaurantName: text('restaurant_name').notNull(),
  items: jsonb('items').$type<OrderItemSnapshot[]>().notNull(),
  orderDate: text('order_date').notNull(),
  status: text('status').notNull(),
  subtotal: doublePrecision('subtotal').notNull(),
  discountAmount: doublePrecision('discount_amount').notNull().default(0),
  couponCode: text('coupon_code'),
  deliveryFee: doublePrecision('delivery_fee').notNull().default(0),
  totalAmount: doublePrecision('total_amount').notNull(),
  paymentId: text('payment_id').notNull(),
  paymentMethod: text('payment_method').notNull(),
  paymentStatus: text('payment_status').notNull(),
  deliveryAddress: text('delivery_address').notNull(),
  ecoDelivery: boolean('eco_delivery').notNull().default(true),
  groupOrder: jsonb('group_order')
    .$type<{ enabled: boolean; members: string[] }>()
    .notNull(),
  estimatedMinutes: integer('estimated_minutes').notNull().default(25),
  cancelReason: text('cancel_reason'),
  reviewed: boolean('reviewed').notNull().default(false),
  timeline: jsonb('timeline').$type<OrderTimelineEntry[]>().notNull(),
  createdAt: timestamp('created_at').defaultNow(),
});

export const reviews = pgTable('reviews', {
  id: text('id').primaryKey(),
  orderId: text('order_id').notNull(),
  itemId: text('item_id'),
  restaurantId: text('restaurant_id').notNull(),
  customerName: text('customer_name').notNull(),
  rating: integer('rating').notNull(),
  comment: text('comment').notNull(),
  createdAt: text('created_at').notNull(),
});

export const notifications = pgTable('notifications', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull(),
  title: text('title').notNull(),
  message: text('message').notNull(),
  type: text('type').notNull(),
  orderId: text('order_id').notNull(),
  read: boolean('read').notNull().default(false),
  createdAt: text('created_at').notNull(),
  insertedAt: timestamp('inserted_at').defaultNow(),
});

export const restaurantsRelations = relations(restaurants, ({ many }) => ({
  menuItems: many(menuItems),
}));

export const menuItemsRelations = relations(menuItems, ({ one }) => ({
  restaurant: one(restaurants, {
    fields: [menuItems.restaurantId],
    references: [restaurants.id],
  }),
}));
