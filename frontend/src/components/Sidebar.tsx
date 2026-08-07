import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Calculator,
  ChefHat,
  UtensilsCrossed,
  Boxes,
  Users,
  BarChart3,
  QrCode,
  Calendar,
  Store,
  Tag as TagIcon,
  User as UserIcon
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const Sidebar: React.FC = () => {
  const { user, hasRole } = useAuth();

  if (!user) return null;

  const navItems = [
    { label: 'Customer Menu', path: '/menu-qr', icon: QrCode, roles: ['customer'] },
    { label: 'My Profile', path: '/profile', icon: UserIcon, roles: ['customer'] },
    { label: 'Counter POS', path: '/pos', icon: Calculator, roles: ['admin', 'manager', 'supervisor', 'cashier'] },
    { label: 'Kitchen KDS', path: '/kds', icon: ChefHat, roles: ['admin', 'manager', 'supervisor', 'kitchen'] },
    { label: 'Daily Order List', path: '/admin/orders', icon: Calendar, roles: ['admin', 'manager', 'supervisor', 'cashier', 'kitchen'] },
    { label: 'Menu Items', path: '/admin/menu', icon: UtensilsCrossed, roles: ['admin', 'manager'] },
    { label: 'Inventory', path: '/admin/inventory', icon: Boxes, roles: ['admin', 'manager', 'supervisor'] },
    { label: 'Staff Management', path: '/admin/staff', icon: Users, roles: ['admin', 'manager'] },
    { label: 'User Management', path: '/admin/users', icon: UserIcon, roles: ['admin', 'manager'] },
    { label: 'Coupons & Discounts', path: '/admin/coupons', icon: TagIcon, roles: ['admin', 'manager'] },
    { label: 'Reports & Analytics', path: '/admin/reports', icon: BarChart3, roles: ['admin', 'manager', 'supervisor'] },
    { label: 'Shop Settings', path: '/admin/settings', icon: Store, roles: ['admin'] },
  ];

  return (
    <aside className="hidden xl:flex w-64 glass-panel border-r border-slate-200 dark:border-slate-800 p-4 sticky top-16 h-[calc(100vh-4rem)] flex-col justify-between flex-shrink-0 z-30">

      <div className="space-y-4 overflow-y-auto pr-1 flex-1">
        <div className="px-3 py-2 text-xs font-extrabold uppercase tracking-wider text-slate-400 dark:text-slate-500 sticky top-0 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md z-10">
          Management System
        </div>
        <nav className="space-y-1.5">
          {navItems.map((item) => {
            const isAllowed = item.roles.includes(user.role_name);
            if (!isAllowed) return null;

            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                    isActive
                      ? 'bg-brand-500 text-white shadow-md shadow-brand-500/20 font-bold'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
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

      <div className="pt-3 mt-auto">
        <div className="p-3 bg-brand-50 dark:bg-brand-950/40 border border-brand-100 dark:border-brand-900/50 rounded-xl text-xs text-brand-900 dark:text-brand-200">
          <div className="font-bold mb-0.5">Chaya Kada (CK)</div>
          <div className="text-slate-500 dark:text-slate-400">Station Active: Counter #1</div>
        </div>
      </div>
    </aside>
  );
};
