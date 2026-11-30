import {
  BLOG_DEFAULT_IMAGES,
  type BlogFaqItem,
  type BlogPost,
  type BlogStatus,
  type CtaConfig,
  WEBSITE_ID,
} from '../data/universityData.ts';
import {
  extractHtmlPlainText,
  extractTocAndInjectIds,
  isRichHtmlContent,
  legacyMarkdownToHtml,
  sanitizeBlogHtml,
} from './htmlSanitizer.ts';
import { sanitizeText } from './validation.ts';

export const BLOG_SLUG_RE = /^[a-z0-9][a-z0-9-]{2,78}[a-z0-9]$/;
const DATE_ISO_RE = /^\d{4}-\d{2}-\d{2}$/;

const RESERVED_SLUGS = new Set([
  'admin',
  'login',
  'blogs',
  'blog-editor',
  'categories',
  'category',
  'authors',
  'media',
  'leads',
  'settings',
  'sitemap',
  'robots',
  'api',
]);

export function slugifyBlogTitle(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 76);
}

export function isSafeBlogImageUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.length > 500) return false;
  if (trimmed.startsWith('/')) {
    return (
      !trimmed.startsWith('//') &&
      !trimmed.includes('..') &&
      /^\/[a-zA-Z0-9/_.~%-]+$/.test(trimmed)
    );
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function isSafeCanonicalUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed) return true;
  if (trimmed.length > 500) return false;
  if (trimmed.startsWith('/')) {
    return !trimmed.startsWith('//') && !trimmed.includes('..') && /^\/[a-zA-Z0-9/_-]+$/.test(trimmed);
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function splitBlogContent(content: string): string[] {
  if (isRichHtmlContent(content)) {
    const plain = extractHtmlPlainText(content);
    return plain
      .split(/\n{2,}|\r?\n/)
      .map((p) => sanitizeText(p, 4000))
      .filter((p) => p.length > 0)
      .slice(0, 60);
  }
  return content
    .split(/\n{2,}|\r?\n/)
    .map((p) => sanitizeText(p, 4000))
    .filter((p) => p.length > 0)
    .slice(0, 60);
}

export function estimateReadTime(textSource: string[] | string): string {
  const joined = Array.isArray(textSource)
    ? textSource.join(' ')
    : extractHtmlPlainText(textSource);
  const words = joined.trim().split(/\s+/).filter(Boolean).length;
  const mins = Math.max(1, Math.ceil(words / 180));
  return `${mins} min read`;
}

export function normalizeBlogStatus(raw: unknown): BlogStatus {
  if (
    raw === 'published' ||
    raw === 'draft' ||
    raw === 'pending_review' ||
    raw === 'scheduled'
  ) {
    return raw;
  }
  return 'draft';
}

export interface RawBlogPayload {
  dbId?: string;
  id?: string; // slug
  slug?: string;
  title?: string;
  excerpt?: string;
  content?: string;
  contentHtml?: string;
  content_html?: string;
  image?: string;
  featured_image_url?: string;
  imageAlt?: string;
  image_alt?: string;
  imageTitle?: string;
  image_title?: string;
  category?: string;
  categorySlug?: string;
  tags?: string[] | string;
  readTime?: string;
  author?: string;
  authorId?: string;
  status?: string;
  scheduledAt?: string;
  scheduled_at?: string;
  publishedAt?: string;
  createdAt?: string;
  updatedAt?: string;
  seoTitle?: string;
  meta_title?: string;
  metaDescription?: string;
  meta_description?: string;
  focusKeyword?: string;
  focus_keyword?: string;
  primaryKeyword?: string;
  primary_keyword?: string;
  canonicalUrl?: string;
  canonical_url?: string;
  ogTitle?: string;
  og_title?: string;
  ogDescription?: string;
  og_description?: string;
  ogImage?: string;
  og_image?: string;
  keywords?: string[] | string;
  robots?: string;
  body?: string[] | string;
  faqs?: BlogFaqItem[];
  showToc?: boolean;
  ctaConfig?: Partial<CtaConfig>;
}

export function validateBlogInput(
  raw: RawBlogPayload
): { ok: true; data: BlogPost } | { ok: false; error: string } {
  const title = sanitizeText(typeof raw.title === 'string' ? raw.title : '', 150);
  if (title.length < 6) {
    return { ok: false, error: 'Blog title (H1) must be at least 6 characters long.' };
  }

  const rawSlugInput =
    typeof raw.slug === 'string' && raw.slug.trim()
      ? raw.slug
      : typeof raw.id === 'string'
        ? raw.id
        : '';
  const rawSlug = sanitizeText(rawSlugInput, 80).toLowerCase();
  const id = rawSlug ? slugifyBlogTitle(rawSlug) : slugifyBlogTitle(title);
  if (!BLOG_SLUG_RE.test(id) || RESERVED_SLUGS.has(id)) {
    return {
      ok: false,
      error:
        'URL slug must be 4–80 lowercase letters, numbers, or hyphens and cannot use reserved words (e.g. admin, blogs).',
    };
  }

  const rawHtmlOrContent =
    typeof raw.contentHtml === 'string' && raw.contentHtml.trim()
      ? raw.contentHtml
      : typeof raw.content_html === 'string' && raw.content_html.trim()
        ? raw.content_html
        : typeof raw.content === 'string' && raw.content.trim()
          ? raw.content
          : typeof raw.body === 'string'
            ? raw.body
            : Array.isArray(raw.body)
              ? raw.body.join('\n\n')
              : '';

  const sanitizedHtml = isRichHtmlContent(rawHtmlOrContent)
    ? sanitizeBlogHtml(rawHtmlOrContent)
    : legacyMarkdownToHtml(rawHtmlOrContent);

  const plainText = extractHtmlPlainText(sanitizedHtml);
  if (plainText.length < 20) {
    return { ok: false, error: 'Please write meaningful article content (at least 20 characters).' };
  }

  const body = splitBlogContent(plainText);
  const content = sanitizedHtml;

  const rawExcerpt = sanitizeText(typeof raw.excerpt === 'string' ? raw.excerpt : '', 340);
  const excerpt =
    rawExcerpt.length >= 10
      ? rawExcerpt
      : `${plainText.slice(0, 155).trim()}${plainText.length > 155 ? '...' : ''}`;

  const rawImage = (
    typeof raw.featured_image_url === 'string' && raw.featured_image_url.trim()
      ? raw.featured_image_url
      : typeof raw.image === 'string'
        ? raw.image
        : ''
  ).trim();
  const image = rawImage
    ? isSafeBlogImageUrl(rawImage)
      ? rawImage
      : ''
    : BLOG_DEFAULT_IMAGES[0].url;

  if (!image) {
    return {
      ok: false,
      error: 'Please enter a valid relative (/...) or https:// image URL.',
    };
  }

  const imageAlt =
    sanitizeText(
      typeof raw.imageAlt === 'string'
        ? raw.imageAlt
        : typeof raw.image_alt === 'string'
          ? raw.image_alt
          : '',
      140
    ) || title;
  const imageTitle =
    sanitizeText(
      typeof raw.imageTitle === 'string'
        ? raw.imageTitle
        : typeof raw.image_title === 'string'
          ? raw.image_title
          : '',
      140
    ) || title;

  const category =
    sanitizeText(typeof raw.category === 'string' ? raw.category : '', 60) ||
    'Admissions & UGC Guides';
  const categorySlug =
    sanitizeText(typeof raw.categorySlug === 'string' ? raw.categorySlug : '', 80) ||
    slugifyBlogTitle(category) ||
    'admissions-and-ugc-guides';

  const rawTags = Array.isArray(raw.tags)
    ? raw.tags
    : typeof raw.tags === 'string'
      ? raw.tags.split(',')
      : [];
  const tags = Array.from(
    new Set(
      rawTags
        .map((t) => sanitizeText(String(t || ''), 40))
        .filter(Boolean)
    )
  ).slice(0, 10);

  const author =
    sanitizeText(typeof raw.author === 'string' ? raw.author : '', 90) ||
    'Shoolini University Online Editorial';
  const authorId =
    sanitizeText(typeof raw.authorId === 'string' ? raw.authorId : '', 60) || 'author-editorial';

  const readTime =
    sanitizeText(typeof raw.readTime === 'string' ? raw.readTime : '', 24) ||
    estimateReadTime(plainText);

  const status = normalizeBlogStatus(raw.status);
  const rawScheduledAt =
    typeof raw.scheduledAt === 'string'
      ? raw.scheduledAt.trim()
      : typeof raw.scheduled_at === 'string'
        ? raw.scheduled_at.trim()
        : '';

  let scheduledAt = '';
  if (status === 'scheduled') {
    const parsedTime = Date.parse(rawScheduledAt);
    if (!rawScheduledAt || Number.isNaN(parsedTime)) {
      return { ok: false, error: 'Please provide a valid scheduled publish date and time.' };
    }
    scheduledAt = new Date(parsedTime).toISOString();
  }

  const today = new Date().toISOString().slice(0, 10);
  const publishedAt =
    typeof raw.publishedAt === 'string' && DATE_ISO_RE.test(raw.publishedAt.trim().slice(0, 10))
      ? raw.publishedAt.trim().slice(0, 10)
      : status === 'published'
        ? today
        : '';
  const createdAt =
    typeof raw.createdAt === 'string' && DATE_ISO_RE.test(raw.createdAt.trim().slice(0, 10))
      ? raw.createdAt.trim().slice(0, 10)
      : today;
  const updatedAt =
    typeof raw.updatedAt === 'string' && DATE_ISO_RE.test(raw.updatedAt.trim().slice(0, 10))
      ? raw.updatedAt.trim().slice(0, 10)
      : today;

  const rawMetaTitle =
    typeof raw.meta_title === 'string' && raw.meta_title.trim() ? raw.meta_title : raw.seoTitle;
  const seoTitle =
    sanitizeText(typeof rawMetaTitle === 'string' ? rawMetaTitle : '', 90) ||
    `${title.slice(0, 48)} | Shoolini Online`;

  const rawMetaDesc =
    typeof raw.meta_description === 'string' && raw.meta_description.trim()
      ? raw.meta_description
      : raw.metaDescription;
  const metaDescription =
    sanitizeText(typeof rawMetaDesc === 'string' ? rawMetaDesc : '', 200) ||
    excerpt.slice(0, 160);

  const rawFocusKw =
    typeof raw.focus_keyword === 'string' && raw.focus_keyword.trim()
      ? raw.focus_keyword
      : raw.focusKeyword;
  const focusKeyword = sanitizeText(typeof rawFocusKw === 'string' ? rawFocusKw : '', 80);

  const rawPrimaryKw =
    typeof raw.primary_keyword === 'string' && raw.primary_keyword.trim()
      ? raw.primary_keyword
      : raw.primaryKeyword;
  const primaryKeyword =
    sanitizeText(typeof rawPrimaryKw === 'string' ? rawPrimaryKw : '', 80) || focusKeyword;

  const rawCanonical = (
    typeof raw.canonical_url === 'string' && raw.canonical_url.trim()
      ? raw.canonical_url
      : typeof raw.canonicalUrl === 'string'
        ? raw.canonicalUrl
        : ''
  ).trim();
  if (rawCanonical && !isSafeCanonicalUrl(rawCanonical)) {
    return {
      ok: false,
      error: 'Please enter a valid relative (/...) or https:// canonical URL.',
    };
  }
  const canonicalUrl = rawCanonical || `/blogs/${id}`;

  const rawKeywords = Array.isArray(raw.keywords)
    ? raw.keywords
    : typeof raw.keywords === 'string'
      ? raw.keywords.split(',')
      : [];

  const keywordSet = new Set<string>();
  if (focusKeyword) keywordSet.add(focusKeyword);
  if (primaryKeyword) keywordSet.add(primaryKeyword);
  for (const tag of tags) keywordSet.add(tag);
  for (const kw of rawKeywords) {
    const cleanKw = sanitizeText(typeof kw === 'string' ? kw : '', 50);
    if (cleanKw) keywordSet.add(cleanKw);
    if (keywordSet.size >= 12) break;
  }
  if (keywordSet.size === 0) {
    keywordSet.add('Shoolini University Online');
  }

  const robots: 'index, follow' | 'noindex, follow' | 'noindex, nofollow' =
    status !== 'published'
      ? 'noindex, follow'
      : raw.robots === 'noindex, follow' || raw.robots === 'noindex, nofollow'
        ? raw.robots
        : 'index, follow';

  const ogTitle =
    sanitizeText(
      typeof raw.ogTitle === 'string'
        ? raw.ogTitle
        : typeof raw.og_title === 'string'
          ? raw.og_title
          : '',
      90
    ) || seoTitle;
  const ogDescription =
    sanitizeText(
      typeof raw.ogDescription === 'string'
        ? raw.ogDescription
        : typeof raw.og_description === 'string'
          ? raw.og_description
          : '',
      200
    ) || metaDescription;
  const rawOgImage = (
    typeof raw.ogImage === 'string'
      ? raw.ogImage
      : typeof raw.og_image === 'string'
        ? raw.og_image
        : ''
  ).trim();
  const ogImage = rawOgImage && isSafeBlogImageUrl(rawOgImage) ? rawOgImage : image;

  const faqs: BlogFaqItem[] = Array.isArray(raw.faqs)
    ? raw.faqs
        .map((f) => ({
          question: sanitizeText(String(f?.question || ''), 240),
          answer: sanitizeText(String(f?.answer || ''), 1200),
        }))
        .filter((f) => f.question.length >= 5 && f.answer.length >= 5)
        .slice(0, 15)
    : [];

  const ctaConfig: CtaConfig | undefined =
    raw.ctaConfig && typeof raw.ctaConfig === 'object'
      ? {
          heading: sanitizeText(String(raw.ctaConfig.heading || ''), 120),
          description: sanitizeText(String(raw.ctaConfig.description || ''), 260),
          buttonText: sanitizeText(String(raw.ctaConfig.buttonText || ''), 60),
          defaultCourse: sanitizeText(String(raw.ctaConfig.defaultCourse || ''), 16),
        }
      : undefined;

  return {
    ok: true,
    data: {
      dbId: typeof raw.dbId === 'string' && raw.dbId.trim() ? raw.dbId.trim() : undefined,
      websiteId: WEBSITE_ID,
      id,
      title,
      excerpt,
      image,
      imageAlt,
      imageTitle,
      category,
      categorySlug,
      tags,
      readTime,
      author,
      authorId,
      status,
      scheduledAt: scheduledAt || undefined,
      publishedAt,
      createdAt,
      updatedAt,
      seoTitle,
      metaDescription,
      focusKeyword,
      primaryKeyword,
      canonicalUrl,
      ogTitle,
      ogDescription,
      ogImage,
      keywords: Array.from(keywordSet),
      robots,
      content,
      contentHtml: sanitizedHtml,
      body,
      faqs,
      showToc: raw.showToc !== false,
      ctaConfig,
    },
  };
}

export interface SeoCheckItem {
  id: string;
  label: string;
  pass: boolean;
  tip: string;
}

export function computeOnPageSeoAudit(post: Partial<BlogPost>): {
  score: number;
  wordCount: number;
  checks: SeoCheckItem[];
} {
  const title = (post.title || '').trim();
  const seoTitle = (post.seoTitle || title).trim();
  const metaDesc = (post.metaDescription || post.excerpt || '').trim();
  const slug = (post.id || '').trim().toLowerCase();
  const focus = (post.focusKeyword || post.primaryKeyword || '').trim().toLowerCase();
  const rawHtml = post.contentHtml || post.content || (Array.isArray(post.body) ? post.body.join('\n\n') : '');
  const plainText = extractHtmlPlainText(rawHtml);
  const wordCount = plainText.trim().split(/\s+/).filter(Boolean).length;
  const { headings } = extractTocAndInjectIds(rawHtml);
  const hasSubheading = headings.length > 0;
  const slugKeyword = focus ? slugifyBlogTitle(focus) : '';
  const hasImageAlt = Boolean((post.imageAlt || '').trim().length >= 4);

  const checks: SeoCheckItem[] = [
    {
      id: 'h1-length',
      label: `H1 Blog Title (${title.length} chars)`,
      pass: title.length >= 20 && title.length <= 100,
      tip: 'Use a clear, compelling H1 headline between 20–100 characters.',
    },
    {
      id: 'seo-title-len',
      label: `Meta Title length (${seoTitle.length} chars)`,
      pass: seoTitle.length >= 30 && seoTitle.length <= 65,
      tip: 'Keep between 30–65 characters for full Google SERP display.',
    },
    {
      id: 'meta-desc-len',
      label: `Meta Description length (${metaDesc.length} chars)`,
      pass: metaDesc.length >= 110 && metaDesc.length <= 165,
      tip: 'Keep between 110–165 characters with a clear student outcome.',
    },
    {
      id: 'focus-keyword',
      label: 'Focus Keyword in Title, Meta & Article',
      pass:
        focus.length >= 2 &&
        (seoTitle.toLowerCase().includes(focus) || title.toLowerCase().includes(focus)) &&
        plainText.toLowerCase().includes(focus),
      tip: 'Include your Focus Keyword in the title, meta, and article copy.',
    },
    {
      id: 'clean-slug',
      label: 'SEO URL Slug & Canonical',
      pass:
        BLOG_SLUG_RE.test(slug) &&
        Boolean(post.canonicalUrl && isSafeCanonicalUrl(post.canonicalUrl)) &&
        (!slugKeyword || slug.includes(slugKeyword) || slug.length <= 60),
      tip: 'Use short lowercase hyphenated slugs matching your keyword.',
    },
    {
      id: 'image-alt',
      label: 'Featured Image & Alt Text',
      pass: Boolean(post.image && isSafeBlogImageUrl(post.image) && hasImageAlt),
      tip: 'Set a 1200x628 Featured Image and descriptive Image Alt text.',
    },
    {
      id: 'headings-depth',
      label: `H2/H3 Structure (${headings.length} headings) & ${wordCount} words`,
      pass: hasSubheading && wordCount >= 80,
      tip: 'Use H2/H3 subheadings (auto-builds Table of Contents) and 80+ words.',
    },
  ];

  const passedCount = checks.filter((c) => c.pass).length;
  const score = Math.round((passedCount / checks.length) * 100);

  return { score, wordCount, checks };
}
