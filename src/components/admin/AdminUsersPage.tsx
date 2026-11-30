import { useState } from 'react';
import {
  CheckCircle2,
  KeyRound,
  Lock,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import {
  type BlogAdminUser,
  type CmsTeamMember,
  createAdminUserApi,
  deleteAdminUserApi,
  fetchAdminUsersApi,
  updateAdminUserApi,
} from '../../utils/blogApi';

interface AdminUsersPageProps {
  token: string;
  adminUser: BlogAdminUser;
  members: CmsTeamMember[];
  loading: boolean;
  onUpdated: (members: CmsTeamMember[]) => void;
}

export function AdminUsersPage({
  token,
  adminUser,
  members,
  loading,
  onUpdated,
}: AdminUsersPageProps) {
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newRole, setNewRole] = useState<'editor' | 'website_admin'>('editor');

  const [editingMember, setEditingMember] = useState<CmsTeamMember | null>(null);
  const [editRole, setEditRole] = useState<'editor' | 'website_admin'>('editor');
  const [editPassword, setEditPassword] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  if (!adminUser.canManageUsers) {
    return (
      <div className="bg-white rounded-2xl border border-red-200 p-8 max-w-2xl mx-auto text-center space-y-3 shadow-xs">
        <div className="w-12 h-12 rounded-full bg-red-50 text-red-600 flex items-center justify-center mx-auto">
          <ShieldAlert className="w-6 h-6" />
        </div>
        <h2 className="font-display text-xl font-extrabold text-gray-900">Owner Access Only</h2>
        <p className="text-sm text-gray-600">
          Public registration is permanently locked, and only the primary website owner can add, update, or remove CMS users.
        </p>
      </div>
    );
  }

  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setError('');
    setSuccess('');
    setBusy(true);
    const res = await createAdminUserApi(token, {
      email: newEmail.trim(),
      password: newPassword,
      role: newRole,
    });
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    onUpdated(res.members);
    setNewEmail('');
    setNewPassword('');
    setNewRole('editor');
    setSuccess('User added and granted access immediately.');
  };

  const openEditModal = (member: CmsTeamMember) => {
    setError('');
    setSuccess('');
    setEditingMember(member);
    setEditRole(member.role === 'website_admin' ? 'website_admin' : 'editor');
    setEditPassword('');
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMember || busy) return;
    setError('');
    setSuccess('');
    setBusy(true);
    const payload: { password?: string; role?: 'editor' | 'website_admin' } = {};
    if (editPassword.trim()) {
      payload.password = editPassword.trim();
    }
    if (!editingMember.isOwner) {
      payload.role = editRole;
    }
    const res = await updateAdminUserApi(token, editingMember.userId, payload);
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    onUpdated(res.members);
    setEditingMember(null);
    setEditPassword('');
    setSuccess('User credentials and permissions updated.');
  };

  const handleDeleteUser = async (userId: string) => {
    if (busy) return;
    setError('');
    setSuccess('');
    setBusy(true);
    const res = await deleteAdminUserApi(token, userId);
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    onUpdated(res.members);
    setConfirmDeleteId(null);
    setSuccess('CMS access removed for that user.');
  };

  const handleRefresh = async () => {
    if (busy) return;
    setBusy(true);
    const res = await fetchAdminUsersApi(token);
    setBusy(false);
    if (res.ok) onUpdated(res.members);
    else setError(res.error);
  };

  return (
    <div className="space-y-6">
      {/* Security Lock Banner */}
      <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
            <Lock className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-emerald-950">
              Public Signup Locked · Owner-Controlled Access
            </h2>
            <p className="text-xs text-emerald-800 mt-0.5">
              Nobody can register on their own from the login screen. Only you (the primary owner) can create, reset passwords for, or remove CMS team members here.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleRefresh}
          disabled={busy}
          className="px-3.5 py-2 rounded-lg border border-emerald-300 bg-white text-xs font-semibold text-emerald-900 hover:bg-emerald-50 cursor-pointer shrink-0"
        >
          Refresh List
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-xs font-medium text-red-700"
        >
          {error}
        </div>
      )}

      {success && (
        <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs font-medium text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Add User Form */}
        <section className="lg:col-span-4 bg-white rounded-2xl border border-gray-200 p-5 shadow-xs">
          <div className="flex items-center gap-2 text-sm font-extrabold text-gray-900">
            <UserPlus className="w-4 h-4 text-[#FC1846]" />
            <h3>Add New CMS User</h3>
          </div>
          <p className="text-xs text-gray-500 mt-1">
            Sets email, password, and role directly without requiring email verification limits.
          </p>

          <form onSubmit={handleAddUser} className="mt-4 space-y-3.5">
            <div>
              <label htmlFor="cms-new-email" className="block text-xs font-bold text-gray-700 mb-1">
                Team Member Email
              </label>
              <input
                id="cms-new-email"
                type="email"
                required
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="editor@example.com"
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#FC1846]"
              />
            </div>

            <div>
              <label htmlFor="cms-new-pass" className="block text-xs font-bold text-gray-700 mb-1">
                Initial Password (8+ chars)
              </label>
              <input
                id="cms-new-pass"
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Minimum 8 characters"
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#FC1846]"
              />
            </div>

            <div>
              <label htmlFor="cms-new-role" className="block text-xs font-bold text-gray-700 mb-1">
                Access Level
              </label>
              <select
                id="cms-new-role"
                value={newRole}
                onChange={(e) =>
                  setNewRole(e.target.value === 'website_admin' ? 'website_admin' : 'editor')
                }
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900 bg-white focus:outline-none focus:ring-2 focus:ring-[#FC1846]"
              >
                <option value="editor">Editor (Blogs, Media, Categories, Leads)</option>
                <option value="website_admin">Website Admin (All Content + Settings, No User Control)</option>
              </select>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full shoolini-gradient-btn text-white text-sm font-semibold py-2.5 rounded-lg inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <UserPlus className="w-4 h-4" />
              <span>{busy ? 'Saving...' : 'Create CMS User'}</span>
            </button>
          </form>
        </section>

        {/* Authorized Users Table */}
        <section className="lg:col-span-8 bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-xs">
          <div className="px-5 py-4 border-b border-gray-200 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-[#1B3C87]" />
              <h3 className="text-sm font-extrabold text-gray-900">
                Authorized CMS Users ({members.length})
              </h3>
            </div>
          </div>

          {loading ? (
            <div className="p-8 text-center text-sm text-gray-500">Loading authorized users...</div>
          ) : members.length === 0 ? (
            <div className="p-8 text-center text-sm text-gray-500">No CMS users found.</div>
          ) : (
            <div className="divide-y divide-gray-100">
              {members.map((member) => (
                <div
                  key={member.userId}
                  className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-gray-50/70"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-bold text-gray-900 truncate">{member.email}</p>
                      {member.isOwner ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-[11px] font-bold text-amber-800">
                          <ShieldCheck className="w-3 h-3" />
                          Primary Owner
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-blue-50 border border-blue-200 text-[11px] font-bold text-blue-800">
                          {member.role}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-gray-500 mt-0.5 font-mono">
                      Last sign-in:{' '}
                      {member.lastSignInAt
                        ? new Date(member.lastSignInAt).toLocaleString()
                        : 'Never signed in'}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditModal(member)}
                      className="px-3 py-1.5 rounded-lg border border-gray-200 bg-white hover:bg-gray-50 text-xs font-semibold text-gray-700 inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <KeyRound className="w-3.5 h-3.5 text-[#1B3C87]" />
                      <span>{member.isOwner ? 'Change Password' : 'Edit / Password'}</span>
                    </button>

                    {!member.isOwner &&
                      (confirmDeleteId === member.userId ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleDeleteUser(member.userId)}
                            className="px-2.5 py-1.5 rounded-lg bg-red-600 text-white text-xs font-semibold hover:bg-red-700 cursor-pointer"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2 py-1.5 rounded-lg border border-gray-200 text-xs font-semibold text-gray-600 cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(member.userId)}
                          aria-label={`Remove ${member.email}`}
                          className="p-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Edit Role / Direct Password Reset Modal */}
      {editingMember && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-gray-200 max-w-md w-full p-6 shadow-xl">
            <h3 className="font-display text-lg font-extrabold text-gray-900">
              Update CMS Member
            </h3>
            <p className="text-xs text-gray-600 mt-0.5 truncate">{editingMember.email}</p>

            <form onSubmit={handleSaveEdit} className="mt-4 space-y-4">
              {!editingMember.isOwner && (
                <div>
                  <label htmlFor="edit-member-role" className="block text-xs font-bold text-gray-700 mb-1">
                    Access Level
                  </label>
                  <select
                    id="edit-member-role"
                    value={editRole}
                    onChange={(e) =>
                      setEditRole(e.target.value === 'website_admin' ? 'website_admin' : 'editor')
                    }
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900 bg-white focus:outline-none focus:ring-2 focus:ring-[#FC1846]"
                  >
                    <option value="editor">Editor</option>
                    <option value="website_admin">Website Admin (No User Control)</option>
                  </select>
                </div>
              )}

              <div>
                <label htmlFor="edit-member-pass" className="block text-xs font-bold text-gray-700 mb-1">
                  New Password (leave blank to keep unchanged)
                </label>
                <input
                  id="edit-member-pass"
                  type="password"
                  minLength={8}
                  value={editPassword}
                  onChange={(e) => setEditPassword(e.target.value)}
                  placeholder="Enter 8+ character password"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#FC1846]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingMember(null)}
                  className="px-4 py-2 rounded-lg border border-gray-200 text-xs font-semibold text-gray-700 hover:bg-gray-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="px-4 py-2 rounded-lg shoolini-gradient-btn text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                >
                  {busy ? 'Updating...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
