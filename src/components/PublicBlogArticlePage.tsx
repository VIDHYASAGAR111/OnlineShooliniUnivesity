import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Calendar,
  Check,
  Clock,
  Link2,
  List,
  Minus,
  Plus,
  Share2,
  User,
} from 'lucide-react';
import { type BlogPost } from '../data/universityData';
import { isSafeBlogImageUrl } from '../utils/blogValidation';
import { extractTocAndInjectIds } from '../utils/htmlSanitizer';
import { GlobalAdmissionForm } from './GlobalAdmissionForm';
import { RichBlogRenderer } from './RichBlogRenderer';

interface PublicBlogArticlePageProps {
  post: BlogPost | null;
  relatedPosts: BlogPost[];
  isPreview?: boolean;
  defaultCta?: {
    heading: string;
    description: string;
    buttonText: string;
  };
  onBackToBlogs: () => void;
  onNavigateHome: () => void;
  onSelectCategory: (slug: string) => void;
  onOpenBlog: (post: BlogPost) => void;
  onOpenApplyModal: (course?: string) => void;
  onBackToEditor?: () => void;
  onLeadSubmitted?: () => void;
}

export function PublicBlogArticlePage({
  post,
  relatedPosts,
  isPreview = false,
  defaultCta,
  onBackToBlogs,
  onNavigateHome,
  onSelectCategory,
  onOpenBlog,
  onOpenApplyModal,
  onBackToEditor,
  onLeadSubmitted,
}: PublicBlogArticlePageProps) {
  const [copiedLink, setCopiedLink] = useState(false);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [tocOpenMobile, setTocOpenMobile] = useState(false);

  const tocHeadings = useMemo(() => {
    if (!post) return [];
    const raw = post.contentHtml || post.content || (post.body || []).join('\n\n');
    return extractTocAndInjectIds(raw).headings;
  }, [post]);

  if (!post) {
    return (
      <div className="bg-[#F8FAFC] min-h-[65vh] flex items-center justify-center px-4 py-16">
        <div className="max-w-md w-full bg-white rounded-2xl border border-gray-200 p-8 text-center space-y-4">
          <p className="text-xs font-bold uppercase tracking-wider text-[#FC1846]">404</p>
          <h1 className="font-display text-2xl font-extrabold text-gray-900">
            Article Not Found
          </h1>
          <p className="text-sm text-gray-600 leading-relaxed">
            This blog article may have been moved, unpublished, or is not yet live.
          </p>
          <div className="pt-2 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={onBackToBlogs}
              className="px-4 py-2.5 rounded-lg bg-[#1B3C87] text-white text-sm font-semibold cursor-pointer"
            >
              Explore All Blogs
            </button>
            <button
              type="button"
              onClick={onNavigateHome}
              className="px-4 py-2.5 rounded-lg border border-gray-300 text-gray-700 text-sm font-semibold cursor-pointer"
            >
              Go to Home
            </button>
          </div>
        </div>
      </div>
    );
  }

  const shareUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/blogs/${post.id}`
      : `/blogs/${post.id}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  const scrollToHeading = (headingId: string) => {
    const el = document.getElementById(headingId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="bg-white pb-20 lg:pb-12">
      {/* Admin Draft / Scheduled Preview Banner */}
      {isPreview && (
        <div className="bg-amber-50 border-b border-amber-200 px-4 py-2.5">
          <div className="max-w-[1220px] mx-auto flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-amber-900">
            <span>
              Preview Mode ({post.status.replace('_', ' ').toUpperCase()}) — Not visible to public
              visitors unless published.
            </span>
            {onBackToEditor && (
              <button
                type="button"
                onClick={onBackToEditor}
                className="underline font-bold cursor-pointer"
              >
                Return to Blog Editor
              </button>
            )}
          </div>
        </div>
      )}

      <div className="max-w-[1220px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-10">
        {/* Back + Breadcrumbs */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <nav aria-label="Breadcrumb" className="text-xs font-medium text-gray-500 flex flex-wrap items-center gap-1.5">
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
                onBackToBlogs();
              }}
              className="hover:text-[#FC1846] cursor-pointer"
            >
              Blogs
            </a>
            <span aria-hidden="true">/</span>
            <a
              href={`/blogs/category/${encodeURIComponent(post.categorySlug || 'admissions-and-ugc-guides')}`}
              onClick={(e) => {
                e.preventDefault();
                onSelectCategory(post.categorySlug || 'admissions-and-ugc-guides');
              }}
              className="text-[#FC1846] font-semibold hover:underline cursor-pointer"
            >
              {post.category}
            </a>
          </nav>

          <a
            href="/blogs"
            onClick={(e) => {
              e.preventDefault();
              onBackToBlogs();
            }}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-600 hover:text-[#1B3C87] cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>All Shoolini Blogs</span>
          </a>
        </div>

        {/* Two-Column Article + Sticky Counseling Sidebar */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          {/* Main Article Column */}
          <article className="lg:col-span-8 min-w-0">
            <h1 className="font-display text-2xl sm:text-3xl lg:text-[36px] font-extrabold text-[#111827] leading-[1.18] tracking-tight">
              {post.title}
            </h1>

            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs sm:text-sm text-gray-600 pb-5 border-b border-gray-200 tabular-nums">
              <span className="inline-flex items-center gap-1.5 font-medium text-gray-900">
                <User className="w-4 h-4 text-[#FC1846]" />
                <span>{post.author}</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-gray-400" />
                <span>{post.publishedAt || post.updatedAt}</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-gray-400" />
                <span>{post.readTime}</span>
              </span>
            </div>

            {/* Featured Hero Image */}
            {isSafeBlogImageUrl(post.image) && (
              <div className="mt-6 rounded-2xl overflow-hidden bg-gray-100 border border-gray-200 aspect-[1200/628]">
                <img
                  src={post.image}
                  alt={post.imageAlt || post.title}
                  title={post.imageTitle || post.title}
                  width={1200}
                  height={628}
                  fetchPriority="high"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            )}

            {/* Mobile Collapsible Table of Contents */}
            {post.showToc !== false && tocHeadings.length > 0 && (
              <div className="mt-6 lg:hidden rounded-xl border border-gray-200 bg-[#F8FAFC] p-4">
                <button
                  type="button"
                  onClick={() => setTocOpenMobile((o) => !o)}
                  className="w-full flex items-center justify-between text-sm font-bold text-gray-900 cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2">
                    <List className="w-4 h-4 text-[#FC1846]" />
                    <span>Table of Contents ({tocHeadings.length})</span>
                  </span>
                  {tocOpenMobile ? <Minus className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                </button>
                {tocOpenMobile && (
                  <ul className="mt-3 space-y-1.5 border-t border-gray-200 pt-3">
                    {tocHeadings.map((h) => (
                      <li key={h.id} className={h.level === 3 ? 'pl-4' : h.level === 4 ? 'pl-8' : ''}>
                        <button
                          type="button"
                          onClick={() => {
                            scrollToHeading(h.id);
                            setTocOpenMobile(false);
                          }}
                          className="text-left text-xs font-medium text-[#1B3C87] hover:text-[#FC1846] cursor-pointer"
                        >
                          {h.text}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {/* Sanitized Rich Content + Embedded Interactive CTAs */}
            <div className="mt-7">
              <RichBlogRenderer
                post={post}
                defaultCta={defaultCta}
                onOpenApplyModal={(c) => onOpenApplyModal(c)}
                onLeadSubmitted={onLeadSubmitted}
              />
            </div>

            {/* Article FAQs Accordion */}
            {post.faqs && post.faqs.length > 0 && (
              <section className="mt-10 pt-8 border-t border-gray-200">
                <h2 className="font-display text-2xl font-extrabold text-[#0A4078] mb-5">
                  Frequently Asked Questions
                </h2>
                <div className="divide-y divide-gray-200 border-y border-gray-200">
                  {post.faqs.map((faq, idx) => {
                    const isOpen = openFaqIdx === idx;
                    return (
                      <div key={idx} className="py-1">
                        <button
                          type="button"
                          onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                          aria-expanded={isOpen}
                          className="w-full py-3.5 flex items-center justify-between gap-4 text-left cursor-pointer"
                        >
                          <span className="font-display text-sm sm:text-base font-bold text-gray-900">
                            {faq.question}
                          </span>
                          <span className="text-[#0A4078] shrink-0">
                            {isOpen ? <Minus className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                          </span>
                        </button>
                        {isOpen && (
                          <p className="pb-4 pr-6 text-sm text-gray-700 leading-relaxed">
                            {faq.answer}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Author Box */}
            <div className="mt-10 rounded-xl bg-[#F8FAFC] border border-gray-200 p-5 flex items-start gap-4">
              <img
                src={post.authorAvatar || '/icon-512x512.png'}
                alt={post.author}
                width={48}
                height={48}
                loading="lazy"
                decoding="async"
                onError={(e) => {
                  const img = e.currentTarget;
                  if (!img.src.endsWith('/icon-512x512.png')) {
                    img.src = '/icon-512x512.png';
                  }
                }}
                className="w-12 h-12 rounded-full object-cover border border-gray-200 shrink-0 bg-white"
              />
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-gray-400">
                  Written By
                </p>
                <h3 className="font-display text-base font-bold text-gray-900">{post.author}</h3>
                <p className="text-xs sm:text-sm text-gray-600 mt-1 leading-relaxed">
                  {post.authorBio ||
                    'Official Shoolini University Online Editorial Desk covering UGC-entitled online degrees, eligibility, scholarship opportunities, and placement career tracks.'}
                </p>
              </div>
            </div>

            {/* Bottom Conversion Banner */}
            <div className="mt-8 rounded-2xl bg-[#1B3C87] text-white p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-pink-300">
                  Next Intake Open
                </p>
                <h3 className="font-display text-xl font-extrabold mt-1">
                  {post.ctaConfig?.heading ||
                    defaultCta?.heading ||
                    'Explore Shoolini University Online Degrees'}
                </h3>
                <p className="text-sm text-blue-100 mt-1 max-w-lg">
                  {post.ctaConfig?.description ||
                    defaultCta?.description ||
                    'Get complete fee breakup, up to 30% merit scholarship details, and Pay After Placement counseling.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onOpenApplyModal(post.ctaConfig?.defaultCourse)}
                className="shoolini-gradient-btn text-white font-semibold text-sm px-6 py-3 rounded-lg inline-flex items-center gap-2 shrink-0 cursor-pointer shadow-md"
              >
                <span>{post.ctaConfig?.buttonText || 'Apply Now'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            {/* Off-Page Share & Keywords */}
            <div className="mt-8 pt-6 border-t border-gray-200 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-2 text-xs font-bold text-gray-700">
                <Share2 className="w-4 h-4 text-[#FC1846]" />
                <span>Share Article:</span>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md border border-gray-300 text-gray-700 hover:bg-gray-50 cursor-pointer"
                >
                  {copiedLink ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Copied URL</span>
                    </>
                  ) : (
                    <>
                      <Link2 className="w-3.5 h-3.5 text-[#1B3C87]" />
                      <span>Copy Link</span>
                    </>
                  )}
                </button>
                <a
                  href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 rounded-md bg-[#0A66C2] text-white"
                >
                  LinkedIn
                </a>
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(`${post.title} — ${shareUrl}`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 rounded-md bg-[#16A34A] text-white"
                >
                  WhatsApp
                </a>
              </div>
            </div>
          </article>

          {/* Right Sticky Sidebar (TOC + Admission Enquiry Form) */}
          <aside className="lg:col-span-4 space-y-6 lg:sticky lg:top-20">
            {post.showToc !== false && tocHeadings.length > 0 && (
              <div className="hidden lg:block rounded-2xl border border-gray-200 bg-[#F8FAFC] p-5">
                <div className="flex items-center gap-2 text-sm font-extrabold text-gray-900 mb-3">
                  <List className="w-4 h-4 text-[#FC1846]" />
                  <span>In This Article</span>
                </div>
                <ul className="space-y-2 border-l-2 border-gray-200 pl-3">
                  {tocHeadings.map((h) => (
                    <li key={h.id} className={h.level === 3 ? 'pl-3' : h.level === 4 ? 'pl-6' : ''}>
                      <button
                        type="button"
                        onClick={() => scrollToHeading(h.id)}
                        className="text-left text-xs font-medium text-gray-700 hover:text-[#FC1846] leading-snug cursor-pointer"
                      >
                        {h.text}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="rounded-2xl bg-white border border-gray-200 shadow-[0_8px_30px_rgba(0,0,0,0.06)] p-5">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#FC1846] mb-1">
                <BookOpen className="w-3.5 h-3.5" />
                <span>Free Counseling</span>
              </div>
              <h2 className="font-display text-lg font-extrabold text-[#111827]">
                Check Eligibility &amp; Fee Plan
              </h2>
              <p className="text-xs text-gray-600 mt-0.5 mb-3">
                Get Shoolini Online brochure &amp; scholarship call-back.
              </p>

              <GlobalAdmissionForm
                idPrefix="blog-sidebar-adm"
                source="blog_inline"
                compact
                selectedCourse={post.ctaConfig?.defaultCourse || ''}
                sourceContext={{
                  sourceType: 'blog',
                  sourcePage: `/blogs/${post.id}`,
                  sourceBlogTitle: post.title,
                  sourceBlogSlug: post.id,
                  formName: 'Blog Sidebar Admission Form',
                }}
                onSubmitted={() => onLeadSubmitted?.()}
              />
            </div>
          </aside>
        </div>

        {/* Related Articles */}
        {relatedPosts.length > 0 && (
          <section className="mt-14 pt-10 border-t border-gray-200">
            <h2 className="font-display text-2xl font-extrabold text-[#111827] mb-6">
              Related Articles
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {relatedPosts.slice(0, 3).map((rel) => (
                <article
                  key={rel.id}
                  className="bg-white rounded-xl border border-gray-200 overflow-hidden hover:shadow-md transition-shadow flex flex-col justify-between"
                >
                  <div>
                    <a
                      href={`/blogs/${rel.id}`}
                      onClick={(e) => {
                        e.preventDefault();
                        onOpenBlog(rel);
                      }}
                      className="block h-40 bg-gray-100 overflow-hidden"
                    >
                      {isSafeBlogImageUrl(rel.image) && (
                        <img
                          src={rel.image}
                          alt={rel.imageAlt || rel.title}
                          width={800}
                          height={800}
                          loading="lazy"
                          decoding="async"
                          className="w-full h-full object-cover"
                        />
                      )}
                    </a>
                    <div className="p-4">
                      <p className="text-xs font-semibold text-[#FC1846]">{rel.category}</p>
                      <h3 className="mt-1 font-display text-base font-bold text-gray-900 line-clamp-2">
                        <a
                          href={`/blogs/${rel.id}`}
                          onClick={(e) => {
                            e.preventDefault();
                            onOpenBlog(rel);
                          }}
                          className="hover:text-[#FC1846]"
                        >
                          {rel.title}
                        </a>
                      </h3>
                    </div>
                  </div>
                  <div className="px-4 pb-4">
                    <a
                      href={`/blogs/${rel.id}`}
                      onClick={(e) => {
                        e.preventDefault();
                        onOpenBlog(rel);
                      }}
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#1B3C87]"
                    >
                      <span>Read Article</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Mobile Sticky Bottom Apply CTA Bar */}
      <div className="fixed bottom-0 inset-x-0 z-30 lg:hidden bg-white/95 backdrop-blur-xs border-t border-gray-200 px-4 py-2.5 flex items-center justify-between gap-3 shadow-[0_-4px_18px_rgba(0,0,0,0.08)]">
        <div className="min-w-0">
          <p className="text-xs font-extrabold text-gray-900 truncate">
            Shoolini University Online
          </p>
          <p className="text-[11px] text-gray-500 truncate">Up to 30% Scholarship · Pay After Placement</p>
        </div>
        <button
          type="button"
          onClick={() => onOpenApplyModal(post.ctaConfig?.defaultCourse)}
          className="shoolini-gradient-btn text-white text-xs font-bold px-4 py-2.5 rounded-lg shrink-0 cursor-pointer"
        >
          Apply Now
        </button>
      </div>
    </div>
  );
}
