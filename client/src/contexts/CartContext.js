import React, { createContext, useContext, useReducer, useEffect } from 'react';
import toast from 'react-hot-toast';

const CartContext = createContext();

const initialState = {
  items: [],
  total: 0,
  itemCount: 0
};

const cartReducer = (state, action) => {
  switch (action.type) {
    case 'ADD_ITEM':
      const existingItem = state.items.find(item => 
        item.product._id === action.payload.product._id && 
        item.size === action.payload.size && 
        item.color === action.payload.color
      );

      if (existingItem) {
        const updatedItems = state.items.map(item =>
          item.product._id === action.payload.product._id && 
          item.size === action.payload.size && 
          item.color === action.payload.color
            ? { ...item, quantity: item.quantity + action.payload.quantity }
            : item
        );
        
        const newTotal = updatedItems.reduce((sum, item) => 
          sum + (item.product.price * item.quantity), 0
        );
        
        const newItemCount = updatedItems.reduce((sum, item) => sum + item.quantity, 0);
        
        return {
          ...state,
          items: updatedItems,
          total: newTotal,
          itemCount: newItemCount
        };
      } else {
        const newItems = [...state.items, action.payload];
        const newTotal = newItems.reduce((sum, item) => 
          sum + (item.product.price * item.quantity), 0
        );
        const newItemCount = newItems.reduce((sum, item) => sum + item.quantity, 0);
        
        return {
          ...state,
          items: newItems,
          total: newTotal,
          itemCount: newItemCount
        };
      }

    case 'REMOVE_ITEM':
      const filteredItems = state.items.filter((_, index) => index !== action.payload);
      const newTotal = filteredItems.reduce((sum, item) => 
        sum + (item.product.price * item.quantity), 0
      );
      const newItemCount = filteredItems.reduce((sum, item) => sum + item.quantity, 0);
      
      return {
        ...state,
        items: filteredItems,
        total: newTotal,
        itemCount: newItemCount
      };

    case 'UPDATE_QUANTITY':
      const updatedItems = state.items.map((item, index) =>
        index === action.payload.index
          ? { ...item, quantity: action.payload.quantity }
          : item
      );
      
      const updatedTotal = updatedItems.reduce((sum, item) => 
        sum + (item.product.price * item.quantity), 0
      );
      const updatedItemCount = updatedItems.reduce((sum, item) => sum + item.quantity, 0);
      
      return {
        ...state,
        items: updatedItems,
        total: updatedTotal,
        itemCount: updatedItemCount
      };

    case 'CLEAR_CART':
      return {
        ...state,
        items: [],
        total: 0,
        itemCount: 0
      };

    case 'LOAD_CART':
      return {
        ...state,
        items: action.payload.items || [],
        total: action.payload.total || 0,
        itemCount: action.payload.itemCount || 0
      };

    default:
      return state;
  }
};

export const CartProvider = ({ children }) => {
  const [state, dispatch] = useReducer(cartReducer, initialState);

  // Load cart from localStorage on mount
  useEffect(() => {
    const savedCart = localStorage.getItem('cart');
    if (savedCart) {
      try {
        const parsedCart = JSON.parse(savedCart);
        dispatch({ type: 'LOAD_CART', payload: parsedCart });
      } catch (error) {
        console.error('Error loading cart from localStorage:', error);
        localStorage.removeItem('cart');
      }
    }
  }, []);

  // Save cart to localStorage whenever it changes
  useEffect(() => {
    localStorage.setItem('cart', JSON.stringify({
      items: state.items,
      total: state.total,
      itemCount: state.itemCount
    }));
  }, [state.items, state.total, state.itemCount]);

  // Add item to cart
  const addToCart = (product, quantity = 1, size = null, color = null) => {
    const cartItem = {
      product,
      quantity,
      size,
      color,
      price: product.price
    };

    dispatch({ type: 'ADD_ITEM', payload: cartItem });
    
    const sizeText = size ? ` (${size})` : '';
    const colorText = color ? ` - ${color}` : '';
    toast.success(`${product.name}${sizeText}${colorText} added to cart!`);
  };

  // Remove item from cart
  const removeFromCart = (index) => {
    const item = state.items[index];
    dispatch({ type: 'REMOVE_ITEM', payload: index });
    toast.success(`${item.product.name} removed from cart`);
  };

  // Update item quantity
  const updateQuantity = (index, quantity) => {
    if (quantity <= 0) {
      removeFromCart(index);
      return;
    }

    const item = state.items[index];
    if (quantity > item.product.stock) {
      toast.error(`Only ${item.product.stock} items available in stock`);
      return;
    }

    dispatch({ type: 'UPDATE_QUANTITY', payload: { index, quantity } });
  };

  // Clear cart
  const clearCart = () => {
    dispatch({ type: 'CLEAR_CART' });
    toast.success('Cart cleared');
  };

  // Get cart item by product ID, size, and color
  const getCartItem = (productId, size = null, color = null) => {
    return state.items.find(item => 
      item.product._id === productId && 
      item.size === size && 
      item.color === color
    );
  };

  // Check if product is in cart
  const isInCart = (productId, size = null, color = null) => {
    return getCartItem(productId, size, color) !== undefined;
  };

  // Get cart item count for a specific product
  const getProductQuantity = (productId, size = null, color = null) => {
    const item = getCartItem(productId, size, color);
    return item ? item.quantity : 0;
  };

  const value = {
    ...state,
    addToCart,
    removeFromCart,
    updateQuantity,
    clearCart,
    getCartItem,
    isInCart,
    getProductQuantity
  };

  return (
    <CartContext.Provider value={value}>
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
}; 