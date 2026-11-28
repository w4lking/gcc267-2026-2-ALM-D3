const { test, describe, beforeEach, after } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');

const { prisma, limparBanco, encerrarBanco } = require('./ajuda/banco');
const { criarUsuario, como } = require('./ajuda/fabrica');
const app = require('../src/app');

beforeEach(limparBanco);
after(encerrarBanco);

function assertErro(resposta, status, codigo) {
  assert.equal(resposta.status, status, JSON.stringify(resposta.body));
  assert.equal(resposta.body.erro.codigo, codigo);
}

const cadastrar = (corpo) =>
  request(app).post('/usuarios').send({ nome: 'Ana Souza', email: 'ana@ufla.br', papel: 'ALUNO', senha: 'segredo1', ...corpo });

describe('cadastro (POST /usuarios)', () => {
  test('cria o usuário, guarda só o hash da senha e já devolve a sessão', async () => {
    const resposta = await cadastrar({ nome: '  Ana Souza ', email: 'Ana@UFLA.br' });

    assert.equal(resposta.status, 201, JSON.stringify(resposta.body));
    assert.equal(typeof resposta.body.token, 'string');
    assert.deepEqual(
      { ...resposta.body.usuario, id: undefined },
      { id: undefined, nome: 'Ana Souza', email: 'ana@ufla.br', papel: 'ALUNO' },
    );
    assert.equal(resposta.body.usuario.senhaHash, undefined);

    const salvo = await prisma.usuario.findUnique({ where: { email: 'ana@ufla.br' } });
    assert.match(salvo.senhaHash, /^\$2[aby]\$/);
    assert.notEqual(salvo.senhaHash, 'segredo1');

    const eu = await request(app).get('/auth/eu').set('Authorization', `Bearer ${resposta.body.token}`);
    assert.equal(eu.body.email, 'ana@ufla.br');
  });

  test('e-mail repetido responde 409 EMAIL_JA_CADASTRADO', async () => {
    await cadastrar();
    assertErro(await cadastrar({ email: 'ANA@ufla.br', papel: 'MONITOR' }), 409, 'EMAIL_JA_CADASTRADO');
  });

  test('valida os campos com 400 DADOS_INVALIDOS', async () => {
    for (const corpo of [
      { nome: '' },
      { email: 'nao-e-email' },
      { papel: 'PROFESSOR' },
      { senha: '12345' },
      { senha: 'x'.repeat(73) },
      { senha: undefined },
    ]) {
      assertErro(await cadastrar(corpo), 400, 'DADOS_INVALIDOS');
    }
    assertErro(await request(app).post('/usuarios'), 400, 'DADOS_INVALIDOS');
  });
});

describe('login (POST /auth/login)', () => {
  beforeEach(() => cadastrar({ senha: ' com espaço ' }));

  test('credenciais corretas devolvem token e usuário', async () => {
    const resposta = await request(app).post('/auth/login').send({ email: 'ANA@ufla.br', senha: ' com espaço ' });

    assert.equal(resposta.status, 200, JSON.stringify(resposta.body));
    assert.equal(resposta.body.usuario.nome, 'Ana Souza');
    const eu = await request(app).get('/auth/eu').set('Authorization', `Bearer ${resposta.body.token}`);
    assert.equal(eu.status, 200);
  });

  test('senha errada e e-mail inexistente dão a mesma resposta 401', async () => {
    const senhaErrada = await request(app).post('/auth/login').send({ email: 'ana@ufla.br', senha: 'com espaço' });
    const semConta = await request(app).post('/auth/login').send({ email: 'ninguem@ufla.br', senha: ' com espaço ' });

    assertErro(senhaErrada, 401, 'CREDENCIAIS_INVALIDAS');
    assertErro(semConta, 401, 'CREDENCIAIS_INVALIDAS');
    assert.equal(senhaErrada.body.erro.mensagem, semConta.body.erro.mensagem);
  });

  test('usuário sem senha cadastrada não consegue entrar', async () => {
    await criarUsuario('ALUNO', 'Antigo');
    const antigo = await prisma.usuario.findFirst({ where: { nome: 'Antigo' } });
    const resposta = await request(app).post('/auth/login').send({ email: antigo.email, senha: 'qualquer1' });
    assertErro(resposta, 401, 'CREDENCIAIS_INVALIDAS');
  });

  test('corpo incompleto responde 400', async () => {
    assertErro(await request(app).post('/auth/login').send({ email: 'ana@ufla.br' }), 400, 'DADOS_INVALIDOS');
    assertErro(await request(app).post('/auth/login').send({ senha: 'x' }), 400, 'DADOS_INVALIDOS');
  });
});

describe('consulta de usuários', () => {
  test('GET /auth/eu exige login', async () => {
    assertErro(await request(app).get('/auth/eu'), 401, 'AUTENTICACAO_OBRIGATORIA');
  });

  test('GET /usuarios exige login, ordena por nome e filtra por papel', async () => {
    const carla = await criarUsuario('MONITOR', 'Carla');
    await criarUsuario('ALUNO', 'Ana');
    await criarUsuario('ALUNO', 'Bruno');

    assertErro(await request(app).get('/usuarios'), 401, 'AUTENTICACAO_OBRIGATORIA');

    const todos = await request(app).get('/usuarios').set(como(carla));
    assert.deepEqual(todos.body.map((u) => u.nome), ['Ana', 'Bruno', 'Carla']);
    assert.ok(todos.body.every((u) => u.senhaHash === undefined));

    const monitores = await request(app).get('/usuarios?papel=MONITOR').set(como(carla));
    assert.deepEqual(monitores.body.map((u) => u.nome), ['Carla']);
    assertErro(await request(app).get('/usuarios?papel=OUTRO').set(como(carla)), 400, 'DADOS_INVALIDOS');
  });

  test('GET /usuarios/:id detalha ou responde 404', async () => {
    const ana = await criarUsuario('ALUNO', 'Ana');

    const resposta = await request(app).get(`/usuarios/${ana.id}`).set(como(ana));
    assert.equal(resposta.status, 200);
    assert.equal(resposta.body.nome, 'Ana');

    assertErro(await request(app).get(`/usuarios/${ana.id + 100}`).set(como(ana)), 404, 'USUARIO_NAO_ENCONTRADO');
    assertErro(await request(app).get('/usuarios/abc').set(como(ana)), 400, 'DADOS_INVALIDOS');
  });
});
