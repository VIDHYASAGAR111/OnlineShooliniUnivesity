import { useState } from 'react';
import { BriefcaseBusiness } from 'lucide-react';

interface ThinkCareerItem {
  title: string;
  description: string;
}

const THINK_CAREER_ITEMS: ThinkCareerItem[] = [
  {
    title: 'Career Sessions',
    description:
      'Interact with industry professional, get invaluable insights on how to succeed in AI Resume and Profile Building.',
  },
  {
    title: 'Resume and Profile Building',
    description:
      'Put your best foot forward when your application is screened by your prospective employer.',
  },
  {
    title: 'AI Interview Coaching prep',
    description:
      "Access to Siqandar-the world's best interview prep coach - to make sure you come out confident for your job interview.",
  },
];

export function ThinkCareerSection() {
  const [imgError, setImgError] = useState(false);

  return (
    <section
      id="think-career"
      aria-labelledby="think-career-heading"
      className="py-12 sm:py-16 lg:py-20 bg-gradient-to-r from-[#FDF1F4] via-[#FFF8FA] to-[#FFFFFF]"
    >
      <div className="max-w-[1260px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          {/* Left Editorial Content Column matching shoolini.online/distance THINK CAREER block */}
          <div className="lg:col-span-6 py-2">
            <p className="font-display text-2xl sm:text-3xl lg:text-[34px] font-extrabold tracking-tight uppercase text-[#F92C2C] leading-none">
              THINK CAREER
            </p>

            <h2
              id="think-career-heading"
              className="font-display text-2xl sm:text-3xl lg:text-[38px] font-extrabold text-[#1E2448] tracking-tight leading-[1.16] mt-3.5 text-balance max-w-xl"
            >
              Get ahead of the curve with our AI-driven FirstU Career Support
            </h2>

            <div className="mt-7 sm:mt-8 space-y-6 max-w-xl">
              {THINK_CAREER_ITEMS.map((item) => (
                <div key={item.title}>
                  <h3 className="font-display text-base sm:text-[17px] font-bold text-[#1E2448] leading-snug">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-sm sm:text-[15.5px] text-[#2B3340] leading-relaxed">
                    {item.description}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Right Student & Desktop Studio Photo Column */}
          <div className="lg:col-span-6 relative min-h-[290px] sm:min-h-[360px] lg:min-h-[430px] rounded-2xl overflow-hidden bg-[#FDF5F7]">
            {!imgError ? (
              <>
                <img
                  src="/src/assets/images/think_career_student_1796042070751.jpg"
                  alt="Shoolini University Online student preparing with FirstU Career Support and Siqandar AI"
                  width={900}
                  height={672}
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className="w-full h-full object-cover object-center"
                />
                {/* Soft left feather blending smoothly into the pale blush canvas */}
                <div
                  aria-hidden="true"
                  className="hidden lg:block absolute inset-y-0 left-0 w-24 bg-gradient-to-r from-[#FFF8FA] via-[#FFF8FA]/65 to-transparent pointer-events-none"
                />
              </>
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-[#FFF1F4] to-white border border-pink-100 rounded-2xl">
                <BriefcaseBusiness className="w-12 h-12 text-[#F92C2C] mb-3" />
                <p className="font-display font-bold text-lg text-[#1E2448]">
                  FirstU AI Career Support &amp; Siqandar
                </p>
                <p className="text-sm text-gray-600 mt-1 max-w-sm">
                  Industry mentorship sessions, AI resume optimization, and smart mock interview
                  coaching for every learner.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
