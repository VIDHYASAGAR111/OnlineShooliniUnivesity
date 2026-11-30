import {
  type BlogAuthor,
  type BlogCategory,
  type BlogPost,
  type BlogStatus,
  type LeadRecord,
  type MediaItem,
} from '../data/universityData';
import { type RawBlogPayload } from './blogValidation';

export interface BlogAdminUser {
  id: string;
  email: string;
  role: string;
  websiteId: string;
  websiteName: string;
  canManageUsers?: boolean;
}

export interface CmsTeamMember {
  userId: string;
  email: string;
  role: 'master_admin' | 'website_admin' | 'editor';
  websiteId: string | null;
  isOwner: boolean;
  createdAt: string;
  lastSignInAt: string;
}

export interface DashboardStats {
  totalBlogs: number;
  publishedBlogs: number;
  draftBlogs: number;
  pendingReviewBlogs: number;
  scheduledBlogs: number;
  totalCategories: number;
  totalAuthors: number;
  totalMedia: number;
  totalLeads: number;
  allCentralLeads: number;
}

export interface CmsSettingsData {
  universityName: string;
  websiteId: string;
  defaultRobots: 'index, follow' | 'noindex, follow';
  defaultCtaHeading: string;
  defaultCtaDescription: string;
  defaultCtaButtonText: string;
  helplinePhone: string;
  supportEmail: string;
}

// --- Public Queries ---

export async function fetchPublishedBlogs(params?: {
  category?: string;
  search?: string;
}): Promise<BlogPost[] | null> {
  try {
    const qs = new URLSearchParams();
    if (params?.category) qs.set('category', params.category);
    if (params?.search) qs.set('search', params.search);
    const url = qs.toString() ? `/api/blogs?${qs.toString()}` : '/api/blogs';
    const res = await fetch(url);
    if (!res.ok) return null;
    const data = (await res.json().catch(() => null)) as { ok?: boolean; posts?: BlogPost[] } | null;
    return data?.ok && Array.isArray(data.posts) ? data.posts : null;
  } catch {
    return null;
  }
}

export async function fetchPublishedBlogBySlug(slug: string): Promise<BlogPost | null> {
  try {
    const res = await fetch(`/api/blogs/by-slug/${encodeURIComponent(slug)}`);
    if (!res.ok) return null;
    const data = (await res.json().catch(() => null)) as { ok?: boolean; post?: BlogPost } | null;
    return data?.ok && data.post ? data.post : null;
  } catch {
    return null;
  }
}

export async function fetchPublicCategories(): Promise<BlogCategory[]> {
  try {
    const res = await fetch('/api/blog-categories');
    const data = (await res.json().catch(() => null)) as { categories?: BlogCategory[] } | null;
    return Array.isArray(data?.categories) ? data.categories : [];
  } catch {
    return [];
  }
}

export async function fetchPublicCmsSettings(): Promise<CmsSettingsData | null> {
  try {
    const res = await fetch('/api/cms-settings/public');
    const data = (await res.json().catch(() => null)) as { settings?: CmsSettingsData } | null;
    return data?.settings || null;
  } catch {
    return null;
  }
}

// --- Admin Fetch Helper (Uses HttpOnly Cookie Session + Optional Bearer Fallback) ---

function buildAdminHeaders(token?: string, isJson = false): Record<string, string> {
  const headers: Record<string, string> = {
    'X-Requested-With': 'XMLHttpRequest',
  };
  if (isJson) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

function adminFetch(
  url: string,
  options: RequestInit = {},
  token?: string,
  isJson = false
): Promise<Response> {
  const mergedHeaders = {
    ...buildAdminHeaders(token, isJson),
    ...((options.headers as Record<string, string> | undefined) || {}),
  };
  return fetch(url, {
    ...options,
    credentials: 'include',
    headers: mergedHeaders,
  });
}

// --- Auth ---

export async function getAdminAuthStatus(): Promise<{
  hasAnyAdmin: boolean;
  websiteId: string;
  websiteName: string;
}> {
  try {
    const res = await fetch('/api/blog-admin/status', { credentials: 'include' });
    const data = (await res.json().catch(() => null)) as {
      hasAnyAdmin?: boolean;
      websiteId?: string;
      websiteName?: string;
    } | null;
    return {
      hasAnyAdmin: data?.hasAnyAdmin !== false,
      websiteId: data?.websiteId || 'shoolini',
      websiteName: data?.websiteName || 'Shoolini',
    };
  } catch {
    return { hasAnyAdmin: true, websiteId: 'shoolini', websiteName: 'Shoolini' };
  }
}

export async function registerFirstAdminApi(
  email: string,
  password: string
): Promise<{ ok: true; token: string; user: BlogAdminUser } | { ok: false; error: string }> {
  try {
    const res = await fetch('/api/blog-admin/register-first', {
      method: 'POST',
      credentials: 'include',
      headers: buildAdminHeaders(undefined, true),
      body: JSON.stringify({ email, password }),
    });
    const data = (await res.json().catch(() => null)) as {
      ok?: boolean;
      user?: BlogAdminUser;
      error?: string;
    } | null;
    if (!res.ok || !data?.ok || !data.user) {
      return { ok: false, error: data?.error || 'Registration failed.' };
    }
    return { ok: true, token: '', user: data.user };
  } catch {
    return { ok: false, error: 'Network error.' };
  }
}

export async function loginSupabaseBlogAdmin(
  email: string,
  password: string
): Promise<
  | { ok: true; token: string; user: BlogAdminUser }
  | { ok: false; error: string }
> {
  try {
    const res = await fetch('/api/blog-admin/login', {
      method: 'POST',
      credentials: 'include',
      headers: buildAdminHeaders(undefined, true),
      body: JSON.stringify({ email, password }),
    });
    const data = (await res.json().catch(() => null)) as {
      ok?: boolean;
      user?: BlogAdminUser;
      error?: string;
    } | null;
    if (!res.ok || !data?.ok || !data.user) {
      return { ok: false, error: data?.error || 'Invalid administrator email or password.' };
    }
    return { ok: true, token: '', user: data.user };
  } catch {
    return { ok: false, error: 'Network error while signing in.' };
  }
}

export async function logoutAdminApi(): Promise<void> {
  try {
    await fetch('/api/blog-admin/logout', {
      method: 'POST',
      credentials: 'include',
      headers: buildAdminHeaders(),
    });
  } catch {
    // Ignore network error on logout
  }
}

export async function verifyAdminSessionApi(
  token = ''
): Promise<{ ok: true; user: BlogAdminUser } | { ok: false; error: string }> {
  try {
    const res = await adminFetch('/api/blog-admin/me', {}, token);
    const data = (await res.json().catch(() => null)) as {
      ok?: boolean;
      user?: BlogAdminUser;
      error?: string;
    } | null;
    if (!res.ok || !data?.ok || !data.user) {
      return { ok: false, error: data?.error || 'Session expired.' };
    }
    return { ok: true, user: data.user };
  } catch {
    return { ok: false, error: 'Unable to verify session.' };
  }
}

export async function requestPasswordResetApi(
  email: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    const res = await fetch('/api/blog-admin/reset-password', {
      method: 'POST',
      credentials: 'include',
      headers: buildAdminHeaders(undefined, true),
      body: JSON.stringify({ email }),
    });
    const data = (await res.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
    if (!res.ok || !data?.ok) {
      return { ok: false, error: data?.error || 'Unable to send reset link.' };
    }
    return { ok: true };
  } catch {
    return { ok: false, error: 'Network error sending password reset.' };
  }
}

export async function completePasswordResetApi(
  accessToken: string,
  newPassword: string
): Promise<{ ok: true; token: string; user: BlogAdminUser } | { ok: false; error: string }> {
  try {
    const res = await fetch('/api/blog-admin/update-password', {
      method: 'POST',
      credentials: 'include',
      headers: buildAdminHeaders(undefined, true),
      body: JSON.stringify({ accessToken, newPassword }),
    });
    const data = (await res.json().catch(() => null)) as {
      ok?: boolean;
      user?: BlogAdminUser;
      error?: string;
    } | null;
    if (!res.ok || !data?.ok || !data.user) {
      return { ok: false, error: data?.error || 'Unable to update administrator password.' };
    }
    return { ok: true, token: '', user: data.user };
  } catch {
    return { ok: false, error: 'Network error while updating password.' };
  }
}

// --- Dashboard Stats ---

export async function fetchDashboardStatsApi(token = ''): Promise<{
  ok: true;
  stats: DashboardStats;
  recentBlogs: BlogPost[];
  recentLeads: LeadRecord[];
} | {
  ok: false;
  error: string;
}> {
  try {
    const res = await adminFetch('/api/admin/stats', {}, token);
    const data = (await res.json().catch(() => null)) as {
      ok?: boolean;
      stats?: DashboardStats;
      recentBlogs?: BlogPost[];
      recentLeads?: LeadRecord[];
      error?: string;
    } | null;
    if (!res.ok || !data?.ok || !data.stats) {
      return { ok: false, error: data?.error || 'Unable to load dashboard statistics.' };
    }
    return {
      ok: true,
      stats: data.stats,
      recentBlogs: data.recentBlogs || [],
      recentLeads: data.recentLeads || [],
    };
  } catch {
    return { ok: false, error: 'Network error loading dashboard statistics.' };
  }
}

// --- Blogs CRUD ---

export async function fetchAdminBlogsApi(
  token = ''
): Promise<{ ok: true; posts: BlogPost[] } | { ok: false; error: string }> {
  try {
    const res = await adminFetch('/api/blogs/admin', {}, token);
    const data = (await res.json().catch(() => null)) as {
      ok?: boolean;
      posts?: BlogPost[];
      error?: string;
    } | null;
    if (!res.ok || !data?.ok || !Array.isArray(data.posts)) {
      return { ok: false, error: data?.error || 'Unable to load blog posts.' };
    }
    return { ok: true, posts: data.posts };
  } catch {
    return { ok: false, error: 'Network error while loading blog posts.' };
  }
}

export async function checkBlogSlugApi(
  token: string,
  slug: string,
  excludeId?: string
): Promise<boolean> {
  try {
    const qs = excludeId ? `?excludeId=${encodeURIComponent(excludeId)}` : '';
    const res = await adminFetch(`/api/blogs/check-slug/${encodeURIComponent(slug)}${qs}`, {}, token);
    const data = (await res.json().catch(() => null)) as { available?: boolean } | null;
    return data?.available !== false;
  } catch {
    return true;
  }
}

export async function saveBlogPostApi(
  mode: 'create' | 'edit',
  token: string,
  payload: RawBlogPayload,
  targetIdOrSlug?: string
): Promise<{ ok: true; post: BlogPost; posts: BlogPost[] } | { ok: false; error: string }> {
  const endpoint =
    mode === 'create'
      ? '/api/blogs'
      : `/api/blogs/${encodeURIComponent(targetIdOrSlug || payload.dbId || payload.id || '')}`;
  const method = mode === 'create' ? 'POST' : 'PUT';

  try {
    const res = await adminFetch(
      endpoint,
      {
        method,
        body: JSON.stringify(payload),
      },
      token,
      true
    );
    const data = (await res.json().catch(() => null)) as {
      ok?: boolean;
      post?: BlogPost;
      posts?: BlogPost[];
      error?: string;
    } | null;
    if (!res.ok || !data?.ok || !data.post || !Array.isArray(data.posts)) {
      return { ok: false, error: data?.error || 'Unable to save blog post.' };
    }
    return { ok: true, post: data.post, posts: data.posts };
  } catch {
    return { ok: false, error: 'Network error while saving blog post.' };
  }
}

export async function setBlogStatusApi(
  token: string,
  targetIdOrSlug: string,
  status: BlogStatus,
  scheduledAt?: string
): Promise<{ ok: true; post: BlogPost; posts: BlogPost[] } | { ok: false; error: string }> {
  try {
    const res = await adminFetch(
      `/api/blogs/${encodeURIComponent(targetIdOrSlug)}/status`,
      {
        method: 'PATCH',
        body: JSON.stringify({ status, scheduledAt }),
      },
      token,
      true
    );
    const data = (await res.json().catch(() => null)) as {
      ok?: boolean;
      post?: BlogPost;
      posts?: BlogPost[];
      error?: string;
    } | null;
    if (!res.ok || !data?.ok || !data.post || !Array.isArray(data.posts)) {
      return { ok: false, error: data?.error || 'Unable to update status.' };
    }
    return { ok: true, post: data.post, posts: data.posts };
  } catch {
    return { ok: false, error: 'Network error updating status.' };
  }
}

export async function duplicateBlogPostApi(
  token: string,
  targetIdOrSlug: string
): Promise<{ ok: true; post: BlogPost; posts: BlogPost[] } | { ok: false; error: string }> {
  try {
    const res = await adminFetch(
      `/api/blogs/${encodeURIComponent(targetIdOrSlug)}/duplicate`,
      { method: 'POST' },
      token
    );
    const data = (await res.json().catch(() => null)) as {
      ok?: boolean;
      post?: BlogPost;
      posts?: BlogPost[];
      error?: string;
    } | null;
    if (!res.ok || !data?.ok || !data.post || !Array.isArray(data.posts)) {
      return { ok: false, error: data?.error || 'Unable to duplicate post.' };
    }
    return { ok: true, post: data.post, posts: data.posts };
  } catch {
    return { ok: false, error: 'Network error duplicating post.' };
  }
}

export async function deleteBlogPostApi(
  token: string,
  targetIdOrSlug: string
): Promise<{ ok: true; posts: BlogPost[] } | { ok: false; error: string }> {
  try {
    const res = await adminFetch(
      `/api/blogs/${encodeURIComponent(targetIdOrSlug)}`,
      { method: 'DELETE' },
      token
    );
    const data = (await res.json().catch(() => null)) as {
      ok?: boolean;
      posts?: BlogPost[];
      error?: string;
    } | null;
    if (!res.ok || !data?.ok || !Array.isArray(data.posts)) {
      return { ok: false, error: data?.error || 'Unable to delete blog post.' };
    }
    return { ok: true, posts: data.posts };
  } catch {
    return { ok: false, error: 'Network error while deleting blog post.' };
  }
}

// --- Categories & Authors ---

export async function fetchAdminCategoriesApi(
  token: string
): Promise<{ ok: true; categories: BlogCategory[] } | { ok: false; error: string }> {
  try {
    const res = await adminFetch('/api/admin/categories', {}, token);
    const data = (await res.json().catch(() => null)) as {
      ok?: boolean;
      categories?: BlogCategory[];
      error?: string;
    } | null;
    if (!res.ok || !data?.ok) return { ok: false, error: data?.error || 'Load failed.' };
    return { ok: true, categories: data.categories || [] };
  } catch {
    return { ok: false, error: 'Network error.' };
  }
}

export async function saveCategoryApi(
  token: string,
  category: Partial<BlogCategory>,
  editId?: string
): Promise<{ ok: true; categories: BlogCategory[] } | { ok: false; error: string }> {
  try {
    const res = await adminFetch(
      editId ? `/api/admin/categories/${encodeURIComponent(editId)}` : '/api/admin/categories',
      {
        method: editId ? 'PUT' : 'POST',
        body: JSON.stringify(category),
      },
      token,
      true
    );
    const data = (await res.json().catch(() => null)) as {
      ok?: boolean;
      categories?: BlogCategory[];
      error?: string;
    } | null;
    if (!res.ok || !data?.ok) return { ok: false, error: data?.error || 'Save failed.' };
    return { ok: true, categories: data.categories || [] };
  } catch {
    return { ok: false, error: 'Network error.' };
  }
}

export async function deleteCategoryApi(
  token: string,
  id: string
): Promise<{ ok: true; categories: BlogCategory[] } | { ok: false; error: string }> {
  try {
    const res = await adminFetch(
      `/api/admin/categories/${encodeURIComponent(id)}`,
      { method: 'DELETE' },
      token
    );
    const data = (await res.json().catch(() => null)) as {
      ok?: boolean;
      categories?: BlogCategory[];
      error?: string;
    } | null;
    if (!res.ok || !data?.ok) return { ok: false, error: data?.error || 'Delete failed.' };
    return { ok: true, categories: data.categories || [] };
  } catch {
    return { ok: false, error: 'Network error.' };
  }
}

export async function fetchAdminAuthorsApi(
  token: string
): Promise<{ ok: true; authors: BlogAuthor[] } | { ok: false; error: string }> {
  try {
    const res = await adminFetch('/api/admin/authors', {}, token);
    const data = (await res.json().catch(() => null)) as {
      ok?: boolean;
      authors?: BlogAuthor[];
      error?: string;
    } | null;
    if (!res.ok || !data?.ok) return { ok: false, error: data?.error || 'Load failed.' };
    return { ok: true, authors: data.authors || [] };
  } catch {
    return { ok: false, error: 'Network error.' };
  }
}

export async function saveAuthorApi(
  token: string,
  author: Partial<BlogAuthor>,
  editId?: string
): Promise<{ ok: true; authors: BlogAuthor[] } | { ok: false; error: string }> {
  try {
    const res = await adminFetch(
      editId ? `/api/admin/authors/${encodeURIComponent(editId)}` : '/api/admin/authors',
      {
        method: editId ? 'PUT' : 'POST',
        body: JSON.stringify(author),
      },
      token,
      true
    );
    const data = (await res.json().catch(() => null)) as {
      ok?: boolean;
      authors?: BlogAuthor[];
      error?: string;
    } | null;
    if (!res.ok || !data?.ok) return { ok: false, error: data?.error || 'Save failed.' };
    return { ok: true, authors: data.authors || [] };
  } catch {
    return { ok: false, error: 'Network error.' };
  }
}

export async function deleteAuthorApi(
  token: string,
  id: string
): Promise<{ ok: true; authors: BlogAuthor[] } | { ok: false; error: string }> {
  try {
    const res = await adminFetch(
      `/api/admin/authors/${encodeURIComponent(id)}`,
      { method: 'DELETE' },
      token
    );
    const data = (await res.json().catch(() => null)) as {
      ok?: boolean;
      authors?: BlogAuthor[];
      error?: string;
    } | null;
    if (!res.ok || !data?.ok) return { ok: false, error: data?.error || 'Delete failed.' };
    return { ok: true, authors: data.authors || [] };
  } catch {
    return { ok: false, error: 'Network error.' };
  }
}

// --- Media Library ---

export async function fetchMediaLibraryApi(
  token: string
): Promise<{ ok: true; items: MediaItem[] } | { ok: false; error: string }> {
  try {
    const res = await adminFetch('/api/admin/media', {}, token);
    const data = (await res.json().catch(() => null)) as {
      ok?: boolean;
      items?: MediaItem[];
      error?: string;
    } | null;
    if (!res.ok || !data?.ok) return { ok: false, error: data?.error || 'Failed to load media.' };
    return { ok: true, items: data.items || [] };
  } catch {
    return { ok: false, error: 'Network error loading media library.' };
  }
}

export async function uploadBlogImageApi(
  token: string,
  file: File,
  altText?: string
): Promise<{ ok: true; url: string; item?: MediaItem } | { ok: false; error: string }> {
  if (file.size > 5 * 1024 * 1024) {
    return { ok: false, error: 'Image must be 5 MB or smaller.' };
  }
  const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
  if (!allowed.includes(file.type.toLowerCase())) {
    return { ok: false, error: 'Only JPG, PNG, WEBP, and GIF images are supported.' };
  }

  try {
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('Failed to read file'));
      reader.readAsDataURL(file);
    });

    const res = await adminFetch(
      '/api/blog-images',
      {
        method: 'POST',
        body: JSON.stringify({
          fileName: file.name,
          mimeType: file.type,
          dataBase64: dataUrl,
          altText: altText || '',
        }),
      },
      token,
      true
    );

    const data = (await res.json().catch(() => null)) as {
      ok?: boolean;
      url?: string;
      item?: MediaItem;
      error?: string;
    } | null;
    if (!res.ok || !data?.ok || !data.url) {
      return { ok: false, error: data?.error || 'Unable to upload image.' };
    }
    return { ok: true, url: data.url, item: data.item };
  } catch {
    return { ok: false, error: 'Error uploading image.' };
  }
}

export async function updateMediaAltApi(
  token: string,
  id: string,
  altText: string
): Promise<{ ok: true; items: MediaItem[] } | { ok: false; error: string }> {
  try {
    const res = await adminFetch(
      `/api/admin/media/${encodeURIComponent(id)}`,
      {
        method: 'PATCH',
        body: JSON.stringify({ altText }),
      },
      token,
      true
    );
    const data = (await res.json().catch(() => null)) as {
      ok?: boolean;
      items?: MediaItem[];
      error?: string;
    } | null;
    if (!res.ok || !data?.ok) return { ok: false, error: data?.error || 'Update failed.' };
    return { ok: true, items: data.items || [] };
  } catch {
    return { ok: false, error: 'Network error.' };
  }
}

export async function deleteMediaItemApi(
  token: string,
  id: string
): Promise<{ ok: true; items: MediaItem[] } | { ok: false; error: string }> {
  try {
    const res = await adminFetch(
      `/api/admin/media/${encodeURIComponent(id)}`,
      { method: 'DELETE' },
      token
    );
    const data = (await res.json().catch(() => null)) as {
      ok?: boolean;
      items?: MediaItem[];
      error?: string;
    } | null;
    if (!res.ok || !data?.ok) return { ok: false, error: data?.error || 'Delete failed.' };
    return { ok: true, items: data.items || [] };
  } catch {
    return { ok: false, error: 'Network error.' };
  }
}

// --- Leads Management ---

export async function fetchAdminLeadsApi(
  token: string
): Promise<{ ok: true; leads: LeadRecord[] } | { ok: false; error: string }> {
  try {
    const res = await adminFetch('/api/admin/leads', {}, token);
    const data = (await res.json().catch(() => null)) as {
      ok?: boolean;
      leads?: LeadRecord[];
      error?: string;
    } | null;
    if (!res.ok || !data?.ok) return { ok: false, error: data?.error || 'Failed to load leads.' };
    return { ok: true, leads: data.leads || [] };
  } catch {
    return { ok: false, error: 'Network error loading leads.' };
  }
}

export async function updateLeadStatusApi(
  token: string,
  leadId: string,
  crmStatus: LeadRecord['crmStatus'],
  notes?: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    const res = await adminFetch(
      `/api/admin/leads/${encodeURIComponent(leadId)}`,
      {
        method: 'PATCH',
        body: JSON.stringify({ crmStatus, notes }),
      },
      token,
      true
    );
    const data = (await res.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
    if (!res.ok || !data?.ok) return { ok: false, error: data?.error || 'Update failed.' };
    return { ok: true };
  } catch {
    return { ok: false, error: 'Network error.' };
  }
}

// --- Settings & Schema Status ---

export async function fetchAdminSettingsApi(
  token: string
): Promise<{ ok: true; settings: CmsSettingsData } | { ok: false; error: string }> {
  try {
    const res = await adminFetch('/api/admin/settings', {}, token);
    const data = (await res.json().catch(() => null)) as {
      ok?: boolean;
      settings?: CmsSettingsData;
      error?: string;
    } | null;
    if (!res.ok || !data?.ok || !data.settings) {
      return { ok: false, error: data?.error || 'Failed to load settings.' };
    }
    return { ok: true, settings: data.settings };
  } catch {
    return { ok: false, error: 'Network error loading settings.' };
  }
}

export async function saveAdminSettingsApi(
  token: string,
  settings: CmsSettingsData
): Promise<{ ok: true; settings: CmsSettingsData } | { ok: false; error: string }> {
  try {
    const res = await adminFetch(
      '/api/admin/settings',
      {
        method: 'PUT',
        body: JSON.stringify(settings),
      },
      token,
      true
    );
    const data = (await res.json().catch(() => null)) as {
      ok?: boolean;
      settings?: CmsSettingsData;
      error?: string;
    } | null;
    if (!res.ok || !data?.ok || !data.settings) {
      return { ok: false, error: data?.error || 'Failed to save settings.' };
    }
    return { ok: true, settings: data.settings };
  } catch {
    return { ok: false, error: 'Network error saving settings.' };
  }
}

export async function fetchSupabaseSchemaStatusApi(token: string): Promise<{
  ok: boolean;
  projectOrigin?: string;
  extendedColumnsReady?: boolean;
  detectedTables?: Record<string, string[]>;
  migrationSql?: string;
}> {
  try {
    const res = await adminFetch('/api/admin/supabase-status', {}, token);
    const data = await res.json().catch(() => null);
    return data || { ok: false };
  } catch {
    return { ok: false };
  }
}

// --- Owner-Only CMS Users ---

export async function fetchAdminUsersApi(
  token = ''
): Promise<{ ok: true; members: CmsTeamMember[] } | { ok: false; error: string }> {
  try {
    const res = await adminFetch('/api/admin/users', {}, token);
    const data = (await res.json().catch(() => null)) as {
      ok?: boolean;
      members?: CmsTeamMember[];
      error?: string;
    } | null;
    if (!res.ok || !data?.ok || !Array.isArray(data.members)) {
      return { ok: false, error: data?.error || 'Unable to load CMS users.' };
    }
    return { ok: true, members: data.members };
  } catch {
    return { ok: false, error: 'Network error loading CMS users.' };
  }
}

export async function createAdminUserApi(
  token: string,
  payload: { email: string; password: string; role: 'editor' | 'website_admin' }
): Promise<{ ok: true; members: CmsTeamMember[] } | { ok: false; error: string }> {
  try {
    const res = await adminFetch(
      '/api/admin/users',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      token,
      true
    );
    const data = (await res.json().catch(() => null)) as {
      ok?: boolean;
      members?: CmsTeamMember[];
      error?: string;
    } | null;
    if (!res.ok || !data?.ok || !Array.isArray(data.members)) {
      return { ok: false, error: data?.error || 'Unable to add CMS user.' };
    }
    return { ok: true, members: data.members };
  } catch {
    return { ok: false, error: 'Network error adding CMS user.' };
  }
}

export async function updateAdminUserApi(
  token: string,
  userId: string,
  payload: { password?: string; role?: 'editor' | 'website_admin' }
): Promise<{ ok: true; members: CmsTeamMember[] } | { ok: false; error: string }> {
  try {
    const res = await adminFetch(
      `/api/admin/users/${encodeURIComponent(userId)}`,
      {
        method: 'PUT',
        body: JSON.stringify(payload),
      },
      token,
      true
    );
    const data = (await res.json().catch(() => null)) as {
      ok?: boolean;
      members?: CmsTeamMember[];
      error?: string;
    } | null;
    if (!res.ok || !data?.ok || !Array.isArray(data.members)) {
      return { ok: false, error: data?.error || 'Unable to update CMS user.' };
    }
    return { ok: true, members: data.members };
  } catch {
    return { ok: false, error: 'Network error updating CMS user.' };
  }
}

export async function deleteAdminUserApi(
  token: string,
  userId: string
): Promise<{ ok: true; members: CmsTeamMember[] } | { ok: false; error: string }> {
  try {
    const res = await adminFetch(
      `/api/admin/users/${encodeURIComponent(userId)}`,
      {
        method: 'DELETE',
      },
      token
    );
    const data = (await res.json().catch(() => null)) as {
      ok?: boolean;
      members?: CmsTeamMember[];
      error?: string;
    } | null;
    if (!res.ok || !data?.ok || !Array.isArray(data.members)) {
      return { ok: false, error: data?.error || 'Unable to remove CMS user.' };
    }
    return { ok: true, members: data.members };
  } catch {
    return { ok: false, error: 'Network error removing CMS user.' };
  }
}
