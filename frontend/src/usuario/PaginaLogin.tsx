import { useState, type FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useUsuario } from '../comum/contextoUsuario';
import { extrairMensagemErro } from '../comum/erros';
import type { Papel, SessaoAutenticada } from '../tipos';
import { criarUsuario, entrar as entrarNaApi } from './api';

type Modo = 'entrar' | 'cadastrar';

interface EstadoLocalizacao {
  de?: string;
}

// Contas criadas pelo seed do backend (npm run db:seed), exibidas só em desenvolvimento.
const SENHA_DEMONSTRACAO = 'monitoria123';
const CONTAS_DEMONSTRACAO = [
  { nome: 'Carla Mendes', email: 'carla@estudante.ufla.br', papel: 'Monitora' },
  { nome: 'Diego Rocha', email: 'diego@estudante.ufla.br', papel: 'Monitor' },
  { nome: 'Ana Souza', email: 'ana@estudante.ufla.br', papel: 'Aluna' },
  { nome: 'Bruno Lima', email: 'bruno@estudante.ufla.br', papel: 'Aluno' },
  { nome: 'Júlia Castro', email: 'julia@estudante.ufla.br', papel: 'Aluna' },
];

export function PaginaLogin() {
  const { avisoSessao, entrar, limparAvisoSessao } = useUsuario();
  const navigate = useNavigate();
  const location = useLocation();
  const estado = location.state as EstadoLocalizacao | null;

  const [modo, setModo] = useState<Modo>('entrar');
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [papel, setPapel] = useState<Papel>('ALUNO');
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  function trocarModo(novo: Modo) {
    setModo(novo);
    setErro(null);
  }

  function concluir(sessao: SessaoAutenticada) {
    entrar(sessao);
    limparAvisoSessao();
    const destino =
      estado?.de && estado.de !== '/login' && estado.de.startsWith('/') ? estado.de : '/ofertas';
    navigate(destino, { replace: true });
  }

  async function aoEnviar(evento: FormEvent) {
    evento.preventDefault();
    setEnviando(true);
    setErro(null);
    try {
      const sessao =
        modo === 'entrar'
          ? await entrarNaApi({ email, senha })
          : await criarUsuario({ nome, email, papel, senha });
      concluir(sessao);
    } catch (err) {
      setErro(
        extrairMensagemErro(err, {
          EMAIL_JA_CADASTRADO: 'Este e-mail já está cadastrado. Use a aba "Entrar".',
        }),
      );
    } finally {
      setEnviando(false);
    }
  }

  function preencherDemonstracao(emailDemo: string) {
    trocarModo('entrar');
    setEmail(emailDemo);
    setSenha(SENHA_DEMONSTRACAO);
  }

  return (
    <div className="pagina-login card-stack">
      <div>
        <h1 className="pagina-titulo">
          {modo === 'entrar' ? 'Entrar' : 'Criar conta'}
        </h1>
        <p className="pagina-subtitulo">
          Acesse o sistema de monitoria como aluno ou monitor.
        </p>
      </div>

      {avisoSessao && (
        <div className="alerta alerta-aviso" role="status">
          <span>{avisoSessao}</span>
        </div>
      )}

      {!avisoSessao && estado?.de && (
        <div className="alerta alerta-info" role="status">
          <span>Faça login para acessar a página solicitada.</span>
        </div>
      )}

      <section className="card card-stack">
        <div className="abas" role="tablist" aria-label="Entrar ou criar conta">
          <button
            type="button"
            role="tab"
            aria-selected={modo === 'entrar'}
            className={`aba-btn${modo === 'entrar' ? ' ativa' : ''}`}
            onClick={() => trocarModo('entrar')}
          >
            Entrar
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={modo === 'cadastrar'}
            className={`aba-btn${modo === 'cadastrar' ? ' ativa' : ''}`}
            onClick={() => trocarModo('cadastrar')}
          >
            Criar conta
          </button>
        </div>

        <form className="formulario" onSubmit={aoEnviar}>
          {modo === 'cadastrar' && (
            <div className="campo-grupo">
              <label htmlFor="login-nome" className="campo-rotulo">
                Nome completo
              </label>
              <input
                id="login-nome"
                type="text"
                className="campo-entrada"
                placeholder="Ex.: Mariana Alves"
                autoComplete="name"
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                required
              />
            </div>
          )}

          <div className="campo-grupo">
            <label htmlFor="login-email" className="campo-rotulo">
              E-mail institucional
            </label>
            <input
              id="login-email"
              type="email"
              className="campo-entrada"
              placeholder="Ex.: mariana@estudante.ufla.br"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="campo-grupo">
            <label htmlFor="login-senha" className="campo-rotulo">
              Senha
            </label>
            <input
              id="login-senha"
              type="password"
              className="campo-entrada"
              autoComplete={modo === 'entrar' ? 'current-password' : 'new-password'}
              minLength={modo === 'cadastrar' ? 6 : undefined}
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              required
            />
            {modo === 'cadastrar' && (
              <span className="campo-ajuda">Mínimo de 6 caracteres.</span>
            )}
          </div>

          {modo === 'cadastrar' && (
            <div className="campo-grupo">
              <label htmlFor="login-papel" className="campo-rotulo">
                Eu sou
              </label>
              <select
                id="login-papel"
                className="campo-select"
                value={papel}
                onChange={(e) => setPapel(e.target.value as Papel)}
              >
                <option value="ALUNO">Aluno</option>
                <option value="MONITOR">Monitor</option>
              </select>
            </div>
          )}

          {erro && (
            <div className="alerta alerta-erro" role="alert">
              {erro}
            </div>
          )}

          <button type="submit" className="btn btn-primario" disabled={enviando}>
            {enviando
              ? 'Aguarde...'
              : modo === 'entrar'
                ? 'Entrar'
                : 'Criar conta e entrar'}
          </button>
        </form>
      </section>

      {import.meta.env.DEV && (
        <section className="card card-stack" aria-label="Contas de demonstração">
          <div>
            <h2 className="secao-titulo">Contas de demonstração</h2>
            <p className="campo-ajuda">
              Criadas pelo seed do backend. Senha de todas: <strong>{SENHA_DEMONSTRACAO}</strong>.
              Visível só em desenvolvimento.
            </p>
          </div>
          <div className="card-stack" style={{ gap: '0.4rem' }}>
            {CONTAS_DEMONSTRACAO.map((conta) => (
              <button
                key={conta.email}
                type="button"
                className="card-usuario-item"
                onClick={() => preencherDemonstracao(conta.email)}
              >
                <div>
                  <strong>{conta.nome}</strong>
                  <div className="campo-ajuda">{conta.email}</div>
                </div>
                <span className="badge badge-neutro">{conta.papel}</span>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
