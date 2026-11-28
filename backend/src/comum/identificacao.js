// Identificação do usuário pelo token de acesso: Authorization: Bearer <token> (ADR-0005).

const prisma = require('./prisma');
const { naoAutenticado, proibido } = require('./erros');
const { lerToken } = require('./autenticacao');

// Global: anexa o usuário em req.usuario (ou null, se não veio token).
// Token inválido, expirado ou de usuário removido responde 401 em qualquer rota.
async function identificarUsuario(req, res, next) {
  const cabecalho = req.get('Authorization');
  req.usuario = null;

  if (cabecalho === undefined) {
    return next();
  }

  const [tipo, token] = cabecalho.split(' ');
  const id = tipo === 'Bearer' && token ? lerToken(token) : null;
  const usuario = id ? await prisma.usuario.findUnique({ where: { id } }) : null;

  if (!usuario) {
    throw naoAutenticado('TOKEN_INVALIDO', 'Sessão inválida ou expirada. Faça login novamente.');
  }

  req.usuario = usuario;
  next();
}

// Por rota: exige que a requisição tenha um usuário autenticado.
function exigirUsuario(req, res, next) {
  if (!req.usuario) {
    throw naoAutenticado('AUTENTICACAO_OBRIGATORIA', 'Faça login para continuar.');
  }
  next();
}

// Por rota: exige usuário autenticado com um dos papéis informados.
function exigirPapel(...papeis) {
  return (req, res, next) => {
    exigirUsuario(req, res, () => {
      if (!papeis.includes(req.usuario.papel)) {
        throw proibido('PAPEL_NAO_PERMITIDO', `Operação permitida apenas para: ${papeis.join(', ')}.`);
      }
      next();
    });
  };
}

module.exports = { identificarUsuario, exigirUsuario, exigirPapel };
