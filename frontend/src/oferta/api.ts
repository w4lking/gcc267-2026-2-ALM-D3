import { montarQuery, requisicaoApi } from '../api/cliente';
import type {
  AtualizarOfertaPayload,
  CriarOfertaPayload,
  Oferta,
  OfertaCriada,
  Sessao,
  SessaoDetalhe,
  StatusOferta,
} from '../tipos';

export interface FiltrosOferta {
  status?: StatusOferta;
  codigoDisciplina?: string;
  monitorId?: number;
}

export function listarOfertas(filtros: FiltrosOferta = {}): Promise<Oferta[]> {
  return requisicaoApi<Oferta[]>(
    `/ofertas${montarQuery({
      status: filtros.status,
      codigoDisciplina: filtros.codigoDisciplina,
      monitorId: filtros.monitorId,
    })}`,
  );
}

export function detalharOferta(id: number): Promise<Oferta> {
  return requisicaoApi<Oferta>(`/ofertas/${id}`);
}

export function listarSessoesDaOferta(id: number, desde?: string): Promise<Sessao[]> {
  return requisicaoApi<Sessao[]>(`/ofertas/${id}/sessoes${montarQuery({ desde })}`);
}

export function criarOferta(dados: CriarOfertaPayload): Promise<OfertaCriada> {
  return requisicaoApi<OfertaCriada>('/ofertas', {
    method: 'POST',
    body: dados,
  });
}

export function alterarOferta(
  id: number,
  dados: AtualizarOfertaPayload,
): Promise<Oferta> {
  return requisicaoApi<Oferta>(`/ofertas/${id}`, {
    method: 'PATCH',
    body: dados,
  });
}

export function detalharSessao(id: number): Promise<SessaoDetalhe> {
  return requisicaoApi<SessaoDetalhe>(`/sessoes/${id}`);
}

export function cancelarSessao(id: number): Promise<SessaoDetalhe> {
  return requisicaoApi<SessaoDetalhe>(`/sessoes/${id}/cancelar`, {
    method: 'PATCH',
  });
}
