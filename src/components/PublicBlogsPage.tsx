import { useMemo, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { type BlogCategory, type BlogPost } from '../data/universityData';
import { isSafeBlogImageUrl } from '../utils/blogValidation';

interface PublicBlogsPageProps {
  posts: BlogPost[];
  categories: BlogCategory[];
  activeCategorySlug?: string;
  onNavigateHome: () => void;
  onSelectCategory: (categorySlug?: string) => void;
  onOpenBlog: (post: BlogPost) => void;
  onOpenApply: () => void;
}

const PAGE_SIZE = 9;

export function PublicBlogsPage({
  posts,
  categories,
  activeCategorySlug,
  onNavigateHome,
  onSelectCategory,
  onOpenBlog,
  onOpenApply,
}: PublicBlogsPageProps) {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [failedImg, setFailedImg] = useState<Record<string, boolean>>({});

  const activeCategory = useMemo(
    () =>
      activeCategorySlug
        ? categories.find((c) => c.slug === activeCategorySlug) || null
        : null,
    [categories, activeCategorySlug]
  );

  const filteredPosts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return posts.filter((post) => {
      if (activeCategorySlug) {
        const matchesCat =
          post.categorySlug === activeCategorySlug ||
          post.category.toLowerCase() === (activeCategory?.name || '').toLowerCase();
        if (!matchesCat) return false;
      }
      if (!q) return true;
      return (
        post.title.toLowerCase().includes(q) ||
        post.excerpt.toLowerCase().includes(q) ||
        post.category.toLowerCase().includes(q) ||
        post.keywords.some((k) => k.toLowerCase().includes(q))
      );
    });
  }, [posts, activeCategorySlug, activeCategory, search]);

  const totalPages = Math.max(1, Math.ceil(filteredPosts.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedPosts = filteredPosts.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  return (
    <div className="bg-[#F8FAFC] min-h-[72vh] py-8 sm:py-12">
      <div className="max-w-[1220px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* Breadcrumbs */}
        <nav aria-label="Breadcrumb" className="text-xs font-medium text-gray-500 mb-4 flex items-center gap-2">
          <a
            href="/shoolini-university-online"
            onClick={(e) => {
              e.preventDefault();
              onNavigateHome();
            }}
            className="hover:text-[#FC1846] cursor-pointer"
          >
            Home
          </a>
          <span aria-hidden="true">/</span>
          <a
            href="/blogs"
            onClick={(e) => {
              e.preventDefault();
              onSelectCategory(undefined);
            }}
            className={activeCategory ? 'hover:text-[#FC1846] cursor-pointer' : 'text-gray-900 font-semibold'}
          >
            Blogs
          </a>
          {activeCategory && (
            <>
              <span aria-hidden="true">/</span>
              <span className="text-[#FC1846] font-semibold">{activeCategory.name}</span>
            </>
          )}
        </nav>

        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-gray-200">
          <div className="max-w-2xl">
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-[#111827] tracking-tight">
              {activeCategory
                ? `${activeCategory.name} — Shoolini Online Insights`
                : 'Shoolini University Online Blog & Career Guides'}
            </h1>
            <p className="mt-2.5 text-sm sm:text-base text-gray-600 leading-relaxed">
              {activeCategory?.description ||
                'Expert articles on UGC-entitled Online MBA, MCA, BBA, B.Com & BCA programs, scholarships, Pay After Placement, and career roadmaps.'}
            </p>
          </div>

          <div className="w-full md:w-80 relative">
            <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              aria-label="Search blog articles"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search MBA, MCA, UGC, fees..."
              className="w-full bg-white border border-gray-300 rounded-lg pl-10 pr-3.5 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#FC1846]"
            />
          </div>
        </div>

        {/* Category Filter Bar (Crawlable Internal Links) */}
        <div className="mt-6 flex flex-wrap items-center gap-2">
          <a
            href="/blogs"
            onClick={(e) => {
              e.preventDefault();
              onSelectCategory(undefined);
              setPage(1);
            }}
            className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
              !activeCategorySlug
                ? 'bg-[#1B3C87] text-white'
                : 'bg-white border border-gray-200 text-gray-700 hover:border-gray-300'
            }`}
          >
            All Articles ({posts.length})
          </a>
          {categories.map((cat) => {
            const count = posts.filter(
              (p) =>
                p.categorySlug === cat.slug ||
                p.category.toLowerCase() === cat.name.toLowerCase()
            ).length;
            const selected = activeCategorySlug === cat.slug;
            return (
              <a
                key={cat.id}
                href={`/blogs/category/${encodeURIComponent(cat.slug)}`}
                onClick={(e) => {
                  e.preventDefault();
                  onSelectCategory(cat.slug);
                  setPage(1);
                }}
                className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                  selected
                    ? 'bg-[#FC1846] text-white'
                    : 'bg-white border border-gray-200 text-gray-700 hover:border-gray-300'
                }`}
              >
                {cat.name} ({count})
              </a>
            );
          })}
        </div>

        {/* Blog Grid */}
        {paginatedPosts.length === 0 ? (
          <div className="mt-10 bg-white rounded-2xl border border-gray-200 p-12 text-center space-y-3">
            <h2 className="font-display text-xl font-bold text-gray-900">
              No matching articles found
            </h2>
            <p className="text-sm text-gray-600">
              Try clearing your search filter or exploring all Shoolini University Online guides.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearch('');
                onSelectCategory(undefined);
              }}
              className="mt-2 px-4 py-2 rounded-lg bg-[#1B3C87] text-white text-sm font-semibold cursor-pointer"
            >
              Show All Blogs
            </button>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {paginatedPosts.map((post) => {
              const showImg = !failedImg[post.id] && isSafeBlogImageUrl(post.image);
              return (
                <article
                  key={post.id}
                  className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-2xs hover:shadow-md transition-shadow flex flex-col justify-between"
                >
                  <div>
                    <a
                      href={`/blogs/${post.id}`}
                      onClick={(e) => {
                        e.preventDefault();
                        onOpenBlog(post);
                      }}
                      className="block h-48 bg-gray-100 overflow-hidden"
                    >
                      {showImg ? (
                        <img
                          src={post.image}
                          alt={post.imageAlt || post.title}
                          loading="lazy"
                          decoding="async"
                          referrerPolicy="no-referrer"
                          onError={() => setFailedImg((p) => ({ ...p, [post.id]: true }))}
                          className="w-full h-full object-cover hover:scale-[1.03] transition-transform duration-300"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-[#FFF4F5] text-[#FC1846] text-xs font-bold p-4 text-center">
                          {post.category}
                        </div>
                      )}
                    </a>

                    <div className="p-5">
                      <p className="text-xs font-semibold text-gray-500 tabular-nums">
                        <span className="text-[#FC1846]">{post.category}</span>
                        <span className="mx-1.5">·</span>
                        <span>{post.publishedAt || post.updatedAt}</span>
                        <span className="mx-1.5">·</span>
                        <span>{post.readTime}</span>
                      </p>

                      <h2 className="mt-2 font-display text-lg font-bold text-[#111827] leading-snug line-clamp-2">
                        <a
                          href={`/blogs/${post.id}`}
                          onClick={(e) => {
                            e.preventDefault();
                            onOpenBlog(post);
                          }}
                          className="hover:text-[#FC1846] transition-colors"
                        >
                          {post.title}
                        </a>
                      </h2>

                      <p className="mt-2 text-sm text-gray-600 leading-relaxed line-clamp-3">
                        {post.excerpt}
                      </p>
                    </div>
                  </div>

                  <div className="px-5 pb-5 pt-2 flex items-center justify-between border-t border-gray-100">
                    <span className="text-xs text-gray-500 truncate pr-2">{post.author}</span>
                    <a
                      href={`/blogs/${post.id}`}
                      onClick={(e) => {
                        e.preventDefault();
                        onOpenBlog(post);
                      }}
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#1B3C87] hover:text-[#FC1846] shrink-0"
                    >
                      <span>Read Article</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="mt-10 flex items-center justify-center gap-2">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-3 py-2 rounded-lg bg-white border border-gray-200 text-xs font-semibold text-gray-700 disabled:opacity-40 inline-flex items-center gap-1 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Prev</span>
            </button>
            <span className="px-3 text-xs font-semibold text-gray-600 tabular-nums">
              Page {safePage} of {totalPages}
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="px-3 py-2 rounded-lg bg-white border border-gray-200 text-xs font-semibold text-gray-700 disabled:opacity-40 inline-flex items-center gap-1 cursor-pointer"
            >
              <span>Next</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Conversion CTA Strip */}
        <div className="mt-14 rounded-2xl bg-[#1B3C87] text-white p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-pink-300">
              Shoolini University Online Admissions
            </p>
            <h2 className="font-display text-xl sm:text-2xl font-extrabold mt-1">
              Need Personalised Guidance on Online Degree Selection?
            </h2>
            <p className="text-sm text-blue-100 mt-1 max-w-xl">
              Speak with an admissions counselor about UGC-entitled MBA, MCA, MA, BBA, B.Com &amp;
              BCA fees, scholarships, and Pay After Placement.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenApply}
            className="shoolini-gradient-btn text-white font-semibold text-sm px-6 py-3 rounded-lg inline-flex items-center gap-2 shrink-0 cursor-pointer shadow-md"
          >
            <span>Apply Now</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
