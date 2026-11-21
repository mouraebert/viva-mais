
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
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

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
  const [solicitacao, setSolicitacao] =
    useState<Solicitacao | null>(null);

  const [acompanhante, setAcompanhante] =
    useState<Acompanhante | null>(null);

  const [carregando, setCarregando] =
    useState(true);

  useFocusEffect(
    useCallback(() => {
      carregarSolicitacao();
    }, [])
  );

  async function carregarSolicitacao() {
    try {
      setCarregando(true);

      const usuarioSalvo = await AsyncStorage.getItem(
        '@viva_usuario'
      );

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

      const solicitacoes: Solicitacao[] =
        await resposta.json();

      console.log(
        'SOLICITAÇÕES DO FAMILIAR:',
        solicitacoes
      );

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

      console.log(
        'ACOMPANHANTE DA SOLICITAÇÃO:',
        acompanhanteEncontrado
      );

      setAcompanhante(acompanhanteEncontrado);

    } catch (error) {
      console.log(
        'ERRO AO CARREGAR SOLICITAÇÃO:',
        error
      );

      setSolicitacao(null);
      setAcompanhante(null);

    } finally {
      setCarregando(false);
    }
  }

  // ABRIR SERVIÇO

  function abrirServico(servico: string) {
    router.push({
      pathname: '/acompanhantes',
      params: {
        servico,
      },
    });
  }

  // STATUS

  function obterStatus() {
    if (solicitacao?.status === 'Concluído') {
      return '✅ Atendimento concluído';
    }

    if (solicitacao?.status === 'Aceito') {
      return '✅ Atendimento confirmado';
    }

    if (solicitacao?.status === 'Recusado') {
      return '❌ Solicitação recusada';
    }

    if (solicitacao?.status === 'Cancelado') {
      return '🚫 Atendimento cancelado';
    }

    if (solicitacao?.status === 'Pendente') {
      return '⏳ Aguardando resposta do acompanhante';
    }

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

  // LOGOUT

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

  // CARREGANDO

  if (carregando) {
    return (
      <View style={styles.loading}>
        <Text style={styles.loadingText}>
          Carregando seus atendimentos...
        </Text>
      </View>
    );
  }

  // TELA

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >

        <Text style={styles.logo}>
          VIVA+
        </Text>

        <Text style={styles.greeting}>
          Olá! 👋
        </Text>

        <Text style={styles.title}>
          O que você precisa hoje?
        </Text>

        <TouchableOpacity
          style={styles.search}
          onPress={() =>
            router.push('/acompanhantes')
          }
        >
          <Text style={styles.searchText}>
            🔎 Buscar acompanhante...
          </Text>
        </TouchableOpacity>

        {/* ASSISTENTE VIRTUAL VIVA+ */}

        <TouchableOpacity
          style={styles.aiCard}
          onPress={() => router.push('/chat-ia' as any)}
          activeOpacity={0.85}
        >
          <Text style={styles.aiTitle}>
            ✨ Assistente virtual VIVA+
          </Text>

          <Text style={styles.aiDescription}>
            Tem alguma dúvida? Estou aqui para ajudar você!
          </Text>

          <View style={styles.aiButton}>
            <Text style={styles.aiButtonText}>
              CONVERSAR COM A IA
            </Text>
          </View>
        </TouchableOpacity>

        <Text style={styles.sectionTitle}>
          Serviços disponíveis
        </Text>

        <TouchableOpacity
          style={styles.card}
          onPress={() =>
            abrirServico('Acompanhamento')
          }
        >
          <Text style={styles.cardTitle}>
            Acompanhamento
          </Text>

          <Text style={styles.cardDescription}>
            Consultas, exames e compromissos.
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.card}
          onPress={() =>
            abrirServico('Companhia')
          }
        >
          <Text style={styles.cardTitle}>
            Companhia
          </Text>

          <Text style={styles.cardDescription}>
            Companhia para conversar,
            passear ou realizar atividades.
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.card}
          onPress={() =>
            abrirServico('Auxílio em tarefas')
          }
        >
          <Text style={styles.cardTitle}>
            Auxílio em tarefas
          </Text>

          <Text style={styles.cardDescription}>
            Ajuda com pequenas tarefas
            do dia a dia.
          </Text>
        </TouchableOpacity>

        <Text style={styles.sectionTitle}>
          Meus atendimentos
        </Text>

        {solicitacao ? (
          <View style={styles.appointmentCard}>

            <Text style={styles.appointmentTitle}>
              {acompanhante?.nome || 'Acompanhante'}
            </Text>

            <Text style={styles.appointmentInfo}>
              📅 {solicitacao.data}
            </Text>

            <Text style={styles.appointmentInfo}>
              🕐 {solicitacao.horario}
            </Text>

            <Text style={styles.appointmentInfo}>
              📍 {solicitacao.local}
            </Text>

            {solicitacao.observacao ? (
              <Text style={styles.appointmentInfo}>
                📝 {solicitacao.observacao}
              </Text>
            ) : null}

            <View style={styles.status}>
              <Text style={styles.statusText}>
                {obterStatus()}
              </Text>
            </View>

            <Text style={styles.statusDescription}>
              {obterDescricaoStatus()}
            </Text>

          </View>
        ) : (
          <View style={styles.emptyCard}>

            <Text style={styles.emptyTitle}>
              Nenhum atendimento ainda
            </Text>

            <Text style={styles.emptyDescription}>
              Quando você solicitar um
              acompanhante, seus
              atendimentos aparecerão aqui.
            </Text>

          </View>
        )}

        <TouchableOpacity
          style={styles.button}
          onPress={() =>
            router.push('/meus-atendimentos')
          }
        >
          <Text style={styles.buttonText}>
            MEUS ATENDIMENTOS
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

  logo: {
    ...tipografia.logo,
    fontSize: 32,
    marginBottom: 30,
  },

  greeting: {
    fontSize: 18,
    color: colors.textSec,
    marginBottom: 5,
  },

  title: {
    ...tipografia.title,
    marginBottom: 25,
  },

  search: {
    ...componentes.searchBar,
    height: 55,
    justifyContent: 'center',
    marginBottom: 20,
  },

  searchText: {
    ...tipografia.body,
    fontSize: 16,
  },

  // CARD DA INTELIGÊNCIA ARTIFICIAL

  aiCard: {
    backgroundColor: '#E8F4E9',
    borderRadius: 16,
    padding: 18,
    marginBottom: 30,
    borderWidth: 1,
    borderColor: '#C8E6CC',
  },

  aiTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#176B35',
    marginBottom: 8,
  },

  aiDescription: {
    fontSize: 14,
    color: '#45634C',
    lineHeight: 21,
    marginBottom: 15,
  },

  aiButton: {
    backgroundColor: '#159D49',
    paddingVertical: 12,
    paddingHorizontal: 15,
    borderRadius: 10,
    alignItems: 'center',
  },

  aiButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },

  sectionTitle: {
    ...tipografia.titleSecao,
    marginBottom: 15,
  },

  card: {
    ...componentes.card,
    marginBottom: espacamentos.cardGap,
  },

  cardTitle: {
    ...tipografia.cardTitle,
    fontSize: 18,
    marginBottom: 8,
  },

  cardDescription: {
    ...tipografia.body,
    fontSize: 15,
    lineHeight: 22,
  },

  emptyCard: {
    ...componentes.cardDestaque,
  },

  emptyTitle: {
    ...tipografia.cardTitle,
    fontSize: 17,
    marginBottom: 8,
  },

  emptyDescription: {
    ...tipografia.body,
    fontSize: 14,
    lineHeight: 20,
  },

  appointmentCard: {
    ...componentes.card,
    marginBottom: 15,
  },

  appointmentTitle: {
    ...tipografia.cardTitle,
    fontSize: 19,
    marginBottom: 15,
  },

  appointmentInfo: {
    ...tipografia.body,
    fontSize: 15,
    marginBottom: 8,
  },

  status: {
    ...componentes.badgeConfirmado,
    marginTop: 10,
  },

  statusText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.badgeConfirmText,
  },

  statusDescription: {
    ...tipografia.body,
    fontSize: 14,
    lineHeight: 20,
    marginTop: 10,
  },

  button: {
    ...componentes.BtnPrimario,
    marginTop: 15,
    backgroundColor: '#17a044',
  },

  buttonText: {
    ...tipografia.button,
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },

  logoutButton: {
    ...componentes.BtnBorda,
    marginTop: 25,
  },

  logoutButtonText: {
    ...tipografia.button,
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
  },

});
