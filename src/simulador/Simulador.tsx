import { useEffect, useState } from 'react';
import { emVazaoNula, estadoGeral } from '../motor/simulacao';
import { useSimulacao } from '../store/simulacaoStore';
import type { TagEquipamento } from '../tipos/industrial';
import CabecalhoOperacional from './CabecalhoOperacional';
import { ID_CARTAO } from './cartoes';
import DiagramaProcesso from './DiagramaProcesso';
import { PainelEquipamentos, PainelProcesso } from './Instrumentos';
import AlarmesEventos from './AlarmesEventos';
import Etapa6 from './Etapa6';
import Aviso from './ui/Aviso';
import Painel from './ui/Painel';
import OrientacaoInicial from './OrientacaoInicial';
import { useMidia } from './useMidia';

function Legenda() {
  const itens = [
    { rotulo: 'Com escoamento', simbolo: <rect y="2" width="18" height="4" rx="1" className="fill-processo" /> },
    { rotulo: 'Sem escoamento', simbolo: <rect y="2" width="18" height="4" rx="1" className="fill-linha" /> },
    { rotulo: 'Rodando', simbolo: <rect x="5" width="8" height="8" rx="1.5" className="fill-equipamento-ativo" /> },
    { rotulo: 'Parada', simbolo: <rect x="5.75" y="0.75" width="6.5" height="6.5" rx="1.5" className="fill-none stroke-linha" strokeWidth="1.5" /> },
  ];
  return (
    <ul aria-label="Legenda do diagrama" className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-texto-3">
      {itens.map((item) => (
        <li key={item.rotulo} className="flex items-center gap-1.5">
          <svg width="18" height="8" viewBox="0 0 18 8" aria-hidden="true">
            {item.simbolo}
          </svg>
          {item.rotulo}
        </li>
      ))}
    </ul>
  );
}

export default function Simulador() {
  const planta = useSimulacao((s) => s.planta);
  const iniciarSimulacao = useSimulacao((s) => s.iniciarSimulacao);
  const [selecionado, setSelecionado] = useState<TagEquipamento | null>(null);
  const telaEstreita = useMidia('(max-width: 639px)');
  const bombasRodando = planta.conjuntos.filter((c) => c.estado === 'rodando').length;
  const vazaoNula = emVazaoNula(planta);

  useEffect(() => iniciarSimulacao(), [iniciarSimulacao]);

  function selecionar(tag: TagEquipamento) {
    setSelecionado(tag);
    // o foco vai para o painel do equipamento: no celular ele fica abaixo do diagrama, e o leitor de tela anuncia o título
    document.getElementById(ID_CARTAO[tag])?.focus();
  }

  return (
    <div className="flex flex-col xl:min-h-dvh">
      <CabecalhoOperacional
        estacao={estadoGeral(planta)}
        modo={planta.modo}
        bombasRodando={bombasRodando}
        totalBombas={planta.conjuntos.length}
        alarmesAtivos={planta.alarmesAtivos}
      />
      <OrientacaoInicial planta={planta} />

      {/*
        A prancha e a faixa de instrumentos formam a superfície ampla de trabalho; a consola fica ao lado.
        No celular, o P&ID vertical é preservado e os comandos vêm depois das leituras do processo.
      */}
      <main
        id="supervisorio"
        tabIndex={-1}
        className="grid gap-x-8 gap-y-7 p-4 xl:min-h-0 xl:flex-1 xl:grid-cols-[minmax(0,1.8fr)_minmax(360px,0.82fr)] xl:grid-rows-[minmax(0,1fr)_auto] amplo:grid-cols-[minmax(0,1.85fr)_minmax(400px,0.8fr)] amplo:grid-rows-[minmax(0,1fr)_auto]"
      >
        <Painel
          id="titulo-diagrama"
          titulo="Diagrama de processo"
          subtitulo="PRANCHA 01 · RECIRCULAÇÃO EM CIRCUITO FECHADO"
          complemento={<Legenda />}
          className="xl:col-start-1 xl:row-start-1"
          corpoClassName="flex flex-col px-0 py-3 xl:min-h-0 xl:py-4"
        >
          {/* anunciado uma vez quando a condição começa, como uma mudança de estado, nunca a cada atualização */}
          <Aviso tom="alerta" role="status" className="mb-3">
            {vazaoNula &&
              'Vazão nula: bomba rodando com a FCV-120 fechada. Condição não recomendada: o fluido preso aquece e pode danificar a bomba.'}
          </Aviso>
          <div className="prancha-processo xl:flex xl:min-h-0 xl:flex-1 xl:items-center xl:[container-type:size] amplo:min-h-[500px]">
            <DiagramaProcesso
              processo={planta.processo}
              conjuntos={planta.conjuntos}
              vazaoNula={vazaoNula}
              orientacao={telaEstreita ? 'vertical' : 'horizontal'}
              selecionado={selecionado}
              aoSelecionar={selecionar}
            />
          </div>
        </Painel>

        <PainelProcesso planta={planta} selecionado={selecionado} className="xl:col-start-1 xl:row-start-2" />

        <PainelEquipamentos
          planta={planta}
          selecionado={selecionado}
          className="xl:col-start-2 xl:row-span-2 xl:row-start-1"
        />
      </main>
      <AlarmesEventos className="mx-4 mb-8" />
      <Etapa6 />
    </div>
  );
}
