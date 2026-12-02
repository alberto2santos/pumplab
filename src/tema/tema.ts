export type Tema = 'claro' | 'escuro';

export const CHAVE_TEMA = 'pumplab:tema';
export const EVENTO_TEMA = 'pumplab:tema-alterado';

export function obterTemaAtual(): Tema {
  return document.documentElement.dataset.theme === 'escuro' ? 'escuro' : 'claro';
}

export function obterTemaPreferido(): Tema {
  try {
    const salvo = localStorage.getItem(CHAVE_TEMA);
    if (salvo === 'claro' || salvo === 'escuro') return salvo;
  } catch (erro) {
    console.warn('Não foi possível ler a preferência de tema salva.', erro);
  }

  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'escuro' : 'claro';
}

export function aplicarTema(tema: Tema, persistir = false): boolean {
  document.documentElement.dataset.theme = tema;
  const corBarra = tema === 'escuro' ? '#171f1d' : '#e9e6dc';
  document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')?.setAttribute('content', corBarra);

  let persistido = true;
  if (persistir) {
    try {
      localStorage.setItem(CHAVE_TEMA, tema);
    } catch (erro) {
      persistido = false;
      console.error('Não foi possível salvar a preferência de tema.', erro);
    }
  }

  window.dispatchEvent(new Event(EVENTO_TEMA));
  return persistido;
}
