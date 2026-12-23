export type Language = 'en' | 'bn';

export interface Brand {
  id: number;
  name: string;
  slug: string;
  logoUrl: string | null;
  bannerUrl: string | null;
  description: string;
  tier: 'Heritage' | 'Luxury' | 'Designer' | 'Performance' | 'Lens';
  isLensBrand: boolean;
  featured: boolean;
  isActive: boolean;
  seoTitle: string;
  metaDescription: string;
}

export interface Category {
  id: number;
  name: string;
  nameBn: string;
  slug: string;
  description: string;
  imageUrl: string | null;
  sortOrder: number;
  isActive: boolean;
  seoTitle: string;
  metaDescription: string;
}

export interface ProductVariant {
  id: number;
  sku: string;
  barcode: string;
  frameColor: string;
  frameColorHex: string;
  lensColor: string;
  lensColorHex: string;
  price: number;
  salePrice: number | null;
  stockQuantity: number;
  imageUrl: string;
}

export interface ProductImage {
  url: string;
  altText: string;
  viewType: 'front' | 'side' | 'rear' | 'detail';
}

export interface Product {
  id: number;
  brandSlug: string;
  brandName: string;
  categorySlug: string;
  categoryName: string;
  categoryNameBn: string;
  title: string;
  titleBn: string;
  slug: string;
  modelNumber: string;
  sku: string;
  barcode: string;
  gender: 'men' | 'women' | 'kids' | 'unisex';
  description: string;
  price: number;
  salePrice: number | null;
  frameShape: string;
  frameMaterial: string;
  rimType: 'Full Rim' | 'Half Rim' | 'Rimless';
  frameSize: 'Small' | 'Medium' | 'Large';
  lensWidthMm: number;
  bridgeWidthMm: number;
  templeLengthMm: number;
  polarized: boolean;
  photochromic: boolean;
  rxCompatible: boolean;
  countryOfOrigin: string;
  warrantyMonths: number;
  isTrending: boolean;
  isBestSeller: boolean;
  isNewArrival: boolean;
  isFeatured: boolean;
  isArchived: boolean;
  popularityScore: number;
  seoTitle: string;
  metaDescription: string;
  totalStock: number;
  reviewCount: number;
  averageRating: number;
  images: ProductImage[];
  variants: ProductVariant[];
  createdAt: string;
}

export interface LensBrand {
  id: number;
  name: string;
  slug: string;
  origin: string;
  description: string;
  priceAddon: number;
}

export interface LensType {
  id: number;
  name: string;
  slug: string;
  description: string;
  basePrice: number;
  sortOrder: number;
}

export interface LensOption {
  id: number;
  category: 'index' | 'coating';
  name: string;
  code: string;
  indexValue?: string;
  priceAddon: number;
}

export interface LensConfig {
  visionTypeSlug: string;
  visionTypeName: string;
  method: 'MANUAL' | 'UPLOAD' | 'LATER';
  lensBrandSlug: string;
  lensBrandName: string;
  lensIndexCode: string;
  lensIndexLabel: string;
  optionCodes: string[];
  optionNames: string[];
  od?: {sph: string; cyl: string; axis: string; add: string};
  os?: {sph: string; cyl: string; axis: string; add: string};
  pd?: string;
  prescriptionFileName?: string;
  notes?: string;
  computedAddonPrice: number;
}

export interface CartItem {
  key: string;
  productId: number;
  slug: string;
  brandName: string;
  title: string;
  variantId: number | null;
  frameColor: string;
  lensColor: string;
  sku: string;
  imageUrl: string;
  unitPrice: number;
  quantity: number;
  lensConfig: LensConfig | null;
}

export interface SafeUser {
  id: number;
  email: string;
  name: string;
  phone: string;
  role: 'ADMIN' | 'OPTOMETRIST' | 'CUSTOMER';
  emailVerified: boolean;
  createdAt: string;
}

export interface Banner {
  id: number;
  slot: 'hero' | 'editorial';
  title: string;
  titleBn: string;
  subtitle: string;
  subtitleBn: string;
  imageUrl: string;
  ctaLabel: string;
  ctaLabelBn: string;
  ctaUrl: string;
  sortOrder: number;
  isActive: boolean;
}

export interface BlogPost {
  id: number;
  title: string;
  titleBn: string;
  slug: string;
  excerpt: string;
  content: string;
  imageUrl: string;
  category: string;
  publishedAt: string;
  isPublished: boolean;
}

export interface Review {
  id: number;
  productId: number;
  productTitle: string;
  authorName: string;
  rating: number;
  title: string;
  comment: string;
  isApproved: boolean;
  isDemo: boolean;
  createdAt: string;
}

export type TrustBadgeIcon =
  | 'shopping-bag'
  | 'hand-coins'
  | 'truck'
  | 'handshake'
  | 'shield-check'
  | 'award'
  | 'rotate-ccw'
  | 'headphones';

export interface TrustBadge {
  id: string;
  titleEn: string;
  titleBn: string;
  icon: TrustBadgeIcon;
  linkUrl: string;
  isActive: boolean;
  sortOrder: number;
}

export interface SiteSettings {
  storeName: string;
  domain: string;
  whatsapp: string;
  supportEmail: string;
  announcementEn: string;
  announcementBn: string;
  insideDhakaShipping: number;
  outsideDhakaShipping: number;
  freeShippingThreshold: number;
  currencySymbol: string;
  trustBadges: TrustBadge[];
  homepageSections: {
    heroSlider: boolean;
    categories: boolean;
    trustBadges: boolean;
    genderSplit: boolean;
    brands: boolean;
    trendingSunglasses: boolean;
    trendingOptical: boolean;
    bestSellers: boolean;
    newArrivals: boolean;
    frameShapes: boolean;
    lensBanner: boolean;
    reviews: boolean;
    guides: boolean;
    newsletter: boolean;
  };
}

export interface GatewayStatus {
  method: 'COD' | 'BKASH' | 'NAGAD' | 'SSLCOMMERZ';
  label: string;
  configured: boolean;
  mode: string;
  note: string;
}

export interface CourierStatus {
  provider: 'PATHAO' | 'SUNDARBAN' | 'MANUAL';
  label: string;
  configured: boolean;
  note: string;
}

export interface BootstrapData {
  mode: 'mysql-prisma' | 'demo-json';
  settings: SiteSettings;
  categories: Category[];
  brands: Brand[];
  banners: Banner[];
  blogPosts: BlogPost[];
  lensCatalog: {
    brands: LensBrand[];
    types: LensType[];
    options: LensOption[];
  };
  divisions: Record<string, string[]>;
  paymentGateways: GatewayStatus[];
  couriers: CourierStatus[];
  adminSetupRequired: boolean;
}

export interface ProductFacets {
  shapes: string[];
  materials: string[];
  rimTypes: string[];
  sizes: string[];
  frameColors: string[];
  lensColors: string[];
  bridgeWidths: number[];
  templeLengths: number[];
}

export interface Order {
  id: number;
  orderNumber: string;
  userId: number | null;
  customerName: string;
  email: string;
  phone: string;
  division: string;
  district: string;
  address: string;
  notes: string;
  deliveryMethod: 'INSIDE_DHAKA' | 'OUTSIDE_DHAKA' | 'STORE_PICKUP';
  paymentMethod: 'COD' | 'BKASH' | 'NAGAD' | 'SSLCOMMERZ';
  paymentStatus: string;
  status: string;
  courier: 'PATHAO' | 'SUNDARBAN' | 'MANUAL';
  trackingNumber: string | null;
  shipmentStatus: string;
  subtotal: number;
  lensTotal: number;
  discountTotal: number;
  shippingTotal: number;
  grandTotal: number;
  couponCode: string | null;
  hasPrescription: boolean;
  items: Array<{
    id: number;
    titleSnapshot: string;
    brandName: string;
    skuSnapshot: string;
    imageUrl: string;
    unitPrice: number;
    lensAddonPrice: number;
    lensConfig: LensConfig | null;
    quantity: number;
    lineTotal: number;
  }>;
  createdAt: string;
}
