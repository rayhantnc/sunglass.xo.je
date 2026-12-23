import {
  ArrowLeft,
  ArrowRight,
  Check,
  Heart,
  Maximize2,
  Minus,
  Phone,
  Plus,
  Ruler,
  RotateCcw,
  Share2,
  ShieldCheck,
  ShoppingBag,
  Star,
  Truck,
  X,
} from 'lucide-react';
import {useEffect, useMemo, useState} from 'react';
import type {FormEvent} from 'react';
import {Link, useNavigate, useParams} from 'react-router-dom';
import {ProductCard} from '../components/ProductCard';
import {useStore} from '../context/StoreContext';
import {api, formatBdt} from '../lib/api';
import type {Product, Review} from '../types/store';

type DetailTab = 'description' | 'specs' | 'shipping';

const DEFAULT_PHONE = '+8801733808686';

function getShortDescription(product: Product): string {
  const raw = (product.description || '').trim();
  const firstSentence = raw.match(/^[^.!?]+[.!?]/);
  if (firstSentence && firstSentence[0].length <= 180) {
    return firstSentence[0].trim();
  }
  const traits = [
    product.frameShape,
    product.frameMaterial,
    product.rimType,
    product.polarized ? 'polarized lenses' : null,
    product.photochromic ? 'photochromic tint' : null,
    product.rxCompatible ? 'prescription-ready' : null,
  ]
    .filter(Boolean)
    .join(', ');
  return `Signature ${product.brandName} ${traits} frame crafted for balanced all-day comfort and optical clarity.`;
}

function WhatsAppIcon({className}: {className?: string}) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
    </svg>
  );
}

export function ProductDetailPage() {
  const {slug} = useParams();
  const navigate = useNavigate();
  const {
    bootstrap,
    language,
    addToCart,
    wishlist,
    toggleWishlist,
    trackRecentlyViewed,
    recentlyViewed,
    showToast,
  } = useStore();

  const [product, setProduct] = useState<Product | null>(null);
  const [related, setRelated] = useState<Product[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [variantIdx, setVariantIdx] = useState(0);
  const [imageIdx, setImageIdx] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [activeTab, setActiveTab] = useState<DetailTab>('description');
  const [zoomed, setZoomed] = useState(false);
  const [zoomOrigin, setZoomOrigin] = useState('50% 50%');
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);

  // Review form
  const [revName, setRevName] = useState('');
  const [revRating, setRevRating] = useState(5);
  const [revTitle, setRevTitle] = useState('');
  const [revComment, setRevComment] = useState('');
  const [revStatus, setRevStatus] = useState<string | null>(null);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    setError(null);
    setVariantIdx(0);
    setImageIdx(0);
    setQuantity(1);
    setActiveTab('description');
    api
      .productDetail(slug)
      .then((res) => {
        setProduct(res.product);
        setRelated(res.related);
        setReviews(res.reviews);
        trackRecentlyViewed(res.product);
        document.title = res.product.seoTitle || `${res.product.title} | Focus Optics BD`;
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Product not found.'))
      .finally(() => setLoading(false));
  }, [slug, trackRecentlyViewed]);

  const rawPhone = bootstrap?.settings.whatsapp || DEFAULT_PHONE;
  const phoneDigits = rawPhone.replace(/\D/g, '') || '8801733808686';
  const displayPhone = rawPhone.startsWith('+') ? rawPhone : `+${phoneDigits}`;

  const recommendations = useMemo(() => {
    if (!product) return [];
    const seen = new Set<number>([product.id]);
    const list: Product[] = [];
    for (const item of [...related, ...recentlyViewed]) {
      if (!seen.has(item.id)) {
        seen.add(item.id);
        list.push(item);
      }
      if (list.length >= 4) break;
    }
    return list;
  }, [product, related, recentlyViewed]);

  if (loading) {
    return (
      <div className="max-w-[1380px] mx-auto px-6 sm:px-8 py-14 animate-pulse">
        <div className="h-3 w-48 bg-sand mb-8" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-7 aspect-[4/3] bg-sand rounded-sm" />
          <div className="lg:col-span-5 space-y-5">
            <div className="h-3 w-24 bg-sand" />
            <div className="h-10 w-4/5 bg-sand" />
            <div className="h-8 w-36 bg-sand" />
            <div className="h-16 w-full bg-sand" />
            <div className="grid grid-cols-2 gap-3 pt-4">
              <div className="h-12 bg-sand" />
              <div className="h-12 bg-sand" />
            </div>
            <div className="h-12 w-full bg-sand" />
            <div className="h-12 w-full bg-sand" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="max-w-xl mx-auto px-6 py-24 text-center">
        <p className="text-[11px] uppercase tracking-[0.18em] text-forest mb-2">Focus Optics BD</p>
        <h1 className="font-serif text-4xl text-obsidian">Eyewear not found</h1>
        <p className="mt-3 text-sm text-muted">{error || 'This item may have been archived.'}</p>
        <Link
          to="/shop"
          className="mt-7 inline-block px-7 py-3.5 bg-obsidian text-ivory hover:bg-forest text-xs uppercase tracking-[0.14em] transition-colors"
        >
          Return to Shop
        </Link>
      </div>
    );
  }

  const variant = product.variants[variantIdx] || product.variants[0] || null;
  const galleryImages = Array.from(
    new Set([
      ...(variant?.imageUrl ? [variant.imageUrl] : []),
      ...product.images.map((i) => i.url),
    ]),
  );
  const currentImg = galleryImages[imageIdx] || galleryImages[0];
  const price = variant?.price ?? product.price;
  const salePrice = variant ? variant.salePrice : product.salePrice;
  const hasSale = salePrice !== null && salePrice < price;
  const effectivePrice = hasSale ? salePrice! : price;
  const savingsAmount = hasSale ? price - salePrice! : 0;
  const savingsPercent = hasSale ? Math.round((savingsAmount / price) * 100) : 0;
  const stock = variant ? variant.stockQuantity : product.totalStock;
  const maxQty = Math.max(1, Math.min(stock, 10));
  const isWished = wishlist.includes(product.id);
  const shortDesc = getShortDescription(product);
  const avgRating = product.averageRating || (reviews.length ? reviews.reduce((a, r) => a + r.rating, 0) / reviews.length : 0);

  const whatsappMessage = [
    `Hello Focus Optics BD, I would like to order:`,
    `• Product: ${product.brandName} — ${product.title}`,
    variant ? `• Color: ${variant.frameColor} / ${variant.lensColor}` : null,
    `• SKU: ${variant?.sku || product.sku}`,
    `• Quantity: ${quantity}`,
    `• Price: ${formatBdt(effectivePrice * quantity)}`,
  ]
    .filter(Boolean)
    .join('\n');

  const whatsappUrl = `https://wa.me/${phoneDigits}?text=${encodeURIComponent(whatsappMessage)}`;
  const callUrl = `tel:${displayPhone}`;

  const handleShare = async () => {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({title: `${product.brandName} ${product.title}`, url});
        return;
      } catch {
        // user cancelled share
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      showToast('Product link copied.');
    } catch {
      showToast('Copy the link from your browser address bar.');
    }
  };

  const handleReviewSubmit = async (e: FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.submitReview({
        productId: product.id,
        authorName: revName,
        rating: revRating,
        title: revTitle,
        comment: revComment,
      });
      setRevStatus(res.message);
      setRevName('');
      setRevTitle('');
      setRevComment('');
    } catch (err) {
      setRevStatus(err instanceof Error ? err.message : 'Unable to submit review.');
    }
  };

  const specRows: Array<[string, string]> = [
    ['Brand', product.brandName],
    ['Model Number', product.modelNumber],
    ['SKU', variant?.sku || product.sku],
    ['Frame Measurements', `${product.lensWidthMm} □ ${product.bridgeWidthMm} — ${product.templeLengthMm} mm`],
    ['Frame Shape', product.frameShape],
    ['Material & Rim', `${product.frameMaterial} · ${product.rimType}`],
    ['Gender & Fit', `${product.gender} · ${product.frameSize}`],
    ['Optical Features', [product.polarized ? 'Polarized' : null, product.photochromic ? 'Photochromic' : null, product.rxCompatible ? 'Rx Compatible' : 'Non-Rx'].filter(Boolean).join(' · ')],
    ['Origin', product.countryOfOrigin],
    ['Warranty', `${product.warrantyMonths} Months Official Warranty`],
    ['Barcode', variant?.barcode || product.barcode],
  ];

  const keyHighlights = [
    `${product.frameShape} silhouette crafted in ${product.frameMaterial.toLowerCase()}`,
    `${product.rimType} architecture · ${product.frameSize} balanced fit`,
    product.polarized ? 'Polarized glare-reduction sun lenses' : null,
    product.photochromic ? 'Light-adaptive photochromic lens tint' : null,
    product.rxCompatible ? 'Compatible with single vision, blue light & progressive power lenses' : null,
    `${product.warrantyMonths}-month frame warranty & 7-day unused return policy`,
  ].filter(Boolean) as string[];

  return (
    <div className="bg-ivory">
      <div className="max-w-[1380px] mx-auto px-6 sm:px-8 pt-6 pb-28 lg:pb-20">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="text-[11px] uppercase tracking-[0.12em] text-muted mb-7 flex flex-wrap items-center gap-2">
          <Link to="/" className="hover:text-forest transition-colors">Home</Link>
          <span className="text-line">/</span>
          <Link to={`/category/${product.categorySlug}`} className="hover:text-forest transition-colors">{product.categoryName}</Link>
          <span className="text-line">/</span>
          <Link to={`/brand/${product.brandSlug}`} className="hover:text-forest transition-colors">{product.brandName}</Link>
          <span className="text-line">/</span>
          <span className="text-obsidian font-medium truncate max-w-[260px]">{product.title}</span>
        </nav>

        {/* Main Split: Editorial Gallery + Sticky Purchase Concierge */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 xl:gap-14 items-start">
          {/* Left: Multi-Image Studio Gallery */}
          <div className="lg:col-span-7 space-y-4">
            <div
              className="relative aspect-[4/3] bg-sand border border-line/70 overflow-hidden cursor-zoom-in group"
              onMouseEnter={() => setZoomed(true)}
              onMouseLeave={() => {
                setZoomed(false);
                setZoomOrigin('50% 50%');
              }}
              onMouseMove={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const x = ((e.clientX - rect.left) / rect.width) * 100;
                const y = ((e.clientY - rect.top) / rect.height) * 100;
                setZoomOrigin(`${x}% ${y}%`);
              }}
              onClick={() => setLightboxOpen(true)}
            >
              <img
                src={currentImg}
                alt={product.title}
                style={{transformOrigin: zoomOrigin}}
                className={`w-full h-full object-cover transition-transform duration-300 ${
                  zoomed ? 'scale-150' : 'scale-100'
                }`}
              />

              {/* Subtle editorial badges */}
              <div className="absolute top-4 left-4 flex flex-col gap-2 pointer-events-none">
                {hasSale && (
                  <span className="px-3 py-1 bg-forest text-ivory text-[10px] font-semibold uppercase tracking-[0.14em]">
                    -{savingsPercent}% Off
                  </span>
                )}
                {product.isNewArrival && !hasSale && (
                  <span className="px-3 py-1 bg-obsidian text-ivory text-[10px] font-semibold uppercase tracking-[0.14em]">
                    New Arrival
                  </span>
                )}
              </div>

              {galleryImages.length > 1 && (
                <>
                  <button
                    type="button"
                    aria-label="Previous image"
                    onClick={(e) => {
                      e.stopPropagation();
                      setImageIdx((i) => (i - 1 + galleryImages.length) % galleryImages.length);
                    }}
                    className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 bg-ivory/90 hover:bg-white text-obsidian flex items-center justify-center shadow-sm transition-opacity opacity-90 sm:opacity-0 sm:group-hover:opacity-100 cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next image"
                    onClick={(e) => {
                      e.stopPropagation();
                      setImageIdx((i) => (i + 1) % galleryImages.length);
                    }}
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 bg-ivory/90 hover:bg-white text-obsidian flex items-center justify-center shadow-sm transition-opacity opacity-90 sm:opacity-0 sm:group-hover:opacity-100 cursor-pointer"
                  >
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </>
              )}

              <button
                type="button"
                aria-label="Open fullscreen gallery"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxOpen(true);
                }}
                className="absolute bottom-4 right-4 px-3 py-2 bg-ivory/92 hover:bg-white text-obsidian text-[10px] uppercase tracking-[0.12em] inline-flex items-center gap-1.5 shadow-sm cursor-pointer"
              >
                <Maximize2 className="w-3.5 h-3.5" />
                <span>Expand</span>
              </button>
            </div>

            {galleryImages.length > 1 && (
              <div className="grid grid-cols-4 sm:grid-cols-5 gap-3">
                {galleryImages.map((imgUrl, idx) => (
                  <button
                    key={`${imgUrl}-${idx}`}
                    type="button"
                    onClick={() => setImageIdx(idx)}
                    className={`aspect-[4/3] bg-sand overflow-hidden border-2 transition-all cursor-pointer ${
                      idx === imageIdx
                        ? 'border-forest ring-1 ring-forest/20'
                        : 'border-transparent hover:border-line opacity-80 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={imgUrl}
                      alt={`${product.title} view ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}

            {/* Quick Frame Dimension Visual Card below gallery on desktop */}
            <div className="hidden lg:grid grid-cols-3 gap-px bg-line border border-line mt-6">
              <div className="bg-white px-5 py-4 flex items-center gap-3">
                <ShieldCheck className="w-5 h-5 text-forest shrink-0" />
                <div>
                  <p className="text-xs font-semibold text-obsidian">100% Authentic</p>
                  <p className="text-[11px] text-muted">{product.warrantyMonths}-month warranty</p>
                </div>
              </div>
              <div className="bg-white px-5 py-4 flex items-center gap-3">
                <Truck className="w-5 h-5 text-gold-dark shrink-0" />
                <div>
                  <p className="text-xs font-semibold text-obsidian">Fast BD Delivery</p>
                  <p className="text-[11px] text-muted">Inside &amp; outside Dhaka</p>
                </div>
              </div>
              <div className="bg-white px-5 py-4 flex items-center gap-3">
                <RotateCcw className="w-5 h-5 text-forest shrink-0" />
                <div>
                  <p className="text-xs font-semibold text-obsidian">Easy 7-Day Return</p>
                  <p className="text-[11px] text-muted">Unused frames eligible</p>
                </div>
              </div>
            </div>
          </div>

          {/* Right: Sticky Purchase Module */}
          <div className="lg:col-span-5 lg:sticky lg:top-24">
            <div className="flex items-center justify-between gap-4">
              <Link
                to={`/brand/${product.brandSlug}`}
                className="text-xs font-semibold uppercase tracking-[0.2em] text-forest hover:text-gold-dark transition-colors"
              >
                {product.brandName}
              </Link>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => toggleWishlist(product.id)}
                  aria-label={isWished ? 'Remove from wishlist' : 'Save to wishlist'}
                  className="p-2 text-obsidian/70 hover:text-forest transition-colors cursor-pointer"
                >
                  <Heart className={`w-4 h-4 ${isWished ? 'fill-forest text-forest' : ''}`} />
                </button>
                <button
                  type="button"
                  onClick={handleShare}
                  aria-label="Share product"
                  className="p-2 text-obsidian/70 hover:text-forest transition-colors cursor-pointer"
                >
                  <Share2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            <h1 className="mt-1.5 font-serif text-3xl sm:text-[40px] font-medium text-obsidian leading-[1.1] tracking-[-0.01em]">
              {language === 'bn' && product.titleBn ? product.titleBn : product.title}
            </h1>

            {/* Rating + SKU + Stock Status */}
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted">
              <a
                href="#reviews"
                className="inline-flex items-center gap-1.5 hover:text-obsidian transition-colors"
              >
                <span className="inline-flex items-center text-gold">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                      key={star}
                      className={`w-3.5 h-3.5 ${
                        star <= Math.round(avgRating || 5)
                          ? 'fill-gold text-gold'
                          : 'text-line'
                      }`}
                    />
                  ))}
                </span>
                <span className="tabular-nums">
                  {reviews.length > 0 ? `${avgRating.toFixed(1)} (${reviews.length})` : 'No reviews yet'}
                </span>
              </a>
              <span className="text-line">|</span>
              <span className="tabular-nums">Model {product.modelNumber}</span>
              <span className="text-line">|</span>
              <span className={`inline-flex items-center gap-1.5 font-medium ${stock > 0 ? 'text-forest-deep' : 'text-red-700'}`}>
                <span className={`w-2 h-2 rounded-full ${stock > 0 ? 'bg-emerald-600' : 'bg-red-600'}`} />
                {stock > 0 ? `${stock} in stock` : 'Out of stock'}
              </span>
            </div>

            {/* Price Block */}
            <div className="mt-5 pb-5 border-b border-line flex flex-wrap items-baseline gap-3 tabular-nums">
              <span className="text-[30px] font-semibold text-obsidian tracking-tight">
                {formatBdt(effectivePrice)}
              </span>
              {hasSale && (
                <>
                  <span className="text-base text-muted line-through">{formatBdt(price)}</span>
                  <span className="px-2.5 py-0.5 bg-gold/15 text-gold-dark text-[11px] font-semibold uppercase tracking-wider">
                    Save {formatBdt(savingsAmount)} ({savingsPercent}%)
                  </span>
                </>
              )}
            </div>

            {/* Short Description */}
            <p className="mt-5 text-[14px] text-obsidian/80 leading-relaxed">
              {shortDesc}
            </p>

            {/* Variant Swatches */}
            {product.variants.length > 0 && (
              <div className="mt-6">
                <div className="flex items-center justify-between text-xs mb-2.5">
                  <span className="text-muted">
                    Frame / Lens:{' '}
                    <span className="text-obsidian font-semibold">
                      {variant?.frameColor} / {variant?.lensColor}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setSizeGuideOpen(true)}
                    className="inline-flex items-center gap-1 text-forest hover:underline cursor-pointer"
                  >
                    <Ruler className="w-3.5 h-3.5" />
                    <span>Size Guide</span>
                  </button>
                </div>
                <div className="flex flex-wrap gap-2.5">
                  {product.variants.map((v, idx) => (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => {
                        setVariantIdx(idx);
                        setImageIdx(0);
                        setQuantity(1);
                      }}
                      className={`px-3 py-2 border text-xs flex items-center gap-2 cursor-pointer transition-all ${
                        idx === variantIdx
                          ? 'border-forest bg-sand/55 ring-1 ring-forest/25 font-medium text-obsidian'
                          : 'border-line hover:border-obsidian/45 bg-white text-obsidian/80'
                      }`}
                    >
                      <span
                        className="w-4 h-4 rounded-full border border-obsidian/20 shrink-0"
                        style={{backgroundColor: v.frameColorHex}}
                      />
                      <span>{v.frameColor}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Quantity + Core Purchase Actions */}
            <div className="mt-6 space-y-3">
              {/* Quantity selector row */}
              <div className="flex items-center gap-3">
                <div className="inline-flex items-center border border-line bg-white">
                  <button
                    type="button"
                    aria-label="Decrease quantity"
                    disabled={quantity <= 1}
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="w-10 h-11 flex items-center justify-center text-obsidian hover:bg-sand disabled:opacity-35 cursor-pointer"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-10 text-center text-sm font-semibold tabular-nums">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    aria-label="Increase quantity"
                    disabled={quantity >= maxQty}
                    onClick={() => setQuantity((q) => Math.min(maxQty, q + 1))}
                    className="w-10 h-11 flex items-center justify-center text-obsidian hover:bg-sand disabled:opacity-35 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
                <span className="text-[11px] text-muted tabular-nums">
                  {product.lensWidthMm} / {product.bridgeWidthMm} / {product.templeLengthMm} mm · {product.frameSize} Fit
                </span>
              </div>

              {/* Primary CTAs: Add to Cart + Buy Now */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  disabled={stock <= 0}
                  onClick={() => addToCart(product, variant, quantity, null)}
                  className="py-3.5 px-5 text-xs font-semibold uppercase tracking-[0.14em] bg-obsidian text-ivory hover:bg-forest transition-colors cursor-pointer disabled:opacity-40 inline-flex items-center justify-center gap-2"
                >
                  <ShoppingBag className="w-4 h-4" />
                  <span>{stock <= 0 ? 'Out of Stock' : 'Add to Cart'}</span>
                </button>
                <button
                  type="button"
                  disabled={stock <= 0}
                  onClick={() => {
                    addToCart(product, variant, quantity, null);
                    navigate('/checkout');
                  }}
                  className="py-3.5 px-5 text-xs font-semibold uppercase tracking-[0.14em] bg-forest text-ivory hover:bg-gold-dark transition-colors cursor-pointer disabled:opacity-40"
                >
                  Buy Now
                </button>
              </div>

              {/* Direct Concierge CTAs: Order on WhatsApp + Call to Buy */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="py-3.5 px-4 text-xs font-semibold uppercase tracking-[0.1em] bg-[#25D366] hover:bg-[#1ebe5d] text-white transition-colors inline-flex items-center justify-center gap-2"
                >
                  <WhatsAppIcon className="w-4 h-4 fill-current shrink-0" />
                  <span>Order on WhatsApp</span>
                </a>
                <a
                  href={callUrl}
                  className="py-3.5 px-4 text-xs font-semibold uppercase tracking-[0.1em] border-2 border-obsidian text-obsidian hover:bg-obsidian hover:text-ivory transition-colors inline-flex items-center justify-center gap-2"
                >
                  <Phone className="w-4 h-4 shrink-0" />
                  <span>Call to Buy</span>
                </a>
              </div>

              {/* Optional Prescription Lens CTA */}
              {product.rxCompatible && (
                <Link
                  to={`/prescription?product=${product.slug}${variant ? `&variant=${variant.id}` : ''}`}
                  className="block w-full py-3.5 text-center text-xs font-semibold uppercase tracking-[0.14em] border border-forest text-forest hover:bg-forest hover:text-ivory transition-colors"
                >
                  Customize Prescription Lenses
                </Link>
              )}

              <p className="text-[11px] text-center text-muted pt-1">
                Direct hotline:{' '}
                <a href={callUrl} className="font-semibold text-obsidian hover:text-forest tabular-nums">
                  {displayPhone}
                </a>{' '}
                · Cash on delivery available nationwide
              </p>
            </div>

            {/* Mobile trust strip */}
            <div className="lg:hidden mt-6 grid grid-cols-3 gap-2 pt-5 border-t border-line text-center">
              <div className="flex flex-col items-center gap-1">
                <ShieldCheck className="w-4 h-4 text-forest" />
                <span className="text-[10px] font-medium text-obsidian">Authentic</span>
              </div>
              <div className="flex flex-col items-center gap-1">
                <Truck className="w-4 h-4 text-gold-dark" />
                <span className="text-[10px] font-medium text-obsidian">Fast Delivery</span>
              </div>
              <div className="flex flex-col items-center gap-1">
                <RotateCcw className="w-4 h-4 text-forest" />
                <span className="text-[10px] font-medium text-obsidian">7-Day Return</span>
              </div>
            </div>
          </div>
        </div>

        {/* Dedicated Short Description, Full Description & Specs Section */}
        <section className="mt-20 pt-12 border-t border-line">
          <div className="flex flex-wrap gap-6 sm:gap-10 border-b border-line mb-10">
            {(
              [
                ['description', 'Description'],
                ['specs', 'Specifications & Fit'],
                ['shipping', 'Delivery & Warranty'],
              ] as Array<[DetailTab, string]>
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`pb-3.5 text-xs font-semibold uppercase tracking-[0.14em] border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                  activeTab === id
                    ? 'border-forest text-forest'
                    : 'border-transparent text-muted hover:text-obsidian'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {activeTab === 'description' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
              <div className="lg:col-span-7 space-y-6">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-forest mb-2">
                    Short Description
                  </p>
                  <p className="font-serif text-2xl sm:text-[26px] leading-snug text-obsidian">
                    {shortDesc}
                  </p>
                </div>

                <div className="pt-4 border-t border-line">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted mb-3">
                    Full Description
                  </p>
                  <p className="text-[15px] text-obsidian/85 leading-[1.85]">
                    {product.description}
                  </p>
                  <p className="mt-4 text-[14px] text-muted leading-relaxed">
                    Every {product.brandName} frame from Focus Optics BD arrives inspected for optical alignment, hinge tension, and finish quality, complete with a protective case and microfiber cloth.
                  </p>
                </div>
              </div>

              <div className="lg:col-span-5 bg-sand border border-line p-6 sm:p-8">
                <h2 className="font-serif text-2xl text-obsidian mb-5">Key Highlights</h2>
                <ul className="space-y-3">
                  {keyHighlights.map((item) => (
                    <li key={item} className="flex items-start gap-2.5 text-sm text-obsidian/85">
                      <Check className="w-4 h-4 text-forest shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
                <div className="mt-7 pt-5 border-t border-line grid grid-cols-3 gap-3 text-center tabular-nums">
                  <div>
                    <p className="text-lg font-semibold text-obsidian">{product.lensWidthMm} mm</p>
                    <p className="text-[10px] uppercase tracking-wider text-muted mt-0.5">Lens Width</p>
                  </div>
                  <div>
                    <p className="text-lg font-semibold text-obsidian">{product.bridgeWidthMm} mm</p>
                    <p className="text-[10px] uppercase tracking-wider text-muted mt-0.5">Bridge</p>
                  </div>
                  <div>
                    <p className="text-lg font-semibold text-obsidian">{product.templeLengthMm} mm</p>
                    <p className="text-[10px] uppercase tracking-wider text-muted mt-0.5">Temple</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'specs' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
              <div className="lg:col-span-7">
                <dl className="divide-y divide-line border-y border-line text-sm">
                  {specRows.map(([label, value]) => (
                    <div key={label} className="py-3.5 flex justify-between gap-4">
                      <dt className="text-muted">{label}</dt>
                      <dd className="text-obsidian font-medium text-right capitalize tabular-nums">{value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
              <div className="lg:col-span-5 bg-sand border border-line p-6 sm:p-8">
                <h2 className="font-serif text-2xl text-obsidian mb-3">Frame Fit Guide</h2>
                <p className="text-sm text-muted leading-relaxed">
                  Compare the three measurements printed inside your current temple arm (<span className="text-obsidian font-medium">{product.lensWidthMm} □ {product.bridgeWidthMm} — {product.templeLengthMm}</span>):
                </p>
                <ul className="mt-4 space-y-2.5 text-sm text-obsidian/85">
                  <li><strong>Small:</strong> Lens width 46–49 mm</li>
                  <li><strong>Medium:</strong> Lens width 50–53 mm</li>
                  <li><strong>Large:</strong> Lens width 54 mm and above</li>
                </ul>
              </div>
            </div>
          )}

          {activeTab === 'shipping' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="border border-line bg-white p-6">
                <Truck className="w-5 h-5 text-forest mb-3" />
                <h3 className="font-serif text-xl text-obsidian mb-2">Nationwide Delivery</h3>
                <p className="text-sm text-muted leading-relaxed">
                  Inside Dhaka delivery within 24–48 hours and outside Dhaka within 3–5 business days. Free delivery Inside Dhaka on orders above {formatBdt(bootstrap?.settings.freeShippingThreshold || 15000)}.
                </p>
              </div>
              <div className="border border-line bg-white p-6">
                <ShieldCheck className="w-5 h-5 text-gold-dark mb-3" />
                <h3 className="font-serif text-xl text-obsidian mb-2">Official Frame Warranty</h3>
                <p className="text-sm text-muted leading-relaxed">
                  Protected by a {product.warrantyMonths}-month warranty covering manufacturing defects in hinges, welds, and structural alignment.
                </p>
              </div>
              <div className="border border-line bg-white p-6">
                <RotateCcw className="w-5 h-5 text-forest mb-3" />
                <h3 className="font-serif text-xl text-obsidian mb-2">7-Day Returns</h3>
                <p className="text-sm text-muted leading-relaxed">
                  Unused frames with original tags, box, and case may be exchanged or returned within 7 days of delivery.
                </p>
              </div>
            </div>
          )}
        </section>

        {/* Customer Reviews */}
        <section id="reviews" className="mt-20 pt-14 border-t border-line grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-7">
            <p className="text-[11px] uppercase tracking-[0.16em] text-muted mb-2">Client Feedback</p>
            <h2 className="font-serif text-3xl text-obsidian mb-6">Customer Reviews ({reviews.length})</h2>
            {reviews.length === 0 ? (
              <p className="text-sm text-muted">No approved reviews for this frame yet. Share your thoughts after purchase.</p>
            ) : (
              <div className="divide-y divide-line border-t border-line">
                {reviews.map((r) => (
                  <div key={r.id} className="py-5">
                    <p className="text-xs text-gold mb-1">{'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}</p>
                    <p className="font-medium text-obsidian">{r.title}</p>
                    <p className="mt-1 text-sm text-muted leading-relaxed">{r.comment}</p>
                    <p className="mt-2 text-xs text-obsidian/65">{r.authorName}{r.isDemo ? ' · Demo placeholder' : ''}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-5 bg-sand border border-line p-6 sm:p-7">
            <h3 className="font-serif text-2xl text-obsidian mb-4">Write a Review</h3>
            <form onSubmit={handleReviewSubmit} className="space-y-3">
              <input
                type="text"
                required
                placeholder="Your name"
                value={revName}
                onChange={(e) => setRevName(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-line focus:border-forest focus:outline-none"
              />
              <select
                value={revRating}
                onChange={(e) => setRevRating(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-line focus:border-forest focus:outline-none"
              >
                <option value={5}>5 Stars — Exceptional</option>
                <option value={4}>4 Stars — Very Good</option>
                <option value={3}>3 Stars — Good</option>
                <option value={2}>2 Stars — Fair</option>
                <option value={1}>1 Star — Needs Improvement</option>
              </select>
              <input
                type="text"
                required
                placeholder="Headline"
                value={revTitle}
                onChange={(e) => setRevTitle(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-line focus:border-forest focus:outline-none"
              />
              <textarea
                required
                rows={3}
                placeholder="Share fit, lens clarity, and finish impressions"
                value={revComment}
                onChange={(e) => setRevComment(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-line focus:border-forest focus:outline-none"
              />
              <button
                type="submit"
                className="px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] bg-obsidian text-ivory hover:bg-forest transition-colors cursor-pointer"
              >
                Submit Review
              </button>
              {revStatus && <p className="text-xs text-forest mt-2">{revStatus}</p>}
            </form>
          </div>
        </section>

        {/* You May Also Like */}
        {recommendations.length > 0 && (
          <section className="mt-20 pt-14 border-t border-line">
            <div className="text-center mb-10">
              <p className="text-[11px] uppercase tracking-[0.18em] text-muted mb-2">
                {language === 'bn' ? 'আপনার পছন্দ হতে পারে' : 'Curated For You'}
              </p>
              <h1 className="section-title text-3xl sm:text-4xl">
                {language === 'bn' ? 'আপনার আরও পছন্দ হতে পারে' : 'You May Also Like'}
              </h1>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-7">
              {recommendations.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
            <div className="mt-10 text-center">
              <Link to={`/category/${product.categorySlug}`} className="more-btn">
                <span>{language === 'bn' ? 'আরও দেখুন' : 'More'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </section>
        )}
      </div>

      {/* Sticky Mobile Action Bar */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-ivory border-t border-line px-4 py-3 flex items-center justify-between gap-3 shadow-[0_-4px_16px_rgba(0,0,0,0.06)]">
        <div className="min-w-0">
          <p className="text-[10px] uppercase tracking-wider text-muted truncate">{product.brandName}</p>
          <p className="text-base font-semibold tabular-nums text-obsidian">{formatBdt(effectivePrice)}</p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Order on WhatsApp"
            className="w-11 h-11 bg-[#25D366] text-white flex items-center justify-center"
          >
            <WhatsAppIcon className="w-5 h-5 fill-current" />
          </a>
          <button
            type="button"
            disabled={stock <= 0}
            onClick={() => addToCart(product, variant, quantity, null)}
            className="px-5 h-11 text-[11px] font-semibold uppercase tracking-[0.12em] bg-obsidian text-ivory hover:bg-forest cursor-pointer disabled:opacity-40"
          >
            Add to Cart
          </button>
        </div>
      </div>

      {/* Fullscreen Lightbox */}
      {lightboxOpen && (
        <div
          className="fixed inset-0 z-50 bg-obsidian/94 flex items-center justify-center p-6"
          onClick={() => setLightboxOpen(false)}
        >
          <button
            type="button"
            aria-label="Close gallery"
            onClick={() => setLightboxOpen(false)}
            className="absolute top-6 right-6 text-ivory hover:text-gold cursor-pointer"
          >
            <X className="w-7 h-7" />
          </button>
          <img src={currentImg} alt={product.title} className="max-h-[85vh] max-w-full object-contain" />
        </div>
      )}

      {/* Size Guide Modal */}
      {sizeGuideOpen && (
        <div
          className="fixed inset-0 z-50 bg-obsidian/55 flex items-center justify-center p-4"
          onClick={() => setSizeGuideOpen(false)}
        >
          <div className="bg-ivory border border-line max-w-lg w-full p-7" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-center pb-4 border-b border-line">
              <h2 className="font-serif text-2xl">Eyewear Size Guide</h2>
              <button type="button" onClick={() => setSizeGuideOpen(false)} className="cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="mt-4 text-sm text-muted leading-relaxed">
              Check the three numbers printed inside the temple arm of your current glasses (e.g.,{' '}
              <span className="text-obsidian font-medium">
                {product.lensWidthMm} □ {product.bridgeWidthMm} — {product.templeLengthMm}
              </span>
              ):
            </p>
            <ul className="mt-4 space-y-2 text-sm text-obsidian/85">
              <li><strong>Lens Width:</strong> 46–49 mm (Small) · 50–53 mm (Medium) · 54+ mm (Large)</li>
              <li><strong>Bridge Width:</strong> 14–21 mm nose fit</li>
              <li><strong>Temple Length:</strong> 135–145 mm standard arm length</li>
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
