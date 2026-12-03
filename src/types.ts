export type UserRole = 'customer' | 'restaurant_owner' | 'admin';

export type AccountStatus = 'Active' | 'Suspended';

export type OrderStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Preparing'
  | 'Dispatched'
  | 'Out for Delivery'
  | 'Delivered'
  | 'Rejected'
  | 'Cancelled';

export type PaymentMethod =
  | 'Credit/Debit Card'
  | 'UPI'
  | 'Digital Wallet'
  | 'Cash on Delivery';

export type PaymentStatus = 'Paid' | 'Pending COD' | 'Refunded';

export type FoodCategory =
  | 'Mains'
  | 'Artisan Pizza'
  | 'Bowls'
  | 'Desserts'
  | 'Zero-Waste Rescue';

export type DietaryTag =
  | 'Vegetarian'
  | 'Vegan'
  | 'Gluten-Free'
  | 'High-Protein'
  | 'Spicy';

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  status: AccountStatus;
  addresses: string[];
  activeAddress: string;
  tastePreferences: string[];
  allergies: string[];
  restaurantId?: string;
  joinedDate: string;
}

export interface Restaurant {
  id: string;
  name: string;
  location: string;
  cuisine: string;
  rating: number;
  reviewCount: number;
  prepTimeMinutes: number;
  deliveryFee: number;
  isOpen: boolean;
  ecoCertified: boolean;
  description: string;
  ownerId: string;
  accentTone: string;
}

export interface FoodItem {
  id: string;
  restaurantId: string;
  menuName: string;
  name: string;
  description: string;
  price: number;
  originalPrice?: number;
  category: FoodCategory;
  image?: string;
  illustrationKey?: 'curry' | 'gnocchi' | 'katsu' | 'tacos' | 'tart' | 'chai';
  ingredients: string[];
  allergens: string[];
  dietaryTags: DietaryTag[];
  tasteProfile: string[];
  calories: number;
  rating: number;
  reviewCount: number;
  available: boolean;
  isSurplusRescue?: boolean;
}

export interface CartItem {
  item: FoodItem;
  quantity: number;
  kitchenNote?: string;
}

export interface OrderItemSnapshot {
  itemId: string;
  name: string;
  price: number;
  quantity: number;
  kitchenNote?: string;
}

export interface OrderTimelineEntry {
  status: OrderStatus;
  timestamp: string;
  note: string;
}

export interface Order {
  orderId: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  restaurantId: string;
  restaurantName: string;
  items: OrderItemSnapshot[];
  orderDate: string;
  status: OrderStatus;
  subtotal: number;
  discountAmount: number;
  couponCode?: string;
  deliveryFee: number;
  totalAmount: number;
  paymentId: string;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  deliveryAddress: string;
  ecoDelivery: boolean;
  groupOrder: {
    enabled: boolean;
    members: string[];
  };
  estimatedMinutes: number;
  cancelReason?: string;
  reviewed?: boolean;
  timeline: OrderTimelineEntry[];
}

export interface Review {
  id: string;
  orderId: string;
  itemId?: string;
  restaurantId: string;
  customerName: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface SystemNotification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: 'order' | 'payment' | 'dispatch' | 'cancellation';
  orderId: string;
  read: boolean;
  createdAt: string;
}

export interface Coupon {
  code: string;
  description: string;
  discountType: 'percent' | 'flat';
  value: number;
  minSubtotal: number;
}

export type ActiveWorkspace =
  | 'storefront'
  | 'login'
  | 'profile'
  | 'payment'
  | 'orders'
  | 'kitchen'
  | 'admin'
  | 'guide';
