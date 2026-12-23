import {ArrowLeftRight, Eye, Heart} from 'lucide-react';
import {useState} from 'react';
import {Link} from 'react-router-dom';
import {useStore} from '../context/StoreContext';
import {formatBdt} from '../lib/api';
import type {Product} from '../types/store';

interface ProductCardProps {
  product: Product;
}

export function ProductCard({product}: ProductCardProps) {
  const {wishlist, toggleWishlist, setQuickViewProduct, compareList, toggleCompare, addToCart, language} = useStore();
  const [activeVariantIdx, setActiveVariantIdx] = useState(0);

  const variant = product.variants[activeVariantIdx] || product.variants[0] || null;
  const displayImage = variant?.imageUrl || product.images[0]?.url || '';
  const price = variant?.price ?? product.price;
  const salePrice = variant ? variant.salePrice : product.salePrice;
  const hasSale = salePrice !== null && salePrice < price;
  const isWished = wishlist.includes(product.id);
  const isCompared = compareList.some((p) => p.id === product.id);
  const stock = variant ? variant.stockQuantity : product.totalStock;

  return (
    <article className="group flex flex-col h-full">
      <div className="relative aspect-[4/3] bg-sand border border-transparent group-hover:border-obsidian/45 overflow-hidden mb-3.5 transition-colors duration-200">
        <Link to={`/product/${product.slug}`} className="block w-full h-full">
          <img
            src={displayImage}
            alt={product.title}
            loading="lazy"
            className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.035]"
          />
        </Link>

        {/* Subtle single text label */}
        {hasSale ? (
          <span className="absolute top-3 left-3 text-[10px] font-medium tracking-[0.12em] uppercase text-forest bg-ivory/90 px-2 py-1">
            Offer
          </span>
        ) : stock <= 3 && stock > 0 ? (
          <span className="absolute top-3 left-3 text-[10px] font-medium tracking-[0.12em] uppercase text-obsidian bg-ivory/90 px-2 py-1">
            Low stock
          </span>
        ) : null}

        {/* Minimal corner actions */}
        <div className="absolute top-2.5 right-2.5 flex flex-col gap-1.5">
          <button
            type="button"
            aria-label={isWished ? 'Remove from wishlist' : 'Add to wishlist'}
            onClick={() => toggleWishlist(product.id)}
            className="w-8 h-8 bg-ivory/92 hover:bg-ivory flex items-center justify-center text-obsidian cursor-pointer transition-colors"
          >
            <Heart className={`w-3.5 h-3.5 ${isWished ? 'fill-forest text-forest' : ''}`} />
          </button>
          <button
            type="button"
            aria-label="Quick view"
            onClick={() => setQuickViewProduct(product)}
            className="w-8 h-8 bg-ivory/92 hover:bg-ivory flex items-center justify-center text-obsidian cursor-pointer opacity-0 group-hover:opacity-100 transition-opacity"
          >
            <Eye className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            aria-label={isCompared ? 'Remove from compare' : 'Compare frame'}
            onClick={() => toggleCompare(product)}
            className={`w-8 h-8 flex items-center justify-center cursor-pointer transition-opacity ${
              isCompared
                ? 'bg-forest text-ivory opacity-100'
                : 'bg-ivory/92 hover:bg-ivory text-obsidian opacity-0 group-hover:opacity-100'
            }`}
          >
            <ArrowLeftRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Hover quick add bar */}
        <button
          type="button"
          disabled={stock <= 0}
          onClick={() => addToCart(product, variant, 1, null)}
          className="absolute bottom-0 left-0 right-0 py-2.5 bg-obsidian/92 text-ivory text-[11px] font-medium tracking-[0.12em] uppercase translate-y-full group-hover:translate-y-0 transition-transform duration-200 cursor-pointer disabled:bg-obsidian/50"
        >
          {stock <= 0 ? 'Out of stock' : language === 'bn' ? 'ব্যাগে যোগ করুন' : 'Quick Add'}
        </button>
      </div>

      {/* Product metadata — clean, unboxed, uniform baseline */}
      <div className="flex flex-col flex-1">
        <p className="text-[11px] uppercase tracking-[0.12em] text-muted">{product.brandName}</p>
        <Link
          to={`/product/${product.slug}`}
          className="mt-1 font-[family-name:var(--font-product)] text-[15px] font-semibold text-obsidian hover:text-forest transition-colors leading-snug"
        >
          {language === 'bn' ? product.titleBn || product.title : product.title}
        </Link>
        <p className="mt-1 text-xs text-muted">
          {product.frameShape}
          <span className="mx-1.5">·</span>
          {product.frameMaterial}
          {product.polarized ? (
            <>
              <span className="mx-1.5">·</span>
              <span>Polarized</span>
            </>
          ) : null}
        </p>

        <div className="mt-auto pt-3 flex items-center justify-between gap-2">
          <div className="flex items-baseline gap-2 tabular-nums">
            <span className="text-[15px] font-medium text-obsidian">{formatBdt(hasSale ? salePrice! : price)}</span>
            {hasSale && <span className="text-xs text-muted line-through">{formatBdt(price)}</span>}
          </div>

          {product.variants.length > 1 && (
            <div className="flex items-center gap-1.5">
              {product.variants.map((v, idx) => (
                <button
                  key={v.id}
                  type="button"
                  title={v.frameColor}
                  aria-label={`Select color ${v.frameColor}`}
                  onClick={() => setActiveVariantIdx(idx)}
                  className={`w-3.5 h-3.5 rounded-full border cursor-pointer transition-transform ${
                    idx === activeVariantIdx ? 'border-obsidian scale-110 ring-1 ring-gold ring-offset-1' : 'border-line'
                  }`}
                  style={{backgroundColor: v.frameColorHex}}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
