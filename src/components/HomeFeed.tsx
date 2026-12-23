import {ArrowRight, ChevronLeft, ChevronRight, RefreshCw, Search, X} from 'lucide-react';
import {useEffect, useState} from 'react';
import type {FormEvent} from 'react';
import type {WpCategory, WpPost, WpSiteInfo} from '../types/wordpress';
import {
  estimateReadTime,
  formatEditorialDate,
  formatHostname,
  stripHtml,
  truncateText,
} from '../utils/wordpress';
import {SafeImage} from './SafeImage';

interface HomeFeedProps {
  site: string;
  siteInfo: WpSiteInfo | null;
  posts: WpPost[];
  categories: WpCategory[];
  selectedCategoryId: number | null;
  searchQuery: string;
  page: number;
  totalPages: number;
  totalPosts: number;
  loading: boolean;
  error: string | null;
  onSelectCategory: (categoryId: number | null) => void;
  onSearchChange: (query: string) => void;
  onPageChange: (nextPage: number) => void;
  onRefresh: () => void;
  onOpenPost: (post: WpPost) => void;
  onOpenConnect: () => void;
}

export function HomeFeed({
  site,
  siteInfo,
  posts,
  categories,
  selectedCategoryId,
  searchQuery,
  page,
  totalPages,
  totalPosts,
  loading,
  error,
  onSelectCategory,
  onSearchChange,
  onPageChange,
  onRefresh,
  onOpenPost,
  onOpenConnect,
}: HomeFeedProps) {
  const [draftSearch, setDraftSearch] = useState(searchQuery);

  useEffect(() => {
    setDraftSearch(searchQuery);
  }, [searchQuery]);

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSearchChange(draftSearch.trim());
  };

  const isLeadLayout = page === 1 && !selectedCategoryId && !searchQuery && posts.length >= 4;
  const leadPost = isLeadLayout ? posts[0] : null;
  const featurePosts = isLeadLayout ? posts.slice(1, 4) : [];
  const listPosts = isLeadLayout ? posts.slice(4) : posts;

  const activeCategory = categories.find((c) => c.id === selectedCategoryId) || null;
  const hostLabel = formatHostname(site);

  return (
    <div className="max-w-6xl mx-auto px-6">
      {/* Masthead / Intro Band */}
      <section className="pt-10 pb-8 border-b border-hairline">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-xs text-ink-muted mb-2">
              Connected WordPress backend · <span className="font-mono text-ink">{hostLabel}</span>
            </p>
            <h1 className="font-serif text-3xl sm:text-4xl lg:text-[2.75rem] font-semibold tracking-tight leading-[1.1] text-ink">
              {siteInfo?.name ? stripHtml(siteInfo.name) : hostLabel}
            </h1>
            {siteInfo?.description && (
              <p className="mt-3 text-base text-ink-muted leading-relaxed">
                {stripHtml(siteInfo.description)}
              </p>
            )}
          </div>
          <div className="flex items-center gap-4 text-xs text-ink-muted shrink-0">
            <span className="tabular-nums">
              {totalPosts > 0 ? `${totalPosts.toLocaleString()} published posts` : 'Live REST feed'}
            </span>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={onOpenConnect}
              className="text-lapis font-medium hover:underline cursor-pointer whitespace-nowrap"
            >
              Change source
            </button>
          </div>
        </div>
      </section>

      {/* Operational Utility Bar: Category Filters + Search + Refresh */}
      <section
        aria-label="Filter and search stories"
        className="py-5 border-b border-hairline flex flex-col lg:flex-row lg:items-center justify-between gap-4"
      >
        <div className="flex items-center gap-1 overflow-x-auto pb-1 lg:pb-0 -mx-1 px-1">
          <button
            type="button"
            onClick={() => onSelectCategory(null)}
            className={`px-3 py-1.5 text-xs font-medium rounded-sm whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              selectedCategoryId === null
                ? 'bg-ink text-white'
                : 'text-ink-muted hover:text-ink hover:bg-stone-wash'
            }`}
          >
            All Stories
          </button>
          {categories.slice(0, 6).map((cat) => {
            const active = selectedCategoryId === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => onSelectCategory(cat.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-sm whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  active
                    ? 'bg-ink text-white'
                    : 'text-ink-muted hover:text-ink hover:bg-stone-wash'
                }`}
              >
                {stripHtml(cat.name)}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <form onSubmit={handleSearchSubmit} className="relative flex-1 sm:w-64 sm:flex-initial">
            <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={draftSearch}
              onChange={(e) => {
                setDraftSearch(e.target.value);
                if (e.target.value === '' && searchQuery !== '') {
                  onSearchChange('');
                }
              }}
              placeholder="Search WordPress posts…"
              className="w-full pl-9 pr-8 py-2 text-xs bg-surface border border-hairline rounded-sm text-ink placeholder:text-ink-muted/70 focus:border-lapis focus:outline-none"
            />
            {draftSearch && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => {
                  setDraftSearch('');
                  onSearchChange('');
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </form>
          <button
            type="button"
            onClick={onRefresh}
            aria-label="Refresh feed"
            title="Refresh live WordPress data"
            className="inline-flex items-center justify-center w-9 h-9 border border-hairline bg-surface rounded-sm text-ink-muted hover:text-ink hover:bg-stone-wash transition-colors cursor-pointer shrink-0"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </section>

      {/* Active filter context line */}
      {(activeCategory || searchQuery) && !loading && (
        <div className="pt-6 flex flex-wrap items-center justify-between gap-3 text-sm text-ink-muted">
          <p>
            Showing <span className="text-ink font-medium tabular-nums">{totalPosts}</span>{' '}
            {totalPosts === 1 ? 'result' : 'results'}
            {activeCategory ? (
              <>
                {' '}
                in <span className="text-ink font-medium">{stripHtml(activeCategory.name)}</span>
              </>
            ) : null}
            {searchQuery ? (
              <>
                {' '}
                matching <span className="text-ink font-medium">“{searchQuery}”</span>
              </>
            ) : null}
          </p>
          <button
            type="button"
            onClick={() => {
              onSelectCategory(null);
              onSearchChange('');
            }}
            className="text-xs font-medium text-lapis hover:underline cursor-pointer"
          >
            Clear filters
          </button>
        </div>
      )}

      {/* Error State */}
      {error && (
        <section className="my-12 p-8 bg-surface border border-hairline rounded-sm">
          <p className="text-xs font-medium text-red-700 mb-2">Connection error</p>
          <h2 className="font-serif text-2xl font-semibold text-ink">
            Unable to load posts from {hostLabel}
          </h2>
          <p className="mt-2 text-sm text-ink-muted max-w-2xl leading-relaxed">{error}</p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onRefresh}
              className="px-4 py-2 text-xs font-medium text-white bg-lapis rounded-sm hover:bg-lapis-hover transition-colors cursor-pointer"
            >
              Retry connection
            </button>
            <button
              type="button"
              onClick={onOpenConnect}
              className="px-4 py-2 text-xs font-medium text-ink border border-hairline rounded-sm hover:bg-stone-wash transition-colors cursor-pointer"
            >
              Try another WordPress site
            </button>
          </div>
        </section>
      )}

      {/* Loading Skeleton */}
      {loading && posts.length === 0 && !error && (
        <div className="py-12 space-y-12" aria-label="Loading posts">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch animate-pulse">
            <div className="lg:col-span-7 aspect-[16/10] bg-stone-wash rounded-sm" />
            <div className="lg:col-span-5 flex flex-col justify-center space-y-4">
              <div className="h-3 w-36 bg-stone-wash rounded-sm" />
              <div className="h-10 w-full bg-stone-wash rounded-sm" />
              <div className="h-10 w-4/5 bg-stone-wash rounded-sm" />
              <div className="h-4 w-full bg-stone-wash rounded-sm" />
              <div className="h-4 w-2/3 bg-stone-wash rounded-sm" />
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 animate-pulse">
            {[0, 1, 2].map((i) => (
              <div key={i} className="space-y-3">
                <div className="aspect-[4/3] bg-stone-wash rounded-sm" />
                <div className="h-3 w-28 bg-stone-wash rounded-sm" />
                <div className="h-6 w-full bg-stone-wash rounded-sm" />
                <div className="h-4 w-5/6 bg-stone-wash rounded-sm" />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Empty State */}
      {!loading && !error && posts.length === 0 && (
        <section className="my-16 text-center max-w-md mx-auto">
          <h2 className="font-serif text-2xl font-semibold text-ink">No matching articles found</h2>
          <p className="mt-2 text-sm text-ink-muted leading-relaxed">
            This WordPress endpoint returned zero posts for your current filter. Try clearing the search or choosing another category.
          </p>
          <button
            type="button"
            onClick={() => {
              onSelectCategory(null);
              onSearchChange('');
            }}
            className="mt-6 px-4 py-2 text-xs font-medium text-white bg-lapis rounded-sm hover:bg-lapis-hover transition-colors cursor-pointer"
          >
            View all posts
          </button>
        </section>
      )}

      {/* Tier 1: Lead Story (2-column balanced split) */}
      {leadPost && !error && (
        <section className={`py-12 border-b border-hairline transition-opacity duration-200 ${loading ? 'opacity-60' : 'opacity-100'}`}>
          <article className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            <button
              type="button"
              onClick={() => onOpenPost(leadPost)}
              className="lg:col-span-7 block overflow-hidden rounded-sm bg-stone-wash aspect-[16/10] lg:aspect-auto lg:min-h-[360px] cursor-pointer group"
            >
              <SafeImage
                src={leadPost.featuredImage}
                alt={leadPost.featuredImageAlt || stripHtml(leadPost.title)}
                variant="hero"
                className="w-full h-full lg:h-full transition-transform duration-500 ease-out group-hover:scale-[1.02]"
              />
            </button>

            <div className="lg:col-span-5 flex flex-col justify-center">
              <div className="flex flex-wrap items-center gap-2 text-xs text-ink-muted mb-3">
                <span className="text-lapis font-medium">
                  {leadPost.categories[0] ? stripHtml(leadPost.categories[0].name) : 'Lead Story'}
                </span>
                <span aria-hidden="true">·</span>
                <span>{formatEditorialDate(leadPost.date)}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{estimateReadTime(leadPost.content || leadPost.excerpt)}</span>
              </div>

              <button
                type="button"
                onClick={() => onOpenPost(leadPost)}
                className="text-left cursor-pointer group"
              >
                <h2 className="font-serif text-3xl sm:text-4xl font-semibold tracking-tight leading-[1.15] text-ink group-hover:text-lapis transition-colors">
                  {stripHtml(leadPost.title)}
                </h2>
              </button>

              <p className="mt-4 text-[15px] text-ink-muted leading-relaxed">
                {truncateText(stripHtml(leadPost.excerpt), 185)}
              </p>

              <div className="mt-6 pt-5 border-t border-hairline flex items-center justify-between gap-4">
                <span className="text-xs text-ink-muted">By {leadPost.author}</span>
                <button
                  type="button"
                  onClick={() => onOpenPost(leadPost)}
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-lapis hover:text-lapis-hover transition-colors cursor-pointer group"
                >
                  <span>Read article</span>
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
                </button>
              </div>
            </div>
          </article>
        </section>
      )}

      {/* Tier 2: Secondary Features (3-column editorial grid) */}
      {featurePosts.length > 0 && !error && (
        <section className={`py-12 border-b border-hairline transition-opacity duration-200 ${loading ? 'opacity-60' : 'opacity-100'}`}>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-9">
            {featurePosts.map((post) => {
              const titleText = stripHtml(post.title);
              return (
                <article key={post.id} className="flex flex-col h-full group">
                  <button
                    type="button"
                    onClick={() => onOpenPost(post)}
                    className="block aspect-[4/3] w-full overflow-hidden rounded-sm bg-stone-wash mb-4 cursor-pointer"
                  >
                    <SafeImage
                      src={post.featuredImage}
                      alt={post.featuredImageAlt || titleText}
                      variant="card"
                      className="w-full h-full transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                    />
                  </button>

                  <div className="flex flex-wrap items-center gap-1.5 text-xs text-ink-muted mb-2">
                    <span className="text-ink font-medium">
                      {post.categories[0] ? stripHtml(post.categories[0].name) : 'Article'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{formatEditorialDate(post.date)}</span>
                  </div>

                  <button
                    type="button"
                    onClick={() => onOpenPost(post)}
                    className="text-left cursor-pointer"
                  >
                    <h3 className="font-serif text-xl font-semibold leading-snug text-ink group-hover:text-lapis transition-colors">
                      {titleText}
                    </h3>
                  </button>

                  <p className="mt-2.5 text-sm text-ink-muted leading-relaxed flex-1">
                    {truncateText(stripHtml(post.excerpt), 125)}
                  </p>

                  <p className="mt-4 text-xs text-ink-muted">
                    {post.author}
                    <span className="mx-1.5" aria-hidden="true">
                      ·
                    </span>
                    <span className="tabular-nums">{estimateReadTime(post.content || post.excerpt)}</span>
                  </p>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* Tier 3: Compact Archive List */}
      {listPosts.length > 0 && !error && (
        <section className={`py-12 transition-opacity duration-200 ${loading ? 'opacity-60' : 'opacity-100'}`}>
          <div className="flex items-baseline justify-between gap-4 mb-6">
            <h2 className="font-serif text-2xl font-semibold text-ink">
              {isLeadLayout ? 'More Dispatches' : activeCategory ? stripHtml(activeCategory.name) : 'Published Archive'}
            </h2>
            {totalPages > 1 && (
              <span className="text-xs text-ink-muted tabular-nums">
                Page {page} of {totalPages}
              </span>
            )}
          </div>

          <div className="divide-y divide-hairline border-t border-b border-hairline">
            {listPosts.map((post) => {
              const titleText = stripHtml(post.title);
              return (
                <article key={post.id} className="py-7">
                  <button
                    type="button"
                    onClick={() => onOpenPost(post)}
                    className="w-full text-left grid grid-cols-1 md:grid-cols-12 gap-4 md:gap-8 items-start cursor-pointer group"
                  >
                    <div className="md:col-span-3 text-xs text-ink-muted space-y-1 pt-0.5">
                      <p className="text-ink font-medium">{formatEditorialDate(post.date)}</p>
                      <p>
                        {post.categories[0] ? stripHtml(post.categories[0].name) : 'Dispatch'}
                        <span className="mx-1.5" aria-hidden="true">
                          ·
                        </span>
                        <span className="tabular-nums">{estimateReadTime(post.content || post.excerpt)}</span>
                      </p>
                    </div>

                    <div className="md:col-span-7 min-w-0">
                      <h3 className="font-serif text-xl sm:text-2xl font-semibold leading-snug text-ink group-hover:text-lapis transition-colors">
                        {titleText}
                      </h3>
                      <p className="mt-2 text-sm text-ink-muted leading-relaxed">
                        {truncateText(stripHtml(post.excerpt), 160)}
                      </p>
                    </div>

                    <div className="md:col-span-2 flex md:justify-end items-center pt-1">
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-lapis whitespace-nowrap">
                        <span>Read</span>
                        <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                      </span>
                    </div>
                  </button>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* Pagination */}
      {totalPages > 1 && !error && (
        <nav
          aria-label="Pagination"
          className="pb-16 flex items-center justify-between gap-4 border-t border-hairline pt-6"
        >
          <button
            type="button"
            disabled={page <= 1 || loading}
            onClick={() => onPageChange(page - 1)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-ink border border-hairline rounded-sm hover:bg-stone-wash disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Previous</span>
          </button>

          <span className="text-xs text-ink-muted tabular-nums">
            Page {page} of {totalPages}
          </span>

          <button
            type="button"
            disabled={page >= totalPages || loading}
            onClick={() => onPageChange(page + 1)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-ink border border-hairline rounded-sm hover:bg-stone-wash disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap"
          >
            <span>Next</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </nav>
      )}
    </div>
  );
}
