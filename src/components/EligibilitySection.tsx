interface EligibilitySectionProps {
  onGetGuidance: () => void;
}

const ELIGIBILITY_ROWS = [
  {
    course: 'B.A., B.Com., B.Sc., BBA, BCA',
    criteria: '10+2 from a recognised education board',
  },
  {
    course: 'M.A.',
    criteria: "Bachelor's degree in relevant field from a recognised institution",
  },
  {
    course: 'M.Com.',
    criteria: "Bachelor's in Commerce or equivalent qualification",
  },
  {
    course: 'M.Sc.',
    criteria: "Bachelor's in Science or relevant stream from a recognised university",
  },
  {
    course: 'MBA',
    criteria: 'UG degree with at least 50% marks in aggregate',
  },
  {
    course: 'MCA',
    criteria: "Bachelor's in Computer Science/IT or related field with 50% aggregate marks",
  },
];

export function EligibilitySection({ onGetGuidance }: EligibilitySectionProps) {
  return (
    <section
      id="eligibility"
      aria-labelledby="eligibility-heading"
      className="bg-[#FFF6F3] py-12 sm:py-16 lg:py-20"
    >
      <div className="max-w-[1220px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-6 lg:gap-12 items-center">
          {/* Left: Eligibility Table & CTA */}
          <div className="md:col-span-7">
            <h2
              id="eligibility-heading"
              className="font-display text-2xl sm:text-[32px] font-extrabold text-[#111111] tracking-tight mb-5 sm:mb-6"
            >
              Eligibility for Shoolini University Online Programs
            </h2>

            <div className="overflow-x-auto bg-white border border-gray-200 rounded-sm shadow-2xs">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#D9EEFA] text-[#111111]">
                    <th
                      scope="col"
                      className="px-3 py-2.5 sm:px-4 sm:py-3 text-[11px] sm:text-sm font-extrabold uppercase tracking-wide border-b border-r border-gray-200 w-[34%]"
                    >
                      Course
                    </th>
                    <th
                      scope="col"
                      className="px-3 py-2.5 sm:px-4 sm:py-3 text-[11px] sm:text-sm font-extrabold uppercase tracking-wide border-b border-gray-200"
                    >
                      Eligibility Criteria
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {ELIGIBILITY_ROWS.map((row, idx) => (
                    <tr
                      key={row.course}
                      className={idx % 2 === 0 ? 'bg-[#F8F9FA]' : 'bg-white'}
                    >
                      <td className="px-3 py-2.5 sm:px-4 sm:py-3 text-xs sm:text-sm font-semibold text-[#1F2937] border-b border-r border-gray-200">
                        {row.course}
                      </td>
                      <td className="px-3 py-2.5 sm:px-4 sm:py-3 text-xs sm:text-sm text-gray-800 border-b border-gray-200 leading-relaxed">
                        {row.criteria}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-6 sm:mt-7 flex justify-center md:justify-start lg:justify-center">
              <button
                type="button"
                onClick={onGetGuidance}
                className="bg-[#FF2359] hover:bg-[#E7194D] text-white font-semibold text-sm sm:text-base px-7 sm:px-8 py-3 rounded-md shadow-sm transition-colors cursor-pointer"
              >
                Get Free Guidance
              </button>
            </div>
          </div>

          {/* Right: Sample Shoolini University Degree Certificate */}
          <div className="md:col-span-5 flex justify-center">
            <figure
              aria-label="Sample UGC-Entitled Online MBA Degree Certificate from Shoolini University Solan"
              className="relative bg-white w-full max-w-[330px] sm:max-w-[360px] p-5 sm:p-7 shadow-[0_10px_32px_rgba(0,0,0,0.08)] border border-gray-100 select-none overflow-hidden"
            >
              {/* Serial code header */}
              <div className="flex justify-between text-[7px] font-mono text-gray-400 mb-3">
                <span>SLN-SOLAN-REG</span>
                <span>UGC-ENTITLED-DEG</span>
              </div>

              {/* Diagonal SAMPLE watermark */}
              <div
                aria-hidden="true"
                className="absolute inset-0 flex items-center justify-center pointer-events-none"
              >
                <span className="font-display font-extrabold text-[42px] sm:text-[58px] tracking-widest text-gray-300/45 -rotate-45">
                  SAMPLE
                </span>
              </div>

              <div className="relative z-10 text-center">
                {/* Mini Shoolini DNA Crest */}
                <div className="inline-flex items-center gap-1.5 justify-center">
                  <svg width="22" height="30" viewBox="0 0 42 58" fill="none" aria-hidden="true">
                    <path
                      d="M11 5C11 12 31 15 31 23C31 31 11 34 11 42C11 49 27 52 29 55"
                      stroke="#A91D3A"
                      strokeWidth="3.5"
                      strokeLinecap="round"
                    />
                    <path
                      d="M29 5C29 12 9 15 9 23C9 31 29 34 29 42C29 49 13 52 11 55"
                      stroke="#334155"
                      strokeWidth="3.5"
                      strokeLinecap="round"
                    />
                  </svg>
                  <div className="text-left leading-none">
                    <span className="block font-display font-bold text-[#A91D3A] text-base">
                      Shoolini
                    </span>
                    <span className="block font-display font-bold text-[#A91D3A] text-base -mt-0.5">
                      University
                    </span>
                  </div>
                </div>

                <p className="mt-3 font-serif italic font-bold text-[#A91D3A] text-base sm:text-lg">
                  Master of Business Administration
                </p>

                <div className="mt-3 space-y-1 text-[10px] italic text-gray-800 leading-snug">
                  <p>Certified that ********</p>
                  <p>son / daughter of Shri ******** and Smt. ********</p>
                  <p className="font-semibold">
                    Shoolini University, Solan, has obtained the degree in
                  </p>
                  <p className="text-gray-500">Master of Business Administration</p>
                  <p>having passed the examination for the said degree</p>
                  <p className="font-semibold">
                    with Overall Grade Point Average 7.10/10.
                  </p>
                </div>

                <p className="mt-4 text-xs font-bold text-[#A91D3A]">
                  मास्टर ऑफ बिज़नेस एडमिनिस्ट्रेशन
                </p>

                <div className="mt-2 space-y-1 text-[9.5px] text-gray-800 leading-snug">
                  <p>प्रमाणित किया जाता है कि ********</p>
                  <p>पुत्र/पुत्री श्री ******** एवम् श्रीमती ********</p>
                  <p>ने शूलिनी विश्वविद्यालय, सोलन</p>
                  <p>में आयोजित परीक्षा में ओवर आल ग्रेड प्वाइंट एवरेज 7.10 / 10 के साथ</p>
                  <p>डिग्री प्राप्त की है।</p>
                </div>

                <div className="mt-7 sm:mt-10 pt-3 flex items-center justify-between text-[9px] font-bold italic text-gray-800 border-t border-gray-100">
                  <span>Registrar</span>
                  <span>Vice-Chancellor</span>
                  <span>Chancellor</span>
                </div>
              </div>
            </figure>
          </div>
        </div>
      </div>
    </section>
  );
}
