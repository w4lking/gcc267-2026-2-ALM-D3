import { useCallback, useState } from 'react';
import { Link } from 'react-router-dom';
import { cancelarAgendamento, listarMeusAgendamentos } from '../agendamento/api';
import { BadgeStatus } from '../comum/BadgeStatus';
import { ConfirmacaoInline } from '../comum/ConfirmacaoInline';
import { formatarIntervaloSessao, sessaoJaIniciou } from '../comum/datas';
import { extrairMensagemErro } from '../comum/erros';
import { EstadoCarga } from '../comum/EstadoCarga';
import { EstadoErro } from '../comum/EstadoErro';
import { EstadoVazio } from '../comum/EstadoVazio';
import { useConsultaApi } from '../comum/useConsultaApi';
import type { AgendamentoAluno } from '../tipos';

export function PaginaMeusAgendamentos() {
  const buscarAgendamentos = useCallback(() => listarMeusAgendamentos(), []);
  const {
    dados: agendamentos,
    carregando,
    erro,
    recarregar: carregar,
  } = useConsultaApi<AgendamentoAluno[]>(buscarAgendamentos, []);

  const [confirmandoId, setConfirmandoId] = useState<number | null>(null);
  const [cancelandoId, setCancelandoId] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<{
    tipo: 'sucesso' | 'erro';
    texto: string;
  } | null>(null);

  async function confirmarCancelamento(id: number) {
    setCancelandoId(id);
    setFeedback(null);
    try {
      await cancelarAgendamento(id);
      setConfirmandoId(null);
      setFeedback({
        tipo: 'sucesso',
        texto: 'Agendamento cancelado com sucesso. A vaga foi liberada.',
      });
      await carregar();
    } catch (err) {
      setFeedback({ tipo: 'erro', texto: extrairMensagemErro(err) });
    } finally {
      setCancelandoId(null);
    }
  }

  const agora = new Date();
  const proximos = agendamentos.filter(
    (a) => !sessaoJaIniciou(a.sessao.inicio, agora),
  );
  const passados = agendamentos
    .filter((a) => sessaoJaIniciou(a.sessao.inicio, agora))
    .reverse();

  return (
    <div className="card-stack">
      <div className="pagina-topo">
        <div>
          <h1 className="pagina-titulo">Meus agendamentos</h1>
          <p className="pagina-subtitulo">
            Acompanhe suas reservas futuras e o histórico das sessões anteriores.
          </p>
        </div>
        <Link to="/ofertas" className="btn btn-primario">
          Explorar ofertas
        </Link>
      </div>

      {feedback && (
        <div
          className={`alerta ${feedback.tipo === 'sucesso' ? 'alerta-sucesso' : 'alerta-erro'}`}
          role="alert"
        >
          {feedback.texto}
        </div>
      )}

      {carregando ? (
        <EstadoCarga mensagem="Carregando seus agendamentos..." />
      ) : erro ? (
        <EstadoErro mensagem={erro} aoTentarNovamente={carregar} />
      ) : agendamentos.length === 0 ? (
        <EstadoVazio
          titulo="Você ainda não possui agendamentos"
          descricao="Escolha uma oferta aberta e reserve um horário em uma sessão disponível."
          acao={
            <Link to="/ofertas" className="btn btn-primario">
              Ver ofertas disponíveis
            </Link>
          }
        />
      ) : (
        <div className="card-stack">
          <section className="card card-stack" aria-label="Próximos agendamentos">
            <div className="pagina-topo">
              <h2 className="secao-titulo">Próximos agendamentos</h2>
              <span className="badge badge-info">{proximos.length}</span>
            </div>

            {proximos.length === 0 ? (
              <p className="campo-ajuda">
                Você não tem agendamentos previstos para sessões futuras.
              </p>
            ) : (
              <div className="card-stack">
                {proximos.map((ag) => (
                  <article key={ag.id} className="sessao-item">
                    <div className="card-stack" style={{ gap: '0.35rem', flex: '1 1 320px' }}>
                      <div className="acoes-linha">
                        <span className="badge badge-info">
                          {ag.oferta.codigoDisciplina}
                        </span>
                        <strong>{ag.oferta.disciplina}</strong>
                        <BadgeStatus status={ag.status} />
                        {ag.sessao.status === 'CANCELADA' && (
                          <BadgeStatus status="CANCELADA" rotulo="Sessão cancelada" />
                        )}
                      </div>

                      <div className="meta-lista">
                        <span className="meta-item">
                          <strong>Data:</strong>{' '}
                          {formatarIntervaloSessao(ag.sessao.inicio, ag.sessao.fim)}
                        </span>
                        <span className="meta-item">
                          <strong>Local:</strong> {ag.oferta.local}
                        </span>
                        <span className="meta-item">
                          <strong>Monitor:</strong> {ag.oferta.monitor.nome}
                        </span>
                      </div>

                      {confirmandoId === ag.id && (
                        <ConfirmacaoInline
                          mensagem="Deseja cancelar este agendamento? Sua vaga será liberada para outros alunos."
                          textoConfirmar="Confirmar cancelamento"
                          carregando={cancelandoId === ag.id}
                          aoConfirmar={() => confirmarCancelamento(ag.id)}
                          aoCancelar={() => setConfirmandoId(null)}
                        />
                      )}
                    </div>

                    <div className="acoes-linha">
                      <Link
                        to={`/sessoes/${ag.sessao.id}`}
                        className="btn btn-secundario btn-pequeno"
                      >
                        Ver sessão
                      </Link>
                      {ag.status === 'AGENDADO' && confirmandoId !== ag.id && (
                        <button
                          type="button"
                          className="btn btn-perigo-suave btn-pequeno"
                          onClick={() => setConfirmandoId(ag.id)}
                        >
                          Cancelar agendamento
                        </button>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          <section className="card card-stack" aria-label="Agendamentos passados">
            <div className="pagina-topo">
              <h2 className="secao-titulo">Agendamentos passados</h2>
              <span className="badge badge-neutro">{passados.length}</span>
            </div>

            {passados.length === 0 ? (
              <p className="campo-ajuda">
                Você ainda não participou de sessões anteriores.
              </p>
            ) : (
              <div className="card-stack">
                {passados.map((ag) => (
                  <article key={ag.id} className="sessao-item">
                    <div className="card-stack" style={{ gap: '0.35rem', flex: '1 1 320px' }}>
                      <div className="acoes-linha">
                        <span className="badge badge-info">
                          {ag.oferta.codigoDisciplina}
                        </span>
                        <strong>{ag.oferta.disciplina}</strong>
                        <BadgeStatus status={ag.status} />
                        {ag.frequencia && (
                          <BadgeStatus
                            status={ag.frequencia.presente ? 'PRESENTE' : 'FALTA'}
                          />
                        )}
                      </div>

                      <div className="meta-lista">
                        <span className="meta-item">
                          <strong>Data:</strong>{' '}
                          {formatarIntervaloSessao(ag.sessao.inicio, ag.sessao.fim)}
                        </span>
                        <span className="meta-item">
                          <strong>Local:</strong> {ag.oferta.local}
                        </span>
                        <span className="meta-item">
                          <strong>Monitor:</strong> {ag.oferta.monitor.nome}
                        </span>
                      </div>

                      {ag.frequencia?.observacao && (
                        <p className="campo-ajuda">
                          <strong>Observação do monitor:</strong>{' '}
                          {ag.frequencia.observacao}
                        </p>
                      )}
                    </div>

                    <div className="acoes-linha">
                      <Link
                        to={`/sessoes/${ag.sessao.id}`}
                        className="btn btn-secundario btn-pequeno"
                      >
                        Ver sessão
                      </Link>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
