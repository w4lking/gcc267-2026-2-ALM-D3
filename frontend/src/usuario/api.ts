import { montarQuery, requisicaoApi } from '../api/cliente';
import type { CriarUsuarioPayload, Papel, Usuario } from '../tipos';

export function listarUsuarios(papel?: Papel): Promise<Usuario[]> {
  return requisicaoApi<Usuario[]>(`/usuarios${montarQuery({ papel })}`, {
    ignorarUsuario: true,
  });
}

export function buscarUsuario(id: number): Promise<Usuario> {
  return requisicaoApi<Usuario>(`/usuarios/${id}`, { ignorarUsuario: true });
}

export function criarUsuario(dados: CriarUsuarioPayload): Promise<Usuario> {
  return requisicaoApi<Usuario>('/usuarios', {
    method: 'POST',
    body: dados,
    ignorarUsuario: true,
  });
}
