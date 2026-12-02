import type { ReactNode } from 'react';

export type TomSelo = 'ativo' | 'transicao' | 'inativo' | 'alerta' | 'falha';

const TEXTO: Record<TomSelo, string> = {
  ativo: 'text-processo',
  transicao: 'text-texto',
  inativo: 'text-texto-2',
  alerta: 'text-alerta',
  falha: 'text-falha-texto',
};

interface Props {
  tom: TomSelo;
  children: ReactNode;
  grande?: boolean;
}

function Marcador({ tom }: { tom: TomSelo }) {
  const contorno = <rect x="1" y="1" width="8" height="8" fill="none" stroke="var(--linha)" strokeWidth="1.4" />;
  const formas: Record<TomSelo, ReactNode> = {
    ativo: <rect x="1" y="1" width="8" height="8" fill="var(--processo)" />,
    transicao: (
      <>
        {contorno}
        <path d="M1 1h4v8H1z" fill="var(--processo)" />
      </>
    ),
    inativo: contorno,
    alerta: <path d="M5 0.6 9.6 9.2H0.4z" fill="var(--alerta)" />,
    falha: (
      <>
        <circle cx="5" cy="5" r="4.4" fill="var(--falha)" />
        <path d="m3.3 3.3 3.4 3.4m0-3.4L3.3 6.7" stroke="var(--superficie)" strokeWidth="1.2" />
      </>
    ),
  };
  return (
    <svg viewBox="0 0 10 10" width="11" height="11" aria-hidden="true" className="shrink-0">
      {formas[tom]}
    </svg>
  );
}

// Situação escrita e marcada por forma; a cor é uma pista secundária.
export default function Selo({ tom, children, grande = false }: Props) {
  const tamanho = grande ? 'text-sm' : 'text-[13px] tracking-wide uppercase';
  return (
    <span className={`inline-flex items-center gap-1.5 font-semibold whitespace-nowrap ${tamanho} ${TEXTO[tom]}`}>
      <Marcador tom={tom} />
      {children}
    </span>
  );
}
