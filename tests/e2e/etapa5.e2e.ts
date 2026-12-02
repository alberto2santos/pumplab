import { expect, test } from '@playwright/test';
import { abrirComRelogio, avancar, modoManual } from './apoio';

test.beforeEach(async ({ page }) => {
  await abrirComRelogio(page);
});

test('exibe tendência selecionável dentro da janela de cinco minutos', async ({ page }) => {
  await avancar(page, 1);
  await expect(page.getByRole('img', { name: /Tendência de FT-120/ })).toBeVisible();

  await page.getByLabel('Variável instrumentada').selectOption('PT-110');
  await expect(page.getByRole('img', { name: /Tendência de PT-110/ })).toBeVisible();
  await expect(page.getByText('JANELA · 5 MIN · 5 Hz')).toBeVisible();
});

test('reconhece alarme e conserva sua normalização no histórico da sessão', async ({ page }) => {
  await page.getByText('Banco de falhas', { exact: false }).click();
  const cavitacao = page.getByRole('switch', { name: 'Cavitação em P-101' });
  await cavitacao.click();
  await avancar(page, 60);

  await page.getByRole('tab', { name: /Alarmes/ }).click();
  const linha = page.getByRole('listitem').filter({ hasText: 'Cavitação injetada em P-101' });
  await expect(linha).toBeVisible();
  await linha.getByRole('button', { name: 'Reconhecer' }).click();
  await expect(linha).toContainText('Reconhecido às');

  await cavitacao.click();
  await avancar(page, 120);
  await page.getByRole('tab', { name: /Alarmes/ }).click();
  await expect(page.getByText('Nenhum alarme ativo')).toBeVisible();
  await expect(
    page.getByRole('tabpanel', { name: /Alarmes/ }).getByText(/Cavitação injetada em P-101/).last(),
  ).toBeVisible();
});

test('mostra evidências e verificações de uma regra diagnóstica explícita', async ({ page }) => {
  await page.getByText('Banco de falhas', { exact: false }).click();
  await page.getByRole('switch', { name: 'Cavitação em P-101' }).click();
  await avancar(page, 60);
  await page.getByRole('tab', { name: /Diagnóstico/ }).click();

  const diagnostico = page.getByRole('heading', { name: 'Padrão compatível com cavitação' });
  await expect(diagnostico).toBeVisible();
  await page.getByText('EVIDÊNCIAS E VERIFICAÇÕES').click();
  await expect(page.getByText(/PT-110 em .* bar e FT-120 em .* m³\/h/)).toBeVisible();
  await expect(page.getByText(/Restrição no filtro FL-110/)).toBeVisible();
});

test('registra mudanças de modo na linha cronológica de eventos', async ({ page }) => {
  await modoManual(page);
  await page.getByRole('tab', { name: /Eventos/ }).click();
  await expect(page.getByText('Modo de operação alterado para Manual.')).toBeVisible();
  await expect(page.locator('#painel-eventos time').first()).toHaveText(/\d{2}:\d{2}:\d{2}/);
});
