import { expect, test, type Locator } from '@playwright/test';
import { abrirComRelogio, avancar, botao, diagrama, faceplate, retorno, situacao, tagsPartidas } from './apoio';

// celular de 390 px: operação pelo toque, diagrama vertical e a ordem da coluna única
test.beforeEach(async ({ page }) => {
  await abrirComRelogio(page);
});

test('pelo toque: passa para manual, para a P-101 e acompanha a desaceleração no diagrama vertical', async ({ page }) => {
  await page.locator('label', { hasText: 'Manual' }).tap();
  await expect(page.getByRole('radio', { name: 'Manual' })).toBeChecked();

  await botao(page, 'Parar P-101').tap();
  await avancar(page, 2);
  await expect(situacao(page, 'P-101')).toHaveText('Desacelerando');
  await expect(diagrama(page)).toHaveAccessibleName(/P-101 \(principal\): desacelerando/);

  await avancar(page, 18);
  await expect(situacao(page, 'P-101')).toHaveText('Parada');
});

test('a recusa do intertravamento aparece inteira na coluna estreita, sem partir tags no hífen', async ({ page }) => {
  await page.locator('label', { hasText: 'Manual' }).tap();
  await botao(page, 'Parar P-101').tap();
  await avancar(page, 1);
  // bloqueado de propósito: o toque é o que gera a recusa explicada
  await botao(page, 'Partir P-102').tap({ force: true });

  await expect(retorno(page, 'P-102')).toContainText('a P-101 ainda está desacelerando');
  await expect(faceplate(page, 'P-102')).toContainText('Aguarde a rotação chegar a zero');
  expect(await tagsPartidas(faceplate(page, 'P-102'))).toBe(0);
});

test('tocar numa bomba do diagrama leva ao faceplate dela', async ({ page }) => {
  await page.getByRole('button', { name: /^P-102, conjunto motobomba/ }).tap();
  await expect(faceplate(page, 'P-102')).toBeFocused();
  await expect(faceplate(page, 'P-102')).toBeInViewport();
});

test('a ordem é estado, modo, diagrama, indicadores e comandos', async ({ page }) => {
  const topo = async (alvo: Locator) => (await alvo.boundingBox())?.y ?? -1;
  const ordem = [
    await topo(page.getByRole('banner')),
    await topo(page.getByRole('radio', { name: 'Manual' })),
    await topo(diagrama(page)),
    await topo(page.getByRole('region', { name: 'Indicadores de processo' })),
    await topo(page.getByRole('region', { name: 'Equipamentos e comandos' })),
  ];
  expect(ordem).toEqual([...ordem].sort((a, b) => a - b));

  // alvo de toque confortável nos comandos
  const caixa = await botao(page, 'Partir P-101').boundingBox();
  expect(caixa?.height ?? 0).toBeGreaterThanOrEqual(44);
});
