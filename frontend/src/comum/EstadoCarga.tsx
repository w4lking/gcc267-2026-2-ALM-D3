interface EstadoCargaProps {
  mensagem?: string;
}

export function EstadoCarga({ mensagem = 'Carregando informações...' }: EstadoCargaProps) {
  return (
    <div className="estado-box" role="status" aria-live="polite">
      <strong>Aguarde</strong>
      <span>{mensagem}</span>
    </div>
  );
}
