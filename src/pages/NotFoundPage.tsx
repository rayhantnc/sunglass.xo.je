import {Link} from 'react-router-dom';

export function NotFoundPage() {
  return (
    <div className="max-w-xl mx-auto px-6 py-28 text-center">
      <p className="text-xs uppercase tracking-[0.18em] text-muted">404</p>
      <h1 className="mt-2 font-serif text-5xl text-obsidian">Page not found</h1>
      <p className="mt-4 text-sm text-muted">
        The page you requested may have moved. Explore our curated sunglasses and optical collections instead.
      </p>
      <Link to="/" className="mt-8 inline-block px-7 py-3 bg-obsidian text-ivory text-xs uppercase tracking-[0.14em] hover:bg-forest transition-colors">
        Return Home
      </Link>
    </div>
  );
}
