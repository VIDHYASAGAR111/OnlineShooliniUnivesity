const RECRUITERS = [
  { name: 'Biocon', style: 'italic font-bold text-[#4B8EC2] text-2xl' },
  { name: 'Hindustan Unilever', style: 'font-bold text-[#1D4ED8] text-sm sm:text-base' },
  { name: 'ICICI Bank', style: 'italic font-bold text-[#9A232B] text-xl' },
  { name: 'Nestlé', style: 'font-extrabold text-[#003C71] text-2xl' },
  { name: 'LG', style: 'font-extrabold text-[#A50034] text-2xl' },
  { name: 'L&T', style: 'font-black text-[#0B3C74] text-xl border-2 border-[#0B3C74] rounded-full w-12 h-12 flex items-center justify-center' },
  { name: 'Orange Business', style: 'font-bold text-[#FF6600] text-lg' },
  { name: 'Zydus', style: 'font-extrabold text-[#008C95] text-2xl' },
  { name: 'cure.fit', style: 'font-bold text-gray-900 text-xl' },
  { name: 'DECATHLON', style: 'bg-[#0082C3] text-white font-black italic text-sm px-3 py-1.5 tracking-wide' },
  { name: 'Infosys', style: 'font-extrabold text-[#007CC3] text-xl' },
  { name: 'OneScore', style: 'bg-[#0E1666] text-white font-bold text-xs px-3 py-2 rounded-md tracking-wide' },
];

export function PlacementSection() {
  return (
    <section aria-labelledby="placement-heading" className="py-12 sm:py-16 bg-white">
      <div className="max-w-[1220px] mx-auto px-4 sm:px-6 lg:px-8">
        <h2
          id="placement-heading"
          className="font-display text-2xl sm:text-[32px] font-extrabold tracking-tight mb-8"
        >
          <span className="text-[#FF1E70]">THINK </span>
          <span className="text-[#FC1C49]">PLACEMENT</span>
        </h2>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3.5 sm:gap-5 lg:gap-6 items-center">
          {RECRUITERS.map((company) => (
            <div
              key={company.name}
              className="flex items-center justify-center py-3 px-2 rounded-lg bg-[#FAFAFB] border border-gray-100 min-h-[62px] sm:min-h-[68px]"
            >
              <span className={`font-display tracking-tight text-center ${company.style}`}>
                {company.name}
              </span>
            </div>
          ))}
        </div>

        <p className="mt-5 text-[11px] text-gray-500 text-center">
          Representative hiring partners &amp; career destinations. Company names belong to their
          respective owners and are listed strictly for informational placement reference.
        </p>
      </div>
    </section>
  );
}
