import {AnimatePresence, motion} from 'framer-motion';
import {Minus, Plus, Trash2, X} from 'lucide-react';
import {Link} from 'react-router-dom';
import {useStore} from '../context/StoreContext';
import {formatBdt} from '../lib/api';

export function CartDrawer() {
  const {
    cart,
    cartCount,
    cartSubtotal,
    cartLensTotal,
    cartDrawerOpen,
    setCartDrawerOpen,
    updateCartQty,
    removeFromCart,
    bootstrap,
    language,
  } = useStore();

  const totalBeforeShipping = cartSubtotal + cartLensTotal;
  const freeThreshold = bootstrap?.settings.freeShippingThreshold ?? 15000;
  const remainingForFree = Math.max(0, freeThreshold - totalBeforeShipping);

  return (
    <AnimatePresence>
      {cartDrawerOpen && (
        <motion.div
          initial={{opacity: 0}}
          animate={{opacity: 1}}
          exit={{opacity: 0}}
          className="fixed inset-0 z-50 bg-obsidian/45 backdrop-blur-[1px] flex justify-end"
          onClick={() => setCartDrawerOpen(false)}
        >
          <motion.aside
            initial={{x: '100%'}}
            animate={{x: 0}}
            exit={{x: '100%'}}
            transition={{duration: 0.25, ease: [0.16, 1, 0.3, 1]}}
            className="w-full max-w-md bg-ivory h-full flex flex-col border-l border-line"
            onClick={(e) => e.stopPropagation()}
            aria-label="Shopping bag"
          >
            <div className="px-6 py-5 border-b border-line flex items-center justify-between">
              <h2 className="font-serif text-2xl text-obsidian">
                {language === 'bn' ? 'শপিং ব্যাগ' : 'Shopping Bag'}{' '}
                <span className="text-sm font-sans text-muted tabular-nums">({cartCount})</span>
              </h2>
              <button
                type="button"
                aria-label="Close shopping bag"
                onClick={() => setCartDrawerOpen(false)}
                className="p-1.5 text-muted hover:text-obsidian cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {cart.length > 0 && (
              <div className="px-6 py-3 bg-sand border-b border-line text-xs text-obsidian">
                {remainingForFree === 0
                  ? 'Unlocked: Complimentary delivery inside Dhaka.'
                  : `Add ${formatBdt(remainingForFree)} more for complimentary Inside Dhaka delivery.`}
              </div>
            )}

            <div className="flex-1 overflow-y-auto px-6 py-5">
              {cart.length === 0 ? (
                <div className="py-16 text-center">
                  <p className="font-serif text-2xl text-obsidian">Your bag is empty</p>
                  <p className="mt-2 text-sm text-muted">Explore our curated sunglasses and optical frames.</p>
                  <Link
                    to="/shop"
                    onClick={() => setCartDrawerOpen(false)}
                    className="mt-6 inline-block px-6 py-2.5 text-xs font-medium tracking-[0.1em] uppercase bg-obsidian text-ivory hover:bg-forest transition-colors"
                  >
                    Shop Collection
                  </Link>
                </div>
              ) : (
                <div className="divide-y divide-line">
                  {cart.map((item) => {
                    const lineUnit = item.unitPrice + (item.lensConfig?.computedAddonPrice || 0);
                    return (
                      <div key={item.key} className="py-4 flex gap-4">
                        <Link
                          to={`/product/${item.slug}`}
                          onClick={() => setCartDrawerOpen(false)}
                          className="w-20 h-16 bg-sand shrink-0 overflow-hidden"
                        >
                          <img src={item.imageUrl} alt={item.title} className="w-full h-full object-cover" />
                        </Link>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="text-[10px] uppercase tracking-[0.12em] text-muted">{item.brandName}</p>
                              <Link
                                to={`/product/${item.slug}`}
                                onClick={() => setCartDrawerOpen(false)}
                                className="text-sm font-medium text-obsidian hover:text-forest line-clamp-1"
                              >
                                {item.title}
                              </Link>
                            </div>
                            <button
                              type="button"
                              aria-label="Remove item"
                              onClick={() => removeFromCart(item.key)}
                              className="text-muted hover:text-red-700 cursor-pointer p-0.5"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <p className="text-xs text-muted mt-0.5">
                            {item.frameColor} · {item.lensColor}
                          </p>

                          {item.lensConfig && (
                            <p className="mt-1.5 text-[11px] text-forest bg-forest/5 px-2 py-1 border border-forest/15">
                              Rx: {item.lensConfig.visionTypeName} · {item.lensConfig.lensBrandName} ({item.lensConfig.lensIndexLabel})
                            </p>
                          )}

                          <div className="mt-3 flex items-center justify-between">
                            <div className="inline-flex items-center border border-line">
                              <button
                                type="button"
                                aria-label="Decrease quantity"
                                onClick={() => updateCartQty(item.key, item.quantity - 1)}
                                className="w-7 h-7 flex items-center justify-center hover:bg-sand cursor-pointer"
                              >
                                <Minus className="w-3 h-3" />
                              </button>
                              <span className="w-8 text-center text-xs tabular-nums">{item.quantity}</span>
                              <button
                                type="button"
                                aria-label="Increase quantity"
                                onClick={() => updateCartQty(item.key, item.quantity + 1)}
                                className="w-7 h-7 flex items-center justify-center hover:bg-sand cursor-pointer"
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                            </div>
                            <span className="text-sm font-medium tabular-nums text-obsidian">
                              {formatBdt(lineUnit * item.quantity)}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {cart.length > 0 && (
              <div className="px-6 py-5 border-t border-line bg-ivory space-y-3">
                <div className="flex justify-between text-xs text-muted">
                  <span>Frames subtotal</span>
                  <span className="tabular-nums text-obsidian">{formatBdt(cartSubtotal)}</span>
                </div>
                {cartLensTotal > 0 && (
                  <div className="flex justify-between text-xs text-muted">
                    <span>Prescription lenses</span>
                    <span className="tabular-nums text-obsidian">{formatBdt(cartLensTotal)}</span>
                  </div>
                )}
                <div className="flex justify-between text-base font-medium text-obsidian pt-2 border-t border-line">
                  <span>Estimated total</span>
                  <span className="tabular-nums">{formatBdt(totalBeforeShipping)}</span>
                </div>
                <p className="text-[11px] text-muted">Delivery & coupon codes calculated at checkout.</p>
                <div className="grid grid-cols-2 gap-3 pt-1">
                  <Link
                    to="/cart"
                    onClick={() => setCartDrawerOpen(false)}
                    className="py-3 text-center text-xs font-medium tracking-[0.1em] uppercase border border-obsidian text-obsidian hover:bg-sand transition-colors"
                  >
                    View Bag
                  </Link>
                  <Link
                    to="/checkout"
                    onClick={() => setCartDrawerOpen(false)}
                    className="py-3 text-center text-xs font-medium tracking-[0.1em] uppercase bg-forest text-ivory hover:bg-obsidian transition-colors"
                  >
                    Checkout
                  </Link>
                </div>
              </div>
            )}
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
