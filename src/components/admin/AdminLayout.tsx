import { useState } from 'react';
import {
  ExternalLink,
  Eye,
  FilePlus2,
  FileText,
  FolderKanban,
  Image as ImageIcon,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  Settings,
  UserCog,
  Users,
  UserSquare2,
  X,
} from 'lucide-react';
import { WEBSITE_ID, WEBSITE_NAME } from '../../data/universityData';
import { type BlogAdminUser } from '../../utils/blogApi';
import { ShooliniLogo } from '../ShooliniLogo';

export type AdminRouteKey =
  | 'dashboard'
  | 'blogs'
  | 'blog-editor'
  | 'categories'
  | 'authors'
  | 'media'
  | 'leads'
  | 'users'
  | 'settings';

interface AdminLayoutProps {
  activeRoute: AdminRouteKey;
  pageTitle?: string;
  adminUser: BlogAdminUser;
  onNavigateAdmin: (path: string) => void;
  onViewWebsite: () => void;
  onLogout: () => void;
  children: React.ReactNode;
}

const SIDEBAR_ITEMS: Array<{
  key: AdminRouteKey;
  label: string;
  path: string;
  icon: React.ComponentType<{ className?: string }>;
  ownerOnly?: boolean;
}> = [
  { key: 'dashboard', label: 'Dashboard', path: '/admin/', icon: LayoutDashboard },
  { key: 'blogs', label: 'All Blogs', path: '/admin/blogs', icon: FileText },
  { key: 'blog-editor', label: 'New Blog', path: '/admin/blog-editor', icon: FilePlus2 },
  { key: 'categories', label: 'Categories', path: '/admin/categories', icon: FolderKanban },
  { key: 'authors', label: 'Authors', path: '/admin/authors', icon: UserSquare2 },
  { key: 'media', label: 'Media Library', path: '/admin/media', icon: ImageIcon },
  { key: 'leads', label: 'Leads', path: '/admin/leads', icon: Users },
  { key: 'users', label: 'Admin Users', path: '/admin/users', icon: UserCog, ownerOnly: true },
  { key: 'settings', label: 'Settings', path: '/admin/settings', icon: Settings },
];

const ROUTE_TITLES: Record<AdminRouteKey, string> = {
  dashboard: 'Dashboard',
  blogs: 'All Blogs',
  'blog-editor': 'New Blog',
  categories: 'Categories',
  authors: 'Authors',
  media: 'Media Library',
  leads: 'Student Leads',
  users: 'CMS Users & Access',
  settings: 'Settings',
};

export function AdminLayout({
  activeRoute,
  pageTitle,
  adminUser,
  onNavigateAdmin,
  onViewWebsite,
  onLogout,
  children,
}: AdminLayoutProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const resolvedTitle = pageTitle || ROUTE_TITLES[activeRoute] || 'CMS Portal';

  const handleNav = (path: string) => {
    setMobileMenuOpen(false);
    onNavigateAdmin(path);
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-gray-200">
      <div className="h-16 px-4 flex items-center justify-between border-b border-gray-200 shrink-0">
        <button
          type="button"
          onClick={() => handleNav('/admin/')}
          className="text-left cursor-pointer"
        >
          <ShooliniLogo compact />
        </button>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Close sidebar"
          className="lg:hidden p-1.5 rounded-md text-gray-500 hover:bg-gray-100"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="px-4 py-3 border-b border-gray-100 bg-[#F8FAFC]">
        <p className="text-[11px] font-bold uppercase tracking-wider text-[#DC2626]">
          CMS Portal · {WEBSITE_NAME}
        </p>
        <p className="text-xs font-medium text-gray-600 truncate mt-0.5" title={adminUser.email}>
          {adminUser.email}
        </p>
        <p className="text-[11px] text-gray-400 font-mono">
          {adminUser.role} · scope: {WEBSITE_ID}
        </p>
      </div>

      <nav aria-label="Admin Sidebar" className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {SIDEBAR_ITEMS.filter((item) => !item.ownerOnly || Boolean(adminUser.canManageUsers)).map((item) => {
          const Icon = item.icon;
          const active = activeRoute === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => handleNav(item.path)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-[#FFF0F3] text-[#DC2626]'
                  : 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
              }`}
            >
              <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#DC2626]' : 'text-gray-500'}`} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="p-3 border-t border-gray-200 space-y-1 shrink-0">
        <button
          type="button"
          onClick={onViewWebsite}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-semibold text-[#1B3C87] hover:bg-[#F0F4FF] transition-colors cursor-pointer"
        >
          <ExternalLink className="w-4 h-4 shrink-0" />
          <span>View Website</span>
        </button>
        <button
          type="button"
          onClick={onLogout}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-semibold text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F4F6F9] text-[#111827] flex">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:block w-60 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-black/50 backdrop-blur-xs flex"
          onClick={() => setMobileMenuOpen(false)}
        >
          <aside className="w-64 h-full" onClick={(e) => e.stopPropagation()}>
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Mobile Top Bar */}
        <header className="lg:hidden sticky top-0 z-30 h-14 bg-white border-b border-gray-200 px-4 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open admin menu"
            className="p-2 -ml-2 rounded-md text-gray-700 hover:bg-gray-100 cursor-pointer"
          >
            <Menu className="w-5 h-5" />
          </button>
          <span className="font-display font-bold text-sm text-gray-900 truncate">
            {resolvedTitle}
          </span>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onViewWebsite}
              className="px-2.5 py-1.5 rounded-md border border-gray-200 bg-white text-xs font-semibold text-gray-700 whitespace-nowrap cursor-pointer"
            >
              View Site
            </button>
            <button
              type="button"
              onClick={() => handleNav('/admin/blog-editor')}
              className="px-2.5 py-1.5 rounded-md bg-[#DC2626] text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
            >
              + New
            </button>
          </div>
        </header>

        {/* Desktop Top Header Bar matching screenshot layout */}
        <header className="hidden lg:flex sticky top-0 z-30 h-16 bg-white border-b border-gray-200 px-6 lg:px-8 items-center justify-between gap-4 shrink-0">
          <h1 className="font-display text-xl font-extrabold text-[#111827] tracking-tight truncate">
            {resolvedTitle}
          </h1>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onViewWebsite}
              className="px-3.5 py-2 rounded-lg border border-gray-200 bg-white hover:bg-gray-50 text-xs sm:text-sm font-semibold text-gray-800 inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Eye className="w-4 h-4 text-gray-600" />
              <span>View Site</span>
            </button>
            <button
              type="button"
              onClick={() => handleNav('/admin/blog-editor')}
              className="px-4 py-2 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>New Blog</span>
            </button>
          </div>
        </header>

        {activeRoute === 'blog-editor' ? (
          <main className="flex-1 w-full">{children}</main>
        ) : (
          <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
            {children}
          </main>
        )}
      </div>
    </div>
  );
}
