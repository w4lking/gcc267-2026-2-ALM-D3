import { montarQuery, requisicaoApi } from '../api/cliente';
import type {
  Frequencia,
  FrequenciaAluno,
  FrequenciaMonitor,
  RegistrarFrequenciaPayload,
} from '../tipos';

export function registrarFrequencia(
  dados: RegistrarFrequenciaPayload,
): Promise<Frequencia> {
  return requisicaoApi<Frequencia>('/frequencias', {
    method: 'POST',
    body: dados,
  });
}

export function listarMinhasFrequencias(): Promise<FrequenciaAluno[]> {
  return requisicaoApi<FrequenciaAluno[]>('/frequencias');
}

export function listarFrequenciasDaOferta(
  ofertaId: number,
): Promise<FrequenciaMonitor[]> {
  return requisicaoApi<FrequenciaMonitor[]>(
    `/frequencias${montarQuery({ ofertaId })}`,
  );
}

export function listarFrequenciasDaSessao(
  sessaoId: number,
): Promise<FrequenciaMonitor[]> {
  return requisicaoApi<FrequenciaMonitor[]>(
    `/frequencias${montarQuery({ sessaoId })}`,
  );
}
