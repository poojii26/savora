import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  Clock,
  Heart,
  Leaf,
  MapPin,
  Minus,
  Plus,
  RotateCcw,
  Search,
  ShieldAlert,
  SlidersHorizontal,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import { CATEGORY_DEFAULT_IMAGES } from '../data/seedData';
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

const MIND_CATEGORIES: {
  id: 'All' | FoodCategory;
  label: string;
  subtitle: string;
  image: string;
}[] = [
  {
    id: 'All',
    label: 'All Cuisines',
    subtitle: 'Full menu',
    image: '/src/assets/images/swiggy_hero_feast_1796296106607.jpg',
  },
  {
    id: 'Mains',
    label: 'Biryani & Mains',
    subtitle: 'Handi & Ramen',
    image: '/src/assets/images/dish_saffron_biryani_1795843524967.jpg',
  },
  {
    id: 'Artisan Pizza',
    label: 'Wood-Fired Pizza',
    subtitle: 'Sourdough crusts',
    image: '/src/assets/images/dish_burrata_pizza_1795843525283.jpg',
  },
  {
    id: 'Bowls',
    label: 'Fresh Bowls',
    subtitle: 'Poke & Tan-Tan',
    image: '/src/assets/images/dish_avocado_poke_1795843524830.jpg',
  },
  {
    id: 'Desserts',
    label: 'Patisserie',
    subtitle: 'Matcha & Tarts',
    image: '/src/assets/images/dish_matcha_tiramisu_1795843525468.jpg',
  },
  {
    id: 'Zero-Waste Rescue',
    label: 'Rescue Boxes',
    subtitle: 'Up to 40% off',
    image: '/src/assets/images/swiggy_rescue_collection_1796296106497.jpg',
  },
];

const DIETARY_FILTERS: ('All' | DietaryTag)[] = [
  'All',
  'Vegetarian',
  'Vegan',
  'Gluten-Free',
  'High-Protein',
  'Spicy',
];

const RESTAURANT_SHOWCASE_IMAGES: Record<string, string> = {
  'RST-01': '/src/assets/images/dish_truffle_ramen_1795843523773.jpg',
  'RST-02': '/src/assets/images/dish_saffron_biryani_1795843524967.jpg',
  'RST-03': '/src/assets/images/dish_burrata_pizza_1795843525283.jpg',
  'RST-04': '/src/assets/images/dish_avocado_poke_1795843524830.jpg',
  'RST-05': '/src/assets/images/dish_matcha_tiramisu_1795843525468.jpg',
};

const RESTAURANT_PROMOS: Record<string, string> = {
  'RST-01': '20% OFF · CODE SAVORA20',
  'RST-02': '₹100 OFF · CODE FIRSTBITE',
  'RST-03': '40% OFF SURPLUS BOXES',
  'RST-04': 'EXPRESS 14 MIN · ECO PACK',
  'RST-05': 'RESCUE TARTS AT ₹190',
};

function isVegDish(item: FoodItem): boolean {
  return item.dietaryTags.includes('Vegetarian') || item.dietaryTags.includes('Vegan');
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
  const [openKitchensOnly, setOpenKitchensOnly] = useState(false);

  const restaurantMap = useMemo(() => {
    const map = new Map<string, Restaurant>();
    restaurants.forEach((r) => map.set(r.id, r));
    return map;
  }, [restaurants]);

  const dishCountByRestaurant = useMemo(() => {
    const counts = new Map<string, number>();
    menuItems.forEach((item) => {
      counts.set(item.restaurantId, (counts.get(item.restaurantId) || 0) + 1);
    });
    return counts;
  }, [menuItems]);

  const restaurantBannerMap = useMemo(() => {
    const map = new Map<string, string>();
    restaurants.forEach((rest) => {
      const explicit = RESTAURANT_SHOWCASE_IMAGES[rest.id];
      if (explicit) {
        map.set(rest.id, explicit);
        return;
      }
      const firstDish = menuItems.find((m) => m.restaurantId === rest.id && m.image);
      map.set(
        rest.id,
        firstDish?.image || CATEGORY_DEFAULT_IMAGES[firstDish?.category || 'Mains']
      );
    });
    return map;
  }, [restaurants, menuItems]);

  const displayedRestaurants = useMemo(
    () => (openKitchensOnly ? restaurants.filter((r) => r.isOpen) : restaurants),
    [restaurants, openKitchensOnly]
  );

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

  const shortAddress = useMemo(() => {
    if (!currentUser?.activeAddress) return 'Indiranagar, Bengaluru';
    const parts = currentUser.activeAddress.split(',').map((s) => s.trim());
    return parts.slice(-2).join(', ') || currentUser.activeAddress;
  }, [currentUser?.activeAddress]);

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-6 sm:py-8 space-y-11">
      {/* 1. Swiggy-Inspired Hero & Instant Craving Discovery Banner */}
      <section className="grid grid-cols-1 lg:grid-cols-12 items-stretch bg-[#161B26] dark:bg-[#12161F] text-white rounded-3xl overflow-hidden border border-[#232B38] dark:border-[#232B38] shadow-md relative">
        <div className="lg:col-span-6 p-7 sm:p-11 flex flex-col justify-between gap-7 relative">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -left-24 w-72 h-72 rounded-full bg-[#FB7185]/15 blur-3xl"
          />

          <div className="space-y-4 relative z-10">
            <button
              type="button"
              onClick={onOpenAccount}
              className="inline-flex items-center gap-2 text-xs font-semibold text-[#FB7185] hover:text-[#FDA4AF] transition-colors cursor-pointer text-left"
            >
              <MapPin className="w-3.5 h-3.5 shrink-0" />
              <span>Delivering to {shortAddress}</span>
              <span className="text-[#98A2B3] font-normal">· Change</span>
            </button>

            <h1 className="font-display text-3xl sm:text-[48px] font-extrabold tracking-tight text-white leading-[1.06] text-balance">
              Order fresh flavours from Bengaluru’s best kitchens.
            </h1>

            <p className="text-sm sm:text-base text-[#CBD5E1] leading-relaxed max-w-xl">
              Hot handi biryanis, 18-hour broths, wood-fired sourdough, and zero-waste evening rescue boxes—delivered fast with live kitchen tracking and allergy guardrails.
            </p>
          </div>

          <div className="space-y-5 relative z-10">
            {/* Hero Direct Search */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                scrollToMenu();
              }}
              className="flex items-center bg-white dark:bg-[#1D2430] rounded-xl p-1.5 border border-white/15 dark:border-[#2A3342] shadow-sm"
            >
              <Search className="w-4 h-4 text-[#667085] dark:text-[#98A2B3] ml-3 shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search for biryani, ramen, burrata pizza, or kitchens..."
                className="flex-1 min-w-0 px-3 py-2 text-sm bg-transparent text-[#101828] dark:text-[#F2F4F7] placeholder:text-[#667085] dark:placeholder:text-[#828C9E] focus:outline-none"
              />
              <button
                type="submit"
                className="px-4 sm:px-5 py-2.5 rounded-lg bg-[#E11D48] hover:bg-[#BE123C] dark:bg-[#FB7185] dark:hover:bg-[#F43F5E] text-white dark:text-[#0C0F14] text-xs sm:text-sm font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Find Food
              </button>
            </form>

            {/* Quick Action Strip */}
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={scrollToMenu}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#FB7185] hover:bg-[#F43F5E] text-[#0C0F14] text-xs sm:text-sm font-extrabold transition-colors cursor-pointer whitespace-nowrap"
              >
                Explore Menu
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onOpenAccount}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-white/20 bg-white/5 hover:bg-white/10 text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                <SlidersHorizontal className="w-4 h-4 text-[#FB7185]" />
                Taste & Allergy Profile
              </button>
            </div>

            <div className="pt-4 border-t border-white/12 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#98A2B3]">
              <span>
                Diner:{' '}
                <strong className="text-white font-semibold">
                  {currentUser ? currentUser.name : 'Guest'}
                </strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Allergy watch:{' '}
                <strong className="text-[#FB7185] font-semibold">
                  {userAllergies.length > 0 ? userAllergies.join(', ') : 'None'}
                </strong>
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                Avg delivery: <strong className="text-white font-semibold">18–24 mins</strong>
              </span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-6 relative min-h-[320px] lg:min-h-[450px] bg-[#0E121A]">
          <img
            src="/src/assets/images/swiggy_hero_feast_1796296106607.jpg"
            alt="Steaming saffron biryani, blistered burrata pizza, miso ramen, and fresh avocado grain bowl"
            referrerPolicy="no-referrer"
            className="w-full h-full lg:absolute lg:inset-0 object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#161B26]/90 via-[#161B26]/20 to-transparent lg:bg-gradient-to-r lg:from-[#161B26]/70 lg:via-transparent lg:to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />

          <div className="absolute bottom-6 left-6 right-6 text-white flex flex-wrap items-end justify-between gap-4">
            <div className="bg-[#161B26]/85 backdrop-blur-md border border-white/15 rounded-xl px-4 py-3">
              <p className="text-[11px] font-bold text-[#FB7185] tracking-wide">
                Flat 20% Off · Code SAVORA20
              </p>
              <p className="font-display text-base sm:text-lg font-bold mt-0.5 text-white">
                Indiranagar · Koramangala · MG Road
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('Zero-Waste Rescue');
                scrollToMenu();
              }}
              className="px-4 py-2.5 rounded-lg bg-white text-[#101828] text-xs font-extrabold hover:bg-[#FB7185] hover:text-[#0C0F14] transition-colors cursor-pointer whitespace-nowrap shadow-sm"
            >
              Rescue Boxes (40% Off)
            </button>
          </div>
        </div>
      </section>

      {/* 2. Swiggy "What's on your mind?" Visual Cuisine Carousel */}
      <section className="space-y-4" aria-labelledby="whats-on-mind-heading">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2
              id="whats-on-mind-heading"
              className="font-display text-2xl font-extrabold tracking-tight text-[#101828] dark:text-[#F2F4F7]"
            >
              What’s on your mind?
            </h2>
            <p className="text-sm text-[#667085] dark:text-[#98A2B3] mt-0.5">
              Tap a category to jump straight to freshly cooked dishes
            </p>
          </div>
          {selectedCategory !== 'All' && (
            <button
              type="button"
              onClick={() => setSelectedCategory('All')}
              className="text-xs font-bold text-[#E11D48] dark:text-[#FB7185] hover:underline cursor-pointer whitespace-nowrap"
            >
              Reset Category
            </button>
          )}
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-6 gap-4">
          {MIND_CATEGORIES.map((cat) => {
            const active = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setSelectedCategory(cat.id);
                  scrollToMenu();
                }}
                className={`group text-center p-2.5 rounded-2xl border transition-all duration-150 cursor-pointer ${
                  active
                    ? 'bg-white dark:bg-[#151B24] border-[#FB7185] ring-2 ring-[#FB7185]/25 shadow-sm'
                    : 'bg-white dark:bg-[#151B24] border-[#E4E7EC] dark:border-[#232B38] hover:border-[#FB7185]/50 hover:-translate-y-0.5'
                }`}
              >
                <div className="w-20 h-20 sm:w-24 sm:h-24 mx-auto rounded-full overflow-hidden border-2 border-[#F1F3F6] dark:border-[#2A3342] bg-[#F5F5F6] dark:bg-[#1D2430]">
                  <img
                    src={cat.image}
                    alt={cat.label}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                </div>
                <p
                  className={`font-display text-sm font-bold mt-2.5 truncate ${
                    active
                      ? 'text-[#E11D48] dark:text-[#FB7185]'
                      : 'text-[#101828] dark:text-[#F2F4F7]'
                  }`}
                >
                  {cat.label}
                </p>
                <p className="text-[11px] text-[#667085] dark:text-[#98A2B3] truncate">
                  {cat.subtitle}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* 3. "Top restaurants in Bengaluru" — Image-Led Swiggy Restaurant Cards */}
      <section className="space-y-5" aria-labelledby="partner-kitchens-heading">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2
              id="partner-kitchens-heading"
              className="font-display text-2xl font-extrabold tracking-tight text-[#101828] dark:text-[#F2F4F7]"
            >
              Top restaurant chains in Bengaluru
            </h2>
            <p className="text-sm text-[#667085] dark:text-[#98A2B3] mt-0.5">
              Select a restaurant to view its menu or browse dishes across all kitchens
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              aria-pressed={openKitchensOnly}
              onClick={() => setOpenKitchensOnly((prev) => !prev)}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold border transition-colors cursor-pointer whitespace-nowrap ${
                openKitchensOnly
                  ? 'bg-[#101828] dark:bg-[#FB7185] border-[#101828] dark:border-[#FB7185] text-white dark:text-[#0C0F14]'
                  : 'bg-white dark:bg-[#151B24] border-[#E4E7EC] dark:border-[#232B38] text-[#101828] dark:text-[#F2F4F7] hover:border-[#FB7185]/50'
              }`}
            >
              {openKitchensOnly ? 'Open Now ✓' : 'Open Now Only'}
            </button>
            {selectedRestaurantId !== 'ALL' && (
              <button
                type="button"
                onClick={() => setSelectedRestaurantId('ALL')}
                className="px-3.5 py-2 rounded-lg text-xs font-bold text-[#E11D48] dark:text-[#FB7185] border border-[#E4E7EC] dark:border-[#232B38] bg-white dark:bg-[#151B24] hover:bg-[#F7F8FA] dark:hover:bg-[#1D2430] cursor-pointer whitespace-nowrap"
              >
                Show All ({restaurants.length})
              </button>
            )}
          </div>
        </div>

        {/* 1-Tap Kitchen Selector Tabs */}
        <div
          role="group"
          aria-label="Quick kitchen filter"
          className="flex items-center gap-1.5 p-1.5 bg-[#EAECF0] dark:bg-[#151B24] border border-transparent dark:border-[#232B38] rounded-xl overflow-x-auto no-scrollbar"
        >
          <button
            type="button"
            aria-pressed={selectedRestaurantId === 'ALL'}
            onClick={() => setSelectedRestaurantId('ALL')}
            className={`px-4 py-2 text-xs font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              selectedRestaurantId === 'ALL'
                ? 'bg-[#E11D48] dark:bg-[#FB7185] text-white dark:text-[#0C0F14] shadow-xs'
                : 'text-[#475467] dark:text-[#98A2B3] hover:text-[#101828] dark:hover:text-white'
            }`}
          >
            All Kitchens ({restaurants.length})
          </button>
          {displayedRestaurants.map((rest) => {
            const active = selectedRestaurantId === rest.id;
            return (
              <button
                key={rest.id}
                type="button"
                aria-pressed={active}
                onClick={() =>
                  setSelectedRestaurantId((prev) => (prev === rest.id ? 'ALL' : rest.id))
                }
                className={`px-4 py-2 text-xs font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#E11D48] dark:bg-[#FB7185] text-white dark:text-[#0C0F14] shadow-xs'
                    : 'text-[#475467] dark:text-[#98A2B3] hover:text-[#101828] dark:hover:text-white'
                }`}
              >
                {rest.name}
              </button>
            );
          })}
        </div>

        {/* Image-Led Restaurant Cards with Swiggy Offer Scrim */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {displayedRestaurants.map((rest) => {
            const isSelected = selectedRestaurantId === rest.id;
            const dishCount = dishCountByRestaurant.get(rest.id) || 0;
            const bannerImg =
              restaurantBannerMap.get(rest.id) || CATEGORY_DEFAULT_IMAGES.Mains;
            const promoText =
              RESTAURANT_PROMOS[rest.id] ||
              (rest.ecoCertified ? 'ECO-PACK READY' : 'FRESH TO ORDER');

            return (
              <button
                key={rest.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => {
                  const nextId = selectedRestaurantId === rest.id ? 'ALL' : rest.id;
                  setSelectedRestaurantId(nextId);
                  if (nextId !== 'ALL') {
                    scrollToMenu();
                  }
                }}
                className={`group text-left rounded-2xl border overflow-hidden transition-all duration-150 cursor-pointer flex flex-col bg-white dark:bg-[#151B24] ${
                  isSelected
                    ? 'border-[#FB7185] ring-2 ring-[#FB7185]/50 shadow-md'
                    : 'border-[#E4E7EC] dark:border-[#232B38] hover:-translate-y-0.5 hover:shadow-md'
                }`}
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#EAECF0] dark:bg-[#1D2430]">
                  <img
                    src={bannerImg}
                    alt={rest.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
                  <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between gap-2">
                    <p className="font-display text-base sm:text-lg font-extrabold tracking-tight text-white uppercase">
                      {promoText}
                    </p>
                    {!rest.isOpen && (
                      <span className="text-xs font-bold text-red-300">Closed</span>
                    )}
                  </div>
                </div>

                <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-3">
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="font-display text-lg font-extrabold text-[#101828] dark:text-[#F2F4F7] leading-snug truncate">
                        {rest.name}
                      </h3>
                      <span className="text-xs font-bold text-[#E11D48] dark:text-[#FB7185] shrink-0 mt-0.5">
                        {isSelected ? 'Selected' : 'View →'}
                      </span>
                    </div>

                    <div className="mt-1.5 flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#101828] dark:text-[#F2F4F7] tabular-nums">
                      <span className="inline-flex items-center gap-1">
                        <span className="w-4 h-4 rounded-full bg-[#047857] text-white inline-flex items-center justify-center">
                          <Star className="w-2.5 h-2.5 fill-current" />
                        </span>
                        {rest.rating.toFixed(1)}
                      </span>
                      <span aria-hidden="true" className="text-[#667085]">
                        ·
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-[#667085] dark:text-[#98A2B3]" />
                        {rest.prepTimeMinutes}–{rest.prepTimeMinutes + 5} mins
                      </span>
                    </div>

                    <p className="text-xs sm:text-sm text-[#667085] dark:text-[#98A2B3] mt-1 truncate">
                      {rest.cuisine}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-[#F1F3F6] dark:border-[#232B38] flex items-center justify-between gap-2 text-xs text-[#667085] dark:text-[#98A2B3] tabular-nums">
                    <span className="inline-flex items-center gap-1 truncate">
                      <MapPin className="w-3.5 h-3.5 text-[#FB7185] shrink-0" />
                      {rest.location}
                    </span>
                    <span className="shrink-0 font-medium">
                      {dishCount} {dishCount === 1 ? 'dish' : 'dishes'} · ₹
                      {rest.deliveryFee.toFixed(0)} fee
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 4. Compact Personalized Picks + Full Menu Grid with Swiggy ADD Controls */}
      <section id="menu-catalog" className="space-y-7">
        {/* Picked for Your Taste Profile */}
        {recommendedItems.length > 0 && (
          <div className="bg-white dark:bg-[#151B24] border border-[#E4E7EC] dark:border-[#232B38] rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-lg sm:text-xl font-extrabold text-[#101828] dark:text-[#F2F4F7] flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#FB7185]" />
                  Picked for Your Taste Profile
                </h2>
                <p className="text-xs sm:text-sm text-[#667085] dark:text-[#98A2B3] mt-0.5">
                  Matched to {userTastes.length > 0 ? userTastes.join(', ') : 'top-rated dishes'} and clear of your allergens
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenAccount}
                className="text-xs font-bold text-[#E11D48] dark:text-[#FB7185] hover:underline cursor-pointer"
              >
                Tune Preferences →
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {recommendedItems.map((item) => {
                const rest = restaurantMap.get(item.restaurantId);
                const qty = getCartQuantity(item.id);
                return (
                  <div
                    key={item.id}
                    className="group bg-[#F7F8FA] dark:bg-[#1D2430] border border-[#E4E7EC] dark:border-[#2A3342] rounded-xl p-3.5 flex items-center gap-3.5"
                  >
                    <button
                      type="button"
                      onClick={() => setInspectedItem(item)}
                      className="w-20 h-20 rounded-xl overflow-hidden border border-[#E4E7EC] dark:border-[#2A3342] shrink-0 cursor-pointer"
                    >
                      <DishVisual
                        item={item}
                        className="group-hover:scale-105 transition-transform duration-300"
                      />
                    </button>
                    <div className="flex-1 min-w-0">
                      <p className="text-[11px] font-medium text-[#667085] dark:text-[#98A2B3] truncate">
                        {rest?.name} · ★ {item.rating.toFixed(1)}
                      </p>
                      <button
                        type="button"
                        onClick={() => setInspectedItem(item)}
                        className="font-display text-sm font-bold text-[#101828] dark:text-[#F2F4F7] hover:text-[#E11D48] dark:hover:text-[#FB7185] text-left truncate block w-full mt-0.5 cursor-pointer"
                      >
                        {item.name}
                      </button>
                      <div className="mt-2.5 flex items-center justify-between gap-2">
                        <span className="text-sm font-extrabold text-[#101828] dark:text-[#F2F4F7] tabular-nums">
                          ₹{item.price.toFixed(0)}
                        </span>
                        {qty === 0 ? (
                          <button
                            type="button"
                            onClick={() => onAddToCart(item)}
                            className="px-4 py-1.5 rounded-lg bg-white dark:bg-[#11151D] border border-[#D4D5D9] dark:border-[#2A3342] text-[#047857] dark:text-[#34D399] hover:bg-[#047857] dark:hover:bg-[#10B981] hover:text-white dark:hover:text-[#0C0F14] hover:border-[#047857] text-xs font-extrabold uppercase tracking-wide transition-colors cursor-pointer"
                          >
                            Add
                          </button>
                        ) : (
                          <div className="inline-flex items-center gap-2.5 bg-white dark:bg-[#11151D] border border-[#047857] dark:border-[#34D399] rounded-lg px-2.5 py-1 text-xs font-extrabold text-[#047857] dark:text-[#34D399] tabular-nums">
                            <button
                              type="button"
                              onClick={() => onUpdateCartQty(item.id, -1)}
                              aria-label="Decrease quantity"
                              className="cursor-pointer"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span>{qty}</span>
                            <button
                              type="button"
                              onClick={() => onUpdateCartQty(item.id, 1)}
                              aria-label="Increase quantity"
                              className="cursor-pointer"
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
          </div>
        )}

        {/* Menu Header + Filter Toolbar */}
        <div className="space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl font-extrabold tracking-tight text-[#101828] dark:text-[#F2F4F7]">
                {selectedRestaurantId === 'ALL'
                  ? 'Restaurants & Dishes to Explore'
                  : `${restaurantMap.get(selectedRestaurantId)?.name} Menu`}
              </h2>
              <p className="text-sm text-[#667085] dark:text-[#98A2B3] mt-0.5 tabular-nums">
                Showing {filteredItems.length} of {menuItems.length} dishes
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="relative flex-1 sm:w-72">
                <Search className="w-4 h-4 text-[#667085] dark:text-[#98A2B3] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search dish, ingredient, kitchen..."
                  className="w-full pl-9 pr-3 py-2 text-sm bg-white dark:bg-[#151B24] border border-[#E4E7EC] dark:border-[#232B38] text-[#101828] dark:text-[#F2F4F7] placeholder:text-[#667085] dark:placeholder:text-[#828C9E] rounded-lg focus:outline-none focus:border-[#FB7185]"
                />
              </div>

              <select
                aria-label="Dietary preference filter"
                value={selectedDietary}
                onChange={(e) => setSelectedDietary(e.target.value as 'All' | DietaryTag)}
                className="px-3 py-2 text-sm font-medium bg-white dark:bg-[#151B24] border border-[#E4E7EC] dark:border-[#232B38] text-[#101828] dark:text-[#F2F4F7] rounded-lg focus:outline-none focus:border-[#FB7185]"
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
                className="px-3 py-2 text-sm font-medium bg-white dark:bg-[#151B24] border border-[#E4E7EC] dark:border-[#232B38] text-[#101828] dark:text-[#F2F4F7] rounded-lg focus:outline-none focus:border-[#FB7185]"
              >
                <option value={0}>Any Price</option>
                <option value={250}>Under ₹250</option>
                <option value={380}>Under ₹380</option>
                <option value={480}>Under ₹480</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setSelectedDietary((prev) =>
                    prev === 'Vegetarian' ? 'All' : 'Vegetarian'
                  )
                }
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold border transition-colors cursor-pointer whitespace-nowrap ${
                  selectedDietary === 'Vegetarian'
                    ? 'bg-[#047857] dark:bg-[#10B981] border-[#047857] dark:border-[#10B981] text-white dark:text-[#0C0F14]'
                    : 'bg-white dark:bg-[#151B24] border-[#E4E7EC] dark:border-[#232B38] text-[#101828] dark:text-[#F2F4F7] hover:border-[#047857]/60 dark:hover:border-[#34D399]/60'
                }`}
              >
                <span className="w-3 h-3 rounded-xs border border-current flex items-center justify-center">
                  <span className="w-1.5 h-1.5 rounded-full bg-current" />
                </span>
                Pure Veg
              </button>

              <button
                type="button"
                onClick={() => setMaxPrice((prev) => (prev === 300 ? 0 : 300))}
                className={`px-3.5 py-2 rounded-lg text-xs font-bold border transition-colors cursor-pointer whitespace-nowrap ${
                  maxPrice === 300
                    ? 'bg-[#E11D48] dark:bg-[#FB7185] border-[#E11D48] dark:border-[#FB7185] text-white dark:text-[#0C0F14]'
                    : 'bg-white dark:bg-[#151B24] border-[#E4E7EC] dark:border-[#232B38] text-[#101828] dark:text-[#F2F4F7] hover:border-[#FB7185]/50'
                }`}
              >
                Under ₹300
              </button>

              {userAllergies.length > 0 && (
                <button
                  type="button"
                  onClick={() => setHideAllergens((prev) => !prev)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold border transition-colors cursor-pointer whitespace-nowrap ${
                    hideAllergens
                      ? 'bg-[#E11D48] dark:bg-[#FB7185] border-[#E11D48] dark:border-[#FB7185] text-white dark:text-[#0C0F14]'
                      : 'bg-white dark:bg-[#151B24] border-[#E4E7EC] dark:border-[#232B38] text-[#101828] dark:text-[#F2F4F7] hover:border-[#FB7185]/50'
                  }`}
                >
                  <ShieldAlert className="w-3.5 h-3.5 text-[#FB7185]" />
                  <span>
                    {hideAllergens
                      ? `Hiding ${userAllergies.join(', ')}`
                      : `Allergy Safe (${userAllergies.join(', ')})`}
                  </span>
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onOpenWishlist}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white dark:bg-[#151B24] border border-[#E4E7EC] dark:border-[#232B38] text-xs font-bold text-[#101828] dark:text-[#F2F4F7] hover:border-[#FB7185]/50 cursor-pointer whitespace-nowrap"
              >
                <Heart className="w-3.5 h-3.5 text-[#FB7185]" />
                <span className="tabular-nums">Wishlist ({wishlistIds.length})</span>
              </button>
              <button
                type="button"
                onClick={onOpenNotifications}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white dark:bg-[#151B24] border border-[#E4E7EC] dark:border-[#232B38] text-xs font-bold text-[#101828] dark:text-[#F2F4F7] hover:border-[#FB7185]/50 cursor-pointer whitespace-nowrap"
              >
                <Bell className="w-3.5 h-3.5 text-[#FB7185]" />
                <span className="tabular-nums">Alerts ({unreadAlertsCount})</span>
              </button>
            </div>
          </div>
        </div>

        {/* Menu Dish Cards */}
        {filteredItems.length === 0 ? (
          <div className="bg-white dark:bg-[#151B24] border border-[#E4E7EC] dark:border-[#232B38] rounded-2xl p-12 text-center space-y-4">
            <p className="font-display text-xl font-bold text-[#101828] dark:text-[#F2F4F7]">
              No dishes matched your filters
            </p>
            <p className="text-sm text-[#667085] dark:text-[#98A2B3] max-w-md mx-auto">
              Try clearing your search or price cap to explore more items from our Bengaluru kitchens.
            </p>
            <button
              type="button"
              onClick={resetAllFilters}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#E11D48] hover:bg-[#BE123C] dark:bg-[#FB7185] dark:hover:bg-[#F43F5E] text-white dark:text-[#0C0F14] text-sm font-bold cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Reset All Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredItems.map((item) => {
              const rest = restaurantMap.get(item.restaurantId);
              const qty = getCartQuantity(item.id);
              const conflicts = getAllergyConflicts(item);
              const isWished = wishlistIds.includes(item.id);
              const kitchenClosed = rest ? !rest.isOpen : false;
              const veg = isVegDish(item);
              const isBestseller = item.rating >= 4.8;

              return (
                <article
                  key={item.id}
                  className="group bg-white dark:bg-[#151B24] border border-[#E4E7EC] dark:border-[#232B38] rounded-2xl overflow-hidden flex flex-col justify-between transition-all duration-150 hover:-translate-y-0.5 hover:shadow-md"
                >
                  <div>
                    <div className="relative">
                      <div className="relative aspect-[4/3] bg-[#EAECF0] dark:bg-[#1D2430] overflow-hidden">
                        <button
                          type="button"
                          onClick={() => setInspectedItem(item)}
                          className="w-full h-full block cursor-pointer"
                          aria-label={`View details for ${item.name}`}
                        >
                          <DishVisual
                            item={item}
                            className="group-hover:scale-[1.04] transition-transform duration-300"
                          />
                        </button>
                        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/50 to-transparent" />

                        {item.originalPrice && (
                          <span className="absolute bottom-3 left-3 text-xs font-extrabold tracking-wide text-white uppercase drop-shadow">
                            {Math.round(
                              ((item.originalPrice - item.price) / item.originalPrice) * 100
                            )}
                            % Off Rescue
                          </span>
                        )}

                        <button
                          type="button"
                          onClick={() => onToggleWishlist(item.id)}
                          aria-label={isWished ? 'Remove from wishlist' : 'Save to wishlist'}
                          className="absolute top-3 right-3 w-9 h-9 rounded-lg bg-white/95 dark:bg-[#151B24]/90 border border-[#E4E7EC] dark:border-[#2A3342] flex items-center justify-center text-[#475467] dark:text-[#CBD5E1] hover:text-[#E11D48] dark:hover:text-[#FB7185] transition-colors cursor-pointer"
                        >
                          <Heart
                            className={`w-4 h-4 ${
                              isWished ? 'fill-[#FB7185] text-[#FB7185]' : ''
                            }`}
                          />
                        </button>
                      </div>

                      {/* Signature Swiggy Floating ADD / Stepper anchored on photo bottom edge */}
                      <div className="absolute -bottom-4 right-4 z-10">
                        {!item.available || kitchenClosed ? (
                          <span className="inline-flex items-center justify-center h-10 px-4 rounded-xl bg-white dark:bg-[#1D2430] border border-[#D4D5D9] dark:border-[#2A3342] text-xs font-bold text-[#667085] dark:text-[#98A2B3] shadow-sm whitespace-nowrap">
                            {kitchenClosed ? 'Closed' : 'Sold Out'}
                          </span>
                        ) : qty === 0 ? (
                          <button
                            type="button"
                            onClick={() => onAddToCart(item)}
                            className="h-10 min-w-[96px] px-5 rounded-xl bg-white dark:bg-[#151B24] hover:bg-[#047857] dark:hover:bg-[#10B981] text-[#047857] dark:text-[#34D399] hover:text-white dark:hover:text-[#0C0F14] border border-[#D4D5D9] dark:border-[#2A3342] hover:border-[#047857] text-sm font-extrabold uppercase tracking-wide shadow-md transition-colors cursor-pointer whitespace-nowrap"
                          >
                            Add
                          </button>
                        ) : (
                          <div className="h-10 min-w-[96px] inline-flex items-center justify-between gap-2.5 px-3 rounded-xl bg-[#047857] dark:bg-[#10B981] text-white dark:text-[#0C0F14] border border-[#047857] dark:border-[#10B981] text-sm font-extrabold shadow-md tabular-nums">
                            <button
                              type="button"
                              onClick={() => onUpdateCartQty(item.id, -1)}
                              aria-label="Decrease quantity"
                              className="p-1 hover:bg-black/15 rounded cursor-pointer"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span>{qty}</span>
                            <button
                              type="button"
                              onClick={() => onUpdateCartQty(item.id, 1)}
                              aria-label="Increase quantity"
                              className="p-1 hover:bg-black/15 rounded cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="px-5 pt-6 pb-4 space-y-2">
                      {/* Veg/Non-veg square + Bestseller text + Rating */}
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            title={veg ? 'Vegetarian' : 'Non-Vegetarian / Contains Egg'}
                            className={`w-3.5 h-3.5 rounded-xs border flex items-center justify-center shrink-0 ${
                              veg
                                ? 'border-[#047857] dark:border-[#34D399]'
                                : 'border-[#E11D48] dark:border-[#FB7185]'
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                veg
                                  ? 'bg-[#047857] dark:bg-[#34D399]'
                                  : 'bg-[#E11D48] dark:bg-[#FB7185]'
                              }`}
                            />
                          </span>
                          <span className="truncate font-medium text-[#667085] dark:text-[#98A2B3]">
                            {rest?.name || 'Partner Kitchen'}
                            {isBestseller && (
                              <span className="text-[#E11D48] dark:text-[#FB7185] font-bold">
                                {' '}
                                · ★ Bestseller
                              </span>
                            )}
                          </span>
                        </div>
                        <span className="inline-flex items-center gap-1 shrink-0 text-[#101828] dark:text-[#F2F4F7] font-bold tabular-nums">
                          <Star className="w-3.5 h-3.5 fill-[#047857] text-[#047857]" />
                          {item.rating.toFixed(1)}
                        </span>
                      </div>

                      <div className="flex items-start justify-between gap-3">
                        <button
                          type="button"
                          onClick={() => setInspectedItem(item)}
                          className="font-display text-lg font-extrabold text-[#101828] dark:text-[#F2F4F7] hover:text-[#E11D48] dark:hover:text-[#FB7185] text-left leading-snug cursor-pointer"
                        >
                          {item.name}
                        </button>
                        <div className="text-right shrink-0 tabular-nums">
                          <span className="text-base font-extrabold text-[#101828] dark:text-[#F2F4F7]">
                            ₹{item.price.toFixed(0)}
                          </span>
                          {item.originalPrice && (
                            <span className="block text-xs text-[#667085] dark:text-[#828C9E] line-through">
                              ₹{item.originalPrice.toFixed(0)}
                            </span>
                          )}
                        </div>
                      </div>

                      <p className="text-sm text-[#667085] dark:text-[#98A2B3] line-clamp-2 leading-relaxed">
                        {item.description}
                      </p>

                      <div className="pt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#667085] dark:text-[#98A2B3]">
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
                            <span className="text-[#047857] font-semibold inline-flex items-center gap-1">
                              <Leaf className="w-3 h-3" />
                              Zero-Waste Rescue
                            </span>
                          </>
                        )}
                      </div>

                      {conflicts.length > 0 && (
                        <div className="pt-1 flex items-center gap-1.5 text-xs font-semibold text-red-700 dark:text-red-400">
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                          <span>Allergy Alert: Contains {conflicts.join(', ')}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="px-5 py-3 border-t border-[#F1F3F6] dark:border-[#232B38] bg-[#F7F8FA] dark:bg-[#11151D] flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => setInspectedItem(item)}
                      className="text-xs font-bold text-[#475467] dark:text-[#CBD5E1] hover:text-[#E11D48] dark:hover:text-[#FB7185] cursor-pointer"
                    >
                      More Details & Reviews →
                    </button>
                    <span className="text-xs text-[#667085] dark:text-[#98A2B3] tabular-nums">
                      {rest ? `${rest.prepTimeMinutes} min` : '20 min'}
                    </span>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Dish Detail & Ingredients Modal */}
      {inspectedItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white dark:bg-[#151B24] border border-[#E4E7EC] dark:border-[#232B38] rounded-2xl w-full max-w-3xl max-h-[90vh] overflow-hidden grid grid-cols-1 md:grid-cols-12 shadow-2xl">
            <div className="md:col-span-5 relative min-h-[240px] bg-[#EAECF0] dark:bg-[#1D2430]">
              <DishVisual item={inspectedItem} />
            </div>
            <div className="md:col-span-7 p-6 overflow-y-auto flex flex-col justify-between gap-5">
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold text-[#667085] dark:text-[#98A2B3]">
                      {restaurantMap.get(inspectedItem.restaurantId)?.name} ·{' '}
                      {inspectedItem.menuName}
                    </p>
                    <h3 className="font-display text-2xl font-extrabold text-[#101828] dark:text-[#F2F4F7] mt-1">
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
                    className="p-2 rounded-lg text-[#667085] dark:text-[#98A2B3] hover:bg-[#F1F3F6] dark:hover:bg-[#1D2430] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex items-center gap-3 text-sm tabular-nums">
                  <span className="text-xl font-extrabold text-[#101828] dark:text-[#FB7185]">
                    ₹{inspectedItem.price.toFixed(0)}
                  </span>
                  <span className="text-[#667085]">·</span>
                  <span className="inline-flex items-center gap-1 text-[#101828] dark:text-[#F2F4F7] font-semibold">
                    <Star className="w-4 h-4 fill-[#047857] text-[#047857]" />
                    {inspectedItem.rating.toFixed(1)} ({inspectedItem.reviewCount} ratings)
                  </span>
                  <span className="text-[#667085]">·</span>
                  <span className="text-[#667085] dark:text-[#98A2B3]">
                    {inspectedItem.calories} kcal
                  </span>
                </div>

                <p className="text-sm text-[#475467] dark:text-[#CBD5E1] leading-relaxed">
                  {inspectedItem.description}
                </p>

                {getAllergyConflicts(inspectedItem).length > 0 && (
                  <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900/70 text-xs text-red-800 dark:text-red-300 flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>
                      <strong>Allergy Guardrail:</strong> Contains{' '}
                      {getAllergyConflicts(inspectedItem).join(', ')} listed in your profile.
                    </span>
                  </div>
                )}

                <div>
                  <p className="text-xs font-bold text-[#101828] dark:text-[#F2F4F7] mb-1">
                    Ingredients
                  </p>
                  <p className="text-xs text-[#667085] dark:text-[#98A2B3] leading-relaxed">
                    {inspectedItem.ingredients.join(' · ')}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-bold text-[#101828] dark:text-[#F2F4F7] mb-1">
                    Declared Allergens
                  </p>
                  <p className="text-xs text-[#667085] dark:text-[#98A2B3]">
                    {inspectedItem.allergens.length > 0
                      ? inspectedItem.allergens.join(', ')
                      : 'No major allergens declared'}
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#101828] dark:text-[#F2F4F7] mb-1">
                    Cooking Request (Optional)
                  </label>
                  <input
                    type="text"
                    value={detailNote}
                    onChange={(e) => setDetailNote(e.target.value)}
                    placeholder="e.g., Less spicy, extra raita, no cutlery..."
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-[#11151D] border border-[#E4E7EC] dark:border-[#232B38] text-[#101828] dark:text-[#F2F4F7] rounded-lg focus:outline-none focus:border-[#FB7185]"
                  />
                </div>

                {reviews.filter(
                  (r) =>
                    r.itemId === inspectedItem.id ||
                    r.restaurantId === inspectedItem.restaurantId
                ).length > 0 && (
                  <div className="pt-2 border-t border-[#E4E7EC] dark:border-[#232B38] space-y-2">
                    <p className="text-xs font-bold text-[#101828] dark:text-[#F2F4F7]">
                      Customer Reviews
                    </p>
                    {reviews
                      .filter(
                        (r) =>
                          r.itemId === inspectedItem.id ||
                          r.restaurantId === inspectedItem.restaurantId
                      )
                      .slice(0, 2)
                      .map((rev) => (
                        <div
                          key={rev.id}
                          className="text-xs text-[#667085] dark:text-[#98A2B3] bg-[#F7F8FA] dark:bg-[#1D2430] p-2.5 rounded-lg"
                        >
                          <span className="font-bold text-[#101828] dark:text-[#F2F4F7]">
                            {rev.customerName}
                          </span>{' '}
                          · ★ {rev.rating} — “{rev.comment}”
                        </div>
                      ))}
                  </div>
                )}
              </div>

              <div className="pt-4 border-t border-[#E4E7EC] dark:border-[#232B38] flex items-center justify-between gap-3">
                <span className="text-xs font-medium text-[#667085] dark:text-[#98A2B3]">
                  {inspectedItem.available
                    ? 'Freshly prepared to order'
                    : 'Currently Sold Out'}
                </span>
                <button
                  type="button"
                  disabled={!inspectedItem.available}
                  onClick={() => {
                    onAddToCart(inspectedItem, detailNote.trim() || undefined);
                    setInspectedItem(null);
                    setDetailNote('');
                  }}
                  className="px-5 py-2.5 rounded-lg bg-[#047857] hover:bg-[#065F46] text-white text-sm font-extrabold transition-colors cursor-pointer disabled:opacity-40"
                >
                  Add to Bag · ₹{inspectedItem.price.toFixed(0)}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
