// área que ainda não tem conteúdo: diz o que vai aparecer ali, sem caixa tracejada nem peso visual
export default function EstadoVazio({ titulo, descricao }: { titulo: string; descricao: string }) {
  return (
    <div className="flex h-full min-h-24 flex-col items-center justify-center gap-1 px-4 py-4 text-center">
      <p className="text-sm text-texto-2">{titulo}</p>
      <p className="max-w-xs text-[13px] text-texto-3">{descricao}</p>
    </div>
  );
}
