// Senhas (bcrypt) e tokens de acesso (JWT) do login por e-mail e senha (ADR-0005).

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const CUSTO_BCRYPT = 10;
const VALIDADE_TOKEN = '8h';
const SEGREDO_DESENVOLVIMENTO = 'segredo-de-desenvolvimento-troque-no-env';

let avisouSegredo = false;

// Em produção o JWT_SEGREDO é obrigatório. Em desenvolvimento e testes, um .env antigo
// sem a variável continua funcionando, com aviso.
function segredo() {
  if (process.env.JWT_SEGREDO) return process.env.JWT_SEGREDO;
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Defina JWT_SEGREDO no ambiente de produção.');
  }
  if (!avisouSegredo && process.env.NODE_ENV !== 'test') {
    console.warn('JWT_SEGREDO não definido no .env; usando o segredo de desenvolvimento.');
    avisouSegredo = true;
  }
  return SEGREDO_DESENVOLVIMENTO;
}

function gerarHashSenha(senha) {
  return bcrypt.hash(senha, CUSTO_BCRYPT);
}

function conferirSenha(senha, hash) {
  return hash ? bcrypt.compare(senha, hash) : Promise.resolve(false);
}

function gerarToken(usuario) {
  return jwt.sign({ sub: String(usuario.id) }, segredo(), { expiresIn: VALIDADE_TOKEN });
}

// Devolve o id do usuário do token, ou null se o token for inválido ou estiver expirado.
function lerToken(token) {
  try {
    const { sub } = jwt.verify(token, segredo());
    const id = Number(sub);
    return Number.isInteger(id) && id > 0 ? id : null;
  } catch {
    return null;
  }
}

module.exports = { gerarHashSenha, conferirSenha, gerarToken, lerToken };
