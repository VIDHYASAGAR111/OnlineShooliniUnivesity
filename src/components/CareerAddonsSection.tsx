import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, CheckCircle2, ChevronLeft, ChevronRight } from 'lucide-react';
import {
  CAREER_VALUE_ADDONS,
  type CareerAddonCard,
  type CareerAddonIconKey,
} from '../data/universityData';

interface CareerAddonsSectionProps {
  selectedCourse?: string;
  onClaimAddon: (addonTitle: string, defaultCourse: string) => void;
}

function AddonFeatureSvg({ icon }: { icon: CareerAddonIconKey }) {
  const stroke = '#3F3F46';
  switch (icon) {
    case 'ai_atom':
      return (
        <svg viewBox="0 0 44 44" fill="none" className="w-10 h-10 shrink-0" aria-hidden="true">
          <ellipse cx="22" cy="22" rx="18" ry="7.2" stroke={stroke} strokeWidth="1.6" />
          <ellipse
            cx="22"
            cy="22"
            rx="18"
            ry="7.2"
            transform="rotate(60 22 22)"
            stroke={stroke}
            strokeWidth="1.6"
          />
          <ellipse
            cx="22"
            cy="22"
            rx="18"
            ry="7.2"
            transform="rotate(120 22 22)"
            stroke={stroke}
            strokeWidth="1.6"
          />
          <circle cx="22" cy="22" r="5.5" fill="#3F3F46" />
          <text
            x="22"
            y="24.2"
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize="6.8"
            fontWeight="700"
            fontFamily="sans-serif"
          >
            AI
          </text>
        </svg>
      );
    case 'mock_interview':
      return (
        <svg viewBox="0 0 44 44" fill="none" className="w-10 h-10 shrink-0" aria-hidden="true">
          <rect x="17" y="6" width="10" height="7" rx="1.5" fill={stroke} />
          <path d="M20 13L18.5 16L22 13H20Z" fill={stroke} />
          <line x1="19" y1="8.8" x2="25" y2="8.8" stroke="#FFFFFF" strokeWidth="1.2" />
          <line x1="19" y1="10.8" x2="23.5" y2="10.8" stroke="#FFFFFF" strokeWidth="1.2" />
          <circle cx="11.5" cy="19" r="3" fill={stroke} />
          <path d="M7.5 31V24.5C7.5 23 8.8 22 11.5 22C14.2 22 15.5 23 15.5 24.5V31" stroke={stroke} strokeWidth="1.8" />
          <circle cx="32.5" cy="19" r="3" fill={stroke} />
          <path d="M28.5 31V24.5C28.5 23 29.8 22 32.5 22C35.2 22 36.5 23 36.5 24.5V31" stroke={stroke} strokeWidth="1.8" />
          <line x1="6" y1="31" x2="38" y2="31" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" />
          <line x1="11" y1="31" x2="11" y2="37" stroke={stroke} strokeWidth="1.8" />
          <line x1="33" y1="31" x2="33" y2="37" stroke={stroke} strokeWidth="1.8" />
          <line x1="22" y1="31" x2="22" y2="37" stroke={stroke} strokeWidth="1.8" />
        </svg>
      );
    case 'certification':
      return (
        <svg viewBox="0 0 44 44" fill="none" className="w-10 h-10 shrink-0" aria-hidden="true">
          <rect x="6" y="8" width="32" height="22" rx="2" stroke={stroke} strokeWidth="1.7" />
          <rect x="9" y="11" width="26" height="16" rx="1" stroke={stroke} strokeWidth="1.1" />
          <line x1="12" y1="15" x2="27" y2="15" stroke={stroke} strokeWidth="1.6" />
          <line x1="12" y1="19" x2="23" y2="19" stroke={stroke} strokeWidth="1.4" />
          <circle cx="29" cy="27" r="6" fill="#FFFFFF" stroke={stroke} strokeWidth="1.7" />
          <circle cx="29" cy="27" r="3" fill={stroke} />
          <path d="M26 32L24.5 39L29 36.8L33.5 39L32 32" fill={stroke} />
        </svg>
      );
    case 'job_matching':
      return (
        <svg viewBox="0 0 44 44" fill="none" className="w-10 h-10 shrink-0" aria-hidden="true">
          <path d="M16 14V11.5C16 10.1 17.1 9 18.5 9H25.5C26.9 9 28 10.1 28 11.5V14" stroke={stroke} strokeWidth="2" />
          <rect x="7" y="14" width="30" height="20" rx="3" fill={stroke} />
          <path d="M7 22H37" stroke="#FFFFFF" strokeWidth="1.6" />
          <rect x="19.5" y="19.5" width="5" height="5" rx="1" fill="#FFFFFF" />
        </svg>
      );
    case 'study_abroad':
      return (
        <svg viewBox="0 0 44 44" fill="none" className="w-10 h-10 shrink-0" aria-hidden="true">
          <path d="M22 7L14 13H30L22 7Z" fill={stroke} />
          <line x1="22" y1="4" x2="22" y2="8" stroke={stroke} strokeWidth="1.5" />
          <rect x="15" y="13" width="14" height="22" stroke={stroke} strokeWidth="1.6" />
          <rect x="7" y="19" width="8" height="16" fill={stroke} />
          <rect x="29" y="19" width="8" height="16" fill={stroke} />
          <rect x="19.5" y="25" width="5" height="10" fill={stroke} />
          <rect x="18" y="16" width="2.5" height="3.5" fill={stroke} />
          <rect x="23.5" y="16" width="2.5" height="3.5" fill={stroke} />
          <line x1="5" y1="35" x2="39" y2="35" stroke={stroke} strokeWidth="1.8" />
        </svg>
      );
    case 'global_globe':
      return (
        <svg viewBox="0 0 44 44" fill="none" className="w-10 h-10 shrink-0" aria-hidden="true">
          <circle cx="22" cy="22" r="14" stroke={stroke} strokeWidth="1.8" strokeDasharray="3.5 2.5" />
          <circle cx="22" cy="22" r="10.5" fill="#F4F4F5" stroke={stroke} strokeWidth="1.5" />
          <path
            d="M16 16C18.5 14 23 14.5 25 17C26.5 19 24 21 26 23.5C28 26 24 29 21 29C18 29 15 26 16 22C16.8 19 14.2 17.5 16 16Z"
            fill={stroke}
          />
          <circle cx="14" cy="11" r="2.2" fill={stroke} />
          <circle cx="33" cy="15" r="2.2" fill={stroke} />
          <circle cx="30" cy="33" r="2.2" fill={stroke} />
        </svg>
      );
    case 'admission_support':
      return (
        <svg viewBox="0 0 44 44" fill="none" className="w-10 h-10 shrink-0" aria-hidden="true">
          <circle cx="22" cy="14" r="5" fill={stroke} />
          <path d="M15 14C15 9.8 18.1 7 22 7C25.9 7 29 9.8 29 14" stroke={stroke} strokeWidth="1.8" />
          <rect x="13" y="12.5" width="2.8" height="4.8" rx="1.4" fill={stroke} />
          <path d="M15 24C15 21.5 18 20 22 20C26 20 29 21.5 29 24V27H15V24Z" fill={stroke} />
          <path d="M9 26H27L24 35H6L9 26Z" fill="#52525B" stroke="#FFFFFF" strokeWidth="1.2" />
          <line x1="6" y1="36.5" x2="36" y2="36.5" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'upsc_shield':
      return (
        <svg viewBox="0 0 44 44" fill="none" className="w-10 h-10 shrink-0" aria-hidden="true">
          <path d="M22 6L34 11V21C34 29.2 28.8 35.4 22 38C15.2 35.4 10 29.2 10 21V11L22 6Z" stroke={stroke} strokeWidth="1.8" />
          <path d="M17 22L20.5 25.5L28 18" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'banking_calc':
      return (
        <svg viewBox="0 0 44 44" fill="none" className="w-10 h-10 shrink-0" aria-hidden="true">
          <path d="M22 7L36 14H8L22 7Z" fill={stroke} />
          <line x1="12" y1="17" x2="12" y2="31" stroke={stroke} strokeWidth="2.2" />
          <line x1="18.6" y1="17" x2="18.6" y2="31" stroke={stroke} strokeWidth="2.2" />
          <line x1="25.4" y1="17" x2="25.4" y2="31" stroke={stroke} strokeWidth="2.2" />
          <line x1="32" y1="17" x2="32" y2="31" stroke={stroke} strokeWidth="2.2" />
          <rect x="7" y="32" width="30" height="4" rx="1" fill={stroke} />
        </svg>
      );
    case 'books_prep':
      return (
        <svg viewBox="0 0 44 44" fill="none" className="w-10 h-10 shrink-0" aria-hidden="true">
          <path d="M8 11C13 9 18 10 22 13C26 10 31 9 36 11V32C31 30 26 31 22 34C18 31 13 30 8 32V11Z" stroke={stroke} strokeWidth="1.8" />
          <line x1="22" y1="13" x2="22" y2="34" stroke={stroke} strokeWidth="1.6" />
          <line x1="11.5" y1="17" x2="18.5" y2="17" stroke={stroke} strokeWidth="1.4" />
          <line x1="25.5" y1="17" x2="32.5" y2="17" stroke={stroke} strokeWidth="1.4" />
          <line x1="11.5" y1="22" x2="18.5" y2="22" stroke={stroke} strokeWidth="1.4" />
          <line x1="25.5" y1="22" x2="32.5" y2="22" stroke={stroke} strokeWidth="1.4" />
        </svg>
      );
    case 'data_chart':
      return (
        <svg viewBox="0 0 44 44" fill="none" className="w-10 h-10 shrink-0" aria-hidden="true">
          <rect x="8" y="23" width="6" height="12" rx="1" fill={stroke} />
          <rect x="19" y="16" width="6" height="19" rx="1" fill={stroke} />
          <rect x="30" y="9" width="6" height="26" rx="1" fill={stroke} />
          <line x1="6" y1="36" x2="38" y2="36" stroke={stroke} strokeWidth="1.8" />
        </svg>
      );
    case 'python_code':
      return (
        <svg viewBox="0 0 44 44" fill="none" className="w-10 h-10 shrink-0" aria-hidden="true">
          <rect x="7" y="9" width="30" height="26" rx="3" stroke={stroke} strokeWidth="1.8" />
          <path d="M16 18L11.5 22L16 26" stroke={stroke} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M28 18L32.5 22L28 26" stroke={stroke} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <line x1="23.5" y1="16" x2="20.5" y2="28" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'fullstack_layers':
    default:
      return (
        <svg viewBox="0 0 44 44" fill="none" className="w-10 h-10 shrink-0" aria-hidden="true">
          <path d="M22 8L36 15L22 22L8 15L22 8Z" fill={stroke} />
          <path d="M8 22L22 29L36 22" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
          <path d="M8 28.5L22 35.5L36 28.5" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
  }
}

function AddonBrandMark({ brandType }: { brandType: CareerAddonCard['brandType'] }) {
  if (brandType === 'career_tigers') {
    return (
      <div className="flex items-center gap-2 shrink-0">
        <div className="w-8 h-8 rounded-lg bg-[#1B3C87] text-white flex items-center justify-center font-display font-black text-xs tracking-tight">
          CT
        </div>
        <div className="leading-none">
          <span className="block font-display font-extrabold text-[13px] tracking-tight text-[#1B3C87]">
            CAREER
          </span>
          <span className="block font-display font-extrabold text-[13px] tracking-tight text-[#EA580C]">
            TIGERS
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2 shrink-0">
      <div className="flex items-center gap-1.5">
        <span className="w-6 h-6 rounded bg-[#FC1846] text-white font-display font-black text-[11px] flex items-center justify-center">
          S
        </span>
        <div className="leading-tight">
          <span className="block font-display font-extrabold text-xs text-[#E11D48]">
            Shoolini University
          </span>
          <span className="block text-[10px] font-semibold text-gray-600">
            Online Degrees · UGC Entitled
          </span>
        </div>
      </div>
      <span className="border border-gray-300 px-1.5 py-0.5 text-[9px] font-bold text-gray-800 leading-tight text-center">
        NAAC A+
      </span>
    </div>
  );
}

export function CareerAddonsSection({
  selectedCourse,
  onClaimAddon,
}: CareerAddonsSectionProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 : true
  );
  const touchStartX = useRef<number | null>(null);

  // Smart course-relevance ordering algorithm:
  // Prioritizes tracks aligned with the active selectedCourse, while keeping
  // Career Tigers & Global Gateway first by default.
  const orderedCards = useMemo(() => {
    const clean = (selectedCourse || '').trim().toUpperCase();
    if (!clean) return CAREER_VALUE_ADDONS;
    return [...CAREER_VALUE_ADDONS].sort((a, b) => {
      const aMatch = a.recommendedCourses.includes(clean) ? 0 : 1;
      const bMatch = b.recommendedCourses.includes(clean) ? 0 : 1;
      return aMatch - bMatch;
    });
  }, [selectedCourse]);

  useEffect(() => {
    setActiveIndex(0);
  }, [selectedCourse]);

  useEffect(() => {
    const onResize = () => setIsDesktop(window.innerWidth >= 768);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const total = orderedCards.length;
  const visibleCount = isDesktop ? 2 : 1;

  const stepPrev = useCallback(() => {
    setActiveIndex((prev) => (prev - 1 + total) % total);
  }, [total]);

  const stepNext = useCallback(() => {
    setActiveIndex((prev) => (prev + 1) % total);
  }, [total]);

  // Auto-advance carousel gently unless hovered/focused or user prefers reduced motion
  useEffect(() => {
    if (isPaused) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % total);
    }, 6000);
    return () => window.clearInterval(timer);
  }, [isPaused, total]);

  // Compute circular visible cards cleanly (wrap-around modulo)
  const visibleCards = useMemo(() => {
    const out: CareerAddonCard[] = [];
    for (let offset = 0; offset < visibleCount; offset++) {
      out.push(orderedCards[(activeIndex + offset) % total]);
    }
    return out;
  }, [orderedCards, activeIndex, visibleCount, total]);

  return (
    <section
      id="free-career-addons"
      aria-labelledby="career-addons-heading"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocusCapture={() => setIsPaused(true)}
      onBlurCapture={() => setIsPaused(false)}
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft') stepPrev();
        if (e.key === 'ArrowRight') stepNext();
      }}
      onTouchStart={(e) => {
        touchStartX.current = e.touches[0]?.clientX ?? null;
      }}
      onTouchEnd={(e) => {
        if (touchStartX.current === null) return;
        const deltaX = (e.changedTouches[0]?.clientX ?? 0) - touchStartX.current;
        touchStartX.current = null;
        if (Math.abs(deltaX) > 40) {
          if (deltaX > 0) stepPrev();
          else stepNext();
        }
      }}
      className="py-10 sm:py-14 bg-[#FDF2F4] border-y border-pink-100/80"
    >
      <div className="max-w-[1320px] mx-auto px-3 sm:px-6 lg:px-8">
        <div className="sr-only">
          <h2 id="career-addons-heading">
            100% Free Career &amp; Global Value-Added Benefits with Shoolini University Online
          </h2>
        </div>

        <div className="relative flex items-center gap-2 sm:gap-4">
          {/* Left Arrow */}
          <button
            type="button"
            onClick={stepPrev}
            aria-label="Previous free career benefit"
            className="w-10 h-10 sm:w-11 sm:h-11 rounded-full flex items-center justify-center text-gray-800 hover:bg-white hover:shadow-xs transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FC1846]"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>

          {/* 2-Card Split Container matching shoolini.online screenshot */}
          <div className="flex-1 min-w-0 bg-white border border-gray-200 shadow-2xs grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-gray-200">
            {visibleCards.map((card) => (
              <article
                key={card.id}
                className="p-6 sm:p-8 lg:p-10 flex flex-col justify-between min-h-[420px]"
              >
                <div>
                  {/* Top Row: Partner/University Mark + 100% Free Badge */}
                  <div className="flex items-center justify-between gap-3">
                    <AddonBrandMark brandType={card.brandType} />

                    <span className="inline-flex items-center gap-1.5 bg-[#157A4B] text-white text-xs font-bold px-3 py-1.5 rounded-md whitespace-nowrap shrink-0">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      <span>{card.badgeText}</span>
                    </span>
                  </div>

                  {/* Card Main Heading */}
                  <h3 className="font-display text-xl sm:text-[22px] font-extrabold text-[#111827] tracking-tight mt-5 text-balance">
                    {card.title}
                  </h3>

                  {/* Subheading + Extending Horizontal Rule */}
                  <div className="flex items-center gap-3 mt-7">
                    <span className="font-display text-sm font-bold text-[#111827] whitespace-nowrap">
                      {card.subheading}
                    </span>
                    <span className="flex-1 h-[1.5px] bg-[#111827]" aria-hidden="true" />
                  </div>

                  {/* 2x2 Feature Icon + Label Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-6 mt-7">
                    {card.features.map((feat) => (
                      <div key={feat.label} className="flex items-center gap-3.5">
                        <AddonFeatureSvg icon={feat.icon} />
                        <span className="text-[14.5px] sm:text-[15px] font-medium text-[#2B3340] leading-snug">
                          {feat.label}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Bottom Divider + Tagline + Claim Action */}
                <div className="mt-8 pt-5 border-t border-gray-200 flex flex-wrap items-center justify-between gap-3">
                  <p className="font-display text-base font-bold text-[#1F2937]">
                    {card.footerText}
                  </p>
                  <button
                    type="button"
                    onClick={() => onClaimAddon(card.title, card.defaultCourse)}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#FC1846] hover:text-[#1B3C87] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <span>Unlock Free Access</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </article>
            ))}
          </div>

          {/* Right Arrow */}
          <button
            type="button"
            onClick={stepNext}
            aria-label="Next free career benefit"
            className="w-10 h-10 sm:w-11 sm:h-11 rounded-full flex items-center justify-center text-gray-800 hover:bg-white hover:shadow-xs transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FC1846]"
          >
            <ChevronRight className="w-6 h-6" />
          </button>
        </div>

        {/* Clean Carousel Track Pagination Dots */}
        <div className="mt-5 flex items-center justify-center gap-2" role="tablist" aria-label="Choose benefit track">
          {orderedCards.map((card, idx) => {
            const active = idx === activeIndex;
            return (
              <button
                key={card.id}
                type="button"
                role="tab"
                aria-selected={active}
                aria-label={`View ${card.title}`}
                onClick={() => setActiveIndex(idx)}
                className={`h-2 rounded-full transition-all cursor-pointer ${
                  active ? 'w-6 bg-[#FC1846]' : 'w-2 bg-gray-300 hover:bg-gray-400'
                }`}
              />
            );
          })}
        </div>
      </div>
    </section>
  );
}
