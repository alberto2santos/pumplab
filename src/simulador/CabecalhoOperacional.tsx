import type { ReactNode } from 'react';
import { NOME_ESTACAO } from '../motor/tags';
import { useSimulacao } from '../store/simulacaoStore';
import type { EstadoEstacao, ModoOperacao } from '../tipos/industrial';
import { ROTULO_ESTADO_ESTACAO, ROTULO_MODO } from './formatacao';
import Selo, { type TomSelo } from './ui/Selo';
import AlternadorTema from '../tema/AlternadorTema';

interface Props {
  estacao: EstadoEstacao;
  modo: ModoOperacao;
  bombasRodando: number;
  totalBombas: number;
  alarmesAtivos: number;
}

const MODOS: ModoOperacao[] = ['manual', 'automatico'];

const TOM_ESTACAO: Record<EstadoEstacao, TomSelo> = {
  normal: 'ativo',
  parada: 'inativo',
  alarme: 'alerta',
  falha: 'falha',
};

// no celular cada indicador é uma célula da faixa; no desktop eles se separam por uma linha fina, sem caixas
function Indicador({ rotulo, children }: { rotulo: string; children: ReactNode }) {
  return (
    <div className="flex shrink-0 flex-col justify-center px-3 py-2 whitespace-nowrap xl:border-l xl:border-borda xl:px-4 xl:py-0">
      <dt className="rotulo">{rotulo}</dt>
      <dd className="text-sm leading-5 font-semibold tabular-nums">{children}</dd>
    </div>
  );
}

function SeletorModo({ modo }: { modo: ModoOperacao }) {
  const definirModo = useSimulacao((s) => s.definirModo);

  return (
    <fieldset className="w-full whitespace-nowrap xl:w-auto xl:border-l xl:border-borda xl:pl-4">
      <legend className="rotulo float-left w-full xl:mb-0.5">Modo de operação</legend>
      <div className="clear-both mt-1 flex gap-5 border-b border-borda-forte xl:mt-0 xl:w-52">
        {MODOS.map((opcao) => (
          <label key={opcao} className="relative flex-1">
            <input
              type="radio"
              name="modo-operacao"
              value={opcao}
              checked={modo === opcao}
              onChange={() => definirModo(opcao)}
              className="peer sr-only"
            />
            <span className="relative block cursor-pointer px-2 py-2 text-center text-sm font-semibold text-texto-2 after:absolute after:inset-x-0 after:-bottom-px after:h-[3px] after:bg-transparent peer-checked:text-texto peer-checked:after:bg-acento peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-acento hover:text-texto xl:py-1">
              {ROTULO_MODO[opcao]}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

// o contador de alarmes volta para cá na etapa 5, junto com o sistema de alarmes; antes disso seria um zero sem significado
export default function CabecalhoOperacional({ estacao, modo, bombasRodando, totalBombas, alarmesAtivos }: Props) {
  return (
    <header className="relative border-b-2 border-borda-forte bg-superficie">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3 xl:min-h-[68px] xl:flex-nowrap xl:gap-x-0 xl:py-2">
        <h1 className="order-1 flex min-w-0 items-center gap-3 whitespace-nowrap max-sm:w-[232px] max-sm:flex-none max-sm:max-w-[calc(100%-118px)] xl:mr-auto xl:pr-5">
          <img src="/logo.svg" width="32" height="32" alt="" className="h-8 w-8 shrink-0" />
          <span className="flex flex-col leading-none">
            <span className="text-[22px] font-bold tracking-tight text-texto">PumpLab</span>
            <span className="mt-1 font-mono text-xs tracking-[0.12em] text-texto-2 uppercase max-sm:tracking-normal">Industrial Engineering Lab</span>
          </span>
          <span aria-hidden="true" className="mx-1 h-8 w-px bg-borda-forte max-sm:hidden" />
          <span className="flex min-w-0 flex-col gap-0.5 font-normal max-sm:hidden">
            <span className="font-mono text-xs font-medium text-texto">{NOME_ESTACAO}</span>
            <span className="hidden truncate text-xs text-texto-2 sm:inline">Estação de bombeamento</span>
          </span>
        </h1>

        <div className="order-2 ml-auto flex items-center gap-1 max-sm:absolute max-sm:top-0 max-sm:right-2 xl:order-2 xl:ml-0">
          <a
            href="/guia"
            aria-label="Guia do Simulador"
            className="inline-flex min-h-11 w-[76px] shrink-0 items-center justify-center px-2 py-2 text-center text-[13px] font-medium leading-4 text-texto-2 underline-offset-4 hover:text-texto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-acento sm:w-auto sm:whitespace-nowrap"
          >
            Guia do Simulador
          </a>
          <AlternadorTema />
        </div>

        <a
          href="#limitacoes"
          className="order-2 ml-auto shrink-0 border border-acento px-2 py-1 text-xs font-semibold tracking-[0.1em] text-acento uppercase no-underline hover:bg-acento hover:text-superficie max-sm:order-5 max-sm:ml-0 max-sm:flex max-sm:min-h-11 max-sm:w-full max-sm:items-center max-sm:justify-end xl:order-5 xl:ml-5"
        >
          Simulação didática<span className="hidden 2xl:inline"> · valores ilustrativos</span>
        </a>

        <dl className="order-3 grid w-full grid-cols-2 divide-x divide-borda border-y border-borda xl:flex xl:w-auto xl:divide-x-0 xl:border-y-0">
          <Indicador rotulo="Estado geral">
            <Selo tom={TOM_ESTACAO[estacao]} grande>
              {ROTULO_ESTADO_ESTACAO[estacao]}
            </Selo>
          </Indicador>
          <Indicador rotulo="Bombas">
            {bombasRodando}
            <span className="font-normal text-texto-2"> de {totalBombas}</span>
            {/* no celular a célula é estreita; o leitor de tela continua ouvindo a frase inteira */}
            <span className="sr-only font-normal text-texto-2 sm:not-sr-only"> rodando</span>
          </Indicador>
          <Indicador rotulo="Alarmes ativos">
            <Selo tom={alarmesAtivos > 0 ? 'alerta' : 'inativo'} grande>
              {alarmesAtivos}
            </Selo>
          </Indicador>
        </dl>

        <div className="order-4 w-full xl:w-auto">
          <SeletorModo modo={modo} />
        </div>
      </div>
    </header>
  );
}
