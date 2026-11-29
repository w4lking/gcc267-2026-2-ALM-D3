import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useUsuario } from './contextoUsuario';

export function Layout() {
  const { usuario, sair } = useUsuario();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  function aoSair() {
    sair();
    navigate('/login', { replace: true });
  }

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="app-header-inner">
          <Link to={usuario ? '/ofertas' : '/login'} className="app-brand">
            <span>Monitoria UFLA</span>
            <span className="app-brand-tag">GCC267</span>
          </Link>

          <nav className="app-nav" aria-label="Navegação principal">
            <NavLink
              to="/ofertas"
              className={({ isActive }) => `app-nav-link${isActive ? ' ativo' : ''}`}
            >
              Ofertas
            </NavLink>

            {usuario?.papel === 'ALUNO' && (
              <>
                <NavLink
                  to="/agendamentos"
                  className={({ isActive }) =>
                    `app-nav-link${isActive ? ' ativo' : ''}`
                  }
                >
                  Meus agendamentos
                </NavLink>
                <NavLink
                  to="/frequencia"
                  className={({ isActive }) =>
                    `app-nav-link${isActive ? ' ativo' : ''}`
                  }
                >
                  Minha frequência
                </NavLink>
              </>
            )}

            {usuario?.papel === 'MONITOR' && (
              <NavLink
                to="/minhas-ofertas"
                className={({ isActive }) => `app-nav-link${isActive ? ' ativo' : ''}`}
              >
                Minhas ofertas
              </NavLink>
            )}
          </nav>

          <div className="app-usuario-barra">
            {usuario ? (
              <>
                <div className="app-usuario-info">
                  <span>{usuario.nome}</span>
                  <span className="app-usuario-papel">
                    {usuario.papel === 'ALUNO' ? 'Aluno' : 'Monitor'}
                  </span>
                </div>
                <button type="button" className="btn-trocar-usuario" onClick={aoSair}>
                  Sair
                </button>
              </>
            ) : (
              pathname !== '/login' && (
                <Link to="/login" className="btn-trocar-usuario">
                  Entrar
                </Link>
              )
            )}
          </div>
        </div>
      </header>

      <main className="app-main">
        <Outlet />
      </main>

      <footer className="app-footer">
        Sistema de Monitoria e Atendimento ao Aluno — UFLA (GCC267)
      </footer>
    </div>
  );
}
