import { useEffect } from 'react';
import { ShieldCheck, X } from 'lucide-react';
import { CONTACT_PHONE_DISPLAY } from '../data/universityData';

export type LegalTab = 'privacy' | 'terms';

interface LegalModalProps {
  isOpen: boolean;
  tab: LegalTab;
  onTabChange: (tab: LegalTab) => void;
  onClose: () => void;
}

export function LegalModal({ isOpen, tab, onTabChange, onClose }: LegalModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl max-w-xl w-full p-6 sm:p-8 shadow-2xl relative max-h-[88vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close legal policy dialog"
          className="absolute right-4 top-4 p-2 rounded-full text-gray-500 hover:bg-gray-100 hover:text-gray-900 cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2 text-[#FC1846] text-xs font-bold uppercase tracking-wider">
          <ShieldCheck className="w-4 h-4" aria-hidden="true" />
          <span>Information &amp; Compliance</span>
        </div>

        <h3
          id="legal-modal-title"
          className="font-display text-2xl font-extrabold text-[#111111] mt-1"
        >
          {tab === 'privacy' ? 'Privacy Policy & Data Protection' : 'Terms of Use & Attribution'}
        </h3>

        <div className="mt-4 flex gap-2 border-b border-gray-200 pb-3">
          <button
            type="button"
            onClick={() => onTabChange('privacy')}
            className={`px-4 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
              tab === 'privacy'
                ? 'bg-[#FC1846] text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            Privacy Policy
          </button>
          <button
            type="button"
            onClick={() => onTabChange('terms')}
            className={`px-4 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
              tab === 'terms'
                ? 'bg-[#FC1846] text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            Terms &amp; Copyright
          </button>
        </div>

        {tab === 'privacy' ? (
          <div className="mt-4 space-y-3 text-sm text-gray-700 leading-relaxed">
            <p>
              We respect your privacy and collect only the contact details you voluntarily submit
              (name, email, phone number, preferred degree program, and state) to arrange academic
              counseling for Shoolini University Online programs.
            </p>
            <p>
              By submitting an inquiry, you authorize an admissions counselor to reach you via
              phone, SMS, WhatsApp, or email regarding program eligibility, scholarships, and
              enrollment deadlines.
            </p>
            <p>
              Your data is never sold to third-party data brokers. To request correction or removal
              of your inquiry details, please contact our admissions support helpline at{' '}
              <span className="font-semibold text-gray-900">{CONTACT_PHONE_DISPLAY}</span>.
            </p>
          </div>
        ) : (
          <div className="mt-4 space-y-3 text-sm text-gray-700 leading-relaxed">
            <p>
              This website operates as an informational and admissions marketing partner portal for
              Shoolini University Online Degree Programs. All original text, custom illustrations,
              and layout implementations are provided for prospective student guidance.
            </p>
            <p>
              University names, accreditation marks (NAAC, UGC, NIRF, THE, QS), and recruiter
              brand references belong strictly to their respective organisations and are displayed
              solely for factual academic and placement reference.
            </p>
            <p>
              Program fees, scholarship percentages (up to 30%), and Pay After Placement terms are
              subject to official university admission guidelines at the time of enrollment.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
