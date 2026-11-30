import { WHY_CHOOSE_ITEMS } from '../data/universityData';

export function WhyChooseSection() {
  return (
    <section id="why-us" aria-labelledby="why-choose-heading" className="py-12 sm:py-16 lg:py-20 bg-white">
      <div className="max-w-[1220px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-8 sm:mb-12">
          <h2
            id="why-choose-heading"
            className="font-display text-2xl sm:text-[36px] font-extrabold leading-tight tracking-tight"
          >
            <span className="text-[#FF2882] block">Why Choose</span>
            <span className="text-[#1D1D1D] block mt-0.5">Shoolini Online University</span>
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 rounded-lg md:rounded-none overflow-hidden">
          {WHY_CHOOSE_ITEMS.map((item) => {
            const isCrimson = item.variant === 'crimson';
            return (
              <div
                key={item.title}
                className={`p-7 sm:p-11 lg:p-16 flex flex-col justify-center ${
                  isCrimson
                    ? 'bg-[#FC1842] text-white'
                    : 'bg-[#FFF7F4] text-[#1D1D1D]'
                }`}
              >
                <h3 className="font-display text-xl sm:text-2xl font-bold tracking-tight">
                  {item.title}
                </h3>
                <p
                  className={`mt-3 text-sm sm:text-[15px] leading-relaxed max-w-md ${
                    isCrimson ? 'text-white/95' : 'text-gray-700'
                  }`}
                >
                  {item.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
