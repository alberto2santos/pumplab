import { TAGS } from '../motor/tags';
import type { ConjuntoMotobomba, LeiturasProcesso, TagBomba, TagEquipamento } from '../tipos/industrial';
import { ID_CARTAO } from './cartoes';
import { AREAS_HORIZONTAL, DesenhoHorizontal, VISAO_HORIZONTAL } from './diagrama/layoutHorizontal';
import { AREAS_VERTICAL, DesenhoVertical, VISAO_VERTICAL } from './diagrama/layoutVertical';
import type { DadosDesenho, Orientacao } from './diagrama/tipos';
import { situacaoBomba } from '../motor/simulacao';
import { formatarNumero, ROTULO_FUNCAO, ROTULO_SITUACAO_BOMBA } from './formatacao';

interface Props {
  processo: LeiturasProcesso;
  conjuntos: [ConjuntoMotobomba, ConjuntoMotobomba];
  vazaoNula: boolean;
  orientacao: Orientacao;
  selecionado: TagEquipamento | null;
  aoSelecionar: (tag: TagEquipamento) => void;
}

const LAYOUTS = {
  horizontal: {
    visao: VISAO_HORIZONTAL,
    areas: AREAS_HORIZONTAL,
    Desenho: DesenhoHorizontal,
    // no desktop o pai é um container de tamanho: a largura sai do menor lado para os botões não desalinharem do desenho
    classe: 'w-full xl:w-[min(100cqw,calc(100cqh*900/456))]',
  },
  vertical: { visao: VISAO_VERTICAL, areas: AREAS_VERTICAL, Desenho: DesenhoVertical, classe: 'w-full max-w-[420px]' },
};

// abaixo disso o trecho é desenhado como parado: é só o resto da desaceleração
const VAZAO_MINIMA_ESCOAMENTO = 0.5; // m³/h

function porcentagem(valor: number, total: number) {
  return `${(valor / total) * 100}%`;
}

export default function DiagramaProcesso({ processo, conjuntos, vazaoNula, orientacao, selecionado, aoSelecionar }: Props) {
  const { visao, areas, Desenho, classe } = LAYOUTS[orientacao];

  // os trechos seguem a vazão de verdade, não o comando: na desaceleração o azul some só quando o fluxo acaba
  const escoaPor = (tag: TagBomba) => conjuntos.some((c) => c.bomba === tag && c.interno.vazao > VAZAO_MINIMA_ESCOAMENTO);
  const escoaP101 = escoaPor('P-101');
  const escoaP102 = escoaPor('P-102');

  const dados: DadosDesenho = {
    conjuntos,
    nivel: Math.min(100, Math.max(0, processo.nivelReservatorio)),
    escoa: { 'P-101': escoaP101, 'P-102': escoaP102, total: processo.vazao > VAZAO_MINIMA_ESCOAMENTO || escoaP101 || escoaP102 },
    texto: {
      nivel: formatarNumero(processo.nivelReservatorio, 0),
      succao: formatarNumero(processo.pressaoSuccao, 1),
      descarga: formatarNumero(processo.pressaoDescarga, 1),
      vazao: formatarNumero(processo.vazao, 0),
      valvula: formatarNumero(processo.aberturaValvula, 0),
    },
    vazaoNula,
    valvulaFechada: processo.aberturaValvula <= 0,
  };

  const situacaoBombas = conjuntos
    .map((c) => `${c.bomba} (${ROTULO_FUNCAO[c.funcao].toLowerCase()}): ${ROTULO_SITUACAO_BOMBA[situacaoBomba(c)].toLowerCase()}`)
    .join('; ');

  const descricao =
    `Configuração didática de simulação, em circuito fechado de recirculação. O reservatório ${TAGS.reservatorio} alimenta, ` +
    `pelo filtro ${TAGS.filtro}, as bombas P-101 e P-102 montadas em paralelo, cada uma com válvula de retenção na descarga. ` +
    `A descarga comum passa pela válvula ${TAGS.valvula} e pelo medidor ${TAGS.vazao} e volta ao reservatório. ` +
    `${situacaoBombas}. Leituras: nível ${dados.texto.nivel}%, sucção ${dados.texto.succao} bar, descarga ${dados.texto.descarga} bar, ` +
    `vazão ${dados.texto.vazao} m³/h, válvula ${dados.texto.valvula}% aberta.` +
    (vazaoNula ? ' Atenção: vazão nula com bomba rodando, condição não recomendada.' : '');

  return (
    <div className={`relative mx-auto ${classe}`} style={{ aspectRatio: `${visao.largura} / ${visao.altura}` }}>
      <svg
        viewBox={`${visao.x} ${visao.y} ${visao.largura} ${visao.altura}`}
        role="img"
        aria-labelledby="diagrama-titulo diagrama-descricao"
        className="block h-full w-full"
      >
        <defs>
          <pattern id="malha-prancha" width="24" height="24" patternUnits="userSpaceOnUse">
            <path d="M24 0H0V24" fill="none" stroke="var(--borda)" strokeWidth="0.65" opacity="0.65" />
          </pattern>
        </defs>
        <rect x={visao.x} y={visao.y} width={visao.largura} height={visao.altura} fill="var(--superficie)" />
        <rect x={visao.x} y={visao.y} width={visao.largura} height={visao.altura} fill="url(#malha-prancha)" />
        <rect
          x={visao.x + 0.5}
          y={visao.y + 0.5}
          width={visao.largura - 1}
          height={visao.altura - 1}
          fill="none"
          stroke="var(--borda-forte)"
          strokeWidth="1"
        />
        <title id="diagrama-titulo">Diagrama de processo da estação com as bombas P-101 e P-102</title>
        <desc id="diagrama-descricao">{descricao}</desc>
        <Desenho {...dados} />
      </svg>

      {/* os botões ficam fora do SVG: dentro de um role="img" o leitor de tela ignoraria qualquer controle */}
      {areas.map((area) => (
        <button
          key={area.tag}
          type="button"
          aria-label={`${area.tag}, ${area.descricao}: ver leituras e comandos`}
          aria-controls={ID_CARTAO[area.tag]}
          onClick={() => aoSelecionar(area.tag)}
          className={`absolute cursor-pointer transition-colors ${
            selecionado === area.tag ? 'bg-acento/[0.07] outline outline-2 outline-acento' : 'hover:bg-acento/[0.05] hover:outline hover:outline-1 hover:outline-acento'
          }`}
          style={{
            left: porcentagem(area.x - visao.x, visao.largura),
            top: porcentagem(area.y - visao.y, visao.altura),
            width: porcentagem(area.largura, visao.largura),
            height: porcentagem(area.altura, visao.altura),
          }}
        />
      ))}
    </div>
  );
}
