import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { DbProduct } from '@/lib/database';
import { toast } from '@/components/ui/use-toast';

export interface CartItem {
  product: DbProduct;
}

interface CartContextType {
  items: CartItem[];
  addToCart: (product: DbProduct) => void;
  removeFromCart: (productId: string) => void;
  clearCart: () => void;
  totalItems: number;
  isInCart: (productId: string) => boolean;
}

const CartContext = createContext<CartContextType>({
  items: [],
  addToCart: () => {},
  removeFromCart: () => {},
  clearCart: () => {},
  totalItems: 0,
  isInCart: () => false,
});

export const useCart = () => useContext(CartContext);

const CART_STORAGE_KEY = 'matritwa_cart';

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [items, setItems] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Persist to localStorage
  useEffect(() => {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
  }, [items]);

  const addToCart = useCallback((product: DbProduct) => {
    setItems((prev) => {
      const existing = prev.find((item) => item.product.id === product.id);
      if (existing) {
        toast({ title: 'Already in cart', description: `${product.title} is already in your cart.` });
        return prev;
      }
      toast({ title: 'Added to cart', description: `${product.title} added to your cart.` });
      return [...prev, { product }];
    });
  }, []);

  const removeFromCart = useCallback((productId: string) => {
    setItems((prev) => prev.filter((item) => item.product.id !== productId));
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const totalItems = items.length;

  const isInCart = useCallback(
    (productId: string) => items.some((item) => item.product.id === productId),
    [items]
  );

  return (
    <CartContext.Provider
      value={{ items, addToCart, removeFromCart, clearCart, totalItems, isInCart }}
    >
      {children}
    </CartContext.Provider>
  );
};
