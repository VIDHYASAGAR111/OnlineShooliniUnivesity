import { Mail, Phone } from 'lucide-react';
import {
  buildShooliniMailtoUrl,
  buildShooliniWhatsAppUrl,
  CONTACT_PHONE,
  CONTACT_PHONE_DISPLAY,
  UNIVERSITY_DESK_CODE,
} from '../data/universityData';
import { LegalTab } from './LegalModal';
import { ShooliniLogo } from './ShooliniLogo';

interface FooterProps {
  onOpenLegal: (tab: LegalTab) => void;
  onNavigate: (path: string, sectionId: string) => void;
}

const FOOTER_LINKS = [
  { label: 'Programme', href: '/shoolini-university-online/programme', sectionId: 'programme' },
  { label: 'Eligibility', href: '/shoolini-university-online/eligibility', sectionId: 'eligibility' },
  { label: 'Approvals', href: '/shoolini-university-online/approvals', sectionId: 'approvals' },
  { label: 'About US', href: '/shoolini-university-online/about-us', sectionId: 'about' },
  { label: 'Why US', href: '/shoolini-university-online/why-us', sectionId: 'why-us' },
  { label: 'Blog', href: '/shoolini-university-online/blogs', sectionId: 'blogs' },
];

export function Footer({ onOpenLegal, onNavigate }: FooterProps) {
  return (
    <footer className="bg-white border-t border-gray-200">
      <div className="max-w-[1220px] mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
        <div>
          <a
            href="/shoolini-university-online"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/shoolini-university-online', 'top');
            }}
            aria-label="Shoolini University Online Home"
            className="inline-block"
          >
            <ShooliniLogo compact />
          </a>
          <p className="mt-3 text-xs sm:text-sm text-gray-600 max-w-md">
            Shoolini University of Biotechnology and Management Sciences · Bajhol, PO Sultanpur,
            Solan, Himachal Pradesh 173229
          </p>
          <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs sm:text-sm font-semibold">
            <a
              href={`tel:+91${CONTACT_PHONE}`}
              className="inline-flex items-center gap-1.5 text-[#EE1C25] hover:underline tabular-nums"
            >
              <Phone className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                Helpline: {CONTACT_PHONE_DISPLAY} ({UNIVERSITY_DESK_CODE})
              </span>
            </a>
            <a
              href={buildShooliniWhatsAppUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#23A410] hover:underline"
            >
              Chat on WhatsApp
            </a>
            <a
              href={buildShooliniMailtoUrl()}
              className="inline-flex items-center gap-1 text-[#1B3C87] hover:underline"
            >
              <Mail className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Email Admissions</span>
            </a>
          </div>
        </div>

        <nav
          aria-label="Footer navigation"
          className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm font-medium text-gray-700"
        >
          {FOOTER_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              onClick={(e) => {
                e.preventDefault();
                onNavigate(link.href, link.sectionId);
              }}
              className="hover:text-[#FC1846] transition-colors"
            >
              {link.label}
            </a>
          ))}
          <a
            href="/shoolini-university-online/privacy-policy"
            onClick={(e) => {
              e.preventDefault();
              onOpenLegal('privacy');
            }}
            className="hover:text-[#FC1846] transition-colors"
          >
            Privacy Policy
          </a>
          <a
            href="/shoolini-university-online/terms"
            onClick={(e) => {
              e.preventDefault();
              onOpenLegal('terms');
            }}
            className="hover:text-[#FC1846] transition-colors"
          >
            Terms &amp; Copyright
          </a>
        </nav>
      </div>

      {/* Black Disclaimer & Copyright Bar */}
      <div className="bg-[#0B0B0B] text-gray-200 px-4 sm:px-8 py-5 text-center text-xs sm:text-[13px] leading-relaxed space-y-1.5">
        <p className="max-w-5xl mx-auto">
          Disclaimer: We act as a marketing service partner only. Shoolini University hold full
          rights to request change or removal of any non-relevant content. Images used are for
          illustrative purposes and do not directly represent the respective colleges or
          universities.
        </p>
        <p className="text-[11px] text-gray-400">
          &copy; {new Date().getFullYear()} Shoolini University Online Information Portal. All
          trademarks and institutional accreditations belong to their respective owners.
        </p>
      </div>
    </footer>
  );
}
