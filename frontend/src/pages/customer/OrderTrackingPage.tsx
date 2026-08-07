import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { CheckCircle2, Clock, Utensils, AlertCircle, ArrowLeft, RefreshCw, FileText } from 'lucide-react';
import { api } from '../../services/api';
import { wsService } from '../../services/websocket';
import { Order, OrderStatus } from '../../types';
import { ReceiptModal } from '../../components/ReceiptModal';

export const OrderTrackingPage: React.FC = () => {
  const { order_number } = useParams<{ order_number: string }>();
  const navigate = useNavigate();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showReceiptModal, setShowReceiptModal] = useState(false);

  useEffect(() => {
    fetchOrder();

    // Connect to WebSocket channel for live status sync
    wsService.connect('customer');
    const unsubscribe = wsService.subscribe('ORDER_STATUS_CHANGED', (data: any) => {
      if (order && data.order_id === order.id) {
        setOrder((prev) => prev ? { ...prev, status: data.status as OrderStatus } : null);
      }
    });

    return () => {
      unsubscribe();
    };
  }, [order_number]);

  const fetchOrder = async () => {
    try {
      setLoading(true);
      const res = await api.get(`/orders/by-number/${order_number}`);
      setOrder(res.data);
    } catch (e: any) {
      setError('Order not found or link expired.');
    } finally {
      setLoading(false);
    }
  };

  const [nowTime, setNowTime] = useState(Date.now());
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => setNowTime(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const getPendingSecondsLeft = (pendingExpiresAt?: string) => {
    if (!pendingExpiresAt) return 0;
    const diff = Math.floor((new Date(pendingExpiresAt).getTime() - nowTime) / 1000);
    return diff > 0 ? diff : 0;
  };

  const handleCancelOrder = async () => {
    if (!order) return;
    if (!confirm("Are you sure you want to cancel this order?")) return;
    try {
      setCancelling(true);
      await api.put(`/orders/${order.id}/cancel`);
      fetchOrder();
    } catch (e: any) {
      alert(e.response?.data?.detail || "Failed to cancel order");
    } finally {
      setCancelling(false);
    }
  };

  const statusSteps: { key: OrderStatus; label: string; icon: string }[] = [
    { key: 'pending', label: 'Pending', icon: '⏳' },
    { key: 'received', label: 'Received', icon: '📝' },
    { key: 'accepted', label: 'Accepted', icon: '👍' },
    { key: 'preparing', label: 'Preparing', icon: '🍳' },
    { key: 'ready', label: 'Ready for Pickup', icon: '🔔' },
    { key: 'completed', label: 'Completed', icon: '✨' },
  ];

  const getStepIndex = (status: OrderStatus) => {
    return statusSteps.findIndex(s => s.key === status);
  };

  if (loading) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center text-slate-500 font-bold text-sm">
        Loading live order tracker...
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <AlertCircle className="w-12 h-12 text-red-500 mx-auto" />
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">{error}</h2>
        <button
          onClick={() => navigate('/menu-qr')}
          className="px-6 py-2.5 bg-brand-500 text-white font-bold rounded-xl text-xs"
        >
          Back to Menu
        </button>
      </div>
    );
  }

  const currentIdx = getStepIndex(order.status);

  return (
    <div className="max-w-xl mx-auto px-4 py-8 space-y-6">
      
      {/* Header */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => navigate('/menu-qr')}
          className="p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div className="text-right">
          <div className="text-xs text-slate-400 font-bold uppercase tracking-wider">Live Tracker</div>
          <div className="text-sm font-extrabold text-brand-600 dark:text-brand-400">{order.order_number}</div>
        </div>
      </div>

      {/* Main Status Hero Card */}
      <div className="glass-panel p-6 text-center space-y-4 bg-gradient-to-b from-brand-50/50 to-white dark:from-brand-950/20 dark:to-slate-900 border-brand-200 dark:border-brand-900">
        <div className="inline-flex p-4 rounded-3xl bg-brand-500 text-white shadow-xl shadow-brand-500/30 animate-pulse text-3xl">
          {statusSteps[currentIdx >= 0 ? currentIdx : 0]?.icon}
        </div>

        <div>
          <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white capitalize">
            Order Status: {order.status.replace('_', ' ')}
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            {order.status === 'pending' && 'Order placed! You can modify or cancel your order during the 60-second grace period.'}
            {order.status === 'received' && 'Your order has reached Chaya Kada kitchen!'}
            {order.status === 'accepted' && 'Kitchen accepted your order!'}
            {order.status === 'preparing' && 'Chef is currently preparing your fresh items!'}
            {order.status === 'ready' && (order.order_type === 'dine_in' ? `Ready! Serving now to Table #${order.table_number}` : 'Ready for counter pickup!')}
            {order.status === 'completed' && 'Order complete. Enjoy your meal!'}
            {order.status === 'cancelled' && 'This order has been cancelled.'}
          </p>
        </div>

        {order.status === 'pending' && (() => {
          const secsLeft = getPendingSecondsLeft(order.pending_expires_at);
          return (
            <div className="p-3 bg-purple-50 dark:bg-purple-950/50 border border-purple-200 dark:border-purple-800 rounded-2xl space-y-2">
              <div className="text-xs font-extrabold text-purple-700 dark:text-purple-300 flex items-center justify-center gap-1.5">
                <Clock className="w-4 h-4 animate-spin text-purple-600" />
                <span>60-Second Grace Period: 00:{secsLeft.toString().padStart(2, '0')} Remaining</span>
              </div>
              <p className="text-[11px] text-purple-600 dark:text-purple-400">
                Kitchen will receive your order as soon as the countdown completes.
              </p>
              <button
                disabled={cancelling}
                onClick={handleCancelOrder}
                className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white font-extrabold text-xs rounded-xl shadow-md transition-all"
              >
                {cancelling ? 'Cancelling...' : 'Cancel Order'}
              </button>
            </div>
          );
        })()}

        {/* Progress Tracker Bar */}
        <div className="pt-4 px-2">
          <div className="relative flex justify-between items-center">
            {/* Connecting line */}
            <div className="absolute top-1/2 left-0 right-0 h-1 bg-slate-200 dark:bg-slate-800 -translate-y-1/2 z-0"></div>
            <div
              className="absolute top-1/2 left-0 h-1 bg-brand-500 -translate-y-1/2 z-0 transition-all duration-500"
              style={{ width: `${(Math.max(0, currentIdx) / (statusSteps.length - 1)) * 100}%` }}
            ></div>

            {statusSteps.map((step, idx) => {
              const isPassed = idx <= currentIdx;
              const isCurrent = idx === currentIdx;

              return (
                <div key={step.key} className="relative z-10 flex flex-col items-center gap-1">
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs transition-all ${
                      isCurrent
                        ? 'bg-brand-500 text-white ring-4 ring-brand-100 dark:ring-brand-900 scale-110'
                        : isPassed
                        ? 'bg-brand-500 text-white'
                        : 'bg-slate-200 dark:bg-slate-800 text-slate-400'
                    }`}
                  >
                    {isPassed ? '✓' : idx + 1}
                  </div>
                  <span className={`text-[10px] font-bold ${isCurrent ? 'text-brand-600 dark:text-brand-400' : 'text-slate-400'}`}>
                    {step.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Summary Card */}
      <div className="glass-panel p-5 space-y-3">
        <h3 className="text-xs font-extrabold uppercase text-slate-400">Order Information</h3>
        <div className="text-xs space-y-2 text-slate-700 dark:text-slate-300">
          <div className="flex justify-between">
            <span className="text-slate-500">Order Type:</span>
            <span className="font-bold uppercase">{order.order_type}</span>
          </div>
          {order.table_number && (
            <div className="flex justify-between">
              <span className="text-slate-500">Table Number:</span>
              <span className="font-bold text-brand-600">Table #{order.table_number}</span>
            </div>
          )}
          <div className="flex justify-between">
            <span className="text-slate-500">Total Amount:</span>
            <span className="font-extrabold text-sm">₹{order.final_amount.toFixed(2)}</span>
          </div>
          <div className="flex justify-between items-center pt-1">
            <span className="text-slate-500">Payment Status:</span>
            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
              order.payment_status === 'paid'
                ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                : 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
            }`}>
              {order.payment_status === 'paid' ? 'PAID AT COUNTER' : 'PENDING - PAY AT COUNTER'}
            </span>
          </div>
        </div>

        {order.payment_status !== 'paid' && (
          <div className="p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 rounded-xl text-amber-900 dark:text-amber-200 text-xs space-y-1">
            <div className="font-extrabold flex items-center gap-1">
              <span>💳 Counter Payment Pending</span>
            </div>
            <div className="text-[11px] text-amber-700 dark:text-amber-400">
              Please present Order #{order.order_number} at the cashier counter to complete payment via Cash, Card, or UPI.
            </div>
          </div>
        )}

        <div className="border-t border-slate-100 dark:border-slate-800 pt-3 space-y-2">
          <div className="flex justify-between items-center">
            <div className="text-xs font-bold text-slate-500">Ordered Items:</div>
            <button
              onClick={() => setShowReceiptModal(true)}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-900 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 shadow-sm transition-all"
            >
              <FileText className="w-3.5 h-3.5" /> View & Download Bill
            </button>
          </div>
          {order.items.map((item, idx) => (
            <div key={idx} className="flex justify-between text-xs font-semibold">
              <span>{item.quantity}x {item.item_name} {item.variant_name ? `(${item.variant_name})` : ''}</span>
              <span>₹{item.subtotal.toFixed(2)}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Thermal & PDF Receipt Modal */}
      <ReceiptModal
        isOpen={showReceiptModal}
        onClose={() => setShowReceiptModal(false)}
        order={order}
      />
    </div>
  );
};
