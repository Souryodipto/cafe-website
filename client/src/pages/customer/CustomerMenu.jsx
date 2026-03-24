import { useState, useEffect, useRef } from 'react';
import { useParams, useSearchParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import { getPublicMenu, createPaymentIntent } from '../../api/api';
import { useCart } from '../../context/CartContext';
import { formatCurrency, getDietIcon } from '../../utils/formatCurrency';
import LoadingSpinner from '../../components/shared/LoadingSpinner';

const CustomerMenu = () => {
  const { slug } = useParams();
  const [searchParams] = useSearchParams();
  const tableNumber = searchParams.get('table');
  const navigate = useNavigate();

  const [restaurant, setRestaurant] = useState(null);
  const [menu, setMenu] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeCategory, setActiveCategory] = useState(null);
  const [showCart, setShowCart] = useState(false);
  const [showCheckout, setShowCheckout] = useState(false);
  const categoryRefs = useRef({});

  const { items: cartItems, addItem, removeItem, increment, decrement, itemCount, subtotal, specialInstructions, setInstructions, clearCart } = useCart();

  useEffect(() => {
    getPublicMenu(slug)
      .then(res => {
        setRestaurant(res.data.restaurant);
        setMenu(res.data.menu);
        if (res.data.menu.length > 0) setActiveCategory(res.data.menu[0]._id);
      })
      .catch(err => {
        const status = err.response?.data?.status;
        if (status === 'not_found') setError({ title: 'Restaurant Not Found', message: 'This restaurant does not exist or has been removed.' });
        else if (status === 'inactive') setError({ title: 'Temporarily Unavailable', message: 'This restaurant is currently unavailable. Please try again later.' });
        else setError({ title: 'Error', message: 'Failed to load menu. Please try again.' });
      })
      .finally(() => setLoading(false));
  }, [slug]);

  const scrollToCategory = (catId) => {
    setActiveCategory(catId);
    categoryRefs.current[catId]?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const taxAmount = restaurant ? Math.round(subtotal * (restaurant.taxPercent / 100) * 100) / 100 : 0;
  const totalAmount = subtotal + taxAmount;

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <LoadingSpinner size="lg" text="Loading menu..." />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="text-center max-w-sm">
          <div className="text-6xl mb-4">🚫</div>
          <h1 className="text-2xl font-bold text-gray-800 mb-2">{error.title}</h1>
          <p className="text-gray-500">{error.message}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="customer-theme min-h-screen bg-gray-50">
      {/* Hero Header */}
      <div className="relative h-48 md:h-64 overflow-hidden">
        {restaurant.coverImage ? (
          <img src={restaurant.coverImage} alt="" className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full" style={{ background: `linear-gradient(135deg, ${restaurant.brandColor || '#7C3AED'}, ${restaurant.brandColor || '#7C3AED'}88)` }} />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
        <div className="absolute bottom-4 left-4 right-4 flex items-end gap-4">
          {restaurant.logo ? (
            <img src={restaurant.logo} alt="" className="w-16 h-16 rounded-2xl object-cover border-2 border-white shadow-lg shrink-0" />
          ) : (
            <div className="w-16 h-16 rounded-2xl flex items-center justify-center text-2xl shadow-lg border-2 border-white" style={{ background: restaurant.brandColor || '#7C3AED' }}>
              🍽️
            </div>
          )}
          <div>
            <h1 className="text-white text-xl font-bold drop-shadow-lg">{restaurant.name}</h1>
            {restaurant.description && <p className="text-white/80 text-sm">{restaurant.description}</p>}
          </div>
        </div>
      </div>

      {/* Table Badge & Status */}
      <div className="px-4 py-3 flex items-center justify-between bg-white border-b border-gray-100">
        <div className="flex items-center gap-2">
          {tableNumber && (
            <span className="px-3 py-1 rounded-full text-xs font-semibold text-white" style={{ background: restaurant.brandColor || '#7C3AED' }}>
              🪑 Table {tableNumber}
            </span>
          )}
          {restaurant.cuisineTags?.map(tag => (
            <span key={tag} className="px-2 py-1 rounded-full text-xs bg-gray-100 text-gray-500">{tag}</span>
          ))}
        </div>
        <div className="flex items-center gap-1">
          <span className={`w-2 h-2 rounded-full ${restaurant.isOpen ? 'bg-green-500' : 'bg-red-500'}`} />
          <span className="text-xs text-gray-500">{restaurant.isOpen ? 'Open Now' : 'Closed'}</span>
        </div>
      </div>

      {/* Closed Banner */}
      {!restaurant.isOpen && (
        <div className="bg-amber-50 border-b border-amber-200 px-4 py-3">
          <p className="text-amber-800 text-sm font-medium text-center">
            ⏰ We are closed right now. {restaurant.todayHours?.isOpen && `We open at ${restaurant.todayHours.open}`}
          </p>
        </div>
      )}

      {/* Category Tabs */}
      <div className="sticky top-0 z-10 bg-white border-b border-gray-100 shadow-sm">
        <div className="flex overflow-x-auto gap-1 px-4 py-2 no-scrollbar">
          {menu.map(cat => (
            <button key={cat._id} onClick={() => scrollToCategory(cat._id)}
              className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-all ${
                activeCategory === cat._id
                  ? 'text-white shadow-md'
                  : 'text-gray-500 bg-gray-50 hover:bg-gray-100'
              }`}
              style={activeCategory === cat._id ? { background: restaurant.brandColor || '#7C3AED' } : {}}>
              {cat.name}
            </button>
          ))}
        </div>
      </div>

      {/* Menu Items */}
      <div className="px-4 py-4 pb-32">
        {menu.map(cat => (
          <div key={cat._id} ref={el => categoryRefs.current[cat._id] = el} className="mb-8">
            <h2 className="text-lg font-bold text-gray-800 mb-3">{cat.name}</h2>
            <div className="space-y-3">
              {cat.items.map(item => (
                <motion.div key={item._id} layout initial={{ opacity: 0 }}
                  animate={{ opacity: item.isAvailable ? 1 : 0.5 }}
                  className={`bg-white rounded-2xl p-4 shadow-sm border border-gray-100 flex gap-4 ${!item.isAvailable ? 'grayscale' : ''}`}>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs">{getDietIcon(item.dietType)}</span>
                      <h3 className="font-semibold text-gray-800 text-sm">{item.name}</h3>
                      {item.isBestSeller && <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-100 text-amber-700">⭐ Best Seller</span>}
                      {item.isChefSpecial && <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-purple-100 text-purple-700">👨‍🍳 Special</span>}
                    </div>
                    {item.description && <p className="text-xs text-gray-400 line-clamp-2 mb-2">{item.description}</p>}
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-gray-800">{formatCurrency(item.price, restaurant.currency)}</span>
                      {item.isAvailable ? (
                        <motion.button whileTap={{ scale: 0.9 }} onClick={() => { addItem(item); toast.success(`${item.name} added!`, { duration: 1500 }); }}
                          className="px-4 py-1.5 rounded-xl text-xs font-semibold text-white shadow-md"
                          style={{ background: restaurant.brandColor || '#7C3AED' }}>
                          + ADD
                        </motion.button>
                      ) : (
                        <span className="text-xs text-red-400 font-medium">Unavailable</span>
                      )}
                    </div>
                  </div>
                  {item.imageUrl && (
                    <img src={item.imageUrl} alt="" className="w-20 h-20 rounded-xl object-cover shrink-0" loading="lazy" />
                  )}
                </motion.div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Floating Cart Button */}
      {itemCount > 0 && (
        <motion.div initial={{ y: 100 }} animate={{ y: 0 }}
          className="fixed bottom-4 left-4 right-4 z-20">
          <button onClick={() => setShowCart(true)}
            className="w-full py-4 rounded-2xl text-white font-semibold flex items-center justify-between px-6 shadow-xl"
            style={{ background: restaurant.brandColor || '#7C3AED' }}>
            <span className="flex items-center gap-2">
              <span className="bg-white/20 px-2 py-0.5 rounded-lg text-sm">{itemCount} item{itemCount > 1 ? 's' : ''}</span>
              <span>View Cart</span>
            </span>
            <span>{formatCurrency(subtotal, restaurant.currency)}</span>
          </button>
        </motion.div>
      )}

      {/* Cart Drawer */}
      <AnimatePresence>
        {showCart && (
          <CartDrawer
            restaurant={restaurant}
            cartItems={cartItems}
            increment={increment}
            decrement={decrement}
            removeItem={removeItem}
            subtotal={subtotal}
            taxAmount={taxAmount}
            totalAmount={totalAmount}
            specialInstructions={specialInstructions}
            setInstructions={setInstructions}
            isOpen={restaurant.isOpen}
            onClose={() => setShowCart(false)}
            onCheckout={() => { setShowCart(false); setShowCheckout(true); }}
          />
        )}
      </AnimatePresence>

      {/* Checkout Modal */}
      <AnimatePresence>
        {showCheckout && (
          <CheckoutModal
            restaurant={restaurant}
            cartItems={cartItems}
            subtotal={subtotal}
            taxAmount={taxAmount}
            totalAmount={totalAmount}
            tableNumber={tableNumber}
            specialInstructions={specialInstructions}
            onClose={() => setShowCheckout(false)}
            onSuccess={(order) => {
              clearCart();
              navigate('/order-confirmation', { state: { order, restaurant } });
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
};

// Cart Drawer
const CartDrawer = ({ restaurant, cartItems, increment, decrement, removeItem, subtotal, taxAmount, totalAmount, specialInstructions, setInstructions, isOpen, onClose, onCheckout }) => {
  return (
    <>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/50 z-30" onClick={onClose} />
      <motion.div initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }}
        transition={{ type: 'spring', damping: 25 }}
        className="fixed bottom-0 left-0 right-0 z-40 bg-white rounded-t-3xl max-h-[80vh] overflow-y-auto shadow-2xl">
        <div className="p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-gray-800 text-lg">Your Order</h3>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl">✕</button>
          </div>

          {/* Cart Items */}
          <div className="space-y-3 mb-4">
            {cartItems.map(item => (
              <div key={item._id} className="flex items-center justify-between py-2 border-b border-gray-100">
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs">{getDietIcon(item.dietType)}</span>
                    <span className="font-medium text-sm text-gray-800">{item.name}</span>
                  </div>
                  <span className="text-xs text-gray-400">{formatCurrency(item.price, restaurant.currency)} each</span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-2 border border-gray-200 rounded-lg">
                    <button onClick={() => decrement(item._id)} className="px-2 py-1 text-sm text-gray-500 hover:text-gray-800">−</button>
                    <span className="text-sm font-semibold w-6 text-center text-gray-800">{item.quantity}</span>
                    <button onClick={() => increment(item._id)} className="px-2 py-1 text-sm text-gray-500 hover:text-gray-800">+</button>
                  </div>
                  <span className="text-sm font-semibold w-16 text-right text-gray-800">{formatCurrency(item.price * item.quantity, restaurant.currency)}</span>
                </div>
              </div>
            ))}
          </div>

          {/* Special Instructions */}
          <div className="mb-4">
            <label className="block text-xs text-gray-400 mb-1">Special Instructions (optional)</label>
            <textarea value={specialInstructions} onChange={e => setInstructions(e.target.value)} rows={2}
              placeholder="e.g., No onion, extra spicy..."
              className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm text-gray-800 placeholder-gray-300 focus:outline-none focus:ring-2" 
              style={{ '--tw-ring-color': restaurant.brandColor || '#7C3AED' }} />
          </div>

          {/* Totals */}
          <div className="space-y-2 py-3 border-t border-gray-100">
            <div className="flex justify-between text-sm text-gray-500">
              <span>Subtotal</span><span>{formatCurrency(subtotal, restaurant.currency)}</span>
            </div>
            <div className="flex justify-between text-sm text-gray-500">
              <span>Taxes ({restaurant.taxPercent}%)</span><span>{formatCurrency(taxAmount, restaurant.currency)}</span>
            </div>
            <div className="flex justify-between text-lg font-bold text-gray-800 pt-2 border-t border-gray-100">
              <span>Total</span><span>{formatCurrency(totalAmount, restaurant.currency)}</span>
            </div>
          </div>

          <button onClick={onCheckout} disabled={!isOpen}
            className="w-full py-4 rounded-2xl text-white font-semibold text-sm mt-4 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg"
            style={{ background: restaurant.brandColor || '#7C3AED' }}>
            {isOpen ? `Proceed to Checkout · ${formatCurrency(totalAmount, restaurant.currency)}` : 'Restaurant is currently closed'}
          </button>
        </div>
      </motion.div>
    </>
  );
};

// Checkout Modal
const CheckoutModal = ({ restaurant, cartItems, subtotal, taxAmount, totalAmount, tableNumber, specialInstructions, onClose, onSuccess }) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [table, setTable] = useState(tableNumber || '');
  const [loading, setLoading] = useState(false);

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    if (!name || !email) {
      toast.error('Name and email are required');
      return;
    }
    setLoading(true);
    try {
      const orderItems = cartItems.map(item => ({
        menuItemId: item._id,
        name: item.name,
        quantity: item.quantity,
        unitPrice: item.price,
        dietType: item.dietType,
        imageUrl: item.imageUrl || ''
      }));

      const res = await createPaymentIntent({
        restaurantId: restaurant._id,
        items: orderItems,
        customerName: name,
        customerEmail: email,
        tableNumber: parseInt(table) || 0,
        tableName: `Table ${table}`,
        specialInstructions
      });

      // In dev mode (mock payment), order is auto-completed
      if (res.data.mock || res.data.success) {
        toast.success('Order placed successfully!');
        onSuccess(res.data.order);
      } else {
        // Real Stripe payment would go here
        toast.success('Payment initiated');
        onSuccess(res.data);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to place order');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/50 z-30" onClick={onClose} />
      <motion.div initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }}
        transition={{ type: 'spring', damping: 25 }}
        className="fixed bottom-0 left-0 right-0 z-40 bg-white rounded-t-3xl max-h-[90vh] overflow-y-auto shadow-2xl">
        <div className="p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-gray-800 text-lg">Checkout</h3>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl">✕</button>
          </div>

          <form onSubmit={handlePlaceOrder} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Full Name *</label>
              <input value={name} onChange={e => setName(e.target.value)} required
                placeholder="Your name"
                className="w-full px-4 py-3 border border-gray-200 rounded-xl text-gray-800 placeholder-gray-300 focus:outline-none focus:ring-2 text-sm"
                style={{ '--tw-ring-color': restaurant.brandColor || '#7C3AED' }} />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Email Address *</label>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)} required
                placeholder="your@email.com"
                className="w-full px-4 py-3 border border-gray-200 rounded-xl text-gray-800 placeholder-gray-300 focus:outline-none focus:ring-2 text-sm"
                style={{ '--tw-ring-color': restaurant.brandColor || '#7C3AED' }} />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Table Number</label>
              <input value={table} onChange={e => setTable(e.target.value)}
                placeholder="Table number" readOnly={!!tableNumber}
                className={`w-full px-4 py-3 border border-gray-200 rounded-xl text-gray-800 text-sm focus:outline-none focus:ring-2 ${tableNumber ? 'bg-gray-50 text-gray-500' : ''}`}
                style={{ '--tw-ring-color': restaurant.brandColor || '#7C3AED' }} />
              {tableNumber && <p className="text-xs text-gray-400 mt-1">Auto-filled from QR code</p>}
            </div>

            {/* Order Summary */}
            <div className="bg-gray-50 rounded-xl p-4 space-y-2">
              {cartItems.map(item => (
                <div key={item._id} className="flex justify-between text-sm">
                  <span className="text-gray-600">{item.quantity}× {item.name}</span>
                  <span className="text-gray-800">{formatCurrency(item.price * item.quantity, restaurant.currency)}</span>
                </div>
              ))}
              <div className="border-t border-gray-200 pt-2 mt-2">
                <div className="flex justify-between text-sm text-gray-500"><span>Subtotal</span><span>{formatCurrency(subtotal, restaurant.currency)}</span></div>
                <div className="flex justify-between text-sm text-gray-500"><span>Tax ({restaurant.taxPercent}%)</span><span>{formatCurrency(taxAmount, restaurant.currency)}</span></div>
                <div className="flex justify-between font-bold text-gray-800 mt-1"><span>Total</span><span>{formatCurrency(totalAmount, restaurant.currency)}</span></div>
              </div>
            </div>

            <button type="submit" disabled={loading}
              className="w-full py-4 rounded-2xl text-white font-semibold text-sm disabled:opacity-50 shadow-lg"
              style={{ background: restaurant.brandColor || '#7C3AED' }}>
              {loading ? 'Processing...' : `Place Order & Pay ${formatCurrency(totalAmount, restaurant.currency)}`}
            </button>
            <p className="text-[10px] text-gray-400 text-center">🔒 Payments are secure and encrypted</p>
          </form>
        </div>
      </motion.div>
    </>
  );
};

export default CustomerMenu;
