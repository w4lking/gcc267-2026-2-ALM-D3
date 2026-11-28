interface ConfirmacaoInlineProps {
  mensagem: string;
  textoConfirmar: string;
  textoCancelar?: string;
  carregando?: boolean;
  aoConfirmar: () => void;
  aoCancelar: () => void;
}

export function ConfirmacaoInline({
  mensagem,
  textoConfirmar,
  textoCancelar = 'Voltar',
  carregando = false,
  aoConfirmar,
  aoCancelar,
}: ConfirmacaoInlineProps) {
  return (
    <div className="confirmacao-inline" role="region" aria-label="Confirmação de ação">
      <p className="confirmacao-inline-texto">{mensagem}</p>
      <div className="confirmacao-inline-acoes">
        <button
          type="button"
          className="btn btn-perigo btn-pequeno"
          disabled={carregando}
          onClick={aoConfirmar}
        >
          {carregando ? 'Processando...' : textoConfirmar}
        </button>
        <button
          type="button"
          className="btn btn-secundario btn-pequeno"
          disabled={carregando}
          onClick={aoCancelar}
        >
          {textoCancelar}
        </button>
      </div>
    </div>
  );
}
