import { useState, type KeyboardEvent } from 'react';
import type {
  AlarmeAtivo,
  AlarmeHistorico,
  AmostraTendencia,
  DiagnosticoExplicavel,
  EventoOperacional,
  PrioridadeAlarme,
  TagTendencia,
} from '../tipos/industrial';
import { useSimulacao } from '../store/simulacaoStore';
import { formatarNumero } from './formatacao';
import EstadoVazio from './ui/EstadoVazio';

type Aba = 'tendencias' | 'alarmes' | 'diagnostico' | 'eventos';

const ABAS: { id: Aba; rotulo: string }[] = [
  { id: 'tendencias', rotulo: 'Tendências' },
  { id: 'alarmes', rotulo: 'Alarmes' },
  { id: 'diagnostico', rotulo: 'Diagnóstico' },
  { id: 'eventos', rotulo: 'Eventos' },
];

const TAGS_TENDENCIA: Record<TagTendencia, { rotulo: string; unidade: string; casas: 0 | 1 }> = {
  'FT-120': { rotulo: 'Vazão', unidade: 'm³/h', casas: 0 },
  'PT-110': { rotulo: 'Pressão de sucção', unidade: 'bar', casas: 1 },
  'PT-120': { rotulo: 'Pressão de descarga', unidade: 'bar', casas: 1 },
  'LT-100': { rotulo: 'Nível do reservatório', unidade: '%', casas: 0 },
  'IT-101': { rotulo: 'Corrente M-101', unidade: 'A', casas: 1 },
  'TT-101': { rotulo: 'Temperatura M-101', unidade: '°C', casas: 0 },
  'VT-101': { rotulo: 'Vibração P-101', unidade: 'mm/s', casas: 1 },
  'IT-102': { rotulo: 'Corrente M-102', unidade: 'A', casas: 1 },
  'TT-102': { rotulo: 'Temperatura M-102', unidade: '°C', casas: 0 },
  'VT-102': { rotulo: 'Vibração P-102', unidade: 'mm/s', casas: 1 },
};

function ehTagTendencia(valor: string): valor is TagTendencia {
  return Object.prototype.hasOwnProperty.call(TAGS_TENDENCIA, valor);
}

function hora(timestamp: number): string {
  return new Intl.DateTimeFormat('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).format(timestamp);
}

function RotuloPrioridade({ prioridade }: { prioridade: PrioridadeAlarme }) {
  return (
    <span
      className={`font-mono text-xs font-semibold tracking-wide uppercase ${
        prioridade === 'critico' ? 'text-falha-texto' : 'text-acento'
      }`}
    >
      {prioridade === 'critico' ? 'Crítico' : 'Aviso'}
    </span>
  );
}

function GraficoTendencia({
  amostras,
  tag,
}: {
  amostras: AmostraTendencia[];
  tag: TagTendencia;
}) {
  const metadados = TAGS_TENDENCIA[tag];
  if (amostras.length === 0) {
    return <EstadoVazio titulo="Aguardando amostras" descricao="As leituras aparecem enquanto a simulação avança." />;
  }

  const valores = amostras.map((amostra) => amostra.leituras[tag]);
  const minimo = Math.min(...valores);
  const maximo = Math.max(...valores);
  const faixa = maximo - minimo || Math.max(Math.abs(minimo) * 0.1, 1);
  const limiteInferior = minimo - faixa * 0.1;
  const limiteSuperior = maximo + faixa * 0.1;
  const pontos = valores
    .map((valor, indice) => {
      const x = 12 + (indice / Math.max(valores.length - 1, 1)) * 736;
      const y = 12 + (1 - (valor - limiteInferior) / (limiteSuperior - limiteInferior)) * 156;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
  const atual = valores[valores.length - 1] ?? 0;

  return (
    <div className="px-1 py-4">
      <div className="mb-2 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="rotulo">{tag} · {metadados.rotulo}</p>
          <p className="mt-1 font-mono text-2xl tabular-nums text-texto">
            {formatarNumero(atual, metadados.casas)}
            <span className="ml-1 text-xs text-texto-2">{metadados.unidade}</span>
          </p>
        </div>
        <p className="font-mono text-xs text-texto-3">JANELA · 5 MIN · 5 Hz</p>
      </div>
      <svg
        viewBox="0 0 760 180"
        role="img"
        aria-label={`Tendência de ${tag}, ${metadados.rotulo}, nos últimos cinco minutos`}
        className="block h-44 w-full overflow-visible"
        preserveAspectRatio="none"
      >
        <title>{`Tendência ${tag} · ${metadados.rotulo}`}</title>
        {[20, 72, 124, 176].map((y) => (
          <line key={y} x1="0" x2="760" y1={y} y2={y} className="stroke-borda" strokeWidth="1" />
        ))}
        <polyline
          points={pontos}
          fill="none"
          className="stroke-processo"
          strokeWidth="2.5"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      </svg>
      <div className="mt-1 flex justify-between font-mono text-xs text-texto-3">
        <span>−5 min</span>
        <span>{formatarNumero(limiteSuperior, metadados.casas)} {metadados.unidade}</span>
        <span>AGORA</span>
      </div>
    </div>
  );
}

function LinhaAlarme({
  item,
  reconhecer,
}: {
  item: AlarmeAtivo | AlarmeHistorico;
  reconhecer?: (id: string) => void;
}) {
  const historico = 'normalizadoEm' in item;
  return (
    <li className="grid gap-x-4 gap-y-1 border-b border-borda py-3 sm:grid-cols-[minmax(0,1fr)_auto]">
      <div className="min-w-0 border-l-2 border-falha pl-3">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <RotuloPrioridade prioridade={item.prioridade} />
          <span className="font-mono text-xs text-texto-3">{item.equipamento}</span>
          <time className="font-mono text-xs text-texto-3" dateTime={new Date(item.ocorridoEm).toISOString()}>
            {hora(item.ocorridoEm)}
          </time>
        </div>
        <p className="mt-1 text-sm text-texto">{item.descricao}</p>
        {historico && (
          <p className="mt-1 text-xs text-texto-3">
            Normalizado às {hora(item.normalizadoEm)}
            {item.reconhecidoEm !== null && ` · reconhecido às ${hora(item.reconhecidoEm)}`}
          </p>
        )}
        {!historico && item.reconhecidoEm !== null && (
          <p className="mt-1 text-xs text-texto-3">Reconhecido às {hora(item.reconhecidoEm)}</p>
        )}
      </div>
      {!historico && item.reconhecidoEm === null && reconhecer && (
        <button
          type="button"
          onClick={() => reconhecer(item.id)}
          className="min-h-10 justify-self-start border border-borda-forte px-3 text-[13px] font-semibold tracking-wide text-texto hover:border-acento sm:justify-self-end"
        >
          Reconhecer
        </button>
      )}
    </li>
  );
}

function ListaDiagnosticos({ itens }: { itens: DiagnosticoExplicavel[] }) {
  if (itens.length === 0) {
    return <EstadoVazio titulo="Nenhuma anomalia identificada" descricao="As regras acompanham as leituras e os estados da simulação." />;
  }
  return (
    <ul className="divide-y divide-borda">
      {itens.map((item) => (
        <li key={item.id} className="border-l-2 border-acento py-3 pl-3">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <RotuloPrioridade prioridade={item.prioridade} />
            <h3 className="text-sm font-semibold text-texto">{item.titulo}</h3>
            <span className="font-mono text-xs text-texto-3">{item.equipamento}</span>
          </div>
          <details className="mt-2">
            <summary className="cursor-pointer text-xs font-semibold tracking-wide text-texto-2">
              EVIDÊNCIAS E VERIFICAÇÕES
            </summary>
            <div className="mt-2 grid gap-3 text-[13px] leading-5 text-texto-2 md:grid-cols-3">
              <div>
                <h4 className="font-semibold text-texto">Sintomas observados</h4>
                <ul className="mt-1 list-disc pl-4">{item.sintomas.map((texto) => <li key={texto}>{texto}</li>)}</ul>
              </div>
              <div>
                <h4 className="font-semibold text-texto">Causas possíveis</h4>
                <ul className="mt-1 list-disc pl-4">{item.causasPossiveis.map((texto) => <li key={texto}>{texto}</li>)}</ul>
              </div>
              <div>
                <h4 className="font-semibold text-texto">Verificações sugeridas</h4>
                <ul className="mt-1 list-disc pl-4">{item.verificacoes.map((texto) => <li key={texto}>{texto}</li>)}</ul>
              </div>
            </div>
          </details>
        </li>
      ))}
    </ul>
  );
}

function LinhaEvento({ evento }: { evento: EventoOperacional }) {
  return (
    <li className="grid grid-cols-[4.5rem_minmax(0,1fr)] gap-3 border-b border-borda py-2.5">
      <time className="font-mono text-xs tabular-nums text-texto-3" dateTime={new Date(evento.timestamp).toISOString()}>
        {hora(evento.timestamp)}
      </time>
      <div className="min-w-0">
        <p className="text-[13px] leading-5 text-texto">{evento.descricao}</p>
        {evento.equipamento && <p className="font-mono text-xs text-texto-3">{evento.equipamento}</p>}
      </div>
    </li>
  );
}

export default function AlarmesEventos({ className = '' }: { className?: string }) {
  const [ativa, setAtiva] = useState<Aba>('tendencias');
  const [tag, setTag] = useState<TagTendencia>('FT-120');
  const alarmes = useSimulacao((estado) => estado.alarmesAtivos);
  const historicoAlarmes = useSimulacao((estado) => estado.historicoAlarmes);
  const eventos = useSimulacao((estado) => estado.eventos);
  const tendencias = useSimulacao((estado) => estado.tendencias);
  const diagnosticos = useSimulacao((estado) => estado.diagnosticos);
  const reconhecer = useSimulacao((estado) => estado.reconhecerAlarme);
  const criticos = alarmes.filter((item) => item.prioridade === 'critico').length;

  function aoTeclar(evento: KeyboardEvent<HTMLButtonElement>) {
    const atual = ABAS.findIndex((aba) => aba.id === ativa);
    const destinos: Partial<Record<string, number>> = {
      ArrowRight: (atual + 1) % ABAS.length,
      ArrowLeft: (atual - 1 + ABAS.length) % ABAS.length,
      Home: 0,
      End: ABAS.length - 1,
    };
    const destino = destinos[evento.key];
    const proxima = destino === undefined ? undefined : ABAS[destino];
    if (!proxima) return;

    evento.preventDefault();
    setAtiva(proxima.id);
    document.getElementById(`aba-${proxima.id}`)?.focus();
  }

  return (
    <section aria-labelledby="titulo-alarmes-eventos" className={`flex min-h-0 min-w-0 flex-col border-t-2 border-borda-forte ${className}`}>
      <h2 id="titulo-alarmes-eventos" className="sr-only">Tendências, alarmes, diagnóstico e eventos</h2>
      <div role="tablist" aria-label="Tendências, alarmes, diagnóstico e eventos" className="flex min-h-10 flex-wrap items-stretch gap-x-5 border-b border-borda px-1">
        {ABAS.map((aba) => (
          <button
            key={aba.id}
            id={`aba-${aba.id}`}
            type="button"
            role="tab"
            aria-selected={ativa === aba.id}
            aria-controls={`painel-${aba.id}`}
            tabIndex={ativa === aba.id ? 0 : -1}
            onClick={() => setAtiva(aba.id)}
            onKeyDown={aoTeclar}
            className={`-mb-px cursor-pointer border-b-2 text-xs font-semibold tracking-[0.08em] uppercase transition-colors ${
              ativa === aba.id ? 'border-acento text-texto' : 'border-transparent text-texto-3 hover:text-texto-2'
            }`}
          >
            {aba.rotulo}
            {aba.id === 'alarmes' && (
              <span className="ml-2 font-mono text-xs tabular-nums" aria-label={`${alarmes.length} ativos`}>
                {alarmes.length}
              </span>
            )}
          </button>
        ))}
      </div>

      <div id="painel-tendencias" role="tabpanel" aria-labelledby="aba-tendencias" tabIndex={0} hidden={ativa !== 'tendencias'}>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-borda px-1 py-3">
          <label htmlFor="tag-tendencia" className="rotulo">Variável instrumentada</label>
          <select
            id="tag-tendencia"
            value={tag}
            onChange={(evento) => {
              if (ehTagTendencia(evento.target.value)) setTag(evento.target.value);
            }}
            className="min-h-10 border border-borda-forte bg-superficie px-2 text-[13px] text-texto"
          >
            {Object.entries(TAGS_TENDENCIA).map(([chave, item]) => (
              <option key={chave} value={chave}>{chave} · {item.rotulo}</option>
            ))}
          </select>
        </div>
        <GraficoTendencia amostras={tendencias} tag={tag} />
      </div>

      <div id="painel-alarmes" role="tabpanel" aria-labelledby="aba-alarmes" tabIndex={0} hidden={ativa !== 'alarmes'} className="px-1">
        <div className="flex flex-wrap items-baseline justify-between gap-2 py-3">
          <h3 className="rotulo">Alarmes ativos</h3>
          <span className="font-mono text-xs text-texto-3">
            {criticos} crítico(s) · reconhecimento manual
          </span>
        </div>
        {alarmes.length === 0 ? (
          <EstadoVazio titulo="Nenhum alarme ativo" descricao="Alarmes normalizados permanecem no histórico desta sessão." />
        ) : (
          <ul>{alarmes.map((item) => <LinhaAlarme key={item.id} item={item} reconhecer={reconhecer} />)}</ul>
        )}
        <h3 className="mt-5 border-t border-borda py-3 text-xs font-semibold tracking-wide text-texto-2 uppercase">
          Histórico recente
        </h3>
        {historicoAlarmes.length === 0 ? (
          <p className="pb-4 text-[13px] text-texto-3">Nenhum alarme normalizado nesta sessão.</p>
        ) : (
          <ul className="pb-3">{historicoAlarmes.slice(0, 10).map((item) => <LinhaAlarme key={`${item.id}-${item.ocorridoEm}`} item={item} />)}</ul>
        )}
      </div>

      <div id="painel-diagnostico" role="tabpanel" aria-labelledby="aba-diagnostico" tabIndex={0} hidden={ativa !== 'diagnostico'} className="px-1 py-2">
        <p className="py-2 text-[13px] text-texto-3">
          Regras determinísticas sobre sintomas observados. Indicações didáticas; confirme procedimentos da instalação.
        </p>
        <ListaDiagnosticos itens={diagnosticos} />
      </div>

      <div id="painel-eventos" role="tabpanel" aria-labelledby="aba-eventos" tabIndex={0} hidden={ativa !== 'eventos'} className="px-1 py-2">
        <p className="py-2 text-[13px] text-texto-3">Registro cronológico desta sessão; mais recentes primeiro.</p>
        {eventos.length === 0 ? (
          <EstadoVazio titulo="Nenhum evento registrado" descricao="Comandos, falhas, alarmes e transferências aparecerão aqui." />
        ) : (
          <ol>{eventos.map((evento) => <LinhaEvento key={evento.id} evento={evento} />)}</ol>
        )}
      </div>
    </section>
  );
}
