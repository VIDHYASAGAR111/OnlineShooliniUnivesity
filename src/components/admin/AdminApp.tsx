import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  type BlogAuthor,
  type BlogCategory,
  type BlogPost,
  type BlogStatus,
  DEFAULT_CMS_SETTINGS,
  type LeadRecord,
  type MediaItem,
} from '../../data/universityData';
import {
  type BlogAdminUser,
  type CmsSettingsData,
  type CmsTeamMember,
  deleteBlogPostApi,
  duplicateBlogPostApi,
  fetchAdminAuthorsApi,
  fetchAdminBlogsApi,
  fetchAdminCategoriesApi,
  fetchAdminLeadsApi,
  fetchAdminSettingsApi,
  fetchAdminUsersApi,
  fetchMediaLibraryApi,
  fetchSupabaseSchemaStatusApi,
  logoutAdminApi,
  setBlogStatusApi,
  verifyAdminSessionApi,
} from '../../utils/blogApi';
import { PublicBlogArticlePage } from '../PublicBlogArticlePage';
import { AdminBlogEditorPage } from './AdminBlogEditorPage';
import { AdminBlogsListPage } from './AdminBlogsListPage';
import { AdminDashboardPage } from './AdminDashboardPage';
import { AdminLayout, type AdminRouteKey } from './AdminLayout';
import { AdminLeadsPage, AdminSettingsPage } from './AdminLeadsAndSettingsPages';
import { AdminLoginPage } from './AdminLoginPage';
import {
  AdminAuthorsPage,
  AdminCategoriesPage,
  AdminMediaLibraryPage,
} from './AdminTaxonomyAndMediaPages';
import { AdminUsersPage } from './AdminUsersPage';

interface AdminAppProps {
  currentPath: string;
  onNavigateUrl: (path: string) => void;
  onPublicBlogsChanged: () => void;
}

function resolveAdminRoute(pathname: string): {
  key: AdminRouteKey | 'login';
  editorTarget?: string;
} {
  const clean = pathname.replace(/\/+$/, '') || '/admin';
  if (clean === '/admin/login') return { key: 'login' };
  if (clean === '/admin/blogs') return { key: 'blogs' };
  if (clean === '/admin/blog-editor') return { key: 'blog-editor' };
  if (clean.startsWith('/admin/blog-editor/')) {
    return {
      key: 'blog-editor',
      editorTarget: decodeURIComponent(clean.slice('/admin/blog-editor/'.length)),
    };
  }
  if (clean === '/admin/categories') return { key: 'categories' };
  if (clean === '/admin/authors') return { key: 'authors' };
  if (clean === '/admin/media') return { key: 'media' };
  if (clean === '/admin/leads') return { key: 'leads' };
  if (clean === '/admin/users') return { key: 'users' };
  if (clean === '/admin/settings') return { key: 'settings' };
  return { key: 'dashboard' };
}

export function AdminApp({
  currentPath,
  onNavigateUrl,
  onPublicBlogsChanged,
}: AdminAppProps) {
  const [token, setToken] = useState<string>('');
  const [adminUser, setAdminUser] = useState<BlogAdminUser | null>(null);
  const [authChecking, setAuthChecking] = useState<boolean>(true);

  const [blogs, setBlogs] = useState<BlogPost[]>([]);
  const [categories, setCategories] = useState<BlogCategory[]>([]);
  const [authors, setAuthors] = useState<BlogAuthor[]>([]);
  const [mediaItems, setMediaItems] = useState<MediaItem[]>([]);
  const [leads, setLeads] = useState<LeadRecord[]>([]);
  const [teamMembers, setTeamMembers] = useState<CmsTeamMember[]>([]);
  const [settings, setSettings] = useState<CmsSettingsData>(DEFAULT_CMS_SETTINGS);
  const [schemaStatus, setSchemaStatus] = useState<{
    ok: boolean;
    projectOrigin?: string;
    extendedColumnsReady?: boolean;
    detectedTables?: Record<string, string[]>;
    migrationSql?: string;
  } | null>(null);
  const [loadingWorkspace, setLoadingWorkspace] = useState(false);
  const [previewPost, setPreviewPost] = useState<BlogPost | null>(null);
  const [bannerError, setBannerError] = useState('');

  const route = useMemo(() => resolveAdminRoute(currentPath), [currentPath]);

  const clearAuth = useCallback(() => {
    setToken('');
    setAdminUser(null);
  }, []);

  const loadWorkspaceData = useCallback(async (activeToken: string, canManageUsers = false) => {
    setLoadingWorkspace(true);
    setBannerError('');
    const [bRes, cRes, aRes, mRes, lRes, sRes, schRes, uRes] = await Promise.all([
      fetchAdminBlogsApi(activeToken),
      fetchAdminCategoriesApi(activeToken),
      fetchAdminAuthorsApi(activeToken),
      fetchMediaLibraryApi(activeToken),
      fetchAdminLeadsApi(activeToken),
      fetchAdminSettingsApi(activeToken),
      fetchSupabaseSchemaStatusApi(activeToken),
      canManageUsers ? fetchAdminUsersApi(activeToken) : Promise.resolve(null),
    ]);

    if (bRes.ok) setBlogs(bRes.posts);
    else setBannerError(bRes.error);
    if (cRes.ok) setCategories(cRes.categories);
    if (aRes.ok) setAuthors(aRes.authors);
    if (mRes.ok) setMediaItems(mRes.items);
    if (lRes.ok) setLeads(lRes.leads);
    if (sRes.ok) setSettings(sRes.settings);
    if (schRes.ok) setSchemaStatus(schRes);
    if (uRes && uRes.ok) setTeamMembers(uRes.members);
    setLoadingWorkspace(false);
  }, []);

  // Verify HttpOnly session cookie server-side on mount
  useEffect(() => {
    let active = true;
    verifyAdminSessionApi('').then((res) => {
      if (!active) return;
      if (!res.ok) {
        clearAuth();
        setAuthChecking(false);
        return;
      }
      setAdminUser(res.user);
      setAuthChecking(false);
      loadWorkspaceData('', Boolean(res.user.canManageUsers));
    });
    return () => {
      active = false;
    };
  }, [clearAuth, loadWorkspaceData]);

  // Redirect unauthenticated access away from protected routes
  useEffect(() => {
    if (authChecking) return;
    if (!adminUser && route.key !== 'login') {
      onNavigateUrl('/admin/login');
    } else if (adminUser && route.key === 'login') {
      onNavigateUrl('/admin/');
    }
  }, [authChecking, adminUser, route.key, onNavigateUrl]);

  const handleLoginSuccess = (nextToken: string, user: BlogAdminUser) => {
    setToken(nextToken);
    setAdminUser(user);
    setAuthChecking(false);
    loadWorkspaceData(nextToken, Boolean(user.canManageUsers));
    onNavigateUrl('/admin/');
  };

  const handleLogout = () => {
    void logoutAdminApi();
    clearAuth();
    onNavigateUrl('/admin/login');
  };

  const editingPost = useMemo(() => {
    if (route.key !== 'blog-editor' || !route.editorTarget) return null;
    return (
      blogs.find((b) => b.id === route.editorTarget || b.dbId === route.editorTarget) || null
    );
  }, [route, blogs]);

  if (authChecking) {
    return (
      <div className="min-h-screen bg-[#F4F6F9] flex items-center justify-center p-6">
        <p className="text-sm font-semibold text-gray-600">Verifying administrator session...</p>
      </div>
    );
  }

  if (!adminUser || route.key === 'login') {
    return (
      <AdminLoginPage
        onLoginSuccess={handleLoginSuccess}
        onBackToWebsite={() => onNavigateUrl('/shoolini-university-online')}
      />
    );
  }

  const handleStatusChange = async (post: BlogPost, nextStatus: BlogStatus) => {
    const res = await setBlogStatusApi(token, post.dbId || post.id, nextStatus);
    if (!res.ok) {
      setBannerError(res.error);
      return;
    }
    setBlogs(res.posts);
    onPublicBlogsChanged();
  };

  const handleDuplicate = async (post: BlogPost) => {
    const res = await duplicateBlogPostApi(token, post.dbId || post.id);
    if (!res.ok) {
      setBannerError(res.error);
      return;
    }
    setBlogs(res.posts);
    onPublicBlogsChanged();
  };

  const handleDelete = async (post: BlogPost) => {
    const res = await deleteBlogPostApi(token, post.dbId || post.id);
    if (!res.ok) {
      setBannerError(res.error);
      return;
    }
    setBlogs(res.posts);
    onPublicBlogsChanged();
  };

  return (
    <>
      <AdminLayout
        activeRoute={route.key}
        pageTitle={route.key === 'blog-editor' ? (editingPost ? 'Edit Blog' : 'New Blog') : undefined}
        adminUser={adminUser}
        onNavigateAdmin={(path) => onNavigateUrl(path)}
        onViewWebsite={() => onNavigateUrl('/shoolini-university-online')}
        onLogout={handleLogout}
      >
        {bannerError && (
          <div className="mb-4 rounded-lg bg-red-50 border border-red-200 px-4 py-2.5 text-xs font-medium text-red-700">
            {bannerError}
          </div>
        )}

        {route.key === 'dashboard' && (
          <AdminDashboardPage
            token={token}
            onNavigateAdmin={(path) => onNavigateUrl(path)}
            onEditBlog={(post) =>
              onNavigateUrl(`/admin/blog-editor/${encodeURIComponent(post.id)}`)
            }
          />
        )}

        {route.key === 'blogs' && (
          <AdminBlogsListPage
            posts={blogs}
            categories={categories}
            loading={loadingWorkspace}
            onCreateNew={() => onNavigateUrl('/admin/blog-editor')}
            onEdit={(post) =>
              onNavigateUrl(`/admin/blog-editor/${encodeURIComponent(post.id)}`)
            }
            onPreview={(post) => setPreviewPost(post)}
            onDuplicate={handleDuplicate}
            onStatusChange={handleStatusChange}
            onDelete={handleDelete}
          />
        )}

        {route.key === 'blog-editor' && (
          <AdminBlogEditorPage
            key={route.editorTarget || 'new-blog'}
            token={token}
            initialPost={editingPost}
            categories={categories}
            authors={authors}
            onCategoriesUpdated={setCategories}
            onAuthorsUpdated={setAuthors}
            onLeadSubmitted={() => {
              fetchAdminLeadsApi(token).then((res) => {
                if (res.ok) setLeads(res.leads);
              });
            }}
            onSaved={(savedPost, allPosts) => {
              setBlogs(allPosts);
              onPublicBlogsChanged();
              if (!editingPost) {
                onNavigateUrl(`/admin/blog-editor/${encodeURIComponent(savedPost.id)}`);
              }
            }}
            onBack={() => onNavigateUrl('/admin/blogs')}
          />
        )}

        {route.key === 'categories' && (
          <AdminCategoriesPage
            token={token}
            categories={categories}
            onUpdated={setCategories}
          />
        )}

        {route.key === 'authors' && (
          <AdminAuthorsPage
            token={token}
            authors={authors}
            onUpdated={setAuthors}
          />
        )}

        {route.key === 'media' && (
          <AdminMediaLibraryPage
            token={token}
            items={mediaItems}
            onUpdated={setMediaItems}
          />
        )}

        {route.key === 'leads' && (
          <AdminLeadsPage
            token={token}
            leads={leads}
            loading={loadingWorkspace}
            onUpdated={setLeads}
          />
        )}

        {route.key === 'users' && (
          <AdminUsersPage
            token={token}
            adminUser={adminUser}
            members={teamMembers}
            loading={loadingWorkspace}
            onUpdated={setTeamMembers}
          />
        )}

        {route.key === 'settings' && (
          <AdminSettingsPage
            token={token}
            settings={settings}
            schemaStatus={schemaStatus}
            onSettingsUpdated={setSettings}
          />
        )}
      </AdminLayout>

      {/* Faithful Full-Article Preview Modal */}
      {previewPost && (
        <div className="fixed inset-0 z-50 bg-white overflow-y-auto">
          <PublicBlogArticlePage
            post={previewPost}
            relatedPosts={blogs.filter((b) => b.id !== previewPost.id && b.status === 'published').slice(0, 3)}
            isPreview
            defaultCta={{
              heading: settings.defaultCtaHeading,
              description: settings.defaultCtaDescription,
              buttonText: settings.defaultCtaButtonText,
            }}
            onBackToEditor={() => setPreviewPost(null)}
            onBackToBlogs={() => setPreviewPost(null)}
            onNavigateHome={() => {
              setPreviewPost(null);
              onNavigateUrl('/shoolini-university-online');
            }}
            onSelectCategory={(slug) => {
              setPreviewPost(null);
              onNavigateUrl(`/blogs/category/${slug}`);
            }}
            onOpenBlog={(next) => setPreviewPost(next)}
            onOpenApplyModal={() => {}}
            onLeadSubmitted={() => {
              fetchAdminLeadsApi(token).then((res) => {
                if (res.ok) setLeads(res.leads);
              });
            }}
          />
        </div>
      )}
    </>
  );
}
