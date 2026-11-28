type VarianteBadge = 'sucesso' | 'aviso' | 'erro' | 'info' | 'neutro';

const MAPA_ROTULOS: Record<string, { rotulo: string; variante: VarianteBadge }> = {
  ABERTA: { rotulo: 'Aberta', variante: 'sucesso' },
  ENCERRADA: { rotulo: 'Encerrada', variante: 'neutro' },
  PREVISTA: { rotulo: 'Prevista', variante: 'info' },
  CANCELADA: { rotulo: 'Cancelada', variante: 'erro' },
  AGENDADO: { rotulo: 'Agendado', variante: 'info' },
  CANCELADO: { rotulo: 'Cancelado', variante: 'erro' },
  REALIZADO: { rotulo: 'Realizado', variante: 'sucesso' },
  PRESENTE: { rotulo: 'Presente', variante: 'sucesso' },
  FALTA: { rotulo: 'Falta', variante: 'erro' },
  LOTADA: { rotulo: 'Lotada', variante: 'aviso' },
  ALUNO: { rotulo: 'Aluno', variante: 'info' },
  MONITOR: { rotulo: 'Monitor', variante: 'sucesso' },
};

interface BadgeStatusProps {
  status: string;
  rotulo?: string;
  variante?: VarianteBadge;
}

export function BadgeStatus({ status, rotulo, variante }: BadgeStatusProps) {
  const padrao = MAPA_ROTULOS[status] ?? {
    rotulo: status,
    variante: 'neutro' as VarianteBadge,
  };
  const varianteFinal = variante ?? padrao.variante;
  const rotuloFinal = rotulo ?? padrao.rotulo;

  return <span className={`badge badge-${varianteFinal}`}>{rotuloFinal}</span>;
}
