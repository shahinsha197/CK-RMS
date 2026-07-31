import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Search, Plus, ShoppingBag, Clock, ShieldCheck, AlertCircle, Utensils, Check, Bell } from 'lucide-react';
import { api } from '../../services/api';
import { Category, MenuItem, Variant, Addon } from '../../types';
import { useCartStore } from '../../store/useCartStore';
import { Modal } from '../../components/Modal';
import { SummonStaffModal } from '../../components/SummonStaffModal';

export const CustomerMenu: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  
  const [categories, setCategories] = useState<Category[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [showSummonModal, setShowSummonModal] = useState(false);

  // Customization Modal State
  const [selectedItem, setSelectedItem] = useState<MenuItem | null>(null);
  const [selectedVariant, setSelectedVariant] = useState<Variant | undefined>(undefined);
  const [selectedAddons, setSelectedAddons] = useState<Addon[]>([]);
  const [quantity, setQuantity] = useState(1);
  const [itemNotes, setItemNotes] = useState('');

  const { items: cartItems, addItem, setTableNumber, setOrderType, tableNumber } = useCartStore();

  useEffect(() => {
    const table = searchParams.get('table');
    if (table) {
      setTableNumber(table);
      setOrderType('dine_in');
    }

    fetchMenu();
  }, [searchParams]);

  const fetchMenu = async () => {
    try {
      setLoading(true);
      const [catsRes, itemsRes] = await Promise.all([
        api.get('/menu/categories'),
        api.get('/menu/items')
      ]);
      setCategories(catsRes.data);
      setMenuItems(itemsRes.data);
    } catch (e) {
      console.error("Error fetching menu", e);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenCustomize = (item: MenuItem) => {
    if (!item.is_available) return;
    setSelectedItem(item);
    setSelectedVariant(item.variants.length > 0 ? item.variants[0] : undefined);
    setSelectedAddons([]);
    setQuantity(1);
    setItemNotes('');
  };

  const handleAddToCart = () => {
    if (selectedItem) {
      addItem(selectedItem, selectedVariant, selectedAddons, quantity, itemNotes);
      setSelectedItem(null);
    }
  };

  const toggleAddon = (addon: Addon) => {
    if (selectedAddons.some(a => a.id === addon.id)) {
      setSelectedAddons(selectedAddons.filter(a => a.id !== addon.id));
    } else {
      setSelectedAddons([...selectedAddons, addon]);
    }
  };

  const filteredItems = menuItems.filter(item => {
    const matchesCat = selectedCategory ? item.category_id === selectedCategory : true;
    const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          (item.description && item.description.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesCat && matchesSearch;
  });

  const cartTotalCount = cartItems.reduce((sum, i) => sum + i.quantity, 0);

  return (
    <div className="max-w-4xl mx-auto px-4 py-6 space-y-6 pb-28">
      
      {/* Table Banner & Centered Call Staff Action */}
      <div className="glass-panel p-5 bg-gradient-to-r from-amber-500/10 via-brand-500/10 to-amber-500/10 border border-amber-500/30 rounded-3xl flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left shadow-lg">
        <div className="space-y-1">
          <div className="flex items-center justify-center sm:justify-start gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-ping"></span>
            <span className="font-extrabold text-xs uppercase tracking-wider text-amber-700 dark:text-amber-400">
              {tableNumber ? `Dine-In Table #${tableNumber}` : 'Need Staff Assistance?'}
            </span>
          </div>
          <h2 className="text-lg font-black text-slate-900 dark:text-white">
            Ring Table Bell for Staff
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Need water, extra cutlery, or help with your order? Click to alert restaurant staff instantly.
          </p>
        </div>

        <button
          onClick={() => setShowSummonModal(true)}
          className="w-full sm:w-auto px-6 py-3.5 bg-amber-500 hover:bg-amber-600 text-white font-black text-sm rounded-2xl flex items-center justify-center gap-2.5 shadow-xl shadow-amber-500/30 transition-all active:scale-95 flex-shrink-0"
        >
          <Bell className="w-5 h-5 animate-bounce" />
          <span>Call Staff To Table</span>
        </button>
      </div>

      {/* Header Search */}
      <div className="space-y-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
            Chaya Kada Menu ☕
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Freshly brewed tea, authentic Kerala snacks & delicacies
          </p>
        </div>

        <div className="relative">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search tea, parotta, puffs, snacks..."
            className="w-full px-4 py-3 pl-11 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:outline-none text-sm shadow-sm"
          />
          <Search className="w-5 h-5 text-slate-400 absolute left-3.5 top-3.5" />
        </div>
      </div>

      {/* Category Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
        <button
          onClick={() => setSelectedCategory(null)}
          className={`px-4 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap transition-all ${
            selectedCategory === null
              ? 'bg-brand-500 text-white shadow-md shadow-brand-500/20'
              : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100'
          }`}
        >
          All Items
        </button>
        {categories.map((cat) => (
          <button
            key={cat.id}
            onClick={() => setSelectedCategory(cat.id)}
            className={`px-4 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap transition-all ${
              selectedCategory === cat.id
                ? 'bg-brand-500 text-white shadow-md shadow-brand-500/20'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100'
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {/* Food Items Grid */}
      {loading ? (
        <div className="text-center py-12 text-slate-400 font-semibold text-sm">
          Brewing menu items...
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="text-center py-12 glass-panel p-8">
          <Utensils className="w-12 h-12 text-slate-300 mx-auto mb-2" />
          <div className="font-bold text-slate-600 dark:text-slate-300">No menu items found</div>
          <div className="text-xs text-slate-400">Try adjusting your search query or category filter</div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {filteredItems.map((item) => (
            <div
              key={item.id}
              className={`glass-panel p-4 flex gap-4 items-center justify-between border transition-all ${
                item.is_available
                  ? 'hover:border-brand-400 hover:shadow-md'
                  : 'opacity-60 bg-slate-100/50 dark:bg-slate-900/40'
              }`}
            >
              {item.image_url && (
                <div className="w-20 h-20 shrink-0 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800">
                  <img
                    src={item.image_url.startsWith('/') ? `http://localhost:8000${item.image_url}` : item.image_url}
                    alt={item.name}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
              <div className="space-y-1.5 flex-1">
                <div className="flex items-center gap-2">
                  <h3 className="font-extrabold text-sm text-slate-900 dark:text-white">
                    {item.name}
                  </h3>
                  {item.is_featured && (
                    <span className="px-2 py-0.5 bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 text-[10px] font-extrabold rounded-full">
                      Popular
                    </span>
                  )}
                </div>
                
                <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                  {item.description}
                </p>

                <div className="flex items-center gap-3 text-xs pt-1">
                  <span className="font-extrabold text-brand-600 dark:text-brand-400 text-sm">
                    ₹{item.base_price.toFixed(2)}
                  </span>
                  <span className="text-slate-400 flex items-center gap-1 text-[11px]">
                    <Clock className="w-3 h-3" /> {item.prep_time_minutes} mins
                  </span>
                </div>
              </div>

              {/* Add Button / Stock Tag */}
              <div>
                {item.is_available ? (
                  <button
                    onClick={() => handleOpenCustomize(item)}
                    className="px-3.5 py-2 bg-brand-500 hover:bg-brand-600 text-white rounded-xl font-bold text-xs flex items-center gap-1 shadow-md shadow-brand-500/20 active:scale-95 transition-all"
                  >
                    <Plus className="w-4 h-4" /> Add
                  </button>
                ) : (
                  <span className="px-3 py-1.5 bg-red-100 dark:bg-red-950 text-red-600 dark:text-red-400 font-bold text-[11px] rounded-xl border border-red-200 dark:border-red-900 block text-center">
                    Out of Stock
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Floating Bottom Cart Bar */}
      {cartTotalCount > 0 && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 w-full max-w-md px-4 z-40">
          <button
            onClick={() => navigate('/cart')}
            className="w-full glass-panel bg-brand-500 text-white p-4 rounded-2xl flex items-center justify-between shadow-2xl hover:bg-brand-600 transition-all border border-brand-400"
          >
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center font-bold text-sm">
                {cartTotalCount}
              </div>
              <span className="font-extrabold text-sm">View Cart & Checkout</span>
            </div>
            <div className="flex items-center gap-1 font-extrabold text-base">
              <span>Checkout</span>
              <ShoppingBag className="w-5 h-5 ml-1" />
            </div>
          </button>
        </div>
      )}

      {/* Item Customization Modal */}
      {selectedItem && (
        <Modal
          isOpen={!!selectedItem}
          onClose={() => setSelectedItem(null)}
          title={`Customize ${selectedItem.name}`}
          maxWidth="sm"
        >
          <div className="space-y-5">
            {/* Base price & description */}
            <div className="border-b border-slate-100 dark:border-slate-800 pb-3">
              <p className="text-xs text-slate-500 mb-1">{selectedItem.description}</p>
              <div className="text-brand-600 dark:text-brand-400 font-extrabold text-base">
                Base Price: ₹{selectedItem.base_price.toFixed(2)}
              </div>
            </div>

            {/* Variants */}
            {selectedItem.variants.length > 0 && (
              <div className="space-y-2">
                <label className="block text-xs font-black uppercase tracking-wider text-slate-800 dark:text-slate-100">
                  Select Portion / Size:
                </label>
                <div className="space-y-1.5">
                  {selectedItem.variants.map((variant) => {
                    const isSelected = selectedVariant?.id === variant.id;
                    return (
                      <button
                        key={variant.id}
                        onClick={() => setSelectedVariant(variant)}
                        className={`w-full p-3 rounded-xl border text-xs text-left transition-all flex justify-between items-center ${
                          isSelected
                            ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/80 text-emerald-950 dark:text-emerald-100 font-black shadow-md ring-2 ring-emerald-500/50'
                            : 'border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800/90 text-slate-900 dark:text-slate-100 font-bold hover:bg-slate-200 dark:hover:bg-slate-700'
                        }`}
                      >
                        <span className={isSelected ? 'text-emerald-950 dark:text-emerald-100 font-black' : 'text-slate-900 dark:text-white'}>{variant.name}</span>
                        <span className={`text-[11px] font-black ${isSelected ? 'text-emerald-700 dark:text-emerald-300' : 'text-slate-600 dark:text-slate-300'}`}>
                          {variant.price_adjustment > 0
                            ? `+₹${variant.price_adjustment.toFixed(2)}`
                            : variant.price_adjustment < 0
                            ? `-₹${Math.abs(variant.price_adjustment).toFixed(2)}`
                            : 'Included'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Addons */}
            {selectedItem.addons.length > 0 && (
              <div className="space-y-2">
                <label className="block text-xs font-black uppercase tracking-wider text-slate-800 dark:text-slate-100">
                  Select Add-ons (Optional):
                </label>
                <div className="space-y-1.5">
                  {selectedItem.addons.map((addon) => {
                    const isChecked = selectedAddons.some(a => a.id === addon.id);
                    return (
                      <button
                        key={addon.id}
                        onClick={() => toggleAddon(addon)}
                        className={`w-full p-3 rounded-xl border text-xs flex justify-between items-center transition-all ${
                          isChecked
                            ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/80 text-emerald-950 dark:text-emerald-100 font-black shadow-md ring-2 ring-emerald-500/50'
                            : 'border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800/90 text-slate-900 dark:text-slate-100 font-bold hover:bg-slate-200 dark:hover:bg-slate-700'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <div className={`w-4 h-4 rounded flex items-center justify-center border ${isChecked ? 'bg-emerald-500 border-emerald-500 text-white' : 'border-slate-400 dark:border-slate-500'}`}>
                            {isChecked && <Check className="w-3.5 h-3.5 text-white" />}
                          </div>
                          <span className={isChecked ? 'text-emerald-950 dark:text-emerald-100 font-black' : 'text-slate-900 dark:text-white'}>{addon.name}</span>
                        </div>
                        <span className={`text-xs font-black ${isChecked ? 'text-emerald-700 dark:text-emerald-300' : 'text-brand-600 dark:text-brand-400'}`}>+₹{addon.price.toFixed(2)}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Quantity Selector */}
            <div className="flex items-center justify-between pt-2">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300">Quantity:</span>
              <div className="flex items-center gap-3 bg-slate-100 dark:bg-slate-800 p-1.5 rounded-xl">
                <button
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  className="w-8 h-8 rounded-lg bg-white dark:bg-slate-700 font-extrabold text-sm flex items-center justify-center shadow-sm"
                >
                  -
                </button>
                <span className="font-extrabold text-sm w-6 text-center">{quantity}</span>
                <button
                  onClick={() => setQuantity(quantity + 1)}
                  className="w-8 h-8 rounded-lg bg-white dark:bg-slate-700 font-extrabold text-sm flex items-center justify-center shadow-sm"
                >
                  +
                </button>
              </div>
            </div>

            {/* Submit Button */}
            <button
              onClick={handleAddToCart}
              className="w-full py-3.5 bg-brand-500 hover:bg-brand-600 text-white font-bold rounded-xl text-sm transition-all shadow-lg shadow-brand-500/25"
            >
              Add to Cart • ₹
              {(
                ((selectedItem.base_price + (selectedVariant?.price_adjustment || 0) + selectedAddons.reduce((s, a) => s + a.price, 0))) * quantity
              ).toFixed(2)}
            </button>
          </div>
        </Modal>
      )}

      {/* Summon Staff Modal */}
      <SummonStaffModal
        isOpen={showSummonModal}
        onClose={() => setShowSummonModal(false)}
        defaultTableNumber={tableNumber || ''}
      />
    </div>
  );
};
