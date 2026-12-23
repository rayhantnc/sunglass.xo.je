import {CheckCircle2} from 'lucide-react';
import {useState} from 'react';
import type {FormEvent} from 'react';
import {Link} from 'react-router-dom';
import {useStore} from '../context/StoreContext';
import {api, formatBdt} from '../lib/api';

function sanitizePhone(value: string): string {
  return value.replace(/\D/g, '').slice(0, 11);
}

export function CheckoutPage() {
  const {cart, cartSubtotal, cartLensTotal, bootstrap, clearCart, authToken, authUser} = useStore();

  const [customerName, setCustomerName] = useState(authUser?.name || '');
  const [email, setEmail] = useState(authUser?.email || '');
  const [phone, setPhone] = useState(sanitizePhone(authUser?.phone || ''));
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [deliveryMethod, setDeliveryMethod] = useState<'INSIDE_DHAKA' | 'OUTSIDE_DHAKA' | 'STORE_PICKUP'>('INSIDE_DHAKA');
  const [paymentMethod, setPaymentMethod] = useState<'COD' | 'BKASH' | 'NAGAD' | 'SSLCOMMERZ'>('COD');

  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<{code: string; discount: number; message: string} | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<{
    orderNumber: string;
    grandTotal: number;
    status: string;
    hasPrescription: boolean;
  } | null>(null);

  const preDiscountTotal = cartSubtotal + cartLensTotal;
  const discount = appliedCoupon?.discount || 0;
  const shippingCost =
    deliveryMethod === 'STORE_PICKUP'
      ? 0
      : deliveryMethod === 'INSIDE_DHAKA' && preDiscountTotal - discount >= (bootstrap?.settings.freeShippingThreshold ?? 15000)
        ? 0
        : deliveryMethod === 'INSIDE_DHAKA'
          ? bootstrap?.settings.insideDhakaShipping ?? 80
          : bootstrap?.settings.outsideDhakaShipping ?? 150;
  const grandTotal = Math.max(0, preDiscountTotal - discount + shippingCost);

  const handleApplyCoupon = async () => {
    if (!couponInput.trim()) return;
    setCouponError(null);
    try {
      const res = await api.validateCoupon(couponInput.trim(), preDiscountTotal);
      setAppliedCoupon({code: res.code, discount: res.discount, message: res.message});
    } catch (err) {
      setAppliedCoupon(null);
      setCouponError(err instanceof Error ? err.message : 'Invalid coupon.');
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (phone.length !== 11) {
      setError('Phone number must be exactly 11 digits (e.g., 017XXXXXXXX).');
      return;
    }
    setSubmitting(true);
    try {
      const zoneLabel = deliveryMethod === 'OUTSIDE_DHAKA' ? 'Outside Dhaka' : 'Dhaka';
      const res = await api.createOrder(
        {
          customerName,
          email,
          phone,
          division: zoneLabel,
          district: zoneLabel,
          address,
          notes,
          deliveryMethod,
          paymentMethod,
          couponCode: appliedCoupon?.code || '',
          items: cart.map((i) => ({
            productId: i.productId,
            variantId: i.variantId,
            quantity: i.quantity,
            lensConfig: i.lensConfig,
          })),
        },
        authToken,
      );
      setConfirmedOrder(res.order);
      clearCart();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Order could not be placed.');
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmedOrder) {
    return (
      <div className="bg-white min-h-[70vh] font-[Arial,Helvetica,sans-serif]">
        <div className="max-w-xl mx-auto px-6 py-24 text-center">
          <CheckCircle2 className="w-12 h-12 text-forest mx-auto mb-5" />
          <h1 className="font-title text-3xl sm:text-4xl text-forest">Order Confirmed</h1>
          <p className="mt-3 text-sm text-obsidian/80">
            Order <strong className="text-obsidian tabular-nums">{confirmedOrder.orderNumber}</strong> has been received with Cash on Delivery.
          </p>
          <div className="mt-6 p-6 bg-white border border-line text-left text-sm space-y-2">
            <div className="flex justify-between">
              <span className="text-muted">Status</span>
              <span className="font-medium text-forest">{confirmedOrder.status}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted">Total Payable</span>
              <span className="font-medium tabular-nums">{formatBdt(confirmedOrder.grandTotal)}</span>
            </div>
            {confirmedOrder.hasPrescription && (
              <p className="pt-2 text-xs text-obsidian/80 border-t border-line">
                Our optical specialist will verify your prescription configuration before lens fitting begins.
              </p>
            )}
          </div>
          <div className="mt-8 flex justify-center gap-4">
            <Link to="/track-order" className="px-6 py-3 bg-forest text-white hover:bg-gold-dark text-xs uppercase tracking-[0.12em] transition-colors">
              Track Order
            </Link>
            <Link to="/shop" className="px-6 py-3 border border-line text-obsidian hover:bg-sand/40 text-xs uppercase tracking-[0.12em] transition-colors">
              Continue Shopping
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="bg-white min-h-[70vh] font-[Arial,Helvetica,sans-serif]">
        <div className="max-w-xl mx-auto px-6 py-24 text-center">
          <h1 className="font-title text-3xl sm:text-4xl text-forest">Nothing to check out</h1>
          <p className="mt-3 font-title text-sm text-forest/85">Add your favorite eyewear to continue</p>
          <Link to="/shop" className="mt-7 inline-block px-7 py-3 bg-forest text-white hover:bg-gold-dark text-xs uppercase tracking-[0.12em] transition-colors">
            Explore Collection
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white min-h-screen font-[Arial,Helvetica,sans-serif]">
      <div className="max-w-[1380px] mx-auto px-6 sm:px-8 py-12">
        <div className="pb-7 border-b border-line text-center">
          <h1 className="font-title text-3xl sm:text-5xl text-forest">Checkout</h1>
          <p className="mt-2 font-title text-xs sm:text-sm text-forest">
            Complete your order in a few simple steps
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-7 space-y-8">
            <section className="space-y-4">
              <h2 className="font-title text-xl sm:text-2xl text-forest">1. Contact &amp; Delivery Details</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-obsidian mb-1.5">Full Name</label>
                  <input
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Enter your full name"
                    className="w-full px-3.5 py-2.5 border border-line bg-white text-sm text-obsidian focus:border-forest focus:outline-none"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-medium text-obsidian">Phone Number (11 Digits)</label>
                    <span className={`text-[11px] tabular-nums ${phone.length === 11 ? 'text-emerald-700 font-semibold' : 'text-muted'}`}>
                      {phone.length}/11
                    </span>
                  </div>
                  <input
                    type="tel"
                    inputMode="numeric"
                    required
                    minLength={11}
                    maxLength={11}
                    pattern="[0-9]{11}"
                    value={phone}
                    onChange={(e) => setPhone(sanitizePhone(e.target.value))}
                    placeholder="01XXXXXXXXX"
                    title="Please enter an exact 11-digit phone number"
                    className="w-full px-3.5 py-2.5 border border-line bg-white text-sm text-obsidian tabular-nums focus:border-forest focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-obsidian mb-1.5">Email Address</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full px-3.5 py-2.5 border border-line bg-white text-sm text-obsidian focus:border-forest focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-obsidian mb-1.5">Delivery Address</label>
                <textarea
                  required
                  rows={2}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="House, road, area, apartment, city"
                  className="w-full px-3.5 py-2.5 border border-line bg-white text-sm text-obsidian focus:border-forest focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-obsidian mb-1.5">Order Notes (optional)</label>
                <input
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Delivery instructions or preferences"
                  className="w-full px-3.5 py-2.5 border border-line bg-white text-sm text-obsidian focus:border-forest focus:outline-none"
                />
              </div>
            </section>

            <section className="space-y-3 pt-6 border-t border-line">
              <h2 className="font-title text-xl sm:text-2xl text-forest">2. Delivery Method</h2>
              {[
                {id: 'INSIDE_DHAKA', label: 'Inside Dhaka Courier', price: bootstrap?.settings.insideDhakaShipping ?? 80},
                {id: 'OUTSIDE_DHAKA', label: 'Outside Dhaka Courier', price: bootstrap?.settings.outsideDhakaShipping ?? 150},
                {id: 'STORE_PICKUP', label: 'Pickup from Optical Desk', price: 0},
              ].map((m) => (
                <label
                  key={m.id}
                  className={`flex items-center justify-between p-4 border cursor-pointer bg-white transition-colors ${
                    deliveryMethod === m.id ? 'border-forest ring-1 ring-forest/20' : 'border-line hover:border-obsidian/40'
                  }`}
                >
                  <span className="flex items-center gap-3 text-sm text-obsidian">
                    <input
                      type="radio"
                      checked={deliveryMethod === m.id}
                      onChange={() => setDeliveryMethod(m.id as 'INSIDE_DHAKA' | 'OUTSIDE_DHAKA' | 'STORE_PICKUP')}
                      className="accent-forest"
                    />
                    <span>{m.label}</span>
                  </span>
                  <span className="text-sm font-medium text-obsidian tabular-nums">
                    {m.price === 0 ? 'Free' : formatBdt(m.price)}
                  </span>
                </label>
              ))}
            </section>

            <section className="space-y-3 pt-6 border-t border-line">
              <h2 className="font-title text-xl sm:text-2xl text-forest">3. Payment Method</h2>
              {(bootstrap?.paymentGateways || []).map((gw) => {
                const disabled = gw.method !== 'COD';
                return (
                  <label
                    key={gw.method}
                    className={`flex items-start justify-between gap-4 p-4 border bg-white ${
                      disabled
                        ? 'border-line opacity-70 cursor-not-allowed'
                        : paymentMethod === gw.method
                          ? 'border-forest ring-1 ring-forest/20 cursor-pointer'
                          : 'border-line cursor-pointer'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <input
                        type="radio"
                        disabled={disabled}
                        checked={paymentMethod === gw.method}
                        onChange={() => setPaymentMethod(gw.method)}
                        className="mt-1 accent-forest"
                      />
                      <div>
                        <p className="text-sm font-medium text-obsidian">{gw.label}</p>
                        <p className="text-xs text-muted mt-0.5">{gw.note}</p>
                      </div>
                    </div>
                    <span className="text-[10px] uppercase tracking-wider text-muted shrink-0">
                      {disabled ? 'Setup required' : 'Active'}
                    </span>
                  </label>
                );
              })}
            </section>
          </div>

          {/* Order Summary */}
          <aside className="lg:col-span-5 border border-line p-6 sm:p-8 bg-white space-y-5 lg:sticky lg:top-28 shadow-[0_4px_20px_rgba(22,18,18,0.05)]">
            <h2 className="font-title text-xl sm:text-2xl text-forest pb-3 border-b border-line">Order Summary</h2>
            <div className="divide-y divide-line">
              {cart.map((item) => (
                <div key={item.key} className="py-3 flex justify-between gap-4 text-sm">
                  <div className="min-w-0">
                    <p className="font-medium text-obsidian truncate">
                      {item.title} × {item.quantity}
                    </p>
                    {item.lensConfig && <p className="text-xs text-forest">Rx: {item.lensConfig.visionTypeName}</p>}
                  </div>
                  <span className="tabular-nums shrink-0 text-obsidian">
                    {formatBdt((item.unitPrice + (item.lensConfig?.computedAddonPrice || 0)) * item.quantity)}
                  </span>
                </div>
              ))}
            </div>

            <div className="pt-3 border-t border-line">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value)}
                  placeholder="Coupon code (try FOCUS10)"
                  className="flex-1 px-3 py-2 text-xs bg-white border border-line focus:border-forest focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleApplyCoupon}
                  className="px-4 py-2 text-xs uppercase tracking-wider border border-forest text-forest hover:bg-forest hover:text-white transition-colors cursor-pointer"
                >
                  Apply
                </button>
              </div>
              {appliedCoupon && <p className="mt-1.5 text-xs text-forest">{appliedCoupon.message}</p>}
              {couponError && <p className="mt-1.5 text-xs text-red-700">{couponError}</p>}
            </div>

            <dl className="space-y-2 text-sm pt-3 border-t border-line">
              <div className="flex justify-between">
                <dt className="text-muted">Frames Subtotal</dt>
                <dd className="tabular-nums text-obsidian">{formatBdt(cartSubtotal)}</dd>
              </div>
              {cartLensTotal > 0 && (
                <div className="flex justify-between">
                  <dt className="text-muted">Prescription Lenses</dt>
                  <dd className="tabular-nums text-obsidian">{formatBdt(cartLensTotal)}</dd>
                </div>
              )}
              {discount > 0 && (
                <div className="flex justify-between text-forest">
                  <dt>Discount</dt>
                  <dd className="tabular-nums">-{formatBdt(discount)}</dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt className="text-muted">Shipping</dt>
                <dd className="tabular-nums text-obsidian">{shippingCost === 0 ? 'Free' : formatBdt(shippingCost)}</dd>
              </div>
            </dl>

            <div className="flex justify-between items-baseline pt-4 border-t border-line">
              <span className="font-title text-base text-forest">Grand Total</span>
              <span className="text-2xl sm:text-3xl font-bold text-obsidian tabular-nums">{formatBdt(grandTotal)}</span>
            </div>

            {error && <p className="text-xs font-medium text-red-700">{error}</p>}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-4 text-xs font-semibold uppercase tracking-[0.14em] bg-forest text-white hover:bg-gold-dark transition-colors cursor-pointer disabled:opacity-50"
            >
              {submitting ? 'Confirming Order…' : 'Place Order (Cash on Delivery)'}
            </button>
          </aside>
        </form>
      </div>
    </div>
  );
}
