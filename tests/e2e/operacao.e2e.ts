import { expect, test } from '@playwright/test';
import { abrirComRelogio, avancar, botao, diagrama, faceplate, leitura, modoManual, retorno, situacao, tagsPartidas } from './apoio';

// fluxos operacionais no notebook 1366 × 768; a mesma lógica vale nos outros tamanhos, que têm teste de responsividade
test.beforeEach(async ({ page }) => {
  await abrirComRelogio(page);
});

test('abre em automático com a P-101 rodando e a P-102 em reserva', async ({ page }) => {
  await expect(page.getByRole('radio', { name: 'Automático' })).toBeChecked();
  await expect(page.getByRole('banner')).toContainText('Normal');
  await expect(page.getByRole('banner')).toContainText('1 de 2');
  await expect(situacao(page, 'P-101')).toHaveText('Rodando');
  await expect(situacao(page, 'P-102')).toHaveText('Parada');
  await expect(leitura(page, 'FT-120')).toHaveText(/^85\s*m³\/h$/);
  await expect(diagrama(page)).toHaveAccessibleName(/P-101 \(principal\): rodando/);
});

test('no automático, partir e parar são recusados com o motivo', async ({ page }) => {
  const partir = botao(page, 'Partir P-102');
  await expect(partir).toHaveAttribute('aria-disabled', 'true');
  // o botão bloqueado continua clicável de propósito: o clique é que gera a recusa explicada
  await partir.click({ force: true });
  await expect(retorno(page, 'P-102')).toContainText('Comando recusado');
  await expect(situacao(page, 'P-102')).toHaveText('Parada');
});

test('parada: rodando, depois desacelerando e só então parada, com a vazão caindo junto com o rotor', async ({ page }) => {
  await modoManual(page);
  await botao(page, 'Parar P-101').click();
  await expect(retorno(page, 'P-101')).toContainText('Comando aceito');

  await avancar(page, 2);
  await expect(situacao(page, 'P-101')).toHaveText('Desacelerando');
  await expect(diagrama(page)).toHaveAccessibleName(/P-101 \(principal\): desacelerando/);
  const vazaoNoInicio = Number((await leitura(page, 'FT-120').textContent())?.match(/\d+/)?.[0]);
  expect(vazaoNoInicio).toBeGreaterThan(0);

  // a vazão já arredonda para zero, mas o rotor ainda gira: continua desacelerando
  await avancar(page, 12);
  await expect(leitura(page, 'FT-120')).toHaveText(/^0\s*m³\/h$/);
  await expect(situacao(page, 'P-101')).toHaveText('Desacelerando');

  await avancar(page, 6);
  await expect(situacao(page, 'P-101')).toHaveText('Parada');
  await expect(leitura(page, 'PT-120')).toHaveText(/^0,9\s*bar$/);
});

test('intertravamento: a P-102 só parte quando a P-101 zera a rotação', async ({ page }) => {
  await modoManual(page);
  await botao(page, 'Parar P-101').click();
  await avancar(page, 1);

  const partirP102 = botao(page, 'Partir P-102');
  await expect(situacao(page, 'P-101')).toHaveText('Desacelerando');
  await expect(partirP102).toHaveAttribute('aria-disabled', 'true');
  await expect(faceplate(page, 'P-102')).toContainText('ainda está desacelerando');

  await partirP102.click({ force: true });
  await expect(retorno(page, 'P-102')).toContainText('Comando recusado');
  await expect(retorno(page, 'P-102')).toContainText('Aguarde a rotação chegar a zero');
  await expect(situacao(page, 'P-102')).toHaveText('Parada');
  expect(await tagsPartidas(retorno(page, 'P-102'))).toBe(0);

  // ainda girando a 14 s: a recusa continua
  await avancar(page, 13);
  await expect(situacao(page, 'P-101')).toHaveText('Desacelerando');
  await expect(partirP102).toHaveAttribute('aria-disabled', 'true');

  await avancar(page, 6);
  await expect(situacao(page, 'P-101')).toHaveText('Parada');
  await expect(partirP102).not.toHaveAttribute('aria-disabled', 'true');
  await partirP102.click();
  await expect(retorno(page, 'P-102')).toContainText('Comando aceito');

  await avancar(page, 8);
  await expect(situacao(page, 'P-102')).toHaveText('Rodando');
  await expect(leitura(page, 'FT-120')).toHaveText(/^8[45]\s*m³\/h$/);
});

test('intertravamento com a P-101 rodando: recusa e diz qual bomba parar', async ({ page }) => {
  await modoManual(page);
  await botao(page, 'Partir P-102').click({ force: true });
  await expect(retorno(page, 'P-102')).toContainText('Pare a P-101');
  await expect(situacao(page, 'P-101')).toHaveText('Rodando');
});

test('FCV-120: a solicitada muda na hora e a efetiva acompanha no curso do atuador', async ({ page }) => {
  const controle = page.getByRole('slider', { name: 'Solicitada' });
  await controle.focus();
  for (let i = 0; i < 45; i++) await controle.press('ArrowLeft');

  await expect(page.locator('output[for="abertura-solicitada"]')).toHaveText(/^30\s*%$/);
  await expect(leitura(page, 'FCV-120')).toHaveText(/^75\s*%$/);

  // no meio do curso a efetiva fica entre a abertura antiga e a pedida; o valor exato depende do instante em que a
  // tela recebeu o último retrato (5 Hz), então o teste não fixa um número intermediário
  await avancar(page, 2);
  const noMeio = Number((await leitura(page, 'FCV-120').textContent())?.match(/\d+/)?.[0]);
  expect(noMeio).toBeGreaterThan(30);
  expect(noMeio).toBeLessThan(75);
  await avancar(page, 4);
  await expect(leitura(page, 'FCV-120')).toHaveText(/^30\s*%$/);
  const vazao = Number((await leitura(page, 'FT-120').textContent())?.match(/\d+/)?.[0]);
  expect(vazao).toBeLessThan(85);
  expect(vazao).toBeGreaterThan(0);
});

test('vazão nula: a válvula fechada com bomba rodando aparece como condição não recomendada', async ({ page }) => {
  const controle = page.getByRole('slider', { name: 'Solicitada' });
  await controle.focus();
  await controle.press('Home');
  await avancar(page, 9);

  const regiaoDiagrama = page.getByRole('region', { name: 'Diagrama de processo' });
  await expect(regiaoDiagrama.getByRole('status')).toContainText('Vazão nula');
  await expect(regiaoDiagrama.getByRole('status')).toContainText('não recomendada');
  await expect(leitura(page, 'FT-120')).toHaveText(/^0\s*m³\/h$/);
  await expect(leitura(page, 'PT-120')).toHaveText(/^6,[01]\s*bar$/);

  await controle.press('End');
  await avancar(page, 12);
  await expect(regiaoDiagrama.getByRole('status')).toHaveText('');
});

test('teclado: Enter num equipamento do diagrama leva o foco à seção dele', async ({ page }) => {
  await page.getByRole('button', { name: /^P-102, conjunto motobomba/ }).press('Enter');
  await expect(faceplate(page, 'P-102')).toBeFocused();

  await page.getByRole('button', { name: /^TK-100, reservatório/ }).press('Enter');
  await expect(page.getByRole('region', { name: 'Indicadores de processo' })).toBeFocused();
});
