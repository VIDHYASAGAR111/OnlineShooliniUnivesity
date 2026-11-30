import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Eye,
  FileText,
  Folder,
  Heading,
  HelpCircle,
  Hourglass,
  Image as ImageIcon,
  ImagePlus,
  Link2,
  ListOrdered,
  PenTool,
  Plus,
  Save,
  Search,
  Tag,
  Trash2,
  UploadCloud,
  UserCheck,
  X,
  Zap,
} from 'lucide-react';
import {
  type BlogAuthor,
  type BlogCategory,
  type BlogFaqItem,
  type BlogPost,
  type BlogStatus,
  COURSES,
  type MediaItem,
  WEBSITE_ID,
} from '../../data/universityData';
import {
  checkBlogSlugApi,
  fetchMediaLibraryApi,
  saveAuthorApi,
  saveBlogPostApi,
  saveCategoryApi,
  uploadBlogImageApi,
} from '../../utils/blogApi';
import {
  computeOnPageSeoAudit,
  isSafeBlogImageUrl,
  slugifyBlogTitle,
} from '../../utils/blogValidation';
import { extractTocAndInjectIds, legacyMarkdownToHtml } from '../../utils/htmlSanitizer';
import { PublicBlogArticlePage } from '../PublicBlogArticlePage';
import { RichTextEditor } from './RichTextEditor';

interface AdminBlogEditorPageProps {
  token: string;
  initialPost: BlogPost | null;
  categories: BlogCategory[];
  authors: BlogAuthor[];
  onCategoriesUpdated: (cats: BlogCategory[]) => void;
  onAuthorsUpdated?: (authors: BlogAuthor[]) => void;
  onLeadSubmitted?: () => void;
  onSaved: (post: BlogPost, allPosts: BlogPost[]) => void;
  onBack: () => void;
}

const STATUS_OPTIONS: Array<{ value: BlogStatus; label: string }> = [
  { value: 'draft', label: 'Draft' },
  { value: 'pending_review', label: 'Pending' },
  { value: 'published', label: 'Published' },
  { value: 'scheduled', label: 'Scheduled' },
];

export function AdminBlogEditorPage({
  token,
  initialPost,
  categories,
  authors,
  onCategoriesUpdated,
  onAuthorsUpdated,
  onLeadSubmitted,
  onSaved,
  onBack,
}: AdminBlogEditorPageProps) {
  const isEdit = Boolean(initialPost);

  const [title, setTitle] = useState(initialPost?.title || '');
  const [slug, setSlug] = useState(initialPost?.id || '');
  const [slugTouched, setSlugTouched] = useState(Boolean(initialPost));
  const [slugAvailable, setSlugAvailable] = useState<boolean | null>(null);

  const [excerpt, setExcerpt] = useState(initialPost?.excerpt || '');
  const [contentHtml, setContentHtml] = useState(
    initialPost
      ? initialPost.contentHtml || legacyMarkdownToHtml(initialPost.content)
      : ''
  );

  const [image, setImage] = useState(initialPost?.image || '');
  const [imageAlt, setImageAlt] = useState(initialPost?.imageAlt || '');
  const [imageTitle, setImageTitle] = useState(initialPost?.imageTitle || '');

  const [selectedCategorySlugs, setSelectedCategorySlugs] = useState<string[]>(() =>
    initialPost?.categorySlug ? [initialPost.categorySlug] : []
  );
  const [tags, setTags] = useState<string[]>(initialPost?.tags || []);
  const [tagDraft, setTagDraft] = useState('');
  const [authorId, setAuthorId] = useState(initialPost?.authorId || '');

  const [status, setStatus] = useState<BlogStatus>(initialPost?.status || 'draft');
  const [scheduledAt, setScheduledAt] = useState(
    initialPost?.scheduledAt ? initialPost.scheduledAt.slice(0, 16) : ''
  );
  const [showToc, setShowToc] = useState(initialPost?.showToc !== false);

  const [focusKeyword, setFocusKeyword] = useState(initialPost?.focusKeyword || '');
  const [primaryKeyword, setPrimaryKeyword] = useState(initialPost?.primaryKeyword || '');
  const [seoTitle, setSeoTitle] = useState(initialPost?.seoTitle || '');
  const [metaDescription, setMetaDescription] = useState(initialPost?.metaDescription || '');
  const [canonicalUrl, setCanonicalUrl] = useState(initialPost?.canonicalUrl || '');
  const [canonicalTouched, setCanonicalTouched] = useState(Boolean(initialPost?.canonicalUrl));
  const [robots, setRobots] = useState<'index, follow' | 'noindex, follow' | 'noindex, nofollow'>(
    initialPost?.robots || 'index, follow'
  );
  const [ogTitle, setOgTitle] = useState(initialPost?.ogTitle || '');
  const [ogDescription, setOgDescription] = useState(initialPost?.ogDescription || '');
  const [ogImage, setOgImage] = useState(initialPost?.ogImage || '');
  const [techSeoOpen, setTechSeoOpen] = useState(false);

  const [faqs, setFaqs] = useState<BlogFaqItem[]>(initialPost?.faqs || []);
  const [ctaHeading, setCtaHeading] = useState(initialPost?.ctaConfig?.heading || '');
  const [ctaDescription, setCtaDescription] = useState(initialPost?.ctaConfig?.description || '');
  const [ctaButtonText, setCtaButtonText] = useState(initialPost?.ctaConfig?.buttonText || '');
  const [ctaCourse, setCtaCourse] = useState(initialPost?.ctaConfig?.defaultCourse || '');

  const [saving, setSaving] = useState(false);
  const [lastSavedStatus, setLastSavedStatus] = useState<BlogStatus | null>(
    initialPost ? initialPost.status : null
  );
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [previewOpen, setPreviewOpen] = useState(false);

  // Quick category creator
  const [quickCatOpen, setQuickCatOpen] = useState(false);
  const [quickCatName, setQuickCatName] = useState('');
  const [quickCatBusy, setQuickCatBusy] = useState(false);

  // Quick author creator
  const [quickAuthorOpen, setQuickAuthorOpen] = useState(false);
  const [quickAuthorName, setQuickAuthorName] = useState('');
  const [quickAuthorRole, setQuickAuthorRole] = useState('');
  const [quickAuthorBusy, setQuickAuthorBusy] = useState(false);

  // Featured dropzone & Media Picker
  const [dragActive, setDragActive] = useState(false);
  const [uploadingImg, setUploadingImg] = useState(false);
  const [mediaModalOpen, setMediaModalOpen] = useState(false);
  const [mediaItems, setMediaItems] = useState<MediaItem[]>([]);
  const [mediaCallback, setMediaCallback] = useState<((url: string, alt: string) => void) | null>(
    null
  );

  const fileRef = useRef<HTMLInputElement | null>(null);
  const faqSectionRef = useRef<HTMLDivElement | null>(null);
  const scheduleInputRef = useRef<HTMLInputElement | null>(null);

  // Check slug availability debounced
  useEffect(() => {
    const cleanSlug = slug.trim().toLowerCase();
    if (!cleanSlug || cleanSlug.length < 4) {
      setSlugAvailable(null);
      return;
    }
    const timer = window.setTimeout(() => {
      checkBlogSlugApi(token, cleanSlug, initialPost?.dbId).then((avail) => {
        setSlugAvailable(avail);
      });
    }, 350);
    return () => window.clearTimeout(timer);
  }, [slug, token, initialPost?.dbId]);

  const primaryCategorySlug = selectedCategorySlugs[0] || categories[0]?.slug || 'admissions-and-ugc-guides';
  const selectedCategoryObj =
    categories.find((c) => c.slug === primaryCategorySlug) || categories[0];
  const selectedAuthorObj =
    authors.find((a) => a.id === authorId) || authors[0];

  const tocPreview = useMemo(() => extractTocAndInjectIds(contentHtml).headings, [contentHtml]);

  const seoAudit = useMemo(
    () =>
      computeOnPageSeoAudit({
        id: slug,
        title,
        seoTitle: seoTitle || title,
        metaDescription: metaDescription || excerpt,
        focusKeyword,
        primaryKeyword: primaryKeyword || focusKeyword,
        image,
        imageAlt: imageAlt || title,
        canonicalUrl: canonicalUrl || `/blogs/${slug}`,
        contentHtml,
      }),
    [
      slug,
      title,
      seoTitle,
      metaDescription,
      excerpt,
      focusKeyword,
      primaryKeyword,
      image,
      imageAlt,
      canonicalUrl,
      contentHtml,
    ]
  );

  const addTagFromInput = (raw: string) => {
    const pieces = raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (pieces.length === 0) return;
    setTags((prev) => {
      const next = [...prev];
      for (const p of pieces) {
        if (!next.some((existing) => existing.toLowerCase() === p.toLowerCase()) && next.length < 10) {
          next.push(p.slice(0, 40));
        }
      }
      return next;
    });
  };

  const toggleCategorySlug = (catSlug: string) => {
    setSelectedCategorySlugs((prev) =>
      prev.includes(catSlug) ? prev.filter((s) => s !== catSlug) : [...prev, catSlug]
    );
  };

  const buildDraftBlogObject = (targetStatus: BlogStatus): BlogPost => {
    const today = new Date().toISOString().slice(0, 10);
    return {
      dbId: initialPost?.dbId,
      websiteId: WEBSITE_ID,
      id: slug || slugifyBlogTitle(title) || 'preview-blog',
      title: title || 'Untitled Blog Article',
      excerpt,
      image,
      imageAlt: imageAlt || title,
      imageTitle: imageTitle || title,
      category: selectedCategoryObj?.name || 'Admissions & UGC Guides',
      categorySlug: selectedCategoryObj?.slug || 'admissions-and-ugc-guides',
      tags,
      readTime: `${Math.max(1, Math.ceil(seoAudit.wordCount / 180))} min read`,
      author: selectedAuthorObj?.name || 'Shoolini University Online Editorial',
      authorId: selectedAuthorObj?.id,
      authorBio: selectedAuthorObj?.bio,
      authorAvatar: selectedAuthorObj?.avatarUrl,
      status: targetStatus,
      scheduledAt:
        targetStatus === 'scheduled' && scheduledAt
          ? new Date(scheduledAt).toISOString()
          : undefined,
      publishedAt: initialPost?.publishedAt || today,
      createdAt: initialPost?.createdAt || today,
      updatedAt: today,
      seoTitle: seoTitle || title,
      metaDescription: metaDescription || excerpt,
      focusKeyword,
      primaryKeyword: primaryKeyword || focusKeyword,
      canonicalUrl: canonicalUrl || `/blogs/${slug}`,
      ogTitle: ogTitle || seoTitle || title,
      ogDescription: ogDescription || metaDescription || excerpt,
      ogImage: ogImage || image,
      keywords: [focusKeyword, primaryKeyword, ...tags].filter(Boolean),
      robots,
      content: contentHtml,
      contentHtml,
      body: [],
      faqs,
      showToc,
      ctaConfig:
        ctaHeading || ctaDescription || ctaButtonText || ctaCourse
          ? {
              heading: ctaHeading,
              description: ctaDescription,
              buttonText: ctaButtonText,
              defaultCourse: ctaCourse,
            }
          : undefined,
    };
  };

  const handleSave = async (targetStatus: BlogStatus) => {
    if (saving) return;
    setError('');
    setSuccessMsg('');

    if (targetStatus === 'scheduled' && !scheduledAt) {
      setStatus('scheduled');
      setError('Please pick a scheduled date and time in the Publish Settings card.');
      window.setTimeout(() => scheduleInputRef.current?.focus(), 60);
      return;
    }

    setSaving(true);

    // Preserve extra selected categories cleanly as secondary keywords if multiple checkboxes selected
    const extraCatNames = selectedCategorySlugs
      .slice(1)
      .map((s) => categories.find((c) => c.slug === s)?.name)
      .filter((n): n is string => Boolean(n));

    const payload = {
      dbId: initialPost?.dbId,
      id: slug,
      slug,
      title,
      excerpt,
      content: contentHtml,
      contentHtml,
      featured_image_url: image,
      imageAlt: imageAlt || title,
      imageTitle: imageTitle || title,
      category: selectedCategoryObj?.name || 'Admissions & UGC Guides',
      categorySlug: selectedCategoryObj?.slug || 'admissions-and-ugc-guides',
      tags,
      keywords: [focusKeyword, primaryKeyword, ...extraCatNames, ...tags].filter(Boolean),
      author: selectedAuthorObj?.name || 'Shoolini University Online Editorial',
      authorId: selectedAuthorObj?.id,
      status: targetStatus,
      scheduledAt: targetStatus === 'scheduled' ? new Date(scheduledAt).toISOString() : undefined,
      seoTitle: seoTitle || title,
      metaDescription: metaDescription || excerpt,
      focusKeyword,
      primaryKeyword: primaryKeyword || focusKeyword,
      canonicalUrl: canonicalUrl || `/blogs/${slug}`,
      ogTitle: ogTitle || seoTitle || title,
      ogDescription: ogDescription || metaDescription || excerpt,
      ogImage: ogImage || image,
      robots,
      faqs,
      showToc,
      ctaConfig:
        ctaHeading || ctaDescription || ctaButtonText || ctaCourse
          ? {
              heading: ctaHeading,
              description: ctaDescription,
              buttonText: ctaButtonText,
              defaultCourse: ctaCourse,
            }
          : undefined,
    };

    const res = await saveBlogPostApi(
      isEdit ? 'edit' : 'create',
      token,
      payload,
      initialPost?.dbId || initialPost?.id
    );
    setSaving(false);

    if (!res.ok) {
      setError(res.error);
      return;
    }

    setStatus(res.post.status);
    setLastSavedStatus(res.post.status);
    setSuccessMsg(
      targetStatus === 'published'
        ? 'Article published live & sitemap.xml updated.'
        : `Saved article as "${targetStatus.replace('_', ' ')}".`
    );
    onSaved(res.post, res.posts);
  };

  const handleUploadFile = async (file: File) => {
    setError('');
    setUploadingImg(true);
    const res = await uploadBlogImageApi(token, file, imageAlt || title);
    setUploadingImg(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setImage(res.url);
    setSuccessMsg('Featured image uploaded to Supabase Storage.');
  };

  const openMediaPicker = async (cb: (url: string, alt: string) => void) => {
    setMediaCallback(() => cb);
    setMediaModalOpen(true);
    const res = await fetchMediaLibraryApi(token);
    if (res.ok) setMediaItems(res.items);
  };

  const handleQuickCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickCatName.trim() || quickCatBusy) return;
    setQuickCatBusy(true);
    setError('');
    const res = await saveCategoryApi(token, { name: quickCatName.trim() });
    setQuickCatBusy(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    onCategoriesUpdated(res.categories);
    const newest = res.categories[res.categories.length - 1];
    if (newest) {
      setSelectedCategorySlugs((prev) =>
        prev.includes(newest.slug) ? prev : [...prev, newest.slug]
      );
    }
    setQuickCatName('');
    setQuickCatOpen(false);
  };

  const handleQuickCreateAuthor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickAuthorName.trim() || quickAuthorBusy) return;
    setQuickAuthorBusy(true);
    setError('');
    const res = await saveAuthorApi(token, {
      name: quickAuthorName.trim(),
      roleTitle: quickAuthorRole.trim() || 'Academic Contributor',
      bio: `${quickAuthorName.trim()} writes degree guidance and admission articles for Shoolini University Online.`,
    });
    setQuickAuthorBusy(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    onAuthorsUpdated?.(res.authors);
    const newest = res.authors[res.authors.length - 1];
    if (newest) setAuthorId(newest.id);
    setQuickAuthorName('');
    setQuickAuthorRole('');
    setQuickAuthorOpen(false);
  };

  const handleFaqBlockTrigger = () => {
    if (faqs.length === 0) {
      setFaqs([{ question: '', answer: '' }]);
    }
    faqSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const effectiveMetaTitleLen = seoTitle.length;
  const effectiveMetaDescLen = metaDescription.length;
  const metaTitlePct = Math.min(100, Math.round((effectiveMetaTitleLen / 60) * 100));
  const metaDescPct = Math.min(100, Math.round((effectiveMetaDescLen / 250) * 100));

  const saveStateText = saving
    ? 'Saving...'
    : lastSavedStatus
      ? `Saved · ${lastSavedStatus.replace('_', ' ')}`
      : 'Not saved yet';

  return (
    <div className="pb-14">
      {/* Editor Sticky Sub-Bar matching Screenshots 1–5 */}
      <div className="sticky top-14 lg:top-16 z-20 bg-[#F4F6F9]/95 backdrop-blur-xs border-b border-gray-200 px-4 sm:px-6 lg:px-8 py-3">
        <div className="max-w-[1440px] mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-gray-600 hover:text-gray-900 cursor-pointer whitespace-nowrap"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>All Blogs</span>
            </button>
            <span className="text-xs sm:text-sm text-gray-400 font-normal">{saveStateText}</span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSave('draft')}
              className="px-3.5 py-2 rounded-lg border border-gray-200 bg-white hover:bg-gray-50 text-xs sm:text-sm font-semibold text-gray-800 inline-flex items-center gap-1.5 cursor-pointer shadow-2xs disabled:opacity-60 whitespace-nowrap"
            >
              <FileText className="w-4 h-4 text-gray-700" />
              <span>Save Draft</span>
            </button>

            <button
              type="button"
              disabled={saving}
              onClick={() => handleSave('pending_review')}
              className="px-3.5 py-2 rounded-lg border border-[#F59E0B] bg-white hover:bg-amber-50 text-xs sm:text-sm font-semibold text-[#D97706] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60 whitespace-nowrap"
            >
              <Hourglass className="w-4 h-4 text-[#D97706]" />
              <span>Submit for Review</span>
            </button>

            <button
              type="button"
              disabled={saving}
              onClick={() => handleSave(status === 'scheduled' ? 'scheduled' : 'published')}
              className="px-4 py-2 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer shadow-xs disabled:opacity-60 whitespace-nowrap"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'Saving...' : status === 'scheduled' ? 'Schedule' : 'Publish'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Content Container */}
      <div className="px-4 sm:px-6 lg:px-8 pt-6 max-w-[1440px] mx-auto space-y-5">
        {error && (
          <div
            role="alert"
            className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700 flex items-center gap-2"
          >
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {successMsg && (
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-800 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* 2-Column Editor Grid */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Left Column (8 cols) */}
          <div className="xl:col-span-8 space-y-5">
            {/* Card 1: Blog Title & Excerpt */}
            <section className="bg-white rounded-xl border border-gray-200 shadow-2xs overflow-hidden">
              <div className="px-5 py-3.5 border-b border-gray-100 flex items-center gap-2">
                <Heading className="w-4 h-4 text-[#DC2626] shrink-0" />
                <h2 className="font-display text-sm font-bold text-gray-900">
                  Blog Title &amp; Excerpt
                </h2>
              </div>

              <div className="p-5 space-y-4">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-bold text-gray-800">
                      Blog Title (H1) <span className="text-[#DC2626]">*</span>
                    </label>
                    <span
                      className={`text-xs font-semibold tabular-nums ${
                        title.length > 70 ? 'text-[#DC2626]' : 'text-amber-600'
                      }`}
                    >
                      {title.length}/70
                    </span>
                  </div>
                  <input
                    type="text"
                    maxLength={150}
                    value={title}
                    onChange={(e) => {
                      const next = e.target.value;
                      setTitle(next);
                      const autoSlug = slugifyBlogTitle(next);
                      if (!slugTouched) {
                        setSlug(autoSlug);
                        if (!canonicalTouched) setCanonicalUrl(`/blogs/${autoSlug}`);
                      }
                      if (!seoTitle) setSeoTitle(next.slice(0, 60));
                    }}
                    placeholder="Enter blog title (displays as H1 on page)"
                    className="w-full border border-gray-200 rounded-lg px-3.5 py-2.5 text-sm font-medium text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#DC2626]"
                  />
                  <p className="text-xs text-gray-500 mt-1.5">
                    This will be rendered as the main <strong className="text-gray-800">H1</strong>{' '}
                    heading on the blog page.
                  </p>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-bold text-gray-800">
                      Short Description / Excerpt <span className="text-[#DC2626]">*</span>
                    </label>
                    <span
                      className={`text-xs font-semibold tabular-nums ${
                        excerpt.length > 250 ? 'text-[#DC2626]' : 'text-amber-600'
                      }`}
                    >
                      {excerpt.length}/250
                    </span>
                  </div>
                  <textarea
                    rows={3}
                    maxLength={340}
                    value={excerpt}
                    onChange={(e) => setExcerpt(e.target.value)}
                    placeholder="A brief summary shown in blog listing and meta description..."
                    className="w-full border border-gray-200 rounded-lg px-3.5 py-2.5 text-sm text-gray-800 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#DC2626]"
                  />
                </div>
              </div>
            </section>

            {/* Card 2: Feature Image */}
            <section className="bg-white rounded-xl border border-gray-200 shadow-2xs overflow-hidden">
              <div className="px-5 py-3.5 border-b border-gray-100 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ImageIcon className="w-4 h-4 text-[#DC2626] shrink-0" />
                  <h2 className="font-display text-sm font-bold text-gray-900">Feature Image</h2>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    openMediaPicker((url, alt) => {
                      setImage(url);
                      if (!imageAlt && alt) setImageAlt(alt);
                    })
                  }
                  className="text-xs font-semibold text-gray-600 hover:text-[#DC2626] inline-flex items-center gap-1 cursor-pointer"
                >
                  <ImagePlus className="w-3.5 h-3.5" />
                  <span>Media Library</span>
                </button>
              </div>

              <div className="p-5 space-y-4">
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragActive(true);
                  }}
                  onDragLeave={() => setDragActive(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragActive(false);
                    const f = e.dataTransfer.files?.[0];
                    if (f) handleUploadFile(f);
                  }}
                  className={`border-2 border-dashed rounded-xl p-6 text-center transition-colors ${
                    dragActive ? 'border-[#DC2626] bg-[#FFF4F5]' : 'border-gray-200 bg-white'
                  }`}
                >
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      e.target.value = '';
                      if (f) handleUploadFile(f);
                    }}
                  />

                  {isSafeBlogImageUrl(image) ? (
                    <div className="space-y-3">
                      <img
                        src={image}
                        alt={imageAlt || 'Featured image preview'}
                        className="w-full max-h-56 object-cover rounded-lg border border-gray-200"
                      />
                      <div className="flex flex-wrap items-center justify-center gap-2 text-xs">
                        <button
                          type="button"
                          disabled={uploadingImg}
                          onClick={() => fileRef.current?.click()}
                          className="px-3 py-1.5 rounded-lg border border-gray-200 bg-white hover:bg-gray-50 font-semibold text-gray-800 cursor-pointer"
                        >
                          {uploadingImg ? 'Uploading...' : 'Replace Image'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setImage('')}
                          className="px-3 py-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 font-semibold cursor-pointer"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="py-3 space-y-1.5">
                      <UploadCloud className="w-10 h-10 text-gray-300 mx-auto" />
                      <p className="text-sm text-gray-600 font-medium">
                        {uploadingImg ? (
                          <span>Uploading image to Supabase Storage...</span>
                        ) : (
                          <>
                            Drag &amp; drop image or{' '}
                            <button
                              type="button"
                              onClick={() => fileRef.current?.click()}
                              className="text-[#DC2626] font-semibold hover:underline cursor-pointer"
                            >
                              browse
                            </button>
                          </>
                        )}
                      </p>
                      <p className="text-xs text-gray-400">
                        JPG, WebP · Max 5MB · Recommended 1200×628px
                      </p>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-gray-800 mb-1.5">
                      Image Alt Text <span className="text-[#DC2626]">*</span>
                    </label>
                    <input
                      type="text"
                      placeholder="Describe the image for SEO & accessibility"
                      value={imageAlt}
                      onChange={(e) => setImageAlt(e.target.value)}
                      className="w-full border border-gray-200 rounded-lg px-3 py-2 text-xs sm:text-sm text-gray-800 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#DC2626]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-800 mb-1.5">
                      Image Title <span className="font-normal text-gray-400">(Optional)</span>
                    </label>
                    <input
                      type="text"
                      placeholder="Image title attribute"
                      value={imageTitle}
                      onChange={(e) => setImageTitle(e.target.value)}
                      className="w-full border border-gray-200 rounded-lg px-3 py-2 text-xs sm:text-sm text-gray-800 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#DC2626]"
                    />
                  </div>
                </div>
              </div>
            </section>

            {/* Card 3: Blog Content */}
            <section className="bg-white rounded-xl border border-gray-200 shadow-2xs overflow-hidden">
              <div className="px-5 py-3.5 border-b border-gray-100 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <PenTool className="w-4 h-4 text-[#DC2626] shrink-0" />
                  <h2 className="font-display text-sm font-bold text-gray-900">Blog Content</h2>
                </div>
                <span className="text-xs text-gray-500 tabular-nums font-medium">
                  {tocPreview.length} headings
                </span>
              </div>

              <div className="p-4 sm:p-5">
                <RichTextEditor
                  valueHtml={contentHtml}
                  onChange={setContentHtml}
                  onRequestInsertImage={(cb) => openMediaPicker(cb)}
                  onRequestFaqBlock={handleFaqBlockTrigger}
                  onRequestPreview={() => setPreviewOpen(true)}
                />
              </div>
            </section>

            {/* Card 4: FAQ Schema Builder */}
            <section
              ref={faqSectionRef}
              className="bg-white rounded-xl border border-gray-200 shadow-2xs overflow-hidden"
            >
              <div className="px-5 py-3.5 border-b border-gray-100 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <HelpCircle className="w-4 h-4 text-[#DC2626] shrink-0" />
                  <div>
                    <h2 className="font-display text-sm font-bold text-gray-900">
                      Article FAQ Builder (+ JSON-LD Schema)
                    </h2>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setFaqs((prev) => [...prev, { question: '', answer: '' }])}
                  className="px-3 py-1.5 rounded-lg bg-[#0B1D3D] hover:bg-[#142E6B] text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add FAQ</span>
                </button>
              </div>

              <div className="p-5 space-y-3">
                {faqs.length === 0 ? (
                  <p className="text-xs text-gray-500">
                    No FAQs added yet. Click &ldquo;+ Add FAQ&rdquo; or use the editor&apos;s{' '}
                    <strong>FAQ Block</strong> button to add structured FAQ accordions.
                  </p>
                ) : (
                  faqs.map((item, idx) => (
                    <div
                      key={idx}
                      className="p-3.5 rounded-lg border border-gray-200 bg-[#F8FAFC] space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-gray-600">FAQ #{idx + 1}</span>
                        <button
                          type="button"
                          onClick={() => setFaqs((prev) => prev.filter((_, i) => i !== idx))}
                          className="text-red-600 hover:bg-red-50 p-1 rounded cursor-pointer"
                          aria-label={`Remove FAQ ${idx + 1}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <input
                        type="text"
                        placeholder="Question..."
                        value={item.question}
                        onChange={(e) =>
                          setFaqs((prev) =>
                            prev.map((q, i) => (i === idx ? { ...q, question: e.target.value } : q))
                          )
                        }
                        className="w-full bg-white border border-gray-200 rounded-md px-3 py-2 text-xs sm:text-sm"
                      />
                      <textarea
                        rows={2}
                        placeholder="Detailed answer..."
                        value={item.answer}
                        onChange={(e) =>
                          setFaqs((prev) =>
                            prev.map((q, i) => (i === idx ? { ...q, answer: e.target.value } : q))
                          )
                        }
                        className="w-full bg-white border border-gray-200 rounded-md px-3 py-2 text-xs sm:text-sm"
                      />
                    </div>
                  ))
                )}
              </div>
            </section>

            {/* Card 5: Embedded Apply Form & CTA Settings */}
            <section className="bg-white rounded-xl border border-gray-200 shadow-2xs overflow-hidden">
              <div className="px-5 py-3.5 border-b border-gray-100 flex items-center gap-2">
                <FileText className="w-4 h-4 text-[#DC2626] shrink-0" />
                <h2 className="font-display text-sm font-bold text-gray-900">
                  Embedded Apply Form &amp; Lead Capture Settings
                </h2>
              </div>

              <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  placeholder="Form Heading (e.g. MBA or Apply for Shoolini Online)"
                  value={ctaHeading}
                  onChange={(e) => setCtaHeading(e.target.value)}
                  className="border border-gray-200 rounded-lg px-3 py-2 text-xs sm:text-sm"
                />
                <select
                  value={ctaCourse}
                  onChange={(e) => setCtaCourse(e.target.value)}
                  className="border border-gray-200 rounded-lg px-3 py-2 text-xs sm:text-sm bg-white"
                >
                  <option value="">Default Program Selection (Any)</option>
                  {COURSES.map((c) => (
                    <option key={c.id} value={c.acronym}>
                      Preselect {c.acronym} — {c.title}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  placeholder="Button Text (default: Apply Now)"
                  value={ctaButtonText}
                  onChange={(e) => setCtaButtonText(e.target.value)}
                  className="border border-gray-200 rounded-lg px-3 py-2 text-xs sm:text-sm"
                />
                <input
                  type="text"
                  placeholder="Form Subtitle (optional override)"
                  value={ctaDescription}
                  onChange={(e) => setCtaDescription(e.target.value)}
                  className="border border-gray-200 rounded-lg px-3 py-2 text-xs sm:text-sm"
                />
              </div>
            </section>
          </div>

          {/* Right Sidebar Column (4 cols) */}
          <div className="xl:col-span-4 space-y-5">
            {/* Card 1: SEO & Meta */}
            <section className="bg-white rounded-xl border border-gray-200 shadow-2xs overflow-hidden">
              <div className="px-5 py-3.5 border-b border-gray-100 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Search className="w-4 h-4 text-[#DC2626] shrink-0" />
                  <h2 className="font-display text-sm font-bold text-gray-900">SEO &amp; Meta</h2>
                </div>
                <span
                  className={`text-xs font-bold tabular-nums ${
                    seoAudit.score >= 75 ? 'text-emerald-700' : 'text-amber-600'
                  }`}
                >
                  {seoAudit.score}% SEO
                </span>
              </div>

              <div className="p-5 space-y-4">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-bold text-gray-800">
                      Meta Title <span className="text-[#DC2626]">*</span>
                    </label>
                    <span
                      className={`text-xs font-semibold tabular-nums ${
                        effectiveMetaTitleLen > 60 ? 'text-[#DC2626]' : 'text-amber-600'
                      }`}
                    >
                      {effectiveMetaTitleLen}/60
                    </span>
                  </div>
                  <input
                    type="text"
                    maxLength={90}
                    value={seoTitle}
                    onChange={(e) => setSeoTitle(e.target.value)}
                    placeholder="SEO title (60 chars ideal)"
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-xs sm:text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#DC2626]"
                  />
                  <div className="mt-2 h-1 w-full bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all ${
                        effectiveMetaTitleLen > 65
                          ? 'bg-[#DC2626]'
                          : effectiveMetaTitleLen >= 30
                            ? 'bg-emerald-500'
                            : 'bg-amber-500'
                      }`}
                      style={{ width: `${metaTitlePct}%` }}
                    />
                  </div>
                  <p className="text-xs text-gray-500 mt-1">
                    60 characters ideal for Google display.
                  </p>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-bold text-gray-800">
                      Meta Description <span className="text-[#DC2626]">*</span>
                    </label>
                    <span
                      className={`text-xs font-semibold tabular-nums ${
                        effectiveMetaDescLen > 250 ? 'text-[#DC2626]' : 'text-amber-600'
                      }`}
                    >
                      {effectiveMetaDescLen}/250
                    </span>
                  </div>
                  <textarea
                    rows={3}
                    maxLength={280}
                    value={metaDescription}
                    onChange={(e) => setMetaDescription(e.target.value)}
                    placeholder="200–250 chars. Used in search results & blog listing."
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-xs sm:text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#DC2626]"
                  />
                  <div className="mt-2 h-1 w-full bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all ${
                        effectiveMetaDescLen > 250
                          ? 'bg-[#DC2626]'
                          : effectiveMetaDescLen >= 110
                            ? 'bg-emerald-500'
                            : 'bg-amber-500'
                      }`}
                      style={{ width: `${metaDescPct}%` }}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-800 mb-1.5">
                    Focus Keyword <span className="text-[#DC2626]">*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. online MBA course 2025"
                    value={focusKeyword}
                    onChange={(e) => setFocusKeyword(e.target.value)}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-xs sm:text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#DC2626]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-800 mb-1.5">
                    Primary Keyword{' '}
                    <span className="font-normal text-gray-500">(SEO Analytics)</span>
                  </label>
                  <input
                    type="text"
                    placeholder="Primary target keyword"
                    value={primaryKeyword}
                    onChange={(e) => setPrimaryKeyword(e.target.value)}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-xs sm:text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#DC2626]"
                  />
                </div>

                {/* Collapsible Technical SEO & Google SERP Preview */}
                <div className="pt-2 border-t border-gray-100">
                  <button
                    type="button"
                    onClick={() => setTechSeoOpen((o) => !o)}
                    className="w-full flex items-center justify-between text-xs font-semibold text-gray-700 hover:text-gray-900 py-1 cursor-pointer"
                  >
                    <span>Technical SEO, SERP &amp; Audit Checklist</span>
                    {techSeoOpen ? (
                      <ChevronUp className="w-4 h-4 text-gray-400" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-gray-400" />
                    )}
                  </button>

                  {techSeoOpen && (
                    <div className="mt-3 space-y-3">
                      <div className="rounded-lg bg-[#F8FAFC] border border-gray-200 p-3 space-y-1">
                        <p className="text-[11px] font-bold uppercase text-gray-400">
                          Google SERP Preview
                        </p>
                        <p className="text-xs text-emerald-700 font-mono truncate">
                          {canonicalUrl || `/blogs/${slug || 'your-slug'}`}
                        </p>
                        <p className="text-sm font-bold text-[#1a0dab] line-clamp-1">
                          {seoTitle || title || 'Blog Meta Title Preview'}
                        </p>
                        <p className="text-xs text-gray-600 line-clamp-2">
                          {metaDescription ||
                            excerpt ||
                            'Your meta description appears here in Google results.'}
                        </p>
                      </div>

                      <div className="space-y-1.5">
                        {seoAudit.checks.map((chk) => (
                          <div key={chk.id} className="flex items-start gap-2 text-xs">
                            <span
                              className={`mt-0.5 font-bold ${
                                chk.pass ? 'text-emerald-600' : 'text-amber-600'
                              }`}
                            >
                              {chk.pass ? '✓' : '•'}
                            </span>
                            <span className={chk.pass ? 'text-gray-700' : 'text-gray-500'}>
                              {chk.label}
                            </span>
                          </div>
                        ))}
                      </div>

                      <input
                        type="text"
                        placeholder="Canonical URL (/blogs/... or https://...)"
                        value={canonicalUrl}
                        onChange={(e) => {
                          setCanonicalTouched(true);
                          setCanonicalUrl(e.target.value);
                        }}
                        className="w-full border border-gray-200 rounded-lg px-3 py-2 text-xs font-mono"
                      />
                      <select
                        value={robots}
                        onChange={(e) =>
                          setRobots(
                            e.target.value as
                              | 'index, follow'
                              | 'noindex, follow'
                              | 'noindex, nofollow'
                          )
                        }
                        className="w-full border border-gray-200 rounded-lg px-3 py-2 text-xs bg-white"
                      >
                        <option value="index, follow">Robots: index, follow</option>
                        <option value="noindex, follow">Robots: noindex, follow</option>
                        <option value="noindex, nofollow">Robots: noindex, nofollow</option>
                      </select>
                      <input
                        type="text"
                        placeholder="OG Social Title (optional)"
                        value={ogTitle}
                        onChange={(e) => setOgTitle(e.target.value)}
                        className="w-full border border-gray-200 rounded-lg px-3 py-2 text-xs"
                      />
                      <input
                        type="text"
                        placeholder="OG Social Description (optional)"
                        value={ogDescription}
                        onChange={(e) => setOgDescription(e.target.value)}
                        className="w-full border border-gray-200 rounded-lg px-3 py-2 text-xs"
                      />
                    </div>
                  )}
                </div>
              </div>
            </section>

            {/* Card 2: URL Slug */}
            <section className="bg-white rounded-xl border border-gray-200 shadow-2xs overflow-hidden">
              <div className="px-5 py-3.5 border-b border-gray-100 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Link2 className="w-4 h-4 text-[#DC2626] shrink-0" />
                  <h2 className="font-display text-sm font-bold text-gray-900">URL Slug</h2>
                </div>
                {slugAvailable === false && (
                  <span className="text-[11px] font-semibold text-[#DC2626]">Taken</span>
                )}
                {slugAvailable === true && (
                  <span className="text-[11px] font-semibold text-emerald-700">Available</span>
                )}
              </div>

              <div className="p-5 space-y-2">
                <label className="block text-xs font-bold text-gray-800">Slug</label>
                <div className="flex items-center border border-gray-200 rounded-lg overflow-hidden bg-white focus-within:ring-2 focus-within:ring-[#DC2626]">
                  <span className="px-3 py-2 text-xs text-gray-500 font-mono bg-[#F8FAFC] border-r border-gray-200 shrink-0">
                    /blogs/
                  </span>
                  <input
                    type="text"
                    maxLength={80}
                    value={slug}
                    onChange={(e) => {
                      setSlugTouched(true);
                      const s = slugifyBlogTitle(e.target.value);
                      setSlug(s);
                      if (!canonicalTouched) setCanonicalUrl(`/blogs/${s}`);
                    }}
                    placeholder="auto-generated-from-title"
                    className="flex-1 min-w-0 bg-white px-3 py-2 text-xs sm:text-sm font-mono text-gray-900 placeholder:text-gray-400 focus:outline-none"
                  />
                </div>
                <p className="text-xs text-gray-500">
                  Lowercase, hyphens only. Auto-generated from title.
                </p>
              </div>
            </section>

            {/* Card 3: Publish Settings */}
            <section className="bg-white rounded-xl border border-gray-200 shadow-2xs overflow-hidden">
              <div className="px-5 py-3.5 border-b border-gray-100 flex items-center gap-2">
                <Calendar className="w-4 h-4 text-[#DC2626] shrink-0" />
                <h2 className="font-display text-sm font-bold text-gray-900">Publish Settings</h2>
              </div>

              <div className="p-5 space-y-3">
                <p className="text-xs font-bold text-gray-800">Publish Status</p>
                <div className="flex flex-wrap gap-2">
                  {STATUS_OPTIONS.map((opt) => {
                    const active = status === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setStatus(opt.value)}
                        className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                          active
                            ? 'bg-gray-100 border-gray-400 text-gray-900'
                            : 'bg-white border-gray-200 text-gray-700 hover:bg-gray-50'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>

                {status === 'scheduled' && (
                  <div className="pt-2">
                    <label className="block text-xs font-bold text-gray-700 mb-1">
                      Publish Date &amp; Time
                    </label>
                    <input
                      ref={scheduleInputRef}
                      type="datetime-local"
                      value={scheduledAt}
                      onChange={(e) => setScheduledAt(e.target.value)}
                      className="w-full border border-gray-200 rounded-lg px-3 py-2 text-xs sm:text-sm"
                    />
                  </div>
                )}
              </div>
            </section>

            {/* Card 4: Categories * */}
            <section className="bg-white rounded-xl border border-gray-200 shadow-2xs overflow-hidden">
              <div className="px-5 py-3.5 border-b border-gray-100 flex items-center gap-2">
                <Folder className="w-4 h-4 text-[#DC2626] shrink-0" />
                <h2 className="font-display text-sm font-bold text-gray-900">
                  Categories <span className="text-[#DC2626]">*</span>
                </h2>
              </div>

              <div className="p-5 space-y-2.5">
                {categories.map((cat) => {
                  const checked = selectedCategorySlugs.includes(cat.slug);
                  return (
                    <label
                      key={cat.id}
                      className={`flex items-center gap-3 px-3.5 py-2.5 rounded-lg border text-sm cursor-pointer transition-colors ${
                        checked
                          ? 'border-[#DC2626] bg-[#FFF5F5] text-gray-900 font-semibold'
                          : 'border-gray-200 bg-white text-gray-800 hover:bg-gray-50'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleCategorySlug(cat.slug)}
                        className="w-4 h-4 rounded border-gray-300 text-[#DC2626] focus:ring-[#DC2626]"
                      />
                      <span className="truncate">{cat.name}</span>
                    </label>
                  );
                })}

                {quickCatOpen ? (
                  <form onSubmit={handleQuickCreateCategory} className="pt-1 flex gap-2">
                    <input
                      type="text"
                      placeholder="New category name"
                      value={quickCatName}
                      onChange={(e) => setQuickCatName(e.target.value)}
                      className="flex-1 min-w-0 border border-gray-300 rounded-lg px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-[#DC2626]"
                    />
                    <button
                      type="submit"
                      disabled={quickCatBusy}
                      className="px-3 py-1.5 rounded-lg bg-[#DC2626] text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                    >
                      {quickCatBusy ? '...' : 'Add'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setQuickCatOpen(false)}
                      className="px-2 py-1.5 rounded-lg border border-gray-200 text-xs text-gray-600 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </form>
                ) : (
                  <button
                    type="button"
                    onClick={() => setQuickCatOpen(true)}
                    className="pt-1 inline-flex items-center gap-1 text-xs font-semibold text-[#DC2626] hover:underline cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add new category</span>
                  </button>
                )}
              </div>
            </section>

            {/* Card 5: Tags (Optional) */}
            <section className="bg-white rounded-xl border border-gray-200 shadow-2xs overflow-hidden">
              <div className="px-5 py-3.5 border-b border-gray-100 flex items-center gap-2">
                <Tag className="w-4 h-4 text-[#DC2626] shrink-0" />
                <h2 className="font-display text-sm font-bold text-gray-900">
                  Tags <span className="font-normal text-gray-400">(Optional)</span>
                </h2>
              </div>

              <div className="p-5 space-y-2">
                <div className="border border-gray-200 rounded-lg px-3 py-2 bg-white focus-within:ring-2 focus-within:ring-[#DC2626] flex flex-wrap items-center gap-1.5">
                  {tags.map((t) => (
                    <span
                      key={t}
                      className="inline-flex items-center gap-1 bg-gray-100 text-gray-800 text-xs font-medium px-2 py-0.5 rounded"
                    >
                      <span>{t}</span>
                      <button
                        type="button"
                        onClick={() => setTags((prev) => prev.filter((item) => item !== t))}
                        aria-label={`Remove tag ${t}`}
                        className="text-gray-500 hover:text-gray-900 cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                  <input
                    type="text"
                    value={tagDraft}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val.includes(',')) {
                        addTagFromInput(val);
                        setTagDraft('');
                      } else {
                        setTagDraft(val);
                      }
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addTagFromInput(tagDraft);
                        setTagDraft('');
                      } else if (e.key === 'Backspace' && !tagDraft && tags.length > 0) {
                        setTags((prev) => prev.slice(0, -1));
                      }
                    }}
                    onBlur={() => {
                      if (tagDraft.trim()) {
                        addTagFromInput(tagDraft);
                        setTagDraft('');
                      }
                    }}
                    placeholder={tags.length === 0 ? 'Type tag and press Enter' : 'Add tag...'}
                    className="flex-1 min-w-[120px] text-xs sm:text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none py-0.5"
                  />
                </div>
                <p className="text-xs text-gray-500">Press Enter or comma after each tag.</p>
              </div>
            </section>

            {/* Card 6: Author */}
            <section className="bg-white rounded-xl border border-gray-200 shadow-2xs overflow-hidden">
              <div className="px-5 py-3.5 border-b border-gray-100 flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-[#DC2626] shrink-0" />
                <h2 className="font-display text-sm font-bold text-gray-900">Author</h2>
              </div>

              <div className="p-5 space-y-2.5">
                <label className="block text-xs font-bold text-gray-800">Select Author</label>
                <select
                  value={authorId}
                  onChange={(e) => setAuthorId(e.target.value)}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm text-gray-800 bg-white focus:outline-none focus:ring-2 focus:ring-[#DC2626]"
                >
                  <option value="">— Select Author —</option>
                  {authors.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
                </select>

                {quickAuthorOpen ? (
                  <form onSubmit={handleQuickCreateAuthor} className="pt-1 space-y-2">
                    <input
                      type="text"
                      placeholder="Author full name *"
                      value={quickAuthorName}
                      onChange={(e) => setQuickAuthorName(e.target.value)}
                      className="w-full border border-gray-300 rounded-lg px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-[#DC2626]"
                    />
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="Role (e.g. Admissions Advisor)"
                        value={quickAuthorRole}
                        onChange={(e) => setQuickAuthorRole(e.target.value)}
                        className="flex-1 min-w-0 border border-gray-300 rounded-lg px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-[#DC2626]"
                      />
                      <button
                        type="submit"
                        disabled={quickAuthorBusy}
                        className="px-3 py-1.5 rounded-lg bg-[#DC2626] text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                      >
                        {quickAuthorBusy ? '...' : 'Add'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setQuickAuthorOpen(false)}
                        className="px-2 py-1.5 rounded-lg border border-gray-200 text-xs text-gray-600 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </form>
                ) : (
                  <button
                    type="button"
                    onClick={() => setQuickAuthorOpen(true)}
                    className="pt-0.5 inline-flex items-center gap-1 text-xs font-semibold text-[#DC2626] hover:underline cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add new author</span>
                  </button>
                )}
              </div>
            </section>

            {/* Card 7: Table of Contents */}
            <section className="bg-white rounded-xl border border-gray-200 shadow-2xs overflow-hidden">
              <div className="px-5 py-3.5 border-b border-gray-100 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ListOrdered className="w-4 h-4 text-[#DC2626] shrink-0" />
                  <h2 className="font-display text-sm font-bold text-gray-900">
                    Table of Contents
                  </h2>
                </div>
                <label className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-600 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showToc}
                    onChange={(e) => setShowToc(e.target.checked)}
                    className="rounded border-gray-300 text-[#DC2626]"
                  />
                  <span>Show</span>
                </label>
              </div>

              <div className="p-5">
                {tocPreview.length === 0 ? (
                  <p className="text-xs text-gray-500 leading-relaxed">
                    TOC will auto-generate from H2/H3/H4 headings in content.
                  </p>
                ) : (
                  <ul className="space-y-1.5 text-xs text-gray-700">
                    {tocPreview.map((h) => (
                      <li
                        key={h.id}
                        className={
                          h.level === 3
                            ? 'pl-3.5 text-gray-600'
                            : h.level === 4
                              ? 'pl-7 text-gray-500'
                              : 'font-semibold text-gray-900'
                        }
                      >
                        • {h.text}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </section>

            {/* Bottom Right Action Stack */}
            <div className="space-y-2.5 pt-1">
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSave('published')}
                className="w-full py-3 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 shadow-xs transition-colors cursor-pointer disabled:opacity-60"
              >
                <Zap className="w-4 h-4" />
                <span>{saving ? 'Publishing...' : 'Publish Now'}</span>
              </button>

              <button
                type="button"
                disabled={saving}
                onClick={() => {
                  if (status !== 'scheduled' || !scheduledAt) {
                    setStatus('scheduled');
                    window.setTimeout(() => scheduleInputRef.current?.focus(), 60);
                    return;
                  }
                  handleSave('scheduled');
                }}
                className="w-full py-3 rounded-lg border border-gray-200 bg-white hover:bg-gray-50 text-gray-800 text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
              >
                <Clock className="w-4 h-4 text-gray-700" />
                <span>Schedule Post</span>
              </button>

              <button
                type="button"
                disabled={saving}
                onClick={() => handleSave('draft')}
                className="w-full py-3 rounded-lg border border-gray-200 bg-white hover:bg-gray-50 text-gray-800 text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
              >
                <FileText className="w-4 h-4 text-gray-700" />
                <span>Save as Draft</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Media Library Picker Modal */}
      {mediaModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          onClick={() => setMediaModalOpen(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-3xl w-full max-h-[85vh] overflow-y-auto p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-gray-900">
                Select Image from Media Library
              </h3>
              <button
                type="button"
                onClick={() => setMediaModalOpen(false)}
                className="text-xs font-semibold text-gray-500 hover:text-gray-900 cursor-pointer"
              >
                Close
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              {mediaItems.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    mediaCallback?.(m.url, m.altText);
                    setMediaModalOpen(false);
                  }}
                  className="text-left border border-gray-200 rounded-xl overflow-hidden hover:border-[#DC2626] cursor-pointer"
                >
                  <img src={m.url} alt={m.altText} className="w-full h-28 object-cover" />
                  <p className="p-2 text-xs font-medium text-gray-800 truncate">{m.fileName}</p>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Full Faithful Blog Preview Modal */}
      {previewOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/65 overflow-y-auto p-3 sm:p-6"
          onClick={() => setPreviewOpen(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-6xl mx-auto overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <PublicBlogArticlePage
              post={buildDraftBlogObject(status)}
              relatedPosts={[]}
              isPreview
              onBackToBlogs={() => setPreviewOpen(false)}
              onNavigateHome={() => setPreviewOpen(false)}
              onSelectCategory={() => setPreviewOpen(false)}
              onOpenBlog={() => undefined}
              onOpenApplyModal={() => undefined}
              onBackToEditor={() => setPreviewOpen(false)}
              onLeadSubmitted={onLeadSubmitted}
            />
          </div>
        </div>
      )}
    </div>
  );
}
