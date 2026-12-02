import { inject } from '@vercel/analytics';
import { injectSpeedInsights } from '@vercel/speed-insights';
import { aplicarTema, CHAVE_TEMA, EVENTO_TEMA, obterTemaAtual, obterTemaPreferido } from './tema';

inject();
injectSpeedInsights();

const botao = document.querySelector<HTMLButtonElement>('[data-theme-toggle]');
if (!botao) throw new Error('Controle de tema do guia não encontrado.');

const status = document.querySelector<HTMLElement>('[data-theme-status]');

function atualizarControle() {
  const tema = obterTemaAtual();
  botao?.setAttribute('aria-label', `Ativar tema ${tema === 'claro' ? 'escuro' : 'claro'}`);
  botao?.setAttribute('aria-pressed', String(tema === 'escuro'));
}

botao.addEventListener('click', () => {
  const proximo = obterTemaAtual() === 'claro' ? 'escuro' : 'claro';
  const persistido = aplicarTema(proximo, true);
  atualizarControle();
  if (status) {
    status.textContent = persistido
      ? ''
      : 'Tema alterado, mas não foi possível salvar a preferência neste navegador.';
  }
});

window.addEventListener(EVENTO_TEMA, atualizarControle);
window.addEventListener('storage', (evento: StorageEvent) => {
  if (evento.key !== CHAVE_TEMA && evento.key !== null) return;
  aplicarTema(obterTemaPreferido());
  atualizarControle();
});

atualizarControle();
