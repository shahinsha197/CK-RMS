import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Trash2, ShoppingBag, ArrowLeft, CheckCircle2, AlertCircle, Tag, UserCheck } from 'lucide-react';
import { useCartStore } from '../../store/useCartStore';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';

export const CartPage: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const {
    items,
    orderType,
    tableNumber,
    notes,
    setOrderType,
    setTableNumber,
    setNotes,
    removeItem,
    updateQuantity,
    clearCart,
    getTotalSubtotal
  } = useCartStore();

  const [customerName, setCustomerName] = useState(user?.full_name || '');
  const [customerPhone, setCustomerPhone] = useState('');
  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState('');
  const [discountAmount, setDiscountAmount] = useState(0);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (user?.full_name && !customerName) {
      setCustomerName(user.full_name);
    }
  }, [user]);

  const subtotal = getTotalSubtotal();

  const handleApplyCoupon = async () => {
    if (!couponCode.trim()) {
      setError('Please enter a coupon code');
      handleRemoveCoupon();
      return;
    }
    setError('');
    try {
      const res = await api.post(`/coupons/validate/${couponCode.trim().toUpperCase()}?order_amount=${subtotal}`);
      setDiscountAmount(res.data.discount_amount);
      setAppliedCoupon(res.data.code);
      setError('');
    } catch (err: any) {
      handleRemoveCoupon();
      setError(err.response?.data?.detail || 'Invalid or expired coupon code');
    }
  };

  const handleRemoveCoupon = () => {
    setCouponCode('');
    setAppliedCoupon('');
    setDiscountAmount(0);
  };

  const itemDiscountRatio = subtotal > 0 ? Math.max(0, subtotal - discountAmount) / subtotal : 1;
  let totalCgst = 0;
  let totalSgst = 0;

  items.forEach((entry) => {
    const base = entry.menuItem.base_price;
    const varAdj = entry.selectedVariant ? entry.selectedVariant.price_adjustment : 0;
    const addTot = entry.selectedAddons.reduce((sum, a) => sum + a.price, 0);
    const itemSubtotal = (base + varAdj + addTot) * entry.quantity;
    const discountedSubtotal = itemSubtotal * itemDiscountRatio;

    const cgstRate = entry.menuItem.cgst_rate ?? 2.5;
    const sgstRate = entry.menuItem.sgst_rate ?? 2.5;

    totalCgst += discountedSubtotal * (cgstRate / 100);
    totalSgst += discountedSubtotal * (sgstRate / 100);
  });

  const tax = totalCgst + totalSgst;
  const finalTotal = Math.max(0, subtotal - discountAmount + tax);


  const handlePlaceOrder = async () => {
    setError('');

    if (items.length === 0) {
      setError('Your cart is empty');
      return;
    }

    if (orderType === 'dine_in' && !tableNumber.trim()) {
      setError('Table Number is mandatory for Dine-In orders! Please specify your table.');
      return;
    }

    setIsSubmitting(true);

    try {
      const orderPayload = {
        order_type: orderType,
        table_number: orderType === 'dine_in' ? tableNumber : null,
        customer_name: customerName.trim() || null,
        customer_phone: customerPhone.trim() || null,
        coupon_code: appliedCoupon || null,
        discount_amount: discountAmount,
        notes: notes,
        items: items.map((item) => ({
          menu_item_id: item.menuItem.id,
          variant_id: item.selectedVariant?.id || null,
          quantity: item.quantity,
          notes: item.notes || null,
          addons: item.selectedAddons.map((a) => ({ addon_id: a.id })),
        })),
      };

      const res = await api.post('/orders', orderPayload);
      clearCart();

      try {
        const existing: string[] = JSON.parse(localStorage.getItem('ck_customer_orders') || '[]');
        if (!existing.includes(res.data.order_number)) {
          existing.unshift(res.data.order_number);
          localStorage.setItem('ck_customer_orders', JSON.stringify(existing));
        }
      } catch (e) {
        console.error('Failed saving order to local storage', e);
      }

      navigate(`/order-tracker/${res.data.order_number}`);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to place order. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <div className="w-16 h-16 rounded-2xl bg-brand-50 dark:bg-brand-950/50 text-brand-500 flex items-center justify-center mx-auto">
          <ShoppingBag className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">Your Cart is Empty</h2>
        <p className="text-xs text-slate-500">Explore our delicious Kerala tea and snack menu!</p>
        <Link
          to="/menu-qr"
          className="inline-flex items-center gap-2 px-6 py-3 bg-brand-500 text-white font-bold text-xs rounded-xl shadow-md hover:bg-brand-600 transition-all"
        >
          <ArrowLeft className="w-4 h-4" /> Browse Menu
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-6 space-y-6 pb-28">
      
      {/* Top Header */}
      <div className="flex items-center gap-3">
        <button
          onClick={() => navigate(-1)}
          className="p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-xl font-extrabold text-slate-900 dark:text-white">Order Checkout</h1>
          <p className="text-xs text-slate-500">Review your order details before submitting</p>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 rounded-2xl text-red-600 dark:text-red-300 text-xs font-bold flex items-center gap-2">
          <AlertCircle className="w-5 h-5 flex-shrink-0" />
          {error}
        </div>
      )}

      {/* Order Type Toggle */}
      <div className="glass-panel p-4 space-y-3">
        <label className="block text-xs font-extrabold uppercase text-slate-400">Order Option:</label>
        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={() => setOrderType('dine_in')}
            className={`p-3.5 rounded-xl border text-xs font-extrabold flex flex-col items-center gap-1 transition-all ${
              orderType === 'dine_in'
                ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-900 dark:text-brand-200 shadow-sm'
                : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
            }`}
          >
            <span className="text-sm">🍽️ Dine In</span>
            <span className="text-[11px] font-normal text-slate-500">Table Service Required</span>
          </button>
          
          <button
            onClick={() => setOrderType('takeaway')}
            className={`p-3.5 rounded-xl border text-xs font-extrabold flex flex-col items-center gap-1 transition-all ${
              orderType === 'takeaway'
                ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-900 dark:text-brand-200 shadow-sm'
                : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
            }`}
          >
            <span className="text-sm">🛍️ Takeaway</span>
            <span className="text-[11px] font-normal text-slate-500">Counter Pickup</span>
          </button>
        </div>

        {/* Table Number Field (Mandatory if Dine-In) */}
        {orderType === 'dine_in' && (
          <div className="pt-2">
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Table Number <span className="text-red-500">* (Mandatory)</span>
            </label>
            <input
              type="text"
              value={tableNumber}
              onChange={(e) => setTableNumber(e.target.value)}
              placeholder="e.g. T-04 or 5"
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-bold text-sm focus:ring-2 focus:ring-brand-500 focus:outline-none"
            />
          </div>
        )}

        {/* Customer Contact Details (Auto-filled from User Profile) */}
        <div className="pt-2 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1 flex items-center justify-between">
              <span>Customer Name</span>
              {user?.full_name && (
                <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-extrabold flex items-center gap-0.5">
                  <UserCheck className="w-3 h-3" /> Auto-filled
                </span>
              )}
            </label>
            <input
              type="text"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Your Full Name"
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-semibold text-xs focus:ring-2 focus:ring-brand-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Mobile Number <span className="text-[10px] text-slate-400 font-normal">(Optional)</span>
            </label>
            <input
              type="text"
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
              placeholder="+91 9876543210"
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-semibold text-xs focus:ring-2 focus:ring-brand-500 focus:outline-none"
            />
          </div>
        </div>

        {/* Counter Payment Notice */}
        <div className="p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 rounded-xl text-amber-900 dark:text-amber-200 text-xs space-y-1">
          <div className="font-extrabold flex items-center gap-1.5 text-amber-800 dark:text-amber-300">
            <span>💵 Pay at Counter</span>
          </div>
          <div className="text-[11px] text-amber-700 dark:text-amber-400">
            Online payment is disabled. Please present your order number and pay directly at the cash counter (Cash/Card/UPI).
          </div>
        </div>
      </div>

      {/* Cart Items List */}
      <div className="glass-panel p-4 space-y-4">
        <h3 className="text-xs font-extrabold uppercase text-slate-400">Order Items:</h3>
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {items.map((item, idx) => {
            const basePrice = item.menuItem.base_price;
            const varAdj = item.selectedVariant ? item.selectedVariant.price_adjustment : 0;
            const addonsTot = item.selectedAddons.reduce((sum, a) => sum + a.price, 0);
            const unitTot = basePrice + varAdj + addonsTot;
            const itemSubtotal = unitTot * item.quantity;

            return (
              <div key={idx} className="py-3 flex items-center justify-between gap-3">
                <div className="space-y-0.5 flex-1">
                  <div className="font-extrabold text-sm text-slate-900 dark:text-white">
                    {item.menuItem.name}
                  </div>
                  {item.selectedVariant && (
                    <div className="text-xs font-semibold text-brand-600 dark:text-brand-400">
                      Option: {item.selectedVariant.name}
                    </div>
                  )}
                  {item.selectedAddons.length > 0 && (
                    <div className="text-[11px] text-slate-500">
                      Addons: {item.selectedAddons.map((a) => a.name).join(', ')}
                    </div>
                  )}
                  {item.notes && (
                    <div className="text-[11px] text-slate-400 italic">
                      Note: {item.notes}
                    </div>
                  )}
                  <div className="text-xs font-extrabold text-slate-600 dark:text-slate-300 pt-1">
                    ₹{unitTot.toFixed(2)} x {item.quantity} = ₹{itemSubtotal.toFixed(2)}
                  </div>
                </div>

                {/* Quantity Buttons */}
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-2 bg-slate-100 dark:bg-slate-800 p-1 rounded-lg">
                    <button
                      onClick={() => updateQuantity(idx, item.quantity - 1)}
                      className="w-7 h-7 rounded bg-white dark:bg-slate-700 font-extrabold text-xs shadow-sm"
                    >
                      -
                    </button>
                    <span className="font-extrabold text-xs w-4 text-center">{item.quantity}</span>
                    <button
                      onClick={() => updateQuantity(idx, item.quantity + 1)}
                      className="w-7 h-7 rounded bg-white dark:bg-slate-700 font-extrabold text-xs shadow-sm"
                    >
                      +
                    </button>
                  </div>
                  
                  <button
                    onClick={() => removeItem(idx)}
                    className="p-1.5 text-slate-400 hover:text-red-500 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Coupon Code Section */}
      <div className="glass-panel p-4 space-y-3">
        <label className="block text-xs font-extrabold uppercase text-slate-400">Have a Coupon?</label>
        <div className="flex gap-2">
          <input
            type="text"
            value={couponCode}
            onChange={(e) => {
              const val = e.target.value;
              setCouponCode(val);
              if (!val.trim() && appliedCoupon) {
                handleRemoveCoupon();
              }
            }}
            placeholder="Try CHAYA10 or CK20"
            className="flex-1 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white uppercase font-bold text-xs focus:ring-2 focus:ring-brand-500 focus:outline-none"
          />
          {appliedCoupon ? (
            <button
              type="button"
              onClick={handleRemoveCoupon}
              className="px-4 py-2.5 bg-red-100 dark:bg-red-950 text-red-600 dark:text-red-300 font-bold text-xs rounded-xl hover:bg-red-200 transition-colors"
            >
              Remove
            </button>
          ) : (
            <button
              type="button"
              onClick={handleApplyCoupon}
              className="px-4 py-2.5 bg-slate-900 dark:bg-slate-700 text-white font-bold text-xs rounded-xl hover:bg-slate-800 transition-colors"
            >
              Apply
            </button>
          )}
        </div>
        {appliedCoupon && (
          <div className="text-xs text-emerald-600 font-bold flex items-center justify-between">
            <span className="flex items-center gap-1">
              <Tag className="w-3.5 h-3.5" /> Coupon '{appliedCoupon}' applied successfully!
            </span>
            <button
              type="button"
              onClick={handleRemoveCoupon}
              className="text-red-500 underline text-[11px]"
            >
              Remove Coupon
            </button>
          </div>
        )}
      </div>

      {/* Bill Summary */}
      <div className="glass-panel p-5 space-y-2.5 text-xs font-semibold">
        <div className="flex justify-between text-slate-600 dark:text-slate-400">
          <span>Items Subtotal:</span>
          <span>₹{subtotal.toFixed(2)}</span>
        </div>
        {discountAmount > 0 && (
          <div className="flex justify-between text-emerald-600 dark:text-emerald-400 font-bold">
            <span>Discount ({appliedCoupon}):</span>
            <span>-₹{discountAmount.toFixed(2)}</span>
          </div>
        )}
        <div className="flex justify-between text-emerald-600 dark:text-emerald-400 font-bold">
          <span>CGST (Itemized):</span>
          <span>₹{totalCgst.toFixed(2)}</span>
        </div>
        <div className="flex justify-between text-emerald-600 dark:text-emerald-400 font-bold">
          <span>SGST (Itemized):</span>
          <span>₹{totalSgst.toFixed(2)}</span>
        </div>

        <div className="border-t border-slate-200 dark:border-slate-800 pt-2 flex justify-between text-base font-extrabold text-slate-900 dark:text-white">
          <span>Total Payable:</span>
          <span className="text-brand-600 dark:text-brand-400">₹{finalTotal.toFixed(2)}</span>
        </div>
      </div>

      {/* Submit Button */}
      <button
        onClick={handlePlaceOrder}
        disabled={isSubmitting}
        className="w-full py-4 bg-brand-500 hover:bg-brand-600 text-white font-extrabold text-base rounded-2xl transition-all shadow-xl shadow-brand-500/25 flex items-center justify-center gap-2 disabled:opacity-50"
      >
        {isSubmitting ? 'Sending Order to Kitchen...' : `Place Order (Pay at Counter) • ₹${finalTotal.toFixed(2)}`}
      </button>

    </div>
  );
};
