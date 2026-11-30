import { useMemo, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Database,
  Download,
  ExternalLink,
  Search,
  X,
} from 'lucide-react';
import {
  COURSES,
  type LeadRecord,
  UNIVERSITY_FULL_NAME,
} from '../../data/universityData';
import {
  type CmsSettingsData,
  saveAdminSettingsApi,
  updateLeadStatusApi,
} from '../../utils/blogApi';
import { isSafeNavigationUrl } from '../../utils/validation';

// ==================================================
// CENTRALIZED LEADS MANAGEMENT PAGE
// ==================================================

interface AdminLeadsPageProps {
  token: string;
  leads: LeadRecord[];
  loading: boolean;
  onUpdated: (leads: LeadRecord[]) => void;
}

const LEAD_PAGE_SIZE = 12;

export function AdminLeadsPage({ token, leads, loading, onUpdated }: AdminLeadsPageProps) {
  const [search, setSearch] = useState('');
  const [universityFilter, setUniversityFilter] = useState('all');
  const [courseFilter, setCourseFilter] = useState('all');
  const [sourceFilter, setSourceFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | LeadRecord['crmStatus']>('all');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [page, setPage] = useState(1);

  const [selectedLead, setSelectedLead] = useState<LeadRecord | null>(null);
  const [drawerStatus, setDrawerStatus] = useState<LeadRecord['crmStatus']>('new');
  const [drawerNotes, setDrawerNotes] = useState('');
  const [savingDrawer, setSavingDrawer] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState('');

  const universities = useMemo(() => {
    const set = new Set<string>();
    leads.forEach((l) => {
      if (l.university) set.add(l.university);
    });
    return Array.from(set);
  }, [leads]);

  const sourceTypes = useMemo(() => {
    const set = new Set<string>();
    leads.forEach((l) => {
      if (l.sourceType) set.add(l.sourceType);
    });
    return Array.from(set);
  }, [leads]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return leads.filter((l) => {
      if (universityFilter !== 'all' && l.university !== universityFilter) return false;
      if (courseFilter !== 'all' && l.course.toLowerCase() !== courseFilter.toLowerCase()) {
        return false;
      }
      if (sourceFilter === 'on_page') {
        if (l.sourceType === 'blog') return false;
      } else if (sourceFilter !== 'all' && l.sourceType !== sourceFilter) {
        return false;
      }
      if (statusFilter !== 'all' && l.crmStatus !== statusFilter) return false;
      if (fromDate && l.createdAt.slice(0, 10) < fromDate) return false;
      if (toDate && l.createdAt.slice(0, 10) > toDate) return false;

      if (!q) return true;
      return (
        l.name.toLowerCase().includes(q) ||
        l.phone.toLowerCase().includes(q) ||
        l.email.toLowerCase().includes(q) ||
        l.referenceId.toLowerCase().includes(q) ||
        l.sourceBlogTitle.toLowerCase().includes(q) ||
        l.course.toLowerCase().includes(q)
      );
    });
  }, [
    leads,
    search,
    universityFilter,
    courseFilter,
    sourceFilter,
    statusFilter,
    fromDate,
    toDate,
  ]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / LEAD_PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const visible = filtered.slice((safePage - 1) * LEAD_PAGE_SIZE, safePage * LEAD_PAGE_SIZE);

  const openLeadDrawer = (lead: LeadRecord) => {
    setSelectedLead(lead);
    setDrawerStatus(lead.crmStatus);
    setDrawerNotes(lead.notes || '');
    setError('');
  };

  const handleSaveDrawer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLead || savingDrawer) return;
    setSavingDrawer(true);
    setError('');
    const res = await updateLeadStatusApi(token, selectedLead.id, drawerStatus, drawerNotes);
    setSavingDrawer(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    const updatedLead: LeadRecord = {
      ...selectedLead,
      crmStatus: drawerStatus,
      notes: drawerNotes,
    };
    onUpdated(leads.map((l) => (l.id === selectedLead.id ? updatedLead : l)));
    setSelectedLead(updatedLead);
  };

  const handleInlineStatusChange = async (
    lead: LeadRecord,
    nextStatus: LeadRecord['crmStatus']
  ) => {
    const res = await updateLeadStatusApi(token, lead.id, nextStatus, lead.notes);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    onUpdated(leads.map((l) => (l.id === lead.id ? { ...l, crmStatus: nextStatus } : l)));
  };

  const handleExportCsv = async () => {
    if (exporting) return;
    setExporting(true);
    setError('');
    try {
      const headers: Record<string, string> = {
        'X-Requested-With': 'XMLHttpRequest',
      };
      if (token) headers.Authorization = `Bearer ${token}`;
      const res = await fetch('/api/admin/leads/export.csv', {
        credentials: 'include',
        headers,
      });
      if (!res.ok) {
        setError('Unable to export CSV. Please verify your admin session.');
        setExporting(false);
        return;
      }
      const csvBlob = await res.blob();
      const url = URL.createObjectURL(csvBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `shoolini-online-leads-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {
      setError('Network error while exporting CSV.');
    }
    setExporting(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-gray-900">
            Student Leads CRM
          </h1>
          <p className="text-sm text-gray-600 mt-0.5">
            Centralized Supabase <span className="font-mono text-xs">public.leads</span> pipeline
            with full page, blog, and university attribution.
          </p>
        </div>

        <button
          type="button"
          disabled={exporting || leads.length === 0}
          onClick={handleExportCsv}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#1B3C87] hover:bg-[#142E6B] text-white text-xs sm:text-sm font-semibold cursor-pointer disabled:opacity-50 self-start sm:self-auto"
        >
          <Download className="w-4 h-4" />
          <span>{exporting ? 'Exporting CSV...' : 'Export CSV'}</span>
        </button>
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-2.5 text-xs font-medium text-red-700">
          {error}
        </div>
      )}

      {/* Quick Channel Summary Tabs (On-Page + Off-Page/Blog -> Centralized Supabase public.leads) */}
      <div className="flex flex-wrap items-center gap-2">
        {[
          { key: 'all', label: `All Supabase Leads (${leads.length})` },
          {
            key: 'blog',
            label: `Blog Leads (${leads.filter((l) => l.sourceType === 'blog').length})`,
          },
          {
            key: 'on_page',
            label: `On-Page / Website (${leads.filter((l) => l.sourceType !== 'blog').length})`,
          },
        ].map((tab) => {
          const active = sourceFilter === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => {
                setSourceFilter(tab.key);
                setPage(1);
              }}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer tabular-nums ${
                active
                  ? 'bg-[#0B1D3D] border-[#0B1D3D] text-white'
                  : 'bg-white border-gray-200 text-gray-700 hover:bg-gray-50'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Search & Multi-Filters */}
      <div className="bg-white rounded-xl border border-gray-200 p-4 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-4 relative">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              aria-label="Search leads by name, phone, email, blog, or reference ID"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search name, phone, email, blog, ref ID..."
              className="w-full border border-gray-300 rounded-lg pl-9 pr-3 py-2 text-xs sm:text-sm text-gray-900"
            />
          </div>

          <select
            aria-label="Filter leads by university"
            value={universityFilter}
            onChange={(e) => {
              setUniversityFilter(e.target.value);
              setPage(1);
            }}
            className="md:col-span-2 border border-gray-300 rounded-lg px-2.5 py-2 text-xs text-gray-800 bg-white"
          >
            <option value="all">All Universities</option>
            {universities.map((u) => (
              <option key={u} value={u}>
                {u}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter leads by course"
            value={courseFilter}
            onChange={(e) => {
              setCourseFilter(e.target.value);
              setPage(1);
            }}
            className="md:col-span-2 border border-gray-300 rounded-lg px-2.5 py-2 text-xs text-gray-800 bg-white"
          >
            <option value="all">All Courses</option>
            {COURSES.map((c) => (
              <option key={c.id} value={c.acronym}>
                {c.acronym}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter leads by source"
            value={sourceFilter}
            onChange={(e) => {
              setSourceFilter(e.target.value);
              setPage(1);
            }}
            className="md:col-span-2 border border-gray-300 rounded-lg px-2.5 py-2 text-xs text-gray-800 bg-white"
          >
            <option value="all">All Sources</option>
            {sourceTypes.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter leads by CRM status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as 'all' | LeadRecord['crmStatus']);
              setPage(1);
            }}
            className="md:col-span-2 border border-gray-300 rounded-lg px-2.5 py-2 text-xs text-gray-800 bg-white"
          >
            <option value="all">All Statuses</option>
            <option value="new">New</option>
            <option value="contacted">Contacted</option>
            <option value="qualified">Qualified</option>
            <option value="enrolled">Enrolled</option>
            <option value="closed">Closed</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-gray-600 pt-1">
          <div className="flex flex-wrap items-center gap-2">
            <span>Date Range:</span>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => {
                setFromDate(e.target.value);
                setPage(1);
              }}
              aria-label="From date"
              className="border border-gray-300 rounded px-2 py-1 text-xs"
            />
            <span>to</span>
            <input
              type="date"
              value={toDate}
              onChange={(e) => {
                setToDate(e.target.value);
                setPage(1);
              }}
              aria-label="To date"
              className="border border-gray-300 rounded px-2 py-1 text-xs"
            />
          </div>

          <span className="font-semibold tabular-nums">
            Showing {filtered.length} of {leads.length} leads
          </span>
        </div>
      </div>

      {/* Leads Table */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        {loading ? (
          <p className="p-8 text-center text-sm text-gray-500">Loading leads from Supabase...</p>
        ) : visible.length === 0 ? (
          <p className="p-8 text-center text-sm text-gray-500">
            No leads found matching your filters.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-gray-200 bg-[#F8FAFC] text-[11px] font-bold uppercase tracking-wider text-gray-500">
                  <th className="py-3 px-4">Student</th>
                  <th className="py-3 px-4">Course &amp; State</th>
                  <th className="py-3 px-4">University</th>
                  <th className="py-3 px-4">Source Attribution</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Submitted</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-sm">
                {visible.map((lead) => (
                  <tr
                    key={lead.id}
                    onClick={() => openLeadDrawer(lead)}
                    className="hover:bg-[#FFF9FA] cursor-pointer"
                  >
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-gray-900">{lead.name}</p>
                      <p className="text-xs text-gray-600 tabular-nums">{lead.phone}</p>
                      {lead.email && (
                        <p className="text-[11px] text-gray-400 truncate max-w-[190px]">
                          {lead.email}
                        </p>
                      )}
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <p className="text-xs font-bold text-[#1B3C87]">{lead.course || '—'}</p>
                      <p className="text-[11px] text-gray-500">{lead.state || '—'}</p>
                    </td>

                    <td className="py-3.5 px-4 text-xs text-gray-700 max-w-[180px] truncate">
                      {lead.university}
                    </td>

                    <td className="py-3.5 px-4 max-w-[240px]">
                      <p className="text-xs font-semibold text-gray-800 truncate">
                        {lead.formName} ({lead.sourceType})
                      </p>
                      <p className="text-[11px] text-gray-500 truncate">
                        {lead.sourceBlogTitle || lead.sourcePage}
                      </p>
                    </td>

                    <td
                      className="py-3.5 px-4 whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <select
                        value={lead.crmStatus}
                        onChange={(e) =>
                          handleInlineStatusChange(
                            lead,
                            e.target.value as LeadRecord['crmStatus']
                          )
                        }
                        aria-label={`CRM status for ${lead.name}`}
                        className={`border border-gray-200 rounded-md px-2 py-1 text-xs font-bold uppercase bg-white cursor-pointer ${
                          lead.crmStatus === 'enrolled'
                            ? 'text-emerald-700'
                            : lead.crmStatus === 'qualified'
                              ? 'text-[#1B3C87]'
                              : lead.crmStatus === 'contacted'
                                ? 'text-amber-700'
                                : 'text-[#FC1846]'
                        }`}
                      >
                        <option value="new">New</option>
                        <option value="contacted">Contacted</option>
                        <option value="qualified">Qualified</option>
                        <option value="enrolled">Enrolled</option>
                        <option value="closed">Closed</option>
                      </select>
                    </td>

                    <td className="py-3.5 px-4 text-xs text-gray-500 tabular-nums whitespace-nowrap">
                      <p>{new Date(lead.createdAt).toLocaleDateString()}</p>
                      <p className="text-[11px] text-gray-400 font-mono">{lead.referenceId}</p>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-gray-600">
          <span className="tabular-nums">
            Page {safePage} of {totalPages}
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

      {/* Lead Detail Drawer */}
      {selectedLead && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Lead Details Drawer"
          className="fixed inset-0 z-50 bg-black/50 flex justify-end"
          onClick={() => setSelectedLead(null)}
        >
          <div
            className="w-full max-w-md bg-white h-full overflow-y-auto shadow-2xl p-6 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 pb-4 border-b border-gray-200">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#FC1846]">
                  Lead Reference · {selectedLead.referenceId}
                </p>
                <h2 className="font-display text-xl font-extrabold text-gray-900 mt-0.5">
                  {selectedLead.name}
                </h2>
                <p className="text-xs text-gray-500 mt-0.5 tabular-nums">
                  {new Date(selectedLead.createdAt).toLocaleString()}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedLead(null)}
                aria-label="Close lead details"
                className="p-1.5 rounded-full text-gray-500 hover:bg-gray-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs bg-[#F8FAFC] rounded-xl p-4 border border-gray-200">
              <div>
                <p className="text-gray-400 font-semibold">Phone</p>
                <a
                  href={`tel:+91${selectedLead.phone}`}
                  className="font-bold text-[#1B3C87] hover:underline tabular-nums"
                >
                  {selectedLead.phone}
                </a>
              </div>
              <div>
                <p className="text-gray-400 font-semibold">Email</p>
                <p className="font-semibold text-gray-800 break-all">
                  {selectedLead.email || 'Not provided'}
                </p>
              </div>
              <div>
                <p className="text-gray-400 font-semibold">Course Interest</p>
                <p className="font-bold text-gray-900">{selectedLead.course || '—'}</p>
              </div>
              <div>
                <p className="text-gray-400 font-semibold">State / City</p>
                <p className="font-semibold text-gray-800">{selectedLead.state || '—'}</p>
              </div>
              <div className="col-span-2">
                <p className="text-gray-400 font-semibold">University Brand</p>
                <p className="font-semibold text-gray-900">{selectedLead.university}</p>
              </div>
              <div className="col-span-2">
                <p className="text-gray-400 font-semibold">Source Context</p>
                <p className="font-semibold text-gray-800">
                  {selectedLead.formName} ({selectedLead.sourceType})
                </p>
                <p className="text-[11px] text-gray-500 font-mono mt-0.5 break-all">
                  {selectedLead.sourcePage}
                </p>
                {selectedLead.sourceBlogTitle && (
                  <p className="text-[11px] text-[#FC1846] font-semibold mt-0.5">
                    Article: {selectedLead.sourceBlogTitle}
                  </p>
                )}
                {isSafeNavigationUrl(selectedLead.sourceUrl) && (
                  <a
                    href={selectedLead.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] text-[#1B3C87] hover:underline mt-1"
                  >
                    <span>Open Source Page</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            </div>

            <form onSubmit={handleSaveDrawer} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  CRM Pipeline Status
                </label>
                <select
                  value={drawerStatus}
                  onChange={(e) =>
                    setDrawerStatus(e.target.value as LeadRecord['crmStatus'])
                  }
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900 bg-white"
                >
                  <option value="new">New</option>
                  <option value="contacted">Contacted</option>
                  <option value="qualified">Qualified</option>
                  <option value="enrolled">Enrolled</option>
                  <option value="closed">Closed</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Counsellor Follow-up Notes
                </label>
                <textarea
                  rows={4}
                  value={drawerNotes}
                  onChange={(e) => setDrawerNotes(e.target.value)}
                  placeholder="Record call summary, scholarship eligibility, next callback time..."
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900 resize-y"
                />
              </div>

              <button
                type="submit"
                disabled={savingDrawer}
                className="w-full shoolini-gradient-btn text-white text-sm font-semibold py-2.5 rounded-lg cursor-pointer disabled:opacity-60"
              >
                {savingDrawer ? 'Saving...' : 'Update Lead Status & Notes'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

// ==================================================
// CMS SETTINGS & SUPABASE SCHEMA STATUS PAGE
// ==================================================

interface AdminSettingsPageProps {
  token: string;
  settings: CmsSettingsData;
  schemaStatus: {
    ok: boolean;
    projectOrigin?: string;
    extendedColumnsReady?: boolean;
    detectedTables?: Record<string, string[]>;
    migrationSql?: string;
  } | null;
  onSettingsUpdated: (settings: CmsSettingsData) => void;
}

export function AdminSettingsPage({
  token,
  settings,
  schemaStatus,
  onSettingsUpdated,
}: AdminSettingsPageProps) {
  const [form, setForm] = useState<CmsSettingsData>(settings);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');
  const [error, setError] = useState('');
  const [copiedSql, setCopiedSql] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    setError('');
    setSavedMsg('');
    const res = await saveAdminSettingsApi(token, form);
    setSaving(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    onSettingsUpdated(res.settings);
    setSavedMsg('CMS settings saved to Supabase.');
  };

  const handleCopySql = async () => {
    if (!schemaStatus?.migrationSql) return;
    try {
      await navigator.clipboard.writeText(schemaStatus.migrationSql);
      setCopiedSql(true);
      window.setTimeout(() => setCopiedSql(false), 2000);
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-gray-900">CMS Settings</h1>
        <p className="text-sm text-gray-600 mt-0.5">
          Configure global blog CTA defaults, technical SEO defaults, and review live Supabase
          database schema status for {UNIVERSITY_FULL_NAME}.
        </p>
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-2.5 text-xs font-medium text-red-700">
          {error}
        </div>
      )}
      {savedMsg && (
        <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-xs font-semibold text-emerald-800">
          {savedMsg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleSave}
          className="lg:col-span-6 bg-white rounded-xl border border-gray-200 p-5 space-y-4"
        >
          <h2 className="font-display text-base font-bold text-gray-900">
            Portal &amp; Default Blog CTA Settings
          </h2>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              University Brand Name
            </label>
            <input
              type="text"
              value={form.universityName}
              onChange={(e) => setForm({ ...form, universityName: e.target.value })}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Helpline Phone
              </label>
              <input
                type="text"
                value={form.helplinePhone}
                onChange={(e) => setForm({ ...form, helplinePhone: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900 tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Support Email
              </label>
              <input
                type="email"
                value={form.supportEmail}
                onChange={(e) => setForm({ ...form, supportEmail: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              Default Robots Meta (New Posts)
            </label>
            <select
              value={form.defaultRobots}
              onChange={(e) =>
                setForm({
                  ...form,
                  defaultRobots:
                    e.target.value === 'noindex, follow' ? 'noindex, follow' : 'index, follow',
                })
              }
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900 bg-white"
            >
              <option value="index, follow">index, follow</option>
              <option value="noindex, follow">noindex, follow</option>
            </select>
          </div>

          <div className="pt-2 border-t border-gray-100 space-y-3">
            <p className="text-[11px] font-bold uppercase tracking-wider text-gray-500">
              Default Blog Article Conversion CTA
            </p>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                CTA Heading
              </label>
              <input
                type="text"
                value={form.defaultCtaHeading}
                onChange={(e) => setForm({ ...form, defaultCtaHeading: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                CTA Description
              </label>
              <textarea
                rows={2}
                value={form.defaultCtaDescription}
                onChange={(e) => setForm({ ...form, defaultCtaDescription: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900 resize-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                CTA Button Text
              </label>
              <input
                type="text"
                value={form.defaultCtaButtonText}
                onChange={(e) => setForm({ ...form, defaultCtaButtonText: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full shoolini-gradient-btn text-white text-sm font-semibold py-2.5 rounded-lg cursor-pointer disabled:opacity-60"
          >
            {saving ? 'Saving Settings...' : 'Save Settings'}
          </button>
        </form>

        {/* Supabase Integration & Schema Status */}
        <div className="lg:col-span-6 bg-white rounded-xl border border-gray-200 p-5 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-base font-bold text-gray-900 flex items-center gap-2">
              <Database className="w-4 h-4 text-[#1B3C87]" />
              <span>Centralized Supabase Status</span>
            </h2>
            <span
              className={`text-xs font-bold uppercase ${
                schemaStatus?.extendedColumnsReady ? 'text-emerald-700' : 'text-amber-700'
              }`}
            >
              {schemaStatus?.extendedColumnsReady ? 'Full Native Schema' : 'Core + Meta Active'}
            </span>
          </div>

          <div className="text-xs text-gray-600 space-y-1.5 bg-[#F8FAFC] p-3.5 rounded-lg border border-gray-200">
            <p>
              <strong>Supabase Project:</strong>{' '}
              <span className="font-mono">{schemaStatus?.projectOrigin || 'Connected'}</span>
            </p>
            <p>
              <strong>Detected Tables:</strong>{' '}
              <span className="font-mono">
                {schemaStatus?.detectedTables
                  ? Object.keys(schemaStatus.detectedTables).join(', ')
                  : 'Inspecting...'}
              </span>
            </p>
            <p className="text-[11px] text-gray-500 pt-1">
              All CMS operations (blogs, categories, authors, media, SEO tags, and lead attribution)
              work immediately. Optionally run the SQL script below inside Supabase SQL Editor to
              also expose native extended columns inside <span className="font-mono">blog_posts</span>{' '}
              and <span className="font-mono">leads</span>.
            </p>
          </div>

          {schemaStatus?.migrationSql && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-gray-700">supabase_migration.sql</span>
                <button
                  type="button"
                  onClick={handleCopySql}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-gray-300 text-xs font-semibold text-gray-700 hover:bg-gray-50 cursor-pointer"
                >
                  {copiedSql ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Copied SQL</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy SQL</span>
                    </>
                  )}
                </button>
              </div>
              <pre className="bg-[#0F172A] text-slate-200 rounded-lg p-3 text-[11px] font-mono max-h-64 overflow-auto leading-relaxed">
                {schemaStatus.migrationSql}
              </pre>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
