import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { ApprovalsSection } from './components/ApprovalsSection';
import { type PopupMode } from './components/ConsultationPopupModal';
import { CoursesSection } from './components/CoursesSection';
import { FloatingContactBar } from './components/FloatingContactBar';
import { Footer } from './components/Footer';
import { HeroSection } from './components/HeroSection';
import { type LegalTab } from './components/LegalModal';
import { Navbar } from './components/Navbar';
import { ThinkCareerSection } from './components/ThinkCareerSection';

const EligibilitySection = lazy(() =>
  import('./components/EligibilitySection').then((m) => ({ default: m.EligibilitySection }))
);
const ApplicationProcessSection = lazy(() =>
  import('./components/ApplicationProcessSection').then((m) => ({
    default: m.ApplicationProcessSection,
  }))
);
const PayAfterPlacementSection = lazy(() =>
  import('./components/PayAfterPlacementSection').then((m) => ({
    default: m.PayAfterPlacementSection,
  }))
);
const WhyChooseSection = lazy(() =>
  import('./components/WhyChooseSection').then((m) => ({ default: m.WhyChooseSection }))
);
const CareerAddonsSection = lazy(() =>
  import('./components/CareerAddonsSection').then((m) => ({ default: m.CareerAddonsSection }))
);
const LearningHighlightsSection = lazy(() =>
  import('./components/LearningHighlightsSection').then((m) => ({
    default: m.LearningHighlightsSection,
  }))
);
const ThinkLearningSection = lazy(() =>
  import('./components/ThinkLearningSection').then((m) => ({ default: m.ThinkLearningSection }))
);
const PlacementSection = lazy(() =>
  import('./components/PlacementSection').then((m) => ({ default: m.PlacementSection }))
);
const LatestBlogsSection = lazy(() =>
  import('./components/LatestBlogsSection').then((m) => ({ default: m.LatestBlogsSection }))
);
const FaqSection = lazy(() =>
  import('./components/FaqSection').then((m) => ({ default: m.FaqSection }))
);
const ConsultationPopupModal = lazy(() =>
  import('./components/ConsultationPopupModal').then((m) => ({
    default: m.ConsultationPopupModal,
  }))
);
const LegalModal = lazy(() =>
  import('./components/LegalModal').then((m) => ({ default: m.LegalModal }))
);
const PublicBlogArticlePage = lazy(() =>
  import('./components/PublicBlogArticlePage').then((m) => ({ default: m.PublicBlogArticlePage }))
);
const PublicBlogsPage = lazy(() =>
  import('./components/PublicBlogsPage').then((m) => ({ default: m.PublicBlogsPage }))
);
const AdminApp = lazy(() =>
  import('./components/admin/AdminApp').then((m) => ({ default: m.AdminApp }))
);
import {
  BLOG_POSTS,
  type BlogCategory,
  type BlogPost,
  DEFAULT_BLOG_CATEGORIES,
  DEFAULT_CMS_SETTINGS,
} from './data/universityData';
import {
  type CmsSettingsData,
  fetchPublicCategories,
  fetchPublicCmsSettings,
  fetchPublishedBlogBySlug,
  fetchPublishedBlogs,
} from './utils/blogApi';
import { isSafeBlogImageUrl } from './utils/blogValidation';

const PATH_TO_SECTION: Record<string, string> = {
  '/': 'top',
  '/shoolini-university-online': 'top',
  '/shoolini-university-online/programme': 'programme',
  '/shoolini-university-online/approvals': 'approvals',
  '/shoolini-university-online/eligibility': 'eligibility',
  '/shoolini-university-online/application-process': 'application-process',
  '/shoolini-university-online/about-us': 'about',
  '/shoolini-university-online/why-us': 'why-us',
  '/programme': 'programme',
  '/approvals': 'approvals',
  '/eligibility': 'eligibility',
  '/application-process': 'application-process',
  '/about-us': 'about',
  '/why-us': 'why-us',
};

const LANDING_CANONICAL = '/shoolini-university-online';

const PATH_TO_TITLE: Record<string, string> = {
  '/': 'Shoolini University Online Degree Programs | UGC Entitled & NAAC A+',
  '/shoolini-university-online': 'Shoolini University Online Degree Programs | UGC Entitled & NAAC A+',
  '/shoolini-university-online/programme': 'Top Online UG & PG Courses | Shoolini University Online',
  '/shoolini-university-online/approvals': 'Rankings & Approvals (NAAC A+, UGC, NIRF) | Shoolini University Online',
  '/shoolini-university-online/eligibility': 'Eligibility Criteria & Sample Degree | Shoolini University Online',
  '/shoolini-university-online/application-process': 'Online Admission Application Process | Shoolini University Online',
  '/shoolini-university-online/about-us': 'Pay After Placement & About Us | Shoolini University Online',
  '/shoolini-university-online/why-us': 'Why Choose Shoolini University Online | Mentorship & AI Placement',
  '/programme': 'Top Online UG & PG Courses | Shoolini University Online',
  '/approvals': 'Rankings & Approvals (NAAC A+, UGC, NIRF) | Shoolini University Online',
  '/eligibility': 'Eligibility Criteria & Sample Degree | Shoolini University Online',
  '/application-process': 'Online Admission Application Process | Shoolini University Online',
  '/about-us': 'Pay After Placement & About Us | Shoolini University Online',
  '/why-us': 'Why Choose Shoolini University Online | Mentorship & AI Placement',
  '/blogs': 'Shoolini University Online Blog & Career Guides',
  '/shoolini-university-online/blogs': 'Shoolini University Online Blog & Career Guides',
  '/privacy-policy': 'Privacy Policy | Shoolini University Online',
  '/terms': 'Terms & Copyright Attribution | Shoolini University Online',
  '/shoolini-university-online/privacy-policy': 'Privacy Policy | Shoolini University Online',
  '/shoolini-university-online/terms': 'Terms & Copyright Attribution | Shoolini University Online',
};

const DEFAULT_META_DESCRIPTION =
  'Explore UGC-entitled Online MBA, MCA, MA, MCom, MSc, BBA, BCOM & BCA degrees at Shoolini University, Solan. Check eligibility, fees, sample degree & Pay After Placement.';

const PATH_TO_DESCRIPTION: Record<string, string> = {
  '/': DEFAULT_META_DESCRIPTION,
  '/shoolini-university-online': DEFAULT_META_DESCRIPTION,
  '/shoolini-university-online/programme':
    'Compare UGC-entitled Online MBA, MCA, MA, BBA, BCOM and BCA programs at Shoolini University Online with durations, specializations, and scholarship details.',
  '/shoolini-university-online/approvals':
    'View Shoolini University Online accreditations and rankings including UGC entitlement, NAAC A+ grade, NIRF #70 in India, THE Impact Rankings, and QS rankings.',
  '/shoolini-university-online/eligibility':
    'Check eligibility requirements for Shoolini University Online UG and PG degree programs and preview the official UGC-entitled degree certificate.',
  '/shoolini-university-online/application-process':
    'Follow the 8-step Shoolini University Online admission process: register, select your degree, pay semester fees online, upload documents, and confirm enrolment.',
  '/shoolini-university-online/about-us':
    'Learn about Shoolini University Online outcome-based education and Pay After Placement model (70% upfront and 30% after securing a job or further studies).',
  '/shoolini-university-online/why-us':
    'Discover faculty mentorship, FirstU career support, Siqandar AI interview prep, free career add-ons, and recruiter drives at Shoolini University Online.',
  '/programme':
    'Compare UGC-entitled Online MBA, MCA, MA, BBA, BCOM and BCA programs at Shoolini University Online with durations, specializations, and scholarship details.',
  '/approvals':
    'View Shoolini University Online accreditations and rankings including UGC entitlement, NAAC A+ grade, NIRF #70 in India, THE Impact Rankings, and QS rankings.',
  '/eligibility':
    'Check eligibility requirements for Shoolini University Online UG and PG degree programs and preview the official UGC-entitled degree certificate.',
  '/application-process':
    'Follow the 8-step Shoolini University Online admission process: register, select your degree, pay semester fees online, upload documents, and confirm enrolment.',
  '/about-us':
    'Learn about Shoolini University Online outcome-based education and Pay After Placement model (70% upfront and 30% after securing a job or further studies).',
  '/why-us':
    'Discover faculty mentorship, FirstU career support, Siqandar AI interview prep, free career add-ons, and recruiter drives at Shoolini University Online.',
  '/blogs':
    'Read Shoolini University Online guides on UGC-entitled MBA, MCA, BBA, B.Com & BCA degrees, fees, scholarships, Pay After Placement, and career roadmaps.',
  '/shoolini-university-online/blogs':
    'Read Shoolini University Online guides on UGC-entitled MBA, MCA, BBA, B.Com & BCA degrees, fees, scholarships, Pay After Placement, and career roadmaps.',
  '/privacy-policy':
    'Read the Privacy Policy explaining how Shoolini University Online collects, protects, and uses student admission enquiry information.',
  '/terms':
    'Review Terms of Use, disclaimers, and copyright attribution for the Shoolini University Online Information Portal.',
  '/shoolini-university-online/privacy-policy':
    'Read the Privacy Policy explaining how Shoolini University Online collects, protects, and uses student admission enquiry information.',
  '/shoolini-university-online/terms':
    'Review Terms of Use, disclaimers, and copyright attribution for the Shoolini University Online Information Portal.',
};

const PATH_TO_CANONICAL: Record<string, string> = {
  '/': LANDING_CANONICAL,
  '/shoolini-university-online': LANDING_CANONICAL,
  '/shoolini-university-online/programme': LANDING_CANONICAL,
  '/shoolini-university-online/approvals': LANDING_CANONICAL,
  '/shoolini-university-online/eligibility': LANDING_CANONICAL,
  '/shoolini-university-online/application-process': LANDING_CANONICAL,
  '/shoolini-university-online/about-us': LANDING_CANONICAL,
  '/shoolini-university-online/why-us': LANDING_CANONICAL,
  '/programme': LANDING_CANONICAL,
  '/approvals': LANDING_CANONICAL,
  '/eligibility': LANDING_CANONICAL,
  '/application-process': LANDING_CANONICAL,
  '/about-us': LANDING_CANONICAL,
  '/why-us': LANDING_CANONICAL,
  '/blogs': '/blogs',
  '/shoolini-university-online/blogs': '/blogs',
  '/privacy-policy': '/shoolini-university-online/privacy-policy',
  '/terms': '/shoolini-university-online/terms',
  '/shoolini-university-online/privacy-policy': '/shoolini-university-online/privacy-policy',
  '/shoolini-university-online/terms': '/shoolini-university-online/terms',
};

const DEFAULT_META_KEYWORDS =
  'Shoolini University Online, Solan University Online Degree, Online MBA, Online MCA, Online BBA, Online BCA, Online BCOM, Online MA, Online MCom, Online MSc, Shoolini Online Eligibility Criteria, Shoolini University Online Application Process, UGC Entitled Online Degree, Pay After Placement';

const SAFE_CANONICAL_PATH_RE = /^\/[a-zA-Z0-9/_-]{0,160}$/;
const INITIAL_LANDING_JSONLD: string | null =
  typeof window !== 'undefined' &&
  (PATH_TO_SECTION[window.location.pathname.replace(/\/+$/, '') || '/'] !== undefined)
    ? document.getElementById('shoolini-page-jsonld')?.textContent || null
    : null;

function resolveBlogCanonicalUrl(origin: string, post: BlogPost): string {
  const raw = (post.canonicalUrl || '').trim();
  if (raw.startsWith('/') && SAFE_CANONICAL_PATH_RE.test(raw)) {
    return `${origin}${raw.replace(/\/+$/, '')}`;
  }
  if (/^https?:\/\//i.test(raw)) {
    try {
      const parsed = new URL(raw);
      if (parsed.origin === origin) {
        return `${parsed.origin}${parsed.pathname.replace(/\/+$/, '')}`;
      }
    } catch {
      // Fallback below
    }
  }
  return `${origin}/blogs/${post.id}`;
}

function removeMetaTag(attr: 'name' | 'property', key: string) {
  document.querySelector(`meta[${attr}="${key}"]`)?.remove();
}

function removeCanonicalTag() {
  document.querySelector('link[rel="canonical"]')?.remove();
}

function setCanonicalTag(href: string) {
  let canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!canonical) {
    canonical = document.createElement('link');
    canonical.rel = 'canonical';
    document.head.appendChild(canonical);
  }
  canonical.href = href;
}

function replacePageJsonLd(graphItems: unknown[] | null, rawJson?: string | null) {
  document.getElementById('shoolini-blog-jsonld')?.remove();
  const existing = document.getElementById('shoolini-page-jsonld') as HTMLScriptElement | null;
  if (!graphItems && !rawJson) {
    existing?.remove();
    return;
  }
  let ldScript = existing;
  if (!ldScript) {
    ldScript = document.createElement('script');
    ldScript.id = 'shoolini-page-jsonld';
    ldScript.type = 'application/ld+json';
    document.head.appendChild(ldScript);
  }
  ldScript.textContent =
    rawJson ??
    JSON.stringify({
      '@context': 'https://schema.org',
      '@graph': graphItems,
    }).replace(/</g, '\\u003c');
}

function makeBaseOrgGraph(origin: string) {
  return [
    {
      '@type': 'WebSite',
      name: 'Shoolini University Online',
      alternateName: 'Shoolini Online Degree Programs',
      url: `${origin}/shoolini-university-online`,
    },
    {
      '@type': 'EducationalOrganization',
      name: 'Shoolini University Online',
      alternateName: 'Shoolini University Solan Online Degree Programs',
      url: `${origin}/shoolini-university-online`,
      logo: `${origin}/icon-512x512.png`,
      image: `${origin}/og-shoolini-online.png`,
      telephone: '+91-6388603391',
    },
  ];
}

function upsertMetaTag(attr: 'name' | 'property', key: string, content: string) {
  let tag = document.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!tag) {
    tag = document.createElement('meta');
    tag.setAttribute(attr, key);
    document.head.appendChild(tag);
  }
  tag.content = content;
}

function syncSeoHead(
  pathname: string,
  blogPost?: BlogPost | null,
  activeCategory?: BlogCategory | null
) {
  const cleanPath =
    pathname === '/' ? LANDING_CANONICAL : pathname.replace(/\/+$/, '') || LANDING_CANONICAL;
  const origin = window.location.origin;

  if (cleanPath === '/admin' || cleanPath.startsWith('/admin/')) {
    document.title = 'Shoolini University Online | Admin CMS';
    upsertMetaTag('name', 'robots', 'noindex, nofollow');
    upsertMetaTag('name', 'description', 'Protected administration panel for Shoolini University Online.');
    removeCanonicalTag();
    removeMetaTag('property', 'og:url');
    replacePageJsonLd(null);
    return;
  }

  const defaultOgImageUrl = `${origin}/og-shoolini-online.png`;

  if (blogPost) {
    const resolvedCanonical = resolveBlogCanonicalUrl(origin, blogPost);
    setCanonicalTag(resolvedCanonical);

    const title = blogPost.seoTitle || blogPost.title;
    const description = blogPost.metaDescription || blogPost.excerpt;
    const keywords = blogPost.keywords.join(', ') || DEFAULT_META_KEYWORDS;
    const robots = blogPost.robots || 'index, follow';
    const catSlug = blogPost.categorySlug || 'admissions-and-ugc-guides';
    const rawOgImg = blogPost.ogImage || blogPost.image;
    const safeImage = isSafeBlogImageUrl(rawOgImg)
      ? rawOgImg.startsWith('http')
        ? rawOgImg
        : `${origin}${rawOgImg}`
      : defaultOgImageUrl;

    document.title = title;
    upsertMetaTag('name', 'description', description);
    upsertMetaTag('name', 'keywords', keywords);
    upsertMetaTag('name', 'robots', robots);
    upsertMetaTag('property', 'og:type', 'article');
    upsertMetaTag('property', 'og:url', resolvedCanonical);
    upsertMetaTag('property', 'og:title', blogPost.ogTitle || title);
    upsertMetaTag('property', 'og:description', blogPost.ogDescription || description);
    upsertMetaTag('property', 'og:image', safeImage);
    upsertMetaTag('name', 'twitter:title', blogPost.ogTitle || title);
    upsertMetaTag('name', 'twitter:description', blogPost.ogDescription || description);
    upsertMetaTag('name', 'twitter:image', safeImage);

    const graphItems: unknown[] = [
      ...makeBaseOrgGraph(origin),
      {
        '@type': 'BlogPosting',
        headline: blogPost.title,
        description,
        image: safeImage,
        author: {
          '@type': 'Person',
          name: blogPost.author || 'Shoolini University Online',
        },
        publisher: {
          '@type': 'Organization',
          name: 'Shoolini University Online',
          logo: {
            '@type': 'ImageObject',
            url: `${origin}/icon-512x512.png`,
          },
        },
        datePublished: blogPost.publishedAt || blogPost.createdAt,
        dateModified: blogPost.updatedAt,
        mainEntityOfPage: {
          '@type': 'WebPage',
          '@id': resolvedCanonical,
        },
        keywords,
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Home',
            item: `${origin}/shoolini-university-online`,
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: 'Blogs',
            item: `${origin}/blogs`,
          },
          {
            '@type': 'ListItem',
            position: 3,
            name: blogPost.category || 'Guides',
            item: `${origin}/blogs/category/${encodeURIComponent(catSlug)}`,
          },
          {
            '@type': 'ListItem',
            position: 4,
            name: blogPost.title,
            item: resolvedCanonical,
          },
        ],
      },
    ];

    const validFaqs = Array.isArray(blogPost.faqs)
      ? blogPost.faqs.filter((f) => f.question?.trim() && f.answer?.trim())
      : [];
    if (validFaqs.length > 0) {
      graphItems.push({
        '@type': 'FAQPage',
        mainEntity: validFaqs.map((f) => ({
          '@type': 'Question',
          name: f.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: f.answer,
          },
        })),
      });
    }

    replacePageJsonLd(graphItems);
    return;
  }

  if (activeCategory) {
    const resolvedCanonical = `${origin}/blogs/category/${encodeURIComponent(activeCategory.slug)}`;
    setCanonicalTag(resolvedCanonical);
    const title = activeCategory.seoTitle || `${activeCategory.name} | Shoolini University Online`;
    const description =
      activeCategory.metaDescription ||
      activeCategory.description ||
      DEFAULT_META_DESCRIPTION;
    document.title = title;
    upsertMetaTag('name', 'description', description);
    upsertMetaTag('name', 'robots', 'index, follow');
    upsertMetaTag('property', 'og:type', 'website');
    upsertMetaTag('property', 'og:url', resolvedCanonical);
    upsertMetaTag('property', 'og:title', title);
    upsertMetaTag('property', 'og:description', description);
    upsertMetaTag('property', 'og:image', defaultOgImageUrl);
    upsertMetaTag('name', 'twitter:title', title);
    upsertMetaTag('name', 'twitter:description', description);
    upsertMetaTag('name', 'twitter:image', defaultOgImageUrl);

    replacePageJsonLd([
      ...makeBaseOrgGraph(origin),
      {
        '@type': 'CollectionPage',
        name: title,
        description,
        url: resolvedCanonical,
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${origin}/shoolini-university-online` },
          { '@type': 'ListItem', position: 2, name: 'Blogs', item: `${origin}/blogs` },
          { '@type': 'ListItem', position: 3, name: activeCategory.name, item: resolvedCanonical },
        ],
      },
    ]);
    return;
  }

  const isKnownStandardRoute = Boolean(PATH_TO_TITLE[cleanPath] || PATH_TO_SECTION[cleanPath]);
  if (!isKnownStandardRoute) {
    document.title = 'Page Not Found | Shoolini University Online';
    upsertMetaTag('name', 'description', 'The requested page could not be found on Shoolini University Online.');
    upsertMetaTag('name', 'robots', 'noindex, nofollow');
    removeCanonicalTag();
    removeMetaTag('property', 'og:url');
    replacePageJsonLd(null);
    return;
  }

  const canonicalPath = PATH_TO_CANONICAL[cleanPath] || LANDING_CANONICAL;
  const resolvedCanonical = `${origin}${canonicalPath}`;
  setCanonicalTag(resolvedCanonical);

  const pageTitle =
    PATH_TO_TITLE[cleanPath] ||
    'Shoolini University Online Degree Programs | UGC Entitled & NAAC A+';
  const pageDescription = PATH_TO_DESCRIPTION[cleanPath] || DEFAULT_META_DESCRIPTION;
  document.title = pageTitle;
  upsertMetaTag('name', 'description', pageDescription);
  upsertMetaTag('name', 'keywords', DEFAULT_META_KEYWORDS);
  upsertMetaTag('name', 'robots', 'index, follow');
  upsertMetaTag('property', 'og:type', 'website');
  upsertMetaTag('property', 'og:url', resolvedCanonical);
  upsertMetaTag('property', 'og:title', pageTitle);
  upsertMetaTag('property', 'og:description', pageDescription);
  upsertMetaTag('property', 'og:image', defaultOgImageUrl);
  upsertMetaTag('name', 'twitter:title', pageTitle);
  upsertMetaTag('name', 'twitter:description', pageDescription);
  upsertMetaTag('name', 'twitter:image', defaultOgImageUrl);

  if (canonicalPath === '/blogs') {
    replacePageJsonLd([
      ...makeBaseOrgGraph(origin),
      {
        '@type': 'CollectionPage',
        name: pageTitle,
        description: pageDescription,
        url: resolvedCanonical,
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${origin}/shoolini-university-online` },
          { '@type': 'ListItem', position: 2, name: 'Blogs', item: `${origin}/blogs` },
        ],
      },
    ]);
  } else if (canonicalPath === LANDING_CANONICAL && INITIAL_LANDING_JSONLD) {
    replacePageJsonLd(null, INITIAL_LANDING_JSONLD);
  } else {
    replacePageJsonLd(makeBaseOrgGraph(origin));
  }
}

type ActiveView =
  | { kind: 'landing' }
  | { kind: 'blogs_list'; categorySlug?: string }
  | { kind: 'blog_article'; slug: string }
  | { kind: 'not_found' }
  | { kind: 'admin' };

export default function App() {
  const [selectedCourse, setSelectedCourse] = useState('');
  const [popupOpen, setPopupOpen] = useState(false);
  const initialAutoPopupShownRef = useRef(false);
  const [popupMode, setPopupMode] = useState<PopupMode>('apply');
  const [popupContext, setPopupContext] = useState<{
    sourceType?: 'landing_page' | 'admission_page' | 'blog' | 'website';
    sourcePage?: string;
    sourceBlogTitle?: string;
    sourceBlogSlug?: string;
    formName?: string;
  }>({});
  const [hasSubmittedLead, setHasSubmittedLead] = useState(false);
  const [legalOpen, setLegalOpen] = useState(false);
  const [legalTab, setLegalTab] = useState<LegalTab>('privacy');

  const [blogPosts, setBlogPosts] = useState<BlogPost[]>(BLOG_POSTS);
  const [categories, setCategories] = useState<BlogCategory[]>(DEFAULT_BLOG_CATEGORIES);
  const [cmsSettings, setCmsSettings] = useState<CmsSettingsData>(DEFAULT_CMS_SETTINGS);

  const [currentPath, setCurrentPath] = useState<string>(() =>
    typeof window !== 'undefined' ? window.location.pathname : '/shoolini-university-online'
  );
  const [view, setView] = useState<ActiveView>({ kind: 'landing' });
  const [articleLoading, setArticleLoading] = useState(false);
  const [fetchedArticle, setFetchedArticle] = useState<BlogPost | null>(null);
  const [articleNotFound, setArticleNotFound] = useState(false);

  const refreshPublicData = useCallback(() => {
    fetchPublishedBlogs()
      .then((posts) => {
        if (posts !== null) setBlogPosts(posts);
      })
      .catch(() => {});
    fetchPublicCategories()
      .then((cats) => {
        if (cats.length > 0) setCategories(cats);
      })
      .catch(() => {});
    fetchPublicCmsSettings()
      .then((s) => {
        if (s) setCmsSettings(s);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    refreshPublicData();
  }, [refreshPublicData]);

  const applyRouteFromUrl = useCallback(() => {
    let rawPath = window.location.pathname.replace(/\/+$/, '') || '/';

    if (rawPath === '/') {
      const cleanUrl = `/shoolini-university-online${window.location.hash || ''}`;
      window.history.replaceState({}, '', cleanUrl);
      rawPath = '/shoolini-university-online';
    }

    setCurrentPath(rawPath);

    // 1. Protected Admin Routes (/admin, /admin/*)
    if (rawPath === '/admin' || rawPath.startsWith('/admin/')) {
      setPopupOpen(false);
      setLegalOpen(false);
      setView({ kind: 'admin' });
      syncSeoHead(rawPath);
      return;
    }

    // 2. Legal Modals
    if (rawPath === '/privacy-policy' || rawPath === '/shoolini-university-online/privacy-policy') {
      setView({ kind: 'landing' });
      setLegalTab('privacy');
      setLegalOpen(true);
      syncSeoHead('/shoolini-university-online/privacy-policy');
      return;
    }
    if (rawPath === '/terms' || rawPath === '/shoolini-university-online/terms') {
      setView({ kind: 'landing' });
      setLegalTab('terms');
      setLegalOpen(true);
      syncSeoHead('/shoolini-university-online/terms');
      return;
    }
    setLegalOpen(false);

    // 3. Public Blogs Hub & Category Pages
    if (rawPath === '/blogs' || rawPath === '/shoolini-university-online/blogs') {
      setView({ kind: 'blogs_list' });
      window.scrollTo({ top: 0, behavior: 'auto' });
      syncSeoHead('/blogs');
      return;
    }
    if (rawPath.startsWith('/blogs/category/')) {
      const categorySlug = decodeURIComponent(rawPath.slice('/blogs/category/'.length));
      setView({ kind: 'blogs_list', categorySlug });
      window.scrollTo({ top: 0, behavior: 'auto' });
      return;
    }

    // 4. Individual Blog Article Page (/blogs/:slug or /shoolini-university-online/blogs/:slug)
    if (
      rawPath.startsWith('/blogs/') ||
      rawPath.startsWith('/shoolini-university-online/blogs/')
    ) {
      const slug = rawPath.startsWith('/blogs/')
        ? rawPath.slice('/blogs/'.length)
        : rawPath.slice('/shoolini-university-online/blogs/'.length);
      setView({ kind: 'blog_article', slug });
      window.scrollTo({ top: 0, behavior: 'auto' });
      return;
    }

    // 5. Shoolini University Online Landing Page Sections
    const sectionId = PATH_TO_SECTION[rawPath];
    if (sectionId) {
      setView({ kind: 'landing' });
      if (sectionId !== 'top') {
        const scrollAttempt = (retriesLeft: number) => {
          const target = document.getElementById(sectionId);
          if (target) {
            target.scrollIntoView({ behavior: 'smooth' });
          } else if (retriesLeft > 0) {
            window.setTimeout(() => scrollAttempt(retriesLeft - 1), 120);
          }
        };
        window.setTimeout(() => scrollAttempt(8), 60);
      }
      syncSeoHead(rawPath);
      return;
    }

    // 6. Unknown Route -> Clean 404 (noindex) instead of Soft-404
    setPopupOpen(false);
    setView({ kind: 'not_found' });
    syncSeoHead(rawPath);
  }, []);

  useEffect(() => {
    applyRouteFromUrl();
    window.addEventListener('popstate', applyRouteFromUrl);
    return () => window.removeEventListener('popstate', applyRouteFromUrl);
  }, [applyRouteFromUrl]);

  // Resolve active blog post & dynamic head metadata
  useEffect(() => {
    if (view.kind === 'blogs_list') {
      const cat = view.categorySlug
        ? categories.find((c) => c.slug === view.categorySlug) || null
        : null;
      syncSeoHead(currentPath, null, cat);
      return;
    }

    if (view.kind !== 'blog_article') return;

    let active = true;
    const localMatch = blogPosts.find((p) => p.id === view.slug) || null;
    if (localMatch) {
      setFetchedArticle(localMatch);
      setArticleNotFound(false);
      syncSeoHead(`/blogs/${localMatch.id}`, localMatch);
    }

    setArticleLoading(!localMatch);
    fetchPublishedBlogBySlug(view.slug).then((remote) => {
      if (!active) return;
      setArticleLoading(false);
      if (remote) {
        setFetchedArticle(remote);
        setArticleNotFound(false);
        syncSeoHead(`/blogs/${remote.id}`, remote);
      } else if (!localMatch) {
        setFetchedArticle(null);
        setArticleNotFound(true);
        syncSeoHead(currentPath, null);
      }
    });

    return () => {
      active = false;
    };
  }, [view, blogPosts, categories, currentPath]);

  // Show consultation popup gently after 5s on first visit (preserves Hero LCP), then every 30s if not submitted
  useEffect(() => {
    if (
      view.kind !== 'landing' ||
      popupOpen ||
      hasSubmittedLead ||
      legalOpen
    ) {
      return;
    }
    const delayMs = initialAutoPopupShownRef.current ? 30000 : 5000;
    const timer = window.setTimeout(() => {
      initialAutoPopupShownRef.current = true;
      setPopupMode('apply');
      setPopupContext({});
      setPopupOpen(true);
    }, delayMs);
    return () => window.clearTimeout(timer);
  }, [view.kind, popupOpen, hasSubmittedLead, legalOpen]);

  const navigateUrl = useCallback(
    (nextPath: string) => {
      if (window.location.pathname !== nextPath) {
        window.history.pushState({}, '', nextPath);
      }
      applyRouteFromUrl();
    },
    [applyRouteFromUrl]
  );

  const navigateToSection = (path: string, sectionId: string) => {
    const cleanPath =
      path === '/' ? '/shoolini-university-online' : path.replace(/\/+$/, '');
    if (cleanPath === '/blogs' || cleanPath === '/shoolini-university-online/blogs') {
      navigateUrl('/blogs');
      return;
    }

    if (view.kind !== 'landing') {
      navigateUrl(cleanPath);
      return;
    }

    if (window.location.pathname !== cleanPath) {
      window.history.pushState({}, '', cleanPath);
    }
    syncSeoHead(cleanPath);
    if (sectionId === 'top') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const target = document.getElementById(sectionId);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const openConsultationPopup = (
    mode: PopupMode,
    courseAcronym?: string,
    ctx?: typeof popupContext
  ) => {
    if (courseAcronym) setSelectedCourse(courseAcronym);
    setPopupMode(mode);
    setPopupContext(ctx || {});
    setPopupOpen(true);
  };

  const openLegalModal = (tab: LegalTab) => {
    setLegalTab(tab);
    setLegalOpen(true);
    const targetPath =
      tab === 'privacy'
        ? '/shoolini-university-online/privacy-policy'
        : '/shoolini-university-online/terms';
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
    syncSeoHead(targetPath);
  };

  const closeLegalModal = () => {
    setLegalOpen(false);
    if (
      window.location.pathname.endsWith('/privacy-policy') ||
      window.location.pathname.endsWith('/terms')
    ) {
      window.history.pushState({}, '', '/shoolini-university-online');
      syncSeoHead('/shoolini-university-online');
    }
  };

  if (view.kind === 'admin') {
    return (
      <Suspense
        fallback={
          <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] p-8">
            <p className="text-sm font-semibold text-gray-500">Loading CMS portal...</p>
          </div>
        }
      >
        <AdminApp
          currentPath={currentPath}
          onNavigateUrl={navigateUrl}
          onPublicBlogsChanged={refreshPublicData}
        />
      </Suspense>
    );
  }

  const activeArticle =
    view.kind === 'blog_article'
      ? fetchedArticle || blogPosts.find((p) => p.id === view.slug) || null
      : null;

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#1E2430] overflow-x-hidden">
      <Navbar
        onApplyClick={() => openConsultationPopup('apply')}
        onNavigate={navigateToSection}
      />

      <main className="flex-1">
        {view.kind === 'not_found' ? (
          <section className="min-h-[65vh] flex items-center justify-center bg-[#F8FAFC] px-4 py-16">
            <div className="max-w-lg w-full bg-white rounded-2xl border border-gray-200 p-8 text-center shadow-xs space-y-4">
              <p className="text-xs font-extrabold uppercase tracking-wider text-[#FC1846]">
                Error 404
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#111827]">
                Page Not Found
              </h1>
              <p className="text-sm text-gray-600 leading-relaxed">
                The page you requested does not exist or may have moved. Explore our UGC-entitled
                online degree programs or career guides below.
              </p>
              <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
                <a
                  href="/shoolini-university-online"
                  onClick={(e) => {
                    e.preventDefault();
                    navigateUrl('/shoolini-university-online');
                  }}
                  className="shoolini-gradient-btn text-white text-sm font-semibold px-5 py-2.5 rounded-lg cursor-pointer"
                >
                  Go to Homepage
                </a>
                <a
                  href="/blogs"
                  onClick={(e) => {
                    e.preventDefault();
                    navigateUrl('/blogs');
                  }}
                  className="border border-gray-300 bg-white hover:bg-gray-50 text-gray-800 text-sm font-semibold px-5 py-2.5 rounded-lg cursor-pointer"
                >
                  Browse Blogs
                </a>
              </div>
            </div>
          </section>
        ) : view.kind === 'blogs_list' ? (
          <Suspense
            fallback={
              <div className="min-h-[60vh] flex items-center justify-center p-8">
                <p className="text-sm font-semibold text-gray-500">Loading blogs...</p>
              </div>
            }
          >
            <PublicBlogsPage
              posts={blogPosts}
              categories={categories}
              activeCategorySlug={view.categorySlug}
              onNavigateHome={() => navigateUrl('/shoolini-university-online')}
              onSelectCategory={(catSlug) =>
                navigateUrl(catSlug ? `/blogs/category/${encodeURIComponent(catSlug)}` : '/blogs')
              }
              onOpenBlog={(post) => navigateUrl(`/blogs/${encodeURIComponent(post.id)}`)}
              onOpenApply={() =>
                openConsultationPopup('apply', undefined, {
                  sourceType: 'blog',
                  sourcePage: currentPath,
                  formName: 'Blog Hub Consultation Modal',
                })
              }
            />
          </Suspense>
        ) : view.kind === 'blog_article' ? (
          articleLoading && !activeArticle ? (
            <div className="min-h-[60vh] flex items-center justify-center p-8">
              <p className="text-sm font-semibold text-gray-500">Loading article...</p>
            </div>
          ) : (
            <Suspense
              fallback={
                <div className="min-h-[60vh] flex items-center justify-center p-8">
                  <p className="text-sm font-semibold text-gray-500">Loading article...</p>
                </div>
              }
            >
              <PublicBlogArticlePage
                post={articleNotFound ? null : activeArticle}
                relatedPosts={blogPosts
                  .filter((p) => p.id !== view.slug)
                  .slice(0, 3)}
                defaultCta={{
                  heading: cmsSettings.defaultCtaHeading,
                  description: cmsSettings.defaultCtaDescription,
                  buttonText: cmsSettings.defaultCtaButtonText,
                }}
                onBackToBlogs={() => navigateUrl('/blogs')}
                onNavigateHome={() => navigateUrl('/shoolini-university-online')}
                onSelectCategory={(slug) =>
                  navigateUrl(`/blogs/category/${encodeURIComponent(slug)}`)
                }
                onOpenBlog={(post) => navigateUrl(`/blogs/${encodeURIComponent(post.id)}`)}
                onOpenApplyModal={(course) =>
                  openConsultationPopup('apply', course, {
                    sourceType: 'blog',
                    sourcePage: `/blogs/${view.slug}`,
                    sourceBlogTitle: activeArticle?.title,
                    sourceBlogSlug: activeArticle?.id,
                    formName: 'Blog Article CTA Modal',
                  })
                }
                onLeadSubmitted={() => setHasSubmittedLead(true)}
              />
            </Suspense>
          )
        ) : (
          <>
            <HeroSection
              selectedCourse={selectedCourse}
              onCourseChange={setSelectedCourse}
              onDownloadBrochure={() => openConsultationPopup('brochure', selectedCourse || 'MBA')}
              onFormSubmitted={() => setHasSubmittedLead(true)}
            />

            <ApprovalsSection />

            <CoursesSection
              onApplyCourse={(acronym) => openConsultationPopup('apply', acronym)}
              onDownloadCourseBrochure={(course) => openConsultationPopup('brochure', course.acronym)}
            />

            <ThinkCareerSection />

            <Suspense fallback={<div className="min-h-[320px]" aria-hidden="true" />}>
              <EligibilitySection onGetGuidance={() => openConsultationPopup('apply')} />

              <ApplicationProcessSection />

              <PayAfterPlacementSection />

              <WhyChooseSection />

              <CareerAddonsSection
                selectedCourse={selectedCourse}
                onClaimAddon={(addonTitle, defaultCourse) =>
                  openConsultationPopup('apply', defaultCourse || selectedCourse || undefined, {
                    sourceType: 'landing_page',
                    sourcePage: '/shoolini-university-online',
                    formName: `Free Add-On: ${addonTitle}`,
                  })
                }
              />

              <LearningHighlightsSection />

              <ThinkLearningSection
                onSelectCourseExplore={() => navigateToSection('/shoolini-university-online/programme', 'programme')}
                onOpenApplyModal={() =>
                  openConsultationPopup('apply', selectedCourse || undefined, {
                    sourceType: 'landing_page',
                    sourcePage: '/shoolini-university-online',
                    formName: 'Think Learning Program Guidance',
                  })
                }
              />

              <PlacementSection />

              <LatestBlogsSection
                posts={blogPosts}
                onSelectBlog={(post) => navigateUrl(`/blogs/${encodeURIComponent(post.id)}`)}
                onViewAllBlogs={() => navigateUrl('/blogs')}
                onOpenAdminCms={() => navigateUrl('/admin/login')}
              />

              <FaqSection />
            </Suspense>
          </>
        )}
      </main>

      <Footer onOpenLegal={openLegalModal} onNavigate={navigateToSection} />

      <FloatingContactBar
        selectedCourse={selectedCourse}
        liftOnMobile={view.kind === 'blog_article'}
      />

      {popupOpen && (
        <Suspense fallback={null}>
          <ConsultationPopupModal
            isOpen={popupOpen}
            mode={popupMode}
            initialCourse={selectedCourse}
            sourceContext={popupContext}
            onClose={() => setPopupOpen(false)}
            onSubmitted={() => setHasSubmittedLead(true)}
          />
        </Suspense>
      )}

      {legalOpen && (
        <Suspense fallback={null}>
          <LegalModal
            isOpen={legalOpen}
            tab={legalTab}
            onTabChange={(nextTab) => openLegalModal(nextTab)}
            onClose={closeLegalModal}
          />
        </Suspense>
      )}
    </div>
  );
}
