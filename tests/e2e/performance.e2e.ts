import { expect, test } from '@playwright/test';

test('mantém o carregamento inicial até 256 KiB e adia o gerador de PDF', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('img', { name: /^Diagrama de processo/ }).waitFor();

  const metricas = await page.evaluate(() => {
    const navegacao = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
    const recursos = performance.getEntriesByType('resource');
    return {
      bytesTransferidos:
        (navegacao?.transferSize ?? 0) +
        recursos.reduce((total, recurso) => total + (recurso as PerformanceResourceTiming).transferSize, 0),
      urls: recursos.map((recurso) => recurso.name),
    };
  });

  expect(metricas.bytesTransferidos).toBeGreaterThan(0);
  expect(metricas.bytesTransferidos).toBeLessThanOrEqual(256 * 1024);
  expect(metricas.urls.some((url) => /gerarRelatorioPdf|html2canvas/.test(url))).toBe(false);
});
