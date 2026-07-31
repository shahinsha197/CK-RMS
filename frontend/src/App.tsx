import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { Navbar } from './components/Navbar';
import { Sidebar } from './components/Sidebar';
import { CustomerMenu } from './pages/customer/CustomerMenu';
import { CartPage } from './pages/customer/CartPage';
import { OrderTrackingPage } from './pages/customer/OrderTrackingPage';
import { CustomerOrdersPage } from './pages/customer/CustomerOrdersPage';
import { CustomerProfilePage } from './pages/customer/CustomerProfilePage';
import { PosPage } from './pages/pos/PosPage';
import { KdsPage } from './pages/kds/KdsPage';
import { MenuManagementPage } from './pages/menu/MenuManagementPage';
import { InventoryPage } from './pages/inventory/InventoryPage';
import { StaffManagementPage } from './pages/staff/StaffManagementPage';
import { CustomerUserManagementPage } from './pages/users/CustomerUserManagementPage';
import { ReportsPage } from './pages/reports/ReportsPage';
import { DailyOrderListPage } from './pages/orders/DailyOrderListPage';
import { ShopSettingsPage } from './pages/admin/ShopSettingsPage';
import { CouponManagementPage } from './pages/admin/CouponManagementPage';
import { LoginPage } from './pages/auth/LoginPage';
import { RegisterPage } from './pages/auth/RegisterPage';
import { Unauthorized } from './pages/Unauthorized';
import { RoleName } from './types';

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles: RoleName[];
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children, allowedRoles }) => {
  const { isAuthenticated, isLoading, hasRole } = useAuth();

  if (isLoading) {
    return <div className="p-12 text-center text-slate-400 font-bold">Verifying authentication session...</div>;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (!hasRole(allowedRoles)) {
    return <Navigate to="/unauthorized" replace />;
  }

  return <>{children}</>;
};

const MainLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated } = useAuth();

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <div className="flex-1 flex">
        {isAuthenticated && <Sidebar />}
        <main className="flex-1 overflow-x-hidden">{children}</main>
      </div>
    </div>
  );
};

export const App: React.FC = () => {
  const ALL_ROLES: RoleName[] = ['customer', 'admin', 'manager', 'cashier', 'kitchen'];

  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <MainLayout>
            <Routes>
              {/* Public Auth Routes */}
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/unauthorized" element={<Unauthorized />} />

              {/* Mandatory Login Protected Routes for Customers */}
              <Route
                path="/"
                element={
                  <ProtectedRoute allowedRoles={['customer']}>
                    <CustomerMenu />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/menu-qr"
                element={
                  <ProtectedRoute allowedRoles={['customer']}>
                    <CustomerMenu />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/cart"
                element={
                  <ProtectedRoute allowedRoles={['customer']}>
                    <CartPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/order-tracker/:order_number"
                element={
                  <ProtectedRoute allowedRoles={['customer']}>
                    <OrderTrackingPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/my-orders"
                element={
                  <ProtectedRoute allowedRoles={['customer']}>
                    <CustomerOrdersPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/profile"
                element={
                  <ProtectedRoute allowedRoles={['customer']}>
                    <CustomerProfilePage />
                  </ProtectedRoute>
                }
              />

              {/* Mandatory Login Protected Staff & Admin Routes */}
              <Route
                path="/pos"
                element={
                  <ProtectedRoute allowedRoles={['admin', 'manager', 'cashier']}>
                    <PosPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/kds"
                element={
                  <ProtectedRoute allowedRoles={['admin', 'manager', 'kitchen']}>
                    <KdsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/menu"
                element={
                  <ProtectedRoute allowedRoles={['admin', 'manager']}>
                    <MenuManagementPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/inventory"
                element={
                  <ProtectedRoute allowedRoles={['admin', 'manager']}>
                    <InventoryPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/staff"
                element={
                  <ProtectedRoute allowedRoles={['admin', 'manager']}>
                    <StaffManagementPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/users"
                element={
                  <ProtectedRoute allowedRoles={['admin', 'manager']}>
                    <CustomerUserManagementPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/reports"
                element={
                  <ProtectedRoute allowedRoles={['admin', 'manager']}>
                    <ReportsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/coupons"
                element={
                  <ProtectedRoute allowedRoles={['admin', 'manager']}>
                    <CouponManagementPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/settings"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <ShopSettingsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/orders"
                element={
                  <ProtectedRoute allowedRoles={['admin', 'manager', 'cashier', 'kitchen']}>
                    <DailyOrderListPage />
                  </ProtectedRoute>
                }
              />
              
              <Route path="*" element={<Navigate to="/login" replace />} />
            </Routes>
          </MainLayout>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
};
