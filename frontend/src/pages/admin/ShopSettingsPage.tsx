import React, { useState, useEffect } from 'react';
import { Store, FileText, MapPin, Phone, Save, CheckCircle2, AlertCircle } from 'lucide-react';
import { api } from '../../services/api';
import { ShopSettings } from '../../types';

export const ShopSettingsPage: React.FC = () => {
  const [settings, setSettings] = useState<ShopSettings>({
    id: 1,
    shop_name: 'Chaya Kada (CK)',
    tagline: 'Authentic Kerala Cafe & Eatery',
    address: 'Main Road, Mg Kavu, Thrissur, Kerala',
    phone: '+91 98765 43210',
    gstin: '32ABCDE1234F1Z5',
    cgst_percentage: 2.5,
    sgst_percentage: 2.5,
    tax_percentage: 5.0,
    footer_text: 'Thank you for visiting! Nandi / Visit Again',
    updated_at: ''
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      setLoading(true);
      const res = await api.get('/shop-settings');
      setSettings(res.data);
    } catch (e) {
      console.error('Failed to load shop settings', e);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);

    try {
      const res = await api.put('/shop-settings', settings);
      setSettings(res.data);
      setMessage({ type: 'success', text: 'Shop details and GSTIN updated successfully! All future receipts will print with these new details.' });
    } catch (e: any) {
      setMessage({ type: 'error', text: e.response?.data?.detail || 'Failed to update shop details.' });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="p-12 text-center text-slate-400 font-bold text-sm">
        Loading shop configurations...
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 space-y-6 max-w-4xl mx-auto">
      
      {/* Title */}
      <div className="glass-panel p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <Store className="w-6 h-6 text-brand-500" />
            Shop & Thermal Receipt Settings
          </h1>
          <p className="text-xs text-slate-500">
            Admin only configuration: Customize restaurant name, address, GSTIN, and thermal print header/footer details.
          </p>
        </div>
      </div>

      {message && (
        <div className={`p-4 rounded-2xl text-xs font-bold flex items-center gap-2 border ${
          message.type === 'success'
            ? 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-900'
            : 'bg-red-50 text-red-800 border-red-200 dark:bg-red-950/40 dark:text-red-300 dark:border-red-900'
        }`}>
          {message.type === 'success' ? <CheckCircle2 className="w-5 h-5 flex-shrink-0" /> : <AlertCircle className="w-5 h-5 flex-shrink-0" />}
          {message.text}
        </div>
      )}

      {/* Settings Form */}
      <form onSubmit={handleSave} className="glass-panel p-6 space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          
          <div>
            <label className="block text-xs font-extrabold uppercase text-slate-500 mb-1">
              Shop Name (Receipt Title) *
            </label>
            <div className="relative">
              <input
                type="text"
                value={settings.shop_name}
                onChange={(e) => setSettings({ ...settings, shop_name: e.target.value })}
                required
                className="w-full px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-bold text-sm focus:ring-2 focus:ring-brand-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-extrabold uppercase text-slate-500 mb-1">
              GSTIN / Tax Registration No.
            </label>
            <input
              type="text"
              value={settings.gstin || ''}
              onChange={(e) => setSettings({ ...settings, gstin: e.target.value })}
              placeholder="e.g. 32ABCDE1234F1Z5"
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-bold text-sm uppercase focus:ring-2 focus:ring-brand-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-extrabold uppercase text-slate-500 mb-1">
              Shop Tagline / Description
            </label>
            <input
              type="text"
              value={settings.tagline || ''}
              onChange={(e) => setSettings({ ...settings, tagline: e.target.value })}
              placeholder="e.g. Authentic Kerala Cafe & Eatery"
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-semibold text-xs focus:ring-2 focus:ring-brand-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-extrabold uppercase text-slate-500 mb-1">
              CGST (%) *
            </label>
            <input
              type="number"
              step="0.1"
              min="0"
              max="50"
              value={settings.cgst_percentage ?? 2.5}
              onChange={(e) => {
                const val = Number(e.target.value);
                setSettings({
                  ...settings,
                  cgst_percentage: val,
                  tax_percentage: val + (settings.sgst_percentage || 0)
                });
              }}
              required
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-bold text-sm focus:ring-2 focus:ring-brand-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-extrabold uppercase text-slate-500 mb-1">
              SGST (%) *
            </label>
            <input
              type="number"
              step="0.1"
              min="0"
              max="50"
              value={settings.sgst_percentage ?? 2.5}
              onChange={(e) => {
                const val = Number(e.target.value);
                setSettings({
                  ...settings,
                  sgst_percentage: val,
                  tax_percentage: (settings.cgst_percentage || 0) + val
                });
              }}
              required
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-bold text-sm focus:ring-2 focus:ring-brand-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-extrabold uppercase text-slate-500 mb-1">
              Contact Phone Number
            </label>
            <input
              type="text"
              value={settings.phone || ''}
              onChange={(e) => setSettings({ ...settings, phone: e.target.value })}
              placeholder="+91 98765 43210"
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-semibold text-xs focus:ring-2 focus:ring-brand-500 focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-extrabold uppercase text-slate-500 mb-1">
              Shop Address
            </label>
            <textarea
              rows={2}
              value={settings.address || ''}
              onChange={(e) => setSettings({ ...settings, address: e.target.value })}
              placeholder="Full shop address to print on bill..."
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-semibold text-xs focus:ring-2 focus:ring-brand-500 focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-extrabold uppercase text-slate-500 mb-1">
              Receipt Footer Greeting Text
            </label>
            <input
              type="text"
              value={settings.footer_text || ''}
              onChange={(e) => setSettings({ ...settings, footer_text: e.target.value })}
              placeholder="Thank you for visiting! Nandi / Visit Again"
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-semibold text-xs focus:ring-2 focus:ring-brand-500 focus:outline-none"
            />
          </div>

        </div>

        <button
          type="submit"
          disabled={saving}
          className="px-6 py-3 bg-brand-500 hover:bg-brand-600 text-white font-extrabold text-xs rounded-xl shadow-lg shadow-brand-500/20 transition-all flex items-center gap-2 disabled:opacity-50"
        >
          <Save className="w-4 h-4" />
          {saving ? 'Saving Changes...' : 'Save Shop Details'}
        </button>
      </form>

    </div>
  );
};
