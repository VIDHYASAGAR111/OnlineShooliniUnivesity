import { useState } from 'react';
import { Download, GraduationCap } from 'lucide-react';
import { GlobalAdmissionForm } from './GlobalAdmissionForm';

interface HeroSectionProps {
  selectedCourse: string;
  onCourseChange: (course: string) => void;
  onDownloadBrochure: () => void;
  onFormSubmitted: () => void;
}

export function HeroSection({
  selectedCourse,
  onCourseChange,
  onDownloadBrochure,
  onFormSubmitted,
}: HeroSectionProps) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <section
      id="top"
      className="bg-[#FFF4F5] pt-2 sm:pt-3 pb-5 lg:pb-0 overflow-hidden"
    >
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-12 lg:grid-cols-[4.3fr_3.8fr_3.9fr] gap-5 lg:gap-3 xl:gap-4 items-center lg:items-end">
          {/* Left Hero Copy */}
          <div className="md:col-span-6 lg:col-span-1 pb-1 lg:pb-5 xl:pb-6 z-10">
            <div className="flex items-end justify-between gap-3 md:block">
              <div className="flex-1 min-w-0">
                <p className="text-xs sm:text-[15px] font-medium text-[#2A2A2A] mb-1">
                  #ThinkSuccessWithShoolini
                </p>

                <h1 className="font-display text-[1.7rem] sm:text-[2.2rem] xl:text-[2.65rem] font-extrabold leading-[1.1] tracking-tight text-[#FF1C6B] [text-wrap:balance]">
                  Shoolini University
                  <br />
                  Online Degree Programs
                </h1>

                <p className="mt-1.5 text-xs sm:text-base font-bold text-[#2B2B2B]">
                  Learn with purpose. Grow with confidence.
                </p>
              </div>

              {/* Compact Graduate Portrait on Mobile (< md) */}
              <div className="md:hidden shrink-0 w-28 sm:w-36 self-end overflow-hidden">
                {!imgFailed && (
                  <picture>
                    <source
                      srcSet="/src/assets/images/hero_graduate_student_1795620420366.webp"
                      type="image/webp"
                    />
                    <img
                      src="/src/assets/images/hero_graduate_student_1795620420366.jpg"
                      alt="Shoolini University Online graduate"
                      width={720}
                      height={964}
                      decoding="async"
                      referrerPolicy="no-referrer"
                      onError={() => setImgFailed(true)}
                      className="w-full h-auto object-contain object-bottom mix-blend-multiply select-none scale-[1.08] origin-bottom"
                    />
                  </picture>
                )}
              </div>
            </div>

            <div className="mt-3 bg-[#FC1846] text-white font-bold text-[15px] sm:text-[17px] lg:text-[17px] xl:text-[18px] leading-snug rounded-lg px-4 sm:px-5 py-2.5 sm:py-3 text-center shadow-sm md:max-w-[430px]">
              Up to 30% scholarship available in online degree programs.
            </div>

            <p className="mt-3 font-display text-[14px] sm:text-[17px] xl:text-[18px] font-extrabold tracking-wide text-[#424242] text-center md:text-left">
              MBA | MCA | MA | BCOM | BBA | BCA
            </p>

            <div className="mt-3.5 flex justify-center md:justify-start">
              <button
                type="button"
                onClick={onDownloadBrochure}
                className="shoolini-gradient-btn text-white font-semibold text-sm sm:text-base px-6 py-2.5 sm:py-3 rounded-lg inline-flex items-center gap-2 shadow-md transition-transform active:scale-[0.98] cursor-pointer whitespace-nowrap"
              >
                <span>Download Brochure</span>
                <Download className="w-4 h-4 sm:w-5 sm:h-5" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Center Graduate Portrait (Desktop lg+) */}
          <div className="hidden lg:flex lg:col-span-1 self-stretch justify-center items-end">
            {!imgFailed ? (
              <picture>
                <source
                  srcSet="/src/assets/images/hero_graduate_student_1795620420366.webp"
                  type="image/webp"
                />
                <img
                  src="/src/assets/images/hero_graduate_student_1795620420366.jpg"
                  alt="Shoolini University Online graduate in academic gown holding degree scroll"
                  width={720}
                  height={964}
                  fetchPriority="high"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="w-[320px] xl:w-[348px] max-w-none h-auto object-contain object-bottom mix-blend-multiply select-none"
                />
              </picture>
            ) : (
              <div className="w-60 h-72 rounded-t-2xl bg-[#FFE3E7] flex flex-col items-center justify-center text-[#FC1846] p-6 text-center">
                <GraduationCap className="w-16 h-16 mb-2" />
                <span className="font-display font-bold text-sm">
                  Shoolini University Graduates
                </span>
              </div>
            )}
          </div>

          {/* Right Consultation Card (Single Reusable Admission Form) */}
          <div className="md:col-span-6 lg:col-span-1 pb-1 lg:pb-5 z-10">
            <div
              id="consultation-form"
              className="bg-white rounded-2xl shadow-[0_12px_36px_rgba(0,0,0,0.08)] p-4 sm:p-5 w-full max-w-[420px] mx-auto lg:ml-auto"
            >
              <h2 className="font-display text-center text-[19px] sm:text-[20px] font-extrabold text-[#FF1C7E]">
                Cost Free Consultation
              </h2>
              <p className="text-center text-xs font-medium text-gray-600 mt-0.5 mb-2.5">
                From Higher Experience Counselor
              </p>

              <GlobalAdmissionForm
                idPrefix="hero-adm"
                source="hero"
                compact
                selectedCourse={selectedCourse}
                onCourseChange={onCourseChange}
                sourceContext={{
                  sourceType: 'landing_page',
                  sourcePage: '/shoolini-university-online',
                  formName: 'Hero Cost Free Consultation Form',
                }}
                onSubmitted={() => onFormSubmitted()}
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
