import { useEffect, useState } from 'react';
import { Check, Copy, Mail, Phone, X } from 'lucide-react';
import {
  buildShooliniMailtoUrl,
  buildShooliniWhatsAppUrl,
  CONTACT_PHONE,
  CONTACT_PHONE_DISPLAY,
  UNIVERSITY_DESK_CODE,
} from '../data/universityData';

interface FloatingContactBarProps {
  selectedCourse?: string;
  liftOnMobile?: boolean;
}

export function FloatingContactBar({
  selectedCourse,
  liftOnMobile = false,
}: FloatingContactBarProps) {
  const [callDeskOpen, setCallDeskOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const whatsappUrl = buildShooliniWhatsAppUrl({ course: selectedCourse });
  const mailtoUrl = buildShooliniMailtoUrl({ course: selectedCourse });

  useEffect(() => {
    if (!callDeskOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setCallDeskOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [callDeskOpen]);

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(
        `Shoolini University Online | Helpline: ${CONTACT_PHONE_DISPLAY} | Desk Code: ${UNIVERSITY_DESK_CODE}`
      );
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API unavailable in some non-HTTPS previews; ignore gracefully
    }
  };

  return (
    <>
      {callDeskOpen && (
        <div
          role="dialog"
          aria-label="Shoolini University Online Direct Helpline"
          className={`fixed ${
            liftOnMobile ? 'bottom-56' : 'bottom-40'
          } right-3 sm:bottom-auto sm:right-14 sm:top-1/2 sm:-translate-y-1/2 z-40 w-[290px] sm:w-[310px] bg-white rounded-2xl shadow-[0_14px_40px_rgba(0,0,0,0.22)] border border-gray-100 p-4 text-left`}
        >
          <button
            type="button"
            onClick={() => setCallDeskOpen(false)}
            aria-label="Close helpline card"
            className="absolute right-2.5 top-2.5 p-1.5 rounded-full text-gray-500 hover:bg-gray-100 hover:text-gray-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          <p className="text-[11px] font-bold uppercase tracking-wider text-[#FC1846]">
            Shoolini University Online
          </p>
          <h3 className="font-display text-base font-extrabold text-gray-900 mt-0.5 pr-6">
            Priority Admissions Desk
          </h3>

          <div className="mt-2.5 bg-[#FFF4F5] border border-pink-200 rounded-lg p-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-gray-700">
                Call Desk Code:{' '}
                <strong className="font-mono text-[#FC1846]">{UNIVERSITY_DESK_CODE}</strong>
              </span>
              <button
                type="button"
                onClick={handleCopyCode}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-gray-700 hover:text-[#FC1846] bg-white px-2 py-0.5 rounded border border-gray-200 cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="w-3 h-3 text-emerald-600" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>
            <p className="mt-1.5 text-[11px] text-gray-600 leading-snug">
              When calling, mention{' '}
              <strong className="text-gray-900">
                Shoolini University Online ({UNIVERSITY_DESK_CODE})
              </strong>{' '}
              for fast scholarship guidance.
            </p>
          </div>

          <div className="mt-3 space-y-2">
            <a
              href={`tel:+91${CONTACT_PHONE}`}
              className="w-full bg-[#EE1C25] hover:bg-[#D4151D] text-white font-semibold text-xs sm:text-sm py-2.5 px-3 rounded-lg flex items-center justify-center gap-2 transition-colors shadow-xs"
            >
              <Phone className="w-4 h-4" aria-hidden="true" />
              <span>Call {CONTACT_PHONE_DISPLAY}</span>
            </a>

            <div className="grid grid-cols-2 gap-2">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="bg-[#23A410] hover:bg-[#1E8E0D] text-white font-semibold text-xs py-2 px-2.5 rounded-lg flex items-center justify-center gap-1.5 transition-colors"
              >
                <span>WhatsApp</span>
              </a>
              <a
                href={mailtoUrl}
                className="bg-[#1B3C87] hover:bg-[#142E6B] text-white font-semibold text-xs py-2 px-2.5 rounded-lg flex items-center justify-center gap-1.5 transition-colors"
              >
                <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Email Us</span>
              </a>
            </div>
          </div>
        </div>
      )}

      <div
        aria-label="Quick Contact Options"
        className={`fixed ${
          liftOnMobile ? 'bottom-20' : 'bottom-4'
        } right-3 sm:bottom-auto sm:right-0 sm:top-1/2 sm:-translate-y-1/2 z-40 flex flex-col shadow-[0_6px_20px_rgba(0,0,0,0.22)] rounded-xl sm:rounded-none sm:rounded-l-md overflow-hidden`}
      >
        {/* Red Call Icon Button -> opens Shoolini Call Desk Hint */}
        <button
          type="button"
          onClick={() => setCallDeskOpen((prev) => !prev)}
          aria-label={`Call Shoolini University Online Helpline ${CONTACT_PHONE}`}
          aria-expanded={callDeskOpen}
          title={`Call ${CONTACT_PHONE} (${UNIVERSITY_DESK_CODE})`}
          className="w-11 h-11 bg-[#EE1C25] hover:bg-[#D4151D] text-white flex items-center justify-center transition-colors cursor-pointer"
        >
          <Phone className="w-5 h-5" aria-hidden="true" />
        </button>

        {/* Green WhatsApp Icon Button with automatic [SHL-ONLINE] tag */}
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`WhatsApp Shoolini University Online Helpline ${CONTACT_PHONE}`}
          title={`WhatsApp ${CONTACT_PHONE} (${UNIVERSITY_DESK_CODE})`}
          className="w-11 h-11 bg-[#4CD92B] hover:bg-[#3EC320] text-white flex items-center justify-center transition-colors"
        >
          <svg
            viewBox="0 0 24 24"
            className="w-5 h-5 fill-current"
            aria-hidden="true"
          >
            <path d="M12.03 2C6.51 2 2.04 6.47 2.04 11.99c0 1.76.46 3.48 1.33 4.99L2 22l5.15-1.35a9.94 9.94 0 0 0 4.88 1.26h.01c5.52 0 9.99-4.47 9.99-9.99C22.03 6.47 17.55 2 12.03 2Zm5.82 14.17c-.24.68-1.41 1.31-1.95 1.39-.5.07-1.13.1-1.83-.12-.42-.14-.97-.32-1.66-.62-2.93-1.27-4.84-4.24-4.99-4.43-.14-.2-1.19-1.59-1.19-3.03 0-1.44.75-2.15 1.02-2.44.27-.29.58-.36.77-.36.19 0 .39 0 .56.01.18.01.42-.07.66.5.24.59.83 2.03.9 2.18.08.15.13.32.02.52-.1.2-.15.32-.29.49-.15.17-.31.38-.44.51-.15.15-.3.31-.13.61.17.29.76 1.26 1.64 2.04 1.13 1.01 2.08 1.32 2.38 1.47.3.15.47.12.64-.07.17-.2.74-.86.94-1.16.2-.29.4-.24.67-.14.27.1 1.72.81 2.02.96.29.15.49.22.56.34.07.12.07.7-.17 1.38Z" />
          </svg>
        </a>

        {/* Navy Email Icon Button with automatic [SHL-ONLINE] tag */}
        <a
          href={mailtoUrl}
          aria-label="Email Shoolini University Online Admissions"
          title={`Email Shoolini Online (${UNIVERSITY_DESK_CODE})`}
          className="w-11 h-11 bg-[#1B3C87] hover:bg-[#142E6B] text-white flex items-center justify-center transition-colors"
        >
          <Mail className="w-5 h-5" aria-hidden="true" />
        </a>
      </div>
    </>
  );
}
