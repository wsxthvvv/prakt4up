import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useAuth } from './AuthContext';
import { api } from '../api';

const CartContext = createContext({ count: 0, refresh: () => {} });

export function CartProvider({ children }) {
  const { user } = useAuth();
  const [count, setCount] = useState(0);

  const refresh = useCallback(() => {
    if (!user) {
      setCount(0);
      return;
    }
    api.cart.get()
      .then((res) => {
        const total = (res.items || []).reduce((s, i) => s + (i.quantity || 0), 0);
        setCount(total);
      })
      .catch(() => setCount(0));
  }, [user]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return (
    <CartContext.Provider value={{ count: count ?? 0, refresh }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  return useContext(CartContext);
}
