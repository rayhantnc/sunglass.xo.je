import {useStore} from '../context/StoreContext';

export function GuidesPage() {
  const {bootstrap, language} = useStore();
  const posts = bootstrap?.blogPosts || [];

  return (
    <div className="max-w-[1180px] mx-auto px-6 sm:px-8 py-14">
      <header className="pb-10 border-b border-line max-w-2xl">
        <p className="text-[11px] uppercase tracking-[0.16em] text-muted mb-2">Optical Journal</p>
        <h1 className="font-serif text-4xl sm:text-5xl text-obsidian">Eyewear Buying Guides</h1>
        <p className="mt-3 text-sm text-muted">Practical guidance on lens index, frame proportions, and glare protection in Bangladesh.</p>
      </header>

      <div className="mt-12 space-y-16">
        {posts.map((post) => (
          <article key={post.id} className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-12 border-b border-line">
            <div className="md:col-span-5 aspect-[4/3] bg-sand overflow-hidden">
              <img src={post.imageUrl} alt={post.title} className="w-full h-full object-cover" />
            </div>
            <div className="md:col-span-7 flex flex-col justify-center">
              <p className="text-[11px] uppercase tracking-[0.14em] text-forest">{post.category} · {post.publishedAt}</p>
              <h2 className="mt-2 font-serif text-3xl text-obsidian leading-tight">
                {language === 'bn' ? post.titleBn || post.title : post.title}
              </h2>
              <p className="mt-4 text-sm text-obsidian/80 leading-relaxed">{post.content}</p>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
