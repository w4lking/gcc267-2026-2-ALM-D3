import { createContext, useContext } from 'react';
import type { SessaoAutenticada, Usuario } from '../tipos';

export interface ValorContextoUsuario {
  usuario: Usuario | null;
  avisoSessao: string | null;
  entrar: (sessao: SessaoAutenticada) => void;
  sair: () => void;
  limparAvisoSessao: () => void;
}

export const ContextoUsuario = createContext<ValorContextoUsuario | null>(null);

export function useUsuario(): ValorContextoUsuario {
  const ctx = useContext(ContextoUsuario);
  if (!ctx) {
    throw new Error('useUsuario deve ser usado dentro de ProvedorUsuario.');
  }
  return ctx;
}
