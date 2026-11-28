export class ErroHttp extends Error {
  status: number;
  codigo: string;
  mensagem: string;

  constructor(status: number, codigo: string, mensagem: string) {
    super(mensagem);
    this.name = 'ErroHttp';
    this.status = status;
    this.codigo = codigo;
    this.mensagem = mensagem;
  }
}

const MENSAGENS_PADRAO: Record<string, string> = {
  CONEXAO_INDISPONIVEL:
    'Não foi possível conectar ao servidor da API. Verifique se o backend está em execução.',
  USUARIO_INVALIDO:
    'O usuário selecionado não existe mais no servidor. Escolha um usuário novamente.',
  IDENTIFICACAO_OBRIGATORIA:
    'Selecione um usuário para acessar esta funcionalidade.',
  PAPEL_NAO_PERMITIDO:
    'Seu papel atual não tem permissão para realizar esta operação.',
  ACESSO_NEGADO:
    'Você não tem permissão para acessar ou alterar este recurso.',
  OFERTA_NAO_ENCONTRADA: 'Oferta não encontrada.',
  SESSAO_NAO_ENCONTRADA: 'Sessão não encontrada.',
  AGENDAMENTO_NAO_ENCONTRADO: 'Agendamento não encontrado.',
  USUARIO_NAO_ENCONTRADO: 'Usuário não encontrado.',
  EMAIL_JA_CADASTRADO: 'Já existe um usuário com este e-mail.',
  PERIODO_SEM_SESSOES:
    'O período e os horários informados não geram nenhuma sessão.',
  OFERTA_ENCERRADA: 'Oferta encerrada não pode ser alterada.',
  SESSAO_NAO_CANCELAVEL:
    'Só é possível cancelar sessões previstas que ainda não começaram.',
  SESSAO_SEM_VAGAS: 'Não há mais vagas nesta sessão.',
  AGENDAMENTO_DUPLICADO: 'Você já está agendado nesta sessão.',
  SESSAO_INDISPONIVEL: 'Sessão cancelada, encerrada ou já iniciada.',
  AGENDAMENTO_NAO_CANCELAVEL:
    'Só é possível cancelar antes do início da sessão.',
  SESSAO_NAO_INICIADA:
    'A frequência só pode ser registrada depois do início da sessão.',
  FREQUENCIA_JA_REGISTRADA: 'Frequência já registrada para este aluno.',
  AGENDAMENTO_NAO_ATIVO: 'Agendamento cancelado não recebe frequência.',
};

export function extrairMensagemErro(
  erro: unknown,
  sobrescritas?: Record<string, string>,
): string {
  if (erro instanceof ErroHttp) {
    if (sobrescritas && sobrescritas[erro.codigo]) {
      return sobrescritas[erro.codigo];
    }
    if (erro.codigo === 'DADOS_INVALIDOS' || erro.codigo === 'VAGAS_INSUFICIENTES') {
      return erro.mensagem;
    }
    return MENSAGENS_PADRAO[erro.codigo] ?? erro.mensagem;
  }
  if (erro instanceof Error && erro.message) {
    return erro.message;
  }
  return 'Ocorreu um erro inesperado. Tente novamente.';
}
