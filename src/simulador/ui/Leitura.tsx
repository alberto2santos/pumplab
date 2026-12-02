interface Props {
  tag: string;
  descricao: string;
  // abreviação de faceplate para colunas estreitas; o leitor de tela continua recebendo a descrição inteira
  descricaoCurta?: string;
  valor: string;
  unidade: string;
  destaque?: boolean;
}

// Faceplate aberto: tag primeiro, leitura de precisão abaixo e unidade alinhada à base do valor.
export default function Leitura({ tag, descricao, descricaoCurta, valor, unidade, destaque = false }: Props) {
  return (
    <div className="min-w-0 border-t border-borda pt-2">
      <dt className="flex items-baseline gap-1.5 text-[13px] text-texto-2">
        <span className="tag shrink-0">{tag}</span>
        {descricaoCurta ? (
          <>
            <span aria-hidden="true">{descricaoCurta}</span>
            <span className="sr-only">{descricao}</span>
          </>
        ) : (
          <span className="truncate">{descricao}</span>
        )}
      </dt>
      <dd className={`mt-1 font-mono font-medium tabular-nums tracking-tight ${destaque ? 'text-[27px] leading-8' : 'text-xl leading-7 amplo:text-2xl amplo:leading-8'}`}>
        {valor}
        <span className="unidade ml-1">{unidade}</span>
      </dd>
    </div>
  );
}
