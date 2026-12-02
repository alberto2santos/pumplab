import { expect, test } from '@playwright/test';
import { abrirComRelogio, botao } from './apoio';

// só no notebook e no desktop: no celular a página rola de propósito, em uma coluna
test.beforeEach(async ({ page }) => {
  await abrirComRelogio(page);
});

test('supervisório e comandos cabem na primeira tela, sem rolagem interna', async ({ page }) => {
  // estado mais alto do painel: automático com uma recusa explicada
  await botao(page, 'Partir P-102').click({ force: true });

  const altura = page.viewportSize()?.height ?? 0;
  for (const nome of ['Partir P-102', 'Parar P-102']) {
    const caixa = await botao(page, nome).boundingBox();
    expect(caixa, nome).not.toBeNull();
    expect((caixa?.y ?? 0) + (caixa?.height ?? 0)).toBeLessThanOrEqual(altura);
  }

  const semRolagemInterna = await page
    .getByRole('region', { name: 'Equipamentos e comandos' })
    .evaluate((painel) => {
      const corpo = painel.lastElementChild as HTMLElement;
      return corpo.scrollHeight <= corpo.clientHeight;
    });
  expect(semRolagemInterna).toBe(true);
});
