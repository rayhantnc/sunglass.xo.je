import {
  Award,
  HandCoins,
  Handshake,
  Headphones,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  Truck,
} from 'lucide-react';
import type {ComponentType} from 'react';
import {Link} from 'react-router-dom';
import {useStore} from '../context/StoreContext';
import type {TrustBadge, TrustBadgeIcon} from '../types/store';

export const TRUST_BADGE_ICON_OPTIONS: Array<{
  value: TrustBadgeIcon;
  label: string;
}> = [
  {value: 'shopping-bag', label: 'Shopping Bag (Genuine)'},
  {value: 'hand-coins', label: 'Payment Hand (Secure)'},
  {value: 'truck', label: 'Delivery Truck (Fast)'},
  {value: 'handshake', label: 'Handshake (After Buy)'},
  {value: 'shield-check', label: 'Shield Check (Warranty)'},
  {value: 'award', label: 'Award (Certified)'},
  {value: 'rotate-ccw', label: 'Easy Return'},
  {value: 'headphones', label: 'Customer Support'},
];

const ICON_MAP: Record<TrustBadgeIcon, ComponentType<{className?: string; strokeWidth?: number}>> = {
  'shopping-bag': ShoppingBag,
  'hand-coins': HandCoins,
  truck: Truck,
  handshake: Handshake,
  'shield-check': ShieldCheck,
  award: Award,
  'rotate-ccw': RotateCcw,
  headphones: Headphones,
};

function isSafeInternalPath(url: string): boolean {
  return url.startsWith('/') && !url.startsWith('//');
}

function isSafeExternalUrl(url: string): boolean {
  return /^https?:\/\//i.test(url);
}

function BadgeCard({badge, label}: {badge: TrustBadge; label: string}) {
  const Icon = ICON_MAP[badge.icon] || ShieldCheck;

  const content = (
    <div className="h-full bg-white rounded-lg shadow-[0_3px_12px_rgba(22,18,18,0.09)] hover:shadow-[0_8px_24px_rgba(185,28,28,0.16)] border border-line/60 px-6 py-8 flex flex-col items-center justify-center text-center transition-all duration-300 group hover:-translate-y-0.5">
      <div className="w-[78px] h-[78px] rounded-full border-2 border-forest group-hover:border-gold flex items-center justify-center mb-4 transition-colors duration-300 bg-white group-hover:bg-sand/40">
        <Icon
          className="w-9 h-9 text-forest group-hover:text-gold-dark transition-colors duration-300"
          strokeWidth={1.8}
        />
      </div>
      <p className="text-[15px] font-semibold tracking-[0.01em] text-forest group-hover:text-gold-dark transition-colors duration-300">
        {label}
      </p>
    </div>
  );

  const trimmedUrl = (badge.linkUrl || '').trim();
  if (trimmedUrl && isSafeInternalPath(trimmedUrl)) {
    return (
      <Link to={trimmedUrl} className="block h-full focus:outline-none focus-visible:ring-2 focus-visible:ring-gold rounded-lg">
        {content}
      </Link>
    );
  }
  if (trimmedUrl && isSafeExternalUrl(trimmedUrl)) {
    return (
      <a
        href={trimmedUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="block h-full focus:outline-none focus-visible:ring-2 focus-visible:ring-gold rounded-lg"
      >
        {content}
      </a>
    );
  }
  return <div className="h-full">{content}</div>;
}

export function TrustBadgesSection() {
  const {bootstrap, language} = useStore();
  const badges = (bootstrap?.settings.trustBadges || [])
    .filter((b) => b.isActive)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  if (badges.length === 0) return null;

  return (
    <section
      aria-label={language === 'bn' ? 'আমাদের সেবার নিশ্চয়তা' : 'Service Guarantees'}
      className="bg-sand border-y border-line py-10 sm:py-12"
    >
      <div className="max-w-[1380px] mx-auto px-6 sm:px-8">
        <div
          className={`grid grid-cols-1 sm:grid-cols-2 ${
            badges.length === 3 ? 'lg:grid-cols-3' : 'lg:grid-cols-4'
          } gap-5`}
        >
          {badges.map((badge) => {
            const label =
              language === 'bn' && badge.titleBn.trim()
                ? badge.titleBn
                : badge.titleEn;
            return <BadgeCard key={badge.id} badge={badge} label={label} />;
          })}
        </div>
      </div>
    </section>
  );
}
