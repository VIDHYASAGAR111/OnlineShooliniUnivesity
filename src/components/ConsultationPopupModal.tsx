import { useEffect } from 'react';
import { X } from 'lucide-react';
import { COURSES, CourseItem } from '../data/universityData';
import { type LeadSourceContext } from '../utils/validation';
import { GlobalAdmissionForm } from './GlobalAdmissionForm';

export type PopupMode = 'apply' | 'brochure';

interface ConsultationPopupModalProps {
  isOpen: boolean;
  mode: PopupMode;
  initialCourse: string;
  sourceContext?: LeadSourceContext;
  onClose: () => void;
  onSubmitted: () => void;
}

export function triggerBrochureDownload(courseAcronym?: string) {
  const targetCourse: CourseItem =
    COURSES.find((c) => c.acronym === courseAcronym) || COURSES[0];

  const content = [
    'SHOOLINI UNIVERSITY ONLINE — OFFICIAL PROGRAM BROCHURE',
    'Solan, Himachal Pradesh | UGC Entitled | NAAC A+ Accredited | NIRF #70',
    'Admissions Helpline / WhatsApp: +91 6388603391',
    '========================================================================',
    '',
    `Program: ${targetCourse.title} (${targetCourse.acronym})`,
    `Duration: ${targetCourse.duration}`,
    `Eligibility: ${targetCourse.eligibility}`,
    `Fee & Scholarship: ${targetCourse.feeNote}`,
    '',
    'Overview:',
    targetCourse.description,
    '',
    'Key Specialisations:',
    ...targetCourse.specializations.map((s, i) => `  ${i + 1}. ${s}`),
    '',
    'Career Support Highlights:',
    '  - Personalised Mentorship from Industry Leaders',
    '  - Resume & LinkedIn Profile Optimization',
    '  - Siqandar AI-Powered Interview Preparation',
    '  - Portfolio Showcasing & Patent Filing Support',
    '  - Pay After Placement Option (70% Upfront + 30% Post-Placement)',
    '',
    'Campus Address:',
    'Bajhol, PO Sultanpur, Solan, Himachal Pradesh 173229',
  ].join('\n');

  const safeAcronym = targetCourse.acronym.replace(/[^A-Z0-9]/g, '');
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Shoolini-Online-${safeAcronym}-Brochure.txt`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function ConsultationPopupModal({
  isOpen,
  mode,
  initialCourse,
  sourceContext,
  onClose,
  onSubmitted,
}: ConsultationPopupModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const isBlogCta = sourceContext?.sourceType === 'blog';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="popup-consultation-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl w-full max-w-[420px] p-5 sm:p-7 shadow-2xl relative max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close consultation popup"
          className="absolute right-3.5 top-3.5 w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-700 flex items-center justify-center transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <h3
          id="popup-consultation-title"
          className="font-display text-center text-[21px] font-extrabold text-[#FF1C7E] pr-4"
        >
          {mode === 'brochure'
            ? 'Download Brochure'
            : isBlogCta
              ? 'Apply to Shoolini Online'
              : 'Cost Free Consultation'}
        </h3>
        <p className="text-center text-xs font-medium text-gray-600 mt-1 mb-4">
          {mode === 'brochure'
            ? 'Fill your details to unlock official brochure & counseling'
            : sourceContext?.sourceBlogTitle
              ? `Enquiring from: ${sourceContext.sourceBlogTitle}`
              : 'From Higher Experience Counselor'}
        </p>

        <GlobalAdmissionForm
          idPrefix="modal-adm"
          source={
            mode === 'brochure'
              ? 'brochure'
              : isBlogCta
                ? 'blog_cta'
                : 'popup'
          }
          selectedCourse={initialCourse}
          sourceContext={sourceContext}
          onDownloadBrochure={triggerBrochureDownload}
          onSubmitted={({ course }) => {
            if (mode === 'brochure') {
              triggerBrochureDownload(course);
            }
            onSubmitted();
          }}
        />
      </div>
    </div>
  );
}
