import { useRef, useState } from 'react';
import {
  Check,
  Copy,
  FolderPlus,
  ImagePlus,
  Pencil,
  Trash2,
  UploadCloud,
  UserPlus,
  X,
} from 'lucide-react';
import {
  type BlogAuthor,
  type BlogCategory,
  type MediaItem,
} from '../../data/universityData';
import {
  deleteAuthorApi,
  deleteCategoryApi,
  deleteMediaItemApi,
  saveAuthorApi,
  saveCategoryApi,
  updateMediaAltApi,
  uploadBlogImageApi,
} from '../../utils/blogApi';
import { isSafeBlogImageUrl, slugifyBlogTitle } from '../../utils/blogValidation';

// ==================================================
// CATEGORIES PAGE
// ==================================================

interface AdminCategoriesPageProps {
  token: string;
  categories: BlogCategory[];
  onUpdated: (categories: BlogCategory[]) => void;
}

export function AdminCategoriesPage({
  token,
  categories,
  onUpdated,
}: AdminCategoriesPageProps) {
  const [editing, setEditing] = useState<BlogCategory | null>(null);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [description, setDescription] = useState('');
  const [seoTitle, setSeoTitle] = useState('');
  const [metaDescription, setMetaDescription] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState<BlogCategory | null>(null);

  const resetForm = () => {
    setEditing(null);
    setName('');
    setSlug('');
    setSlugTouched(false);
    setDescription('');
    setSeoTitle('');
    setMetaDescription('');
    setError('');
  };

  const startEdit = (cat: BlogCategory) => {
    setEditing(cat);
    setName(cat.name);
    setSlug(cat.slug);
    setSlugTouched(true);
    setDescription(cat.description || '');
    setSeoTitle(cat.seoTitle || '');
    setMetaDescription(cat.metaDescription || '');
    setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setError('');
    setSaving(true);
    const res = await saveCategoryApi(
      token,
      {
        name,
        slug: slug || slugifyBlogTitle(name),
        description,
        seoTitle,
        metaDescription,
      },
      editing?.id
    );
    setSaving(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    onUpdated(res.categories);
    resetForm();
  };

  const handleDelete = async (cat: BlogCategory) => {
    const res = await deleteCategoryApi(token, cat.id);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    onUpdated(res.categories);
    if (editing?.id === cat.id) resetForm();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-gray-900">Blog Categories</h1>
        <p className="text-sm text-gray-600 mt-0.5">
          Organise Shoolini Online articles into SEO-optimised category hubs at{' '}
          <span className="font-mono text-xs">/blogs/category/:slug</span>.
        </p>
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-2.5 text-xs font-medium text-red-700">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 bg-white rounded-xl border border-gray-200 p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-gray-900 flex items-center gap-2">
              <FolderPlus className="w-4 h-4 text-[#FC1846]" />
              <span>{editing ? 'Edit Category' : 'Add New Category'}</span>
            </h2>
            {editing && (
              <button
                type="button"
                onClick={resetForm}
                className="text-xs font-semibold text-gray-500 hover:text-gray-800 cursor-pointer"
              >
                Cancel Edit
              </button>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              Category Name *
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (!slugTouched) setSlug(slugifyBlogTitle(e.target.value));
              }}
              required
              placeholder="e.g., Online MBA Guides"
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              URL Slug *
            </label>
            <input
              type="text"
              value={slug}
              onChange={(e) => {
                setSlugTouched(true);
                setSlug(slugifyBlogTitle(e.target.value));
              }}
              required
              placeholder="online-mba-guides"
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm font-mono text-gray-900"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              Description
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Brief overview displayed on the category landing page..."
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900 resize-none"
            />
          </div>

          <div className="pt-2 border-t border-gray-100 space-y-3">
            <p className="text-[11px] font-bold uppercase tracking-wider text-gray-500">
              Category Page SEO
            </p>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Meta Title
              </label>
              <input
                type="text"
                value={seoTitle}
                onChange={(e) => setSeoTitle(e.target.value)}
                maxLength={85}
                placeholder="Online MBA Guides & Insights | Shoolini Online"
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-xs text-gray-900"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Meta Description
              </label>
              <textarea
                rows={2}
                value={metaDescription}
                onChange={(e) => setMetaDescription(e.target.value)}
                maxLength={170}
                placeholder="Read Shoolini University Online category guides..."
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-xs text-gray-900 resize-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full shoolini-gradient-btn text-white text-sm font-semibold py-2.5 rounded-lg cursor-pointer disabled:opacity-60"
          >
            {saving ? 'Saving...' : editing ? 'Update Category' : 'Create Category'}
          </button>
        </form>

        <div className="lg:col-span-7 bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-gray-200 bg-[#F8FAFC] text-[11px] font-bold uppercase tracking-wider text-gray-500">
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Slug</th>
                  <th className="py-3 px-4">Blogs</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-sm">
                {categories.map((cat) => (
                  <tr key={cat.id} className="hover:bg-gray-50/70">
                    <td className="py-3 px-4">
                      <p className="font-semibold text-gray-900">{cat.name}</p>
                      {cat.description && (
                        <p className="text-xs text-gray-500 line-clamp-1 mt-0.5">
                          {cat.description}
                        </p>
                      )}
                    </td>
                    <td className="py-3 px-4 text-xs font-mono text-gray-600">{cat.slug}</td>
                    <td className="py-3 px-4 text-xs font-bold tabular-nums text-gray-800">
                      {cat.postCount ?? 0}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => startEdit(cat)}
                          title="Edit category"
                          className="p-1.5 rounded-md bg-[#1B3C87] text-white hover:bg-[#142E6B] cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDelete(cat)}
                          title="Delete category"
                          className="p-1.5 rounded-md text-gray-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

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
            <h3 className="font-display text-lg font-bold text-gray-900">Delete Category?</h3>
            <p className="text-sm text-gray-600">
              Remove category <strong>{confirmDelete.name}</strong>? Existing posts keep their
              label until reassigned.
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
                  await handleDelete(target);
                }}
                className="px-4 py-2 rounded-lg bg-red-600 text-white text-xs font-semibold hover:bg-red-700 cursor-pointer"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ==================================================
// AUTHORS PAGE
// ==================================================

interface AdminAuthorsPageProps {
  token: string;
  authors: BlogAuthor[];
  onUpdated: (authors: BlogAuthor[]) => void;
}

export function AdminAuthorsPage({ token, authors, onUpdated }: AdminAuthorsPageProps) {
  const [editing, setEditing] = useState<BlogAuthor | null>(null);
  const [name, setName] = useState('');
  const [roleTitle, setRoleTitle] = useState('');
  const [bio, setBio] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('/icon-512x512.png');
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [error, setError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState<BlogAuthor | null>(null);

  const resetForm = () => {
    setEditing(null);
    setName('');
    setRoleTitle('');
    setBio('');
    setAvatarUrl('/icon-512x512.png');
    setError('');
  };

  const startEdit = (author: BlogAuthor) => {
    setEditing(author);
    setName(author.name);
    setRoleTitle(author.roleTitle || '');
    setBio(author.bio || '');
    setAvatarUrl(author.avatarUrl || '/icon-512x512.png');
    setError('');
  };

  const handleAvatarUpload = async (file: File) => {
    setUploadingAvatar(true);
    setError('');
    const res = await uploadBlogImageApi(token, file, `${name || 'Author'} photo`);
    setUploadingAvatar(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setAvatarUrl(res.url);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setError('');
    setSaving(true);
    const res = await saveAuthorApi(
      token,
      { name, roleTitle, bio, avatarUrl },
      editing?.id
    );
    setSaving(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    onUpdated(res.authors);
    resetForm();
  };

  const handleDelete = async (author: BlogAuthor) => {
    const res = await deleteAuthorApi(token, author.id);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    onUpdated(res.authors);
    if (editing?.id === author.id) resetForm();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-gray-900">Blog Authors</h1>
        <p className="text-sm text-gray-600 mt-0.5">
          Manage E-E-A-T author profiles displayed on article headers, bios, and JSON-LD schema.
        </p>
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-2.5 text-xs font-medium text-red-700">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 bg-white rounded-xl border border-gray-200 p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-gray-900 flex items-center gap-2">
              <UserPlus className="w-4 h-4 text-[#FC1846]" />
              <span>{editing ? 'Edit Author Profile' : 'Add New Author'}</span>
            </h2>
            {editing && (
              <button
                type="button"
                onClick={resetForm}
                className="text-xs font-semibold text-gray-500 hover:text-gray-800 cursor-pointer"
              >
                Cancel Edit
              </button>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">Full Name *</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              placeholder="Dr. Ananya Sharma"
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              Designation / Role Title
            </label>
            <input
              type="text"
              value={roleTitle}
              onChange={(e) => setRoleTitle(e.target.value)}
              placeholder="Dean of Online Management Studies"
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">Author Bio</label>
            <textarea
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Academic background and career counselling expertise..."
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900 resize-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              Profile Photo URL
            </label>
            <div className="flex items-center gap-3">
              {isSafeBlogImageUrl(avatarUrl) && (
                <img
                  src={avatarUrl}
                  alt={name || 'Avatar preview'}
                  className="w-11 h-11 rounded-full object-cover border border-gray-200 shrink-0"
                />
              )}
              <input
                type="text"
                value={avatarUrl}
                onChange={(e) => setAvatarUrl(e.target.value)}
                className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-xs text-gray-900"
              />
              <label className="px-3 py-2 rounded-lg border border-gray-300 text-xs font-semibold text-gray-700 hover:bg-gray-50 cursor-pointer shrink-0">
                {uploadingAvatar ? '...' : 'Upload'}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleAvatarUpload(f);
                  }}
                />
              </label>
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full shoolini-gradient-btn text-white text-sm font-semibold py-2.5 rounded-lg cursor-pointer disabled:opacity-60"
          >
            {saving ? 'Saving...' : editing ? 'Update Author' : 'Create Author'}
          </button>
        </form>

        <div className="lg:col-span-7 space-y-3">
          {authors.map((author) => (
            <div
              key={author.id}
              className="bg-white rounded-xl border border-gray-200 p-4 flex items-start justify-between gap-4"
            >
              <div className="flex items-start gap-3.5 min-w-0">
                <img
                  src={
                    isSafeBlogImageUrl(author.avatarUrl) ? author.avatarUrl : '/icon-512x512.png'
                  }
                  alt={author.name}
                  className="w-12 h-12 rounded-full object-cover border border-gray-200 shrink-0"
                />
                <div className="min-w-0">
                  <p className="font-display text-sm font-bold text-gray-900">{author.name}</p>
                  {author.roleTitle && (
                    <p className="text-xs font-semibold text-[#FC1846]">{author.roleTitle}</p>
                  )}
                  <p className="text-xs text-gray-600 mt-1 leading-relaxed">{author.bio}</p>
                  <p className="text-[11px] font-semibold text-gray-400 mt-1.5 tabular-nums">
                    {author.postCount ?? 0} assigned articles
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => startEdit(author)}
                  title="Edit author"
                  className="p-1.5 rounded-md bg-[#1B3C87] text-white hover:bg-[#142E6B] cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(author)}
                  title="Delete author"
                  className="p-1.5 rounded-md text-gray-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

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
            <h3 className="font-display text-lg font-bold text-gray-900">Delete Author?</h3>
            <p className="text-sm text-gray-600">
              Remove author profile <strong>{confirmDelete.name}</strong>?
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
                  await handleDelete(target);
                }}
                className="px-4 py-2 rounded-lg bg-red-600 text-white text-xs font-semibold hover:bg-red-700 cursor-pointer"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ==================================================
// MEDIA LIBRARY PAGE
// ==================================================

interface AdminMediaLibraryPageProps {
  token: string;
  items: MediaItem[];
  onUpdated: (items: MediaItem[]) => void;
}

export function AdminMediaLibraryPage({
  token,
  items,
  onUpdated,
}: AdminMediaLibraryPageProps) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [copiedId, setCopiedId] = useState('');
  const [editingAlt, setEditingAlt] = useState<MediaItem | null>(null);
  const [altInput, setAltInput] = useState('');
  const [confirmDelete, setConfirmDelete] = useState<MediaItem | null>(null);

  const handleUploadFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploading(true);
    setError('');
    let nextItems = items;
    for (const file of Array.from(files)) {
      const res = await uploadBlogImageApi(token, file);
      if (!res.ok) {
        setError(res.error);
      } else if (res.item) {
        nextItems = [res.item, ...nextItems.filter((x) => x.url !== res.item!.url)];
      }
    }
    setUploading(false);
    onUpdated(nextItems);
  };

  const handleCopy = async (item: MediaItem) => {
    try {
      await navigator.clipboard.writeText(item.url);
      setCopiedId(item.id);
      window.setTimeout(() => setCopiedId(''), 1800);
    } catch {
      // ignore
    }
  };

  const saveAltText = async () => {
    if (!editingAlt) return;
    const res = await updateMediaAltApi(token, editingAlt.id, altInput);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    onUpdated(res.items);
    setEditingAlt(null);
  };

  const handleDelete = async (item: MediaItem) => {
    const res = await deleteMediaItemApi(token, item.id);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    onUpdated(res.items);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-gray-900">Media Library</h1>
          <p className="text-sm text-gray-600 mt-0.5">
            Upload blog banners, manage SEO alt text, and copy verified URLs stored in Supabase{' '}
            <span className="font-mono text-xs">blog-images/shoolini/</span>.
          </p>
        </div>

        <button
          type="button"
          disabled={uploading}
          onClick={() => fileRef.current?.click()}
          className="shoolini-gradient-btn text-white text-sm font-semibold px-4 py-2.5 rounded-lg inline-flex items-center gap-2 self-start sm:self-auto cursor-pointer"
        >
          <ImagePlus className="w-4 h-4" />
          <span>{uploading ? 'Uploading...' : 'Upload Image'}</span>
        </button>
      </div>

      <input
        ref={fileRef}
        type="file"
        multiple
        accept="image/jpeg,image/png,image/webp,image/gif"
        className="hidden"
        onChange={(e) => handleUploadFiles(e.target.files)}
      />

      {error && (
        <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-2.5 text-xs font-medium text-red-700">
          {error}
        </div>
      )}

      {/* Drag and Drop Upload Box */}
      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          handleUploadFiles(e.dataTransfer.files);
        }}
        className="border-2 border-dashed border-gray-300 bg-white rounded-xl p-6 text-center hover:border-[#FC1846] transition-colors"
      >
        <UploadCloud className="w-7 h-7 text-[#FC1846] mx-auto" />
        <p className="text-sm font-semibold text-gray-800 mt-2">
          Drag and drop images here, or click Upload Image above
        </p>
        <p className="text-xs text-gray-500 mt-0.5">
          Supports JPG, PNG, WEBP, GIF up to 5 MB per file
        </p>
      </div>

      {/* Media Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {items.map((item) => (
          <div
            key={item.id}
            className="bg-white rounded-xl border border-gray-200 overflow-hidden flex flex-col"
          >
            <div className="aspect-[16/10] bg-gray-100 overflow-hidden">
              <img
                src={item.url}
                alt={item.altText || item.fileName}
                className="w-full h-full object-cover"
              />
            </div>

            <div className="p-3.5 flex-1 flex flex-col justify-between gap-3">
              <div>
                <p className="text-xs font-bold text-gray-900 truncate" title={item.fileName}>
                  {item.fileName}
                </p>
                <p className="text-[11px] text-gray-500 truncate mt-0.5">
                  Alt: {item.altText || 'No alt text set'}
                </p>
                {item.sizeBytes ? (
                  <p className="text-[11px] text-gray-400 tabular-nums mt-0.5">
                    {(item.sizeBytes / 1024).toFixed(0)} KB
                  </p>
                ) : null}
              </div>

              <div className="flex items-center justify-between gap-1.5 pt-2 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => handleCopy(item)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-gray-200 text-xs font-semibold text-gray-700 hover:bg-gray-50 cursor-pointer"
                >
                  {copiedId === item.id ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy URL</span>
                    </>
                  )}
                </button>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingAlt(item);
                      setAltInput(item.altText || '');
                    }}
                    title="Edit Alt Text"
                    className="p-1.5 rounded border border-gray-200 text-gray-600 hover:bg-gray-100 cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  {!item.id.startsWith('preset-') && (
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(item)}
                      title="Delete Image"
                      className="p-1.5 rounded text-gray-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Edit Alt Text Modal */}
      {editingAlt && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setEditingAlt(null)}
        >
          <div
            className="bg-white rounded-xl max-w-md w-full p-5 shadow-xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-gray-900">Edit Image Alt Text</h3>
              <button
                type="button"
                onClick={() => setEditingAlt(null)}
                className="p-1 text-gray-400 hover:text-gray-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              type="text"
              value={altInput}
              onChange={(e) => setAltInput(e.target.value)}
              placeholder="Descriptive accessibility & SEO alt text"
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingAlt(null)}
                className="px-4 py-2 rounded-lg border border-gray-300 text-xs font-semibold text-gray-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={saveAltText}
                className="px-4 py-2 rounded-lg bg-[#1B3C87] text-white text-xs font-semibold cursor-pointer"
              >
                Save Alt Text
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Delete Modal */}
      {confirmDelete && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setConfirmDelete(null)}
        >
          <div
            className="bg-white rounded-xl max-w-md w-full p-5 shadow-xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-display text-base font-bold text-gray-900">Delete Media File?</h3>
            <p className="text-sm text-gray-600">
              Delete <strong>{confirmDelete.fileName}</strong> from Supabase Storage? Any article
              referencing this URL will lose its image.
            </p>
            <div className="flex justify-end gap-2">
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
                  await handleDelete(target);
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
