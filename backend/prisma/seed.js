// Dados de exemplo para desenvolvimento.
// ATENÇÃO: apaga todos os dados do banco antes de inserir.
// As datas são relativas ao dia de hoje, para sempre haver sessões passadas e futuras.
// Todas as contas usam a senha de demonstração SENHA_DEMONSTRACAO.

const prisma = require('../src/comum/prisma');

const { hoje, somarDias } = require('../src/comum/datas');
const { gerarSessoes } = require('../src/oferta/geracaoSessoes');
const { gerarHashSenha } = require('../src/comum/autenticacao');

const SENHA_DEMONSTRACAO = 'monitoria123';

async function limparBanco() {
  await prisma.frequencia.deleteMany();
  await prisma.agendamento.deleteMany();
  await prisma.sessao.deleteMany();
  await prisma.horario.deleteMany();
  await prisma.oferta.deleteMany();
  await prisma.usuario.deleteMany();
}

async function criarOferta(monitor, dados, horarios, de, ate) {
  return prisma.oferta.create({
    data: {
      ...dados,
      dataInicio: de,
      dataFim: ate,
      monitorId: monitor.id,
      horarios: { create: horarios },
      sessoes: { create: gerarSessoes({ horarios, dataInicio: de, dataFim: ate, vagas: dados.vagas }) },
    },
    include: { sessoes: { orderBy: { inicio: 'asc' } } },
  });
}

async function main() {
  await limparBanco();

  const senhaHash = await gerarHashSenha(SENHA_DEMONSTRACAO);
  const usuario = (nome, email, papel) => prisma.usuario.create({ data: { nome, email, papel, senhaHash } });

  const [carla, diego] = await Promise.all([
    usuario('Carla Mendes', 'carla@estudante.ufla.br', 'MONITOR'),
    usuario('Diego Rocha', 'diego@estudante.ufla.br', 'MONITOR'),
  ]);
  const [ana, bruno, julia] = await Promise.all([
    usuario('Ana Souza', 'ana@estudante.ufla.br', 'ALUNO'),
    usuario('Bruno Lima', 'bruno@estudante.ufla.br', 'ALUNO'),
    usuario('Júlia Castro', 'julia@estudante.ufla.br', 'ALUNO'),
  ]);

  const dataHoje = hoje();

  const aed = await criarOferta(
    carla,
    {
      disciplina: 'Algoritmos e Estruturas de Dados I',
      codigoDisciplina: 'GCC216',
      descricao: 'Monitoria semanal de AED I',
      local: 'DCC - Sala 105',
      vagas: 3,
    },
    [
      { diaSemana: 'TER', horaInicio: '14:00', horaFim: '16:00' },
      { diaSemana: 'QUI', horaInicio: '14:00', horaFim: '16:00' },
    ],
    somarDias(dataHoje, -14),
    somarDias(dataHoje, 42),
  );

  const calculo = await criarOferta(
    diego,
    {
      disciplina: 'Cálculo I',
      codigoDisciplina: 'GEX104',
      local: 'https://meet.google.com/exemplo-calculo',
      vagas: 5,
    },
    [{ diaSemana: 'QUA', horaInicio: '19:00', horaFim: '20:30' }],
    somarDias(dataHoje, -14),
    somarDias(dataHoje, 42),
  );

  const agora = new Date();
  const passadas = aed.sessoes.filter((s) => s.fim < agora);
  const [proximaAed] = aed.sessoes.filter((s) => s.inicio > agora);
  const [proximaCalculo] = calculo.sessoes.filter((s) => s.inicio > agora);

  // Sessão passada com frequência registrada (presença e falta).
  const ultimaPassada = passadas.at(-1);
  await prisma.agendamento.create({
    data: {
      sessaoId: ultimaPassada.id,
      alunoId: ana.id,
      status: 'REALIZADO',
      frequencia: { create: { presente: true, observacao: 'Tirou dúvidas sobre árvores AVL' } },
    },
  });
  await prisma.agendamento.create({
    data: {
      sessaoId: ultimaPassada.id,
      alunoId: bruno.id,
      status: 'REALIZADO',
      frequencia: { create: { presente: false } },
    },
  });

  // Sessão passada aguardando registro de frequência pelo monitor.
  await prisma.agendamento.create({
    data: { sessaoId: passadas.at(-2).id, alunoId: julia.id },
  });

  // Próxima sessão de AED com 2 das 3 vagas ocupadas e um cancelamento.
  await prisma.agendamento.createMany({
    data: [
      { sessaoId: proximaAed.id, alunoId: ana.id },
      { sessaoId: proximaAed.id, alunoId: julia.id },
      { sessaoId: proximaAed.id, alunoId: bruno.id, status: 'CANCELADO' },
    ],
  });
  await prisma.agendamento.create({
    data: { sessaoId: proximaCalculo.id, alunoId: bruno.id },
  });

  // Uma sessão futura cancelada pelo monitor (ex.: feriado).
  await prisma.sessao.update({
    where: { id: aed.sessoes.at(-1).id },
    data: { status: 'CANCELADA' },
  });

  console.log(
    `Seed concluído: ${await prisma.usuario.count()} usuários (senha: ${SENHA_DEMONSTRACAO}), ${await prisma.oferta.count()} ofertas, ` +
      `${await prisma.sessao.count()} sessões, ${await prisma.agendamento.count()} agendamentos.`,
  );
}

main()
  .catch((erro) => {
    console.error(erro);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
