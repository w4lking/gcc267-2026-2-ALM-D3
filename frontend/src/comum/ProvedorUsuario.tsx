import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CHAVE_USUARIO_STORAGE,
  registrarCallbackUsuarioInvalido,
} from '../api/cliente';
import type { Usuario } from '../tipos';
import { ContextoUsuario } from './contextoUsuario';

function lerUsuarioSalvo(): Usuario | null {
  try {
    const bruto = localStorage.getItem(CHAVE_USUARIO_STORAGE);
    if (!bruto) return null;
    const parsed = JSON.parse(bruto) as Partial<Usuario>;
    if (
      typeof parsed.id === 'number' &&
      typeof parsed.nome === 'string' &&
      typeof parsed.email === 'string' &&
      (parsed.papel === 'ALUNO' || parsed.papel === 'MONITOR')
    ) {
      return parsed as Usuario;
    }
    localStorage.removeItem(CHAVE_USUARIO_STORAGE);
    return null;
  } catch {
    return null;
  }
}

export function ProvedorUsuario({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(() => lerUsuarioSalvo());
  const [avisoSessao, setAvisoSessao] = useState<string | null>(null);
  const navigate = useNavigate();

  const entrarComo = useCallback((novoUsuario: Usuario) => {
    try {
      localStorage.setItem(CHAVE_USUARIO_STORAGE, JSON.stringify(novoUsuario));
    } catch {
      // Ignora erro de persistência no navegador
    }
    setUsuario(novoUsuario);
    setAvisoSessao(null);
  }, []);

  const sair = useCallback(() => {
    try {
      localStorage.removeItem(CHAVE_USUARIO_STORAGE);
    } catch {
      // Ignora erro de acesso ao storage
    }
    setUsuario(null);
  }, []);

  const limparAvisoSessao = useCallback(() => {
    setAvisoSessao(null);
  }, []);

  useEffect(() => {
    registrarCallbackUsuarioInvalido((mensagem) => {
      setUsuario(null);
      setAvisoSessao(mensagem);
      navigate('/entrar', { replace: true });
    });

    return () => {
      registrarCallbackUsuarioInvalido(null);
    };
  }, [navigate]);

  const valor = useMemo(
    () => ({ usuario, avisoSessao, entrarComo, sair, limparAvisoSessao }),
    [usuario, avisoSessao, entrarComo, sair, limparAvisoSessao],
  );

  return (
    <ContextoUsuario.Provider value={valor}>{children}</ContextoUsuario.Provider>
  );
}
