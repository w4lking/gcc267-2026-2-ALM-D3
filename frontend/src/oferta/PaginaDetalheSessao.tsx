import { useCallback, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  agendarSessao,
  listarAgendamentosDaSessao,
} from '../agendamento/api';
import { BadgeStatus } from '../comum/BadgeStatus';
import { ConfirmacaoInline } from '../comum/ConfirmacaoInline';
import { useUsuario } from '../comum/contextoUsuario';
import { formatarIntervaloSessao, sessaoJaIniciou } from '../comum/datas';
import { extrairMensagemErro } from '../comum/erros';
import { EstadoCarga } from '../comum/EstadoCarga';
import { EstadoErro } from '../comum/EstadoErro';
import { useConsultaApi } from '../comum/useConsultaApi';
import { registrarFrequencia } from '../frequencia/api';
import type {
  AgendamentoSessaoMonitor,
  Oferta,
  SessaoDetalhe,
} from '../tipos';
import { cancelarSessao, detalharOferta, detalharSessao } from './api';

interface DadosDetalheSessao {
  sessao: SessaoDetalhe | null;
  oferta: Oferta | null;
  agendamentosMonitor: AgendamentoSessaoMonitor[];
}

export function PaginaDetalheSessao() {
  const { id } = useParams();
  const sessaoId = Number(id);
  const { usuario } = useUsuario();

  const [observacoes, setObservacoes] = useState<Record<number, string>>({});
  const [agendando, setAgendando] = useState(false);
  const [confirmandoCancelamento, setConfirmandoCancelamento] = useState(false);
  const [cancelando, setCancelando] = useState(false);
  const [registrandoId, setRegistrandoId] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<{
    tipo: 'sucesso' | 'erro';
    texto: string;
  } | null>(null);

  const buscarDetalhesSessao = useCallback(async (): Promise<DadosDetalheSessao> => {
    if (!Number.isInteger(sessaoId) || sessaoId <= 0) {
      throw new Error('Identificador de sessão inválido.');
    }
    const dadosSessao = await detalharSessao(sessaoId);
    const dadosOferta = await detalharOferta(dadosSessao.ofertaId);
    const agendamentosMonitor =
      'agendamentos' in dadosSessao
        ? await listarAgendamentosDaSessao(sessaoId)
        : [];
    return { sessao: dadosSessao, oferta: dadosOferta, agendamentosMonitor };
  }, [sessaoId]);

  const {
    dados: { sessao, oferta, agendamentosMonitor },
    carregando,
    erro: erroCarga,
    recarregar: carregar,
  } = useConsultaApi<DadosDetalheSessao>(buscarDetalhesSessao, {
    sessao: null,
    oferta: null,
    agendamentosMonitor: [],
  });

  async function aoAgendar() {
    if (!sessao) return;
    setAgendando(true);
    setFeedback(null);
    try {
      await agendarSessao(sessao.id);
      setFeedback({
        tipo: 'sucesso',
        texto: 'Agendamento realizado com sucesso!',
      });
      await carregar();
    } catch (err) {
      setFeedback({ tipo: 'erro', texto: extrairMensagemErro(err) });
    } finally {
      setAgendando(false);
    }
  }

  async function aoCancelarSessao() {
    if (!sessao) return;
    setCancelando(true);
    setFeedback(null);
    try {
      await cancelarSessao(sessao.id);
      setConfirmandoCancelamento(false);
      setFeedback({
        tipo: 'sucesso',
        texto: 'Sessão cancelada. Os agendamentos ativos foram cancelados.',
      });
      await carregar();
    } catch (err) {
      setFeedback({ tipo: 'erro', texto: extrairMensagemErro(err) });
    } finally {
      setCancelando(false);
    }
  }

  async function aoRegistrarFrequencia(agendamentoId: number, presente: boolean) {
    setRegistrandoId(agendamentoId);
    setFeedback(null);
    const observacao = (observacoes[agendamentoId] ?? '').trim();
    try {
      await registrarFrequencia({
        agendamentoId,
        presente,
        observacao: observacao || undefined,
      });
      setFeedback({
        tipo: 'sucesso',
        texto: `Frequência registrada como ${presente ? 'Presente' : 'Falta'}.`,
      });
      await carregar();
    } catch (err) {
      setFeedback({ tipo: 'erro', texto: extrairMensagemErro(err) });
    } finally {
      setRegistrandoId(null);
    }
  }

  if (carregando) {
    return <EstadoCarga mensagem="Carregando detalhes da sessão..." />;
  }

  if (erroCarga || !sessao) {
    return (
      <div className="card-stack">
        <EstadoErro
          mensagem={erroCarga ?? 'Sessão não encontrada.'}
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

  const ehDono = 'agendamentos' in sessao;
  const iniciada = sessaoJaIniciou(sessao.inicio);
  const podeAgendar =
    usuario?.papel === 'ALUNO' &&
    oferta?.status === 'ABERTA' &&
    sessao.status === 'PREVISTA' &&
    !iniciada &&
    sessao.vagasDisponiveis > 0;
  const podeCancelar =
    ehDono &&
    oferta?.status === 'ABERTA' &&
    sessao.status === 'PREVISTA' &&
    !iniciada;

  return (
    <div className="card-stack">
      <div className="acoes-linha">
        <Link
          to={`/ofertas/${sessao.ofertaId}`}
          className="btn btn-secundario btn-pequeno"
        >
          ← Voltar para a oferta
        </Link>
      </div>

      <section className="card card-stack" aria-label="Detalhes da sessão">
        <div className="pagina-topo">
          <div>
            {oferta && (
              <div className="acoes-linha" style={{ marginBottom: '0.4rem' }}>
                <span className="badge badge-info">{oferta.codigoDisciplina}</span>
                <span>{oferta.disciplina}</span>
              </div>
            )}
            <h1 className="pagina-titulo">
              {formatarIntervaloSessao(sessao.inicio, sessao.fim)}
            </h1>
          </div>

          <div className="acoes-linha">
            <BadgeStatus status={sessao.status} />
            {sessao.status === 'PREVISTA' && sessao.vagasDisponiveis === 0 && (
              <BadgeStatus status="LOTADA" />
            )}
          </div>
        </div>

        <div className="meta-lista">
          {oferta && (
            <>
              <span className="meta-item">
                <strong>Monitor:</strong> {oferta.monitor.nome}
              </span>
              <span className="meta-item">
                <strong>Local:</strong> {oferta.local}
              </span>
            </>
          )}
          <span className="meta-item">
            <strong>Vagas disponíveis:</strong> {sessao.vagasDisponiveis} de{' '}
            {sessao.vagas}
          </span>
        </div>

        {feedback && (
          <div
            className={`alerta ${feedback.tipo === 'sucesso' ? 'alerta-sucesso' : 'alerta-erro'}`}
            role="alert"
          >
            {feedback.texto}
          </div>
        )}

        <div className="acoes-linha">
          {podeAgendar && (
            <button
              type="button"
              className="btn btn-primario"
              disabled={agendando}
              onClick={aoAgendar}
            >
              {agendando ? 'Agendando...' : 'Agendar nesta sessão'}
            </button>
          )}

          {podeCancelar && !confirmandoCancelamento && (
            <button
              type="button"
              className="btn btn-perigo-suave"
              onClick={() => setConfirmandoCancelamento(true)}
            >
              Cancelar sessão
            </button>
          )}
        </div>

        {podeCancelar && confirmandoCancelamento && (
          <ConfirmacaoInline
            mensagem="Cancelar esta sessão? Todos os agendamentos ativos desta sessão serão cancelados."
            textoConfirmar="Confirmar cancelamento da sessão"
            carregando={cancelando}
            aoConfirmar={aoCancelarSessao}
            aoCancelar={() => setConfirmandoCancelamento(false)}
          />
        )}
      </section>

      <section className="card card-stack" aria-label="Alunos agendados">
        <h2 className="secao-titulo">
          {ehDono ? 'Agendamentos da sessão' : 'Alunos agendados'}
        </h2>

        {ehDono ? (
          agendamentosMonitor.length === 0 ? (
            <p className="campo-ajuda">Nenhum agendamento registrado nesta sessão.</p>
          ) : (
            <div className="tabela-wrapper">
              <table className="tabela">
                <thead>
                  <tr>
                    <th>Aluno</th>
                    <th>E-mail</th>
                    <th>Status</th>
                    <th>Frequência</th>
                    {iniciada && sessao.status === 'PREVISTA' && <th>Registrar</th>}
                  </tr>
                </thead>
                <tbody>
                  {agendamentosMonitor.map((ag) => (
                    <tr key={ag.id}>
                      <td>
                        <strong>{ag.aluno.nome}</strong>
                      </td>
                      <td>{ag.aluno.email}</td>
                      <td>
                        <BadgeStatus status={ag.status} />
                      </td>
                      <td>
                        {ag.frequencia ? (
                          <div>
                            <BadgeStatus
                              status={ag.frequencia.presente ? 'PRESENTE' : 'FALTA'}
                            />
                            {ag.frequencia.observacao && (
                              <div className="campo-ajuda">
                                {ag.frequencia.observacao}
                              </div>
                            )}
                          </div>
                        ) : (
                          '—'
                        )}
                      </td>
                      {iniciada && sessao.status === 'PREVISTA' && (
                        <td>
                          {ag.status === 'AGENDADO' && !ag.frequencia ? (
                            <div className="acoes-linha">
                              <input
                                type="text"
                                className="campo-entrada"
                                style={{ maxWidth: '180px' }}
                                aria-label={`Observação para ${ag.aluno.nome}`}
                                placeholder="Observação"
                                value={observacoes[ag.id] ?? ''}
                                onChange={(e) =>
                                  setObservacoes((atual) => ({
                                    ...atual,
                                    [ag.id]: e.target.value,
                                  }))
                                }
                              />
                              <button
                                type="button"
                                className="btn btn-sucesso btn-pequeno"
                                disabled={registrandoId === ag.id}
                                onClick={() => aoRegistrarFrequencia(ag.id, true)}
                              >
                                Presente
                              </button>
                              <button
                                type="button"
                                className="btn btn-perigo-suave btn-pequeno"
                                disabled={registrandoId === ag.id}
                                onClick={() => aoRegistrarFrequencia(ag.id, false)}
                              >
                                Falta
                              </button>
                            </div>
                          ) : (
                            <span className="campo-ajuda">Sem ações</span>
                          )}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        ) : sessao.agendados.length === 0 ? (
          <p className="campo-ajuda">Nenhum aluno agendado nesta sessão até o momento.</p>
        ) : (
          <ul style={{ margin: 0, paddingLeft: '1.25rem' }}>
            {sessao.agendados.map((nome, idx) => (
              <li key={`${nome}-${idx}`}>{nome}</li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
