import {useEffect, useState} from 'react';
import {FALLBACK_CARD_IMAGE, FALLBACK_HERO_IMAGE} from '../utils/wordpress';

interface SafeImageProps {
  src: string | null | undefined;
  alt: string;
  variant?: 'hero' | 'card';
  className?: string;
}

export function SafeImage({src, alt, variant = 'card', className = ''}: SafeImageProps) {
  const fallback = variant === 'hero' ? FALLBACK_HERO_IMAGE : FALLBACK_CARD_IMAGE;
  const [currentSrc, setCurrentSrc] = useState<string>(src || fallback);

  useEffect(() => {
    setCurrentSrc(src || fallback);
  }, [src, fallback]);

  return (
    <img
      src={currentSrc}
      alt={alt || 'Editorial illustration'}
      referrerPolicy="no-referrer"
      loading={variant === 'hero' ? 'eager' : 'lazy'}
      onError={() => {
        if (currentSrc !== fallback) {
          setCurrentSrc(fallback);
        }
      }}
      className={`object-cover bg-stone-wash ${className}`}
    />
  );
}
