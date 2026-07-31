import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Coffee, Lock, Mail, ArrowRight } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';

export const LoginPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const res = await api.post('/auth/login', { email: email.trim(), password: password.trim() });
      login(res.data.access_token, res.data.user);
      
      const role = res.data.user.role_name;
      if (role === 'kitchen') navigate('/kds');
      else if (role === 'cashier') navigate('/pos');
      else if (role === 'customer') navigate('/menu-qr');
      else navigate('/admin/reports');
    } catch (err: any) {
      console.error("Login request failed:", err);
      const detail = err.response?.data?.detail;
      if (typeof detail === 'string') {
        setError(detail);
      } else if (Array.isArray(detail) && detail.length > 0) {
        setError(detail[0].msg || 'Invalid credentials format');
      } else if (err.code === 'ECONNABORTED' || err.message?.includes('Network Error')) {
        setError('Cannot connect to backend server. Please verify backend is running on http://localhost:8000');
      } else {
        setError(err.message || 'Invalid email/username or password');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-6">
        
        {/* Header */}
        <div className="text-center space-y-2">
          <div className="inline-flex p-4 bg-brand-500/10 dark:bg-brand-950/40 rounded-3xl border-2 border-brand-gold/40 shadow-2xl shadow-brand-500/10 mb-2">
            <img src="/logo.png" alt="Chaya Kada Logo" className="w-32 h-32 object-contain drop-shadow-lg" />
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
            System & User Login
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Enter your credentials to access Chaya Kada RMS
          </p>
        </div>

        {/* Secure Login Form */}
        <div className="glass-panel p-6 sm:p-8">
          <form onSubmit={handleLogin} className="space-y-4">
            {error && (
              <div className="p-3 bg-red-50 text-red-600 dark:bg-red-950/50 dark:text-red-300 rounded-xl text-xs font-semibold border border-red-200 dark:border-red-900">
                {error}
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                Email / Username
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@chayakada.com"
                  required
                  className="w-full px-4 py-3 pl-10 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:outline-none text-sm"
                />
                <Mail className="w-5 h-5 text-slate-400 absolute left-3 top-3.5" />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                Password
              </label>
              <div className="relative">
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  className="w-full px-4 py-3 pl-10 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:outline-none text-sm"
                />
                <Lock className="w-5 h-5 text-slate-400 absolute left-3 top-3.5" />
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3.5 bg-brand-500 hover:bg-brand-600 text-white rounded-xl font-bold text-sm transition-all shadow-lg shadow-brand-500/25 flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {isLoading ? 'Authenticating...' : 'Sign In'}
              {!isLoading && <ArrowRight className="w-4 h-4" />}
            </button>
          </form>
        </div>

        <div className="text-center text-xs text-slate-500">
          Don't have an account yet?{' '}
          <Link to="/register" className="font-bold text-brand-600 hover:underline">
            Create Customer Account
          </Link>
        </div>

      </div>
    </div>
  );
};
