import {AnimatePresence, motion} from 'framer-motion';
import {Heart, Menu, Search, ShoppingBag, User, X} from 'lucide-react';
import {useEffect, useRef, useState} from 'react';
import {Link, useNavigate} from 'react-router-dom';
import {useStore} from '../context/StoreContext';
import {api, formatBdt} from '../lib/api';
import type {Brand, Product} from '../types/store';

interface MegaMenuData {
  id: string;
  labelEn: string;
  labelBn: string;
  to: string;
  columns: Array<{
    heading: string;
    links: Array<{label: string; to: string}>;
  }>;
  featuredImage?: string;
  featuredLabel?: string;
  featuredUrl?: string;
}

const MEGA_MENUS: MegaMenuData[] = [
  {
    id: 'sunglasses',
    labelEn: 'Sunglasses',
    labelBn: 'সানগ্লাস',
    to: '/category/sunglasses',
    columns: [
      {
        heading: 'By Gender',
        links: [
          {label: 'Men', to: '/category/sunglasses?gender=men'},
          {label: 'Women', to: '/category/sunglasses?gender=women'},
          {label: 'Kids', to: '/category/sunglasses?gender=kids'},
          {label: 'Unisex', to: '/category/sunglasses?gender=unisex'},
        ],
      },
      {
        heading: 'By Shape',
        links: [
          {label: 'Aviator', to: '/category/sunglasses?shape=Aviator'},
          {label: 'Wayfarer', to: '/category/sunglasses?shape=Wayfarer'},
          {label: 'Round', to: '/category/sunglasses?shape=Round'},
          {label: 'Rectangle', to: '/category/sunglasses?shape=Rectangle'},
          {label: 'Square', to: '/category/sunglasses?shape=Square'},
          {label: 'Cat Eye', to: '/category/sunglasses?shape=Cat+Eye'},
        ],
      },
      {
        heading: 'Collections',
        links: [
          {label: 'Polarized', to: '/category/sunglasses?polarized=true'},
          {label: 'Photochromic', to: '/category/sunglasses?photochromic=true'},
          {label: 'Luxury Sunglasses', to: '/category/sunglasses?sort=price_desc'},
        ],
      },
    ],
    featuredImage: '/src/assets/images/hero_sunglasses_campaign_1798002431557.jpg',
    featuredLabel: 'Explore Polarized Sun Collection',
    featuredUrl: '/category/sunglasses?polarized=true',
  },
  {
    id: 'optical',
    labelEn: 'Optical Frames',
    labelBn: 'অপটিক্যাল ফ্রেম',
    to: '/category/optical-frames',
    columns: [
      {
        heading: 'By Style',
        links: [
          {label: 'Full Rim', to: '/category/optical-frames?rimType=Full+Rim'},
          {label: 'Half Rim', to: '/category/optical-frames?rimType=Half+Rim'},
          {label: 'Rimless', to: '/category/optical-frames?rimType=Rimless'},
        ],
      },
      {
        heading: 'By Material',
        links: [
          {label: 'Titanium', to: '/category/optical-frames?material=Titanium'},
          {label: 'Acetate', to: '/category/optical-frames?material=Acetate'},
          {label: 'Metal', to: '/category/optical-frames?material=Metal'},
          {label: 'Lightweight Frames', to: '/category/optical-frames?material=Titanium'},
        ],
      },
    ],
    featuredImage: '/src/assets/images/optical_titanium_studio_1798002433033.jpg',
    featuredLabel: 'Titanium Optical Engineering',
    featuredUrl: '/category/optical-frames?material=Titanium',
  },
  {
    id: 'lenses',
    labelEn: 'Power Lenses',
    labelBn: 'পাওয়ার লেন্স',
    to: '/prescription',
    columns: [
      {
        heading: 'Lens Types',
        links: [
          {label: 'Single Vision', to: '/prescription?type=single-vision'},
          {label: 'Bifocal', to: '/prescription?type=bifocal'},
          {label: 'Progressive', to: '/prescription?type=progressive'},
          {label: 'Reading Lenses', to: '/prescription?type=reading'},
        ],
      },
      {
        heading: 'Coatings & Index',
        links: [
          {label: 'Blue Light Filtering', to: '/prescription?coating=coat-blue'},
          {label: 'Photochromic', to: '/prescription?coating=coat-photo'},
          {label: 'High Index (1.67 / 1.74)', to: '/prescription?index=idx-167'},
        ],
      },
    ],
    featuredImage: '/src/assets/images/hero_optical_editorial_1798002431948.jpg',
    featuredLabel: 'Open 7-Step Lens Configurator',
    featuredUrl: '/prescription',
  },
  {
    id: 'power-glasses',
    labelEn: 'Power Glasses',
    labelBn: 'পাওয়ার গ্লাস',
    to: '/category/prescription-glasses',
    columns: [
      {
        heading: 'Prescription Categories',
        links: [
          {label: 'Distance Glasses', to: '/category/prescription-glasses?rxCompatible=true'},
          {label: 'Reading Glasses', to: '/prescription?type=reading'},
          {label: 'Computer Glasses', to: '/prescription?coating=coat-blue'},
          {label: 'Progressive Glasses', to: '/prescription?type=progressive'},
          {label: 'Prescription Sunglasses', to: '/category/prescription-sunglasses'},
        ],
      },
    ],
    featuredImage: '/src/assets/images/optical_acetate_studio_1798002435130.jpg',
    featuredLabel: 'Everyday Prescription Frames',
    featuredUrl: '/category/prescription-glasses',
  },
  {
    id: 'brands',
    labelEn: 'Brands',
    labelBn: 'ব্র্যান্ডস',
    to: '/brands',
    columns: [
      {
        heading: 'Curated Houses',
        links: [
          {label: 'All 52+ Brands', to: '/brands'},
          {label: 'Ray-Ban', to: '/brand/ray-ban'},
          {label: 'Cartier', to: '/brand/cartier'},
          {label: 'Prada', to: '/brand/prada'},
          {label: 'Tom Ford', to: '/brand/tom-ford'},
          {label: 'Gucci', to: '/brand/gucci'},
        ],
      },
      {
        heading: 'Optical & Lens Specialists',
        links: [
          {label: 'LINDBERG', to: '/brand/lindberg'},
          {label: 'MOSCOT', to: '/brand/moscot'},
          {label: 'Montblanc', to: '/brand/montblanc'},
          {label: 'ZEISS', to: '/brand/zeiss'},
          {label: 'Rodenstock', to: '/brand/rodenstock'},
        ],
      },
    ],
    featuredImage: '/src/assets/images/sunglasses_cateye_studio_1798002434251.jpg',
    featuredLabel: 'Explore Full Brand Index',
    featuredUrl: '/brands',
  },
];

export function Navbar() {
  const {bootstrap, language, setLanguage, cartCount, setCartDrawerOpen, wishlist, authUser} = useStore();
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [openMega, setOpenMega] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [searchResults, setSearchResults] = useState<{
    products: Product[];
    brands: Brand[];
    categories: Array<{id: number; name: string; slug: string}>;
  }>({products: [], brands: [], categories: []});
  const [searching, setSearching] = useState(false);
  const navigate = useNavigate();
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!searchOpen) return;
    setTimeout(() => searchInputRef.current?.focus(), 60);
  }, [searchOpen]);

  useEffect(() => {
    const trimmed = searchTerm.trim();
    if (!trimmed) {
      setSearchResults({products: [], brands: [], categories: []});
      return;
    }
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await api.search(trimmed);
        setSearchResults(res);
      } catch {
        // ignore transient search error
      } finally {
        setSearching(false);
      }
    }, 180);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  const announcement =
    language === 'bn'
      ? bootstrap?.settings.announcementBn || '৳১৫,০০০+ অর্ডারে ঢাকার ভেতরে ফ্রি ডেলিভারি'
      : bootstrap?.settings.announcementEn || 'Complimentary Inside Dhaka delivery on orders above ৳15,000';

  const activeMegaData = MEGA_MENUS.find((m) => m.id === openMega) || null;

  return (
    <div className="sticky top-0 z-40" onMouseLeave={() => setOpenMega(null)}>
      {/* Slim Dismissible Announcement Bar */}
      {!bannerDismissed && (
        <div className="bg-forest text-ivory h-9 px-4 flex items-center justify-between text-[11px] tracking-[0.06em]">
          <span className="w-6 shrink-0" />
          <p className="truncate text-center">{announcement}</p>
          <button
            type="button"
            aria-label="Dismiss announcement"
            onClick={() => setBannerDismissed(true)}
            className="w-6 h-6 inline-flex items-center justify-center text-ivory/70 hover:text-ivory cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Main Sticky Header */}
      <header className="bg-ivory/95 backdrop-blur-md border-b border-line">
        <div className="max-w-[1380px] mx-auto px-5 sm:px-8 h-[72px] flex items-center justify-between gap-4">
          {/* Left: Mobile toggle + Site Logo */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              aria-label="Toggle menu"
              onClick={() => setMobileMenuOpen((p) => !p)}
              className="lg:hidden p-2 -ml-2 text-obsidian cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <Link
              to="/"
              aria-label="Focus Optics BD — Home"
              className="inline-flex items-center shrink-0"
            >
              <img
                src="/assets/aistudio/Focusopticsbd_0f27e0c1.webp"
                alt="Focusopticsbd"
                className="h-[58px] sm:h-[64px] w-auto object-contain mix-blend-multiply select-none"
              />
            </Link>
          </div>

          {/* Center: Mega Menu Links */}
          <nav aria-label="Store navigation" className="hidden lg:flex items-center gap-6">
            {MEGA_MENUS.map((menu) => (
              <div key={menu.id} onMouseEnter={() => setOpenMega(menu.id)}>
                <Link
                  to={menu.to}
                  onClick={() => setOpenMega(null)}
                  className={`text-[12.5px] font-medium tracking-[0.03em] py-2 border-b transition-colors whitespace-nowrap shrink-0 ${
                    openMega === menu.id
                      ? 'text-forest border-gold'
                      : 'text-obsidian/85 border-transparent hover:text-obsidian'
                  }`}
                >
                  {language === 'bn' ? menu.labelBn : menu.labelEn}
                </Link>
              </div>
            ))}
            <Link
              to="/shop?flag=new"
              className="text-[12.5px] font-medium tracking-[0.03em] text-obsidian/85 hover:text-obsidian whitespace-nowrap shrink-0"
            >
              {language === 'bn' ? 'নতুন সংগ্রহ' : 'New Arrivals'}
            </Link>
            <Link
              to="/shop?offer=true"
              className="text-[12.5px] font-medium tracking-[0.03em] text-forest hover:text-gold-dark whitespace-nowrap shrink-0"
            >
              {language === 'bn' ? 'অফার' : 'Offers'}
            </Link>
          </nav>

          {/* Right: Utility Icons */}
          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setLanguage(language === 'en' ? 'bn' : 'en')}
              aria-label="Switch language"
              className="px-2 py-1 text-[11px] font-semibold tracking-wider text-obsidian/80 hover:text-obsidian border border-line rounded-[2px] cursor-pointer whitespace-nowrap"
            >
              {language === 'en' ? 'বাংলা' : 'EN'}
            </button>
            <button
              type="button"
              aria-label="Search eyewear"
              onClick={() => setSearchOpen(true)}
              className="w-9 h-9 inline-flex items-center justify-center text-obsidian hover:text-forest cursor-pointer"
            >
              <Search className="w-[18px] h-[18px]" strokeWidth={1.6} />
            </button>
            <Link
              to="/account"
              aria-label="Customer account"
              title={authUser ? authUser.name : 'Account'}
              className="w-9 h-9 hidden sm:inline-flex items-center justify-center text-obsidian hover:text-forest"
            >
              <User className="w-[18px] h-[18px]" strokeWidth={1.6} />
            </Link>
            <Link
              to="/account?tab=wishlist"
              aria-label="Wishlist"
              className="w-9 h-9 relative inline-flex items-center justify-center text-obsidian hover:text-forest"
            >
              <Heart className="w-[18px] h-[18px]" strokeWidth={1.6} />
              {wishlist.length > 0 && (
                <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-forest text-ivory text-[10px] font-medium flex items-center justify-center tabular-nums">
                  {wishlist.length}
                </span>
              )}
            </Link>
            <button
              type="button"
              aria-label="Open shopping bag"
              onClick={() => setCartDrawerOpen(true)}
              className="w-9 h-9 relative inline-flex items-center justify-center text-obsidian hover:text-forest cursor-pointer"
            >
              <ShoppingBag className="w-[18px] h-[18px]" strokeWidth={1.6} />
              {cartCount > 0 && (
                <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-obsidian text-ivory text-[10px] font-medium flex items-center justify-center tabular-nums">
                  {cartCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Desktop Mega Menu Panel */}
        <AnimatePresence>
          {activeMegaData && (
            <motion.div
              initial={{opacity: 0, y: -4}}
              animate={{opacity: 1, y: 0}}
              exit={{opacity: 0, y: -4}}
              transition={{duration: 0.16, ease: [0.16, 1, 0.3, 1]}}
              className="hidden lg:block absolute left-0 right-0 bg-ivory border-b border-line shadow-sm"
            >
              <div className="max-w-[1380px] mx-auto px-8 py-9 grid grid-cols-12 gap-8 items-start">
                <div className="col-span-8 grid grid-cols-3 gap-8">
                  {activeMegaData.columns.map((col) => (
                    <div key={col.heading}>
                      <p className="text-[11px] font-semibold tracking-[0.12em] uppercase text-muted mb-3.5">
                        {col.heading}
                      </p>
                      <ul className="space-y-2.5">
                        {col.links.map((link) => (
                          <li key={link.label}>
                            <Link
                              to={link.to}
                              onClick={() => setOpenMega(null)}
                              className="text-sm text-obsidian/85 hover:text-forest hover:underline underline-offset-4 transition-colors"
                            >
                              {link.label}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>

                {activeMegaData.featuredImage && activeMegaData.featuredUrl && (
                  <Link
                    to={activeMegaData.featuredUrl}
                    onClick={() => setOpenMega(null)}
                    className="col-span-4 group block"
                  >
                    <div className="aspect-[16/10] overflow-hidden bg-sand mb-3">
                      <img
                        src={activeMegaData.featuredImage}
                        alt={activeMegaData.featuredLabel || ''}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                      />
                    </div>
                    <p className="font-serif text-lg text-obsidian group-hover:text-forest transition-colors">
                      {activeMegaData.featuredLabel}
                    </p>
                  </Link>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Mobile Drawer */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{opacity: 0, height: 0}}
              animate={{opacity: 1, height: 'auto'}}
              exit={{opacity: 0, height: 0}}
              className="lg:hidden border-t border-line bg-ivory overflow-hidden"
            >
              <div className="px-6 py-5 space-y-4 max-h-[75vh] overflow-y-auto">
                {MEGA_MENUS.map((m) => (
                  <div key={m.id} className="border-b border-line pb-3">
                    <Link
                      to={m.to}
                      onClick={() => setMobileMenuOpen(false)}
                      className="font-serif text-xl text-obsidian block"
                    >
                      {language === 'bn' ? m.labelBn : m.labelEn}
                    </Link>
                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1.5">
                      {m.columns.flatMap((c) => c.links).slice(0, 6).map((l) => (
                        <Link
                          key={l.label}
                          to={l.to}
                          onClick={() => setMobileMenuOpen(false)}
                          className="text-xs text-muted hover:text-obsidian"
                        >
                          {l.label}
                        </Link>
                      ))}
                    </div>
                  </div>
                ))}
                <div className="flex flex-wrap gap-4 pt-2 text-sm">
                  <Link to="/shop?flag=new" onClick={() => setMobileMenuOpen(false)} className="text-obsidian">
                    New Arrivals
                  </Link>
                  <Link to="/shop?offer=true" onClick={() => setMobileMenuOpen(false)} className="text-forest">
                    Offers
                  </Link>
                  <Link to="/account" onClick={() => setMobileMenuOpen(false)} className="text-obsidian">
                    Account
                  </Link>
                  <Link to="/track-order" onClick={() => setMobileMenuOpen(false)} className="text-obsidian">
                    Track Order
                  </Link>
                  <Link to="/admin" onClick={() => setMobileMenuOpen(false)} className="text-muted">
                    Admin
                  </Link>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Predictive Search Overlay */}
      <AnimatePresence>
        {searchOpen && (
          <motion.div
            initial={{opacity: 0}}
            animate={{opacity: 1}}
            exit={{opacity: 0}}
            className="fixed inset-0 z-50 bg-obsidian/55 backdrop-blur-[2px] flex items-start justify-center pt-20 px-4"
            onClick={() => setSearchOpen(false)}
          >
            <motion.div
              initial={{y: -16, opacity: 0}}
              animate={{y: 0, opacity: 1}}
              exit={{y: -16, opacity: 0}}
              transition={{duration: 0.2}}
              className="w-full max-w-2xl bg-ivory border border-line shadow-xl"
              onClick={(e) => e.stopPropagation()}
            >
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (searchTerm.trim()) {
                    navigate(`/shop?q=${encodeURIComponent(searchTerm.trim())}`);
                    setSearchOpen(false);
                  }
                }}
                className="flex items-center gap-3 px-5 py-4 border-b border-line"
              >
                <Search className="w-5 h-5 text-muted shrink-0" />
                <input
                  ref={searchInputRef}
                  type="search"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search frames, brands, model numbers, titanium, polarized…"
                  className="flex-1 bg-transparent text-sm text-obsidian placeholder:text-muted/70 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setSearchOpen(false)}
                  aria-label="Close search"
                  className="p-1 text-muted hover:text-obsidian cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </form>

              <div className="p-5 max-h-[65vh] overflow-y-auto">
                {!searchTerm.trim() ? (
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.12em] text-muted mb-3">Popular searches</p>
                    <div className="flex flex-wrap gap-3 text-sm">
                      {['Ray-Ban', 'Aviator', 'Titanium', 'Cat Eye', 'ZEISS', 'Polarized'].map((term) => (
                        <button
                          key={term}
                          type="button"
                          onClick={() => setSearchTerm(term)}
                          className="text-obsidian hover:text-forest underline underline-offset-4 cursor-pointer"
                        >
                          {term}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : searching ? (
                  <p className="text-sm text-muted py-4">Searching catalog…</p>
                ) : (
                  <div className="space-y-6">
                    {searchResults.brands.length > 0 && (
                      <div>
                        <p className="text-[11px] uppercase tracking-[0.12em] text-muted mb-2">Brands</p>
                        <div className="flex flex-wrap gap-4">
                          {searchResults.brands.map((b) => (
                            <Link
                              key={b.id}
                              to={`/brand/${b.slug}`}
                              onClick={() => setSearchOpen(false)}
                              className="text-sm font-medium text-forest hover:underline"
                            >
                              {b.name}
                            </Link>
                          ))}
                        </div>
                      </div>
                    )}
                    {searchResults.products.length > 0 ? (
                      <div>
                        <p className="text-[11px] uppercase tracking-[0.12em] text-muted mb-3">Matching Eyewear</p>
                        <div className="divide-y divide-line">
                          {searchResults.products.map((p) => {
                            const price = p.salePrice ?? p.price;
                            return (
                              <Link
                                key={p.id}
                                to={`/product/${p.slug}`}
                                onClick={() => setSearchOpen(false)}
                                className="py-3 flex items-center gap-4 hover:bg-sand/40 transition-colors"
                              >
                                <img
                                  src={p.images[0]?.url}
                                  alt={p.title}
                                  className="w-16 h-12 object-cover bg-sand shrink-0"
                                />
                                <div className="min-w-0 flex-1">
                                  <p className="text-[11px] uppercase tracking-wider text-muted">{p.brandName}</p>
                                  <p className="text-sm font-medium text-obsidian truncate">{p.title}</p>
                                </div>
                                <span className="text-sm tabular-nums text-obsidian shrink-0">{formatBdt(price)}</span>
                              </Link>
                            );
                          })}
                        </div>
                      </div>
                    ) : (
                      <p className="text-sm text-muted py-4">No frames matched “{searchTerm}”.</p>
                    )}
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
