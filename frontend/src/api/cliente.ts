import type { ErroRespostaApi } from '../tipos';
import { ErroHttp } from '../comum/erros';

const URL_BASE_API = (
  (import.meta.env.VITE_API_URL as string | undefined) || 'http://localhost:3000'
).replace(/\/+$/, '');

export const CHAVE_USUARIO_STORAGE = 'monitoria_usuario_atual';

type CallbackUsuarioInvalido = (mensagem: string) => void;

let callbackUsuarioInvalido: CallbackUsuarioInvalido | null = null;

export function registrarCallbackUsuarioInvalido(cb: CallbackUsuarioInvalido | null): void {
  callbackUsuarioInvalido = cb;
}

export function obterUsuarioIdSalvo(): number | null {
  try {
    const bruto = localStorage.getItem(CHAVE_USUARIO_STORAGE);
    if (!bruto) return null;
    const parsed = JSON.parse(bruto) as { id?: unknown };
    return typeof parsed.id === 'number' && Number.isInteger(parsed.id) && parsed.id > 0
      ? parsed.id
      : null;
  } catch {
    return null;
  }
}

interface OpcoesRequisicao extends Omit<RequestInit, 'body'> {
  body?: unknown;
  ignorarUsuario?: boolean;
}

export async function requisicaoApi<T>(
  caminho: string,
  opcoes: OpcoesRequisicao = {},
): Promise<T> {
  const { body, headers: headersCustomizados, ignorarUsuario = false, ...resto } = opcoes;

  const headers = new Headers(headersCustomizados);
  if (body !== undefined && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  if (!ignorarUsuario) {
    const usuarioId = obterUsuarioIdSalvo();
    if (usuarioId !== null && !headers.has('X-Usuario-Id')) {
      headers.set('X-Usuario-Id', String(usuarioId));
    }
  }

  let resposta: Response;
  try {
    resposta = await fetch(`${URL_BASE_API}${caminho}`, {
      ...resto,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ErroHttp(
      0,
      'CONEXAO_INDISPONIVEL',
      'Não foi possível conectar ao servidor da API. Verifique se o backend está em execução.',
    );
  }

  const texto = await resposta.text();
  let dados: unknown = null;
  if (texto) {
    try {
      dados = JSON.parse(texto);
    } catch {
      dados = null;
    }
  }

  if (!resposta.ok) {
    const erroApi = (dados as Partial<ErroRespostaApi> | null)?.erro;
    const codigo = erroApi?.codigo ?? `HTTP_${resposta.status}`;
    const mensagem =
      erroApi?.mensagem ?? `A requisição falhou com status ${resposta.status}.`;

    if (resposta.status === 401 && codigo === 'USUARIO_INVALIDO') {
      try {
        localStorage.removeItem(CHAVE_USUARIO_STORAGE);
      } catch {
        // Ignora falha de acesso ao storage
      }
      if (callbackUsuarioInvalido) {
        callbackUsuarioInvalido(
          'O usuário selecionado não existe mais no banco. Escolha um usuário para continuar.',
        );
      }
    }

    throw new ErroHttp(resposta.status, codigo, mensagem);
  }

  return dados as T;
}

export function montarQuery(
  parametros: Record<string, string | number | undefined | null>,
): string {
  const busca = new URLSearchParams();
  for (const [chave, valor] of Object.entries(parametros)) {
    if (valor !== undefined && valor !== null && String(valor).trim() !== '') {
      busca.set(chave, String(valor));
    }
  }
  const resultado = busca.toString();
  return resultado ? `?${resultado}` : '';
}
