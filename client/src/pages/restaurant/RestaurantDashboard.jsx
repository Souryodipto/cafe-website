import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import { QRCodeSVG } from 'qrcode.react';
import {
  getProfile, updateProfile, uploadLogo, uploadCover, changePassword,
  getCategories, createCategory, updateCategory, toggleCategory, deleteCategory, reorderCategories,
  getAllMenuItems, createMenuItem, updateMenuItem, toggleMenuItem, deleteMenuItem,
  getTables, createTable, createTablesBulk, updateTable, toggleTable, deleteTable, regenerateQR,
  deactivateAllTables, activateAllTables,
  getLiveOrders, updateOrderStatus, getOrderStats,
  getAnalytics, logout
} from '../../api/api';
import { formatCurrency, getDietIcon, getStatusEmoji, getStatusColor, formatDateTime, formatTime } from '../../utils/formatCurrency';
import { useSocket } from '../../hooks/useSocket';
import LoadingSpinner from '../../components/shared/LoadingSpinner';

const RestaurantDashboard = () => {
  const [activeTab, setActiveTab] = useState('orders');
  const [profile, setProfile] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    getProfile().then(res => setProfile(res.data)).catch(() => {});
  }, []);

  const tabs = [
    { id: 'orders', label: 'Live Orders', icon: '📋' },
    { id: 'menu', label: 'Menu', icon: '🍽️' },
    { id: 'tables', label: 'Tables & QR', icon: '📱' },
    { id: 'profile', label: 'Profile', icon: '🏪' },
    { id: 'analytics', label: 'Analytics', icon: '📊' },
    { id: 'settings', label: 'Settings', icon: '⚙️' }
  ];

  const handleLogout = async () => {
    await logout();
    navigate('/restaurant/login');
    toast.success('Logged out');
  };

  return (
    <div className="min-h-screen bg-slate-900">
      {/* Sidebar */}
      <div className="fixed left-0 top-0 w-64 h-full bg-slate-950 border-r border-slate-800 z-10 hidden lg:block">
        <div className="p-6">
          <div className="flex items-center gap-3 mb-8">
            <div className="w-10 h-10 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-xl flex items-center justify-center">
              {profile?.logo ? <img src={profile.logo} className="w-full h-full rounded-xl object-cover" alt="" /> : <span className="text-lg">👨‍🍳</span>}
            </div>
            <div>
              <h1 className="text-white font-bold text-sm truncate">{profile?.name || 'Restaurant'}</h1>
              <p className="text-xs text-slate-500">Dashboard</p>
            </div>
          </div>
          <nav className="space-y-2">
            {tabs.map(tab => (
              <button key={tab.id} onClick={() => setActiveTab(tab.id)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-left transition-all ${
                  activeTab === tab.id ? 'bg-emerald-600/20 text-emerald-400 border border-emerald-500/30' : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                }`}>
                <span>{tab.icon}</span>
                <span className="font-medium text-sm">{tab.label}</span>
              </button>
            ))}
          </nav>
        </div>
        <div className="absolute bottom-6 left-6 right-6">
          <button onClick={handleLogout} className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-slate-400 hover:bg-red-500/10 hover:text-red-400 transition-all">
            <span>🚪</span><span className="font-medium">Logout</span>
          </button>
        </div>
      </div>

      {/* Mobile Header */}
      <div className="lg:hidden flex items-center justify-between p-3 bg-slate-950 border-b border-slate-800 sticky top-0 z-10 overflow-x-auto">
        <div className="flex gap-1">
          {tabs.map(tab => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)}
              className={`px-3 py-2 rounded-lg text-xs font-medium transition-all whitespace-nowrap ${
                activeTab === tab.id ? 'bg-emerald-600 text-white' : 'text-slate-400 hover:bg-slate-800'
              }`}>{tab.icon} {tab.label}</button>
          ))}
          <button onClick={handleLogout} className="px-3 py-2 rounded-lg text-xs text-slate-400 hover:bg-red-500/10">🚪</button>
        </div>
      </div>

      {/* Content */}
      <div className="lg:ml-64 p-4 lg:p-6">
        <AnimatePresence mode="wait">
          {activeTab === 'orders' && <LiveOrdersTab key="orders" restaurantId={profile?._id} />}
          {activeTab === 'menu' && <MenuTab key="menu" />}
          {activeTab === 'tables' && <TablesTab key="tables" restaurantSlug={profile?.slug} />}
          {activeTab === 'profile' && <ProfileTab key="profile" profile={profile} setProfile={setProfile} />}
          {activeTab === 'analytics' && <AnalyticsTab key="analytics" currency={profile?.currency} />}
          {activeTab === 'settings' && <SettingsTab key="settings" />}
        </AnimatePresence>
      </div>
    </div>
  );
};

// ====== LIVE ORDERS TAB ======
const LiveOrdersTab = ({ restaurantId }) => {
  const [orders, setOrders] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const audioRef = useRef(null);
  const { onNewOrder } = useSocket(restaurantId);

  const loadOrders = useCallback(() => {
    Promise.all([getLiveOrders(), getOrderStats()])
      .then(([ordersRes, statsRes]) => {
        setOrders(ordersRes.data);
        setStats(statsRes.data);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { loadOrders(); }, [loadOrders]);

  useEffect(() => {
    const unsub = onNewOrder((order) => {
      setOrders(prev => [order, ...prev]);
      toast.success(`New order #${order.orderNumber} from ${order.tableName}!`, { duration: 5000, icon: '🔔' });
      // Try to play notification sound
      try { audioRef.current?.play(); } catch (e) {}
      // Update browser title
      document.title = `🔔 New Order! — QR Dine`;
      setTimeout(() => { document.title = 'QR Dine — Dashboard'; }, 5000);
    });
    return unsub;
  }, [onNewOrder]);

  const handleStatusUpdate = async (orderId, newStatus) => {
    try {
      await updateOrderStatus(orderId, newStatus);
      setOrders(prev => prev.map(o => o._id === orderId ? { ...o, orderStatus: newStatus } : o));
      toast.success(`Order updated to ${newStatus}`);
    } catch (err) {
      toast.error('Failed to update status');
    }
  };

  if (loading) return <LoadingSpinner size="lg" text="Loading orders..." />;

  const statusOrder = ['new', 'preparing', 'ready', 'completed'];

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <audio ref={audioRef} preload="auto">
        <source src="data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbsGczIj2NxN3LdEQrPYWw2difWjI3dp2t2bRkNCsxi6rUsX9LKDGFsMOrf0grL32xwq6HUi4qe7XJtYdTMCl4tcW2kVg0KHO3ybuUXDEocrrKv5VfNSVwt8nDmmI3JXO4" />
      </audio>
      
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-white">Live Orders</h2>
        <button onClick={loadOrders} className="px-4 py-2 bg-slate-800 border border-slate-700 rounded-xl text-white text-sm hover:bg-slate-700 transition-all">🔄 Refresh</button>
      </div>

      {/* Stats Cards */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-6">
          <div className="glass rounded-xl p-3 text-center">
            <div className="text-lg font-bold text-white">{stats.todayOrders}</div>
            <div className="text-xs text-slate-400">Today's Orders</div>
          </div>
          <div className="glass rounded-xl p-3 text-center">
            <div className="text-lg font-bold text-emerald-400">{formatCurrency(stats.todayRevenue)}</div>
            <div className="text-xs text-slate-400">Today's Revenue</div>
          </div>
          {Object.entries(stats.statusCounts).map(([status, count]) => (
            <div key={status} className="glass rounded-xl p-3 text-center">
              <div className="text-lg font-bold text-white">{count}</div>
              <div className="text-xs text-slate-400">{getStatusEmoji(status)} {status}</div>
            </div>
          ))}
        </div>
      )}

      {/* Order Cards */}
      <div className="space-y-4">
        {orders.map(order => (
          <motion.div key={order._id} layout initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}
            className={`glass rounded-2xl p-5 border-l-4 ${
              order.orderStatus === 'new' ? 'border-l-yellow-500' :
              order.orderStatus === 'preparing' ? 'border-l-blue-500' :
              order.orderStatus === 'ready' ? 'border-l-green-500' : 'border-l-slate-500'
            }`}>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-3">
                <span className="text-lg">🪑</span>
                <span className="text-white font-bold">{order.tableName}</span>
                <span className="text-slate-400 text-sm">#{order.orderNumber}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className={`px-2 py-1 rounded-full text-xs ${order.paymentStatus === 'paid' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-amber-500/20 text-amber-400'}`}>
                  {order.paymentStatus === 'paid' ? '✅ Paid': '⏳ Pending'}
                </span>
                <span className="text-xs text-slate-500">{formatTime(order.createdAt)}</span>
              </div>
            </div>
            
            {/* Items */}
            <div className="space-y-1 mb-3 pb-3 border-b border-slate-700/50">
              {order.items.map((item, i) => (
                <div key={i} className="flex justify-between text-sm">
                  <span className="text-slate-300">{getDietIcon(item.dietType)} {item.quantity}× {item.name}</span>
                  <span className="text-slate-400">{formatCurrency(item.unitPrice * item.quantity)}</span>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between text-sm mb-3">
              <span className="text-slate-400">👤 {order.customerName}</span>
              <span className="text-white font-semibold">Total: {formatCurrency(order.totalAmount)}</span>
            </div>

            {order.specialInstructions && (
              <div className="bg-amber-500/10 text-amber-300 text-xs px-3 py-2 rounded-lg mb-3">
                📝 {order.specialInstructions}
              </div>
            )}

            {/* Status Buttons */}
            <div className="flex gap-2 flex-wrap">
              {statusOrder.map(status => (
                <button key={status} onClick={() => handleStatusUpdate(order._id, status)}
                  disabled={order.orderStatus === status}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                    order.orderStatus === status
                      ? `${getStatusColor(status)} text-white`
                      : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
                  }`}>
                  {getStatusEmoji(status)} {status.charAt(0).toUpperCase() + status.slice(1)}
                </button>
              ))}
            </div>
          </motion.div>
        ))}
        {orders.length === 0 && (
          <div className="glass rounded-2xl p-16 text-center">
            <p className="text-4xl mb-3">📋</p>
            <p className="text-slate-400">No orders today yet. Orders will appear here in real-time!</p>
          </div>
        )}
      </div>
    </motion.div>
  );
};

// ====== MENU TAB ======
const MenuTab = () => {
  const [categories, setCategories] = useState([]);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showItemForm, setShowItemForm] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [newCatName, setNewCatName] = useState('');

  const loadData = () => {
    setLoading(true);
    Promise.all([getCategories(), getAllMenuItems()])
      .then(([catRes, itemRes]) => { setCategories(catRes.data); setItems(itemRes.data); })
      .catch(() => toast.error('Failed to load menu'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { loadData(); }, []);

  const handleAddCategory = async () => {
    if (!newCatName.trim()) return;
    await createCategory({ name: newCatName });
    setNewCatName('');
    loadData();
    toast.success('Category added');
  };

  const handleToggleCat = async (id) => { await toggleCategory(id); loadData(); };
  const handleDeleteCat = async (id) => {
    try { await deleteCategory(id); loadData(); toast.success('Deleted'); }
    catch(e) { toast.error(e.response?.data?.message || 'Cannot delete'); }
  };

  const handleToggleItem = async (id) => { await toggleMenuItem(id); loadData(); };
  const handleDeleteItem = async (id) => { await deleteMenuItem(id); loadData(); toast.success('Deleted'); };

  const handleSaveItem = async (formData, isEdit) => {
    try {
      if (isEdit) await updateMenuItem(editItem._id, formData);
      else await createMenuItem(formData);
      setShowItemForm(false);
      setEditItem(null);
      loadData();
      toast.success(isEdit ? 'Item updated' : 'Item added');
    } catch(e) { toast.error('Failed to save item'); }
  };

  if (loading) return <LoadingSpinner size="lg" text="Loading menu..." />;

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-white">Menu Management</h2>
        <button onClick={() => { setEditItem(null); setShowItemForm(true); }}
          className="px-4 py-2 bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 transition-all font-medium text-sm">
          + Add Item
        </button>
      </div>

      {/* Add Category */}
      <div className="flex gap-3 mb-6">
        <input value={newCatName} onChange={e => setNewCatName(e.target.value)} placeholder="New category name..."
          className="flex-1 px-4 py-2 bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm"
          onKeyDown={e => e.key === 'Enter' && handleAddCategory()} />
        <button onClick={handleAddCategory} className="px-4 py-2 bg-slate-700 text-white rounded-xl hover:bg-slate-600 text-sm">Add Category</button>
      </div>

      {/* Item Form Modal */}
      {showItemForm && (
        <MenuItemFormModal categories={categories} editItem={editItem}
          onClose={() => { setShowItemForm(false); setEditItem(null); }}
          onSave={handleSaveItem} />
      )}

      {/* Categories & Items */}
      {categories.map(cat => {
        const catItems = items.filter(i => i.categoryId === cat._id);
        return (
          <div key={cat._id} className="mb-6">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-3">
                <h3 className={`text-lg font-semibold ${cat.isVisible ? 'text-white' : 'text-slate-500 line-through'}`}>{cat.name}</h3>
                <span className="text-xs text-slate-500">({catItems.length} items)</span>
              </div>
              <div className="flex gap-2">
                <button onClick={() => handleToggleCat(cat._id)} className="text-xs px-2 py-1 rounded-lg bg-slate-800 text-slate-400 hover:bg-slate-700">
                  {cat.isVisible ? '👁 Hide' : '👁‍🗨 Show'}
                </button>
                <button onClick={() => handleDeleteCat(cat._id)} className="text-xs px-2 py-1 rounded-lg bg-red-500/20 text-red-400 hover:bg-red-500/30">🗑</button>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {catItems.map(item => (
                <div key={item._id} className={`glass rounded-xl p-4 ${!item.isAvailable ? 'opacity-50' : ''}`}>
                  <div className="flex items-start gap-3">
                    {item.imageUrl && (
                      <img src={item.imageUrl} alt="" className="w-16 h-16 rounded-lg object-cover shrink-0" />
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-sm">{getDietIcon(item.dietType)}</span>
                        <h4 className="text-white font-medium text-sm truncate">{item.name}</h4>
                        {item.isBestSeller && <span className="text-xs">⭐</span>}
                        {item.isChefSpecial && <span className="text-xs">👨‍🍳</span>}
                      </div>
                      <p className="text-xs text-slate-400 line-clamp-2">{item.description}</p>
                      <p className="text-emerald-400 font-semibold text-sm mt-1">{formatCurrency(item.price)}</p>
                    </div>
                  </div>
                  <div className="flex gap-2 mt-3 pt-3 border-t border-slate-700/50">
                    <button onClick={() => { setEditItem(item); setShowItemForm(true); }}
                      className="text-xs px-2 py-1 rounded-lg bg-blue-500/20 text-blue-400 hover:bg-blue-500/30">✏️ Edit</button>
                    <button onClick={() => handleToggleItem(item._id)}
                      className="text-xs px-2 py-1 rounded-lg bg-amber-500/20 text-amber-400 hover:bg-amber-500/30">
                      {item.isAvailable ? '🔴 Unavail' : '🟢 Avail'}
                    </button>
                    <button onClick={() => handleDeleteItem(item._id)}
                      className="text-xs px-2 py-1 rounded-lg bg-red-500/20 text-red-400 hover:bg-red-500/30">🗑</button>
                  </div>
                </div>
              ))}
            </div>
            {catItems.length === 0 && (
              <p className="text-slate-500 text-sm py-4 text-center">No items in this category</p>
            )}
          </div>
        );
      })}
      {categories.length === 0 && (
        <div className="glass rounded-2xl p-12 text-center">
          <p className="text-4xl mb-3">🍽️</p>
          <p className="text-slate-400">Create your first category to start adding menu items.</p>
        </div>
      )}
    </motion.div>
  );
};

// Menu Item Form Modal
const MenuItemFormModal = ({ categories, editItem, onClose, onSave }) => {
  const [form, setForm] = useState({
    name: editItem?.name || '',
    description: editItem?.description || '',
    price: editItem?.price || '',
    categoryId: editItem?.categoryId || categories[0]?._id || '',
    dietType: editItem?.dietType || 'veg',
    isBestSeller: editItem?.isBestSeller || false,
    isChefSpecial: editItem?.isChefSpecial || false,
  });
  const [image, setImage] = useState(null);

  const handleSubmit = (e) => {
    e.preventDefault();
    const formData = new FormData();
    Object.entries(form).forEach(([key, val]) => formData.append(key, val));
    if (image) formData.append('image', image);
    onSave(formData, !!editItem);
  };

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
      <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
        className="glass rounded-2xl p-6 max-w-lg w-full max-h-[90vh] overflow-y-auto">
        <h3 className="text-xl font-bold text-white mb-4">{editItem ? 'Edit' : 'Add'} Menu Item</h3>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">Name</label>
            <input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required
              className="w-full px-4 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500" />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">Description</label>
            <textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} rows={2}
              className="w-full px-4 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">Price</label>
              <input type="number" step="0.01" value={form.price} onChange={e => setForm({ ...form, price: e.target.value })} required
                className="w-full px-4 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">Category</label>
              <select value={form.categoryId} onChange={e => setForm({ ...form, categoryId: e.target.value })}
                className="w-full px-4 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500">
                {categories.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">Diet Type</label>
            <div className="flex gap-3">
              {[{ val: 'veg', label: '🟢 Veg' }, { val: 'non-veg', label: '🔴 Non-Veg' }, { val: 'vegan', label: '🌿 Vegan' }].map(d => (
                <button key={d.val} type="button" onClick={() => setForm({ ...form, dietType: d.val })}
                  className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                    form.dietType === d.val ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
                  }`}>{d.label}</button>
              ))}
            </div>
          </div>
          <div className="flex gap-4">
            <label className="flex items-center gap-2 text-sm text-slate-300 cursor-pointer">
              <input type="checkbox" checked={form.isBestSeller} onChange={e => setForm({ ...form, isBestSeller: e.target.checked })}
                className="w-4 h-4 rounded" /> ⭐ Best Seller
            </label>
            <label className="flex items-center gap-2 text-sm text-slate-300 cursor-pointer">
              <input type="checkbox" checked={form.isChefSpecial} onChange={e => setForm({ ...form, isChefSpecial: e.target.checked })}
                className="w-4 h-4 rounded" /> 👨‍🍳 Chef's Special
            </label>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">Image</label>
            <input type="file" accept="image/*" onChange={e => setImage(e.target.files[0])}
              className="w-full text-sm text-slate-400 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:bg-emerald-600 file:text-white file:border-0 file:text-sm file:font-medium hover:file:bg-emerald-700" />
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="flex-1 py-2.5 bg-slate-700 text-white rounded-xl hover:bg-slate-600">Cancel</button>
            <button type="submit" className="flex-1 py-2.5 bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 font-medium">
              {editItem ? 'Update' : 'Add Item'}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
};

// ====== TABLES TAB ======
const TablesTab = ({ restaurantSlug }) => {
  const [tables, setTables] = useState([]);
  const [loading, setLoading] = useState(true);
  const [bulkCount, setBulkCount] = useState(6);
  const [previewQR, setPreviewQR] = useState(null);

  const frontendUrl = window.location.origin;

  const loadTables = () => {
    setLoading(true);
    getTables().then(res => setTables(res.data)).catch(() => {}).finally(() => setLoading(false));
  };

  useEffect(() => { loadTables(); }, []);

  const handleBulkCreate = async () => {
    await createTablesBulk({ count: bulkCount });
    toast.success(`${bulkCount} tables created!`);
    loadTables();
  };

  const handleToggle = async (id) => { await toggleTable(id); loadTables(); };
  const handleDelete = async (id) => { await deleteTable(id); loadTables(); toast.success('Table deleted'); };
  const handleRegenerateQR = async (id) => {
    if (confirm('This will invalidate the existing QR code. Continue?')) {
      await regenerateQR(id);
      loadTables();
      toast.success('QR regenerated');
    }
  };

  if (loading) return <LoadingSpinner size="lg" text="Loading tables..." />;

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <h2 className="text-2xl font-bold text-white mb-6">Tables & QR Codes</h2>

      {/* Bulk Create */}
      <div className="glass rounded-2xl p-5 mb-6">
        <h3 className="text-white text-sm font-semibold mb-3">Quick Setup</h3>
        <div className="flex gap-3 items-end flex-wrap">
          <div>
            <label className="block text-xs text-slate-400 mb-1">Number of tables</label>
            <input type="number" min="1" max="100" value={bulkCount} onChange={e => setBulkCount(parseInt(e.target.value))}
              className="w-24 px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500" />
          </div>
          <button onClick={handleBulkCreate} className="px-4 py-2 bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 text-sm font-medium">
            Generate Tables & QRs
          </button>
          <button onClick={() => { activateAllTables(); loadTables(); toast.success('All activated'); }}
            className="px-3 py-2 bg-slate-700 text-white rounded-xl hover:bg-slate-600 text-xs">✅ Activate All</button>
          <button onClick={() => { deactivateAllTables(); loadTables(); toast.success('All deactivated'); }}
            className="px-3 py-2 bg-slate-700 text-white rounded-xl hover:bg-slate-600 text-xs">⛔ Deactivate All</button>
        </div>
      </div>

      {/* QR Preview Modal */}
      {previewQR && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4" onClick={() => setPreviewQR(null)}>
          <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
            className="bg-white rounded-3xl p-8 max-w-sm w-full text-center" onClick={e => e.stopPropagation()}>
            <p className="text-slate-500 text-sm mb-2">{previewQR.restaurantName || 'Your Restaurant'}</p>
            <div className="flex justify-center mb-4">
              <QRCodeSVG value={`${frontendUrl}/menu/${restaurantSlug}?table=${previewQR.tableNumber}`} size={200} level="H"
                includeMargin fgColor="#1E293B" />
            </div>
            <p className="text-2xl font-bold text-slate-800 mb-1">📍 {previewQR.tableName}</p>
            <p className="text-slate-500 text-sm">Scan to view menu & order</p>
            <p className="text-slate-400 text-xs mt-1">No app needed · Opens instantly</p>
            <button onClick={() => setPreviewQR(null)} className="mt-4 px-6 py-2 bg-slate-800 text-white rounded-xl text-sm">Close</button>
          </motion.div>
        </div>
      )}

      {/* Table Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
        {tables.map(table => (
          <motion.div key={table._id} layout
            className={`glass rounded-2xl p-4 text-center relative ${!table.isActive ? 'opacity-50' : ''}`}>
            <div className={`absolute top-3 right-3 w-2.5 h-2.5 rounded-full ${table.isActive ? 'bg-emerald-500' : 'bg-red-500'}`} />
            <div className="cursor-pointer" onClick={() => setPreviewQR(table)}>
              <QRCodeSVG value={`${frontendUrl}/menu/${restaurantSlug}?table=${table.tableNumber}`} size={100} level="M"
                className="mx-auto mb-3" fgColor={table.isActive ? '#F1F5F9' : '#666'} bgColor="transparent" />
            </div>
            <p className="text-white font-semibold text-sm mb-1">{table.tableName}</p>
            <p className="text-xs text-slate-400 mb-3">#{table.tableNumber}</p>
            <div className="flex flex-wrap gap-1 justify-center">
              <button onClick={() => handleToggle(table._id)} className="text-[10px] px-2 py-1 rounded-lg bg-slate-800 text-slate-400 hover:bg-slate-700">
                {table.isActive ? '⛔' : '✅'}
              </button>
              <button onClick={() => setPreviewQR(table)} className="text-[10px] px-2 py-1 rounded-lg bg-slate-800 text-slate-400 hover:bg-slate-700">👁</button>
              <button onClick={() => handleRegenerateQR(table._id)} className="text-[10px] px-2 py-1 rounded-lg bg-blue-500/20 text-blue-400 hover:bg-blue-500/30">🔄</button>
              <button onClick={() => handleDelete(table._id)} className="text-[10px] px-2 py-1 rounded-lg bg-red-500/20 text-red-400 hover:bg-red-500/30">🗑</button>
            </div>
          </motion.div>
        ))}
      </div>
      {tables.length === 0 && (
        <div className="glass rounded-2xl p-12 text-center">
          <p className="text-4xl mb-3">📱</p>
          <p className="text-slate-400">No tables yet. Use Quick Setup to create tables with QR codes.</p>
        </div>
      )}
    </motion.div>
  );
};

// ====== PROFILE TAB ======
const ProfileTab = ({ profile, setProfile }) => {
  const [form, setForm] = useState(profile || {});
  const [saving, setSaving] = useState(false);

  useEffect(() => { if (profile) setForm(profile); }, [profile]);

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await updateProfile(form);
      setProfile(res.data.restaurant);
      toast.success('Profile updated!');
    } catch(e) { toast.error('Failed to save'); }
    finally { setSaving(false); }
  };

  const handleImageUpload = async (type, file) => {
    const fd = new FormData();
    fd.append('image', file);
    try {
      const res = type === 'logo' ? await uploadLogo(fd) : await uploadCover(fd);
      setProfile(prev => ({ ...prev, [type === 'logo' ? 'logo' : 'coverImage']: res.data.imageUrl }));
      toast.success(`${type} uploaded!`);
    } catch(e) { toast.error('Upload failed'); }
  };

  if (!form) return <LoadingSpinner />;

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <h2 className="text-2xl font-bold text-white mb-6">Restaurant Profile</h2>
      <div className="max-w-2xl space-y-6">
        {/* Images */}
        <div className="glass rounded-2xl p-5">
          <h3 className="text-white font-semibold text-sm mb-3">Branding</h3>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-slate-400 mb-2">Logo</label>
              {profile?.logo && <img src={profile.logo} alt="" className="w-20 h-20 rounded-xl object-cover mb-2" />}
              <input type="file" accept="image/*" onChange={e => handleImageUpload('logo', e.target.files[0])}
                className="text-xs text-slate-400 file:mr-2 file:py-1 file:px-3 file:rounded-lg file:bg-emerald-600 file:text-white file:border-0 file:text-xs" />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-2">Cover Image</label>
              {profile?.coverImage && <img src={profile.coverImage} alt="" className="w-full h-20 rounded-xl object-cover mb-2" />}
              <input type="file" accept="image/*" onChange={e => handleImageUpload('cover', e.target.files[0])}
                className="text-xs text-slate-400 file:mr-2 file:py-1 file:px-3 file:rounded-lg file:bg-emerald-600 file:text-white file:border-0 file:text-xs" />
            </div>
          </div>
        </div>

        {/* Details */}
        <div className="glass rounded-2xl p-5">
          <h3 className="text-white font-semibold text-sm mb-3">Details</h3>
          <div className="space-y-4">
            {[
              { key: 'name', label: 'Restaurant Name' },
              { key: 'description', label: 'Description / Tagline' },
              { key: 'phone', label: 'Phone' },
              { key: 'address', label: 'Address' },
              { key: 'city', label: 'City' },
              { key: 'pincode', label: 'Pincode' },
              { key: 'estimatedPrepTime', label: 'Estimated Prep Time' },
              { key: 'customMessage', label: 'Custom Message (on receipts)' },
            ].map(field => (
              <div key={field.key}>
                <label className="block text-xs text-slate-400 mb-1">{field.label}</label>
                <input value={form[field.key] || ''} onChange={e => setForm({ ...form, [field.key]: e.target.value })}
                  className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded-xl text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500" />
              </div>
            ))}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-slate-400 mb-1">Tax %</label>
                <input type="number" value={form.taxPercent || 5} onChange={e => setForm({ ...form, taxPercent: parseFloat(e.target.value) })}
                  className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded-xl text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500" />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Brand Color</label>
                <input type="color" value={form.brandColor || '#7C3AED'} onChange={e => setForm({ ...form, brandColor: e.target.value })}
                  className="w-full h-10 bg-slate-800 border border-slate-700 rounded-xl cursor-pointer" />
              </div>
            </div>
          </div>
          <button onClick={handleSave} disabled={saving}
            className="mt-6 w-full py-3 bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 font-medium disabled:opacity-50">
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </div>
    </motion.div>
  );
};

// ====== ANALYTICS TAB ======
const AnalyticsTab = ({ currency }) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getAnalytics().then(res => setData(res.data)).catch(() => toast.error('Failed to load analytics')).finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner size="lg" text="Loading analytics..." />;
  if (!data) return null;

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <h2 className="text-2xl font-bold text-white mb-6">Analytics</h2>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <div className="glass rounded-2xl p-4 text-center">
          <div className="text-2xl font-bold text-white">{data.summary.allTime.totalOrders || 0}</div>
          <div className="text-xs text-slate-400">Total Orders</div>
        </div>
        <div className="glass rounded-2xl p-4 text-center">
          <div className="text-2xl font-bold text-emerald-400">{formatCurrency(data.summary.allTime.totalRevenue || 0, currency)}</div>
          <div className="text-xs text-slate-400">Total Revenue</div>
        </div>
        <div className="glass rounded-2xl p-4 text-center">
          <div className="text-2xl font-bold text-violet-400">{formatCurrency(data.summary.allTime.avgOrderValue || 0, currency)}</div>
          <div className="text-xs text-slate-400">Avg Order Value</div>
        </div>
        <div className="glass rounded-2xl p-4 text-center">
          <div className="text-2xl font-bold text-amber-400">{data.summary.uniqueCustomers}</div>
          <div className="text-xs text-slate-400">Unique Customers</div>
        </div>
      </div>

      {/* Top Items */}
      <div className="glass rounded-2xl p-6 mb-8">
        <h3 className="text-lg font-semibold text-white mb-4">🏆 Top 10 Items</h3>
        <div className="space-y-3">
          {data.topItems.map((item, i) => (
            <div key={i} className="flex items-center justify-between py-2 border-b border-slate-700/50 last:border-0">
              <div className="flex items-center gap-3">
                <span className="text-slate-500 text-sm w-6">{i + 1}.</span>
                <span className="text-white">{item._id}</span>
              </div>
              <div className="flex items-center gap-4">
                <span className="text-xs text-slate-400">{item.count} ordered</span>
                <span className="text-sm font-semibold text-emerald-400">{formatCurrency(item.revenue, currency)}</span>
              </div>
            </div>
          ))}
          {data.topItems.length === 0 && <p className="text-slate-500 text-center py-4">No data yet</p>}
        </div>
      </div>

      {/* Daily Revenue */}
      <div className="glass rounded-2xl p-6">
        <h3 className="text-lg font-semibold text-white mb-4">📈 Daily Revenue (Last 30 Days)</h3>
        <div className="space-y-2">
          {data.dailyRevenue.map((day, i) => (
            <div key={i} className="flex items-center gap-3">
              <span className="text-xs text-slate-400 w-24">{day._id}</span>
              <div className="flex-1 bg-slate-800 rounded-full h-5 overflow-hidden">
                <div className="bg-emerald-500/60 h-full rounded-full transition-all"
                  style={{ width: `${Math.min(100, (day.revenue / Math.max(...data.dailyRevenue.map(d => d.revenue))) * 100)}%` }} />
              </div>
              <span className="text-xs text-emerald-400 w-24 text-right">{formatCurrency(day.revenue, currency)}</span>
            </div>
          ))}
          {data.dailyRevenue.length === 0 && <p className="text-slate-500 text-center py-4">No data yet</p>}
        </div>
      </div>
    </motion.div>
  );
};

// ====== SETTINGS TAB ======
const SettingsTab = () => {
  const [form, setForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [loading, setLoading] = useState(false);

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (form.newPassword !== form.confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }
    setLoading(true);
    try {
      await changePassword({ currentPassword: form.currentPassword, newPassword: form.newPassword });
      toast.success('Password changed!');
      setForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch(e) {
      toast.error(e.response?.data?.message || 'Failed to change password');
    } finally { setLoading(false); }
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <h2 className="text-2xl font-bold text-white mb-6">Settings</h2>
      <div className="max-w-md">
        <div className="glass rounded-2xl p-6">
          <h3 className="text-white font-semibold mb-4">🔑 Change Password</h3>
          <form onSubmit={handleChangePassword} className="space-y-4">
            <div>
              <label className="block text-xs text-slate-400 mb-1">Current Password</label>
              <input type="password" value={form.currentPassword} onChange={e => setForm({ ...form, currentPassword: e.target.value })} required
                className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded-xl text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500" />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">New Password</label>
              <input type="password" value={form.newPassword} onChange={e => setForm({ ...form, newPassword: e.target.value })} required minLength={8}
                className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded-xl text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500" />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Confirm New Password</label>
              <input type="password" value={form.confirmPassword} onChange={e => setForm({ ...form, confirmPassword: e.target.value })} required
                className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded-xl text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500" />
            </div>
            <button type="submit" disabled={loading}
              className="w-full py-2.5 bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 font-medium disabled:opacity-50 text-sm">
              {loading ? 'Changing...' : 'Change Password'}
            </button>
          </form>
        </div>
      </div>
    </motion.div>
  );
};

export default RestaurantDashboard;
