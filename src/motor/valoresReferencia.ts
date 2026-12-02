import type { LeiturasConjunto, LeiturasProcesso } from '../tipos/industrial';

/*
  Valores ilustrativos de operação normal, com uma bomba rodando. Não servem como cálculo de engenharia
  nem representam a curva de um equipamento comercial. Os marcados como PROVISÓRIO não vieram da
  especificação do projeto: cada um diz por que existe. As equações que usam estes números estão em
  modeloBomba.ts e documentadas em docs/modelo.md.
*/

export const PROCESSO_NORMAL: LeiturasProcesso = {
  pressaoDescarga: 4.8, // especificação
  vazao: 85, // especificação

  // PROVISÓRIO: com o nível acima da bomba (sucção afogada) a pressão de sucção fica levemente positiva.
  // Sem uma referência não há de onde mostrar a queda na cavitação e no filtro obstruído.
  pressaoSuccao: 0.8,

  // PROVISÓRIO: deixa margem para mostrar a queda por vazamento sem começar perto de um alarme de nível baixo.
  nivelReservatorio: 70,

  // PROVISÓRIO: ponto de operação com folga para o operador abrir e fechar a válvula.
  aberturaValvula: 75,
};

// PROVISÓRIO: com nenhuma bomba rodando, sucção e descarga leem só a coluna d'água do reservatório, sem perdas
// de escoamento. Por isso a sucção sobe um pouco (0,8 → 0,9 bar) enquanto a descarga despenca (4,8 → 0,9 bar).
export const PRESSAO_ESTATICA = 0.9;

export const CONJUNTO_RODANDO: LeiturasConjunto = {
  corrente: 18.5, // especificação
  vibracao: 2.1, // especificação

  // PROVISÓRIO: ponto de partida para a subida na sobrecarga, no desgaste de rolamento e na operação a seco.
  temperatura: 62,
};

export const CONJUNTO_PARADO: LeiturasConjunto = {
  // parada não consome corrente nem vibra por conta própria; não é parâmetro, é consequência
  corrente: 0,
  vibracao: 0,

  // PROVISÓRIO: motor parado em equilíbrio com o ambiente da casa de bombas.
  temperatura: 30,
};

/*
  Balanço de pressão no ponto de referência (FCV-120 a 75%, uma bomba rodando), em bar:

    pressão estática no reservatório ...........  0,9
    perda na sucção (filtro e tubo) ............ −0,1   → PT-110 = 0,8
    diferencial da bomba ....................... +4,0   → PT-120 = 4,8
    perda na descarga até o retorno ............ −3,9   = 1,95 na FCV-120 + 1,95 na tubulação com FT-120
                                                 ─────
    de volta ao reservatório ...................  0,9   (circuito fechado: a bomba repõe exatamente o que se perde)
*/

// PROVISÓRIO: diferencial com vazão zero (shutoff). Bombas radiais costumam subir de 10% a 30% até a vazão zero;
// 130% dos 4,0 bar de referência deixa o efeito da válvula visível.
export const DIFERENCIAL_VAZAO_ZERO = 5.2;

// PROVISÓRIO: fração dos 3,9 bar de perda na descarga que fica na FCV-120 com 75% de abertura; o resto é tubulação
// e placa do FT-120. Sem essa divisão não há como saber quanto a válvula pesa no circuito.
export const FRACAO_PERDA_NA_VALVULA = 0.5;

// PROVISÓRIO: em bomba radial a potência cai junto com a vazão; com vazão zero o motor puxa 55% da corrente nominal.
export const FRACAO_CORRENTE_VAZAO_ZERO = 0.55;

// PROVISÓRIO, comportamento simulado: partida direta com corrente de rotor bloqueado de 6 vezes a nominal (a faixa
// usual vai de 5 a 8), caindo à medida que o rotor ganha rotação. Não representa um motor específico.
export const FATOR_CORRENTE_PARTIDA = 6;

// PROVISÓRIO: inércia do rotor com a água. Partida e parada levam poucos segundos.
export const CONSTANTE_ACELERACAO_S = 1;
export const CONSTANTE_DESACELERACAO_S = 2;

// PROVISÓRIO: atuador da FCV-120 faz o curso completo em 10 s.
export const VELOCIDADE_ATUADOR_PORCENTO_S = 10;

// PROVISÓRIO e ACELERADA: um motor real leva dezenas de minutos para estabilizar a temperatura. Com 2 min a
// subida e o resfriamento aparecem durante uma visita à página. Cada motor tem a sua, sem compartilhar estado.
export const CONSTANTE_TERMICA_S = 120;

// PROVISÓRIO: falhas didáticas não medidas em equipamento real; a rampa evita saltos artificiais nos instrumentos.
export const CONSTANTE_ATIVACAO_FALHA_S = 12;
export const CONSTANTE_REMOCAO_FALHA_S = 10;
// PROVISÓRIO: limpa a cauda numérica abaixo de 0,1%, sem efeito operacional perceptível.
export const LIMIAR_RESIDUAL_FALHA = 0.001;

// PROVISÓRIO: aumento de perda de sucção para representar o filtro comum severamente obstruído.
export const PERDA_FILTRO_OBSTRUIDO_BAR = 1.2;
// PROVISÓRIOS: limites de degradação máxima do ponto de operação por cavitação e operação a seco.
export const REDUCAO_VAZAO_CAVITACAO = 0.25;
export const QUEDA_PRESSAO_SUCCAO_CAVITACAO_BAR = 0.2;
export const QUEDA_ALTURA_CAVITACAO_BAR = 0.65;
// PROVISÓRIO: amplia a dispersão do instrumento como sintoma didático de cavitação.
export const FATOR_RUIDO_CAVITACAO = 2;
// Sem passagem de líquido no limite da severidade, a condição é reconhecível como operação a seco.
export const FRACAO_VAZAO_REMANESCENTE_SECO = 0;
// PROVISÓRIOS: incrementos ilustrativos no equilíbrio térmico agregado do motor e dos mancais (TT-101/102).
export const AUMENTO_TEMPERATURA_CAVITACAO_C = 5;
export const AUMENTO_TEMPERATURA_SECO_C = 30;
export const AUMENTO_TEMPERATURA_ROLAMENTO_C = 12;
// PROVISÓRIO: desalinhamento severo sustentado pode levar o sensor térmico ao limiar de proteção, sem desarme instantâneo.
export const AUMENTO_TEMPERATURA_DESALINHAMENTO_C = 35;
// PROVISÓRIOS: amplitudes máximas para tornar vibração crescente visível sem mudar as leituras em bomba parada.
export const AUMENTO_VIBRACAO_CAVITACAO = 4;
export const AUMENTO_VIBRACAO_FILTRO = 2;
export const AUMENTO_VIBRACAO_SECO = 3;
export const AUMENTO_VIBRACAO_ROLAMENTO = 4;
export const AUMENTO_VIBRACAO_DESALINHAMENTO = 3;
// PROVISÓRIO: 1,5× a corrente nominal eleva a temperatura de equilíbrio acima do desarme.
export const FATOR_CORRENTE_SOBRECARGA = 1.5;
// PROVISÓRIOS: limites didáticos de atuação e rearme; não são ajustes para uma proteção real.
export const TEMPERATURA_DESARME_C = 95;
export const TEMPERATURA_RESET_C = 55;
// PROVISÓRIOS: a fuga acelera o laboratório; nível também altera a pressão estática de sucção.
export const VAZAMENTO_NIVEL_PORCENTO_S = 0.08;
export const VARIACAO_PRESSAO_NIVEL_BAR_POR_PORCENTO = 0.01;
// PROVISÓRIO: margem didática abaixo da qual a reserva não deve partir por baixa coluna disponível.
export const NIVEL_MINIMO_TRANSFERENCIA = 15;

// PROVISÓRIOS: limites didáticos dos alarmes; não são setpoints de proteção de uma instalação real.
export const ALARME_PRESSAO_SUCCAO_MIN_BAR = 0.7;
export const ALARME_VAZAO_MIN_M3_H = 60;
export const ALARME_ABERTURA_VALVULA_MIN_PORCENTO = 50;
export const ALARME_VIBRACAO_MAX_MM_S = 5;
export const ALARME_TEMPERATURA_MAX_C = 80;
export const ALARME_CORRENTE_MAX_A = 25;
// PROVISÓRIO: evita alarmes de regime durante o transitório normal de partida; 95% representa rotação próxima à nominal.
export const FRACAO_ROTACAO_REGIME_ALARME = 0.95;

// PROVISÓRIO: janela das tendências para equilibrar leitura de transientes e uso de memória.
export const JANELA_TENDENCIA_S = 300;

// PROVISÓRIO: longe do ponto de operação a bomba recircula internamente e vibra mais; com vazão zero, 2,5 vezes a
// vibração de referência.
export const FATOR_VIBRACAO_VAZAO_ZERO = 2.5;

// PROVISÓRIO: ruído leve dos instrumentos, como desvio-padrão. Relativo ao valor, então o que está em zero fica em zero.
export const RUIDO = {
  pressao: 0.005,
  vazao: 0.005,
  corrente: 0.005,
  vibracao: 0.03,
  temperaturaGrausC: 0.05, // este é absoluto
};
