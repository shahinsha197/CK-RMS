import React, { useState } from 'react';
import { Link, useNavigate, NavLink } from 'react-router-dom';
import {
  ShoppingBag, Sun, Moon, LogOut, Coffee, User as UserIcon, History, UserPlus, Menu, X,
  Calculator, ChefHat, Calendar, UtensilsCrossed, Boxes, Users, BarChart3, Store, QrCode, Tag as TagIcon
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useCartStore } from '../store/useCartStore';

export const Navbar: React.FC = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const cartItems = useCartStore((state) => state.items);
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const totalCartCount = cartItems.reduce((acc, item) => acc + item.quantity, 0);

  const navItems = [
    { label: 'Customer Menu', path: '/menu-qr', icon: QrCode, roles: ['customer'] },
    { label: 'My Profile', path: '/profile', icon: UserIcon, roles: ['customer'] },
    { label: 'Counter POS', path: '/pos', icon: Calculator, roles: ['admin', 'manager', 'supervisor', 'cashier'] },
    { label: 'Kitchen KDS', path: '/kds', icon: ChefHat, roles: ['admin', 'manager', 'supervisor', 'kitchen'] },
    { label: 'Daily Order List', path: '/admin/orders', icon: Calendar, roles: ['admin', 'manager', 'supervisor', 'cashier', 'kitchen'] },
    { label: 'Menu Items', path: '/admin/menu', icon: UtensilsCrossed, roles: ['admin', 'manager'] },
    { label: 'Inventory', path: '/admin/inventory', icon: Boxes, roles: ['admin', 'manager', 'supervisor'] },
    { label: 'Staff Management', path: '/admin/staff', icon: Users, roles: ['admin', 'manager'] },
    { label: 'Coupons & Discounts', path: '/admin/coupons', icon: TagIcon, roles: ['admin', 'manager'] },
    { label: 'Reports & Analytics', path: '/admin/reports', icon: BarChart3, roles: ['admin', 'manager', 'supervisor'] },
    { label: 'Shop Settings', path: '/admin/settings', icon: Store, roles: ['admin'] },
  ];

  return (
    <header className="sticky top-0 z-40 w-full glass-panel border-b border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        
        {/* Left Mobile Menu Toggle & Brand Logo */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {isAuthenticated && (
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="xl:hidden p-2 rounded-xl text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              title="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          )}

          <Link
            to={
              !isAuthenticated
                ? '/login'
                : user?.role_name === 'customer'
                ? '/menu-qr'
                : user?.role_name === 'kitchen'
                ? '/kds'
                : user?.role_name === 'cashier'
                ? '/pos'
                : '/admin/reports'
            }
            className="flex items-center gap-2 sm:gap-2.5 group shrink-0"
          >
            <img 
              src="/logo.png" 
              alt="Chaya Kada Logo" 
              className="w-9 h-9 sm:w-11 sm:h-11 object-contain drop-shadow-md group-hover:scale-105 transition-transform shrink-0" 
            />
            <div className="flex flex-col justify-center min-w-0">
              <span className="font-black text-base sm:text-xl tracking-tight text-brand-500 dark:text-emerald-400 whitespace-nowrap leading-none">
                Chaya Kada
              </span>
              <span className="text-[10px] sm:text-xs font-bold text-amber-600 dark:text-amber-400 whitespace-nowrap mt-0.5 leading-none">
                CK RMS
              </span>
            </div>
          </Link>
        </div>


        {/* Right Nav Actions */}
        <div className="flex items-center gap-2 sm:gap-4">
          
          {/* Orders Link */}
          {isAuthenticated && (
            <Link
              to={user?.role_name === 'customer' ? '/my-orders' : '/admin/orders'}
              className="p-2.5 rounded-xl text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors flex items-center gap-1.5 text-xs font-bold"
              title={user?.role_name === 'customer' ? 'My Orders' : 'Daily Order List'}
            >
              <History className="w-5 h-5 text-brand-600" />
              <span className="hidden sm:inline">
                {user?.role_name === 'customer' ? 'My Orders' : 'Daily Order List'}
              </span>
            </Link>
          )}

          {/* Customer Cart Quick Button - Only for Customers */}
          {user?.role_name === 'customer' && (
            <Link
              to="/cart"
              className="relative p-2.5 rounded-xl text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              title="View Cart"
            >
              <ShoppingBag className="w-5 h-5" />
              {totalCartCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-brand-500 text-white font-bold text-xs w-5 h-5 rounded-full flex items-center justify-center animate-bounce shadow-md">
                  {totalCartCount}
                </span>
              )}
            </Link>
          )}

          {/* Dark / Light Mode Toggle */}
          <button
            onClick={toggleTheme}
            className="p-2.5 rounded-xl text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            title="Toggle theme"
          >
            {isDark ? <Sun className="w-5 h-5 text-amber-400" /> : <Moon className="w-5 h-5 text-slate-600" />}
          </button>

          {/* User Profile / Auth State */}
          {isAuthenticated && user ? (
            <div className="flex items-center gap-2 border-l border-slate-200 dark:border-slate-800 pl-2 sm:pl-4">
              <div className="hidden md:block text-right">
                <div className="text-sm font-semibold text-slate-800 dark:text-slate-100 leading-tight">
                  {user.full_name}
                </div>
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-brand-600 dark:text-brand-400">
                  {user.role_name}
                </div>
              </div>

              <button
                onClick={() => {
                  logout();
                  navigate('/login');
                }}
                className="p-2 rounded-xl text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/50 transition-colors"
                title="Logout"
              >
                <LogOut className="w-5 h-5" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                to="/register"
                className="px-3 py-2 text-xs font-bold text-brand-600 dark:text-brand-400 hover:bg-brand-50 dark:hover:bg-brand-950/50 rounded-xl transition-all flex items-center gap-1"
              >
                <UserPlus className="w-4 h-4" />
                <span className="hidden sm:inline">Sign Up</span>
              </Link>

              <Link
                to="/login"
                className="px-4 py-2 text-xs font-bold text-white bg-brand-500 hover:bg-brand-600 rounded-xl transition-all shadow-md shadow-brand-500/20 flex items-center gap-1.5"
              >
                <UserIcon className="w-4 h-4" />
                Login
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* Mobile & Tablet Slide-Out Drawer Navigation */}
      {mobileMenuOpen && user && (
        <div className="xl:hidden border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 p-4 space-y-3 animate-fade-in shadow-2xl">

          <div className="flex items-center justify-between px-2 pb-2 border-b border-slate-100 dark:border-slate-800">
            <div>
              <div className="text-sm font-black text-slate-900 dark:text-white">{user.full_name}</div>
              <div className="text-xs font-bold uppercase text-brand-600 dark:text-brand-400">{user.role_name} role</div>
            </div>
          </div>
          <nav className="space-y-1">
            {navItems.map((item) => {
              if (!item.roles.includes(user.role_name)) return null;
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-extrabold transition-all ${
                      isActive
                        ? 'bg-brand-500 text-white shadow-md'
                        : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`
                  }
                >
                  <Icon className="w-5 h-5" />
                  {item.label}
                </NavLink>
              );
            })}
          </nav>
        </div>
      )}
    </header>
  );
};
