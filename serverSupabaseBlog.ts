import {
  BLOG_DEFAULT_IMAGES,
  BLOG_POSTS,
  type BlogAuthor,
  type BlogCategory,
  type BlogFaqItem,
  type BlogPost,
  type BlogStatus,
  CENTRAL_LEADS_SUPABASE_URL,
  type CtaConfig,
  DEFAULT_BLOG_AUTHORS,
  DEFAULT_BLOG_CATEGORIES,
  DEFAULT_CMS_SETTINGS,
  type LeadRecord,
  type MediaItem,
  WEBSITE_ID,
  WEBSITE_NAME,
} from './src/data/universityData.ts';
import {
  BLOG_SLUG_RE,
  estimateReadTime,
  normalizeBlogStatus,
  slugifyBlogTitle,
  splitBlogContent,
} from './src/utils/blogValidation.ts';
import {
  extractHtmlPlainText,
  isRichHtmlContent,
  legacyMarkdownToHtml,
  sanitizeBlogHtml,
} from './src/utils/htmlSanitizer.ts';

export const PORTAL_WEBSITE_ID = WEBSITE_ID; // 'shoolini'
export const PORTAL_WEBSITE_NAME = WEBSITE_NAME; // 'Shoolini'
const BLOG_IMAGES_BUCKET = 'blog-images';
const CMS_META_BUCKET = 'cms-meta';
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface SupabaseBlogRow {
  id: string;
  website_id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  content: string | null;
  featured_image_url: string | null;
  meta_title: string | null;
  meta_description: string | null;
  focus_keyword: string | null;
  canonical_url: string | null;
  status: string;
  created_by: string | null;
  published_at: string | null;
  created_at: string;
  updated_at: string;
  // Optional extended PostgreSQL columns (when migration SQL has been run)
  content_html?: string | null;
  category_name?: string | null;
  category_slug?: string | null;
  tags?: string[] | null;
  author_name?: string | null;
  author_id?: string | null;
  image_alt?: string | null;
  image_title?: string | null;
  primary_keyword?: string | null;
  og_title?: string | null;
  og_description?: string | null;
  og_image?: string | null;
  robots?: string | null;
  faqs_json?: BlogFaqItem[] | null;
  cta_json?: CtaConfig | null;
  show_toc?: boolean | null;
  scheduled_at?: string | null;
}

export interface PostMetaEntry {
  workflowStatus?: BlogStatus;
  scheduledAt?: string;
  category?: string;
  categorySlug?: string;
  tags?: string[];
  author?: string;
  authorId?: string;
  imageAlt?: string;
  imageTitle?: string;
  primaryKeyword?: string;
  ogTitle?: string;
  ogDescription?: string;
  ogImage?: string;
  robots?: 'index, follow' | 'noindex, follow' | 'noindex, nofollow';
  faqs?: BlogFaqItem[];
  showToc?: boolean;
  ctaConfig?: CtaConfig;
  contentHtml?: string;
}

export interface LeadMetaEntry {
  universitySlug?: string;
  sourceType?: string;
  sourcePage?: string;
  sourceUrl?: string;
  sourceBlogTitle?: string;
  sourceBlogSlug?: string;
  formName?: string;
  referenceId?: string;
  notes?: string;
}

export interface CmsSettings {
  universityName: string;
  websiteId: string;
  defaultRobots: 'index, follow' | 'noindex, follow';
  defaultCtaHeading: string;
  defaultCtaDescription: string;
  defaultCtaButtonText: string;
  helplinePhone: string;
  supportEmail: string;
}

export interface AdminUserContext {
  token: string;
  user: {
    id: string;
    email: string;
  };
  role: string;
  assignedWebsiteId: string | null;
}

export interface SupabaseServerConfig {
  origin: string;
  serviceRoleKey: string;
  anonKey: string;
}

export function getSupabaseServerConfig():
  | { ok: true; config: SupabaseServerConfig }
  | { ok: false; error: string } {
  const rawUrl = (process.env.SUPABASE_URL || CENTRAL_LEADS_SUPABASE_URL)
    .trim()
    .replace(/^["']|["']$/g, '');
  const rawKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '')
    .trim()
    .replace(/^["']|["']$/g, '');
  const anonKey = (process.env.SUPABASE_ANON_KEY || '').trim().replace(/^["']|["']$/g, '');

  if (!rawUrl || !rawKey) {
    return {
      ok: false,
      error: 'Central Supabase credentials are not configured on the server.',
    };
  }

  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return { ok: false, error: 'Invalid SUPABASE_URL configuration.' };
  }

  if (
    parsed.protocol !== 'https:' ||
    (!parsed.hostname.endsWith('.supabase.co') && !parsed.hostname.endsWith('.supabase.in'))
  ) {
    return { ok: false, error: 'Supabase host is not permitted.' };
  }

  return {
    ok: true,
    config: {
      origin: parsed.origin,
      serviceRoleKey: rawKey,
      anonKey: anonKey || rawKey,
    },
  };
}

export function isSupabaseJwtKey(key: string): boolean {
  const trimmed = key.trim();
  return trimmed.startsWith('eyJ') && trimmed.split('.').length === 3;
}

export function buildSupabaseHeaders(
  apiKey: string,
  extraHeaders: Record<string, string> = {},
  userJwt?: string
): Record<string, string> {
  const headers: Record<string, string> = {
    apikey: apiKey,
    ...extraHeaders,
  };
  const bearer = userJwt?.trim();
  if (bearer) {
    headers.Authorization = `Bearer ${bearer}`;
  } else if (isSupabaseJwtKey(apiKey)) {
    headers.Authorization = `Bearer ${apiKey}`;
  }
  return headers;
}

async function fetchWithTimeout(url: string, init: RequestInit, ms = 10000): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

// --- OpenAPI Capability Cache (Detects Optional Extended Tables/Columns Non-Destructively) ---

interface OpenApiSchemaCache {
  tables: Record<string, Set<string>>;
  expiresAt: number;
}

let cachedSchemaCaps: OpenApiSchemaCache | null = null;

export async function getSupabaseSchemaCapabilities(
  cfg: SupabaseServerConfig
): Promise<Record<string, Set<string>>> {
  if (cachedSchemaCaps && cachedSchemaCaps.expiresAt > Date.now()) {
    return cachedSchemaCaps.tables;
  }
  const tables: Record<string, Set<string>> = {};
  try {
    const res = await fetchWithTimeout(`${cfg.origin}/rest/v1/`, {
      method: 'GET',
      headers: buildSupabaseHeaders(cfg.serviceRoleKey, {
        Accept: 'application/openapi+json',
      }),
    });
    if (res.ok) {
      const json = (await res.json().catch(() => null)) as {
        definitions?: Record<string, { properties?: Record<string, unknown> }>;
      } | null;
      for (const [tableName, def] of Object.entries(json?.definitions || {})) {
        tables[tableName] = new Set(Object.keys(def?.properties || {}));
      }
    }
  } catch {
    // Fallback gracefully to core schema
  }
  cachedSchemaCaps = {
    tables,
    expiresAt: Date.now() + 3 * 60 * 1000,
  };
  return tables;
}

// --- Persistent JSON Store inside Private Supabase Bucket (`cms-meta/shoolini/*.json`) ---

async function readCmsMetaJson<T>(
  cfg: SupabaseServerConfig,
  fileKey: string,
  fallback: T
): Promise<T> {
  const objectPath = `${PORTAL_WEBSITE_ID}/${fileKey}`;
  try {
    const res = await fetchWithTimeout(
      `${cfg.origin}/storage/v1/object/${CMS_META_BUCKET}/${objectPath}`,
      {
        method: 'GET',
        headers: buildSupabaseHeaders(cfg.serviceRoleKey),
      }
    );
    if (!res.ok) return fallback;
    const data = (await res.json().catch(() => null)) as T | null;
    return data ?? fallback;
  } catch {
    return fallback;
  }
}

async function writeCmsMetaJson<T>(
  cfg: SupabaseServerConfig,
  fileKey: string,
  data: T
): Promise<boolean> {
  const objectPath = `${PORTAL_WEBSITE_ID}/${fileKey}`;
  try {
    const bodyStr = JSON.stringify(data);
    const res = await fetchWithTimeout(
      `${cfg.origin}/storage/v1/object/${CMS_META_BUCKET}/${objectPath}`,
      {
        method: 'POST',
        headers: buildSupabaseHeaders(cfg.serviceRoleKey, {
          'Content-Type': 'application/json',
          'x-upsert': 'true',
        }),
        body: bodyStr,
      }
    );
    return res.ok;
  } catch {
    return false;
  }
}

function inferCategoryFromPost(row: SupabaseBlogRow): { name: string; slug: string } {
  const slug = (row.slug || '').toLowerCase();
  const focus = (row.focus_keyword || '').toLowerCase();
  if (slug.includes('ai') || slug.includes('mca') || slug.includes('bca') || focus.includes('ai')) {
    return { name: 'Tech, AI & MCA', slug: 'tech-ai-and-mca' };
  }
  if (
    slug.includes('mba') ||
    slug.includes('placement') ||
    slug.includes('entrepreneurship') ||
    focus.includes('placement')
  ) {
    return { name: 'MBA & Business', slug: 'mba-and-business' };
  }
  return { name: 'Admissions & UGC Guides', slug: 'admissions-and-ugc-guides' };
}

export function mapRowToBlogPost(
  row: SupabaseBlogRow,
  metaMap?: Record<string, PostMetaEntry>,
  authorsList?: BlogAuthor[]
): BlogPost {
  const meta = metaMap?.[row.id] || metaMap?.[row.slug] || {};
  const rawHtmlOrMd =
    (meta.contentHtml || row.content_html || row.content || '').trim();
  const contentHtml = isRichHtmlContent(rawHtmlOrMd)
    ? sanitizeBlogHtml(rawHtmlOrMd)
    : legacyMarkdownToHtml(rawHtmlOrMd);
  const plainText = extractHtmlPlainText(contentHtml);
  const body = plainText ? splitBlogContent(plainText) : [];

  const createdIso = (row.created_at || new Date().toISOString()).slice(0, 10);
  const updatedIso = (row.updated_at || row.created_at || new Date().toISOString()).slice(0, 10);
  const publishedIso = row.published_at ? row.published_at.slice(0, 10) : '';

  const effectiveStatus: BlogStatus =
    row.status === 'published'
      ? 'published'
      : normalizeBlogStatus(meta.workflowStatus || row.status);

  const focusKw = (row.focus_keyword || '').trim();
  const inferredCat = inferCategoryFromPost(row);
  const category = (meta.category || row.category_name || inferredCat.name).trim();
  const categorySlug = (meta.categorySlug || row.category_slug || slugifyBlogTitle(category)).trim();
  const tags = Array.isArray(meta.tags)
    ? meta.tags
    : Array.isArray(row.tags)
      ? row.tags
      : [focusKw].filter(Boolean);

  const authorId = (meta.authorId || row.author_id || 'author-editorial').trim();
  const matchedAuthor = authorsList?.find((a) => a.id === authorId);
  const author = (
    meta.author ||
    row.author_name ||
    matchedAuthor?.name ||
    'Shoolini University Online Editorial'
  ).trim();

  const keywords = Array.from(
    new Set(
      [focusKw, meta.primaryKeyword || row.primary_keyword || '', ...tags, 'Shoolini University Online']
        .map((k) => k.trim())
        .filter(Boolean)
    )
  );

  const canonicalRaw = (row.canonical_url || `/blogs/${row.slug}`).trim();
  const robots =
    effectiveStatus !== 'published'
      ? 'noindex, follow'
      : meta.robots ||
        (row.robots === 'noindex, follow' || row.robots === 'noindex, nofollow'
          ? row.robots
          : 'index, follow');

  return {
    dbId: row.id,
    websiteId: row.website_id,
    id: row.slug,
    title: row.title,
    excerpt: (row.excerpt || '').trim(),
    image: (row.featured_image_url || '').trim() || BLOG_DEFAULT_IMAGES[0].url,
    imageAlt: (meta.imageAlt || row.image_alt || row.title).trim(),
    imageTitle: (meta.imageTitle || row.image_title || row.title).trim(),
    category,
    categorySlug,
    tags,
    readTime: estimateReadTime(plainText || row.excerpt || row.title),
    author,
    authorId,
    authorBio: matchedAuthor?.bio,
    authorAvatar: matchedAuthor?.avatarUrl || '/icon-512x512.png',
    status: effectiveStatus,
    scheduledAt: meta.scheduledAt || row.scheduled_at || undefined,
    publishedAt: publishedIso,
    createdAt: createdIso,
    updatedAt: updatedIso,
    seoTitle: (row.meta_title || row.title).trim(),
    metaDescription: (row.meta_description || row.excerpt || '').trim(),
    focusKeyword: focusKw,
    primaryKeyword: (meta.primaryKeyword || row.primary_keyword || focusKw).trim(),
    canonicalUrl: canonicalRaw,
    ogTitle: (meta.ogTitle || row.og_title || row.meta_title || row.title).trim(),
    ogDescription: (
      meta.ogDescription ||
      row.og_description ||
      row.meta_description ||
      row.excerpt ||
      ''
    ).trim(),
    ogImage: (meta.ogImage || row.og_image || row.featured_image_url || BLOG_DEFAULT_IMAGES[0].url).trim(),
    keywords,
    robots,
    content: contentHtml || rawHtmlOrMd,
    contentHtml,
    body,
    faqs: Array.isArray(meta.faqs) ? meta.faqs : Array.isArray(row.faqs_json) ? row.faqs_json : [],
    showToc: meta.showToc !== undefined ? meta.showToc : row.show_toc !== false,
    ctaConfig: meta.ctaConfig || row.cta_json || undefined,
  };
}

function buildTargetFilter(targetIdOrSlug: string): string | null {
  const cleaned = targetIdOrSlug.trim();
  if (UUID_RE.test(cleaned)) {
    return `id=eq.${encodeURIComponent(cleaned)}&website_id=eq.${PORTAL_WEBSITE_ID}`;
  }
  if (BLOG_SLUG_RE.test(cleaned)) {
    return `slug=eq.${encodeURIComponent(cleaned)}&website_id=eq.${PORTAL_WEBSITE_ID}`;
  }
  return null;
}

function normalizeCanonicalForStorage(rawCanonical: string, slug: string): string {
  const trimmed = (rawCanonical || '').trim();
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  return trimmed.startsWith('/') ? trimmed : `/blogs/${slug}`;
}

// --- Supabase Auth, Password Reset & First-Admin Registration Lock ---

export async function getAdminRegistrationStatus(): Promise<{
  ok: boolean;
  hasAnyAdmin: boolean;
  websiteId: string;
  websiteName: string;
}> {
  const cfgRes = getSupabaseServerConfig();
  if (!cfgRes.ok) {
    return {
      ok: false,
      hasAnyAdmin: true, // fail closed
      websiteId: PORTAL_WEBSITE_ID,
      websiteName: PORTAL_WEBSITE_NAME,
    };
  }
  const cfg = cfgRes.config;
  const res = await fetchWithTimeout(
    `${cfg.origin}/rest/v1/blog_admins?select=user_id&limit=1`,
    {
      method: 'GET',
      headers: buildSupabaseHeaders(cfg.serviceRoleKey),
    }
  );
  if (!res.ok) {
    return {
      ok: false,
      hasAnyAdmin: true,
      websiteId: PORTAL_WEBSITE_ID,
      websiteName: PORTAL_WEBSITE_NAME,
    };
  }
  const rows = (await res.json().catch(() => [])) as Array<{ user_id: string }>;
  return {
    ok: true,
    hasAnyAdmin: Array.isArray(rows) && rows.length > 0,
    websiteId: PORTAL_WEBSITE_ID,
    websiteName: PORTAL_WEBSITE_NAME,
  };
}

let firstAdminRegistrationQueue: Promise<unknown> = Promise.resolve();

export async function registerFirstSupabaseAdmin(
  email: string,
  password: string
): Promise<
  | { ok: true; context: AdminUserContext }
  | { ok: false; status: number; error: string }
> {
  const run = firstAdminRegistrationQueue.then(async () => {
    const statusRes = await getAdminRegistrationStatus();
    if (statusRes.hasAnyAdmin) {
      return {
        ok: false as const,
        status: 403,
        error: 'Administrator registration is locked because an administrator account already exists.',
      };
    }

    const cfgRes = getSupabaseServerConfig();
    if (!cfgRes.ok) return { ok: false as const, status: 503, error: cfgRes.error };
    const cfg = cfgRes.config;

    const cleanEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanEmail) || password.length < 8) {
      return {
        ok: false as const,
        status: 400,
        error: 'Valid email and 8+ character password are required.',
      };
    }

    const signupRes = await fetchWithTimeout(`${cfg.origin}/auth/v1/admin/users`, {
      method: 'POST',
      headers: buildSupabaseHeaders(cfg.serviceRoleKey, {
        'Content-Type': 'application/json',
      }),
      body: JSON.stringify({ email: cleanEmail, password, email_confirm: true }),
    });
    const userJson = (await signupRes.json().catch(() => null)) as { id?: string; msg?: string } | null;
    if (!signupRes.ok || !userJson?.id) {
      return {
        ok: false as const,
        status: 400,
        error: userJson?.msg || 'Unable to register administrator.',
      };
    }

    const assignRes = await fetchWithTimeout(`${cfg.origin}/rest/v1/blog_admins`, {
      method: 'POST',
      headers: buildSupabaseHeaders(cfg.serviceRoleKey, {
        'Content-Type': 'application/json',
      }),
      body: JSON.stringify({
        user_id: userJson.id,
        role: 'website_admin',
        website_id: PORTAL_WEBSITE_ID,
      }),
    });

    if (!assignRes.ok) {
      await fetchWithTimeout(`${cfg.origin}/auth/v1/admin/users/${encodeURIComponent(userJson.id)}`, {
        method: 'DELETE',
        headers: buildSupabaseHeaders(cfg.serviceRoleKey),
      }).catch(() => {});
      return {
        ok: false as const,
        status: 500,
        error: 'Unable to assign administrator role in database. Please verify schema setup.',
      };
    }

    return signInSupabaseAdmin(cleanEmail, password);
  });

  firstAdminRegistrationQueue = run.catch(() => {});
  return run;
}

export async function sendSupabasePasswordReset(
  email: string,
  redirectTo: string
): Promise<{ ok: true } | { ok: false; status: number; error: string }> {
  const cfgRes = getSupabaseServerConfig();
  if (!cfgRes.ok) return { ok: false, status: 503, error: cfgRes.error };
  const cfg = cfgRes.config;

  const cleanEmail = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanEmail)) {
    return { ok: false, status: 400, error: 'Please enter a valid admin email address.' };
  }

  const res = await fetchWithTimeout(`${cfg.origin}/auth/v1/recover`, {
    method: 'POST',
    headers: {
      apikey: cfg.anonKey,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ email: cleanEmail, redirect_to: redirectTo }),
  });

  if (!res.ok) {
    const errJson = (await res.json().catch(() => null)) as {
      msg?: string;
      message?: string;
      error_description?: string;
      error?: string;
    } | null;
    const rawMsg = (
      errJson?.msg ||
      errJson?.error_description ||
      errJson?.message ||
      errJson?.error ||
      ''
    ).trim();
    if (res.status === 429 || /rate limit|once every|too many/i.test(rawMsg)) {
      return {
        ok: false,
        status: 429,
        error:
          'Supabase email limit reached (default SMTP allows ~2 reset emails/hour). Wait a bit, paste your previous localhost:3000 link below, or reset directly in Supabase Dashboard → Authentication → Users.',
      };
    }
    return {
      ok: false,
      status: res.status >= 400 && res.status < 500 ? res.status : 400,
      error: rawMsg || 'Unable to send password reset email.',
    };
  }
  return { ok: true };
}

export async function completeSupabasePasswordRecovery(
  accessToken: string,
  newPassword: string
): Promise<
  | { ok: true; context: AdminUserContext }
  | { ok: false; status: number; error: string }
> {
  const cfgRes = getSupabaseServerConfig();
  if (!cfgRes.ok) return { ok: false, status: 503, error: cfgRes.error };
  const cfg = cfgRes.config;

  const cleanToken = accessToken.trim();
  if (!cleanToken || cleanToken.length > 4096) {
    return {
      ok: false,
      status: 400,
      error: 'Recovery token is missing or invalid. Please request a fresh reset email.',
    };
  }
  if (newPassword.length < 8 || newPassword.length > 128) {
    return {
      ok: false,
      status: 400,
      error: 'New password must be between 8 and 128 characters.',
    };
  }

  const updateRes = await fetchWithTimeout(`${cfg.origin}/auth/v1/user`, {
    method: 'PUT',
    headers: {
      apikey: cfg.serviceRoleKey,
      Authorization: `Bearer ${cleanToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ password: newPassword }),
  });

  const userJson = (await updateRes.json().catch(() => null)) as {
    id?: string;
    email?: string;
    msg?: string;
  } | null;

  if (!updateRes.ok || !userJson?.id) {
    return {
      ok: false,
      status: 400,
      error:
        userJson?.msg ||
        'Password reset link has expired or is invalid. Please request a new reset email.',
    };
  }

  return resolveAdminContext(cfg, cleanToken, {
    id: userJson.id,
    email: userJson.email,
  });
}

async function resolveAdminContext(
  cfg: SupabaseServerConfig,
  accessToken: string,
  user: { id: string; email?: string }
): Promise<
  | { ok: true; context: AdminUserContext }
  | { ok: false; status: number; error: string }
> {
  const adminRes = await fetchWithTimeout(
    `${cfg.origin}/rest/v1/blog_admins?user_id=eq.${encodeURIComponent(user.id)}&select=user_id,role,website_id`,
    {
      method: 'GET',
      headers: {
        apikey: cfg.serviceRoleKey,
        Authorization: `Bearer ${accessToken}`,
      },
    }
  );

  if (!adminRes.ok) {
    return {
      ok: false,
      status: 403,
      error: 'Unable to verify administrator privileges.',
    };
  }

  const rows = (await adminRes.json().catch(() => [])) as Array<{
    user_id: string;
    role: string;
    website_id: string | null;
  }>;

  const matchingRow = rows.find(
    (row) =>
      row.role === 'master_admin' ||
      (row.website_id === PORTAL_WEBSITE_ID &&
        ['admin', 'website_admin', 'editor'].includes(row.role))
  );

  if (!matchingRow) {
    return {
      ok: false,
      status: 403,
      error: `Account ${user.email || 'user'} is not authorized to manage ${PORTAL_WEBSITE_NAME} CMS.`,
    };
  }

  return {
    ok: true,
    context: {
      token: accessToken,
      user: {
        id: user.id,
        email: user.email || '',
      },
      role: matchingRow.role,
      assignedWebsiteId: matchingRow.website_id,
    },
  };
}

export async function signInSupabaseAdmin(
  email: string,
  password: string
): Promise<
  | { ok: true; context: AdminUserContext }
  | { ok: false; status: number; error: string }
> {
  const cfgRes = getSupabaseServerConfig();
  if (!cfgRes.ok) return { ok: false, status: 503, error: cfgRes.error };
  const cfg = cfgRes.config;

  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail || !password) {
    return { ok: false, status: 400, error: 'Email and password are required.' };
  }

  const authRes = await fetchWithTimeout(`${cfg.origin}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: {
      apikey: cfg.serviceRoleKey,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ email: cleanEmail, password }),
  });

  const authJson = (await authRes.json().catch(() => null)) as {
    access_token?: string;
    user?: { id?: string; email?: string };
    msg?: string;
    error_description?: string;
  } | null;

  if (!authRes.ok || !authJson?.access_token || !authJson.user?.id) {
    return {
      ok: false,
      status: 401,
      error: authJson?.error_description || authJson?.msg || 'Invalid Supabase Auth email or password.',
    };
  }

  return resolveAdminContext(cfg, authJson.access_token, {
    id: authJson.user.id,
    email: authJson.user.email || cleanEmail,
  });
}

export const ADMIN_SESSION_COOKIE_NAME = 'shoolini_cms_session';

export function parseCookieValue(
  cookieHeader: string | string[] | undefined,
  cookieName: string
): string {
  const raw = Array.isArray(cookieHeader) ? cookieHeader.join('; ') : cookieHeader || '';
  if (!raw) return '';
  for (const part of raw.split(';')) {
    const eqIdx = part.indexOf('=');
    if (eqIdx <= 0) continue;
    const key = part.slice(0, eqIdx).trim();
    if (key === cookieName) {
      const val = part.slice(eqIdx + 1).trim();
      try {
        return decodeURIComponent(val);
      } catch {
        return val;
      }
    }
  }
  return '';
}

export function isSiteAdminRole(role: string): boolean {
  return role === 'master_admin' || role === 'website_admin' || role === 'admin';
}

export function verifySameOriginOrXhr(req: {
  method?: string;
  headers: Record<string, string | string[] | undefined>;
}): boolean {
  const method = (req.method || 'GET').toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
    return true;
  }
  const secFetchSiteRaw = req.headers['sec-fetch-site'];
  const secFetchSite = (Array.isArray(secFetchSiteRaw) ? secFetchSiteRaw[0] : secFetchSiteRaw || '')
    .trim()
    .toLowerCase();
  if (secFetchSite === 'cross-site') {
    return false;
  }
  const hostRaw = req.headers.host;
  const host = (Array.isArray(hostRaw) ? hostRaw[0] : hostRaw || '').trim().toLowerCase();
  const originRaw = req.headers.origin;
  const origin = (Array.isArray(originRaw) ? originRaw[0] : originRaw || '').trim();
  if (origin) {
    if (!host) return false;
    try {
      const parsedOrigin = new URL(origin);
      return parsedOrigin.host.toLowerCase() === host;
    } catch {
      return false;
    }
  }
  const xhr = req.headers['x-requested-with'];
  const xhrVal = Array.isArray(xhr) ? xhr[0] : xhr;
  return typeof xhrVal === 'string' && xhrVal.toLowerCase() === 'xmlhttprequest';
}

export async function verifySupabaseAdminBearer(
  authHeader: string | undefined
): Promise<
  | { ok: true; context: AdminUserContext; config: SupabaseServerConfig }
  | { ok: false; status: number; error: string }
> {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return { ok: false, status: 401, error: 'Supabase authentication required.' };
  }
  const token = authHeader.slice('Bearer '.length).trim();
  if (!token || token.length > 4096) {
    return { ok: false, status: 401, error: 'Invalid authentication token.' };
  }

  const cfgRes = getSupabaseServerConfig();
  if (!cfgRes.ok) return { ok: false, status: 503, error: cfgRes.error };
  const cfg = cfgRes.config;

  const userRes = await fetchWithTimeout(`${cfg.origin}/auth/v1/user`, {
    method: 'GET',
    headers: {
      apikey: cfg.serviceRoleKey,
      Authorization: `Bearer ${token}`,
    },
  });

  if (!userRes.ok) {
    return { ok: false, status: 401, error: 'Session expired or invalid. Please sign in again.' };
  }

  const userJson = (await userRes.json().catch(() => null)) as {
    id?: string;
    email?: string;
  } | null;

  if (!userJson?.id) {
    return { ok: false, status: 401, error: 'Unable to identify authenticated user.' };
  }

  const resolved = await resolveAdminContext(cfg, token, {
    id: userJson.id,
    email: userJson.email,
  });
  if (!resolved.ok) return resolved;

  return { ok: true, context: resolved.context, config: cfg };
}

export async function verifySupabaseAdminRequest(req: {
  method?: string;
  headers: Record<string, string | string[] | undefined>;
}): Promise<
  | { ok: true; context: AdminUserContext; config: SupabaseServerConfig }
  | { ok: false; status: number; error: string }
> {
  const authRaw = req.headers.authorization;
  const authHeader = (Array.isArray(authRaw) ? authRaw[0] : authRaw || '').trim();
  const bearerToken = authHeader.startsWith('Bearer ')
    ? authHeader.slice('Bearer '.length).trim()
    : '';

  if (bearerToken) {
    return verifySupabaseAdminBearer(`Bearer ${bearerToken}`);
  }

  const cookieToken = parseCookieValue(req.headers.cookie, ADMIN_SESSION_COOKIE_NAME);
  if (!cookieToken) {
    return { ok: false, status: 401, error: 'Supabase authentication required.' };
  }

  if (!verifySameOriginOrXhr(req)) {
    return { ok: false, status: 403, error: 'Cross-site request validation failed.' };
  }

  return verifySupabaseAdminBearer(`Bearer ${cookieToken}`);
}

// --- In-Memory TTL Cache for High-Speed Public Reads & SSR ---

const PUBLIC_BLOG_CACHE_TTL_MS = 60_000;
const PUBLIC_TAXONOMY_CACHE_TTL_MS = 120_000;

let cachedPublicBlogs: { posts: BlogPost[]; expiresAt: number } | null = null;
let inflightPublicBlogs: Promise<{ ok: true; posts: BlogPost[] } | { ok: false; error: string }> | null =
  null;
let cachedCategories: { items: BlogCategory[]; expiresAt: number } | null = null;
let cachedAuthors: { items: BlogAuthor[]; expiresAt: number } | null = null;
let cachedSettings: { data: CmsSettings; expiresAt: number } | null = null;

export function invalidatePublicBlogCaches(): void {
  cachedPublicBlogs = null;
  cachedCategories = null;
  cachedAuthors = null;
  cachedSettings = null;
}

// --- Scheduled Publishing Promotion ---

async function promoteDueScheduledPosts(
  cfg: SupabaseServerConfig,
  metaMap: Record<string, PostMetaEntry>
): Promise<Record<string, PostMetaEntry>> {
  const nowMs = Date.now();
  let changed = false;
  const nextMeta = { ...metaMap };

  for (const [idKey, meta] of Object.entries(metaMap)) {
    if (meta.workflowStatus === 'scheduled' && meta.scheduledAt) {
      const schedMs = Date.parse(meta.scheduledAt);
      if (!Number.isNaN(schedMs) && schedMs <= nowMs) {
        const filter = UUID_RE.test(idKey)
          ? `id=eq.${encodeURIComponent(idKey)}&website_id=eq.${PORTAL_WEBSITE_ID}`
          : `slug=eq.${encodeURIComponent(idKey)}&website_id=eq.${PORTAL_WEBSITE_ID}`;

        const patchRes = await fetchWithTimeout(`${cfg.origin}/rest/v1/blog_posts?${filter}`, {
          method: 'PATCH',
          headers: buildSupabaseHeaders(cfg.serviceRoleKey, {
            'Content-Type': 'application/json',
          }),
          body: JSON.stringify({
            status: 'published',
            published_at: meta.scheduledAt,
            updated_at: new Date().toISOString(),
          }),
        });
        if (patchRes.ok) {
          nextMeta[idKey] = { ...meta, workflowStatus: 'published' };
          changed = true;
        }
      }
    }
  }

  if (changed) {
    await writeCmsMetaJson(cfg, 'post-meta.json', nextMeta);
    invalidatePublicBlogCaches();
  }
  return nextMeta;
}

// --- Public Published Blog Queries (Strictly Scoped to website_id = 'shoolini' & published) ---

export async function fetchPublicShooliniBlogs(): Promise<
  | { ok: true; posts: BlogPost[] }
  | { ok: false; error: string }
> {
  if (cachedPublicBlogs && cachedPublicBlogs.expiresAt > Date.now()) {
    return { ok: true, posts: cachedPublicBlogs.posts };
  }
  if (inflightPublicBlogs) {
    return inflightPublicBlogs;
  }

  inflightPublicBlogs = (async () => {
    try {
      const cfgRes = getSupabaseServerConfig();
      if (!cfgRes.ok) {
        return { ok: true as const, posts: BLOG_POSTS };
      }
      const cfg = cfgRes.config;

      const [rawMeta, authors, res] = await Promise.all([
        readCmsMetaJson<Record<string, PostMetaEntry>>(cfg, 'post-meta.json', {}),
        listShooliniAuthorsInternal(cfg),
        fetchWithTimeout(
          `${cfg.origin}/rest/v1/blog_posts?website_id=eq.${PORTAL_WEBSITE_ID}&status=eq.published&order=published_at.desc.nullslast,created_at.desc`,
          {
            method: 'GET',
            headers: buildSupabaseHeaders(cfg.serviceRoleKey),
          }
        ),
      ]);

      const metaMap = await promoteDueScheduledPosts(cfg, rawMeta);

      if (!res.ok) {
        return { ok: false as const, error: 'Failed to load published blogs.' };
      }

      const rows = (await res.json().catch(() => [])) as SupabaseBlogRow[];
      const nowMs = Date.now();
      const visibleRows = (Array.isArray(rows) ? rows : []).filter((row) => {
        if (row.status !== 'published') return false;
        if (row.published_at && Date.parse(row.published_at) > nowMs + 60_000) return false;
        const m = metaMap[row.id] || metaMap[row.slug];
        if (m?.workflowStatus && m.workflowStatus !== 'published') return false;
        return true;
      });

      const posts = visibleRows.map((row) => mapRowToBlogPost(row, metaMap, authors));
      cachedPublicBlogs = {
        posts,
        expiresAt: Date.now() + PUBLIC_BLOG_CACHE_TTL_MS,
      };
      return {
        ok: true as const,
        posts,
      };
    } catch {
      return { ok: false as const, error: 'Failed to load published blogs.' };
    } finally {
      inflightPublicBlogs = null;
    }
  })();

  return inflightPublicBlogs;
}

export async function fetchPublicShooliniBlogBySlug(slug: string): Promise<BlogPost | null> {
  if (!BLOG_SLUG_RE.test(slug.trim())) return null;
  const pub = await fetchPublicShooliniBlogs();
  if (!pub.ok) return null;
  return pub.posts.find((p) => p.id === slug.trim()) || null;
}

export async function resolvePublicBlogForSsr(slug: string): Promise<{
  post: BlogPost | null;
  available: boolean;
}> {
  if (!BLOG_SLUG_RE.test(slug.trim())) return { post: null, available: true };
  const pub = await fetchPublicShooliniBlogs();
  if (!pub.ok) return { post: null, available: false };
  return {
    post: pub.posts.find((p) => p.id === slug.trim()) || null,
    available: true,
  };
}

// --- Admin Blog CRUD ---

export async function checkShooliniSlugAvailable(
  cfg: SupabaseServerConfig,
  slug: string,
  excludeDbId?: string
): Promise<boolean> {
  if (!BLOG_SLUG_RE.test(slug)) return false;
  const res = await fetchWithTimeout(
    `${cfg.origin}/rest/v1/blog_posts?website_id=eq.${PORTAL_WEBSITE_ID}&slug=eq.${encodeURIComponent(slug)}&select=id`,
    {
      method: 'GET',
      headers: buildSupabaseHeaders(cfg.serviceRoleKey),
    }
  );
  if (!res.ok) return true;
  const rows = (await res.json().catch(() => [])) as Array<{ id: string }>;
  return !rows.some((r) => r.id !== excludeDbId);
}

export async function listAdminShooliniBlogs(
  cfg: SupabaseServerConfig,
  admin: AdminUserContext
): Promise<{ ok: true; posts: BlogPost[] } | { ok: false; status: number; error: string }> {
  const rawMeta = await readCmsMetaJson<Record<string, PostMetaEntry>>(cfg, 'post-meta.json', {});
  const metaMap = await promoteDueScheduledPosts(cfg, rawMeta);
  const authors = await listShooliniAuthorsInternal(cfg);

  const res = await fetchWithTimeout(
    `${cfg.origin}/rest/v1/blog_posts?website_id=eq.${PORTAL_WEBSITE_ID}&order=updated_at.desc,created_at.desc`,
    {
      method: 'GET',
      headers: {
        apikey: cfg.serviceRoleKey,
        Authorization: `Bearer ${admin.token}`,
      },
    }
  );

  if (!res.ok) {
    return { ok: false, status: res.status, error: 'Unable to fetch Shoolini blog posts.' };
  }

  const rows = (await res.json().catch(() => [])) as SupabaseBlogRow[];
  return {
    ok: true,
    posts: Array.isArray(rows) ? rows.map((r) => mapRowToBlogPost(r, metaMap, authors)) : [],
  };
}

function buildOptionalExtendedBlogColumns(
  caps: Record<string, Set<string>>,
  post: BlogPost
): Record<string, unknown> {
  const cols = caps.blog_posts;
  if (!cols) return {};
  const extra: Record<string, unknown> = {};
  if (cols.has('content_html')) extra.content_html = post.contentHtml || post.content;
  if (cols.has('category_name')) extra.category_name = post.category;
  if (cols.has('category_slug')) extra.category_slug = post.categorySlug;
  if (cols.has('tags')) extra.tags = post.tags || [];
  if (cols.has('author_name')) extra.author_name = post.author;
  if (cols.has('author_id')) extra.author_id = post.authorId;
  if (cols.has('image_alt')) extra.image_alt = post.imageAlt;
  if (cols.has('image_title')) extra.image_title = post.imageTitle;
  if (cols.has('primary_keyword')) extra.primary_keyword = post.primaryKeyword;
  if (cols.has('og_title')) extra.og_title = post.ogTitle;
  if (cols.has('og_description')) extra.og_description = post.ogDescription;
  if (cols.has('og_image')) extra.og_image = post.ogImage;
  if (cols.has('robots')) extra.robots = post.robots;
  if (cols.has('faqs_json')) extra.faqs_json = post.faqs || [];
  if (cols.has('cta_json')) extra.cta_json = post.ctaConfig || {};
  if (cols.has('show_toc')) extra.show_toc = post.showToc !== false;
  if (cols.has('scheduled_at')) extra.scheduled_at = post.scheduledAt || null;
  return extra;
}

function buildPostMetaEntry(post: BlogPost): PostMetaEntry {
  return {
    workflowStatus: post.status,
    scheduledAt: post.scheduledAt,
    category: post.category,
    categorySlug: post.categorySlug,
    tags: post.tags,
    author: post.author,
    authorId: post.authorId,
    imageAlt: post.imageAlt,
    imageTitle: post.imageTitle,
    primaryKeyword: post.primaryKeyword,
    ogTitle: post.ogTitle,
    ogDescription: post.ogDescription,
    ogImage: post.ogImage,
    robots: post.robots,
    faqs: post.faqs,
    showToc: post.showToc,
    ctaConfig: post.ctaConfig,
    contentHtml: post.contentHtml || post.content,
  };
}

export async function createSupabaseBlogPost(
  cfg: SupabaseServerConfig,
  admin: AdminUserContext,
  post: BlogPost
): Promise<
  | { ok: true; post: BlogPost; posts: BlogPost[] }
  | { ok: false; status: number; error: string }
> {
  const nowIso = new Date().toISOString();
  const caps = await getSupabaseSchemaCapabilities(cfg);
  const dbStatus = post.status === 'published' ? 'published' : 'draft';

  const payload = {
    website_id: PORTAL_WEBSITE_ID,
    title: post.title,
    slug: post.id,
    excerpt: post.excerpt,
    content: post.contentHtml || post.content,
    featured_image_url: post.image,
    meta_title: post.seoTitle,
    meta_description: post.metaDescription,
    focus_keyword: post.focusKeyword || null,
    canonical_url: normalizeCanonicalForStorage(post.canonicalUrl, post.id),
    status: dbStatus,
    created_by: admin.user.id,
    published_at: dbStatus === 'published' ? nowIso : null,
    updated_at: nowIso,
    ...buildOptionalExtendedBlogColumns(caps, post),
  };

  const res = await fetchWithTimeout(`${cfg.origin}/rest/v1/blog_posts`, {
    method: 'POST',
    headers: {
      apikey: cfg.serviceRoleKey,
      Authorization: `Bearer ${admin.token}`,
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
    },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const errJson = (await res.json().catch(() => null)) as { code?: string; message?: string } | null;
    if (res.status === 409 || errJson?.code === '23505') {
      return {
        ok: false,
        status: 409,
        error: `A Shoolini blog post with slug "${post.id}" already exists. Please choose another slug.`,
      };
    }
    return {
      ok: false,
      status: res.status === 403 ? 403 : 400,
      error:
        res.status === 403
          ? 'Administrator permission denied when saving blog post.'
          : 'Unable to create blog post in Supabase.',
    };
  }

  const createdRows = (await res.json().catch(() => [])) as SupabaseBlogRow[];
  const createdRow = createdRows[0];

  const metaMap = await readCmsMetaJson<Record<string, PostMetaEntry>>(cfg, 'post-meta.json', {});
  if (createdRow?.id) {
    metaMap[createdRow.id] = buildPostMetaEntry(post);
    await writeCmsMetaJson(cfg, 'post-meta.json', metaMap);
  }
  invalidatePublicBlogCaches();

  const listRes = await listAdminShooliniBlogs(cfg, admin);
  const createdPost = createdRow ? mapRowToBlogPost(createdRow, metaMap) : post;
  return {
    ok: true,
    post: createdPost,
    posts: listRes.ok ? listRes.posts : [createdPost],
  };
}

export async function updateSupabaseBlogPost(
  cfg: SupabaseServerConfig,
  admin: AdminUserContext,
  targetIdOrSlug: string,
  nextPost: BlogPost
): Promise<
  | { ok: true; post: BlogPost; posts: BlogPost[] }
  | { ok: false; status: number; error: string }
> {
  const filter = buildTargetFilter(targetIdOrSlug);
  if (!filter) {
    return { ok: false, status: 400, error: 'Invalid blog identifier.' };
  }

  const existingRes = await fetchWithTimeout(`${cfg.origin}/rest/v1/blog_posts?${filter}&limit=1`, {
    method: 'GET',
    headers: {
      apikey: cfg.serviceRoleKey,
      Authorization: `Bearer ${admin.token}`,
    },
  });
  const existingRows = (await existingRes.json().catch(() => [])) as SupabaseBlogRow[];
  const existing = existingRows[0];
  if (!existing || existing.website_id !== PORTAL_WEBSITE_ID) {
    return { ok: false, status: 404, error: 'Blog post not found in Shoolini portal.' };
  }

  const nowIso = new Date().toISOString();
  const caps = await getSupabaseSchemaCapabilities(cfg);
  const dbStatus = nextPost.status === 'published' ? 'published' : 'draft';
  const nextPublishedAt = dbStatus === 'published' ? existing.published_at || nowIso : null;

  const patchBody = {
    website_id: PORTAL_WEBSITE_ID,
    title: nextPost.title,
    slug: nextPost.id,
    excerpt: nextPost.excerpt,
    content: nextPost.contentHtml || nextPost.content,
    featured_image_url: nextPost.image,
    meta_title: nextPost.seoTitle,
    meta_description: nextPost.metaDescription,
    focus_keyword: nextPost.focusKeyword || null,
    canonical_url: normalizeCanonicalForStorage(nextPost.canonicalUrl, nextPost.id),
    status: dbStatus,
    published_at: nextPublishedAt,
    updated_at: nowIso,
    ...buildOptionalExtendedBlogColumns(caps, nextPost),
  };

  const updRes = await fetchWithTimeout(
    `${cfg.origin}/rest/v1/blog_posts?id=eq.${encodeURIComponent(existing.id)}&website_id=eq.${PORTAL_WEBSITE_ID}`,
    {
      method: 'PATCH',
      headers: {
        apikey: cfg.serviceRoleKey,
        Authorization: `Bearer ${admin.token}`,
        'Content-Type': 'application/json',
        Prefer: 'return=representation',
      },
      body: JSON.stringify(patchBody),
    }
  );

  if (!updRes.ok) {
    const errJson = (await updRes.json().catch(() => null)) as { code?: string; message?: string } | null;
    if (updRes.status === 409 || errJson?.code === '23505') {
      return {
        ok: false,
        status: 409,
        error: `Another Shoolini blog already uses slug "${nextPost.id}".`,
      };
    }
    return {
      ok: false,
      status: updRes.status === 403 ? 403 : 400,
      error:
        updRes.status === 403
          ? 'Administrator permission denied when updating blog post.'
          : 'Unable to update blog post.',
    };
  }

  const metaMap = await readCmsMetaJson<Record<string, PostMetaEntry>>(cfg, 'post-meta.json', {});
  metaMap[existing.id] = buildPostMetaEntry(nextPost);
  await writeCmsMetaJson(cfg, 'post-meta.json', metaMap);
  invalidatePublicBlogCaches();

  const updatedRows = (await updRes.json().catch(() => [])) as SupabaseBlogRow[];
  const updatedPost = updatedRows[0] ? mapRowToBlogPost(updatedRows[0], metaMap) : nextPost;
  const listRes = await listAdminShooliniBlogs(cfg, admin);
  return {
    ok: true,
    post: updatedPost,
    posts: listRes.ok ? listRes.posts : [updatedPost],
  };
}

export async function updateSupabaseBlogStatus(
  cfg: SupabaseServerConfig,
  admin: AdminUserContext,
  targetIdOrSlug: string,
  nextStatus: BlogStatus,
  scheduledAt?: string
): Promise<
  | { ok: true; post: BlogPost; posts: BlogPost[] }
  | { ok: false; status: number; error: string }
> {
  const filter = buildTargetFilter(targetIdOrSlug);
  if (!filter) {
    return { ok: false, status: 400, error: 'Invalid blog identifier.' };
  }

  const existingRes = await fetchWithTimeout(`${cfg.origin}/rest/v1/blog_posts?${filter}&limit=1`, {
    method: 'GET',
    headers: {
      apikey: cfg.serviceRoleKey,
      Authorization: `Bearer ${admin.token}`,
    },
  });
  const existingRows = (await existingRes.json().catch(() => [])) as SupabaseBlogRow[];
  const existing = existingRows[0];
  if (!existing || existing.website_id !== PORTAL_WEBSITE_ID) {
    return { ok: false, status: 404, error: 'Blog post not found in Shoolini portal.' };
  }

  const nowIso = new Date().toISOString();
  const dbStatus = nextStatus === 'published' ? 'published' : 'draft';
  const updRes = await fetchWithTimeout(
    `${cfg.origin}/rest/v1/blog_posts?id=eq.${encodeURIComponent(existing.id)}&website_id=eq.${PORTAL_WEBSITE_ID}`,
    {
      method: 'PATCH',
      headers: {
        apikey: cfg.serviceRoleKey,
        Authorization: `Bearer ${admin.token}`,
        'Content-Type': 'application/json',
        Prefer: 'return=representation',
      },
      body: JSON.stringify({
        status: dbStatus,
        published_at: dbStatus === 'published' ? existing.published_at || nowIso : null,
        updated_at: nowIso,
      }),
    }
  );

  if (!updRes.ok) {
    return { ok: false, status: updRes.status, error: 'Unable to update blog workflow status.' };
  }

  const metaMap = await readCmsMetaJson<Record<string, PostMetaEntry>>(cfg, 'post-meta.json', {});
  metaMap[existing.id] = {
    ...(metaMap[existing.id] || {}),
    workflowStatus: nextStatus,
    scheduledAt: nextStatus === 'scheduled' ? scheduledAt : undefined,
    robots: nextStatus === 'published' ? 'index, follow' : 'noindex, follow',
  };
  await writeCmsMetaJson(cfg, 'post-meta.json', metaMap);
  invalidatePublicBlogCaches();

  const updatedRows = (await updRes.json().catch(() => [])) as SupabaseBlogRow[];
  const updatedPost = updatedRows[0]
    ? mapRowToBlogPost(updatedRows[0], metaMap)
    : mapRowToBlogPost(existing, metaMap);
  const listRes = await listAdminShooliniBlogs(cfg, admin);
  return {
    ok: true,
    post: updatedPost,
    posts: listRes.ok ? listRes.posts : [updatedPost],
  };
}

export async function duplicateSupabaseBlogPost(
  cfg: SupabaseServerConfig,
  admin: AdminUserContext,
  targetIdOrSlug: string
): Promise<
  | { ok: true; post: BlogPost; posts: BlogPost[] }
  | { ok: false; status: number; error: string }
> {
  const filter = buildTargetFilter(targetIdOrSlug);
  if (!filter) return { ok: false, status: 400, error: 'Invalid blog identifier.' };

  const existingRes = await fetchWithTimeout(`${cfg.origin}/rest/v1/blog_posts?${filter}&limit=1`, {
    method: 'GET',
    headers: {
      apikey: cfg.serviceRoleKey,
      Authorization: `Bearer ${admin.token}`,
    },
  });
  const rows = (await existingRes.json().catch(() => [])) as SupabaseBlogRow[];
  const existing = rows[0];
  if (!existing) return { ok: false, status: 404, error: 'Blog post not found.' };

  const metaMap = await readCmsMetaJson<Record<string, PostMetaEntry>>(cfg, 'post-meta.json', {});
  const mapped = mapRowToBlogPost(existing, metaMap);
  const suffix = `copy-${Date.now().toString().slice(-4)}`;
  const nextSlug = `${mapped.id.slice(0, 62)}-${suffix}`;

  return createSupabaseBlogPost(cfg, admin, {
    ...mapped,
    dbId: undefined,
    id: nextSlug,
    title: `${mapped.title} (Copy)`,
    canonicalUrl: `/blogs/${nextSlug}`,
    status: 'draft',
    publishedAt: '',
    robots: 'noindex, follow',
  });
}

export async function deleteSupabaseBlogPost(
  cfg: SupabaseServerConfig,
  admin: AdminUserContext,
  targetIdOrSlug: string
): Promise<{ ok: true; posts: BlogPost[] } | { ok: false; status: number; error: string }> {
  const filter = buildTargetFilter(targetIdOrSlug);
  if (!filter) {
    return { ok: false, status: 400, error: 'Invalid blog identifier.' };
  }

  const delRes = await fetchWithTimeout(`${cfg.origin}/rest/v1/blog_posts?${filter}`, {
    method: 'DELETE',
    headers: {
      apikey: cfg.serviceRoleKey,
      Authorization: `Bearer ${admin.token}`,
      Prefer: 'return=representation',
    },
  });

  if (!delRes.ok) {
    return { ok: false, status: delRes.status, error: 'Unable to delete blog post.' };
  }

  const deletedRows = (await delRes.json().catch(() => [])) as SupabaseBlogRow[];
  if (!Array.isArray(deletedRows) || deletedRows.length === 0) {
    return { ok: false, status: 404, error: 'Blog post not found in Shoolini portal.' };
  }

  const metaMap = await readCmsMetaJson<Record<string, PostMetaEntry>>(cfg, 'post-meta.json', {});
  for (const row of deletedRows) {
    delete metaMap[row.id];
  }
  await writeCmsMetaJson(cfg, 'post-meta.json', metaMap);
  invalidatePublicBlogCaches();

  const listRes = await listAdminShooliniBlogs(cfg, admin);
  return {
    ok: true,
    posts: listRes.ok ? listRes.posts : [],
  };
}

// --- Categories, Authors, Media Library, Settings Management ---

export async function listShooliniCategories(
  cfg?: SupabaseServerConfig
): Promise<BlogCategory[]> {
  if (!cfg && cachedCategories && cachedCategories.expiresAt > Date.now()) {
    return cachedCategories.items;
  }
  const cfgRes = getSupabaseServerConfig();
  const activeCfg = cfg || (cfgRes.ok ? cfgRes.config : null);
  if (!activeCfg) return DEFAULT_BLOG_CATEGORIES;
  const stored = await readCmsMetaJson<BlogCategory[] | null>(activeCfg, 'categories.json', null);
  if (Array.isArray(stored) && stored.length > 0) {
    cachedCategories = { items: stored, expiresAt: Date.now() + PUBLIC_TAXONOMY_CACHE_TTL_MS };
    return stored;
  }
  await writeCmsMetaJson(activeCfg, 'categories.json', DEFAULT_BLOG_CATEGORIES);
  cachedCategories = {
    items: DEFAULT_BLOG_CATEGORIES,
    expiresAt: Date.now() + PUBLIC_TAXONOMY_CACHE_TTL_MS,
  };
  return DEFAULT_BLOG_CATEGORIES;
}

export async function saveShooliniCategories(
  cfg: SupabaseServerConfig,
  categories: BlogCategory[]
): Promise<BlogCategory[]> {
  await writeCmsMetaJson(cfg, 'categories.json', categories);
  cachedCategories = { items: categories, expiresAt: Date.now() + PUBLIC_TAXONOMY_CACHE_TTL_MS };
  return categories;
}

async function listShooliniAuthorsInternal(cfg: SupabaseServerConfig): Promise<BlogAuthor[]> {
  if (cachedAuthors && cachedAuthors.expiresAt > Date.now()) {
    return cachedAuthors.items;
  }
  const stored = await readCmsMetaJson<BlogAuthor[] | null>(cfg, 'authors.json', null);
  if (Array.isArray(stored) && stored.length > 0) {
    cachedAuthors = { items: stored, expiresAt: Date.now() + PUBLIC_TAXONOMY_CACHE_TTL_MS };
    return stored;
  }
  await writeCmsMetaJson(cfg, 'authors.json', DEFAULT_BLOG_AUTHORS);
  cachedAuthors = {
    items: DEFAULT_BLOG_AUTHORS,
    expiresAt: Date.now() + PUBLIC_TAXONOMY_CACHE_TTL_MS,
  };
  return DEFAULT_BLOG_AUTHORS;
}

export async function listShooliniAuthors(cfg?: SupabaseServerConfig): Promise<BlogAuthor[]> {
  const cfgRes = getSupabaseServerConfig();
  const activeCfg = cfg || (cfgRes.ok ? cfgRes.config : null);
  if (!activeCfg) return DEFAULT_BLOG_AUTHORS;
  return listShooliniAuthorsInternal(activeCfg);
}

export async function saveShooliniAuthors(
  cfg: SupabaseServerConfig,
  authors: BlogAuthor[]
): Promise<BlogAuthor[]> {
  await writeCmsMetaJson(cfg, 'authors.json', authors);
  cachedAuthors = { items: authors, expiresAt: Date.now() + PUBLIC_TAXONOMY_CACHE_TTL_MS };
  invalidatePublicBlogCaches();
  cachedAuthors = { items: authors, expiresAt: Date.now() + PUBLIC_TAXONOMY_CACHE_TTL_MS };
  return authors;
}

export async function getShooliniCmsSettings(cfg?: SupabaseServerConfig): Promise<CmsSettings> {
  if (!cfg && cachedSettings && cachedSettings.expiresAt > Date.now()) {
    return cachedSettings.data;
  }
  const cfgRes = getSupabaseServerConfig();
  const activeCfg = cfg || (cfgRes.ok ? cfgRes.config : null);
  if (!activeCfg) return DEFAULT_CMS_SETTINGS;
  const stored = await readCmsMetaJson<CmsSettings | null>(activeCfg, 'settings.json', null);
  const resolved = stored && stored.universityName ? { ...DEFAULT_CMS_SETTINGS, ...stored } : DEFAULT_CMS_SETTINGS;
  cachedSettings = { data: resolved, expiresAt: Date.now() + PUBLIC_TAXONOMY_CACHE_TTL_MS };
  return resolved;
}

export async function saveShooliniCmsSettings(
  cfg: SupabaseServerConfig,
  settings: CmsSettings
): Promise<CmsSettings> {
  const clean: CmsSettings = {
    ...DEFAULT_CMS_SETTINGS,
    ...settings,
    websiteId: PORTAL_WEBSITE_ID,
  };
  await writeCmsMetaJson(cfg, 'settings.json', clean);
  cachedSettings = { data: clean, expiresAt: Date.now() + PUBLIC_TAXONOMY_CACHE_TTL_MS };
  return clean;
}

// --- Media Library & Storage Image Upload ---

const ALLOWED_IMAGE_MIME: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
};

function matchesImageMagicBytes(buf: Buffer, mime: string): boolean {
  if (buf.length < 12) return false;
  if (mime === 'image/jpeg') {
    return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  if (mime === 'image/png') {
    return (
      buf[0] === 0x89 &&
      buf[1] === 0x50 &&
      buf[2] === 0x4e &&
      buf[3] === 0x47 &&
      buf[4] === 0x0d &&
      buf[5] === 0x0a &&
      buf[6] === 0x1a &&
      buf[7] === 0x0a
    );
  }
  if (mime === 'image/gif') {
    const hdr = buf.subarray(0, 6).toString('ascii');
    return hdr === 'GIF87a' || hdr === 'GIF89a';
  }
  if (mime === 'image/webp') {
    return (
      buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buf.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }
  return false;
}

export async function listShooliniMedia(cfg: SupabaseServerConfig): Promise<MediaItem[]> {
  const registered = await readCmsMetaJson<MediaItem[]>(cfg, 'media.json', []);
  const byUrl = new Map<string, MediaItem>();

  for (const item of registered) {
    if (item?.url) byUrl.set(item.url, item);
  }

  // Merge live files from Supabase Storage bucket `blog-images/shoolini`
  try {
    const listRes = await fetchWithTimeout(`${cfg.origin}/storage/v1/object/list/${BLOG_IMAGES_BUCKET}`, {
      method: 'POST',
      headers: buildSupabaseHeaders(cfg.serviceRoleKey, {
        'Content-Type': 'application/json',
      }),
      body: JSON.stringify({ prefix: PORTAL_WEBSITE_ID, limit: 100 }),
    });
    if (listRes.ok) {
      const files = (await listRes.json().catch(() => [])) as Array<{
        id?: string;
        name?: string;
        created_at?: string;
        metadata?: { size?: number; mimetype?: string };
      }>;
      for (const f of files) {
        if (!f.name || f.name.endsWith('/')) continue;
        const publicUrl = `${cfg.origin}/storage/v1/object/public/${BLOG_IMAGES_BUCKET}/${PORTAL_WEBSITE_ID}/${f.name}`;
        if (!byUrl.has(publicUrl)) {
          byUrl.set(publicUrl, {
            id: f.id || `storage-${f.name}`,
            fileName: f.name,
            url: publicUrl,
            altText: f.name.replace(/[-_]/g, ' ').replace(/\.[a-z0-9]+$/i, ''),
            mimeType: f.metadata?.mimetype || 'image/jpeg',
            sizeBytes: f.metadata?.size || 0,
            createdAt: f.created_at || new Date().toISOString(),
          });
        }
      }
    }
  } catch {
    // Ignore storage list hiccup
  }

  // Include default verified local images for instant media picking
  for (const def of BLOG_DEFAULT_IMAGES) {
    if (!byUrl.has(def.url)) {
      byUrl.set(def.url, {
        id: `preset-${slugifyBlogTitle(def.label)}`,
        fileName: def.label,
        url: def.url,
        altText: def.label,
        mimeType: 'image/jpeg',
        createdAt: '2026-03-01T00:00:00.000Z',
      });
    }
  }

  return Array.from(byUrl.values()).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function uploadShooliniBlogImage(
  cfg: SupabaseServerConfig,
  params: { fileName: string; mimeType: string; dataBase64: string; altText?: string }
): Promise<{ ok: true; url: string; item: MediaItem } | { ok: false; status: number; error: string }> {
  const mime = params.mimeType.trim().toLowerCase();
  const ext = ALLOWED_IMAGE_MIME[mime];
  if (!ext) {
    return {
      ok: false,
      status: 400,
      error: 'Only JPG, PNG, WEBP, and GIF images are supported.',
    };
  }

  const rawB64 = params.dataBase64.replace(/^data:[^;]+;base64,/, '').trim();
  const buffer = Buffer.from(rawB64, 'base64');
  if (buffer.length === 0 || buffer.length > 5 * 1024 * 1024) {
    return {
      ok: false,
      status: 400,
      error: 'Image size must be between 1 byte and 5 MB.',
    };
  }

  if (!matchesImageMagicBytes(buffer, mime)) {
    return {
      ok: false,
      status: 400,
      error: 'Uploaded file does not match a valid image header.',
    };
  }

  const baseName =
    params.fileName
      .toLowerCase()
      .replace(/\.[a-z0-9]+$/, '')
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || 'blog-cover';

  const storedName = `${Date.now()}-${baseName}.${ext}`;
  const objectPath = `${PORTAL_WEBSITE_ID}/${storedName}`;

  const uploadRes = await fetchWithTimeout(
    `${cfg.origin}/storage/v1/object/${BLOG_IMAGES_BUCKET}/${objectPath}`,
    {
      method: 'POST',
      headers: buildSupabaseHeaders(cfg.serviceRoleKey, {
        'Content-Type': mime,
        'x-upsert': 'true',
      }),
      body: buffer,
    }
  );

  if (!uploadRes.ok) {
    return {
      ok: false,
      status: 502,
      error: 'Unable to upload featured image to Supabase Storage.',
    };
  }

  const publicUrl = `${cfg.origin}/storage/v1/object/public/${BLOG_IMAGES_BUCKET}/${objectPath}`;
  const mediaItem: MediaItem = {
    id: `media-${Date.now()}`,
    fileName: storedName,
    url: publicUrl,
    altText: (params.altText || baseName.replace(/-/g, ' ')).slice(0, 140),
    mimeType: mime,
    sizeBytes: buffer.length,
    createdAt: new Date().toISOString(),
  };

  const existing = await readCmsMetaJson<MediaItem[]>(cfg, 'media.json', []);
  await writeCmsMetaJson(cfg, 'media.json', [mediaItem, ...existing.filter((m) => m.url !== publicUrl)]);

  return { ok: true, url: publicUrl, item: mediaItem };
}

export async function updateShooliniMediaAlt(
  cfg: SupabaseServerConfig,
  mediaId: string,
  altText: string
): Promise<MediaItem[]> {
  const list = await listShooliniMedia(cfg);
  const updated = list.map((m) => (m.id === mediaId ? { ...m, altText: altText.slice(0, 140) } : m));
  const customOnly = updated.filter((m) => !m.id.startsWith('preset-'));
  await writeCmsMetaJson(cfg, 'media.json', customOnly);
  return updated;
}

export async function deleteShooliniMediaItem(
  cfg: SupabaseServerConfig,
  mediaId: string
): Promise<{ ok: true; items: MediaItem[] } | { ok: false; error: string }> {
  const list = await listShooliniMedia(cfg);
  const target = list.find((m) => m.id === mediaId);
  if (!target) return { ok: false, error: 'Media item not found.' };
  if (target.id.startsWith('preset-')) {
    return { ok: false, error: 'Default local campus presets cannot be deleted.' };
  }

  // Attempt storage removal if it lives inside blog-images/shoolini/
  const prefix = `/storage/v1/object/public/${BLOG_IMAGES_BUCKET}/`;
  const idx = target.url.indexOf(prefix);
  if (idx !== -1) {
    const objectPath = target.url.slice(idx + prefix.length);
    await fetchWithTimeout(`${cfg.origin}/storage/v1/object/${BLOG_IMAGES_BUCKET}/${objectPath}`, {
      method: 'DELETE',
      headers: buildSupabaseHeaders(cfg.serviceRoleKey),
    }).catch(() => null);
  }

  const registered = await readCmsMetaJson<MediaItem[]>(cfg, 'media.json', []);
  const next = registered.filter((m) => m.id !== mediaId && m.url !== target.url);
  await writeCmsMetaJson(cfg, 'media.json', next);
  return { ok: true, items: await listShooliniMedia(cfg) };
}

// --- Centralized Leads Admin Queries & Meta Store ---

interface RawLeadRow {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  website_source: string;
  course: string | null;
  city: string | null;
  message: string | null;
  crm_status: string | null;
  created_at: string;
  university_name?: string | null;
  university_slug?: string | null;
  source_type?: string | null;
  source_page?: string | null;
  source_url?: string | null;
  source_blog_title?: string | null;
  source_blog_slug?: string | null;
  form_name?: string | null;
  reference_id?: string | null;
  admin_notes?: string | null;
}

export async function saveLeadAttributionMeta(
  cfg: SupabaseServerConfig,
  leadId: string,
  meta: LeadMetaEntry
): Promise<void> {
  if (!leadId) return;
  const map = await readCmsMetaJson<Record<string, LeadMetaEntry>>(cfg, 'lead-meta.json', {});
  map[leadId] = meta;
  await writeCmsMetaJson(cfg, 'lead-meta.json', map);
}

function parsePackedLeadMessage(message: string | null): LeadMetaEntry {
  if (!message) return {};
  try {
    if (message.trim().startsWith('{')) {
      return JSON.parse(message) as LeadMetaEntry;
    }
  } catch {
    // Plain text message
  }
  return {};
}

export async function listAdminLeads(
  cfg: SupabaseServerConfig,
  admin: AdminUserContext
): Promise<{ ok: true; leads: LeadRecord[] } | { ok: false; status: number; error: string }> {
  // Scope cleanly: website_admin only sees Shoolini leads; master_admin sees Shoolini + optional filter
  const isMaster = admin.role === 'master_admin';
  const scopeFilter = isMaster
    ? ''
    : `&website_source=ilike.*shoolini*`;

  const res = await fetchWithTimeout(
    `${cfg.origin}/rest/v1/leads?select=*${scopeFilter}&order=created_at.desc&limit=500`,
    {
      method: 'GET',
      headers: buildSupabaseHeaders(cfg.serviceRoleKey),
    }
  );

  if (!res.ok) {
    return { ok: false, status: res.status, error: 'Unable to fetch leads from Supabase.' };
  }

  const rows = (await res.json().catch(() => [])) as RawLeadRow[];
  const leadMetaMap = await readCmsMetaJson<Record<string, LeadMetaEntry>>(cfg, 'lead-meta.json', {});

  const leads: LeadRecord[] = (Array.isArray(rows) ? rows : []).map((row) => {
    const packed = parsePackedLeadMessage(row.message);
    const meta = { ...packed, ...(leadMetaMap[row.id] || {}) };
    const statusRaw = (row.crm_status || 'new').toLowerCase();
    const crmStatus: LeadRecord['crmStatus'] =
      statusRaw === 'contacted' ||
      statusRaw === 'qualified' ||
      statusRaw === 'enrolled' ||
      statusRaw === 'closed'
        ? statusRaw
        : 'new';

    const uniName = row.university_name || row.website_source || 'Shoolini University Online';
    const uniSlug =
      row.university_slug ||
      meta.universitySlug ||
      (uniName.toLowerCase().includes('shoolini') ? 'shoolini' : slugifyBlogTitle(uniName));

    return {
      id: row.id,
      name: row.name,
      email: row.email || '',
      phone: row.phone,
      university: uniName,
      universitySlug: uniSlug,
      course: row.course || '',
      state: row.city || '',
      sourceType: row.source_type || meta.sourceType || 'website',
      sourcePage: row.source_page || meta.sourcePage || '/shoolini-university-online',
      sourceUrl: row.source_url || meta.sourceUrl || '',
      sourceBlogTitle: row.source_blog_title || meta.sourceBlogTitle || '',
      sourceBlogSlug: row.source_blog_slug || meta.sourceBlogSlug || '',
      formName: row.form_name || meta.formName || 'Admission Enquiry Form',
      crmStatus,
      referenceId: row.reference_id || meta.referenceId || row.id.slice(0, 8).toUpperCase(),
      createdAt: row.created_at,
      notes: row.admin_notes || meta.notes || '',
    };
  });

  return { ok: true, leads };
}

export async function updateAdminLeadStatus(
  cfg: SupabaseServerConfig,
  leadId: string,
  crmStatus: LeadRecord['crmStatus'],
  notes?: string
): Promise<{ ok: true } | { ok: false; status: number; error: string }> {
  if (!UUID_RE.test(leadId)) {
    return { ok: false, status: 400, error: 'Invalid lead ID.' };
  }
  const caps = await getSupabaseSchemaCapabilities(cfg);
  const cols = caps.leads;
  const patchBody: Record<string, unknown> = { crm_status: crmStatus };
  if (notes !== undefined && cols?.has('admin_notes')) {
    patchBody.admin_notes = notes.slice(0, 500);
  }

  const res = await fetchWithTimeout(
    `${cfg.origin}/rest/v1/leads?id=eq.${encodeURIComponent(leadId)}`,
    {
      method: 'PATCH',
      headers: buildSupabaseHeaders(cfg.serviceRoleKey, {
        'Content-Type': 'application/json',
      }),
      body: JSON.stringify(patchBody),
    }
  );
  if (!res.ok) {
    return { ok: false, status: res.status, error: 'Unable to update lead status.' };
  }

  if (notes !== undefined) {
    const leadMetaMap = await readCmsMetaJson<Record<string, LeadMetaEntry>>(cfg, 'lead-meta.json', {});
    leadMetaMap[leadId] = { ...(leadMetaMap[leadId] || {}), notes: notes.slice(0, 500) };
    await writeCmsMetaJson(cfg, 'lead-meta.json', leadMetaMap);
  }

  return { ok: true };
}

// --- Owner-Only CMS User & Access Management ---

export interface CmsAdminMember {
  userId: string;
  email: string;
  role: 'master_admin' | 'website_admin' | 'editor';
  websiteId: string | null;
  isOwner: boolean;
  createdAt: string;
  lastSignInAt: string;
}

interface OwnerLockRecord {
  ownerUserId: string;
  ownerEmail: string;
}

interface SupabaseAuthUserRow {
  id: string;
  email?: string;
  created_at?: string;
  last_sign_in_at?: string | null;
}

const DESIGNATED_OWNER_EMAIL = (
  process.env.CMS_OWNER_EMAIL || 'vidyasagarchaurasiya38@gmail.com'
)
  .trim()
  .toLowerCase();

async function fetchAuthUsersMap(
  cfg: SupabaseServerConfig
): Promise<Map<string, SupabaseAuthUserRow>> {
  const map = new Map<string, SupabaseAuthUserRow>();
  const res = await fetchWithTimeout(`${cfg.origin}/auth/v1/admin/users?page=1&per_page=200`, {
    method: 'GET',
    headers: buildSupabaseHeaders(cfg.serviceRoleKey),
  });
  if (!res.ok) return map;
  const json = (await res.json().catch(() => null)) as { users?: SupabaseAuthUserRow[] } | null;
  for (const u of json?.users || []) {
    if (u?.id) map.set(u.id, u);
  }
  return map;
}

async function resolveOrInitOwnerRecord(
  cfg: SupabaseServerConfig
): Promise<OwnerLockRecord | null> {
  const existing = await readCmsMetaJson<OwnerLockRecord | null>(cfg, 'owner.json', null);
  if (existing?.ownerUserId) return existing;

  const adminsRes = await fetchWithTimeout(
    `${cfg.origin}/rest/v1/blog_admins?select=user_id,role,website_id`,
    {
      method: 'GET',
      headers: buildSupabaseHeaders(cfg.serviceRoleKey),
    }
  );
  if (!adminsRes.ok) return null;
  const rows = (await adminsRes.json().catch(() => [])) as Array<{
    user_id: string;
    role: string;
    website_id: string | null;
  }>;
  const scoped = rows.filter(
    (r) => r.role === 'master_admin' || r.website_id === PORTAL_WEBSITE_ID
  );
  if (scoped.length === 0) return null;

  const usersMap = await fetchAuthUsersMap(cfg);
  const byDesignatedEmail = scoped.find((r) => {
    const u = usersMap.get(r.user_id);
    return u?.email?.trim().toLowerCase() === DESIGNATED_OWNER_EMAIL;
  });
  const byMasterRole = scoped.find((r) => r.role === 'master_admin');
  const chosen = byDesignatedEmail || byMasterRole || scoped[0];
  const chosenEmail = usersMap.get(chosen.user_id)?.email || '';

  const record: OwnerLockRecord = {
    ownerUserId: chosen.user_id,
    ownerEmail: chosenEmail.toLowerCase(),
  };
  await writeCmsMetaJson(cfg, 'owner.json', record);
  return record;
}

export async function isCmsOwner(
  cfg: SupabaseServerConfig,
  admin: AdminUserContext
): Promise<boolean> {
  if (admin.role === 'master_admin') return true;
  if (admin.user.email && admin.user.email.trim().toLowerCase() === DESIGNATED_OWNER_EMAIL) {
    return true;
  }
  const ownerRec = await resolveOrInitOwnerRecord(cfg);
  if (!ownerRec) return false;
  return ownerRec.ownerUserId === admin.user.id;
}

export async function listCmsAdminMembers(
  cfg: SupabaseServerConfig,
  admin: AdminUserContext
): Promise<{ ok: true; members: CmsAdminMember[] } | { ok: false; status: number; error: string }> {
  const allowed = await isCmsOwner(cfg, admin);
  if (!allowed) {
    return {
      ok: false,
      status: 403,
      error: 'Only the primary website owner can view or manage CMS users.',
    };
  }

  const [adminsRes, usersMap, ownerRec] = await Promise.all([
    fetchWithTimeout(`${cfg.origin}/rest/v1/blog_admins?select=user_id,role,website_id`, {
      method: 'GET',
      headers: buildSupabaseHeaders(cfg.serviceRoleKey),
    }),
    fetchAuthUsersMap(cfg),
    resolveOrInitOwnerRecord(cfg),
  ]);

  if (!adminsRes.ok) {
    return { ok: false, status: 500, error: 'Unable to load CMS admin users.' };
  }

  const rows = (await adminsRes.json().catch(() => [])) as Array<{
    user_id: string;
    role: string;
    website_id: string | null;
  }>;

  const members: CmsAdminMember[] = rows
    .filter((r) => r.role === 'master_admin' || r.website_id === PORTAL_WEBSITE_ID)
    .map((r) => {
      const authUser = usersMap.get(r.user_id);
      const email = authUser?.email || '';
      const normalizedRole: CmsAdminMember['role'] =
        r.role === 'master_admin'
          ? 'master_admin'
          : r.role === 'editor'
            ? 'editor'
            : 'website_admin';
      const isOwner =
        normalizedRole === 'master_admin' ||
        ownerRec?.ownerUserId === r.user_id ||
        email.trim().toLowerCase() === DESIGNATED_OWNER_EMAIL;
      return {
        userId: r.user_id,
        email: email || r.user_id,
        role: normalizedRole,
        websiteId: r.website_id,
        isOwner,
        createdAt: authUser?.created_at || '',
        lastSignInAt: authUser?.last_sign_in_at || '',
      };
    });

  return { ok: true, members };
}

export async function createCmsAdminMember(
  cfg: SupabaseServerConfig,
  admin: AdminUserContext,
  payload: { email: string; password: string; role?: string }
): Promise<{ ok: true; members: CmsAdminMember[] } | { ok: false; status: number; error: string }> {
  const allowed = await isCmsOwner(cfg, admin);
  if (!allowed) {
    return {
      ok: false,
      status: 403,
      error: 'Only the primary website owner can add new CMS users.',
    };
  }

  const cleanEmail = payload.email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanEmail)) {
    return { ok: false, status: 400, error: 'Please enter a valid email address.' };
  }
  if (payload.password.length < 8 || payload.password.length > 128) {
    return { ok: false, status: 400, error: 'Password must be between 8 and 128 characters.' };
  }
  const targetRole: 'editor' | 'website_admin' =
    payload.role === 'website_admin' ? 'website_admin' : 'editor';

  // Ensure owner record is locked to current owner before adding any sub-user
  await resolveOrInitOwnerRecord(cfg);

  const usersMap = await fetchAuthUsersMap(cfg);
  let targetUserId = '';
  for (const [uid, u] of usersMap.entries()) {
    if (u.email?.trim().toLowerCase() === cleanEmail) {
      targetUserId = uid;
      break;
    }
  }

  if (targetUserId) {
    // User already exists in Supabase Auth — update password if provided and grant shoolini role
    const updRes = await fetchWithTimeout(
      `${cfg.origin}/auth/v1/admin/users/${encodeURIComponent(targetUserId)}`,
      {
        method: 'PUT',
        headers: buildSupabaseHeaders(cfg.serviceRoleKey, {
          'Content-Type': 'application/json',
        }),
        body: JSON.stringify({ password: payload.password, email_confirm: true }),
      }
    );
    if (!updRes.ok) {
      return { ok: false, status: 400, error: 'Unable to update existing user credentials.' };
    }
  } else {
    const createRes = await fetchWithTimeout(`${cfg.origin}/auth/v1/admin/users`, {
      method: 'POST',
      headers: buildSupabaseHeaders(cfg.serviceRoleKey, {
        'Content-Type': 'application/json',
      }),
      body: JSON.stringify({
        email: cleanEmail,
        password: payload.password,
        email_confirm: true,
      }),
    });
    const createdJson = (await createRes.json().catch(() => null)) as {
      id?: string;
      msg?: string;
    } | null;
    if (!createRes.ok || !createdJson?.id) {
      return {
        ok: false,
        status: 400,
        error: createdJson?.msg || 'Unable to create Supabase user account.',
      };
    }
    targetUserId = createdJson.id;
  }

  // Upsert blog_admins entry for this website
  const existingAdminRes = await fetchWithTimeout(
    `${cfg.origin}/rest/v1/blog_admins?user_id=eq.${encodeURIComponent(targetUserId)}&website_id=eq.${PORTAL_WEBSITE_ID}&select=user_id`,
    {
      method: 'GET',
      headers: buildSupabaseHeaders(cfg.serviceRoleKey),
    }
  );
  const existingRows = (await existingAdminRes.json().catch(() => [])) as Array<{ user_id: string }>;

  if (Array.isArray(existingRows) && existingRows.length > 0) {
    await fetchWithTimeout(
      `${cfg.origin}/rest/v1/blog_admins?user_id=eq.${encodeURIComponent(targetUserId)}&website_id=eq.${PORTAL_WEBSITE_ID}`,
      {
        method: 'PATCH',
        headers: buildSupabaseHeaders(cfg.serviceRoleKey, {
          'Content-Type': 'application/json',
        }),
        body: JSON.stringify({ role: targetRole }),
      }
    );
  } else {
    const insertRes = await fetchWithTimeout(`${cfg.origin}/rest/v1/blog_admins`, {
      method: 'POST',
      headers: buildSupabaseHeaders(cfg.serviceRoleKey, {
        'Content-Type': 'application/json',
      }),
      body: JSON.stringify({
        user_id: targetUserId,
        role: targetRole,
        website_id: PORTAL_WEBSITE_ID,
      }),
    });
    if (!insertRes.ok) {
      return { ok: false, status: 500, error: 'User created but role assignment failed.' };
    }
  }

  return listCmsAdminMembers(cfg, admin);
}

export async function updateCmsAdminMember(
  cfg: SupabaseServerConfig,
  admin: AdminUserContext,
  targetUserId: string,
  payload: { password?: string; role?: string }
): Promise<{ ok: true; members: CmsAdminMember[] } | { ok: false; status: number; error: string }> {
  const allowed = await isCmsOwner(cfg, admin);
  if (!allowed) {
    return {
      ok: false,
      status: 403,
      error: 'Only the primary website owner can update CMS users.',
    };
  }
  if (!UUID_RE.test(targetUserId)) {
    return { ok: false, status: 400, error: 'Invalid user ID.' };
  }

  if (payload.password !== undefined && payload.password !== '') {
    if (payload.password.length < 8 || payload.password.length > 128) {
      return { ok: false, status: 400, error: 'Password must be between 8 and 128 characters.' };
    }
    const updAuth = await fetchWithTimeout(
      `${cfg.origin}/auth/v1/admin/users/${encodeURIComponent(targetUserId)}`,
      {
        method: 'PUT',
        headers: buildSupabaseHeaders(cfg.serviceRoleKey, {
          'Content-Type': 'application/json',
        }),
        body: JSON.stringify({ password: payload.password }),
      }
    );
    if (!updAuth.ok) {
      return { ok: false, status: 400, error: 'Unable to update user password.' };
    }
  }

  if (payload.role && targetUserId !== admin.user.id) {
    const nextRole: 'editor' | 'website_admin' =
      payload.role === 'website_admin' ? 'website_admin' : 'editor';
    const updRole = await fetchWithTimeout(
      `${cfg.origin}/rest/v1/blog_admins?user_id=eq.${encodeURIComponent(targetUserId)}&website_id=eq.${PORTAL_WEBSITE_ID}`,
      {
        method: 'PATCH',
        headers: buildSupabaseHeaders(cfg.serviceRoleKey, {
          'Content-Type': 'application/json',
        }),
        body: JSON.stringify({ role: nextRole }),
      }
    );
    if (!updRole.ok) {
      return { ok: false, status: 500, error: 'Unable to update user role.' };
    }
  }

  return listCmsAdminMembers(cfg, admin);
}

export async function deleteCmsAdminMember(
  cfg: SupabaseServerConfig,
  admin: AdminUserContext,
  targetUserId: string
): Promise<{ ok: true; members: CmsAdminMember[] } | { ok: false; status: number; error: string }> {
  const allowed = await isCmsOwner(cfg, admin);
  if (!allowed) {
    return {
      ok: false,
      status: 403,
      error: 'Only the primary website owner can remove CMS users.',
    };
  }
  if (!UUID_RE.test(targetUserId)) {
    return { ok: false, status: 400, error: 'Invalid user ID.' };
  }
  const ownerRec = await resolveOrInitOwnerRecord(cfg);
  if (targetUserId === admin.user.id || targetUserId === ownerRec?.ownerUserId) {
    return {
      ok: false,
      status: 400,
      error: 'The primary owner account cannot remove itself.',
    };
  }

  const delRes = await fetchWithTimeout(
    `${cfg.origin}/rest/v1/blog_admins?user_id=eq.${encodeURIComponent(targetUserId)}&website_id=eq.${PORTAL_WEBSITE_ID}`,
    {
      method: 'DELETE',
      headers: buildSupabaseHeaders(cfg.serviceRoleKey),
    }
  );
  if (!delRes.ok) {
    return { ok: false, status: 500, error: 'Unable to revoke user access.' };
  }

  return listCmsAdminMembers(cfg, admin);
}

