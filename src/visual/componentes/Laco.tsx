/** Laço vinho do cartão de saudação (referência: papelaria 01 e 04). */
export function Laco({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 44" className={className} aria-hidden="true">
      <path d="M32 18 C20 2 3 6 6 18 C9 30 24 26 32 21Z" fill="#7A1F3D" />
      <path d="M32 18 C44 2 61 6 58 18 C55 30 40 26 32 21Z" fill="#7A1F3D" />
      <path d="M30 22 L21 42 L26 39.5 L30 43 L33 23Z" fill="#7A1F3D" />
      <path d="M34 22 L43 42 L38 39.5 L34 43 L31 23Z" fill="#7A1F3D" />
      <ellipse cx="32" cy="19.5" rx="4.6" ry="4.2" fill="#9B3157" />
      <path d="M12 14 q5 -5 11 0" stroke="#C9567E" strokeWidth="1.6" fill="none" strokeLinecap="round" />
    </svg>
  );
}
