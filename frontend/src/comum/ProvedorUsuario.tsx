import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CHAVE_SESSAO_STORAGE,
  registrarCallbackSessaoInvalida,
} from '../api/cliente';
import type { SessaoAutenticada, Usuario } from '../tipos';
import { buscarUsuarioAtual } from '../usuario/api';
import { ContextoUsuario } from './contextoUsuario';

// Chave da antiga identificação "entrar como" (ADR-0003), descartada no login.
const CHAVE_LEGADA = 'monitoria_usuario_atual';

function lerSessaoSalva(): SessaoAutenticada | null {
  try {
    localStorage.removeItem(CHAVE_LEGADA);
    const bruto = localStorage.getItem(CHAVE_SESSAO_STORAGE);
    if (!bruto) return null;
    const parsed = JSON.parse(bruto) as Partial<SessaoAutenticada>;
    const usuario = parsed.usuario;
    if (
      typeof parsed.token === 'string' &&
      usuario &&
      typeof usuario.id === 'number' &&
      typeof usuario.nome === 'string' &&
      typeof usuario.email === 'string' &&
      (usuario.papel === 'ALUNO' || usuario.papel === 'MONITOR')
    ) {
      return parsed as SessaoAutenticada;
    }
    localStorage.removeItem(CHAVE_SESSAO_STORAGE);
    return null;
  } catch {
    return null;
  }
}

function salvarSessao(sessao: SessaoAutenticada): void {
  try {
    localStorage.setItem(CHAVE_SESSAO_STORAGE, JSON.stringify(sessao));
  } catch {
    // Ignora erro de persistência no navegador
  }
}

export function ProvedorUsuario({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(
    () => lerSessaoSalva()?.usuario ?? null,
  );
  const [avisoSessao, setAvisoSessao] = useState<string | null>(null);
  const navigate = useNavigate();

  const entrar = useCallback((sessao: SessaoAutenticada) => {
    salvarSessao(sessao);
    setUsuario(sessao.usuario);
    setAvisoSessao(null);
  }, []);

  const sair = useCallback(() => {
    try {
      localStorage.removeItem(CHAVE_SESSAO_STORAGE);
    } catch {
      // Ignora erro de acesso ao storage
    }
    setUsuario(null);
  }, []);

  const limparAvisoSessao = useCallback(() => {
    setAvisoSessao(null);
  }, []);

  useEffect(() => {
    registrarCallbackSessaoInvalida((mensagem) => {
      setUsuario(null);
      setAvisoSessao(mensagem);
      navigate('/login', { replace: true });
    });

    return () => {
      registrarCallbackSessaoInvalida(null);
    };
  }, [navigate]);

  // Ao abrir o app, confirma a sessão salva e atualiza os dados do usuário.
  // Token expirado cai no callback acima (401 TOKEN_INVALIDO).
  useEffect(() => {
    const sessao = lerSessaoSalva();
    if (!sessao) return;
    buscarUsuarioAtual()
      .then((atual) => {
        salvarSessao({ token: sessao.token, usuario: atual });
        setUsuario(atual);
      })
      .catch(() => {
        // Sem conexão: mantém a sessão salva; as telas mostram o erro de rede.
      });
  }, []);

  const valor = useMemo(
    () => ({ usuario, avisoSessao, entrar, sair, limparAvisoSessao }),
    [usuario, avisoSessao, entrar, sair, limparAvisoSessao],
  );

  return (
    <ContextoUsuario.Provider value={valor}>{children}</ContextoUsuario.Provider>
  );
}
