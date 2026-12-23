import {Menu, X} from 'lucide-react';
import {useState} from 'react';
import type {AppView} from '../types/wordpress';

interface HeaderProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  onOpenConnect: () => void;
}

const NAV_ITEMS: Array<{id: Exclude<AppView, 'article'>; label: string}> = [
  {id: 'home', label: 'Home'},
  {id: 'categories', label: 'Categories'},
  {id: 'pages', label: 'Pages'},
  {id: 'architecture', label: 'Architecture'},
];

export function Header({activeView, onNavigate, onOpenConnect}: HeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNav = (view: Exclude<AppView, 'article'>) => {
    setMobileOpen(false);
    onNavigate(view);
  };

  return (
    <header className="sticky top-0 z-40 bg-paper/95 backdrop-blur-sm border-b border-hairline">
      <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single wordmark */}
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="font-serif text-xl font-semibold tracking-tight text-ink whitespace-nowrap shrink-0 cursor-pointer hover:text-lapis transition-colors"
        >
          Headless Press
        </button>

        {/* Zone 2: 4 concise single-line navigation links */}
        <nav aria-label="Primary" className="hidden md:flex items-center gap-7">
          {NAV_ITEMS.map((item) => {
            const isActive = activeView === item.id || (activeView === 'article' && item.id === 'home');
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer py-1 transition-colors border-b ${
                  isActive
                    ? 'text-ink border-lapis'
                    : 'text-ink-muted border-transparent hover:text-ink hover:border-hairline'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenConnect}
            className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-xs font-medium tracking-wide text-white bg-lapis rounded-sm hover:bg-lapis-hover transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Connect Site
          </button>
          <button
            type="button"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 text-ink hover:bg-stone-wash rounded-sm cursor-pointer transition-colors"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-hairline bg-paper px-6 py-4 space-y-2">
          {NAV_ITEMS.map((item) => {
            const isActive = activeView === item.id || (activeView === 'article' && item.id === 'home');
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`block w-full text-left py-2.5 text-sm font-medium cursor-pointer border-b border-hairline/60 last:border-b-0 ${
                  isActive ? 'text-lapis' : 'text-ink-muted hover:text-ink'
                }`}
              >
                {item.label}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onOpenConnect();
            }}
            className="mt-3 w-full py-2.5 px-4 text-sm font-medium text-white bg-lapis rounded-sm hover:bg-lapis-hover transition-colors cursor-pointer"
          >
            Connect Site
          </button>
        </div>
      )}
    </header>
  );
}
