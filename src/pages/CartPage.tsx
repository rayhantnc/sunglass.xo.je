import {Minus, Plus, Trash2} from 'lucide-react';
import {Link} from 'react-router-dom';
import {useStore} from '../context/StoreContext';
import {formatBdt} from '../lib/api';

export function CartPage() {
  const {cart, cartSubtotal, cartLensTotal, updateCartQty, removeFromCart} = useStore();
  const total = cartSubtotal + cartLensTotal;

  return (
    <div className="max-w-[1380px] mx-auto px-6 sm:px-8 py-12">
      <h1 className="font-serif text-4xl sm:text-5xl text-obsidian pb-8 border-b border-line">Shopping Bag</h1>

      {cart.length === 0 ? (
        <div className="py-20 text-center">
          <p className="font-serif text-2xl text-obsidian">Your bag is currently empty.</p>
          <Link to="/shop" className="mt-6 inline-block px-7 py-3 bg-obsidian text-ivory text-xs uppercase tracking-[0.12em]">
            Continue Shopping
          </Link>
        </div>
      ) : (
        <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-8 divide-y divide-line border-b border-line">
            {cart.map((item) => {
              const unit = item.unitPrice + (item.lensConfig?.computedAddonPrice || 0);
              return (
                <div key={item.key} className="py-6 flex flex-col sm:flex-row gap-5">
                  <img src={item.imageUrl} alt={item.title} className="w-28 h-20 object-cover bg-sand shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-[11px] uppercase tracking-wider text-muted">{item.brandName}</p>
                    <Link to={`/product/${item.slug}`} className="font-serif text-2xl text-obsidian hover:text-forest">
                      {item.title}
                    </Link>
                    <p className="text-xs text-muted mt-1">{item.frameColor} · {item.lensColor} · SKU {item.sku}</p>
                    {item.lensConfig && (
                      <p className="mt-2 text-xs text-forest">
                        Prescription Lens: {item.lensConfig.visionTypeName} · {item.lensConfig.lensBrandName} · {item.lensConfig.lensIndexLabel}
                        {item.lensConfig.optionNames.length > 0 ? ` · ${item.lensConfig.optionNames.join(', ')}` : ''}
                      </p>
                    )}
                    <div className="mt-4 flex items-center justify-between gap-4">
                      <div className="inline-flex items-center border border-line">
                        <button type="button" onClick={() => updateCartQty(item.key, item.quantity - 1)} className="w-8 h-8 flex items-center justify-center cursor-pointer"><Minus className="w-3.5 h-3.5" /></button>
                        <span className="w-10 text-center text-sm tabular-nums">{item.quantity}</span>
                        <button type="button" onClick={() => updateCartQty(item.key, item.quantity + 1)} className="w-8 h-8 flex items-center justify-center cursor-pointer"><Plus className="w-3.5 h-3.5" /></button>
                      </div>
                      <div className="flex items-center gap-4">
                        <span className="text-base font-medium tabular-nums">{formatBdt(unit * item.quantity)}</span>
                        <button type="button" onClick={() => removeFromCart(item.key)} className="text-muted hover:text-red-700 cursor-pointer"><Trash2 className="w-4 h-4" /></button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <aside className="lg:col-span-4 border border-line p-6 bg-sand space-y-4">
            <h2 className="font-serif text-2xl pb-3 border-b border-line">Order Summary</h2>
            <div className="flex justify-between text-sm"><span className="text-muted">Frames Subtotal</span><span className="tabular-nums">{formatBdt(cartSubtotal)}</span></div>
            <div className="flex justify-between text-sm"><span className="text-muted">Prescription Lenses</span><span className="tabular-nums">{formatBdt(cartLensTotal)}</span></div>
            <div className="flex justify-between text-lg font-medium pt-3 border-t border-line">
              <span>Estimated Total</span>
              <span className="tabular-nums">{formatBdt(total)}</span>
            </div>
            <Link to="/checkout" className="block w-full py-3.5 text-center text-xs font-medium uppercase tracking-[0.14em] bg-forest text-ivory hover:bg-obsidian transition-colors">
              Proceed to Checkout
            </Link>
          </aside>
        </div>
      )}
    </div>
  );
}
