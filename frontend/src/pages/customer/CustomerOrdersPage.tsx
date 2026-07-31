import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ShoppingBag, Clock, ArrowRight, Utensils, FileText } from 'lucide-react';
import { api } from '../../services/api';
import { Order } from '../../types';
import { ReceiptModal } from '../../components/ReceiptModal';

export const CustomerOrdersPage: React.FC = () => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [showReceiptModal, setShowReceiptModal] = useState(false);

  useEffect(() => {
    fetchMyOrders();
  }, []);

  const fetchMyOrders = async () => {
    try {
      setLoading(true);
      let orderNums: string[] = [];
      try {
        orderNums = JSON.parse(localStorage.getItem('ck_customer_orders') || '[]');
      } catch (e) {
        orderNums = [];
      }
      const params = orderNums.length > 0 ? { order_numbers: orderNums.join(',') } : {};
      const res = await api.get('/orders/my-orders', { params });
      setOrders(res.data);
    } catch (e) {
      console.error("Error fetching my orders", e);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center text-slate-400 font-bold text-sm">
        Loading your order history...
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900 dark:text-white">My Order History</h1>
          <p className="text-xs text-slate-500">View past orders placed at Chaya Kada</p>
        </div>
        <Link
          to="/menu-qr"
          className="px-4 py-2 bg-brand-500 text-white font-bold text-xs rounded-xl shadow-sm"
        >
          New Order
        </Link>
      </div>

      {orders.length === 0 ? (
        <div className="glass-panel p-8 text-center space-y-3">
          <Utensils className="w-12 h-12 text-slate-300 mx-auto" />
          <div className="font-bold text-slate-700 dark:text-slate-200">No orders placed yet</div>
          <div className="text-xs text-slate-400">Place an order from our QR menu to track it here!</div>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((ord) => (
            <div key={ord.id} className="glass-panel p-5 space-y-3 hover:border-brand-500 transition-all">
              <div className="flex justify-between items-start border-b border-slate-100 dark:border-slate-800 pb-2">
                <div>
                  <div className="font-black text-sm text-slate-900 dark:text-white">{ord.order_number}</div>
                  <div className="text-xs text-slate-400">{new Date(ord.created_at).toLocaleString()}</div>
                </div>
                <div className="text-right">
                  <span className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase ${
                    ord.status === 'completed'
                      ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                      : 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
                  }`}>
                    {ord.status.replace('_', ' ')}
                  </span>
                </div>
              </div>

              <div className="space-y-1 text-xs text-slate-700 dark:text-slate-300">
                {ord.items.map((item, i) => (
                  <div key={i} className="flex justify-between font-semibold">
                    <span>{item.quantity}x {item.item_name} {item.variant_name ? `(${item.variant_name})` : ''}</span>
                    <span>₹{item.subtotal.toFixed(2)}</span>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
                <span className="font-extrabold text-sm text-brand-600 dark:text-brand-400">
                  Total: ₹{ord.final_amount.toFixed(2)}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      setSelectedOrder(ord);
                      setShowReceiptModal(true);
                    }}
                    className="px-3 py-1.5 bg-slate-800 hover:bg-slate-900 text-white font-bold text-xs rounded-xl flex items-center gap-1 shadow-sm transition-all"
                  >
                    <FileText className="w-3.5 h-3.5" /> View Bill
                  </button>
                  <Link
                    to={`/order-tracker/${ord.order_number}`}
                    className="px-3 py-1.5 bg-brand-50 hover:bg-brand-100 text-brand-700 font-bold text-xs rounded-xl flex items-center gap-1 transition-all"
                  >
                    Tracker <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Bill Receipt Modal for Customer */}
      <ReceiptModal
        isOpen={showReceiptModal}
        onClose={() => setShowReceiptModal(false)}
        order={selectedOrder}
      />
    </div>
  );
};
