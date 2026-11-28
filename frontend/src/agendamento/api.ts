import { montarQuery, requisicaoApi } from '../api/cliente';
import type {
  Agendamento,
  AgendamentoAluno,
  AgendamentoSessaoMonitor,
} from '../tipos';

export function agendarSessao(sessaoId: number): Promise<Agendamento> {
  return requisicaoApi<Agendamento>('/agendamentos', {
    method: 'POST',
    body: { sessaoId },
  });
}

export function listarMeusAgendamentos(): Promise<AgendamentoAluno[]> {
  return requisicaoApi<AgendamentoAluno[]>('/agendamentos');
}

export function listarAgendamentosDaSessao(
  sessaoId: number,
): Promise<AgendamentoSessaoMonitor[]> {
  return requisicaoApi<AgendamentoSessaoMonitor[]>(
    `/agendamentos${montarQuery({ sessaoId })}`,
  );
}

export function cancelarAgendamento(id: number): Promise<Agendamento> {
  return requisicaoApi<Agendamento>(`/agendamentos/${id}/cancelar`, {
    method: 'PATCH',
  });
}
