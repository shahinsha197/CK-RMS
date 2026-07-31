import React, { useState, useEffect } from 'react';
import { BarChart3, TrendingUp, DollarSign, ShoppingBag, AlertTriangle, ArrowUpRight, Award, Trash2 } from 'lucide-react';
import { api } from '../../services/api';
import { DashboardReport } from '../../types';

export const ReportsPage: React.FC = () => {
  const [data, setData] = useState<DashboardReport | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const res = await api.get('/reports/dashboard');
      setData(res.data);
    } catch (e) {
      console.error("Error fetching reports dashboard", e);
    } finally {
      setLoading(false);
    }
  };

  if (loading || !data) {
    return (
      <div className="p-12 text-center text-slate-400 font-bold text-sm">
        Computing sales & inventory analytics...
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 space-y-6">
      
      {/* Header */}
      <div className="glass-panel p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900 dark:text-white">Reports & Analytics</h1>
          <p className="text-xs text-slate-500">Real-time revenue, top selling items, payment summaries and wastage</p>
        </div>
        <div className="text-xs font-bold text-slate-400">
          Last Updated: {new Date().toLocaleTimeString()}
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Today's Revenue */}
        <div className="glass-panel p-5 space-y-2 border-l-4 border-l-brand-500">
          <div className="flex justify-between items-center text-slate-400 text-xs font-bold uppercase">
            <span>Today's Sales</span>
            <DollarSign className="w-4 h-4 text-brand-500" />
          </div>
          <div className="text-2xl font-black text-slate-900 dark:text-white">
            ₹{data.today_sales.toFixed(2)}
          </div>
          <div className="text-[11px] text-emerald-600 font-bold flex items-center gap-1">
            <TrendingUp className="w-3.5 h-3.5" /> +14% vs yesterday
          </div>
        </div>

        {/* Weekly Revenue */}
        <div className="glass-panel p-5 space-y-2 border-l-4 border-l-blue-500">
          <div className="flex justify-between items-center text-slate-400 text-xs font-bold uppercase">
            <span>Weekly Sales</span>
            <TrendingUp className="w-4 h-4 text-blue-500" />
          </div>
          <div className="text-2xl font-black text-slate-900 dark:text-white">
            ₹{data.weekly_sales.toFixed(2)}
          </div>
          <div className="text-[11px] text-slate-400 font-semibold">
            Last 7 days total revenue
          </div>
        </div>

        {/* Monthly Revenue */}
        <div className="glass-panel p-5 space-y-2 border-l-4 border-l-purple-500">
          <div className="flex justify-between items-center text-slate-400 text-xs font-bold uppercase">
            <span>Monthly Revenue</span>
            <BarChart3 className="w-4 h-4 text-purple-500" />
          </div>
          <div className="text-2xl font-black text-slate-900 dark:text-white">
            ₹{data.monthly_sales.toFixed(2)}
          </div>
          <div className="text-[11px] text-slate-400 font-semibold">
            30 days rolling total
          </div>
        </div>

        {/* Total Orders Today */}
        <div className="glass-panel p-5 space-y-2 border-l-4 border-l-emerald-500">
          <div className="flex justify-between items-center text-slate-400 text-xs font-bold uppercase">
            <span>Orders Today</span>
            <ShoppingBag className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-black text-slate-900 dark:text-white">
            {data.today_orders_count}
          </div>
          <div className="text-[11px] text-slate-400 font-semibold">
            Avg Order Value: ₹{data.average_order_value.toFixed(2)}
          </div>
        </div>

      </div>

      {/* Analytics Breakdown Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Top Selling Items */}
        <div className="glass-panel p-5 space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
            <Award className="w-5 h-5 text-amber-500" />
            <h2 className="font-extrabold text-sm text-slate-900 dark:text-white">Top Selling Delicacies</h2>
          </div>

          <div className="space-y-3">
            {data.top_selling_items.map((item, idx) => (
              <div key={idx} className="flex items-center justify-between text-xs p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl">
                <div className="flex items-center gap-3">
                  <div className="w-6 h-6 rounded-full bg-brand-500 text-white font-extrabold flex items-center justify-center text-[10px]">
                    #{idx + 1}
                  </div>
                  <span className="font-extrabold text-slate-800 dark:text-slate-200">{item.name}</span>
                </div>
                <span className="font-bold text-brand-600 dark:text-brand-400">{item.quantity} sold</span>
              </div>
            ))}
          </div>
        </div>

        {/* Payment Methods Breakdown */}
        <div className="glass-panel p-5 space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
            <DollarSign className="w-5 h-5 text-emerald-500" />
            <h2 className="font-extrabold text-sm text-slate-900 dark:text-white">Payment Method Distribution</h2>
          </div>

          <div className="space-y-3">
            {data.payment_methods_summary.map((pm, idx) => (
              <div key={idx} className="space-y-1.5">
                <div className="flex justify-between text-xs font-bold">
                  <span className="capitalize">{pm.method}</span>
                  <span>₹{pm.amount.toFixed(2)}</span>
                </div>
                <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-emerald-500 rounded-full"
                    style={{ width: `${Math.min(100, (pm.amount / (data.today_sales || 1)) * 100)}%` }}
                  ></div>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>

      {/* Wastage & Low Stock Summary */}
      <div className="glass-panel p-5 flex flex-col sm:flex-row items-center justify-between gap-4 bg-red-50/40 dark:bg-red-950/20 border border-red-200 dark:border-red-900">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-red-500 text-white flex items-center justify-center">
            <Trash2 className="w-5 h-5" />
          </div>
          <div>
            <div className="font-extrabold text-sm text-red-900 dark:text-red-200">
              Recorded Wastage: {data.total_wastage_count} items
            </div>
            <div className="text-xs text-slate-500">
              Low Stock Alerts Pending: {data.low_stock_items_count} items requiring restock
            </div>
          </div>
        </div>
      </div>

    </div>
  );
};
