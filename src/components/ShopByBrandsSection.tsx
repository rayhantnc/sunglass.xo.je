import {Link} from 'react-router-dom';
import {useStore} from '../context/StoreContext';
import type {Brand} from '../types/store';

// Priority order matching the luxury eyewear brand showcase layout,
// falling back dynamically to any other active brands in the catalog.
const PRIORITY_SLUGS = [
  'ray-ban',
  'oakley',
  'versace',
  'prada',
  'gucci',
  'burberry',
  'saint-laurent',
  'dolce-and-gabbana',
  'tom-ford',
  'tiffany-and-co',
  'cartier',
  'dior',
  'montblanc',
  'bottega-veneta',
  'dita',
  'moscot',
  'lindberg',
];

function BrandWordmark({brand}: {brand: Brand}) {
  if (brand.logoUrl) {
    return (
      <img
        src={brand.logoUrl}
        alt={brand.name}
        loading="lazy"
        className="max-h-11 max-w-[138px] object-contain mix-blend-multiply opacity-90 group-hover:opacity-100 transition-opacity"
      />
    );
  }

  switch (brand.slug) {
    case 'ray-ban':
      return (
        <span className="font-serif italic font-bold text-[26px] leading-none tracking-[-0.04em] -rotate-6 inline-block select-none">
          Ray·Ban
        </span>
      );
    case 'oakley':
      return (
        <span className="flex flex-col items-center justify-center gap-1 select-none">
          <svg
            width="44"
            height="17"
            viewBox="0 0 44 17"
            aria-hidden="true"
            className="fill-none stroke-current"
          >
            <ellipse cx="22" cy="8.5" rx="19" ry="6.2" strokeWidth="3.2" />
            <ellipse cx="22" cy="8.5" rx="11.5" ry="3.2" strokeWidth="1.2" className="opacity-0" />
          </svg>
          <span className="font-sans font-extrabold text-[10px] tracking-[0.26em] uppercase leading-none">
            Oakley
          </span>
        </span>
      );
    case 'versace':
      return (
        <span className="font-sans font-semibold text-[18px] tracking-[0.16em] uppercase select-none">
          Versace
        </span>
      );
    case 'prada':
      return (
        <span className="font-serif font-bold text-[19px] tracking-[0.22em] uppercase select-none">
          Prada
        </span>
      );
    case 'gucci':
      return (
        <span className="font-serif font-normal text-[19px] tracking-[0.34em] uppercase select-none">
          Gucci
        </span>
      );
    case 'burberry':
      return (
        <span className="font-sans font-medium text-[17px] tracking-[0.09em] uppercase select-none">
          Burberry
        </span>
      );
    case 'saint-laurent':
      return (
        <span className="font-sans font-bold text-[12px] tracking-[0.12em] uppercase select-none">
          Saint Laurent
        </span>
      );
    case 'dolce-and-gabbana':
      return (
        <span className="font-sans font-semibold text-[11px] tracking-[0.06em] uppercase select-none leading-tight">
          Dolce<span className="mx-0.5 text-[9px] font-normal">&amp;</span>Gabbana
        </span>
      );
    case 'tom-ford':
      return (
        <span className="font-sans font-semibold text-[13px] tracking-[0.18em] uppercase select-none">
          Tom Ford
        </span>
      );
    case 'tiffany-and-co':
      return (
        <span className="font-serif font-medium text-[13px] tracking-[0.14em] uppercase select-none">
          Tiffany &amp; Co.
        </span>
      );
    case 'cartier':
      return (
        <span className="font-serif italic font-semibold text-[21px] tracking-[0.04em] select-none">
          Cartier
        </span>
      );
    case 'dior':
      return (
        <span className="font-serif font-medium text-[20px] tracking-[0.26em] uppercase select-none">
          Dior
        </span>
      );
    case 'montblanc':
      return (
        <span className="font-sans font-semibold text-[13px] tracking-[0.22em] uppercase select-none">
          Montblanc
        </span>
      );
    case 'bottega-veneta':
      return (
        <span className="font-serif font-medium text-[12px] tracking-[0.16em] uppercase select-none">
          Bottega Veneta
        </span>
      );
    case 'dita':
      return (
        <span className="font-sans font-bold text-[18px] tracking-[0.28em] uppercase select-none">
          DITA
        </span>
      );
    case 'moscot':
      return (
        <span className="font-serif font-bold text-[17px] tracking-[0.18em] uppercase select-none">
          Moscot
        </span>
      );
    case 'lindberg':
      return (
        <span className="font-sans font-light text-[15px] tracking-[0.3em] uppercase select-none">
          Lindberg
        </span>
      );
    case 'zeiss':
      return (
        <span className="font-sans font-extrabold text-[17px] tracking-[0.18em] uppercase select-none">
          ZEISS
        </span>
      );
    default:
      return (
        <span className="font-serif font-medium text-[15px] tracking-[0.08em] uppercase select-none leading-tight">
          {brand.name}
        </span>
      );
  }
}

export function ShopByBrandsSection() {
  const {bootstrap, language} = useStore();
  const activeBrands = (bootstrap?.brands || []).filter((b) => b.isActive !== false);

  if (activeBrands.length === 0) return null;

  const bySlug = new Map(activeBrands.map((b) => [b.slug, b]));
  const ordered: Brand[] = [];
  const used = new Set<number>();

  for (const slug of PRIORITY_SLUGS) {
    const match = bySlug.get(slug);
    if (match && !used.has(match.id)) {
      ordered.push(match);
      used.add(match.id);
    }
  }
  for (const b of activeBrands) {
    if (ordered.length >= 17) break;
    if (!used.has(b.id) && b.featured) {
      ordered.push(b);
      used.add(b.id);
    }
  }
  for (const b of activeBrands) {
    if (ordered.length >= 17) break;
    if (!used.has(b.id)) {
      ordered.push(b);
      used.add(b.id);
    }
  }

  const displayedBrands = ordered.slice(0, 17);

  return (
    <section
      aria-label={language === 'bn' ? 'ব্র্যান্ড অনুযায়ী কেনাকাটা' : 'Shop by brands'}
      className="bg-ivory border-b border-line py-12 sm:py-16"
    >
      <div className="max-w-[1380px] mx-auto px-6 sm:px-8">
        <div className="text-center mb-9">
          <h1 className="section-title text-3xl sm:text-[38px] leading-tight">
            {language === 'bn' ? 'ব্র্যান্ড অনুযায়ী কেনাকাটা' : 'Shop by Brands'}
          </h1>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 sm:gap-3">
          {displayedBrands.map((brand) => (
            <Link
              key={brand.id}
              to={`/brand/${brand.slug}`}
              aria-label={brand.name}
              className="group h-[82px] sm:h-[88px] px-4 bg-sand hover:bg-white border border-transparent hover:border-forest/35 flex items-center justify-center text-center text-obsidian hover:text-forest transition-all duration-200 hover:shadow-[0_4px_14px_rgba(185,28,28,0.1)]"
            >
              <BrandWordmark brand={brand} />
            </Link>
          ))}

          <Link
            to="/brands"
            className="h-[82px] sm:h-[88px] px-4 bg-sand-deep hover:bg-forest text-obsidian hover:text-ivory flex items-center justify-center text-center transition-colors duration-200"
          >
            <span className="text-[13px] font-semibold uppercase tracking-[0.14em] underline underline-offset-4 decoration-1">
              {language === 'bn' ? 'আরও' : 'MORE'}
            </span>
          </Link>
        </div>
      </div>
    </section>
  );
}
