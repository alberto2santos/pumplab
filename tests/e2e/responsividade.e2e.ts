import { expect, test } from '@playwright/test';
import { abrirComRelogio, diagrama } from './apoio';

// roda nos três projetos (1920, 1366 e 390); compara ordem e encaixe, nunca posição exata em pixel
const ehCelular = (nomeProjeto: string) => nomeProjeto === 'celular-390';

test.beforeEach(async ({ page }) => {
  await abrirComRelogio(page);
});

test('nada estoura a largura da tela', async ({ page }) => {
  const { larguraDocumento, larguraJanela } = await page.evaluate(() => ({
    larguraDocumento: document.documentElement.scrollWidth,
    larguraJanela: window.innerWidth,
  }));
  expect(larguraDocumento).toBeLessThanOrEqual(larguraJanela);
});

test('a top bar é o único acesso ao guia e o footer oferece contatos acessíveis', async ({ page }) => {
  const guia = page.getByRole('link', { name: /Guia do Simulador/ });
  await expect(guia).toHaveCount(1);
  await expect(page.locator('img[src="/logo.svg"]')).toHaveAttribute('width', '32');
  const [marca, caixaGuia] = await Promise.all([page.locator('header h1').boundingBox(), guia.boundingBox()]);
  if (!marca || !caixaGuia) throw new Error('Marca e acesso ao guia precisam estar visíveis.');
  expect(marca.x + marca.width).toBeLessThanOrEqual(caixaGuia.x);
  const controles = await page.locator('header h1, header a[href="/guia"], header [data-theme-toggle], header a[href="#limitacoes"]').evaluateAll(
    (elementos) => elementos.map((elemento) => {
      const { x, y, width, height } = elemento.getBoundingClientRect();
      return { x, y, right: x + width, bottom: y + height };
    }),
  );
  for (let i = 0; i < controles.length; i += 1) {
    for (let j = i + 1; j < controles.length; j += 1) {
      const a = controles[i];
      const b = controles[j];
      const sobrepoe = a.x < b.right && a.right > b.x && a.y < b.bottom && a.bottom > b.y;
      expect(sobrepoe, `Controles do top bar sobrepostos: ${i} e ${j}`).toBe(false);
    }
  }

  const github = page.getByRole('link', { name: 'GitHub de Alberto Luiz (abre em nova aba)' });
  await expect(github).toHaveAttribute('href', 'https://github.com/alberto2santos');
  await expect(github).toHaveAttribute('target', '_blank');
  await expect(github).toHaveAttribute('rel', 'noopener noreferrer');
  await expect(page.getByRole('link', { name: 'Enviar e-mail para Alberto Luiz' })).toHaveAttribute(
    'href',
    'mailto:alberto.dos.santos93@gmail.com',
  );
});

test('o diagrama usa o desenho certo para a largura', async ({ page }, info) => {
  const caixa = await diagrama(page).getAttribute('viewBox');
  expect(caixa).toBe(ehCelular(info.project.name) ? '0 0 360 700' : '0 56 900 456');
});

test('as fontes locais da identidade PumpLab carregam nos pesos usados', async ({ page }) => {
  const carregadas = await page.evaluate(async () => {
    await document.fonts.ready;
    return [...document.fonts].filter((f) => f.status === 'loaded').map((f) => `${f.family.replace(/"/g, '')} ${f.weight}`);
  });
  expect(carregadas).toEqual(
    expect.arrayContaining([
      'Barlow Semi Condensed 400',
      'Barlow Semi Condensed 600',
      'Barlow Semi Condensed 700',
      'DM Mono 400',
      'DM Mono 500',
    ]),
  );
});

test('tendências, alarmes, diagnóstico e eventos aparecem no supervisório', async ({ page }) => {
  await expect(page.getByRole('tablist', { name: 'Tendências, alarmes, diagnóstico e eventos' })).toBeVisible();
  await expect(page.getByRole('tab', { name: /Tendências/ })).toBeVisible();
  await expect(page.getByRole('tab', { name: /Alarmes/ })).toBeVisible();
  await expect(page.getByRole('tab', { name: /Diagnóstico/ })).toBeVisible();
  await expect(page.getByRole('tab', { name: /Eventos/ })).toBeVisible();
  await expect(page.getByRole('banner')).toContainText('Alarmes ativos');
  await expect(page.locator('#raiz')).not.toContainText(/em desenvolvimento|próximas etapas|reservado/i);
});

test('a imagem de prévia é a nova, com 1200 × 630', async ({ page }) => {
  const meta = (propriedade: string) => page.locator(`meta[property="${propriedade}"]`).getAttribute('content');
  expect(await meta('og:image')).toMatch(/\/og-pumplab\.png$/);
  expect(await meta('og:image:width')).toBe('1200');
  expect(await meta('og:image:height')).toBe('630');
  expect(await page.locator('link[rel="canonical"]').getAttribute('href')).toBe('https://pumplab.vercel.app/');

  const tamanho = await page.evaluate(async () => {
    const imagem = new Image();
    imagem.src = '/og-pumplab.png';
    await imagem.decode();
    return [imagem.naturalWidth, imagem.naturalHeight];
  });
  expect(tamanho).toEqual([1200, 630]);

  const robots = await page.request.get(new URL('/robots.txt', page.url()).toString());
  expect(robots.ok()).toBe(true);
  expect(await robots.text()).toContain('Sitemap: https://pumplab.vercel.app/sitemap.xml');

  const sitemap = await page.request.get(new URL('/sitemap.xml', page.url()).toString());
  expect(sitemap.ok()).toBe(true);
  expect(await sitemap.text()).toContain('<loc>https://pumplab.vercel.app/</loc>');
  expect(await sitemap.text()).toContain('<loc>https://pumplab.vercel.app/guia</loc>');
  expect(await sitemap.text()).not.toContain('/guia.html');
});
