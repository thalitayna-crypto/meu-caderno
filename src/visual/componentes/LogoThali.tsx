/** Marca do Thali's Life: coração rosa com o monograma TL, ao lado do nome. */
export function CoracaoTL({ tamanho = 34 }: { tamanho?: number }) {
  return (
    <svg className="coracao-tl" width={tamanho} height={tamanho * 40 / 42} viewBox="0 0 42 40" aria-hidden="true">
      <path d="M21 38C8 28 1 21 1 12 1 5 6 1 12 1c4 0 7 2 9 5 2-3 5-5 9-5 6 0 11 4 11 11 0 9-7 16-20 26Z" fill="var(--columbia)" />
      <text x="21" y="22" textAnchor="middle" fontFamily="Young Serif, Georgia, serif" fontSize="15" fill="var(--cereja)">TL</text>
    </svg>
  );
}

export function LogoThali() {
  return (
    <>
      <CoracaoTL />
      <span className="marca-nome">Thali's <em>Life</em></span>
    </>
  );
}
