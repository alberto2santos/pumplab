import { useSyncExternalStore } from 'react';

// acompanha uma media query; serve para trocar o desenho do diagrama sem manter os dois na página
export function useMidia(consulta: string): boolean {
  return useSyncExternalStore(
    (avisar) => {
      const midia = window.matchMedia(consulta);
      midia.addEventListener('change', avisar);
      return () => midia.removeEventListener('change', avisar);
    },
    () => window.matchMedia(consulta).matches,
  );
}
