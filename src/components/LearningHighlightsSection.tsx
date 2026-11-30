import { LEARNING_HIGHLIGHTS } from '../data/universityData';

export function LearningHighlightsSection() {
  return (
    <section
      aria-labelledby="learning-highlights-heading"
      className="py-14 sm:py-16 bg-[#FFF9FA] border-y border-pink-100/70"
    >
      <div className="max-w-[1220px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-10">
          <h2
            id="learning-highlights-heading"
            className="font-display text-2xl sm:text-[32px] font-extrabold text-[#111111] tracking-tight"
          >
            How Shoolini Online Delivers Career-First Degrees
          </h2>
          <p className="mt-2 text-sm sm:text-[15px] text-gray-700 leading-relaxed">
            Built for working professionals and ambitious students with live mentorship, digital
            assessments, and full UGC-entitled recognition across India and globally.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {LEARNING_HIGHLIGHTS.map((item) => (
            <div
              key={item.step}
              className="bg-white rounded-xl p-6 border border-gray-100 shadow-2xs flex flex-col justify-between"
            >
              <div>
                <span className="font-display font-extrabold text-sm text-[#FC1846] tabular-nums">
                  {item.step}.
                </span>
                <h3 className="font-display text-lg font-bold text-[#111111] mt-1.5 leading-snug">
                  {item.title}
                </h3>
                <p className="mt-2.5 text-sm text-gray-600 leading-relaxed">{item.text}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
