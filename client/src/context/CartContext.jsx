import { useCallback, useEffect, useMemo, useState } from 'react';
import api from '../api';
import { CartContext } from './CartContext';

const toNumber = (v) => {
  const n = typeof v === 'string' ? Number(v) : v;
  return Number.isFinite(n) ? n : 0;
};

const computeTotals = (items) => {
  const subtotal = items.reduce((sum, it) => sum + toNumber(it.subtotal ?? it.price * it.quantity), 0);
  return { subtotal };
};

export function CartProvider({ children }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [discountCode, setDiscountCode] = useState('');
  const [discountResult, setDiscountResult] = useState(null);

  const refreshCart = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/cart');
      const nextItems = Array.isArray(res.data?.items) ? res.data.items : [];
      setItems(nextItems);
    } catch (e) {
      const msg = e.response?.data?.message || 'Failed to load cart.';
      setError(e.response?.status === 401 ? 'Please log in to use your cart.' : msg);
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = window.setTimeout(() => {
      refreshCart();
    }, 0);
    return () => window.clearTimeout(t);
  }, [refreshCart]);

  const removeItem = useCallback(async (bookId) => {
    if (!bookId) return;
    setError('');
    try {
      await api.delete(`/cart/${bookId}`);
      setItems((prev) => prev.filter((it) => String(it.book_id) !== String(bookId)));
    } catch (e) {
      setError(e.response?.data?.message || 'Failed to remove item.');
      throw e;
    }
  }, []);

  const setLineQuantity = useCallback(
    async (bookId, nextQty) => {
      if (!bookId) return;
      const q = Math.floor(Number(nextQty));
      setError('');
      try {
        if (!Number.isFinite(q) || q <= 0) {
          await api.delete(`/cart/${bookId}`);
          setItems((prev) => prev.filter((it) => String(it.book_id) !== String(bookId)));
          return;
        }
        await api.put(`/cart/${bookId}`, { quantity: q });
        await refreshCart();
      } catch (e) {
        setError(e.response?.data?.message || 'Could not update quantity.');
        throw e;
      }
    },
    [refreshCart],
  );

  const addToCart = useCallback(
    async (bookId, quantity = 1) => {
      if (!bookId) return;
      const q = Math.max(1, Math.floor(Number(quantity)) || 1);
      setError('');
      try {
        await api.post('/cart', { book_id: bookId, quantity: q });
        await refreshCart();
      } catch (e) {
        const msg = e.response?.data?.message || 'Could not add to cart.';
        setError(msg);
        throw e;
      }
    },
    [refreshCart],
  );

  const totals = useMemo(() => computeTotals(items), [items]);

  const applyDiscount = useCallback(async () => {
    const c = discountCode.trim();
    if (!c) {
      setDiscountResult({ valid: false, message: 'Enter a discount code.' });
      return { valid: false };
    }
    if (totals.subtotal <= 0) {
      setDiscountResult({ valid: false, message: 'Add items before applying a discount.' });
      return { valid: false };
    }
    try {
      const res = await api.get('/discounts/preview', { params: { code: c } });
      const d = res.data;
      if (!d.valid) {
        const result = { valid: false, message: d.message || 'Invalid code.' };
        setDiscountResult(result);
        return result;
      }
      const pct = Number(d.discount_pct);
      const result = {
        valid: true,
        type: 'percent',
        value: pct,
        message: d.message || `${pct}% discount applied.`,
      };
      setDiscountResult(result);
      return result;
    } catch (e) {
      const result = {
        valid: false,
        message: e.response?.data?.message || 'Could not validate code.',
      };
      setDiscountResult(result);
      return result;
    }
  }, [discountCode, totals.subtotal]);

  const clearDiscount = useCallback(() => {
    setDiscountCode('');
    setDiscountResult(null);
  }, []);

  const discountedTotal = useMemo(() => {
    const subtotal = totals.subtotal;
    if (!discountResult?.valid) return subtotal;
    if (discountResult.type === 'percent') {
      return Math.max(0, subtotal * (1 - discountResult.value / 100));
    }
    if (discountResult.type === 'amount') {
      return Math.max(0, subtotal - discountResult.value);
    }
    return subtotal;
  }, [discountResult, totals.subtotal]);

  const value = useMemo(
    () => ({
      items,
      loading,
      error,
      refreshCart,
      removeItem,
      setLineQuantity,
      addToCart,
      discountCode,
      setDiscountCode,
      discountResult,
      applyDiscount,
      clearDiscount,
      totals,
      discountedTotal,
    }),
    [
      items,
      loading,
      error,
      refreshCart,
      removeItem,
      setLineQuantity,
      addToCart,
      discountCode,
      discountResult,
      applyDiscount,
      clearDiscount,
      totals,
      discountedTotal,
    ],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}
