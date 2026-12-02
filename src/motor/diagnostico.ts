import type { AmostraTendencia, DiagnosticoExplicavel, EstadoPlanta } from '../tipos/industrial';
import {
  ALARME_CORRENTE_MAX_A,
  ALARME_PRESSAO_SUCCAO_MIN_BAR,
  ALARME_TEMPERATURA_MAX_C,
  ALARME_VIBRACAO_MAX_MM_S,
  FRACAO_ROTACAO_REGIME_ALARME,
  NIVEL_MINIMO_TRANSFERENCIA,
  PROCESSO_NORMAL,
  TEMPERATURA_DESARME_C,
} from './valoresReferencia';

const formatar = (valor: number, casas = 1) =>
  new Intl.NumberFormat('pt-BR', { maximumFractionDigits: casas, minimumFractionDigits: casas }).format(valor);

export function diagnosticar(estado: EstadoPlanta, tendencias: AmostraTendencia[]): DiagnosticoExplicavel[] {
  const diagnosticos: DiagnosticoExplicavel[] = [];
  const bombasEmMovimento = estado.conjuntos.filter((item) => item.interno.rotacao > 0);
  const bombasEmRegime = bombasEmMovimento.filter(
    (item) => item.interno.rotacao >= FRACAO_ROTACAO_REGIME_ALARME,
  );

  for (const conjunto of estado.conjuntos) {
    if (conjunto.protecaoTermica.atuada) {
      diagnosticos.push({
        id: `desarme-termico:${conjunto.bomba}`,
        prioridade: 'critico',
        titulo: `Desarme térmico em ${conjunto.bomba}`,
        equipamento: conjunto.bomba,
        sintomas: [
          `Proteção térmica atuada; temperatura interna ${formatar(conjunto.interno.temperaturaMotor)} °C.`,
          `Limite didático de disparo: ${TEMPERATURA_DESARME_C} °C.`,
        ],
        causasPossiveis: conjunto.protecaoTermica.causas.length
          ? conjunto.protecaoTermica.causas.map((causa) => causa.replaceAll('_', ' '))
          : ['Sobrecarga elétrica ou aquecimento mecânico sustentado.'],
        verificacoes: [
          'Remova a causa registrada e confirme que o rotor chegou a zero.',
          'Aguarde a temperatura cair até o limite de rearme e faça o reset manual.',
        ],
      });
    }
  }

  if (bombasEmRegime.length > 0 && estado.processo.vazao <= 5) {
    const valvulaFechada = estado.processo.aberturaValvula === 0;
    diagnosticos.push({
      id: 'vazao-praticamente-nula',
      prioridade: valvulaFechada ? 'aviso' : 'critico',
      titulo: valvulaFechada ? 'Bomba operando contra válvula fechada' : 'Vazão praticamente nula',
      equipamento: valvulaFechada ? 'FCV-120' : 'FT-120',
      sintomas: [
        `FT-120 indica ${formatar(estado.processo.vazao, 0)} m³/h com bomba em movimento.`,
        ...(valvulaFechada ? ['FCV-120 está fechada.'] : []),
      ],
      causasPossiveis: valvulaFechada
        ? ['Válvula de descarga fechada; operação contínua não recomendada.']
        : ['Perda de escorva/operação a seco, bloqueio hidráulico ou falha de medição.'],
      verificacoes: [
        'Verifique a posição efetiva da FCV-120 e a disponibilidade de líquido na sucção.',
        'Não mantenha uma bomba rodando sem vazão; siga o procedimento seguro da instalação.',
      ],
    });
  }

  const succaoRestrita =
    bombasEmRegime.length > 0 &&
    estado.processo.pressaoSuccao <= ALARME_PRESSAO_SUCCAO_MIN_BAR &&
    estado.processo.vazao < PROCESSO_NORMAL.vazao;
  const vibracaoAlta = bombasEmRegime.some((item) => item.leituras.vibracao >= ALARME_VIBRACAO_MAX_MM_S);
  if (succaoRestrita && vibracaoAlta) {
    diagnosticos.push({
      id: 'cavitacao-provavel',
      prioridade: 'aviso',
      titulo: 'Padrão compatível com cavitação',
      equipamento: 'Sucção e bomba em operação',
      sintomas: [
        `PT-110 em ${formatar(estado.processo.pressaoSuccao)} bar e FT-120 em ${formatar(estado.processo.vazao, 0)} m³/h.`,
        'A vibração do conjunto em operação está elevada junto da queda hidráulica.',
      ],
      causasPossiveis: [
        'Pressão de sucção insuficiente/cavitação.',
        'Restrição no filtro FL-110 ou condição de alimentação inadequada.',
      ],
      verificacoes: [
        'Compare PT-110, FT-120 e VT do conjunto; a assinatura conjunta é mais informativa que uma leitura isolada.',
        'Verifique nível e sucção; diferencie uma restrição comum de uma anomalia local da bomba.',
      ],
    });
  } else if (succaoRestrita) {
    diagnosticos.push({
      id: 'restricao-succao',
      prioridade: 'aviso',
      titulo: 'Pressão de sucção e vazão reduzidas',
      equipamento: 'FL-110 / PT-110',
      sintomas: [
        `PT-110 em ${formatar(estado.processo.pressaoSuccao)} bar.`,
        `FT-120 em ${formatar(estado.processo.vazao, 0)} m³/h.`,
      ],
      causasPossiveis: ['Filtro de sucção obstruído ou alimentação hidráulica insuficiente.'],
      verificacoes: ['Verifique a sucção comum e compare as leituras antes de atribuir a causa à bomba.'],
    });
  }

  for (const conjunto of bombasEmRegime) {
    if (conjunto.leituras.vibracao >= ALARME_VIBRACAO_MAX_MM_S && !succaoRestrita) {
      diagnosticos.push({
        id: `vibracao-mecanica:${conjunto.bomba}`,
        prioridade: 'aviso',
        titulo: `Vibração elevada em ${conjunto.bomba}`,
        equipamento: conjunto.bomba,
        sintomas: [`VT indica ${formatar(conjunto.leituras.vibracao)} mm/s.`],
        causasPossiveis: [
          'Desgaste de rolamento ou desalinhamento.',
          'Recirculação interna ou outra condição mecânica/hidráulica.',
        ],
        verificacoes: [
          'Compare vibração, temperatura e vazão do conjunto ao longo do tempo.',
          'A leitura não distingue sozinha desgaste de rolamento de desalinhamento.',
        ],
      });
    }
    if (
      conjunto.leituras.corrente >= ALARME_CORRENTE_MAX_A ||
      conjunto.leituras.temperatura >= ALARME_TEMPERATURA_MAX_C
    ) {
      diagnosticos.push({
        id: `esforco-termico-eletrico:${conjunto.bomba}`,
        prioridade: 'aviso',
        titulo: `Esforço elétrico/térmico em ${conjunto.bomba}`,
        equipamento: conjunto.bomba,
        sintomas: [
          `IT indica ${formatar(conjunto.leituras.corrente)} A.`,
          `TT indica ${formatar(conjunto.leituras.temperatura, 0)} °C.`,
        ],
        causasPossiveis: ['Sobrecarga do motor, partida repetida ou aquecimento mecânico sustentado.'],
        verificacoes: ['Observe a tendência de IT e TT; se a proteção atuar, remova a causa antes do reset manual.'],
      });
    }
  }

  if (estado.processo.nivelReservatorio < NIVEL_MINIMO_TRANSFERENCIA) {
    diagnosticos.push({
      id: 'nivel-reservatorio-baixo',
      prioridade: 'aviso',
      titulo: 'Nível baixo no TK-100',
      equipamento: 'LT-100',
      sintomas: [`LT-100 indica ${formatar(estado.processo.nivelReservatorio, 0)}%.`],
      causasPossiveis: ['Perda de líquido no circuito comum ou nível insuficiente para alimentação.'],
      verificacoes: ['Verifique o circuito de retorno; a transferência automática permanece bloqueada abaixo do limite.'],
    });
  }

  if (tendencias.length > 1) {
    const primeira = tendencias[0];
    const ultima = tendencias[tendencias.length - 1];
    if (ultima && primeira && ultima.leituras['LT-100'] < primeira.leituras['LT-100']) {
      diagnosticos.push({
        id: 'nivel-em-queda',
        prioridade: 'aviso',
        titulo: 'Nível do reservatório em queda',
        equipamento: 'LT-100 / CIRCUITO-COMUM',
        sintomas: [
          `LT-100 variou de ${formatar(primeira.leituras['LT-100'], 0)}% para ${formatar(ultima.leituras['LT-100'], 0)}% na janela observada.`,
        ],
        causasPossiveis: ['Vazamento no circuito de retorno compartilhado.'],
        verificacoes: ['Compare LT-100 ao longo do tempo e verifique a contenção do circuito comum.'],
      });
    }
  }

  return diagnosticos;
}
