import { useCallback, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { agendarSessao } from '../agendamento/api';
import { BadgeStatus } from '../comum/BadgeStatus';
import { ConfirmacaoInline } from '../comum/ConfirmacaoInline';
import { useUsuario } from '../comum/contextoUsuario';
import {
  formatarDataCivil,
  formatarHorarioSemanal,
  formatarIntervaloSessao,
  sessaoJaIniciou,
} from '../comum/datas';
import { extrairMensagemErro } from '../comum/erros';
import { EstadoCarga } from '../comum/EstadoCarga';
import { EstadoErro } from '../comum/EstadoErro';
import { useConsultaApi } from '../comum/useConsultaApi';
import { PainelFrequenciaOferta } from '../frequencia/PainelFrequenciaOferta';
import type { Oferta, Sessao } from '../tipos';
import {
  alterarOferta,
  cancelarSessao,
  detalharOferta,
  listarSessoesDaOferta,
} from './api';

interface DadosDetalheOferta {
  oferta: Oferta | null;
  sessoes: Sessao[];
}

export function PaginaDetalheOferta() {
  const { id } = useParams();
  const ofertaId = Number(id);
  const { usuario } = useUsuario();

  const [incluirAnteriores, setIncluirAnteriores] = useState(false);

  const [agendandoSessaoId, setAgendandoSessaoId] = useState<number | null>(null);
  const [feedbackSessao, setFeedbackSessao] = useState<{
    tipo: 'sucesso' | 'erro';
    texto: string;
  } | null>(null);

  const [confirmandoCancelamentoSessaoId, setConfirmandoCancelamentoSessaoId] =
    useState<number | null>(null);
  const [cancelandoSessaoId, setCancelandoSessaoId] = useState<number | null>(null);

  // Edição e encerramento (monitor dono)
  const [editando, setEditando] = useState(false);
  const [descricaoEdit, setDescricaoEdit] = useState('');
  const [localEdit, setLocalEdit] = useState('');
  const [vagasEdit, setVagasEdit] = useState('');
  const [salvandoEdicao, setSalvandoEdicao] = useState(false);
  const [feedbackOferta, setFeedbackOferta] = useState<{
    tipo: 'sucesso' | 'erro';
    texto: string;
  } | null>(null);
  const [confirmandoEncerramento, setConfirmandoEncerramento] = useState(false);
  const [encerrando, setEncerrando] = useState(false);

  const buscarDetalhes = useCallback(async (): Promise<DadosDetalheOferta> => {
    if (!Number.isInteger(ofertaId) || ofertaId <= 0) {
      throw new Error('Identificador de oferta inválido.');
    }
    const dadosOferta = await detalharOferta(ofertaId);
    const ehDonoAtual =
      usuario?.papel === 'MONITOR' && usuario.id === dadosOferta.monitor.id;
    const desde =
      ehDonoAtual || incluirAnteriores ? dadosOferta.dataInicio : undefined;
    const listaSessoes = await listarSessoesDaOferta(ofertaId, desde);
    return { oferta: dadosOferta, sessoes: listaSessoes };
  }, [ofertaId, usuario, incluirAnteriores]);

  const {
    dados: { oferta, sessoes },
    carregando,
    erro: erroCarga,
    recarregar: carregar,
  } = useConsultaApi<DadosDetalheOferta>(buscarDetalhes, {
    oferta: null,
    sessoes: [],
  });

  const ehDono = Boolean(
    oferta && usuario?.papel === 'MONITOR' && usuario.id === oferta.monitor.id,
  );

  async function aoAgendar(sessaoId: number) {
    setAgendandoSessaoId(sessaoId);
    setFeedbackSessao(null);
    try {
      await agendarSessao(sessaoId);
      setFeedbackSessao({
        tipo: 'sucesso',
        texto: 'Agendamento realizado com sucesso!',
      });
      await carregar();
    } catch (err) {
      setFeedbackSessao({ tipo: 'erro', texto: extrairMensagemErro(err) });
    } finally {
      setAgendandoSessaoId(null);
    }
  }

  async function aoCancelarSessao(sessaoId: number) {
    setCancelandoSessaoId(sessaoId);
    setFeedbackSessao(null);
    try {
      await cancelarSessao(sessaoId);
      setConfirmandoCancelamentoSessaoId(null);
      setFeedbackSessao({
        tipo: 'sucesso',
        texto: 'Sessão cancelada com sucesso.',
      });
      await carregar();
    } catch (err) {
      setFeedbackSessao({ tipo: 'erro', texto: extrairMensagemErro(err) });
    } finally {
      setCancelandoSessaoId(null);
    }
  }

  async function aoSalvarEdicao(evento: FormEvent) {
    evento.preventDefault();
    if (!oferta) return;
    setSalvandoEdicao(true);
    setFeedbackOferta(null);

    try {
      await alterarOferta(oferta.id, {
        descricao: descricaoEdit.trim() ? descricaoEdit : null,
        local: localEdit,
        vagas: Number(vagasEdit),
      });
      setEditando(false);
      setFeedbackOferta({
        tipo: 'sucesso',
        texto: 'Dados da oferta atualizados com sucesso.',
      });
      await carregar();
    } catch (err) {
      setFeedbackOferta({ tipo: 'erro', texto: extrairMensagemErro(err) });
    } finally {
      setSalvandoEdicao(false);
    }
  }

  async function aoEncerrarOferta() {
    if (!oferta) return;
    setEncerrando(true);
    setFeedbackOferta(null);
    try {
      await alterarOferta(oferta.id, { status: 'ENCERRADA' });
      setConfirmandoEncerramento(false);
      setEditando(false);
      setFeedbackOferta({
        tipo: 'sucesso',
        texto: 'Oferta encerrada. Sessões e agendamentos futuros foram cancelados.',
      });
      await carregar();
    } catch (err) {
      setFeedbackOferta({ tipo: 'erro', texto: extrairMensagemErro(err) });
    } finally {
      setEncerrando(false);
    }
  }

  if (carregando) {
    return <EstadoCarga mensagem="Carregando detalhes da oferta..." />;
  }

  if (erroCarga || !oferta) {
    return (
      <div className="card-stack">
        <EstadoErro
          mensagem={erroCarga ?? 'Oferta não encontrada.'}
          aoTentarNovamente={carregar}
        />
        <div>
          <Link to="/ofertas" className="btn btn-secundario">
            Voltar para Ofertas
          </Link>
        </div>
      </div>
    );
  }

  const agora = new Date();
  const sessoesExibidas =
    ehDono && !incluirAnteriores
      ? sessoes.filter((s) => !sessaoJaIniciou(s.inicio, agora))
      : sessoes;

  return (
    <div className="card-stack">
      <div className="acoes-linha">
        <Link to="/ofertas" className="btn btn-secundario btn-pequeno">
          ← Ofertas
        </Link>
        {ehDono && (
          <Link to="/minhas-ofertas" className="btn btn-secundario btn-pequeno">
            Minhas ofertas
          </Link>
        )}
      </div>

      <section className="card card-stack" aria-label="Informações da oferta">
        <div className="pagina-topo">
          <div>
            <div className="acoes-linha" style={{ marginBottom: '0.4rem' }}>
              <span className="badge badge-info">{oferta.codigoDisciplina}</span>
              <BadgeStatus status={oferta.status} />
            </div>
            <h1 className="pagina-titulo">{oferta.disciplina}</h1>
            <p className="pagina-subtitulo">Monitor: {oferta.monitor.nome}</p>
          </div>

          {ehDono && oferta.status === 'ABERTA' && (
            <div className="acoes-linha">
              <button
                type="button"
                className="btn btn-secundario"
                onClick={() => {
                  if (!editando) {
                    setDescricaoEdit(oferta.descricao ?? '');
                    setLocalEdit(oferta.local);
                    setVagasEdit(String(oferta.vagas));
                  }
                  setEditando((v) => !v);
                  setFeedbackOferta(null);
                }}
              >
                {editando ? 'Fechar edição' : 'Editar oferta'}
              </button>
              <button
                type="button"
                className="btn btn-perigo-suave"
                onClick={() => {
                  setConfirmandoEncerramento(true);
                  setFeedbackOferta(null);
                }}
              >
                Encerrar oferta
              </button>
            </div>
          )}
        </div>

        {oferta.descricao && <p>{oferta.descricao}</p>}

        <div className="meta-lista">
          <span className="meta-item">
            <strong>Local:</strong> {oferta.local}
          </span>
          <span className="meta-item">
            <strong>Vagas por sessão:</strong> {oferta.vagas}
          </span>
          <span className="meta-item">
            <strong>Período:</strong> {formatarDataCivil(oferta.dataInicio)} a{' '}
            {formatarDataCivil(oferta.dataFim)}
          </span>
        </div>

        <div className="chips-horarios">
          {oferta.horarios.map((h, idx) => (
            <span
              key={`${h.diaSemana}-${h.horaInicio}-${idx}`}
              className="chip-horario"
            >
              {formatarHorarioSemanal(h)}
            </span>
          ))}
        </div>

        {ehDono && oferta.status === 'ENCERRADA' && (
          <div className="alerta alerta-info">
            Esta oferta está encerrada. Não é possível editar dados ou cancelar
            sessões.
          </div>
        )}

        {feedbackOferta && (
          <div
            className={`alerta ${feedbackOferta.tipo === 'sucesso' ? 'alerta-sucesso' : 'alerta-erro'}`}
            role="alert"
          >
            {feedbackOferta.texto}
          </div>
        )}

        {ehDono && oferta.status === 'ABERTA' && confirmandoEncerramento && (
          <ConfirmacaoInline
            mensagem="Encerrar esta oferta é irreversível: todas as sessões futuras serão canceladas e todos os agendamentos futuros dos alunos serão cancelados. Sessões passadas e frequências são preservadas."
            textoConfirmar="Confirmar encerramento da oferta"
            carregando={encerrando}
            aoConfirmar={aoEncerrarOferta}
            aoCancelar={() => setConfirmandoEncerramento(false)}
          />
        )}

        {ehDono && oferta.status === 'ABERTA' && editando && (
          <form
            className="formulario"
            onSubmit={aoSalvarEdicao}
            style={{
              borderTop: '1px solid var(--cor-borda)',
              paddingTop: '1rem',
            }}
          >
            <h2 className="secao-titulo">Editar oferta</h2>
            <p className="campo-ajuda">
              Alterações em local e vagas valem apenas para as sessões futuras
              previstas. Horários e período não podem ser alterados.
            </p>

            <div className="campo-linha">
              <div className="campo-grupo">
                <label htmlFor="editar-local" className="campo-rotulo">
                  Local
                </label>
                <input
                  id="editar-local"
                  type="text"
                  className="campo-entrada"
                  value={localEdit}
                  onChange={(e) => setLocalEdit(e.target.value)}
                  required
                />
              </div>

              <div className="campo-grupo">
                <label htmlFor="editar-vagas" className="campo-rotulo">
                  Vagas por sessão
                </label>
                <input
                  id="editar-vagas"
                  type="number"
                  min={1}
                  className="campo-entrada"
                  value={vagasEdit}
                  onChange={(e) => setVagasEdit(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="campo-grupo">
              <label htmlFor="editar-descricao" className="campo-rotulo">
                Descrição
              </label>
              <textarea
                id="editar-descricao"
                className="campo-textarea"
                rows={2}
                value={descricaoEdit}
                onChange={(e) => setDescricaoEdit(e.target.value)}
              />
            </div>

            <div className="acoes-linha">
              <button
                type="submit"
                className="btn btn-primario"
                disabled={salvandoEdicao}
              >
                {salvandoEdicao ? 'Salvando...' : 'Salvar alterações'}
              </button>
              <button
                type="button"
                className="btn btn-secundario"
                onClick={() => setEditando(false)}
              >
                Cancelar
              </button>
            </div>
          </form>
        )}
      </section>

      {/* Registrar frequência é a tarefa recorrente do monitor: fica antes da lista de sessões. */}
      {ehDono && <PainelFrequenciaOferta oferta={oferta} sessoes={sessoes} />}

      <section className="card card-stack" aria-label="Sessões da oferta">
        <div className="pagina-topo">
          <div>
            <h2 className="secao-titulo">
              {incluirAnteriores ? 'Todas as sessões' : 'Próximas sessões'}
            </h2>
            <p className="campo-ajuda">
              {usuario
                ? 'Clique em "Ver sessão" para consultar quem está agendado.'
                : 'Entre como um usuário para agendar ou ver detalhes dos agendados.'}
            </p>
          </div>

          <label className="acoes-linha" style={{ fontSize: '0.88rem' }}>
            <input
              type="checkbox"
              checked={incluirAnteriores}
              onChange={(e) => setIncluirAnteriores(e.target.checked)}
            />
            Mostrar sessões anteriores
          </label>
        </div>

        {feedbackSessao && (
          <div
            className={`alerta ${feedbackSessao.tipo === 'sucesso' ? 'alerta-sucesso' : 'alerta-erro'}`}
            role="alert"
          >
            {feedbackSessao.texto}
          </div>
        )}

        {sessoesExibidas.length === 0 ? (
          <p className="campo-ajuda">
            Não há sessões previstas para exibição com o filtro atual.
          </p>
        ) : (
          <div className="card-stack">
            {sessoesExibidas.map((sessao) => {
              const iniciada = sessaoJaIniciou(sessao.inicio, agora);
              const cancelada = sessao.status === 'CANCELADA';
              const lotada =
                sessao.status === 'PREVISTA' && sessao.vagasDisponiveis === 0;
              const podeAgendar =
                usuario?.papel === 'ALUNO' &&
                oferta.status === 'ABERTA' &&
                sessao.status === 'PREVISTA' &&
                !iniciada &&
                sessao.vagasDisponiveis > 0;
              const podeCancelarSessao =
                ehDono &&
                oferta.status === 'ABERTA' &&
                sessao.status === 'PREVISTA' &&
                !iniciada;

              return (
                <article
                  key={sessao.id}
                  className={`sessao-item${cancelada ? ' cancelada' : ''}${lotada && !cancelada ? ' lotada' : ''}`}
                >
                  <div
                    className="card-stack"
                    style={{ gap: '0.3rem', flex: '1 1 280px' }}
                  >
                    <div className="acoes-linha">
                      <strong>
                        {formatarIntervaloSessao(sessao.inicio, sessao.fim)}
                      </strong>
                      <BadgeStatus status={sessao.status} />
                      {lotada && !cancelada && <BadgeStatus status="LOTADA" />}
                    </div>

                    <div className="meta-lista">
                      <span className="meta-item">
                        <strong>Vagas disponíveis:</strong>{' '}
                        {sessao.vagasDisponiveis} de {sessao.vagas}
                      </span>
                      {iniciada && !cancelada && (
                        <span className="meta-item">Já iniciada</span>
                      )}
                    </div>

                    {confirmandoCancelamentoSessaoId === sessao.id && (
                      <ConfirmacaoInline
                        mensagem="Cancelar esta sessão? Os agendamentos ativos dos alunos para esta data também serão cancelados."
                        textoConfirmar="Confirmar cancelamento da sessão"
                        carregando={cancelandoSessaoId === sessao.id}
                        aoConfirmar={() => aoCancelarSessao(sessao.id)}
                        aoCancelar={() => setConfirmandoCancelamentoSessaoId(null)}
                      />
                    )}
                  </div>

                  <div className="acoes-linha">
                    {usuario && (
                      <Link
                        to={`/sessoes/${sessao.id}`}
                        className="btn btn-secundario btn-pequeno"
                      >
                        Ver sessão
                      </Link>
                    )}

                    {podeAgendar && (
                      <button
                        type="button"
                        className="btn btn-primario btn-pequeno"
                        disabled={agendandoSessaoId === sessao.id}
                        onClick={() => aoAgendar(sessao.id)}
                      >
                        {agendandoSessaoId === sessao.id
                          ? 'Agendando...'
                          : 'Agendar'}
                      </button>
                    )}

                    {podeCancelarSessao &&
                      confirmandoCancelamentoSessaoId !== sessao.id && (
                        <button
                          type="button"
                          className="btn btn-perigo-suave btn-pequeno"
                          onClick={() =>
                            setConfirmandoCancelamentoSessaoId(sessao.id)
                          }
                        >
                          Cancelar sessão
                        </button>
                      )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
