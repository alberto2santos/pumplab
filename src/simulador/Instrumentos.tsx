import { useEffect, useRef, type CSSProperties } from 'react';
import { bloqueioParada, bloqueioPartida, bloqueioReset, type Bloqueio } from '../motor/comandos';
import { INFORMACOES_FALHAS } from '../motor/falhas';
import { motivoBloqueioTransferenciaAutomatica } from '../motor/simulacao';
import { TAGS, TAGS_CONJUNTO } from '../motor/tags';
import { useSimulacao } from '../store/simulacaoStore';
import { situacaoBomba } from '../motor/simulacao';
import type { ConjuntoMotobomba, EstadoPlanta, SituacaoBomba, TagEquipamento } from '../tipos/industrial';
import { ID_CARTAO } from './cartoes';
import { formatarNumero, ROTULO_FUNCAO, ROTULO_SITUACAO_BOMBA } from './formatacao';
import Aviso from './ui/Aviso';
import BotaoComando from './ui/BotaoComando';
import Leitura from './ui/Leitura';
import Painel from './ui/Painel';
import Selo, { type TomSelo } from './ui/Selo';
import TextoComTags from './ui/TextoComTags';
import PainelFalhas from './PainelFalhas';

interface Props {
  planta: EstadoPlanta;
  selecionado: TagEquipamento | null;
  className?: string;
}

const TOM_SITUACAO: Record<SituacaoBomba, TomSelo> = {
  rodando: 'ativo',
  desacelerando: 'transicao',
  parada: 'inativo',
  em_falha: 'falha',
};

// Selection on the diagram becomes a drafting marker, not a highlighted card.
function classeSecao(selecionada: boolean) {
  return `border-l-2 px-3 py-4 outline-offset-[-2px] amplo:py-5 ${selecionada ? 'border-acento' : 'border-transparent'}`;
}

// os números principais do processo, grandes; no desktop ficam numa faixa logo abaixo do diagrama
export function PainelProcesso({ planta, selecionado, className = '' }: Props) {
  const { processo } = planta;
  return (
    <Painel
      id="titulo-processo"
      idSecao={ID_CARTAO['TK-100']}
      titulo="Indicadores de processo"
      subtitulo={`${TAGS.reservatorio} e linhas`}
      destacado={selecionado === 'TK-100'}
      className={className}
    >
      <dl className="grid grid-cols-2 gap-x-4 gap-y-4 px-1 py-4 sm:grid-cols-4 sm:gap-x-5 amplo:grid-cols-2">

        <Leitura destaque tag={TAGS.vazao} descricao="Vazão" valor={formatarNumero(processo.vazao, 0)} unidade="m³/h" />
        <Leitura destaque tag={TAGS.pressaoDescarga} descricao="Descarga" valor={formatarNumero(processo.pressaoDescarga, 1)} unidade="bar" />
        <Leitura destaque tag={TAGS.pressaoSuccao} descricao="Sucção" valor={formatarNumero(processo.pressaoSuccao, 1)} unidade="bar" />
        <Leitura destaque tag={TAGS.nivel} descricao={`Nível ${TAGS.reservatorio}`} valor={formatarNumero(processo.nivelReservatorio, 0)} unidade="%" />
      </dl>
    </Painel>
  );
}

function SecaoValvula({ planta, selecionada }: { planta: EstadoPlanta; selecionada: boolean }) {
  const solicitarAbertura = useSimulacao((s) => s.solicitarAberturaValvula);
  const { processo, aberturaSolicitada } = planta;

  return (
    <section id={ID_CARTAO['FCV-120']} tabIndex={-1} aria-labelledby="titulo-valvula" className={classeSecao(selecionada)}>
      <div className="flex items-start justify-between gap-3">
        <h3 id="titulo-valvula" className="text-sm font-semibold">
          <span className="whitespace-nowrap">{TAGS.valvula}</span> <span className="font-normal text-texto-3">· válvula de controle</span>
        </h3>
        <dl className="shrink-0">
          <Leitura tag={TAGS.valvula} descricao="Efetiva" valor={formatarNumero(processo.aberturaValvula, 0)} unidade="%" />
        </dl>
      </div>

      {/* o operador pede uma abertura; a efetiva, acima, é o que a válvula atingiu no curso do atuador */}
      <div className="mt-3 flex items-center gap-3">
        <label htmlFor="abertura-solicitada" className="shrink-0 text-[13px] text-texto-2">
          Solicitada
        </label>
        <input
          id="abertura-solicitada"
          type="range"
          min={0}
          max={100}
          step={1}
          value={aberturaSolicitada}
          aria-valuetext={`${aberturaSolicitada}%`}
          onChange={(evento) => solicitarAbertura(Number(evento.target.value))}
          className="controle-faixa min-w-0 flex-1"
          style={{ '--preenchimento': `${aberturaSolicitada}%` } as CSSProperties}
        />
        <output htmlFor="abertura-solicitada" className="w-14 shrink-0 text-right font-mono text-sm font-medium tabular-nums">
          {aberturaSolicitada}
          <span className="unidade ml-0.5">%</span>
        </output>
      </div>
      <div aria-hidden="true" className="ml-[4.5rem] mr-[4.25rem] mt-0.5 flex justify-between font-mono text-[11px] text-texto-2">
        <span>0</span>
        <span>25</span>
        <span>50</span>
        <span>75</span>
        <span>100</span>
      </div>
    </section>
  );
}

function MotivoBloqueio({ id, bloqueio, jaNaTela }: { id: string; bloqueio: Bloqueio | null; jaNaTela: boolean }) {
  if (!bloqueio) return null;
  // o intertravamento fica visível porque ensina a regra; os outros motivos já estão claros pelo estado na tela.
  // Logo depois de uma recusa o retorno repete o motivo, então a nota sai da tela mas segue ligada ao botão.
  const visivel =
    !jaNaTela &&
    ['intertravamento', 'bomba_em_falha', 'causa_ativa', 'rotor_em_movimento', 'temperatura_alta'].includes(bloqueio.motivo);
  return (
    <p id={id} className={visivel ? 'mt-3 text-[13px] leading-5 text-texto-2' : 'sr-only'}>
      <TextoComTags texto={bloqueio.mensagem} />
    </p>
  );
}

function FaceplateBomba({ planta, conjunto, selecionada }: { planta: EstadoPlanta; conjunto: ConjuntoMotobomba; selecionada: boolean }) {
  const partir = useSimulacao((s) => s.partirBomba);
  const parar = useSimulacao((s) => s.pararBomba);
  const resetar = useSimulacao((s) => s.resetarFalhaBomba);
  const retorno = useSimulacao((s) => s.ultimoRetorno);

  const tag = conjunto.bomba;
  const tags = TAGS_CONJUNTO[tag];
  const id = ID_CARTAO[tag];
  const situacao = situacaoBomba(conjunto);
  const bloqueioDePartida = bloqueioPartida(planta, tag);
  const bloqueioDeParada = bloqueioParada(planta, tag);
  const bloqueioDeReset = bloqueioReset(planta, tag);
  const retornoDestaBomba = retorno?.bomba === tag ? retorno : null;
  const recusaNaTela = retornoDestaBomba !== null && !retornoDestaBomba.aceito;
  const refRetorno = useRef<HTMLParagraphElement>(null);
  const sequenciaRetorno = retornoDestaBomba?.sequencia;

  // com zoom alto ou tela baixa o painel rola por dentro; o retorno do comando não pode ficar fora de vista
  useEffect(() => {
    if (sequenciaRetorno !== undefined) refRetorno.current?.scrollIntoView({ block: 'nearest' });
  }, [sequenciaRetorno]);

  return (
    <section id={id} tabIndex={-1} aria-labelledby={`${id}-titulo`} className={classeSecao(selecionada)}>
      <div className="flex items-baseline justify-between gap-3">
        {/* tag nunca quebra no hífen: "M-" numa linha e "101" na outra não identifica equipamento nenhum */}
        <h3 id={`${id}-titulo`} className="text-sm font-semibold">
          <span className="whitespace-nowrap">{tag}</span>{' '}
          <span className="font-normal text-texto-3">
            · bomba {ROTULO_FUNCAO[conjunto.funcao].toLowerCase()} · <span className="whitespace-nowrap">{tags.motor}</span>
          </span>
        </h3>
        <Selo tom={TOM_SITUACAO[situacao]}>{ROTULO_SITUACAO_BOMBA[situacao]}</Selo>
      </div>

      <dl className="mt-3 grid grid-cols-3 gap-x-3 gap-y-2">
        <Leitura tag={tags.corrente} descricao="Corrente" valor={formatarNumero(conjunto.leituras.corrente, 1)} unidade="A" />
        <Leitura tag={tags.temperatura} descricao="Temperatura" descricaoCurta="Temp." valor={formatarNumero(conjunto.leituras.temperatura, 0)} unidade="°C" />
        <Leitura tag={tags.vibracao} descricao="Vibração" valor={formatarNumero(conjunto.leituras.vibracao, 1)} unidade="mm/s" />
      </dl>

      {conjunto.protecaoTermica.atuada && (
        <p className="mt-3 border-l-2 border-alerta pl-2 text-[13px] leading-5 text-alerta">
          Desarme térmico
          {conjunto.protecaoTermica.causas.length > 0 &&
            ` · ${conjunto.protecaoTermica.causas
              .map((causa) => INFORMACOES_FALHAS.find((info) => info.tipo === causa)?.nome ?? causa)
              .join(' + ')}`}
          . Remova a causa e aguarde o resfriamento para resetar.
        </p>
      )}

      <div className="mt-4 flex gap-2">
        {conjunto.protecaoTermica.atuada ? (
          <BotaoComando rotulo="Reset" alvo={tag} icone="resetar" bloqueio={bloqueioDeReset} idMotivo={`${id}-motivo-reset`} aoClicar={() => resetar(tag)} />
        ) : (
          <BotaoComando rotulo="Partir" alvo={tag} icone="partir" bloqueio={bloqueioDePartida} idMotivo={`${id}-motivo-partida`} aoClicar={() => partir(tag)} />
        )}
        <BotaoComando rotulo="Parar" alvo={tag} icone="parar" bloqueio={bloqueioDeParada} idMotivo={`${id}-motivo-parada`} aoClicar={() => parar(tag)} />
      </div>

      <MotivoBloqueio id={`${id}-motivo-partida`} bloqueio={bloqueioDePartida} jaNaTela={recusaNaTela} />
      <MotivoBloqueio id={`${id}-motivo-parada`} bloqueio={bloqueioDeParada} jaNaTela={recusaNaTela} />
      {conjunto.protecaoTermica.atuada && (
        <MotivoBloqueio id={`${id}-motivo-reset`} bloqueio={bloqueioDeReset} jaNaTela={recusaNaTela} />
      )}

      {/* a região existe sempre, vazia, para o leitor de tela anunciar quando o retorno chegar */}
      <p ref={refRetorno} role="status" className="text-[13px] leading-5 text-texto-2">
        {retornoDestaBomba && (
          <span key={retornoDestaBomba.sequencia} className="mt-3 block">
            <strong className="text-texto">
              {retornoDestaBomba.acao === 'transferencia_automatica'
                ? 'Transferência concluída: '
                : retornoDestaBomba.acao === 'resetar'
                  ? retornoDestaBomba.aceito
                    ? 'Reset aceito: '
                    : 'Reset recusado: '
                  : retornoDestaBomba.aceito
                    ? 'Comando aceito: '
                    : 'Comando recusado: '}
            </strong>
            {retornoDestaBomba.motivo === 'modo_automatico' ? (
              // a nota do automático, no topo do painel, já explica na tela; o leitor de tela recebe a frase completa
              <>
                <span aria-hidden="true">bombas em modo automático.</span>
                <span className="sr-only">{retornoDestaBomba.mensagem}</span>
              </>
            ) : (
              <TextoComTags texto={retornoDestaBomba.mensagem} />
            )}
          </span>
        )}
      </p>
    </section>
  );
}

// equipamentos que o operador comanda: a FCV-120 e um faceplate por bomba
export function PainelEquipamentos({ planta, selecionado, className = '' }: Props) {
  const transferenciaPendente =
    planta.modo === 'automatico' &&
    planta.conjuntos[0].estado === 'em_falha' &&
    planta.conjuntos[1].estado !== 'rodando';
  const motivoTransferencia = transferenciaPendente ? motivoBloqueioTransferenciaAutomatica(planta) : null;
  const operacaoSecaAtiva = planta.falhas.some(
    (falha) => falha.tipo === 'operacao_seca' && (falha.ativa || falha.severidade > 0),
  );

  return (
    <Painel
      id="titulo-equipamentos"
      titulo="Equipamentos e comandos"
      className={className}
      corpoClassName="divide-y divide-borda xl:overflow-y-auto"
    >
      {planta.modo === 'automatico' && (
        <div className="px-4 py-3">
          <Aviso tom="info">
            <strong className="text-texto">Automático:</strong> partida e parada manuais bloqueadas. A transferência
            P-101 → P-102 aguarda rotação zero e verificação do circuito.
          </Aviso>
        </div>
      )}
      {motivoTransferencia && (
        <div className="px-4 py-3">
          <Aviso tom="alerta">{motivoTransferencia}</Aviso>
        </div>
      )}
      {operacaoSecaAtiva && (
        <div className="px-4 py-3">
          <Aviso tom="alerta" role="alert">
            <strong>RISCO CRÍTICO · operação a seco:</strong> pode danificar a bomba e os selos. A ausência de desarme
            imediato por esta falha isolada é uma simplificação didática; a proteção térmica continua ativa.
          </Aviso>
        </div>
      )}
      <SecaoValvula planta={planta} selecionada={selecionado === 'FCV-120'} />
      {planta.conjuntos.map((conjunto) => (
        <FaceplateBomba key={conjunto.bomba} planta={planta} conjunto={conjunto} selecionada={selecionado === conjunto.bomba} />
      ))}
      <PainelFalhas planta={planta} />
    </Painel>
  );
}
