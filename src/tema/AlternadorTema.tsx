import { useEffect, useState } from 'react';
import { aplicarTema, CHAVE_TEMA, EVENTO_TEMA, obterTemaAtual, obterTemaPreferido } from './tema';

export default function AlternadorTema() {
  const [tema, setTema] = useState(obterTemaAtual);
  const [avisoPersistencia, setAvisoPersistencia] = useState(false);

  useEffect(() => {
    const sincronizar = () => setTema(obterTemaAtual());
    const sincronizarArmazenamento = (evento: StorageEvent) => {
      if (evento.key !== CHAVE_TEMA && evento.key !== null) return;
      aplicarTema(obterTemaPreferido());
      sincronizar();
    };

    window.addEventListener(EVENTO_TEMA, sincronizar);
    window.addEventListener('storage', sincronizarArmazenamento);
    return () => {
      window.removeEventListener(EVENTO_TEMA, sincronizar);
      window.removeEventListener('storage', sincronizarArmazenamento);
    };
  }, []);

  function alternar() {
    const proximo = tema === 'claro' ? 'escuro' : 'claro';
    const persistido = aplicarTema(proximo, true);
    setTema(proximo);
    setAvisoPersistencia(!persistido);
  }

  return (
    <>
      <button
        type="button"
        data-theme-toggle
        aria-label={`Ativar tema ${tema === 'claro' ? 'escuro' : 'claro'}`}
        aria-pressed={tema === 'escuro'}
        onClick={alternar}
        className="inline-flex h-11 w-11 shrink-0 items-center justify-center border border-borda-forte text-texto-2 hover:border-acento hover:text-texto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-acento"
      >
        <svg data-theme-icon="escuro" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M20.2 15.1A8.4 8.4 0 0 1 8.9 3.8 8.5 8.5 0 1 0 20.2 15.1Z" />
        </svg>
        <svg data-theme-icon="claro" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" />
        </svg>
      </button>
      <span role="status" className="sr-only">
        {avisoPersistencia ? 'Tema alterado, mas não foi possível salvar a preferência neste navegador.' : ''}
      </span>
    </>
  );
}
