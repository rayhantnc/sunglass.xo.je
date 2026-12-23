import {useCallback, useEffect, useState} from 'react';
import type {FormEvent} from 'react';
import {Plus, RefreshCw, Trash2, Upload} from 'lucide-react';
import {TRUST_BADGE_ICON_OPTIONS} from '../components/TrustBadgesSection';
import {useStore} from '../context/StoreContext';
import {api, formatBdt} from '../lib/api';
import type {TrustBadge, TrustBadgeIcon} from '../types/store';

type AdminTab =
  | 'overview'
  | 'products'
  | 'brands'
  | 'orders'
  | 'coupons'
  | 'reviews'
  | 'settings'
  | 'wordpress'
  | 'audit';

export function AdminPage() {
  const {authUser, authToken, setSession, refreshBootstrap, showToast} = useStore();
  const [setupRequired, setSetupRequired] = useState(false);
  const [tab, setTab] = useState<AdminTab>('overview');
  const [overview, setOverview] = useState<any>(null);

  // Auth form
  const [claimName, setClaimName] = useState('Store Administrator');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);

  // Product form
  const [newTitle, setNewTitle] = useState('');
  const [newBrand, setNewBrand] = useState('ray-ban');
  const [newCat, setNewCat] = useState('sunglasses');
  const [newModel, setNewModel] = useState('');
  const [newPrice, setNewPrice] = useState('18500');
  const [newStock, setNewStock] = useState('10');
  const [csvText, setCsvText] = useState('title,brandSlug,categorySlug,modelNumber,price,stock\nMilano Acetate Demo,prada,optical-frames,PR-CSV-01,26500,8');

  // Brand form
  const [brandName, setBrandName] = useState('');
  const [brandTier, setBrandTier] = useState<'Luxury' | 'Heritage' | 'Designer' | 'Performance' | 'Lens'>('Luxury');
  const [uploadingBrandId, setUploadingBrandId] = useState<number | null>(null);
  const [bulkUploading, setBulkUploading] = useState(false);

  // Coupon form
  const [couponCode, setCouponCode] = useState('');
  const [couponValue, setCouponValue] = useState('15');
  const [couponType, setCouponType] = useState<'PERCENTAGE' | 'FIXED'>('PERCENTAGE');

  // Dynamic trust badges form
  const [badgeDrafts, setBadgeDrafts] = useState<TrustBadge[]>([]);
  const [savingBadges, setSavingBadges] = useState(false);

  // Headless WordPress state
  const [wpTesting, setWpTesting] = useState(false);
  const [wpSyncing, setWpSyncing] = useState(false);
  const [wpMessage, setWpMessage] = useState<string | null>(null);
  const [wpMessageOk, setWpMessageOk] = useState<boolean | null>(null);

  useEffect(() => {
    api
      .authStatus()
      .then((res) => setSetupRequired(res.adminSetupRequired))
      .catch(() => {});
  }, []);

  const loadOverview = useCallback(async () => {
    if (!authToken) return;
    try {
      const data = await api.adminOverview(authToken);
      setOverview(data);
      if (Array.isArray(data?.settings?.trustBadges)) {
        setBadgeDrafts(data.settings.trustBadges);
      }
    } catch {
      // handled gracefully
    }
  }, [authToken]);

  useEffect(() => {
    if (authToken && (authUser?.role === 'ADMIN' || authUser?.role === 'OPTOMETRIST')) {
      loadOverview();
    }
  }, [authToken, authUser, loadOverview]);

  const handleClaimOrLogin = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    try {
      const res = setupRequired
        ? await api.claimAdmin({name: claimName, email, password})
        : await api.login({email, password});
      if (res.user.role !== 'ADMIN' && res.user.role !== 'OPTOMETRIST') {
        setAuthError('This account does not have administrator permissions.');
        return;
      }
      setSession(res.user, res.token);
      setSetupRequired(false);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Sign-in failed.');
    }
  };

  if (!authUser || (authUser.role !== 'ADMIN' && authUser.role !== 'OPTOMETRIST')) {
    return (
      <div className="max-w-md mx-auto px-6 py-16">
        <p className="text-[11px] uppercase tracking-[0.16em] text-forest mb-2">Focus Optics BD Backoffice</p>
        <h1 className="font-serif text-4xl text-obsidian">
          {setupRequired ? 'Claim Administrator Access' : 'Admin Sign In'}
        </h1>
        <p className="mt-2 text-sm text-muted">
          {setupRequired
            ? 'No administrator account exists yet. Create your initial admin password (hashed securely with scrypt on the server).'
            : 'Sign in with your administrator credentials to manage products, orders, brands, and settings.'}
        </p>

        <form onSubmit={handleClaimOrLogin} className="mt-7 space-y-4">
          {setupRequired && (
            <div>
              <label className="block text-xs text-muted mb-1">Admin Name</label>
              <input required value={claimName} onChange={(e) => setClaimName(e.target.value)} className="w-full px-3.5 py-2.5 border border-line bg-ivory text-sm" />
            </div>
          )}
          <div>
            <label className="block text-xs text-muted mb-1">Email</label>
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="w-full px-3.5 py-2.5 border border-line bg-ivory text-sm" />
          </div>
          <div>
            <label className="block text-xs text-muted mb-1">Password {setupRequired ? '(min 10 chars)' : ''}</label>
            <input type="password" required minLength={setupRequired ? 10 : 1} value={password} onChange={(e) => setPassword(e.target.value)} className="w-full px-3.5 py-2.5 border border-line bg-ivory text-sm" />
          </div>
          {authError && <p className="text-xs text-red-700">{authError}</p>}
          <button type="submit" className="w-full py-3 bg-obsidian text-ivory text-xs uppercase tracking-[0.14em] hover:bg-forest cursor-pointer">
            {setupRequired ? 'Claim & Open Console' : 'Sign In'}
          </button>
        </form>
      </div>
    );
  }

  const handleCreateProduct = async (e: FormEvent) => {
    e.preventDefault();
    if (!authToken) return;
    await api.adminCreateProduct(
      {
        title: newTitle,
        brandSlug: newBrand,
        categorySlug: newCat,
        modelNumber: newModel || `FO-${Date.now()}`,
        sku: `FO-${newModel || Date.now()}`,
        gender: 'unisex',
        description: `${newTitle} curated eyewear frame.`,
        price: Number(newPrice),
        frameShape: 'Rectangle',
        frameMaterial: 'Acetate',
        stockQuantity: Number(newStock),
      },
      authToken,
    );
    setNewTitle('');
    setNewModel('');
    showToast('Product created.');
    loadOverview();
  };

  const handleCsvImport = async () => {
    if (!authToken) return;
    const res = await api.adminImportCsv(csvText, authToken);
    showToast(`Imported ${res.imported} products from CSV.`);
    loadOverview();
  };

  const handleCreateBrand = async (e: FormEvent) => {
    e.preventDefault();
    if (!authToken) return;
    await api.adminCreateBrand({name: brandName, tier: brandTier}, authToken);
    setBrandName('');
    showToast('Brand added.');
    loadOverview();
    refreshBootstrap();
  };

  const readFileAsDataUrl = (file: File): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error('Failed to read image file.'));
      reader.readAsDataURL(file);
    });

  const normalizeBrandKey = (value: string): string =>
    value
      .toLowerCase()
      .replace(/\.[^.]+$/, '')
      .replace(/logo|brand|eyewear|png|jpg|webp|jpeg/g, '')
      .replace(/&/g, 'and')
      .replace(/[^a-z0-9]/g, '');

  const handleUploadBrandLogo = async (brandId: number, file: File) => {
    if (!authToken) return;
    if (file.size > 512 * 1024) {
      showToast('Each logo must be under 512 KB.');
      return;
    }
    setUploadingBrandId(brandId);
    try {
      const dataUrl = await readFileAsDataUrl(file);
      await api.adminUploadBrandLogo(brandId, dataUrl, authToken);
      await loadOverview();
      await refreshBootstrap();
      showToast('Brand logo uploaded.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Logo upload failed.');
    } finally {
      setUploadingBrandId(null);
    }
  };

  const handleBulkUploadLogos = async (files: FileList | null) => {
    if (!authToken || !files || !overview?.brands) return;
    setBulkUploading(true);
    let matched = 0;
    let skipped = 0;
    try {
      const brands: Array<{id: number; name: string; slug: string}> = overview.brands;
      const byKey = new Map<string, {id: number; name: string; slug: string}>();
      for (const b of brands) {
        byKey.set(normalizeBrandKey(b.slug), b);
        byKey.set(normalizeBrandKey(b.name), b);
      }
      for (const file of Array.from(files)) {
        if (file.size > 512 * 1024) {
          skipped++;
          continue;
        }
        const key = normalizeBrandKey(file.name);
        const target =
          byKey.get(key) ||
          brands.find((b) => {
            const bk = normalizeBrandKey(b.name);
            return bk.length >= 3 && (key.includes(bk) || bk.includes(key));
          });
        if (!target) {
          skipped++;
          continue;
        }
        try {
          const dataUrl = await readFileAsDataUrl(file);
          await api.adminUploadBrandLogo(target.id, dataUrl, authToken);
          matched++;
        } catch {
          skipped++;
        }
      }
      await loadOverview();
      await refreshBootstrap();
      showToast(
        skipped > 0
          ? `Uploaded ${matched} logos (${skipped} unmatched/skipped).`
          : `Uploaded ${matched} brand logos successfully.`,
      );
    } finally {
      setBulkUploading(false);
    }
  };

  const handleCreateCoupon = async (e: FormEvent) => {
    e.preventDefault();
    if (!authToken) return;
    await api.adminCreateCoupon(
      {code: couponCode, discountType: couponType, value: Number(couponValue), minOrderValue: 3000},
      authToken,
    );
    setCouponCode('');
    showToast('Coupon created.');
    loadOverview();
  };

  const handleToggleSection = async (key: string, value: boolean) => {
    if (!authToken) return;
    await api.adminUpdateSettings({homepageSections: {[key]: value}}, authToken);
    loadOverview();
    refreshBootstrap();
    showToast('Homepage section updated.');
  };

  const handleBadgeChange = <K extends keyof TrustBadge>(
    index: number,
    field: K,
    value: TrustBadge[K],
  ) => {
    setBadgeDrafts((prev) =>
      prev.map((item, idx) => (idx === index ? {...item, [field]: value} : item)),
    );
  };

  const handleAddBadge = () => {
    if (badgeDrafts.length >= 8) {
      showToast('Maximum 8 badges allowed.');
      return;
    }
    setBadgeDrafts((prev) => [
      ...prev,
      {
        id: `badge-${Date.now()}`,
        titleEn: 'New Highlight',
        titleBn: 'নতুন সুবিধা',
        icon: 'shield-check',
        linkUrl: '',
        isActive: true,
        sortOrder: prev.length,
      },
    ]);
  };

  const handleRemoveBadge = (index: number) => {
    setBadgeDrafts((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSaveBadges = async () => {
    if (!authToken) return;
    const valid = badgeDrafts.every((b) => b.titleEn.trim().length > 0);
    if (!valid) {
      showToast('Every badge needs an English title.');
      return;
    }
    setSavingBadges(true);
    try {
      const payload = badgeDrafts.map((b, idx) => ({
        ...b,
        titleEn: b.titleEn.trim(),
        titleBn: b.titleBn.trim(),
        linkUrl: b.linkUrl.trim(),
        sortOrder: idx,
      }));
      await api.adminUpdateSettings({trustBadges: payload}, authToken);
      await loadOverview();
      await refreshBootstrap();
      showToast('Trust badges saved.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save badges.');
    } finally {
      setSavingBadges(false);
    }
  };

  return (
    <div className="max-w-[1380px] mx-auto px-6 sm:px-8 py-10">
      <div className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-line">
        <div>
          <p className="text-[11px] uppercase tracking-[0.16em] text-forest">
            Admin Console · {overview?.mode === 'mysql-prisma' ? 'MySQL + Prisma' : 'Demo Mode Repository'}
          </p>
          <h1 className="font-serif text-4xl text-obsidian mt-1">Focus Optics BD Operations</h1>
        </div>
        <button type="button" onClick={loadOverview} className="px-4 py-2 text-xs uppercase tracking-wider border border-line hover:bg-sand cursor-pointer">
          Refresh Data
        </button>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1 border-b border-line my-6">
        {(
          [
            ['overview', 'Overview'],
            ['products', 'Products & CSV'],
            ['brands', 'Brands'],
            ['orders', 'Orders & Rx'],
            ['coupons', 'Coupons'],
            ['reviews', 'Reviews'],
            ['settings', 'Homepage & Shipping'],
            ['wordpress', 'WordPress'],
            ['audit', 'Audit Logs'],
          ] as Array<[AdminTab, string]>
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`px-4 py-2.5 text-xs uppercase tracking-[0.1em] border-b-2 cursor-pointer whitespace-nowrap ${
              tab === id ? 'border-obsidian text-obsidian font-semibold' : 'border-transparent text-muted hover:text-obsidian'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {!overview ? (
        <p className="py-12 text-sm text-muted">Loading operations data…</p>
      ) : (
        <>
          {tab === 'overview' && (
            <div className="space-y-10">
              <div className="grid grid-cols-2 lg:grid-cols-6 border-t border-l border-line">
                {[
                  ['Total Sales', formatBdt(overview.kpis.totalSales)],
                  ['Orders', overview.kpis.totalOrders],
                  ['Customers', overview.kpis.totalCustomers],
                  ['Products', overview.kpis.totalProducts],
                  ['Pending / Rx', overview.kpis.pendingOrders],
                  ['Low Stock', overview.kpis.lowStockCount],
                ].map(([label, val]) => (
                  <div key={String(label)} className="border-r border-b border-line p-5 bg-ivory">
                    <p className="text-[11px] uppercase tracking-wider text-muted">{label}</p>
                    <p className="mt-2 font-serif text-3xl text-obsidian tabular-nums">{val}</p>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="border border-line p-6">
                  <h2 className="font-serif text-2xl mb-4">Top Performing Frames</h2>
                  <div className="divide-y divide-line text-sm">
                    {overview.topProducts.map((p: any) => (
                      <div key={p.id} className="py-2.5 flex justify-between gap-4">
                        <span>{p.brandName} — {p.title}</span>
                        <span className="tabular-nums text-muted">{p.totalStock} in stock</span>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="border border-line p-6">
                  <h2 className="font-serif text-2xl mb-4">Low-Stock Alerts (≤ 4 units)</h2>
                  <div className="divide-y divide-line text-sm">
                    {overview.lowStockProducts.length === 0 ? (
                      <p className="text-muted py-2">All frames are comfortably stocked.</p>
                    ) : (
                      overview.lowStockProducts.map((p: any) => (
                        <div key={p.id} className="py-2.5 flex justify-between gap-4">
                          <span>{p.title}</span>
                          <span className="text-red-700 tabular-nums font-medium">{p.totalStock} left</span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'products' && (
            <div className="space-y-10">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <form onSubmit={handleCreateProduct} className="border border-line p-6 space-y-3 bg-sand/25">
                  <h2 className="font-serif text-2xl">Add Product</h2>
                  <input required value={newTitle} onChange={(e) => setNewTitle(e.target.value)} placeholder="Product title" className="w-full px-3 py-2 border border-line bg-ivory text-sm" />
                  <div className="grid grid-cols-2 gap-3">
                    <select value={newBrand} onChange={(e) => setNewBrand(e.target.value)} className="px-3 py-2 border border-line bg-ivory text-sm">
                      {overview.brands.map((b: any) => <option key={b.slug} value={b.slug}>{b.name}</option>)}
                    </select>
                    <select value={newCat} onChange={(e) => setNewCat(e.target.value)} className="px-3 py-2 border border-line bg-ivory text-sm">
                      {overview.categories.map((c: any) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
                    </select>
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <input value={newModel} onChange={(e) => setNewModel(e.target.value)} placeholder="Model #" className="px-3 py-2 border border-line bg-ivory text-sm" />
                    <input type="number" required value={newPrice} onChange={(e) => setNewPrice(e.target.value)} placeholder="Price BDT" className="px-3 py-2 border border-line bg-ivory text-sm" />
                    <input type="number" required value={newStock} onChange={(e) => setNewStock(e.target.value)} placeholder="Stock" className="px-3 py-2 border border-line bg-ivory text-sm" />
                  </div>
                  <button type="submit" className="px-5 py-2.5 bg-obsidian text-ivory text-xs uppercase tracking-wider cursor-pointer">Create Product</button>
                </form>

                <div className="border border-line p-6 space-y-3 bg-sand/25">
                  <h2 className="font-serif text-2xl">Bulk CSV Product Upload</h2>
                  <textarea rows={5} value={csvText} onChange={(e) => setCsvText(e.target.value)} className="w-full p-3 border border-line bg-ivory text-xs font-mono" />
                  <button type="button" onClick={handleCsvImport} className="px-5 py-2.5 bg-forest text-ivory text-xs uppercase tracking-wider cursor-pointer">Import CSV Rows</button>
                </div>
              </div>

              <div className="overflow-x-auto border border-line">
                <table className="w-full text-sm border-collapse">
                  <thead className="bg-sand/50 text-left text-xs uppercase tracking-wider text-muted border-b border-line">
                    <tr>
                      <th className="py-3 px-4">Product</th>
                      <th className="py-3 px-4">Brand</th>
                      <th className="py-3 px-4">Price</th>
                      <th className="py-3 px-4">Stock</th>
                      <th className="py-3 px-4">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {overview.products.map((p: any) => (
                      <tr key={p.id}>
                        <td className="py-3 px-4 font-medium">{p.title}</td>
                        <td className="py-3 px-4 text-muted">{p.brandName}</td>
                        <td className="py-3 px-4 tabular-nums">{formatBdt(p.salePrice ?? p.price)}</td>
                        <td className="py-3 px-4 tabular-nums">{p.totalStock}</td>
                        <td className="py-3 px-4">
                          <button
                            type="button"
                            onClick={async () => {
                              await api.adminUpdateProduct(p.id, {isArchived: !p.isArchived}, authToken!);
                              loadOverview();
                            }}
                            className="text-xs text-forest hover:underline cursor-pointer"
                          >
                            {p.isArchived ? 'Restore' : 'Archive'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'brands' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 border border-line p-5 bg-sand/35">
                <div>
                  <h2 className="font-serif text-xl text-obsidian">Bulk Upload Brand Logos</h2>
                  <p className="text-xs text-muted mt-1">
                    Select multiple PNG/JPG/WebP/GIF files (max 512 KB each). Filenames like <span className="font-medium text-obsidian">prada.png</span>, <span className="font-medium text-obsidian">ray-ban.png</span>, <span className="font-medium text-obsidian">dior.png</span> match automatically.
                  </p>
                </div>
                <label className="inline-flex items-center gap-2 px-5 py-2.5 bg-forest text-ivory text-xs uppercase tracking-[0.12em] hover:bg-gold-dark cursor-pointer whitespace-nowrap">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{bulkUploading ? 'Uploading...' : 'Bulk Upload Logos'}</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    multiple
                    disabled={bulkUploading}
                    className="hidden"
                    onChange={(e) => {
                      handleBulkUploadLogos(e.target.files);
                      e.target.value = '';
                    }}
                  />
                </label>
              </div>

              <form onSubmit={handleCreateBrand} className="flex flex-wrap gap-3 border border-line p-5 bg-sand/25">
                <input required value={brandName} onChange={(e) => setBrandName(e.target.value)} placeholder="New brand name" className="px-3.5 py-2 border border-line bg-ivory text-sm flex-1 min-w-[200px]" />
                <select value={brandTier} onChange={(e) => setBrandTier(e.target.value as any)} className="px-3 py-2 border border-line bg-ivory text-sm">
                  <option value="Luxury">Luxury</option>
                  <option value="Heritage">Heritage</option>
                  <option value="Designer">Designer</option>
                  <option value="Performance">Performance</option>
                  <option value="Lens">Lens</option>
                </select>
                <button type="submit" className="px-5 py-2 bg-obsidian text-ivory text-xs uppercase tracking-wider cursor-pointer">Add Brand</button>
              </form>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 border-t border-l border-line">
                {overview.brands.map((b: any) => (
                  <div key={b.id} className="border-r border-b border-line p-4 flex flex-col gap-3">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-16 h-11 bg-sand border border-line flex items-center justify-center shrink-0 overflow-hidden px-1">
                          {b.logoUrl ? (
                            <img src={b.logoUrl} alt={b.name} className="max-h-9 max-w-full object-contain" />
                          ) : (
                            <span className="text-[9px] text-muted uppercase">No Logo</span>
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-medium truncate">{b.name}</p>
                          <p className="text-[11px] text-muted">{b.tier} · {b.slug}</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          await api.adminDeleteBrand(b.id, authToken!);
                          loadOverview();
                          refreshBootstrap();
                        }}
                        className="text-[11px] text-red-700 hover:underline cursor-pointer shrink-0"
                      >
                        Delete
                      </button>
                    </div>
                    <div className="flex items-center gap-3 text-[11px]">
                      <label className="inline-flex items-center gap-1 px-2.5 py-1 border border-line hover:bg-sand cursor-pointer">
                        <Upload className="w-3 h-3" />
                        <span>{uploadingBrandId === b.id ? 'Saving...' : b.logoUrl ? 'Replace Logo' : 'Upload Logo'}</span>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp,image/gif"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) handleUploadBrandLogo(b.id, f);
                            e.target.value = '';
                          }}
                        />
                      </label>
                      {b.logoUrl && (
                        <button
                          type="button"
                          onClick={async () => {
                            await api.adminUpdateBrand(b.id, {logoUrl: null}, authToken!);
                            loadOverview();
                            refreshBootstrap();
                            showToast('Logo removed.');
                          }}
                          className="text-muted hover:text-forest cursor-pointer"
                        >
                          Remove
                        </button>
                      )}
                      <label className="ml-auto inline-flex items-center gap-1 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(b.featured)}
                          onChange={async (e) => {
                            await api.adminUpdateBrand(b.id, {featured: e.target.checked}, authToken!);
                            loadOverview();
                            refreshBootstrap();
                          }}
                          className="accent-forest"
                        />
                        <span>Featured</span>
                      </label>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'orders' && (
            <div className="space-y-4">
              {overview.orders.length === 0 ? (
                <p className="text-sm text-muted py-8">No orders have been placed yet.</p>
              ) : (
                overview.orders.map((o: any) => (
                  <div key={o.orderNumber} className="border border-line p-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="font-serif text-2xl">{o.orderNumber}</p>
                        <p className="text-xs text-muted">{o.customerName} · {o.phone} · {o.district}, {o.division}</p>
                      </div>
                      <span className="text-base font-semibold tabular-nums">{formatBdt(o.grandTotal)}</span>
                    </div>
                    <div className="flex flex-wrap gap-3 pt-3 border-t border-line items-center text-xs">
                      <select
                        value={o.status}
                        onChange={async (e) => {
                          await api.adminUpdateOrder(o.orderNumber, {status: e.target.value}, authToken!);
                          loadOverview();
                        }}
                        className="px-2.5 py-1.5 border border-line bg-ivory"
                      >
                        {['PENDING', 'CONFIRMED', 'PRESCRIPTION_REVIEW', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED'].map((st) => (
                          <option key={st} value={st}>{st}</option>
                        ))}
                      </select>
                      <select
                        value={o.courier}
                        onChange={async (e) => {
                          await api.adminUpdateOrder(o.orderNumber, {courier: e.target.value}, authToken!);
                          loadOverview();
                        }}
                        className="px-2.5 py-1.5 border border-line bg-ivory"
                      >
                        <option value="MANUAL">Manual</option>
                        <option value="PATHAO">Pathao</option>
                        <option value="SUNDARBAN">Sundarban</option>
                      </select>
                      {o.hasPrescription && <span className="text-forest font-medium">Contains Prescription Lens</span>}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'coupons' && (
            <div className="space-y-6">
              <form onSubmit={handleCreateCoupon} className="flex flex-wrap gap-3 border border-line p-5 bg-sand/25">
                <input required value={couponCode} onChange={(e) => setCouponCode(e.target.value)} placeholder="CODE" className="px-3 py-2 border border-line bg-ivory text-sm uppercase" />
                <select value={couponType} onChange={(e) => setCouponType(e.target.value as any)} className="px-3 py-2 border border-line bg-ivory text-sm">
                  <option value="PERCENTAGE">Percent %</option>
                  <option value="FIXED">Fixed ৳</option>
                </select>
                <input required type="number" value={couponValue} onChange={(e) => setCouponValue(e.target.value)} className="w-28 px-3 py-2 border border-line bg-ivory text-sm" />
                <button type="submit" className="px-5 py-2 bg-obsidian text-ivory text-xs uppercase tracking-wider cursor-pointer">Create Coupon</button>
              </form>
              <div className="divide-y divide-line border border-line">
                {overview.coupons.map((c: any) => (
                  <div key={c.code} className="p-4 flex justify-between text-sm">
                    <span className="font-mono font-medium">{c.code}</span>
                    <span>{c.discountType === 'PERCENTAGE' ? `${c.value}%` : formatBdt(c.value)} off · Used {c.usedCount}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'reviews' && (
            <div className="divide-y divide-line border border-line">
              {overview.reviews.map((r: any) => (
                <div key={r.id} className="p-5 flex flex-wrap justify-between gap-4">
                  <div>
                    <p className="font-medium text-sm">{r.title} ({r.rating}★)</p>
                    <p className="text-xs text-muted mt-1">{r.comment} — {r.authorName}</p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await api.adminModerateReview(r.id, !r.isApproved, authToken!);
                      loadOverview();
                    }}
                    className="text-xs text-forest hover:underline cursor-pointer"
                  >
                    {r.isApproved ? 'Hide' : 'Approve'}
                  </button>
                </div>
              ))}
            </div>
          )}

          {tab === 'settings' && (
            <div className="space-y-8">
              <div className="border border-line p-6">
                <h2 className="font-serif text-2xl mb-4">Homepage Section Visibility</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-sm">
                  {Object.entries(overview.settings.homepageSections).map(([key, enabled]) => (
                    <label key={key} className="flex items-center justify-between p-3 border border-line cursor-pointer">
                      <span className="capitalize">{key.replace(/([A-Z])/g, ' $1')}</span>
                      <input
                        type="checkbox"
                        checked={Boolean(enabled)}
                        onChange={(e) => handleToggleSection(key, e.target.checked)}
                        className="accent-forest"
                      />
                    </label>
                  ))}
                </div>
              </div>

              <div className="border border-line p-6">
                <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
                  <div>
                    <h2 className="font-serif text-2xl">Trust Badges (Above Trending Sunglasses)</h2>
                    <p className="text-xs text-muted mt-1">
                      Edit labels (EN / BN), icons, links, or visibility for the dynamic service-guarantee strip.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleAddBadge}
                      disabled={badgeDrafts.length >= 8}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-line text-xs uppercase tracking-[0.1em] hover:bg-sand disabled:opacity-50 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Badge</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleSaveBadges}
                      disabled={savingBadges}
                      className="px-4 py-2 bg-forest text-ivory text-xs uppercase tracking-[0.12em] hover:bg-gold-dark disabled:opacity-60 cursor-pointer"
                    >
                      {savingBadges ? 'Saving...' : 'Save Badges'}
                    </button>
                  </div>
                </div>

                {badgeDrafts.length === 0 ? (
                  <p className="text-xs text-muted py-4">No badges configured. Click &ldquo;Add Badge&rdquo; to create one.</p>
                ) : (
                  <div className="space-y-3">
                    {badgeDrafts.map((badge, idx) => (
                      <div
                        key={badge.id}
                        className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end p-4 border border-line bg-sand/30"
                      >
                        <div className="md:col-span-3">
                          <label className="block text-[11px] uppercase tracking-wider text-muted mb-1">Title (EN)</label>
                          <input
                            type="text"
                            value={badge.titleEn}
                            onChange={(e) => handleBadgeChange(idx, 'titleEn', e.target.value)}
                            maxLength={80}
                            className="w-full px-3 py-2 border border-line bg-ivory text-sm"
                            placeholder="Genuine Products"
                          />
                        </div>
                        <div className="md:col-span-3">
                          <label className="block text-[11px] uppercase tracking-wider text-muted mb-1">Title (BN)</label>
                          <input
                            type="text"
                            value={badge.titleBn}
                            onChange={(e) => handleBadgeChange(idx, 'titleBn', e.target.value)}
                            maxLength={80}
                            className="w-full px-3 py-2 border border-line bg-ivory text-sm font-bn"
                            placeholder="আসল পণ্য"
                          />
                        </div>
                        <div className="md:col-span-2">
                          <label className="block text-[11px] uppercase tracking-wider text-muted mb-1">Icon</label>
                          <select
                            value={badge.icon}
                            onChange={(e) => handleBadgeChange(idx, 'icon', e.target.value as TrustBadgeIcon)}
                            className="w-full px-2.5 py-2 border border-line bg-ivory text-sm"
                          >
                            {TRUST_BADGE_ICON_OPTIONS.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="md:col-span-2">
                          <label className="block text-[11px] uppercase tracking-wider text-muted mb-1">Link URL</label>
                          <input
                            type="text"
                            value={badge.linkUrl}
                            onChange={(e) => handleBadgeChange(idx, 'linkUrl', e.target.value)}
                            maxLength={240}
                            className="w-full px-3 py-2 border border-line bg-ivory text-sm"
                            placeholder="/brands"
                          />
                        </div>
                        <div className="md:col-span-2 flex items-center justify-between gap-2 pb-1.5">
                          <label className="inline-flex items-center gap-1.5 text-xs cursor-pointer">
                            <input
                              type="checkbox"
                              checked={badge.isActive}
                              onChange={(e) => handleBadgeChange(idx, 'isActive', e.target.checked)}
                              className="accent-forest"
                            />
                            <span>Active</span>
                          </label>
                          <button
                            type="button"
                            onClick={() => handleRemoveBadge(idx)}
                            className="p-1.5 text-muted hover:text-forest cursor-pointer"
                            aria-label={`Remove ${badge.titleEn}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="border border-line p-6">
                  <h3 className="font-serif text-xl mb-3">Payment Gateway Status</h3>
                  <div className="space-y-2 text-xs">
                    {overview.paymentGateways.map((g: any) => (
                      <div key={g.method} className="py-2 border-b border-line last:border-b-0 flex justify-between gap-3">
                        <span className="font-medium">{g.label}</span>
                        <span className={g.method === 'COD' ? 'text-forest' : 'text-muted'}>
                          {g.method === 'COD' ? 'Active' : 'Credentials required'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="border border-line p-6">
                  <h3 className="font-serif text-xl mb-3">Courier Adapter Status</h3>
                  <div className="space-y-2 text-xs">
                    {overview.couriers.map((c: any) => (
                      <div key={c.provider} className="py-2 border-b border-line last:border-b-0 flex justify-between gap-3">
                        <span className="font-medium">{c.label}</span>
                        <span className={c.configured ? 'text-forest' : 'text-muted'}>
                          {c.configured ? 'Active' : 'Manual fallback'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'wordpress' && (
            <div className="space-y-6 max-w-4xl">
              <div className="border border-line bg-sand p-6 sm:p-8 space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.16em] text-forest">
                      Headless WordPress &amp; WooCommerce
                    </p>
                    <h2 className="font-serif text-3xl text-obsidian mt-1">
                      Backend Connection Status
                    </h2>
                    <p className="mt-1.5 text-sm text-muted">
                      Connect your WordPress / WooCommerce store securely using server-side environment secrets. API keys never reach the browser.
                    </p>
                  </div>
                  <span
                    className={`px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] border ${
                      overview.wordpress?.configured
                        ? 'border-forest bg-white text-forest'
                        : 'border-line bg-white text-muted'
                    }`}
                  >
                    {overview.wordpress?.configured
                      ? overview.wordpress?.hasWooCommerceKeys
                        ? 'Full API Ready'
                        : 'Store API Ready'
                      : 'Waiting for Setup'}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                  <div className="bg-white border border-line p-4">
                    <p className="text-[11px] uppercase tracking-[0.12em] text-muted">WordPress Site</p>
                    <p className="mt-1 text-sm font-medium text-obsidian break-all">
                      {overview.wordpress?.siteHost || 'Not set yet'}
                    </p>
                  </div>
                  <div className="bg-white border border-line p-4">
                    <p className="text-[11px] uppercase tracking-[0.12em] text-muted">WooCommerce Keys</p>
                    <p className="mt-1 text-sm font-medium text-obsidian">
                      {overview.wordpress?.hasWooCommerceKeys ? 'Configured (Orders + Products)' : 'Not set (Read-only fallback)'}
                    </p>
                  </div>
                  <div className="bg-white border border-line p-4">
                    <p className="text-[11px] uppercase tracking-[0.12em] text-muted">Last Sync</p>
                    <p className="mt-1 text-sm font-medium text-obsidian">
                      {overview.wordpress?.lastSyncAt
                        ? new Date(overview.wordpress.lastSyncAt).toLocaleString()
                        : 'Never synced'}
                    </p>
                  </div>
                </div>

                {overview.wordpress?.lastSummary && (
                  <p className="text-xs text-muted">
                    Last imported: {overview.wordpress.lastSummary.products} products ·{' '}
                    {overview.wordpress.lastSummary.categories} categories ·{' '}
                    {overview.wordpress.lastSummary.brands} brands ·{' '}
                    {overview.wordpress.lastSummary.posts} posts
                  </p>
                )}

                <div className="flex flex-wrap gap-3 pt-1">
                  <button
                    type="button"
                    disabled={wpTesting || !authToken}
                    onClick={async () => {
                      if (!authToken) return;
                      setWpTesting(true);
                      setWpMessage(null);
                      try {
                        const res = await api.adminWordPressTest(authToken);
                        setWpMessageOk(res.ok);
                        setWpMessage(res.message);
                      } catch (err) {
                        setWpMessageOk(false);
                        setWpMessage(err instanceof Error ? err.message : 'Test failed.');
                      } finally {
                        setWpTesting(false);
                      }
                    }}
                    className="px-5 py-2.5 border border-obsidian bg-white text-obsidian hover:bg-obsidian hover:text-white text-xs font-medium uppercase tracking-[0.12em] cursor-pointer disabled:opacity-50 transition-colors"
                  >
                    {wpTesting ? 'Testing…' : 'Test Connection'}
                  </button>

                  <button
                    type="button"
                    disabled={wpSyncing || !authToken}
                    onClick={async () => {
                      if (!authToken) return;
                      setWpSyncing(true);
                      setWpMessage(null);
                      try {
                        const res = await api.adminWordPressSync(authToken);
                        setWpMessageOk(true);
                        setWpMessage(res.message);
                        showToast(res.message);
                        await Promise.all([loadOverview(), refreshBootstrap()]);
                      } catch (err) {
                        setWpMessageOk(false);
                        setWpMessage(err instanceof Error ? err.message : 'Sync failed.');
                      } finally {
                        setWpSyncing(false);
                      }
                    }}
                    className="inline-flex items-center gap-2 px-5 py-2.5 bg-forest text-white hover:bg-forest-deep text-xs font-medium uppercase tracking-[0.12em] cursor-pointer disabled:opacity-50 transition-colors"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${wpSyncing ? 'animate-spin' : ''}`} />
                    <span>{wpSyncing ? 'Syncing…' : 'Sync from WordPress'}</span>
                  </button>
                </div>

                {wpMessage && (
                  <div
                    className={`p-3.5 text-sm border ${
                      wpMessageOk
                        ? 'bg-white border-forest/40 text-obsidian'
                        : 'bg-white border-red-300 text-red-700'
                    }`}
                  >
                    {wpMessage}
                  </div>
                )}
              </div>

              <div className="border border-line bg-white p-6 sm:p-8 space-y-4">
                <h3 className="font-serif text-2xl text-obsidian">3-Step Connection Guide</h3>
                <ol className="space-y-3 text-sm text-obsidian/85 list-decimal list-inside leading-relaxed">
                  <li>
                    In WordPress admin, open <strong>WooCommerce → Settings → Advanced → REST API → Add Key</strong>, give it <strong>Read/Write</strong> permission, and copy the Consumer Key and Consumer Secret.
                  </li>
                  <li>
                    In AI Studio, open <strong>Settings → Secrets</strong> and add these three server environment variables:
                    <div className="mt-2 bg-sand border border-line p-3 font-mono text-xs space-y-1">
                      <div>WORDPRESS_URL = https://sunglass.xo.je</div>
                      <div>WC_CONSUMER_KEY = ck_your_key_here</div>
                      <div>WC_CONSUMER_SECRET = cs_your_secret_here</div>
                    </div>
                  </li>
                  <li>
                    Click <strong>Test Connection</strong> and then <strong>Sync from WordPress</strong> above. Once products are published in WooCommerce, they will automatically appear on this storefront and new orders will forward to WooCommerce Orders.
                  </li>
                </ol>
              </div>
            </div>
          )}

          {tab === 'audit' && (
            <div className="border border-line divide-y divide-line text-xs">
              {overview.auditLogs.length === 0 ? (
                <p className="p-6 text-muted">No admin actions recorded yet.</p>
              ) : (
                overview.auditLogs.map((l: any) => (
                  <div key={l.id} className="p-3.5 flex flex-wrap justify-between gap-2">
                    <span><strong>{l.action}</strong> on {l.entity} #{l.entityId} by {l.actorEmail}</span>
                    <span className="text-muted tabular-nums">{new Date(l.createdAt).toLocaleString()}</span>
                  </div>
                ))
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
