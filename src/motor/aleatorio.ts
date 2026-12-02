// semente fixa: a mesma sequência de ruído a cada carregamento e em todo teste que a usar
export const SEMENTE_RUIDO = 120;

// mulberry32: pequeno e com semente; Math.random não deixaria repetir uma execução
export function criarGeradorRuido(semente: number): () => number {
  let s = semente >>> 0;

  const uniforme = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  // Box-Muller: dois sorteios uniformes viram um valor da normal padrão; 1 − u evita log(0)
  return () => Math.sqrt(-2 * Math.log(1 - uniforme())) * Math.cos(2 * Math.PI * uniforme());
}
