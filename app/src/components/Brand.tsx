/** Logo « Où va mon argent » : un ticket de caisse dentelé, avec une ligne de total soulignée en rouge tampon. */
export function BrandMark({ className = 'ui-brand__mark' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 32 32" aria-hidden="true">
      <path
        d="M7 2h18v26.5l-3-2-3 2-3-2-3 2-3-2-3 2z"
        fill="var(--c-surface)"
        stroke="var(--c-ink)"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path d="M11 9h10M11 13.5h10M11 18h6" stroke="var(--c-ink)" strokeWidth="2" strokeLinecap="square" />
      <path d="M11 22.5h10" stroke="var(--c-accent)" strokeWidth="2.6" strokeLinecap="square" />
    </svg>
  );
}
