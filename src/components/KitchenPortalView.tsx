import React, { useMemo, useState } from 'react';
import {
  Check,
  ChefHat,
  Edit3,
  Leaf,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {
  ActiveWorkspace,
  DietaryTag,
  FoodCategory,
  FoodItem,
  Order,
  OrderStatus,
  Restaurant,
} from '../types';
import { DishVisual } from './DishVisual';

interface KitchenPortalViewProps {
  restaurants: Restaurant[];
  menuItems: FoodItem[];
  orders: Order[];
  onUpdateOrderStatus: (orderId: string, status: OrderStatus, note?: string) => Promise<void>;
  onAddMenuItem: (payload: Omit<FoodItem, 'id' | 'rating' | 'reviewCount'>) => Promise<void>;
  onUpdateMenuItem: (id: string, patch: Partial<FoodItem>) => Promise<void>;
  onDeleteMenuItem: (id: string) => Promise<void>;
  onNavigate?: (workspace: ActiveWorkspace) => void;
}

const NEXT_STAGE: Partial<Record<OrderStatus, { next: OrderStatus; label: string }>> = {
  Confirmed: { next: 'Preparing', label: 'Start Preparing' },
  Preparing: { next: 'Dispatched', label: 'Mark Dispatched' },
  Dispatched: { next: 'Out for Delivery', label: 'Out for Delivery' },
  'Out for Delivery': { next: 'Delivered', label: 'Mark Delivered' },
};

export const KitchenPortalView: React.FC<KitchenPortalViewProps> = ({
  restaurants,
  menuItems,
  orders,
  onUpdateOrderStatus,
  onAddMenuItem,
  onUpdateMenuItem,
  onDeleteMenuItem,
  onNavigate,
}) => {
  const [selectedRestId, setSelectedRestId] = useState<string>('ALL');
  const [activeTab, setActiveTab] = useState<'orders' | 'menu'>('orders');
  const [editingItem, setEditingItem] = useState<FoodItem | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);

  // Add / Edit form state
  const [formRestId, setFormRestId] = useState(restaurants[0]?.id || 'RST-01');
  const [formName, setFormName] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [formPrice, setFormPrice] = useState('16.00');
  const [formCategory, setFormCategory] = useState<FoodCategory>('Mains');
  const [formIngredients, setFormIngredients] = useState('');
  const [formAllergens, setFormAllergens] = useState('');
  const [formDietary, setFormDietary] = useState<DietaryTag[]>(['Vegetarian']);
  const [formSurplus, setFormSurplus] = useState(false);
  const [saving, setSaving] = useState(false);

  const filteredOrders = useMemo(() => {
    const list =
      selectedRestId === 'ALL'
        ? orders
        : orders.filter((o) => o.restaurantId === selectedRestId);
    return list;
  }, [orders, selectedRestId]);

  const filteredMenu = useMemo(() => {
    return selectedRestId === 'ALL'
      ? menuItems
      : menuItems.filter((m) => m.restaurantId === selectedRestId);
  }, [menuItems, selectedRestId]);

  const pendingOrders = filteredOrders.filter((o) => o.status === 'Pending');
  const activeKitchenOrders = filteredOrders.filter(
    (o) =>
      o.status === 'Confirmed' ||
      o.status === 'Preparing' ||
      o.status === 'Dispatched' ||
      o.status === 'Out for Delivery'
  );

  const openAddForm = () => {
    setEditingItem(null);
    setFormRestId(selectedRestId !== 'ALL' ? selectedRestId : restaurants[0]?.id || 'RST-01');
    setFormName('');
    setFormDesc('');
    setFormPrice('320.00');
    setFormCategory('Mains');
    setFormIngredients('Seasonal produce, olive oil, herbs');
    setFormAllergens('');
    setFormDietary(['Vegetarian']);
    setFormSurplus(false);
    setShowAddModal(true);
  };

  const openEditForm = (item: FoodItem) => {
    setEditingItem(item);
    setFormRestId(item.restaurantId);
    setFormName(item.name);
    setFormDesc(item.description);
    setFormPrice(item.price.toFixed(2));
    setFormCategory(item.category);
    setFormIngredients(item.ingredients.join(', '));
    setFormAllergens(item.allergens.join(', '));
    setFormDietary(item.dietaryTags);
    setFormSurplus(Boolean(item.isSurplusRescue));
    setShowAddModal(true);
  };

  const handleSaveMenuForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) return;
    setSaving(true);
    try {
      const payload = {
        restaurantId: formRestId,
        menuName: formSurplus ? 'Zero-Waste Evening Rescue' : 'Chef Signature Menu',
        name: formName.trim(),
        description: formDesc.trim() || 'Freshly prepared to order in our kitchen.',
        price: Math.max(1, Number(formPrice) || 12),
        category: formSurplus ? 'Zero-Waste Rescue' : formCategory,
        ingredients: formIngredients
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        allergens: formAllergens
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        dietaryTags: formDietary,
        tasteProfile: ['Savory', 'Fresh Herbs'],
        calories: 540,
        available: editingItem ? editingItem.available : true,
        isSurplusRescue: formSurplus,
      };

      if (editingItem) {
        await onUpdateMenuItem(editingItem.id, payload);
      } else {
        await onAddMenuItem(payload);
      }
      setShowAddModal(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-8 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium text-zinc-500">
            <ChefHat className="w-4 h-4 text-[#C83E1B]" />
            <span>Restaurant Operations Workspace</span>
          </div>
          <h1 className="font-display text-3xl font-bold text-[#0F241E] mt-1">
            Kitchen Portal & Menu Studio
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="Filter by restaurant kitchen"
            value={selectedRestId}
            onChange={(e) => setSelectedRestId(e.target.value)}
            className="px-3.5 py-2 text-sm bg-white border border-[#DCE2DD] rounded-lg font-medium text-[#0F241E]"
          >
            <option value="ALL">All Partner Kitchens</option>
            {restaurants.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1 p-1 bg-[#E7ECE8] rounded-lg">
            <button
              type="button"
              onClick={() => setActiveTab('orders')}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-md cursor-pointer transition-colors ${
                activeTab === 'orders' ? 'bg-[#0D241E] text-white' : 'text-zinc-700'
              }`}
            >
              Order Queue ({pendingOrders.length + activeKitchenOrders.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('menu')}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-md cursor-pointer transition-colors ${
                activeTab === 'menu' ? 'bg-[#0D241E] text-white' : 'text-zinc-700'
              }`}
            >
              Menu Items ({filteredMenu.length})
            </button>
          </div>
          {onNavigate && (
            <button
              type="button"
              onClick={() => onNavigate('admin')}
              className="px-3.5 py-2 text-xs font-semibold border border-[#DCE2DD] bg-white hover:bg-[#F4F6F3] text-[#0F241E] rounded-lg cursor-pointer"
            >
              Admin Console →
            </button>
          )}
        </div>
      </div>

      {/* Tab 1: Incoming & Active Orders Queue (FR15 + Use Case: accept and reject) */}
      {activeTab === 'orders' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Pending Acceptance */}
          <section className="bg-white border border-zinc-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-zinc-200 flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-[#111315]">
                Incoming Requests ({pendingOrders.length})
              </h2>
              <span className="text-xs text-zinc-500">Accept or reject incoming tickets</span>
            </div>

            {pendingOrders.length === 0 ? (
              <div className="p-10 text-center text-sm text-zinc-500">
                No pending orders awaiting acceptance. New customer orders appear here immediately.
              </div>
            ) : (
              <div className="divide-y divide-zinc-200">
                {pendingOrders.map((order) => (
                  <div key={order.orderId} className="p-5 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs font-mono font-semibold text-zinc-500">
                          {order.orderId} · {order.restaurantName}
                        </p>
                        <p className="text-base font-semibold text-[#111315] mt-0.5">
                          {order.customerName}
                        </p>
                      </div>
                      <span className="text-sm font-bold text-[#111315] tabular-nums">
                        ₹{order.totalAmount.toFixed(2)}
                      </span>
                    </div>

                    <ul className="text-sm text-zinc-700 space-y-1">
                      {order.items.map((it, idx) => (
                        <li key={idx}>
                          {it.quantity} × {it.name}
                          {it.kitchenNote && (
                            <span className="text-xs text-zinc-500 ml-2">({it.kitchenNote})</span>
                          )}
                        </li>
                      ))}
                    </ul>

                    <div className="pt-2 flex items-center justify-between gap-3">
                      <span className="text-xs text-zinc-500">
                        {order.paymentMethod} · {order.paymentStatus}
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateOrderStatus(
                              order.orderId,
                              'Rejected',
                              'Kitchen capacity full at this moment'
                            )
                          }
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-red-200 text-red-700 hover:bg-red-50 text-xs font-semibold cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                          Reject
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateOrderStatus(
                              order.orderId,
                              'Confirmed',
                              'Accepted by kitchen staff'
                            )
                          }
                          className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg bg-[#0D241E] hover:bg-[#C83E1B] text-white text-xs font-semibold cursor-pointer transition-colors"
                        >
                          <Check className="w-3.5 h-3.5" />
                          Accept Order
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Active Kitchen & Dispatch Pipeline */}
          <section className="bg-white border border-zinc-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-zinc-200 flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-[#111315]">
                Active Preparation & Dispatch ({activeKitchenOrders.length})
              </h2>
              <span className="text-xs text-zinc-500">Advance stage to notify customer</span>
            </div>

            {activeKitchenOrders.length === 0 ? (
              <div className="p-10 text-center text-sm text-zinc-500">
                No orders currently in preparation or dispatch.
              </div>
            ) : (
              <div className="divide-y divide-zinc-200">
                {activeKitchenOrders.map((order) => {
                  const stageAction = NEXT_STAGE[order.status];
                  return (
                    <div key={order.orderId} className="p-5 space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-xs font-mono font-semibold text-zinc-500">
                            {order.orderId} · {order.restaurantName}
                          </p>
                          <p className="text-base font-semibold text-[#111315] mt-0.5">
                            {order.customerName}
                          </p>
                        </div>
                        <span className="px-2.5 py-1 rounded text-xs font-semibold bg-zinc-100 text-[#111315] border border-zinc-200">
                          {order.status}
                        </span>
                      </div>

                      <p className="text-xs text-zinc-600">
                        {order.items.map((i) => `${i.quantity}× ${i.name}`).join(', ')}
                      </p>

                      <div className="pt-2 flex items-center justify-between gap-3">
                        <span className="text-xs text-zinc-500 truncate max-w-xs">
                          {order.deliveryAddress}
                        </span>
                        {stageAction && (
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateOrderStatus(order.orderId, stageAction.next)
                            }
                            className="px-3.5 py-1.5 rounded-lg bg-[#C83E1B] hover:bg-[#A63013] text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                          >
                            {stageAction.label} →
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {/* Tab 2: Menu Manager (FR14) */}
      {activeTab === 'menu' && (
        <section className="bg-white border border-zinc-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-zinc-200 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#111315]">
                Menu Catalog & Availability
              </h2>
              <p className="text-xs text-zinc-500">
                Add new dishes, update prices, mark sold out, or publish zero-waste rescue deals.
              </p>
            </div>
            <button
              type="button"
              onClick={openAddForm}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0D241E] hover:bg-[#C83E1B] text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Add Food Item
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-zinc-200 bg-zinc-50 text-xs font-semibold text-zinc-600">
                  <th className="py-3 px-4">Dish</th>
                  <th className="py-3 px-4">Restaurant</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4 text-right">Price</th>
                  <th className="py-3 px-4">Availability</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200">
                {filteredMenu.map((item) => {
                  const rest = restaurants.find((r) => r.id === item.restaurantId);
                  return (
                    <tr key={item.id} className="hover:bg-zinc-50/70">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-10 rounded-md overflow-hidden border border-zinc-200 shrink-0">
                            <DishVisual item={item} />
                          </div>
                          <div>
                            <p className="font-semibold text-[#111315]">{item.name}</p>
                            {item.isSurplusRescue && (
                              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700">
                                <Leaf className="w-3 h-3" />
                                Zero-Waste Rescue
                              </span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-zinc-600">{rest?.name}</td>
                      <td className="py-3 px-4 text-zinc-600">{item.category}</td>
                      <td className="py-3 px-4 text-right font-semibold tabular-nums text-[#111315]">
                        ₹{item.price.toFixed(2)}
                      </td>
                      <td className="py-3 px-4">
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateMenuItem(item.id, { available: !item.available })
                          }
                          className={`px-2.5 py-1 rounded text-xs font-semibold cursor-pointer ${
                            item.available
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-zinc-100 text-zinc-500 border border-zinc-200'
                          }`}
                        >
                          {item.available ? 'In Stock' : 'Sold Out'}
                        </button>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditForm(item)}
                            aria-label={`Edit ${item.name}`}
                            className="p-1.5 rounded-md text-zinc-500 hover:text-[#111315] hover:bg-zinc-100 cursor-pointer"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteMenuItem(item.id)}
                            aria-label={`Delete ${item.name}`}
                            className="p-1.5 rounded-md text-zinc-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Add / Edit Food Item Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="bg-white border border-zinc-200 rounded-xl w-full max-w-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-zinc-200 flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold text-[#111315]">
                {editingItem ? 'Edit Menu Item' : 'Add New Menu Item'}
              </h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="p-1.5 rounded-lg text-zinc-500 hover:bg-zinc-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveMenuForm} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-zinc-600 mb-1">
                    Restaurant
                  </label>
                  <select
                    value={formRestId}
                    onChange={(e) => setFormRestId(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg bg-white"
                  >
                    {restaurants.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-600 mb-1">
                    Price (₹)
                  </label>
                  <input
                    type="number"
                    step="0.50"
                    min="1"
                    required
                    value={formPrice}
                    onChange={(e) => setFormPrice(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-600 mb-1">
                  Dish Name
                </label>
                <input
                  type="text"
                  required
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="e.g. Charred Maitake Miso Bowl"
                  className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-600 mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={formDesc}
                  onChange={(e) => setFormDesc(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-zinc-600 mb-1">
                    Category
                  </label>
                  <select
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value as FoodCategory)}
                    className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg bg-white"
                  >
                    <option value="Mains">Mains</option>
                    <option value="Artisan Pizza">Artisan Pizza</option>
                    <option value="Bowls">Bowls</option>
                    <option value="Desserts">Desserts</option>
                    <option value="Zero-Waste Rescue">Zero-Waste Rescue</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-600 mb-1">
                    Allergens (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={formAllergens}
                    onChange={(e) => setFormAllergens(e.target.value)}
                    placeholder="Dairy, Gluten"
                    className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-600 mb-1">
                  Ingredients (comma-separated)
                </label>
                <input
                  type="text"
                  value={formIngredients}
                  onChange={(e) => setFormIngredients(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg"
                />
              </div>

              <label className="flex items-center gap-2 text-xs font-medium text-zinc-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formSurplus}
                  onChange={(e) => setFormSurplus(e.target.checked)}
                />
                <span>List as Zero-Waste Surplus Rescue dish</span>
              </label>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-zinc-600 border border-zinc-200 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 text-xs font-semibold text-white bg-[#E84A27] hover:bg-[#C93818] rounded-lg cursor-pointer"
                >
                  {saving ? 'Saving...' : editingItem ? 'Save Changes' : 'Add Dish'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
