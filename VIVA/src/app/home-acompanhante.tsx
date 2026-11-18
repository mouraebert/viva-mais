
import { API_URL } from '@/constants/api';
import {
  colors,
  componentes,
  espacamentos,
  radius,
  tipografia,
} from '@/constants/themes';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

type UsuarioLogado = {
  id: number;
  nome: string;
  email: string;
  tipo: string;
};

type Solicitacao = {
  id: number;
  familiarId: number;
  acompanhanteId: number;
  data: string;
  horario: string;
  local: string;
  observacao: string | null;
  status: string;
  familiarNome?: string;
};

type SolicitacaoComFamiliar = Solicitacao & {
  familiarNome: string;
};

export default function HomeAcompanhanteScreen() {
  const [solicitacoes, setSolicitacoes] =
    useState<SolicitacaoComFamiliar[]>([]);

  const [carregando, setCarregando] = useState(true);

  // ==========================================
  // CARREGAR SOLICITAÇÕES
  // ==========================================

  useFocusEffect(
    useCallback(() => {
      carregarSolicitacoes();
    }, [])
  );

  async function carregarSolicitacoes() {
    try {
      setCarregando(true);

      const usuarioSalvo = await AsyncStorage.getItem(
        '@viva_usuario'
      );

      if (!usuarioSalvo) {
        setSolicitacoes([]);
        router.replace('/');
        return;
      }

      const usuario: UsuarioLogado = JSON.parse(usuarioSalvo);

      if (
        !usuario.id ||
        usuario.tipo?.toLowerCase() !== 'acompanhante'
      ) {
        setSolicitacoes([]);
        Alert.alert(
          'Acesso inválido',
          'Esta área é exclusiva para acompanhantes.'
        );
        router.replace('/');
        return;
      }

      const resposta = await fetch(
        `${API_URL}/solicitacoes/acompanhante/${usuario.id}`
      );

      if (!resposta.ok) {
        throw new Error(
          `Erro ao buscar solicitações: ${resposta.status}`
        );
      }

      const dados: Solicitacao[] = await resposta.json();

      const resultado: SolicitacaoComFamiliar[] = dados.map(
        (item) => ({
          ...item,
          familiarNome: item.familiarNome || 'Familiar',
        })
      );

      setSolicitacoes(resultado);
    } catch (error) {
      console.log('ERRO AO CARREGAR SOLICITAÇÕES:', error);

      setSolicitacoes([]);

      Alert.alert(
        'Erro',
        'Não foi possível carregar as solicitações.'
      );
    } finally {
      setCarregando(false);
    }
  }

  // ==========================================
  // FORMATAR DATA
  // ==========================================

  function formatarData(data: string) {
    const partes = data.split('-');

    if (partes.length !== 3) {
      return data;
    }

    return `${partes[2]}/${partes[1]}/${partes[0]}`;
  }

  // ==========================================
  // STATUS
  // ==========================================

  function obterStatus(status: string) {
    if (status === 'Aceito') return '✅ Aceito';
    if (status === 'Concluído') return '✅ Concluído';
    if (status === 'Recusado') return '❌ Recusado';
    if (status === 'Cancelado') return '🚫 Cancelado';
    if (status === 'Pendente') return '⏳ Pendente';

    return `Status: ${status}`;
  }

  // ==========================================
  // LIMPAR HISTÓRICO
  // ==========================================

  function limparHistorico() {
    Alert.alert(
      'Limpar histórico?',
      'Serão excluídos os atendimentos Aceitos, Recusados e Cancelados. Solicitações pendentes e concluídas não serão excluídas.',
      [
        {
          text: 'Cancelar',
          style: 'cancel',
        },
        {
          text: 'Limpar',
          style: 'destructive',
          onPress: excluirHistorico,
        },
      ]
    );
  }

  async function excluirHistorico() {
    try {
      const usuarioSalvo = await AsyncStorage.getItem(
        '@viva_usuario'
      );

      if (!usuarioSalvo) {
        Alert.alert('Erro', 'Usuário não encontrado.');
        router.replace('/');
        return;
      }

      const usuario: UsuarioLogado = JSON.parse(usuarioSalvo);

      if (usuario.tipo?.toLowerCase() !== 'acompanhante') {
        Alert.alert(
          'Erro',
          'Somente acompanhantes podem limpar este histórico.'
        );
        return;
      }

      const resposta = await fetch(
        `${API_URL}/solicitacoes/acompanhante/${usuario.id}/historico`,
        {
          method: 'DELETE',
        }
      );

      if (!resposta.ok) {
        throw new Error(
          `Erro ao limpar histórico: ${resposta.status}`
        );
      }

      const resultado = await resposta.json();

      Alert.alert(
        'Histórico limpo!',
        `${resultado.quantidadeExcluida ?? 0} atendimento(s) removido(s).`
      );

      await carregarSolicitacoes();
    } catch (error) {
      console.log('ERRO AO LIMPAR HISTÓRICO:', error);

      Alert.alert(
        'Erro',
        'Não foi possível limpar o histórico.'
      );
    }
  }

  // ==========================================
  // LOGOUT
  // ==========================================

  async function sairDaConta() {
    try {
      await AsyncStorage.removeItem('@viva_usuario');
      await AsyncStorage.removeItem('@viva_usuario_logado');

      console.log('LOGOUT REALIZADO COM SUCESSO');

      router.replace('/');
    } catch (error) {
      console.log('ERRO AO SAIR DA CONTA:', error);

      Alert.alert(
        'Erro',
        'Ocorreu um erro ao sair da conta.'
      );
    }
  }

  // ==========================================
  // CARREGANDO
  // ==========================================

  if (carregando) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" />

        <Text style={styles.loadingText}>
          Carregando solicitações...
        </Text>
      </View>
    );
  }

  // ==========================================
  // TELA
  // ==========================================

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.title}>
          VIVA+
        </Text>

        <Text style={styles.subtitle}>
          Área do Acompanhante
        </Text>

        <Text style={styles.sectionTitle}>
          Solicitações recebidas
        </Text>

        {solicitacoes.length > 0 ? (
          solicitacoes.map((item) => (
            <View key={item.id} style={styles.card}>
              <Text style={styles.cardTitle}>
                {item.familiarNome}
              </Text>

              <Text style={styles.info}>
                📅 {formatarData(item.data)}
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

              <View style={styles.status}>
                <Text style={styles.statusText}>
                  {obterStatus(item.status)}
                </Text>
              </View>

              {item.status === 'Aceito' && (
                <View style={styles.mapContainer}>
                  <Text style={styles.mapTitle}>
                    📍 Local do atendimento
                  </Text>

                  <View style={styles.map}>
                    <View
                      style={[
                        styles.mapRoad,
                        styles.mapRoadHorizontal1,
                      ]}
                    />

                    <View
                      style={[
                        styles.mapRoad,
                        styles.mapRoadHorizontal2,
                      ]}
                    />

                    <View
                      style={[
                        styles.mapRoad,
                        styles.mapRoadVertical1,
                      ]}
                    />

                    <View
                      style={[
                        styles.mapRoad,
                        styles.mapRoadVertical2,
                      ]}
                    />

                    <View
                      style={[
                        styles.mapRoad,
                        styles.mapRoadDiagonal1,
                      ]}
                    />

                    <View
                      style={[
                        styles.mapRoad,
                        styles.mapRoadDiagonal2,
                      ]}
                    />

                    <View style={styles.mapPin}>
                      <Text style={styles.mapPinText}>
                        📍
                      </Text>
                    </View>
                  </View>

                  <Text style={styles.mapLocation}>
                    {item.local}
                  </Text>

                  <Text style={styles.mapInfo}>
                    Localização do cliente
                  </Text>
                </View>
              )}

              <TouchableOpacity
                style={styles.button}
                onPress={() =>
                  router.push({
                    pathname: '/solicitacao/[id]',
                    params: {
                      id: String(item.id),
                    },
                  })
                }
              >
                <Text style={styles.buttonText}>
                  VER SOLICITAÇÃO
                </Text>
              </TouchableOpacity>
            </View>
          ))
        ) : (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>
              Nenhuma solicitação
            </Text>

            <Text style={styles.description}>
              Você ainda não recebeu nenhuma
              solicitação de atendimento.
            </Text>
          </View>
        )}

        {solicitacoes.some(
          (item) =>
            item.status === 'Aceito' ||
            item.status === 'Recusado' ||
            item.status === 'Cancelado'
        ) && (
          <TouchableOpacity
            style={styles.clearButton}
            onPress={limparHistorico}
          >
            <Text style={styles.clearButtonText}>
              LIMPAR HISTÓRICO
            </Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity
          style={styles.button}
          onPress={() =>
            router.push('/perfil-acompanhante')
          }
        >
          <Text style={styles.buttonText}>
            MEU PERFIL
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.logoutButton}
          onPress={sairDaConta}
        >
          <Text style={styles.logoutButtonText}>
            SAIR DA CONTA
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },

  content: {
    paddingHorizontal: espacamentos.telaHorizontal,
    paddingTop: 55,
    paddingBottom: 40,
  },

  title: {
    ...tipografia.logo,
    fontSize: 36,
    textAlign: 'center',
    marginBottom: 10,
  },

  subtitle: {
    ...tipografia.titleSecao,
    fontSize: 22,
    textAlign: 'center',
    marginBottom: 30,
  },

  sectionTitle: {
    ...tipografia.titleSecao,
    fontSize: 20,
    marginBottom: 15,
  },

  card: {
    ...componentes.card,
    padding: 20,
    marginBottom: 15,
  },

  cardTitle: {
    ...tipografia.titleSecao,
    fontSize: 20,
    marginBottom: 15,
  },

  info: {
    ...tipografia.body,
    fontSize: 15,
    color: colors.text,
    marginBottom: 8,
  },

  status: {
    marginTop: 10,
    backgroundColor: colors.destaque,
    borderRadius: radius.sm,
    paddingVertical: 10,
    paddingHorizontal: 12,
    alignSelf: 'flex-start',
  },

  statusText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
  },

  mapContainer: {
    ...componentes.card,
    marginTop: 15,
    padding: 12,
  },

  mapTitle: {
    ...tipografia.cardTitle,
    fontSize: 15,
    marginBottom: 10,
  },

  map: {
    height: 170,
    backgroundColor: colors.destaque,
    borderRadius: radius.sm,
    overflow: 'hidden',
    position: 'relative',
  },

  mapRoad: {
    position: 'absolute',
    backgroundColor: '#FFFFFF',
  },

  mapRoadHorizontal1: {
    left: 0,
    right: 0,
    top: 45,
    height: 18,
  },

  mapRoadHorizontal2: {
    left: 0,
    right: 0,
    bottom: 35,
    height: 14,
  },

  mapRoadVertical1: {
    top: 0,
    bottom: 0,
    left: 75,
    width: 16,
  },

  mapRoadVertical2: {
    top: 0,
    bottom: 0,
    right: 70,
    width: 20,
  },

  mapRoadDiagonal1: {
    width: 250,
    height: 14,
    top: 80,
    left: -30,
    transform: [{ rotate: '25deg' }],
  },

  mapRoadDiagonal2: {
    width: 230,
    height: 12,
    top: 105,
    right: -50,
    transform: [{ rotate: '-20deg' }],
  },

  mapPin: {
    position: 'absolute',
    left: '50%',
    top: '50%',
    transform: [
      { translateX: -18 },
      { translateY: -18 },
    ],
  },

  mapPinText: {
    fontSize: 36,
  },

  mapLocation: {
    ...tipografia.cardTitle,
    fontSize: 15,
    marginTop: 10,
  },

  mapInfo: {
    ...tipografia.bodySmall,
    marginTop: 4,
  },

  button: {
    ...componentes.BtnPrimario,
    backgroundColor: '#333333',
    marginTop: 15,
  },

  buttonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },

  clearButton: {
    ...componentes.BtnBorda,
    borderColor: colors.text,
    marginTop: 10,
    marginBottom: 5,
  },

  clearButtonText: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '700',
  },

  emptyCard: {
    ...componentes.card,
    padding: 25,
    alignItems: 'center',
    marginBottom: 15,
  },

  emptyTitle: {
    ...tipografia.titleSecao,
    fontSize: 18,
    marginBottom: 10,
  },

  description: {
    ...tipografia.body,
    fontSize: 16,
    color: colors.text,
    textAlign: 'center',
    lineHeight: 22,
  },

  logoutButton: {
    ...componentes.BtnBorda,
    marginTop: 25,
  },

  logoutButtonText: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '700',
  },

  loading: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.background,
  },

  loadingText: {
    ...tipografia.body,
    fontSize: 16,
    marginTop: 12,
  },
});
