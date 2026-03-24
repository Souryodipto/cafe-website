import { Routes, Route, Navigate } from 'react-router-dom';
import { CartProvider } from './context/CartContext';
import ProtectedRoute from './components/shared/ProtectedRoute';
import AdminLogin from './pages/admin/AdminLogin';
import AdminDashboard from './pages/admin/AdminDashboard';
import RestaurantLogin from './pages/restaurant/RestaurantLogin';
import RestaurantDashboard from './pages/restaurant/RestaurantDashboard';
import CustomerMenu from './pages/customer/CustomerMenu';
import OrderConfirmation from './pages/customer/OrderConfirmation';

function App() {
  return (
    <Routes>
      {/* Admin Routes */}
      <Route path="/admin/login" element={<AdminLogin />} />
      <Route path="/admin/*" element={
        <ProtectedRoute role="superadmin">
          <AdminDashboard />
        </ProtectedRoute>
      } />

      {/* Restaurant Routes */}
      <Route path="/restaurant/login" element={<RestaurantLogin />} />
      <Route path="/restaurant/*" element={
        <ProtectedRoute role="restaurant">
          <RestaurantDashboard />
        </ProtectedRoute>
      } />

      {/* Customer Routes (Public) */}
      <Route path="/menu/:slug" element={
        <CartProvider>
          <CustomerMenu />
        </CartProvider>
      } />
      <Route path="/order-confirmation" element={<OrderConfirmation />} />

      {/* Default Redirect */}
      <Route path="/" element={<Navigate to="/admin/login" replace />} />
      <Route path="*" element={
        <div className="min-h-screen flex items-center justify-center bg-slate-900">
          <div className="text-center">
            <h1 className="text-6xl font-bold text-violet-500 mb-4">404</h1>
            <p className="text-slate-400 text-lg">Page not found</p>
          </div>
        </div>
      } />
    </Routes>
  );
}

export default App;
