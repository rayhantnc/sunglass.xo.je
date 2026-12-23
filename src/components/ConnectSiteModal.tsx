import {ArrowRight, X} from 'lucide-react';
import {useEffect, useState} from 'react';
import type {FormEvent} from 'react';
import {PRESET_SITES} from '../utils/wordpress';

interface ConnectSiteModalProps {
  isOpen: boolean;
  currentSite: string;
  onClose: () => void;
  onConnect: (siteUrl: string) => void;
}

export function ConnectSiteModal({isOpen, currentSite, onClose, onConnect}: ConnectSiteModalProps) {
  const [inputUrl, setInputUrl] = useState(currentSite);
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setInputUrl(currentSite);
      setValidationError(null);
    }
  }, [isOpen, currentSite]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = inputUrl.trim();
    if (!trimmed) {
      setValidationError('Please enter a WordPress website URL.');
      return;
    }
    const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    try {
      const parsed = new URL(withProtocol);
      if (parsed.protocol !== 'https:') {
        setValidationError('Please use a public HTTPS WordPress URL.');
        return;
      }
      const cleanPath = parsed.pathname.replace(/\/wp-json.*$/i, '').replace(/\/+$/, '');
      onConnect(`${parsed.origin}${cleanPath}`);
      onClose();
    } catch {
      setValidationError('That does not look like a valid website URL.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/45 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="connect-site-title"
    >
      <div
        className="w-full max-w-xl bg-surface border border-hairline rounded-sm shadow-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 px-6 pt-6 pb-4 border-b border-hairline">
          <div>
            <h2 id="connect-site-title" className="font-serif text-2xl font-semibold text-ink">
              Connect WordPress Backend
            </h2>
            <p className="mt-1 text-sm text-ink-muted">
              Enter any public HTTPS WordPress URL with the REST API enabled.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="p-2 -mr-2 text-ink-muted hover:text-ink transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="px-6 py-5 border-b border-hairline">
          <label htmlFor="wp-site-url" className="block text-xs font-medium text-ink-muted mb-2">
            WordPress Site URL
          </label>
          <div className="flex flex-col sm:flex-row gap-3">
            <input
              id="wp-site-url"
              type="text"
              value={inputUrl}
              onChange={(e) => {
                setInputUrl(e.target.value);
                if (validationError) setValidationError(null);
              }}
              placeholder="https://example.com"
              className="flex-1 min-w-0 px-3.5 py-2.5 text-sm font-mono bg-paper border border-hairline rounded-sm text-ink placeholder:text-ink-muted/60 focus:border-lapis focus:outline-none"
              autoFocus
            />
            <button
              type="submit"
              className="px-5 py-2.5 text-sm font-medium text-white bg-lapis rounded-sm hover:bg-lapis-hover transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Load Site
            </button>
          </div>
          {validationError && (
            <p className="mt-2 text-xs text-red-700" role="alert">
              {validationError}
            </p>
          )}
          <p className="mt-3 text-xs text-ink-muted">
            Requirement on your WordPress admin: <span className="font-mono text-ink">Settings → Permalinks → Post name</span>.
          </p>
        </form>

        <div className="px-6 py-5">
          <p className="text-xs font-medium text-ink-muted mb-3">Quick public WordPress sites</p>
          <div className="divide-y divide-hairline">
            {PRESET_SITES.map((preset) => {
              const isCurrent = preset.url.replace(/\/+$/, '') === currentSite.replace(/\/+$/, '');
              return (
                <button
                  key={preset.url}
                  type="button"
                  onClick={() => {
                    onConnect(preset.url);
                    onClose();
                  }}
                  className="w-full py-3 flex items-center justify-between gap-4 text-left group cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-sm font-medium text-ink group-hover:text-lapis transition-colors">
                      <span>{preset.label}</span>
                      {isCurrent && (
                        <>
                          <span aria-hidden="true" className="text-ink-muted">
                            ·
                          </span>
                          <span className="text-xs font-normal text-lapis">Active</span>
                        </>
                      )}
                    </div>
                    <p className="text-xs text-ink-muted truncate mt-0.5">{preset.note}</p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-ink-muted group-hover:text-lapis group-hover:translate-x-0.5 transition-all shrink-0" />
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
