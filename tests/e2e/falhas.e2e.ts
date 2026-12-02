import { expect, test } from '@playwright/test';
import { abrirComRelogio, avancar, faceplate, situacao } from './apoio';

test.beforeEach(async ({ page }) => {
  await abrirComRelogio(page);
});

test('injeta sobrecarga no painel de falhas e transfere para a reserva em automático', async ({ page }) => {
  await page.getByText('Banco de falhas', { exact: false }).click();
  await page.getByRole('switch', { name: 'Sobrecarga do motor em P-101' }).click();
  await expect(page.getByText(/APLICANDO/)).toBeVisible();
  await avancar(page, 360);

  await expect(situacao(page, 'P-101')).toHaveText('Em falha');
  await expect(situacao(page, 'P-102')).toHaveText('Rodando');
  await expect(faceplate(page, 'P-102').getByRole('status')).toContainText('Transferência automática');
});

test('permite reset manual após retirar a causa, parar o rotor e resfriar o motor', async ({ page }) => {
  test.setTimeout(60_000);
  await page.getByText('Banco de falhas', { exact: false }).click();
  const sobrecarga = page.getByRole('switch', { name: 'Sobrecarga do motor em P-101' });
  await sobrecarga.click();
  await avancar(page, 360);
  await expect(situacao(page, 'P-101')).toHaveText('Em falha');

  await sobrecarga.click();
  await avancar(page, 180);
  await page.getByRole('button', { name: 'Reset P-101', exact: true }).click();
  await expect(faceplate(page, 'P-101').getByRole('status')).toContainText('Reset manual');
  await expect(situacao(page, 'P-101')).toHaveText('Parada');
});

test('destaca o risco crítico e a simplificação didática da operação a seco', async ({ page }) => {
  await page.getByText('Banco de falhas', { exact: false }).click();
  await page.getByRole('switch', { name: 'Operação a seco em P-101' }).click();
  await expect(page.getByRole('alert')).toContainText('RISCO CRÍTICO');
  await expect(page.getByRole('alert')).toContainText('simplificação didática');
});

test('informa que não há bomba disponível quando a reserva também tem falha', async ({ page }) => {
  await page.getByText('Banco de falhas', { exact: false }).click();
  await page.getByRole('switch', { name: 'Sobrecarga do motor em P-101' }).click();
  await page.getByRole('switch', { name: 'Desalinhamento em P-102' }).click();
  await avancar(page, 360);

  await expect(situacao(page, 'P-101')).toHaveText('Em falha');
  await expect(situacao(page, 'P-102')).toHaveText('Parada');
  await expect(page.getByText(/Não existe bomba disponível/)).toBeVisible();
});

test('uma falha no circuito compartilhado impede a transferência automática', async ({ page }) => {
  await page.getByText('Banco de falhas', { exact: false }).click();
  await page.getByRole('switch', { name: 'Sobrecarga do motor em P-101' }).click();
  await page.getByRole('switch', { name: 'Desalinhamento em P-101' }).click();
  await page.getByRole('switch', { name: 'Filtro obstruído em FL-110' }).click();
  await avancar(page, 360);

  await expect(situacao(page, 'P-101')).toHaveText('Em falha');
  await expect(situacao(page, 'P-102')).toHaveText('Parada');
  await expect(page.getByText(
    'P-101 desarmada; transferência insegura: uma falha compromete o circuito hidráulico compartilhado.',
    { exact: true },
  )).toBeVisible();
});
