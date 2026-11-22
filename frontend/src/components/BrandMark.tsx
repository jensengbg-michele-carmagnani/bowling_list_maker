export function BrandMark({ className = "h-11 w-11" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} role="img" aria-label="Bowling Verona">
      <rect width="48" height="48" rx="14" fill="#16204a" />
      <path d="M31 8c-2.6 0-4.3 2-4.3 4.5 0 2 .9 3.3.9 4.7 0 1.8-2.6 4.8-2.6 9.3 0 5.3 2.3 11.5 6 11.5s6-6.2 6-11.5c0-4.5-2.6-7.5-2.6-9.3 0-1.4.9-2.7.9-4.7C35.3 10 33.6 8 31 8Z" fill="#fff" />
      <path d="M27.4 17.2h7.2M27 20h8" stroke="#ff5a36" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="16" cy="30" r="9" fill="#ff5a36" />
      <circle cx="13.5" cy="26.5" r="1.2" fill="#16204a" />
      <circle cx="17.5" cy="25.8" r="1.2" fill="#16204a" />
      <circle cx="16.3" cy="29.6" r="1.2" fill="#16204a" />
    </svg>
  );
}
