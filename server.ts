import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'url';
import {
  ADMIN_SESSION_COOKIE_NAME,
  buildSupabaseHeaders,
  checkShooliniSlugAvailable,
  completeSupabasePasswordRecovery,
  createCmsAdminMember,
  createSupabaseBlogPost,
  deleteCmsAdminMember,
  deleteShooliniMediaItem,
  deleteSupabaseBlogPost,
  duplicateSupabaseBlogPost,
  fetchPublicShooliniBlogBySlug,
  fetchPublicShooliniBlogs,
  getAdminRegistrationStatus,
  getShooliniCmsSettings,
  getSupabaseSchemaCapabilities,
  getSupabaseServerConfig,
  isCmsOwner,
  isSiteAdminRole,
  listAdminLeads,
  listAdminShooliniBlogs,
  listCmsAdminMembers,
  listShooliniAuthors,
  listShooliniCategories,
  listShooliniMedia,
  PORTAL_WEBSITE_ID,
  PORTAL_WEBSITE_NAME,
  registerFirstSupabaseAdmin,
  resolvePublicBlogForSsr,
  saveLeadAttributionMeta,
  saveShooliniAuthors,
  saveShooliniCategories,
  saveShooliniCmsSettings,
  sendSupabasePasswordReset,
  signInSupabaseAdmin,
  updateAdminLeadStatus,
  updateCmsAdminMember,
  updateShooliniMediaAlt,
  updateSupabaseBlogPost,
  updateSupabaseBlogStatus,
  uploadShooliniBlogImage,
  verifySameOriginOrXhr,
  verifySupabaseAdminRequest,
} from './serverSupabaseBlog.ts';
import {
  type BlogAuthor,
  type BlogCategory,
  CENTRAL_LEADS_SUPABASE_URL,
  WEBSITE_ID,
} from './src/data/universityData.ts';
import {
  isSafeBlogImageUrl,
  normalizeBlogStatus,
  type RawBlogPayload,
  slugifyBlogTitle,
  validateBlogInput,
} from './src/utils/blogValidation.ts';
import { type LeadSourceType, sanitizeText, type ValidatedLead, validateLeadInput } from './src/utils/validation.ts';

function asyncHandler(
  fn: (req: express.Request, res: express.Response, next: express.NextFunction) => Promise<unknown>
): express.RequestHandler {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const TABLE_NAME_RE = /^[a-zA-Z_][a-zA-Z0-9_]{0,62}$/;
const SAFE_PATH_RE = /^\/[a-zA-Z0-9/_-]{0,160}$/;
const SAFE_HOST_RE = /^[a-zA-Z0-9.-]+(?::\d{1,5})?$/;
const UNIVERSITY_BRAND = 'Shoolini University Online';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

function csvCell(val: unknown): string {
  let str = String(val ?? '').replace(/\r?\n/g, ' ').trim();
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  return `"${str.replace(/"/g, '""')}"`;
}

function isRequestHttps(req: express.Request): boolean {
  const protoHeader =
    typeof req.headers['x-forwarded-proto'] === 'string'
      ? req.headers['x-forwarded-proto'].split(',')[0].trim().toLowerCase()
      : '';
  return protoHeader === 'https' || req.secure;
}

function setAdminSessionCookie(req: express.Request, res: express.Response, token: string): void {
  const https = isRequestHttps(req);
  const flags = https
    ? 'Path=/api; Max-Age=28800; HttpOnly; Secure; SameSite=None; Partitioned'
    : 'Path=/api; Max-Age=28800; HttpOnly; SameSite=Lax';
  res.setHeader('Set-Cookie', `${ADMIN_SESSION_COOKIE_NAME}=${encodeURIComponent(token)}; ${flags}`);
}

function clearAdminSessionCookie(req: express.Request, res: express.Response): void {
  const https = isRequestHttps(req);
  const flags = https
    ? 'Path=/api; Max-Age=0; HttpOnly; Secure; SameSite=None; Partitioned'
    : 'Path=/api; Max-Age=0; HttpOnly; SameSite=Lax';
  res.setHeader('Set-Cookie', `${ADMIN_SESSION_COOKIE_NAME}=; ${flags}`);
}

const SSR_PATH_TITLES: Record<string, string> = {
  '/shoolini-university-online':
    'Shoolini University Online Degree Programs | UGC Entitled & NAAC A+',
  '/shoolini-university-online/programme':
    'Top Online UG & PG Courses | Shoolini University Online',
  '/shoolini-university-online/approvals':
    'Rankings & Approvals (NAAC A+, UGC, NIRF) | Shoolini University Online',
  '/shoolini-university-online/eligibility':
    'Eligibility Criteria & Sample Degree | Shoolini University Online',
  '/shoolini-university-online/application-process':
    'Online Admission Application Process | Shoolini University Online',
  '/shoolini-university-online/about-us':
    'Pay After Placement & About Us | Shoolini University Online',
  '/shoolini-university-online/why-us':
    'Why Choose Shoolini University Online | Mentorship & AI Placement',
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
  '/shoolini-university-online/terms':
    'Terms & Copyright Attribution | Shoolini University Online',
};

function isTrustedRequestHost(rawHost: string): boolean {
  if (!SAFE_HOST_RE.test(rawHost)) return false;
  const hostname = rawHost.split(':')[0].toLowerCase();
  if (
    hostname === 'localhost' ||
    hostname === '127.0.0.1' ||
    hostname === 'onlineshoolini.in' ||
    hostname === 'www.onlineshoolini.in' ||
    hostname.endsWith('.onrender.com') ||
    hostname.endsWith('.run.app') ||
    hostname.endsWith('.usercontent.goog')
  ) {
    return true;
  }
  const configuredHosts = [process.env.SITE_URL, process.env.APP_URL]
    .map((v) => {
      try {
        return v ? new URL(v).hostname.toLowerCase() : '';
      } catch {
        return '';
      }
    })
    .filter(Boolean);
  return configuredHosts.includes(hostname);
}

function resolveBaseUrl(req: express.Request): string {
  const siteUrl = (process.env.SITE_URL || '').trim().replace(/\/+$/, '');
  if (siteUrl && /^https?:\/\//i.test(siteUrl)) {
    return siteUrl;
  }
  const proto = isRequestHttps(req) ? 'https' : 'http';
  const rawHost = (req.get('host') || '').trim();
  if (rawHost && isTrustedRequestHost(rawHost)) {
    return `${proto}://${rawHost}`;
  }
  const appUrl = (process.env.APP_URL || '').trim().replace(/\/+$/, '');
  if (appUrl && /^https?:\/\//i.test(appUrl)) {
    return appUrl;
  }
  return 'https://onlineshoolini.in';
}

const COMPRESSIBLE_CONTENT_TYPE_RE =
  /^(?:text\/|application\/(?:javascript|x-javascript|json|xml|manifest\+json|ld\+json)|image\/svg\+xml)/i;

function compressionMiddleware(): express.RequestHandler {
  return (req, res, next) => {
    if (req.method === 'HEAD' || req.method === 'OPTIONS') {
      return next();
    }
    const acceptEncoding = String(req.headers['accept-encoding'] || '').toLowerCase();
    const encoding: 'br' | 'gzip' | null = acceptEncoding.includes('br')
      ? 'br'
      : acceptEncoding.includes('gzip')
        ? 'gzip'
        : null;
    if (!encoding) return next();

    const varyHeader = res.getHeader('Vary');
    if (!varyHeader) {
      res.setHeader('Vary', 'Accept-Encoding');
    } else if (!String(varyHeader).toLowerCase().includes('accept-encoding')) {
      res.setHeader('Vary', `${varyHeader}, Accept-Encoding`);
    }

    let compressor: zlib.BrotliCompress | zlib.Gzip | null = null;
    let decided = false;

    const origWriteHead = res.writeHead.bind(res);
    const origWrite = res.write.bind(res);
    const origEnd = res.end.bind(res);

    const setupCompressor = () => {
      if (decided) return;
      decided = true;
      const contentType = String(res.getHeader('Content-Type') || '');
      const alreadyEncoded = Boolean(res.getHeader('Content-Encoding'));
      const contentLength = Number(res.getHeader('Content-Length') || 0);
      const shouldCompress =
        res.statusCode !== 204 &&
        res.statusCode !== 304 &&
        !alreadyEncoded &&
        COMPRESSIBLE_CONTENT_TYPE_RE.test(contentType) &&
        (!contentLength || contentLength >= 1024);

      if (!shouldCompress) return;

      res.removeHeader('Content-Length');
      res.setHeader('Content-Encoding', encoding);
      compressor =
        encoding === 'br'
          ? zlib.createBrotliCompress({
              params: {
                [zlib.constants.BROTLI_PARAM_QUALITY]: 4,
              },
            })
          : zlib.createGzip({ level: 6 });

      compressor.on('data', (chunk: Buffer) => {
        origWrite(chunk);
      });
      compressor.on('end', () => {
        origEnd();
      });
    };

    res.writeHead = function (
      statusCode: number,
      statusMessageOrHeaders?: string | express.Response | Record<string, unknown>,
      maybeHeaders?: Record<string, unknown>
    ) {
      if (typeof statusMessageOrHeaders === 'object' && statusMessageOrHeaders !== null) {
        for (const [k, v] of Object.entries(statusMessageOrHeaders)) {
          if (v !== undefined) res.setHeader(k, v as string | number | readonly string[]);
        }
      } else if (typeof maybeHeaders === 'object' && maybeHeaders !== null) {
        for (const [k, v] of Object.entries(maybeHeaders)) {
          if (v !== undefined) res.setHeader(k, v as string | number | readonly string[]);
        }
      }
      setupCompressor();
      if (typeof statusMessageOrHeaders === 'string') {
        return origWriteHead(statusCode, statusMessageOrHeaders);
      }
      return origWriteHead(statusCode);
    } as typeof res.writeHead;

    res.write = function (
      chunk: unknown,
      encodingOrCb?: BufferEncoding | ((error: Error | null | undefined) => void),
      cb?: (error: Error | null | undefined) => void
    ): boolean {
      setupCompressor();
      if (!compressor) {
        return origWrite(chunk as string | Buffer, encodingOrCb as BufferEncoding, cb);
      }
      if (typeof encodingOrCb === 'function') {
        return compressor.write(chunk as string | Buffer, encodingOrCb);
      }
      return compressor.write(chunk as string | Buffer, encodingOrCb as BufferEncoding, cb);
    } as typeof res.write;

    res.end = function (
      chunk?: unknown,
      encodingOrCb?: BufferEncoding | (() => void),
      cb?: () => void
    ) {
      setupCompressor();
      if (!compressor) {
        return origEnd(chunk as string | Buffer, encodingOrCb as BufferEncoding, cb);
      }
      if (typeof chunk === 'function') {
        compressor.end(chunk);
        return res;
      }
      if (chunk !== undefined) {
        if (typeof encodingOrCb === 'function') {
          compressor.end(chunk as string | Buffer, encodingOrCb);
          return res;
        }
        compressor.end(chunk as string | Buffer, encodingOrCb as BufferEncoding, cb);
        return res;
      }
      compressor.end();
      return res;
    } as typeof res.end;

    next();
  };
}

const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX_REQUESTS = 20;
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(ip: string, limit = RATE_MAX_REQUESTS): boolean {
  const now = Date.now();
  if (rateBuckets.size > 5000) {
    for (const [key, bucket] of rateBuckets.entries()) {
      if (bucket.resetAt <= now) rateBuckets.delete(key);
    }
  }
  const existing = rateBuckets.get(ip);
  if (!existing || existing.resetAt <= now) {
    rateBuckets.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return true;
  }
  if (existing.count >= limit) {
    return false;
  }
  existing.count += 1;
  return true;
}

interface SupabaseLeadConfig {
  url: string;
  key: string;
  table: string;
}

function cleanEnvVar(raw?: string): string {
  return (raw || '').trim().replace(/^["']|["']$/g, '');
}

function resolveSupabaseLeadConfig():
  | { ok: true; config: SupabaseLeadConfig }
  | { ok: false; reason: string } {
  const rawUrl = cleanEnvVar(process.env.SUPABASE_URL) || CENTRAL_LEADS_SUPABASE_URL;
  const serviceRole = cleanEnvVar(process.env.SUPABASE_SERVICE_ROLE_KEY);
  const anonKey = cleanEnvVar(process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY);
  const rawKey =
    serviceRole ||
    (anonKey && anonKey !== 'public-supabase-anon-placeholder' ? anonKey : '');
  const rawTable = cleanEnvVar(process.env.SUPABASE_TABLE_NAME) || 'leads';

  if (!rawUrl || !rawKey) {
    return {
      ok: false,
      reason: 'Database configuration missing on server.',
    };
  }

  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return { ok: false, reason: 'Invalid database URL configuration.' };
  }

  if (
    parsed.protocol !== 'https:' ||
    (!parsed.hostname.endsWith('.supabase.co') && !parsed.hostname.endsWith('.supabase.in'))
  ) {
    return { ok: false, reason: 'Database URL protocol or host not allowed.' };
  }

  if (!TABLE_NAME_RE.test(rawTable)) {
    return { ok: false, reason: 'Invalid table name configuration.' };
  }

  return {
    ok: true,
    config: {
      url: parsed.origin,
      key: rawKey,
      table: rawTable,
    },
  };
}

async function fetchWithTimeout(url: string, init: RequestInit, ms = 8000): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

interface OpenApiDefinition {
  required?: string[];
  properties?: Record<string, { type?: string; default?: unknown }>;
}

let cachedLeadSchema: { table: string; definition: OpenApiDefinition; expiresAt: number } | null = null;

async function getTargetLeadTableSchema(config: SupabaseLeadConfig) {
  if (cachedLeadSchema && cachedLeadSchema.expiresAt > Date.now()) {
    return cachedLeadSchema;
  }
  const schemaRes = await fetchWithTimeout(`${config.url}/rest/v1/`, {
    method: 'GET',
    headers: buildSupabaseHeaders(config.key, {
      Accept: 'application/openapi+json',
    }),
  });
  if (!schemaRes.ok) return null;
  const spec = (await schemaRes.json().catch(() => null)) as {
    definitions?: Record<string, OpenApiDefinition>;
  } | null;
  const defs = spec?.definitions;
  if (!defs) return null;
  const table =
    Object.keys(defs).find((t) => t.toLowerCase() === config.table.toLowerCase()) || 'leads';
  if (!defs[table]) return null;
  cachedLeadSchema = {
    table,
    definition: defs[table],
    expiresAt: Date.now() + 5 * 60 * 1000,
  };
  return cachedLeadSchema;
}

function buildMappedLeadPayload(
  definition: OpenApiDefinition,
  lead: ValidatedLead,
  pageUrl: string
): Record<string, string | number> {
  const props = definition.properties || {};
  const cols = new Set(Object.keys(props));
  const payload: Record<string, string | number> = {};

  if (cols.has('name')) payload.name = lead.name;
  if (cols.has('email')) payload.email = lead.email;
  if (cols.has('phone')) payload.phone = lead.phone;
  if (cols.has('course')) payload.course = lead.course;
  if (cols.has('city')) payload.city = lead.state;
  if (cols.has('state')) payload.state = lead.state;
  if (cols.has('website_source')) payload.website_source = lead.university || UNIVERSITY_BRAND;
  if (cols.has('website_id')) payload.website_id = WEBSITE_ID;
  if (cols.has('crm_status')) payload.crm_status = 'new';

  // Extended tracking columns (if added via migration SQL)
  if (cols.has('university_name')) payload.university_name = lead.university || UNIVERSITY_BRAND;
  if (cols.has('university_slug')) payload.university_slug = WEBSITE_ID;
  if (cols.has('source_type')) payload.source_type = lead.sourceType;
  if (cols.has('source_page')) payload.source_page = lead.sourcePage;
  if (cols.has('source_url')) payload.source_url = lead.sourceUrl || pageUrl;
  if (cols.has('source_blog_title') && lead.sourceBlogTitle) {
    payload.source_blog_title = lead.sourceBlogTitle;
  }
  if (cols.has('source_blog_slug') && lead.sourceBlogSlug) {
    payload.source_blog_slug = lead.sourceBlogSlug;
  }
  if (cols.has('form_name')) payload.form_name = lead.formName;
  if (cols.has('reference_id')) payload.reference_id = lead.referenceId;

  // Store structured JSON attribution in `message` cleanly so nothing is lost even before optional ALTER TABLE
  if (cols.has('message')) {
    payload.message = JSON.stringify({
      universitySlug: WEBSITE_ID,
      sourceType: lead.sourceType,
      sourcePage: lead.sourcePage,
      sourceUrl: lead.sourceUrl || pageUrl,
      sourceBlogTitle: lead.sourceBlogTitle,
      sourceBlogSlug: lead.sourceBlogSlug,
      formName: lead.formName,
      referenceId: lead.referenceId,
    });
  }

  for (const reqCol of definition.required || []) {
    if (reqCol in payload) continue;
    const meta = props[reqCol];
    if (!meta || meta.default !== undefined) continue;
    if (reqCol === 'id' || reqCol === 'created_at' || reqCol === 'updated_at') continue;
    if (meta.type === 'string') payload[reqCol] = UNIVERSITY_BRAND;
  }

  return payload;
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(compressionMiddleware());

  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    res.setHeader('X-Permitted-Cross-Domain-Policies', 'none');
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
    if (req.path.startsWith('/api/admin/') || req.path.startsWith('/api/blog-admin/')) {
      res.setHeader('Cache-Control', 'no-store');
    }
    if (process.env.NODE_ENV === 'production') {
      res.setHeader(
        'Content-Security-Policy',
        "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: blob: https:; connect-src 'self' https://*.supabase.co https://*.supabase.in; object-src 'none'; base-uri 'self'; form-action 'self'"
      );
    }
    if (isRequestHttps(req)) {
      res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    }
    next();
  });

  // Featured image / Media Library upload route (7mb limit before 256kb global JSON parser)
  app.post('/api/blog-images', express.json({ limit: '7mb' }), asyncHandler(async (req, res) => {
    const clientIp = req.ip || 'unknown';
    if (!checkRateLimit(`upload-${clientIp}`, 30)) {
      return res.status(429).json({
        ok: false,
        error: 'Too many image upload requests. Please wait a few minutes.',
      });
    }
    const auth = await verifySupabaseAdminRequest(req);
    if (!auth.ok) {
      return res.status(auth.status).json({ ok: false, error: auth.error });
    }
    const body = (req.body || {}) as {
      fileName?: unknown;
      mimeType?: unknown;
      dataBase64?: unknown;
      altText?: unknown;
      website_id?: unknown;
    };
    if (
      typeof body.website_id === 'string' &&
      body.website_id.trim() &&
      body.website_id.trim() !== PORTAL_WEBSITE_ID
    ) {
      return res.status(403).json({
        ok: false,
        error: `Cross-website access denied. This portal only manages "${PORTAL_WEBSITE_ID}".`,
      });
    }
    const fileName = typeof body.fileName === 'string' ? body.fileName : 'featured-image.png';
    const mimeType = typeof body.mimeType === 'string' ? body.mimeType : '';
    const dataBase64 = typeof body.dataBase64 === 'string' ? body.dataBase64 : '';
    const altText = typeof body.altText === 'string' ? body.altText : '';
    if (!mimeType || !dataBase64) {
      return res.status(400).json({ ok: false, error: 'Image file data is required.' });
    }

    const uploaded = await uploadShooliniBlogImage(auth.config, {
      fileName,
      mimeType,
      dataBase64,
      altText,
    });
    if (!uploaded.ok) {
      return res.status(uploaded.status).json({ ok: false, error: uploaded.error });
    }
    return res.status(201).json({ ok: true, url: uploaded.url, item: uploaded.item });
  }));

  app.use(express.json({ limit: '256kb' }));

  // --- Technical SEO: robots.txt & sitemap.xml ---
  app.get('/robots.txt', (req, res) => {
    const baseUrl = resolveBaseUrl(req);
    const lines = [
      'User-agent: *',
      'Allow: /',
      'Disallow: /admin/',
      'Disallow: /api/',
      'Disallow: /assets/aistudio/',
      ...(baseUrl ? [`Sitemap: ${baseUrl}/sitemap.xml`] : []),
    ];
    res.setHeader('Cache-Control', 'public, max-age=3600, stale-while-revalidate=86400');
    res.type('text/plain').send(`${lines.join('\n')}\n`);
  });

  app.get('/sitemap.xml', asyncHandler(async (req, res) => {
    const baseUrl = resolveBaseUrl(req);
    const staticRoutes = [
      '/shoolini-university-online',
      '/shoolini-university-online/programme',
      '/shoolini-university-online/approvals',
      '/shoolini-university-online/eligibility',
      '/shoolini-university-online/application-process',
      '/shoolini-university-online/about-us',
      '/shoolini-university-online/why-us',
      '/blogs',
    ];
    const [pubRes, categories] = await Promise.all([
      fetchPublicShooliniBlogs(),
      listShooliniCategories(),
    ]);
    const indexableBlogs = pubRes.ok
      ? pubRes.posts.filter(
          (p) => p.status === 'published' && p.robots === 'index, follow'
        )
      : [];

    const staticXml = staticRoutes
      .map(
        (route, idx) => `  <url>
    <loc>${escapeHtml(`${baseUrl}${route}`)}</loc>
    <changefreq>weekly</changefreq>
    <priority>${idx === 0 ? '1.0' : '0.8'}</priority>
  </url>`
      )
      .join('\n');

    const catXml = categories
      .map(
        (cat) => `  <url>
    <loc>${escapeHtml(`${baseUrl}/blogs/category/${cat.slug}`)}</loc>
    <changefreq>weekly</changefreq>
    <priority>0.7</priority>
  </url>`
      )
      .join('\n');

    const blogXml = indexableBlogs
      .map((post) => {
        const rawDate = (post.updatedAt || post.publishedAt || post.createdAt || '').slice(0, 10);
        const lastmodLine = /^\d{4}-\d{2}-\d{2}$/.test(rawDate)
          ? `\n    <lastmod>${escapeHtml(rawDate)}</lastmod>`
          : '';
        return `  <url>
    <loc>${escapeHtml(`${baseUrl}/blogs/${post.id}`)}</loc>${lastmodLine}
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>`;
      })
      .join('\n');

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${staticXml}
${catXml}
${blogXml}
</urlset>`;
    res.setHeader('Cache-Control', 'public, max-age=3600, stale-while-revalidate=86400');
    res.type('application/xml').send(xml);
  }));

  // --- Public Blog & Category Endpoints ---
  app.get('/api/blogs', asyncHandler(async (req, res) => {
    const result = await fetchPublicShooliniBlogs();
    if (!result.ok) {
      return res.status(502).json({ ok: false, error: result.error });
    }
    let posts = result.posts;
    const category = typeof req.query.category === 'string' ? req.query.category.trim().toLowerCase() : '';
    const search = typeof req.query.search === 'string' ? req.query.search.trim().toLowerCase() : '';
    if (category) {
      posts = posts.filter(
        (p) =>
          (p.categorySlug || '').toLowerCase() === category ||
          p.category.toLowerCase() === category
      );
    }
    if (search) {
      posts = posts.filter(
        (p) =>
          p.title.toLowerCase().includes(search) ||
          p.excerpt.toLowerCase().includes(search) ||
          p.keywords.some((k) => k.toLowerCase().includes(search))
      );
    }
    res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
    return res.json({ ok: true, websiteId: PORTAL_WEBSITE_ID, posts });
  }));

  app.get('/api/blogs/by-slug/:slug', asyncHandler(async (req, res) => {
    const post = await fetchPublicShooliniBlogBySlug(req.params.slug);
    if (!post) {
      return res.status(404).json({ ok: false, error: 'Published article not found.' });
    }
    res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
    return res.json({ ok: true, post });
  }));

  app.get('/api/blog-categories', asyncHandler(async (_req, res) => {
    const categories = await listShooliniCategories();
    res.setHeader('Cache-Control', 'public, max-age=120, stale-while-revalidate=600');
    return res.json({ ok: true, categories });
  }));

  app.get('/api/cms-settings/public', asyncHandler(async (_req, res) => {
    const settings = await getShooliniCmsSettings();
    res.setHeader('Cache-Control', 'public, max-age=120, stale-while-revalidate=600');
    return res.json({ ok: true, settings });
  }));

  // --- Admin Auth Endpoints ---
  app.get('/api/blog-admin/status', asyncHandler(async (_req, res) => {
    const status = await getAdminRegistrationStatus();
    return res.json(status);
  }));

  app.post('/api/blog-admin/register-first', asyncHandler(async (req, res) => {
    if (!verifySameOriginOrXhr(req)) {
      return res.status(403).json({ ok: false, error: 'Cross-site request rejected.' });
    }
    const clientIp = req.ip || 'unknown';
    if (!checkRateLimit(`regfirst-${clientIp}`, 6)) {
      return res.status(429).json({
        ok: false,
        error: 'Too many registration attempts. Please wait a few minutes.',
      });
    }
    const body = (req.body || {}) as { email?: unknown; password?: unknown };
    const email = typeof body.email === 'string' ? body.email : '';
    const password = typeof body.password === 'string' ? body.password : '';
    const reg = await registerFirstSupabaseAdmin(email, password);
    if (!reg.ok) {
      return res.status(reg.status).json({ ok: false, error: reg.error });
    }
    const cfg = getSupabaseServerConfig();
    const canManageUsers = cfg.ok ? await isCmsOwner(cfg.config, reg.context) : false;
    setAdminSessionCookie(req, res, reg.context.token);
    return res.status(201).json({
      ok: true,
      user: {
        id: reg.context.user.id,
        email: reg.context.user.email,
        role: reg.context.role,
        websiteId: PORTAL_WEBSITE_ID,
        websiteName: PORTAL_WEBSITE_NAME,
        canManageUsers,
      },
    });
  }));

  app.post('/api/blog-admin/login', asyncHandler(async (req, res) => {
    if (!verifySameOriginOrXhr(req)) {
      return res.status(403).json({ ok: false, error: 'Cross-site login request rejected.' });
    }
    const clientIp = req.ip || 'unknown';
    if (!checkRateLimit(`admin-${clientIp}`, 15)) {
      return res.status(429).json({
        ok: false,
        error: 'Too many login attempts. Please wait a few minutes.',
      });
    }
    const body = (req.body || {}) as { email?: unknown; password?: unknown };
    const email = typeof body.email === 'string' ? body.email : '';
    const password = typeof body.password === 'string' ? body.password : '';
    const signIn = await signInSupabaseAdmin(email, password);
    if (!signIn.ok) {
      return res.status(signIn.status).json({ ok: false, error: signIn.error });
    }
    const cfg = getSupabaseServerConfig();
    const canManageUsers = cfg.ok ? await isCmsOwner(cfg.config, signIn.context) : false;
    setAdminSessionCookie(req, res, signIn.context.token);
    return res.json({
      ok: true,
      user: {
        id: signIn.context.user.id,
        email: signIn.context.user.email,
        role: signIn.context.role,
        websiteId: PORTAL_WEBSITE_ID,
        websiteName: PORTAL_WEBSITE_NAME,
        canManageUsers,
      },
    });
  }));

  app.post('/api/blog-admin/logout', (req, res) => {
    if (!verifySameOriginOrXhr(req)) {
      return res.status(403).json({ ok: false, error: 'Cross-site logout request rejected.' });
    }
    clearAdminSessionCookie(req, res);
    return res.json({ ok: true });
  });

  app.post('/api/blog-admin/reset-password', asyncHandler(async (req, res) => {
    if (!verifySameOriginOrXhr(req)) {
      return res.status(403).json({ ok: false, error: 'Cross-site request rejected.' });
    }
    const clientIp = req.ip || 'unknown';
    if (!checkRateLimit(`reset-${clientIp}`, 6)) {
      return res.status(429).json({ ok: false, error: 'Too many reset requests. Please wait.' });
    }
    const body = (req.body || {}) as { email?: unknown };
    const email = typeof body.email === 'string' ? body.email : '';
    const redirectTo = `${resolveBaseUrl(req)}/admin/login`;
    const result = await sendSupabasePasswordReset(email, redirectTo);
    if (!result.ok) {
      return res.status(result.status).json({ ok: false, error: result.error });
    }
    return res.json({ ok: true });
  }));

  app.post('/api/blog-admin/update-password', asyncHandler(async (req, res) => {
    if (!verifySameOriginOrXhr(req)) {
      return res.status(403).json({ ok: false, error: 'Cross-site request rejected.' });
    }
    const clientIp = req.ip || 'unknown';
    if (!checkRateLimit(`update-pass-${clientIp}`, 8)) {
      return res.status(429).json({ ok: false, error: 'Too many attempts. Please wait a few minutes.' });
    }
    const body = (req.body || {}) as { accessToken?: unknown; newPassword?: unknown };
    const accessToken = typeof body.accessToken === 'string' ? body.accessToken : '';
    const newPassword = typeof body.newPassword === 'string' ? body.newPassword : '';
    const result = await completeSupabasePasswordRecovery(accessToken, newPassword);
    if (!result.ok) {
      return res.status(result.status).json({ ok: false, error: result.error });
    }
    const cfg = getSupabaseServerConfig();
    const canManageUsers = cfg.ok ? await isCmsOwner(cfg.config, result.context) : false;
    setAdminSessionCookie(req, res, result.context.token);
    return res.json({
      ok: true,
      user: {
        id: result.context.user.id,
        email: result.context.user.email,
        role: result.context.role,
        websiteId: PORTAL_WEBSITE_ID,
        websiteName: PORTAL_WEBSITE_NAME,
        canManageUsers,
      },
    });
  }));

  app.get('/api/blog-admin/me', asyncHandler(async (req, res) => {
    const auth = await verifySupabaseAdminRequest(req);
    if (!auth.ok) {
      return res.status(auth.status).json({ ok: false, error: auth.error });
    }
    const canManageUsers = await isCmsOwner(auth.config, auth.context);
    return res.json({
      ok: true,
      user: {
        id: auth.context.user.id,
        email: auth.context.user.email,
        role: auth.context.role,
        websiteId: PORTAL_WEBSITE_ID,
        websiteName: PORTAL_WEBSITE_NAME,
        canManageUsers,
      },
    });
  }));

  // --- Protected Dashboard Live Stats ---
  app.get('/api/admin/stats', asyncHandler(async (req, res) => {
    const auth = await verifySupabaseAdminRequest(req);
    if (!auth.ok) {
      return res.status(auth.status).json({ ok: false, error: auth.error });
    }

    const [blogsRes, leadsRes, categories, authors, media] = await Promise.all([
      listAdminShooliniBlogs(auth.config, auth.context),
      listAdminLeads(auth.config, auth.context),
      listShooliniCategories(auth.config),
      listShooliniAuthors(auth.config),
      listShooliniMedia(auth.config),
    ]);

    const posts = blogsRes.ok ? blogsRes.posts : [];
    const leads = leadsRes.ok ? leadsRes.leads : [];
    const shooliniLeads = leads.filter(
      (l) =>
        l.universitySlug === 'shoolini' || l.university.toLowerCase().includes('shoolini')
    );

    return res.json({
      ok: true,
      stats: {
        totalBlogs: posts.length,
        publishedBlogs: posts.filter((p) => p.status === 'published').length,
        draftBlogs: posts.filter((p) => p.status === 'draft').length,
        pendingReviewBlogs: posts.filter((p) => p.status === 'pending_review').length,
        scheduledBlogs: posts.filter((p) => p.status === 'scheduled').length,
        totalCategories: categories.length,
        totalAuthors: authors.length,
        totalMedia: media.length,
        totalLeads: shooliniLeads.length,
        allCentralLeads: leads.length,
      },
      recentBlogs: posts.slice(0, 6),
      recentLeads: shooliniLeads.slice(0, 6),
    });
  }));

  // --- Owner-Only CMS User Management ---
  app.get('/api/admin/users', asyncHandler(async (req, res) => {
    const auth = await verifySupabaseAdminRequest(req);
    if (!auth.ok) {
      return res.status(auth.status).json({ ok: false, error: auth.error });
    }
    const result = await listCmsAdminMembers(auth.config, auth.context);
    if (!result.ok) {
      return res.status(result.status).json({ ok: false, error: result.error });
    }
    return res.json({ ok: true, members: result.members });
  }));

  app.post('/api/admin/users', asyncHandler(async (req, res) => {
    if (!verifySameOriginOrXhr(req)) {
      return res.status(403).json({ ok: false, error: 'Cross-site request rejected.' });
    }
    const clientIp = req.ip || 'unknown';
    if (!checkRateLimit(`admin-users-write-${clientIp}`, 20)) {
      return res.status(429).json({ ok: false, error: 'Too many user management requests. Please wait.' });
    }
    const auth = await verifySupabaseAdminRequest(req);
    if (!auth.ok) {
      return res.status(auth.status).json({ ok: false, error: auth.error });
    }
    const body = (req.body || {}) as { email?: unknown; password?: unknown; role?: unknown };
    const email = typeof body.email === 'string' ? body.email : '';
    const password = typeof body.password === 'string' ? body.password : '';
    const role = typeof body.role === 'string' ? body.role : 'editor';
    const result = await createCmsAdminMember(auth.config, auth.context, { email, password, role });
    if (!result.ok) {
      return res.status(result.status).json({ ok: false, error: result.error });
    }
    return res.status(201).json({ ok: true, members: result.members });
  }));

  app.put('/api/admin/users/:userId', asyncHandler(async (req, res) => {
    if (!verifySameOriginOrXhr(req)) {
      return res.status(403).json({ ok: false, error: 'Cross-site request rejected.' });
    }
    const clientIp = req.ip || 'unknown';
    if (!checkRateLimit(`admin-users-write-${clientIp}`, 20)) {
      return res.status(429).json({ ok: false, error: 'Too many user management requests. Please wait.' });
    }
    const auth = await verifySupabaseAdminRequest(req);
    if (!auth.ok) {
      return res.status(auth.status).json({ ok: false, error: auth.error });
    }
    const body = (req.body || {}) as { password?: unknown; role?: unknown };
    const password = typeof body.password === 'string' ? body.password : undefined;
    const role = typeof body.role === 'string' ? body.role : undefined;
    const result = await updateCmsAdminMember(auth.config, auth.context, req.params.userId, {
      password,
      role,
    });
    if (!result.ok) {
      return res.status(result.status).json({ ok: false, error: result.error });
    }
    return res.json({ ok: true, members: result.members });
  }));

  app.delete('/api/admin/users/:userId', asyncHandler(async (req, res) => {
    if (!verifySameOriginOrXhr(req)) {
      return res.status(403).json({ ok: false, error: 'Cross-site request rejected.' });
    }
    const clientIp = req.ip || 'unknown';
    if (!checkRateLimit(`admin-users-write-${clientIp}`, 20)) {
      return res.status(429).json({ ok: false, error: 'Too many user management requests. Please wait.' });
    }
    const auth = await verifySupabaseAdminRequest(req);
    if (!auth.ok) {
      return res.status(auth.status).json({ ok: false, error: auth.error });
    }
    const result = await deleteCmsAdminMember(auth.config, auth.context, req.params.userId);
    if (!result.ok) {
      return res.status(result.status).json({ ok: false, error: result.error });
    }
    return res.json({ ok: true, members: result.members });
  }));

  // --- Protected Blog CRUD ---
  app.get('/api/blogs/admin', asyncHandler(async (req, res) => {
    const auth = await verifySupabaseAdminRequest(req);
    if (!auth.ok) {
      return res.status(auth.status).json({ ok: false, error: auth.error });
    }
    const listRes = await listAdminShooliniBlogs(auth.config, auth.context);
    if (!listRes.ok) {
      return res.status(listRes.status).json({ ok: false, error: listRes.error });
    }
    return res.json({ ok: true, websiteId: PORTAL_WEBSITE_ID, posts: listRes.posts });
  }));

  app.get('/api/blogs/check-slug/:slug', asyncHandler(async (req, res) => {
    const auth = await verifySupabaseAdminRequest(req);
    if (!auth.ok) {
      return res.status(auth.status).json({ ok: false, error: auth.error });
    }
    const excludeId = typeof req.query.excludeId === 'string' ? req.query.excludeId : undefined;
    const available = await checkShooliniSlugAvailable(
      auth.config,
      req.params.slug.trim().toLowerCase(),
      excludeId
    );
    return res.json({ ok: true, available });
  }));

  app.post('/api/blogs', asyncHandler(async (req, res) => {
    const auth = await verifySupabaseAdminRequest(req);
    if (!auth.ok) {
      return res.status(auth.status).json({ ok: false, error: auth.error });
    }
    const rawBody = (req.body || {}) as Record<string, unknown>;
    const requestedSite =
      typeof rawBody.website_id === 'string'
        ? rawBody.website_id.trim()
        : typeof rawBody.websiteId === 'string'
          ? rawBody.websiteId.trim()
          : '';
    if (requestedSite && requestedSite !== PORTAL_WEBSITE_ID) {
      return res.status(403).json({
        ok: false,
        error: `Cross-website write rejected. This portal only manages "${PORTAL_WEBSITE_ID}".`,
      });
    }

    const validation = validateBlogInput(rawBody as RawBlogPayload);
    if (!validation.ok) {
      return res.status(400).json({ ok: false, error: validation.error });
    }
    const created = await createSupabaseBlogPost(auth.config, auth.context, validation.data);
    if (!created.ok) {
      return res.status(created.status).json({ ok: false, error: created.error });
    }
    return res.status(201).json({ ok: true, post: created.post, posts: created.posts });
  }));

  app.put('/api/blogs/:id', asyncHandler(async (req, res) => {
    const auth = await verifySupabaseAdminRequest(req);
    if (!auth.ok) {
      return res.status(auth.status).json({ ok: false, error: auth.error });
    }
    const rawBody = (req.body || {}) as Record<string, unknown>;
    const requestedSite =
      typeof rawBody.website_id === 'string'
        ? rawBody.website_id.trim()
        : typeof rawBody.websiteId === 'string'
          ? rawBody.websiteId.trim()
          : '';
    if (requestedSite && requestedSite !== PORTAL_WEBSITE_ID) {
      return res.status(403).json({
        ok: false,
        error: `Cross-website update rejected. This portal only manages "${PORTAL_WEBSITE_ID}".`,
      });
    }

    const validation = validateBlogInput(rawBody as RawBlogPayload);
    if (!validation.ok) {
      return res.status(400).json({ ok: false, error: validation.error });
    }
    const updated = await updateSupabaseBlogPost(
      auth.config,
      auth.context,
      req.params.id,
      validation.data
    );
    if (!updated.ok) {
      return res.status(updated.status).json({ ok: false, error: updated.error });
    }
    return res.json({ ok: true, post: updated.post, posts: updated.posts });
  }));

  app.patch('/api/blogs/:id/status', asyncHandler(async (req, res) => {
    const auth = await verifySupabaseAdminRequest(req);
    if (!auth.ok) {
      return res.status(auth.status).json({ ok: false, error: auth.error });
    }
    const body = (req.body || {}) as { status?: unknown; scheduledAt?: unknown };
    const nextStatus = normalizeBlogStatus(body.status);
    const scheduledAt = typeof body.scheduledAt === 'string' ? body.scheduledAt : undefined;
    if (nextStatus === 'scheduled' && (!scheduledAt || Number.isNaN(Date.parse(scheduledAt)))) {
      return res.status(400).json({ ok: false, error: 'Valid scheduledAt date/time required.' });
    }
    const updated = await updateSupabaseBlogStatus(
      auth.config,
      auth.context,
      req.params.id,
      nextStatus,
      scheduledAt
    );
    if (!updated.ok) {
      return res.status(updated.status).json({ ok: false, error: updated.error });
    }
    return res.json({ ok: true, post: updated.post, posts: updated.posts });
  }));

  app.post('/api/blogs/:id/duplicate', asyncHandler(async (req, res) => {
    const auth = await verifySupabaseAdminRequest(req);
    if (!auth.ok) {
      return res.status(auth.status).json({ ok: false, error: auth.error });
    }
    const duplicated = await duplicateSupabaseBlogPost(auth.config, auth.context, req.params.id);
    if (!duplicated.ok) {
      return res.status(duplicated.status).json({ ok: false, error: duplicated.error });
    }
    return res.status(201).json({ ok: true, post: duplicated.post, posts: duplicated.posts });
  }));

  app.delete('/api/blogs/:id', asyncHandler(async (req, res) => {
    const auth = await verifySupabaseAdminRequest(req);
    if (!auth.ok) {
      return res.status(auth.status).json({ ok: false, error: auth.error });
    }
    const deleted = await deleteSupabaseBlogPost(auth.config, auth.context, req.params.id);
    if (!deleted.ok) {
      return res.status(deleted.status).json({ ok: false, error: deleted.error });
    }
    return res.json({ ok: true, posts: deleted.posts });
  }));

  // --- Categories CRUD ---
  app.get('/api/admin/categories', asyncHandler(async (req, res) => {
    const auth = await verifySupabaseAdminRequest(req);
    if (!auth.ok) return res.status(auth.status).json({ ok: false, error: auth.error });
    const [categories, blogsRes] = await Promise.all([
      listShooliniCategories(auth.config),
      listAdminShooliniBlogs(auth.config, auth.context),
    ]);
    const posts = blogsRes.ok ? blogsRes.posts : [];
    const enriched = categories.map((cat) => ({
      ...cat,
      postCount: posts.filter(
        (p) => p.categorySlug === cat.slug || p.category.toLowerCase() === cat.name.toLowerCase()
      ).length,
    }));
    return res.json({ ok: true, categories: enriched });
  }));

  app.post('/api/admin/categories', asyncHandler(async (req, res) => {
    const auth = await verifySupabaseAdminRequest(req);
    if (!auth.ok) return res.status(auth.status).json({ ok: false, error: auth.error });
    const body = (req.body || {}) as Partial<BlogCategory>;
    const name = sanitizeText(body.name || '', 60);
    if (name.length < 2) return res.status(400).json({ ok: false, error: 'Category name is required.' });
    const slug = slugifyBlogTitle(body.slug || name);
    if (!slug) return res.status(400).json({ ok: false, error: 'Valid category slug is required.' });
    const categories = await listShooliniCategories(auth.config);
    if (categories.some((c) => c.slug === slug)) {
      return res.status(409).json({ ok: false, error: `Category slug "${slug}" already exists.` });
    }
    const nextCat: BlogCategory = {
      id: `cat-${Date.now()}`,
      name,
      slug,
      description: sanitizeText(body.description || '', 300),
      seoTitle: sanitizeText(body.seoTitle || '', 90),
      metaDescription: sanitizeText(body.metaDescription || '', 180),
      createdAt: new Date().toISOString(),
    };
    const updated = await saveShooliniCategories(auth.config, [...categories, nextCat]);
    return res.status(201).json({ ok: true, category: nextCat, categories: updated });
  }));

  app.put('/api/admin/categories/:id', asyncHandler(async (req, res) => {
    const auth = await verifySupabaseAdminRequest(req);
    if (!auth.ok) return res.status(auth.status).json({ ok: false, error: auth.error });
    const body = (req.body || {}) as Partial<BlogCategory>;
    const name = sanitizeText(body.name || '', 60);
    if (name.length < 2) return res.status(400).json({ ok: false, error: 'Category name is required.' });
    const slug = slugifyBlogTitle(body.slug || name);
    const categories = await listShooliniCategories(auth.config);
    if (categories.some((c) => c.slug === slug && c.id !== req.params.id)) {
      return res.status(409).json({ ok: false, error: `Category slug "${slug}" already exists.` });
    }
    const updatedList = categories.map((c) =>
      c.id === req.params.id
        ? {
            ...c,
            name,
            slug,
            description: sanitizeText(body.description || '', 300),
            seoTitle: sanitizeText(body.seoTitle || '', 90),
            metaDescription: sanitizeText(body.metaDescription || '', 180),
          }
        : c
    );
    await saveShooliniCategories(auth.config, updatedList);
    return res.json({ ok: true, categories: updatedList });
  }));

  app.delete('/api/admin/categories/:id', asyncHandler(async (req, res) => {
    const auth = await verifySupabaseAdminRequest(req);
    if (!auth.ok) return res.status(auth.status).json({ ok: false, error: auth.error });
    if (!isSiteAdminRole(auth.context.role)) {
      return res.status(403).json({ ok: false, error: 'Site administrator privileges required to delete categories.' });
    }
    const categories = await listShooliniCategories(auth.config);
    if (categories.length <= 1) {
      return res.status(400).json({ ok: false, error: 'At least one category must remain active.' });
    }
    const updated = await saveShooliniCategories(
      auth.config,
      categories.filter((c) => c.id !== req.params.id)
    );
    return res.json({ ok: true, categories: updated });
  }));

  // --- Authors CRUD ---
  app.get('/api/admin/authors', asyncHandler(async (req, res) => {
    const auth = await verifySupabaseAdminRequest(req);
    if (!auth.ok) return res.status(auth.status).json({ ok: false, error: auth.error });
    const [authors, blogsRes] = await Promise.all([
      listShooliniAuthors(auth.config),
      listAdminShooliniBlogs(auth.config, auth.context),
    ]);
    const posts = blogsRes.ok ? blogsRes.posts : [];
    const enriched = authors.map((a) => ({
      ...a,
      postCount: posts.filter(
        (p) => p.authorId === a.id || p.author.toLowerCase() === a.name.toLowerCase()
      ).length,
    }));
    return res.json({ ok: true, authors: enriched });
  }));

  app.post('/api/admin/authors', asyncHandler(async (req, res) => {
    const auth = await verifySupabaseAdminRequest(req);
    if (!auth.ok) return res.status(auth.status).json({ ok: false, error: auth.error });
    const body = (req.body || {}) as Partial<BlogAuthor>;
    const name = sanitizeText(body.name || '', 80);
    if (name.length < 2) return res.status(400).json({ ok: false, error: 'Author name is required.' });
    const rawAvatar = sanitizeText(body.avatarUrl || '', 400);
    if (rawAvatar && !isSafeBlogImageUrl(rawAvatar)) {
      return res.status(400).json({ ok: false, error: 'Invalid author avatar URL.' });
    }
    const authors = await listShooliniAuthors(auth.config);
    const nextAuthor: BlogAuthor = {
      id: `author-${Date.now()}`,
      name,
      slug: slugifyBlogTitle(body.slug || name) || `author-${Date.now()}`,
      roleTitle: sanitizeText(body.roleTitle || '', 90),
      bio: sanitizeText(body.bio || '', 400),
      avatarUrl: rawAvatar || '/icon-512x512.png',
    };
    const updated = await saveShooliniAuthors(auth.config, [...authors, nextAuthor]);
    return res.status(201).json({ ok: true, author: nextAuthor, authors: updated });
  }));

  app.put('/api/admin/authors/:id', asyncHandler(async (req, res) => {
    const auth = await verifySupabaseAdminRequest(req);
    if (!auth.ok) return res.status(auth.status).json({ ok: false, error: auth.error });
    const body = (req.body || {}) as Partial<BlogAuthor>;
    const name = sanitizeText(body.name || '', 80);
    if (name.length < 2) return res.status(400).json({ ok: false, error: 'Author name is required.' });
    const rawAvatar = sanitizeText(body.avatarUrl || '', 400);
    if (rawAvatar && !isSafeBlogImageUrl(rawAvatar)) {
      return res.status(400).json({ ok: false, error: 'Invalid author avatar URL.' });
    }
    const authors = await listShooliniAuthors(auth.config);
    const updated = await saveShooliniAuthors(
      auth.config,
      authors.map((a) =>
        a.id === req.params.id
          ? {
              ...a,
              name,
              roleTitle: sanitizeText(body.roleTitle || '', 90),
              bio: sanitizeText(body.bio || '', 400),
              avatarUrl: rawAvatar || '/icon-512x512.png',
            }
          : a
      )
    );
    return res.json({ ok: true, authors: updated });
  }));

  app.delete('/api/admin/authors/:id', asyncHandler(async (req, res) => {
    const auth = await verifySupabaseAdminRequest(req);
    if (!auth.ok) return res.status(auth.status).json({ ok: false, error: auth.error });
    if (!isSiteAdminRole(auth.context.role)) {
      return res.status(403).json({ ok: false, error: 'Site administrator privileges required to delete authors.' });
    }
    const authors = await listShooliniAuthors(auth.config);
    if (authors.length <= 1) {
      return res.status(400).json({ ok: false, error: 'At least one author profile must remain.' });
    }
    const updated = await saveShooliniAuthors(
      auth.config,
      authors.filter((a) => a.id !== req.params.id)
    );
    return res.json({ ok: true, authors: updated });
  }));

  // --- Media Library Routes ---
  app.get('/api/admin/media', asyncHandler(async (req, res) => {
    const auth = await verifySupabaseAdminRequest(req);
    if (!auth.ok) return res.status(auth.status).json({ ok: false, error: auth.error });
    const items = await listShooliniMedia(auth.config);
    return res.json({ ok: true, items });
  }));

  app.patch('/api/admin/media/:id', asyncHandler(async (req, res) => {
    const auth = await verifySupabaseAdminRequest(req);
    if (!auth.ok) return res.status(auth.status).json({ ok: false, error: auth.error });
    const altText = sanitizeText(String((req.body as { altText?: unknown })?.altText || ''), 140);
    const items = await updateShooliniMediaAlt(auth.config, req.params.id, altText);
    return res.json({ ok: true, items });
  }));

  app.delete('/api/admin/media/:id', asyncHandler(async (req, res) => {
    const auth = await verifySupabaseAdminRequest(req);
    if (!auth.ok) return res.status(auth.status).json({ ok: false, error: auth.error });
    if (!isSiteAdminRole(auth.context.role)) {
      return res.status(403).json({ ok: false, error: 'Site administrator privileges required to delete media.' });
    }
    const deleted = await deleteShooliniMediaItem(auth.config, req.params.id);
    if (!deleted.ok) return res.status(400).json({ ok: false, error: deleted.error });
    return res.json({ ok: true, items: deleted.items });
  }));

  // --- CMS Settings & Schema Inspection ---
  app.get('/api/admin/settings', asyncHandler(async (req, res) => {
    const auth = await verifySupabaseAdminRequest(req);
    if (!auth.ok) return res.status(auth.status).json({ ok: false, error: auth.error });
    const settings = await getShooliniCmsSettings(auth.config);
    return res.json({ ok: true, settings });
  }));

  app.put('/api/admin/settings', asyncHandler(async (req, res) => {
    const auth = await verifySupabaseAdminRequest(req);
    if (!auth.ok) return res.status(auth.status).json({ ok: false, error: auth.error });
    if (!isSiteAdminRole(auth.context.role)) {
      return res.status(403).json({ ok: false, error: 'Only website administrators can update portal settings.' });
    }
    const body = (req.body || {}) as Record<string, unknown>;
    const saved = await saveShooliniCmsSettings(auth.config, {
      universityName: sanitizeText(String(body.universityName || UNIVERSITY_BRAND), 90),
      websiteId: PORTAL_WEBSITE_ID,
      defaultRobots: body.defaultRobots === 'noindex, follow' ? 'noindex, follow' : 'index, follow',
      defaultCtaHeading: sanitizeText(String(body.defaultCtaHeading || ''), 140),
      defaultCtaDescription: sanitizeText(String(body.defaultCtaDescription || ''), 280),
      defaultCtaButtonText: sanitizeText(String(body.defaultCtaButtonText || ''), 60),
      helplinePhone: sanitizeText(String(body.helplinePhone || ''), 20),
      supportEmail: sanitizeText(String(body.supportEmail || ''), 100),
    });
    return res.json({ ok: true, settings: saved });
  }));

  app.get('/api/admin/supabase-status', asyncHandler(async (req, res) => {
    const auth = await verifySupabaseAdminRequest(req);
    if (!auth.ok) return res.status(auth.status).json({ ok: false, error: auth.error });
    if (!isSiteAdminRole(auth.context.role)) {
      return res.status(403).json({ ok: false, error: 'Only website administrators can inspect database schema.' });
    }
    const caps = await getSupabaseSchemaCapabilities(auth.config);
    const migrationPath = path.resolve(__dirname, 'supabase_migration.sql');
    const migrationSql = fs.existsSync(migrationPath)
      ? fs.readFileSync(migrationPath, 'utf-8')
      : '';
    return res.json({
      ok: true,
      projectOrigin: auth.config.origin,
      detectedTables: Object.fromEntries(
        Object.entries(caps).map(([k, v]) => [k, Array.from(v)])
      ),
      extendedColumnsReady: Boolean(
        caps.leads?.has('source_type') &&
          caps.blog_posts?.has('content_html') &&
          caps.blog_categories
      ),
      migrationSql,
    });
  }));

  // --- Protected Leads Management & CSV Export ---
  app.get('/api/admin/leads', asyncHandler(async (req, res) => {
    const auth = await verifySupabaseAdminRequest(req);
    if (!auth.ok) return res.status(auth.status).json({ ok: false, error: auth.error });
    const leadsRes = await listAdminLeads(auth.config, auth.context);
    if (!leadsRes.ok) return res.status(leadsRes.status).json({ ok: false, error: leadsRes.error });
    return res.json({ ok: true, leads: leadsRes.leads });
  }));

  app.patch('/api/admin/leads/:id', asyncHandler(async (req, res) => {
    const auth = await verifySupabaseAdminRequest(req);
    if (!auth.ok) return res.status(auth.status).json({ ok: false, error: auth.error });
    const body = (req.body || {}) as { crmStatus?: unknown; notes?: unknown };
    const status =
      body.crmStatus === 'contacted' ||
      body.crmStatus === 'qualified' ||
      body.crmStatus === 'enrolled' ||
      body.crmStatus === 'closed'
        ? body.crmStatus
        : 'new';
    const notes = typeof body.notes === 'string' ? body.notes : undefined;
    const upd = await updateAdminLeadStatus(auth.config, req.params.id, status, notes);
    if (!upd.ok) return res.status(upd.status).json({ ok: false, error: upd.error });
    return res.json({ ok: true });
  }));

  app.get('/api/admin/leads/export.csv', asyncHandler(async (req, res) => {
    const auth = await verifySupabaseAdminRequest(req);
    if (!auth.ok) return res.status(auth.status).json({ ok: false, error: auth.error });
    if (!isSiteAdminRole(auth.context.role)) {
      return res.status(403).json({ ok: false, error: 'Only website administrators can export student leads.' });
    }
    const leadsRes = await listAdminLeads(auth.config, auth.context);
    if (!leadsRes.ok) return res.status(leadsRes.status).json({ ok: false, error: leadsRes.error });

    const headers = [
      'ID',
      'Reference ID',
      'Student Name',
      'Phone',
      'Email',
      'University',
      'Course',
      'State',
      'Source Type',
      'Form Name',
      'Blog Title',
      'Source URL',
      'CRM Status',
      'Created At',
    ];

    const rows = leadsRes.leads.map((l) =>
      [
        l.id,
        l.referenceId,
        l.name,
        l.phone,
        l.email,
        l.university,
        l.course,
        l.state,
        l.sourceType,
        l.formName,
        l.sourceBlogTitle,
        l.sourceUrl,
        l.crmStatus,
        l.createdAt,
      ]
        .map(csvCell)
        .join(',')
    );

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="shoolini-online-leads.csv"');
    return res.send([headers.map(csvCell).join(','), ...rows].join('\n'));
  }));

  app.get('/api/health', (_req, res) => {
    const cfg = resolveSupabaseLeadConfig();
    const srvCfg = getSupabaseServerConfig();
    res.json({ ok: true, ready: cfg.ok, cmsReady: srvCfg.ok });
  });

  // --- Centralized Lead Capture Endpoint (All Forms & Blog CTAs) ---
  app.post('/api/leads', asyncHandler(async (req, res) => {
    const clientIp = req.ip || 'unknown';
    if (!checkRateLimit(`lead-${clientIp}`, 15)) {
      return res.status(429).json({
        ok: false,
        error: 'Too many requests. Please wait a few minutes or call 6388603391.',
      });
    }

    const body = req.body as Record<string, unknown> | undefined;
    if (!body || typeof body !== 'object') {
      return res.status(400).json({ ok: false, error: 'Invalid request body.' });
    }

    const rawSourceType = typeof body.sourceType === 'string' ? body.sourceType : '';
    const sourceType: LeadSourceType =
      rawSourceType === 'blog' ||
      rawSourceType === 'admission_page' ||
      rawSourceType === 'landing_page'
        ? rawSourceType
        : 'website';

    const validation = validateLeadInput({
      name: typeof body.name === 'string' ? body.name : '',
      email: typeof body.email === 'string' ? body.email : '',
      phone: typeof body.phone === 'string' ? body.phone : '',
      course: typeof body.course === 'string' ? body.course : '',
      state: typeof body.state === 'string' ? body.state : '',
      university: typeof body.university === 'string' ? body.university : UNIVERSITY_BRAND,
      sourceType,
      sourcePage: typeof body.sourcePage === 'string' ? body.sourcePage : '',
      sourceUrl: typeof body.sourceUrl === 'string' ? body.sourceUrl : '',
      sourceBlogTitle: typeof body.sourceBlogTitle === 'string' ? body.sourceBlogTitle : '',
      sourceBlogSlug: typeof body.sourceBlogSlug === 'string' ? body.sourceBlogSlug : '',
      formName: typeof body.formName === 'string' ? body.formName : '',
    });

    if (!validation.ok) {
      return res.status(400).json({ ok: false, error: validation.error });
    }

    const rawPath = typeof body.pagePath === 'string' ? body.pagePath.trim() : '';
    const safePath =
      SAFE_PATH_RE.test(rawPath) && rawPath !== '/'
        ? rawPath
        : '/shoolini-university-online';
    const baseUrl = resolveBaseUrl(req);
    const pageUrl = baseUrl ? `${baseUrl}${safePath}` : safePath;

    const resolved = resolveSupabaseLeadConfig();
    if (!resolved.ok) {
      console.error('[leads] Config error:', resolved.reason);
      return res.status(503).json({
        ok: false,
        error: 'Admissions service is temporarily unavailable. Please call 6388603391.',
      });
    }

    const { config } = resolved;
    const lead = validation.data;

    try {
      // Duplicate protection: prevent accidental double-submission for same phone+course on Shoolini within last 24h
      const sinceIso = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
      const dupCheck = await fetchWithTimeout(
        `${config.url}/rest/v1/${encodeURIComponent(config.table)}?phone=eq.${encodeURIComponent(
          lead.phone
        )}&course=eq.${encodeURIComponent(lead.course)}&website_source=ilike.*shoolini*&created_at=gte.${encodeURIComponent(
          sinceIso
        )}&select=id,created_at&limit=1`,
        {
          method: 'GET',
          headers: buildSupabaseHeaders(config.key),
        }
      );
      if (dupCheck.ok) {
        const dupRows = (await dupCheck.json().catch(() => [])) as Array<{ id: string }>;
        if (Array.isArray(dupRows) && dupRows.length > 0) {
          return res.status(409).json({
            ok: false,
            error:
              'Your application for this course was already received today. Our counselor will reach out shortly or call 6388603391.',
          });
        }
      }

      const minimalCorePayload: Record<string, string | number> = {
        name: lead.name,
        email: lead.email,
        phone: lead.phone,
        course: lead.course,
        city: lead.state,
        website_source: lead.university || UNIVERSITY_BRAND,
        crm_status: 'new',
      };

      const schema = await getTargetLeadTableSchema(config);
      const payload = schema
        ? buildMappedLeadPayload(schema.definition, lead, pageUrl)
        : minimalCorePayload;

      const tableName = schema?.table || config.table;
      let response = await fetchWithTimeout(
        `${config.url}/rest/v1/${encodeURIComponent(tableName)}`,
        {
          method: 'POST',
          headers: buildSupabaseHeaders(config.key, {
            'Content-Type': 'application/json',
            Prefer: 'return=representation',
          }),
          body: JSON.stringify(payload),
        }
      );

      // If key lacks SELECT RLS (e.g., anon/publishable key), Prefer: return=representation fails 401/403; retry with return=minimal
      if (response.status === 401 || response.status === 403) {
        response = await fetchWithTimeout(
          `${config.url}/rest/v1/${encodeURIComponent(tableName)}`,
          {
            method: 'POST',
            headers: buildSupabaseHeaders(config.key, {
              'Content-Type': 'application/json',
              Prefer: 'return=minimal',
            }),
            body: JSON.stringify(payload),
          }
        );
      }

      // If schema cache or extra columns caused a 400, invalidate schema cache and retry with minimal core payload
      if (!response.ok && response.status === 400 && schema) {
        cachedLeadSchema = null;
        response = await fetchWithTimeout(
          `${config.url}/rest/v1/${encodeURIComponent(tableName)}`,
          {
            method: 'POST',
            headers: buildSupabaseHeaders(config.key, {
              'Content-Type': 'application/json',
              Prefer: 'return=minimal',
            }),
            body: JSON.stringify(minimalCorePayload),
          }
        );
      }

      if (!response.ok) {
        const errStatus = response.status;
        const errBody = (await response.json().catch(() => null)) as {
          code?: string;
          message?: string;
        } | null;
        console.error('[leads] Insert failed:', errStatus, errBody?.code, errBody?.message);

        if (errStatus === 409 || errBody?.code === '23505') {
          return res.status(409).json({
            ok: false,
            error: 'An application with this email or mobile number is already registered.',
          });
        }
        return res.status(502).json({
          ok: false,
          error: 'Could not save inquiry right now. Please call 6388603391.',
        });
      }

      const insertedRows = (await response.json().catch(() => [])) as Array<{ id?: string }>;
      const insertedId = insertedRows[0]?.id;
      const srvCfg = getSupabaseServerConfig();
      if (insertedId && srvCfg.ok) {
        await saveLeadAttributionMeta(srvCfg.config, insertedId, {
          universitySlug: WEBSITE_ID,
          sourceType: lead.sourceType,
          sourcePage: lead.sourcePage || safePath,
          sourceUrl: lead.sourceUrl || pageUrl,
          sourceBlogTitle: lead.sourceBlogTitle,
          sourceBlogSlug: lead.sourceBlogSlug,
          formName: lead.formName,
          referenceId: lead.referenceId,
        });
      }

      return res.status(201).json({
        ok: true,
        referenceId: lead.referenceId,
        leadId: insertedId,
        data: {
          name: lead.name,
          course: lead.course,
        },
      });
    } catch {
      return res.status(502).json({
        ok: false,
        error: 'Unable to process your request right now. Please try again or call 6388603391.',
      });
    }
  }));

  app.all('/api/*', (_req, res) => {
    res.status(404).json({ ok: false, error: 'Endpoint not found.' });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    const assetsPath = path.join(distPath, 'assets');
    const srcAssetsPath = path.join(distPath, 'src', 'assets');
    const indexHtmlPath = path.join(distPath, 'index.html');
    const cachedHtml = fs.existsSync(indexHtmlPath) ? fs.readFileSync(indexHtmlPath, 'utf-8') : '';

    // Automatic WebP content negotiation for optimized local campus/course JPGs
    app.get('/src/assets/images/:file', (req, res, next) => {
      const file = req.params.file || '';
      if (!file.endsWith('.jpg') || !/^[a-zA-Z0-9._-]+$/.test(file)) {
        return next();
      }
      const accept = String(req.headers.accept || '').toLowerCase();
      if (accept.includes('image/webp')) {
        const webpPath = path.join(srcAssetsPath, 'images', file.replace(/\.jpg$/i, '.webp'));
        if (fs.existsSync(webpPath)) {
          res.setHeader('Vary', 'Accept');
          res.setHeader('Cache-Control', 'public, max-age=2592000, stale-while-revalidate=86400');
          return res.type('image/webp').sendFile(webpPath);
        }
      }
      res.setHeader('Vary', 'Accept');
      return next();
    });

    if (fs.existsSync(assetsPath)) {
      app.use('/assets', express.static(assetsPath, { index: false, maxAge: '365d', immutable: true }));
    }
    if (fs.existsSync(srcAssetsPath)) {
      app.use('/src/assets', express.static(srcAssetsPath, { index: false, maxAge: '30d' }));
    }
    app.use(express.static(distPath, { index: false, maxAge: '30d' }));

    const injectCanonicalAndOgUrl = (html: string, canonicalUrl: string): string => {
      let out = html;
      const safeCanonical = escapeHtml(canonicalUrl);
      if (/<link\s+rel="canonical"[^>]*>/i.test(out)) {
        out = out.replace(
          /<link\s+rel="canonical"[^>]*>/i,
          `<link rel="canonical" href="${safeCanonical}" />`
        );
      } else {
        out = out.replace('</head>', `  <link rel="canonical" href="${safeCanonical}" />\n  </head>`);
      }
      if (/<meta\s+property="og:url"[^>]*>/i.test(out)) {
        out = out.replace(
          /<meta\s+property="og:url"[^>]*>/i,
          `<meta property="og:url" content="${safeCanonical}" />`
        );
      } else {
        out = out.replace(
          '</head>',
          `  <meta property="og:url" content="${safeCanonical}" />\n  </head>`
        );
      }
      return out;
    };

    app.get('*', asyncHandler(async (req, res) => {
      if (!cachedHtml) {
        return res.sendFile(indexHtmlPath);
      }

      const reqPath = SAFE_PATH_RE.test(req.path) ? req.path.replace(/\/+$/, '') : '';
      const isAdminRoute = reqPath === '/admin' || reqPath.startsWith('/admin/');
      const baseUrl = resolveBaseUrl(req);

      if (isAdminRoute) {
        const noindexHtml = cachedHtml
          .replace(
            /<meta\s+name="robots"[\s\S]*?\/>/,
            '<meta name="robots" content="noindex, nofollow" />'
          )
          .replace(/<link\s+rel="canonical"[^>]*>\s*/i, '');
        res.setHeader('Cache-Control', 'no-store');
        return res.type('html').send(noindexHtml);
      }

      const canonicalPath = !reqPath || reqPath === '/' ? '/shoolini-university-online' : reqPath;
      let canonicalUrl = `${baseUrl}${canonicalPath}`;

      let blogSlug = '';
      if (canonicalPath.startsWith('/shoolini-university-online/blogs/')) {
        blogSlug = canonicalPath.slice('/shoolini-university-online/blogs/'.length);
      } else if (
        canonicalPath.startsWith('/blogs/') &&
        !canonicalPath.startsWith('/blogs/category/')
      ) {
        blogSlug = canonicalPath.slice('/blogs/'.length);
      }
      const categorySlug = canonicalPath.startsWith('/blogs/category/')
        ? decodeURIComponent(canonicalPath.slice('/blogs/category/'.length))
        : '';

      const [blogLookup, categoriesList] = await Promise.all([
        blogSlug ? resolvePublicBlogForSsr(blogSlug) : Promise.resolve({ post: null, available: true }),
        categorySlug ? listShooliniCategories() : Promise.resolve([]),
      ]);
      const matchedBlog = blogLookup.post;
      const matchedCategory = categorySlug
        ? categoriesList.find((c) => c.slug === categorySlug) || null
        : null;

      if (matchedBlog?.canonicalUrl) {
        canonicalUrl = matchedBlog.canonicalUrl.startsWith('http')
          ? matchedBlog.canonicalUrl
          : `${baseUrl}${matchedBlog.canonicalUrl}`;
      }

      let hydratedHtml = cachedHtml
        .replaceAll('https://onlineshoolini.in/shoolini-university-online', `${baseUrl}/shoolini-university-online`)
        .replaceAll('https://onlineshoolini.in/og-shoolini-online.png', `${baseUrl}/og-shoolini-online.png`)
        .replaceAll('"/og-shoolini-online.png"', `"${baseUrl}/og-shoolini-online.png"`)
        .replaceAll('https://onlineshoolini.in/icon-512x512.png', `${baseUrl}/icon-512x512.png`)
        .replace(
          '"logo": "/icon-512x512.png"',
          `"url": "${escapeHtml(canonicalUrl)}",\n            "logo": "${baseUrl}/icon-512x512.png"`
        );

      let responseStatus = 200;

      if (matchedBlog) {
        const blogTitle = escapeHtml(matchedBlog.seoTitle || matchedBlog.title);
        const blogDesc = escapeHtml(matchedBlog.metaDescription || matchedBlog.excerpt);
        const blogKeywords = escapeHtml(matchedBlog.keywords.join(', '));
        const blogRobots = escapeHtml(matchedBlog.robots || 'index, follow');
        const blogImg = matchedBlog.image.startsWith('http')
          ? matchedBlog.image
          : `${baseUrl}${matchedBlog.image}`;
        const safeBlogImg = escapeHtml(blogImg);

        const graphItems: unknown[] = [
          {
            '@type': 'BlogPosting',
            headline: matchedBlog.title,
            description: matchedBlog.metaDescription || matchedBlog.excerpt,
            image: blogImg,
            author: {
              '@type': 'Person',
              name: matchedBlog.author || UNIVERSITY_BRAND,
            },
            publisher: {
              '@type': 'Organization',
              name: UNIVERSITY_BRAND,
              logo: {
                '@type': 'ImageObject',
                url: `${baseUrl}/icon-512x512.png`,
              },
            },
            datePublished: matchedBlog.publishedAt,
            dateModified: matchedBlog.updatedAt,
            mainEntityOfPage: {
              '@type': 'WebPage',
              '@id': canonicalUrl,
            },
            keywords: matchedBlog.keywords.join(', '),
          },
          {
            '@type': 'BreadcrumbList',
            itemListElement: [
              {
                '@type': 'ListItem',
                position: 1,
                name: 'Home',
                item: `${baseUrl}/shoolini-university-online`,
              },
              {
                '@type': 'ListItem',
                position: 2,
                name: 'Blogs',
                item: `${baseUrl}/blogs`,
              },
              {
                '@type': 'ListItem',
                position: 3,
                name: matchedBlog.title,
                item: canonicalUrl,
              },
            ],
          },
        ];

        if (matchedBlog.faqs && matchedBlog.faqs.length > 0) {
          graphItems.push({
            '@type': 'FAQPage',
            mainEntity: matchedBlog.faqs.map((faq) => ({
              '@type': 'Question',
              name: faq.question,
              acceptedAnswer: {
                '@type': 'Answer',
                text: faq.answer,
              },
            })),
          });
        }

        const blogSchema = safeJsonLd({
          '@context': 'https://schema.org',
          '@graph': graphItems,
        });

        hydratedHtml = hydratedHtml
          .replace(/<title>[\s\S]*?<\/title>/, `<title>${blogTitle}</title>`)
          .replace(
            /<meta\s+name="description"[\s\S]*?\/>/,
            `<meta name="description" content="${blogDesc}" />`
          )
          .replace(
            /<meta\s+name="keywords"[\s\S]*?\/>/,
            `<meta name="keywords" content="${blogKeywords}" />`
          )
          .replace(
            /<meta\s+name="robots"[\s\S]*?\/>/,
            `<meta name="robots" content="${blogRobots}" />`
          )
          .replace(
            '<meta property="og:type" content="website" />',
            '<meta property="og:type" content="article" />'
          )
          .replace(
            /<meta\s+property="og:title"[\s\S]*?\/>/,
            `<meta property="og:title" content="${blogTitle}" />`
          )
          .replace(
            /<meta\s+property="og:description"[\s\S]*?\/>/,
            `<meta property="og:description" content="${blogDesc}" />`
          )
          .replace(
            /<meta\s+name="twitter:title"[\s\S]*?\/>/,
            `<meta name="twitter:title" content="${blogTitle}" />`
          )
          .replace(
            /<meta\s+name="twitter:description"[\s\S]*?\/>/,
            `<meta name="twitter:description" content="${blogDesc}" />`
          )
          .replaceAll(`content="${baseUrl}/og-shoolini-online.png"`, `content="${safeBlogImg}"`)
          .replace(
            '</head>',
            `  <script id="shoolini-blog-jsonld" type="application/ld+json">${blogSchema}</script>\n  </head>`
          );
        hydratedHtml = injectCanonicalAndOgUrl(hydratedHtml, canonicalUrl);
      } else if (blogSlug && blogLookup.available) {
        responseStatus = 404;
        const notFoundTitle = escapeHtml('Article Not Found | Shoolini University Online');
        hydratedHtml = hydratedHtml
          .replace(/<title>[\s\S]*?<\/title>/, `<title>${notFoundTitle}</title>`)
          .replace(
            /<meta\s+name="robots"[\s\S]*?\/>/,
            '<meta name="robots" content="noindex, nofollow" />'
          )
          .replace(/<link\s+rel="canonical"[^>]*>\s*/i, '');
      } else if (matchedCategory) {
        const catTitle = escapeHtml(
          matchedCategory.seoTitle || `${matchedCategory.name} | Shoolini University Online`
        );
        const catDesc = escapeHtml(
          matchedCategory.metaDescription ||
            matchedCategory.description ||
            'Explore Shoolini University Online guides and career articles.'
        );
        hydratedHtml = hydratedHtml
          .replace(/<title>[\s\S]*?<\/title>/, `<title>${catTitle}</title>`)
          .replace(
            /<meta\s+name="description"[\s\S]*?\/>/,
            `<meta name="description" content="${catDesc}" />`
          )
          .replace(
            /<meta\s+property="og:title"[\s\S]*?\/>/,
            `<meta property="og:title" content="${catTitle}" />`
          )
          .replace(
            /<meta\s+property="og:description"[\s\S]*?\/>/,
            `<meta property="og:description" content="${catDesc}" />`
          )
          .replace(
            /<meta\s+name="twitter:title"[\s\S]*?\/>/,
            `<meta name="twitter:title" content="${catTitle}" />`
          )
          .replace(
            /<meta\s+name="twitter:description"[\s\S]*?\/>/,
            `<meta name="twitter:description" content="${catDesc}" />`
          );
        hydratedHtml = injectCanonicalAndOgUrl(hydratedHtml, canonicalUrl);
      } else {
        const ssrTitle = SSR_PATH_TITLES[canonicalPath];
        if (ssrTitle) {
          const safeTitle = escapeHtml(ssrTitle);
          hydratedHtml = hydratedHtml
            .replace(/<title>[\s\S]*?<\/title>/, `<title>${safeTitle}</title>`)
            .replace(
              /<meta\s+property="og:title"[\s\S]*?\/>/,
              `<meta property="og:title" content="${safeTitle}" />`
            )
            .replace(
              /<meta\s+name="twitter:title"[\s\S]*?\/>/,
              `<meta name="twitter:title" content="${safeTitle}" />`
            );
          hydratedHtml = injectCanonicalAndOgUrl(hydratedHtml, canonicalUrl);
        } else {
          responseStatus = 404;
          const notFoundTitle = escapeHtml('Page Not Found | Shoolini University Online');
          hydratedHtml = hydratedHtml
            .replace(/<title>[\s\S]*?<\/title>/, `<title>${notFoundTitle}</title>`)
            .replace(
              /<meta\s+name="robots"[\s\S]*?\/>/,
              '<meta name="robots" content="noindex, nofollow" />'
            )
            .replace(/<link\s+rel="canonical"[^>]*>\s*/i, '');
        }
      }

      res.status(responseStatus).setHeader('Cache-Control', 'no-cache');
      return res.type('html').send(hydratedHtml);
    }));
  }

  // Global Express 4 error middleware — never expose stack traces
  app.use((err: unknown, req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error('[server] Unhandled route error:', err instanceof Error ? err.message : 'Unknown error');
    if (res.headersSent) return;
    if (req.path.startsWith('/api/')) {
      res.status(500).json({ ok: false, error: 'An unexpected server error occurred.' });
      return;
    }
    res.status(500).type('text/plain').send('Internal Server Error');
  });

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });

  const shutdown = (signal: string) => {
    console.log(`[server] Received ${signal}, shutting down gracefully...`);
    server.close(() => {
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 5000).unref();
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

startServer();
