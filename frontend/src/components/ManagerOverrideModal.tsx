import React, { useState } from 'react';
import { ShieldAlert, KeyRound, CheckCircle } from 'lucide-react';
import { Modal } from './Modal';
import { api } from '../services/api';

interface ManagerOverrideModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  reason: string;
}

export const ManagerOverrideModal: React.FC<ManagerOverrideModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  reason,
}) => {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      await api.post('/orders/manager-override', {
        manager_code_or_password: pin,
        reason: reason,
        override_type: 'manager_action',
      });
      onSuccess();
      setPin('');
      onClose();
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Manager authorization failed');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Manager Override Required" maxWidth="sm">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex items-center gap-3 p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/50 rounded-xl text-amber-800 dark:text-amber-200 text-xs">
          <ShieldAlert className="w-5 h-5 flex-shrink-0 text-amber-600" />
          <div>
            <div className="font-bold">Action Requires Approval</div>
            <div>{reason}</div>
          </div>
        </div>

        {error && (
          <div className="p-3 bg-red-50 text-red-600 dark:bg-red-950/40 text-xs font-semibold rounded-xl border border-red-200">
            {error}
          </div>
        )}

        <div>
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
            Enter Manager PIN / Password (Default: 1234 or manager123)
          </label>
          <div className="relative">
            <input
              type="password"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              placeholder="••••••••"
              required
              className="w-full px-4 py-2.5 pl-10 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:outline-none"
            />
            <KeyRound className="w-5 h-5 text-slate-400 absolute left-3 top-3" />
          </div>
        </div>

        <div className="flex gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-2.5 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 rounded-xl font-semibold text-sm hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isLoading}
            className="flex-1 py-2.5 bg-brand-500 hover:bg-brand-600 text-white rounded-xl font-semibold text-sm transition-all shadow-md shadow-brand-500/20 disabled:opacity-50"
          >
            {isLoading ? 'Verifying...' : 'Authorize Action'}
          </button>
        </div>
      </form>
    </Modal>
  );
};
