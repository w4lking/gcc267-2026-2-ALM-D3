import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  DIAS_SEMANA_ORDENADOS,
  NOMES_COMPLETOS_DIA_SEMANA,
  hojeBrasiliaIso,
  somarDiasIso,
} from '../comum/datas';
import { extrairMensagemErro } from '../comum/erros';
import type { DiaSemana, Horario, OfertaCriada } from '../tipos';
import { criarOferta } from './api';

export function PaginaNovaOferta() {
  const hoje = hojeBrasiliaIso();
  const [disciplina, setDisciplina] = useState('');
  const [codigoDisciplina, setCodigoDisciplina] = useState('');
  const [descricao, setDescricao] = useState('');
  const [local, setLocal] = useState('');
  const [vagas, setVagas] = useState('5');
  const [dataInicio, setDataInicio] = useState(() => somarDiasIso(hoje, 1));
  const [dataFim, setDataFim] = useState(() => somarDiasIso(hoje, 29));
  const [horarios, setHorarios] = useState<Horario[]>([
    { diaSemana: 'TER', horaInicio: '14:00', horaFim: '16:00' },
  ]);

  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [ofertaCriada, setOfertaCriada] = useState<OfertaCriada | null>(null);

  function adicionarHorario() {
    setHorarios((atual) => [
      ...atual,
      { diaSemana: 'QUI', horaInicio: '14:00', horaFim: '16:00' },
    ]);
  }

  function removerHorario(indice: number) {
    setHorarios((atual) => atual.filter((_, i) => i !== indice));
  }

  function atualizarHorario(
    indice: number,
    campo: keyof Horario,
    valor: string,
  ) {
    setHorarios((atual) =>
      atual.map((item, i) =>
        i === indice
          ? {
              ...item,
              [campo]: campo === 'diaSemana' ? (valor as DiaSemana) : valor,
            }
          : item,
      ),
    );
  }

  async function aoEnviar(evento: FormEvent) {
    evento.preventDefault();
    setEnviando(true);
    setErro(null);

    try {
      const criada = await criarOferta({
        disciplina,
        codigoDisciplina,
        descricao: descricao.trim() ? descricao : undefined,
        local,
        vagas: Number(vagas),
        dataInicio,
        dataFim,
        horarios,
      });
      setOfertaCriada(criada);
    } catch (err) {
      setErro(extrairMensagemErro(err));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="card-stack">
      <div className="pagina-topo">
        <div>
          <h1 className="pagina-titulo">Nova oferta de monitoria</h1>
          <p className="pagina-subtitulo">
            Defina a disciplina, o período (máximo de 6 meses) e os horários semanais.
          </p>
        </div>
        <Link to="/minhas-ofertas" className="btn btn-secundario">
          Voltar para Minhas ofertas
        </Link>
      </div>

      {ofertaCriada ? (
        <section className="card card-stack" aria-live="polite">
          <div className="alerta alerta-sucesso">
            <div>
              <strong>Oferta criada com sucesso!</strong> Foram geradas{' '}
              <strong>{ofertaCriada.totalSessoes} sessão(ões)</strong> para{' '}
              {ofertaCriada.codigoDisciplina} — {ofertaCriada.disciplina}.
            </div>
          </div>

          <div className="acoes-linha">
            <Link to={`/ofertas/${ofertaCriada.id}`} className="btn btn-primario">
              Abrir oferta criada
            </Link>
            <Link to="/minhas-ofertas" className="btn btn-secundario">
              Ir para Minhas ofertas
            </Link>
          </div>
        </section>
      ) : (
        <section className="card">
          <form className="formulario" onSubmit={aoEnviar}>
            <div className="campo-linha">
              <div className="campo-grupo">
                <label htmlFor="oferta-disciplina" className="campo-rotulo">
                  Disciplina
                </label>
                <input
                  id="oferta-disciplina"
                  type="text"
                  className="campo-entrada"
                  placeholder="Ex.: Estruturas de Dados"
                  value={disciplina}
                  onChange={(e) => setDisciplina(e.target.value)}
                  required
                />
              </div>

              <div className="campo-grupo">
                <label htmlFor="oferta-codigo" className="campo-rotulo">
                  Código da disciplina
                </label>
                <input
                  id="oferta-codigo"
                  type="text"
                  className="campo-entrada"
                  placeholder="Ex.: GCC109"
                  maxLength={20}
                  value={codigoDisciplina}
                  onChange={(e) => setCodigoDisciplina(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="campo-grupo">
              <label htmlFor="oferta-descricao" className="campo-rotulo">
                Descrição (opcional)
              </label>
              <textarea
                id="oferta-descricao"
                className="campo-textarea"
                rows={2}
                placeholder="Assuntos abordados, orientações para os alunos..."
                value={descricao}
                onChange={(e) => setDescricao(e.target.value)}
              />
            </div>

            <div className="campo-linha">
              <div className="campo-grupo">
                <label htmlFor="oferta-local" className="campo-rotulo">
                  Local ou link da reunião
                </label>
                <input
                  id="oferta-local"
                  type="text"
                  className="campo-entrada"
                  placeholder="Ex.: DCC - Sala 105 ou link do Meet"
                  value={local}
                  onChange={(e) => setLocal(e.target.value)}
                  required
                />
              </div>

              <div className="campo-grupo">
                <label htmlFor="oferta-vagas" className="campo-rotulo">
                  Vagas por sessão
                </label>
                <input
                  id="oferta-vagas"
                  type="number"
                  className="campo-entrada"
                  min={1}
                  value={vagas}
                  onChange={(e) => setVagas(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="campo-linha">
              <div className="campo-grupo">
                <label htmlFor="oferta-inicio" className="campo-rotulo">
                  Data de início
                </label>
                <input
                  id="oferta-inicio"
                  type="date"
                  className="campo-entrada"
                  value={dataInicio}
                  onChange={(e) => setDataInicio(e.target.value)}
                  required
                />
              </div>

              <div className="campo-grupo">
                <label htmlFor="oferta-fim" className="campo-rotulo">
                  Data de término
                </label>
                <input
                  id="oferta-fim"
                  type="date"
                  className="campo-entrada"
                  value={dataFim}
                  onChange={(e) => setDataFim(e.target.value)}
                  required
                />
                <span className="campo-ajuda">
                  Período máximo de 6 meses; horários não podem ser alterados depois.
                </span>
              </div>
            </div>

            <div className="card-stack">
              <div className="pagina-topo">
                <div>
                  <h2 className="secao-titulo">Horários semanais</h2>
                  <p className="campo-ajuda">
                    Informe ao menos um horário (fuso de Brasília).
                  </p>
                </div>
                <button
                  type="button"
                  className="btn btn-secundario btn-pequeno"
                  onClick={adicionarHorario}
                >
                  + Adicionar horário
                </button>
              </div>

              {horarios.map((horario, indice) => (
                <div key={indice} className="linha-horario-form">
                  <div className="campo-grupo">
                    <label
                      htmlFor={`dia-${indice}`}
                      className="campo-rotulo"
                    >
                      Dia da semana
                    </label>
                    <select
                      id={`dia-${indice}`}
                      className="campo-select"
                      value={horario.diaSemana}
                      onChange={(e) =>
                        atualizarHorario(indice, 'diaSemana', e.target.value)
                      }
                    >
                      {DIAS_SEMANA_ORDENADOS.map((dia) => (
                        <option key={dia} value={dia}>
                          {NOMES_COMPLETOS_DIA_SEMANA[dia]}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="campo-grupo">
                    <label
                      htmlFor={`hora-inicio-${indice}`}
                      className="campo-rotulo"
                    >
                      Início
                    </label>
                    <input
                      id={`hora-inicio-${indice}`}
                      type="time"
                      className="campo-entrada"
                      value={horario.horaInicio}
                      onChange={(e) =>
                        atualizarHorario(indice, 'horaInicio', e.target.value)
                      }
                      required
                    />
                  </div>

                  <div className="campo-grupo">
                    <label
                      htmlFor={`hora-fim-${indice}`}
                      className="campo-rotulo"
                    >
                      Término
                    </label>
                    <input
                      id={`hora-fim-${indice}`}
                      type="time"
                      className="campo-entrada"
                      value={horario.horaFim}
                      onChange={(e) =>
                        atualizarHorario(indice, 'horaFim', e.target.value)
                      }
                      required
                    />
                  </div>

                  <button
                    type="button"
                    className="btn btn-perigo-suave btn-pequeno"
                    disabled={horarios.length <= 1}
                    onClick={() => removerHorario(indice)}
                  >
                    Remover
                  </button>
                </div>
              ))}
            </div>

            {erro && (
              <div className="alerta alerta-erro" role="alert">
                {erro}
              </div>
            )}

            <div className="acoes-linha">
              <button
                type="submit"
                className="btn btn-primario"
                disabled={enviando}
              >
                {enviando ? 'Criando oferta...' : 'Criar oferta'}
              </button>
              <Link to="/minhas-ofertas" className="btn btn-secundario">
                Cancelar
              </Link>
            </div>
          </form>
        </section>
      )}
    </div>
  );
}
