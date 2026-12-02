# Modelo de simulação do PumpLab

> Modelo didático e simplificado. Os números são referências ilustrativas, não curvas validadas de um equipamento comercial, e não servem como cálculo de engenharia. Os parâmetros que não vieram da especificação estão marcados como `PROVISÓRIO` em `src/motor/valoresReferencia.ts`, cada um com a sua justificativa.

O código está em `src/motor/`:

| Arquivo | O que faz |
| --- | --- |
| `valoresReferencia.ts` | Todos os parâmetros e o balanço de referência |
| `modeloBomba.ts` | Relações em regime, sem tempo: curvas, corrente, vibração, temperatura de equilíbrio |
| `simulacao.ts` | Passo de tempo: inércias, ruído e limites físicos |
| `comandos.ts` | Comandos, bloqueios, falhas injetadas e reset térmico |
| `falhas.ts` | Severidade gradual e alvos das sete falhas |
| `aleatorio.ts` | Gerador de ruído com semente |

Nada em `src/motor/` importa React ou o DOM.

## 1. Balanço de pressão de referência

FCV-120 a 75%, uma bomba em rotação plena, circuito fechado com retorno ao TK-100:

| Trecho | Pressão | Resultado |
| --- | --- | --- |
| Pressão estática do reservatório | 0,9 bar | |
| Perda na sucção (filtro e tubo) | −0,1 bar | PT-110 = 0,8 bar |
| Diferencial da bomba | +4,0 bar | PT-120 = 4,8 bar |
| Perda na descarga até o retorno | −3,9 bar | 1,95 bar na FCV-120 + 1,95 bar na tubulação com a placa do FT-120 |
| De volta ao reservatório | 0,9 bar | |

0,9 − 0,1 + 4,0 − 3,9 = 0,9 bar: no circuito fechado, a bomba repõe exatamente o que o circuito perde (4,0 = 0,1 + 3,9). A divisão 50/50 vale sobre os 3,9 bar da descarga, não sobre o diferencial inteiro.

## 2. Equações hidráulicas

A vazão é tratada como fração da referência, q = Q / 85 m³/h. Toda perda de carga cresce com q², e a bomba gira a uma fração n da rotação nominal (0 a 1).

**Curva da bomba** (leis de afinidade: o diferencial escala com n²):

    ΔPb(q, n) = 5,2·n² − 1,2·q²

5,2 bar é o diferencial com vazão zero (130% dos 4,0 bar de referência); 1,2 bar é quanto a curva cai até a referência.

**FCV-120, característica inerente linear:** o coeficiente de vazão é proporcional à abertura, Kv(a) = a·Kv(100%). A válvula só define uma perda,

    ΔPv = Rv(a)·q²,   Rv(a) = 1,95·(0,75 / a)²

calibrada para 1,95 bar em q = 1 com a = 0,75. A vazão **não** é proporcional à abertura: com 50% de abertura a vazão instalada é 75% da que passa com 100%.

**Circuito** (sucção + tubulação com FT + válvula):

    ΔPc(q) = (0,1 + 1,95 + Rv(a))·q²

**Ponto de operação** (ΔPb = ΔPc):

    q = n · √( 5,2 / (1,2 + 0,1 + 1,95 + Rv(a)) )

**Pressões:**

    PT-110 = 0,9 − 0,1·q²
    PT-120 = PT-110 + ΔPb(q, n)

Com a válvula fechada (Rv infinito), q = 0 e PT-120 = 0,9 + 5,2·n². Com a bomba parada (n = 0), as duas pressões ficam na estática de 0,9 bar.

## 3. Corrente, vibração e temperatura

**Corrente em regime**, linear com a vazão da própria bomba:

    I = 10,2 + (18,5 − 10,2)·(Q / 85)        10,2 A = 55% da nominal com vazão zero

**Partida direta (comportamento simulado, não um motor específico):** com o rotor parado, o motor puxa a corrente de rotor bloqueado, 6 × 18,5 = 111 A. A parcela extra some conforme o rotor acelera:

    I = Iregime + (111 − Iregime)·(1 − n)

Motor desligado: corrente zero, na hora.

**Vibração**, que cai com o quadrado da rotação e sobe quando a vazão se afasta da referência na mesma rotação:

    V = 2,1·n²·(1 + 1,5·(1 − Q / (85·n))²)

Com vazão zero em rotação plena: 2,5 × 2,1 = 5,25 mm/s (recirculação interna).

**Temperatura de equilíbrio do motor**, pelas perdas no cobre (proporcionais a I²), calibrada pelos 30 °C parado e 62 °C com 18,5 A:

    Teq = 30 + 32·(I / 18,5)²

A corrente de partida também entra nessa conta, então partidas seguidas somam calor.

## 4. Dinâmica

O motor roda com passo fixo de 0,1 s (10 Hz). A tela recebe um retrato a cada dois passos (5 Hz), e a simulação pausa quando a aba do navegador fica oculta.

Só três grandezas têm inércia própria. Todas usam a solução exata no passo, então convergem ao alvo sem passar dele:

| Grandeza | Comportamento | Constante |
| --- | --- | --- |
| Rotação de cada bomba | Primeira ordem até 1 (energizada) ou 0 (desligada) | 1 s para acelerar, 2 s para parar |
| Abertura efetiva da FCV-120 | Corre atrás da abertura solicitada com velocidade limitada | 10% por segundo |
| Temperatura de cada motor | Primeira ordem até Teq | 2 min, **acelerada**: um motor real leva dezenas de minutos |

Pressões, vazão, corrente e vibração não têm inércia própria: seguem o rotor e a válvula pelas equações acima. Por isso a vazão cresce junto com a rotação na partida e cai junto com ela na parada.

As leituras são amostradas no início de cada passo, e só depois os estados avançam. Por isso a primeira leitura depois de uma partida mostra os 111 A de rotor bloqueado.

**Abertura solicitada e efetiva** são variáveis separadas: o operador pede uma abertura, e a válvula leva um tempo para chegar nela.

## 4a. Situação operacional

O estado da bomba é o **comando**: rodando, parada ou em falha. Já a **situação** mostrada na tela leva em conta também o rotor (`situacaoBomba` em `simulacao.ts`):

| Situação | Quando |
| --- | --- |
| Rodando | Motor energizado |
| Desacelerando | Comando de parada já dado, mas o rotor ainda gira pela inércia |
| Parada | O rotor simulado zerou a rotação (abaixo de 0,01%, o mesmo corte que o passo de tempo já usa) |
| Em falha | Tem precedência sobre as outras |

Não há limiar novo. Com a constante de desaceleração de 2 s, a bomba fica "desacelerando" por cerca de 18 s. A vazão chega perto de zero antes disso, por volta de 10 s, porque cai junto com a rotação. Não há corte artificial de vazão baixa: o FT-120 mostra o fim da desaceleração como ele é.

## 5. Duas bombas

Cada conjunto tem o próprio estado interno: rotação, temperatura do motor e vazão que passa por ele. Nenhuma variável é compartilhada entre M-101 e M-102.

O intertravamento só deixa uma bomba girar por vez, e isso inclui a rotação residual. A partida manual de uma bomba é recusada:

- enquanto a outra estiver rodando, com a mensagem pedindo para pará-la;
- enquanto a outra estiver desacelerando, mesmo já com o comando de parada, com a mensagem pedindo para aguardar a rotação chegar a zero.

Na prática, a troca manual da P-101 para a P-102 espera cerca de 18 s depois do comando de parada. A vazão chega perto de zero antes, mas o rotor ainda gira. Assim as duas bombas nunca giram ao mesmo tempo. Se em alguma versão futura isso acontecer, a bomba mais rápida domina o coletor, e a retenção da outra fecha, deixando-a sem vazão.

No modo automático, um desarme da P-101 só transfere para a P-102 depois que o rotor da principal chega a zero. A transferência também espera se a falha comprometer o circuito compartilhado (filtro obstruído ou vazamento), se o nível estiver abaixo de 15% ou se a reserva tiver falha, proteção atuada, rotação residual ou não estiver parada. Se a reserva estiver indisponível, a tela informa que não há bomba para assumir. O modo manual nunca transfere automaticamente. Resetar a P-101 não a parte nem provoca retorno automático enquanto a P-102 estiver operando.

## 6. Ruído e limites

- **Ruído:** os instrumentos têm ruído leve, com desvio-padrão de 0,5% em pressão, vazão e corrente, 3% na vibração e 0,05 °C na temperatura.
- **Grandezas em zero:** o ruído de pressão, vazão, corrente e vibração é proporcional ao valor, então o que está em zero fica em zero.
- **Sorteios raros:** cada sorteio é limitado a 3 desvios.
- **Reprodutibilidade:** o gerador usa semente fixa, então uma execução pode ser repetida exatamente, tanto no navegador quanto nos testes.
- **Limites físicos:** nenhuma pressão, vazão, corrente, vibração ou temperatura fica negativa, e o nível fica entre 0% e 100%.

O nível só muda com vazamento. No circuito fechado, a água que sai volta.

## 7. Vazão nula: válvula fechada com a bomba rodando

Não é operação normal contínua. Toda a energia da bomba vai para o líquido preso na carcaça: ele aquece, pode vaporizar e danificar selos mecânicos, rolamentos e o rotor.

O supervisório destaca a condição como não recomendada. Ela aparece com um aviso no painel do diagrama e com a FCV-120 marcada em âmbar.

O simulador mostra os sintomas hidráulicos e elétricos dessa condição: descarga em 6,1 bar, corrente em 10,2 A, vibração em 5,25 mm/s e vazão zero. O aquecimento do líquido ainda **não** é modelado.

## 8. Comportamento esperado em regime

Uma bomba em rotação plena:

| FCV-120 | Vazão | PT-110 | PT-120 | Corrente | Vibração | Temperatura de equilíbrio |
| --- | --- | --- | --- | --- | --- | --- |
| 100% | 93,0 m³/h | 0,78 bar | 4,54 bar | 19,3 A | 2,13 mm/s | 64,8 °C |
| 75% | 85,0 | 0,80 | 4,80 | 18,5 | 2,10 | 62,0 |
| 50% | 70,1 | 0,83 | 5,21 | 17,0 | 2,20 | 57,2 |
| 25% | 42,5 | 0,88 | 5,78 | 14,3 | 2,89 | 49,2 |
| 0% | 0 | 0,90 | 6,10 | 10,2 | 5,25 | 39,7 |

Esses pontos são verificados por testes automatizados em `tests/motor/`.

## 9. Falhas, proteção térmica e reset

Cada falha tem severidade entre 0 e 1, que cresce com constante de tempo de 12 s e decai com 10 s após a desativação. Em cada passo fixo `dt`, a transição segue a solução exata de primeira ordem:

    s_nova = alvo + (s_atual − alvo)·e^(−dt/τ)

`alvo` é 1 enquanto injetada e 0 ao remover. Registros em remoção são descartados abaixo de 0,1% de severidade (limpeza numérica, não limite físico). Um par falha/alvo é único; repetir a ativação não duplica o efeito.

As falhas de cavitação, operação a seco, desgaste, sobrecarga e desalinhamento são locais ao conjunto selecionado. O filtro FL-110 e o vazamento no `CIRCUITO-COMUM` são compartilhados pelas duas bombas e bloqueiam a transferência automática enquanto ativos ou em remoção.

Os efeitos combinados são independentes da ordem de injeção: os registros são ordenados por tipo e alvo, e cada grandeza é calculada uma vez por passo. O filtro modifica a perda comum antes de resolver o ponto hidráulico; em seguida, a cavitação e a operação a seco combinam seus fatores de vazão multiplicativamente:

    Q = Q_base_com_filtro · (1 − 0,25·s_cavitação) · (1 − s_seco)
    ΔP_bomba = max(0, ΔP_base·(1 − s_seco) − 0,65·s_cavitação)
    PT-110 = max(0, PT-110_base − 0,2·s_cavitação − 0,2·s_seco)

A vibração e o calor mecânico são somas fixas, escaladas pela rotação `n`; as constantes individuais aparecem na tabela abaixo. A sobrecarga altera a corrente de regime por `I_regime = I_base·(1 + 0,5·s_sobrecarga)`, que entra na relação térmica I² já existente. O ruído da cavitação amplia em até três vezes a dispersão de pressão, vazão e vibração. O vazamento reduz o nível em `0,08·s_vazamento·dt` ponto percentual por passo e desloca a pressão estática em `0,01 bar` por ponto percentual. Esses fatores se aplicam uma única vez, mesmo com falhas combinadas.

Todos os números abaixo são `PROVISÓRIOS`: não vêm de curva de fabricante ou dados de planta. Foram escolhidos para tornar os sintomas graduais, visíveis e repetíveis em uma demonstração; a tabela seguinte registra a justificativa de cada grupo e os comentários em `src/motor/valoresReferencia.ts` acompanham as constantes.

| Falha | Alvo e escopo | Sintomas e efeitos máximos ilustrativos |
| --- | --- | --- |
| Cavitação | Uma bomba, local | PT-110, FT-120 e PT-120 caem; vibração e dispersão de leitura aumentam. Reduz vazão em até 25%, altura em 0,65 bar e sucção em 0,2 bar; acrescenta 4 mm/s e 5 °C. |
| Filtro obstruído | FL-110, compartilhado | Sucção e vazão caem; a bomba dominante pode vibrar mais. Acrescenta 1,2 bar de perda na sucção e 2 mm/s de vibração. |
| Operação a seco | Uma bomba e seu ramal local | FT-120 e altura cedem; vibração e temperatura aumentam. Reduz a vazão até zero, a altura da bomba, acrescenta 0,2 bar de queda de sucção, 3 mm/s e 30 °C. Não desarma imediatamente por si só: essa simplificação didática é destacada como risco crítico na interface. |
| Desgaste de rolamento | Mancais de uma bomba, local | VT e TT sobem gradualmente. Acrescenta 4 mm/s e 12 °C ao equilíbrio térmico do conjunto motor/mancais. |
| Vazamento | CIRCUITO-COMUM, compartilhado | LT-100 e a pressão estática caem, afetando ambas as bombas. Reduz o nível em até 0,08 ponto percentual/s; a pressão varia 0,01 bar por ponto percentual de nível. |
| Sobrecarga do motor | M-101 ou M-102, local | IT sobe e TT acompanha com atraso. Multiplica a corrente de regime por até 1,5, elevando o aquecimento por perdas proporcionais a I². |
| Desalinhamento | Acoplamento de uma bomba, local | VT e TT sobem gradualmente. Acrescenta 3 mm/s e 35 °C ao equilíbrio térmico do conjunto motor/mancais; em severidade alta e sustentada pode alcançar o desarme. |

Os parâmetros novos abaixo são `PROVISÓRIOS`. As magnitudes foram escolhidas para produzir sintomas distinguíveis e observáveis em demonstrações curtas; não são limites, curvas ou ajustes de equipamento real.

| Parâmetro provisório | Valor | Justificativa |
| --- | --- | --- |
| Constante de ativação / remoção | 12 s / 10 s | Torna a aplicação e a recuperação graduais, mas perceptíveis durante uma sessão. A remoção um pouco mais rápida mostra a recuperação sem salto. |
| Limpeza de severidade residual | 0,1% | Descarta apenas a cauda numérica após a remoção; abaixo disso o efeito é imperceptível nos instrumentos. |
| Cavitação | Vazão −25%; sucção −0,2 bar; altura −0,65 bar; vibração +4 mm/s; equilíbrio +5 °C; ruído até 3× | Reduz conjuntamente variáveis hidráulicas e eleva vibração/instabilidade, formando um padrão demonstrável sem pretender reproduzir NPSH ou erosão. |
| Filtro FL-110 | Perda de sucção +1,2 bar; vibração +2 mm/s | Restrição comum suficiente para alterar pressão e vazão e permanecer claramente distinta de uma falha local. |
| Operação a seco | Vazão remanescente 0%; sucção −0,2 bar; vibração +3 mm/s; equilíbrio +30 °C | Zero vazão representa o limite didático de perda de escorva; os demais incrementos tornam visível o risco sem simular dano físico ou desarme instantâneo. |
| Desgaste de rolamento | Vibração +4 mm/s; equilíbrio +12 °C | Destaca o componente mecânico em vibração e aquecimento moderados, acumulados enquanto o eixo gira. |
| Vazamento comum | Nível −0,08 ponto percentual/s; pressão estática −0,01 bar por ponto percentual | Faz a queda aparecer durante a demonstração sem esvaziar instantaneamente o reservatório; a pressão acompanha a coluna d'água de forma simplificada. |
| Sobrecarga do motor | Corrente de regime até 1,5× | Aumenta as perdas I² o bastante para que o aquecimento alcance o desarme térmico num ensaio controlado. |
| Desalinhamento | Vibração +3 mm/s; equilíbrio +35 °C | Produz aquecimento sustentado e vibração mecânica sem disparo instantâneo; permite demonstrar a proteção térmica. |
| Proteção térmica | Desarme a 95 °C; rearme a 55 °C | Limites separados criam uma faixa de resfriamento antes do reset e evitam rearme imediato. São parâmetros didáticos, não ajustes reais. |
| Transferência automática | Nível mínimo de 15% | Margem de demonstração para bloquear a partida da reserva com nível baixo, já que o modelo não calcula NPSH disponível. |

Os incrementos de vibração acompanham a rotação e desaparecem com ela. A leitura TT é uma aproximação agregada do aquecimento do motor e dos mancais; o modelo não calcula temperatura de rolamento separada. Falhas hidráulicas são aplicadas ao ponto de operação; vibração e calor de falhas mecânicas são somados em ordem fixa, escalados pela rotação, sem alterar a equação original de regime normal.

A proteção térmica atua quando a temperatura interna chega a 95 °C, tanto em Manual quanto em Automático. Ela desenergiza o motor, inicia a desaceleração do rotor e trava a partida em estado `em_falha`. O rearme exige confirmação manual e só aceita quando as causas registradas no desarme foram desativadas, a rotação é zero e a temperatura é de 55 °C ou menos. Resetar apenas libera a bomba em estado parado; não a liga nem a retorna automaticamente à operação. A constante térmica de 120 s é acelerada; os limites de disparo e rearme são distintos, provisórios e não devem ser usados para ajustar uma proteção real.

## 10. O que o modelo não faz

- Não usa a curva de uma bomba comercial: as curvas são quadráticas e ilustrativas.
- Não calcula NPSH nem reproduz cavitação física: a cavitação e as demais falhas são degradações fenomenológicas, não uma análise de causa-raiz nem de dano.
- Não modela o aquecimento do líquido em vazão nula nem transientes hidráulicos como o golpe de aríete.
- A corrente de partida é um comportamento simulado, não a curva de um motor específico.
- A constante térmica é acelerada para caber numa visita à página.
- Os parâmetros provisórios e o nível reduzido de vazamento não representam vazões, pressões ou tempos de manutenção reais.

## 11. Alarmes, tendências e diagnóstico

Os limites de alarme abaixo são `PROVISÓRIOS`; foram derivados dos pontos didáticos deste modelo para que uma leitura normal não alarme e uma degradação relevante fique visível. Não são limites de fabricante, classes ISO ou ajustes de proteção reais.

| Alarme | Condição | Justificativa provisória |
| --- | --- | --- |
| PT-110 baixo | ≤ 0,7 bar com bomba em regime | Fica abaixo dos 0,8 bar de referência e evidencia perda de pressão na sucção. |
| FT-120 baixo | ≤ 60 m³/h, bomba em regime e FCV-120 efetiva acima de 50% | A referência a 75% é 85 m³/h; o limiar sinaliza queda acentuada sem alarmar a redução de vazão esperada ao estrangular a válvula. |
| VT elevado | ≥ 5 mm/s com o eixo em regime | Mais que o dobro dos 2,1 mm/s normais; torna incrementos mecânicos visíveis sem declarar uma classe de severidade industrial. |
| IT elevado | ≥ 25 A com o eixo em regime | Aproximadamente 1,35× os 18,5 A da referência; antecipa a indicação de sobrecarga. |
| TT elevada | ≥ 80 °C com o eixo em regime | Aviso 15 °C abaixo do disparo térmico provisório de 95 °C. |
| LT baixo | < 15% | Reutiliza o limite provisório já aplicado para bloquear a transferência automática quando a coluna disponível é insuficiente. |
| Vazão nula | Bomba em movimento e FCV-120 efetiva em 0% | Usa o estado físico comandado, sem acrescentar um limiar de medição; a condição já é identificada como não recomendada. |
| Regime para alarmes | Rotação ≥ 95% da nominal | Limite provisório para suprimir falsos alarmes de corrente e vazão durante a aceleração normal; não altera a proteção térmica. |

Falhas injetadas também aparecem como alarmes: operação a seco e proteção térmica são críticas; as demais injeções são avisos. Reconhecer um alarme registra a ação do operador, mas não remove sua causa nem rearma a proteção. Quando a condição normaliza, o alarme sai da lista ativa e sua ocorrência, reconhecimento e normalização permanecem no histórico da sessão.

O diagnóstico é um conjunto de regras determinísticas sobre leituras e estados observados, não uma conclusão de IA nem confirmação de causa-raiz. Por exemplo, sucção baixa + vazão reduzida + vibração elevada produz um padrão compatível com cavitação; a sucção baixa sem vibração reforça a hipótese de restrição no filtro ou alimentação. Vibração elevada sozinha não distingue desgaste de rolamento de desalinhamento. Corrente/temperatura elevadas apontam esforço elétrico ou térmico; vazão quase nula diferencia válvula fechada de outras causas conforme sua posição; queda de LT-100 ao longo das amostras indica perda de líquido compatível com vazamento. Cada indicação mostra sintomas, causas possíveis e verificações, sem substituir procedimentos da instalação.

As tendências acompanham os dez tags de processo e bombas (FT-120, PT-110, PT-120, LT-100, IT/TT/VT-101 e IT/TT/VT-102), com amostragem de 5 Hz e janela rolante `PROVISÓRIA` de 300 s. Essa janela oferece contexto para transientes curtos e mantém no máximo 1.500 amostras. As séries, alarmes e eventos existem somente na sessão atual do navegador: não são gravados em armazenamento persistente nem enviados a servidor. O histórico de alarmes é limitado aos 100 registros mais recentes e o de eventos aos 200 mais recentes para limitar o uso de memória da sessão.

## 12. Ordens, relatório e treinamento

Uma ordem de serviço simulada é aberta manualmente a partir de um alarme ativo ou normalizado, ou de um diagnóstico disponível. A ordem guarda a evidência que a originou, o equipamento, prioridade, sintomas e verificações sugeridas. Seu fluxo é `aberta` → `em execução` → `concluída`; não se abre uma segunda ordem para a mesma evidência enquanto houver uma em andamento. Depois da conclusão, uma nova ordem pode registrar uma nova intervenção. As ordens ficam em memória durante a sessão, sem persistência ou transmissão.

O relatório PDF é gerado localmente no navegador e reúne estado atual da estação, leituras, alarmes ativos e normalizados, resumo estatístico das tendências, diagnósticos, ordens de serviço e eventos recentes. O arquivo não é enviado a servidor. Como todo conteúdo do simulador, inclui o aviso de que valores e conclusões são didáticos e não substituem inspeção, procedimentos ou avaliação de engenharia.

O Desafio do Técnico apresenta casos de treinamento com sinais preparados, hipóteses, dicas progressivas e explicação após a resposta. Os casos são isolados da estação ativa: não injetam falhas nem alteram comandos, simulação ou histórico operacional. Não há cronômetro nem pontuação. Os casos ensinam correlação de sintomas e preservação da incerteza; por exemplo, vibração elevada não permite distinguir por si só desgaste de rolamento de desalinhamento.
