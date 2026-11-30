import { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Copy,
  Eye,
  FilePlus2,
  Pencil,
  Search,
  Trash2,
} from 'lucide-react';
import {
  type BlogCategory,
  type BlogPost,
  type BlogStatus,
} from '../../data/universityData';
import { computeOnPageSeoAudit } from '../../utils/blogValidation';

interface AdminBlogsListPageProps {
  posts: BlogPost[];
  categories: BlogCategory[];
  loading: boolean;
  onCreateNew: () => void;
  onEdit: (post: BlogPost) => void;
  onPreview: (post: BlogPost) => void;
  onDuplicate: (post: BlogPost) => Promise<void>;
  onStatusChange: (post: BlogPost, nextStatus: BlogStatus) => Promise<void>;
  onDelete: (post: BlogPost) => Promise<void>;
}

const PAGE_SIZE = 10;

export function AdminBlogsListPage({
  posts,
  categories,
  loading,
  onCreateNew,
  onEdit,
  onPreview,
  onDuplicate,
  onStatusChange,
  onDelete,
}: AdminBlogsListPageProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | BlogStatus>('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [busyKey, setBusyKey] = useState('');
  const [confirmDelete, setConfirmDelete] = useState<BlogPost | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return posts.filter((p) => {
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (
        categoryFilter !== 'all' &&
        p.categorySlug !== categoryFilter &&
        p.category.toLowerCase() !== categoryFilter.toLowerCase()
      ) {
        return false;
      }
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q) ||
        p.focusKeyword.toLowerCase().includes(q)
      );
    });
  }, [posts, search, statusFilter, categoryFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const visible = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const runAction = async (key: string, fn: () => Promise<void>) => {
    setBusyKey(key);
    await fn();
    setBusyKey('');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-gray-900">All Blogs</h1>
          <p className="text-sm text-gray-600 mt-0.5">
            Create, review, schedule, duplicate, preview, and publish Shoolini University Online blogs.
          </p>
        </div>

        <button
          type="button"
          onClick={onCreateNew}
          className="shoolini-gradient-btn text-white text-sm font-semibold px-4 py-2.5 rounded-lg inline-flex items-center gap-2 self-start sm:self-auto cursor-pointer shadow-xs"
        >
          <FilePlus2 className="w-4 h-4" />
          <span>New Blog</span>
        </button>
      </div>

      {/* Filters Toolbar */}
      <div className="bg-white rounded-xl border border-gray-200 p-4 flex flex-col lg:flex-row gap-3 lg:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            aria-label="Search blog articles by title, slug, or focus keyword"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by title, slug, focus keyword..."
            className="w-full border border-gray-300 rounded-lg pl-9 pr-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#FC1846]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Filter blogs by category"
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setPage(1);
            }}
            className="border border-gray-300 rounded-lg px-3 py-2 text-xs sm:text-sm text-gray-800 bg-white"
          >
            <option value="all">All Categories</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.slug}>
                {cat.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter blogs by publish status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as 'all' | BlogStatus);
              setPage(1);
            }}
            className="border border-gray-300 rounded-lg px-3 py-2 text-xs sm:text-sm text-gray-800 bg-white"
          >
            <option value="all">All Statuses ({posts.length})</option>
            <option value="published">
              Published ({posts.filter((p) => p.status === 'published').length})
            </option>
            <option value="draft">
              Draft ({posts.filter((p) => p.status === 'draft').length})
            </option>
            <option value="pending_review">
              Pending Review ({posts.filter((p) => p.status === 'pending_review').length})
            </option>
            <option value="scheduled">
              Scheduled ({posts.filter((p) => p.status === 'scheduled').length})
            </option>
          </select>
        </div>
      </div>

      {/* Blogs Table */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        {loading ? (
          <p className="p-8 text-center text-sm text-gray-500">Loading blogs...</p>
        ) : visible.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <p className="text-sm text-gray-600">No blog articles match your filters.</p>
            <button
              type="button"
              onClick={onCreateNew}
              className="shoolini-gradient-btn text-white text-xs font-semibold px-4 py-2 rounded-lg cursor-pointer"
            >
              Create First Blog
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-gray-200 bg-[#F8FAFC] text-[11px] font-bold uppercase tracking-wider text-gray-500">
                  <th className="py-3 px-4">Article</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">SEO</th>
                  <th className="py-3 px-4">Updated</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-sm">
                {visible.map((post) => {
                  const key = post.dbId || post.id;
                  const audit = computeOnPageSeoAudit(post);
                  const isBusy = busyKey === key;

                  return (
                    <tr key={key} className="hover:bg-gray-50/80">
                      <td className="py-3.5 px-4 max-w-sm">
                        <p className="font-semibold text-gray-900 line-clamp-1">{post.title}</p>
                        <p className="text-xs text-gray-500 font-mono truncate mt-0.5">
                          /blogs/{post.id}
                        </p>
                      </td>

                      <td className="py-3.5 px-4 text-xs text-gray-700 whitespace-nowrap">
                        {post.category}
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`inline-block text-xs font-bold uppercase ${
                            post.status === 'published'
                              ? 'text-emerald-700'
                              : post.status === 'pending_review'
                                ? 'text-indigo-700'
                                : post.status === 'scheduled'
                                  ? 'text-amber-700'
                                  : 'text-gray-600'
                          }`}
                        >
                          {post.status.replace('_', ' ')}
                        </span>
                        {post.status === 'scheduled' && post.scheduledAt && (
                          <p className="text-[11px] text-gray-400 tabular-nums">
                            {new Date(post.scheduledAt).toLocaleString()}
                          </p>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-xs font-bold tabular-nums whitespace-nowrap">
                        <span className={audit.score >= 75 ? 'text-emerald-700' : 'text-amber-700'}>
                          {audit.score}%
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-xs text-gray-500 tabular-nums whitespace-nowrap">
                        {post.updatedAt}
                      </td>

                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              runAction(key, () =>
                                onStatusChange(
                                  post,
                                  post.status === 'published' ? 'draft' : 'published'
                                )
                              )
                            }
                            className={`px-2.5 py-1.5 rounded-md text-xs font-semibold cursor-pointer disabled:opacity-50 ${
                              post.status === 'published'
                                ? 'bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100'
                                : 'bg-emerald-600 text-white hover:bg-emerald-700'
                            }`}
                          >
                            {isBusy
                              ? '...'
                              : post.status === 'published'
                                ? 'Unpublish'
                                : 'Publish'}
                          </button>

                          <button
                            type="button"
                            onClick={() => onPreview(post)}
                            title="Preview"
                            className="p-1.5 rounded-md border border-gray-200 text-gray-600 hover:bg-gray-100 cursor-pointer"
                          >
                            <Eye className="w-4 h-4" />
                          </button>

                          <button
                            type="button"
                            onClick={() => onEdit(post)}
                            title="Edit"
                            className="p-1.5 rounded-md bg-[#1B3C87] text-white hover:bg-[#142E6B] cursor-pointer"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => runAction(key, () => onDuplicate(post))}
                            title="Duplicate"
                            className="p-1.5 rounded-md border border-gray-200 text-gray-600 hover:bg-gray-100 cursor-pointer"
                          >
                            <Copy className="w-4 h-4" />
                          </button>

                          <button
                            type="button"
                            onClick={() => setConfirmDelete(post)}
                            title="Delete"
                            className="p-1.5 rounded-md text-gray-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-gray-600">
          <span className="tabular-nums">
            Showing {(safePage - 1) * PAGE_SIZE + 1}–
            {Math.min(safePage * PAGE_SIZE, filtered.length)} of {filtered.length}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="px-2.5 py-1.5 rounded border border-gray-300 bg-white disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="px-2.5 py-1.5 rounded border border-gray-300 bg-white disabled:opacity-40 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {confirmDelete && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setConfirmDelete(null)}
        >
          <div
            className="bg-white rounded-xl max-w-md w-full p-6 shadow-xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-display text-lg font-bold text-gray-900">Delete Blog Post?</h3>
            <p className="text-sm text-gray-600">
              Permanently remove <strong>{confirmDelete.title}</strong> from Supabase? This action
              cannot be undone.
            </p>
            <div className="flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                className="px-4 py-2 rounded-lg border border-gray-300 text-xs font-semibold text-gray-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  const target = confirmDelete;
                  setConfirmDelete(null);
                  await runAction(target.dbId || target.id, () => onDelete(target));
                }}
                className="px-4 py-2 rounded-lg bg-red-600 text-white text-xs font-semibold hover:bg-red-700 cursor-pointer"
              >
                Delete Permanently
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
