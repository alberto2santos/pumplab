import type { HTMLAttributes, ReactNode } from 'react';

interface Props extends HTMLAttributes<HTMLParagraphElement> {
  tom: 'info' | 'alerta';
  children?: ReactNode;
}

const ESTILO = {
  info: 'border-borda-forte bg-transparent text-texto-2',
  alerta: 'border-alerta bg-alerta/10 text-alerta',
};

// Keep the live region mounted, but visually absent until a message is present.
export default function Aviso({ tom, children, className = '', ...resto }: Props) {
  return (
    <p {...resto} className={children ? `border-l-2 px-3 py-2 text-[13px] leading-5 ${ESTILO[tom]} ${className}` : undefined}>
      {children}
    </p>
  );
}
