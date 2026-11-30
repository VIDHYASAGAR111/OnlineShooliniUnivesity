import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { ShooliniLogo } from './ShooliniLogo';

interface NavbarProps {
  onApplyClick: () => void;
  onNavigate: (path: string, sectionId: string) => void;
}

const NAV_LINKS = [
  { label: 'Programme', href: '/shoolini-university-online/programme', sectionId: 'programme' },
  { label: 'Approvals', href: '/shoolini-university-online/approvals', sectionId: 'approvals' },
  { label: 'About US', href: '/shoolini-university-online/about-us', sectionId: 'about' },
  { label: 'Why US', href: '/shoolini-university-online/why-us', sectionId: 'why-us' },
  { label: 'Blog', href: '/shoolini-university-online/blogs', sectionId: 'blogs' },
];

export function Navbar({ onApplyClick, onNavigate }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLinkClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    href: string,
    sectionId: string
  ) => {
    e.preventDefault();
    setMobileOpen(false);
    onNavigate(href, sectionId);
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-gray-100">
      <div className="max-w-[1280px] mx-auto px-3 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3 md:gap-4 lg:gap-8">
        <a
          href="/shoolini-university-online"
          onClick={(e) => handleLinkClick(e, '/shoolini-university-online', 'top')}
          aria-label="Shoolini University Online Home"
          className="whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#FF1B6B] rounded"
        >
          <ShooliniLogo compact />
        </a>

        <nav
          aria-label="Main Navigation"
          className="hidden md:flex items-center md:gap-4 lg:gap-7 text-sm lg:text-[15px] font-medium text-[#1F2937]"
        >
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              onClick={(e) => handleLinkClick(e, link.href, link.sectionId)}
              className="whitespace-nowrap shrink-0 hover:text-[#FC1846] transition-colors py-1 border-b-2 border-transparent hover:border-[#FC1846]"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={onApplyClick}
            className="inline-flex items-center justify-center shoolini-gradient-btn text-white text-xs sm:text-sm font-semibold px-3 sm:px-4 py-2 rounded-md shadow-sm transition-transform active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Apply Now
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
            className="md:hidden p-2 rounded-md text-gray-700 hover:bg-gray-100 transition-colors cursor-pointer"
          >
            {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden bg-white border-t border-gray-100 px-4 py-3 space-y-1 shadow-md">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              onClick={(e) => handleLinkClick(e, link.href, link.sectionId)}
              className="block py-2.5 px-3 text-base font-medium text-gray-800 hover:bg-[#FFF4F5] hover:text-[#FC1846] rounded-md"
            >
              {link.label}
            </a>
          ))}
        </div>
      )}
    </header>
  );
}
