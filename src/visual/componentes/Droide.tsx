/** O droide, mascote do app: desenho próprio (mockup droide-v2, "Cúpula"), nas cores da paleta vinho com babado. */
export type Humor = 'feliz' | 'tranquilo' | 'preocupado' | 'focado' | 'surpreso' | 'orgulhoso' | 'cansado';

const CORPO = '#FFFFFF';
const CUPULA = '#C7B3EC';
const CEREJA = '#5E1428';
const CHOCOLATE = '#3A1420';
const MANTEIGA = '#FFE29A';
const BOCHECHA = '#F2C9CD';

const LUZ_DA_ANTENA: Record<Humor, string> = {
  feliz: MANTEIGA, tranquilo: CUPULA, preocupado: CEREJA, focado: '#8EC5F0', surpreso: MANTEIGA, orgulhoso: MANTEIGA, cansado: '#D8D2CF',
};

interface Props {
  tamanho?: number;
  humor?: Humor;
  className?: string;
  titulo?: string;
}

export function Droide({ tamanho = 60, humor = 'tranquilo', className, titulo }: Props) {
  const classes = [humor === 'feliz' || humor === 'orgulhoso' ? 'droide-pula' : '', className ?? ''].filter(Boolean).join(' ') || undefined;
  return (
    <svg
      viewBox="0 0 60 64" width={tamanho} height={(tamanho * 64) / 60} className={classes}
      data-mascote="droide" data-humor={humor}
      role={titulo ? 'img' : undefined} aria-label={titulo} aria-hidden={titulo ? undefined : true}
    >
      <g stroke={CHOCOLATE} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round">
        <rect x="5" y="31" width="9" height="22" rx="3.5" fill={CORPO} />
        <rect x="46" y="31" width="9" height="22" rx="3.5" fill={CORPO} />
        <path d="M3 60 L6 51 L13 51 L16 60 Z" fill={CEREJA} />
        <path d="M44 60 L47 51 L54 51 L57 60 Z" fill={CEREJA} />
        <rect x="13" y="28" width="34" height="30" rx="6" fill={CORPO} />
        <rect x="18" y="34" width="24" height="4.5" rx="2.2" fill={CEREJA} strokeWidth="1.6" />
        <rect x="18" y="42" width="11" height="10" rx="2.5" fill={CHOCOLATE} strokeWidth="1.6" />
        <circle cx="37" cy="47" r="3.2" fill={MANTEIGA} strokeWidth="1.6" />
        <path d="M11 30 a19 19 0 0 1 38 0 Z" fill={CUPULA} />
        <path d="M17 18 q13 -9 26 0" fill="none" stroke={CEREJA} strokeWidth="3" />
        <rect x="40" y="22" width="5" height="5" rx="1.5" fill={CEREJA} strokeWidth="1.4" />
        <line x1="30" y1="11" x2="30" y2="5" />
        <circle cx="30" cy="4" r="2.6" fill={LUZ_DA_ANTENA[humor]} strokeWidth="1.6" className={humor === 'preocupado' ? 'droide-luz-pisca' : undefined} />
      </g>
      {humor === 'feliz' && (
        <>
          <path d="M22.5 23 q5.5 -7 11 0" fill="none" stroke={CHOCOLATE} strokeWidth="3" strokeLinecap="round" />
          <ellipse cx="18" cy="25.5" rx="2.6" ry="1.5" fill={BOCHECHA} />
          <path className="droide-estrela" d="M52 8 l1 2.4 2.4 1 -2.4 1 -1 2.4 -1 -2.4 -2.4 -1 2.4 -1z" fill={MANTEIGA} stroke={CHOCOLATE} strokeWidth="1" />
        </>
      )}
      {humor === 'tranquilo' && (
        <>
          <circle cx="28" cy="21" r="5.8" fill={CHOCOLATE} />
          <circle cx="30" cy="19" r="1.9" fill="#fff" />
          <ellipse cx="18" cy="25.5" rx="2.6" ry="1.5" fill={BOCHECHA} />
        </>
      )}
      {humor === 'preocupado' && (
        <>
          <circle cx="28" cy="22" r="4.6" fill={CHOCOLATE} />
          <circle cx="29.5" cy="20.6" r="1.5" fill="#fff" />
          <path d="M22.5 14.5 L32 13" stroke={CHOCOLATE} strokeWidth="2" strokeLinecap="round" />
          <path className="droide-gota" d="M43 9 q-2 3.4 0 4.6 q2 -1.2 0 -4.6z" fill="#BFE0F2" stroke={CHOCOLATE} strokeWidth="1" />
        </>
      )}
      {humor === 'focado' && (
        <>
          <ellipse cx="28" cy="21.5" rx="5.6" ry="3.4" fill={CHOCOLATE} />
          <circle cx="30" cy="20.6" r="1.3" fill="#fff" />
          <path d="M21.5 15.5 L33.5 17" stroke={CHOCOLATE} strokeWidth="2.2" strokeLinecap="round" />
        </>
      )}
      {humor === 'surpreso' && (
        <>
          <circle cx="28" cy="21" r="6.6" fill={CHOCOLATE} />
          <circle cx="30.4" cy="18.6" r="2.4" fill="#fff" />
          <circle cx="25.8" cy="23.4" r="1" fill="#fff" />
          <path d="M52 5 v6" stroke={CHOCOLATE} strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="52" cy="14.5" r="1.4" fill={CHOCOLATE} />
        </>
      )}
      {humor === 'orgulhoso' && (
        <>
          <path d="M22.5 22 q5.5 -6 11 0" fill="none" stroke={CHOCOLATE} strokeWidth="3" strokeLinecap="round" />
          <ellipse cx="18" cy="25.5" rx="2.8" ry="1.7" fill={BOCHECHA} />
          <path className="droide-estrela" d="M52 6 l1 2.4 2.4 1 -2.4 1 -1 2.4 -1 -2.4 -2.4 -1 2.4 -1z" fill={MANTEIGA} stroke={CHOCOLATE} strokeWidth="1" />
          <path className="droide-estrela" d="M6 14 l.8 1.8 1.8.8 -1.8.8 -.8 1.8 -.8 -1.8 -1.8 -.8 1.8 -.8z" fill={MANTEIGA} stroke={CHOCOLATE} strokeWidth="1" />
        </>
      )}
      {humor === 'cansado' && (
        <>
          <path d="M22.5 21 h11" stroke={CHOCOLATE} strokeWidth="2.4" strokeLinecap="round" />
          <path d="M23.6 21 a4.4 3.4 0 0 0 8.8 0 z" fill={CHOCOLATE} />
          <text x="47" y="12" fontSize="8" fontWeight="800" fill={CHOCOLATE} className="droide-zz">z</text>
          <text x="52" y="6" fontSize="6" fontWeight="800" fill={CHOCOLATE} className="droide-zz">z</text>
        </>
      )}
    </svg>
  );
}
