import { expect, test } from '@playwright/test';
import { abrirComRelogio } from './apoio';

test.beforeEach(async ({ page }) => {
  await abrirComRelogio(page);
});

test('apresenta a EB-01 e o convite sem duplicar o fallback estático', async ({ page }) => {
  const resposta = await page.request.get('/');
  const html = await resposta.text();
  expect(html).toContain('EB-01');
  expect(html).toContain('orientacao-estatica');
  expect(html).toContain('Simulação didática: equações e leituras ilustrativas');

  await expect(page.getByRole('heading', { level: 1, name: /PumpLab/ })).toHaveCount(1);
  await expect(page.getByRole('heading', { name: 'Experimente sua primeira falha' })).toHaveCount(1);
  await expect(page.getByRole('region', { name: 'Experimente sua primeira falha' })).toBeVisible();
});

test('o convite abre o Laboratório de Falhas e transfere o foco sem ativar uma falha', async ({ page }) => {
  await page.getByRole('button', { name: 'Experimentar uma falha' }).click();

  const laboratorio = page.locator('#laboratorio-falhas');
  const resumo = laboratorio.locator(':scope > summary');
  await expect(laboratorio).toHaveJSProperty('open', true);
  await expect(resumo).toBeFocused();
  await expect(resumo).toBeInViewport();
  await expect(page.getByRole('switch', { name: 'Cavitação em P-101' })).not.toBeChecked();
  await expect(page.getByRole('heading', { name: 'Experimente sua primeira falha' })).toBeVisible();
});

test('dispensar a orientação mantém a escolha durante a sessão', async ({ page }) => {
  await page.getByRole('button', { name: 'Dispensar orientação inicial' }).click();
  await expect(page.getByRole('heading', { name: 'Experimente sua primeira falha' })).toHaveCount(0);

  await page.reload();
  await page.getByRole('img', { name: /^Diagrama de processo/ }).waitFor();
  await expect(page.getByRole('heading', { name: 'Experimente sua primeira falha' })).toHaveCount(0);
});

test('a primeira falha recolhe a orientação e ela não retorna ao remover a causa', async ({ page }) => {
  await page.getByText('Banco de falhas', { exact: false }).click();
  const cavitacao = page.getByRole('switch', { name: 'Cavitação em P-101' });

  await cavitacao.click();
  await expect(page.getByRole('heading', { name: 'Experimente sua primeira falha' })).toHaveCount(0);
  await cavitacao.click();
  await expect(page.getByRole('heading', { name: 'Experimente sua primeira falha' })).toHaveCount(0);
  await expect(page.getByRole('switch', { name: 'Cavitação em P-101' })).not.toBeChecked();
});
