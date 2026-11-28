import { useCallback, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { listarAgendamentosDaSessao } from '../agendamento/api';
import { BadgeStatus } from '../comum/BadgeStatus';
import { formatarIntervaloSessao, sessaoJaIniciou } from '../comum/datas';
import { extrairMensagemErro } from '../comum/erros';
import { EstadoCarga } from '../comum/EstadoCarga';
import { EstadoErro } from '../comum/EstadoErro';
import { useConsultaApi } from '../comum/useConsultaApi';
import type {
  AgendamentoSessaoMonitor,
  FrequenciaMonitor,
  Oferta,
  Sessao,
} from '../tipos';
import { listarFrequenciasDaOferta, registrarFrequencia } from './api';

interface PainelFrequenciaOfertaProps {
  oferta: Oferta;
  sessoes: Sessao[];
}

interface ResumoPorAluno {
  alunoId: number;
  nome: string;
  email: string;
  presencas: number;
  faltas: number;
  total: number;
  percentual: number;
}

interface DadosPainelFrequencia {
  agendamentosPorSessao: Record<number, AgendamentoSessaoMonitor[]>;
  resumoFrequencias: FrequenciaMonitor[];
}

export function PainelFrequenciaOferta({
  oferta,
  sessoes,
}: PainelFrequenciaOfertaProps) {
  const sessoesIniciadas = useMemo(
    () =>
      sessoes
        .filter((s) => s.status === 'PREVISTA' && sessaoJaIniciou(s.inicio))
        .slice()
        .reverse(),
    [sessoes],
  );

  const idsIniciadasChave = sessoesIniciadas.map((s) => s.id).join(',');

  const buscarDadosPainel = useCallback(async (): Promise<DadosPainelFrequencia> => {
    const ids = idsIniciadasChave
      ? idsIniciadasChave.split(',').map((v) => Number(v))
      : [];
    const [resumo, listasAgendamentos] = await Promise.all([
      listarFrequenciasDaOferta(oferta.id),
      Promise.all(ids.map((id) => listarAgendamentosDaSessao(id))),
    ]);

    const mapa: Record<number, AgendamentoSessaoMonitor[]> = {};
    ids.forEach((id, idx) => {
      mapa[id] = listasAgendamentos[idx] ?? [];
    });

    return { resumoFrequencias: resumo, agendamentosPorSessao: mapa };
  }, [oferta.id, idsIniciadasChave]);

  const {
    dados: { agendamentosPorSessao, resumoFrequencias },
    carregando,
    erro,
    recarregar: carregarDados,
  } = useConsultaApi<DadosPainelFrequencia>(buscarDadosPainel, {
    agendamentosPorSessao: {},
    resumoFrequencias: [],
  });

  const [observacoes, setObservacoes] = useState<Record<number, string>>({});
  const [registrandoId, setRegistrandoId] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<{
    tipo: 'sucesso' | 'erro';
    texto: string;
  } | null>(null);

  async function aoRegistrar(agendamentoId: number, presente: boolean) {
    setRegistrandoId(agendamentoId);
    setFeedback(null);
    const observacaoTexto = (observacoes[agendamentoId] ?? '').trim();

    try {
      await registrarFrequencia({
        agendamentoId,
        presente,
        observacao: observacaoTexto || undefined,
      });
      setFeedback({
        tipo: 'sucesso',
        texto: `Frequência registrada como ${presente ? 'Presente' : 'Falta'}.`,
      });
      setObservacoes((atual) => {
        const copia = { ...atual };
        delete copia[agendamentoId];
        return copia;
      });
      await carregarDados();
    } catch (err) {
      setFeedback({ tipo: 'erro', texto: extrairMensagemErro(err) });
    } finally {
      setRegistrandoId(null);
    }
  }

  const mapaAlunos = new Map<number, ResumoPorAluno>();
  for (const freq of resumoFrequencias) {
    const atual = mapaAlunos.get(freq.aluno.id) ?? {
      alunoId: freq.aluno.id,
      nome: freq.aluno.nome,
      email: freq.aluno.email,
      presencas: 0,
      faltas: 0,
      total: 0,
      percentual: 0,
    };
    atual.total += 1;
    if (freq.presente) {
      atual.presencas += 1;
    } else {
      atual.faltas += 1;
    }
    atual.percentual = Math.round((atual.presencas / atual.total) * 100);
    mapaAlunos.set(freq.aluno.id, atual);
  }
  const resumoPorAluno = Array.from(mapaAlunos.values()).sort((a, b) =>
    a.nome.localeCompare(b.nome, 'pt-BR'),
  );

  return (
    <section
      className="card card-stack"
      id="painel-frequencia"
      aria-label="Registro e resumo de frequência"
    >
      <div>
        <h2 className="secao-titulo">Frequência da oferta</h2>
        <p className="campo-ajuda">
          Registre presença ou falta nas sessões já iniciadas e acompanhe o resumo dos
          alunos.
        </p>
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
        <EstadoCarga mensagem="Carregando sessões e registros de frequência..." />
      ) : erro ? (
        <EstadoErro mensagem={erro} aoTentarNovamente={carregarDados} />
      ) : (
        <div className="card-stack">
          <div className="card-stack">
            <h3 className="secao-titulo" style={{ fontSize: '1.02rem' }}>
              Sessões iniciadas para registro
            </h3>

            {sessoesIniciadas.length === 0 ? (
              <p className="campo-ajuda">
                Ainda não há sessões iniciadas nesta oferta para registrar frequência.
              </p>
            ) : (
              sessoesIniciadas.map((sessao) => {
                const agendamentos = agendamentosPorSessao[sessao.id] ?? [];
                const pendentes = agendamentos.filter(
                  (a) => a.status === 'AGENDADO',
                ).length;

                return (
                  <div
                    key={sessao.id}
                    className="card card-stack"
                    style={{ backgroundColor: 'var(--cor-superficie-alt)' }}
                  >
                    <div className="pagina-topo">
                      <div>
                        <strong>
                          {formatarIntervaloSessao(sessao.inicio, sessao.fim)}
                        </strong>
                      </div>
                      <div className="acoes-linha">
                        {pendentes > 0 ? (
                          <BadgeStatus
                            status="LOTADA"
                            rotulo={`${pendentes} pendente(s)`}
                          />
                        ) : (
                          <BadgeStatus
                            status="REALIZADO"
                            rotulo="Sem pendências"
                          />
                        )}
                        <Link
                          to={`/sessoes/${sessao.id}`}
                          className="btn btn-secundario btn-pequeno"
                        >
                          Ver sessão
                        </Link>
                      </div>
                    </div>

                    {agendamentos.length === 0 ? (
                      <p className="campo-ajuda">
                        Nenhum aluno agendado nesta sessão.
                      </p>
                    ) : (
                      <div className="card-stack">
                        {agendamentos.map((ag) => (
                          <div key={ag.id} className="sessao-item">
                            <div
                              className="card-stack"
                              style={{ gap: '0.25rem', flex: '1 1 240px' }}
                            >
                              <div className="acoes-linha">
                                <strong>{ag.aluno.nome}</strong>
                                <BadgeStatus status={ag.status} />
                                {ag.frequencia && (
                                  <BadgeStatus
                                    status={
                                      ag.frequencia.presente ? 'PRESENTE' : 'FALTA'
                                    }
                                  />
                                )}
                              </div>
                              <span className="campo-ajuda">{ag.aluno.email}</span>
                              {ag.frequencia?.observacao && (
                                <span className="campo-ajuda">
                                  <strong>Observação:</strong>{' '}
                                  {ag.frequencia.observacao}
                                </span>
                              )}
                            </div>

                            {ag.status === 'AGENDADO' && !ag.frequencia && (
                              <div
                                className="acoes-linha"
                                style={{ flex: '1 1 320px', justifyContent: 'flex-end' }}
                              >
                                <input
                                  type="text"
                                  className="campo-entrada"
                                  style={{ maxWidth: '240px' }}
                                  aria-label={`Observação para ${ag.aluno.nome}`}
                                  placeholder="Observação (opcional)"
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
                                  onClick={() => aoRegistrar(ag.id, true)}
                                >
                                  Presente
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-perigo-suave btn-pequeno"
                                  disabled={registrandoId === ag.id}
                                  onClick={() => aoRegistrar(ag.id, false)}
                                >
                                  Falta
                                </button>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>

          <div className="card-stack">
            <h3 className="secao-titulo" style={{ fontSize: '1.02rem' }}>
              Resumo de frequência da oferta
            </h3>

            {resumoFrequencias.length === 0 ? (
              <p className="campo-ajuda">
                Nenhuma frequência registrada nesta oferta até o momento.
              </p>
            ) : (
              <>
                <div className="tabela-wrapper">
                  <table className="tabela">
                    <thead>
                      <tr>
                        <th>Aluno</th>
                        <th>Presenças</th>
                        <th>Faltas</th>
                        <th>Total</th>
                        <th>Percentual</th>
                      </tr>
                    </thead>
                    <tbody>
                      {resumoPorAluno.map((linha) => (
                        <tr key={linha.alunoId}>
                          <td>
                            <strong>{linha.nome}</strong>
                            <div className="campo-ajuda">{linha.email}</div>
                          </td>
                          <td>{linha.presencas}</td>
                          <td>{linha.faltas}</td>
                          <td>{linha.total}</td>
                          <td>
                            <BadgeStatus
                              status={linha.percentual >= 75 ? 'PRESENTE' : 'LOTADA'}
                              rotulo={`${linha.percentual}%`}
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="tabela-wrapper">
                  <table className="tabela">
                    <thead>
                      <tr>
                        <th>Aluno</th>
                        <th>Sessão</th>
                        <th>Situação</th>
                        <th>Observação</th>
                      </tr>
                    </thead>
                    <tbody>
                      {resumoFrequencias.map((freq) => (
                        <tr key={freq.id}>
                          <td>{freq.aluno.nome}</td>
                          <td>
                            {formatarIntervaloSessao(
                              freq.sessao.inicio,
                              freq.sessao.fim,
                            )}
                          </td>
                          <td>
                            <BadgeStatus
                              status={freq.presente ? 'PRESENTE' : 'FALTA'}
                            />
                          </td>
                          <td>{freq.observacao || '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
