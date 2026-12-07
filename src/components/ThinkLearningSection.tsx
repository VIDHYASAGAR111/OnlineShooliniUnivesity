import { useState } from 'react';
import { ArrowRight, GraduationCap } from 'lucide-react';

interface ThinkLearningSectionProps {
  onSelectCourseExplore: () => void;
  onOpenApplyModal: () => void;
}

type FeatureKey = 'career' | 'faculty' | 'platform' | 'global';

interface ThinkLearningFeature {
  key: FeatureKey;
  title: string;
  detail: string;
  actionLabel: string;
}

const THINK_LEARNING_FEATURES: ThinkLearningFeature[] = [
  {
    key: 'career',
    title: 'CAREER FOCUSED LEARNING',
    detail:
      'Industry-aligned curriculum, Pay After Placement option, and AI-assisted interview readiness built around real employer expectations.',
    actionLabel: 'Explore Career Outcomes',
  },
  {
    key: 'faculty',
    title: 'TOP FACULTY & MENTORS',
    detail:
      'Learn directly from IIT, IIM, and Stanford-educated academic leaders alongside dedicated corporate mentors.',
    actionLabel: 'Meet Program Mentors',
  },
  {
    key: 'platform',
    title: 'BEST LEARNING PLATFORM',
    detail:
      '24/7 AI-enabled LMS with live weekend sessions, HD recorded lectures, digital library access, and mobile-friendly study tools.',
    actionLabel: 'Request Demo Access',
  },
  {
    key: 'global',
    title: 'GLOBAL OPPORTUNITIES',
    detail:
      'UGC-entitled and NAAC A+ accredited credentials paired with Shoolini Global Gateway pathways to international universities.',
    actionLabel: 'Explore Global Pathways',
  },
];

function CoralFeatureSvg({ icon }: { icon: FeatureKey }) {
  const stroke = '#FA3D63';
  switch (icon) {
    case 'career':
      return (
        <svg viewBox="0 0 48 48" fill="none" className="w-11 h-11 shrink-0" aria-hidden="true">
          <circle cx="24" cy="11.5" r="7.5" stroke={stroke} strokeWidth="1.7" />
          <path
            d="M20.5 11.5L23 14L27.8 9.2"
            stroke={stroke}
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M17.5 17.5C17.5 21 20.4 23.8 24 23.8C27.6 23.8 30.5 21 30.5 17.5"
            stroke={stroke}
            strokeWidth="1.7"
          />
          <path
            d="M12.5 41V31.5C12.5 27.6 15.6 25 19.8 25H28.2C32.4 25 35.5 27.6 35.5 31.5V41"
            stroke={stroke}
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <path d="M24 25L22.2 35L24 38.5L25.8 35L24 25Z" stroke={stroke} strokeWidth="1.4" />
          <line x1="17" y1="32" x2="17" y2="41" stroke={stroke} strokeWidth="1.4" />
          <line x1="31" y1="32" x2="31" y2="41" stroke={stroke} strokeWidth="1.4" />
        </svg>
      );
    case 'faculty':
      return (
        <svg viewBox="0 0 48 48" fill="none" className="w-11 h-11 shrink-0" aria-hidden="true">
          <circle cx="24" cy="11" r="3.2" stroke={stroke} strokeWidth="1.7" />
          <path
            d="M18.5 21.5C18.5 18 20.8 16 24 16C27.2 16 29.5 18 29.5 21.5"
            stroke={stroke}
            strokeWidth="1.7"
            strokeLinecap="round"
          />
          <path d="M16 22H32L30.5 27H17.5L16 22Z" stroke={stroke} strokeWidth="1.6" strokeLinejoin="round" />
          <circle cx="14" cy="32.5" r="2.6" stroke={stroke} strokeWidth="1.6" />
          <path d="M9.5 40C9.5 37.5 11.4 36 14 36C16.6 36 18.5 37.5 18.5 40" stroke={stroke} strokeWidth="1.6" />
          <circle cx="24" cy="32.5" r="2.6" stroke={stroke} strokeWidth="1.6" />
          <path d="M19.5 40C19.5 37.5 21.4 36 24 36C26.6 36 28.5 37.5 28.5 40" stroke={stroke} strokeWidth="1.6" />
          <circle cx="34" cy="32.5" r="2.6" stroke={stroke} strokeWidth="1.6" />
          <path d="M29.5 40C29.5 37.5 31.4 36 34 36C36.6 36 38.5 37.5 38.5 40" stroke={stroke} strokeWidth="1.6" />
        </svg>
      );
    case 'platform':
      return (
        <svg viewBox="0 0 48 48" fill="none" className="w-11 h-11 shrink-0" aria-hidden="true">
          <rect x="8" y="10" width="32" height="21" rx="2.5" stroke={stroke} strokeWidth="1.7" />
          <rect x="11" y="13" width="26" height="15" rx="1" stroke={stroke} strokeWidth="1.3" />
          <circle cx="24" cy="18.2" r="2.6" stroke={stroke} strokeWidth="1.5" />
          <path
            d="M19.2 26.2C19.2 23.6 21.2 22 24 22C26.8 22 28.8 23.6 28.8 26.2"
            stroke={stroke}
            strokeWidth="1.5"
          />
          <path d="M5 31H43L40.5 36.5H7.5L5 31Z" stroke={stroke} strokeWidth="1.7" strokeLinejoin="round" />
          <line x1="20" y1="33.8" x2="28" y2="33.8" stroke={stroke} strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      );
    case 'global':
    default:
      return (
        <svg viewBox="0 0 48 48" fill="none" className="w-11 h-11 shrink-0" aria-hidden="true">
          <circle cx="24" cy="25" r="15" stroke={stroke} strokeWidth="1.7" />
          <ellipse cx="24" cy="25" rx="7.5" ry="15" stroke={stroke} strokeWidth="1.4" />
          <line x1="9" y1="25" x2="39" y2="25" stroke={stroke} strokeWidth="1.4" />
          <path d="M11.5 18H36.5" stroke={stroke} strokeWidth="1.3" />
          <path d="M11.5 32H36.5" stroke={stroke} strokeWidth="1.3" />
          <path
            d="M21.5 9.5C21.5 6.8 23.6 4.8 26.2 4.8C28.8 4.8 30.9 6.8 30.9 9.5C30.9 13 26.2 17.5 26.2 17.5C26.2 17.5 21.5 13 21.5 9.5Z"
            fill="#FFFFFF"
            stroke={stroke}
            strokeWidth="1.6"
          />
          <circle cx="26.2" cy="9.4" r="1.7" fill={stroke} />
        </svg>
      );
  }
}

export function ThinkLearningSection({
  onSelectCourseExplore,
  onOpenApplyModal,
}: ThinkLearningSectionProps) {
  const [activeKey, setActiveKey] = useState<FeatureKey | null>(null);
  const [imgError, setImgError] = useState(false);

  const activeFeature = THINK_LEARNING_FEATURES.find((f) => f.key === activeKey) || null;

  return (
    <section
      id="think-learning"
      aria-labelledby="think-learning-heading"
      className="py-12 sm:py-16 lg:py-20 bg-gradient-to-r from-[#FDF2F5] via-[#FFF9FA] to-white"
    >
      <div className="max-w-[1260px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          {/* Left Content Column */}
          <div className="lg:col-span-6 flex flex-col justify-center py-2">
            <h2
              id="think-learning-heading"
              className="font-display text-3xl sm:text-4xl lg:text-[46px] font-black tracking-tight leading-none uppercase bg-gradient-to-r from-[#FC183B] via-[#FC2164] to-[#F43FA2] bg-clip-text text-transparent text-balance"
            >
              THINK LEARNING
            </h2>

            <p className="font-serif text-lg sm:text-xl lg:text-[23px] font-extrabold text-[#111827] tracking-tight mt-3 leading-snug uppercase text-balance">
              CHOOSE YOUR ONLINE DEGREE PROGRAM
            </p>

            <p className="text-[15px] sm:text-base text-[#2B3340] mt-3.5 leading-relaxed">
              Here&apos;s what you can expect from our online programs
            </p>

            {/* 2x2 Coral Icon + Bold Label Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-7 gap-y-7 mt-8">
              {THINK_LEARNING_FEATURES.map((item) => {
                const isActive = activeKey === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setActiveKey(isActive ? null : item.key)}
                    aria-pressed={isActive}
                    className={`group flex items-center gap-3.5 text-left rounded-xl p-2 -m-2 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FC1846] ${
                      isActive ? 'bg-white/90 shadow-2xs' : 'hover:bg-white/70'
                    }`}
                  >
                    <CoralFeatureSvg icon={item.key} />
                    <span className="font-display text-[13.5px] sm:text-[14.5px] font-extrabold text-[#111827] tracking-tight leading-snug group-hover:text-[#FC1846] transition-colors">
                      {item.title}
                    </span>
                  </button>
                );
              })}
            </div>

            {activeFeature ? (
              <div className="mt-6 rounded-xl bg-white border border-pink-100 p-4 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-xs sm:text-sm text-gray-700 leading-relaxed max-w-md">
                  {activeFeature.detail}
                </p>
                <button
                  type="button"
                  onClick={
                    activeFeature.key === 'career' ? onSelectCourseExplore : onOpenApplyModal
                  }
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#FC1846] hover:text-[#1B3C87] cursor-pointer whitespace-nowrap shrink-0"
                >
                  <span>{activeFeature.actionLabel}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={onSelectCourseExplore}
                  className="bg-[#FC1846] hover:bg-[#DC123C] text-white font-semibold text-sm px-6 py-3 rounded-lg shadow-xs transition-colors inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <span>Explore Online Programs</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={onOpenApplyModal}
                  className="text-sm font-semibold text-[#1B3C87] hover:text-[#FC1846] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  Speak to an Advisor
                </button>
              </div>
            )}
          </div>

          {/* Right Editorial Student Photo Column */}
          <div className="lg:col-span-6 relative min-h-[300px] sm:min-h-[360px] lg:min-h-[420px] rounded-2xl overflow-hidden bg-[#FFF6F8]">
            {!imgError ? (
              <>
                <img
                  src="/src/assets/images/think_learning_student_1795979672731.jpg"
                  alt="Shoolini University Online student studying on laptop with headphones"
                  width={900}
                  height={672}
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className="w-full h-full object-cover object-center"
                />
                {/* Soft left feather blending smoothly into the blush/white canvas */}
                <div
                  aria-hidden="true"
                  className="hidden lg:block absolute inset-y-0 left-0 w-24 bg-gradient-to-r from-[#FFF9FA] via-[#FFF9FA]/60 to-transparent pointer-events-none"
                />
              </>
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-[#FFF1F4] to-white border border-pink-100 rounded-2xl">
                <GraduationCap className="w-12 h-12 text-[#FC1846] mb-3" />
                <p className="font-display font-bold text-lg text-gray-900">
                  Shoolini University Online Learning Hub
                </p>
                <p className="text-sm text-gray-600 mt-1 max-w-sm">
                  Live interactive classes, recorded HD lectures, and 24/7 digital mentorship.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
