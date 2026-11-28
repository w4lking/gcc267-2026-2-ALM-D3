import { useCallback, useEffect, useRef, useState } from 'react';
import { extrairMensagemErro } from './erros';

export interface ResultadoConsulta<T> {
  dados: T;
  setDados: React.Dispatch<React.SetStateAction<T>>;
  carregando: boolean;
  erro: string | null;
  recarregar: () => Promise<void>;
}

export function useConsultaApi<T>(
  buscador: () => Promise<T>,
  valorInicial: T,
  habilitado = true,
): ResultadoConsulta<T> {
  const [dados, setDados] = useState<T>(valorInicial);
  const [carregando, setCarregando] = useState<boolean>(habilitado);
  const [erro, setErro] = useState<string | null>(null);
  const buscadorRef = useRef(buscador);
  // Com dados já na tela, recarregar (após uma ação) não troca a página pelo
  // estado de carregamento, para não perder a posição de rolagem.
  const temDadosRef = useRef(false);

  useEffect(() => {
    buscadorRef.current = buscador;
  });

  const recarregar = useCallback(async () => {
    if (!habilitado) return;
    if (!temDadosRef.current) setCarregando(true);
    setErro(null);
    try {
      const resultado = await buscadorRef.current();
      setDados(resultado);
      temDadosRef.current = true;
    } catch (err) {
      temDadosRef.current = false;
      setErro(extrairMensagemErro(err));
    } finally {
      setCarregando(false);
    }
  }, [habilitado]);

  useEffect(() => {
    if (!habilitado) return;
    let cancelado = false;

    void Promise.resolve().then(async () => {
      if (cancelado) return;
      temDadosRef.current = false;
      setCarregando(true);
      setErro(null);
      try {
        const resultado = await buscador();
        if (!cancelado) {
          setDados(resultado);
          temDadosRef.current = true;
        }
      } catch (err) {
        if (!cancelado) {
          setErro(extrairMensagemErro(err));
        }
      } finally {
        if (!cancelado) {
          setCarregando(false);
        }
      }
    });

    return () => {
      cancelado = true;
    };
  }, [buscador, habilitado]);

  return { dados, setDados, carregando, erro, recarregar };
}
