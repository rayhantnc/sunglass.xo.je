export interface WpCategoryRef {
  id: number;
  name: string;
  slug: string;
}

export interface WpCategory extends WpCategoryRef {
  count: number;
}

export interface WpPost {
  id: number;
  date: string;
  modified: string;
  slug: string;
  link: string;
  title: string;
  excerpt: string;
  content: string;
  featuredImage: string | null;
  featuredImageAlt: string;
  author: string;
  authorAvatar: string | null;
  categories: WpCategoryRef[];
}

export interface WpSiteInfo {
  site: string;
  name: string;
  description: string;
  url: string;
  hasV2: boolean;
  cached: boolean;
  durationMs: number;
}

export interface WpPostsResponse {
  site: string;
  page: number;
  perPage: number;
  total: number;
  totalPages: number;
  posts: WpPost[];
  durationMs: number;
  cached: boolean;
  sourceEndpoint: string;
}

export interface WpPostDetailResponse {
  site: string;
  post: WpPost;
  raw: Record<string, unknown>;
  durationMs: number;
  cached: boolean;
  sourceEndpoint: string;
}

export interface WpPagesResponse {
  site: string;
  pages: WpPost[];
  durationMs: number;
  cached: boolean;
  sourceEndpoint: string;
}

export interface WpCategoriesResponse {
  site: string;
  categories: WpCategory[];
  durationMs: number;
  cached: boolean;
}

export interface WpExploreResponse {
  site: string;
  endpointKey: string;
  targetUrl: string;
  status: number;
  durationMs: number;
  headers: Record<string, string>;
  data: unknown;
}

export type AppView = 'home' | 'categories' | 'pages' | 'architecture' | 'article';
