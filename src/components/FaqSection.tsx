import { useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import { FAQS } from '../data/universityData';

export function FaqSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section aria-labelledby="faq-heading" className="py-14 sm:py-20 bg-white">
      <div className="max-w-[1220px] mx-auto px-4 sm:px-6 lg:px-8">
        <h2
          id="faq-heading"
          className="font-display text-2xl sm:text-[32px] font-extrabold text-[#0A4078] tracking-tight mb-8"
        >
          Frequently Asked Questions
        </h2>

        <div className="divide-y divide-gray-200 border-t border-b border-gray-200">
          {FAQS.map((item, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div key={item.question} className="py-1">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                  className="w-full py-4 flex items-center justify-between gap-4 text-left cursor-pointer group"
                >
                  <span
                    className={`font-display text-sm sm:text-base font-bold transition-colors ${
                      isOpen ? 'text-[#111111]' : 'text-gray-600 group-hover:text-[#0A4078]'
                    }`}
                  >
                    {item.question}
                  </span>
                  <span className="text-[#0A4078] shrink-0" aria-hidden="true">
                    {isOpen ? <Minus className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                  </span>
                </button>

                {isOpen && (
                  <div className="pb-5 pr-8 text-sm sm:text-[15px] text-gray-700 leading-relaxed">
                    {item.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
