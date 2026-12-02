import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

type JanelaComPrimeiroTema = Window & { temaNoPrimeiroQuadro?: string };

async function aguardarPagina(page: Page, caminho: string) {
  await page.goto(caminho);
  if (caminho === '/') {
    await page.getByRole('img', { name: /^Diagrama de processo/ }).waitFor();
  } else {
    await page.getByRole('heading', { name: 'Guia do PumpLab' }).waitFor();
  }
}

test('usa o tema do sistema antes do primeiro quadro nas duas páginas', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.addInitScript(() => {
    requestAnimationFrame(() => {
      (window as JanelaComPrimeiroTema).temaNoPrimeiroQuadro = document.documentElement.dataset.theme ?? 'ausente';
    });
  });

  for (const caminho of ['/', '/guia']) {
    const resposta = await page.request.get(caminho);
    const html = await resposta.text();
    const inicioTema = html.indexOf("const chave = 'pumplab:tema';");
    const inicioEstilos = html.indexOf('rel="stylesheet"');
    expect(inicioTema).toBeGreaterThan(-1);
    expect(inicioTema).toBeLessThan(inicioEstilos);

    await aguardarPagina(page, caminho);
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'escuro');
    expect(await page.evaluate(() => (window as JanelaComPrimeiroTema).temaNoPrimeiroQuadro)).toBe('escuro');
  }
});

test('persiste a escolha manual e compartilha entre supervisório e guia', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await aguardarPagina(page, '/');

  const ativarEscuro = page.getByRole('button', { name: 'Ativar tema escuro' });
  await ativarEscuro.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'escuro');
  await expect(page.getByRole('button', { name: 'Ativar tema claro' })).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(() => page.evaluate(() => localStorage.getItem('pumplab:tema'))).toBe('escuro');

  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'escuro');
  await aguardarPagina(page, '/guia');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'escuro');

  const ativarClaro = page.getByRole('button', { name: 'Ativar tema claro' });
  await ativarClaro.focus();
  await page.keyboard.press('Space');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'claro');
  await expect.poll(() => page.evaluate(() => localStorage.getItem('pumplab:tema'))).toBe('claro');

  await aguardarPagina(page, '/');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'claro');
});

test('axe não encontra violações nos dois temas do supervisório e do guia', async ({ page }) => {
  for (const tema of ['claro', 'escuro'] as const) {
    await aguardarPagina(page, '/');
    await page.evaluate((preferencia) => localStorage.setItem('pumplab:tema', preferencia), tema);
    await page.reload();
    await page.getByRole('img', { name: /^Diagrama de processo/ }).waitFor();

    for (const caminho of ['/', '/guia']) {
      if (caminho !== '/') await aguardarPagina(page, caminho);
      const resultado = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
        .analyze();
      const detalhes = resultado.violations.map(({ id, impact, description, nodes }) => ({
        id,
        impact,
        description,
        elementos: nodes.map(({ target, failureSummary }) => ({ target, failureSummary })),
      }));
      expect(detalhes, `${tema} ${caminho}: ${JSON.stringify(detalhes, null, 2)}`).toEqual([]);
    }
  }
});

test('o tema mantém contraste instrumental e controles visíveis', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await aguardarPagina(page, '/');

  const cores = await page.evaluate(() => {
    const linhaProcesso = document.querySelector('svg[role="img"] .stroke-processo');
    return {
      fundo: getComputedStyle(document.body).backgroundColor,
      texto: getComputedStyle(document.body).color,
      processo: linhaProcesso ? getComputedStyle(linhaProcesso).stroke : '',
    };
  });
  expect(cores.fundo).not.toBe('rgba(0, 0, 0, 0)');
  expect(cores.texto).not.toBe(cores.fundo);
  expect(cores.processo).not.toBe('');
  expect(cores.processo).not.toBe(cores.fundo);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await expect(page.getByRole('button', { name: 'Ativar tema claro' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Experimentar uma falha' })).toBeVisible();

  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#171f1d');
  await aguardarPagina(page, '/guia');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await expect(page.getByRole('button', { name: 'Ativar tema claro' })).toBeVisible();
});
