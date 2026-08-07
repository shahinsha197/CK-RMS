import React, { useState, useEffect } from 'react';
import { ChefHat, Clock, Bell, BellOff, CheckCircle, Flame, AlertCircle } from 'lucide-react';
import { api } from '../../services/api';
import { wsService } from '../../services/websocket';
import { Order, OrderStatus } from '../../types';

export const KdsPage: React.FC = () => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchKdsOrders();

    // Connect WebSocket on KDS channel
    wsService.connect('kds');

    const unsubNew = wsService.subscribe('NEW_ORDER', (data) => {
      if (soundEnabled) {
        playChime();
      }
      fetchKdsOrders();
    });

    const unsubUpdate = wsService.subscribe('ORDER_STATUS_CHANGED', () => {
      fetchKdsOrders();
    });

    return () => {
      unsubNew();
      unsubUpdate();
    };
  }, [soundEnabled]);

  const fetchKdsOrders = async () => {
    try {
      const res = await api.get('/kds/orders');
      setOrders(res.data);
    } catch (e) {
      console.error("Error fetching KDS orders", e);
    } finally {
      setLoading(false);
    }
  };

  const playChime = () => {
    try {
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5 note
      gain.gain.setValueAtTime(0.3, ctx.currentTime);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.3);
    } catch (e) {
      // Audio context might be restricted before user interaction
    }
  };

  const handleUpdateStatus = async (orderId: number, nextStatus: OrderStatus) => {
    try {
      await api.put(`/orders/${orderId}/status`, { status: nextStatus });
      fetchKdsOrders();
    } catch (e) {
      alert("Failed to update status");
    }
  };

  // Countdown tick state to re-render every second for live pending timers
  const [nowTime, setNowTime] = useState(Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNowTime(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const getPendingSecondsLeft = (pendingExpiresAt?: string) => {
    if (!pendingExpiresAt) return 0;
    const diff = Math.floor((new Date(pendingExpiresAt).getTime() - nowTime) / 1000);
    return diff > 0 ? diff : 0;
  };

  const columns: { status: OrderStatus[]; label: string; bg: string; border: string }[] = [
    { status: ['pending', 'received'], label: 'Pending / New Orders', bg: 'bg-purple-500/10 text-purple-600', border: 'border-purple-500' },
    { status: ['accepted'], label: 'Accepted', bg: 'bg-amber-500/10 text-amber-600', border: 'border-amber-500' },
    { status: ['preparing'], label: 'Preparing', bg: 'bg-blue-500/10 text-blue-600', border: 'border-blue-500' },
    { status: ['ready'], label: 'Ready', bg: 'bg-emerald-500/10 text-emerald-600', border: 'border-emerald-500' },
  ];

  const formatElapsed = (createdAt: string) => {
    const elapsedMins = Math.floor((new Date().getTime() - new Date(createdAt).getTime()) / 60000);
    if (elapsedMins < 1) return 'Just now';
    return `${elapsedMins}m ago`;
  };

  return (
    <div className="p-4 sm:p-6 space-y-6 min-h-[calc(100vh-4rem)]">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 glass-panel p-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-brand-600 to-amber-500 text-white flex items-center justify-center shadow-md">
            <ChefHat className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-slate-900 dark:text-white">
              Kitchen Display System (KDS)
            </h1>
            <p className="text-xs text-slate-500">Live order queue with instant WebSocket updates</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setSoundEnabled(!soundEnabled)}
            className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-2 border transition-all ${
              soundEnabled
                ? 'bg-emerald-50 border-emerald-300 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                : 'bg-slate-100 border-slate-300 text-slate-500 dark:bg-slate-800'
            }`}
          >
            {soundEnabled ? <Bell className="w-4 h-4" /> : <BellOff className="w-4 h-4" />}
            {soundEnabled ? 'Chime Sound ON' : 'Muted'}
          </button>
        </div>
      </div>

      {/* Kanban Grid Columns */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {columns.map((col) => {
          const colOrders = orders.filter((o) => col.status.includes(o.status));

          return (
            <div key={col.label} className="glass-panel p-4 flex flex-col space-y-4 min-h-[500px]">
              
              {/* Column Header */}
              <div className={`p-3 rounded-xl border font-extrabold text-sm flex justify-between items-center ${col.bg} ${col.border}`}>
                <span>{col.label}</span>
                <span className="w-6 h-6 rounded-full bg-white dark:bg-slate-900 text-slate-900 dark:text-white flex items-center justify-center text-xs font-black shadow-sm">
                  {colOrders.length}
                </span>
              </div>

              {/* Order Cards */}
              <div className="space-y-3 flex-1 overflow-y-auto pr-1">
                {colOrders.length === 0 ? (
                  <div className="text-center py-12 text-xs text-slate-400 font-semibold">
                    No orders in this column
                  </div>
                ) : (
                  colOrders.map((order) => {
                    const elapsed = formatElapsed(order.created_at);

                    return (
                      <div
                        key={order.id}
                        className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-4 rounded-2xl shadow-md space-y-3 hover:border-brand-500 transition-all"
                      >
                        {/* Order Header info */}
                        <div className="flex justify-between items-start border-b border-slate-100 dark:border-slate-700 pb-2">
                          <div>
                            <div className="font-black text-sm text-slate-900 dark:text-white">
                              {order.order_number}
                            </div>
                            <div className="text-xs font-bold text-brand-600 dark:text-brand-400">
                              {order.order_type === 'dine_in' ? `🍽️ Table #${order.table_number}` : '🛍️ Takeaway'}
                            </div>
                          </div>

                          <div className="text-right">
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 flex items-center gap-1">
                              <Clock className="w-3 h-3" /> {elapsed}
                            </span>
                          </div>
                        </div>

                        {/* Order Items */}
                        <div className="space-y-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200">
                          {order.items.map((item, idx) => (
                            <div key={idx} className="space-y-0.5">
                              <div className="flex justify-between font-extrabold">
                                <span>{item.quantity}x {item.item_name}</span>
                                {item.variant_name && (
                                  <span className="text-[11px] text-brand-600">({item.variant_name})</span>
                                )}
                              </div>
                              {item.addons && item.addons.length > 0 && (
                                <div className="text-[11px] text-slate-500 pl-3">
                                  + {item.addons.map(a => a.addon_name).join(', ')}
                                </div>
                              )}
                              {item.notes && (
                                <div className="text-[11px] text-amber-600 italic bg-amber-50 dark:bg-amber-950/50 p-1 rounded">
                                  Note: {item.notes}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>

                        {/* Status Change Buttons */}
                        <div className="pt-2 border-t border-slate-100 dark:border-slate-700">
                          {order.status === 'pending' && (() => {
                            const secsLeft = getPendingSecondsLeft(order.pending_expires_at);
                            return (
                              <div className="space-y-1.5">
                                <div className="text-[11px] font-bold text-purple-600 dark:text-purple-400 bg-purple-50 dark:bg-purple-950/40 p-2 rounded-xl text-center border border-purple-200 dark:border-purple-800 flex items-center justify-center gap-1">
                                  <Clock className="w-3.5 h-3.5 animate-pulse" />
                                  <span>{secsLeft > 0 ? `00:${secsLeft.toString().padStart(2, '0')} Countdown` : 'Ready For Acceptance'}</span>
                                </div>
                                <button
                                  disabled={secsLeft > 0}
                                  onClick={() => handleUpdateStatus(order.id, 'accepted')}
                                  className="w-full py-2 bg-amber-500 hover:bg-amber-600 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold text-xs rounded-xl shadow-md transition-all"
                                >
                                  {secsLeft > 0 ? `Accept (Disabled)` : 'Accept Order'}
                                </button>
                              </div>
                            );
                          })()}

                          {order.status === 'received' && (
                            <button
                              onClick={() => handleUpdateStatus(order.id, 'accepted')}
                              className="w-full py-2 bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs rounded-xl shadow-md transition-all"
                            >
                              Accept Order
                            </button>
                          )}

                          {order.status === 'accepted' && (
                            <button
                              onClick={() => handleUpdateStatus(order.id, 'preparing')}
                              className="w-full py-2 bg-blue-500 hover:bg-blue-600 text-white font-bold text-xs rounded-xl shadow-md transition-all flex items-center justify-center gap-1"
                            >
                              <Flame className="w-4 h-4" /> Start Preparing
                            </button>
                          )}

                          {order.status === 'preparing' && (
                            <button
                              onClick={() => handleUpdateStatus(order.id, 'ready')}
                              className="w-full py-2 bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs rounded-xl shadow-md transition-all flex items-center justify-center gap-1"
                            >
                              <CheckCircle className="w-4 h-4" /> Mark as Ready
                            </button>
                          )}

                          {order.status === 'ready' && (
                            <button
                              onClick={() => handleUpdateStatus(order.id, 'completed')}
                              className="w-full py-2 bg-slate-900 dark:bg-slate-700 text-white font-bold text-xs rounded-xl shadow-md transition-all"
                            >
                              Complete & Archive
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

            </div>
          );
        })}
      </div>

    </div>
  );
};
