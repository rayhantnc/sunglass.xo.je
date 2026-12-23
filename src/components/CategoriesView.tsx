import {ArrowRight} from 'lucide-react';
import type {WpCategory} from '../types/wordpress';
import {formatHostname, stripHtml} from '../utils/wordpress';

interface CategoriesViewProps {
  site: string;
  categories: WpCategory[];
  loading: boolean;
  error: string | null;
  onSelectCategory: (categoryId: number) => void;
}

export function CategoriesView({site, categories, loading, error, onSelectCategory}: CategoriesViewProps) {
  return (
    <div className="max-w-6xl mx-auto px-6 py-12 md:py-16">
      <header className="max-w-2xl pb-10 border-b border-hairline">
        <p className="text-xs text-ink-muted mb-2">
          Taxonomy directory · <span className="font-mono text-ink">{formatHostname(site)}</span>
        </p>
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold tracking-tight text-ink">
          Categories
        </h1>
        <p className="mt-3 text-base text-ink-muted leading-relaxed">
          Browse every active topic fetched live from <span className="font-mono text-sm text-ink">/wp-json/wp/v2/categories</span>.
        </p>
      </header>

      {error && (
        <div className="mt-10 p-6 bg-surface border border-hairline rounded-sm text-sm text-red-700">
          {error}
        </div>
      )}

      {loading && categories.length === 0 ? (
        <div className="mt-10 divide-y divide-hairline animate-pulse">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="py-5 flex items-center justify-between">
              <div className="h-6 w-48 bg-stone-wash rounded-sm" />
              <div className="h-4 w-20 bg-stone-wash rounded-sm" />
            </div>
          ))}
        </div>
      ) : categories.length === 0 && !error ? (
        <p className="mt-12 text-sm text-ink-muted">No populated categories were returned by this WordPress site.</p>
      ) : (
        <div className="divide-y divide-hairline border-b border-hairline">
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => onSelectCategory(cat.id)}
              className="w-full py-5 flex items-center justify-between gap-6 text-left cursor-pointer group"
            >
              <div className="min-w-0">
                <h2 className="font-serif text-2xl font-medium text-ink group-hover:text-lapis transition-colors">
                  {stripHtml(cat.name)}
                </h2>
                <p className="mt-1 text-xs font-mono text-ink-muted">slug: {cat.slug}</p>
              </div>
              <div className="flex items-center gap-4 shrink-0">
                <span className="text-sm text-ink-muted tabular-nums">
                  {cat.count} {cat.count === 1 ? 'post' : 'posts'}
                </span>
                <ArrowRight className="w-4 h-4 text-ink-muted group-hover:text-lapis group-hover:translate-x-0.5 transition-all" />
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
