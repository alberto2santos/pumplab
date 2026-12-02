import { TAGS } from '../../motor/tags';
import { ConjuntoNoDiagrama, DadoInstrumento, Filtro, PlacaOrificio, SetaFluxo, Tanque, Tubo, ValvulaControle, ValvulaRetencao } from './simbolos';
import type { AreaClicavel, CaixaVisao, DadosDesenho } from './tipos';

// desenho para telas largas: o processo corre da esquerda para a direita e volta por cima até o TK-100
export const VISAO_HORIZONTAL: CaixaVisao = { x: 0, y: 56, largura: 900, altura: 456 };

export const AREAS_HORIZONTAL: AreaClicavel[] = [
  { tag: 'TK-100', descricao: 'reservatório', x: 24, y: 194, largura: 172, altura: 300 },
  { tag: 'P-101', descricao: 'conjunto motobomba', x: 480, y: 262, largura: 182, altura: 156 },
  { tag: 'P-102', descricao: 'conjunto motobomba', x: 700, y: 262, largura: 182, altura: 156 },
  { tag: 'FCV-120', descricao: 'válvula de controle da descarga', x: 268, y: 60, largura: 112, altura: 130 },
];

export function DesenhoHorizontal({ conjuntos, nivel, escoa, texto, vazaoNula, valvulaFechada }: DadosDesenho) {
  return (
    <>
      <Tubo d="M 190 430 H 460" escoando={escoa.total} />
      <Tubo d="M 460 430 H 680 V 310 H 717" escoando={escoa['P-102']} />
      <Tubo d="M 460 430 V 310 H 497" escoando={escoa['P-101']} />
      <Tubo d="M 530 270 V 110" escoando={escoa['P-101']} />
      <Tubo d="M 750 270 V 110 H 530" escoando={escoa['P-102']} />
      <Tubo d="M 530 110 H 110 V 200" escoando={escoa.total} />

      {escoa.total && (
        <g>
          <SetaFluxo x={213} y={430} angulo={0} />
          <SetaFluxo x={490} y={110} angulo={180} />
          <SetaFluxo x={172} y={110} angulo={180} />
          <SetaFluxo x={110} y={162} angulo={90} />
        </g>
      )}
      {escoa['P-101'] && <SetaFluxo x={530} y={238} angulo={-90} />}
      {escoa['P-102'] && (
        <g>
          <SetaFluxo x={750} y={238} angulo={-90} />
          <SetaFluxo x={640} y={110} angulo={180} />
        </g>
      )}

      {/* sem a retenção, a água da bomba que está rodando voltaria pela bomba parada */}
      <ValvulaRetencao x={530} y={196} orientacao="vertical" />
      <ValvulaRetencao x={750} y={196} orientacao="vertical" />

      <g className="stroke-texto-3" fill="none" strokeWidth={1} strokeDasharray="3 3">
        <path d="M 360 433 V 446" />
        <path d="M 448 113 V 128" />
        <path d="M 202 124 V 128" />
      </g>

      <Tanque x={30} y={200} largura={160} altura={250} nivel={nivel} />
      <text x={110} y={474} fontSize={15} fontWeight={600} textAnchor="middle" className="fill-texto">
        {TAGS.reservatorio}
      </text>
      <text x={110} y={491} fontSize={12} textAnchor="middle" className="fill-texto-3">
        reservatório
      </text>

      <Filtro x={255} y={430} orientacao="horizontal" />
      <text x={255} y={470} fontSize={13} textAnchor="middle" className="fill-texto-2 font-mono">
        {TAGS.filtro}
      </text>

      <ConjuntoNoDiagrama conjunto={conjuntos[0]} x={530} y={310} />
      <ConjuntoNoDiagrama conjunto={conjuntos[1]} x={750} y={310} />

      <ValvulaControle x={324} y={110} orientacao="horizontal" alerta={vazaoNula} fechada={valvulaFechada} />
      <PlacaOrificio x={202} y={110} orientacao="horizontal" />

      <DadoInstrumento tag={TAGS.nivel} valor={texto.nivel} unidade="%" x={52} y={214} />
      <DadoInstrumento tag={TAGS.pressaoSuccao} valor={texto.succao} unidade="bar" x={302} y={446} />
      <DadoInstrumento tag={TAGS.vazao} valor={texto.vazao} unidade="m³/h" x={144} y={128} />
      <DadoInstrumento tag={TAGS.valvula} valor={texto.valvula} unidade="%" x={276} y={128} largura={96} alerta={vazaoNula} />
      <DadoInstrumento tag={TAGS.pressaoDescarga} valor={texto.descarga} unidade="bar" x={390} y={128} />

      {vazaoNula && (
        <text x={324} y={204} fontSize={12} fontWeight={600} letterSpacing={1} textAnchor="middle" className="fill-alerta">
          VAZÃO NULA · NÃO RECOMENDADO
        </text>
      )}
    </>
  );
}
