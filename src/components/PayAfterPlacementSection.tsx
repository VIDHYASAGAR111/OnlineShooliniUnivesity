import { useState } from 'react';
import { Megaphone, UserRound } from 'lucide-react';

export function PayAfterPlacementSection() {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <section
      id="about"
      aria-labelledby="pap-heading"
      className="bg-[#FFF7F7] py-12 sm:py-16 lg:py-20 overflow-hidden"
    >
      <div className="max-w-[1220px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Left Copy & How It Works Box */}
          <div className="md:col-span-6">
            <h2
              id="pap-heading"
              className="font-display text-2xl sm:text-[32px] lg:text-[34px] font-extrabold leading-[1.15] tracking-tight"
            >
              <span className="text-[#FC1C49] block">Shoolini Online</span>
              <span className="text-[#FF1E7A] block mt-0.5">JEETO CAREER KI RACE</span>
            </h2>

            <div className="mt-4 sm:mt-5 space-y-4 text-sm sm:text-[15px] text-gray-800 leading-[1.7]">
              <p>
                Shoolini University Online is a leader in outcome-based education, offering flexible
                online degrees that align with today&apos;s industry needs. Recognised by UGC and
                NAAC, and compliant with AICTE, DEC, and NBA standards, online Shoolini University
                ensures academic quality and career relevance. These programs are designed to empower
                learners with job-ready skills, allowing them to study from anywhere and prepare for
                high-growth roles across sectors.
              </p>

              <p>
                What makes Shoolini University Online stand out is its unique Pay After Placement
                model—India&apos;s first of its kind. You only pay after securing a job or being
                selected for further studies. This approach puts your success at the centre,
                ensuring your investment results in real, measurable outcomes.
              </p>
            </div>

            <div className="mt-6 border border-[#111111] bg-white/60 p-4 sm:p-6">
              <p className="font-display font-bold text-base sm:text-lg text-[#111111]">
                Here&apos;s how it works:
              </p>
              <p className="font-bold text-sm sm:text-[15px] text-[#111111] mt-1 tabular-nums">
                Pay 70% upfront and the remaining 30% after placement.
              </p>
              <div className="flex items-center gap-2 mt-3 text-sm text-gray-800">
                <UserRound className="w-4 h-4 text-[#111111] shrink-0" aria-hidden="true" />
                <span>Pay-After-Placement</span>
              </div>
            </div>
          </div>

          {/* Right Framed Student Image + Curved Ribbon */}
          <div className="md:col-span-6 flex justify-center">
            <div className="relative w-full max-w-[360px] sm:max-w-[440px] pr-6 sm:pr-10 pt-3 sm:pt-4">
              <div className="relative rounded-[24px] sm:rounded-[28px] border-[4px] sm:border-[5px] border-[#FC1846] bg-[#FFF7F7] overflow-hidden aspect-square flex items-end justify-center">
                {!imgFailed ? (
                  <img
                    src="/src/assets/images/pap_megaphone_student_1795620421130.jpg"
                    alt="Shoolini Online student announcing Pay After Placement program with megaphone"
                    width={760}
                    height={760}
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    onError={() => setImgFailed(true)}
                    className="w-full h-full object-cover object-top mix-blend-multiply"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center text-[#FC1846] p-8 text-center">
                    <Megaphone className="w-16 h-16 mb-3" />
                    <span className="font-display font-bold text-lg">Pay After Placement</span>
                  </div>
                )}
              </div>

              {/* Curved Pink-to-Red Arc Ribbon Badge */}
              <svg
                viewBox="0 0 180 340"
                className="absolute right-0 top-6 sm:top-10 w-[112px] sm:w-[155px] h-auto pointer-events-none select-none drop-shadow-md"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient id="papArcGrad" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#FF1ED8" />
                    <stop offset="50%" stopColor="#FF1B6B" />
                    <stop offset="100%" stopColor="#FC1846" />
                  </linearGradient>
                  <path id="papTextPath" d="M 30 34 A 115 135 0 0 1 56 300" />
                </defs>
                <path
                  d="M 30 34 A 115 135 0 0 1 56 300"
                  fill="none"
                  stroke="url(#papArcGrad)"
                  strokeWidth="44"
                  strokeLinecap="round"
                />
                <text
                  fill="#FFFFFF"
                  fontSize="20"
                  fontWeight="800"
                  fontFamily="Plus Jakarta Sans, sans-serif"
                  dy="6"
                >
                  <textPath href="#papTextPath" startOffset="50%" textAnchor="middle">
                    &ldquo;Pay After Placement&rdquo;
                  </textPath>
                </text>
              </svg>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
