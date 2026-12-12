/** O caracol, mascote do app. Desenho copiado do mockup aprovado. */
export function Caracol({ tamanho = 66, className, titulo }: { tamanho?: number; className?: string; titulo?: string }) {
  return (
    <svg viewBox="0 0 66 50" width={tamanho} height={(tamanho * 50) / 66} className={className} role={titulo ? 'img' : undefined} aria-label={titulo} aria-hidden={titulo ? undefined : true}>
      <path d="M7 43 Q7 39 13 39 L44 39 Q50 39 51.5 31 Q52.5 25 57.5 25 Q63 25 63 31 L63 39 Q63 45 56 45 L12 45 Q7 45 7 43Z" fill="#FFE2A0" stroke="#7A1F3D" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M56 26 L54 15.5 M60 26 L62 15.5" stroke="#7A1F3D" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="53.8" cy="14.5" r="2.1" fill="#7A1F3D" />
      <circle cx="62.2" cy="14.5" r="2.1" fill="#7A1F3D" />
      <path d="M56.5 33.5 q2 1.8 4 0" fill="none" stroke="#7A1F3D" strokeWidth="1.4" strokeLinecap="round" />
      <circle cx="61.6" cy="31" r="1.6" fill="#F2A3B8" />
      <circle cx="31" cy="26" r="14" fill="#F2A3B8" stroke="#7A1F3D" strokeWidth="1.6" />
      <path d="M30 26 a2 2 0 0 1 4 0 a4 4 0 0 1 -8 0 a6 6 0 0 1 12 0 a8 8 0 0 1 -16 0 a10 10 0 0 1 20 0" fill="none" stroke="#7A1F3D" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}
