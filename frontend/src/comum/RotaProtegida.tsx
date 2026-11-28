import type { ReactNode } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import type { Papel } from '../tipos';
import { useUsuario } from './contextoUsuario';

interface RotaProtegidaProps {
  papelPermitido?: Papel;
  children: ReactNode;
}

export function RotaProtegida({ papelPermitido, children }: RotaProtegidaProps) {
  const { usuario } = useUsuario();
  const location = useLocation();

  if (!usuario) {
    return <Navigate to="/login" replace state={{ de: location.pathname }} />;
  }

  if (papelPermitido && usuario.papel !== papelPermitido) {
    return (
      <section className="card card-stack">
        <h1 className="secao-titulo">Área restrita</h1>
        <p>
          Esta página é exclusiva para usuários com papel{' '}
          <strong>{papelPermitido === 'ALUNO' ? 'Aluno' : 'Monitor'}</strong>. Você
          está conectado como <strong>{usuario.nome}</strong> ({usuario.papel}).
        </p>
        <div className="acoes-linha">
          <Link to="/ofertas" className="btn btn-primario">
            Ir para Ofertas
          </Link>
          <Link to="/login" className="btn btn-secundario">
            Entrar com outra conta
          </Link>
        </div>
      </section>
    );
  }

  return <>{children}</>;
}
