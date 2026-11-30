import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Clock,
  Eye,
  FileCheck2,
  FilePlus2,
  FileText,
  FolderKanban,
  Users,
  UserSquare2,
} from 'lucide-react';
import { type BlogPost, type LeadRecord } from '../../data/universityData';
import { type DashboardStats, fetchDashboardStatsApi } from '../../utils/blogApi';

interface AdminDashboardPageProps {
  token: string;
  onNavigateAdmin: (path: string) => void;
  onEditBlog: (post: BlogPost) => void;
}

export function AdminDashboardPage({
  token,
  onNavigateAdmin,
  onEditBlog,
}: AdminDashboardPageProps) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [recentBlogs, setRecentBlogs] = useState<BlogPost[]>([]);
  const [recentLeads, setRecentLeads] = useState<LeadRecord[]>([]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchDashboardStatsApi(token).then((res) => {
      if (!active) return;
      setLoading(false);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setStats(res.stats);
      setRecentBlogs(res.recentBlogs);
      setRecentLeads(res.recentLeads);
    });
    return () => {
      active = false;
    };
  }, [token]);

  const statCards = stats
    ? [
        { label: 'Total Blogs', value: stats.totalBlogs, icon: FileText, path: '/admin/blogs' },
        { label: 'Published Blogs', value: stats.publishedBlogs, icon: Eye, path: '/admin/blogs' },
        { label: 'Drafts', value: stats.draftBlogs, icon: FileCheck2, path: '/admin/blogs' },
        { label: 'Pending Review', value: stats.pendingReviewBlogs, icon: Clock, path: '/admin/blogs' },
        { label: 'Scheduled', value: stats.scheduledBlogs, icon: Clock, path: '/admin/blogs' },
        { label: 'Categories', value: stats.totalCategories, icon: FolderKanban, path: '/admin/categories' },
        { label: 'Authors', value: stats.totalAuthors, icon: UserSquare2, path: '/admin/authors' },
        { label: 'Shoolini Leads', value: stats.totalLeads, icon: Users, path: '/admin/leads' },
      ]
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-gray-900">
            CMS &amp; Lead Dashboard
          </h1>
          <p className="text-sm text-gray-600 mt-0.5">
            Live database metrics for Shoolini University Online blogs, SEO, and student enquiries.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigateAdmin('/admin/blog-editor')}
          className="shoolini-gradient-btn text-white text-sm font-semibold px-4 py-2.5 rounded-lg inline-flex items-center gap-2 self-start sm:self-auto cursor-pointer shadow-xs"
        >
          <FilePlus2 className="w-4 h-4" />
          <span>Create New Blog</span>
        </button>
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-24 bg-white rounded-xl border border-gray-200 animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {statCards.map((card) => {
            const Icon = card.icon;
            return (
              <button
                key={card.label}
                type="button"
                onClick={() => onNavigateAdmin(card.path)}
                className="bg-white rounded-xl border border-gray-200 p-4 text-left hover:border-gray-300 transition-colors cursor-pointer"
              >
                <div className="flex items-center justify-between text-gray-500">
                  <span className="text-xs font-semibold truncate">{card.label}</span>
                  <Icon className="w-4 h-4 text-[#FC1846] shrink-0" />
                </div>
                <p className="mt-2 font-display text-2xl font-extrabold text-gray-900 tabular-nums">
                  {card.value}
                </p>
              </button>
            );
          })}
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Recent Blogs Table */}
        <section className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-200 flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-gray-900">Recent Blogs</h2>
            <button
              type="button"
              onClick={() => onNavigateAdmin('/admin/blogs')}
              className="text-xs font-semibold text-[#1B3C87] hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              <span>All Blogs</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          {recentBlogs.length === 0 ? (
            <p className="p-6 text-sm text-gray-500 text-center">No blogs stored yet.</p>
          ) : (
            <div className="divide-y divide-gray-100">
              {recentBlogs.map((blog) => (
                <div
                  key={blog.id}
                  className="px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-gray-50"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-gray-900 truncate">{blog.title}</p>
                    <p className="text-xs text-gray-500 tabular-nums mt-0.5">
                      {blog.status.replace('_', ' ').toUpperCase()} · {blog.category} · Updated{' '}
                      {blog.updatedAt}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onEditBlog(blog)}
                    className="px-3 py-1.5 rounded-md border border-gray-300 text-xs font-semibold text-gray-700 hover:bg-gray-100 shrink-0 cursor-pointer"
                  >
                    Edit
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Recent Leads Table */}
        <section className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-200 flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-gray-900">
              Recent Student Leads
            </h2>
            <button
              type="button"
              onClick={() => onNavigateAdmin('/admin/leads')}
              className="text-xs font-semibold text-[#1B3C87] hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              <span>Manage Leads</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          {recentLeads.length === 0 ? (
            <p className="p-6 text-sm text-gray-500 text-center">No leads captured yet.</p>
          ) : (
            <div className="divide-y divide-gray-100">
              {recentLeads.map((lead) => (
                <div
                  key={lead.id}
                  className="px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-gray-50"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-gray-900 truncate">
                      {lead.name}{' '}
                      <span className="text-xs font-normal text-gray-500">· {lead.course}</span>
                    </p>
                    <p className="text-xs text-gray-500 tabular-nums mt-0.5 truncate">
                      {lead.phone} · {lead.sourceType}
                      {lead.sourceBlogTitle ? ` (${lead.sourceBlogTitle})` : ''}
                    </p>
                  </div>
                  <span className="text-xs font-semibold text-[#1B3C87] shrink-0 uppercase">
                    {lead.crmStatus}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
