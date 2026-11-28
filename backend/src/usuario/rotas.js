const { Router } = require('express');

const { exigirUsuario } = require('../comum/identificacao');
const { inteiroPositivo, texto, opcao, invalido } = require('../comum/validacao');
const servico = require('./servico');

const PAPEIS = ['ALUNO', 'MONITOR'];
const FORMATO_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SENHA_MINIMO = 6;
const SENHA_MAXIMO = 72; // limite do bcrypt

const rotas = Router();

function lerEmail(valor) {
  const email = texto(valor, 'email').toLowerCase();
  if (!FORMATO_EMAIL.test(email)) {
    throw invalido('"email" não é um e-mail válido.');
  }
  return email;
}

function lerSenha(valor) {
  if (typeof valor !== 'string' || valor.length < SENHA_MINIMO || valor.length > SENHA_MAXIMO) {
    throw invalido(`"senha" deve ter entre ${SENHA_MINIMO} e ${SENHA_MAXIMO} caracteres.`);
  }
  return valor;
}

rotas.post('/auth/login', async (req, res) => {
  const corpo = req.body ?? {};
  const email = texto(corpo.email, 'email').toLowerCase();
  // Sem trim: a senha é comparada exatamente como foi cadastrada.
  if (typeof corpo.senha !== 'string' || corpo.senha === '') {
    throw invalido('"senha" é obrigatória.');
  }
  res.json(await servico.autenticar({ email, senha: corpo.senha }));
});

rotas.get('/auth/eu', exigirUsuario, (req, res) => {
  res.json(servico.formatarUsuario(req.usuario));
});

rotas.post('/usuarios', async (req, res) => {
  const corpo = req.body ?? {};
  const resultado = await servico.criarUsuario({
    nome: texto(corpo.nome, 'nome'),
    email: lerEmail(corpo.email),
    papel: opcao(corpo.papel, 'papel', PAPEIS),
    senha: lerSenha(corpo.senha),
  });
  res.status(201).json(resultado);
});

rotas.get('/usuarios', exigirUsuario, async (req, res) => {
  const papel = opcao(req.query.papel, 'papel', PAPEIS, { obrigatorio: false });
  res.json(await servico.listarUsuarios({ papel }));
});

rotas.get('/usuarios/:id', exigirUsuario, async (req, res) => {
  res.json(await servico.buscarUsuario(inteiroPositivo(req.params.id, 'id')));
});

module.exports = rotas;
