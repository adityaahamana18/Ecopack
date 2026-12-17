import { createContext, useCallback, useContext, useMemo, useState } from 'react';

const CART_STORAGE_KEY = 'ecopack-cart-v1';
const CartContext = createContext(null);

function isValidCartItem(item) {
  const product = item?.product;
  return Boolean(
    product
    && typeof product._id === 'string'
    && typeof product.slug === 'string'
    && typeof product.name === 'string'
    && Number.isFinite(product.price)
    && product.price >= 0
    && Number.isInteger(product.minimumOrderQuantity)
    && product.minimumOrderQuantity > 0
    && Number.isInteger(item.quantity)
    && item.quantity >= product.minimumOrderQuantity
    && (product.isDemoData || item.quantity <= product.availableStock),
  );
}

function readStoredCart() {
  try {
    const stored = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!stored) return { items: [], error: '' };

    let parsed;
    try {
      parsed = JSON.parse(stored);
    } catch {
      return { items: [], error: 'The saved cart could not be read. Clear it to start a new cart.' };
    }

    if (!Array.isArray(parsed)) {
      return { items: [], error: 'The saved cart format is invalid. Clear it to start a new cart.' };
    }

    const validItems = parsed.filter(isValidCartItem);
    return {
      items: validItems,
      error: validItems.length === parsed.length
        ? ''
        : 'Some saved cart items were invalid and have been excluded.',
    };
  } catch {
    return {
      items: [],
      error: 'Browser storage is unavailable. Cart changes will last only for this session.',
    };
  }
}

function makeProductSnapshot(product) {
  const productId = product?._id ?? product?.id;
  if (typeof productId !== 'string'
    || typeof product.slug !== 'string'
    || typeof product.name !== 'string'
    || !Number.isFinite(product.price)
    || product.price < 0
    || !Number.isInteger(product.minimumOrderQuantity)
    || product.minimumOrderQuantity < 1) {
    throw new Error('This product has incomplete information and cannot be added to the cart.');
  }

  return {
    _id: productId,
    slug: product.slug,
    name: product.name,
    category: product.category || 'Packaging',
    description: product.description || '',
    price: product.price,
    minimumOrderQuantity: product.minimumOrderQuantity,
    availableStock: Number.isInteger(product.availableStock) ? product.availableStock : 0,
    material: product.material || '',
    dimensions: product.dimensions || '',
    image: product.image || '',
    isDemoData: product.isDemoData === true,
  };
}

function validateQuantity(product, quantity) {
  if (!Number.isInteger(quantity) || quantity < product.minimumOrderQuantity) {
    throw new Error(`Minimum order for ${product.name} is ${product.minimumOrderQuantity.toLocaleString('en-IN')} units.`);
  }

  if (!product.isDemoData && quantity > product.availableStock) {
    throw new Error(`Only ${product.availableStock.toLocaleString('en-IN')} units are currently listed as available.`);
  }
}

export function CartProvider({ children }) {
  const [initialCart] = useState(readStoredCart);
  const [items, setItems] = useState(initialCart.items);
  const [storageError, setStorageError] = useState(initialCart.error);

  const persistItems = useCallback((nextItems) => {
    setItems(nextItems);
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(nextItems));
      setStorageError('');
    } catch {
      setStorageError('Cart storage is unavailable. Your changes will last only for this session.');
    }
  }, []);

  const addToCart = useCallback((product, quantity) => {
    const snapshot = makeProductSnapshot(product);
    if (!Number.isInteger(quantity) || quantity < 1) {
      throw new Error('Enter a valid product quantity.');
    }

    const existing = items.find((item) => item.product._id === snapshot._id);
    const nextQuantity = (existing?.quantity || 0) + quantity;
    validateQuantity(snapshot, nextQuantity);

    const nextItems = existing
      ? items.map((item) => (
        item.product._id === snapshot._id
          ? { product: snapshot, quantity: nextQuantity }
          : item
      ))
      : [...items, { product: snapshot, quantity: nextQuantity }];

    persistItems(nextItems);
  }, [items, persistItems]);

  const updateQuantity = useCallback((productId, quantity) => {
    const existing = items.find((item) => item.product._id === productId);
    if (!existing) throw new Error('This product is no longer in the cart.');
    validateQuantity(existing.product, quantity);

    persistItems(items.map((item) => (
      item.product._id === productId ? { ...item, quantity } : item
    )));
  }, [items, persistItems]);

  const removeFromCart = useCallback((productId) => {
    persistItems(items.filter((item) => item.product._id !== productId));
  }, [items, persistItems]);

  const clearCart = useCallback(() => {
    setItems([]);
    try {
      window.localStorage.removeItem(CART_STORAGE_KEY);
      setStorageError('');
    } catch {
      setStorageError('The cart was cleared for this session, but browser storage could not be updated.');
    }
  }, []);

  const subtotal = items.reduce((total, item) => total + item.product.price * item.quantity, 0);
  const value = useMemo(() => ({
    items,
    itemCount: items.length,
    unitCount: items.reduce((total, item) => total + item.quantity, 0),
    subtotal,
    storageError,
    addToCart,
    updateQuantity,
    removeFromCart,
    clearCart,
  }), [items, subtotal, storageError, addToCart, updateQuantity, removeFromCart, clearCart]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider.');
  }
  return context;
}
