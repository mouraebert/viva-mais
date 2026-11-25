
import React, {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useRef,
    useState,
} from 'react';

import {
    Modal,
    Pressable,
    StyleSheet,
    Text,
    View,
} from 'react-native';

import { colors, radius } from '@/constants/themes';

type TipoNotificacao = 'success' | 'error' | 'warning' | 'info';

type Notificacao = {
  tipo: TipoNotificacao;
  titulo: string;
  mensagem: string;
};

type OpcoesConfirmacao = {
  titulo: string;
  mensagem: string;
  textoConfirmar?: string;
  textoCancelar?: string;
  destrutivo?: boolean;
};

type ContextoNotificacoes = {
  mostrarNotificacao: (
    tipo: TipoNotificacao,
    mensagem: string,
    titulo?: string
  ) => void;

  confirmar: (opcoes: OpcoesConfirmacao) => Promise<boolean>;
};

const NotificacoesContext = createContext<ContextoNotificacoes | null>(null);

export function useNotificacoes() {
  const contexto = useContext(NotificacoesContext);

  if (!contexto) {
    throw new Error(
      'useNotificacoes precisa ser usado dentro de NotificacoesProvider.'
    );
  }

  return contexto;
}

export function NotificacoesProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [notificacao, setNotificacao] = useState<Notificacao | null>(null);
  const [confirmacao, setConfirmacao] =
    useState<OpcoesConfirmacao | null>(null);

  const resolverConfirmacao = useRef<
    ((resultado: boolean) => void) | null
  >(null);

  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const fecharNotificacao = useCallback(() => {
    if (timer.current) {
      clearTimeout(timer.current);
      timer.current = null;
    }

    setNotificacao(null);
  }, []);

  const mostrarNotificacao = useCallback(
    (
      tipo: TipoNotificacao,
      mensagem: string,
      titulo?: string
    ) => {
      if (timer.current) {
        clearTimeout(timer.current);
      }

      const titulos: Record<TipoNotificacao, string> = {
        success: 'Tudo certo!',
        error: 'Ops! Algo deu errado',
        warning: 'Atenção',
        info: 'Informação',
      };

      setNotificacao({
        tipo,
        titulo: titulo || titulos[tipo],
        mensagem,
      });

      timer.current = setTimeout(() => {
        setNotificacao(null);
        timer.current = null;
      }, 3500);
    },
    []
  );

  const confirmar = useCallback(
    (opcoes: OpcoesConfirmacao): Promise<boolean> => {
      return new Promise((resolve) => {
        if (resolverConfirmacao.current) {
          resolverConfirmacao.current(false);
        }

        resolverConfirmacao.current = resolve;
        setConfirmacao(opcoes);
      });
    },
    []
  );

  const responderConfirmacao = useCallback((resultado: boolean) => {
    setConfirmacao(null);

    if (resolverConfirmacao.current) {
      resolverConfirmacao.current(resultado);
      resolverConfirmacao.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      if (timer.current) {
        clearTimeout(timer.current);
      }

      if (resolverConfirmacao.current) {
        resolverConfirmacao.current(false);
        resolverConfirmacao.current = null;
      }
    };
  }, []);

  const coresNotificacao: Record<
    TipoNotificacao,
    { fundo: string; detalhe: string; simbolo: string }
  > = {
    success: {
      fundo: '#EAF3ED',
      detalhe: '#47765A',
      simbolo: '✓',
    },
    error: {
      fundo: '#FCEBEC',
      detalhe: colors.danger,
      simbolo: '!',
    },
    warning: {
      fundo: '#F7F3E8',
      detalhe: '#98752D',
      simbolo: '!',
    },
    info: {
      fundo: colors.brancoLilas,
      detalhe: colors.violeta,
      simbolo: 'i',
    },
  };

  const estiloNotificacao = notificacao
    ? coresNotificacao[notificacao.tipo]
    : null;

  return (
    <NotificacoesContext.Provider
      value={{ mostrarNotificacao, confirmar }}
    >
      <View style={styles.container}>
        {children}

        {notificacao && estiloNotificacao && (
          <View
            style={[
              styles.notificacao,
              { backgroundColor: estiloNotificacao.fundo },
            ]}
          >
            <View
              style={[
                styles.iconeNotificacao,
                { backgroundColor: estiloNotificacao.detalhe },
              ]}
            >
              <Text style={styles.simbolo}>
                {estiloNotificacao.simbolo}
              </Text>
            </View>

            <View style={styles.conteudoNotificacao}>
              <Text
                style={[
                  styles.tituloNotificacao,
                  { color: estiloNotificacao.detalhe },
                ]}
              >
                {notificacao.titulo}
              </Text>

              <Text style={styles.mensagemNotificacao}>
                {notificacao.mensagem}
              </Text>
            </View>

            <Pressable
              onPress={fecharNotificacao}
              hitSlop={12}
              accessibilityLabel="Fechar notificação"
            >
              <Text style={styles.fecharNotificacao}>×</Text>
            </Pressable>
          </View>
        )}

        <Modal
          visible={!!confirmacao}
          transparent
          animationType="fade"
          statusBarTranslucent
          onRequestClose={() => responderConfirmacao(false)}
        >
          <View style={styles.modalFundo}>
            <View style={styles.modalCard}>
              <View style={styles.modalIcone}>
                <Text style={styles.modalIconeTexto}>?</Text>
              </View>

              <Text style={styles.modalTitulo}>
                {confirmacao?.titulo}
              </Text>

              <Text style={styles.modalMensagem}>
                {confirmacao?.mensagem}
              </Text>

              <View style={styles.modalBotoes}>
                <Pressable
                  style={styles.botaoCancelar}
                  onPress={() => responderConfirmacao(false)}
                >
                  <Text style={styles.textoCancelar}>
                    {confirmacao?.textoCancelar || 'Voltar'}
                  </Text>
                </Pressable>

                <Pressable
                  style={[
                    styles.botaoConfirmar,
                    confirmacao?.destrutivo && styles.botaoDestrutivo,
                  ]}
                  onPress={() => responderConfirmacao(true)}
                >
                  <Text style={styles.textoConfirmar}>
                    {confirmacao?.textoConfirmar || 'Confirmar'}
                  </Text>
                </Pressable>
              </View>
            </View>
          </View>
        </Modal>
      </View>
    </NotificacoesContext.Provider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },

  notificacao: {
    position: 'absolute',
    top: 54,
    left: 16,
    right: 16,
    zIndex: 9999,
    elevation: 10,
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },

  iconeNotificacao: {
    width: 34,
    height: 34,
    borderRadius: 17,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },

  simbolo: {
    color: '#FFFFFF',
    fontFamily: 'Nunito_900Black',
    fontSize: 18,
  },

  conteudoNotificacao: {
    flex: 1,
  },

  tituloNotificacao: {
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 14,
    marginBottom: 2,
  },

  mensagemNotificacao: {
    color: colors.text,
    fontFamily: 'Nunito_600SemiBold',
    fontSize: 13,
  },

  fecharNotificacao: {
    color: colors.textSec,
    fontSize: 24,
    paddingLeft: 8,
  },

  modalFundo: {
    flex: 1,
    backgroundColor: 'rgba(26, 26, 26, 0.42)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },

  modalCard: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: colors.fundoCard,
    borderRadius: 24,
    padding: 24,
    alignItems: 'center',
  },

  modalIcone: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: colors.brancoLilas,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },

  modalIconeTexto: {
    color: colors.violeta,
    fontFamily: 'Nunito_900Black',
    fontSize: 25,
  },

  modalTitulo: {
    color: colors.roxoFort,
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 19,
    textAlign: 'center',
  },

  modalMensagem: {
    color: colors.textSec,
    fontFamily: 'Nunito_600SemiBold',
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 21,
    marginTop: 10,
    marginBottom: 24,
  },

  modalBotoes: {
    width: '100%',
    flexDirection: 'row',
    gap: 10,
  },

  botaoCancelar: {
    flex: 1,
    height: 48,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },

  textoCancelar: {
    color: colors.textSec,
    fontFamily: 'Nunito_700Bold',
    fontSize: 14,
  },

  botaoConfirmar: {
    flex: 1,
    height: 48,
    borderRadius: radius.sm,
    backgroundColor: colors.violeta,
    alignItems: 'center',
    justifyContent: 'center',
  },

  botaoDestrutivo: {
    backgroundColor: colors.danger,
  },

  textoConfirmar: {
    color: '#FFFFFF',
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 14,
  },
});
