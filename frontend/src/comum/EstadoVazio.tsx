import type { ReactNode } from 'react';

interface EstadoVazioProps {
  titulo: string;
  descricao?: string;
  acao?: ReactNode;
}

export function EstadoVazio({ titulo, descricao, acao }: EstadoVazioProps) {
  return (
    <div className="estado-box">
      <strong>{titulo}</strong>
      {descricao && <span>{descricao}</span>}
      {acao}
    </div>
  );
}
