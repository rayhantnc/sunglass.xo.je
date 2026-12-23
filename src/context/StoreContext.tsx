import {createContext, useCallback, useContext, useEffect, useState} from 'react';
import type {ReactNode} from 'react';
import {api} from '../lib/api';
import type {BootstrapData, CartItem, Language, LensConfig, Product, ProductVariant, SafeUser} from '../types/store';

interface StoreContextValue {
  bootstrap: BootstrapData | null;
  loading: boolean;
  error: string | null;
  refreshBootstrap: () => Promise<void>;
  language: Language;
  setLanguage: (lang: Language) => void;
  cart: CartItem[];
  cartCount: number;
  cartSubtotal: number;
  cartLensTotal: number;
  cartDrawerOpen: boolean;
  setCartDrawerOpen: (open: boolean) => void;
  addToCart: (product: Product, variant: ProductVariant | null, quantity?: number, lensConfig?: LensConfig | null) => void;
  updateCartQty: (key: string, quantity: number) => void;
  removeFromCart: (key: string) => void;
  clearCart: () => void;
  wishlist: number[];
  toggleWishlist: (productId: number) => void;
  compareList: Product[];
  toggleCompare: (product: Product) => void;
  recentlyViewed: Product[];
  trackRecentlyViewed: (product: Product) => void;
  quickViewProduct: Product | null;
  setQuickViewProduct: (product: Product | null) => void;
  authUser: SafeUser | null;
  authToken: string | null;
  setSession: (user: SafeUser, token: string) => void;
  logout: () => void;
  toast: string | null;
  showToast: (msg: string) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

const CART_KEY = 'focus_optics_cart_v1';
const WISHLIST_KEY = 'focus_optics_wishlist_v1';
const RECENT_KEY = 'focus_optics_recent_v1';
const LANG_KEY = 'focus_optics_lang_v1';

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function StoreProvider({children}: {children: ReactNode}) {
  const [bootstrap, setBootstrap] = useState<BootstrapData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [language, setLanguageState] = useState<Language>(() => readJson<Language>(LANG_KEY, 'en'));
  const [cart, setCart] = useState<CartItem[]>(() => readJson<CartItem[]>(CART_KEY, []));
  const [wishlist, setWishlist] = useState<number[]>(() => readJson<number[]>(WISHLIST_KEY, []));
  const [recentlyViewed, setRecentlyViewed] = useState<Product[]>(() => readJson<Product[]>(RECENT_KEY, []));
  const [compareList, setCompareList] = useState<Product[]>([]);
  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  // Session token kept strictly in JS memory (never written to localStorage/sessionStorage)
  const [authUser, setAuthUser] = useState<SafeUser | null>(null);
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2800);
  }, []);

  const refreshBootstrap = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.bootstrap();
      setBootstrap(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load store.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshBootstrap();
  }, [refreshBootstrap]);

  useEffect(() => {
    document.documentElement.lang = language;
    try {
      localStorage.setItem(LANG_KEY, JSON.stringify(language));
    } catch {
      // ignore
    }
  }, [language]);

  useEffect(() => {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch {
      // ignore
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem(WISHLIST_KEY, JSON.stringify(wishlist));
    } catch {
      // ignore
    }
  }, [wishlist]);

  useEffect(() => {
    try {
      localStorage.setItem(RECENT_KEY, JSON.stringify(recentlyViewed.slice(0, 6)));
    } catch {
      // ignore
    }
  }, [recentlyViewed]);

  const setLanguage = useCallback((lang: Language) => {
    setLanguageState(lang);
  }, []);

  const addToCart = useCallback(
    (product: Product, variant: ProductVariant | null, quantity = 1, lensConfig: LensConfig | null = null) => {
      const chosen = variant || product.variants[0] || null;
      const unitPrice = chosen
        ? chosen.salePrice !== null && chosen.salePrice < chosen.price
          ? chosen.salePrice
          : chosen.price
        : product.salePrice !== null && product.salePrice < product.price
          ? product.salePrice
          : product.price;
      const lensSig = lensConfig
        ? `${lensConfig.visionTypeSlug}|${lensConfig.lensBrandSlug}|${lensConfig.lensIndexCode}|${lensConfig.optionCodes.join(',')}|${lensConfig.method}`
        : 'frame-only';
      const key = `${product.id}:${chosen?.id ?? 'default'}:${lensSig}`;

      setCart((prev) => {
        const existing = prev.find((i) => i.key === key);
        if (existing) {
          return prev.map((i) => (i.key === key ? {...i, quantity: Math.min(20, i.quantity + quantity)} : i));
        }
        return [
          ...prev,
          {
            key,
            productId: product.id,
            slug: product.slug,
            brandName: product.brandName,
            title: product.title,
            variantId: chosen?.id ?? null,
            frameColor: chosen?.frameColor || 'Standard',
            lensColor: chosen?.lensColor || 'Standard',
            sku: chosen?.sku || product.sku,
            imageUrl: chosen?.imageUrl || product.images[0]?.url || '',
            unitPrice,
            quantity,
            lensConfig,
          },
        ];
      });
      setCartDrawerOpen(true);
      showToast(language === 'bn' ? 'ব্যাগে যোগ করা হয়েছে' : 'Added to shopping bag');
    },
    [language, showToast],
  );

  const updateCartQty = useCallback((key: string, quantity: number) => {
    if (quantity <= 0) {
      setCart((prev) => prev.filter((i) => i.key !== key));
      return;
    }
    setCart((prev) => prev.map((i) => (i.key === key ? {...i, quantity: Math.min(20, quantity)} : i)));
  }, []);

  const removeFromCart = useCallback((key: string) => {
    setCart((prev) => prev.filter((i) => i.key !== key));
  }, []);

  const clearCart = useCallback(() => setCart([]), []);

  const toggleWishlist = useCallback(
    (productId: number) => {
      setWishlist((prev) => {
        const exists = prev.includes(productId);
        showToast(
          exists
            ? language === 'bn'
              ? 'উইশলিস্ট থেকে সরানো হয়েছে'
              : 'Removed from wishlist'
            : language === 'bn'
              ? 'উইশলিস্টে সংরক্ষিত'
              : 'Saved to wishlist',
        );
        return exists ? prev.filter((id) => id !== productId) : [...prev, productId];
      });
    },
    [language, showToast],
  );

  const toggleCompare = useCallback(
    (product: Product) => {
      setCompareList((prev) => {
        if (prev.some((p) => p.id === product.id)) {
          return prev.filter((p) => p.id !== product.id);
        }
        if (prev.length >= 3) {
          showToast('Compare up to 3 frames at a time.');
          return prev;
        }
        showToast(`Added ${product.title} to compare.`);
        return [...prev, product];
      });
    },
    [showToast],
  );

  const trackRecentlyViewed = useCallback((product: Product) => {
    setRecentlyViewed((prev) => [product, ...prev.filter((p) => p.id !== product.id)].slice(0, 6));
  }, []);

  const setSession = useCallback((user: SafeUser, token: string) => {
    setAuthUser(user);
    setAuthToken(token);
  }, []);

  const logout = useCallback(() => {
    setAuthUser(null);
    setAuthToken(null);
    showToast('Signed out.');
  }, [showToast]);

  const cartCount = cart.reduce((sum, i) => sum + i.quantity, 0);
  const cartSubtotal = cart.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);
  const cartLensTotal = cart.reduce((sum, i) => sum + (i.lensConfig?.computedAddonPrice || 0) * i.quantity, 0);

  return (
    <StoreContext.Provider
      value={{
        bootstrap,
        loading,
        error,
        refreshBootstrap,
        language,
        setLanguage,
        cart,
        cartCount,
        cartSubtotal,
        cartLensTotal,
        cartDrawerOpen,
        setCartDrawerOpen,
        addToCart,
        updateCartQty,
        removeFromCart,
        clearCart,
        wishlist,
        toggleWishlist,
        compareList,
        toggleCompare,
        recentlyViewed,
        trackRecentlyViewed,
        quickViewProduct,
        setQuickViewProduct,
        authUser,
        authToken,
        setSession,
        logout,
        toast,
        showToast,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
