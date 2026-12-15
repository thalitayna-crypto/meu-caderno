/** Botão principal fixo no canto: pílula com texto no computador, círculo com "+" no celular. */
export function BotaoFlutuante({ texto, onClick }: { texto: string; onClick: () => void }) {
  return (
    <button type="button" className="botao botao-principal botao-flutuante" onClick={onClick}>
      <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 4v12M4 10h12" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" fill="none" /></svg>
      <span>{texto}</span>
    </button>
  );
}
