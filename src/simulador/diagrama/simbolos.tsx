import { situacaoBomba } from '../../motor/simulacao';
import { TAGS_CONJUNTO } from '../../motor/tags';
import type { ConjuntoMotobomba, EstadoBomba, SituacaoBomba } from '../../tipos/industrial';
import { ROTULO_FUNCAO, ROTULO_SITUACAO_BOMBA } from '../formatacao';
import type { Orientacao } from './tipos';

// tubulação: azul de processo só onde a água está de fato escoando, cinza onde está parada
export function Tubo({ d, escoando }: { d: string; escoando: boolean }) {
  return <path d={d} fill="none" strokeWidth={6} strokeLinejoin="round" className={escoando ? 'stroke-processo' : 'stroke-linha'} />;
}

export function SetaFluxo({ x, y, angulo }: { x: number; y: number; angulo: number }) {
  return <path d="M -7 -8 L 8 0 L -7 8 Z" transform={`translate(${x} ${y}) rotate(${angulo})`} className="fill-processo" />;
}

interface PropsDado {
  tag: string;
  valor: string;
  unidade: string;
  x: number;
  y: number;
  largura?: number;
  compacto?: boolean;
  alerta?: boolean;
}

// Technical faceplate: squared paper, a calibrated rule and open value typography.
export function DadoInstrumento({ tag, valor, unidade, x, y, largura, compacto = false, alerta = false }: PropsDado) {
  const medidas = compacto
    ? { largura: largura ?? 100, altura: 40, tag: 11, linhaTag: 14, valor: 18, linhaValor: 33, unidade: 11 }
    : { largura: largura ?? 116, altura: 48, tag: 12, linhaTag: 17, valor: 20, linhaValor: 39, unidade: 12 };

  return (
    <g>
      <rect
        x={x}
        y={y}
        width={medidas.largura}
        height={medidas.altura}
        className="fill-superficie"
      />
      <path
        d={`M ${x} ${y + 4} V ${y} H ${x + medidas.largura} M ${x} ${y + medidas.altura} H ${x + medidas.largura}`}
        className={alerta ? 'stroke-alerta' : 'stroke-borda-forte'}
        strokeWidth={alerta ? 2 : 1}
      />
      <text x={x + 8} y={y + medidas.linhaTag} fontSize={medidas.tag} letterSpacing={0.5} className="fill-texto-2 font-mono">
        {tag}
      </text>
      <text x={x + 8} y={y + medidas.linhaValor} fontSize={medidas.valor} fontWeight={500} className={alerta ? 'fill-alerta font-mono' : 'fill-texto font-mono'}>
        {valor}
        <tspan dx={4} fontSize={medidas.unidade} fontWeight={400} className="fill-texto-2">
          {unidade}
        </tspan>
      </text>
    </g>
  );
}

// retenção: gravata com a metade de montante cheia e a vazada do lado para onde a água segue
export function ValvulaRetencao({ x, y, orientacao }: { x: number; y: number; orientacao: Orientacao }) {
  const [vazada, cheia] =
    orientacao === 'vertical'
      ? [`${x - 11},${y - 15} ${x + 11},${y - 15} ${x},${y}`, `${x},${y} ${x - 11},${y + 15} ${x + 11},${y + 15}`]
      : [`${x + 15},${y - 11} ${x + 15},${y + 11} ${x},${y}`, `${x},${y} ${x - 15},${y - 11} ${x - 15},${y + 11}`];
  return (
    <g className="stroke-linha" strokeWidth={2} strokeLinejoin="round">
      <polygon points={vazada} className="fill-superficie" />
      <polygon points={cheia} className="fill-linha" />
    </g>
  );
}

const PREENCHIMENTO: Record<EstadoBomba, string> = {
  rodando: 'fill-equipamento-ativo',
  parada: 'fill-equipamento-inativo',
  em_falha: 'fill-equipamento-inativo',
};

// marcador da situação: cheio rodando, meio cheio desacelerando, vazado parado; a forma diz o estado, não só a cor
function MarcadorSituacao({ x, y, situacao }: { x: number; y: number; situacao: SituacaoBomba }) {
  if (situacao === 'rodando') return <rect x={x} y={y} width={8} height={8} rx={1.5} className="fill-equipamento-ativo" />;
  if (situacao === 'em_falha') return <rect x={x} y={y} width={8} height={8} rx={1.5} className="fill-falha" />;
  return (
    <g>
      {situacao === 'desacelerando' && <rect x={x} y={y} width={4} height={8} className="fill-equipamento-ativo" />}
      <rect x={x} y={y} width={8} height={8} rx={1.5} className="fill-none stroke-linha" strokeWidth={1.5} />
    </g>
  );
}

// conjunto motobomba centrado na carcaça: bocal de descarga em cima, sucção pela esquerda, motor à direita
export function ConjuntoNoDiagrama({ conjunto, x, y }: { conjunto: ConjuntoMotobomba; x: number; y: number }) {
  const rodando = conjunto.estado === 'rodando';
  const emFalha = conjunto.estado === 'em_falha';
  const contorno = emFalha ? 'stroke-falha' : 'stroke-linha';
  const preenchimento = PREENCHIMENTO[conjunto.estado];
  const situacao = situacaoBomba(conjunto);

  return (
    <g>
      <path
        d={`M ${x - 24} ${y + 30} L ${x + 24} ${y + 30} L ${x + 36} ${y + 50} L ${x - 36} ${y + 50} Z`}
        className={`${preenchimento} ${contorno}`}
        strokeWidth={2}
      />
      <rect x={x - 8} y={y - 40} width={16} height={12} className={`${preenchimento} ${contorno}`} strokeWidth={2} />
      <circle cx={x} cy={y} r={33} className={`${preenchimento} ${contorno}`} strokeWidth={2.5} />
      <circle cx={x} cy={y} r={11} fill="none" className={rodando ? 'stroke-superficie' : 'stroke-linha'} strokeWidth={1.5} />
      <circle cx={x} cy={y} r={3.5} className={rodando ? 'fill-superficie' : 'fill-linha'} />
      <rect x={x + 33} y={y - 6} width={17} height={12} className="fill-linha" />

      {/* motor com a própria tag no corpo; o texto inverte de cor junto com o preenchimento */}
      <rect x={x + 50} y={y - 23} width={64} height={46} rx={1} className={`${preenchimento} ${contorno}`} strokeWidth={2.5} />
      <text x={x + 82} y={y + 5} fontSize={13} fontWeight={600} textAnchor="middle" className={`font-mono ${rodando ? 'fill-superficie' : 'fill-texto-2'}`}>
        {TAGS_CONJUNTO[conjunto.bomba].motor}
      </text>

      <text x={x} y={y + 74} fontSize={16} fontWeight={600} textAnchor="middle" className="fill-texto">
        {conjunto.bomba}
      </text>
      <text x={x + 82} y={y + 74} fontSize={12} textAnchor="middle" className="fill-texto-3">
        {ROTULO_FUNCAO[conjunto.funcao].toLowerCase()}
      </text>

      <path d={`M ${x - 27} ${y + 109} H ${x + 109}`} className="stroke-borda-forte" strokeWidth={1} />
      <MarcadorSituacao x={x - 18} y={y + 91} situacao={situacao} />
      <text
        x={x - 4}
        y={y + 99}
        fontSize={11}
        fontWeight={600}
        letterSpacing={0.4}
        className={`xl:text-[12px] amplo:text-[11px] ${emFalha ? 'fill-falha-texto' : situacao === 'rodando' ? 'fill-processo' : 'fill-texto-2'}`}
      >
        {ROTULO_SITUACAO_BOMBA[situacao].toUpperCase()}
      </text>
    </g>
  );
}

// TK-100 com a superfície da água marcada e escala a cada 25%
export function Tanque({ x, y, largura, altura, nivel }: { x: number; y: number; largura: number; altura: number; nivel: number }) {
  const fundo = y + altura - 3;
  const alturaUtil = altura - 6;
  const superficie = fundo - (alturaUtil * nivel) / 100;
  return (
    <g>
      <rect x={x} y={y} width={largura} height={altura} className="fill-superficie-2" />
      <rect x={x + 3} y={superficie} width={largura - 6} height={fundo - superficie} className="fill-agua" />
      <path d={`M ${x + 3} ${superficie} H ${x + largura - 3}`} className="stroke-processo" strokeWidth={2} />
      <g className="stroke-borda-forte" strokeWidth={1.5}>
        {[0.25, 0.5, 0.75].map((f) => (
          <path key={f} d={`M ${x + largura - 14} ${fundo - alturaUtil * f} H ${x + largura - 3}`} />
        ))}
      </g>
      <rect x={x} y={y} width={largura} height={altura} fill="none" className="stroke-linha" strokeWidth={2.5} />
    </g>
  );
}

// cesto de filtro centrado na tubulação
export function Filtro({ x, y, orientacao }: { x: number; y: number; orientacao: Orientacao }) {
  const [l, a] = orientacao === 'horizontal' ? [46, 32] : [32, 46];
  return (
    <g>
      <rect x={x - l / 2} y={y - a / 2} width={l} height={a} className="fill-superficie-2 stroke-linha" strokeWidth={2} />
      <path d={`M ${x - l / 2 + 4} ${y + a / 2 - 4} L ${x + l / 2 - 4} ${y - a / 2 + 4}`} className="stroke-linha" strokeWidth={1.5} strokeDasharray="4 3" />
    </g>
  );
}

// válvula de controle: corpo em gravata, haste e atuador de diafragma; corpo cheio quando fechada
export function ValvulaControle(props: { x: number; y: number; orientacao: Orientacao; alerta: boolean; fechada: boolean }) {
  const { x, y, orientacao, alerta, fechada } = props;
  const contorno = alerta ? 'stroke-alerta' : 'stroke-linha';
  const corpo =
    orientacao === 'horizontal'
      ? `${x - 20},${y - 13} ${x - 20},${y + 13} ${x},${y} ${x + 20},${y - 13} ${x + 20},${y + 13} ${x},${y}`
      : `${x - 13},${y - 20} ${x + 13},${y - 20} ${x},${y} ${x - 13},${y + 20} ${x + 13},${y + 20} ${x},${y}`;
  const haste = orientacao === 'horizontal' ? `M ${x} ${y} V ${y - 26}` : `M ${x} ${y} H ${x + 26}`;
  const atuador =
    orientacao === 'horizontal'
      ? `M ${x - 18} ${y - 26} A 18 18 0 0 1 ${x + 18} ${y - 26} Z`
      : `M ${x + 26} ${y - 18} A 18 18 0 0 1 ${x + 26} ${y + 18} Z`;
  return (
    <g>
      <path d={haste} className={contorno} strokeWidth={2} />
      <path d={atuador} className={`fill-superficie-2 ${contorno}`} strokeWidth={2} />
      <polygon points={corpo} className={`${fechada ? 'fill-linha' : 'fill-superficie-2'} ${contorno}`} strokeWidth={2} strokeLinejoin="round" />
    </g>
  );
}

// placa de orifício do medidor de vazão: duas barras atravessando a tubulação
export function PlacaOrificio({ x, y, orientacao }: { x: number; y: number; orientacao: Orientacao }) {
  const d = orientacao === 'horizontal' ? `M ${x - 4} ${y - 12} V ${y + 12} M ${x + 4} ${y - 12} V ${y + 12}` : `M ${x - 12} ${y - 4} H ${x + 12} M ${x - 12} ${y + 4} H ${x + 12}`;
  return <path d={d} className="stroke-texto-2" strokeWidth={2.5} />;
}
