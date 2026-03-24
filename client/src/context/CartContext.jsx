import { createContext, useContext, useReducer, useCallback } from 'react';

const CartContext = createContext();

const cartReducer = (state, action) => {
  switch (action.type) {
    case 'ADD_ITEM': {
      const existing = state.items.find(i => i._id === action.payload._id);
      if (existing) {
        return {
          ...state,
          items: state.items.map(i =>
            i._id === action.payload._id ? { ...i, quantity: i.quantity + 1 } : i
          )
        };
      }
      return { ...state, items: [...state.items, { ...action.payload, quantity: 1 }] };
    }
    case 'REMOVE_ITEM':
      return { ...state, items: state.items.filter(i => i._id !== action.payload) };
    case 'INCREMENT': {
      return {
        ...state,
        items: state.items.map(i =>
          i._id === action.payload ? { ...i, quantity: i.quantity + 1 } : i
        )
      };
    }
    case 'DECREMENT': {
      return {
        ...state,
        items: state.items.map(i =>
          i._id === action.payload ? { ...i, quantity: Math.max(1, i.quantity - 1) } : i
        ).filter(i => i.quantity > 0)
      };
    }
    case 'SET_INSTRUCTIONS':
      return { ...state, specialInstructions: action.payload };
    case 'CLEAR':
      return { items: [], specialInstructions: '' };
    default:
      return state;
  }
};

export const CartProvider = ({ children }) => {
  const [state, dispatch] = useReducer(cartReducer, { items: [], specialInstructions: '' });

  const addItem = useCallback((item) => dispatch({ type: 'ADD_ITEM', payload: item }), []);
  const removeItem = useCallback((id) => dispatch({ type: 'REMOVE_ITEM', payload: id }), []);
  const increment = useCallback((id) => dispatch({ type: 'INCREMENT', payload: id }), []);
  const decrement = useCallback((id) => dispatch({ type: 'DECREMENT', payload: id }), []);
  const setInstructions = useCallback((text) => dispatch({ type: 'SET_INSTRUCTIONS', payload: text }), []);
  const clearCart = useCallback(() => dispatch({ type: 'CLEAR' }), []);

  const itemCount = state.items.reduce((sum, i) => sum + i.quantity, 0);
  const subtotal = state.items.reduce((sum, i) => sum + i.price * i.quantity, 0);

  return (
    <CartContext.Provider value={{
      items: state.items, specialInstructions: state.specialInstructions,
      addItem, removeItem, increment, decrement, setInstructions, clearCart,
      itemCount, subtotal
    }}>
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) throw new Error('useCart must be used within CartProvider');
  return context;
};
