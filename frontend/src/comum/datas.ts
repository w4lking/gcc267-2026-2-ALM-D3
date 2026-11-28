import type { DiaSemana, Horario } from '../tipos';

const FUSO_BRASILIA = 'America/Sao_Paulo';

export const NOMES_DIA_SEMANA: Record<DiaSemana, string> = {
  SEG: 'Seg',
  TER: 'Ter',
  QUA: 'Qua',
  QUI: 'Qui',
  SEX: 'Sex',
  SAB: 'Sáb',
};

export const NOMES_COMPLETOS_DIA_SEMANA: Record<DiaSemana, string> = {
  SEG: 'Segunda-feira',
  TER: 'Terça-feira',
  QUA: 'Quarta-feira',
  QUI: 'Quinta-feira',
  SEX: 'Sexta-feira',
  SAB: 'Sábado',
};

export const DIAS_SEMANA_ORDENADOS: DiaSemana[] = ['SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SAB'];

export function formatarDataHoraBrasilia(iso: string): string {
  return new Date(iso).toLocaleString('pt-BR', {
    timeZone: FUSO_BRASILIA,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatarDataBrasilia(iso: string): string {
  return new Date(iso).toLocaleDateString('pt-BR', {
    timeZone: FUSO_BRASILIA,
    weekday: 'short',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

export function formatarHoraBrasilia(iso: string): string {
  return new Date(iso).toLocaleTimeString('pt-BR', {
    timeZone: FUSO_BRASILIA,
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatarIntervaloSessao(inicioIso: string, fimIso: string): string {
  return `${formatarDataBrasilia(inicioIso)} · ${formatarHoraBrasilia(inicioIso)}–${formatarHoraBrasilia(fimIso)}`;
}

// Formata AAAA-MM-DD sem deslocamento de fuso.
export function formatarDataCivil(data: string): string {
  const partes = data.split('-');
  if (partes.length !== 3) return data;
  const [ano, mes, dia] = partes;
  return `${dia}/${mes}/${ano}`;
}

export function formatarHorarioSemanal(horario: Horario): string {
  return `${NOMES_DIA_SEMANA[horario.diaSemana]} ${horario.horaInicio}–${horario.horaFim}`;
}

export function sessaoJaIniciou(inicioIso: string, agora = new Date()): boolean {
  return new Date(inicioIso).getTime() <= agora.getTime();
}

export function hojeBrasiliaIso(): string {
  const agora = new Date();
  const brasiliaMs = agora.getTime() - 3 * 60 * 60 * 1000;
  return new Date(brasiliaMs).toISOString().slice(0, 10);
}

export function somarDiasIso(dataIso: string, dias: number): string {
  const base = new Date(`${dataIso}T00:00:00Z`);
  base.setUTCDate(base.getUTCDate() + dias);
  return base.toISOString().slice(0, 10);
}
