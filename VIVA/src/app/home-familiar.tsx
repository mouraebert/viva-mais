
import { useNotificacoes } from '@/components/Notificacoes';
import { API_URL } from '@/constants/api';
import {
  Nunito_400Regular,
  Nunito_600SemiBold,
  Nunito_700Bold,
  Nunito_800ExtraBold,
  Nunito_900Black,
} from '@expo-google-fonts/nunito';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFonts } from 'expo-font';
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

import { SafeAreaView } from 'react-native-safe-area-context';

type Usuario = {
  id: number;
  nome: string;
  email: string;
  tipo: string | null;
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
};

type Acompanhante = {
  id: number;
  nome: string;
};

export default function HomeFamiliarScreen() {
  const { mostrarNotificacao, confirmar } = useNotificacoes();

  const [fontesCarregadas] = useFonts({
    Nunito_400Regular,
    Nunito_600SemiBold,
    Nunito_700Bold,
    Nunito_800ExtraBold,
    Nunito_900Black,
  });

  const [solicitacao, setSolicitacao] =
    useState<Solicitacao | null>(null);

  const [acompanhante, setAcompanhante] =
    useState<Acompanhante | null>(null);

  const [carregando, setCarregando] = useState(true);

  useFocusEffect(
    useCallback(() => {
      carregarSolicitacao();
    }, [])
  );

  async function carregarSolicitacao() {
    try {
      setCarregando(true);

      const usuarioSalvo = await AsyncStorage.getItem('@viva_usuario');

      if (!usuarioSalvo) {
        setSolicitacao(null);
        setAcompanhante(null);
        return;
      }

      const usuario: Usuario = JSON.parse(usuarioSalvo);

      console.log('USUARIO FAMILIAR:', usuario);

      if (!usuario.id || usuario.tipo !== 'familiar') {
        setSolicitacao(null);
        setAcompanhante(null);
        return;
      }

      const resposta = await fetch(
        `${API_URL}/solicitacoes/familiar/${usuario.id}`
      );

      if (!resposta.ok) {
        throw new Error(
          `Erro ao buscar solicitações: ${resposta.status}`
        );
      }

      const solicitacoes: Solicitacao[] = await resposta.json();

      console.log('SOLICITAÇÕES DO FAMILIAR:', solicitacoes);

      if (!solicitacoes || solicitacoes.length === 0) {
        setSolicitacao(null);
        setAcompanhante(null);
        return;
      }

      const solicitacaoEncontrada = solicitacoes[0];

      setSolicitacao(solicitacaoEncontrada);

      const respostaAcompanhante = await fetch(
        `${API_URL}/acompanhantes/${solicitacaoEncontrada.acompanhanteId}`
      );

      if (!respostaAcompanhante.ok) {
        setAcompanhante(null);
        return;
      }

      const acompanhanteEncontrado: Acompanhante =
        await respostaAcompanhante.json();

      console.log('ACOMPANHANTE:', acompanhanteEncontrado);

      setAcompanhante(acompanhanteEncontrado);
    } catch (error) {
      console.log('ERRO AO CARREGAR SOLICITAÇÃO:', error);
      setSolicitacao(null);
      setAcompanhante(null);
    } finally {
      setCarregando(false);
    }
  }

  function abrirServico(servico: string) {
    router.push({
      pathname: '/acompanhantes',
      params: { servico },
    });
  }

  function obterStatus() {
    if (solicitacao?.status === 'Concluído') return 'Atendimento concluído';
    if (solicitacao?.status === 'Aceito') return 'Atendimento confirmado';
    if (solicitacao?.status === 'Recusado') return 'Solicitação recusada';
    if (solicitacao?.status === 'Cancelado') return 'Atendimento cancelado';
    if (solicitacao?.status === 'Pendente') return 'Aguardando resposta';

    return 'Status indisponível';
  }

  function obterDescricaoStatus() {
    if (solicitacao?.status === 'Concluído') {
      return 'O atendimento foi finalizado. Obrigado por utilizar o VIVA+!';
    }

    if (solicitacao?.status === 'Aceito') {
      return 'O acompanhante aceitou sua solicitação.';
    }

    if (solicitacao?.status === 'Recusado') {
      return 'O acompanhante recusou esta solicitação. Você pode procurar outro acompanhante.';
    }

    if (solicitacao?.status === 'Cancelado') {
      return 'Este atendimento foi cancelado.';
    }

    if (solicitacao?.status === 'Pendente') {
      return 'Sua solicitação foi enviada e está aguardando uma resposta.';
    }

    return 'Não foi possível identificar o status deste atendimento.';
  }

  function obterCorStatus() {
    if (
      solicitacao?.status === 'Concluído' ||
      solicitacao?.status === 'Aceito'
    ) {
      return '#E4F1E5';
    }

    if (
      solicitacao?.status === 'Recusado' ||
      solicitacao?.status === 'Cancelado'
    ) {
      return '#FCE8E8';
    }

    return '#FFF2D9';
  }

  function obterCorTextoStatus() {
    if (
      solicitacao?.status === 'Concluído' ||
      solicitacao?.status === 'Aceito'
    ) {
      return '#39734A';
    }

    if (
      solicitacao?.status === 'Recusado' ||
      solicitacao?.status === 'Cancelado'
    ) {
      return '#A64242';
    }

    return '#916B2E';
  }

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

  if (!fontesCarregadas) {
    return null;
  }

  if (carregando) {
    return (
      <SafeAreaView style={styles.loading}>
        <Text style={styles.loadingLogo}>VIVA+</Text>
        <ActivityIndicator size="small" color="#8065B8" />
        <Text style={styles.loadingText}>
          Carregando seus atendimentos...
        </Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* CABEÇALHO */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.settingsButton}
            activeOpacity={0.8}
            onPress={() =>
              mostrarNotificacao(
                'info',
                'Estamos preparando essa funcionalidade para uma próxima atualização.',
                'Configurações'
              )
            }
          >
            <Text style={styles.settingsIcon}>⚙</Text>
          </TouchableOpacity>
        </View>

        {/* SAUDAÇÃO */}
        <View style={styles.greetingContainer}>
          <Text style={styles.greeting}>Olá! 👋</Text>
          <Text style={styles.title}>O que você precisa hoje?</Text>
          <Text style={styles.description}>
            Estamos aqui para ajudar você.
          </Text>
        </View>

        {/* BUSCA */}
        <TouchableOpacity
          style={styles.search}
          activeOpacity={0.85}
          onPress={() => router.push('/acompanhantes')}
        >
          <Text style={styles.searchIcon}>⌕</Text>
          <Text style={styles.searchText}>
            Buscar acompanhante...
          </Text>
          <Text style={styles.searchArrow}>›</Text>
        </TouchableOpacity>

        {/* ASSISTENTE VIRTUAL */}
        <View style={styles.aiCard}>
          <View style={styles.aiHeader}>
            <View style={styles.aiIconContainer}>
              <Text style={styles.aiIcon}>✦</Text>
            </View>

            <View style={styles.aiTexts}>
              <Text style={styles.aiTitle}>
                Assistente virtual VIVA+
              </Text>
              <Text style={styles.aiDescription}>
                Tem alguma dúvida? Estou aqui para ajudar você!
              </Text>
            </View>
          </View>

          <TouchableOpacity
            style={styles.aiButton}
            activeOpacity={0.85}
            onPress={() => router.push('/chat-ia')}
          >
            <Text style={styles.aiButtonText}>
              CONVERSAR COM A IA
            </Text>
            <Text style={styles.aiButtonArrow}>›</Text>
          </TouchableOpacity>
        </View>

        {/* SERVIÇOS */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>
            Serviços disponíveis
          </Text>
          <Text style={styles.sectionSubtitle}>
            Escolha como podemos ajudar
          </Text>
        </View>

        {/* ACOMPANHAMENTO */}
        <TouchableOpacity
          style={styles.serviceCard}
          activeOpacity={0.85}
          onPress={() => abrirServico('Acompanhamento')}
        >
          <View style={styles.serviceIconBox}>
            <MaterialCommunityIcons
              name="calendar-check-outline"
              size={29}
              color="#8065B8"
            />
          </View>

          <View style={styles.serviceTexts}>
            <Text style={styles.cardTitle}>Acompanhamento</Text>
            <Text style={styles.cardDescription}>
              Consultas, exames e compromissos.
            </Text>
          </View>

          <Text style={styles.cardArrow}>›</Text>
        </TouchableOpacity>

        {/* COMPANHIA */}
        <TouchableOpacity
          style={styles.serviceCard}
          activeOpacity={0.85}
          onPress={() => abrirServico('Companhia')}
        >
          <View style={styles.serviceIconBox}>
            <MaterialCommunityIcons
              name="account-heart-outline"
              size={31}
              color="#8065B8"
            />
          </View>

          <View style={styles.serviceTexts}>
            <Text style={styles.cardTitle}>Companhia</Text>
            <Text style={styles.cardDescription}>
              Conversar, passear ou realizar atividades.
            </Text>
          </View>

          <Text style={styles.cardArrow}>›</Text>
        </TouchableOpacity>

        {/* AUXÍLIO EM TAREFAS */}
        <TouchableOpacity
          style={styles.serviceCard}
          activeOpacity={0.85}
          onPress={() => abrirServico('Auxílio em tarefas')}
        >
          <View style={styles.serviceIconBox}>
            <MaterialCommunityIcons
              name="basket-outline"
              size={31}
              color="#8065B8"
            />
          </View>

          <View style={styles.serviceTexts}>
            <Text style={styles.cardTitle}>Auxílio em tarefas</Text>
            <Text style={styles.cardDescription}>
              Ajuda com pequenas tarefas do dia a dia.
            </Text>
          </View>

          <Text style={styles.cardArrow}>›</Text>
        </TouchableOpacity>

        {/* MEUS ATENDIMENTOS */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>
            Meus atendimentos
          </Text>
          <Text style={styles.sectionSubtitle}>
            Acompanhe suas solicitações
          </Text>
        </View>

        {solicitacao ? (
          <View style={styles.appointmentCard}>
            <View style={styles.appointmentHeader}>
              <View style={styles.appointmentAvatar}>
                <Text style={styles.appointmentAvatarText}>
                  {acompanhante?.nome
                    ? acompanhante.nome.charAt(0).toUpperCase()
                    : 'A'}
                </Text>
              </View>

              <View style={styles.appointmentNameContainer}>
                <Text style={styles.appointmentLabel}>
                  SEU ACOMPANHANTE
                </Text>
                <Text style={styles.appointmentTitle}>
                  {acompanhante?.nome || 'Acompanhante'}
                </Text>
              </View>
            </View>

            <View style={styles.appointmentDivider} />

            <View style={styles.infoRow}>
              <Text style={styles.infoIcon}>▦</Text>
              <Text style={styles.appointmentInfo}>
                {solicitacao.data}
              </Text>
            </View>

            <View style={styles.infoRow}>
              <Text style={styles.infoIcon}>◷</Text>
              <Text style={styles.appointmentInfo}>
                {solicitacao.horario}
              </Text>
            </View>

            <View style={styles.infoRow}>
              <Text style={styles.infoIcon}>⌖</Text>
              <Text style={styles.appointmentInfo}>
                {solicitacao.local}
              </Text>
            </View>

            {solicitacao.observacao ? (
              <View style={styles.infoRow}>
                <Text style={styles.infoIcon}>✎</Text>
                <Text style={styles.appointmentInfo}>
                  {solicitacao.observacao}
                </Text>
              </View>
            ) : null}

            <View
              style={[
                styles.status,
                { backgroundColor: obterCorStatus() },
              ]}
            >
              <Text
                style={[
                  styles.statusText,
                  { color: obterCorTextoStatus() },
                ]}
              >
                {obterStatus()}
              </Text>
            </View>

            <Text style={styles.statusDescription}>
              {obterDescricaoStatus()}
            </Text>
          </View>
        ) : (
          <View style={styles.emptyCard}>
            <View style={styles.emptyIconContainer}>
              <Text style={styles.emptyIcon}>♡</Text>
            </View>

            <Text style={styles.emptyTitle}>
              Nenhum atendimento ainda
            </Text>

            <Text style={styles.emptyDescription}>
              Quando você solicitar um acompanhante,
              seus atendimentos aparecerão aqui.
            </Text>

            <TouchableOpacity
              style={styles.emptyButton}
              onPress={() => router.push('/acompanhantes')}
              activeOpacity={0.85}
            >
              <Text style={styles.emptyButtonText}>
                ENCONTRAR ACOMPANHANTE
              </Text>
            </TouchableOpacity>
          </View>
        )}

        <TouchableOpacity
          style={styles.button}
          activeOpacity={0.85}
          onPress={() => router.push('/meus-atendimentos')}
        >
          <Text style={styles.buttonText}>
            MEUS ATENDIMENTOS
          </Text>
          <Text style={styles.buttonArrow}>›</Text>
        </TouchableOpacity>

        {/* SAIR DA CONTA */}
        <TouchableOpacity
          style={styles.logoutButton}
          activeOpacity={0.85}
          onPress={sairDaConta}
        >
          <Text style={styles.logoutButtonText}>
            SAIR DA CONTA
          </Text>
        </TouchableOpacity>

        <Text style={styles.footer}>
          VIVA+ • Mais autonomia. Mais companhia. Mais vida.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F6F1FA',
  },

  content: {
    paddingHorizontal: 22,
    paddingTop: 18,
    paddingBottom: 35,
  },

  header: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    marginBottom: 30,
  },

  settingsButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#E9DFF4',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#DCCBEF',
  },

  settingsIcon: {
    fontFamily: 'Nunito_600SemiBold',
    fontSize: 23,
    color: '#8065B8',
  },

  greetingContainer: {
    marginBottom: 22,
  },

  greeting: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 18,
    color: '#8065B8',
    marginBottom: 7,
  },

  title: {
    fontFamily: 'Nunito_900Black',
    fontSize: 25,
    color: '#53347F',
    letterSpacing: -0.5,
  },

  description: {
    fontFamily: 'Nunito_400Regular',
    fontSize: 14,
    color: '#81778B',
    marginTop: 7,
  },

  search: {
    minHeight: 58,
    backgroundColor: '#FFFFFF',
    borderRadius: 19,
    paddingHorizontal: 17,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 22,
    borderWidth: 1,
    borderColor: '#EEE6F5',
    elevation: 2,
    shadowColor: '#8065B8',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.07,
    shadowRadius: 7,
  },

  searchIcon: {
    fontFamily: 'Nunito_400Regular',
    fontSize: 27,
    color: '#8065B8',
    marginRight: 12,
  },

  searchText: {
    flex: 1,
    fontFamily: 'Nunito_600SemiBold',
    fontSize: 14,
    color: '#8A8491',
  },

  searchArrow: {
    fontFamily: 'Nunito_600SemiBold',
    fontSize: 25,
    color: '#A99ABD',
  },

  aiCard: {
    backgroundColor: '#F0EAF7',
    borderWidth: 1,
    borderColor: '#D5BDEA',
    borderRadius: 21,
    padding: 17,
    marginBottom: 30,
  },

  aiHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 17,
  },

  aiIconContainer: {
    width: 43,
    height: 43,
    borderRadius: 15,
    backgroundColor: '#E1D3F0',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },

  aiIcon: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 26,
    color: '#8065B8',
  },

  aiTexts: {
    flex: 1,
  },

  aiTitle: {
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 16,
    color: '#39734A',
    marginBottom: 5,
  },

  aiDescription: {
    fontFamily: 'Nunito_400Regular',
    fontSize: 12,
    lineHeight: 18,
    color: '#6F7D70',
  },

  aiButton: {
    height: 47,
    borderRadius: 13,
    backgroundColor: '#91B49B',
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },

  aiButtonText: {
    fontFamily: 'Nunito_800ExtraBold',
    color: '#FFFFFF',
    fontSize: 12,
    letterSpacing: 0.3,
  },

  aiButtonArrow: {
    fontFamily: 'Nunito_700Bold',
    color: '#FFFFFF',
    fontSize: 21,
    marginLeft: 9,
  },

  sectionHeader: {
    marginBottom: 14,
    marginTop: 2,
  },

  sectionTitle: {
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 19,
    color: '#352D3D',
  },

  sectionSubtitle: {
    fontFamily: 'Nunito_400Regular',
    fontSize: 12,
    color: '#8C8198',
    marginTop: 4,
  },

  serviceCard: {
    minHeight: 91,
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 14,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#EEE8F3',
    elevation: 2,
    shadowColor: '#8065B8',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
  },

  serviceIconBox: {
    width: 57,
    height: 57,
    borderRadius: 17,
    backgroundColor: '#F0EAF7',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },

  serviceTexts: {
    flex: 1,
  },

  cardTitle: {
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 15,
    color: '#352D3D',
    marginBottom: 5,
  },

  cardDescription: {
    fontFamily: 'Nunito_400Regular',
    fontSize: 12,
    lineHeight: 18,
    color: '#807787',
  },

  cardArrow: {
    fontFamily: 'Nunito_600SemiBold',
    fontSize: 26,
    color: '#A795BC',
    marginLeft: 6,
  },

  appointmentCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: '#EEE8F3',
    elevation: 2,
    shadowColor: '#8065B8',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 7,
  },

  appointmentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  appointmentAvatar: {
    width: 49,
    height: 49,
    borderRadius: 25,
    backgroundColor: '#EDE4F6',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },

  appointmentAvatarText: {
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 21,
    color: '#8065B8',
  },

  appointmentNameContainer: {
    flex: 1,
  },

  appointmentLabel: {
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 9,
    color: '#9B8DAA',
    letterSpacing: 0.8,
    marginBottom: 4,
  },

  appointmentTitle: {
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 17,
    color: '#352D3D',
  },

  appointmentDivider: {
    height: 1,
    backgroundColor: '#F0EAF4',
    marginVertical: 16,
  },

  infoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 11,
  },

  infoIcon: {
    width: 27,
    fontFamily: 'Nunito_600SemiBold',
    fontSize: 17,
    color: '#8065B8',
  },

  appointmentInfo: {
    flex: 1,
    fontFamily: 'Nunito_400Regular',
    fontSize: 13,
    color: '#6F6876',
    lineHeight: 20,
  },

  status: {
    alignSelf: 'flex-start',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
    marginTop: 8,
  },

  statusText: {
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 12,
  },

  statusDescription: {
    fontFamily: 'Nunito_400Regular',
    fontSize: 12,
    lineHeight: 19,
    color: '#817887',
    marginTop: 12,
  },

  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 22,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#EEE8F3',
  },

  emptyIconContainer: {
    width: 58,
    height: 58,
    borderRadius: 20,
    backgroundColor: '#F0EAF7',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 13,
  },

  emptyIcon: {
    fontFamily: 'Nunito_600SemiBold',
    fontSize: 31,
    color: '#8065B8',
  },

  emptyTitle: {
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 16,
    color: '#44384F',
    marginBottom: 8,
    textAlign: 'center',
  },

  emptyDescription: {
    fontFamily: 'Nunito_400Regular',
    fontSize: 13,
    lineHeight: 20,
    color: '#817887',
    textAlign: 'center',
    marginBottom: 18,
  },

  emptyButton: {
    backgroundColor: '#8065B8',
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 12,
  },

  emptyButtonText: {
    fontFamily: 'Nunito_800ExtraBold',
    color: '#FFFFFF',
    fontSize: 11,
  },

  button: {
    minHeight: 53,
    backgroundColor: '#8065B8',
    borderRadius: 15,
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
    marginTop: 20,
    elevation: 2,
    shadowColor: '#8065B8',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 5,
  },

  buttonText: {
    fontFamily: 'Nunito_800ExtraBold',
    color: '#FFFFFF',
    fontSize: 12,
    letterSpacing: 0.5,
  },

  buttonArrow: {
    fontFamily: 'Nunito_700Bold',
    color: '#FFFFFF',
    fontSize: 22,
    marginLeft: 9,
  },

  logoutButton: {
    minHeight: 52,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: '#C9B9D9',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 12,
    backgroundColor: 'transparent',
  },

  logoutButtonText: {
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 12,
    color: '#8065B8',
    letterSpacing: 0.4,
  },

  footer: {
    fontFamily: 'Nunito_400Regular',
    fontSize: 10,
    color: '#A398AF',
    textAlign: 'center',
    marginTop: 25,
  },

  loading: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F6F1FA',
  },

  loadingLogo: {
    fontFamily: 'Nunito_900Black',
    fontSize: 34,
    color: '#8065B8',
    marginBottom: 12,
  },

  loadingText: {
    fontFamily: 'Nunito_400Regular',
    fontSize: 13,
    color: '#817887',
    marginTop: 10,
  },
});
