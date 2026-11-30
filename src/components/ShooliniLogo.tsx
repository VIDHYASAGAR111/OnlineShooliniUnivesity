interface ShooliniLogoProps {
  compact?: boolean;
}

export function ShooliniLogo({ compact = false }: ShooliniLogoProps) {
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      {/* DNA Double Helix + Wordmark */}
      <svg
        width={compact ? 30 : 34}
        height={compact ? 42 : 48}
        viewBox="0 0 42 58"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        {/* Left-to-right red DNA strand */}
        <path
          d="M11 5C11 12 31 15 31 23C31 31 11 34 11 42C11 49 27 52 29 55"
          stroke="#E31E24"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        {/* Complementary navy-blue DNA strand */}
        <path
          d="M29 5C29 12 9 15 9 23C9 31 29 34 29 42C29 49 13 52 11 55"
          stroke="#1B3C87"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        {/* Base pair rungs */}
        <line x1="14" y1="9" x2="26" y2="9" stroke="#1B3C87" strokeWidth="2.1" strokeLinecap="round" />
        <line x1="13" y1="14" x2="27" y2="14" stroke="#E31E24" strokeWidth="2.1" strokeLinecap="round" />
        <line x1="12" y1="23" x2="28" y2="23" stroke="#1B3C87" strokeWidth="2.1" strokeLinecap="round" />
        <line x1="13" y1="32" x2="27" y2="32" stroke="#E31E24" strokeWidth="2.1" strokeLinecap="round" />
        <line x1="12" y1="42" x2="28" y2="42" stroke="#1B3C87" strokeWidth="2.1" strokeLinecap="round" />
        <line x1="14" y1="50" x2="26" y2="50" stroke="#E31E24" strokeWidth="2.1" strokeLinecap="round" />
      </svg>

      <span className="flex flex-col leading-none">
        <span className="font-display font-bold text-[#E31E24] text-[19px] sm:text-[21px] tracking-tight">
          Shoolini
        </span>
        <span className="font-display font-bold text-[#E31E24] text-[18px] sm:text-[20px] tracking-tight -mt-0.5">
          University
        </span>
      </span>

      <span className="h-10 w-[1.5px] bg-[#1E2B4D] mx-1 hidden sm:block" aria-hidden="true" />

      <span className="hidden sm:flex flex-col leading-[1.12] text-[#0D1B42]">
        <span className="text-[11px] font-bold">Online</span>
        <span className="text-[11px] font-bold">&amp; Distance</span>
        <span className="text-[11px] font-bold">Education</span>
        <span className="text-[11px] font-bold">Degrees</span>
        <span className="text-[7.5px] font-semibold tracking-wide text-[#0D1B42]/80 mt-0.5">
          UGC Entitled
        </span>
      </span>
    </span>
  );
}
