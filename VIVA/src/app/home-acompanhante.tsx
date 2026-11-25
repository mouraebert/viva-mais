
import { useNotificacoes } from '@/components/Notificacoes';
import { API_URL } from '@/constants/api';
import {
  componentes,
  espacamentos,
  tipografia
} from '@/constants/themes';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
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
  const { mostrarNotificacao, confirmar } = useNotificacoes();

  const [solicitacoes, setSolicitacoes] =
    useState<SolicitacaoComFamiliar[]>([]);

  const [carregando, setCarregando] = useState(true);
  const [nomeAcompanhante, setNomeAcompanhante] = useState('');

  useFocusEffect(
    useCallback(() => {
      carregarSolicitacoes();
    }, [])
  );

  // CARREGAR SOLICITAÇÕES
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

        mostrarNotificacao(
          'warning',
          'Esta área é exclusiva para acompanhantes.',
          'Acesso inválido'
        );

        router.replace('/');
        return;
      }

      setNomeAcompanhante(usuario.nome || 'Acompanhante');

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

      mostrarNotificacao(
        'error',
        'Não foi possível carregar as solicitações.'
      );
    } finally {
      setCarregando(false);
    }
  }

  // CONTADORES
  const pendentes = solicitacoes.filter(
    (item) => item.status === 'Pendente'
  ).length;

  const aceitas = solicitacoes.filter(
    (item) => item.status === 'Aceito'
  ).length;

  const concluidas = solicitacoes.filter(
    (item) => item.status === 'Concluído'
  ).length;

  // FORMATAR DATA
  function formatarData(data: string) {
    const partes = data.split('-');

    if (partes.length !== 3) {
      return data;
    }

    return `${partes[2]}/${partes[1]}/${partes[0]}`;
  }

  // STATUS
  function obterStatus(status: string) {
    if (status === 'Aceito') return 'Aceito';
    if (status === 'Concluído') return 'Concluído';
    if (status === 'Recusado') return 'Recusado';
    if (status === 'Cancelado') return 'Cancelado';
    if (status === 'Pendente') return 'Pendente';

    return status;
  }

  function obterEstiloStatus(status: string) {
    switch (status) {
      case 'Aceito':
        return styles.statusAceito;
      case 'Concluído':
        return styles.statusConcluido;
      case 'Recusado':
        return styles.statusRecusado;
      case 'Cancelado':
        return styles.statusCancelado;
      default:
        return styles.statusPendente;
    }
  }

  // LIMPAR HISTÓRICO
  async function limparHistorico() {
    const desejaLimpar = await confirmar({
      titulo: 'Limpar histórico?',
      mensagem:
        'Serão excluídos os atendimentos Aceitos, Recusados e Cancelados. Solicitações pendentes e concluídas não serão excluídas.',
      textoConfirmar: 'Limpar histórico',
      textoCancelar: 'Cancelar',
      destrutivo: true,
    });

    if (!desejaLimpar) return;

    await excluirHistorico();
  }

  async function excluirHistorico() {
    try {
      const usuarioSalvo = await AsyncStorage.getItem(
        '@viva_usuario'
      );

      if (!usuarioSalvo) {
        mostrarNotificacao(
          'error',
          'Usuário não encontrado.'
        );

        router.replace('/');
        return;
      }

      const usuario: UsuarioLogado = JSON.parse(usuarioSalvo);

      if (usuario.tipo?.toLowerCase() !== 'acompanhante') {
        mostrarNotificacao(
          'error',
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

      mostrarNotificacao(
        'success',
        `${resultado.quantidadeExcluida ?? 0} atendimento(s) removido(s) do histórico.`,
        'Histórico limpo!'
      );

      await carregarSolicitacoes();
    } catch (error) {
      console.log('ERRO AO LIMPAR HISTÓRICO:', error);

      mostrarNotificacao(
        'error',
        'Não foi possível limpar o histórico.'
      );
    }
  }

  // LOGOUT
  async function sairDaConta() {
    const desejaSair = await confirmar({
      titulo: 'Sair da conta?',
      mensagem:
        'Você precisará entrar novamente para acessar sua conta VIVA+.',
      textoConfirmar: 'Sair',
      textoCancelar: 'Continuar conectado',
      destrutivo: true,
    });

    if (!desejaSair) return;

    try {
      await AsyncStorage.removeItem('@viva_usuario');
      await AsyncStorage.removeItem('@viva_usuario_logado');

      console.log('LOGOUT REALIZADO COM SUCESSO');

      router.replace('/');
    } catch (error) {
      console.log('ERRO AO SAIR DA CONTA:', error);

      mostrarNotificacao(
        'error',
        'Ocorreu um erro ao sair da conta.'
      );
    }
  }

  // CARREGANDO
  if (carregando) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color="#8065B8" />

        <Text style={styles.loadingText}>
          Carregando solicitações...
        </Text>
      </View>
    );
  }

  // TELA PRINCIPAL
  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* CABEÇALHO */}
        <View style={styles.header}>
          <Text style={styles.logo}>VIVA+</Text>

          <Text style={styles.greeting}>
            Olá, {nomeAcompanhante.split(' ')[0]}!
          </Text>

          <Text style={styles.subtitle}>
            Que bom ter você por aqui.
          </Text>

          <Text style={styles.headerDescription}>
            Confira suas solicitações e organize seus atendimentos.
          </Text>
        </View>

        {/* INDICADORES */}
        <View style={styles.statsContainer}>
          <View style={styles.statCard}>
            <View style={[styles.statIcon, styles.iconPendente]}>
              <Ionicons
                name="time-outline"
                size={21}
                color="#C58A32"
              />
            </View>

            <Text style={styles.statNumber}>{pendentes}</Text>
            <Text style={styles.statLabel}>Pendentes</Text>
          </View>

          <View style={styles.statCard}>
            <View style={[styles.statIcon, styles.iconAceito]}>
              <Ionicons
                name="checkmark-circle-outline"
                size={21}
                color="#8065B8"
              />
            </View>

            <Text style={styles.statNumber}>{aceitas}</Text>
            <Text style={styles.statLabel}>Aceitas</Text>
          </View>

          <View style={styles.statCard}>
            <View style={[styles.statIcon, styles.iconConcluido]}>
              <Ionicons
                name="checkmark-done-circle-outline"
                size={21}
                color="#45A86B"
              />
            </View>

            <Text style={styles.statNumber}>{concluidas}</Text>
            <Text style={styles.statLabel}>Concluídas</Text>
          </View>
        </View>

        {/* SOLICITAÇÕES */}
        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>
              Solicitações recebidas
            </Text>

            <Text style={styles.sectionSubtitle}>
              Acompanhe seus atendimentos
            </Text>
          </View>

          <View style={styles.totalBadge}>
            <Text style={styles.totalBadgeText}>
              {solicitacoes.length}
            </Text>
          </View>
        </View>

        {solicitacoes.length > 0 ? (
          solicitacoes.map((item) => (
            <View key={item.id} style={styles.card}>
              {/* NOME E STATUS */}
              <View style={styles.cardHeader}>
                <View style={styles.familiarContainer}>
                  <View style={styles.avatar}>
                    <Text style={styles.avatarText}>
                      {item.familiarNome.charAt(0).toUpperCase()}
                    </Text>
                  </View>

                  <View style={styles.familiarInfo}>
                    <Text style={styles.cardTitle}>
                      {item.familiarNome}
                    </Text>

                    <Text style={styles.cardSubtitle}>
                      Solicitação de atendimento
                    </Text>
                  </View>
                </View>

                <View
                  style={[
                    styles.status,
                    obterEstiloStatus(item.status),
                  ]}
                >
                  <Text style={styles.statusText}>
                    {obterStatus(item.status)}
                  </Text>
                </View>
              </View>

              <View style={styles.cardDivider} />

              {/* INFORMAÇÕES */}
              <View style={styles.infoRow}>
                <Ionicons
                  name="calendar-outline"
                  size={19}
                  color="#8065B8"
                  style={styles.infoIcon}
                />
                <Text style={styles.info}>
                  {formatarData(item.data)}
                </Text>
              </View>

              <View style={styles.infoRow}>
                <Ionicons
                  name="time-outline"
                  size={19}
                  color="#8065B8"
                  style={styles.infoIcon}
                />
                <Text style={styles.info}>
                  {item.horario}
                </Text>
              </View>

              <View style={styles.infoRow}>
                <Ionicons
                  name="location-outline"
                  size={19}
                  color="#8065B8"
                  style={styles.infoIcon}
                />
                <Text style={styles.info}>
                  {item.local}
                </Text>
              </View>

              {item.observacao ? (
                <View style={styles.observationContainer}>
                  <View style={styles.observationHeader}>
                    <Ionicons
                      name="chatbubble-ellipses-outline"
                      size={16}
                      color="#8065B8"
                    />

                    <Text style={styles.observationTitle}>
                      Observação
                    </Text>
                  </View>

                  <Text style={styles.observationText}>
                    {item.observacao}
                  </Text>
                </View>
              ) : null}

              {/* MAPA ILUSTRATIVO */}
              {item.status === 'Aceito' && (
                <View style={styles.mapContainer}>
                  <Text style={styles.mapTitle}>
                    Local do atendimento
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
                      <Ionicons
                        name="location"
                        size={35}
                        color="#8065B8"
                      />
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

              {/* BOTÃO */}
              <TouchableOpacity
                style={styles.button}
                activeOpacity={0.8}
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

                <Ionicons
                  name="chevron-forward"
                  size={19}
                  color="#FFFFFF"
                  style={styles.buttonArrow}
                />
              </TouchableOpacity>
            </View>
          ))
        ) : (
          <View style={styles.emptyCard}>
            <View style={styles.emptyIcon}>
              <Ionicons
                name="mail-open-outline"
                size={32}
                color="#8065B8"
              />
            </View>

            <Text style={styles.emptyTitle}>
              Nenhuma solicitação por enquanto
            </Text>

            <Text style={styles.description}>
              Quando uma família solicitar seus serviços,
              as informações aparecerão aqui.
            </Text>
          </View>
        )}

        {/* LIMPAR HISTÓRICO */}
        {solicitacoes.some(
          (item) =>
            item.status === 'Aceito' ||
            item.status === 'Recusado' ||
            item.status === 'Cancelado'
        ) && (
          <TouchableOpacity
            style={styles.clearButton}
            activeOpacity={0.8}
            onPress={limparHistorico}
          >
            <Ionicons
              name="trash-outline"
              size={17}
              color="#8065B8"
            />

            <Text style={styles.clearButtonText}>
              LIMPAR HISTÓRICO
            </Text>
          </TouchableOpacity>
        )}

        {/* PERFIL */}
        <TouchableOpacity
          style={styles.profileButton}
          activeOpacity={0.8}
          onPress={() => router.push('/perfil-acompanhante')}
        >
          <View style={styles.profileIcon}>
            <Ionicons
              name="person-outline"
              size={23}
              color="#8065B8"
            />
          </View>

          <View style={styles.profileInfo}>
            <Text style={styles.profileTitle}>Meu perfil</Text>
            <Text style={styles.profileSubtitle}>
              Consulte seus dados pessoais
            </Text>
          </View>

          <Ionicons
            name="chevron-forward"
            size={21}
            color="#8065B8"
          />
        </TouchableOpacity>

        {/* SAIR */}
        <TouchableOpacity
          style={styles.logoutButton}
          activeOpacity={0.8}
          onPress={sairDaConta}
        >
          <Ionicons
            name="log-out-outline"
            size={18}
            color="#8065B8"
          />

          <Text style={styles.logoutButtonText}>
            SAIR DA CONTA
          </Text>
        </TouchableOpacity>

        <Text style={styles.footer}>
          VIVA+ • Mais autonomia. Mais companhia. Mais vida.
        </Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F0FC',
  },

  content: {
    paddingHorizontal: espacamentos.telaHorizontal,
    paddingTop: 55,
    paddingBottom: 35,
  },

  // CABEÇALHO
  header: {
    marginBottom: 25,
  },

  logo: {
    ...tipografia.logo,
    fontSize: 34,
    color: '#8065B8',
    textAlign: 'center',
    marginBottom: 22,
  },

  greeting: {
    fontSize: 25,
    fontWeight: '800',
    color: '#302443',
    marginBottom: 5,
  },

  subtitle: {
    fontSize: 17,
    color: '#8065B8',
    fontWeight: '600',
    marginBottom: 8,
  },

  headerDescription: {
    fontSize: 14,
    color: '#777080',
    lineHeight: 21,
  },

  // INDICADORES
  statsContainer: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 30,
  },

  statCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    paddingVertical: 15,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 2,
    shadowColor: '#8065B8',
    shadowOpacity: 0.07,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
  },

  statIcon: {
    width: 34,
    height: 34,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },

  iconPendente: {
    backgroundColor: '#FFF0D9',
  },

  iconAceito: {
    backgroundColor: '#EDE5FA',
  },

  iconConcluido: {
    backgroundColor: '#E2F5E8',
  },

  statNumber: {
    fontSize: 23,
    fontWeight: '800',
    color: '#302443',
  },

  statLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#777080',
    marginTop: 3,
  },

  // TÍTULO DA SEÇÃO
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 15,
  },

  sectionTitle: {
    ...tipografia.titleSecao,
    fontSize: 20,
    color: '#302443',
  },

  sectionSubtitle: {
    fontSize: 13,
    color: '#8B8495',
    marginTop: 4,
  },

  totalBadge: {
    minWidth: 32,
    height: 32,
    paddingHorizontal: 8,
    borderRadius: 12,
    backgroundColor: '#E9DFFA',
    alignItems: 'center',
    justifyContent: 'center',
  },

  totalBadgeText: {
    color: '#8065B8',
    fontSize: 14,
    fontWeight: '800',
  },

  // CARTÃO
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 17,
    marginBottom: 15,
    elevation: 2,
    shadowColor: '#8065B8',
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
  },

  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 10,
  },

  familiarContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },

  avatar: {
    width: 43,
    height: 43,
    borderRadius: 15,
    backgroundColor: '#EDE5FA',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 11,
  },

  avatarText: {
    fontSize: 20,
    fontWeight: '800',
    color: '#8065B8',
  },

  familiarInfo: {
    flex: 1,
  },

  cardTitle: {
    ...tipografia.titleSecao,
    fontSize: 17,
    color: '#302443',
  },

  cardSubtitle: {
    fontSize: 11,
    color: '#9991A2',
    marginTop: 3,
  },

  cardDivider: {
    height: 1,
    backgroundColor: '#F0ECF5',
    marginVertical: 15,
  },

  // STATUS
  status: {
    borderRadius: 10,
    paddingVertical: 7,
    paddingHorizontal: 10,
  },

  statusPendente: {
    backgroundColor: '#FFF0D9',
  },

  statusAceito: {
    backgroundColor: '#EDE5FA',
  },

  statusConcluido: {
    backgroundColor: '#E2F5E8',
  },

  statusRecusado: {
    backgroundColor: '#FCE7E7',
  },

  statusCancelado: {
    backgroundColor: '#EEEEEE',
  },

  statusText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#51465F',
  },

  // INFORMAÇÕES
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },

  infoIcon: {
    width: 25,
  },

  info: {
    ...tipografia.body,
    fontSize: 14,
    color: '#514B5B',
    flex: 1,
  },

  observationContainer: {
    backgroundColor: '#F8F5FC',
    borderRadius: 12,
    padding: 12,
    marginTop: 5,
  },

  observationHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginBottom: 5,
  },

  observationTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: '#8065B8',
  },

  observationText: {
    fontSize: 13,
    color: '#514B5B',
    lineHeight: 19,
  },

  // MAPA
  mapContainer: {
    backgroundColor: '#F8F5FC',
    borderRadius: 15,
    marginTop: 12,
    padding: 12,
  },

  mapTitle: {
    ...tipografia.cardTitle,
    fontSize: 14,
    color: '#51465F',
    marginBottom: 10,
  },

  map: {
    height: 150,
    backgroundColor: '#E9E3F2',
    borderRadius: 12,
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
    top: 40,
    height: 17,
  },

  mapRoadHorizontal2: {
    left: 0,
    right: 0,
    bottom: 30,
    height: 13,
  },

  mapRoadVertical1: {
    top: 0,
    bottom: 0,
    left: 75,
    width: 15,
  },

  mapRoadVertical2: {
    top: 0,
    bottom: 0,
    right: 70,
    width: 18,
  },

  mapRoadDiagonal1: {
    width: 250,
    height: 13,
    top: 70,
    left: -30,
    transform: [{ rotate: '25deg' }],
  },

  mapRoadDiagonal2: {
    width: 230,
    height: 12,
    top: 95,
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

  mapLocation: {
    ...tipografia.cardTitle,
    fontSize: 14,
    color: '#51465F',
    marginTop: 10,
  },

  mapInfo: {
    ...tipografia.bodySmall,
    color: '#8B8495',
    marginTop: 4,
  },

  // BOTÃO PRINCIPAL
  button: {
    backgroundColor: '#8065B8',
    borderRadius: 13,
    minHeight: 50,
    paddingHorizontal: 16,
    marginTop: 17,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },

  buttonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.3,
  },

  buttonArrow: {
    marginLeft: 10,
  },

  // ESTADO VAZIO
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 25,
    alignItems: 'center',
    marginBottom: 15,
  },

  emptyIcon: {
    width: 58,
    height: 58,
    borderRadius: 20,
    backgroundColor: '#EDE5FA',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 15,
  },

  emptyTitle: {
    ...tipografia.titleSecao,
    fontSize: 17,
    color: '#302443',
    textAlign: 'center',
    marginBottom: 8,
  },

  description: {
    ...tipografia.body,
    fontSize: 14,
    color: '#777080',
    textAlign: 'center',
    lineHeight: 21,
  },

  // LIMPAR HISTÓRICO
  clearButton: {
    ...componentes.BtnBorda,
    borderColor: '#D7C8EA',
    borderRadius: 13,
    marginTop: 5,
    marginBottom: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },

  clearButtonText: {
    color: '#8065B8',
    fontSize: 13,
    fontWeight: '800',
  },

  // PERFIL
  profileButton: {
    backgroundColor: '#FFFFFF',
    borderRadius: 17,
    padding: 15,
    marginTop: 15,
    flexDirection: 'row',
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#8065B8',
    shadowOpacity: 0.05,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },

  profileIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: '#EDE5FA',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },

  profileInfo: {
    flex: 1,
  },

  profileTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#302443',
  },

  profileSubtitle: {
    fontSize: 11,
    color: '#9991A2',
    marginTop: 4,
  },

  // SAIR
  logoutButton: {
    ...componentes.BtnBorda,
    borderColor: '#D7C8EA',
    borderRadius: 13,
    marginTop: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },

  logoutButtonText: {
    color: '#8065B8',
    fontSize: 13,
    fontWeight: '800',
  },

  footer: {
    textAlign: 'center',
    color: '#A29AAA',
    fontSize: 10,
    marginTop: 25,
  },

  // CARREGAMENTO
  loading: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F5F0FC',
  },

  loadingText: {
    ...tipografia.body,
    fontSize: 15,
    color: '#8065B8',
    marginTop: 12,
  },
});
