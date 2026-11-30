export function ApprovalsSection() {
  return (
    <section id="approvals" aria-labelledby="approvals-heading" className="w-full">
      <div className="flex flex-col lg:flex-row w-full">
        {/* Left Dark Navy Block */}
        <div className="lg:w-[41%] bg-[#020B26] text-white px-6 sm:px-12 lg:px-16 py-10 sm:py-12 lg:py-16 flex flex-col justify-center">
          <h2
            id="approvals-heading"
            className="font-display text-[1.65rem] sm:text-[2.1rem] lg:text-[2.25rem] font-extrabold leading-[1.18] tracking-tight"
          >
            Ranking of <span className="text-[#FC1C49]">Excellence</span>
            <br />
            <span className="text-[#FF1E90]">in Shoolini University</span>
            <br />
            <span className="text-[#FF1E90]">Online</span>
          </h2>
          <p className="mt-3 sm:mt-4 text-sm sm:text-[15px] text-gray-200 leading-relaxed max-w-md">
            Shoolini University Online is recognised for its strong academic record.
          </p>
        </div>

        {/* Right Blush Accreditation & Ranking Badges Grid */}
        <div className="lg:w-[59%] bg-[#FFF8F8] px-4 sm:px-10 lg:px-14 py-10 sm:py-12 lg:py-14">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 sm:gap-x-6 gap-y-8 sm:gap-y-10 max-w-4xl mx-auto">
            {/* 1. NAAC Grade A+ */}
            <div className="flex flex-col items-start min-w-0">
              <div className="h-12 sm:h-14 flex items-center mb-2">
                <svg
                  viewBox="0 0 128 48"
                  fill="none"
                  aria-hidden="true"
                  className="w-[110px] sm:w-[128px] h-auto max-w-full"
                >
                  <text x="0" y="18" fill="#525252" fontSize="15" fontWeight="800" fontFamily="sans-serif">
                    NAAC
                  </text>
                  <text x="0" y="34" fill="#1F2937" fontSize="14" fontWeight="800" fontFamily="sans-serif">
                    GRADE
                  </text>
                  <text x="53" y="36" fill="#E31E24" fontSize="34" fontWeight="900" fontFamily="sans-serif">
                    A+
                  </text>
                  <text x="0" y="45" fill="#6B7280" fontSize="7" fontWeight="600" fontFamily="sans-serif">
                    Accredited University
                  </text>
                </svg>
              </div>
              <p className="text-xs sm:text-[13px] font-extrabold leading-tight text-[#FC1846]">
                ACCREDITED
              </p>
              <p className="text-xs sm:text-[13px] font-extrabold leading-tight text-[#111111]">
                WITH A+ GRADE
              </p>
            </div>

            {/* 2. UGC Entitled */}
            <div className="flex flex-col items-start min-w-0">
              <div className="h-12 sm:h-14 flex items-center mb-2">
                <svg
                  viewBox="0 0 58 54"
                  fill="none"
                  aria-hidden="true"
                  className="w-[50px] sm:w-[58px] h-auto"
                >
                  <circle cx="29" cy="24" r="20" stroke="#7A183B" strokeWidth="2.2" />
                  <circle cx="29" cy="24" r="14" stroke="#7A183B" strokeWidth="1.2" strokeDasharray="2 2" />
                  <path d="M29 9V39M14 24H44M19 14L39 34M39 14L19 34" stroke="#7A183B" strokeWidth="1.4" />
                  <circle cx="29" cy="24" r="5" fill="#7A183B" />
                  <text x="29" y="51" textAnchor="middle" fill="#7A183B" fontSize="7" fontWeight="700" fontFamily="sans-serif">
                    ज्ञान-विज्ञान विमुक्तये
                  </text>
                </svg>
              </div>
              <p className="text-xs sm:text-[13px] font-extrabold leading-tight text-[#FC1846]">
                UGC ENTITLED
              </p>
              <p className="text-xs sm:text-[13px] font-extrabold leading-tight text-[#111111]">
                ONLINE DEGREE
              </p>
            </div>

            {/* 3. NIRF Rankings */}
            <div className="flex flex-col items-start min-w-0">
              <div className="h-12 sm:h-14 flex items-center mb-2">
                <svg
                  viewBox="0 0 136 44"
                  fill="none"
                  aria-hidden="true"
                  className="w-[115px] sm:w-[136px] h-auto max-w-full"
                >
                  <path d="M4 33C16 25 28 28 36 33C44 28 56 25 68 33" stroke="#7A183B" strokeWidth="3.5" strokeLinecap="round" />
                  <text x="4" y="24" fill="#0F2C6B" fontSize="24" fontWeight="900" fontFamily="sans-serif">
                    nirf
                  </text>
                  <text x="58" y="16" fill="#0F2C6B" fontSize="8.5" fontWeight="800" fontFamily="sans-serif">
                    INDIA
                  </text>
                  <text x="58" y="26" fill="#0F2C6B" fontSize="8.5" fontWeight="800" fontFamily="sans-serif">
                    RANKINGS
                  </text>
                </svg>
              </div>
              <p className="text-xs sm:text-[13px] font-extrabold leading-tight text-[#FC1846] tabular-nums">
                #70 IN INDIA
              </p>
              <p className="text-xs sm:text-[13px] font-extrabold leading-tight text-[#111111]">
                NIRF RANKINGS
              </p>
            </div>

            {/* 4. THE Impact Rankings */}
            <div className="flex flex-col items-start min-w-0">
              <div className="h-12 sm:h-14 flex items-center mb-2">
                <svg
                  viewBox="0 0 130 48"
                  fill="none"
                  aria-hidden="true"
                  className="w-[112px] sm:w-[130px] h-auto max-w-full"
                >
                  <text x="0" y="29" fill="#E31E24" fontSize="30" fontWeight="900" fontFamily="sans-serif">
                    THE
                  </text>
                  <rect x="60" y="6" width="54" height="8" fill="#1F2937" />
                  <rect x="60" y="15" width="60" height="8" fill="#374151" />
                  <rect x="60" y="24" width="66" height="6" fill="#111827" />
                  <text x="63" y="12.5" fill="#FFFFFF" fontSize="6" fontWeight="700" fontFamily="sans-serif">
                    IMPACT
                  </text>
                  <text x="63" y="21.5" fill="#FFFFFF" fontSize="6" fontWeight="700" fontFamily="sans-serif">
                    RANKINGS
                  </text>
                  <rect x="60" y="31" width="6" height="5" fill="#E5243B" />
                  <rect x="66" y="31" width="6" height="5" fill="#DDA63A" />
                  <rect x="72" y="31" width="6" height="5" fill="#4C9F38" />
                  <rect x="78" y="31" width="6" height="5" fill="#C5192D" />
                  <rect x="84" y="31" width="6" height="5" fill="#26BDE2" />
                  <rect x="90" y="31" width="6" height="5" fill="#FCC30B" />
                  <rect x="96" y="31" width="6" height="5" fill="#A21942" />
                  <rect x="102" y="31" width="6" height="5" fill="#FD6925" />
                  <rect x="108" y="31" width="6" height="5" fill="#DD1367" />
                  <rect x="114" y="31" width="6" height="5" fill="#19486A" />
                  <text x="0" y="42" fill="#E31E24" fontSize="7" fontWeight="700" fontFamily="sans-serif">
                    2022 TOP 200
                  </text>
                </svg>
              </div>
              <p className="text-xs sm:text-[13px] font-extrabold leading-tight text-[#FC1846]">
                TOP 200
              </p>
              <p className="text-xs sm:text-[13px] font-extrabold leading-tight text-[#111111]">
                UNIVERSITIES IN THE WORLD
              </p>
            </div>

            {/* 5. THE World University Rankings */}
            <div className="flex flex-col items-start min-w-0">
              <div className="h-12 sm:h-14 flex items-center mb-2">
                <div className="flex items-center gap-1.5 sm:gap-2 bg-white border border-gray-200 px-2 sm:px-2.5 py-1 sm:py-1.5 rounded-sm shadow-2xs">
                  <span className="bg-[#EC1651] text-white font-display font-black text-sm sm:text-base px-1.5 py-1 rounded-sm leading-none">
                    THE
                  </span>
                  <span className="text-[8.5px] sm:text-[9.5px] font-bold leading-[1.15] text-gray-900">
                    World
                    <br />
                    University
                    <br />
                    Rankings
                  </span>
                </div>
              </div>
              <p className="text-xs sm:text-[13px] font-extrabold leading-tight text-[#FC1846] tabular-nums">
                #2 IN INDIA
              </p>
              <p className="text-xs sm:text-[13px] font-extrabold leading-tight text-[#111111]">
                IN ENGINEERING
              </p>
            </div>

            {/* 6. QS World University Rankings */}
            <div className="flex flex-col items-start min-w-0">
              <div className="h-12 sm:h-14 flex items-center mb-2">
                <svg
                  viewBox="0 0 132 42"
                  fill="none"
                  aria-hidden="true"
                  className="w-[112px] sm:w-[132px] h-auto max-w-full"
                >
                  <rect x="0" y="6" width="38" height="28" rx="2" fill="#F2A900" />
                  <text x="19" y="26" textAnchor="middle" fill="#FFFFFF" fontSize="16" fontWeight="900" fontFamily="sans-serif">
                    QS
                  </text>
                  <rect x="42" y="6" width="76" height="7" fill="#F2A900" />
                  <text x="44" y="12" fill="#1F2937" fontSize="6" fontWeight="800" fontFamily="sans-serif">
                    WORLD
                  </text>
                  <text x="42" y="23" fill="#1F2937" fontSize="7.5" fontWeight="800" fontFamily="sans-serif">
                    UNIVERSITY
                  </text>
                  <rect x="42" y="26" width="76" height="8" fill="#F2A900" />
                  <text x="44" y="32.5" fill="#1F2937" fontSize="6.5" fontWeight="800" fontFamily="sans-serif">
                    RANKINGS
                  </text>
                </svg>
              </div>
              <p className="text-xs sm:text-[13px] font-extrabold leading-tight text-[#FC1846] tabular-nums">
                #1 IN INDIA FOR
              </p>
              <p className="text-xs sm:text-[13px] font-extrabold leading-tight text-[#111111]">
                CITATIONS QS RANKINGS
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
