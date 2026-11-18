
import { API_URL } from '@/constants/api';
import {
  colors,
  componentes,
  espacamentos,
  tipografia
} from '@/constants/themes';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

type Usuario = {
  id: number;
  nome: string;
  email: string;
  tipo: string;
};

type Atendimento = {
  id: number;
  acompanhanteId: number;
  data: string;
  horario: string;
  local: string;
  observacao: string | null;
  status: string;
};

type Acompanhante = {
  id: number;
  nome: string;
};

type AtendimentoComAcompanhante = Atendimento & {
  acompanhante?: Acompanhante;
};

export default function MeusAtendimentosScreen() {
  const [atendimentos, setAtendimentos] =
    useState<AtendimentoComAcompanhante[]>([]);

  const [carregando, setCarregando] = useState(true);

  useFocusEffect(
    useCallback(() => {
      carregarAtendimentos();
    }, [])
  );

  async function carregarAtendimentos() {
    try {
      setCarregando(true);

      // USUÁRIO AUTENTICADO
      const usuarioSalvo = await AsyncStorage.getItem('@viva_usuario');

      if (!usuarioSalvo) {
        setAtendimentos([]);
        return;
      }

      const usuario: Usuario = JSON.parse(usuarioSalvo);

      if (!usuario.id || usuario.tipo !== 'familiar') {
        setAtendimentos([]);
        return;
      }

      // BUSCAR ATENDIMENTOS NO BACKEND
      const resposta = await fetch(
        `${API_URL}/solicitacoes/familiar/${usuario.id}`
      );

      if (!resposta.ok) {
        throw new Error('Não foi possível carregar os atendimentos.');
      }

      const solicitacoes: Atendimento[] = await resposta.json();

      if (!solicitacoes || solicitacoes.length === 0) {
        setAtendimentos([]);
        return;
      }

      // BUSCAR OS ACOMPANHANTES
      const resultado = await Promise.all(
        solicitacoes.map(async (solicitacao) => {
          try {
            const respostaAcompanhante = await fetch(
              `${API_URL}/acompanhantes/${solicitacao.acompanhanteId}`
            );

            if (!respostaAcompanhante.ok) {
              return {
                ...solicitacao,
                acompanhante: undefined,
              };
            }

            const acompanhante: Acompanhante =
              await respostaAcompanhante.json();

            return {
              ...solicitacao,
              acompanhante,
            };
          } catch (error) {
            console.log('Erro ao buscar acompanhante:', error);

            return {
              ...solicitacao,
              acompanhante: undefined,
            };
          }
        })
      );

      setAtendimentos(resultado);

    } catch (error) {
      console.log('ERRO AO CARREGAR ATENDIMENTOS:', error);
      setAtendimentos([]);

    } finally {
      setCarregando(false);
    }
  }

  // STATUS
  function obterStatus(status: string) {
    if (status === 'Pendente') {
      return '⏳ Pendente';
    }

    if (status === 'Aceito') {
      return '✅ Aceito';
    }

    if (status === 'Concluído') {
      return '✅ Concluído';
    }

    if (status === 'Recusado') {
      return '❌ Recusado';
    }

    if (status === 'Cancelado') {
      return '🚫 Cancelado';
    }

    return `Status: ${status}`;
  }

  // CARREGANDO
  if (carregando) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" />

        <Text style={styles.loadingText}>
          Carregando atendimentos...
        </Text>
      </View>
    );
  }

  // TELA VAZIA
  if (atendimentos.length === 0) {
    return (
      <View style={styles.emptyScreen}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.back}>
            ‹ Voltar
          </Text>
        </TouchableOpacity>

        <View style={styles.emptyContent}>
          <Text style={styles.emptyTitle}>
            Nenhum atendimento
          </Text>

          <Text style={styles.emptyDescription}>
            Você ainda não possui atendimentos.
          </Text>

          <TouchableOpacity
            style={styles.button}
            onPress={() => router.push('/acompanhantes')}
          >
            <Text style={styles.buttonText}>
              BUSCAR ACOMPANHANTE
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  // LISTA
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.back}>
            ‹ Voltar
          </Text>
        </TouchableOpacity>

        <Text style={styles.title}>
          Meus atendimentos
        </Text>

        <Text style={styles.subtitle}>
          Acompanhe suas solicitações.
        </Text>
      </View>

      <FlatList
        data={atendimentos}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.card}
            onPress={() =>
              router.push({
                pathname: '/atendimento/[id]',
                params: {
                  id: item.id,
                },
              })
            }
          >
            <View style={styles.cardHeader}>
              <Text style={styles.name}>
                {item.acompanhante?.nome || 'Acompanhante'}
              </Text>

              <Text style={styles.status}>
                {obterStatus(item.status)}
              </Text>
            </View>

            <Text style={styles.info}>
              📅 {item.data}
            </Text>

            <Text style={styles.info}>
              🕐 {item.horario}
            </Text>

            <Text style={styles.info}>
              📍 {item.local}
            </Text>

            {item.observacao ? (
              <Text style={styles.info}>
                📝 {item.observacao}
              </Text>
            ) : null}

            <Text style={styles.details}>
              TOCAR PARA VER DETALHES →
            </Text>
          </TouchableOpacity>
        )}
      />
    </View>
  );
}
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },

  header: {
    paddingTop: 55,
    paddingHorizontal: espacamentos.telaHorizontal,
    paddingBottom: 20,
  },

  back: {
    ...tipografia.link,
    fontSize: 16,
    marginBottom: 20,
  },

  title: {
    ...tipografia.title,
    fontSize: 28,
    marginBottom: 8,
  },

  subtitle: {
    ...tipografia.body,
    fontSize: 15,
  },

  list: {
    paddingHorizontal: espacamentos.telaHorizontal,
    paddingBottom: 30,
  },

  card: {
    ...componentes.card,
    padding: 18,
    marginBottom: 15,
  },

  cardHeader: {
    marginBottom: 15,
  },

  name: {
    ...tipografia.titleSecao,
    fontSize: 19,
    marginBottom: 8,
  },

  status: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.badgeConfirmText,
  },

  info: {
    ...tipografia.body,
    fontSize: 15,
    color: colors.text,
    marginBottom: 7,
  },

  details: {
    ...tipografia.link,
    fontSize: 13,
    marginTop: 12,
  },

  loading: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.background,
  },

  loadingText: {
    ...tipografia.body,
    marginTop: 12,
    fontSize: 15,
  },

  emptyScreen: {
    flex: 1,
    backgroundColor: colors.background,
    padding: espacamentos.telaHorizontal,
    paddingTop: 55,
  },

  emptyContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },

  emptyTitle: {
    ...tipografia.title,
    fontSize: 24,
    marginBottom: 10,
  },

  emptyDescription: {
    ...tipografia.body,
    fontSize: 15,
    marginBottom: 25,
    textAlign: 'center',
  },

  button: {
    ...componentes.BtnPrimario,
    paddingHorizontal: 25,
    backgroundColor: colors.text,
  },

  buttonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
});