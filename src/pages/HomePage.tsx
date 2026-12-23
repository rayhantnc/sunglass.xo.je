import {AnimatePresence, motion} from 'framer-motion';
import {ArrowRight} from 'lucide-react';
import {useEffect, useState} from 'react';
import {Link} from 'react-router-dom';
import {ProductCard} from '../components/ProductCard';
import {ShopByBrandsSection} from '../components/ShopByBrandsSection';
import {TrustBadgesSection} from '../components/TrustBadgesSection';
import {useStore} from '../context/StoreContext';
import {api} from '../lib/api';
import type {Product, Review} from '../types/store';

const FRAME_SHAPES = [
  {name: 'Aviator', note: 'Double-bridge classic'},
  {name: 'Wayfarer', note: 'Architectural silhouette'},
  {name: 'Cat Eye', note: 'Sculpted upsweep'},
  {name: 'Round', note: 'Balanced heritage curve'},
  {name: 'Square', note: 'Structured clarity'},
  {name: 'Rectangle', note: 'Tailored precision'},
];

export function HomePage() {
  const {bootstrap, language} = useStore();
  const [heroIdx, setHeroIdx] = useState(0);
  const [trendingSun, setTrendingSun] = useState<Product[]>([]);
  const [trendingOpt, setTrendingOpt] = useState<Product[]>([]);
  const [bestSellers, setBestSellers] = useState<Product[]>([]);
  const [newArrivals, setNewArrivals] = useState<Product[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);

  const banners = bootstrap?.banners || [];
  const sections = bootstrap?.settings.homepageSections;

  useEffect(() => {
    const load = async () => {
      try {
        const [sun, opt, best, fresh, rev] = await Promise.all([
          api.products(new URLSearchParams({category: 'sunglasses', perPage: '4', sort: 'popular'})),
          api.products(new URLSearchParams({category: 'optical-frames,prescription-glasses', perPage: '4', sort: 'popular'})),
          api.products(new URLSearchParams({flag: 'bestseller', perPage: '4'})),
          api.products(new URLSearchParams({flag: 'new', perPage: '4', sort: 'latest'})),
          api.reviews(),
        ]);
        setTrendingSun(sun.products);
        setTrendingOpt(opt.products);
        setBestSellers(best.products);
        setNewArrivals(fresh.products);
        setReviews(rev.reviews);
      } catch {
        // errors handled gently
      }
    };
    load();
  }, []);

  useEffect(() => {
    if (banners.length <= 1) return;
    const timer = setInterval(() => setHeroIdx((i) => (i + 1) % banners.length), 7000);
    return () => clearInterval(timer);
  }, [banners.length]);

  const activeBanner = banners[heroIdx] || banners[0];

  return (
    <div className="bg-ivory">
      {/* 1. Full-Width Luxury Hero Slider */}
      {(!sections || sections.heroSlider) && activeBanner && (
        <section className="relative bg-sand overflow-hidden">
          <Link
            to={activeBanner.ctaUrl || '/shop'}
            aria-label={language === 'bn' ? activeBanner.titleBn || activeBanner.title : activeBanner.title}
            className="block relative w-full aspect-[1678/937] max-h-[720px] overflow-hidden"
          >
            <AnimatePresence mode="wait">
              <motion.img
                key={activeBanner.id}
                src={activeBanner.imageUrl}
                alt={language === 'bn' ? activeBanner.titleBn || activeBanner.title : activeBanner.title}
                initial={{opacity: 0.4, scale: 1.02}}
                animate={{opacity: 1, scale: 1}}
                exit={{opacity: 0.35}}
                transition={{duration: 0.65, ease: [0.16, 1, 0.3, 1]}}
                className="w-full h-full object-cover object-center"
              />
            </AnimatePresence>
          </Link>
        </section>
      )}

      {/* 1b. Shop by Brands (directly beneath main hero banner) */}
      {(!sections || sections.brands) && <ShopByBrandsSection />}

      {/* 2. Shop by Category */}
      {(!sections || sections.categories) && bootstrap && (
        <section className="max-w-[1380px] mx-auto px-6 sm:px-8 py-20 border-b border-line">
          <div className="text-center mb-10">
            <p className="text-[11px] uppercase tracking-[0.18em] text-muted mb-2">
              {language === 'bn' ? 'বিভাগসমূহ' : 'Collections'}
            </p>
            <h1 className="section-title text-3xl sm:text-4xl">
              {language === 'bn' ? 'ক্যাটাগরি অনুযায়ী কেনাকাটা' : 'Shop by Category'}
            </h1>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
            {bootstrap.categories.map((cat) => (
              <Link
                key={cat.id}
                to={cat.slug === 'power-lenses' ? '/prescription' : `/category/${cat.slug}`}
                className="group block"
              >
                <div className="aspect-[16/10] bg-sand overflow-hidden mb-3">
                  <img
                    src={cat.imageUrl || '/src/assets/images/optical_titanium_studio_1798002433033.jpg'}
                    alt={cat.name}
                    loading="lazy"
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="font-serif text-xl sm:text-2xl text-obsidian group-hover:text-forest transition-colors">
                    {language === 'bn' ? cat.nameBn || cat.name : cat.name}
                  </h3>
                  <ArrowRight className="w-4 h-4 text-muted group-hover:text-forest group-hover:translate-x-0.5 transition-all shrink-0" />
                </div>
              </Link>
            ))}
          </div>

          <div className="mt-10 text-center">
            <Link to="/shop" className="more-btn">
              <span>{language === 'bn' ? 'আরও দেখুন' : 'More'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </section>
      )}

      {/* 2b. Dynamic Service Guarantees / Trust Badges */}
      {(!sections || sections.trustBadges) && <TrustBadgesSection />}

      {/* 3. Trending Sunglasses */}
      {(!sections || sections.trendingSunglasses) && trendingSun.length > 0 && (
        <section className="max-w-[1380px] mx-auto px-6 sm:px-8 py-20 border-b border-line">
          <div className="text-center mb-10">
            <p className="text-[11px] uppercase tracking-[0.18em] text-muted mb-2">Sun Protection</p>
            <h1 className="section-title text-3xl sm:text-4xl">
              {language === 'bn' ? 'জনপ্রিয় সানগ্লাস' : 'Trending Sunglasses'}
            </h1>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-7">
            {trendingSun.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
          <div className="mt-10 text-center">
            <Link to="/category/sunglasses" className="more-btn">
              <span>{language === 'bn' ? 'আরও দেখুন' : 'More'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </section>
      )}

      {/* 4. Prescription Lens Editorial Feature */}
      {(!sections || sections.lensBanner) && (
        <section className="bg-sand border-y border-line text-obsidian">
          <div className="max-w-[1380px] mx-auto px-6 sm:px-8 py-20 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-6">
              <p className="text-[11px] uppercase tracking-[0.18em] text-muted mb-3">
                Bespoke Optical Service
              </p>
              <h2 className="font-title text-3xl sm:text-4xl lg:text-[42px] text-forest leading-[1.15]">
                {language === 'bn'
                  ? 'আপনার চোখের পাওয়ার অনুযায়ী কাস্টম লেন্স'
                  : 'Tailored Prescription Lenses, Verified Before Dispatch'}
              </h2>
              <p className="mt-5 text-base text-muted leading-relaxed max-w-lg">
                Configure Single Vision, Bifocal, Progressive, Blue Light, or Photochromic lenses with high-index options (1.50 to 1.74). Every prescription is reviewed by an optical professional prior to fitting.
              </p>
              <div className="mt-8 flex flex-wrap gap-4">
                <Link
                  to="/prescription"
                  className="px-7 py-3.5 text-xs font-medium uppercase tracking-[0.14em] bg-forest text-white hover:bg-forest-deep transition-colors"
                >
                  Start Lens Configurator
                </Link>
                <a
                  href="https://wa.me/8801733808686"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-6 py-3.5 text-xs font-medium uppercase tracking-[0.14em] border border-obsidian text-obsidian hover:bg-obsidian hover:text-white transition-colors"
                >
                  Consult on WhatsApp
                </a>
              </div>
            </div>
            <div className="lg:col-span-6 aspect-[16/10] overflow-hidden bg-white border border-line">
              <img
                src="/src/assets/images/hero_optical_editorial_1798002431948.jpg"
                alt="Precision titanium optical glasses"
                loading="lazy"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </section>
      )}

      {/* 5. Trending Optical Frames */}
      {(!sections || sections.trendingOptical) && trendingOpt.length > 0 && (
        <section className="max-w-[1380px] mx-auto px-6 sm:px-8 py-20 border-b border-line">
          <div className="text-center mb-10">
            <p className="text-[11px] uppercase tracking-[0.18em] text-muted mb-2">Daily Architecture</p>
            <h1 className="section-title text-3xl sm:text-4xl">
              {language === 'bn' ? 'অপটিক্যাল ফ্রেম সংগ্রহ' : 'Optical Frames'}
            </h1>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-7">
            {trendingOpt.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
          <div className="mt-10 text-center">
            <Link to="/category/optical-frames" className="more-btn">
              <span>{language === 'bn' ? 'আরও দেখুন' : 'More'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </section>
      )}

      {/* 6. Shop by Gender + Frame Shapes */}
      {(!sections || sections.genderSplit) && (
        <section className="bg-sand border-y border-line">
          <div className="max-w-[1380px] mx-auto px-6 sm:px-8 py-20">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
              {[
                {label: 'Men', bn: 'পুরুষ', query: 'men', img: '/src/assets/images/sunglasses_wayfarer_studio_1798002433977.jpg'},
                {label: 'Women', bn: 'নারী', query: 'women', img: '/src/assets/images/sunglasses_cateye_studio_1798002434251.jpg'},
                {label: 'Kids', bn: 'শিশুদের', query: 'kids', img: '/src/assets/images/optical_acetate_studio_1798002435130.jpg'},
                {label: 'Unisex', bn: 'ইউনিসেক্স', query: 'unisex', img: '/src/assets/images/optical_titanium_studio_1798002433033.jpg'},
              ].map((g) => (
                <Link
                  key={g.query}
                  to={`/shop?gender=${g.query}`}
                  className="group relative aspect-[4/5] bg-white overflow-hidden block"
                >
                  <img
                    src={g.img}
                    alt={g.label}
                    loading="lazy"
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-obsidian/70 via-obsidian/10 to-transparent" />
                  <div className="absolute bottom-5 left-5 right-5 flex items-baseline justify-between text-ivory">
                    <span className="font-serif text-2xl">{language === 'bn' ? g.bn : g.label}</span>
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 7. Shop by Frame Shape */}
      {(!sections || sections.frameShapes) && (
        <section className="max-w-[1380px] mx-auto px-6 sm:px-8 py-16 border-b border-line">
          <div className="text-center mb-10">
            <p className="text-[11px] uppercase tracking-[0.18em] text-muted mb-2">Silhouettes</p>
            <h1 className="section-title text-3xl sm:text-4xl">
              {language === 'bn' ? 'ফ্রেম শেপ অনুযায়ী' : 'Shop by Frame Shape'}
            </h1>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {FRAME_SHAPES.map((shape) => (
              <Link
                key={shape.name}
                to={`/shop?shape=${encodeURIComponent(shape.name)}`}
                className="border border-transparent bg-sand hover:bg-white hover:border-obsidian/45 p-5 transition-colors group text-center"
              >
                <p className="font-serif text-xl text-obsidian group-hover:text-forest">{shape.name}</p>
                <p className="mt-1 text-xs text-muted">{shape.note}</p>
              </Link>
            ))}
          </div>
          <div className="mt-10 text-center">
            <Link to="/shop" className="more-btn">
              <span>{language === 'bn' ? 'আরও দেখুন' : 'More'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </section>
      )}

      {/* 8. Best Sellers & New Arrivals */}
      {((!sections || sections.bestSellers) && bestSellers.length > 0) && (
        <section className="max-w-[1380px] mx-auto px-6 sm:px-8 py-20 border-b border-line">
          <div className="text-center mb-10">
            <p className="text-[11px] uppercase tracking-[0.18em] text-muted mb-2">Customer Favorites</p>
            <h1 className="section-title text-3xl sm:text-4xl">
              {language === 'bn' ? 'বেস্ট সেলার' : 'Best Sellers'}
            </h1>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-7">
            {bestSellers.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
          <div className="mt-10 text-center">
            <Link to="/shop?flag=bestseller" className="more-btn">
              <span>{language === 'bn' ? 'আরও দেখুন' : 'More'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </section>
      )}

      {((!sections || sections.newArrivals) && newArrivals.length > 0) && (
        <section className="max-w-[1380px] mx-auto px-6 sm:px-8 py-20 border-b border-line">
          <div className="text-center mb-10">
            <p className="text-[11px] uppercase tracking-[0.18em] text-muted mb-2">Just Dropped</p>
            <h1 className="section-title text-3xl sm:text-4xl">
              {language === 'bn' ? 'নতুন সংগ্রহ' : 'New Arrivals'}
            </h1>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-7">
            {newArrivals.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
          <div className="mt-10 text-center">
            <Link to="/shop?flag=new" className="more-btn">
              <span>{language === 'bn' ? 'আরও দেখুন' : 'More'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </section>
      )}

      {/* 10. Eyewear Buying Guides & Reviews */}
      {(!sections || sections.guides) && bootstrap && bootstrap.blogPosts.length > 0 && (
        <section className="bg-sand border-y border-line">
          <div className="max-w-[1380px] mx-auto px-6 sm:px-8 py-20">
            <div className="text-center mb-10">
              <p className="text-[11px] uppercase tracking-[0.18em] text-muted mb-2">Optical Journal</p>
              <h1 className="section-title text-3xl sm:text-4xl">
                {language === 'bn' ? 'আইওয়্যার বায়িং গাইড' : 'Eyewear Buying Guides'}
              </h1>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {bootstrap.blogPosts.slice(0, 3).map((post) => (
                <Link key={post.id} to="/guides" className="group block bg-white p-4 border border-line/70 hover:border-obsidian/40 transition-colors">
                  <div className="aspect-[16/10] bg-sand overflow-hidden mb-4">
                    <img
                      src={post.imageUrl}
                      alt={post.title}
                      loading="lazy"
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                  </div>
                  <p className="text-[11px] uppercase tracking-[0.12em] text-muted">{post.category}</p>
                  <h3 className="mt-1.5 font-serif text-2xl text-obsidian group-hover:text-forest transition-colors leading-snug">
                    {language === 'bn' ? post.titleBn || post.title : post.title}
                  </h3>
                  <p className="mt-2 text-sm text-muted leading-relaxed">{post.excerpt}</p>
                </Link>
              ))}
            </div>
            <div className="mt-10 text-center">
              <Link to="/guides" className="more-btn">
                <span>{language === 'bn' ? 'আরও দেখুন' : 'More'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </section>
      )}

      {(!sections || sections.reviews) && reviews.length > 0 && (
        <section className="max-w-[1380px] mx-auto px-6 sm:px-8 py-20">
          <div className="text-center mb-10">
            <p className="text-[11px] uppercase tracking-[0.18em] text-muted mb-2">Client Notes</p>
            <h1 className="section-title text-3xl sm:text-4xl">
              {language === 'bn' ? 'ক্রেতাদের মতামত' : 'Customer Impressions'}
            </h1>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {reviews.slice(0, 2).map((rev) => (
              <blockquote key={rev.id} className="bg-sand border border-line/70 p-8">
                <p className="text-xs text-gold mb-2 tabular-nums">
                  {'★'.repeat(rev.rating)}{'☆'.repeat(5 - rev.rating)} · {rev.productTitle}
                </p>
                <p className="font-serif italic text-2xl text-obsidian leading-snug">“{rev.title}”</p>
                <p className="mt-3 text-sm text-muted leading-relaxed">{rev.comment}</p>
                <footer className="mt-4 text-xs text-obsidian/70">{rev.authorName}</footer>
              </blockquote>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
