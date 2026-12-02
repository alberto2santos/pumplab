# PumpLab

### A bancada interativa para explorar uma estação de bombeamento

O PumpLab transforma a operação da estação fictícia EB-01 em uma experiência didática no navegador. Acompanhe um P&ID vivo, opere a P-101 (principal) e a P-102 (reserva), injete falhas graduais e conecte sintomas a alarmes, diagnósticos e ordens de serviço.

**Observe o processo. Entenda a falha. Pratique a decisão.**

`React` · `TypeScript` · `Vite` · `Zustand` · `Vitest` · `Playwright` · `jsPDF`

> **Importante — simulador didático.** As equações e leituras são ilustrativas. O PumpLab não é um gêmeo digital validado, não representa uma instalação ou fabricante específico e não deve ser usado para cálculo, dimensionamento ou operação industrial real.

## O que você pode explorar

- **Operação visual:** diagrama P&ID interativo, instrumentos e comandos conectados ao mesmo estado de simulação.
- **Duas bombas:** P-101 principal e P-102 reserva, modos manual e automático, intertravamentos e transferência condicionada.
- **Sete falhas graduais:** cavitação, filtro obstruído, operação a seco, desgaste de rolamento, vazamento, sobrecarga do motor e desalinhamento; falhas locais e compartilhadas podem ser combinadas.
- **Proteção e resposta:** desarme térmico, desaceleração do rotor, bloqueio de partida e reset manual sob condições explícitas.
- **Instrumentação e diagnóstico:** tendências de dez tags, alarmes reconhecíveis, histórico da sessão e regras explicáveis — sem diagnóstico por IA.
- **Manutenção simulada:** abertura de ordens a partir de alarmes ou diagnósticos e acompanhamento até a conclusão.
- **Relatório operacional:** PDF gerado localmente com leituras, tendências, alarmes, diagnósticos, ordens e eventos.
- **Desafio do Técnico:** casos guiados com evidências e dicas, isolados da estação em operação.
- **Guia do simulador:** conteúdo técnico em uma página editorial independente, acessível sem depender do React.
- **Tema claro e escuro:** escolha manual compartilhada entre supervisório e guia, ou preferência automática do sistema.

## Experimente localmente

**Requisitos:** Node.js `^22.12.0`, `^24.0.0` ou `^26.0.0` e npm. Recomendamos Node 24 ou 26 LTS ([ciclo oficial de releases](https://nodejs.org/en/about/previous-releases)).

```powershell
npm install
npm run dev
```

Abra **http://localhost:3001**. A porta é definida em [`vite.config.ts`](./vite.config.ts) e é estrita: se estiver ocupada, o Vite informa o conflito em vez de escolher outra porta silenciosamente.

### Comandos

| Comando | Uso |
| --- | --- |
| `npm run dev` | inicia o servidor de desenvolvimento |
| `npm run lint` | executa ESLint e checagem TypeScript |
| `npm test` | executa os testes Vitest |
| `npm run test:e2e` | executa a suíte Playwright em desktop e celular |
| `npm run build` | valida os tipos e gera o site em `dist/` |
| `npm run preview` | serve localmente a versão de produção |

O Playwright cria um build novo e inicia o preview automaticamente. Na primeira execução, instale o navegador:

```powershell
npx playwright install chromium
```

Os testes controlam o relógio da página para avançar a simulação de forma determinística. A suíte cobre 390 px, 768 px, 1024 px, 1366 px e 1920 px, com verificações automatizadas de acessibilidade e orçamento de carregamento inicial.

## Como o PumpLab funciona

O motor de simulação é TypeScript puro, independente de React e do DOM. Ele calcula o ponto de operação, avança rotor, válvula e temperatura por passos fixos e mantém as regras de falha e proteção separadas da interface. O Zustand conecta o estado operacional às leituras, alarmes, tendências, eventos e ordens.

O diagnóstico é **determinístico e explicável**: cada indicação apresenta sintomas, hipóteses e verificações sugeridas. Não confirma causa-raiz. Por exemplo, vibração elevada pode ser compatível com falha mecânica, mas não distingue sozinha desgaste de rolamento de desalinhamento.

Tendências, alarmes, eventos e ordens ficam somente na sessão atual do navegador. O PDF é gerado localmente quando solicitado; não há envio desses dados a um servidor.

## Identidade visual

O conceito **Industrial Engineering Lab** combina papel técnico claro, grafite, verde-petróleo e terracota com instrumentação e composição editorial. A interface usa Barlow Semi Condensed e DM Mono, servidas localmente. O diagrama preserva uma composição horizontal em telas largas e vertical em celulares.

Detalhes de cores, tipografia, componentes e responsividade estão em [`docs/design-system.md`](./docs/design-system.md).

## Estrutura do projeto

```text
.
├── docs/
│   ├── capturas-falhas/
│   │   ├── 01-cavitacao-p101.png
│   │   ├── 02-filtro-obstruido-fl110.png
│   │   ├── 03-operacao-a-seco-p101.png
│   │   ├── 04-desgaste-rolamento-p101.png
│   │   ├── 05-vazamento-circuito-comum.png
│   │   ├── 06-sobrecarga-p101.png
│   │   ├── 07-desalinhamento-p101.png
│   │   ├── 08-combinacao-cavitacao-filtro.png
│   │   └── 09-combinacao-sobrecarga-desalinhamento.png
│   ├── capturas-primeira-impressao/
│   │   ├── antes/
│   │   │   ├── 1366x768.png
│   │   │   ├── 1920x1080.png
│   │   │   └── 390x844.png
│   │   └── depois/
│   │       ├── 1366x768.png
│   │       ├── 1920x1080.png
│   │       └── 390x844.png
│   ├── capturas-tema/
│   │   ├── antes/
│   │   │   ├── claro/
│   │   │   │   ├── 1366x768.png
│   │   │   │   ├── 1920x1080.png
│   │   │   │   └── 390x844.png
│   │   │   └── guia-claro/
│   │   │       ├── 1366x768.png
│   │   │       ├── 1920x1080.png
│   │   │       └── 390x844.png
│   │   └── depois/
│   │       ├── guia/
│   │       │   ├── claro/
│   │       │   └── escuro/
│   │       └── supervisorio/
│   │           ├── claro/
│   │           └── escuro/
│   ├── design-system.md
│   └── modelo.md
├── public/
│   ├── fontes/
│   │   ├── barlow-semi-condensed-400-latin.woff2
│   │   ├── barlow-semi-condensed-600-latin.woff2
│   │   ├── barlow-semi-condensed-700-latin.woff2
│   │   ├── dm-mono-400-latin.woff2
│   │   ├── dm-mono-500-latin.woff2
│   │   ├── OFL-Barlow-Semi-Condensed.txt
│   │   ├── OFL-DM-Mono.txt
│   ├── favicon.ico
│   ├── logo.svg
│   ├── og-pumplab.png
│   ├── robots.txt
│   └── sitemap.xml
├── src/
│   ├── estilos/
│   │   └── global.css
│   ├── motor/
│   │   ├── alarmes.ts
│   │   ├── aleatorio.ts
│   │   ├── comandos.ts
│   │   ├── desafio.ts
│   │   ├── diagnostico.ts
│   │   ├── estadoInicial.ts
│   │   ├── falhas.ts
│   │   ├── modeloBomba.ts
│   │   ├── ordensServico.ts
│   │   ├── simulacao.ts
│   │   ├── tags.ts
│   │   ├── tendencias.ts
│   │   └── valoresReferencia.ts
│   ├── relatorios/
│   │   └── gerarRelatorioPdf.ts
│   ├── simulador/
│   │   ├── diagrama/
│   │   │   ├── layoutHorizontal.tsx
│   │   │   ├── layoutVertical.tsx
│   │   │   ├── simbolos.tsx
│   │   │   └── tipos.ts
│   │   ├── ui/
│   │   │   ├── Aviso.tsx
│   │   │   ├── BotaoComando.tsx
│   │   │   ├── EstadoVazio.tsx
│   │   │   ├── Leitura.tsx
│   │   │   ├── Painel.tsx
│   │   │   ├── Selo.tsx
│   │   │   └── TextoComTags.tsx
│   │   ├── AlarmesEventos.tsx
│   │   ├── CabecalhoOperacional.tsx
│   │   ├── DiagramaProcesso.tsx
│   │   ├── Etapa6.tsx
│   │   ├── Instrumentos.tsx
│   │   ├── OrientacaoInicial.tsx
│   │   ├── PainelFalhas.tsx
│   │   ├── Simulador.tsx
│   │   ├── cartoes.ts
│   │   ├── formatacao.ts
│   │   └── useMidia.ts
│   ├── store/
│   │   └── simulacaoStore.ts
│   ├── tema/
│   │   ├── AlternadorTema.tsx
│   │   ├── guia.ts
│   │   └── tema.ts
│   ├── tipos/
│   │   └── industrial.ts
│   └── main.tsx
├── tests/
│   ├── e2e/
│   │   ├── acessibilidade.e2e.ts
│   │   ├── apoio.ts
│   │   ├── celular.e2e.ts
│   │   ├── desktop.e2e.ts
│   │   ├── etapa5.e2e.ts
│   │   ├── etapa6.e2e.ts
│   │   ├── falhas.e2e.ts
│   │   ├── operacao.e2e.ts
│   │   ├── performance.e2e.ts
│   │   ├── primeira-impressao.e2e.ts
│   │   ├── tema.e2e.ts
│   │   └── responsividade.e2e.ts
│   └── motor/
│       ├── comandos.test.ts
│       ├── etapa5.test.ts
│       ├── etapa6.test.ts
│       ├── falhas.test.ts
│       ├── modeloBomba.test.ts
│       └── simulacao.test.ts
├── .gitignore
├── eslint.config.js
├── guia.html
├── index.html
├── package-lock.json
├── package.json
├── playwright.config.ts
├── tsconfig.app.json
├── tsconfig.json
├── tsconfig.node.json
└── vite.config.ts
```

`node_modules/`, `dist/` e `test-results/` são diretórios gerados e não fazem parte da árvore-fonte.

### Onde encontrar cada parte

- [`src/motor/`](./src/motor/): física didática, parâmetros, falhas, alarmes, tendências e regras de diagnóstico.
- [`src/store/simulacaoStore.ts`](./src/store/simulacaoStore.ts): estado de interface da simulação e registros em memória da sessão.
- [`src/simulador/`](./src/simulador/): supervisório React, componentes de interface e diagrama P&ID.
- [`src/relatorios/gerarRelatorioPdf.ts`](./src/relatorios/gerarRelatorioPdf.ts): composição e download local do relatório PDF.
- [`tests/`](./tests/): testes de domínio com Vitest e fluxos reais com Playwright.
- [`docs/modelo.md`](./docs/modelo.md): equações, parâmetros provisórios, alarmes, tendências, ordens e limites do modelo.

## Andamento

- [x] Etapa 1 — estrutura do supervisório, layout e diagrama SVG.
- [x] Etapa 2 — equipamentos interativos, comandos e intertravamentos.
- [x] Etapa 3 — motor de simulação e modelos hidráulico, elétrico e térmico.
- [x] Etapa 4 — sete falhas, proteção térmica e transferência automática condicionada.
- [x] Etapa 5 — tendências, alarmes, histórico, eventos e diagnóstico explicável.
- [x] Etapa 6 — ordens de serviço, relatórios PDF e Desafio do Técnico.
- [x] Etapa 7 — auditorias, ajustes finais e validação local concluídos.

Na validação do tema: `npm run lint`, `npm run build`, `npm test` e `npm run test:e2e` passaram; Vitest: **109 testes em 6 arquivos**; Playwright: **104 execuções em 11 specs**, incluindo 390 px, 768 px, 1024 px, 1366 px e 1920 px. O axe-core não detectou violações WCAG 2.1 A/AA no supervisório e no guia, nos dois temas e nas cinco larguras; isso não equivale a certificação nem a auditoria WCAG completa. A última auditoria de dependências registrada na Fase 1 encontrou 0 vulnerabilidades; não foi repetida nesta fase.

Teste manual com leitor de tela: não realizado até o momento.

Orçamento de transferência inicial: **256 KiB**. Na medição do preview de produção local após a implementação dos temas, o carregamento inicial transferiu **202,02 KiB** (206.872 bytes), sem erros de assets e sem carregar o código do PDF. A geração do PDF é carregada sob demanda.

## Aviso de uso

O PumpLab é uma ferramenta educacional. Os resultados servem para explorar relações e discutir decisões em um cenário controlado; não substituem dados de fabricante, avaliação de engenharia, treinamento formal nem procedimentos de segurança de uma instalação.

O domínio canônico definido para o projeto é `https://pumplab.vercel.app/`; o supervisório usa a raiz e o guia técnico usa a URL pública `https://pumplab.vercel.app/guia`, reescrita para o arquivo físico `guia.html`. As referências estão em [`index.html`](./index.html), [`guia.html`](./guia.html), [`public/robots.txt`](./public/robots.txt) e [`public/sitemap.xml`](./public/sitemap.xml). Confirme o destino do domínio e a implantação atual antes de divulgar a publicação.
