export function CuanFacelessNavbar() {
  return (
    <header className="sticky top-0 z-40 w-full px-4 sm:px-9 pt-3.5 sm:pt-4 pb-3 flex items-center justify-between gap-2 bg-[#F9FAF6]/90 dark:bg-[#14161B]/90 backdrop-blur-md border-b border-[#272D39]/10 dark:border-white/12 select-none">
      {/* Brand Text (tanpa link keluar agar fokus funnel 100% ke promo & checkout) */}
      <span className="cf-font-display font-extrabold text-[15px] sm:text-[17px] tracking-tight text-[#272D39] dark:text-white truncate">
        ruangcreativemuslim
      </span>

      {/* Smooth-scroll CTA -> Section #promo agar visitor lihat value & harga dulu */}
      <a
        href="#promo"
        className="cf-font-display shrink-0 whitespace-nowrap inline-flex items-center justify-center px-3.5 sm:px-4 py-1.5 rounded-[10px] font-bold text-xs sm:text-[13px] bg-[#DCE888] text-[#272D39] border-[1.75px] border-[#272D39] dark:border-[#0B0D11] shadow-[0_3px_0_#282E3B] dark:shadow-[0_3px_0_#000000] hover:-translate-y-0.5 hover:shadow-[0_4px_0_#282E3B] active:translate-y-0.5 active:shadow-[0_1px_0_#282E3B] transition-all"
      >
        Daftar Sekarang
      </a>
    </header>
  );
}
