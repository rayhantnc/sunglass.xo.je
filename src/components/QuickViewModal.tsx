import {AnimatePresence, motion} from 'framer-motion';
import {X} from 'lucide-react';
import {useEffect, useState} from 'react';
import {Link} from 'react-router-dom';
import {useStore} from '../context/StoreContext';
import {formatBdt} from '../lib/api';

export function QuickViewModal() {
  const {quickViewProduct, setQuickViewProduct, addToCart} = useStore();
  const [variantIdx, setVariantIdx] = useState(0);

  useEffect(() => {
    setVariantIdx(0);
  }, [quickViewProduct?.id]);

  if (!quickViewProduct) return null;
  const product = quickViewProduct;
  const variant = product.variants[variantIdx] || product.variants[0] || null;
  const price = variant?.price ?? product.price;
  const salePrice = variant ? variant.salePrice : product.salePrice;
  const hasSale = salePrice !== null && salePrice < price;

  return (
    <AnimatePresence>
      <motion.div
        initial={{opacity: 0}}
        animate={{opacity: 1}}
        exit={{opacity: 0}}
        className="fixed inset-0 z-50 bg-obsidian/55 backdrop-blur-[2px] flex items-center justify-center p-4"
        onClick={() => setQuickViewProduct(null)}
      >
        <motion.div
          initial={{scale: 0.97, opacity: 0}}
          animate={{scale: 1, opacity: 1}}
          exit={{scale: 0.97, opacity: 0}}
          transition={{duration: 0.2}}
          className="w-full max-w-3xl bg-ivory border border-line grid grid-cols-1 md:grid-cols-2 overflow-hidden relative"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            aria-label="Close quick view"
            onClick={() => setQuickViewProduct(null)}
            className="absolute top-3 right-3 z-10 w-8 h-8 bg-ivory/90 flex items-center justify-center text-obsidian cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="bg-sand aspect-[4/3] md:aspect-auto">
            <img
              src={variant?.imageUrl || product.images[0]?.url}
              alt={product.title}
              className="w-full h-full object-cover"
            />
          </div>

          <div className="p-7 flex flex-col justify-between">
            <div>
              <p className="text-[11px] uppercase tracking-[0.14em] text-muted">{product.brandName}</p>
              <h2 className="mt-1 font-serif text-3xl text-obsidian leading-tight">{product.title}</h2>
              <div className="mt-3 flex items-baseline gap-2.5 tabular-nums">
                <span className="text-xl font-medium text-obsidian">{formatBdt(hasSale ? salePrice! : price)}</span>
                {hasSale && <span className="text-sm text-muted line-through">{formatBdt(price)}</span>}
              </div>

              <p className="mt-4 text-sm text-muted leading-relaxed">{product.description}</p>

              <p className="mt-4 text-xs text-obsidian/80 tabular-nums">
                {product.lensWidthMm} mm · {product.bridgeWidthMm} mm bridge · {product.templeLengthMm} mm temple
              </p>

              {product.variants.length > 0 && (
                <div className="mt-5">
                  <p className="text-xs text-muted mb-2">
                    Finish: <span className="text-obsidian font-medium">{variant?.frameColor}</span>
                  </p>
                  <div className="flex items-center gap-2">
                    {product.variants.map((v, idx) => (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => setVariantIdx(idx)}
                        className={`w-6 h-6 rounded-full border cursor-pointer ${
                          idx === variantIdx ? 'border-obsidian ring-1 ring-gold ring-offset-2' : 'border-line'
                        }`}
                        style={{backgroundColor: v.frameColorHex}}
                        aria-label={v.frameColor}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="mt-7 space-y-2.5">
              <button
                type="button"
                onClick={() => {
                  addToCart(product, variant, 1, null);
                  setQuickViewProduct(null);
                }}
                className="w-full py-3 text-xs font-medium uppercase tracking-[0.12em] bg-obsidian text-ivory hover:bg-forest transition-colors cursor-pointer"
              >
                Add to Bag
              </button>
              <div className="grid grid-cols-2 gap-2.5">
                {product.rxCompatible && (
                  <Link
                    to={`/prescription?product=${product.slug}`}
                    onClick={() => setQuickViewProduct(null)}
                    className="py-2.5 text-center text-[11px] font-medium uppercase tracking-[0.1em] border border-forest text-forest hover:bg-forest hover:text-ivory transition-colors"
                  >
                    Add Lenses
                  </Link>
                )}
                <Link
                  to={`/product/${product.slug}`}
                  onClick={() => setQuickViewProduct(null)}
                  className={`py-2.5 text-center text-[11px] font-medium uppercase tracking-[0.1em] border border-line text-obsidian hover:bg-sand transition-colors ${
                    product.rxCompatible ? '' : 'col-span-2'
                  }`}
                >
                  Full Details
                </Link>
              </div>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
