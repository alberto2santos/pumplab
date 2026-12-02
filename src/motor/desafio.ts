export interface CasoDesafio {
  id: string;
  titulo: string;
  objetivo: string;
  evidencias: string[];
  opcoes: { id: string; rotulo: string }[];
  respostaCorreta: string;
  dicas: string[];
  explicacao: string;
}

export const CASOS_DESAFIO: readonly CasoDesafio[] = [
  {
    id: 'succao',
    titulo: 'Caso A · processo',
    objetivo: 'Correlacione a pressão de sucção e a vazão antes de apontar uma causa.',
    evidencias: [
      'PT-110 e FT-120 estão abaixo do esperado com a FCV-120 aberta.',
      'A vibração permanece abaixo do limite de alarme e o LT-100 está estável.',
    ],
    opcoes: [
      { id: 'filtro_obstruido', rotulo: 'Restrição no filtro comum FL-110' },
      { id: 'cavitacao', rotulo: 'Cavitação local na P-101' },
      { id: 'vazamento', rotulo: 'Vazamento no circuito de retorno' },
    ],
    respostaCorreta: 'filtro_obstruido',
    dicas: [
      'Uma causa compartilhada pode afetar as duas bombas e a sucção antes de chegar ao conjunto.',
      'Sem vibração elevada nem queda de nível, uma restrição comum na sucção é a hipótese mais compatível.',
    ],
    explicacao:
      'O conjunto de sinais é compatível com restrição no filtro FL-110. Leituras não confirmam causa-raiz: a inspeção do filtro e a comparação entre medições continuam necessárias.',
  },
  {
    id: 'nivel',
    titulo: 'Caso B · inventário',
    objetivo: 'Use a tendência do nível junto da pressão para localizar a provável origem.',
    evidencias: [
      'LT-100 cai ao longo das amostras.',
      'A pressão estática de sucção acompanha a queda; a vibração do conjunto não aumenta.',
    ],
    opcoes: [
      { id: 'vazamento', rotulo: 'Perda de contenção no circuito comum' },
      { id: 'filtro_obstruido', rotulo: 'Obstrução do filtro FL-110' },
      { id: 'desgaste_rolamento', rotulo: 'Desgaste de rolamento na P-101' },
    ],
    respostaCorreta: 'vazamento',
    dicas: [
      'Observe qual variável de processo muda mesmo sem uma falha mecânica na bomba.',
      'A redução do inventário do reservatório aponta para uma perda no circuito compartilhado.',
    ],
    explicacao:
      'A queda conjunta de nível e pressão estática é compatível com vazamento no circuito de retorno compartilhado. O padrão não determina o ponto físico da fuga.',
  },
  {
    id: 'motor',
    titulo: 'Caso C · acionamento',
    objetivo: 'Diferencie corrente transitória de partida de esforço sustentado do motor.',
    evidencias: [
      'A corrente segue elevada depois de a bomba se aproximar da rotação nominal.',
      'A temperatura cresce com atraso; a vibração e a pressão de sucção permanecem estáveis.',
    ],
    opcoes: [
      { id: 'sobrecarga_motor', rotulo: 'Sobrecarga do motor M-101' },
      { id: 'desgaste_rolamento', rotulo: 'Desgaste de rolamento na P-101' },
      { id: 'partida_normal', rotulo: 'Corrente transitória de uma partida normal' },
    ],
    respostaCorreta: 'sobrecarga_motor',
    dicas: [
      'Uma corrente alta apenas durante a aceleração pode ser transitória; compare com a rotação.',
      'Corrente persistentemente alta seguida de aquecimento é compatível com uma carga elétrica excessiva.',
    ],
    explicacao:
      'A corrente permanece elevada perto do regime e é seguida pelo aumento térmico, padrão compatível com sobrecarga. Se a proteção térmica atuar, a causa deve ser removida antes do reset manual.',
  },
  {
    id: 'vibracao',
    titulo: 'Caso D · condição mecânica',
    objetivo: 'Separe uma categoria de falha de uma causa-raiz que os instrumentos não conseguem confirmar.',
    evidencias: [
      'VT-102 está elevado e a temperatura do conjunto aumenta enquanto o rotor gira.',
      'Pressão de sucção e vazão não mostram a assinatura hidráulica do caso.',
    ],
    opcoes: [
      { id: 'mecanica_indeterminada', rotulo: 'Anomalia mecânica; rolamento e desalinhamento seguem como hipóteses' },
      { id: 'desgaste_rolamento', rotulo: 'Desgaste do rolamento confirmado' },
      { id: 'cavitacao', rotulo: 'Cavitação confirmada' },
    ],
    respostaCorreta: 'mecanica_indeterminada',
    dicas: [
      'Vibração elevada é um sintoma, não uma identificação automática do componente danificado.',
      'Sem uma assinatura hidráulica, procure uma hipótese mecânica, mas preserve a incerteza entre causas.',
    ],
    explicacao:
      'A evidência sugere uma condição mecânica. O modelo não distingue desgaste de rolamento de desalinhamento; inspeção adicional é necessária antes de registrar uma causa-raiz.',
  },
  {
    id: 'vazao',
    titulo: 'Caso E · risco operacional',
    objetivo: 'Reconheça a condição crítica e escolha a resposta segura para a bancada didática.',
    evidencias: [
      'O rotor ainda está em movimento, a FCV-120 efetiva está aberta e FT-120 indica vazão praticamente nula.',
      'O modelo não desarma imediatamente por operação a seco; isso é uma simplificação didática.',
    ],
    opcoes: [
      { id: 'operacao_seca', rotulo: 'Perda de líquido/escorva no ramal da bomba' },
      { id: 'valvula_fechada', rotulo: 'Bomba operando contra válvula fechada' },
      { id: 'filtro_obstruido', rotulo: 'Restrição comum no filtro de sucção' },
    ],
    respostaCorreta: 'operacao_seca',
    dicas: [
      'A posição efetiva da válvula elimina uma das hipóteses de vazão nula.',
      'Vazão nula com descarga aberta e a advertência do modelo apontam para falta de líquido/escorva.',
    ],
    explicacao:
      'A hipótese mais compatível é operação a seco no ramal da bomba. Na bancada, pare o conjunto e verifique a disponibilidade de líquido; a ausência de desarme imediato não é uma recomendação para uma instalação real.',
  },
] as const;

export interface ResultadoDesafio {
  correta: boolean;
  explicacao: string;
}

export function avaliarRespostaDesafio(casoId: string, opcaoId: string): ResultadoDesafio {
  const caso = CASOS_DESAFIO.find((item) => item.id === casoId);
  if (!caso) throw new RangeError(`Caso de desafio "${casoId}" não encontrado.`);
  if (!caso.opcoes.some((opcao) => opcao.id === opcaoId)) {
    throw new RangeError(`Opção "${opcaoId}" não pertence ao caso "${casoId}".`);
  }
  return {
    correta: opcaoId === caso.respostaCorreta,
    explicacao: caso.explicacao,
  };
}
