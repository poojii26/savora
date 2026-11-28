import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  Clock,
  FileDown,
  Heart,
  Leaf,
  MapPin,
  Minus,
  Plus,
  RotateCcw,
  Search,
  ShieldAlert,
  SlidersHorizontal,
  Star,
  User,
  X,
} from 'lucide-react';
import {
  CartItem,
  DietaryTag,
  FoodCategory,
  FoodItem,
  Restaurant,
  Review,
  UserAccount,
} from '../types';
import { DishVisual } from './DishVisual';

interface StorefrontViewProps {
  currentUser: UserAccount | null;
  restaurants: Restaurant[];
  menuItems: FoodItem[];
  reviews: Review[];
  cart: CartItem[];
  wishlistIds: string[];
  unreadAlertsCount: number;
  onAddToCart: (item: FoodItem, kitchenNote?: string) => void;
  onUpdateCartQty: (itemId: string, delta: number) => void;
  onToggleWishlist: (itemId: string) => void;
  onOpenAccount: () => void;
  onOpenNotifications: () => void;
  onOpenWishlist: () => void;
}

const CATEGORIES: ('All' | FoodCategory)[] = [
  'All',
  'Mains',
  'Artisan Pizza',
  'Bowls',
  'Desserts',
  'Zero-Waste Rescue',
];

const DIETARY_FILTERS: ('All' | DietaryTag)[] = [
  'All',
  'Vegetarian',
  'Vegan',
  'Gluten-Free',
  'High-Protein',
  'Spicy',
];

function getInitials(name: string): string {
  return name
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();
}

export const StorefrontView: React.FC<StorefrontViewProps> = ({
  currentUser,
  restaurants,
  menuItems,
  reviews,
  cart,
  wishlistIds,
  unreadAlertsCount,
  onAddToCart,
  onUpdateCartQty,
  onToggleWishlist,
  onOpenAccount,
  onOpenNotifications,
  onOpenWishlist,
}) => {
  const [selectedRestaurantId, setSelectedRestaurantId] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'All' | FoodCategory>('All');
  const [selectedDietary, setSelectedDietary] = useState<'All' | DietaryTag>('All');
  const [maxPrice, setMaxPrice] = useState<number>(0);
  const [hideAllergens, setHideAllergens] = useState(false);
  const [inspectedItem, setInspectedItem] = useState<FoodItem | null>(null);
  const [detailNote, setDetailNote] = useState('');

  const restaurantMap = useMemo(() => {
    const map = new Map<string, Restaurant>();
    restaurants.forEach((r) => map.set(r.id, r));
    return map;
  }, [restaurants]);

  const userAllergies = currentUser?.allergies || [];
  const userTastes = currentUser?.tastePreferences || [];

  const getAllergyConflicts = (item: FoodItem) =>
    item.allergens.filter((a) => userAllergies.includes(a));

  const recommendedItems = useMemo(() => {
    return menuItems
      .filter((item) => item.available)
      .map((item) => {
        const hasConflict = getAllergyConflicts(item).length > 0;
        const tasteMatches = item.tasteProfile.filter((t) =>
          userTastes.includes(t)
        ).length;
        return { item, hasConflict, tasteMatches };
      })
      .filter((entry) => !entry.hasConflict)
      .sort((a, b) => b.tasteMatches - a.tasteMatches || b.item.rating - a.item.rating)
      .slice(0, 3)
      .map((entry) => entry.item);
  }, [menuItems, userAllergies, userTastes]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return menuItems.filter((item) => {
      if (selectedRestaurantId !== 'ALL' && item.restaurantId !== selectedRestaurantId) {
        return false;
      }
      if (selectedCategory !== 'All' && item.category !== selectedCategory) {
        return false;
      }
      if (selectedDietary !== 'All' && !item.dietaryTags.includes(selectedDietary)) {
        return false;
      }
      if (maxPrice > 0 && item.price > maxPrice) {
        return false;
      }
      if (hideAllergens && getAllergyConflicts(item).length > 0) {
        return false;
      }
      if (q) {
        const restName = restaurantMap.get(item.restaurantId)?.name.toLowerCase() || '';
        const haystack = [
          item.name,
          item.description,
          item.category,
          restName,
          ...item.ingredients,
          ...item.dietaryTags,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [
    menuItems,
    selectedRestaurantId,
    selectedCategory,
    selectedDietary,
    maxPrice,
    hideAllergens,
    searchQuery,
    restaurantMap,
    userAllergies,
  ]);

  const resetAllFilters = () => {
    setSelectedRestaurantId('ALL');
    setSearchQuery('');
    setSelectedCategory('All');
    setSelectedDietary('All');
    setMaxPrice(0);
    setHideAllergens(false);
  };

  const getCartQuantity = (itemId: string) =>
    cart.find((c) => c.item.id === itemId)?.quantity || 0;

  const scrollToMenu = () => {
    document.getElementById('menu-catalog')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-8 space-y-12">
      {/* Hero Section: Deep Botanical Pine Editorial Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 items-stretch bg-[#0D241E] text-[#F9FAF7] rounded-2xl overflow-hidden border border-emerald-950 shadow-sm">
        <div className="lg:col-span-6 p-8 sm:p-12 flex flex-col justify-between gap-8 relative">
          <div className="space-y-5 relative z-10">
            <p className="text-xs font-semibold tracking-wider text-[#F59E0B] uppercase">
              Curated Kitchen Collective · Bengaluru, India
            </p>
            <h1 className="font-display text-4xl sm:text-[52px] font-bold tracking-tight text-white leading-[1.06] text-balance">
              Artisan kitchens, delivered with precision.
            </h1>
            <p className="text-base text-[#C4D3CD] leading-relaxed max-w-xl">
              Order directly from Indiranagar, Koramangala, and MG Road kitchens with live allergy guardrails, shared group tabs, zero-plastic courier dispatch, and evening surplus rescue boxes.
            </p>
          </div>

          <div className="space-y-6 relative z-10">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={scrollToMenu}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#F59E0B] hover:bg-[#D97706] text-[#0D241E] text-sm font-bold transition-colors cursor-pointer whitespace-nowrap"
              >
                Explore Tonight’s Menu
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onOpenAccount}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg border border-white/20 bg-white/5 hover:bg-white/10 text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                <SlidersHorizontal className="w-4 h-4 text-[#F59E0B]" />
                Taste & Allergy Profile
              </button>
            </div>

            <div className="pt-5 border-t border-white/15 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#B8C9C2]">
              <span>
                Active profile:{' '}
                <strong className="text-white font-semibold">
                  {currentUser ? currentUser.name : 'Guest Diner'}
                </strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Allergy watch:{' '}
                <strong className="text-[#F59E0B] font-semibold">
                  {userAllergies.length > 0 ? userAllergies.join(', ') : 'None configured'}
                </strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Avg dispatch: <strong className="text-white font-semibold tabular-nums">18 min</strong>
              </span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-6 relative min-h-[340px] lg:min-h-[460px] bg-[#091915]">
          <img
            src="/src/assets/images/hero_culinary_spread_1795843524056.jpg"
            alt="Artisan sourdough pizza, miso ramen, saffron biryani, and fresh herb salad spread"
            referrerPolicy="no-referrer"
            className="w-full h-full lg:absolute lg:inset-0 object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0D241E]/90 via-[#0D241E]/25 to-transparent lg:bg-gradient-to-r lg:from-[#0D241E]/70 lg:via-transparent lg:to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
          <div className="absolute bottom-6 left-6 right-6 text-white flex flex-wrap items-end justify-between gap-4">
            <div className="bg-[#0D241E]/85 backdrop-blur-md border border-white/15 rounded-xl px-4 py-3">
              <p className="text-[11px] font-semibold text-[#F59E0B] uppercase tracking-wider">
                Evening Service · Live Now
              </p>
              <p className="font-display text-lg font-semibold mt-0.5 text-white">
                Indiranagar · Koramangala · MG Road
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('Zero-Waste Rescue');
                scrollToMenu();
              }}
              className="px-4 py-2.5 rounded-lg bg-white text-[#0D241E] text-xs font-bold hover:bg-[#F59E0B] transition-colors cursor-pointer whitespace-nowrap shadow-sm"
            >
              Rescue Surplus Boxes (40% Off)
            </button>
          </div>
        </div>
      </section>

      {/* 4-Column Capability Strip Below Hero */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border border-[#DCE2DD] rounded-2xl bg-white divide-y sm:divide-y-0 sm:divide-x divide-[#E6EBE7] overflow-hidden">
        <button
          type="button"
          onClick={onOpenAccount}
          className="p-5 text-left hover:bg-[#F4F6F3] transition-colors cursor-pointer"
        >
          <p className="text-xs font-semibold text-[#C83E1B]">01. Personalization</p>
          <p className="font-display text-base font-bold text-[#0F241E] mt-1">Smart Taste Matching</p>
          <p className="text-xs text-zinc-600 mt-1 leading-relaxed">
            Dishes ranked by your flavor preferences ({userTastes.slice(0, 2).join(', ') || 'Custom'}).
          </p>
        </button>
        <button
          type="button"
          onClick={() => setHideAllergens((prev) => !prev)}
          className="p-5 text-left hover:bg-[#F4F6F3] transition-colors cursor-pointer"
        >
          <p className="text-xs font-semibold text-[#C83E1B]">02. Safety Guardrail</p>
          <p className="font-display text-base font-bold text-[#0F241E] mt-1">
            {hideAllergens ? 'Allergens Hidden' : 'Live Allergy Alerts'}
          </p>
          <p className="text-xs text-zinc-600 mt-1 leading-relaxed">
            Click to {hideAllergens ? 'show all dishes' : 'hide items matching your allergies'}.
          </p>
        </button>
        <div className="p-5">
          <p className="text-xs font-semibold text-[#15803D]">03. Sustainability</p>
          <p className="font-display text-base font-bold text-[#0F241E] mt-1">Eco-Courier & Bagasse</p>
          <p className="text-xs text-zinc-600 mt-1 leading-relaxed">
            Zero-plastic packaging and EV two-wheeler dispatch selectable at checkout.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setSelectedCategory('Zero-Waste Rescue');
            scrollToMenu();
          }}
          className="p-5 text-left hover:bg-[#F4F6F3] transition-colors cursor-pointer"
        >
          <p className="text-xs font-semibold text-[#15803D]">04. Food-Waste Reduction</p>
          <p className="font-display text-base font-bold text-[#0F241E] mt-1">Surplus Rescue Boxes</p>
          <p className="text-xs text-zinc-600 mt-1 leading-relaxed">
            Save fresh chef batches at up to 40% off before kitchens close.
          </p>
        </button>
      </section>

      {/* Workspace Utility Strip */}
      <section className="flex flex-wrap items-center justify-between gap-4 py-3.5 px-5 bg-white border border-[#DCE2DD] rounded-xl">
        <div className="flex flex-wrap items-center gap-4 text-sm">
          <button
            type="button"
            onClick={onOpenAccount}
            className="inline-flex items-center gap-2 font-semibold text-[#0F241E] hover:text-[#C83E1B] transition-colors cursor-pointer"
          >
            <User className="w-4 h-4 text-[#143A2F]" />
            <span>{currentUser ? currentUser.name : 'Sign In / Register'}</span>
          </button>
          {currentUser && (
            <>
              <span className="text-zinc-300" aria-hidden="true">|</span>
              <button
                type="button"
                onClick={onOpenAccount}
                className="inline-flex items-center gap-1.5 text-zinc-600 hover:text-[#0F241E] transition-colors cursor-pointer truncate max-w-md"
              >
                <MapPin className="w-4 h-4 text-[#C83E1B] shrink-0" />
                <span className="truncate">{currentUser.activeAddress}</span>
              </button>
            </>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={async () => {
              const res = await fetch('/Savora_CSC203B_Assignment_Report.pdf');
              const blob = await res.blob();
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = 'Savora_CSC203B_Assignment_Report.pdf';
              a.click();
              URL.revokeObjectURL(url);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-[#0D241E] bg-[#0D241E] text-xs font-semibold text-white hover:bg-[#143A2F] cursor-pointer whitespace-nowrap"
          >
            <FileDown className="w-3.5 h-3.5 text-[#F59E0B]" />
            <span>Assignment PDF</span>
          </button>
          <button
            type="button"
            onClick={onOpenWishlist}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-[#DCE2DD] text-xs font-semibold text-[#0F241E] hover:bg-[#F4F6F3] cursor-pointer whitespace-nowrap"
          >
            <Heart className="w-3.5 h-3.5 text-[#C83E1B]" />
            <span>Wishlist ({wishlistIds.length})</span>
          </button>
          <button
            type="button"
            onClick={onOpenNotifications}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-[#DCE2DD] text-xs font-semibold text-[#0F241E] hover:bg-[#F4F6F3] cursor-pointer whitespace-nowrap"
          >
            <Bell className="w-3.5 h-3.5 text-[#D97706]" />
            <span>Alerts ({unreadAlertsCount})</span>
          </button>
        </div>
      </section>

      {/* Partner Restaurants Browser (FR2) */}
      <section className="space-y-4">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#0F241E]">
              Bengaluru Partner Kitchens
            </h2>
            <p className="text-sm text-zinc-600 mt-0.5">
              Select a restaurant to browse its dedicated menu or view all kitchens together.
            </p>
          </div>
          {selectedRestaurantId !== 'ALL' && (
            <button
              type="button"
              onClick={() => setSelectedRestaurantId('ALL')}
              className="text-xs font-semibold text-[#C83E1B] hover:underline cursor-pointer whitespace-nowrap"
            >
              Show All Kitchens
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {restaurants.map((rest) => {
            const isSelected = selectedRestaurantId === rest.id;
            return (
              <button
                key={rest.id}
                type="button"
                onClick={() =>
                  setSelectedRestaurantId((prev) => (prev === rest.id ? 'ALL' : rest.id))
                }
                className={`text-left rounded-xl border overflow-hidden transition-all cursor-pointer flex flex-col justify-between ${
                  isSelected
                    ? 'bg-[#0D241E] border-[#0D241E] text-white ring-2 ring-[#F59E0B]/60'
                    : 'bg-white border-[#DCE2DD] text-[#0F241E] hover:border-[#0D241E]/40'
                }`}
              >
                <div
                  className="h-1.5 w-full"
                  style={{ backgroundColor: isSelected ? '#F59E0B' : rest.accentTone }}
                />
                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold ${
                          isSelected
                            ? 'bg-[#F59E0B] text-[#0D241E]'
                            : 'bg-[#F1F4F1] text-[#0D241E]'
                        }`}
                      >
                        {getInitials(rest.name)}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs font-semibold tabular-nums">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                        {rest.rating.toFixed(1)}
                      </span>
                    </div>
                    <p className="font-display text-base font-bold mt-2.5 leading-snug">
                      {rest.name}
                    </p>
                    <p
                      className={`text-xs mt-1 ${
                        isSelected ? 'text-[#C4D3CD]' : 'text-zinc-500'
                      }`}
                    >
                      {rest.cuisine}
                    </p>
                    <p
                      className={`text-xs mt-1 font-medium ${
                        isSelected ? 'text-[#F59E0B]' : 'text-zinc-700'
                      }`}
                    >
                      {rest.location}
                    </p>
                  </div>

                  <div
                    className={`pt-3 border-t flex items-center justify-between text-xs tabular-nums ${
                      isSelected
                        ? 'border-white/15 text-[#C4D3CD]'
                        : 'border-zinc-100 text-zinc-500'
                    }`}
                  >
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      {rest.prepTimeMinutes} min
                    </span>
                    <span>{rest.isOpen ? `₹${rest.deliveryFee.toFixed(0)} fee` : 'Closed'}</span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Smart Recommendations Strip */}
      {recommendedItems.length > 0 && (
        <section className="space-y-4">
          <div>
            <h2 className="font-display text-xl font-bold text-[#0F241E]">
              Curated for Your Taste Profile
            </h2>
            <p className="text-sm text-zinc-600 mt-0.5">
              Matched to {userTastes.length > 0 ? userTastes.join(', ') : 'top-rated dishes'} and verified clear of your listed allergens.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {recommendedItems.map((item) => {
              const rest = restaurantMap.get(item.restaurantId);
              const qty = getCartQuantity(item.id);
              return (
                <div
                  key={item.id}
                  className="group bg-white border border-[#DCE2DD] rounded-xl p-4 flex items-center gap-4 hover:border-[#0D241E]/40 transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => setInspectedItem(item)}
                    className="w-24 h-20 rounded-lg overflow-hidden border border-zinc-200 shrink-0 cursor-pointer"
                  >
                    <DishVisual
                      item={item}
                      className="group-hover:scale-105 transition-transform duration-300"
                    />
                  </button>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-zinc-500 truncate">
                      {rest?.name} · ★ {item.rating.toFixed(1)}
                    </p>
                    <button
                      type="button"
                      onClick={() => setInspectedItem(item)}
                      className="font-display text-sm font-bold text-[#0F241E] hover:text-[#C83E1B] text-left truncate block w-full mt-0.5 cursor-pointer"
                    >
                      {item.name}
                    </button>
                    <div className="mt-2.5 flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-[#0F241E] tabular-nums">
                        ₹{item.price.toFixed(2)}
                      </span>
                      {qty === 0 ? (
                        <button
                          type="button"
                          onClick={() => onAddToCart(item)}
                          className="px-3.5 py-1.5 rounded-md bg-[#0D241E] hover:bg-[#C83E1B] text-white text-xs font-semibold transition-colors cursor-pointer"
                        >
                          Add
                        </button>
                      ) : (
                        <div className="inline-flex items-center gap-2 border border-[#DCE2DD] rounded-md px-2 py-1 text-xs font-semibold tabular-nums">
                          <button
                            type="button"
                            onClick={() => onUpdateCartQty(item.id, -1)}
                            aria-label="Decrease quantity"
                            className="p-0.5 hover:text-[#C83E1B] cursor-pointer"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span>{qty}</span>
                          <button
                            type="button"
                            onClick={() => onUpdateCartQty(item.id, 1)}
                            aria-label="Increase quantity"
                            className="p-0.5 hover:text-[#C83E1B] cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Search, Filter & Full Menu Catalog (FR3 & FR4) */}
      <section id="menu-catalog" className="space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#0F241E]">
              {selectedRestaurantId === 'ALL'
                ? 'Explore Full Menu'
                : `${restaurantMap.get(selectedRestaurantId)?.name} Menu`}
            </h2>
            <p className="text-sm text-zinc-600 mt-0.5 tabular-nums">
              Showing {filteredItems.length} of {menuItems.length} dishes
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 sm:w-72">
              <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search dish, ingredient, kitchen..."
                className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-[#DCE2DD] rounded-lg focus:outline-none focus:border-[#0D241E]"
              />
            </div>

            <select
              aria-label="Dietary preference filter"
              value={selectedDietary}
              onChange={(e) => setSelectedDietary(e.target.value as 'All' | DietaryTag)}
              className="px-3 py-2 text-sm bg-white border border-[#DCE2DD] rounded-lg focus:outline-none focus:border-[#0D241E]"
            >
              {DIETARY_FILTERS.map((tag) => (
                <option key={tag} value={tag}>
                  {tag === 'All' ? 'All Dietary' : tag}
                </option>
              ))}
            </select>

            <select
              aria-label="Maximum price filter"
              value={maxPrice}
              onChange={(e) => setMaxPrice(Number(e.target.value))}
              className="px-3 py-2 text-sm bg-white border border-[#DCE2DD] rounded-lg focus:outline-none focus:border-[#0D241E]"
            >
              <option value={0}>Any Price</option>
              <option value={250}>Under ₹250</option>
              <option value={380}>Under ₹380</option>
              <option value={480}>Under ₹480</option>
            </select>
          </div>
        </div>

        {/* Category Segmented Filter Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#E7ECE8] rounded-xl">
            {CATEGORIES.map((category) => {
              const active = selectedCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => setSelectedCategory(category)}
                  className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-[#0D241E] text-white shadow-xs'
                      : 'text-zinc-700 hover:text-[#0D241E]'
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>

          {userAllergies.length > 0 && (
            <button
              type="button"
              onClick={() => setHideAllergens((prev) => !prev)}
              className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                hideAllergens
                  ? 'bg-[#0D241E] border-[#0D241E] text-white'
                  : 'bg-white border-[#DCE2DD] text-[#0F241E] hover:border-[#0D241E]/40'
              }`}
            >
              <ShieldAlert className="w-3.5 h-3.5 text-[#F59E0B]" />
              <span>
                {hideAllergens
                  ? `Hiding ${userAllergies.join(', ')}`
                  : `Hide ${userAllergies.join(', ')}`}
              </span>
            </button>
          )}
        </div>

        {/* Not Found State */}
        {filteredItems.length === 0 ? (
          <div className="bg-white border border-[#DCE2DD] rounded-xl p-12 text-center space-y-4">
            <p className="font-display text-xl font-semibold text-[#0F241E]">
              No dishes matched your search criteria
            </p>
            <p className="text-sm text-zinc-600 max-w-md mx-auto">
              Try adjusting your dietary filter, price ceiling, or search terms to explore more items from our Bengaluru kitchens.
            </p>
            <button
              type="button"
              onClick={resetAllFilters}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#0D241E] text-white text-sm font-semibold hover:bg-[#143A2F] cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Reset Search & Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {filteredItems.map((item) => {
              const rest = restaurantMap.get(item.restaurantId);
              const qty = getCartQuantity(item.id);
              const conflicts = getAllergyConflicts(item);
              const isWished = wishlistIds.includes(item.id);
              const kitchenClosed = rest ? !rest.isOpen : false;

              return (
                <article
                  key={item.id}
                  className="group bg-white border border-[#DCE2DD] rounded-2xl overflow-hidden flex flex-col justify-between transition-all duration-150 hover:-translate-y-0.5 hover:border-[#0D241E]/35"
                >
                  <div>
                    <div className="relative aspect-[4/3] bg-zinc-100 overflow-hidden">
                      <button
                        type="button"
                        onClick={() => setInspectedItem(item)}
                        className="w-full h-full block cursor-pointer"
                        aria-label={`View details for ${item.name}`}
                      >
                        <DishVisual
                          item={item}
                          className="group-hover:scale-[1.03] transition-transform duration-300"
                        />
                      </button>

                      <button
                        type="button"
                        onClick={() => onToggleWishlist(item.id)}
                        aria-label={isWished ? 'Remove from wishlist' : 'Save to wishlist'}
                        className="absolute top-3 right-3 w-9 h-9 rounded-lg bg-white/95 border border-[#DCE2DD] flex items-center justify-center text-zinc-700 hover:text-[#C83E1B] transition-colors cursor-pointer"
                      >
                        <Heart
                          className={`w-4 h-4 ${
                            isWished ? 'fill-[#C83E1B] text-[#C83E1B]' : ''
                          }`}
                        />
                      </button>
                    </div>

                    <div className="p-5 space-y-2.5">
                      <div className="flex items-center justify-between gap-2 text-xs text-zinc-500">
                        <span className="truncate font-medium">
                          {rest?.name || 'Partner Kitchen'} · {item.category}
                        </span>
                        <span className="inline-flex items-center gap-1 shrink-0 text-[#0F241E] font-semibold tabular-nums">
                          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                          {item.rating.toFixed(1)}
                        </span>
                      </div>

                      <div className="flex items-start justify-between gap-3">
                        <button
                          type="button"
                          onClick={() => setInspectedItem(item)}
                          className="font-display text-lg font-bold text-[#0F241E] hover:text-[#C83E1B] text-left leading-snug cursor-pointer"
                        >
                          {item.name}
                        </button>
                        <div className="text-right shrink-0 tabular-nums">
                          <span className="text-base font-bold text-[#0F241E]">
                            ₹{item.price.toFixed(2)}
                          </span>
                          {item.originalPrice && (
                            <span className="block text-xs text-zinc-400 line-through">
                              ₹{item.originalPrice.toFixed(2)}
                            </span>
                          )}
                        </div>
                      </div>

                      <p className="text-sm text-zinc-600 line-clamp-2 leading-relaxed">
                        {item.description}
                      </p>

                      <div className="pt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-zinc-500">
                        <span>{item.calories} kcal</span>
                        {item.dietaryTags.slice(0, 2).map((tag) => (
                          <React.Fragment key={tag}>
                            <span aria-hidden="true">·</span>
                            <span>{tag}</span>
                          </React.Fragment>
                        ))}
                        {item.isSurplusRescue && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-[#15803D] font-semibold inline-flex items-center gap-1">
                              <Leaf className="w-3 h-3" />
                              Zero-Waste Rescue
                            </span>
                          </>
                        )}
                      </div>

                      {conflicts.length > 0 && (
                        <div className="pt-1.5 flex items-center gap-1.5 text-xs font-semibold text-red-700">
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                          <span>Allergy Alert: Contains {conflicts.join(', ')}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="px-5 py-3.5 border-t border-zinc-100 bg-[#FAFBF9] flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => setInspectedItem(item)}
                      className="text-xs font-semibold text-zinc-600 hover:text-[#0F241E] cursor-pointer"
                    >
                      Ingredients & Reviews
                    </button>

                    {!item.available || kitchenClosed ? (
                      <span className="text-xs font-semibold text-zinc-400">
                        {kitchenClosed ? 'Kitchen Closed' : 'Sold Out'}
                      </span>
                    ) : qty === 0 ? (
                      <button
                        type="button"
                        onClick={() => onAddToCart(item)}
                        className="px-4 py-2 rounded-lg bg-[#0D241E] hover:bg-[#C83E1B] text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                      >
                        Add to Bag
                      </button>
                    ) : (
                      <div className="inline-flex items-center gap-3 bg-[#E7ECE8] rounded-lg px-3 py-1.5 text-xs font-bold text-[#0F241E] tabular-nums">
                        <button
                          type="button"
                          onClick={() => onUpdateCartQty(item.id, -1)}
                          aria-label="Decrease quantity"
                          className="hover:text-[#C83E1B] cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span>{qty}</span>
                        <button
                          type="button"
                          onClick={() => onUpdateCartQty(item.id, 1)}
                          aria-label="Increase quantity"
                          className="hover:text-[#C83E1B] cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Food Item Detail & Ingredients Modal (FR4) */}
      {inspectedItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D241E]/55 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-[#DCE2DD] rounded-2xl w-full max-w-3xl max-h-[90vh] overflow-hidden grid grid-cols-1 md:grid-cols-12">
            <div className="md:col-span-5 relative min-h-[240px] bg-zinc-100">
              <DishVisual item={inspectedItem} />
            </div>
            <div className="md:col-span-7 p-6 overflow-y-auto flex flex-col justify-between gap-5">
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-medium text-zinc-500">
                      {restaurantMap.get(inspectedItem.restaurantId)?.name} ·{' '}
                      {inspectedItem.menuName}
                    </p>
                    <h3 className="font-display text-2xl font-bold text-[#0F241E] mt-1">
                      {inspectedItem.name}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setInspectedItem(null);
                      setDetailNote('');
                    }}
                    aria-label="Close item details"
                    className="p-2 rounded-lg text-zinc-500 hover:bg-zinc-100 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex items-center gap-3 text-sm tabular-nums">
                  <span className="text-xl font-bold text-[#0F241E]">
                    ₹{inspectedItem.price.toFixed(2)}
                  </span>
                  <span className="text-zinc-400">·</span>
                  <span className="inline-flex items-center gap-1 text-zinc-700 font-medium">
                    <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                    {inspectedItem.rating.toFixed(1)} ({inspectedItem.reviewCount} reviews)
                  </span>
                  <span className="text-zinc-400">·</span>
                  <span className="text-zinc-600">{inspectedItem.calories} kcal</span>
                </div>

                <p className="text-sm text-zinc-600 leading-relaxed">
                  {inspectedItem.description}
                </p>

                {getAllergyConflicts(inspectedItem).length > 0 && (
                  <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800 flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>
                      <strong>Allergy Guardrail:</strong> Contains{' '}
                      {getAllergyConflicts(inspectedItem).join(', ')} listed in your profile.
                    </span>
                  </div>
                )}

                <div>
                  <p className="text-xs font-semibold text-[#0F241E] mb-1">Ingredients</p>
                  <p className="text-xs text-zinc-600 leading-relaxed">
                    {inspectedItem.ingredients.join(' · ')}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-semibold text-[#0F241E] mb-1">Declared Allergens</p>
                  <p className="text-xs text-zinc-600">
                    {inspectedItem.allergens.length > 0
                      ? inspectedItem.allergens.join(', ')
                      : 'No major allergens declared'}
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#0F241E] mb-1">
                    Kitchen Note (Optional)
                  </label>
                  <input
                    type="text"
                    value={detailNote}
                    onChange={(e) => setDetailNote(e.target.value)}
                    placeholder="e.g., Mild spice, extra chili oil on side..."
                    className="w-full px-3 py-2 text-sm border border-[#DCE2DD] rounded-lg focus:outline-none focus:border-[#0D241E]"
                  />
                </div>

                {reviews.filter(
                  (r) =>
                    r.itemId === inspectedItem.id ||
                    r.restaurantId === inspectedItem.restaurantId
                ).length > 0 && (
                  <div className="pt-2 border-t border-zinc-200 space-y-2">
                    <p className="text-xs font-semibold text-[#0F241E]">Recent Customer Feedback</p>
                    {reviews
                      .filter(
                        (r) =>
                          r.itemId === inspectedItem.id ||
                          r.restaurantId === inspectedItem.restaurantId
                      )
                      .slice(0, 2)
                      .map((rev) => (
                        <div key={rev.id} className="text-xs text-zinc-600 bg-[#F6F7F4] p-2.5 rounded-lg">
                          <span className="font-semibold text-[#0F241E]">{rev.customerName}</span>{' '}
                          · ★ {rev.rating} — “{rev.comment}”
                        </div>
                      ))}
                  </div>
                )}
              </div>

              <div className="pt-4 border-t border-zinc-200 flex items-center justify-between gap-3">
                <span className="text-xs font-medium text-zinc-500">
                  {inspectedItem.available ? 'In Stock · Ready to prepare' : 'Currently Sold Out'}
                </span>
                <button
                  type="button"
                  disabled={!inspectedItem.available}
                  onClick={() => {
                    onAddToCart(inspectedItem, detailNote.trim() || undefined);
                    setInspectedItem(null);
                    setDetailNote('');
                  }}
                  className="px-5 py-2.5 rounded-lg bg-[#C83E1B] hover:bg-[#A63013] text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-40"
                >
                  Add to Bag · ₹{inspectedItem.price.toFixed(2)}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
