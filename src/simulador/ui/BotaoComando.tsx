import type { Bloqueio } from '../../motor/comandos';

interface Props {
  rotulo: string;
  alvo: string;
  icone: 'partir' | 'parar' | 'resetar';
  bloqueio: Bloqueio | null;
  idMotivo: string;
  aoClicar: () => void;
}

function Icone({ tipo }: { tipo: Props['icone'] }) {
  return (
    <svg viewBox="0 0 12 12" width="11" height="11" aria-hidden="true" className="shrink-0">
      {tipo === 'partir' ? (
        <path d="M3 1.5v9l7.5-4.5z" fill="currentColor" />
      ) : tipo === 'resetar' ? (
        <path d="M9.8 4.1A4.3 4.3 0 1 0 10.2 7h-1.6a2.7 2.7 0 1 1-.4-2l-1.3 1.3H11V2.2z" fill="currentColor" />
      ) : (
        <rect x="2" y="2" width="8" height="8" rx="1" fill="currentColor" />
      )}
    </svg>
  );
}

// Comandos bloqueados continuam focáveis e clicáveis para explicar o intertravamento.
export default function BotaoComando({ rotulo, alvo, icone, bloqueio, idMotivo, aoClicar }: Props) {
  const bloqueado = bloqueio !== null;

  return (
    <button
      type="button"
      onClick={aoClicar}
      aria-disabled={bloqueado || undefined}
      aria-describedby={bloqueado ? idMotivo : undefined}
      className={`inline-flex h-11 flex-1 items-center justify-center gap-2 border-2 px-3 text-[13px] font-bold tracking-[0.12em] uppercase transition-colors sm:h-10 amplo:h-11 ${
        bloqueado
          ? 'cursor-not-allowed border-dashed border-borda-forte bg-transparent text-texto-2'
          : icone === 'partir'
            ? 'cursor-pointer border-acento bg-interacao text-texto-acao hover:bg-acento hover:text-superficie'
            : icone === 'resetar'
              ? 'cursor-pointer border-alerta bg-superficie text-alerta hover:bg-alerta hover:text-superficie'
            : 'cursor-pointer border-texto bg-superficie text-texto hover:bg-superficie-3'
      }`}
    >
      <Icone tipo={icone} />
      {rotulo}
      <span className="sr-only"> {alvo}</span>
    </button>
  );
}
