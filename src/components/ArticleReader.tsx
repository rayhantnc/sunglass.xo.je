import {ArrowLeft, Check, Code2, Copy, ExternalLink} from 'lucide-react';
import {useEffect, useMemo, useState} from 'react';
import type {WpPost} from '../types/wordpress';
import {
  estimateReadTime,
  formatEditorialDate,
  safeExternalUrl,
  sanitizeRichHtml,
  stripHtml,
} from '../utils/wordpress';
import {SafeImage} from './SafeImage';

interface ArticleReaderProps {
  post: WpPost;
  rawJson: Record<string, unknown> | null;
  sourceEndpoint: string;
  durationMs: number;
  loadingFull: boolean;
  onBack: () => void;
  onSelectCategory: (categoryId: number) => void;
}

export function ArticleReader({
  post,
  rawJson,
  sourceEndpoint,
  durationMs,
  loadingFull,
  onBack,
  onSelectCategory,
}: ArticleReaderProps) {
  const [scrollProgress, setScrollProgress] = useState(0);
  const [showRawJson, setShowRawJson] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    window.scrollTo({top: 0, behavior: 'instant'});
  }, [post.id]);

  useEffect(() => {
    const onScroll = () => {
      const scrollTop = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (docHeight <= 0) {
        setScrollProgress(0);
        return;
      }
      setScrollProgress(Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)));
    };
    window.addEventListener('scroll', onScroll, {passive: true});
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const titleText = useMemo(() => stripHtml(post.title), [post.title]);
  const sanitizedContent = useMemo(() => sanitizeRichHtml(post.content), [post.content]);
  const externalLink = useMemo(() => safeExternalUrl(post.link), [post.link]);
  const readTime = useMemo(() => estimateReadTime(post.content || post.excerpt), [post.content, post.excerpt]);

  const handleCopyLink = async () => {
    if (!externalLink) return;
    try {
      await navigator.clipboard.writeText(externalLink);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard unavailable in restricted context
    }
  };

  return (
    <article className="relative">
      {/* Hairline reading progress bar */}
      <div className="fixed top-16 left-0 right-0 h-[2px] z-30 bg-transparent pointer-events-none">
        <div
          className="h-full bg-lapis transition-[width] duration-100 ease-out"
          style={{width: `${scrollProgress}%`}}
        />
      </div>

      <div className="max-w-6xl mx-auto px-6 py-10 md:py-14">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm text-ink-muted hover:text-ink transition-colors cursor-pointer mb-8"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to stories</span>
        </button>

        {/* Article Header */}
        <header className="max-w-3xl pb-8 border-b border-hairline">
          <div className="flex flex-wrap items-center gap-2 text-xs text-ink-muted mb-4">
            {post.categories.length > 0 ? (
              post.categories.slice(0, 3).map((cat, idx) => (
                <span key={cat.id} className="inline-flex items-center gap-2">
                  {idx > 0 && <span aria-hidden="true">·</span>}
                  <button
                    type="button"
                    onClick={() => onSelectCategory(cat.id)}
                    className="text-lapis hover:underline cursor-pointer"
                  >
                    {stripHtml(cat.name)}
                  </button>
                </span>
              ))
            ) : (
              <span>Dispatch</span>
            )}
            <span aria-hidden="true">·</span>
            <span>{formatEditorialDate(post.date)}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{readTime}</span>
          </div>

          <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-tight leading-[1.12] text-ink">
            {titleText}
          </h1>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              {post.authorAvatar && (
                <img
                  src={post.authorAvatar}
                  alt={post.author}
                  referrerPolicy="no-referrer"
                  className="w-9 h-9 rounded-full object-cover bg-stone-wash"
                />
              )}
              <div>
                <p className="text-sm font-medium text-ink">{post.author}</p>
                <p className="text-xs text-ink-muted">Published via WordPress REST API</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              {externalLink && (
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-ink border border-hairline rounded-sm hover:bg-stone-wash transition-colors cursor-pointer whitespace-nowrap"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-lapis" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Copied' : 'Copy link'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowRawJson((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-sm border transition-colors cursor-pointer whitespace-nowrap ${
                  showRawJson
                    ? 'bg-ink text-white border-ink'
                    : 'bg-transparent text-ink border-hairline hover:bg-stone-wash'
                }`}
              >
                <Code2 className="w-3.5 h-3.5" />
                <span>{showRawJson ? 'Hide API JSON' : 'Inspect API JSON'}</span>
              </button>
            </div>
          </div>
        </header>

        {/* Hero Visual */}
        {post.featuredImage && (
          <figure className="mt-10 mb-12">
            <div className="aspect-[16/9] max-h-[520px] w-full overflow-hidden rounded-sm bg-stone-wash">
              <SafeImage
                src={post.featuredImage}
                alt={post.featuredImageAlt || titleText}
                variant="hero"
                className="w-full h-full"
              />
            </div>
            {post.featuredImageAlt && (
              <figcaption className="mt-3 font-serif italic text-xs text-ink-muted">
                {post.featuredImageAlt}
              </figcaption>
            )}
          </figure>
        )}

        {/* Asymmetric 70 / 30 Reading Layout */}
        <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-8 min-w-0">
            {showRawJson ? (
              <div className="bg-[#18181b] text-zinc-100 rounded-sm overflow-hidden">
                <div className="px-4 py-3 border-b border-zinc-800 flex items-center justify-between gap-4 text-xs font-mono">
                  <span className="truncate text-zinc-300">{sourceEndpoint}</span>
                  <span className="text-zinc-400 tabular-nums shrink-0">{durationMs} ms</span>
                </div>
                <pre className="p-5 text-xs font-mono leading-relaxed overflow-x-auto max-h-[640px]">
                  {loadingFull
                    ? 'Loading full payload from WordPress REST API...'
                    : JSON.stringify(rawJson ?? post, null, 2)}
                </pre>
              </div>
            ) : (
              <div
                className="wp-prose max-w-2xl"
                dangerouslySetInnerHTML={{__html: sanitizedContent}}
              />
            )}
          </div>

          {/* Right Margin Metadata Rail */}
          <aside className="lg:col-span-4 lg:sticky lg:top-24">
            <div className="border-t border-hairline pt-5">
              <h2 className="text-xs font-medium text-ink-muted mb-4">Record Metadata</h2>
              <dl className="divide-y divide-hairline text-sm">
                <div className="py-3 flex justify-between gap-4">
                  <dt className="text-ink-muted">Post ID</dt>
                  <dd className="font-mono text-xs text-ink tabular-nums self-center">{post.id}</dd>
                </div>
                <div className="py-3 flex justify-between gap-4">
                  <dt className="text-ink-muted">Published</dt>
                  <dd className="text-ink text-right">{formatEditorialDate(post.date)}</dd>
                </div>
                <div className="py-3 flex justify-between gap-4">
                  <dt className="text-ink-muted">Updated</dt>
                  <dd className="text-ink text-right">{formatEditorialDate(post.modified)}</dd>
                </div>
                <div className="py-3 flex justify-between gap-4">
                  <dt className="text-ink-muted">Slug</dt>
                  <dd className="font-mono text-xs text-ink truncate max-w-[180px] self-center">{post.slug}</dd>
                </div>
                <div className="py-3 flex justify-between gap-4">
                  <dt className="text-ink-muted">API Latency</dt>
                  <dd className="font-mono text-xs text-ink tabular-nums self-center">{durationMs} ms</dd>
                </div>
              </dl>

              {externalLink && (
                <a
                  href={externalLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-6 inline-flex items-center justify-between w-full px-4 py-2.5 text-sm font-medium text-ink border border-hairline rounded-sm hover:bg-stone-wash transition-colors"
                >
                  <span>View original on WordPress</span>
                  <ExternalLink className="w-4 h-4 text-ink-muted" />
                </a>
              )}
            </div>
          </aside>
        </div>
      </div>
    </article>
  );
}
