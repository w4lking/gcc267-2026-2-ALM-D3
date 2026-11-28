import { BrowserRouter, Link, Navigate, Route, Routes } from 'react-router-dom';
import { PaginaMeusAgendamentos } from './agendamento/PaginaMeusAgendamentos';
import './App.css';
import { useUsuario } from './comum/contextoUsuario';
import { Layout } from './comum/Layout';
import { ProvedorUsuario } from './comum/ProvedorUsuario';
import { RotaProtegida } from './comum/RotaProtegida';
import { PaginaMinhaFrequencia } from './frequencia/PaginaMinhaFrequencia';
import { PaginaDetalheOferta } from './oferta/PaginaDetalheOferta';
import { PaginaDetalheSessao } from './oferta/PaginaDetalheSessao';
import { PaginaMinhasOfertas } from './oferta/PaginaMinhasOfertas';
import { PaginaNovaOferta } from './oferta/PaginaNovaOferta';
import { PaginaOfertas } from './oferta/PaginaOfertas';
import { PaginaEntrarComo } from './usuario/PaginaEntrarComo';

function RotaInicial() {
  const { usuario } = useUsuario();
  return <Navigate to={usuario ? '/ofertas' : '/entrar'} replace />;
}

function PaginaNaoEncontrada() {
  return (
    <section className="card card-stack">
      <h1 className="pagina-titulo">Página não encontrada</h1>
      <p className="pagina-subtitulo">
        O endereço acessado não existe neste aplicativo.
      </p>
      <div>
        <Link to="/ofertas" className="btn btn-primario">
          Ir para Ofertas
        </Link>
      </div>
    </section>
  );
}

function App() {
  return (
    <BrowserRouter>
      <ProvedorUsuario>
        <Routes>
          <Route element={<Layout />}>
            <Route path="/" element={<RotaInicial />} />
            <Route path="/entrar" element={<PaginaEntrarComo />} />
            <Route path="/ofertas" element={<PaginaOfertas />} />
            <Route path="/ofertas/:id" element={<PaginaDetalheOferta />} />
            <Route
              path="/sessoes/:id"
              element={
                <RotaProtegida>
                  <PaginaDetalheSessao />
                </RotaProtegida>
              }
            />
            <Route
              path="/agendamentos"
              element={
                <RotaProtegida papelPermitido="ALUNO">
                  <PaginaMeusAgendamentos />
                </RotaProtegida>
              }
            />
            <Route
              path="/frequencia"
              element={
                <RotaProtegida papelPermitido="ALUNO">
                  <PaginaMinhaFrequencia />
                </RotaProtegida>
              }
            />
            <Route
              path="/minhas-ofertas"
              element={
                <RotaProtegida papelPermitido="MONITOR">
                  <PaginaMinhasOfertas />
                </RotaProtegida>
              }
            />
            <Route
              path="/minhas-ofertas/nova"
              element={
                <RotaProtegida papelPermitido="MONITOR">
                  <PaginaNovaOferta />
                </RotaProtegida>
              }
            />
            <Route path="*" element={<PaginaNaoEncontrada />} />
          </Route>
        </Routes>
      </ProvedorUsuario>
    </BrowserRouter>
  );
}

export default App;
