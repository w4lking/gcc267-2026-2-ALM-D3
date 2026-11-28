import { useCallback, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { BadgeStatus } from '../comum/BadgeStatus';
import { useUsuario } from '../comum/contextoUsuario';
import { formatarHorarioSemanal, formatarIntervaloSessao } from '../comum/datas';
import { EstadoCarga } from '../comum/EstadoCarga';
import { EstadoErro } from '../comum/EstadoErro';
import { EstadoVazio } from '../comum/EstadoVazio';
import { useConsultaApi } from '../comum/useConsultaApi';
import type { Oferta, StatusOferta } from '../tipos';
import { listarOfertas } from './api';

type FiltroStatus = StatusOferta | 'TODAS';

export function PaginaOfertas() {
  const { usuario } = useUsuario();
  const [statusFiltro, setStatusFiltro] = useState<FiltroStatus>('ABERTA');
  const [codigoInput, setCodigoInput] = useState('');
  const [codigoAplicado, setCodigoAplicado] = useState('');

  const buscarOfertas = useCallback(
    () =>
      listarOfertas({
        status: statusFiltro === 'TODAS' ? undefined : statusFiltro,
        codigoDisciplina: codigoAplicado || undefined,
      }),
    [statusFiltro, codigoAplicado],
  );

  const {
    dados: ofertas,
    carregando,
    erro,
    recarregar: carregar,
  } = useConsultaApi<Oferta[]>(buscarOfertas, []);

  function aoFiltrarCodigo(evento: FormEvent) {
    evento.preventDefault();
    setCodigoAplicado(codigoInput.trim().toUpperCase());
  }

  function limparFiltros() {
    setCodigoInput('');
    setCodigoAplicado('');
    setStatusFiltro('ABERTA');
  }

  return (
    <div className="card-stack">
      <div className="pagina-topo">
        <div>
          <h1 className="pagina-titulo">Ofertas de monitoria</h1>
          <p className="pagina-subtitulo">
            Consulte as disciplinas disponíveis, horários semanais e próximas sessões.
          </p>
        </div>

        {usuario?.papel === 'MONITOR' && (
          <Link to="/minhas-ofertas/nova" className="btn btn-primario">
            + Nova oferta
          </Link>
        )}
      </div>

      <section className="card card-stack" aria-label="Filtros de ofertas">
        <form className="barra-filtros" onSubmit={aoFiltrarCodigo}>
          <div className="campo-grupo" style={{ flex: '1 1 220px' }}>
            <label htmlFor="filtro-codigo" className="campo-rotulo">
              Código da disciplina
            </label>
            <input
              id="filtro-codigo"
              type="text"
              className="campo-entrada"
              placeholder="Ex.: GCC216"
              value={codigoInput}
              onChange={(e) => setCodigoInput(e.target.value)}
            />
          </div>

          <div className="campo-grupo">
            <span className="campo-rotulo">Situação</span>
            <div className="abas" role="group" aria-label="Filtrar por status da oferta">
              <button
                type="button"
                className={`aba-btn${statusFiltro === 'ABERTA' ? ' ativa' : ''}`}
                onClick={() => setStatusFiltro('ABERTA')}
              >
                Abertas
              </button>
              <button
                type="button"
                className={`aba-btn${statusFiltro === 'ENCERRADA' ? ' ativa' : ''}`}
                onClick={() => setStatusFiltro('ENCERRADA')}
              >
                Encerradas
              </button>
              <button
                type="button"
                className={`aba-btn${statusFiltro === 'TODAS' ? ' ativa' : ''}`}
                onClick={() => setStatusFiltro('TODAS')}
              >
                Todas
              </button>
            </div>
          </div>

          <div className="acoes-linha">
            <button type="submit" className="btn btn-primario">
              Filtrar
            </button>
            {(codigoAplicado || statusFiltro !== 'ABERTA') && (
              <button
                type="button"
                className="btn btn-secundario"
                onClick={limparFiltros}
              >
                Limpar
              </button>
            )}
          </div>
        </form>
      </section>

      {carregando ? (
        <EstadoCarga mensagem="Buscando ofertas de monitoria..." />
      ) : erro ? (
        <EstadoErro mensagem={erro} aoTentarNovamente={carregar} />
      ) : ofertas.length === 0 ? (
        <EstadoVazio
          titulo="Nenhuma oferta encontrada"
          descricao={
            codigoAplicado
              ? `Não há ofertas para o código "${codigoAplicado}" com o filtro atual.`
              : 'Nenhuma oferta corresponde aos filtros selecionados.'
          }
          acao={
            (codigoAplicado || statusFiltro !== 'ABERTA') && (
              <button
                type="button"
                className="btn btn-secundario"
                onClick={limparFiltros}
              >
                Ver ofertas abertas
              </button>
            )
          }
        />
      ) : (
        <div className="grade-cards">
          {ofertas.map((oferta) => (
            <article key={oferta.id} className="card card-stack">
              <div className="pagina-topo">
                <span className="badge badge-info">{oferta.codigoDisciplina}</span>
                <BadgeStatus status={oferta.status} />
              </div>

              <div>
                <h2 className="secao-titulo">{oferta.disciplina}</h2>
                <p className="campo-ajuda">Monitor: {oferta.monitor.nome}</p>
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
                  Ver detalhes e sessões
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
