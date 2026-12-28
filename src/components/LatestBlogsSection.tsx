import { useEffect, useState } from 'react';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Settings2,
} from 'lucide-react';
import { type BlogPost } from '../data/universityData';
import { isSafeBlogImageUrl } from '../utils/blogValidation';

interface LatestBlogsSectionProps {
  posts: BlogPost[];
  onSelectBlog: (post: BlogPost) => void;
  onViewAllBlogs: () => void;
  onOpenAdminCms?: () => void;
}

export function LatestBlogsSection({
  posts,
  onSelectBlog,
  onViewAllBlogs,
  onOpenAdminCms,
}: LatestBlogsSectionProps) {
  const [startIdx, setStartIdx] = useState(0);
  const [failedImg, setFailedImg] = useState<Record<string, boolean>>({});

  const visibleCount = Math.min(3, posts.length);
  const visiblePosts: BlogPost[] = [];
  for (let i = 0; i < visibleCount; i += 1) {
    visiblePosts.push(posts[(startIdx + i) % posts.length]);
  }

  useEffect(() => {
    if (posts.length > 0 && startIdx >= posts.length) {
      setStartIdx(0);
    }
  }, [posts.length, startIdx]);

  return (
    <section
      id="blogs"
      aria-labelledby="latest-blogs-heading"
      className="bg-[#F6F7F9] py-14 sm:py-16"
    >
      <div className="max-w-[1260px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8 px-1 sm:px-4 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h2
              id="latest-blogs-heading"
              className="font-display text-3xl sm:text-[36px] font-extrabold text-[#F92C2C] tracking-tight uppercase"
            >
              LATEST BLOGS
            </h2>
            <p className="mt-1.5 text-sm sm:text-base text-gray-800">
              Explore the latest insights and updates in our newest Shoolini University blogs!
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
            <a
              href="/blogs"
              onClick={(e) => {
                e.preventDefault();
                onViewAllBlogs();
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1B3C87] text-white text-xs sm:text-sm font-semibold hover:bg-[#142E6B] transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>View All Blogs</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </a>

            {onOpenAdminCms && (
              <a
                href="/admin/login"
                rel="nofollow"
                onClick={(e) => {
                  e.preventDefault();
                  onOpenAdminCms();
                }}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-white border border-gray-200 shadow-2xs text-xs sm:text-sm font-semibold text-[#1B3C87] hover:border-[#1B3C87] hover:bg-[#F8FAFF] transition-colors cursor-pointer whitespace-nowrap"
              >
                <Settings2 className="w-4 h-4 text-[#FC1846]" aria-hidden="true" />
                <span>Admin CMS</span>
              </a>
            )}
          </div>
        </div>

        {posts.length === 0 ? (
          <div className="bg-white rounded-xl border border-gray-200 p-8 text-center">
            <p className="text-sm text-gray-600">No articles published yet.</p>
          </div>
        ) : (
          <div className="relative flex items-center">
            {posts.length > 1 && (
              <button
                type="button"
                onClick={() => setStartIdx((prev) => (prev - 1 + posts.length) % posts.length)}
                aria-label="Previous blogs"
                className="hidden sm:flex shrink-0 w-9 h-9 items-center justify-center text-gray-500 hover:text-gray-900 transition-colors cursor-pointer mr-1"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5 flex-1">
              {visiblePosts.map((post) => {
                const canRenderImage = !failedImg[post.id] && isSafeBlogImageUrl(post.image);
                return (
                  <article
                    key={post.id}
                    className="bg-white rounded-xl shadow-[0_4px_18px_rgba(0,0,0,0.06)] border border-gray-100 p-3.5 sm:p-4 flex flex-row md:flex-col lg:flex-row gap-3.5 sm:gap-4 items-stretch"
                  >
                    <a
                      href={`/blogs/${post.id}`}
                      onClick={(e) => {
                        e.preventDefault();
                        onSelectBlog(post);
                      }}
                      className="w-24 sm:w-28 md:w-full lg:w-32 shrink-0 rounded-lg overflow-hidden bg-gray-100 block"
                    >
                      {canRenderImage ? (
                        <img
                          src={post.image}
                          alt={post.imageAlt || post.title}
                          width={800}
                          height={800}
                          loading="lazy"
                          decoding="async"
                          referrerPolicy="no-referrer"
                          onError={() => setFailedImg((p) => ({ ...p, [post.id]: true }))}
                          className="w-full h-full min-h-[120px] sm:min-h-[132px] md:h-36 md:min-h-0 lg:h-full lg:min-h-[140px] object-cover"
                        />
                      ) : (
                        <div className="w-full h-full min-h-[120px] sm:min-h-[132px] md:h-36 md:min-h-0 lg:h-full lg:min-h-[140px] bg-gradient-to-br from-[#FC1846]/15 to-[#020B26]/15 flex items-center justify-center text-xs font-semibold text-gray-600 p-2 text-center">
                          {post.category}
                        </div>
                      )}
                    </a>

                    <div className="flex flex-col justify-between flex-1 min-w-0">
                      <div>
                        <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-gray-500 mb-1">
                          <span className="text-[#FC1846] truncate">{post.category}</span>
                          <span className="shrink-0">{post.readTime}</span>
                        </div>
                        <h3 className="font-display text-sm sm:text-[15px] font-bold text-[#1A1A1A] leading-snug line-clamp-3">
                          <a
                            href={`/blogs/${post.id}`}
                            onClick={(e) => {
                              e.preventDefault();
                              onSelectBlog(post);
                            }}
                            className="hover:text-[#FC1846] transition-colors"
                          >
                            {post.title}
                          </a>
                        </h3>
                        <p className="mt-1.5 sm:mt-2 text-xs sm:text-[13px] text-gray-600 leading-relaxed line-clamp-3">
                          {post.excerpt}
                        </p>
                      </div>

                      <div className="mt-3 flex items-center justify-between gap-2">
                        <span className="text-[11px] text-gray-400 tabular-nums">
                          {post.publishedAt || post.updatedAt}
                        </span>
                        <a
                          href={`/blogs/${post.id}`}
                          onClick={(e) => {
                            e.preventDefault();
                            onSelectBlog(post);
                          }}
                          className="inline-flex items-center gap-1 text-xs sm:text-[13px] font-semibold text-[#0073E6] hover:text-[#0052A8] transition-colors cursor-pointer"
                        >
                          <span>Read More</span>
                          <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </a>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            {posts.length > 1 && (
              <button
                type="button"
                onClick={() => setStartIdx((prev) => (prev + 1) % posts.length)}
                aria-label="Next blogs"
                className="hidden sm:flex shrink-0 w-9 h-9 items-center justify-center text-gray-500 hover:text-gray-900 transition-colors cursor-pointer ml-1"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
            )}
          </div>
        )}

        {/* Mobile navigation arrows */}
        {posts.length > 1 && (
          <div className="flex sm:hidden justify-center gap-4 mt-5">
            <button
              type="button"
              onClick={() => setStartIdx((prev) => (prev - 1 + posts.length) % posts.length)}
              aria-label="Previous blogs"
              className="px-3 py-1.5 rounded-md bg-white border border-gray-200 text-gray-700"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setStartIdx((prev) => (prev + 1) % posts.length)}
              aria-label="Next blogs"
              className="px-3 py-1.5 rounded-md bg-white border border-gray-200 text-gray-700"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
