const prisma = require('../comum/prisma');
const { conflito, naoAutenticado, naoEncontrado } = require('../comum/erros');
const { gerarHashSenha, conferirSenha, gerarToken } = require('../comum/autenticacao');

function formatarUsuario(usuario) {
  return { id: usuario.id, nome: usuario.nome, email: usuario.email, papel: usuario.papel };
}

function sessao(usuario) {
  return { token: gerarToken(usuario), usuario: formatarUsuario(usuario) };
}

// Cadastro já devolve a sessão, para o usuário entrar direto.
async function criarUsuario({ nome, email, papel, senha }) {
  const existente = await prisma.usuario.findUnique({ where: { email } });
  if (existente) {
    throw conflito('EMAIL_JA_CADASTRADO', 'Já existe um usuário com este e-mail.');
  }
  const usuario = await prisma.usuario.create({
    data: { nome, email, papel, senhaHash: await gerarHashSenha(senha) },
  });
  return sessao(usuario);
}

// Mesma resposta para e-mail inexistente e senha errada, para não revelar e-mails cadastrados.
async function autenticar({ email, senha }) {
  const usuario = await prisma.usuario.findUnique({ where: { email } });
  if (!usuario || !(await conferirSenha(senha, usuario.senhaHash))) {
    throw naoAutenticado('CREDENCIAIS_INVALIDAS', 'E-mail ou senha incorretos.');
  }
  return sessao(usuario);
}

async function listarUsuarios({ papel }) {
  const usuarios = await prisma.usuario.findMany({ where: { papel }, orderBy: { nome: 'asc' } });
  return usuarios.map(formatarUsuario);
}

async function buscarUsuario(id) {
  const usuario = await prisma.usuario.findUnique({ where: { id } });
  if (!usuario) {
    throw naoEncontrado('USUARIO_NAO_ENCONTRADO', 'Usuário não encontrado.');
  }
  return formatarUsuario(usuario);
}

module.exports = { criarUsuario, autenticar, listarUsuarios, buscarUsuario, formatarUsuario };
