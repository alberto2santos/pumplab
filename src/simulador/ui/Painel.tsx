import type { ReactNode } from 'react';

interface Props {
  id: string;
  titulo: string;
  subtitulo?: string;
  complemento?: ReactNode;
  // id da própria seção, quando ela é destino de foco (seleção no diagrama)
  idSecao?: string;
  destacado?: boolean;
  className?: string;
  corpoClassName?: string;
  children: ReactNode;
}

// Uma seção usa uma régua de desenho técnico, sem moldura de cartão.
export default function Painel(props: Props) {
  const { id, titulo, subtitulo, complemento, idSecao, destacado = false, className = '', corpoClassName = '', children } = props;
  return (
    <section
      id={idSecao}
      tabIndex={idSecao ? -1 : undefined}
      aria-labelledby={id}
      className={`flex min-h-0 min-w-0 flex-col border-t-2 ${destacado ? 'border-acento' : 'border-borda-forte'} ${className}`}
    >
      <div className="flex min-h-11 flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-borda px-1 py-2">
        <div className="flex min-w-0 flex-wrap items-baseline gap-x-3">
          <h2 id={id} className="rotulo">
            {titulo}
          </h2>
          {subtitulo && <p className="text-[13px] text-texto-3">{subtitulo}</p>}
        </div>
        {complemento}
      </div>
      <div className={`min-h-0 flex-1 ${corpoClassName}`}>{children}</div>
    </section>
  );
}
