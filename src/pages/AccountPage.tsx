import {useEffect, useState} from 'react';
import type {FormEvent} from 'react';
import {Link, useSearchParams} from 'react-router-dom';
import {ProductCard} from '../components/ProductCard';
import {useStore} from '../context/StoreContext';
import {api, formatBdt} from '../lib/api';
import type {Order, Product} from '../types/store';

export function AccountPage() {
  const [searchParams] = useSearchParams();
  const {authUser, authToken, setSession, logout, wishlist, bootstrap} = useStore();
  const [tab, setTab] = useState(searchParams.get('tab') || 'orders');
  const [mode, setMode] = useState<'login' | 'register'>('login');

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);

  const [summary, setSummary] = useState<{
    orders: Order[];
    addresses: Array<{id: number; label: string; fullName: string; phone: string; division: string; district: string; street: string}>;
    prescriptions: Array<{id: number; label: string; status: string; config: {visionTypeName: string; lensBrandName: string; lensIndexLabel: string}}>;
    returns: Array<{id: number; orderNumber: string; reason: string; status: string}>;
  } | null>(null);

  const [wishlistProducts, setWishlistProducts] = useState<Product[]>([]);
  const [addrLabel, setAddrLabel] = useState('Home');
  const [addrStreet, setAddrStreet] = useState('');
  const [retOrder, setRetOrder] = useState('');
  const [retReason, setRetReason] = useState('');

  useEffect(() => {
    const requested = searchParams.get('tab');
    if (requested) setTab(requested);
  }, [searchParams]);

  useEffect(() => {
    if (!authToken) return;
    api.accountSummary(authToken).then(setSummary).catch(() => {});
  }, [authToken]);

  useEffect(() => {
    if (tab !== 'wishlist' || wishlist.length === 0) {
      setWishlistProducts([]);
      return;
    }
    api
      .products(new URLSearchParams({perPage: '48'}))
      .then((res) => setWishlistProducts(res.products.filter((p) => wishlist.includes(p.id))))
      .catch(() => {});
  }, [tab, wishlist]);

  const handleAuth = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    try {
      const res =
        mode === 'login'
          ? await api.login({email, password})
          : await api.register({name, email, phone, password});
      setSession(res.user, res.token);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Authentication failed.');
    }
  };

  const handleAddAddress = async (e: FormEvent) => {
    e.preventDefault();
    if (!authToken || !authUser) return;
    await api.addAddress(
      {
        label: addrLabel,
        fullName: authUser.name,
        phone: authUser.phone || '+8801733808686',
        division: 'Dhaka',
        district: 'Dhaka',
        street: addrStreet,
      },
      authToken,
    );
    setAddrStreet('');
    const next = await api.accountSummary(authToken);
    setSummary(next);
  };

  const handleReturn = async (e: FormEvent) => {
    e.preventDefault();
    if (!authToken) return;
    await api.requestReturn({orderNumber: retOrder, reason: retReason}, authToken);
    setRetOrder('');
    setRetReason('');
    const next = await api.accountSummary(authToken);
    setSummary(next);
  };

  if (tab === 'wishlist' && !authUser) {
    return (
      <div className="max-w-[1380px] mx-auto px-6 sm:px-8 py-12">
        <div className="flex items-end justify-between pb-8 border-b border-line">
          <h1 className="font-serif text-4xl text-obsidian">Saved Wishlist ({wishlist.length})</h1>
          <button type="button" onClick={() => setTab('orders')} className="text-xs uppercase tracking-wider text-forest hover:underline cursor-pointer">
            Sign in for account
          </button>
        </div>
        {wishlistProducts.length === 0 ? (
          <p className="py-16 text-sm text-muted">You have not saved any frames yet.</p>
        ) : (
          <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-7">
            {wishlistProducts.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        )}
      </div>
    );
  }

  if (!authUser) {
    return (
      <div className="max-w-md mx-auto px-6 py-16">
        <h1 className="font-serif text-4xl text-obsidian">{mode === 'login' ? 'Sign In' : 'Create Account'}</h1>
        <p className="mt-2 text-sm text-muted">
          Track eyewear orders, manage saved addresses, and review prescriptions.
        </p>

        <div className="mt-6 flex border-b border-line">
          <button
            type="button"
            onClick={() => setMode('login')}
            className={`pb-2.5 px-4 text-xs uppercase tracking-wider border-b-2 cursor-pointer ${mode === 'login' ? 'border-obsidian text-obsidian font-medium' : 'border-transparent text-muted'}`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => setMode('register')}
            className={`pb-2.5 px-4 text-xs uppercase tracking-wider border-b-2 cursor-pointer ${mode === 'register' ? 'border-obsidian text-obsidian font-medium' : 'border-transparent text-muted'}`}
          >
            Register
          </button>
        </div>

        <form onSubmit={handleAuth} className="mt-6 space-y-4">
          {mode === 'register' && (
            <>
              <div>
                <label className="block text-xs text-muted mb-1">Full Name</label>
                <input required value={name} onChange={(e) => setName(e.target.value)} className="w-full px-3.5 py-2.5 border border-line bg-ivory text-sm" />
              </div>
              <div>
                <label className="block text-xs text-muted mb-1">Phone</label>
                <input required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="01XXXXXXXXX" className="w-full px-3.5 py-2.5 border border-line bg-ivory text-sm" />
              </div>
            </>
          )}
          <div>
            <label className="block text-xs text-muted mb-1">Email</label>
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="w-full px-3.5 py-2.5 border border-line bg-ivory text-sm" />
          </div>
          <div>
            <label className="block text-xs text-muted mb-1">Password</label>
            <input type="password" required minLength={mode === 'register' ? 8 : 1} value={password} onChange={(e) => setPassword(e.target.value)} className="w-full px-3.5 py-2.5 border border-line bg-ivory text-sm" />
          </div>
          {authError && <p className="text-xs text-red-700">{authError}</p>}
          <button type="submit" className="w-full py-3 bg-obsidian text-ivory text-xs uppercase tracking-[0.14em] hover:bg-forest cursor-pointer">
            {mode === 'login' ? 'Sign In' : 'Create Account'}
          </button>
        </form>

        <p className="mt-6 text-xs text-muted leading-relaxed">
          Email verification and password reset dispatch require SMTP credentials in <span className="font-mono">.env</span>.
          {bootstrap?.adminSetupRequired ? (
            <>
              {' '}Need to manage the store? <Link to="/admin" className="text-forest underline">Set up Admin Console</Link>.
            </>
          ) : null}
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-[1380px] mx-auto px-6 sm:px-8 py-12">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-8 border-b border-line">
        <div>
          <p className="text-xs uppercase tracking-[0.14em] text-muted">{authUser.role}</p>
          <h1 className="font-serif text-4xl text-obsidian mt-1">{authUser.name}</h1>
          <p className="text-sm text-muted">{authUser.email}</p>
        </div>
        <div className="flex items-center gap-3">
          {authUser.role === 'ADMIN' && (
            <Link to="/admin" className="px-4 py-2 text-xs uppercase tracking-wider bg-forest text-ivory">
              Open Admin Console
            </Link>
          )}
          <button type="button" onClick={logout} className="px-4 py-2 text-xs uppercase tracking-wider border border-line hover:bg-sand cursor-pointer">
            Sign Out
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-1 border-b border-line my-6">
        {[
          {id: 'orders', label: 'Orders'},
          {id: 'addresses', label: 'Addresses'},
          {id: 'prescriptions', label: 'Prescriptions'},
          {id: 'wishlist', label: `Wishlist (${wishlist.length})`},
          {id: 'returns', label: 'Returns'},
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`px-4 py-2.5 text-xs uppercase tracking-[0.1em] border-b-2 cursor-pointer ${
              tab === item.id ? 'border-obsidian text-obsidian font-medium' : 'border-transparent text-muted hover:text-obsidian'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'orders' && (
        <div className="space-y-4">
          {summary?.orders.length === 0 ? (
            <p className="text-sm text-muted py-8">No orders placed yet.</p>
          ) : (
            (summary?.orders || []).map((o) => (
              <div key={o.orderNumber} className="border border-line p-5 bg-ivory">
                <div className="flex flex-wrap justify-between gap-2 pb-3 border-b border-line">
                  <span className="font-serif text-xl">{o.orderNumber}</span>
                  <span className="text-xs uppercase tracking-wider text-forest font-medium">{o.status}</span>
                </div>
                <p className="mt-3 text-sm text-muted">
                  {o.items.length} item(s) · {o.district}, {o.division} · Total <strong className="text-obsidian tabular-nums">{formatBdt(o.grandTotal)}</strong>
                </p>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'addresses' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="space-y-3">
            {(summary?.addresses || []).map((a) => (
              <div key={a.id} className="border border-line p-4">
                <p className="text-xs uppercase tracking-wider text-forest font-medium">{a.label}</p>
                <p className="text-sm font-medium mt-1">{a.fullName} · {a.phone}</p>
                <p className="text-xs text-muted mt-1">{a.street}, {a.district}, {a.division}</p>
              </div>
            ))}
          </div>
          <form onSubmit={handleAddAddress} className="border border-line p-5 space-y-3 bg-sand/25">
            <h3 className="font-serif text-2xl">Save New Address</h3>
            <input required value={addrLabel} onChange={(e) => setAddrLabel(e.target.value)} placeholder="Label (Home / Office)" className="w-full px-3 py-2 border border-line bg-ivory text-sm" />
            <input required value={addrStreet} onChange={(e) => setAddrStreet(e.target.value)} placeholder="Street address" className="w-full px-3 py-2 border border-line bg-ivory text-sm" />
            <button type="submit" className="px-5 py-2.5 bg-obsidian text-ivory text-xs uppercase tracking-wider cursor-pointer">Save Address</button>
          </form>
        </div>
      )}

      {tab === 'prescriptions' && (
        <div className="space-y-3">
          {(summary?.prescriptions || []).length === 0 ? (
            <p className="text-sm text-muted py-6">No saved prescriptions yet. Configure one in the <Link to="/prescription" className="text-forest underline">Lens Studio</Link>.</p>
          ) : (
            (summary?.prescriptions || []).map((rx) => (
              <div key={rx.id} className="border border-line p-5 flex flex-wrap justify-between gap-4">
                <div>
                  <p className="font-medium text-obsidian">{rx.label}</p>
                  <p className="text-xs text-muted mt-1">{rx.config.visionTypeName} · {rx.config.lensBrandName} · {rx.config.lensIndexLabel}</p>
                </div>
                <span className="text-xs uppercase tracking-wider text-forest">{rx.status}</span>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'wishlist' && (
        wishlistProducts.length === 0 ? (
          <p className="py-10 text-sm text-muted">No saved wishlist frames yet.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-7">
            {wishlistProducts.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        )
      )}

      {tab === 'returns' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="space-y-3">
            {(summary?.returns || []).map((r) => (
              <div key={r.id} className="border border-line p-4 flex justify-between">
                <div>
                  <p className="text-sm font-medium">{r.orderNumber}</p>
                  <p className="text-xs text-muted mt-1">{r.reason}</p>
                </div>
                <span className="text-xs uppercase text-forest">{r.status}</span>
              </div>
            ))}
          </div>
          <form onSubmit={handleReturn} className="border border-line p-5 space-y-3 bg-sand/25">
            <h3 className="font-serif text-2xl">Request Return</h3>
            <input required value={retOrder} onChange={(e) => setRetOrder(e.target.value)} placeholder="Order number (e.g., FO-2026-1001)" className="w-full px-3 py-2 border border-line bg-ivory text-sm" />
            <textarea required rows={3} value={retReason} onChange={(e) => setRetReason(e.target.value)} placeholder="Reason for return" className="w-full px-3 py-2 border border-line bg-ivory text-sm" />
            <button type="submit" className="px-5 py-2.5 bg-obsidian text-ivory text-xs uppercase tracking-wider cursor-pointer">Submit Request</button>
          </form>
        </div>
      )}
    </div>
  );
}
