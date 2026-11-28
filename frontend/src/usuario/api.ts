import { montarQuery, requisicaoApi } from '../api/cliente';
import type {
  CriarUsuarioPayload,
  LoginPayload,
  Papel,
  SessaoAutenticada,
  Usuario,
} from '../tipos';

export function entrar(dados: LoginPayload): Promise<SessaoAutenticada> {
  return requisicaoApi<SessaoAutenticada>('/auth/login', {
    method: 'POST',
    body: dados,
    ignorarUsuario: true,
  });
}

// Cadastro já devolve a sessão: o usuário entra direto.
export function criarUsuario(dados: CriarUsuarioPayload): Promise<SessaoAutenticada> {
  return requisicaoApi<SessaoAutenticada>('/usuarios', {
    method: 'POST',
    body: dados,
    ignorarUsuario: true,
  });
}

export function buscarUsuarioAtual(): Promise<Usuario> {
  return requisicaoApi<Usuario>('/auth/eu');
}

export function listarUsuarios(papel?: Papel): Promise<Usuario[]> {
  return requisicaoApi<Usuario[]>(`/usuarios${montarQuery({ papel })}`);
}

export function buscarUsuario(id: number): Promise<Usuario> {
  return requisicaoApi<Usuario>(`/usuarios/${id}`);
}
