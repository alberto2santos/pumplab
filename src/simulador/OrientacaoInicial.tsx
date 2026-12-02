import { useEffect, useState } from 'react';
import { estadoGeral } from '../motor/simulacao';
import { NOME_ESTACAO } from '../motor/tags';
import type { EstadoEstacao, EstadoPlanta } from '../tipos/industrial';
import { ROTULO_ESTADO_ESTACAO } from './formatacao';
import { ID_PAINEL_FALHAS } from './PainelFalhas';
import Selo, { type TomSelo } from './ui/Selo';

const CHAVE_DISPENSA = 'pumplab:orientacao-inicial:dispensada';

const TOM_ESTACAO: Record<EstadoEstacao, TomSelo> = {
  normal: 'ativo',
  parada: 'inativo',
  alarme: 'alerta',
  falha: 'falha',
};

function mostrarOrientacao() {
  return sessionStorage.getItem(CHAVE_DISPENSA) !== 'sim';
}

export default function OrientacaoInicial({ planta }: { planta: EstadoPlanta }) {
  const [dispensada, setDispensada] = useState(() => !mostrarOrientacao());
  const estacao = estadoGeral(planta);
  const existeFalhaAtiva = planta.falhas.some((falha) => falha.ativa);
  const bombaRodando = planta.conjuntos.some((conjunto) => conjunto.estado === 'rodando');
  const visivel = !dispensada && !existeFalhaAtiva && mostrarOrientacao();

  useEffect(() => {
    if (!existeFalhaAtiva) return;
    sessionStorage.setItem(CHAVE_DISPENSA, 'sim');
  }, [existeFalhaAtiva]);

  function irParaLaboratorio() {
    const painel = document.getElementById(ID_PAINEL_FALHAS);
    if (!(painel instanceof HTMLDetailsElement)) {
      throw new Error('Painel do Laboratório de Falhas não encontrado.');
    }

    const resumo = painel.querySelector('summary');
    if (!resumo) throw new Error('Resumo do Laboratório de Falhas não encontrado.');

    painel.open = true;
    resumo.focus();
    resumo.scrollIntoView({ block: 'center', behavior: 'auto' });
  }

  function dispensar() {
    sessionStorage.setItem(CHAVE_DISPENSA, 'sim');
    setDispensada(true);
  }

  if (!visivel) return null;

  return (
    <section aria-labelledby="titulo-orientacao-inicial" className="border-b border-borda bg-superficie">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 gap-y-2 px-4 py-1 sm:gap-x-5 sm:px-4 sm:py-2 xl:px-6">
        <div className="min-w-0 border-l-2 border-acento pl-3">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <p className="rotulo">{NOME_ESTACAO}</p>
            <Selo tom={TOM_ESTACAO[estacao]}>{ROTULO_ESTADO_ESTACAO[estacao]}</Selo>
            <h2 id="titulo-orientacao-inicial" className="max-sm:sr-only text-sm font-semibold text-texto">
              Experimente sua primeira falha
            </h2>
          </div>
          <p className="mt-1 text-[13px] leading-4 text-texto-2 max-sm:mt-0.5">
            {bombaRodando ? 'Estação em funcionamento.' : 'Estação parada.'}
            <span className="hidden sm:inline">
              {' '}
              Explore o processo e descubra como pequenas alterações podem afetar uma estação de bombeamento. Ative uma
              condição no Laboratório de Falhas e acompanhe as alterações nos instrumentos.
            </span>
            <span className="sm:hidden"> Explore o processo: ative uma falha e acompanhe as leituras.</span>
          </p>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={irParaLaboratorio}
            className="inline-flex min-h-11 items-center justify-center whitespace-nowrap border-2 border-acento bg-interacao px-2 text-[13px] font-bold tracking-wide text-texto-acao hover:bg-acento hover:text-superficie focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-acento sm:px-3"
          >
            Experimentar uma falha
          </button>
          <button
            type="button"
            onClick={dispensar}
            className="inline-flex min-h-11 items-center justify-center px-2 text-[13px] font-medium text-texto-2 underline-offset-4 hover:text-texto hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-acento"
            aria-label="Dispensar orientação inicial"
          >
            <span className="max-sm:sr-only">Dispensar</span>
            <svg className="hidden max-sm:block" aria-hidden="true" viewBox="0 0 12 12" width="12" height="12">
              <path d="m2 2 8 8m0-8-8 8" fill="none" stroke="currentColor" strokeWidth="1.5" />
            </svg>
          </button>
        </div>
      </div>
    </section>
  );
}
