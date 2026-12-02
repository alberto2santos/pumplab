import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test('axe-core não detecta violações WCAG 2.1 A/AA no supervisório', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('img', { name: /^Diagrama de processo/ }).waitFor();

  const resultado = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();

  const detalhes = resultado.violations.map(({ id, impact, description, nodes }) => ({
    id,
    impact,
    description,
    elementos: nodes.map(({ target, failureSummary }) => ({ target, failureSummary })),
  }));
  expect(detalhes, JSON.stringify(detalhes, null, 2)).toEqual([]);
});

test('o atalho inicial transfere o foco para o supervisório', async ({ page }) => {
  await page.goto('/');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Pular para o supervisório' })).toBeFocused();

  await page.keyboard.press('Enter');
  await expect(page.locator('#supervisorio')).toBeFocused();
  await expect(page).toHaveURL(/#supervisorio$/);
});

test('as abas de instrumentação podem ser percorridas pelo teclado', async ({ page }) => {
  await page.goto('/');
  const tendencias = page.getByRole('tab', { name: /Tendências/ });
  await tendencias.focus();
  await tendencias.press('ArrowRight');

  const alarmes = page.getByRole('tab', { name: /Alarmes/ });
  await expect(alarmes).toBeFocused();
  await expect(alarmes).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('tabpanel', { name: 'Alarmes' })).toBeVisible();
});

test('o link do guia navega na mesma aba e o voltar retorna ao supervisório', async ({ page }) => {
  await page.goto('/');
  const guia = page.getByRole('link', { name: 'Guia do Simulador' });
  await expect(guia).toHaveAttribute('href', '/guia');
  await expect(guia).not.toHaveAttribute('target');
  await expect(guia).not.toHaveAttribute('rel');

  await Promise.all([page.waitForURL(/\/guia$/), guia.click()]);
  await expect(page.getByRole('heading', { level: 1, name: 'Guia do PumpLab' })).toBeVisible();
  expect(page.context().pages()).toHaveLength(1);

  await page.goBack();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('img', { name: /^Diagrama de processo/ })).toBeVisible();
});

test('a URL /guia abre e atualiza o HTML independente com seus assets', async ({ page }) => {
  const resposta = await page.goto('/guia');
  expect(resposta?.status()).toBe(200);
  await expect(page).toHaveURL(/\/guia$/);
  await expect(page).toHaveTitle(/Guia do PumpLab/);
  await expect(page.getByRole('heading', { level: 1, name: 'Guia do PumpLab' })).toBeVisible();
  await expect(page.locator('#raiz')).toHaveCount(0);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    'href',
    'https://pumplab.vercel.app/guia',
  );
  await expect(page.locator('meta[property="og:url"]')).toHaveAttribute(
    'content',
    'https://pumplab.vercel.app/guia',
  );

  const folha = await page.locator('link[rel="stylesheet"]').getAttribute('href');
  if (!folha) throw new Error('A página do guia precisa carregar sua folha de estilos.');
  expect((await page.request.get(folha)).status()).toBe(200);
  expect((await page.request.get('/fontes/barlow-semi-condensed-400-latin.woff2')).status()).toBe(200);
  expect(await page.evaluate(async () => {
    await document.fonts.load('400 16px "Barlow Semi Condensed"');
    return document.fonts.check('400 16px "Barlow Semi Condensed"');
  })).toBe(true);
  expect((await page.request.get('/favicon.ico')).status()).toBe(200);
  expect((await page.request.get('/og-pumplab.png')).status()).toBe(200);
  expect(await page.evaluate(async () => {
    const imagem = new Image();
    imagem.src = '/og-pumplab.png';
    await imagem.decode();
    return [imagem.naturalWidth, imagem.naturalHeight];
  })).toEqual([1200, 630]);

  const recarga = await page.reload();
  expect(recarga?.status()).toBe(200);
  await expect(page).toHaveURL(/\/guia$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Guia do PumpLab' })).toBeVisible();
});

test('o guia técnico mantém leitura acessível sem React', async ({ page }) => {
  await page.goto('/guia');
  await expect(page).toHaveTitle(/Guia do PumpLab/);
  await expect(page.getByRole('heading', { level: 1, name: 'Guia do PumpLab' })).toBeVisible();
  await expect(page.locator('main section')).toHaveCount(6);

  const resultado = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();

  const detalhes = resultado.violations.map(({ id, impact, description, nodes }) => ({
    id,
    impact,
    description,
    elementos: nodes.map(({ target, failureSummary }) => ({ target, failureSummary })),
  }));
  expect(detalhes, JSON.stringify(detalhes, null, 2)).toEqual([]);
});

test('Analytics e Speed Insights iniciam uma vez por página sem erros no navegador', async ({ page }) => {
  const erros: string[] = [];
  page.on('console', (mensagem) => {
    if (mensagem.type() === 'error') erros.push(mensagem.text());
  });
  page.on('pageerror', (erro) => erros.push(erro.message));
  await page.route('**/_vercel/insights/script.js', (rota) =>
    rota.fulfill({
      status: 200,
      contentType: 'application/javascript',
      body: 'window.va = function () {};',
    }),
  );
  await page.route('**/_vercel/speed-insights/script.js', (rota) =>
    rota.fulfill({
      status: 200,
      contentType: 'application/javascript',
      body: 'window.si = function () {};',
    }),
  );

  const respostaSupervisorio = await page.goto('/');
  expect(respostaSupervisorio?.status()).toBe(200);
  await expect(page.getByRole('img', { name: /^Diagrama de processo/ })).toBeVisible();
  const analyticsSupervisorio = page.locator('head script[data-sdkn="@vercel/analytics/react"]');
  const speedInsightsSupervisorio = page.locator('head script[data-sdkn="@vercel/speed-insights/react"]');
  await expect(analyticsSupervisorio).toHaveCount(1);
  await expect(speedInsightsSupervisorio).toHaveCount(1);

  const respostaGuia = await page.goto('/guia');
  expect(respostaGuia?.status()).toBe(200);
  await expect(page.getByRole('heading', { level: 1, name: 'Guia do PumpLab' })).toBeVisible();
  await expect(page.locator('#raiz')).toHaveCount(0);
  await expect(page.locator('head script[data-sdkn="@vercel/analytics"]')).toHaveCount(1);
  await expect(page.locator('head script[data-sdkn="@vercel/speed-insights"]')).toHaveCount(1);
  expect(erros).toEqual([]);
});
