import {ArrowRight, Check, Copy, Play} from 'lucide-react';
import {useState} from 'react';
import type {WpExploreResponse} from '../types/wordpress';
import {exploreEndpoint} from '../utils/api';
import {ARCHITECTURE_HERO_IMAGE, formatHostname} from '../utils/wordpress';

interface ArchitectureViewProps {
  site: string;
}

type EndpointKey = 'posts' | 'pages' | 'categories' | 'info';

const ENDPOINTS: Array<{key: EndpointKey; label: string; path: string}> = [
  {key: 'posts', label: 'Posts', path: '/wp-json/wp/v2/posts'},
  {key: 'pages', label: 'Pages', path: '/wp-json/wp/v2/pages'},
  {key: 'categories', label: 'Categories', path: '/wp-json/wp/v2/categories'},
  {key: 'info', label: 'Site Info', path: '/wp-json'},
];

const EXPRESS_SNIPPET = `import express from 'express';

const app = express();
const WP_SITE = process.env.DEFAULT_WP_SITE_URL || 'https://wordpress.org/news';

app.get('/api/wp/posts', async (req, res) => {
  const page = Number(req.query.page || 1);
  const url = \`\${WP_SITE}/wp-json/wp/v2/posts?_embed=1&page=\${page}&per_page=10\`;
  const upstream = await fetch(url, { signal: AbortSignal.timeout(10000) });
  if (!upstream.ok) return res.status(upstream.status).json({ error: 'Upstream error' });

  const posts = await upstream.json();
  res.json({
    totalPages: Number(upstream.headers.get('x-wp-totalpages') || 1),
    posts,
  });
});`;

const REACT_SNIPPET = `import { useEffect, useState } from 'react';

export function PostList() {
  const [posts, setPosts] = useState([]);

  useEffect(() => {
    fetch('/api/wp/posts?page=1')
      .then((res) => res.json())
      .then((data) => setPosts(data.posts));
  }, []);

  return posts.map((post) => (
    <article key={post.id}>
      <h2>{post.title.rendered}</h2>
    </article>
  ));
}`;

export function ArchitectureView({site}: ArchitectureViewProps) {
  const [endpoint, setEndpoint] = useState<EndpointKey>('posts');
  const [exploreResult, setExploreResult] = useState<WpExploreResponse | null>(null);
  const [exploring, setExploring] = useState(false);
  const [exploreError, setExploreError] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const handleRunExplorer = async (selected: EndpointKey = endpoint) => {
    setEndpoint(selected);
    setExploring(true);
    setExploreError(null);
    try {
      const data = await exploreEndpoint(site, selected);
      setExploreResult(data);
    } catch (err) {
      setExploreError(err instanceof Error ? err.message : 'Unable to reach endpoint.');
    } finally {
      setExploring(false);
    }
  };

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-6 py-12 md:py-16 space-y-16">
      {/* Hero Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch pb-14 border-b border-hairline">
        <div className="lg:col-span-6 flex flex-col justify-center">
          <p className="text-xs text-ink-muted mb-3">Headless WordPress blueprint</p>
          <h1 className="font-serif text-3xl sm:text-4xl lg:text-[2.75rem] font-semibold tracking-tight leading-[1.12] text-ink">
            WordPress Backend, Node.js Proxy, React Frontend
          </h1>
          <p className="mt-4 text-base text-ink-muted leading-relaxed">
            Content editors stay inside the familiar WordPress dashboard while visitors read from a fast, modern frontend powered by Express and React.
          </p>
        </div>
        <div className="lg:col-span-6 overflow-hidden rounded-sm bg-stone-wash aspect-[16/9] lg:aspect-auto lg:min-h-[280px]">
          <img
            src={ARCHITECTURE_HERO_IMAGE}
            alt="Two frosted glass blocks connected by a bridge symbolizing headless architecture"
            className="w-full h-full object-cover"
          />
        </div>
      </section>

      {/* 3-Step Flow */}
      <section aria-label="Data flow architecture" className="pb-14 border-b border-hairline">
        <h2 className="font-serif text-2xl font-semibold text-ink mb-8">How the three layers connect</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="border-t border-hairline pt-5">
            <p className="text-xs text-lapis font-medium mb-2">01. Content Backend</p>
            <h3 className="font-serif text-xl font-semibold text-ink">WordPress CMS</h3>
            <p className="mt-2.5 text-sm text-ink-muted leading-relaxed">
              Manage posts, media, categories, and pages in WordPress. Enabling <span className="font-mono text-xs text-ink">Post name</span> permalinks exposes the REST API automatically at <span className="font-mono text-xs text-ink">/wp-json/wp/v2</span>.
            </p>
          </div>

          <div className="border-t border-hairline pt-5">
            <p className="text-xs text-lapis font-medium mb-2">02. Node.js Middleware</p>
            <h3 className="font-serif text-xl font-semibold text-ink">Express API Proxy</h3>
            <p className="mt-2.5 text-sm text-ink-muted leading-relaxed">
              The Node.js server validates target domains, caches upstream responses for 60 seconds, avoids browser CORS issues, and normalizes embedded author, category, and media fields.
            </p>
          </div>

          <div className="border-t border-hairline pt-5">
            <p className="text-xs text-lapis font-medium mb-2">03. Presentation Layer</p>
            <h3 className="font-serif text-xl font-semibold text-ink">React Editorial UI</h3>
            <p className="mt-2.5 text-sm text-ink-muted leading-relaxed">
              Renders fetched articles with sanitized HTML, responsive typography, instant filtering, search, pagination, and a built-in API JSON inspector for learning how payloads map to components.
            </p>
          </div>
        </div>
      </section>

      {/* Live WordPress REST API Explorer */}
      <section aria-label="Live WordPress REST API Explorer" className="pb-14 border-b border-hairline">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="font-serif text-2xl font-semibold text-ink">Live REST API Explorer</h2>
            <p className="mt-1.5 text-sm text-ink-muted">
              Send a real request through the Node.js proxy to <span className="font-mono text-xs text-ink">{formatHostname(site)}</span>.
            </p>
          </div>
          <button
            type="button"
            onClick={() => handleRunExplorer(endpoint)}
            disabled={exploring}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium text-white bg-lapis rounded-sm hover:bg-lapis-hover disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Play className="w-3.5 h-3.5" />
            <span>{exploring ? 'Fetching…' : 'Send Request'}</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-stone-wash rounded-sm w-fit mb-5">
          {ENDPOINTS.map((item) => {
            const active = endpoint === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => handleRunExplorer(item.key)}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-sm transition-colors cursor-pointer whitespace-nowrap ${
                  active ? 'bg-surface text-ink shadow-xs' : 'text-ink-muted hover:text-ink'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <div className="bg-[#18181b] text-zinc-100 rounded-sm overflow-hidden">
          <div className="px-4 py-3 border-b border-zinc-800 flex flex-wrap items-center justify-between gap-3 text-xs font-mono">
            <span className="text-zinc-300 truncate">
              GET {exploreResult ? exploreResult.targetUrl : `${site}${ENDPOINTS.find((e) => e.key === endpoint)?.path}`}
            </span>
            {exploreResult && (
              <span className="text-zinc-400 tabular-nums shrink-0">
                HTTP {exploreResult.status} · {exploreResult.durationMs} ms
              </span>
            )}
          </div>

          {exploreError ? (
            <div className="p-5 text-sm text-red-300">{exploreError}</div>
          ) : exploreResult ? (
            <pre className="p-5 text-xs font-mono leading-relaxed overflow-x-auto max-h-[420px]">
              {JSON.stringify(exploreResult.data, null, 2)}
            </pre>
          ) : (
            <div className="p-8 text-sm text-zinc-400 flex items-center justify-between gap-4">
              <span>Click Send Request or select an endpoint above to inspect live WordPress JSON.</span>
              <ArrowRight className="w-4 h-4 text-zinc-500 shrink-0 hidden sm:block" />
            </div>
          )}
        </div>
      </section>

      {/* Starter Code Snippets */}
      <section aria-label="Starter implementation snippets">
        <h2 className="font-serif text-2xl font-semibold text-ink mb-2">Starter Code</h2>
        <p className="text-sm text-ink-muted mb-8">
          Minimal Express proxy and React fetch examples you can reuse in your own WordPress + Node.js project.
        </p>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="min-w-0">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-medium text-ink">Express Proxy Route (Node.js)</h3>
              <button
                type="button"
                onClick={() => handleCopy('express', EXPRESS_SNIPPET)}
                className="inline-flex items-center gap-1.5 text-xs text-ink-muted hover:text-ink cursor-pointer"
              >
                {copiedKey === 'express' ? <Check className="w-3.5 h-3.5 text-lapis" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedKey === 'express' ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
            <pre className="p-4 bg-[#18181b] text-zinc-100 text-xs font-mono leading-relaxed overflow-x-auto rounded-sm">
              {EXPRESS_SNIPPET}
            </pre>
          </div>

          <div className="min-w-0">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-medium text-ink">React Consumer Component</h3>
              <button
                type="button"
                onClick={() => handleCopy('react', REACT_SNIPPET)}
                className="inline-flex items-center gap-1.5 text-xs text-ink-muted hover:text-ink cursor-pointer"
              >
                {copiedKey === 'react' ? <Check className="w-3.5 h-3.5 text-lapis" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedKey === 'react' ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
            <pre className="p-4 bg-[#18181b] text-zinc-100 text-xs font-mono leading-relaxed overflow-x-auto rounded-sm">
              {REACT_SNIPPET}
            </pre>
          </div>
        </div>
      </section>
    </div>
  );
}
