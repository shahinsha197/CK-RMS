import React, { useState } from 'react';
import { Bell, Check } from 'lucide-react';
import { Modal } from './Modal';
import { api } from '../services/api';

interface SummonStaffModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultTableNumber?: string;
}

export const SummonStaffModal: React.FC<SummonStaffModalProps> = ({
  isOpen,
  onClose,
  defaultTableNumber = ''
}) => {
  const [tableNumber, setTableNumber] = useState(defaultTableNumber);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSummon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tableNumber.trim()) {
      setErrorMsg('Please enter your table number.');
      return;
    }

    setIsSubmitting(true);
    setErrorMsg('');

    try {
      await api.post('/staff-call', {
        table_number: tableNumber.trim(),
        reason: 'Table Assistance'
      });

      setSuccessMsg(true);
      setTimeout(() => {
        setSuccessMsg(false);
        onClose();
      }, 2000);
    } catch (err: any) {
      setErrorMsg(err.response?.data?.detail || 'Failed to summon staff. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Ring Table Bell" maxWidth="sm">
      {successMsg ? (
        <div className="p-6 text-center space-y-3">
          <div className="w-12 h-12 bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-300 rounded-full flex items-center justify-center mx-auto animate-bounce">
            <Check className="w-6 h-6" />
          </div>
          <h3 className="text-base font-black text-slate-900 dark:text-white">Staff Alerted!</h3>
          <p className="text-xs text-slate-500">
            A staff member has been alerted for Table #{tableNumber}. They will be at your table shortly!
          </p>
        </div>
      ) : (
        <form onSubmit={handleSummon} className="space-y-4">
          {errorMsg && (
            <div className="p-3 bg-red-50 text-red-700 text-xs font-bold rounded-xl border border-red-200">
              {errorMsg}
            </div>
          )}

          <div>
            <label className="block text-xs font-extrabold text-slate-700 dark:text-slate-300 mb-1">
              Table Number *
            </label>
            <input
              type="text"
              value={tableNumber}
              onChange={(e) => setTableNumber(e.target.value)}
              placeholder="e.g. T-04 or 5"
              required
              className="w-full px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-black text-base text-center tracking-wider focus:ring-2 focus:ring-brand-500 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-3.5 bg-brand-500 hover:bg-brand-600 text-white font-black text-xs rounded-xl shadow-lg shadow-brand-500/25 transition-all flex items-center justify-center gap-2 active:scale-95 disabled:opacity-50"
          >
            <Bell className="w-4 h-4 animate-bounce" />
            {isSubmitting ? 'Ringing Bell...' : 'Call Staff'}
          </button>
        </form>
      )}
    </Modal>
  );
};
