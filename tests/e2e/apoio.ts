import type { Locator, Page } from '@playwright/test';

/*
  Localizadores pelos papéis e nomes acessíveis, os mesmos que um leitor de tela usa: o teste não depende de
  classe CSS nem de posição em pixel, e quebra se a acessibilidade quebrar.
*/

// o relógio da página fica pausado: a simulação de 10 Hz só anda quando o teste manda, e cada execução é igual à outra
export async function abrirComRelogio(page: Page) {
  const inicio = new Date('2026-01-01T08:00:00Z');
  await page.clock.install({ time: inicio });
  // sem pausar, o relógio instalado continua correndo em tempo real
  await page.clock.pauseAt(new Date(inicio.getTime() + 1000));
  await page.goto('/');
  await page.getByRole('img', { name: /^Diagrama de processo/ }).waitFor();
}

export async function avancar(page: Page, segundos: number) {
  await page.clock.runFor(segundos * 1000);
}

export async function modoManual(page: Page) {
  await page.locator('label', { hasText: 'Manual' }).click();
}

export const faceplate = (page: Page, bomba: string): Locator => page.getByRole('region', { name: new RegExp(`^${bomba} `) });

// o selo é o último elemento da linha de título do faceplate
export const situacao = (page: Page, bomba: string): Locator => faceplate(page, bomba).locator('h3 + span');

export const retorno = (page: Page, bomba: string): Locator => faceplate(page, bomba).getByRole('status');

export const botao = (page: Page, nome: string): Locator => page.getByRole('button', { name: nome, exact: true });

// valor de um instrumento no painel de indicadores ou nos faceplates, pela tag
export function leitura(page: Page, tag: string): Locator {
  return page.locator('dt', { hasText: tag }).first().locator('xpath=following-sibling::dd[1]');
}

export const diagrama = (page: Page): Locator => page.getByRole('img', { name: /^Diagrama de processo/ });

// quantas tags (P-102, FCV-120...) ficaram partidas em duas linhas dentro do elemento; o certo é zero
export function tagsPartidas(alvo: Locator): Promise<number> {
  return alvo.evaluate((elemento) => {
    const caminhante = document.createTreeWalker(elemento, NodeFilter.SHOW_TEXT);
    let partidas = 0;
    for (let no = caminhante.nextNode(); no; no = caminhante.nextNode()) {
      for (const achado of (no.textContent ?? '').matchAll(/[A-Z]{1,4}-\d{2,4}/g)) {
        const trecho = document.createRange();
        trecho.setStart(no, achado.index);
        trecho.setEnd(no, achado.index + achado[0].length);
        const linhas = new Set([...trecho.getClientRects()].map((caixa) => Math.round(caixa.top)));
        if (linhas.size > 1) partidas += 1;
      }
    }
    return partidas;
  });
}
