export type Gender = 'men' | 'women' | 'kids' | 'unisex';
export type UserRole = 'ADMIN' | 'OPTOMETRIST' | 'CUSTOMER';
export type OrderStatus =
  | 'PENDING'
  | 'CONFIRMED'
  | 'PRESCRIPTION_REVIEW'
  | 'PROCESSING'
  | 'SHIPPED'
  | 'DELIVERED'
  | 'CANCELLED'
  | 'RETURNED';
export type PaymentMethod = 'COD' | 'BKASH' | 'NAGAD' | 'SSLCOMMERZ';
export type PaymentStatus = 'PENDING' | 'AWAITING_GATEWAY' | 'PAID' | 'FAILED' | 'REFUNDED';
export type CourierProvider = 'PATHAO' | 'SUNDARBAN' | 'MANUAL';
export type ShipmentStatus = 'PREPARING' | 'BOOKED' | 'IN_TRANSIT' | 'OUT_FOR_DELIVERY' | 'DELIVERED' | 'RETURNED';

export interface BrandRecord {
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

export interface CategoryRecord {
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

export interface ProductVariantRecord {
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

export interface ProductImageRecord {
  url: string;
  altText: string;
  viewType: 'front' | 'side' | 'rear' | 'detail';
}

export interface ProductRecord {
  id: number;
  wcId?: number;
  brandSlug: string;
  categorySlug: string;
  title: string;
  titleBn: string;
  slug: string;
  modelNumber: string;
  sku: string;
  barcode: string;
  gender: Gender;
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
  images: ProductImageRecord[];
  variants: ProductVariantRecord[];
  createdAt: string;
}

export interface LensBrandRecord {
  id: number;
  name: string;
  slug: string;
  origin: string;
  description: string;
  priceAddon: number;
}

export interface LensTypeRecord {
  id: number;
  name: string;
  slug: string;
  description: string;
  basePrice: number;
  sortOrder: number;
}

export interface LensOptionRecord {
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

export interface UserRecord {
  id: number;
  email: string;
  name: string;
  phone: string;
  role: UserRole;
  passwordHash: string;
  emailVerified: boolean;
  createdAt: string;
}

export interface SafeUser {
  id: number;
  email: string;
  name: string;
  phone: string;
  role: UserRole;
  emailVerified: boolean;
  createdAt: string;
}

export interface AddressRecord {
  id: number;
  userId: number;
  label: string;
  fullName: string;
  phone: string;
  division: string;
  district: string;
  street: string;
  postalCode: string;
  isDefault: boolean;
}

export interface SavedPrescriptionRecord {
  id: number;
  userId: number;
  label: string;
  config: LensConfig;
  status: 'PENDING_VERIFICATION' | 'VERIFIED' | 'NEEDS_CLARIFICATION';
  createdAt: string;
}

export interface OrderItemRecord {
  id: number;
  productId: number;
  variantId: number | null;
  titleSnapshot: string;
  brandName: string;
  skuSnapshot: string;
  imageUrl: string;
  unitPrice: number;
  lensAddonPrice: number;
  lensConfig: LensConfig | null;
  quantity: number;
  lineTotal: number;
}

export interface OrderRecord {
  id: number;
  wcOrderId?: number | null;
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
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  status: OrderStatus;
  courier: CourierProvider;
  trackingNumber: string | null;
  shipmentStatus: ShipmentStatus;
  subtotal: number;
  lensTotal: number;
  discountTotal: number;
  shippingTotal: number;
  grandTotal: number;
  couponCode: string | null;
  hasPrescription: boolean;
  items: OrderItemRecord[];
  createdAt: string;
  updatedAt: string;
}

export interface CouponRecord {
  id: number;
  code: string;
  description: string;
  discountType: 'PERCENTAGE' | 'FIXED';
  value: number;
  minOrderValue: number;
  maxDiscount: number | null;
  usedCount: number;
  isActive: boolean;
}

export interface ReviewRecord {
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

export interface BannerRecord {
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

export interface BlogPostRecord {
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

export interface ContactInquiryRecord {
  id: number;
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  status: 'OPEN' | 'RESOLVED';
  createdAt: string;
}

export interface ReturnRequestRecord {
  id: number;
  orderNumber: string;
  userId: number | null;
  reason: string;
  status: 'REQUESTED' | 'APPROVED' | 'COMPLETED' | 'DECLINED';
  createdAt: string;
}

export interface AuditLogRecord {
  id: number;
  actorEmail: string;
  action: string;
  entity: string;
  entityId: string;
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

export interface TrustBadgeRecord {
  id: string;
  titleEn: string;
  titleBn: string;
  icon: TrustBadgeIcon;
  linkUrl: string;
  isActive: boolean;
  sortOrder: number;
}

export interface SiteSettingsRecord {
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
  trustBadges: TrustBadgeRecord[];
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

export interface WordPressSyncState {
  lastSyncAt: string | null;
  lastError: string | null;
  lastSummary: {
    categories: number;
    brands: number;
    products: number;
    posts: number;
  } | null;
}

export interface DemoStoreState {
  users: UserRecord[];
  addresses: AddressRecord[];
  prescriptions: SavedPrescriptionRecord[];
  brands: BrandRecord[];
  categories: CategoryRecord[];
  products: ProductRecord[];
  orders: OrderRecord[];
  coupons: CouponRecord[];
  reviews: ReviewRecord[];
  banners: BannerRecord[];
  blogPosts: BlogPostRecord[];
  inquiries: ContactInquiryRecord[];
  returns: ReturnRequestRecord[];
  newsletter: Array<{email: string; createdAt: string}>;
  auditLogs: AuditLogRecord[];
  settings: SiteSettingsRecord;
  wordpressSync?: WordPressSyncState;
  counters: Record<string, number>;
}
