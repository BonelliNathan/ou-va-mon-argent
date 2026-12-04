/** Logo « Où va mon argent » : une pièce dont les flux partent en éventail. */
export function BrandMark({ className = 'ui-brand__mark' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 32 32" aria-hidden="true">
      <circle cx="12" cy="16" r="10" fill="var(--c-brand)" />
      <circle cx="12" cy="16" r="6.5" fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth="1.5" />
      <path d="M22 16h8M21 10.5l7.5-4M21 21.5l7.5 4" stroke="var(--c-accent)" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}
