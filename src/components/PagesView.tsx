import {ExternalLink} from 'lucide-react';
import {useEffect, useMemo, useState} from 'react';
import type {WpPost} from '../types/wordpress';
import {formatEditorialDate, formatHostname, safeExternalUrl, sanitizeRichHtml, stripHtml} from '../utils/wordpress';

interface PagesViewProps {
  site: string;
  pages: WpPost[];
  loading: boolean;
  error: string | null;
}

export function PagesView({site, pages, loading, error}: PagesViewProps) {
  const [selectedId, setSelectedId] = useState<number | null>(null);

  useEffect(() => {
    if (pages.length > 0 && !pages.some((p) => p.id === selectedId)) {
      setSelectedId(pages[0].id);
    }
  }, [pages, selectedId]);

  const activePage = pages.find((p) => p.id === selectedId) || pages[0] || null;
  const sanitizedHtml = useMemo(
    () => (activePage ? sanitizeRichHtml(activePage.content) : ''),
    [activePage],
  );
  const externalLink = useMemo(
    () => (activePage ? safeExternalUrl(activePage.link) : ''),
    [activePage],
  );

  return (
    <div className="max-w-6xl mx-auto px-6 py-12 md:py-16">
      <header className="max-w-2xl pb-10 border-b border-hairline">
        <p className="text-xs text-ink-muted mb-2">
          Static site pages · <span className="font-mono text-ink">{formatHostname(site)}</span>
        </p>
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold tracking-tight text-ink">
          WordPress Pages
        </h1>
        <p className="mt-3 text-base text-ink-muted leading-relaxed">
          Standalone pages pulled live from <span className="font-mono text-sm text-ink">/wp-json/wp/v2/pages</span>.
        </p>
      </header>

      {error && (
        <div className="mt-10 p-6 bg-surface border border-hairline rounded-sm text-sm text-red-700">
          {error}
        </div>
      )}

      {loading && pages.length === 0 ? (
        <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-12 animate-pulse">
          <div className="lg:col-span-3 space-y-3">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-9 bg-stone-wash rounded-sm" />
            ))}
          </div>
          <div className="lg:col-span-9 space-y-4">
            <div className="h-10 w-2/3 bg-stone-wash rounded-sm" />
            <div className="h-4 w-full bg-stone-wash rounded-sm" />
            <div className="h-4 w-5/6 bg-stone-wash rounded-sm" />
          </div>
        </div>
      ) : pages.length === 0 && !error ? (
        <p className="mt-12 text-sm text-ink-muted">No public WordPress pages were returned by this site.</p>
      ) : (
        <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <aside className="lg:col-span-3 divide-y divide-hairline border-t border-b border-hairline">
            {pages.map((page) => {
              const active = page.id === activePage?.id;
              return (
                <button
                  key={page.id}
                  type="button"
                  onClick={() => setSelectedId(page.id)}
                  className={`w-full text-left py-3.5 px-2 text-sm transition-colors cursor-pointer ${
                    active ? 'text-lapis font-semibold bg-stone-wash/60' : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  {stripHtml(page.title)}
                </button>
              );
            })}
          </aside>

          {activePage && (
            <div className="lg:col-span-9 min-w-0">
              <div className="pb-6 border-b border-hairline flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                  <h2 className="font-serif text-3xl font-semibold text-ink">
                    {stripHtml(activePage.title)}
                  </h2>
                  <p className="mt-2 text-xs text-ink-muted">
                    Updated {formatEditorialDate(activePage.modified)}
                    <span className="mx-1.5" aria-hidden="true">
                      ·
                    </span>
                    <span className="font-mono">/{activePage.slug}</span>
                  </p>
                </div>
                {externalLink && (
                  <a
                    href={externalLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-lapis hover:underline whitespace-nowrap shrink-0"
                  >
                    <span>Open original</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>

              <div
                className="wp-prose max-w-2xl mt-8"
                dangerouslySetInnerHTML={{__html: sanitizedHtml || '<p>This page has no rendered body text.</p>'}}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
