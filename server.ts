import dotenv from 'dotenv';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {z} from 'zod';
import type {NextFunction, Request, Response} from 'express';
import {BD_DIVISIONS, getCourierStatuses, getPaymentGatewayStatuses} from './server/integrations.js';
import {
  getWordPressStatus,
  pushOrderToWordPress,
  syncFromWordPress,
  testWordPressConnection,
} from './server/wordpress.js';
import {
  createRateLimiter,
  escapeHtml,
  escapeXml,
  extractBearerToken,
  hashPassword,
  signSessionToken,
  toSafeUser,
  verifyPassword,
  verifySessionToken,
} from './server/security.js';
import {
  LENS_BRANDS,
  LENS_OPTIONS,
  LENS_TYPES,
  computeLensAddonPrice,
  computeShippingCost,
  evaluateCoupon,
  getDataMode,
  getEffectiveProductPrice,
  getStore,
  getTotalStock,
  hasAdminAccount,
  logAudit,
  nextId,
  normalizeLensConfig,
  persistStore,
} from './server/store.js';
import type {OrderItemRecord, ProductRecord, UserRecord} from './server/types.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';
const APP_URL = (process.env.APP_URL || `http://localhost:${PORT}`).replace(/\/+$/, '');

interface AuthedRequest extends Request {
  authUser?: UserRecord;
}

function attachAuth(req: AuthedRequest, _res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  const payload = verifySessionToken(token);
  if (payload) {
    const user = getStore().users.find((u) => u.id === payload.userId);
    if (user) req.authUser = user;
  }
  next();
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  if (!req.authUser) {
    res.status(401).json({error: 'Please sign in to continue.'});
    return;
  }
  next();
}

function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction): void {
  if (!req.authUser) {
    res.status(401).json({error: 'Administrator sign-in required.'});
    return;
  }
  if (req.authUser.role !== 'ADMIN' && req.authUser.role !== 'OPTOMETRIST') {
    res.status(403).json({error: 'Insufficient permissions.'});
    return;
  }
  next();
}

function enrichProduct(product: ProductRecord) {
  const store = getStore();
  const brand = store.brands.find((b) => b.slug === product.brandSlug);
  const category = store.categories.find((c) => c.slug === product.categorySlug);
  const approvedReviews = store.reviews.filter((r) => r.productId === product.id && r.isApproved);
  const avgRating =
    approvedReviews.length > 0
      ? Number((approvedReviews.reduce((s, r) => s + r.rating, 0) / approvedReviews.length).toFixed(1))
      : 0;
  return {
    ...product,
    brandName: brand?.name || product.brandSlug,
    categoryName: category?.name || product.categorySlug,
    categoryNameBn: category?.nameBn || category?.name || product.categorySlug,
    totalStock: getTotalStock(product),
    reviewCount: approvedReviews.length,
    averageRating: avgRating,
  };
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

const registerSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(191),
  phone: z.string().trim().min(8).max(32),
  password: z.string().min(8).max(128),
});

const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1),
});

const adminClaimSchema = z.object({
  name: z.string().trim().min(2).max(120).default('Store Administrator'),
  email: z.string().trim().email().max(191),
  password: z.string().min(10, 'Admin password must be at least 10 characters.').max(128),
});

const checkoutSchema = z.object({
  customerName: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(191),
  phone: z.string().trim().regex(/^\d{11}$/, 'Phone number must be exactly 11 digits.'),
  division: z.string().trim().min(2).max(80).optional().default('Dhaka'),
  district: z.string().trim().min(2).max(80).optional().default('Dhaka'),
  address: z.string().trim().min(6).max(600),
  notes: z.string().trim().max(500).optional().default(''),
  deliveryMethod: z.enum(['INSIDE_DHAKA', 'OUTSIDE_DHAKA', 'STORE_PICKUP']),
  paymentMethod: z.enum(['COD', 'BKASH', 'NAGAD', 'SSLCOMMERZ']),
  couponCode: z.string().trim().max(50).optional().default(''),
  items: z
    .array(
      z.object({
        productId: z.number().int().positive(),
        variantId: z.number().int().positive().nullable().optional(),
        quantity: z.number().int().min(1).max(20),
        lensConfig: z.any().optional().nullable(),
      }),
    )
    .min(1)
    .max(30),
});

const productWriteSchema = z.object({
  title: z.string().trim().min(2).max(200),
  titleBn: z.string().trim().max(200).optional().default(''),
  brandSlug: z.string().trim().min(1).max(140),
  categorySlug: z.string().trim().min(1).max(140),
  modelNumber: z.string().trim().min(1).max(80),
  sku: z.string().trim().min(1).max(80),
  gender: z.enum(['men', 'women', 'kids', 'unisex']),
  description: z.string().trim().min(5).max(3000),
  price: z.number().positive(),
  salePrice: z.number().positive().nullable().optional(),
  frameShape: z.string().trim().min(2).max(60),
  frameMaterial: z.string().trim().min(2).max(80),
  rimType: z.enum(['Full Rim', 'Half Rim', 'Rimless']).default('Full Rim'),
  frameSize: z.enum(['Small', 'Medium', 'Large']).default('Medium'),
  lensWidthMm: z.number().int().min(30).max(80).default(52),
  bridgeWidthMm: z.number().int().min(10).max(30).default(18),
  templeLengthMm: z.number().int().min(100).max(165).default(145),
  polarized: z.boolean().default(false),
  photochromic: z.boolean().default(false),
  rxCompatible: z.boolean().default(true),
  stockQuantity: z.number().int().min(0).max(9999).default(10),
  frameColor: z.string().trim().max(60).default('Obsidian Black'),
  frameColorHex: z.string().trim().max(16).default('#151515'),
  lensColor: z.string().trim().max(60).default('Smoke Grey'),
  lensColorHex: z.string().trim().max(16).default('#333333'),
  imageUrl: z.string().trim().max(500).optional(),
  isTrending: z.boolean().default(false),
  isBestSeller: z.boolean().default(false),
  isNewArrival: z.boolean().default(true),
});

async function startServer(): Promise<void> {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(express.json({limit: '1mb'}));
  app.use(attachAuth);

  // Serve uploaded brand logos safely in both dev and production
  const UPLOADS_DIR = path.resolve(process.cwd(), 'public', 'uploads');
  const BRAND_UPLOADS_DIR = path.join(UPLOADS_DIR, 'brands');
  app.use(
    '/uploads',
    express.static(UPLOADS_DIR, {
      fallthrough: true,
      maxAge: '7d',
      setHeaders: (res) => {
        res.setHeader('X-Content-Type-Options', 'nosniff');
      },
    }),
  );

  // Baseline security headers (safe inside AI Studio preview iframe)
  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  const authLimiter = createRateLimiter(25, 15 * 60 * 1000);
  const publicWriteLimiter = createRateLimiter(30, 15 * 60 * 1000);

  // =========================================================================
  // HEALTH & TECHNICAL SEO
  // =========================================================================
  app.get('/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      service: 'Focus Optics BD',
      mode: getDataMode(),
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ok: true, service: 'Focus Optics BD', mode: getDataMode()});
  });

  app.get('/robots.txt', (_req: Request, res: Response) => {
    res.type('text/plain').send(
      `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /account\nDisallow: /api/\nSitemap: ${APP_URL}/sitemap.xml\n`,
    );
  });

  app.get('/sitemap.xml', (_req: Request, res: Response) => {
    const store = getStore();
    const urls: string[] = [
      `${APP_URL}/`,
      `${APP_URL}/shop`,
      `${APP_URL}/brands`,
      `${APP_URL}/prescription`,
      `${APP_URL}/track-order`,
      `${APP_URL}/guides`,
      ...store.categories.filter((c) => c.isActive).map((c) => `${APP_URL}/category/${encodeURIComponent(c.slug)}`),
      ...store.brands.filter((b) => b.isActive).map((b) => `${APP_URL}/brand/${encodeURIComponent(b.slug)}`),
      ...store.products.filter((p) => !p.isArchived).map((p) => `${APP_URL}/product/${encodeURIComponent(p.slug)}`),
    ];
    const body = urls
      .map((u) => `  <url><loc>${escapeXml(u)}</loc><changefreq>weekly</changefreq></url>`)
      .join('\n');
    res
      .type('application/xml')
      .send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>`);
  });

  // =========================================================================
  // BOOTSTRAP & PUBLIC STOREFRONT
  // =========================================================================
  app.get('/api/bootstrap', (_req: Request, res: Response) => {
    const store = getStore();
    res.json({
      mode: getDataMode(),
      settings: store.settings,
      categories: store.categories.filter((c) => c.isActive).sort((a, b) => a.sortOrder - b.sortOrder),
      brands: store.brands.filter((b) => b.isActive),
      banners: store.banners.filter((b) => b.isActive).sort((a, b) => a.sortOrder - b.sortOrder),
      blogPosts: store.blogPosts.filter((p) => p.isPublished),
      lensCatalog: {
        brands: LENS_BRANDS,
        types: LENS_TYPES,
        options: LENS_OPTIONS,
      },
      divisions: BD_DIVISIONS,
      paymentGateways: getPaymentGatewayStatuses(),
      couriers: getCourierStatuses(),
      adminSetupRequired: !hasAdminAccount(),
    });
  });

  app.get('/api/search', (req: Request, res: Response) => {
    const q = String(req.query.q || '').trim().toLowerCase();
    const store = getStore();
    if (!q) {
      res.json({products: [], brands: [], categories: []});
      return;
    }
    const products = store.products
      .filter((p) => !p.isArchived)
      .filter((p) => {
        const brandName = store.brands.find((b) => b.slug === p.brandSlug)?.name || '';
        return (
          p.title.toLowerCase().includes(q) ||
          p.modelNumber.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          brandName.toLowerCase().includes(q) ||
          p.frameShape.toLowerCase().includes(q) ||
          p.frameMaterial.toLowerCase().includes(q)
        );
      })
      .slice(0, 6)
      .map(enrichProduct);
    const brands = store.brands.filter((b) => b.isActive && b.name.toLowerCase().includes(q)).slice(0, 5);
    const categories = store.categories.filter((c) => c.isActive && c.name.toLowerCase().includes(q)).slice(0, 4);
    res.json({products, brands, categories});
  });

  app.get('/api/products', (req: Request, res: Response) => {
    const store = getStore();
    const q = String(req.query.q || '').trim().toLowerCase();
    const listParam = (key: string) =>
      String(req.query[key] || '')
        .split(',')
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean);

    const categories = listParam('category');
    const brands = listParam('brand');
    const genders = listParam('gender');
    const shapes = listParam('shape');
    const materials = listParam('material');
    const rimTypes = listParam('rimType');
    const sizes = listParam('size');
    const frameColors = listParam('frameColor');
    const lensColors = listParam('lensColor');
    const minPrice = req.query.minPrice ? Number(req.query.minPrice) : null;
    const maxPrice = req.query.maxPrice ? Number(req.query.maxPrice) : null;
    const lensWidthMin = req.query.lensWidthMin ? Number(req.query.lensWidthMin) : null;
    const lensWidthMax = req.query.lensWidthMax ? Number(req.query.lensWidthMax) : null;
    const bridgeWidth = req.query.bridgeWidth ? Number(req.query.bridgeWidth) : null;
    const templeLength = req.query.templeLength ? Number(req.query.templeLength) : null;
    const polarized = req.query.polarized === 'true';
    const photochromic = req.query.photochromic === 'true';
    const rxCompatible = req.query.rxCompatible === 'true';
    const inStockOnly = req.query.inStock === 'true';
    const offerOnly = req.query.offer === 'true';
    const flag = String(req.query.flag || '');
    const sort = String(req.query.sort || 'popular');
    const page = Math.max(1, Math.floor(Number(req.query.page || 1)));
    const perPage = Math.max(1, Math.min(48, Math.floor(Number(req.query.perPage || 12))));

    let items = store.products.filter((p) => !p.isArchived);

    if (q) {
      items = items.filter((p) => {
        const brandName = store.brands.find((b) => b.slug === p.brandSlug)?.name || '';
        return (
          p.title.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.modelNumber.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          brandName.toLowerCase().includes(q)
        );
      });
    }
    if (categories.length > 0) items = items.filter((p) => categories.includes(p.categorySlug.toLowerCase()));
    if (brands.length > 0) items = items.filter((p) => brands.includes(p.brandSlug.toLowerCase()));
    if (genders.length > 0) items = items.filter((p) => genders.includes(p.gender));
    if (shapes.length > 0) items = items.filter((p) => shapes.includes(p.frameShape.toLowerCase()));
    if (materials.length > 0) items = items.filter((p) => materials.includes(p.frameMaterial.toLowerCase()));
    if (rimTypes.length > 0) items = items.filter((p) => rimTypes.includes(p.rimType.toLowerCase()));
    if (sizes.length > 0) items = items.filter((p) => sizes.includes(p.frameSize.toLowerCase()));
    if (frameColors.length > 0) {
      items = items.filter((p) =>
        p.variants.some((v) => frameColors.some((fc) => v.frameColor.toLowerCase().includes(fc))),
      );
    }
    if (lensColors.length > 0) {
      items = items.filter((p) =>
        p.variants.some((v) => lensColors.some((lc) => v.lensColor.toLowerCase().includes(lc))),
      );
    }
    if (minPrice !== null && Number.isFinite(minPrice)) {
      items = items.filter((p) => getEffectiveProductPrice(p) >= minPrice);
    }
    if (maxPrice !== null && Number.isFinite(maxPrice)) {
      items = items.filter((p) => getEffectiveProductPrice(p) <= maxPrice);
    }
    if (lensWidthMin !== null && Number.isFinite(lensWidthMin)) items = items.filter((p) => p.lensWidthMm >= lensWidthMin);
    if (lensWidthMax !== null && Number.isFinite(lensWidthMax)) items = items.filter((p) => p.lensWidthMm <= lensWidthMax);
    if (bridgeWidth !== null && Number.isFinite(bridgeWidth)) items = items.filter((p) => p.bridgeWidthMm === bridgeWidth);
    if (templeLength !== null && Number.isFinite(templeLength)) items = items.filter((p) => p.templeLengthMm === templeLength);
    if (polarized) items = items.filter((p) => p.polarized);
    if (photochromic) items = items.filter((p) => p.photochromic);
    if (rxCompatible) items = items.filter((p) => p.rxCompatible);
    if (inStockOnly) items = items.filter((p) => getTotalStock(p) > 0);
    if (offerOnly) items = items.filter((p) => p.salePrice !== null && p.salePrice < p.price);
    if (flag === 'trending') items = items.filter((p) => p.isTrending);
    if (flag === 'bestseller') items = items.filter((p) => p.isBestSeller);
    if (flag === 'new') items = items.filter((p) => p.isNewArrival);

    items = [...items].sort((a, b) => {
      if (sort === 'price_asc') return getEffectiveProductPrice(a) - getEffectiveProductPrice(b);
      if (sort === 'price_desc') return getEffectiveProductPrice(b) - getEffectiveProductPrice(a);
      if (sort === 'latest') return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      return b.popularityScore - a.popularityScore;
    });

    const total = items.length;
    const totalPages = Math.max(1, Math.ceil(total / perPage));
    const slice = items.slice((page - 1) * perPage, page * perPage).map(enrichProduct);

    // Derive facet options from active products
    const active = store.products.filter((p) => !p.isArchived);
    const facets = {
      shapes: Array.from(new Set(active.map((p) => p.frameShape))).sort(),
      materials: Array.from(new Set(active.map((p) => p.frameMaterial))).sort(),
      rimTypes: Array.from(new Set(active.map((p) => p.rimType))).sort(),
      sizes: Array.from(new Set(active.map((p) => p.frameSize))),
      frameColors: Array.from(new Set(active.flatMap((p) => p.variants.map((v) => v.frameColor)))).sort(),
      lensColors: Array.from(new Set(active.flatMap((p) => p.variants.map((v) => v.lensColor)))).sort(),
      bridgeWidths: Array.from(new Set(active.map((p) => p.bridgeWidthMm))).sort((a, b) => a - b),
      templeLengths: Array.from(new Set(active.map((p) => p.templeLengthMm))).sort((a, b) => a - b),
    };

    res.json({products: slice, total, page, perPage, totalPages, facets});
  });

  app.get('/api/products/:slug', (req: Request, res: Response) => {
    const store = getStore();
    const product = store.products.find((p) => p.slug === req.params.slug && !p.isArchived);
    if (!product) {
      res.status(404).json({error: 'Product not found.'});
      return;
    }
    const related = store.products
      .filter((p) => !p.isArchived && p.id !== product.id && (p.categorySlug === product.categorySlug || p.brandSlug === product.brandSlug))
      .slice(0, 4)
      .map(enrichProduct);
    const reviews = store.reviews.filter((r) => r.productId === product.id && r.isApproved);
    res.json({product: enrichProduct(product), related, reviews});
  });

  app.get('/api/brands/:slug', (req: Request, res: Response) => {
    const store = getStore();
    const brand = store.brands.find((b) => b.slug === req.params.slug && b.isActive);
    if (!brand) {
      res.status(404).json({error: 'Brand not found.'});
      return;
    }
    const products = store.products
      .filter((p) => !p.isArchived && p.brandSlug === brand.slug)
      .map(enrichProduct);
    res.json({brand, products});
  });

  app.get('/api/reviews', (_req: Request, res: Response) => {
    const store = getStore();
    res.json({reviews: store.reviews.filter((r) => r.isApproved).slice(0, 6)});
  });

  app.post('/api/reviews', publicWriteLimiter, (req: AuthedRequest, res: Response) => {
    const schema = z.object({
      productId: z.number().int().positive(),
      authorName: z.string().trim().min(2).max(100),
      rating: z.number().int().min(1).max(5),
      title: z.string().trim().min(2).max(140),
      comment: z.string().trim().min(5).max(1000),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({error: parsed.error.issues[0]?.message || 'Invalid review submission.'});
      return;
    }
    const store = getStore();
    const product = store.products.find((p) => p.id === parsed.data.productId);
    if (!product) {
      res.status(404).json({error: 'Product not found.'});
      return;
    }
    const review = {
      id: nextId('review'),
      productId: product.id,
      productTitle: product.title,
      authorName: parsed.data.authorName,
      rating: parsed.data.rating,
      title: parsed.data.title,
      comment: parsed.data.comment,
      isApproved: false,
      isDemo: false,
      createdAt: new Date().toISOString(),
    };
    store.reviews.unshift(review);
    persistStore();
    res.status(201).json({review, message: 'Thank you. Your review is awaiting moderation.'});
  });

  app.post('/api/newsletter', publicWriteLimiter, (req: Request, res: Response) => {
    const parsed = z.object({email: z.string().trim().email()}).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({error: 'Please enter a valid email address.'});
      return;
    }
    const store = getStore();
    const email = parsed.data.email.toLowerCase();
    if (!store.newsletter.some((n) => n.email === email)) {
      store.newsletter.push({email, createdAt: new Date().toISOString()});
      persistStore();
    }
    res.json({ok: true, message: 'Thank you for subscribing to Focus Optics BD.'});
  });

  app.post('/api/inquiries', publicWriteLimiter, (req: Request, res: Response) => {
    const parsed = z
      .object({
        name: z.string().trim().min(2).max(120),
        email: z.string().trim().email().max(191),
        phone: z.string().trim().max(32).optional().default(''),
        subject: z.string().trim().min(2).max(160),
        message: z.string().trim().min(5).max(1500),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({error: parsed.error.issues[0]?.message || 'Invalid inquiry.'});
      return;
    }
    const store = getStore();
    store.inquiries.unshift({
      id: nextId('inquiry'),
      ...parsed.data,
      status: 'OPEN',
      createdAt: new Date().toISOString(),
    });
    persistStore();
    res.status(201).json({ok: true, message: 'Inquiry received. Our optical concierge will reply shortly.'});
  });

  // =========================================================================
  // LENS PRICING, COUPONS, CHECKOUT & ORDER TRACKING
  // =========================================================================
  app.post('/api/lens/price', (req: Request, res: Response) => {
    const schema = z.object({
      visionTypeSlug: z.string(),
      lensBrandSlug: z.string(),
      lensIndexCode: z.string(),
      optionCodes: z.array(z.string()).default([]),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({error: 'Invalid lens configuration.'});
      return;
    }
    res.json(computeLensAddonPrice(parsed.data));
  });

  app.post('/api/coupons/validate', (req: Request, res: Response) => {
    const schema = z.object({
      code: z.string().trim().min(1).max(50),
      subtotal: z.number().nonnegative(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({error: 'Please enter a coupon code.'});
      return;
    }
    const coupon = getStore().coupons.find((c) => c.code.toUpperCase() === parsed.data.code.toUpperCase());
    const result = evaluateCoupon(coupon, parsed.data.subtotal);
    res.status(result.valid ? 200 : 400).json({
      ...result,
      code: coupon?.code || parsed.data.code.toUpperCase(),
    });
  });

  app.post('/api/orders', publicWriteLimiter, (req: AuthedRequest, res: Response) => {
    const parsed = checkoutSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({error: parsed.error.issues[0]?.message || 'Please check checkout fields.'});
      return;
    }

    const input = parsed.data;
    if (input.paymentMethod !== 'COD') {
      const gateway = getPaymentGatewayStatuses().find((g) => g.method === input.paymentMethod);
      if (!gateway?.configured) {
        res.status(400).json({
          error: `${input.paymentMethod} requires merchant API credentials before live payments can be processed. Please choose Cash on Delivery.`,
        });
        return;
      }
      res.status(400).json({
        error: `${input.paymentMethod} live payment capture callback is not activated in this preview. Please complete checkout with Cash on Delivery.`,
      });
      return;
    }

    const store = getStore();
    const orderItems: OrderItemRecord[] = [];
    let subtotal = 0;
    let lensTotal = 0;
    let hasPrescription = false;

    for (const line of input.items) {
      const product = store.products.find((p) => p.id === line.productId && !p.isArchived);
      if (!product) {
        res.status(400).json({error: 'One or more products in your bag are no longer available.'});
        return;
      }
      const variant = line.variantId
        ? product.variants.find((v) => v.id === line.variantId)
        : product.variants[0];
      const available = variant ? variant.stockQuantity : getTotalStock(product);
      if (available < line.quantity) {
        res.status(400).json({error: `Insufficient stock for ${product.title} (${available} available).`});
        return;
      }

      const unitPrice = getEffectiveProductPrice(product, variant?.id);
      const lensConfig = normalizeLensConfig(line.lensConfig);
      const lensAddonPrice = lensConfig ? lensConfig.computedAddonPrice : 0;
      if (lensConfig) hasPrescription = true;

      const lineTotal = (unitPrice + lensAddonPrice) * line.quantity;
      subtotal += unitPrice * line.quantity;
      lensTotal += lensAddonPrice * line.quantity;

      orderItems.push({
        id: nextId('orderItem'),
        productId: product.id,
        variantId: variant?.id || null,
        titleSnapshot: product.title,
        brandName: store.brands.find((b) => b.slug === product.brandSlug)?.name || product.brandSlug,
        skuSnapshot: variant?.sku || product.sku,
        imageUrl: variant?.imageUrl || product.images[0]?.url || '',
        unitPrice,
        lensAddonPrice,
        lensConfig,
        quantity: line.quantity,
        lineTotal,
      });
    }

    let discountTotal = 0;
    let appliedCoupon: string | null = null;
    if (input.couponCode) {
      const coupon = store.coupons.find((c) => c.code.toUpperCase() === input.couponCode.toUpperCase());
      const evalRes = evaluateCoupon(coupon, subtotal + lensTotal);
      if (evalRes.valid && coupon) {
        discountTotal = evalRes.discount;
        appliedCoupon = coupon.code;
        coupon.usedCount += 1;
      }
    }

    const shippingTotal = computeShippingCost(input.deliveryMethod, subtotal + lensTotal - discountTotal, store.settings);
    const grandTotal = Math.max(0, subtotal + lensTotal - discountTotal + shippingTotal);

    // Deduct stock atomically inside handler
    for (const line of input.items) {
      const product = store.products.find((p) => p.id === line.productId);
      const variant = line.variantId
        ? product?.variants.find((v) => v.id === line.variantId)
        : product?.variants[0];
      if (variant) {
        variant.stockQuantity = Math.max(0, variant.stockQuantity - line.quantity);
      }
    }

    const orderNum = `FO-${new Date().getFullYear()}-${nextId('order')}`;
    const now = new Date().toISOString();
    const order = {
      id: orderNum.length + store.orders.length + 1,
      orderNumber: orderNum,
      userId: req.authUser?.id || null,
      customerName: input.customerName,
      email: input.email.toLowerCase(),
      phone: input.phone,
      division: input.division,
      district: input.district,
      address: input.address,
      notes: input.notes,
      deliveryMethod: input.deliveryMethod,
      paymentMethod: input.paymentMethod,
      paymentStatus: 'PENDING' as const,
      status: hasPrescription ? ('PRESCRIPTION_REVIEW' as const) : ('PENDING' as const),
      courier: 'MANUAL' as const,
      trackingNumber: null,
      shipmentStatus: 'PREPARING' as const,
      subtotal,
      lensTotal,
      discountTotal,
      shippingTotal,
      grandTotal,
      couponCode: appliedCoupon,
      hasPrescription,
      items: orderItems,
      createdAt: now,
      updatedAt: now,
    };

    store.orders.unshift(order);
    persistStore();

    // Non-blocking order forwarding to WooCommerce when Headless WordPress is configured
    void pushOrderToWordPress(order, store.products)
      .then((wcOrderId) => {
        if (wcOrderId) {
          const saved = store.orders.find((o) => o.orderNumber === order.orderNumber);
          if (saved) {
            saved.wcOrderId = wcOrderId;
            persistStore();
          }
        }
      })
      .catch(() => {
        // Storefront checkout remains successful even if remote WordPress is temporarily unreachable
      });

    res.status(201).json({order});
  });

  app.get('/api/orders/track', (req: Request, res: Response) => {
    const orderNumber = String(req.query.orderNumber || '').trim().toUpperCase();
    const phone = String(req.query.phone || '').trim().replace(/\s+/g, '');
    if (!orderNumber || !phone) {
      res.status(400).json({error: 'Order number and phone number are required.'});
      return;
    }
    const order = getStore().orders.find(
      (o) =>
        o.orderNumber.toUpperCase() === orderNumber &&
        o.phone.replace(/\s+/g, '').endsWith(phone.slice(-8)),
    );
    if (!order) {
      res.status(404).json({error: 'No order matched that order number and phone number.'});
      return;
    }
    res.json({
      order: {
        orderNumber: order.orderNumber,
        status: order.status,
        shipmentStatus: order.shipmentStatus,
        courier: order.courier,
        trackingNumber: order.trackingNumber,
        grandTotal: order.grandTotal,
        createdAt: order.createdAt,
        hasPrescription: order.hasPrescription,
        itemCount: order.items.reduce((s, i) => s + i.quantity, 0),
        division: order.division,
        district: order.district,
      },
    });
  });

  // =========================================================================
  // AUTHENTICATION & CUSTOMER ACCOUNT
  // =========================================================================
  app.get('/api/auth/status', (_req: Request, res: Response) => {
    res.json({
      adminSetupRequired: !hasAdminAccount(),
      envAdminConfigured: Boolean(process.env.ADMIN_INITIAL_PASSWORD),
      mode: getDataMode(),
    });
  });

  app.post('/api/auth/admin/claim', authLimiter, (req: Request, res: Response) => {
    if (process.env.ADMIN_INITIAL_PASSWORD) {
      res.status(403).json({error: 'Administrator credentials are managed via environment variables.'});
      return;
    }
    if (hasAdminAccount()) {
      res.status(403).json({error: 'Administrator account has already been claimed.'});
      return;
    }
    const parsed = adminClaimSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({error: parsed.error.issues[0]?.message || 'Invalid details.'});
      return;
    }
    const store = getStore();
    const user: UserRecord = {
      id: nextId('user'),
      email: parsed.data.email.toLowerCase(),
      name: parsed.data.name,
      phone: store.settings.whatsapp,
      role: 'ADMIN',
      passwordHash: hashPassword(parsed.data.password),
      emailVerified: true,
      createdAt: new Date().toISOString(),
    };
    store.users.push(user);
    logAudit(user.email, 'ADMIN_CLAIMED', 'User', user.id);
    persistStore();
    const token = signSessionToken(user);
    res.status(201).json({user: toSafeUser(user), token});
  });

  app.post('/api/auth/register', authLimiter, (req: Request, res: Response) => {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({error: parsed.error.issues[0]?.message || 'Invalid registration data.'});
      return;
    }
    const store = getStore();
    const email = parsed.data.email.toLowerCase();
    if (store.users.some((u) => u.email === email)) {
      res.status(409).json({error: 'An account with this email already exists.'});
      return;
    }
    const user: UserRecord = {
      id: nextId('user'),
      email,
      name: parsed.data.name,
      phone: parsed.data.phone,
      role: 'CUSTOMER',
      passwordHash: hashPassword(parsed.data.password),
      emailVerified: false,
      createdAt: new Date().toISOString(),
    };
    store.users.push(user);
    persistStore();
    const token = signSessionToken(user);
    res.status(201).json({user: toSafeUser(user), token});
  });

  app.post('/api/auth/login', authLimiter, (req: Request, res: Response) => {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({error: 'Please enter both email and password.'});
      return;
    }
    const email = parsed.data.email.toLowerCase();
    const user = getStore().users.find((u) => u.email === email);
    if (!user || !verifyPassword(parsed.data.password, user.passwordHash)) {
      res.status(401).json({error: 'Invalid email or password.'});
      return;
    }
    const token = signSessionToken(user);
    res.json({user: toSafeUser(user), token});
  });

  app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res: Response) => {
    res.json({user: toSafeUser(req.authUser!)});
  });

  app.get('/api/account/summary', requireAuth, (req: AuthedRequest, res: Response) => {
    const store = getStore();
    const user = req.authUser!;
    res.json({
      orders: store.orders.filter((o) => o.userId === user.id || o.email === user.email),
      addresses: store.addresses.filter((a) => a.userId === user.id),
      prescriptions: store.prescriptions.filter((p) => p.userId === user.id),
      returns: store.returns.filter((r) => r.userId === user.id),
    });
  });

  app.post('/api/account/addresses', requireAuth, (req: AuthedRequest, res: Response) => {
    const schema = z.object({
      label: z.string().trim().min(1).max(60),
      fullName: z.string().trim().min(2).max(120),
      phone: z.string().trim().min(8).max(32),
      division: z.string().trim().min(2).max(80),
      district: z.string().trim().min(2).max(80),
      street: z.string().trim().min(4).max(300),
      postalCode: z.string().trim().max(20).optional().default(''),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({error: 'Invalid address fields.'});
      return;
    }
    const store = getStore();
    const addr = {
      id: nextId('address'),
      userId: req.authUser!.id,
      ...parsed.data,
      isDefault: store.addresses.filter((a) => a.userId === req.authUser!.id).length === 0,
    };
    store.addresses.push(addr);
    persistStore();
    res.status(201).json({address: addr});
  });

  app.post('/api/account/prescriptions', requireAuth, (req: AuthedRequest, res: Response) => {
    const parsed = z
      .object({
        label: z.string().trim().min(2).max(120),
        config: z.any(),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({error: 'Invalid prescription record.'});
      return;
    }
    const normalized = normalizeLensConfig(parsed.data.config);
    if (!normalized) {
      res.status(400).json({error: 'Invalid lens configuration.'});
      return;
    }
    const store = getStore();
    const rec = {
      id: nextId('prescription'),
      userId: req.authUser!.id,
      label: parsed.data.label,
      config: normalized,
      status: 'PENDING_VERIFICATION' as const,
      createdAt: new Date().toISOString(),
    };
    store.prescriptions.unshift(rec);
    persistStore();
    res.status(201).json({prescription: rec});
  });

  app.post('/api/account/returns', requireAuth, (req: AuthedRequest, res: Response) => {
    const parsed = z
      .object({
        orderNumber: z.string().trim().min(3).max(40),
        reason: z.string().trim().min(5).max(600),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({error: 'Please provide the order number and reason.'});
      return;
    }
    const store = getStore();
    const order = store.orders.find(
      (o) => o.orderNumber === parsed.data.orderNumber && (o.userId === req.authUser!.id || o.email === req.authUser!.email),
    );
    if (!order) {
      res.status(404).json({error: 'Order not found on your account.'});
      return;
    }
    const ret = {
      id: nextId('returnReq'),
      orderNumber: order.orderNumber,
      userId: req.authUser!.id,
      reason: parsed.data.reason,
      status: 'REQUESTED' as const,
      createdAt: new Date().toISOString(),
    };
    store.returns.unshift(ret);
    persistStore();
    res.status(201).json({returnRequest: ret});
  });

  // =========================================================================
  // ADMIN DASHBOARD API (RBAC PROTECTED)
  // =========================================================================
  app.get('/api/admin/overview', requireAdmin, (_req: AuthedRequest, res: Response) => {
    const store = getStore();
    const totalSales = store.orders
      .filter((o) => o.status !== 'CANCELLED')
      .reduce((sum, o) => sum + o.grandTotal, 0);
    const pendingOrders = store.orders.filter(
      (o) => o.status === 'PENDING' || o.status === 'PRESCRIPTION_REVIEW',
    ).length;
    const lowStockProducts = store.products
      .filter((p) => !p.isArchived && getTotalStock(p) <= 4)
      .map(enrichProduct);
    const customers = store.users.filter((u) => u.role === 'CUSTOMER').map(toSafeUser);
    res.json({
      mode: getDataMode(),
      kpis: {
        totalSales,
        totalOrders: store.orders.length,
        totalCustomers: customers.length,
        totalProducts: store.products.filter((p) => !p.isArchived).length,
        pendingOrders,
        lowStockCount: lowStockProducts.length,
      },
      lowStockProducts,
      topProducts: [...store.products]
        .filter((p) => !p.isArchived)
        .sort((a, b) => b.popularityScore - a.popularityScore)
        .slice(0, 5)
        .map(enrichProduct),
      products: store.products.map(enrichProduct),
      brands: store.brands,
      categories: store.categories,
      orders: store.orders,
      coupons: store.coupons,
      reviews: store.reviews,
      banners: store.banners,
      blogPosts: store.blogPosts,
      inquiries: store.inquiries,
      returns: store.returns,
      customers,
      auditLogs: store.auditLogs.slice(0, 50),
      settings: store.settings,
      paymentGateways: getPaymentGatewayStatuses(),
      couriers: getCourierStatuses(),
      wordpress: getWordPressStatus(),
    });
  });

  app.post('/api/admin/products', requireAdmin, (req: AuthedRequest, res: Response) => {
    const parsed = productWriteSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({error: parsed.error.issues[0]?.message || 'Invalid product fields.'});
      return;
    }
    const store = getStore();
    const d = parsed.data;
    const id = nextId('product');
    const slug = `${slugify(d.title)}-${id}`;
    const imgUrl = d.imageUrl?.trim() || '/src/assets/images/optical_titanium_studio_1798002433033.jpg';
    const product: ProductRecord = {
      id,
      brandSlug: d.brandSlug,
      categorySlug: d.categorySlug,
      title: d.title,
      titleBn: d.titleBn || d.title,
      slug,
      modelNumber: d.modelNumber,
      sku: d.sku,
      barcode: `8801${String(id).padStart(8, '0')}`,
      gender: d.gender,
      description: d.description,
      price: d.price,
      salePrice: d.salePrice ?? null,
      frameShape: d.frameShape,
      frameMaterial: d.frameMaterial,
      rimType: d.rimType,
      frameSize: d.frameSize,
      lensWidthMm: d.lensWidthMm,
      bridgeWidthMm: d.bridgeWidthMm,
      templeLengthMm: d.templeLengthMm,
      polarized: d.polarized,
      photochromic: d.photochromic,
      rxCompatible: d.rxCompatible,
      countryOfOrigin: 'Italy',
      warrantyMonths: 12,
      isTrending: d.isTrending,
      isBestSeller: d.isBestSeller,
      isNewArrival: d.isNewArrival,
      isFeatured: false,
      isArchived: false,
      popularityScore: 60,
      seoTitle: `${d.title} | Focus Optics BD`,
      metaDescription: d.description.slice(0, 155),
      images: [{url: imgUrl, altText: d.title, viewType: 'front'}],
      variants: [
        {
          id: nextId('variant'),
          sku: `${d.sku}-V1`,
          barcode: `8801${String(id).padStart(8, '0')}`,
          frameColor: d.frameColor,
          frameColorHex: d.frameColorHex,
          lensColor: d.lensColor,
          lensColorHex: d.lensColorHex,
          price: d.price,
          salePrice: d.salePrice ?? null,
          stockQuantity: d.stockQuantity,
          imageUrl: imgUrl,
        },
      ],
      createdAt: new Date().toISOString(),
    };
    store.products.unshift(product);
    logAudit(req.authUser!.email, 'PRODUCT_CREATED', 'Product', product.id);
    persistStore();
    res.status(201).json({product: enrichProduct(product)});
  });

  app.patch('/api/admin/products/:id', requireAdmin, (req: AuthedRequest, res: Response) => {
    const store = getStore();
    const id = Number(req.params.id);
    const product = store.products.find((p) => p.id === id);
    if (!product) {
      res.status(404).json({error: 'Product not found.'});
      return;
    }
    const schema = z.object({
      title: z.string().trim().min(2).max(200).optional(),
      price: z.number().positive().optional(),
      salePrice: z.number().positive().nullable().optional(),
      stockQuantity: z.number().int().min(0).optional(),
      isArchived: z.boolean().optional(),
      isTrending: z.boolean().optional(),
      isBestSeller: z.boolean().optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({error: 'Invalid update payload.'});
      return;
    }
    if (parsed.data.title !== undefined) product.title = parsed.data.title;
    if (parsed.data.price !== undefined) {
      product.price = parsed.data.price;
      if (product.variants[0]) product.variants[0].price = parsed.data.price;
    }
    if (parsed.data.salePrice !== undefined) {
      product.salePrice = parsed.data.salePrice;
      if (product.variants[0]) product.variants[0].salePrice = parsed.data.salePrice;
    }
    if (parsed.data.stockQuantity !== undefined && product.variants[0]) {
      product.variants[0].stockQuantity = parsed.data.stockQuantity;
    }
    if (parsed.data.isArchived !== undefined) product.isArchived = parsed.data.isArchived;
    if (parsed.data.isTrending !== undefined) product.isTrending = parsed.data.isTrending;
    if (parsed.data.isBestSeller !== undefined) product.isBestSeller = parsed.data.isBestSeller;

    logAudit(req.authUser!.email, 'PRODUCT_UPDATED', 'Product', product.id);
    persistStore();
    res.json({product: enrichProduct(product)});
  });

  app.post('/api/admin/products/csv', requireAdmin, (req: AuthedRequest, res: Response) => {
    const parsed = z.object({csv: z.string().min(5).max(200_000)}).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({error: 'Please paste valid CSV rows.'});
      return;
    }
    const store = getStore();
    const lines = parsed.data.csv
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length < 2) {
      res.status(400).json({error: 'CSV requires a header row and at least one product row.'});
      return;
    }
    let imported = 0;
    for (const row of lines.slice(1)) {
      const cols = row.split(',').map((c) => c.trim());
      if (cols.length < 6) continue;
      const [title, brandSlug, categorySlug, modelNumber, priceStr, stockStr] = cols;
      const price = Number(priceStr);
      const stock = Math.max(0, Math.floor(Number(stockStr || 5)));
      if (!title || !Number.isFinite(price) || price <= 0) continue;
      const id = nextId('product');
      const sku = `CSV-${modelNumber || id}-${id}`;
      store.products.unshift({
        id,
        brandSlug: brandSlug || 'ray-ban',
        categorySlug: categorySlug || 'sunglasses',
        title,
        titleBn: title,
        slug: `${slugify(title)}-${id}`,
        modelNumber: modelNumber || sku,
        sku,
        barcode: `8802${String(id).padStart(8, '0')}`,
        gender: 'unisex',
        description: `${title} imported via bulk CSV upload.`,
        price,
        salePrice: null,
        frameShape: 'Rectangle',
        frameMaterial: 'Acetate',
        rimType: 'Full Rim',
        frameSize: 'Medium',
        lensWidthMm: 52,
        bridgeWidthMm: 18,
        templeLengthMm: 145,
        polarized: false,
        photochromic: false,
        rxCompatible: true,
        countryOfOrigin: 'Imported',
        warrantyMonths: 12,
        isTrending: false,
        isBestSeller: false,
        isNewArrival: true,
        isFeatured: false,
        isArchived: false,
        popularityScore: 50,
        seoTitle: `${title} | Focus Optics BD`,
        metaDescription: `${title} available at Focus Optics BD.`,
        images: [{url: '/src/assets/images/optical_acetate_studio_1798002435130.jpg', altText: title, viewType: 'front'}],
        variants: [
          {
            id: nextId('variant'),
            sku: `${sku}-V1`,
            barcode: `8802${String(id).padStart(8, '0')}`,
            frameColor: 'Classic Black',
            frameColorHex: '#151515',
            lensColor: 'Standard',
            lensColorHex: '#333333',
            price,
            salePrice: null,
            stockQuantity: stock,
            imageUrl: '/src/assets/images/optical_acetate_studio_1798002435130.jpg',
          },
        ],
        createdAt: new Date().toISOString(),
      });
      imported += 1;
    }
    logAudit(req.authUser!.email, 'CSV_IMPORT', 'Product', `${imported} items`);
    persistStore();
    res.json({imported});
  });

  app.post('/api/admin/brands', requireAdmin, (req: AuthedRequest, res: Response) => {
    const parsed = z
      .object({
        name: z.string().trim().min(2).max(120),
        tier: z.enum(['Heritage', 'Luxury', 'Designer', 'Performance', 'Lens']).default('Designer'),
        description: z.string().trim().max(600).optional().default(''),
        featured: z.boolean().default(false),
        isLensBrand: z.boolean().default(false),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({error: 'Invalid brand fields.'});
      return;
    }
    const store = getStore();
    const slug = slugify(parsed.data.name);
    if (store.brands.some((b) => b.slug === slug)) {
      res.status(409).json({error: 'Brand already exists.'});
      return;
    }
    const brand = {
      id: nextId('brand'),
      name: parsed.data.name,
      slug,
      logoUrl: null,
      bannerUrl: '/src/assets/images/hero_sunglasses_campaign_1798002431557.jpg',
      description: parsed.data.description || `Curated ${parsed.data.name} collection at Focus Optics BD.`,
      tier: parsed.data.tier,
      isLensBrand: parsed.data.isLensBrand,
      featured: parsed.data.featured,
      isActive: true,
      seoTitle: `${parsed.data.name} Eyewear | Focus Optics BD`,
      metaDescription: `Shop ${parsed.data.name} eyewear in Bangladesh.`,
    };
    store.brands.push(brand);
    logAudit(req.authUser!.email, 'BRAND_CREATED', 'Brand', brand.id);
    persistStore();
    res.status(201).json({brand});
  });

  app.patch('/api/admin/brands/:id', requireAdmin, (req: AuthedRequest, res: Response) => {
    const store = getStore();
    const id = Number(req.params.id);
    const brand = store.brands.find((b) => b.id === id);
    if (!brand) {
      res.status(404).json({error: 'Brand not found.'});
      return;
    }
    const safeLogoUrl = z
      .union([z.string().trim().max(300), z.null()])
      .refine(
        (val) =>
          val === null ||
          val === '' ||
          (val.startsWith('/') && !val.startsWith('//')) ||
          /^https?:\/\//i.test(val),
        {message: 'Logo URL must be a relative path or http(s) URL.'},
      );
    const parsed = z
      .object({
        logoUrl: safeLogoUrl.optional(),
        featured: z.boolean().optional(),
        isActive: z.boolean().optional(),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({error: 'Invalid brand update.'});
      return;
    }
    if (parsed.data.logoUrl !== undefined) {
      brand.logoUrl = parsed.data.logoUrl ? parsed.data.logoUrl : null;
    }
    if (parsed.data.featured !== undefined) {
      brand.featured = parsed.data.featured;
    }
    if (parsed.data.isActive !== undefined) {
      brand.isActive = parsed.data.isActive;
    }
    logAudit(req.authUser!.email, 'BRAND_UPDATED', 'Brand', brand.slug);
    persistStore();
    res.json({brand});
  });

  app.post('/api/admin/brands/:id/logo', requireAdmin, (req: AuthedRequest, res: Response) => {
    const store = getStore();
    const id = Number(req.params.id);
    const brand = store.brands.find((b) => b.id === id);
    if (!brand) {
      res.status(404).json({error: 'Brand not found.'});
      return;
    }
    const parsed = z
      .object({
        dataUrl: z.string().min(20).max(900_000),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({error: 'Invalid logo image payload.'});
      return;
    }
    const match = /^data:(image\/(?:png|jpeg|webp|gif));base64,([A-Za-z0-9+/=]+)$/.exec(
      parsed.data.dataUrl,
    );
    if (!match) {
      res.status(400).json({error: 'Only PNG, JPEG, WebP, or GIF images are allowed.'});
      return;
    }
    const mime = match[1];
    const buf = Buffer.from(match[2], 'base64');
    if (buf.length === 0 || buf.length > 512 * 1024) {
      res.status(400).json({error: 'Logo image must be under 512 KB.'});
      return;
    }
    // Validate magic bytes match the claimed image format
    let ext = '';
    if (
      mime === 'image/png' &&
      buf.length >= 8 &&
      buf[0] === 0x89 &&
      buf[1] === 0x50 &&
      buf[2] === 0x4e &&
      buf[3] === 0x47
    ) {
      ext = 'png';
    } else if (mime === 'image/jpeg' && buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
      ext = 'jpg';
    } else if (mime === 'image/gif' && buf.length >= 6 && buf.subarray(0, 3).toString('ascii') === 'GIF') {
      ext = 'gif';
    } else if (
      mime === 'image/webp' &&
      buf.length >= 12 &&
      buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buf.subarray(8, 12).toString('ascii') === 'WEBP'
    ) {
      ext = 'webp';
    } else {
      res.status(400).json({error: 'Uploaded file content does not match its image type.'});
      return;
    }

    const safeSlug = brand.slug.replace(/[^a-z0-9-]/g, '').slice(0, 48) || `brand-${brand.id}`;
    const filename = `${safeSlug}-${Date.now()}.${ext}`;
    fs.mkdirSync(BRAND_UPLOADS_DIR, {recursive: true});
    const targetPath = path.join(BRAND_UPLOADS_DIR, path.basename(filename));
    fs.writeFileSync(targetPath, buf);

    brand.logoUrl = `/uploads/brands/${filename}`;
    logAudit(req.authUser!.email, 'BRAND_LOGO_UPLOADED', 'Brand', brand.slug);
    persistStore();
    res.json({brand});
  });

  app.delete('/api/admin/brands/:id', requireAdmin, (req: AuthedRequest, res: Response) => {
    const store = getStore();
    const id = Number(req.params.id);
    const idx = store.brands.findIndex((b) => b.id === id);
    if (idx === -1) {
      res.status(404).json({error: 'Brand not found.'});
      return;
    }
    const removed = store.brands.splice(idx, 1)[0];
    logAudit(req.authUser!.email, 'BRAND_DELETED', 'Brand', removed.slug);
    persistStore();
    res.json({ok: true});
  });

  app.patch('/api/admin/orders/:orderNumber', requireAdmin, (req: AuthedRequest, res: Response) => {
    const store = getStore();
    const order = store.orders.find((o) => o.orderNumber === req.params.orderNumber);
    if (!order) {
      res.status(404).json({error: 'Order not found.'});
      return;
    }
    const parsed = z
      .object({
        status: z
          .enum(['PENDING', 'CONFIRMED', 'PRESCRIPTION_REVIEW', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED', 'RETURNED'])
          .optional(),
        courier: z.enum(['PATHAO', 'SUNDARBAN', 'MANUAL']).optional(),
        trackingNumber: z.string().trim().max(100).nullable().optional(),
        shipmentStatus: z.enum(['PREPARING', 'BOOKED', 'IN_TRANSIT', 'OUT_FOR_DELIVERY', 'DELIVERED', 'RETURNED']).optional(),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({error: 'Invalid order update.'});
      return;
    }
    if (parsed.data.status) order.status = parsed.data.status;
    if (parsed.data.courier) order.courier = parsed.data.courier;
    if (parsed.data.trackingNumber !== undefined) order.trackingNumber = parsed.data.trackingNumber;
    if (parsed.data.shipmentStatus) order.shipmentStatus = parsed.data.shipmentStatus;
    order.updatedAt = new Date().toISOString();
    logAudit(req.authUser!.email, 'ORDER_UPDATED', 'Order', order.orderNumber);
    persistStore();
    res.json({order});
  });

  app.post('/api/admin/coupons', requireAdmin, (req: AuthedRequest, res: Response) => {
    const parsed = z
      .object({
        code: z.string().trim().min(3).max(40),
        description: z.string().trim().max(200).optional().default(''),
        discountType: z.enum(['PERCENTAGE', 'FIXED']),
        value: z.number().positive(),
        minOrderValue: z.number().nonnegative().default(0),
        maxDiscount: z.number().positive().nullable().optional(),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({error: 'Invalid coupon details.'});
      return;
    }
    const store = getStore();
    const code = parsed.data.code.toUpperCase();
    if (store.coupons.some((c) => c.code === code)) {
      res.status(409).json({error: 'Coupon code already exists.'});
      return;
    }
    const coupon = {
      id: nextId('coupon'),
      code,
      description: parsed.data.description,
      discountType: parsed.data.discountType,
      value: parsed.data.value,
      minOrderValue: parsed.data.minOrderValue,
      maxDiscount: parsed.data.maxDiscount ?? null,
      usedCount: 0,
      isActive: true,
    };
    store.coupons.unshift(coupon);
    logAudit(req.authUser!.email, 'COUPON_CREATED', 'Coupon', coupon.code);
    persistStore();
    res.status(201).json({coupon});
  });

  app.patch('/api/admin/reviews/:id', requireAdmin, (req: AuthedRequest, res: Response) => {
    const store = getStore();
    const review = store.reviews.find((r) => r.id === Number(req.params.id));
    if (!review) {
      res.status(404).json({error: 'Review not found.'});
      return;
    }
    review.isApproved = Boolean(req.body?.isApproved);
    logAudit(req.authUser!.email, 'REVIEW_MODERATED', 'Review', review.id);
    persistStore();
    res.json({review});
  });

  app.patch('/api/admin/settings', requireAdmin, (req: AuthedRequest, res: Response) => {
    const store = getStore();
    const safeLinkSchema = z
      .string()
      .trim()
      .max(240)
      .refine(
        (val) =>
          val === '' ||
          (val.startsWith('/') && !val.startsWith('//')) ||
          /^https?:\/\//i.test(val),
        {message: 'Link URL must be a relative path or http(s) URL.'},
      );
    const trustBadgeSchema = z.object({
      id: z.string().trim().min(1).max(64),
      titleEn: z.string().trim().min(1).max(80),
      titleBn: z.string().trim().max(80).default(''),
      icon: z.enum([
        'shopping-bag',
        'hand-coins',
        'truck',
        'handshake',
        'shield-check',
        'award',
        'rotate-ccw',
        'headphones',
      ]),
      linkUrl: safeLinkSchema.default(''),
      isActive: z.boolean(),
      sortOrder: z.number().int().min(0).max(100),
    });
    const parsed = z
      .object({
        announcementEn: z.string().trim().max(240).optional(),
        announcementBn: z.string().trim().max(240).optional(),
        insideDhakaShipping: z.number().nonnegative().optional(),
        outsideDhakaShipping: z.number().nonnegative().optional(),
        freeShippingThreshold: z.number().nonnegative().optional(),
        homepageSections: z.record(z.string(), z.boolean()).optional(),
        trustBadges: z.array(trustBadgeSchema).max(8).optional(),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({error: 'Invalid settings update.'});
      return;
    }
    if (parsed.data.announcementEn !== undefined) store.settings.announcementEn = parsed.data.announcementEn;
    if (parsed.data.announcementBn !== undefined) store.settings.announcementBn = parsed.data.announcementBn;
    if (parsed.data.insideDhakaShipping !== undefined) store.settings.insideDhakaShipping = parsed.data.insideDhakaShipping;
    if (parsed.data.outsideDhakaShipping !== undefined) store.settings.outsideDhakaShipping = parsed.data.outsideDhakaShipping;
    if (parsed.data.freeShippingThreshold !== undefined) store.settings.freeShippingThreshold = parsed.data.freeShippingThreshold;
    if (parsed.data.homepageSections) {
      store.settings.homepageSections = {
        ...store.settings.homepageSections,
        ...(parsed.data.homepageSections as Partial<typeof store.settings.homepageSections>),
      };
    }
    if (parsed.data.trustBadges) {
      store.settings.trustBadges = parsed.data.trustBadges
        .map((badge, idx) => ({
          id: badge.id,
          titleEn: badge.titleEn,
          titleBn: badge.titleBn,
          icon: badge.icon,
          linkUrl: badge.linkUrl,
          isActive: badge.isActive,
          sortOrder: idx,
        }));
    }
    logAudit(req.authUser!.email, 'SETTINGS_UPDATED', 'SiteSettings', 'global');
    persistStore();
    res.json({settings: store.settings});
  });

  // Headless WordPress & WooCommerce Bridge (Server-side secrets only)
  app.get('/api/admin/wordpress/status', requireAdmin, (_req: AuthedRequest, res: Response) => {
    res.json(getWordPressStatus());
  });

  app.post('/api/admin/wordpress/test', requireAdmin, async (_req: AuthedRequest, res: Response) => {
    const result = await testWordPressConnection();
    res.json(result);
  });

  app.post('/api/admin/wordpress/sync', requireAdmin, async (req: AuthedRequest, res: Response) => {
    try {
      const result = await syncFromWordPress(req.authUser!.email);
      res.json(result);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'WordPress sync failed.';
      res.status(400).json({error: message});
    }
  });

  // =========================================================================
  // FRONTEND SERVING + CRAWLABLE SEO HEAD INJECTION
  // =========================================================================
  if (!isProduction) {
    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir, {index: false}));

    app.get('*', (req: Request, res: Response) => {
      const indexPath = path.join(distDir, 'index.html');
      if (!fs.existsSync(indexPath)) {
        res.status(404).send('Build output missing. Run npm run build first.');
        return;
      }
      let html = fs.readFileSync(indexPath, 'utf8');
      const store = getStore();
      let title = 'Sunglass Shop | Trendy & Premium Sunglasses Online';
      let description =
        'See the World in Style – Premium Sunglasses for Every Look.';
      let jsonLd: Record<string, unknown> | null = null;

      if (req.path.startsWith('/product/')) {
        const slug = decodeURIComponent(req.path.replace('/product/', '').split('/')[0]);
        const p = store.products.find((item) => item.slug === slug);
        if (p) {
          title = p.seoTitle;
          description = p.metaDescription;
          jsonLd = {
            '@context': 'https://schema.org',
            '@type': 'Product',
            name: p.title,
            sku: p.sku,
            description: p.description,
            offers: {
              '@type': 'Offer',
              priceCurrency: 'BDT',
              price: String(getEffectiveProductPrice(p)),
              availability: getTotalStock(p) > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
            },
          };
        }
      } else if (req.path.startsWith('/brand/')) {
        const slug = decodeURIComponent(req.path.replace('/brand/', '').split('/')[0]);
        const b = store.brands.find((item) => item.slug === slug);
        if (b) {
          title = b.seoTitle;
          description = b.metaDescription;
        }
      } else if (req.path.startsWith('/category/')) {
        const slug = decodeURIComponent(req.path.replace('/category/', '').split('/')[0]);
        const c = store.categories.find((item) => item.slug === slug);
        if (c) {
          title = c.seoTitle;
          description = c.metaDescription;
        }
      }

      const canonical = `${APP_URL}${req.path}`;
      html = html
        .replace(/<title>.*?<\/title>/, `<title>${escapeHtml(title)}</title>`)
        .replace(/<meta name="description" content=".*?" \/>/, `<meta name="description" content="${escapeHtml(description)}" />`)
        .replace(/<meta property="og:title" content=".*?" \/>/, `<meta property="og:title" content="${escapeHtml(title)}" />`)
        .replace(/<meta property="og:description" content=".*?" \/>/, `<meta property="og:description" content="${escapeHtml(description)}" />`);

      const extraTags = [
        `<link rel="canonical" href="${escapeHtml(canonical)}" />`,
        jsonLd ? `<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>` : '',
      ]
        .filter(Boolean)
        .join('\n');

      html = html.replace('</head>', `${extraTags}\n</head>`);
      res.type('html').send(html);
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Focus Optics BD server running on http://localhost:${PORT} (mode: ${getDataMode()})`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Focus Optics BD server:', err);
  process.exit(1);
});
