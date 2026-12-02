import { defineConfig, devices } from '@playwright/test';

// testes de interface no navegador; os testes do motor continuam no Vitest (npm test)
export default defineConfig({
  testDir: 'tests/e2e',
  // extensão própria para o Vitest não tentar rodar estes arquivos
  testMatch: /.*\.e2e\.ts/,
  fullyParallel: true,
  workers: 4, // limita contenção entre simulações aceleradas no navegador
  reporter: [['list']],
  use: {
    baseURL: 'http://localhost:4173',
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'npm run build && npm run preview -- --port 4173 --strictPort',
    url: 'http://localhost:4173',
    // sempre um build novo: reaproveitar um servidor esquecido aberto testaria uma versão antiga sem avisar
    reuseExistingServer: false,
    timeout: 120_000,
  },
  projects: [
    {
      name: 'notebook-1366',
      testMatch: /(operacao|falhas|responsividade|desktop|etapa[56]|acessibilidade|performance|primeira-impressao|tema)\.e2e\.ts/,
      use: { ...devices['Desktop Chrome'], viewport: { width: 1366, height: 768 } },
    },
    {
      name: 'desktop-1920',
      testMatch: /(responsividade|desktop|acessibilidade|primeira-impressao|tema)\.e2e\.ts/,
      use: { ...devices['Desktop Chrome'], viewport: { width: 1920, height: 1080 } },
    },
    {
      name: 'celular-390',
      testMatch: /(responsividade|celular|acessibilidade|primeira-impressao|tema)\.e2e\.ts/,
      use: { ...devices['Desktop Chrome'], viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
    },
    {
      name: 'tablet-768',
      testMatch: /(responsividade|acessibilidade|tema)\.e2e\.ts/,
      use: { ...devices['Desktop Chrome'], viewport: { width: 768, height: 1024 } },
    },
    {
      name: 'laptop-1024',
      testMatch: /(responsividade|acessibilidade|tema)\.e2e\.ts/,
      use: { ...devices['Desktop Chrome'], viewport: { width: 1024, height: 768 } },
    },
  ],
});
