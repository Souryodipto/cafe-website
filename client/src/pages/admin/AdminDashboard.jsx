import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import {
  getAdminDashboard, getRestaurants, createRestaurant, toggleRestaurant,
  deleteRestaurant, resetRestaurantPassword, getAdminOrders, logout
} from '../../api/api';
import { formatCurrency, formatCurrencyShort, formatDateTime } from '../../utils/formatCurrency';
import LoadingSpinner from '../../components/shared/LoadingSpinner';

const AdminDashboard = () => {
  const [activeTab, setActiveTab] = useState('overview');
  const navigate = useNavigate();

  const tabs = [
    { id: 'overview', label: 'Overview', icon: '📊' },
    { id: 'restaurants', label: 'Restaurants', icon: '🏪' },
    { id: 'orders', label: 'Orders', icon: '📋' },
    { id: 'settings', label: 'Settings', icon: '⚙️' }
  ];

  const handleLogout = async () => {
    await logout();
    navigate('/admin/login');
    toast.success('Logged out');
  };

  return (
    <div className="min-h-screen bg-slate-900">
      {/* Sidebar */}
      <div className="fixed left-0 top-0 w-64 h-full bg-slate-950 border-r border-slate-800 z-10 hidden lg:block">
        <div className="p-6">
          <div className="flex items-center gap-3 mb-8">
            <div className="w-10 h-10 bg-gradient-to-br from-violet-600 to-pink-500 rounded-xl flex items-center justify-center">
              <span className="text-lg">🍽️</span>
            </div>
            <div>
              <h1 className="text-white font-bold">QR Dine</h1>
              <p className="text-xs text-slate-500">Super Admin</p>
            </div>
          </div>
          <nav className="space-y-2">
            {tabs.map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-left transition-all ${
                  activeTab === tab.id
                    ? 'bg-violet-600/20 text-violet-400 border border-violet-500/30'
                    : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <span>{tab.icon}</span>
                <span className="font-medium">{tab.label}</span>
              </button>
            ))}
          </nav>
        </div>
        <div className="absolute bottom-6 left-6 right-6">
          <button onClick={handleLogout} className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-slate-400 hover:bg-red-500/10 hover:text-red-400 transition-all">
            <span>🚪</span>
            <span className="font-medium">Logout</span>
          </button>
        </div>
      </div>

      {/* Mobile Header */}
      <div className="lg:hidden flex items-center justify-between p-4 bg-slate-950 border-b border-slate-800 sticky top-0 z-10">
        <h1 className="text-white font-bold flex items-center gap-2">
          <span className="text-lg">🍽️</span> QR Dine Admin
        </h1>
        <div className="flex gap-1">
          {tabs.map(tab => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)}
              className={`px-3 py-2 rounded-lg text-xs font-medium transition-all ${
                activeTab === tab.id ? 'bg-violet-600 text-white' : 'text-slate-400 hover:bg-slate-800'
              }`}>
              {tab.icon}
            </button>
          ))}
          <button onClick={handleLogout} className="px-3 py-2 rounded-lg text-xs text-slate-400 hover:bg-red-500/10">🚪</button>
        </div>
      </div>

      {/* Content */}
      <div className="lg:ml-64 p-6">
        <AnimatePresence mode="wait">
          {activeTab === 'overview' && <OverviewTab key="overview" />}
          {activeTab === 'restaurants' && <RestaurantsTab key="restaurants" />}
          {activeTab === 'orders' && <OrdersTab key="orders" />}
          {activeTab === 'settings' && <SettingsTab key="settings" />}
        </AnimatePresence>
      </div>
    </div>
  );
};

// ====== OVERVIEW TAB ======
const OverviewTab = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getAdminDashboard()
      .then(res => setData(res.data))
      .catch(() => toast.error('Failed to load dashboard'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner size="lg" text="Loading dashboard..." />;
  if (!data) return null;

  const stats = [
    { label: 'Total Restaurants', value: data.totalRestaurants, icon: '🏪', color: 'violet' },
    { label: 'Active', value: data.activeRestaurants, icon: '✅', color: 'emerald' },
    { label: 'Total Orders', value: data.orderStats.total, icon: '📦', color: 'blue' },
    { label: 'Total Revenue', value: formatCurrencyShort(data.totalRevenue), icon: '💰', color: 'amber' },
    { label: 'Today Orders', value: data.orderStats.today, icon: '📋', color: 'pink' },
    { label: 'This Week', value: data.orderStats.thisWeek, icon: '📅', color: 'teal' }
  ];

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <h2 className="text-2xl font-bold text-white mb-6">Dashboard Overview</h2>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-8">
        {stats.map((stat, i) => (
          <motion.div key={i} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
            className="glass rounded-2xl p-4 text-center">
            <div className="text-2xl mb-2">{stat.icon}</div>
            <div className="text-2xl font-bold text-white">{stat.value}</div>
            <div className="text-xs text-slate-400 mt-1">{stat.label}</div>
          </motion.div>
        ))}
      </div>

      {/* Per-Restaurant Revenue */}
      {data.perRestaurantRevenue.length > 0 && (
        <div className="glass rounded-2xl p-6 mb-8">
          <h3 className="text-lg font-semibold text-white mb-4">Revenue by Restaurant</h3>
          <div className="space-y-3">
            {data.perRestaurantRevenue.map((r, i) => (
              <div key={i} className="flex items-center justify-between py-2 border-b border-slate-700/50 last:border-0">
                <div>
                  <p className="font-medium text-white">{r.name}</p>
                  <p className="text-xs text-slate-400">{r.orders} orders</p>
                </div>
                <p className="font-semibold text-emerald-400">{formatCurrency(r.revenue)}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recent Orders */}
      <div className="glass rounded-2xl p-6">
        <h3 className="text-lg font-semibold text-white mb-4">Recent Orders</h3>
        <div className="space-y-3">
          {data.recentOrders.map((order, i) => (
            <div key={i} className="flex items-center justify-between py-2 border-b border-slate-700/50 last:border-0">
              <div>
                <p className="font-medium text-white">#{order.orderNumber} — {order.customerName}</p>
                <p className="text-xs text-slate-400">{order.restaurantId?.name} · {order.tableName}</p>
              </div>
              <div className="text-right">
                <p className="font-semibold text-white">{formatCurrency(order.totalAmount)}</p>
                <p className="text-xs text-slate-400">{formatDateTime(order.createdAt)}</p>
              </div>
            </div>
          ))}
          {data.recentOrders.length === 0 && <p className="text-slate-500 text-center py-4">No orders yet</p>}
        </div>
      </div>
    </motion.div>
  );
};

// ====== RESTAURANTS TAB ======
const RestaurantsTab = () => {
  const [restaurants, setRestaurants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [showCredentials, setShowCredentials] = useState(null);
  const [search, setSearch] = useState('');

  const loadRestaurants = () => {
    setLoading(true);
    getRestaurants({ search })
      .then(res => setRestaurants(res.data.restaurants))
      .catch(() => toast.error('Failed to load'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { loadRestaurants(); }, [search]);

  const handleCreate = async (formData) => {
    try {
      const res = await createRestaurant(formData);
      toast.success('Restaurant created!');
      setShowCredentials(res.data.credentials);
      setShowCreateForm(false);
      loadRestaurants();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create');
    }
  };

  const handleToggle = async (id) => {
    await toggleRestaurant(id);
    loadRestaurants();
  };

  const handleDelete = async (id) => {
    if (confirm('Are you sure? This will soft-delete the restaurant.')) {
      await deleteRestaurant(id);
      toast.success('Restaurant deleted');
      loadRestaurants();
    }
  };

  const handleResetPassword = async (id) => {
    const res = await resetRestaurantPassword(id);
    setShowCredentials({ password: res.data.newPassword });
    toast.success('Password reset');
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
        <h2 className="text-2xl font-bold text-white">Restaurants</h2>
        <div className="flex gap-3 w-full sm:w-auto">
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search..."
            className="flex-1 sm:w-64 px-4 py-2 bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-violet-500 text-sm" />
          <button onClick={() => setShowCreateForm(true)}
            className="px-4 py-2 bg-violet-600 text-white rounded-xl hover:bg-violet-700 transition-all font-medium text-sm whitespace-nowrap">
            + Add New
          </button>
        </div>
      </div>

      {/* Credentials Modal */}
      {showCredentials && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
            className="glass rounded-2xl p-6 max-w-md w-full">
            <h3 className="text-lg font-bold text-white mb-4">🔑 Login Credentials</h3>
            <p className="text-sm text-slate-400 mb-4">Save these credentials — password is shown only once!</p>
            {showCredentials.email && (
              <div className="mb-3">
                <p className="text-xs text-slate-500">Email</p>
                <p className="text-white font-mono bg-slate-800 px-3 py-2 rounded-lg">{showCredentials.email}</p>
              </div>
            )}
            <div className="mb-4">
              <p className="text-xs text-slate-500">Password</p>
              <p className="text-emerald-400 font-mono bg-slate-800 px-3 py-2 rounded-lg">{showCredentials.password}</p>
            </div>
            <button onClick={() => setShowCredentials(null)}
              className="w-full py-2 bg-violet-600 text-white rounded-xl hover:bg-violet-700 transition-all">
              Got it, Close
            </button>
          </motion.div>
        </div>
      )}

      {/* Create Form Modal */}
      {showCreateForm && <CreateRestaurantModal onClose={() => setShowCreateForm(false)} onCreate={handleCreate} />}

      {loading ? <LoadingSpinner /> : (
        <div className="grid gap-4">
          {restaurants.map((r) => (
            <motion.div key={r._id} layout className="glass rounded-2xl p-5">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-violet-600/30 to-pink-600/30 flex items-center justify-center text-xl shrink-0">
                    {r.logo ? <img src={r.logo} alt="" className="w-full h-full rounded-xl object-cover" /> : '🏪'}
                  </div>
                  <div>
                    <h3 className="text-white font-semibold">{r.name}</h3>
                    <p className="text-sm text-slate-400">{r.city} · {r.cuisineTags?.join(', ')}</p>
                    <p className="text-xs text-slate-500">{r.email}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className={`px-3 py-1 rounded-full text-xs font-medium ${r.isActive ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400'}`}>
                    {r.isActive ? 'Active' : 'Inactive'}
                  </span>
                  <span className="text-xs text-slate-400">{r.totalOrders || 0} orders</span>
                  <span className="text-xs text-emerald-400">{formatCurrency(r.totalRevenue || 0)}</span>
                </div>
              </div>
              <div className="flex flex-wrap gap-2 mt-4 pt-4 border-t border-slate-700/50">
                <button onClick={() => handleToggle(r._id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${r.isActive ? 'bg-amber-500/20 text-amber-400 hover:bg-amber-500/30' : 'bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30'}`}>
                  {r.isActive ? '⚠️ Deactivate' : '✅ Activate'}
                </button>
                <button onClick={() => handleResetPassword(r._id)}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium bg-blue-500/20 text-blue-400 hover:bg-blue-500/30 transition-all">
                  🔑 Reset Password
                </button>
                <button onClick={() => handleDelete(r._id)}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium bg-red-500/20 text-red-400 hover:bg-red-500/30 transition-all">
                  🗑 Delete
                </button>
              </div>
            </motion.div>
          ))}
          {restaurants.length === 0 && (
            <div className="glass rounded-2xl p-12 text-center">
              <p className="text-4xl mb-3">🏪</p>
              <p className="text-slate-400">No restaurants yet. Click "Add New" to create one.</p>
            </div>
          )}
        </div>
      )}
    </motion.div>
  );
};

// Create Restaurant Modal
const CreateRestaurantModal = ({ onClose, onCreate }) => {
  const [form, setForm] = useState({ name: '', ownerName: '', email: '', phone: '', city: '', cuisineTags: '' });

  const handleSubmit = (e) => {
    e.preventDefault();
    onCreate({ ...form, cuisineTags: form.cuisineTags.split(',').map(t => t.trim()).filter(Boolean) });
  };

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
      <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
        className="glass rounded-2xl p-6 max-w-lg w-full max-h-[90vh] overflow-y-auto">
        <h3 className="text-xl font-bold text-white mb-4">Create New Restaurant</h3>
        <form onSubmit={handleSubmit} className="space-y-4">
          {[
            { key: 'name', label: 'Restaurant Name', required: true },
            { key: 'ownerName', label: 'Owner Name', required: true },
            { key: 'email', label: 'Email', type: 'email', required: true },
            { key: 'phone', label: 'Phone' },
            { key: 'city', label: 'City' },
            { key: 'cuisineTags', label: 'Cuisine Tags (comma-separated)', placeholder: 'Indian, Italian, Cafe' },
          ].map(field => (
            <div key={field.key}>
              <label className="block text-sm font-medium text-slate-300 mb-1">{field.label}</label>
              <input type={field.type || 'text'} value={form[field.key]}
                onChange={e => setForm({ ...form, [field.key]: e.target.value })}
                placeholder={field.placeholder || field.label}
                required={field.required}
                className="w-full px-4 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-violet-500 text-sm" />
            </div>
          ))}
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose}
              className="flex-1 py-2.5 bg-slate-700 text-white rounded-xl hover:bg-slate-600 transition-all">Cancel</button>
            <button type="submit"
              className="flex-1 py-2.5 bg-violet-600 text-white rounded-xl hover:bg-violet-700 transition-all font-medium">Create</button>
          </div>
        </form>
      </motion.div>
    </div>
  );
};

// ====== ORDERS TAB ======
const OrdersTab = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ status: '', paymentStatus: '' });

  useEffect(() => {
    setLoading(true);
    getAdminOrders(filters)
      .then(res => setOrders(res.data.orders))
      .catch(() => toast.error('Failed to load orders'))
      .finally(() => setLoading(false));
  }, [filters]);

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <h2 className="text-2xl font-bold text-white mb-6">All Orders (Read-Only)</h2>
      <div className="flex gap-3 mb-6 flex-wrap">
        <select value={filters.status} onChange={e => setFilters({ ...filters, status: e.target.value })}
          className="px-4 py-2 bg-slate-800 border border-slate-700 rounded-xl text-white text-sm focus:outline-none focus:ring-2 focus:ring-violet-500">
          <option value="">All Statuses</option>
          <option value="new">🟡 New</option>
          <option value="preparing">🔵 Preparing</option>
          <option value="ready">🟢 Ready</option>
          <option value="completed">✅ Completed</option>
        </select>
        <select value={filters.paymentStatus} onChange={e => setFilters({ ...filters, paymentStatus: e.target.value })}
          className="px-4 py-2 bg-slate-800 border border-slate-700 rounded-xl text-white text-sm focus:outline-none focus:ring-2 focus:ring-violet-500">
          <option value="">All Payments</option>
          <option value="paid">Paid</option>
          <option value="pending">Pending</option>
          <option value="failed">Failed</option>
        </select>
      </div>

      {loading ? <LoadingSpinner /> : (
        <div className="space-y-3">
          {orders.map(order => (
            <div key={order._id} className="glass rounded-2xl p-4">
              <div className="flex items-center justify-between mb-2">
                <div>
                  <span className="text-white font-semibold">#{order.orderNumber}</span>
                  <span className="text-slate-400 text-sm ml-2">{order.restaurantId?.name}</span>
                </div>
                <span className="text-sm font-semibold text-emerald-400">{formatCurrency(order.totalAmount)}</span>
              </div>
              <div className="flex flex-wrap gap-2 text-xs text-slate-400">
                <span>🪑 {order.tableName}</span>
                <span>👤 {order.customerName}</span>
                <span>🕐 {formatDateTime(order.createdAt)}</span>
                <span className={`px-2 py-0.5 rounded-full ${order.paymentStatus === 'paid' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-amber-500/20 text-amber-400'}`}>
                  {order.paymentStatus}
                </span>
              </div>
            </div>
          ))}
          {orders.length === 0 && <p className="text-slate-500 text-center py-12">No orders found</p>}
        </div>
      )}
    </motion.div>
  );
};

// ====== SETTINGS TAB ======
const SettingsTab = () => {
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <h2 className="text-2xl font-bold text-white mb-6">Platform Settings</h2>
      <div className="glass rounded-2xl p-6 max-w-lg">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">Platform Fee %</label>
            <p className="text-2xl font-bold text-violet-400">{process.env.PLATFORM_FEE_PERCENT || '5'}%</p>
            <p className="text-xs text-slate-500 mt-1">Configured via PLATFORM_FEE_PERCENT in .env</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">Platform Name</label>
            <p className="text-lg text-white">QR Dine</p>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export default AdminDashboard;
