import React, { useState, useEffect } from 'react';
import { 
  Calendar, 
  Search, 
  RefreshCw,
  Eye
} from 'lucide-react';
import { api } from '../../services/api';
import { Order, OrderItem } from '../../types';

export const DailyOrderListPage: React.FC = () => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Filter States
  const [period, setPeriod] = useState<'daily' | 'monthly' | 'yearly'>('daily');
  const [selectedDate, setSelectedDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [selectedMonth, setSelectedMonth] = useState<number>(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear());
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState<string>('');

  // Selected Order Modal State
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  useEffect(() => {
    fetchOrders();
  }, [period, selectedDate, selectedMonth, selectedYear, statusFilter]);

  const fetchOrders = async () => {
    try {
      setLoading(true);
      const params: any = { limit: 1000 };

      if (period === 'daily') {
        if (selectedDate) {
          params.start_date = selectedDate;
          params.end_date = selectedDate;
        }
      } else if (period === 'monthly') {
        params.month = selectedMonth;
        params.year = selectedYear;
      } else if (period === 'yearly') {
        params.year = selectedYear;
      }

      if (statusFilter !== 'all') {
        params.status = statusFilter;
      }

      const res = await api.get('/orders', { params });
      setOrders(res.data);
    } catch (e) {
      console.error("Error fetching order list", e);
    } finally {
      setLoading(false);
    }
  };

  const filteredOrders = orders.filter(ord => {
    if (!searchTerm) return true;
    const term = searchTerm.toLowerCase();
    return (
      ord.order_number.toLowerCase().includes(term) ||
      (ord.table_number && ord.table_number.toString().includes(term)) ||
      ord.order_type.toLowerCase().includes(term)
    );
  });

  // Calculate quick summary metrics for current view
  const totalSales = filteredOrders
    .filter(o => o.status !== 'cancelled')
    .reduce((sum, o) => sum + o.final_amount, 0);

  const completedCount = filteredOrders.filter(o => o.status === 'completed').length;
  const pendingCount = filteredOrders.filter(o => o.status !== 'completed' && o.status !== 'cancelled').length;
  const cancelledCount = filteredOrders.filter(o => o.status === 'cancelled').length;

  const yearsList = Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - i);

  return (
    <div className="p-4 sm:p-6 space-y-6 max-w-7xl mx-auto">
      
      {/* Page Title Header */}
      <div className="glass-panel p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white flex items-center gap-2">
            <Calendar className="w-6 h-6 text-brand-500" />
            Daily Order List
          </h1>
          <p className="text-xs text-slate-500 font-medium mt-0.5">
            View & filter all past restaurant orders by Daily, Monthly, or Yearly breakdown
          </p>
        </div>

        <button
          onClick={fetchOrders}
          className="self-start md:self-auto px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs rounded-xl flex items-center gap-2 transition-all"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh List
        </button>
      </div>

      {/* Filter Toolbar */}
      <div className="glass-panel p-4 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          
          {/* Period Toggle Tabs */}
          <div className="flex items-center p-1 bg-slate-100 dark:bg-slate-800/70 rounded-xl self-start">
            <button
              onClick={() => setPeriod('daily')}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                period === 'daily'
                  ? 'bg-brand-500 text-white shadow-md shadow-brand-500/20'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Daily
            </button>
            <button
              onClick={() => setPeriod('monthly')}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                period === 'monthly'
                  ? 'bg-brand-500 text-white shadow-md shadow-brand-500/20'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Monthly
            </button>
            <button
              onClick={() => setPeriod('yearly')}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                period === 'yearly'
                  ? 'bg-brand-500 text-white shadow-md shadow-brand-500/20'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Yearly
            </button>
          </div>

          {/* Dynamic Date Pickers based on Period */}
          <div className="flex flex-wrap items-center gap-3">
            {period === 'daily' && (
              <div className="flex items-center gap-2">
                <label className="text-xs font-bold text-slate-500">Date:</label>
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-semibold text-slate-800 dark:text-slate-100 focus:outline-none focus:border-brand-500"
                />
              </div>
            )}

            {period === 'monthly' && (
              <>
                <div className="flex items-center gap-2">
                  <label className="text-xs font-bold text-slate-500">Month:</label>
                  <select
                    value={selectedMonth}
                    onChange={(e) => setSelectedMonth(Number(e.target.value))}
                    className="px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-semibold text-slate-800 dark:text-slate-100 focus:outline-none focus:border-brand-500"
                  >
                    {[
                      { num: 1, name: 'January' },
                      { num: 2, name: 'February' },
                      { num: 3, name: 'March' },
                      { num: 4, name: 'April' },
                      { num: 5, name: 'May' },
                      { num: 6, name: 'June' },
                      { num: 7, name: 'July' },
                      { num: 8, name: 'August' },
                      { num: 9, name: 'September' },
                      { num: 10, name: 'October' },
                      { num: 11, name: 'November' },
                      { num: 12, name: 'December' },
                    ].map((m) => (
                      <option key={m.num} value={m.num}>{m.name}</option>
                    ))}
                  </select>
                </div>
                <div className="flex items-center gap-2">
                  <label className="text-xs font-bold text-slate-500">Year:</label>
                  <select
                    value={selectedYear}
                    onChange={(e) => setSelectedYear(Number(e.target.value))}
                    className="px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-semibold text-slate-800 dark:text-slate-100 focus:outline-none focus:border-brand-500"
                  >
                    {yearsList.map((y) => (
                      <option key={y} value={y}>{y}</option>
                    ))}
                  </select>
                </div>
              </>
            )}

            {period === 'yearly' && (
              <div className="flex items-center gap-2">
                <label className="text-xs font-bold text-slate-500">Year:</label>
                <select
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(Number(e.target.value))}
                  className="px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-semibold text-slate-800 dark:text-slate-100 focus:outline-none focus:border-brand-500"
                >
                  {yearsList.map((y) => (
                    <option key={y} value={y}>{y}</option>
                  ))}
                </select>
              </div>
            )}

            {/* Status Filter */}
            <div className="flex items-center gap-2">
              <label className="text-xs font-bold text-slate-500">Status:</label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-semibold text-slate-800 dark:text-slate-100 focus:outline-none focus:border-brand-500"
              >
                <option value="all">All Statuses</option>
                <option value="received">Received</option>
                <option value="accepted">Accepted</option>
                <option value="preparing">Preparing</option>
                <option value="ready">Ready</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
          </div>
        </div>

        {/* Search Input */}
        <div className="relative pt-2">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-5" />
          <input
            type="text"
            placeholder="Search by Order # or Table #..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-semibold text-slate-800 dark:text-slate-100 focus:outline-none focus:border-brand-500"
          />
        </div>
      </div>

      {/* Summary KPI Ribbon */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="glass-panel p-4 space-y-1 border-l-4 border-l-brand-500">
          <div className="text-[11px] font-bold text-slate-400 uppercase">Filtered Revenue</div>
          <div className="text-xl font-black text-slate-900 dark:text-white">₹{totalSales.toFixed(2)}</div>
        </div>
        <div className="glass-panel p-4 space-y-1 border-l-4 border-l-emerald-500">
          <div className="text-[11px] font-bold text-slate-400 uppercase">Completed</div>
          <div className="text-xl font-black text-emerald-600 dark:text-emerald-400">{completedCount} orders</div>
        </div>
        <div className="glass-panel p-4 space-y-1 border-l-4 border-l-amber-500">
          <div className="text-[11px] font-bold text-slate-400 uppercase">Active / In Progress</div>
          <div className="text-xl font-black text-amber-600 dark:text-amber-400">{pendingCount} orders</div>
        </div>
        <div className="glass-panel p-4 space-y-1 border-l-4 border-l-red-500">
          <div className="text-[11px] font-bold text-slate-400 uppercase">Cancelled</div>
          <div className="text-xl font-black text-red-600 dark:text-red-400">{cancelledCount} orders</div>
        </div>
      </div>

      {/* Orders Data Table */}
      <div className="glass-panel overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-slate-400 font-bold text-sm">
            Fetching order records...
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="p-12 text-center text-slate-400 font-medium text-sm space-y-2">
            <div>No orders found for the selected criteria.</div>
            <div className="text-xs text-slate-500">Try adjusting your date range or filter settings.</div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-[11px] font-extrabold uppercase text-slate-400 tracking-wider">
                  <th className="p-3.5 pl-5">Order #</th>
                  <th className="p-3.5">Date & Time</th>
                  <th className="p-3.5">Type / Table</th>
                  <th className="p-3.5">Items Count</th>
                  <th className="p-3.5">Total Amount</th>
                  <th className="p-3.5">Payment</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5 text-right pr-5">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300">
                {filteredOrders.map((ord) => (
                  <tr key={ord.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40 transition-colors">
                    <td className="p-3.5 pl-5 font-black text-slate-900 dark:text-white">
                      {ord.order_number}
                    </td>
                    <td className="p-3.5 text-slate-500">
                      {new Date(ord.created_at).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}
                    </td>
                    <td className="p-3.5">
                      <span className="capitalize font-bold text-slate-800 dark:text-slate-200">
                        {ord.order_type.replace('_', ' ')}
                      </span>
                      {ord.table_number && (
                        <span className="ml-1 text-[11px] text-brand-600 font-extrabold">
                          (T#{ord.table_number})
                        </span>
                      )}
                    </td>
                    <td className="p-3.5 font-bold">
                      {ord.items.reduce((sum: number, item: OrderItem) => sum + item.quantity, 0)} items
                    </td>
                    <td className="p-3.5 font-black text-brand-600 dark:text-brand-400">
                      ₹{ord.final_amount.toFixed(2)}
                    </td>
                    <td className="p-3.5">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                        ord.payment_status === 'paid'
                          ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                          : 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
                      }`}>
                        {ord.payment_status}
                      </span>
                    </td>
                    <td className="p-3.5">
                      <span className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase ${
                        ord.status === 'completed'
                          ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                          : ord.status === 'cancelled'
                          ? 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300'
                          : 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
                      }`}>
                        {ord.status.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="p-3.5 text-right pr-5">
                      <button
                        onClick={() => setSelectedOrder(ord)}
                        className="px-3 py-1.5 bg-brand-50 hover:bg-brand-100 dark:bg-brand-950/60 dark:hover:bg-brand-900 text-brand-600 dark:text-brand-300 font-bold rounded-lg transition-colors flex items-center gap-1.5 ml-auto text-xs"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        Details
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Order Details Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="glass-panel bg-white dark:bg-slate-900 max-w-lg w-full p-6 space-y-4 rounded-2xl shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-start border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <h3 className="text-lg font-black text-slate-900 dark:text-white">
                  Order Details
                </h3>
                <div className="text-xs font-bold text-brand-600">{selectedOrder.order_number}</div>
              </div>
              <button
                onClick={() => setSelectedOrder(null)}
                className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-white rounded-lg"
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <span className="text-slate-400 block">Date & Time</span>
                <span className="font-bold">{new Date(selectedOrder.created_at).toLocaleString()}</span>
              </div>
              <div>
                <span className="text-slate-400 block">Order Type</span>
                <span className="font-bold capitalize">{selectedOrder.order_type.replace('_', ' ')}</span>
              </div>
              <div>
                <span className="text-slate-400 block">Table #</span>
                <span className="font-bold">{selectedOrder.table_number || 'N/A'}</span>
              </div>
              <div>
                <span className="text-slate-400 block">Payment Status</span>
                <span className="font-bold uppercase text-emerald-600">{selectedOrder.payment_status}</span>
              </div>
              <div>
                <span className="text-slate-400 block">Customer Name</span>
                <span className="font-extrabold text-slate-900 dark:text-white">{selectedOrder.customer_name || 'Walk-in Customer'}</span>
              </div>
              <div>
                <span className="text-slate-400 block">Customer Phone</span>
                <span className="font-extrabold text-slate-900 dark:text-white">{selectedOrder.customer_phone || 'N/A'}</span>
              </div>
            </div>

            <div className="space-y-2 border-t border-b border-slate-100 dark:border-slate-800 py-3">
              <div className="text-xs font-extrabold uppercase text-slate-400">Order Items</div>
              {selectedOrder.items.map((item: OrderItem, idx: number) => (
                <div key={idx} className="flex justify-between items-center text-xs font-semibold">
                  <div>
                    <span>{item.quantity}x {item.item_name}</span>
                    {item.variant_name && <span className="text-slate-400 text-[11px] ml-1">({item.variant_name})</span>}
                  </div>
                  <span className="font-bold">₹{item.subtotal.toFixed(2)}</span>
                </div>
              ))}
            </div>

            <div className="space-y-1 text-xs">
              <div className="flex justify-between text-slate-500">
                <span>Subtotal</span>
                <span>₹{selectedOrder.total_amount.toFixed(2)}</span>
              </div>
              {selectedOrder.discount_amount > 0 && (
                <div className="flex justify-between text-emerald-600 font-medium">
                  <span>Discount</span>
                  <span>-₹{selectedOrder.discount_amount.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between text-slate-500">
                <span>CGST</span>
                <span>₹{(selectedOrder.tax_amount / 2).toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-slate-500">
                <span>SGST</span>
                <span>₹{(selectedOrder.tax_amount / 2).toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-sm font-black text-slate-900 dark:text-white pt-2 border-t border-slate-100 dark:border-slate-800">
                <span>Final Total</span>
                <span className="text-brand-600 dark:text-brand-400">₹{selectedOrder.final_amount.toFixed(2)}</span>
              </div>
            </div>

            <button
              onClick={() => setSelectedOrder(null)}
              className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold text-xs rounded-xl transition-colors"
            >
              Close Details
            </button>
          </div>
        </div>
      )}

    </div>
  );
};
