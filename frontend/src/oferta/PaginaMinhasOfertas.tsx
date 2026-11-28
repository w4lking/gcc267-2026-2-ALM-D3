import { useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { listarAgendamentosDaSessao } from '../agendamento/api';
import { BadgeStatus } from '../comum/BadgeStatus';
import { useUsuario } from '../comum/contextoUsuario';
import {
  formatarDataCivil,
  formatarHorarioSemanal,
  formatarIntervaloSessao,
  sessaoJaIniciou,
} from '../comum/datas';
import { EstadoCarga } from '../comum/EstadoCarga';
import { EstadoErro } from '../comum/EstadoErro';
import { EstadoVazio } from '../comum/EstadoVazio';
import { useConsultaApi } from '../comum/useConsultaApi';
import type { Oferta } from '../tipos';
import { listarOfertas, listarSessoesDaOferta } from './api';

interface ResumoPendenciaOferta {
  sessoesComPendencia: number;
  agendamentosPendentes: number;
}

interface DadosMinhasOfertas {
  ofertas: Oferta[];
  pendenciasPorOferta: Record<number, ResumoPendenciaOferta>;
}

export function PaginaMinhasOfertas() {
  const { usuario } = useUsuario();
  const navigate = useNavigate();

  const buscarMinhasOfertas = useCallback(async (): Promise<DadosMinhasOfertas> => {
    if (!usuario) {
      return { ofertas: [], pendenciasPorOferta: {} };
    }
    const lista = await listarOfertas({ monitorId: usuario.id });
    const mapaPendencias: Record<number, ResumoPendenciaOferta> = {};

    await Promise.all(
      lista.map(async (oferta) => {
        try {
          const sessoes = await listarSessoesDaOferta(oferta.id, oferta.dataInicio);
          const iniciadas = sessoes.filter(
            (s) => s.status === 'PREVISTA' && sessaoJaIniciou(s.inicio),
          );
          if (iniciadas.length === 0) return;

          const agendamentosPorSessao = await Promise.all(
            iniciadas.map((s) => listarAgendamentosDaSessao(s.id)),
          );
          let sessoesComPendencia = 0;
          let agendamentosPendentes = 0;
          for (const listaAg of agendamentosPorSessao) {
            const pendentes = listaAg.filter((a) => a.status === 'AGENDADO').length;
            if (pendentes > 0) {
              sessoesComPendencia += 1;
              agendamentosPendentes += pendentes;
            }
          }
          if (agendamentosPendentes > 0) {
            mapaPendencias[oferta.id] = {
              sessoesComPendencia,
              agendamentosPendentes,
            };
          }
        } catch {
          // Não bloqueia listagem principal caso a checagem auxiliar falhe
        }
      }),
    );

    return { ofertas: lista, pendenciasPorOferta: mapaPendencias };
  }, [usuario]);

  const {
    dados: { ofertas, pendenciasPorOferta },
    carregando,
    erro,
    recarregar: carregar,
  } = useConsultaApi<DadosMinhasOfertas>(
    buscarMinhasOfertas,
    { ofertas: [], pendenciasPorOferta: {} },
    Boolean(usuario),
  );

  return (
    <div className="card-stack">
      <div className="pagina-topo">
        <div>
          <h1 className="pagina-titulo">Minhas ofertas</h1>
          <p className="pagina-subtitulo">
            Gerencie suas monitorias, sessões futuras e registros de frequência.
          </p>
        </div>

        <button
          type="button"
          className="btn btn-primario"
          onClick={() => navigate('/minhas-ofertas/nova')}
        >
          + Nova oferta
        </button>
      </div>

      {carregando ? (
        <EstadoCarga mensagem="Carregando suas ofertas..." />
      ) : erro ? (
        <EstadoErro mensagem={erro} aoTentarNovamente={carregar} />
      ) : ofertas.length === 0 ? (
        <EstadoVazio
          titulo="Você ainda não criou nenhuma oferta"
          descricao="Crie uma oferta de monitoria informando o período e os horários semanais."
          acao={
            <Link to="/minhas-ofertas/nova" className="btn btn-primario">
              Criar primeira oferta
            </Link>
          }
        />
      ) : (
        <div className="grade-cards">
          {ofertas.map((oferta) => {
            const pendencia = pendenciasPorOferta[oferta.id];
            return (
              <article key={oferta.id} className="card card-stack">
                <div className="pagina-topo">
                  <span className="badge badge-info">{oferta.codigoDisciplina}</span>
                  <div className="acoes-linha">
                    {pendencia && (
                      <BadgeStatus
                        status="LOTADA"
                        rotulo={`${pendencia.agendamentosPendentes} freq. pendente(s)`}
                      />
                    )}
                    <BadgeStatus status={oferta.status} />
                  </div>
                </div>

                <div>
                  <h2 className="secao-titulo">{oferta.disciplina}</h2>
                  <p className="campo-ajuda">
                    Período: {formatarDataCivil(oferta.dataInicio)} a{' '}
                    {formatarDataCivil(oferta.dataFim)}
                  </p>
                </div>

                <div className="meta-lista">
                  <span className="meta-item">
                    <strong>Local:</strong> {oferta.local}
                  </span>
                  <span className="meta-item">
                    <strong>Vagas:</strong> {oferta.vagas} por sessão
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

                {pendencia && (
                  <div className="alerta alerta-aviso">
                    <span>
                      Há {pendencia.sessoesComPendencia} sessão(ões) já iniciada(s)
                      aguardando registro de frequência.
                    </span>
                  </div>
                )}

                <div className="campo-ajuda">
                  {oferta.proximaSessao ? (
                    <>
                      <strong>Próxima sessão:</strong>{' '}
                      {formatarIntervaloSessao(
                        oferta.proximaSessao.inicio,
                        oferta.proximaSessao.fim,
                      )}{' '}
                      ({oferta.proximaSessao.vagasDisponiveis} vaga(s) livre(s))
                    </>
                  ) : (
                    'Sem próximas sessões previstas'
                  )}
                </div>

                <div className="acoes-linha" style={{ marginTop: 'auto' }}>
                  <Link
                    to={`/ofertas/${oferta.id}`}
                    className="btn btn-primario btn-pequeno"
                  >
                    Gerenciar oferta
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
