import { supabase } from '@/supabase/supabase';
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

type Solicitacao = {
  id: number;
  familiar_id: number;
  acompanhante_id: number;
  data: string;
  horario: string;
  local: string;
  observacao: string | null;
  status: string;
};

type SolicitacaoComFamiliar = Solicitacao & {
  familiarNome: string;
};

export default function HomeAcompanhanteScreen() {
  const [solicitacoes, setSolicitacoes] =
    useState<SolicitacaoComFamiliar[]>([]);

  const [carregando, setCarregando] =
    useState(true);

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

      // ==========================================
      // USUÁRIO AUTENTICADO
      // ==========================================

      const {
        data: authData,
        error: authError,
      } = await supabase.auth.getUser();

      console.log(
        'AUTH ACOMPANHANTE:',
        authData.user
      );

      console.log(
        'ERRO AUTH:',
        authError
      );

      if (authError || !authData.user) {
        setSolicitacoes([]);
        return;
      }

      // ==========================================
      // USUÁRIO NA TABELA usuarios
      // ==========================================

      const {
        data: usuario,
        error: usuarioError,
      } = await supabase
        .from('usuarios')
        .select('id, nome, tipo, auth_id')
        .eq('auth_id', authData.user.id)
        .maybeSingle();

      console.log(
        'USUARIO ACOMPANHANTE:',
        usuario
      );

      console.log(
        'ERRO USUARIO:',
        usuarioError
      );

      if (
        usuarioError ||
        !usuario ||
        usuario.tipo !== 'acompanhante'
      ) {
        setSolicitacoes([]);
        return;
      }

      // ==========================================
      // ENCONTRAR O ACOMPANHANTE
      // ==========================================

      const {
        data: acompanhante,
        error: acompanhanteError,
      } = await supabase
        .from('acompanhantes')
        .select('id, nome')
        .eq('usuario_id', usuario.id)
        .maybeSingle();

      console.log(
        'ACOMPANHANTE LOGADO:',
        acompanhante
      );

      console.log(
        'ERRO ACOMPANHANTE:',
        acompanhanteError
      );

      if (
        acompanhanteError ||
        !acompanhante
      ) {
        setSolicitacoes([]);
        return;
      }

      // ==========================================
      // BUSCAR TODAS AS SOLICITAÇÕES
      // ==========================================

      const {
        data: solicitacoesEncontradas,
        error: solicitacoesError,
      } = await supabase
        .from('solicitacoes')
        .select(`
          id,
          familiar_id,
          acompanhante_id,
          data,
          horario,
          local,
          observacao,
          status
        `)
        .eq(
          'acompanhante_id',
          acompanhante.id
        )
        .order('created_at', {
          ascending: false,
        });

      console.log(
        'SOLICITAÇÕES DO ACOMPANHANTE:',
        solicitacoesEncontradas
      );

      console.log(
        'ERRO SOLICITAÇÕES:',
        solicitacoesError
      );

      if (solicitacoesError) {
        setSolicitacoes([]);
        return;
      }

      if (
        !solicitacoesEncontradas ||
        solicitacoesEncontradas.length === 0
      ) {
        setSolicitacoes([]);
        return;
      }

      // ==========================================
      // PEGAR IDs DOS FAMILIARES
      // ==========================================

      const idsFamiliares =
        solicitacoesEncontradas.map(
          (item) => item.familiar_id
        );

      // ==========================================
      // BUSCAR NOMES DOS FAMILIARES
      // ==========================================

      const {
        data: familiares,
        error: familiaresError,
      } = await supabase
        .from('usuarios')
        .select('id, nome')
        .in('id', idsFamiliares);

      console.log(
        'FAMILIARES:',
        familiares
      );

      console.log(
        'ERRO FAMILIARES:',
        familiaresError
      );

      // ==========================================
      // MONTAR LISTA FINAL
      // ==========================================

      const resultado =
        solicitacoesEncontradas.map(
          (solicitacao) => {
            const familiar =
              familiares?.find(
                (item) =>
                  item.id ===
                  solicitacao.familiar_id
              );

            return {
              ...solicitacao,
              familiarNome:
                familiar?.nome ||
                'Familiar',
            };
          }
        );

      setSolicitacoes(resultado);

    } catch (error) {
      console.log(
        'ERRO AO CARREGAR SOLICITAÇÕES:',
        error
      );

      setSolicitacoes([]);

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

  if (status === 'Pendente') {
    return '⏳ Pendente';
  }

  return `Status: ${status}`;
}

  // ==========================================
  // LIMPAR HISTÓRICO
  // ==========================================

  function limparHistorico() {
    Alert.alert(
      'Limpar histórico?',
      'Serão excluídos todos os atendimentos Aceitos, Recusados e Cancelados. Solicitações pendentes não serão excluídas.',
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
      const {
        data: authData,
        error: authError,
      } = await supabase.auth.getUser();

      if (
        authError ||
        !authData.user
      ) {
        Alert.alert(
          'Erro',
          'Usuário não autenticado.'
        );

        return;
      }

      // ==========================================
      // ENCONTRAR USUÁRIO
      // ==========================================

      const {
        data: usuario,
        error: usuarioError,
      } = await supabase
        .from('usuarios')
        .select('id, tipo')
        .eq(
          'auth_id',
          authData.user.id
        )
        .maybeSingle();

      if (
        usuarioError ||
        !usuario
      ) {
        Alert.alert(
          'Erro',
          'Usuário não encontrado.'
        );

        return;
      }

      if (
        usuario.tipo !== 'acompanhante'
      ) {
        Alert.alert(
          'Erro',
          'Somente acompanhantes podem limpar este histórico.'
        );

        return;
      }

      // ==========================================
      // ENCONTRAR ACOMPANHANTE
      // ==========================================

      const {
        data: acompanhante,
        error: acompanhanteError,
      } = await supabase
        .from('acompanhantes')
        .select('id')
        .eq(
          'usuario_id',
          usuario.id
        )
        .maybeSingle();

      if (
        acompanhanteError ||
        !acompanhante
      ) {
        Alert.alert(
          'Erro',
          'Perfil de acompanhante não encontrado.'
        );

        return;
      }

      // ==========================================
      // EXCLUIR APENAS HISTÓRICO
      // ==========================================

      const {
        error: deleteError,
      } = await supabase
        .from('solicitacoes')
        .delete()
        .eq(
          'acompanhante_id',
          acompanhante.id
        )
        .in(
          'status',
          [
            'Aceito',
            'Recusado',
            'Cancelado',
          ]
        );

      console.log(
        'ERRO AO LIMPAR HISTÓRICO:',
        deleteError
      );

      if (deleteError) {
        Alert.alert(
          'Erro',
          'Não foi possível limpar o histórico.'
        );

        return;
      }

      Alert.alert(
        'Histórico limpo!',
        'Os atendimentos finalizados foram removidos.'
      );

      await carregarSolicitacoes();

    } catch (error) {
      console.log(
        'ERRO AO LIMPAR HISTÓRICO:',
        error
      );

      Alert.alert(
        'Erro',
        'Ocorreu um erro ao limpar o histórico.'
      );
    }
  }

  // ==========================================
  // LOGOUT
  // ==========================================

  async function sairDaConta() {
    try {
      const { error } =
        await supabase.auth.signOut();

      if (error) {
        console.log(
          'Erro ao sair do Supabase:',
          error
        );

        Alert.alert(
          'Erro',
          'Não foi possível sair da conta.'
        );

        return;
      }

      await AsyncStorage.removeItem(
        '@viva_usuario'
      );

      await AsyncStorage.removeItem(
        '@viva_usuario_logado'
      );

      console.log(
        'LOGOUT REALIZADO COM SUCESSO'
      );

      router.replace('/');

    } catch (error) {
      console.log(
        'Erro ao sair da conta:',
        error
      );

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
        contentContainerStyle={
          styles.content
        }
        showsVerticalScrollIndicator={false}
      >

        {/* TÍTULO */}

        <Text style={styles.title}>
          VIVA+
        </Text>

        <Text style={styles.subtitle}>
          Área do Acompanhante
        </Text>

        {/* ================================== */}
        {/* SOLICITAÇÕES */}
        {/* ================================== */}

        <Text style={styles.sectionTitle}>
          Solicitações recebidas
        </Text>

        {solicitacoes.length > 0 ? (

          solicitacoes.map((item) => (

            <View
              key={item.id}
              style={styles.card}
            >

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

              {/* ================================== */}
              {/* MAPA DO ATENDIMENTO */}
              {/* ================================== */}

              {item.status === 'Aceito' && (

                <View style={styles.mapContainer}>

                  <Text style={styles.mapTitle}>
                    📍 Local do atendimento
                  </Text>

                  <View style={styles.map}>

                    {/* RUAS HORIZONTAIS */}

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

                    {/* RUAS VERTICAIS */}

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

                    {/* RUAS DIAGONAIS */}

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

                    {/* MARCADOR */}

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

              {/* ================================== */}
              {/* VER DETALHES */}
              {/* ================================== */}

              <TouchableOpacity
                style={styles.button}
                onPress={() =>
                  router.push({
                    pathname:
                      '/solicitacao/[id]',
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

        {/* ================================== */}
        {/* LIMPAR HISTÓRICO */}
        {/* ================================== */}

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

        {/* ================================== */}
        {/* MEU PERFIL */}
        {/* ================================== */}

        <TouchableOpacity
          style={styles.button}
          onPress={() =>
            router.push(
              '/perfil-acompanhante'
            )
          }
        >
          <Text style={styles.buttonText}>
            MEU PERFIL
          </Text>
        </TouchableOpacity>

        {/* ================================== */}
        {/* SAIR */}
        {/* ================================== */}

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
    backgroundColor: '#FFFFFF',
  },

  content: {
    padding: 30,
    paddingTop: 55,
    paddingBottom: 40,
  },

  title: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#000000',
    textAlign: 'center',
    marginBottom: 10,
  },

  subtitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#000000',
    textAlign: 'center',
    marginBottom: 30,
  },

  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 15,
  },

  card: {
    borderWidth: 1,
    borderColor: '#DDDDDD',
    borderRadius: 14,
    padding: 20,
    marginBottom: 15,
  },

  cardTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 15,
  },

  info: {
    fontSize: 15,
    marginBottom: 8,
  },

  status: {
    marginTop: 10,
    backgroundColor: '#F0F0F0',
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 12,
    alignSelf: 'flex-start',
  },

  statusText: {
    fontSize: 14,
    fontWeight: 'bold',
  },

  // ==========================================
  // MAPA
  // ==========================================

  mapContainer: {
    marginTop: 15,
    borderWidth: 1,
    borderColor: '#DDDDDD',
    borderRadius: 12,
    padding: 12,
    backgroundColor: '#FFFFFF',
  },

  mapTitle: {
    fontSize: 15,
    fontWeight: 'bold',
    marginBottom: 10,
  },

  map: {
    height: 170,
    backgroundColor: '#F1F1F1',
    borderRadius: 10,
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
    transform: [
      {
        rotate: '25deg',
      },
    ],
  },

  mapRoadDiagonal2: {
    width: 230,
    height: 12,
    top: 105,
    right: -50,
    transform: [
      {
        rotate: '-20deg',
      },
    ],
  },

  mapPin: {
    position: 'absolute',
    left: '50%',
    top: '50%',
    transform: [
      {
        translateX: -18,
      },
      {
        translateY: -18,
      },
    ],
  },

  mapPinText: {
    fontSize: 36,
  },

  mapLocation: {
    fontSize: 15,
    fontWeight: 'bold',
    marginTop: 10,
  },

  mapInfo: {
    fontSize: 13,
    color: '#666666',
    marginTop: 4,
  },

  // ==========================================
  // BOTÃO
  // ==========================================

  button: {
    height: 52,
    backgroundColor: '#000000',
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 15,
  },

  buttonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: 'bold',
  },

  // ==========================================
  // LIMPAR HISTÓRICO
  // ==========================================

  clearButton: {
    height: 52,
    borderWidth: 1,
    borderColor: '#000000',
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 10,
    marginBottom: 5,
  },

  clearButtonText: {
    color: '#000000',
    fontSize: 14,
    fontWeight: 'bold',
  },

  // ==========================================
  // SEM SOLICITAÇÕES
  // ==========================================

  emptyCard: {
    borderWidth: 1,
    borderColor: '#DDDDDD',
    borderRadius: 14,
    padding: 25,
    alignItems: 'center',
    marginBottom: 15,
  },

  emptyTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 10,
  },

  description: {
    fontSize: 16,
    color: '#000000',
    textAlign: 'center',
    lineHeight: 22,
  },

  // ==========================================
  // LOGOUT
  // ==========================================

  logoutButton: {
    height: 52,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#000000',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 25,
  },

  logoutButtonText: {
    color: '#000000',
    fontSize: 14,
    fontWeight: 'bold',
  },

  // ==========================================
  // LOADING
  // ==========================================

  loading: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },

  loadingText: {
    marginTop: 12,
    fontSize: 16,
  },

});
