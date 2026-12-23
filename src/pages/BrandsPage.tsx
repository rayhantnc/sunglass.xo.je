import {Search} from 'lucide-react';
import {useState} from 'react';
import {Link} from 'react-router-dom';
import {useStore} from '../context/StoreContext';

export function BrandsPage() {
  const {bootstrap} = useStore();
  const [query, setQuery] = useState('');
  const [tierFilter, setTierFilter] = useState('ALL');

  const brands = (bootstrap?.brands || []).filter((b) => {
    const matchName = b.name.toLowerCase().includes(query.trim().toLowerCase());
    const matchTier = tierFilter === 'ALL' || b.tier === tierFilter;
    return matchName && matchTier;
  });

  return (
    <div className="max-w-[1380px] mx-auto px-6 sm:px-8 py-12">
      <header className="pb-10 border-b border-line flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="max-w-2xl">
          <p className="text-[11px] uppercase tracking-[0.16em] text-muted mb-2">Focus Optics BD Index</p>
          <h1 className="font-serif text-4xl sm:text-5xl font-medium text-obsidian">All Brands</h1>
          <p className="mt-3 text-sm text-muted leading-relaxed">
            Browse our full index of {bootstrap?.brands.length || 52} eyewear and precision optical lens houses. Individual brand pages reflect current stock; unconfirmed authorized relationships are never implied.
          </p>
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter brands…"
            className="w-full pl-9 pr-3 py-2.5 text-sm bg-ivory border border-line focus:border-gold focus:outline-none"
          />
        </div>
      </header>

      <div className="py-6 flex flex-wrap gap-2">
        {['ALL', 'Luxury', 'Heritage', 'Designer', 'Performance', 'Lens'].map((tier) => (
          <button
            key={tier}
            type="button"
            onClick={() => setTierFilter(tier)}
            className={`px-4 py-1.5 text-xs uppercase tracking-[0.1em] border cursor-pointer transition-colors ${
              tierFilter === tier ? 'bg-obsidian text-ivory border-obsidian' : 'border-line text-obsidian hover:bg-sand'
            }`}
          >
            {tier === 'ALL' ? 'All Tiers' : tier}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 border-t border-l border-line">
        {brands.map((brand) => (
          <Link
            key={brand.id}
            to={`/brand/${brand.slug}`}
            className="border-r border-b border-line p-6 hover:bg-sand/50 transition-colors group flex flex-col justify-between gap-3"
          >
            {brand.logoUrl && (
              <div className="h-10 flex items-center">
                <img
                  src={brand.logoUrl}
                  alt={brand.name}
                  loading="lazy"
                  className="max-h-9 max-w-[140px] object-contain mix-blend-multiply opacity-90 group-hover:opacity-100 transition-opacity"
                />
              </div>
            )}
            <div>
              <p className="text-[10px] uppercase tracking-[0.14em] text-muted">{brand.tier}</p>
              <h2 className="mt-1 font-serif text-2xl text-obsidian group-hover:text-forest transition-colors">
                {brand.name}
              </h2>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
