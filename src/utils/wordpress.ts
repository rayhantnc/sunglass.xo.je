import DOMPurify from 'dompurify';

export const FALLBACK_HERO_IMAGE = '/src/assets/images/editorial_desk_fallback_1797953321899.jpg';
export const FALLBACK_CARD_IMAGE = '/src/assets/images/editorial_archive_paper_1797953321865.jpg';
export const ARCHITECTURE_HERO_IMAGE = '/src/assets/images/headless_architecture_hero_1797953322305.jpg';

export const PRESET_SITES: Array<{label: string; url: string; note: string}> = [
  {
    label: 'WordPress News',
    url: 'https://wordpress.org/news',
    note: 'Official WordPress release announcements and community essays',
  },
  {
    label: 'CSS-Tricks',
    url: 'https://css-tricks.com',
    note: 'Frontend engineering guides, CSS layout articles, and web standards',
  },
  {
    label: 'TechCrunch',
    url: 'https://techcrunch.com',
    note: 'High-volume technology newsroom powered by WordPress VIP',
  },
  {
    label: 'Yoast Blog',
    url: 'https://yoast.com',
    note: 'SEO guides, publishing best practices, and WordPress tutorials',
  },
];

export function stripHtml(html: string): string {
  if (!html) return '';
  const cleaned = DOMPurify.sanitize(html, {ALLOWED_TAGS: [], ALLOWED_ATTR: []});
  const doc = new DOMParser().parseFromString(cleaned, 'text/html');
  return (doc.body.textContent || '').replace(/\s+/g, ' ').trim();
}

export function sanitizeRichHtml(html: string): string {
  if (!html) return '';
  return DOMPurify.sanitize(html, {
    USE_PROFILES: {html: true},
    FORBID_TAGS: ['script', 'iframe', 'object', 'embed', 'style', 'form', 'input', 'button', 'textarea'],
    FORBID_ATTR: ['style', 'onerror', 'onload', 'onclick', 'onmouseover', 'onfocus'],
    ALLOWED_URI_REGEXP: /^(?:https?:|mailto:|tel:|#)/i,
  });
}

export function safeExternalUrl(raw: string | null | undefined): string {
  if (!raw) return '';
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

export function formatEditorialDate(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return new Intl.DateTimeFormat('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  }).format(parsed);
}

export function estimateReadTime(html: string): string {
  const plain = stripHtml(html);
  const words = plain ? plain.split(/\s+/).length : 0;
  const minutes = Math.max(1, Math.round(words / 220));
  return `${minutes} min read`;
}

export function formatHostname(siteUrl: string): string {
  try {
    const parsed = new URL(siteUrl);
    return `${parsed.hostname}${parsed.pathname === '/' ? '' : parsed.pathname}`.replace(/\/+$/, '');
  } catch {
    return siteUrl;
  }
}

export function truncateText(text: string, maxLen: number): string {
  if (text.length <= maxLen) return text;
  return `${text.slice(0, maxLen).replace(/\s+\S*$/, '').trim()}…`;
}
