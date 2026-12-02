import { INFORMACOES_FALHAS } from '../motor/falhas';
import { useSimulacao } from '../store/simulacaoStore';
import type { AlvoFalha, EstadoPlanta, TipoFalha } from '../tipos/industrial';

export const ID_PAINEL_FALHAS = 'laboratorio-falhas';

function EstadoFalha({ planta, tipo, alvo }: { planta: EstadoPlanta; tipo: TipoFalha; alvo: AlvoFalha }) {
  const falha = planta.falhas.find((item) => item.tipo === tipo && item.alvo === alvo);
  if (!falha || (!falha.ativa && falha.severidade < 0.01)) {
    return <span className="font-mono text-xs text-texto-3">INATIVA</span>;
  }
  const etapa = falha.ativa ? (falha.severidade > 0.98 ? 'ATIVA' : 'APLICANDO') : 'REMOVENDO';
  return (
    <span className="font-mono text-xs tabular-nums text-texto-2">
      {etapa} {Math.round(falha.severidade * 100)}%
    </span>
  );
}

function ControleFalha({
  planta,
  tipo,
  alvo,
  nome,
}: {
  planta: EstadoPlanta;
  tipo: TipoFalha;
  alvo: AlvoFalha;
  nome: string;
}) {
  const definirFalha = useSimulacao((estado) => estado.definirFalha);
  const falha = planta.falhas.find((item) => item.tipo === tipo && item.alvo === alvo);
  const ativa = falha?.ativa ?? false;

  return (
    <div className="flex items-center justify-between gap-2 py-1">
      <button
        type="button"
        role="switch"
        aria-checked={ativa}
        aria-label={`${nome} em ${alvo}`}
        onClick={() => definirFalha(tipo, alvo, !ativa)}
        className={`min-h-9 border px-2 text-left text-xs font-semibold tracking-wide transition-colors ${
          ativa
            ? 'border-acento bg-interacao text-texto-acao'
            : 'border-borda-forte bg-superficie text-texto-2 hover:border-acento hover:text-texto'
        }`}
      >
        {alvo}
      </button>
      <EstadoFalha planta={planta} tipo={tipo} alvo={alvo} />
    </div>
  );
}

export default function PainelFalhas({ planta }: { planta: EstadoPlanta }) {
  const falhasAtivas = planta.falhas.filter((falha) => falha.ativa).length;

  return (
    <details id={ID_PAINEL_FALHAS} className="border-t border-borda px-3 py-3">
      <summary tabIndex={0} className="cursor-pointer list-none text-[13px] font-semibold tracking-wide text-texto marker:hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-acento">
        <span className="mr-2 font-mono text-xs text-texto-3">TESTE /</span>
        Banco de falhas
        <span className="ml-2 font-mono text-xs text-texto-2">· {falhasAtivas} ativa(s)</span>
      </summary>
      <p className="mt-2 text-[13px] leading-5 text-texto-2">
        Injete falhas de bancada; efeitos graduais e combináveis. Desative a causa antes de resetar uma proteção térmica.
      </p>
      <p role="status" className="sr-only">
        {falhasAtivas === 0 ? 'Nenhuma falha de bancada ativa.' : `${falhasAtivas} falha(s) de bancada ativa(s).`}
      </p>
      <div className="mt-3 space-y-2">
        {INFORMACOES_FALHAS.map((info) => (
          <fieldset key={info.tipo} className="border-l-2 border-borda pl-2">
            <legend className="text-xs font-semibold text-texto">
              {info.nome}
              <span className="ml-1 font-mono text-xs font-normal text-texto-3">
                · {info.escopo === 'local' ? 'LOCAL' : 'COMPARTILHADA'}
              </span>
            </legend>
            <p className="text-xs leading-4 text-texto-3">{info.descricao}</p>
            <div className={info.alvo === 'bomba' ? 'grid grid-cols-2 gap-x-3' : ''}>
              {info.alvo === 'bomba' ? (
                (['P-101', 'P-102'] as const).map((bomba) => (
                  <ControleFalha
                    key={bomba}
                    planta={planta}
                    tipo={info.tipo}
                    alvo={bomba}
                    nome={info.nome}
                  />
                ))
              ) : (
                <ControleFalha
                  planta={planta}
                  tipo={info.tipo}
                  alvo={info.alvo}
                  nome={info.nome}
                />
              )}
            </div>
            <details className="mt-1">
              <summary className="cursor-pointer text-xs font-semibold tracking-wide text-texto-3">
                FICHA TÉCNICA · {info.escopo === 'local' ? 'FALHA LOCAL' : 'CIRCUITO COMPARTILHADO'}
              </summary>
              <div className="mt-2 space-y-1 border-l border-borda pl-2 text-xs leading-4 text-texto-2">
                <p><strong className="text-texto">Equipamento afetado:</strong> {info.equipamento}</p>
                <p><strong className="text-texto">Problema:</strong> {info.descricao}</p>
                <p><strong className="text-texto">Sintomas:</strong> {info.sintomas}</p>
                <p><strong className="text-texto">Efeitos:</strong> {info.efeitos}</p>
                <p><strong className="text-texto">Ativação:</strong> {info.ativacao}</p>
                <p><strong className="text-texto">Remoção:</strong> {info.remocao}</p>
              </div>
            </details>
          </fieldset>
        ))}
      </div>
    </details>
  );
}
