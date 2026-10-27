import { supabase } from '@/supabase/supabase';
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

      const {
        data: authData,
        error: authError,
      } = await supabase.auth.getUser();

      console.log(
        'AUTH FAMILIAR:',
        authData.user
      );

      console.log(
        'ERRO AUTH:',
        authError
      );

      if (authError || !authData.user) {
        setSolicitacao(null);
        setAcompanhante(null);
        return;
      }

      const {
        data: usuario,
        error: usuarioError,
      } = await supabase
        .from('usuarios')
        .select('id, nome, tipo, auth_id')
        .eq('auth_id', authData.user.id)
        .maybeSingle();

      console.log(
        'USUARIO FAMILIAR:',
        usuario
      );

      console.log(
        'ERRO USUARIO:',
        usuarioError
      );

      if (usuarioError || !usuario) {
        setSolicitacao(null);
        setAcompanhante(null);
        return;
      }

      if (usuario.tipo !== 'familiar') {
        setSolicitacao(null);
        setAcompanhante(null);
        return;
      }

      const {
        data: solicitacaoEncontrada,
        error: solicitacaoError,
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
        .eq('familiar_id', usuario.id)
        .order('created_at', {
          ascending: false,
        })
        .limit(1)
        .maybeSingle();

      console.log(
        'SOLICITAÇÃO DO FAMILIAR:',
        solicitacaoEncontrada
      );

      console.log(
        'ERRO SOLICITAÇÃO:',
        solicitacaoError
      );

      if (solicitacaoError) {
        setSolicitacao(null);
        setAcompanhante(null);
        return;
      }

      if (!solicitacaoEncontrada) {
        setSolicitacao(null);
        setAcompanhante(null);
        return;
      }

      setSolicitacao(
        solicitacaoEncontrada
      );

      const {
        data: acompanhanteEncontrado,
        error: acompanhanteError,
      } = await supabase
        .from('acompanhantes')
        .select('id, nome')
        .eq(
          'id',
          solicitacaoEncontrada.acompanhante_id
        )
        .maybeSingle();

      console.log(
        'ACOMPANHANTE DA SOLICITAÇÃO:',
        acompanhanteEncontrado
      );

      console.log(
        'ERRO ACOMPANHANTE:',
        acompanhanteError
      );

      if (
        !acompanhanteError &&
        acompanhanteEncontrado
      ) {
        setAcompanhante(
          acompanhanteEncontrado
        );
      } else {
        setAcompanhante(null);
      }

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

  // ==========================================
  // ABRIR SERVIÇO
  // ==========================================

  function abrirServico(
    servico: string
  ) {
    router.push({
      pathname: '/acompanhantes',
      params: {
        servico,
      },
    });
  }

  // ==========================================
  // STATUS
  // ==========================================

  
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
        <Text style={styles.loadingText}>
          Carregando seus atendimentos...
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

        {/* LOGO */}

        <Text style={styles.logo}>
          VIVA+
        </Text>

        {/* SAUDAÇÃO */}

        <Text style={styles.greeting}>
          Olá! 👋
        </Text>

        <Text style={styles.title}>
          O que você precisa hoje?
        </Text>

        {/* BUSCAR ACOMPANHANTE */}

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

        {/* SERVIÇOS */}

        <Text style={styles.sectionTitle}>
          Serviços disponíveis
        </Text>

        <TouchableOpacity
          style={styles.card}
          onPress={() =>
            abrirServico(
              'Acompanhamento'
            )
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
            abrirServico(
              'Companhia'
            )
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
            abrirServico(
              'Auxílio em tarefas'
            )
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

        {/* MEUS ATENDIMENTOS */}

        <Text style={styles.sectionTitle}>
          Meus atendimentos
        </Text>

        {solicitacao ? (
          <View
            style={
              styles.appointmentCard
            }
          >

            <Text
              style={
                styles.appointmentTitle
              }
            >
              {acompanhante?.nome ||
                'Acompanhante'}
            </Text>

            <Text
              style={
                styles.appointmentInfo
              }
            >
              📅 {solicitacao.data}
            </Text>

            <Text
              style={
                styles.appointmentInfo
              }
            >
              🕐 {solicitacao.horario}
            </Text>

            <Text
              style={
                styles.appointmentInfo
              }
            >
              📍 {solicitacao.local}
            </Text>

            {solicitacao.observacao ? (
              <Text
                style={
                  styles.appointmentInfo
                }
              >
                📝 {solicitacao.observacao}
              </Text>
            ) : null}

            {/* STATUS */}

            <View style={styles.status}>
              <Text
                style={
                  styles.statusText
                }
              >
                {obterStatus()}
              </Text>
            </View>

            <Text
              style={
                styles.statusDescription
              }
            >
              {obterDescricaoStatus()}
            </Text>

          </View>
        ) : (
          <View style={styles.emptyCard}>

            <Text
              style={styles.emptyTitle}
            >
              Nenhum atendimento ainda
            </Text>

            <Text
              style={
                styles.emptyDescription
              }
            >
              Quando você solicitar um
              acompanhante, seus
              atendimentos aparecerão aqui.
            </Text>

          </View>
        )}

        {/* BOTÃO MEUS ATENDIMENTOS */}

        <TouchableOpacity
          style={styles.button}
          onPress={() =>
            router.push(
              '/meus-atendimentos'
            )
          }
        >
          <Text style={styles.buttonText}>
            MEUS ATENDIMENTOS
          </Text>
        </TouchableOpacity>

        {/* SAIR */}

        <TouchableOpacity
          style={styles.logoutButton}
          onPress={sairDaConta}
        >
          <Text
            style={
              styles.logoutButtonText
            }
          >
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
    paddingHorizontal: 25,
    paddingTop: 55,
    paddingBottom: 40,
  },

  logo: {
    fontSize: 32,
    fontWeight: 'bold',
    marginBottom: 30,
  },

  greeting: {
    fontSize: 18,
    marginBottom: 5,
  },

  title: {
    fontSize: 26,
    fontWeight: 'bold',
    marginBottom: 25,
  },

  search: {
    height: 55,
    borderWidth: 1,
    borderColor: '#CCCCCC',
    borderRadius: 12,
    paddingHorizontal: 15,
    justifyContent: 'center',
    marginBottom: 30,
  },

  searchText: {
    fontSize: 16,
    color: '#666666',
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
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 8,
  },

  cardDescription: {
    fontSize: 15,
    lineHeight: 22,
  },

  emptyCard: {
    backgroundColor: '#F5F5F5',
    borderRadius: 14,
    padding: 20,
  },

  emptyTitle: {
    fontSize: 17,
    fontWeight: 'bold',
    marginBottom: 8,
  },

  emptyDescription: {
    fontSize: 14,
    lineHeight: 20,
  },

  appointmentCard: {
    borderWidth: 1,
    borderColor: '#DDDDDD',
    borderRadius: 14,
    padding: 20,
    marginBottom: 15,
  },

  appointmentTitle: {
    fontSize: 19,
    fontWeight: 'bold',
    marginBottom: 15,
  },

  appointmentInfo: {
    fontSize: 15,
    marginBottom: 8,
  },

  status: {
    marginTop: 10,
    paddingVertical: 10,
    paddingHorizontal: 12,
    backgroundColor: '#F0F0F0',
    borderRadius: 8,
    alignSelf: 'flex-start',
  },

  statusText: {
    fontSize: 14,
    fontWeight: 'bold',
  },

  statusDescription: {
    fontSize: 14,
    lineHeight: 20,
    marginTop: 10,
  },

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

  logoutButton: {
    height: 55,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#000000',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 25,
  },

  logoutButtonText: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#000000',
  },

  loading: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },

  loadingText: {
    fontSize: 16,
  },
});
