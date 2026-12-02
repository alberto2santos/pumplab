// tags como P-102, FCV-120 ou TK-100 no meio de uma frase
const TAG = /\b[A-Z]{1,4}-\d{2,4}\b/g;

// as mensagens do motor são texto corrido; aqui cada tag vira um bloco que nunca quebra no hífen
export default function TextoComTags({ texto }: { texto: string }) {
  const partes: (string | { tag: string })[] = [];
  let inicio = 0;
  for (const achado of texto.matchAll(TAG)) {
    const posicao = achado.index;
    partes.push(texto.slice(inicio, posicao), { tag: achado[0] });
    inicio = posicao + achado[0].length;
  }
  partes.push(texto.slice(inicio));

  return (
    <>
      {partes.map((parte, i) =>
        typeof parte === 'string' ? (
          parte
        ) : (
          <span key={i} className="whitespace-nowrap">
            {parte.tag}
          </span>
        ),
      )}
    </>
  );
}
