import { useCallback } from 'react';
import { Link } from 'react-router-dom';
import { BadgeStatus } from '../comum/BadgeStatus';
import { formatarIntervaloSessao } from '../comum/datas';
import { EstadoCarga } from '../comum/EstadoCarga';
import { EstadoErro } from '../comum/EstadoErro';
import { EstadoVazio } from '../comum/EstadoVazio';
import { useConsultaApi } from '../comum/useConsultaApi';
import type { FrequenciaAluno } from '../tipos';
import { listarMinhasFrequencias } from './api';

export function PaginaMinhaFrequencia() {
  const buscarFrequencias = useCallback(() => listarMinhasFrequencias(), []);
  const {
    dados: frequencias,
    carregando,
    erro,
    recarregar: carregar,
  } = useConsultaApi<FrequenciaAluno[]>(buscarFrequencias, []);

  const total = frequencias.length;
  const presencas = frequencias.filter((f) => f.presente).length;
  const faltas = total - presencas;
  const percentual = total > 0 ? Math.round((presencas / total) * 100) : 0;

  return (
    <div className="card-stack">
      <div className="pagina-topo">
        <div>
          <h1 className="pagina-titulo">Minha frequência</h1>
          <p className="pagina-subtitulo">
            Histórico de presenças e faltas registradas pelos monitores.
          </p>
        </div>
        <Link to="/agendamentos" className="btn btn-secundario">
          Meus agendamentos
        </Link>
      </div>

      {carregando ? (
        <EstadoCarga mensagem="Carregando histórico de frequência..." />
      ) : erro ? (
        <EstadoErro mensagem={erro} aoTentarNovamente={carregar} />
      ) : total === 0 ? (
        <EstadoVazio
          titulo="Nenhuma frequência registrada ainda"
          descricao="Após participar de uma sessão de monitoria, o monitor registrará sua presença aqui."
          acao={
            <Link to="/ofertas" className="btn btn-primario">
              Ver ofertas disponíveis
            </Link>
          }
        />
      ) : (
        <>
          <section className="grade-resumo" aria-label="Resumo de frequência">
            <div className="stat-card">
              <span className="stat-rotulo">Registros</span>
              <span className="stat-valor">{total}</span>
            </div>
            <div className="stat-card">
              <span className="stat-rotulo">Presenças</span>
              <span className="stat-valor">{presencas}</span>
            </div>
            <div className="stat-card">
              <span className="stat-rotulo">Faltas</span>
              <span className="stat-valor">{faltas}</span>
            </div>
            <div className="stat-card">
              <span className="stat-rotulo">Aproveitamento</span>
              <span className="stat-valor">{percentual}%</span>
            </div>
          </section>

          <section className="card card-stack" aria-label="Registros de frequência">
            <h2 className="secao-titulo">Histórico por sessão</h2>
            <div className="tabela-wrapper">
              <table className="tabela">
                <thead>
                  <tr>
                    <th>Disciplina</th>
                    <th>Monitor</th>
                    <th>Sessão</th>
                    <th>Situação</th>
                    <th>Observação</th>
                  </tr>
                </thead>
                <tbody>
                  {frequencias.map((item) => (
                    <tr key={item.id}>
                      <td>
                        <div>
                          <span className="badge badge-info">
                            {item.oferta.codigoDisciplina}
                          </span>{' '}
                          <strong>{item.oferta.disciplina}</strong>
                        </div>
                      </td>
                      <td>{item.oferta.monitor.nome}</td>
                      <td>
                        {formatarIntervaloSessao(item.sessao.inicio, item.sessao.fim)}
                      </td>
                      <td>
                        <BadgeStatus
                          status={item.presente ? 'PRESENTE' : 'FALTA'}
                        />
                      </td>
                      <td>{item.observacao || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
