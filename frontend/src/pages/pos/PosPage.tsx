import React, { useState, useEffect } from 'react';
import { Search, Plus, Trash2, Printer, CreditCard, DollarSign, QrCode, Tag, ShieldAlert, CheckCircle2, RotateCcw, Bell, X, Cpu, Loader2, Smartphone } from 'lucide-react';
import { api } from '../../services/api';
import { wsService } from '../../services/websocket';
import { Category, MenuItem, Variant, Addon, Order, PaymentMethod } from '../../types';
import { ReceiptModal } from '../../components/ReceiptModal';
import { ManagerOverrideModal } from '../../components/ManagerOverrideModal';
import { Modal } from '../../components/Modal';
import { getImageUrl } from '../../utils/imageUrl';


export const PosPage: React.FC = () => {
  const [categories, setCategories] = useState<Category[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  // Staff Call / Summon Alerts State
  const [staffSummons, setStaffSummons] = useState<{ id: string; table_number: string; reason: string; time: string }[]>([]);

  // POS Cart State
  const [posCart, setPosCart] = useState<
    { item: MenuItem; variant?: Variant; addons: Addon[]; quantity: number; notes: string }[]
  >([]);
  const [orderType, setOrderType] = useState<'dine_in' | 'takeaway'>('dine_in');
  const [tableNumber, setTableNumber] = useState('');
  const [posCustomerName, setPosCustomerName] = useState('');
  const [posCustomerPhone, setPosCustomerPhone] = useState('');
  const [discountInput, setDiscountInput] = useState<number>(0);
  const [couponCode, setCouponCode] = useState('');
  const [customerNotes, setCustomerNotes] = useState('');

  // Payment & Receipts
  const [completedOrder, setCompletedOrder] = useState<Order | null>(null);
  const [showReceiptModal, setShowReceiptModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [recentOrders, setRecentOrders] = useState<Order[]>([]);
  // Recent Orders Modal State
  const [showRecentOrdersModal, setShowRecentOrdersModal] = useState(false);
  const [recentOrderSearchTerm, setRecentOrderSearchTerm] = useState('');

  // Pine Labs POS Terminal State
  const [pineLabsStatus, setPineLabsStatus] = useState<'idle' | 'initiating' | 'waiting_terminal' | 'success' | 'failed'>('idle');
  const [pineLabsTxnRef, setPineLabsTxnRef] = useState<string>('');
  const [pineLabsMessage, setPineLabsMessage] = useState<string>('');
  
  // Pending App Orders State for Cashier Payment Collection
  const [pendingAppOrders, setPendingAppOrders] = useState<Order[]>([]);
  const [showPendingAppOrdersModal, setShowPendingAppOrdersModal] = useState(false);
  const [selectedAppOrder, setSelectedAppOrder] = useState<Order | null>(null);
  const [appOrderPaymentModal, setAppOrderPaymentModal] = useState(false);
  const [appOrderPaymentMethod, setAppOrderPaymentMethod] = useState<PaymentMethod>('cash');
  const [appOrderSearchTerm, setAppOrderSearchTerm] = useState('');

  // Manager Override Modal
  const [overrideModal, setOverrideModal] = useState<{ isOpen: boolean; reason: string; callback: () => void }>({
    isOpen: false,
    reason: '',
    callback: () => {},
  });

  // Customization Modal State for Variants & Addons
  const [customizingItem, setCustomizingItem] = useState<MenuItem | null>(null);
  const [selectedVariant, setSelectedVariant] = useState<Variant | undefined>(undefined);
  const [selectedAddons, setSelectedAddons] = useState<Addon[]>([]);
  const [itemQuantity, setItemQuantity] = useState<number>(1);
  const [itemNotes, setItemNotes] = useState<string>('');

  const [taxPercentage, setTaxPercentage] = useState<number>(5.0);

  const playThreeRings = () => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();

      const ringBrassBell = (startTime: number) => {
        // Fundamental frequencies for realistic brass bell harmonic resonance (E6 & B6)
        const freqs = [1318.51, 1975.53, 2637.02];
        const gains = [0.4, 0.25, 0.15];

        freqs.forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();

          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, startTime);
          
          // Exponential natural decay ring-out
          gain.gain.setValueAtTime(gains[idx], startTime);
          gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.65);

          osc.connect(gain);
          gain.connect(ctx.destination);

          osc.start(startTime);
          osc.stop(startTime + 0.65);
        });
      };

      // Ring 3 crisp bell strikes: 0.0s, 0.45s, 0.90s
      ringBrassBell(ctx.currentTime);
      ringBrassBell(ctx.currentTime + 0.45);
      ringBrassBell(ctx.currentTime + 0.90);
    } catch (e) {
      console.error("Audio bell error:", e);
    }
  };

  useEffect(() => {
    fetchPosData();

    // Connect WebSocket & listen for real-time Staff Summon requests
    wsService.connect('pos');
    const unsubscribe = wsService.subscribe('STAFF_SUMMONED', (data: any) => {
      // Play 3-ring bell sound
      playThreeRings();

      setStaffSummons((prev) => [
        {
          id: data.notification?.id?.toString() || Date.now().toString(),
          table_number: data.table_number,
          reason: data.reason || 'Assistance requested',
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        },
        ...prev
      ]);
    });

    return () => {
      unsubscribe();
    };
  }, []);

  const fetchPosData = async () => {
    try {
      const [catsRes, itemsRes, ordersRes, pendingAppOrdersRes, shopRes] = await Promise.all([
        api.get('/menu/categories'),
        api.get('/menu/items'),
        api.get('/orders?limit=10'),
        api.get('/orders?payment_status=pending'),
        api.get('/shop-settings')
      ]);
      setCategories(catsRes.data);
      setMenuItems(itemsRes.data);
      setRecentOrders(ordersRes.data);
      setPendingAppOrders(pendingAppOrdersRes.data);
      if (shopRes.data && shopRes.data.tax_percentage !== undefined) {
        setTaxPercentage(shopRes.data.tax_percentage);
      }
    } catch (e) {
      console.error("Error fetching POS data", e);
    }
  };

  const handleAddItemToPos = (item: MenuItem) => {
    if (!item.is_available) {
      // Trigger Manager Override for Out Of Stock item
      setOverrideModal({
        isOpen: true,
        reason: `Add out of stock item: ${item.name}`,
        callback: () => {
          openItemCustomizer(item);
        }
      });
      return;
    }
    openItemCustomizer(item);
  };

  const openItemCustomizer = (item: MenuItem) => {
    if (item.variants.length > 0 || item.addons.length > 0) {
      setCustomizingItem(item);
      setSelectedVariant(item.variants.length > 0 ? item.variants[0] : undefined);
      setSelectedAddons([]);
      setItemQuantity(1);
      setItemNotes('');
    } else {
      addToCartWithDetails(item, undefined, [], 1, '');
    }
  };

  const handleAddCustomizedToCart = () => {
    if (!customizingItem) return;
    addToCartWithDetails(customizingItem, selectedVariant, selectedAddons, itemQuantity, itemNotes);
    setCustomizingItem(null);
  };

  const addToCartWithDetails = (
    item: MenuItem, 
    variant?: Variant, 
    addons: Addon[] = [], 
    qty: number = 1, 
    notes: string = ''
  ) => {
    setPosCart((prev) => {
      // Check matching item + variant + addons signature
      const addonIdsStr = addons.map(a => a.id).sort().join(',');
      const existingIdx = prev.findIndex(
        (i) => i.item.id === item.id && 
               i.variant?.id === variant?.id && 
               i.addons.map(a => a.id).sort().join(',') === addonIdsStr
      );

      if (existingIdx > -1) {
        const copy = [...prev];
        copy[existingIdx].quantity += qty;
        return copy;
      }
      return [
        ...prev,
        {
          item,
          variant,
          addons,
          quantity: qty,
          notes
        }
      ];
    });
  };

  const updateCartQty = (idx: number, qty: number) => {
    if (qty <= 0) {
      setPosCart(posCart.filter((_, i) => i !== idx));
      return;
    }
    const updated = [...posCart];
    updated[idx].quantity = qty;
    setPosCart(updated);
  };

  const calculateTotals = () => {
    const subtotal = posCart.reduce((acc, entry) => {
      const base = entry.item.base_price;
      const varAdj = entry.variant ? entry.variant.price_adjustment : 0;
      const addTot = entry.addons.reduce((sum, a) => sum + a.price, 0);
      return acc + (base + varAdj + addTot) * entry.quantity;
    }, 0);

    const disc = discountInput;
    const itemDiscountRatio = subtotal > 0 ? Math.max(0, subtotal - disc) / subtotal : 1;

    let totalCgst = 0;
    let totalSgst = 0;

    posCart.forEach((entry) => {
      const base = entry.item.base_price;
      const varAdj = entry.variant ? entry.variant.price_adjustment : 0;
      const addTot = entry.addons.reduce((sum, a) => sum + a.price, 0);
      const itemSubtotal = (base + varAdj + addTot) * entry.quantity;
      const discountedSubtotal = itemSubtotal * itemDiscountRatio;

      const cgstRate = entry.item.cgst_rate ?? 2.5;
      const sgstRate = entry.item.sgst_rate ?? 2.5;

      totalCgst += discountedSubtotal * (cgstRate / 100);
      totalSgst += discountedSubtotal * (sgstRate / 100);
    });

    const tax = totalCgst + totalSgst;
    const finalTotal = Math.max(0, subtotal - disc + tax);

    return { subtotal, disc, cgst: totalCgst, sgst: totalSgst, tax, finalTotal };
  };

  const { subtotal, disc, cgst, sgst, tax, finalTotal } = calculateTotals();


  const handleCheckoutClick = () => {
    if (posCart.length === 0) return;
    if (orderType === 'dine_in' && !tableNumber.trim()) {
      alert('Table number is required for Dine-In orders!');
      return;
    }

    // If discount > 15%, require manager override
    if (disc > subtotal * 0.15) {
      setOverrideModal({
        isOpen: true,
        reason: `High POS Discount requested (₹${disc.toFixed(2)})`,
        callback: () => setShowPaymentModal(true)
      });
      return;
    }

    setShowPaymentModal(true);
  };

  const handlePineLabsPayment = async () => {
    setIsSubmitting(true);
    setPineLabsStatus('initiating');
    setPineLabsMessage('Connecting to Pine Labs In-Store POS Terminal...');

    try {
      // 1. Create Order in Database
      const orderPayload = {
        order_type: orderType,
        table_number: orderType === 'dine_in' ? tableNumber : null,
        customer_name: posCustomerName.trim() || null,
        customer_phone: posCustomerPhone.trim() || null,
        coupon_code: couponCode || null,
        discount_amount: disc,
        notes: customerNotes,
        items: posCart.map((i) => ({
          menu_item_id: i.item.id,
          variant_id: i.variant?.id || null,
          quantity: i.quantity,
          notes: i.notes || null,
          addons: i.addons.map((a) => ({ addon_id: a.id }))
        }))
      };

      const createRes = await api.post('/orders', orderPayload);
      const newOrder: Order = createRes.data;

      // 2. Send Payment Request to Pine Labs EDC Machine
      setPineLabsStatus('waiting_terminal');
      setPineLabsMessage('Swipe / Tap Card or Scan QR on Pine Labs EDC Terminal...');

      const pineRes = await api.post('/orders/pinelabs/initiate-payment', {
        order_id: newOrder.id,
        amount: finalTotal,
        payment_mode: 'CARD',
        customer_phone: posCustomerPhone.trim() || null
      });

      const txnRef = pineRes.data.transaction_ref;
      setPineLabsTxnRef(txnRef);

      // 3. Poll Pine Labs Payment Status
      let attempts = 0;
      const pollInterval = setInterval(async () => {
        attempts += 1;
        try {
          const statusRes = await api.get(`/orders/pinelabs/status/${txnRef}`);
          if (statusRes.data.payment_status === 'paid') {
            clearInterval(pollInterval);
            
            // Mark Order as Accepted
            const orderStatusRes = await api.put(`/orders/${newOrder.id}/status`, { status: 'accepted' });
            
            setPineLabsStatus('success');
            setPineLabsMessage('Transaction Approved by Pine Labs EDC!');

            setTimeout(() => {
              setCompletedOrder(orderStatusRes.data);
              setShowPaymentModal(false);
              setShowReceiptModal(true);
              setPineLabsStatus('idle');

              // Clear POS state
              setPosCart([]);
              setTableNumber('');
              setPosCustomerName('');
              setPosCustomerPhone('');
              setDiscountInput(0);
              setCouponCode('');
              setCustomerNotes('');
              fetchPosData();
            }, 1000);
          }
        } catch (pollErr) {
          console.error('Pine Labs polling status error', pollErr);
        }

        if (attempts >= 15) {
          clearInterval(pollInterval);
          setPineLabsStatus('failed');
          setPineLabsMessage('Pine Labs POS Terminal request timed out or cancelled.');
          setIsSubmitting(false);
        }
      }, 2000);

    } catch (e: any) {
      setPineLabsStatus('failed');
      setPineLabsMessage(`Pine Labs Error: ${e.response?.data?.detail || 'Terminal Communication Failed'}`);
      setIsSubmitting(false);
    }
  };

  const handleConfirmPaymentAndPrint = async () => {
    if (paymentMethod === 'pine_labs') {
      await handlePineLabsPayment();
      return;
    }

    setIsSubmitting(true);
    try {
      // 1. Create Order
      const orderPayload = {
        order_type: orderType,
        table_number: orderType === 'dine_in' ? tableNumber : null,
        customer_name: posCustomerName.trim() || null,
        customer_phone: posCustomerPhone.trim() || null,
        coupon_code: couponCode || null,
        discount_amount: disc,
        notes: customerNotes,
        items: posCart.map((i) => ({
          menu_item_id: i.item.id,
          variant_id: i.variant?.id || null,
          quantity: i.quantity,
          notes: i.notes || null,
          addons: i.addons.map((a) => ({ addon_id: a.id }))
        }))
      };

      const createRes = await api.post('/orders', orderPayload);
      const newOrder: Order = createRes.data;

      // 2. Process Payment
      const payRes = await api.post(`/orders/${newOrder.id}/payment`, null, {
        params: { payment_method: paymentMethod }
      });

      // 3. Mark as Accepted immediately for POS
      const statusRes = await api.put(`/orders/${newOrder.id}/status`, { status: 'accepted' });

      setCompletedOrder(statusRes.data);
      setShowPaymentModal(false);
      setShowReceiptModal(true);

      // Clear POS state
      setPosCart([]);
      setTableNumber('');
      setPosCustomerName('');
      setPosCustomerPhone('');
      setDiscountInput(0);
      setCouponCode('');
      setCustomerNotes('');

      fetchPosData();
    } catch (e: any) {
      alert(`POS Error: ${e.response?.data?.detail || 'Failed to complete transaction'}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmAppOrderPayment = async () => {
    if (!selectedAppOrder) return;
    setIsSubmitting(true);
    try {
      // 1. Process payment for customer app order
      await api.post(`/orders/${selectedAppOrder.id}/payment`, null, {
        params: { payment_method: appOrderPaymentMethod }
      });

      // 2. Automatically mark order as accepted if still in received status
      if (selectedAppOrder.status === 'received') {
        await api.put(`/orders/${selectedAppOrder.id}/status`, { status: 'accepted' });
      }

      // 3. Retrieve updated order with payment object
      const updatedRes = await api.get(`/orders/${selectedAppOrder.id}`);
      setCompletedOrder(updatedRes.data);
      setAppOrderPaymentModal(false);
      setSelectedAppOrder(null);
      setShowReceiptModal(true);

      fetchPosData();
    } catch (e: any) {
      alert(`Payment Processing Failed: ${e.response?.data?.detail || 'Error receiving payment'}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const filteredItems = menuItems.filter((item) => {
    const matchesCat = selectedCategory ? item.category_id === selectedCategory : true;
    const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCat && matchesSearch;
  });

  return (
    <div className="flex flex-col lg:flex-row gap-4 sm:gap-6 p-3 sm:p-6 h-auto lg:h-[calc(100vh-4rem)] min-h-screen lg:min-h-0 overflow-y-auto lg:overflow-hidden">


      
      {/* Left Menu Selection Column */}
      <div className="flex-1 flex flex-col h-full overflow-hidden">
        
        {/* Sticky Fixed Top Controls Header */}
        <div className="space-y-3 pb-3 shrink-0 z-10">
          
          {/* Real-time Customer Staff Call Alert Banners */}
          {staffSummons.length > 0 && (
            <div className="space-y-2">
              {staffSummons.map((summon) => (
                <div
                  key={summon.id}
                  className="bg-amber-500 text-white p-3.5 rounded-2xl shadow-lg shadow-amber-500/25 flex items-center justify-between animate-bounce"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center font-bold text-lg">
                      🔔
                    </div>
                    <div>
                      <div className="font-black text-sm">
                        STAFF SUMMONED: TABLE #{summon.table_number}
                      </div>
                      <div className="text-xs font-semibold opacity-90">
                        Reason: {summon.reason} • <span className="text-[10px] opacity-80">{summon.time}</span>
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={() => setStaffSummons(staffSummons.filter(s => s.id !== summon.id))}
                    className="px-3 py-1 bg-white text-amber-900 font-extrabold text-xs rounded-xl shadow-sm hover:bg-amber-50 transition-colors"
                  >
                    Dismiss / Attended ✓
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Search Bar & Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-3 items-center">
            <div className="relative flex-1 w-full">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search POS items..."
                className="w-full px-4 py-2.5 pl-10 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-sm focus:ring-2 focus:ring-brand-500 focus:outline-none"
              />
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <button
                onClick={() => setShowRecentOrdersModal(true)}
                className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-extrabold text-xs flex items-center justify-center gap-2 shadow-md shadow-blue-600/20 transition-all active:scale-95 flex-shrink-0"
              >
                <Printer className="w-4 h-4" />
                <span>Recent Transactions ({recentOrders.length})</span>
              </button>

              <button
                onClick={() => setShowPendingAppOrdersModal(true)}
                className="px-4 py-2.5 bg-amber-500 hover:bg-amber-600 text-white rounded-xl font-extrabold text-xs flex items-center justify-center gap-2 shadow-md shadow-amber-500/20 transition-all active:scale-95 flex-shrink-0"
              >
                <span className="w-2 h-2 rounded-full bg-white animate-ping"></span>
                <span>Pending App Payments ({pendingAppOrders.length})</span>
              </button>
            </div>
          </div>

          {/* Category Pills Header */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 w-full">
            <button
              onClick={() => setSelectedCategory(null)}
              className={`px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap ${
                selectedCategory === null
                  ? 'bg-brand-500 text-white'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
              }`}
            >
              All
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap ${
                  selectedCategory === cat.id
                    ? 'bg-brand-500 text-white'
                    : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>
        </div>

        {/* Scrollable Menu Items Cards Grid */}
        <div className="flex-1 overflow-y-auto pr-1 min-h-0">
          <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3 pb-2">
            {filteredItems.map((item) => (
              <button
                key={item.id}
                onClick={() => handleAddItemToPos(item)}
                className={`glass-panel p-2 text-left flex flex-col h-full hover:border-brand-500 transition-all active:scale-95 border ${
                  !item.is_available ? 'bg-red-50/40 dark:bg-red-950/20 border-red-200' : ''
                }`}
              >
                {item.image_url ? (
                  <div className="w-full h-24 mb-2 rounded-lg overflow-hidden bg-slate-100 dark:bg-slate-800 shrink-0">
                    <img 
                      src={getImageUrl(item.image_url)} 
                      alt={item.name} 
                      className="w-full h-full object-cover"
                    />

                  </div>
                ) : (
                  <div className="w-full h-24 mb-2 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0">
                    <span className="text-[10px] text-slate-400 font-bold">No Image</span>
                  </div>
                )}
                <div className="flex-1 flex flex-col justify-between w-full">
                  <div>
                    <div className="font-extrabold text-xs text-slate-900 dark:text-white line-clamp-2">
                      {item.name}
                    </div>
                    <div className="text-[10px] text-slate-400 mt-0.5">{item.category_name}</div>
                  </div>

                  <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                    <span className="font-extrabold text-xs text-brand-600 dark:text-brand-400">
                      ₹{item.base_price.toFixed(2)}
                    </span>
                    {!item.is_available ? (
                      <span className="text-[9px] font-bold text-red-500 bg-red-100 dark:bg-red-950 px-1.5 py-0.5 rounded">
                        OUT
                      </span>
                    ) : (
                      <div className="w-6 h-6 rounded-lg bg-brand-500 text-white flex items-center justify-center font-bold text-xs">
                        +
                      </div>
                    )}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>

      </div>

      {/* Right Column: Static POS Cart Panel */}
      <div className="w-full lg:w-96 h-full shrink-0 z-20">
        
        {/* Counter Order Cart Panel */}
        <div className="glass-panel p-5 h-full flex flex-col justify-between overflow-hidden">
          <div className="flex flex-col flex-1 min-h-0 space-y-3">
            <div className="flex justify-between items-center pb-2 border-b border-slate-200 dark:border-slate-800 shrink-0">
              <h2 className="font-extrabold text-base text-slate-900 dark:text-white">Current Cart</h2>
              <button
                onClick={() => setPosCart([])}
                className="text-xs text-red-500 hover:underline font-semibold"
              >
                Clear Cart
              </button>
            </div>

            {/* Dine-In / Takeaway Switch */}
            <div className="grid grid-cols-2 gap-2 shrink-0">
              <button
                onClick={() => setOrderType('dine_in')}
                className={`py-2 rounded-xl text-xs font-bold transition-all ${
                  orderType === 'dine_in' ? 'bg-brand-500 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                }`}
              >
                🍽️ Dine In
              </button>
              <button
                onClick={() => setOrderType('takeaway')}
                className={`py-2 rounded-xl text-xs font-bold transition-all ${
                  orderType === 'takeaway' ? 'bg-brand-500 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                }`}
              >
                🛍️ Takeaway
              </button>
            </div>

            {orderType === 'dine_in' && (
              <div className="shrink-0">
                <label className="block text-xs font-bold text-slate-500 mb-1">Table Number *</label>
                <input
                  type="text"
                  value={tableNumber}
                  onChange={(e) => setTableNumber(e.target.value)}
                  placeholder="Enter Table Number (e.g. 5)"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs font-extrabold focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>
            )}

            {/* Customer Details */}
            <div className="grid grid-cols-2 gap-2 shrink-0">
              <input
                type="text"
                value={posCustomerName}
                onChange={(e) => setPosCustomerName(e.target.value)}
                placeholder="Name (Optional)"
                className="w-full px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white focus:outline-none"
              />
              <input
                type="text"
                value={posCustomerPhone}
                onChange={(e) => setPosCustomerPhone(e.target.value)}
                placeholder="Mobile (Optional)"
                className="w-full px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white focus:outline-none"
              />
            </div>

            {/* Cart Item Rows - Dedicated Internal Scroll Container */}
            <div className="flex-1 overflow-y-auto space-y-2 pr-1 min-h-0 border-t border-b border-slate-100 dark:border-slate-800/80 py-2">
              {posCart.length === 0 ? (
                <div className="text-center py-12 text-slate-400 text-xs font-medium">
                  POS Cart is empty. Select items to start sale.
                </div>
              ) : (
                posCart.map((entry, idx) => {
                  const entryUnitPrice = entry.item.base_price + (entry.variant?.price_adjustment || 0) + entry.addons.reduce((sum, a) => sum + a.price, 0);
                  const entryTotal = entryUnitPrice * entry.quantity;

                  return (
                    <div key={idx} className="p-2.5 bg-slate-50 dark:bg-slate-800/50 rounded-xl space-y-1 text-xs border border-slate-200/60 dark:border-slate-700/50">
                      <div className="flex justify-between items-start">
                        <div className="font-extrabold text-slate-900 dark:text-white">
                          {entry.item.name}
                          {entry.variant && <span className="text-brand-600 dark:text-brand-400 ml-1">({entry.variant.name})</span>}
                        </div>
                        <div className="font-extrabold text-slate-900 dark:text-white">
                          ₹{entryTotal.toFixed(2)}
                        </div>
                      </div>

                      {entry.addons.length > 0 && (
                        <div className="text-[10px] text-slate-400 font-semibold">
                          + Addons: {entry.addons.map(a => a.name).join(', ')}
                        </div>
                      )}

                      {entry.notes && (
                        <div className="text-[10px] text-amber-600 dark:text-amber-400 italic">
                          Note: {entry.notes}
                        </div>
                      )}

                      <div className="flex items-center gap-1.5 pt-1">
                        <button
                          onClick={() => updateCartQty(idx, entry.quantity - 1)}
                          className="w-6 h-6 rounded-lg bg-white dark:bg-slate-700 font-bold text-xs shadow-sm border border-slate-200 dark:border-slate-600 hover:bg-slate-100"
                        >
                          -
                        </button>
                        <span className="font-bold text-xs w-4 text-center">{entry.quantity}</span>
                        <button
                          onClick={() => updateCartQty(idx, entry.quantity + 1)}
                          className="w-6 h-6 rounded-lg bg-white dark:bg-slate-700 font-bold text-xs shadow-sm border border-slate-200 dark:border-slate-600 hover:bg-slate-100"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Totals & Checkout Button - Fixed Bottom Section */}
          <div className="space-y-2.5 pt-2 shrink-0">
            <div className="space-y-1 text-xs font-semibold">
              <div className="flex justify-between text-slate-500">
                <span>Subtotal:</span>
                <span>₹{subtotal.toFixed(2)}</span>
              </div>
              
              <div className="flex flex-col gap-1 py-1 border-y border-slate-100 dark:border-slate-800 my-0.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500 font-bold">Coupon Code:</span>
                  <div className="flex items-center gap-1">
                    <input
                      type="text"
                      value={couponCode}
                      onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                      placeholder="ENTER CODE"
                      className="w-24 px-2 py-1 uppercase font-mono text-[11px] rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold"
                    />
                    <button
                      onClick={async () => {
                        if (!couponCode.trim()) {
                          setDiscountInput(0);
                          return;
                        }
                        try {
                          const res = await api.post(`/coupons/validate/${couponCode.trim().toUpperCase()}?order_amount=${subtotal}`);
                          setDiscountInput(res.data.discount_amount);
                        } catch (err: any) {
                          alert(err.response?.data?.detail || 'Invalid coupon code');
                          setCouponCode('');
                          setDiscountInput(0);
                        }
                      }}
                      className="px-2 py-1 bg-brand-500 hover:bg-brand-600 text-white rounded text-[10px] font-extrabold"
                    >
                      Apply
                    </button>
                    {couponCode && (
                      <button
                        onClick={() => {
                          setCouponCode('');
                          setDiscountInput(0);
                        }}
                        className="px-2 py-1 bg-red-100 text-red-600 dark:bg-red-950 dark:text-red-300 rounded text-[10px] font-extrabold hover:bg-red-200"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500">Discount Amount (₹):</span>
                <input
                  type="number"
                  value={discountInput || ''}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setDiscountInput(val);
                    if (val === 0 && couponCode) {
                      setCouponCode('');
                    }
                  }}
                  placeholder="0"
                  className="w-20 px-2 py-1 text-right rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold text-xs"
                />
              </div>

              <div className="flex justify-between text-emerald-600 dark:text-emerald-400 font-bold text-[11px]">
                <span>CGST (Itemized):</span>
                <span>₹{cgst.toFixed(2)}</span>
              </div>
              
              <div className="flex justify-between text-emerald-600 dark:text-emerald-400 font-bold text-[11px]">
                <span>SGST (Itemized):</span>
                <span>₹{sgst.toFixed(2)}</span>
              </div>

              
              <div className="flex justify-between text-base font-extrabold text-slate-900 dark:text-white pt-1">
                <span>Total Payable:</span>
                <span className="text-brand-600 dark:text-brand-400">₹{finalTotal.toFixed(2)}</span>
              </div>
            </div>

            <button
              onClick={handleCheckoutClick}
              disabled={posCart.length === 0}
              className="w-full py-3 bg-brand-500 hover:bg-brand-600 text-white font-extrabold text-sm rounded-xl transition-all shadow-lg shadow-brand-500/25 disabled:opacity-50"
            >
              Pay & Print Receipt • ₹{finalTotal.toFixed(2)}
            </button>
          </div>
        </div>

      </div>

      {/* Payment Selection Modal */}
      <Modal
        isOpen={showPaymentModal}
        onClose={() => setShowPaymentModal(false)}
        title="Select Counter Payment Method"
        maxWidth="sm"
      >
        <div className="space-y-4">
          <div className="text-center p-3 bg-brand-50 dark:bg-brand-950/40 rounded-xl">
            <div className="text-xs text-slate-500">Total Amount Due</div>
            <div className="text-2xl font-extrabold text-brand-600 dark:text-brand-400">
              ₹{finalTotal.toFixed(2)}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setPaymentMethod('cash')}
              className={`p-3 rounded-xl border text-xs font-extrabold flex flex-col items-center gap-1.5 transition-all ${
                paymentMethod === 'cash' ? 'border-brand-500 bg-brand-50 text-brand-900 dark:bg-brand-950/40 dark:text-brand-300' : 'border-slate-200 dark:border-slate-800'
              }`}
            >
              <DollarSign className="w-5 h-5 text-emerald-600" />
              Cash
            </button>

            <button
              type="button"
              onClick={() => setPaymentMethod('upi')}
              className={`p-3 rounded-xl border text-xs font-extrabold flex flex-col items-center gap-1.5 transition-all ${
                paymentMethod === 'upi' ? 'border-brand-500 bg-brand-50 text-brand-900 dark:bg-brand-950/40 dark:text-brand-300' : 'border-slate-200 dark:border-slate-800'
              }`}
            >
              <QrCode className="w-5 h-5 text-purple-600" />
              UPI / QR
            </button>

            <button
              type="button"
              onClick={() => setPaymentMethod('card')}
              className={`p-3 rounded-xl border text-xs font-extrabold flex flex-col items-center gap-1.5 transition-all ${
                paymentMethod === 'card' ? 'border-brand-500 bg-brand-50 text-brand-900 dark:bg-brand-950/40 dark:text-brand-300' : 'border-slate-200 dark:border-slate-800'
              }`}
            >
              <CreditCard className="w-5 h-5 text-blue-600" />
              Manual Card
            </button>

            <button
              type="button"
              onClick={() => setPaymentMethod('pine_labs')}
              className={`p-3 rounded-xl border text-xs font-extrabold flex flex-col items-center gap-1.5 transition-all ${
                paymentMethod === 'pine_labs' ? 'border-amber-500 bg-amber-50 text-amber-900 dark:bg-amber-950/40 dark:text-amber-300 shadow-md' : 'border-slate-200 dark:border-slate-800'
              }`}
            >
              <Cpu className="w-5 h-5 text-amber-600 animate-pulse" />
              Pine Labs POS Terminal
            </button>
          </div>

          {/* Pine Labs In-Store Terminal Live Status Panel */}
          {pineLabsStatus !== 'idle' && (
            <div className="p-3 bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-800 rounded-xl space-y-1.5 text-center">
              <div className="flex items-center justify-center gap-2 font-black text-xs text-amber-800 dark:text-amber-300">
                {pineLabsStatus === 'initiating' || pineLabsStatus === 'waiting_terminal' ? (
                  <Loader2 className="w-4 h-4 animate-spin text-amber-600" />
                ) : pineLabsStatus === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                ) : (
                  <ShieldAlert className="w-4 h-4 text-red-600" />
                )}
                <span>{pineLabsMessage}</span>
              </div>
              {pineLabsTxnRef && (
                <div className="text-[10px] font-mono text-slate-500">
                  Terminal Ref: {pineLabsTxnRef}
                </div>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={handleConfirmPaymentAndPrint}
            disabled={isSubmitting}
            className="w-full py-3.5 bg-brand-500 hover:bg-brand-600 text-white font-bold text-sm rounded-xl transition-all shadow-md shadow-brand-500/20"
          >
            {isSubmitting
              ? (paymentMethod === 'pine_labs' ? 'Processing EDC Terminal...' : 'Processing Transaction...')
              : (paymentMethod === 'pine_labs' ? 'Send Sale Request to Pine Labs EDC' : 'Complete Payment & Print Receipt')}
          </button>
        </div>
      </Modal>

      {/* Receive Payment for Customer App Order Modal */}
      <Modal
        isOpen={appOrderPaymentModal}
        onClose={() => {
          setAppOrderPaymentModal(false);
          setSelectedAppOrder(null);
        }}
        title={`Receive Payment for Order #${selectedAppOrder?.order_number || ''}`}
        maxWidth="sm"
      >
        {selectedAppOrder && (
          <div className="space-y-4">
            <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-xl space-y-1 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-400">Order Type:</span>
                <span className="font-bold uppercase">{selectedAppOrder.order_type.replace('_', ' ')}</span>
              </div>
              {selectedAppOrder.table_number && (
                <div className="flex justify-between">
                  <span className="text-slate-400">Table Number:</span>
                  <span className="font-bold text-brand-600">Table #{selectedAppOrder.table_number}</span>
                </div>
              )}
              <div className="flex justify-between pt-1 border-t border-slate-200 dark:border-slate-700">
                <span className="text-slate-500 font-bold">Total Due:</span>
                <span className="text-base font-black text-brand-600 dark:text-brand-400">
                  ₹{selectedAppOrder.final_amount.toFixed(2)}
                </span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-500 mb-2">Select Payment Method:</label>
              <div className="grid grid-cols-3 gap-2">
                <button
                  onClick={() => setAppOrderPaymentMethod('cash')}
                  className={`p-3 rounded-xl border text-xs font-extrabold flex flex-col items-center gap-1.5 transition-all ${
                    appOrderPaymentMethod === 'cash' ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200' : 'border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <DollarSign className="w-5 h-5 text-emerald-600" />
                  Cash
                </button>

                <button
                  onClick={() => setAppOrderPaymentMethod('upi')}
                  className={`p-3 rounded-xl border text-xs font-extrabold flex flex-col items-center gap-1.5 transition-all ${
                    appOrderPaymentMethod === 'upi' ? 'border-purple-500 bg-purple-50 dark:bg-purple-950/40 text-purple-900 dark:text-purple-200' : 'border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <QrCode className="w-5 h-5 text-purple-600" />
                  UPI / QR
                </button>

                <button
                  onClick={() => setAppOrderPaymentMethod('card')}
                  className={`p-3 rounded-xl border text-xs font-extrabold flex flex-col items-center gap-1.5 transition-all ${
                    appOrderPaymentMethod === 'card' ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/40 text-blue-900 dark:text-blue-200' : 'border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <CreditCard className="w-5 h-5 text-blue-600" />
                  Card
                </button>
              </div>
            </div>

            <button
              onClick={handleConfirmAppOrderPayment}
              disabled={isSubmitting}
              className="w-full py-3.5 bg-emerald-500 hover:bg-emerald-600 text-white font-extrabold text-sm rounded-xl transition-all shadow-md shadow-emerald-500/20"
            >
              {isSubmitting ? 'Confirming Payment...' : `Receive ₹${selectedAppOrder.final_amount.toFixed(2)} & Print Receipt`}
            </button>
          </div>
        )}
      </Modal>

      {/* Manager Override Modal */}
      <ManagerOverrideModal
        isOpen={overrideModal.isOpen}
        onClose={() => setOverrideModal({ isOpen: false, reason: '', callback: () => {} })}
        onSuccess={overrideModal.callback}
        reason={overrideModal.reason}
      />

      {/* Standalone Recent Counter Transactions Modal */}
      <Modal
        isOpen={showRecentOrdersModal}
        onClose={() => setShowRecentOrdersModal(false)}
        title={`Recent Counter Transactions (${recentOrders.length})`}
        maxWidth="lg"
      >
        <div className="space-y-4">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              placeholder="Search order #, customer or table #..."
              value={recentOrderSearchTerm}
              onChange={(e) => setRecentOrderSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="space-y-2 max-h-[60vh] overflow-y-auto pr-1">
            {recentOrders.filter((o: Order) => !recentOrderSearchTerm || o.order_number.toLowerCase().includes(recentOrderSearchTerm.toLowerCase()) || (o.customer_name && o.customer_name.toLowerCase().includes(recentOrderSearchTerm.toLowerCase())) || (o.table_number && o.table_number.toString().includes(recentOrderSearchTerm))).length === 0 ? (
              <div className="text-center py-8 text-xs text-slate-400 font-medium">
                No recent counter transactions found.
              </div>
            ) : (
              recentOrders
                .filter((o: Order) => !recentOrderSearchTerm || o.order_number.toLowerCase().includes(recentOrderSearchTerm.toLowerCase()) || (o.customer_name && o.customer_name.toLowerCase().includes(recentOrderSearchTerm.toLowerCase())) || (o.table_number && o.table_number.toString().includes(recentOrderSearchTerm)))
                .map((ord: Order) => (
                  <div key={ord.id} className="flex items-center justify-between text-xs p-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-sm hover:border-blue-500 transition-all">
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="font-black text-slate-900 dark:text-white text-sm">{ord.order_number}</span>
                        {ord.table_number && (
                          <span className="px-2 py-0.5 bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-blue-300 text-xs font-extrabold rounded-lg">
                            Table #{ord.table_number}
                          </span>
                        )}
                        <span className="text-[10px] uppercase font-bold text-slate-400">({ord.order_type.replace('_', ' ')})</span>
                      </div>
                      <div className="text-xs text-slate-500 font-semibold">
                        Customer: <span className="text-slate-800 dark:text-slate-200 font-bold">{ord.customer_name || 'Walk-in Customer'}</span> • {ord.customer_phone || 'No phone'}
                      </div>
                      <div className="text-[11px] text-slate-400 font-medium">
                        {ord.items.map((i: any) => `${i.item_name} x${i.quantity}`).join(', ')} • <span className="font-extrabold text-emerald-600 dark:text-emerald-400">₹{ord.final_amount.toFixed(2)}</span>
                      </div>
                    </div>

                    <button
                      onClick={() => {
                        setCompletedOrder(ord);
                        setShowReceiptModal(true);
                      }}
                      className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-black text-xs rounded-xl shadow-md shadow-blue-600/20 transition-all flex items-center gap-1.5 flex-shrink-0"
                    >
                      <Printer className="w-4 h-4" />
                      Reprint Receipt
                    </button>
                  </div>
                ))
            )}
          </div>
        </div>
      </Modal>

      {/* Standalone Pending App Payments Modal */}
      <Modal
        isOpen={showPendingAppOrdersModal}
        onClose={() => setShowPendingAppOrdersModal(false)}
        title={`Pending App Payments (${pendingAppOrders.length})`}
        maxWidth="lg"
      >
        <div className="space-y-4">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              placeholder="Search order # or table #..."
              value={appOrderSearchTerm}
              onChange={(e) => setAppOrderSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>

          <div className="space-y-2 max-h-[60vh] overflow-y-auto pr-1">
            {pendingAppOrders.filter(o => !appOrderSearchTerm || o.order_number.toLowerCase().includes(appOrderSearchTerm.toLowerCase()) || (o.table_number && o.table_number.toString().includes(appOrderSearchTerm))).length === 0 ? (
              <div className="text-center py-8 text-xs text-slate-400 font-medium">
                No pending app payments awaiting collection.
              </div>
            ) : (
              pendingAppOrders
                .filter(o => !appOrderSearchTerm || o.order_number.toLowerCase().includes(appOrderSearchTerm.toLowerCase()) || (o.table_number && o.table_number.toString().includes(appOrderSearchTerm)))
                .map((ord) => (
                  <div key={ord.id} className="flex items-center justify-between text-xs p-3 bg-white dark:bg-slate-800 border border-amber-200 dark:border-slate-700 rounded-xl shadow-sm">
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="font-black text-slate-900 dark:text-white text-sm">{ord.order_number}</span>
                        {ord.table_number && (
                          <span className="px-2 py-0.5 bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 text-xs font-extrabold rounded-lg">
                            Table #{ord.table_number}
                          </span>
                        )}
                        <span className="text-[10px] uppercase font-bold text-slate-400">({ord.order_type})</span>
                      </div>
                      <div className="text-xs text-slate-500 font-semibold">
                        Customer: <span className="text-slate-800 dark:text-slate-200 font-bold">{ord.customer_name || 'Walk-in Customer'}</span> • {ord.customer_phone || 'No phone'}
                      </div>
                      <div className="text-[11px] text-slate-400 font-medium">
                        {ord.items.map(i => `${i.item_name} x${i.quantity}`).join(', ')} • ₹{ord.final_amount.toFixed(2)}
                      </div>
                    </div>

                    <button
                      onClick={() => {
                        setSelectedAppOrder(ord);
                        setShowPendingAppOrdersModal(false);
                        setAppOrderPaymentModal(true);
                      }}
                      className="px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-white font-black text-xs rounded-xl shadow-md shadow-emerald-500/20 transition-all flex items-center gap-1.5 flex-shrink-0"
                    >
                      <DollarSign className="w-4 h-4" />
                      Receive ₹{ord.final_amount.toFixed(2)}
                    </button>
                  </div>
                ))
            )}
          </div>
        </div>
      </Modal>

      {/* Printable Receipt Modal */}
      <ReceiptModal
        isOpen={showReceiptModal}
        onClose={() => setShowReceiptModal(false)}
        order={completedOrder}
      />

      {/* POS Item Customization Modal (Variants & Addons) */}
      <Modal
        isOpen={!!customizingItem}
        onClose={() => setCustomizingItem(null)}
        title={customizingItem ? `Customize: ${customizingItem.name}` : 'Customize Item'}
        maxWidth="md"
      >
        {customizingItem && (
          <div className="space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
              <div>
                <h4 className="font-extrabold text-sm text-slate-900 dark:text-white">{customizingItem.name}</h4>
                <p className="text-xs text-slate-400">{customizingItem.description}</p>
              </div>
              <div className="font-black text-base text-brand-600 dark:text-brand-400">
                ₹{((customizingItem.base_price + (selectedVariant?.price_adjustment || 0) + selectedAddons.reduce((sum, a) => sum + a.price, 0)) * itemQuantity).toFixed(2)}
              </div>
            </div>

            {/* Variants Selection */}
            {customizingItem.variants.length > 0 && (
              <div className="space-y-2">
                <label className="block text-xs font-black uppercase tracking-wider text-slate-800 dark:text-slate-100">Select Portion / Size</label>
                <div className="grid grid-cols-2 gap-2">
                  {customizingItem.variants.map((v) => {
                    const isSelected = selectedVariant?.id === v.id;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => setSelectedVariant(v)}
                        className={`p-3 rounded-xl border text-xs text-left transition-all flex items-center justify-between ${
                          isSelected
                            ? 'border-brand-500 bg-emerald-50 dark:bg-emerald-950/80 text-emerald-950 dark:text-emerald-100 font-extrabold shadow-sm ring-2 ring-emerald-500/50'
                            : 'border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800/90 text-slate-900 dark:text-slate-100 font-bold hover:bg-slate-200 dark:hover:bg-slate-700'
                        }`}
                      >
                        <span className={`font-black ${isSelected ? 'text-emerald-950 dark:text-emerald-100' : 'text-slate-900 dark:text-white'}`}>{v.name}</span>
                        <span className={`text-[11px] font-black ${isSelected ? 'text-emerald-700 dark:text-emerald-300' : 'text-slate-600 dark:text-slate-300'}`}>
                          {v.price_adjustment >= 0 ? `+₹${v.price_adjustment}` : `-₹${Math.abs(v.price_adjustment)}`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Addons Selection */}
            {customizingItem.addons.length > 0 && (
              <div className="space-y-2">
                <label className="block text-xs font-black uppercase tracking-wider text-slate-800 dark:text-slate-100">Select Add-ons</label>
                <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                  {customizingItem.addons.map((addon) => {
                    const isChecked = selectedAddons.some((a) => a.id === addon.id);
                    return (
                      <label
                        key={addon.id}
                        onClick={() => {
                          if (isChecked) {
                            setSelectedAddons(selectedAddons.filter((a) => a.id !== addon.id));
                          } else {
                            setSelectedAddons([...selectedAddons, addon]);
                          }
                        }}
                        className={`p-2.5 rounded-xl border text-xs flex items-center justify-between cursor-pointer transition-all ${
                          isChecked
                            ? 'border-brand-500 bg-emerald-50 dark:bg-emerald-950/80 text-emerald-950 dark:text-emerald-100 font-extrabold shadow-sm ring-2 ring-emerald-500/50'
                            : 'border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800/90 text-slate-900 dark:text-slate-100 font-bold hover:bg-slate-200 dark:hover:bg-slate-700'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <div className={`w-4 h-4 rounded flex items-center justify-center border ${isChecked ? 'bg-emerald-500 border-emerald-500 text-white' : 'border-slate-400 dark:border-slate-500'}`}>
                            {isChecked && <CheckCircle2 className="w-3.5 h-3.5 text-white" />}
                          </div>
                          <span className={`font-black ${isChecked ? 'text-emerald-950 dark:text-emerald-100' : 'text-slate-900 dark:text-white'}`}>{addon.name}</span>
                        </div>
                        <span className={`text-xs font-black ${isChecked ? 'text-emerald-700 dark:text-emerald-300' : 'text-brand-600 dark:text-brand-400'}`}>+₹{addon.price.toFixed(2)}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Quantity Selector & Notes */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <div>
                <label className="block text-xs font-bold mb-1 text-slate-500">Quantity</label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setItemQuantity(Math.max(1, itemQuantity - 1))}
                    className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 font-extrabold text-sm hover:bg-slate-200"
                  >
                    -
                  </button>
                  <span className="font-extrabold text-sm w-8 text-center">{itemQuantity}</span>
                  <button
                    type="button"
                    onClick={() => setItemQuantity(itemQuantity + 1)}
                    className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 font-extrabold text-sm hover:bg-slate-200"
                  >
                    +
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold mb-1 text-slate-500">Item Special Request</label>
                <input
                  type="text"
                  placeholder="e.g. Less sugar, extra crispy"
                  value={itemNotes}
                  onChange={(e) => setItemNotes(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
                />
              </div>
            </div>

            {/* Action Buttons */}
            <div className="pt-3 flex gap-2">
              <button
                type="button"
                onClick={() => setCustomizingItem(null)}
                className="flex-1 py-3 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold text-xs rounded-xl hover:bg-slate-200"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleAddCustomizedToCart}
                className="flex-1 py-3 bg-brand-500 hover:bg-brand-600 text-white font-extrabold text-xs rounded-xl shadow-md shadow-brand-500/20"
              >
                Add To POS Cart (₹{((customizingItem.base_price + (selectedVariant?.price_adjustment || 0) + selectedAddons.reduce((sum, a) => sum + a.price, 0)) * itemQuantity).toFixed(2)})
              </button>
            </div>
          </div>
        )}
      </Modal>

    </div>
  );
};
