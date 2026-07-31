import React, { useState, useEffect } from 'react';
import { Boxes, AlertTriangle, RefreshCw, Layers, CheckCircle2, XCircle, Trash2 } from 'lucide-react';
import { api } from '../../services/api';
import { LiveInventory, StockInventory } from '../../types';
import { Modal } from '../../components/Modal';

export const InventoryPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'type1' | 'type2'>('type1');
  const [liveItems, setLiveItems] = useState<LiveInventory[]>([]);
  const [stockItems, setStockItems] = useState<StockInventory[]>([]);
  const [loading, setLoading] = useState(true);

  // Log Wastage Modal
  const [showWastageModal, setShowWastageModal] = useState(false);
  const [selectedStockItem, setSelectedStockItem] = useState<StockInventory | null>(null);
  const [wastageQty, setWastageQty] = useState(1);
  const [wastageReason, setWastageReason] = useState('Expired / Spoiled');

  useEffect(() => {
    fetchInventory();
  }, []);

  const fetchInventory = async () => {
    try {
      setLoading(true);
      const [liveRes, stockRes] = await Promise.all([
        api.get('/inventory/live'),
        api.get('/inventory/stock')
      ]);
      setLiveItems(liveRes.data);
      setStockItems(stockRes.data);
    } catch (e) {
      console.error("Error fetching inventory", e);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleLiveStock = async (menuItemId: number, currentStatus: boolean) => {
    try {
      await api.put('/inventory/live/toggle', {
        menu_item_id: menuItemId,
        is_in_stock: !currentStatus
      });
      fetchInventory();
    } catch (e) {
      alert("Failed to toggle live stock status");
    }
  };

  // Edit Stock Modal
  const [showUpdateStockModal, setShowUpdateStockModal] = useState(false);
  const [editingStockItem, setEditingStockItem] = useState<StockInventory | null>(null);
  const [newCurrentStock, setNewCurrentStock] = useState(0);
  const [newOpeningStock, setNewOpeningStock] = useState(0);
  const [newMinimumStock, setNewMinimumStock] = useState(5);

  const handleOpenUpdateStock = (item: StockInventory) => {
    setEditingStockItem(item);
    setNewCurrentStock(item.current_stock);
    setNewOpeningStock(item.opening_stock);
    setNewMinimumStock(item.minimum_stock);
    setShowUpdateStockModal(true);
  };

  const handleSaveStockUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStockItem) return;

    try {
      await api.put('/inventory/stock/update', {
        menu_item_id: editingStockItem.menu_item_id,
        current_stock: Number(newCurrentStock),
        opening_stock: Number(newOpeningStock),
        minimum_stock: Number(newMinimumStock)
      });
      setShowUpdateStockModal(false);
      fetchInventory();
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to update stock quantity');
    }
  };

  const handleOpenWastage = (item: StockInventory) => {
    setSelectedStockItem(item);
    setWastageQty(1);
    setWastageReason('Expired / Damaged');
    setShowWastageModal(true);
  };

  const handleRecordWastage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStockItem) return;

    try {
      await api.post('/inventory/stock/wastage', {
        menu_item_id: selectedStockItem.menu_item_id,
        quantity: Number(wastageQty),
        reason: wastageReason
      });
      setShowWastageModal(false);
      fetchInventory();
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to record wastage');
    }
  };

  return (
    <div className="p-4 sm:p-6 space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 glass-panel p-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-purple-600 text-white flex items-center justify-center shadow-md">
            <Boxes className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-slate-900 dark:text-white">
              Dual Inventory Management
            </h1>
            <p className="text-xs text-slate-500">Live Prep Stock (Type 1) & Prepared Stock Tracking (Type 2)</p>
          </div>
        </div>

        {/* Tab Selector */}
        <div className="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
          <button
            onClick={() => setActiveTab('type1')}
            className={`px-4 py-2 rounded-lg text-xs font-extrabold transition-all ${
              activeTab === 'type1'
                ? 'bg-white dark:bg-slate-900 text-brand-600 dark:text-brand-400 shadow-sm'
                : 'text-slate-500'
            }`}
          >
            Type 1: Live Preparation
          </button>

          <button
            onClick={() => setActiveTab('type2')}
            className={`px-4 py-2 rounded-lg text-xs font-extrabold transition-all ${
              activeTab === 'type2'
                ? 'bg-white dark:bg-slate-900 text-brand-600 dark:text-brand-400 shadow-sm'
                : 'text-slate-500'
            }`}
          >
            Type 2: Prepared Stock
          </button>
        </div>
      </div>

      {/* TYPE 1: LIVE PREPARATION INVENTORY */}
      {activeTab === 'type1' && (
        <div className="glass-panel p-6 space-y-4">
          <div className="bg-brand-50 dark:bg-brand-950/30 p-4 rounded-xl border border-brand-200 dark:border-brand-900 text-xs text-slate-600 dark:text-slate-300">
            <strong className="text-brand-900 dark:text-brand-200">How Type 1 Inventory Works:</strong> Items like Tea, Coffee, Juices & Sandwiches do not have explicit quantity numbers. Simply toggle <strong>In Stock / Out Of Stock</strong>. When marked Out of Stock, the item is instantly hidden from customer QR ordering.
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {liveItems.map((item) => (
              <div
                key={item.id}
                className={`p-4 rounded-2xl border flex items-center justify-between transition-all ${
                  item.is_in_stock
                    ? 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                    : 'bg-red-50/50 dark:bg-red-950/20 border-red-200'
                }`}
              >
                <div>
                  <div className="font-extrabold text-sm text-slate-900 dark:text-white">
                    {item.item_name}
                  </div>
                  <div className="text-[10px] text-slate-400">
                    Updated: {new Date(item.last_updated).toLocaleTimeString()}
                  </div>
                </div>

                <button
                  onClick={() => handleToggleLiveStock(item.menu_item_id, item.is_in_stock)}
                  className={`px-4 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 shadow-sm transition-all ${
                    item.is_in_stock
                      ? 'bg-emerald-500 hover:bg-emerald-600 text-white'
                      : 'bg-red-500 hover:bg-red-600 text-white'
                  }`}
                >
                  {item.is_in_stock ? (
                    <>
                      <CheckCircle2 className="w-4 h-4" /> In Stock
                    </>
                  ) : (
                    <>
                      <XCircle className="w-4 h-4" /> Out Of Stock
                    </>
                  )}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TYPE 2: PREPARED STOCK INVENTORY */}
      {activeTab === 'type2' && (
        <div className="glass-panel overflow-hidden space-y-4">
          <div className="p-4 bg-purple-50 dark:bg-purple-950/30 border-b border-purple-200 dark:border-purple-900 text-xs text-slate-600 dark:text-slate-300">
            <strong className="text-purple-900 dark:text-purple-200">How Type 2 Inventory Works:</strong> Items like Puffs, Samosas, Brownies & Cold Drinks track opening stock, sales, remaining stock, and minimum limits. Quantities are automatically deducted upon order completion.
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-100/50 dark:bg-slate-800/50 text-slate-400 text-[11px] font-extrabold uppercase border-b border-slate-200 dark:border-slate-800">
                  <th className="p-4">Prepared Item</th>
                  <th className="p-4">Opening Stock</th>
                  <th className="p-4">Sold</th>
                  <th className="p-4">Wastage</th>
                  <th className="p-4">Current Stock</th>
                  <th className="p-4">Status</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs font-semibold">
                {stockItems.map((item) => {
                  const isLow = item.current_stock <= item.minimum_stock;

                  return (
                    <tr key={item.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                      <td className="p-4 font-extrabold text-slate-900 dark:text-white">
                        {item.item_name}
                      </td>
                      <td className="p-4 text-slate-500">{item.opening_stock} {item.unit}</td>
                      <td className="p-4 text-emerald-600 font-bold">{item.sold_quantity} {item.unit}</td>
                      <td className="p-4 text-red-500 font-bold">{item.wastage_quantity} {item.unit}</td>
                      <td className="p-4 font-black text-sm">
                        <span className={isLow ? 'text-red-500' : 'text-slate-900 dark:text-white'}>
                          {item.current_stock} {item.unit}
                        </span>
                      </td>
                      <td className="p-4">
                        {isLow ? (
                          <span className="px-2.5 py-1 bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300 font-extrabold text-[10px] rounded-full flex items-center gap-1 w-fit">
                            <AlertTriangle className="w-3 h-3" /> LOW STOCK
                          </span>
                        ) : (
                          <span className="px-2.5 py-1 bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 font-extrabold text-[10px] rounded-full w-fit block">
                            SUFFICIENT
                          </span>
                        )}
                      </td>
                      <td className="p-4 text-right flex items-center justify-end gap-2">
                        <button
                          onClick={() => handleOpenUpdateStock(item)}
                          className="px-3 py-1.5 bg-brand-50 hover:bg-brand-100 text-brand-600 dark:bg-brand-950/50 rounded-xl font-bold text-xs"
                        >
                          Update Stock
                        </button>
                        <button
                          onClick={() => handleOpenWastage(item)}
                          className="px-3 py-1.5 bg-red-50 text-red-600 hover:bg-red-100 dark:bg-red-950/40 rounded-xl font-bold text-xs"
                        >
                          Log Wastage
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Record Wastage Modal */}
      {selectedStockItem && (
        <Modal
          isOpen={showWastageModal}
          onClose={() => setShowWastageModal(false)}
          title={`Log Wastage for ${selectedStockItem.item_name}`}
          maxWidth="sm"
        >
          <form onSubmit={handleRecordWastage} className="space-y-4">
            <div>
              <label className="block text-xs font-bold mb-1">Wastage Quantity (Max: {selectedStockItem.current_stock})</label>
              <input
                type="number"
                min="1"
                max={selectedStockItem.current_stock}
                value={wastageQty}
                onChange={(e) => setWastageQty(Number(e.target.value))}
                required
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold"
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">Reason for Wastage</label>
              <select
                value={wastageReason}
                onChange={(e) => setWastageReason(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold"
              >
                <option value="Expired / Spoiled">Expired / Spoiled</option>
                <option value="Dropped / Broken">Dropped / Broken</option>
                <option value="Overcooked / Burnt">Overcooked / Burnt</option>
                <option value="Quality Rejection">Quality Rejection</option>
              </select>
            </div>

            <button type="submit" className="w-full py-3 bg-red-500 text-white font-bold text-xs rounded-xl shadow-md">
              Record Wastage
            </button>
          </form>
        </Modal>
      )}

      {/* Edit Stock Quantity Modal */}
      {editingStockItem && (
        <Modal
          isOpen={showUpdateStockModal}
          onClose={() => setShowUpdateStockModal(false)}
          title={`Update Prepared Stock: ${editingStockItem.item_name}`}
          maxWidth="sm"
        >
          <form onSubmit={handleSaveStockUpdate} className="space-y-4">
            <div>
              <label className="block text-xs font-bold mb-1">Current Stock Available ({editingStockItem.unit}) *</label>
              <input
                type="number"
                min="0"
                value={newCurrentStock}
                onChange={(e) => setNewCurrentStock(Number(e.target.value))}
                required
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold"
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">Opening Stock ({editingStockItem.unit})</label>
              <input
                type="number"
                min="0"
                value={newOpeningStock}
                onChange={(e) => setNewOpeningStock(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold"
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">Minimum Alert Threshold ({editingStockItem.unit})</label>
              <input
                type="number"
                min="1"
                value={newMinimumStock}
                onChange={(e) => setNewMinimumStock(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold"
              />
            </div>

            <button type="submit" className="w-full py-3 bg-brand-500 hover:bg-brand-600 text-white font-bold text-xs rounded-xl shadow-md">
              Save Stock Quantity
            </button>
          </form>
        </Modal>
      )}

    </div>
  );
};
