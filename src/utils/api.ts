import type {
  WpCategoriesResponse,
  WpExploreResponse,
  WpPagesResponse,
  WpPostDetailResponse,
  WpPostsResponse,
  WpSiteInfo,
} from '../types/wordpress';

async function fetchJson<T>(url: string, signal?: AbortSignal): Promise<T> {
  const res = await fetch(url, {signal});
  const payload = await res.json().catch(() => null);
  if (!res.ok) {
    const message =
      payload && typeof payload === 'object' && 'error' in payload && typeof payload.error === 'string'
        ? payload.error
        : `Request failed with status ${res.status}`;
    throw new Error(message);
  }
  return payload as T;
}

export function getHealth(signal?: AbortSignal): Promise<{ok: boolean; defaultSite: string}> {
  return fetchJson('/api/health', signal);
}

export function getSiteInfo(site: string, refresh = false, signal?: AbortSignal): Promise<WpSiteInfo> {
  const params = new URLSearchParams({site});
  if (refresh) params.set('refresh', '1');
  return fetchJson(`/api/wp/info?${params.toString()}`, signal);
}

export function getCategories(site: string, refresh = false, signal?: AbortSignal): Promise<WpCategoriesResponse> {
  const params = new URLSearchParams({site});
  if (refresh) params.set('refresh', '1');
  return fetchJson(`/api/wp/categories?${params.toString()}`, signal);
}

export function getPosts(
  options: {
    site: string;
    page?: number;
    perPage?: number;
    categoryId?: number | null;
    search?: string;
    refresh?: boolean;
  },
  signal?: AbortSignal,
): Promise<WpPostsResponse> {
  const params = new URLSearchParams({
    site: options.site,
    page: String(options.page || 1),
    perPage: String(options.perPage || 10),
  });
  if (options.categoryId) params.set('category', String(options.categoryId));
  if (options.search && options.search.trim()) params.set('search', options.search.trim());
  if (options.refresh) params.set('refresh', '1');
  return fetchJson(`/api/wp/posts?${params.toString()}`, signal);
}

export function getPostBySlug(
  site: string,
  slugOrId: string | number,
  refresh = false,
  signal?: AbortSignal,
): Promise<WpPostDetailResponse> {
  const params = new URLSearchParams({site});
  if (refresh) params.set('refresh', '1');
  return fetchJson(`/api/wp/post/${encodeURIComponent(String(slugOrId))}?${params.toString()}`, signal);
}

export function getPages(site: string, refresh = false, signal?: AbortSignal): Promise<WpPagesResponse> {
  const params = new URLSearchParams({site});
  if (refresh) params.set('refresh', '1');
  return fetchJson(`/api/wp/pages?${params.toString()}`, signal);
}

export function exploreEndpoint(
  site: string,
  endpoint: 'posts' | 'pages' | 'categories' | 'info',
  signal?: AbortSignal,
): Promise<WpExploreResponse> {
  const params = new URLSearchParams({site, endpoint});
  return fetchJson(`/api/wp/explore?${params.toString()}`, signal);
}
