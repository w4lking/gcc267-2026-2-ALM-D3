export type Papel = 'ALUNO' | 'MONITOR';

export type DiaSemana = 'SEG' | 'TER' | 'QUA' | 'QUI' | 'SEX' | 'SAB';

export type StatusOferta = 'ABERTA' | 'ENCERRADA';

export type StatusSessao = 'PREVISTA' | 'CANCELADA';

export type StatusAgendamento = 'AGENDADO' | 'CANCELADO' | 'REALIZADO';

export interface Usuario {
  id: number;
  nome: string;
  email: string;
  papel: Papel;
}

export interface MonitorResumo {
  id: number;
  nome: string;
}

export interface AlunoResumo {
  id: number;
  nome: string;
  email: string;
}

export interface Horario {
  diaSemana: DiaSemana;
  horaInicio: string;
  horaFim: string;
}

export interface Sessao {
  id: number;
  ofertaId: number;
  inicio: string;
  fim: string;
  vagas: number;
  vagasDisponiveis: number;
  status: StatusSessao;
}

export interface Oferta {
  id: number;
  disciplina: string;
  codigoDisciplina: string;
  descricao: string | null;
  local: string;
  vagas: number;
  dataInicio: string;
  dataFim: string;
  status: StatusOferta;
  monitor: MonitorResumo;
  horarios: Horario[];
  proximaSessao: Sessao | null;
}

export interface OfertaCriada extends Omit<Oferta, 'proximaSessao'> {
  totalSessoes: number;
}

export interface AgendamentoResumoSessao {
  id: number;
  status: StatusAgendamento;
  aluno: AlunoResumo;
}

export interface SessaoDetalheDono extends Sessao {
  agendamentos: AgendamentoResumoSessao[];
}

export interface SessaoDetalheComum extends Sessao {
  agendados: string[];
}

export type SessaoDetalhe = SessaoDetalheDono | SessaoDetalheComum;

export interface FrequenciaResumo {
  presente: boolean;
  observacao: string | null;
  registradoEm: string;
}

export interface Agendamento {
  id: number;
  sessaoId: number;
  alunoId: number;
  status: StatusAgendamento;
  criadoEm: string;
}

export interface OfertaResumoAgendamento {
  id: number;
  disciplina: string;
  codigoDisciplina: string;
  local: string;
  monitor: MonitorResumo;
}

export interface AgendamentoAluno extends Agendamento {
  sessao: Sessao;
  oferta: OfertaResumoAgendamento;
  frequencia: FrequenciaResumo | null;
}

export interface AgendamentoSessaoMonitor extends Agendamento {
  aluno: AlunoResumo;
  frequencia: FrequenciaResumo | null;
}

export interface Frequencia {
  id: number;
  agendamentoId: number;
  presente: boolean;
  observacao: string | null;
  registradoEm: string;
}

export interface SessaoResumoFrequencia {
  id: number;
  inicio: string;
  fim: string;
  status: StatusSessao;
}

export interface FrequenciaAluno extends Frequencia {
  sessao: SessaoResumoFrequencia;
  oferta: OfertaResumoAgendamento;
}

export interface FrequenciaMonitor extends Frequencia {
  aluno: AlunoResumo;
  sessao: SessaoResumoFrequencia;
}

export interface ErroRespostaApi {
  erro: {
    codigo: string;
    mensagem: string;
  };
}

export interface CriarUsuarioPayload {
  nome: string;
  email: string;
  papel: Papel;
  senha: string;
}

export interface LoginPayload {
  email: string;
  senha: string;
}

// Resposta do login e do cadastro (ADR-0005).
export interface SessaoAutenticada {
  token: string;
  usuario: Usuario;
}

export interface CriarOfertaPayload {
  disciplina: string;
  codigoDisciplina: string;
  descricao?: string;
  local: string;
  vagas: number;
  dataInicio: string;
  dataFim: string;
  horarios: Horario[];
}

export interface AtualizarOfertaPayload {
  descricao?: string | null;
  local?: string;
  vagas?: number;
  status?: 'ENCERRADA';
}

export interface RegistrarFrequenciaPayload {
  agendamentoId: number;
  presente: boolean;
  observacao?: string;
}
