import { useState } from 'react';
import { Clock, Download, GraduationCap } from 'lucide-react';
import { COURSES, CourseItem } from '../data/universityData';

interface CoursesSectionProps {
  onApplyCourse: (acronym: string) => void;
  onDownloadCourseBrochure: (course: CourseItem) => void;
}

export function CoursesSection({
  onApplyCourse,
  onDownloadCourseBrochure,
}: CoursesSectionProps) {
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  return (
    <section
      id="programme"
      aria-labelledby="courses-heading"
      className="py-12 sm:py-16 lg:py-20 bg-white"
    >
      <div className="max-w-[1220px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-8 sm:mb-12">
          <h2
            id="courses-heading"
            className="font-display text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#111111] tracking-tight"
          >
            Top UG/PG Courses for Shoolini Online University
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-7">
          {COURSES.map((course) => (
            <article
              key={course.id}
              className="bg-white rounded-xl overflow-hidden shadow-[0_6px_26px_rgba(0,0,0,0.06)] border border-gray-100 flex flex-col justify-between transition-transform duration-200 hover:-translate-y-1"
            >
              <div>
                {/* Course Banner Image with Crimson-Pink Overlay */}
                <div className="relative h-40 sm:h-44 bg-[#FC1846] overflow-hidden">
                  {!failedImages[course.id] ? (
                    <img
                      src={course.image}
                      alt={`${course.title} (${course.acronym}) online degree at Shoolini University`}
                      width={720}
                      height={402}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setFailedImages((prev) => ({ ...prev, [course.id]: true }))
                      }
                      className="w-full h-full object-cover object-right"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-end pr-8 bg-gradient-to-br from-[#FC1846] to-[#A01040]">
                      <GraduationCap className="w-16 h-16 text-white/30" />
                    </div>
                  )}

                  {/* Left-to-right gradient matching screenshot */}
                  <div
                    aria-hidden="true"
                    className="absolute inset-0"
                    style={{
                      background:
                        'linear-gradient(90deg, #FC1744 0%, #FB1B62 42%, rgba(251, 27, 98, 0.45) 64%, rgba(251, 27, 98, 0) 84%)',
                    }}
                  />

                  <span className="absolute left-5 sm:left-6 top-1/2 -translate-y-1/2 font-display text-3xl sm:text-[40px] font-extrabold text-white tracking-tight drop-shadow-xs">
                    {course.acronym}
                  </span>
                </div>

                {/* Card Details */}
                <div className="p-5 sm:p-6 pb-4">
                  <h3 className="font-display text-lg font-bold text-[#1A1A1A] leading-snug">
                    {course.title}
                  </h3>

                  <div className="flex items-center gap-1.5 text-sm font-medium text-gray-700 mt-2.5 tabular-nums">
                    <Clock className="w-4 h-4 text-gray-800 shrink-0" aria-hidden="true" />
                    <span>{course.duration}</span>
                  </div>

                  <p className="mt-3 text-sm text-gray-600 leading-relaxed">
                    {course.description}
                  </p>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="px-5 sm:px-6 pb-5 sm:pb-6 pt-2 flex flex-wrap sm:flex-nowrap items-center gap-2.5 sm:gap-3">
                <button
                  type="button"
                  onClick={() => onApplyCourse(course.acronym)}
                  className="shoolini-gradient-btn text-white text-xs sm:text-sm font-semibold px-4 sm:px-5 py-2.5 rounded-md shadow-xs transition-transform active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer flex-1 sm:flex-initial text-center"
                >
                  Apply now
                </button>
                <button
                  type="button"
                  onClick={() => onDownloadCourseBrochure(course)}
                  className="inline-flex items-center justify-center gap-1.5 border border-[#FC1846] text-[#FC1846] hover:bg-[#FFF4F5] text-xs sm:text-sm font-medium px-3.5 sm:px-4 py-2.5 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer flex-1 sm:flex-initial"
                >
                  <span>Download Brochure</span>
                  <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
                </button>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
