# PumpLab — Industrial Engineering Lab

## Direção visual

O PumpLab é tratado como uma bancada de ensaio eletromecânico contemporânea: uma prancha técnica interativa com desenho de processo, chamadas de instrumentação e uma consola de operação aberta. A linguagem combina precisão industrial e hierarquia editorial sem imitar um produto existente, recorrer a skeuomorfismo ou parecer um painel administrativo.

O diagrama é a própria superfície de trabalho, não uma ilustração dentro de um cartão. A identidade é reconhecida pela marca do rotor/linha de pressão, pelas tags industriais, pelos valores instrumentais em mono e pelos traços de processo.

## Cores

| Token | Valor | Uso |
| --- | --- | --- |
| `fundo` | `#E9E6DC` | Papel técnico da página |
| `superficie` | `#F7F5EE` | Prancha e faceplates |
| `superficie-2` | `#EFEDE4` | Água e áreas pontuais de leitura |
| `superficie-3` | `#E2DED3` | Hover de controles neutros |
| `texto` | `#202B29` | Texto, equipamentos e valores |
| `texto-2` / `texto-3` | `#59635E` | Rótulos e informação auxiliar; contraste acima de 4,5:1 no papel |
| `borda` / `borda-forte` | `#D1D1C7` / `#A7ACA4` | Divisórias e limites de controles |
| `linha` | `#76817B` | Tubulação parada e contornos; contraste gráfico acima de 3:1 |
| `processo` | `#176B61` | Escoamento e equipamento energizado; contraste acima de 5:1 |
| `acento` | `#9B4E2D` | Texto, foco e seleção terracota com contraste adequado |
| `interacao` | `#D87942` | Preenchimento de comando e marcador de controle; não usar em texto pequeno |
| `alerta` | `#9B4E2D` | Aviso e condição operacional não recomendada |
| `falha` | `#B64437` | Marcador e contorno de falha |
| `falha-texto` | `#A13E33` | Texto de falha com contraste reforçado |

As cores sempre acompanham texto e/ou forma. O verde-petróleo representa processo, não decoração; terracota representa interação e alerta; vermelho fica restrito a falha. Não há gradientes decorativos, sombras de elevação ou brilhos.

## Tema escuro

O tema escuro preserva as mesmas relações de cor e a mesma hierarquia. O papel técnico passa a grafite esverdeado; marfim vira texto principal, o processo recebe verde-petróleo luminoso e terracota permanece como destaque. Estados de alerta e falha continuam distintos por texto e forma, não apenas por cor.

| Token | Valor no escuro | Uso |
| --- | --- | --- |
| `fundo` | `#171F1D` | Fundo da página |
| `superficie` | `#202B29` | Prancha e faceplates |
| `superficie-2` / `superficie-3` | `#293733` / `#35433E` | Áreas de leitura e hover neutro |
| `texto` / `texto-2` / `texto-3` | `#E9E6DC` / `#BEC8C1` / `#AAB7AF` | Texto e níveis auxiliares |
| `borda` / `borda-forte` | `#3C4B45` / `#697972` | Divisórias e limites de controles |
| `linha` | `#9CA8A2` | Tubulação parada e contornos |
| `processo` | `#52BDA3` | Escoamento e estado energizado |
| `acento` / `foco` | `#E6956D` / `#F0A27D` | Terracota para links, seleção e foco |
| `interacao` / `texto-acao` | `#D87942` / `#202B29` | Comandos e texto sobre comandos preenchidos |
| `alerta` | `#F1B45C` | Aviso operacional |
| `falha` / `falha-texto` | `#E4665D` / `#F08074` | Marcador e texto de falha |

A preferência manual fica em `localStorage` sob a chave `pumplab:tema` e é compartilhada pelo supervisório e pelo guia. Sem escolha salva, cada página usa `prefers-color-scheme`. Um script curto no `<head>` define `data-theme` antes do CSS para evitar a primeira pintura no tema incorreto.

## Tipografia

As fontes são hospedadas localmente em `public/fontes/`, com subconjunto latino e licenças OFL junto dos arquivos:

- **Barlow Semi Condensed 400, 600 e 700:** interface, títulos e rótulos.
- **DM Mono 400 e 500:** tags, valores, unidades e dados instrumentais.

Os valores usam números tabulares e recebem maior escala que suas tags. A unidade permanece menor e alinhada à base do número. O fallback usa fontes sans-serif e mono do sistema.

| Nível | Tratamento | Uso |
| --- | --- | --- |
| Editorial | Barlow Semi Condensed 700, escala ampla | Nome da bancada e títulos principais |
| Seção | Barlow Semi Condensed 600, caixa alta espaçada, 12 px | Cabeçalhos e legendas técnicas |
| Corpo | Barlow Semi Condensed 400/600, 13–15 px | Orientação, avisos e descrições |
| Tag | DM Mono 400, 12 px | Identificação como `PT-120` |
| Leitura | DM Mono 500, 20–27 px | Valor e unidade dos instrumentos |

Abreviações visuais continuam acompanhadas do nome completo para leitores de tela. Tags não quebram no hífen.

## Composição

### Desktop

- Cabeçalho editorial baixo: marca, identificação da estação, estado e seletor de modo separados por alinhamento e réguas.
- Área assimétrica: a prancha do processo ocupa a maior parte da largura; a consola de operação fica ao lado.
- O diagrama SVG aparece sobre papel marfim com uma malha técnica muito sutil. A malha serve de referência visual, não substitui nem altera os dados do processo.
- Leituras principais formam uma faixa aberta sob o diagrama, organizadas por colunas e linhas finas.
- A consola agrupa válvula e bombas em seções abertas, sem cartões aninhados, molduras arredondadas ou sombras.

### Mobile

Abaixo de 640 px, a página vira uma coluna e preserva o diagrama vertical próprio. A ordem é estado e modo, prancha, leituras em matriz 2×2, válvula e bombas. Os mesmos tokens e convenções dos dois temas permanecem; mudam apenas tamanho e distribuição. Comandos mantêm pelo menos 44 px de altura.

## Instrumentos e controles

| Elemento | Linguagem visual |
| --- | --- |
| Diagrama | P&ID interativo desenhado diretamente na prancha; processo ativo em verde-petróleo, tubulação parada em linha grafite e chamadas quadradas |
| Instrumento | Tag em DM Mono, leitura ampliada, unidade alinhada e régua fina; sem cartão independente |
| Bomba | Símbolo mecânico com preenchimento/contorno, tag, função e situação por texto e marcador |
| Válvula | Trilho linear com graduações, posição solicitada destacada em terracota e posição efetiva exibida à parte |
| Partir / parar | Controles retos, textuais e táteis; partir recebe destaque terracota, parar permanece neutro |
| Bloqueio | Controle tracejado e ainda focável; o clique continua explicando o intertravamento |
| Aviso / falha | Faixa de linha lateral e texto explícito; alerta terracota, falha vermelha |

## Estados e acessibilidade

- Rodando: marcador cheio e situação escrita.
- Desacelerando: marcador parcialmente preenchido e situação escrita.
- Parada: marcador vazado e situação escrita.
- Em falha: marcador distinto, texto vermelho de contraste reforçado e situação escrita.
- Foco: contorno terracota com contraste adaptado ao tema.
- Seleção no diagrama: contorno e filete terracota na seção relacionada.
- O estado nunca depende exclusivamente de cor; botões bloqueados continuam focáveis e ligados à explicação por `aria-describedby`.
- As regiões de status e nomes acessíveis do diagrama permanecem. Movimento reduzido continua respeitado.

## Responsividade e estrutura

O desenho horizontal segue em `src/simulador/diagrama/layoutHorizontal.tsx`; o desenho vertical, em `src/simulador/diagrama/layoutVertical.tsx`. Os símbolos compartilhados ficam em `src/simulador/diagrama/simbolos.tsx`. A identidade visual e os tokens ficam em `src/estilos/global.css`; os componentes abertos e instrumentais ficam em `src/simulador/ui/`.

A interface não modifica o motor, as equações, Zustand, comandos, intertravamentos ou regras operacionais. O relatório PDF mantém sua paleta clara para leitura e impressão, independentemente do tema da interface.
