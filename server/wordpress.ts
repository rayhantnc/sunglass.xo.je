import net from 'node:net';
import {getStore, logAudit, nextId, persistStore} from './store.js';
import type {
  BlogPostRecord,
  BrandRecord,
  CategoryRecord,
  Gender,
  OrderRecord,
  ProductImageRecord,
  ProductRecord,
  WordPressSyncState,
} from './types.js';

const REQUEST_TIMEOUT_MS = 15000;
const FALLBACK_IMAGE = '/src/assets/images/sunglasses_aviator_studio_1798002432287.jpg';

export interface WordPressStatus {
  configured: boolean;
  hasUrl: boolean;
  hasWooCommerceKeys: boolean;
  siteHost: string | null;
  urlValid: boolean;
  validationMessage: string | null;
  lastSyncAt: string | null;
  lastError: string | null;
  lastSummary: WordPressSyncState['lastSummary'];
}

export interface WordPressTestResult {
  ok: boolean;
  wpCoreOk: boolean;
  wooCommerceOk: boolean;
  siteHost: string | null;
  productSampleCount: number;
  message: string;
}

export interface WordPressSyncResult {
  ok: boolean;
  syncedAt: string;
  categories: number;
  brands: number;
  products: number;
  posts: number;
  message: string;
}

function isPrivateOrBlockedIp(hostname: string): boolean {
  const lower = hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (
    lower === 'localhost' ||
    lower === '0.0.0.0' ||
    lower === '::1' ||
    lower.endsWith('.localhost') ||
    lower.endsWith('.local') ||
    lower.endsWith('.internal')
  ) {
    return true;
  }

  const ipType = net.isIP(lower);
  if (ipType === 4) {
    const parts = lower.split('.').map(Number);
    if (parts.length !== 4 || parts.some((n) => Number.isNaN(n))) return true;
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
  }

  if (ipType === 6) {
    if (
      lower === '::' ||
      lower.startsWith('fc') ||
      lower.startsWith('fd') ||
      lower.startsWith('fe80') ||
      lower.startsWith('::ffff:127.') ||
      lower.startsWith('::ffff:10.') ||
      lower.startsWith('::ffff:192.168.') ||
      lower.startsWith('::ffff:169.254.')
    ) {
      return true;
    }
  }

  return false;
}

function resolveWordPressConfig(): {
  baseUrl: string | null;
  siteHost: string | null;
  consumerKey: string;
  consumerSecret: string;
  validationMessage: string | null;
} {
  const rawUrl = (process.env.WORDPRESS_URL || '').trim().replace(/\/+$/, '');
  const consumerKey = (process.env.WC_CONSUMER_KEY || '').trim();
  const consumerSecret = (process.env.WC_CONSUMER_SECRET || '').trim();

  if (!rawUrl) {
    return {
      baseUrl: null,
      siteHost: null,
      consumerKey,
      consumerSecret,
      validationMessage: 'WORDPRESS_URL is not configured yet.',
    };
  }

  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return {
      baseUrl: null,
      siteHost: null,
      consumerKey,
      consumerSecret,
      validationMessage: 'WORDPRESS_URL must be a valid URL starting with https://',
    };
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return {
      baseUrl: null,
      siteHost: null,
      consumerKey,
      consumerSecret,
      validationMessage: 'WORDPRESS_URL must use https:// (or http:// for public domains).',
    };
  }

  if (parsed.username || parsed.password) {
    return {
      baseUrl: null,
      siteHost: null,
      consumerKey,
      consumerSecret,
      validationMessage: 'Do not embed credentials inside WORDPRESS_URL.',
    };
  }

  if (isPrivateOrBlockedIp(parsed.hostname)) {
    return {
      baseUrl: null,
      siteHost: null,
      consumerKey,
      consumerSecret,
      validationMessage: 'WORDPRESS_URL must point to a public WordPress server.',
    };
  }

  const normalizedBase = `${parsed.origin}${parsed.pathname.replace(/\/+$/, '')}`;
  return {
    baseUrl: normalizedBase,
    siteHost: parsed.host,
    consumerKey,
    consumerSecret,
    validationMessage: null,
  };
}

function safeRemoteImageUrl(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    if (isPrivateOrBlockedIp(parsed.hostname)) return null;
    return parsed.href;
  } catch {
    return null;
  }
}

function decodeHtmlEntities(text: string): string {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#039;|&#39;|&apos;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&ndash;/g, '–')
    .replace(/&mdash;/g, '—')
    .replace(/&#(\d+);/g, (_m, code) => {
      const n = Number(code);
      return Number.isFinite(n) && n > 0 && n < 65535 ? String.fromCharCode(n) : '';
    });
}

function stripHtml(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return decodeHtmlEntities(
    raw
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/p>/gi, '\n\n')
      .replace(/<[^>]+>/g, ' '),
  )
    .replace(/[ \t]+/g, ' ')
    .replace(/\n\s*\n\s*\n+/g, '\n\n')
    .trim();
}

function toSlug(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

async function wpFetchJson<T>(
  baseUrl: string,
  apiPath: string,
  options: {
    method?: 'GET' | 'POST';
    auth?: {consumerKey: string; consumerSecret: string};
    body?: unknown;
  } = {},
): Promise<{ok: boolean; status: number; data: T | null; error?: string}> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  const headers: Record<string, string> = {
    Accept: 'application/json',
    'User-Agent': 'Mozilla/5.0 (compatible; FocusOpticsStorefront/1.0)',
  };
  if (options.auth?.consumerKey && options.auth?.consumerSecret) {
    const basic = Buffer.from(`${options.auth.consumerKey}:${options.auth.consumerSecret}`, 'utf8').toString('base64');
    headers.Authorization = `Basic ${basic}`;
  }
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  try {
    const targetUrl = new URL(apiPath.replace(/^\/+/, ''), `${baseUrl}/`);
    const res = await fetch(targetUrl.href, {
      method: options.method || 'GET',
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      signal: controller.signal,
      redirect: 'error',
    });

    if (!res.ok) {
      return {
        ok: false,
        status: res.status,
        data: null,
        error: `WordPress returned HTTP ${res.status}`,
      };
    }
    const json = (await res.json()) as T;
    return {ok: true, status: res.status, data: json};
  } catch (err) {
    const message =
      err instanceof Error && err.name === 'AbortError'
        ? 'Connection to WordPress timed out.'
        : 'Could not reach the WordPress server.';
    return {ok: false, status: 0, data: null, error: message};
  } finally {
    clearTimeout(timeout);
  }
}

export function getWordPressStatus(): WordPressStatus {
  const store = getStore();
  const cfg = resolveWordPressConfig();
  const hasWooCommerceKeys = Boolean(cfg.consumerKey && cfg.consumerSecret);
  const urlValid = Boolean(cfg.baseUrl);
  const syncState = store.wordpressSync || {lastSyncAt: null, lastError: null, lastSummary: null};

  return {
    configured: urlValid,
    hasUrl: Boolean((process.env.WORDPRESS_URL || '').trim()),
    hasWooCommerceKeys,
    siteHost: cfg.siteHost,
    urlValid,
    validationMessage: cfg.validationMessage,
    lastSyncAt: syncState.lastSyncAt,
    lastError: syncState.lastError,
    lastSummary: syncState.lastSummary,
  };
}

export async function testWordPressConnection(): Promise<WordPressTestResult> {
  const cfg = resolveWordPressConfig();
  if (!cfg.baseUrl) {
    return {
      ok: false,
      wpCoreOk: false,
      wooCommerceOk: false,
      siteHost: null,
      productSampleCount: 0,
      message: cfg.validationMessage || 'WORDPRESS_URL is not configured.',
    };
  }

  const coreRes = await wpFetchJson<Record<string, unknown>>(cfg.baseUrl, 'wp-json/wp/v2/types');
  const wpCoreOk = coreRes.ok;

  if (!cfg.consumerKey || !cfg.consumerSecret) {
    const storeRes = await wpFetchJson<unknown[]>(cfg.baseUrl, 'wp-json/wc/store/v1/products?per_page=1');
    const storeApiOk = storeRes.ok && Array.isArray(storeRes.data);
    return {
      ok: wpCoreOk && storeApiOk,
      wpCoreOk,
      wooCommerceOk: storeApiOk,
      siteHost: cfg.siteHost,
      productSampleCount: storeApiOk && storeRes.data ? storeRes.data.length : 0,
      message:
        wpCoreOk && storeApiOk
          ? 'Connected to WordPress & WooCommerce Store API! Add WC_CONSUMER_KEY and WC_CONSUMER_SECRET in Settings → Secrets to also send customer orders to WooCommerce.'
          : wpCoreOk
            ? 'WordPress REST API is reachable! Activate WooCommerce or add WC_CONSUMER_KEY and WC_CONSUMER_SECRET.'
            : coreRes.error || 'Could not reach WordPress REST API (/wp-json/wp/v2/types).',
    };
  }

  const wcRes = await wpFetchJson<unknown[]>(cfg.baseUrl, 'wp-json/wc/v3/products?per_page=1&status=publish', {
    auth: {consumerKey: cfg.consumerKey, consumerSecret: cfg.consumerSecret},
  });
  const wooCommerceOk = wcRes.ok && Array.isArray(wcRes.data);
  const productSampleCount = wooCommerceOk && wcRes.data ? wcRes.data.length : 0;

  if (wpCoreOk && wooCommerceOk) {
    return {
      ok: true,
      wpCoreOk: true,
      wooCommerceOk: true,
      siteHost: cfg.siteHost,
      productSampleCount,
      message: 'Connected successfully to WordPress and WooCommerce REST API.',
    };
  }

  return {
    ok: false,
    wpCoreOk,
    wooCommerceOk,
    siteHost: cfg.siteHost,
    productSampleCount: 0,
    message: !wpCoreOk
      ? coreRes.error || 'Could not reach WordPress REST API.'
      : wcRes.error || 'WooCommerce API authentication failed. Please check WC_CONSUMER_KEY and WC_CONSUMER_SECRET.',
  };
}

function getAttributeValue(attributes: any[] | undefined, candidates: string[]): string | null {
  if (!Array.isArray(attributes)) return null;
  for (const attr of attributes) {
    const name = String(attr?.name || '').toLowerCase();
    const slug = String(attr?.slug || '').toLowerCase();
    if (candidates.some((c) => name.includes(c) || slug.includes(c))) {
      const options = Array.isArray(attr?.options) ? attr.options : [];
      if (options.length > 0 && typeof options[0] === 'string' && options[0].trim()) {
        return options[0].trim();
      }
    }
  }
  return null;
}

function mapGender(raw: string | null): Gender {
  const lower = (raw || '').toLowerCase();
  if (lower.includes('women') || lower.includes('female') || lower.includes('ladies')) return 'women';
  if (lower.includes('men') || lower.includes('male') || lower.includes('gents')) return 'men';
  if (lower.includes('kid') || lower.includes('child') || lower.includes('junior')) return 'kids';
  return 'unisex';
}

export async function syncFromWordPress(actorEmail: string): Promise<WordPressSyncResult> {
  const cfg = resolveWordPressConfig();
  const store = getStore();
  if (!cfg.baseUrl) {
    throw new Error(cfg.validationMessage || 'Add WORDPRESS_URL in Settings → Secrets first.');
  }

  const hasWcKeys = Boolean(cfg.consumerKey && cfg.consumerSecret);
  const auth = hasWcKeys ? {consumerKey: cfg.consumerKey, consumerSecret: cfg.consumerSecret} : undefined;

  const [catRes, wcBrandRes, prodRes, postRes] = await Promise.all([
    auth
      ? wpFetchJson<any[]>(cfg.baseUrl, 'wp-json/wc/v3/products/categories?per_page=100&hide_empty=false', {auth})
      : wpFetchJson<any[]>(cfg.baseUrl, 'wp-json/wc/store/v1/products/categories?per_page=100'),
    auth
      ? wpFetchJson<any[]>(cfg.baseUrl, 'wp-json/wc/v3/products/brands?per_page=100', {auth})
      : Promise.resolve({ok: false, status: 0, data: null as any[] | null}),
    auth
      ? wpFetchJson<any[]>(cfg.baseUrl, 'wp-json/wc/v3/products?per_page=100&status=publish', {auth})
      : wpFetchJson<any[]>(cfg.baseUrl, 'wp-json/wc/store/v1/products?per_page=100'),
    wpFetchJson<any[]>(cfg.baseUrl, 'wp-json/wp/v2/posts?_embed&per_page=20&status=publish'),
  ]);

  if (!prodRes.ok || !Array.isArray(prodRes.data)) {
    const errMsg = prodRes.error || 'Failed to read products from WooCommerce.';
    store.wordpressSync = {
      lastSyncAt: store.wordpressSync?.lastSyncAt || null,
      lastError: errMsg,
      lastSummary: store.wordpressSync?.lastSummary || null,
    };
    persistStore();
    throw new Error(errMsg);
  }

  // Normalize public Store API product format to match REST v3 fields when keys aren't set
  const normalizedProducts: any[] = hasWcKeys
    ? prodRes.data
    : prodRes.data.map((sp: any) => {
        const minorUnit = Number(sp?.prices?.currency_minor_unit ?? 2);
        const div = Math.pow(10, Number.isFinite(minorUnit) ? minorUnit : 2);
        const regular = Number(sp?.prices?.regular_price || sp?.prices?.price || 0) / div;
        const current = Number(sp?.prices?.price || 0) / div;
        return {
          id: sp?.id,
          name: sp?.name,
          slug: sp?.slug,
          sku: sp?.sku,
          regular_price: String(regular),
          sale_price: current > 0 && current < regular ? String(current) : '',
          price: String(current || regular),
          description: sp?.description,
          short_description: sp?.short_description,
          stock_status: sp?.is_in_stock ? 'instock' : 'outofstock',
          stock_quantity: null,
          images: sp?.images,
          categories: sp?.categories,
          attributes: Array.isArray(sp?.attributes)
            ? sp.attributes.map((a: any) => ({
                name: a?.name,
                slug: a?.taxonomy,
                options: Array.isArray(a?.terms) ? a.terms.map((t: any) => t?.name).filter(Boolean) : [],
              }))
            : [],
          featured: false,
          total_sales: 0,
        };
      });

  let syncedCategories = 0;
  if (catRes.ok && Array.isArray(catRes.data) && catRes.data.length > 0) {
    const nextCats: CategoryRecord[] = catRes.data
      .filter((c) => c && c.slug && c.slug !== 'uncategorized')
      .map((c, idx) => {
        const existing = store.categories.find((ec) => ec.slug === c.slug);
        return {
          id: existing?.id || nextId('category'),
          name: stripHtml(c.name) || c.slug,
          nameBn: existing?.nameBn || stripHtml(c.name) || c.slug,
          slug: toSlug(String(c.slug)),
          description: stripHtml(c.description) || existing?.description || '',
          imageUrl: safeRemoteImageUrl(c.image?.src) || existing?.imageUrl || null,
          sortOrder: typeof c.menu_order === 'number' ? c.menu_order : idx + 1,
          isActive: true,
          seoTitle: `${stripHtml(c.name)} | Focus Optics BD`,
          metaDescription: stripHtml(c.description).slice(0, 155),
        };
      });
    if (nextCats.length > 0) {
      for (const nc of nextCats) {
        const idx = store.categories.findIndex((ec) => ec.slug === nc.slug);
        if (idx >= 0) store.categories[idx] = nc;
        else store.categories.push(nc);
      }
      syncedCategories = nextCats.length;
    }
  }

  let syncedBrands = 0;
  const brandBySlug = new Map<string, BrandRecord>(store.brands.map((b) => [b.slug, b]));
  if (wcBrandRes.ok && Array.isArray(wcBrandRes.data)) {
    for (const b of wcBrandRes.data) {
      const slug = toSlug(String(b?.slug || b?.name || ''));
      if (!slug) continue;
      const existing = brandBySlug.get(slug);
      const record: BrandRecord = {
        id: existing?.id || nextId('brand'),
        name: stripHtml(b?.name) || slug,
        slug,
        logoUrl: safeRemoteImageUrl(b?.image?.src) || existing?.logoUrl || null,
        bannerUrl: existing?.bannerUrl || null,
        description: stripHtml(b?.description) || existing?.description || `${stripHtml(b?.name)} eyewear collection.`,
        tier: existing?.tier || 'Designer',
        isLensBrand: existing?.isLensBrand || false,
        featured: existing?.featured ?? true,
        isActive: true,
        seoTitle: `${stripHtml(b?.name)} | Focus Optics BD`,
        metaDescription: stripHtml(b?.description).slice(0, 155),
      };
      if (existing) {
        const idx = store.brands.findIndex((sb) => sb.slug === slug);
        if (idx >= 0) store.brands[idx] = record;
      } else {
        store.brands.push(record);
      }
      brandBySlug.set(slug, record);
      syncedBrands += 1;
    }
  }

  let syncedProducts = 0;
  for (const wp of normalizedProducts) {
    const wcId = Number(wp?.id);
    const title = stripHtml(wp?.name);
    const slug = toSlug(String(wp?.slug || title));
    if (!title || !slug) continue;

    const regularPrice = Number(wp?.regular_price || wp?.price || 0);
    const saleRaw = wp?.sale_price !== '' && wp?.sale_price != null ? Number(wp.sale_price) : null;
    const price = regularPrice > 0 ? regularPrice : Number(wp?.price || 0);
    const salePrice = saleRaw && saleRaw > 0 && saleRaw < price ? saleRaw : null;

    const brandAttr =
      (Array.isArray(wp?.brands) && wp.brands[0]?.name ? stripHtml(wp.brands[0].name) : null) ||
      getAttributeValue(wp?.attributes, ['brand']);
    let brandSlug = 'ray-ban';
    if (brandAttr) {
      const candidateSlug = toSlug(brandAttr);
      if (candidateSlug && !brandBySlug.has(candidateSlug)) {
        const newBrand: BrandRecord = {
          id: nextId('brand'),
          name: brandAttr,
          slug: candidateSlug,
          logoUrl: null,
          bannerUrl: null,
          description: `${brandAttr} eyewear collection.`,
          tier: 'Designer',
          isLensBrand: false,
          featured: false,
          isActive: true,
          seoTitle: `${brandAttr} | Focus Optics BD`,
          metaDescription: `Shop ${brandAttr} eyewear at Focus Optics BD.`,
        };
        store.brands.push(newBrand);
        brandBySlug.set(candidateSlug, newBrand);
        syncedBrands += 1;
      }
      if (candidateSlug) brandSlug = candidateSlug;
    }

    const firstCatSlug =
      Array.isArray(wp?.categories) && wp.categories.length > 0
        ? toSlug(String(wp.categories[0].slug || wp.categories[0].name || ''))
        : '';
    const categorySlug =
      firstCatSlug && store.categories.some((c) => c.slug === firstCatSlug)
        ? firstCatSlug
        : store.categories[0]?.slug || 'sunglasses';

    const images: ProductImageRecord[] = Array.isArray(wp?.images)
      ? wp.images
          .map((img: any, idx: number): ProductImageRecord | null => {
            const url = safeRemoteImageUrl(img?.src);
            if (!url) return null;
            return {
              url,
              altText: stripHtml(img?.alt) || title,
              viewType: idx === 0 ? 'front' : idx === 1 ? 'side' : idx === 2 ? 'rear' : 'detail',
            };
          })
          .filter((x: ProductImageRecord | null): x is ProductImageRecord => x !== null)
      : [];

    if (images.length === 0) {
      images.push({url: FALLBACK_IMAGE, altText: title, viewType: 'front'});
    }

    const rawStock = wp?.stock_quantity;
    const stockQuantity =
      typeof rawStock === 'number' && Number.isFinite(rawStock)
        ? Math.max(0, Math.round(rawStock))
        : wp?.stock_status === 'outofstock'
          ? 0
          : 10;

    const frameColor = getAttributeValue(wp?.attributes, ['color', 'frame color']) || 'Standard';
    const lensColor = getAttributeValue(wp?.attributes, ['lens color', 'tint']) || 'Standard';
    const frameShape = getAttributeValue(wp?.attributes, ['shape']) || 'Wayfarer';
    const frameMaterial = getAttributeValue(wp?.attributes, ['material']) || 'Acetate';
    const gender = mapGender(getAttributeValue(wp?.attributes, ['gender']));
    const rimAttr = (getAttributeValue(wp?.attributes, ['rim']) || '').toLowerCase();
    const rimType: ProductRecord['rimType'] = rimAttr.includes('half')
      ? 'Half Rim'
      : rimAttr.includes('rimless')
        ? 'Rimless'
        : 'Full Rim';

    const description =
      stripHtml(wp?.description) || stripHtml(wp?.short_description) || `${title} available at Focus Optics BD.`;
    const sku = stripHtml(wp?.sku) || `WC-${wcId || slug.toUpperCase()}`;

    const existingIdx = store.products.findIndex((p) => (Number.isFinite(wcId) && wcId > 0 && p.wcId === wcId) || p.slug === slug);
    const existing = existingIdx >= 0 ? store.products[existingIdx] : null;

    const record: ProductRecord = {
      id: existing?.id || nextId('product'),
      wcId: Number.isFinite(wcId) && wcId > 0 ? wcId : existing?.wcId,
      brandSlug,
      categorySlug,
      title,
      titleBn: existing?.titleBn || title,
      slug,
      modelNumber: existing?.modelNumber || sku,
      sku,
      barcode: existing?.barcode || sku,
      gender,
      description,
      price: price > 0 ? price : existing?.price || 0,
      salePrice,
      frameShape,
      frameMaterial,
      rimType,
      frameSize: existing?.frameSize || 'Medium',
      lensWidthMm: existing?.lensWidthMm || 54,
      bridgeWidthMm: existing?.bridgeWidthMm || 18,
      templeLengthMm: existing?.templeLengthMm || 145,
      polarized: existing?.polarized ?? Boolean(description.toLowerCase().includes('polarized')),
      photochromic: existing?.photochromic ?? Boolean(description.toLowerCase().includes('photochromic')),
      rxCompatible: existing?.rxCompatible ?? true,
      countryOfOrigin: existing?.countryOfOrigin || 'Italy',
      warrantyMonths: existing?.warrantyMonths || 12,
      isTrending: Boolean(wp?.featured) || existing?.isTrending || false,
      isBestSeller: existing?.isBestSeller || false,
      isNewArrival: existing?.isNewArrival ?? true,
      isFeatured: Boolean(wp?.featured),
      isArchived: false,
      popularityScore: Number(wp?.total_sales || existing?.popularityScore || 50),
      seoTitle: `${title} | Focus Optics BD`,
      metaDescription: stripHtml(wp?.short_description || description).slice(0, 155),
      images,
      variants: [
        {
          id: existing?.variants[0]?.id || nextId('variant'),
          sku,
          barcode: sku,
          frameColor,
          frameColorHex: existing?.variants[0]?.frameColorHex || '#1f1f24',
          lensColor,
          lensColorHex: existing?.variants[0]?.lensColorHex || '#334155',
          price: price > 0 ? price : existing?.price || 0,
          salePrice,
          stockQuantity,
          imageUrl: images[0].url,
        },
      ],
      createdAt: existing?.createdAt || String(wp?.date_created_gmt || new Date().toISOString()),
    };

    if (existingIdx >= 0) {
      store.products[existingIdx] = record;
    } else {
      store.products.push(record);
    }
    syncedProducts += 1;
  }

  let syncedPosts = 0;
  if (postRes.ok && Array.isArray(postRes.data) && postRes.data.length > 0) {
    const mappedPosts: BlogPostRecord[] = [];
    for (const post of postRes.data) {
      const title = stripHtml(post?.title?.rendered);
      const slug = toSlug(String(post?.slug || title));
      if (!title || !slug) continue;
      const featuredUrl = safeRemoteImageUrl(post?._embedded?.['wp:featuredmedia']?.[0]?.source_url);
      const categoryName = stripHtml(post?._embedded?.['wp:term']?.[0]?.[0]?.name) || 'Guides';
      const existing = store.blogPosts.find((bp) => bp.slug === slug);
      mappedPosts.push({
        id: existing?.id || nextId('blog'),
        title,
        titleBn: existing?.titleBn || title,
        slug,
        excerpt: stripHtml(post?.excerpt?.rendered).slice(0, 220),
        content: stripHtml(post?.content?.rendered),
        imageUrl: featuredUrl || existing?.imageUrl || FALLBACK_IMAGE,
        category: categoryName,
        publishedAt: String(post?.date || new Date().toISOString()),
        isPublished: true,
      });
    }
    if (mappedPosts.length > 0) {
      for (const mp of mappedPosts) {
        const idx = store.blogPosts.findIndex((bp) => bp.slug === mp.slug);
        if (idx >= 0) store.blogPosts[idx] = mp;
        else store.blogPosts.push(mp);
      }
      syncedPosts = mappedPosts.length;
    }
  }

  const syncedAt = new Date().toISOString();
  store.wordpressSync = {
    lastSyncAt: syncedAt,
    lastError: null,
    lastSummary: {
      categories: syncedCategories,
      brands: syncedBrands,
      products: syncedProducts,
      posts: syncedPosts,
    },
  };
  logAudit(actorEmail, 'WP_SYNC', 'wordpress', cfg.siteHost || 'remote');
  persistStore();

  return {
    ok: true,
    syncedAt,
    categories: syncedCategories,
    brands: syncedBrands,
    products: syncedProducts,
    posts: syncedPosts,
    message: `Synced ${syncedProducts} products, ${syncedCategories} categories, ${syncedBrands} brands, and ${syncedPosts} posts from WordPress.`,
  };
}

export async function pushOrderToWordPress(order: OrderRecord, products: ProductRecord[]): Promise<number | null> {
  const cfg = resolveWordPressConfig();
  if (!cfg.baseUrl || !cfg.consumerKey || !cfg.consumerSecret) return null;

  const [firstName, ...rest] = order.customerName.trim().split(/\s+/);
  const lastName = rest.join(' ');
  const productById = new Map(products.map((p) => [p.id, p]));

  const lineItems = order.items
    .map((item) => {
      const prod = productById.get(item.productId);
      if (!prod?.wcId) return null;
      return {
        product_id: prod.wcId,
        quantity: item.quantity,
      };
    })
    .filter((x): x is {product_id: number; quantity: number} => x !== null);

  if (lineItems.length === 0) return null;

  const payload = {
    payment_method: order.paymentMethod.toLowerCase(),
    payment_method_title: order.paymentMethod,
    set_paid: false,
    billing: {
      first_name: firstName || order.customerName,
      last_name: lastName,
      address_1: order.address,
      city: order.district || 'Dhaka',
      state: order.division || 'Dhaka',
      country: 'BD',
      email: order.email,
      phone: order.phone,
    },
    shipping: {
      first_name: firstName || order.customerName,
      last_name: lastName,
      address_1: order.address,
      city: order.district || 'Dhaka',
      state: order.division || 'Dhaka',
      country: 'BD',
    },
    customer_note: [
      `Storefront Order: ${order.orderNumber}`,
      order.hasPrescription ? 'Includes custom prescription lenses.' : '',
      order.notes,
    ]
      .filter(Boolean)
      .join(' | '),
    line_items: lineItems,
    shipping_lines:
      order.shippingTotal > 0
        ? [
            {
              method_id: 'flat_rate',
              method_title: order.deliveryMethod,
              total: String(order.shippingTotal),
            },
          ]
        : [],
  };

  const res = await wpFetchJson<{id?: number}>(cfg.baseUrl, 'wp-json/wc/v3/orders', {
    method: 'POST',
    auth: {consumerKey: cfg.consumerKey, consumerSecret: cfg.consumerSecret},
    body: payload,
  });

  if (res.ok && res.data && typeof res.data.id === 'number') {
    return res.data.id;
  }
  return null;
}
