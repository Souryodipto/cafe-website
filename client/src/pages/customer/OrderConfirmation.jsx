import { useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { formatCurrency, getDietIcon, formatDateTime } from '../../utils/formatCurrency';

const OrderConfirmation = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { order, restaurant } = location.state || {};

  if (!order || !restaurant) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="text-center">
          <p className="text-4xl mb-4">🤔</p>
          <h2 className="text-xl font-bold text-gray-800 mb-2">No order found</h2>
          <p className="text-gray-500 text-sm mb-4">This page is only available right after placing an order.</p>
          <button onClick={() => navigate('/')} className="px-6 py-2 bg-violet-600 text-white rounded-xl text-sm hover:bg-violet-700">Go Home</button>
        </div>
      </div>
    );
  }

  const currency = restaurant.currency || 'INR';

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="max-w-md w-full bg-white rounded-3xl shadow-xl overflow-hidden"
      >
        {/* Success Header */}
        <div className="text-center py-8 px-6" style={{ background: `linear-gradient(135deg, ${restaurant.brandColor || '#7C3AED'}22, ${restaurant.brandColor || '#7C3AED'}11)` }}>
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', delay: 0.2 }}
            className="w-20 h-20 rounded-full mx-auto mb-4 flex items-center justify-center text-4xl"
            style={{ background: `${restaurant.brandColor || '#7C3AED'}20` }}
          >
            ✅
          </motion.div>
          <h1 className="text-2xl font-bold text-gray-800">Order Placed Successfully!</h1>
          <p className="text-gray-500 mt-1">Your order is being prepared.</p>
        </div>

        {/* Order Details */}
        <div className="px-6 py-5">
          <div className="flex items-center justify-between text-sm text-gray-500 mb-4 pb-4 border-b border-gray-100">
            <span>Order <strong className="text-gray-800">#{order.orderNumber}</strong></span>
            <span>🪑 {order.tableName || `Table ${order.tableNumber}`}</span>
          </div>

          {/* Items */}
          <div className="space-y-2 mb-4 pb-4 border-b border-gray-100">
            {order.items.map((item, i) => (
              <div key={i} className="flex justify-between text-sm">
                <span className="text-gray-600">
                  {getDietIcon(item.dietType)} {item.quantity}× {item.name}
                </span>
                <span className="text-gray-800 font-medium">
                  {formatCurrency(item.unitPrice * item.quantity, currency)}
                </span>
              </div>
            ))}
          </div>

          {/* Totals */}
          <div className="space-y-1 mb-4">
            <div className="flex justify-between text-sm text-gray-500">
              <span>Subtotal</span>
              <span>{formatCurrency(order.subtotal, currency)}</span>
            </div>
            <div className="flex justify-between text-sm text-gray-500">
              <span>Taxes</span>
              <span>{formatCurrency(order.taxAmount, currency)}</span>
            </div>
            <div className="flex justify-between text-lg font-bold text-gray-800 pt-2 border-t border-gray-100">
              <span>Total Paid</span>
              <span style={{ color: restaurant.brandColor || '#7C3AED' }}>{formatCurrency(order.totalAmount, currency)}</span>
            </div>
          </div>

          {/* Receipt notice */}
          <div className="bg-blue-50 rounded-xl px-4 py-3 mb-4 text-center">
            <p className="text-blue-700 text-sm">📧 Receipt sent to <strong>{order.customerEmail}</strong></p>
          </div>

          {/* Estimated time */}
          {restaurant.estimatedPrepTime && (
            <div className="bg-gray-50 rounded-xl px-4 py-3 mb-4 text-center">
              <p className="text-gray-600 text-sm">⏱️ Estimated time: <strong>{restaurant.estimatedPrepTime}</strong></p>
            </div>
          )}

          {/* Custom message */}
          {restaurant.customMessage && (
            <div className="text-center py-4 border-t border-gray-100">
              <p className="text-gray-500 text-sm italic">"{restaurant.customMessage}"</p>
              <p className="text-gray-400 text-xs mt-1">— {restaurant.name}</p>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
};

export default OrderConfirmation;
