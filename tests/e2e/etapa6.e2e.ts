import { expect, test } from '@playwright/test';
import { abrirComRelogio, avancar, situacao } from './apoio';

test.beforeEach(async ({ page }) => {
  await abrirComRelogio(page);
});

test('os seletores de manutenção e treinamento começam alinhados no desktop', async ({ page }) => {
  const ordem = page.getByRole('region', { name: 'Ordens de serviço' }).getByLabel('Evidência para abrir uma OS');
  const desafio = page.getByRole('region', { name: 'Desafio do Técnico' }).getByLabel('Caso de treinamento');
  const [caixaOrdem, caixaDesafio] = await Promise.all([ordem.boundingBox(), desafio.boundingBox()]);

  if (!caixaOrdem || !caixaDesafio) throw new Error('Os seletores da etapa 6 precisam estar visíveis.');
  expect(Math.abs(caixaOrdem.y - caixaDesafio.y)).toBeLessThanOrEqual(1);
});

test('cria OS a partir do diagnóstico, avança estados e registra eventos', async ({ page }) => {
  await page.getByText('Banco de falhas', { exact: false }).click();
  await page.getByRole('switch', { name: 'Cavitação em P-101' }).click();
  await avancar(page, 60);

  const origem = page.getByLabel('Evidência para abrir uma OS');
  await origem.selectOption('diagnostico:cavitacao-provavel');
  await page.getByRole('button', { name: 'Abrir ordem' }).click();
  await expect(page.getByText('OS-0001 criada.')).toBeVisible();

  const item = page.getByRole('listitem').filter({ hasText: 'OS-0001' });
  await expect(item).toContainText('Aberta');
  await item.getByRole('button', { name: 'Iniciar atendimento' }).click();
  await expect(item).toContainText('Em execução');

  await page.getByRole('button', { name: 'Abrir ordem' }).click();
  await expect(page.getByText('OS-0001 já está aberta para esta evidência.')).toBeVisible();
  await item.getByRole('button', { name: 'Concluir OS' }).click();
  await expect(item).toContainText('Concluída');

  await page.getByRole('button', { name: 'Abrir ordem' }).click();
  await expect(page.getByText('OS-0002 criada.')).toBeVisible();
  await page.getByRole('tab', { name: /Eventos/ }).click();
  await expect(page.getByText('OS-0001 concluída.')).toBeVisible();
});

test('baixa um PDF real gerado localmente com o conteúdo da sessão', async ({ page }) => {
  await avancar(page, 1);
  await page.clock.resume();
  const downloadPronto = page.waitForEvent('download', { timeout: 15_000 });
  await page.getByRole('button', { name: 'Baixar relatório PDF' }).click();
  const download = await downloadPronto;

  expect(download.suggestedFilename()).toMatch(/^pumplab-relatorio-.*\.pdf$/);
  const caminho = await download.path();
  if (!caminho) throw new Error('O navegador não disponibilizou o arquivo PDF gerado.');
});

test('o desafio guiado fornece dicas e não altera a simulação ativa', async ({ page }) => {
  await page.getByLabel('Caso de treinamento').selectOption({ label: 'Caso A · processo' });
  await page.getByRole('button', { name: 'Abrir caso' }).click();
  await page.getByRole('button', { name: 'Mostrar dica 1' }).click();
  await expect(page.getByText('Uma causa compartilhada pode afetar as duas bombas e a sucção antes de chegar ao conjunto.')).toBeVisible();

  await page.getByLabel('Hipótese mais compatível').selectOption('vazamento');
  await page.getByRole('button', { name: 'Avaliar hipótese' }).click();
  await expect(page.getByText('Revise as evidências.')).toBeVisible();
  await page.getByLabel('Hipótese mais compatível').selectOption('filtro_obstruido');
  await page.getByRole('button', { name: 'Avaliar hipótese' }).click();
  await expect(page.getByText('Hipótese compatível.')).toBeVisible();
  await expect(situacao(page, 'P-101')).toHaveText('Rodando');

  await page.getByText('Banco de falhas', { exact: false }).click();
  await expect(page.getByRole('switch', { name: 'Cavitação em P-101' })).not.toBeChecked();
});
