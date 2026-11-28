import { useCallback, useState, type FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { BadgeStatus } from '../comum/BadgeStatus';
import { useUsuario } from '../comum/contextoUsuario';
import { extrairMensagemErro } from '../comum/erros';
import { EstadoCarga } from '../comum/EstadoCarga';
import { EstadoErro } from '../comum/EstadoErro';
import { EstadoVazio } from '../comum/EstadoVazio';
import { useConsultaApi } from '../comum/useConsultaApi';
import type { Papel, Usuario } from '../tipos';
import { criarUsuario, listarUsuarios } from './api';

interface EstadoLocalizacao {
  de?: string;
}

export function PaginaEntrarComo() {
  const { usuario, avisoSessao, entrarComo, limparAvisoSessao } = useUsuario();
  const navigate = useNavigate();
  const location = useLocation();
  const estado = location.state as EstadoLocalizacao | null;

  const buscarUsuarios = useCallback(() => listarUsuarios(), []);
  const {
    dados: usuarios,
    setDados: setUsuarios,
    carregando,
    erro: erroCarga,
    recarregar: carregarUsuarios,
  } = useConsultaApi<Usuario[]>(buscarUsuarios, []);

  const [mostrarCadastro, setMostrarCadastro] = useState(false);
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [papel, setPapel] = useState<Papel>('ALUNO');
  const [cadastrando, setCadastrando] = useState(false);
  const [erroCadastro, setErroCadastro] = useState<string | null>(null);
  const [sucessoCadastro, setSucessoCadastro] = useState<string | null>(null);

  function selecionarUsuario(escolhido: Usuario) {
    entrarComo(escolhido);
    limparAvisoSessao();
    const destino =
      estado?.de && (estado.de.startsWith('/sessoes/') || estado.de.startsWith('/ofertas'))
        ? estado.de
        : '/ofertas';
    navigate(destino);
  }

  async function aoCadastrar(evento: FormEvent) {
    evento.preventDefault();
    setCadastrando(true);
    setErroCadastro(null);
    setSucessoCadastro(null);

    try {
      const criado = await criarUsuario({ nome, email, papel });
      setUsuarios((atual) =>
        [...atual, criado].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')),
      );
      setNome('');
      setEmail('');
      setSucessoCadastro(`Usuário "${criado.nome}" cadastrado com sucesso!`);
    } catch (erro) {
      setErroCadastro(
        extrairMensagemErro(erro, {
          EMAIL_JA_CADASTRADO: 'Este e-mail já está cadastrado no sistema.',
        }),
      );
    } finally {
      setCadastrando(false);
    }
  }

  const alunos = usuarios.filter((u) => u.papel === 'ALUNO');
  const monitores = usuarios.filter((u) => u.papel === 'MONITOR');

  return (
    <div className="card-stack">
      <div className="pagina-topo">
        <div>
          <h1 className="pagina-titulo">Entrar como</h1>
          <p className="pagina-subtitulo">
            Escolha um usuário para navegar no sistema como aluno ou monitor.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-secundario"
          onClick={() => {
            setMostrarCadastro((v) => !v);
            setErroCadastro(null);
            setSucessoCadastro(null);
          }}
        >
          {mostrarCadastro ? 'Ocultar cadastro' : 'Cadastrar novo usuário'}
        </button>
      </div>

      {avisoSessao && (
        <div className="alerta alerta-aviso" role="status">
          <span>{avisoSessao}</span>
          <button
            type="button"
            className="btn btn-secundario btn-pequeno"
            onClick={limparAvisoSessao}
          >
            Entendi
          </button>
        </div>
      )}

      {!avisoSessao && estado?.de && !usuario && (
        <div className="alerta alerta-info" role="status">
          <span>Selecione um usuário abaixo para acessar a página solicitada.</span>
        </div>
      )}

      {mostrarCadastro && (
        <section className="card card-stack" aria-label="Cadastro de novo usuário">
          <h2 className="secao-titulo">Cadastrar novo usuário</h2>
          <form className="formulario" onSubmit={aoCadastrar}>
            <div className="campo-linha">
              <div className="campo-grupo">
                <label htmlFor="usuario-nome" className="campo-rotulo">
                  Nome completo
                </label>
                <input
                  id="usuario-nome"
                  type="text"
                  className="campo-entrada"
                  placeholder="Ex.: Mariana Alves"
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  required
                />
              </div>

              <div className="campo-grupo">
                <label htmlFor="usuario-email" className="campo-rotulo">
                  E-mail institucional
                </label>
                <input
                  id="usuario-email"
                  type="email"
                  className="campo-entrada"
                  placeholder="Ex.: mariana@estudante.ufla.br"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              <div className="campo-grupo">
                <label htmlFor="usuario-papel" className="campo-rotulo">
                  Papel
                </label>
                <select
                  id="usuario-papel"
                  className="campo-select"
                  value={papel}
                  onChange={(e) => setPapel(e.target.value as Papel)}
                >
                  <option value="ALUNO">Aluno</option>
                  <option value="MONITOR">Monitor</option>
                </select>
              </div>
            </div>

            {erroCadastro && (
              <div className="alerta alerta-erro" role="alert">
                {erroCadastro}
              </div>
            )}

            {sucessoCadastro && (
              <div className="alerta alerta-sucesso" role="status">
                {sucessoCadastro}
              </div>
            )}

            <div className="acoes-linha">
              <button
                type="submit"
                className="btn btn-primario"
                disabled={cadastrando}
              >
                {cadastrando ? 'Cadastrando...' : 'Cadastrar usuário'}
              </button>
            </div>
          </form>
        </section>
      )}

      {carregando ? (
        <EstadoCarga mensagem="Carregando lista de usuários..." />
      ) : erroCarga ? (
        <EstadoErro mensagem={erroCarga} aoTentarNovamente={carregarUsuarios} />
      ) : usuarios.length === 0 ? (
        <EstadoVazio
          titulo="Nenhum usuário cadastrado"
          descricao="Cadastre um usuário ou execute o seed do banco de dados no backend."
        />
      ) : (
        <div className="grade-duas-colunas">
          <section className="card card-stack" aria-label="Alunos">
            <div className="pagina-topo">
              <h2 className="secao-titulo">Alunos</h2>
              <BadgeStatus status="ALUNO" rotulo={`${alunos.length}`} />
            </div>

            {alunos.length === 0 ? (
              <p className="campo-ajuda">Nenhum aluno cadastrado.</p>
            ) : (
              <div className="card-stack">
                {alunos.map((aluno) => {
                  const ativo = usuario?.id === aluno.id;
                  return (
                    <button
                      key={aluno.id}
                      type="button"
                      className={`card-usuario-item${ativo ? ' ativo' : ''}`}
                      onClick={() => selecionarUsuario(aluno)}
                    >
                      <div>
                        <div>
                          <strong>{aluno.nome}</strong>
                        </div>
                        <div className="campo-ajuda">{aluno.email}</div>
                      </div>
                      <BadgeStatus
                        status={ativo ? 'ABERTA' : 'ALUNO'}
                        rotulo={ativo ? 'Ativo' : 'Entrar'}
                      />
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          <section className="card card-stack" aria-label="Monitores">
            <div className="pagina-topo">
              <h2 className="secao-titulo">Monitores</h2>
              <BadgeStatus status="MONITOR" rotulo={`${monitores.length}`} />
            </div>

            {monitores.length === 0 ? (
              <p className="campo-ajuda">Nenhum monitor cadastrado.</p>
            ) : (
              <div className="card-stack">
                {monitores.map((monitor) => {
                  const ativo = usuario?.id === monitor.id;
                  return (
                    <button
                      key={monitor.id}
                      type="button"
                      className={`card-usuario-item${ativo ? ' ativo' : ''}`}
                      onClick={() => selecionarUsuario(monitor)}
                    >
                      <div>
                        <div>
                          <strong>{monitor.nome}</strong>
                        </div>
                        <div className="campo-ajuda">{monitor.email}</div>
                      </div>
                      <BadgeStatus
                        status={ativo ? 'ABERTA' : 'MONITOR'}
                        rotulo={ativo ? 'Ativo' : 'Entrar'}
                      />
                    </button>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
