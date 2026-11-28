# ADR-0005 — Login com e-mail e senha

## Status

Aceito. Substitui o [ADR-0003](0003-identificacao-simplificada.md).

## Contexto

O ADR-0003 adotou uma identificação sem senha para o MVP: o usuário escolhia quem era
numa lista ("entrar como") e o frontend enviava o `id` no cabeçalho `X-Usuario-Id`.
Isso permitiu implementar e testar as regras por papel rapidamente, mas:

- qualquer pessoa podia se passar por qualquer usuário;
- a lista pública de usuários expunha nomes e e-mails de todos;
- na apresentação do produto, a tela "entrar como" parecia inacabada.

Como a identificação estava isolada em `backend/src/comum/identificacao.js`, a troca por
autenticação real afeta apenas esse ponto, as rotas de usuário e a tela de entrada.

## Decisão

- Login por **e-mail e senha**: `POST /auth/login` devolve `{ token, usuario }`.
- Cadastro (`POST /usuarios`) exige senha de 6 a 72 caracteres e já devolve a sessão.
- Senhas guardadas só como hash **bcrypt** (`bcryptjs`, custo 10), no campo `Usuario.senhaHash`.
- Token **JWT** assinado com `JWT_SEGREDO` (variável de ambiente), validade de 8 horas,
  enviado em `Authorization: Bearer <token>`.
- O middleware `identificarUsuario` passa a ler o token; token inválido, expirado ou de
  usuário removido responde `401 TOKEN_INVALIDO`, e rotas que exigem login sem token
  respondem `401 AUTENTICACAO_OBRIGATORIA`.
- Login com e-mail inexistente ou senha errada recebe a mesma resposta
  (`401 CREDENCIAIS_INVALIDAS`), para não revelar quais e-mails estão cadastrados.
- `GET /usuarios` e `GET /usuarios/:id` passam a exigir login; `GET /auth/eu` devolve o
  usuário do token.
- O seed cria as contas de demonstração com a senha `monitoria123`. O frontend lista essas
  contas na tela de login **apenas em desenvolvimento** (`import.meta.env.DEV`).

## Consequências

- A identidade do usuário passa a ser comprovada; as regras por papel e por dono ficam
  efetivamente protegidas.
- O token fica no `localStorage` do navegador: simples, mas exposto a scripts injetados
  (XSS). Aceitável para o projeto; em produção, considerar cookie `HttpOnly`.
- Não há recuperação de senha nem revogação de token antes da expiração; ficam para depois.
- `JWT_SEGREDO` é obrigatório em produção. Em desenvolvimento, um `.env` antigo sem a
  variável continua funcionando com um segredo padrão e um aviso no console.
- Bancos existentes recebem `senhaHash` vazio pela migration; esses usuários só entram
  depois de `npm run db:seed` (ou de um novo cadastro).
