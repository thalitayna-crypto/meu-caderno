import type { ButtonHTMLAttributes } from 'react';

type Props = ButtonHTMLAttributes<HTMLButtonElement> & { variante?: 'principal' | 'secundario' | 'perigo' };

/** Botão em pílula. */
export function Botao({ variante = 'principal', className = '', type = 'button', ...resto }: Props) {
  return <button type={type} className={`botao botao-${variante} ${className}`.trim()} {...resto} />;
}
