import { TAGS } from '../../motor/tags';
import { ConjuntoNoDiagrama, DadoInstrumento, Filtro, PlacaOrificio, SetaFluxo, Tanque, Tubo, ValvulaControle, ValvulaRetencao } from './simbolos';
import type { AreaClicavel, CaixaVisao, DadosDesenho } from './tipos';

/*
  Desenho próprio para celular, em vez de encolher o horizontal: o processo vira uma alça vertical.
  TK-100 no alto, sucção descendo pela esquerda, bombas empilhadas no meio e descarga subindo pela direita
  (PT-120, FCV-120 e FT-120) até voltar por cima ao reservatório. Na largura do celular a escala fica perto
  de 1:1, então 18 unidades de texto viram 18 px na tela.
*/
export const VISAO_VERTICAL: CaixaVisao = { x: 0, y: 0, largura: 360, altura: 700 };

export const AREAS_VERTICAL: AreaClicavel[] = [
  { tag: 'TK-100', descricao: 'reservatório', x: 16, y: 10, largura: 176, altura: 226 },
  { tag: 'FCV-120', descricao: 'válvula de controle da descarga', x: 186, y: 144, largura: 172, altura: 52 },
  { tag: 'P-101', descricao: 'conjunto motobomba', x: 78, y: 366, largura: 186, altura: 158 },
  { tag: 'P-102', descricao: 'conjunto motobomba', x: 78, y: 540, largura: 186, altura: 158 },
];

export function DesenhoVertical({ conjuntos, nivel, escoa, texto, vazaoNula, valvulaFechada }: DadosDesenho) {
  return (
    <>
      <Tubo d="M 60 230 V 412" escoando={escoa.total} />
      <Tubo d="M 60 412 H 97" escoando={escoa['P-101']} />
      <Tubo d="M 60 412 V 586 H 97" escoando={escoa['P-102']} />
      <Tubo d="M 130 380 V 372 H 310" escoando={escoa['P-101']} />
      <Tubo d="M 130 554 V 546 H 310 V 372" escoando={escoa['P-102']} />
      <Tubo d="M 310 372 V 28 H 150 V 60" escoando={escoa.total} />

      {escoa.total && (
        <g>
          <SetaFluxo x={60} y={305} angulo={90} />
          <SetaFluxo x={310} y={318} angulo={-90} />
          <SetaFluxo x={230} y={28} angulo={180} />
          <SetaFluxo x={150} y={46} angulo={90} />
        </g>
      )}
      {escoa['P-101'] && <SetaFluxo x={205} y={372} angulo={0} />}
      {escoa['P-102'] && (
        <g>
          <SetaFluxo x={60} y={500} angulo={90} />
          <SetaFluxo x={205} y={546} angulo={0} />
          <SetaFluxo x={310} y={460} angulo={-90} />
        </g>
      )}

      {/* sem a retenção, a água da bomba que está rodando voltaria pela bomba parada */}
      <ValvulaRetencao x={262} y={372} orientacao="horizontal" />
      <ValvulaRetencao x={262} y={546} orientacao="horizontal" />

      <path d="M 63 330 H 76" className="stroke-texto-3" fill="none" strokeWidth={1} strokeDasharray="3 3" />

      <text x={24} y={30} fontSize={14} fontWeight={600} className="fill-texto">
        {TAGS.reservatorio}
      </text>
      <text x={24} y={47} fontSize={11} className="fill-texto-3">
        reservatório
      </text>
      <Tanque x={24} y={60} largura={160} altura={170} nivel={nivel} />

      <Filtro x={60} y={262} orientacao="vertical" />
      <text x={84} y={267} fontSize={12} className="fill-texto-2 font-mono">
        {TAGS.filtro}
      </text>

      <ConjuntoNoDiagrama conjunto={conjuntos[0]} x={130} y={412} />
      <ConjuntoNoDiagrama conjunto={conjuntos[1]} x={130} y={586} />

      <PlacaOrificio x={310} y={90} orientacao="vertical" />
      <ValvulaControle x={310} y={170} orientacao="vertical" alerta={vazaoNula} fechada={valvulaFechada} />

      <DadoInstrumento compacto tag={TAGS.nivel} valor={texto.nivel} unidade="%" x={34} y={70} />
      <DadoInstrumento compacto tag={TAGS.pressaoSuccao} valor={texto.succao} unidade="bar" x={76} y={310} />
      <DadoInstrumento compacto tag={TAGS.vazao} valor={texto.vazao} unidade="m³/h" x={192} y={70} />
      <DadoInstrumento compacto tag={TAGS.valvula} valor={texto.valvula} unidade="%" x={192} y={150} alerta={vazaoNula} />
      <DadoInstrumento compacto tag={TAGS.pressaoDescarga} valor={texto.descarga} unidade="bar" x={192} y={230} />

      {vazaoNula && (
        <text x={242} y={210} fontSize={11} fontWeight={600} letterSpacing={0.8} textAnchor="middle" className="fill-alerta">
          VAZÃO NULA
        </text>
      )}
    </>
  );
}
