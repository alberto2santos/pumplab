# PumpLab — Industrial Pumping Station Simulator

Simulador didático de uma estação de bombeamento industrial, com supervisório interativo, instrumentação, simulação de falhas e diagnóstico.

[Demonstração](https://pumplab-roan.vercel.app/) · [Guia técnico](https://pumplab-roan.vercel.app/guia.html) · [Repositório](https://github.com/alberto2santos/pumplab)

[![React 19](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)](https://react.dev/learn) [![TypeScript 6](https://img.shields.io/badge/TypeScript-6-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/) [![Vite 8](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)](https://vite.dev/) [![Zustand 5](https://img.shields.io/badge/Zustand-5-443E38)](https://zustand.docs.pmnd.rs/)

## Supervisório

![Supervisório PumpLab em tema claro, com P&ID, bombas, instrumentos e painéis operacionais](docs/capturas-ajustes-ui/depois/claro/1920x1080.png)

## Sobre o PumpLab

O PumpLab apresenta a estação fictícia EB-01 como uma experiência interativa no navegador. O usuário acompanha o circuito hidráulico em um P&ID, observa variáveis do processo e explora como comandos e falhas afetam o comportamento simulado.

## Principais funcionalidades

- **Duas bombas centrífugas:** P-101 principal e P-102 reserva, com modos manual e automático, intertravamentos e transferência condicionada.
- **Instrumentação do processo:** vazão FT-120, pressões PT-110 e PT-120, nível LT-100, posição da válvula FCV-120 e leituras de corrente, temperatura e vibração das bombas.
- **Falhas simuladas:** cavitação, filtro obstruído, operação a seco, desgaste de rolamento, vazamento, sobrecarga do motor e desalinhamento. Falhas locais e compartilhadas podem ser combinadas.
- **Tendências e alarmes:** acompanhamento de variáveis, alarmes ativos e histórico de eventos da sessão.
- **Diagnóstico baseado em regras:** hipóteses explicáveis, sintomas e verificações sugeridas; não é diagnóstico por inteligência artificial nem confirmação de causa-raiz.
- **Ordens de serviço:** criação a partir dos alarmes ou diagnósticos e acompanhamento do fluxo de manutenção simulado.
- **Relatório PDF:** reúne informações operacionais e é gerado localmente quando solicitado.
- **Desafio do Técnico:** casos guiados com evidências e dicas, sem interferir na simulação em andamento.
- **Temas claro e escuro:** disponíveis no supervisório e no guia técnico.

## Galeria

### Supervisório em tema escuro

![Supervisório PumpLab em tema escuro](docs/capturas-ajustes-ui/depois/escuro/1366x768.png)

### Supervisório em dispositivo móvel

![Versão móvel do supervisório PumpLab](docs/capturas-ajustes-ui/depois/claro/390x844.png)

### Guia técnico independente

![Guia técnico do PumpLab em tema claro](docs/capturas-tema/depois/guia/claro/1366x768.png)

## Tecnologias

- **React 19** e **TypeScript 6** para a interface e a tipagem estática.
- **Vite 8** e **Tailwind CSS 4** para desenvolvimento, build e estilos.
- **Zustand 5** para o estado compartilhado da aplicação.
- **Vitest 5** para testes do motor e das regras de domínio.
- **Playwright** e **axe-core** para fluxos de ponta a ponta, responsividade e verificações automatizadas de acessibilidade.
- **jsPDF** para a geração do relatório operacional.

## Arquitetura

O projeto é uma aplicação multipágina construída pelo Vite:

- `index.html` inicializa a aplicação React pelo ponto de entrada `src/main.tsx`.
- `guia.html` carrega `src/tema/guia.ts` como JavaScript independente, sem inicializar React.
- `src/motor/` contém o motor de simulação em TypeScript, separado da interface e do DOM.
- `src/store/simulacaoStore.ts` conecta o estado operacional às telas, tendências, alarmes, eventos e ordens da sessão.
- `src/simulador/` reúne o supervisório, os instrumentos e o P&ID responsivo.
- `src/relatorios/` monta o PDF, carregado sob demanda.

As rotas limpas são configuradas para servir o supervisório em `/` e o guia em `/guia`.

## Testes e validação

Os testes Vitest cobrem o motor, comandos, falhas, alarmes, diagnósticos e regras operacionais. A suíte Playwright verifica fluxos do supervisório, temas, acessibilidade automatizada e diferentes larguras de tela, além do orçamento de transferência inicial definido pelo projeto.

Execute as verificações com:

```bash
npm run lint
npm test
npm run build
npm run test:e2e
```

## Instalação e execução local

**Requisitos:** Node.js `^22.12.0`, `^24.0.0` ou `^26.0.0` e npm.

```bash
npm install
npm run dev
```

Abra [http://localhost:3001](http://localhost:3001). O Vite serve a aplicação e o guia técnico localmente.

Na primeira execução dos testes de ponta a ponta, instale o Chromium do Playwright:

```bash
npx playwright install chromium
```

Para gerar e visualizar o build de produção local:

```bash
npm run build
npm run preview
```

## Documentação e links

- [Demonstração online](https://pumplab-roan.vercel.app/)
- [Guia técnico online](https://pumplab-roan.vercel.app/guia.html)
- [Repositório no GitHub](https://github.com/alberto2santos/pumplab)
- [Modelo da simulação e limites técnicos](docs/modelo.md)
- [Design system](docs/design-system.md)

## Limitações e finalidade didática

O PumpLab é um simulador didático executado no navegador — não é um gêmeo digital industrial validado e não se conecta a bombas, sensores ou sistemas de controle físicos. As equações, valores e respostas são simplificações para apoiar o aprendizado; não devem ser usados para projeto, dimensionamento, manutenção real ou operação de equipamentos.

Os dados operacionais da simulação permanecem na sessão do navegador, e o PDF é produzido no cliente. As integrações Vercel Web Analytics e Speed Insights são destinadas a métricas de navegação e desempenho quando habilitadas na hospedagem; não representam o envio dos dados operacionais do simulador.

## Autor e contato

**Alberto Luiz** · [GitHub](https://github.com/alberto2santos) · [alberto.dos.santos93@gmail.com](mailto:alberto.dos.santos93@gmail.com)
