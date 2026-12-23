import type {BootstrapData, Brand, Product, ProductFacets, Review, SafeUser} from '../types/store';

async function request<T>(url: string, options: RequestInit = {}, token?: string | null): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  const res = await fetch(url, {...options, headers});
  const payload = await res.json().catch(() => null);
  if (!res.ok) {
    const message =
      payload && typeof payload === 'object' && 'error' in payload && typeof payload.error === 'string'
        ? payload.error
        : `Request failed (${res.status})`;
    throw new Error(message);
  }
  return payload as T;
}

export const api = {
  bootstrap: () => request<BootstrapData>('/api/bootstrap'),
  search: (q: string) =>
    request<{products: Product[]; brands: Brand[]; categories: Array<{id: number; name: string; slug: string}>}>(
      `/api/search?q=${encodeURIComponent(q)}`,
    ),
  products: (params: URLSearchParams) =>
    request<{products: Product[]; total: number; page: number; perPage: number; totalPages: number; facets: ProductFacets}>(
      `/api/products?${params.toString()}`,
    ),
  productDetail: (slug: string) =>
    request<{product: Product; related: Product[]; reviews: Review[]}>(`/api/products/${encodeURIComponent(slug)}`),
  brandDetail: (slug: string) =>
    request<{brand: Brand; products: Product[]}>(`/api/brands/${encodeURIComponent(slug)}`),
  reviews: () => request<{reviews: Review[]}>('/api/reviews'),
  submitReview: (body: {productId: number; authorName: string; rating: number; title: string; comment: string}) =>
    request<{review: Review; message: string}>('/api/reviews', {method: 'POST', body: JSON.stringify(body)}),
  subscribeNewsletter: (email: string) =>
    request<{ok: boolean; message: string}>('/api/newsletter', {method: 'POST', body: JSON.stringify({email})}),
  sendInquiry: (body: {name: string; email: string; phone: string; subject: string; message: string}) =>
    request<{ok: boolean; message: string}>('/api/inquiries', {method: 'POST', body: JSON.stringify(body)}),
  priceLens: (body: {visionTypeSlug: string; lensBrandSlug: string; lensIndexCode: string; optionCodes: string[]}) =>
    request<{visionTypeName: string; lensBrandName: string; lensIndexLabel: string; optionNames: string[]; totalAddon: number}>(
      '/api/lens/price',
      {method: 'POST', body: JSON.stringify(body)},
    ),
  validateCoupon: (code: string, subtotal: number) =>
    request<{valid: boolean; discount: number; message: string; code: string}>('/api/coupons/validate', {
      method: 'POST',
      body: JSON.stringify({code, subtotal}),
    }),
  createOrder: (body: unknown, token?: string | null) =>
    request<{order: {orderNumber: string; grandTotal: number; status: string; hasPrescription: boolean; paymentMethod: string}}>(
      '/api/orders',
      {method: 'POST', body: JSON.stringify(body)},
      token,
    ),
  trackOrder: (orderNumber: string, phone: string) =>
    request<{
      order: {
        orderNumber: string;
        status: string;
        shipmentStatus: string;
        courier: string;
        trackingNumber: string | null;
        grandTotal: number;
        createdAt: string;
        hasPrescription: boolean;
        itemCount: number;
        division: string;
        district: string;
      };
    }>(`/api/orders/track?orderNumber=${encodeURIComponent(orderNumber)}&phone=${encodeURIComponent(phone)}`),
  authStatus: () => request<{adminSetupRequired: boolean; envAdminConfigured: boolean; mode: string}>('/api/auth/status'),
  claimAdmin: (body: {name: string; email: string; password: string}) =>
    request<{user: SafeUser; token: string}>('/api/auth/admin/claim', {method: 'POST', body: JSON.stringify(body)}),
  register: (body: {name: string; email: string; phone: string; password: string}) =>
    request<{user: SafeUser; token: string}>('/api/auth/register', {method: 'POST', body: JSON.stringify(body)}),
  login: (body: {email: string; password: string}) =>
    request<{user: SafeUser; token: string}>('/api/auth/login', {method: 'POST', body: JSON.stringify(body)}),
  accountSummary: (token: string) => request<any>('/api/account/summary', {}, token),
  addAddress: (body: unknown, token: string) =>
    request<any>('/api/account/addresses', {method: 'POST', body: JSON.stringify(body)}, token),
  savePrescription: (body: unknown, token: string) =>
    request<any>('/api/account/prescriptions', {method: 'POST', body: JSON.stringify(body)}, token),
  requestReturn: (body: unknown, token: string) =>
    request<any>('/api/account/returns', {method: 'POST', body: JSON.stringify(body)}, token),
  adminOverview: (token: string) => request<any>('/api/admin/overview', {}, token),
  adminCreateProduct: (body: unknown, token: string) =>
    request<any>('/api/admin/products', {method: 'POST', body: JSON.stringify(body)}, token),
  adminUpdateProduct: (id: number, body: unknown, token: string) =>
    request<any>(`/api/admin/products/${id}`, {method: 'PATCH', body: JSON.stringify(body)}, token),
  adminImportCsv: (csv: string, token: string) =>
    request<{imported: number}>('/api/admin/products/csv', {method: 'POST', body: JSON.stringify({csv})}, token),
  adminCreateBrand: (body: unknown, token: string) =>
    request<any>('/api/admin/brands', {method: 'POST', body: JSON.stringify(body)}, token),
  adminUpdateBrand: (id: number, body: {logoUrl?: string | null; featured?: boolean; isActive?: boolean}, token: string) =>
    request<any>(`/api/admin/brands/${id}`, {method: 'PATCH', body: JSON.stringify(body)}, token),
  adminUploadBrandLogo: (id: number, dataUrl: string, token: string) =>
    request<any>(`/api/admin/brands/${id}/logo`, {method: 'POST', body: JSON.stringify({dataUrl})}, token),
  adminDeleteBrand: (id: number, token: string) =>
    request<any>(`/api/admin/brands/${id}`, {method: 'DELETE'}, token),
  adminUpdateOrder: (orderNumber: string, body: unknown, token: string) =>
    request<any>(`/api/admin/orders/${encodeURIComponent(orderNumber)}`, {method: 'PATCH', body: JSON.stringify(body)}, token),
  adminCreateCoupon: (body: unknown, token: string) =>
    request<any>('/api/admin/coupons', {method: 'POST', body: JSON.stringify(body)}, token),
  adminModerateReview: (id: number, isApproved: boolean, token: string) =>
    request<any>(`/api/admin/reviews/${id}`, {method: 'PATCH', body: JSON.stringify({isApproved})}, token),
  adminUpdateSettings: (body: unknown, token: string) =>
    request<any>('/api/admin/settings', {method: 'PATCH', body: JSON.stringify(body)}, token),
  adminWordPressStatus: (token: string) =>
    request<{
      configured: boolean;
      hasUrl: boolean;
      hasWooCommerceKeys: boolean;
      siteHost: string | null;
      urlValid: boolean;
      validationMessage: string | null;
      lastSyncAt: string | null;
      lastError: string | null;
      lastSummary: {categories: number; brands: number; products: number; posts: number} | null;
    }>('/api/admin/wordpress/status', {}, token),
  adminWordPressTest: (token: string) =>
    request<{
      ok: boolean;
      wpCoreOk: boolean;
      wooCommerceOk: boolean;
      siteHost: string | null;
      productSampleCount: number;
      message: string;
    }>('/api/admin/wordpress/test', {method: 'POST'}, token),
  adminWordPressSync: (token: string) =>
    request<{
      ok: boolean;
      syncedAt: string;
      categories: number;
      brands: number;
      products: number;
      posts: number;
      message: string;
    }>('/api/admin/wordpress/sync', {method: 'POST'}, token),
};

export function formatBdt(amount: number): string {
  return `৳${Math.round(amount).toLocaleString('en-US')}`;
}
