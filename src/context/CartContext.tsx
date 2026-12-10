import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { Product } from "../lib/products";

export interface CartItem {
  productId: string;
  slug: string;
  nome: string;
  preco: number;
  imagem: string;
  tamanho: string;
  quantidade: number;
}

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
}

interface CartContextValue {
  items: CartItem[];
  totalItems: number;
  totalPrice: number;
  addItem: (product: Product, tamanho: string, quantidade?: number) => void;
  removeItem: (productId: string, tamanho: string) => void;
  updateQuantity: (productId: string, tamanho: string, quantidade: number) => void;
  clearCart: () => void;
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
}

const STORAGE_KEY = "llstore_cart_v1";

const CartContext = createContext<CartContextValue | undefined>(undefined);

function loadInitialCart(): CartItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(loadInitialCart);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage quota errors
    }
  }, [items]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (title: string, description?: string) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { id, title, description }]);
      window.setTimeout(() => {
        dismissToast(id);
      }, 3200);
    },
    [dismissToast]
  );

  const addItem = useCallback(
    (product: Product, tamanho: string, quantidade = 1) => {
      setItems((prev) => {
        const existingIndex = prev.findIndex(
          (item) => item.productId === product.id && item.tamanho === tamanho
        );
        if (existingIndex >= 0) {
          const updated = [...prev];
          updated[existingIndex] = {
            ...updated[existingIndex],
            quantidade: updated[existingIndex].quantidade + quantidade,
          };
          return updated;
        }
        return [
          ...prev,
          {
            productId: product.id,
            slug: product.slug,
            nome: product.name,
            preco: product.price,
            imagem: product.images[0] ?? "",
            tamanho,
            quantidade,
          },
        ];
      });
      pushToast(
        "Adicionado ao carrinho",
        `${product.name} (Tam. ${tamanho})`
      );
    },
    [pushToast]
  );

  const removeItem = useCallback((productId: string, tamanho: string) => {
    setItems((prev) =>
      prev.filter(
        (item) => !(item.productId === productId && item.tamanho === tamanho)
      )
    );
  }, []);

  const updateQuantity = useCallback(
    (productId: string, tamanho: string, quantidade: number) => {
      if (quantidade <= 0) {
        removeItem(productId, tamanho);
        return;
      }
      setItems((prev) =>
        prev.map((item) =>
          item.productId === productId && item.tamanho === tamanho
            ? { ...item, quantidade }
            : item
        )
      );
    },
    [removeItem]
  );

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const totalItems = useMemo(
    () => items.reduce((sum, item) => sum + item.quantidade, 0),
    [items]
  );

  const totalPrice = useMemo(
    () => items.reduce((sum, item) => sum + item.preco * item.quantidade, 0),
    [items]
  );

  const value = useMemo(
    () => ({
      items,
      totalItems,
      totalPrice,
      addItem,
      removeItem,
      updateQuantity,
      clearCart,
      toasts,
      dismissToast,
    }),
    [
      items,
      totalItems,
      totalPrice,
      addItem,
      removeItem,
      updateQuantity,
      clearCart,
      toasts,
      dismissToast,
    ]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return ctx;
}
