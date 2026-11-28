interface EstadoErroProps {
  mensagem: string;
  aoTentarNovamente?: () => void;
}

export function EstadoErro({ mensagem, aoTentarNovamente }: EstadoErroProps) {
  return (
    <div className="alerta alerta-erro" role="alert">
      <div>
        <strong>Não foi possível concluir a operação:</strong> {mensagem}
      </div>
      {aoTentarNovamente && (
        <button
          type="button"
          className="btn btn-secundario btn-pequeno"
          onClick={aoTentarNovamente}
        >
          Tentar novamente
        </button>
      )}
    </div>
  );
}
