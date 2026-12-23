import fs from 'node:fs';
import path from 'node:path';
import {
  BRAND_CATALOG,
  CATEGORY_CATALOG,
  DEMO_PRODUCTS,
  INITIAL_BANNERS,
  INITIAL_BLOG_POSTS,
  INITIAL_COUPONS,
  INITIAL_REVIEWS,
  INITIAL_SETTINGS,
  LENS_BRANDS,
  LENS_OPTIONS,
  LENS_TYPES,
} from './seedData.js';
import {hashPassword} from './security.js';
import type {
  CouponRecord,
  DemoStoreState,
  LensConfig,
  ProductRecord,
} from './types.js';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_FILE = path.join(DATA_DIR, 'focus-optics-demo.json');

function createDefaultState(): DemoStoreState {
  const users: DemoStoreState['users'] = [];
  if (process.env.ADMIN_INITIAL_EMAIL && process.env.ADMIN_INITIAL_PASSWORD) {
    users.push({
      id: 1,
      email: process.env.ADMIN_INITIAL_EMAIL.trim().toLowerCase(),
      name: 'Store Administrator',
      phone: '+8801733808686',
      role: 'ADMIN',
      passwordHash: hashPassword(process.env.ADMIN_INITIAL_PASSWORD),
      emailVerified: true,
      createdAt: new Date().toISOString(),
    });
  }

  return {
    users,
    addresses: [],
    prescriptions: [],
    brands: structuredClone(BRAND_CATALOG),
    categories: structuredClone(CATEGORY_CATALOG),
    products: structuredClone(DEMO_PRODUCTS),
    orders: [],
    coupons: structuredClone(INITIAL_COUPONS),
    reviews: structuredClone(INITIAL_REVIEWS),
    banners: structuredClone(INITIAL_BANNERS),
    blogPosts: structuredClone(INITIAL_BLOG_POSTS),
    inquiries: [],
    returns: [],
    newsletter: [],
    auditLogs: [],
    settings: structuredClone(INITIAL_SETTINGS),
    counters: {
      user: users.length + 1,
      address: 1,
      prescription: 1,
      brand: BRAND_CATALOG.length + 1,
      category: CATEGORY_CATALOG.length + 1,
      product: DEMO_PRODUCTS.length + 1,
      variant: 2000,
      order: 1001,
      orderItem: 1,
      coupon: INITIAL_COUPONS.length + 1,
      review: INITIAL_REVIEWS.length + 1,
      banner: INITIAL_BANNERS.length + 1,
      blog: INITIAL_BLOG_POSTS.length + 1,
      inquiry: 1,
      returnReq: 1,
      audit: 1,
    },
  };
}

let memoryState: DemoStoreState | null = null;

export function getStore(): DemoStoreState {
  if (memoryState) return memoryState;
  try {
    if (fs.existsSync(STORE_FILE)) {
      const raw = fs.readFileSync(STORE_FILE, 'utf8');
      const parsed = JSON.parse(raw) as DemoStoreState;
      if (parsed && Array.isArray(parsed.products) && Array.isArray(parsed.brands)) {
        if (!parsed.settings) {
          parsed.settings = structuredClone(INITIAL_SETTINGS);
        } else {
          if (!Array.isArray(parsed.settings.trustBadges)) {
            parsed.settings.trustBadges = structuredClone(INITIAL_SETTINGS.trustBadges);
          }
          parsed.settings.homepageSections = {
            ...INITIAL_SETTINGS.homepageSections,
            ...(parsed.settings.homepageSections || {}),
          };
          if (parsed.settings.whatsapp === '+8801815459260') {
            parsed.settings.whatsapp = INITIAL_SETTINGS.whatsapp;
            parsed.settings.announcementEn = parsed.settings.announcementEn.replace(
              /\+880\s*1815-?459260/g,
              '+880 1733-808686',
            );
            parsed.settings.announcementBn = parsed.settings.announcementBn.replace(
              /\+880\s*1815-?459260/g,
              '+880 1733-808686',
            );
          }
        }
        const hasLegacyHero =
          Array.isArray(parsed.banners) &&
          parsed.banners.some((b) =>
            b.imageUrl.includes('/src/assets/images/hero_sunglasses_campaign_') ||
            b.imageUrl.includes('/src/assets/images/hero_optical_editorial_'),
          );
        if (!Array.isArray(parsed.banners) || parsed.banners.length === 0 || hasLegacyHero) {
          parsed.banners = structuredClone(INITIAL_BANNERS);
          if (parsed.counters) {
            parsed.counters.banner = Math.max(parsed.counters.banner || 1, INITIAL_BANNERS.length + 1);
          }
          memoryState = parsed;
          persistStore();
          return memoryState;
        }
        memoryState = parsed;
        return memoryState;
      }
    }
  } catch {
    // Fall back to freshly seeded demo state if file unreadable
  }
  memoryState = createDefaultState();
  persistStore();
  return memoryState;
}

export function persistStore(): void {
  if (!memoryState) return;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, {recursive: true});
    }
    const tmp = `${STORE_FILE}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(memoryState, null, 2), 'utf8');
    fs.renameSync(tmp, STORE_FILE);
  } catch {
    // Keep operating cleanly in memory if filesystem is read-only
  }
}

export function nextId(key: string): number {
  const store = getStore();
  const current = store.counters[key] || 1;
  store.counters[key] = current + 1;
  return current;
}

export function logAudit(actorEmail: string, action: string, entity: string, entityId: string | number): void {
  const store = getStore();
  store.auditLogs.unshift({
    id: nextId('audit'),
    actorEmail,
    action,
    entity,
    entityId: String(entityId),
    createdAt: new Date().toISOString(),
  });
  if (store.auditLogs.length > 250) {
    store.auditLogs.length = 250;
  }
}

export function computeLensAddonPrice(input: {
  visionTypeSlug: string;
  lensBrandSlug: string;
  lensIndexCode: string;
  optionCodes: string[];
}): {
  visionTypeName: string;
  lensBrandName: string;
  lensIndexLabel: string;
  optionNames: string[];
  totalAddon: number;
} {
  const visionType = LENS_TYPES.find((t) => t.slug === input.visionTypeSlug) || LENS_TYPES[0];
  const lensBrand = LENS_BRANDS.find((b) => b.slug === input.lensBrandSlug) || LENS_BRANDS[0];
  const indexOpt = LENS_OPTIONS.find((o) => o.category === 'index' && o.code === input.lensIndexCode) || LENS_OPTIONS[0];
  const uniqueCodes = Array.from(new Set(input.optionCodes || []));
  const coatings = LENS_OPTIONS.filter((o) => o.category === 'coating' && uniqueCodes.includes(o.code));
  const coatingSum = coatings.reduce((sum, c) => sum + c.priceAddon, 0);

  return {
    visionTypeName: visionType.name,
    lensBrandName: lensBrand.name,
    lensIndexLabel: indexOpt.name,
    optionNames: coatings.map((c) => c.name),
    totalAddon: Math.max(0, visionType.basePrice + lensBrand.priceAddon + indexOpt.priceAddon + coatingSum),
  };
}

export function normalizeLensConfig(raw: Partial<LensConfig> | null | undefined): LensConfig | null {
  if (!raw || !raw.visionTypeSlug) return null;
  const priced = computeLensAddonPrice({
    visionTypeSlug: raw.visionTypeSlug,
    lensBrandSlug: raw.lensBrandSlug || 'focus-standard',
    lensIndexCode: raw.lensIndexCode || 'idx-150',
    optionCodes: Array.isArray(raw.optionCodes) ? raw.optionCodes : [],
  });
  return {
    visionTypeSlug: raw.visionTypeSlug,
    visionTypeName: priced.visionTypeName,
    method: raw.method === 'UPLOAD' || raw.method === 'LATER' ? raw.method : 'MANUAL',
    lensBrandSlug: raw.lensBrandSlug || 'focus-standard',
    lensBrandName: priced.lensBrandName,
    lensIndexCode: raw.lensIndexCode || 'idx-150',
    lensIndexLabel: priced.lensIndexLabel,
    optionCodes: Array.isArray(raw.optionCodes) ? raw.optionCodes : [],
    optionNames: priced.optionNames,
    od: raw.od,
    os: raw.os,
    pd: raw.pd || '',
    prescriptionFileName: raw.prescriptionFileName ? String(raw.prescriptionFileName).slice(0, 120) : undefined,
    notes: raw.notes ? String(raw.notes).slice(0, 500) : undefined,
    computedAddonPrice: priced.totalAddon,
  };
}

export function evaluateCoupon(coupon: CouponRecord | undefined, eligibleSubtotal: number): {
  valid: boolean;
  discount: number;
  message: string;
} {
  if (!coupon || !coupon.isActive) {
    return {valid: false, discount: 0, message: 'Coupon code not found or inactive.'};
  }
  if (eligibleSubtotal < coupon.minOrderValue) {
    return {
      valid: false,
      discount: 0,
      message: `Minimum order of ৳${coupon.minOrderValue.toLocaleString()} required for ${coupon.code}.`,
    };
  }
  let discount =
    coupon.discountType === 'PERCENTAGE'
      ? Math.round((eligibleSubtotal * coupon.value) / 100)
      : coupon.value;
  if (coupon.maxDiscount !== null && discount > coupon.maxDiscount) {
    discount = coupon.maxDiscount;
  }
  discount = Math.max(0, Math.min(discount, eligibleSubtotal));
  return {
    valid: true,
    discount,
    message: `${coupon.code} applied — you save ৳${discount.toLocaleString()}.`,
  };
}

export function getEffectiveProductPrice(product: ProductRecord, variantId?: number | null): number {
  const variant = variantId ? product.variants.find((v) => v.id === variantId) : product.variants[0];
  if (variant) {
    return variant.salePrice !== null && variant.salePrice < variant.price ? variant.salePrice : variant.price;
  }
  return product.salePrice !== null && product.salePrice < product.price ? product.salePrice : product.price;
}

export function getTotalStock(product: ProductRecord): number {
  if (product.variants.length === 0) return 0;
  return product.variants.reduce((sum, v) => sum + Math.max(0, v.stockQuantity), 0);
}

export function computeShippingCost(
  deliveryMethod: 'INSIDE_DHAKA' | 'OUTSIDE_DHAKA' | 'STORE_PICKUP',
  subtotalAfterDiscount: number,
  settings = getStore().settings,
): number {
  if (deliveryMethod === 'STORE_PICKUP') return 0;
  if (deliveryMethod === 'INSIDE_DHAKA' && subtotalAfterDiscount >= settings.freeShippingThreshold) return 0;
  return deliveryMethod === 'INSIDE_DHAKA' ? settings.insideDhakaShipping : settings.outsideDhakaShipping;
}

export function hasAdminAccount(): boolean {
  const store = getStore();
  return store.users.some((u) => u.role === 'ADMIN');
}

export function getDataMode(): 'mysql-prisma' | 'demo-json' {
  return process.env.DATABASE_URL ? 'mysql-prisma' : 'demo-json';
}

export {LENS_BRANDS, LENS_TYPES, LENS_OPTIONS};
