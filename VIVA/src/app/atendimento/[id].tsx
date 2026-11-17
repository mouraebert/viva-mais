
import { API_URL } from '@/constants/api';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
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
  familiarId: number | null;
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
  experiencia: string;
  avaliacao: number;
  servico: string;
  valorHora: number;
};

type Usuario = {
  id: number;
  nome: string;
  email: string;
  tipo: string;
};

export default function AtendimentoScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();

  const idSolicitacao = Number(id);

  const [solicitacao, setSolicitacao] =
    useState<Solicitacao | null>(null);

  const [acompanhante, setAcompanhante] =
    useState<Acompanhante | null>(null);

  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    carregarAtendimento();
  }, [id]);

  // ==========================================
  // CARREGAR ATENDIMENTO
  // ==========================================

  async function carregarAtendimento() {
    setCarregando(true);
    setSolicitacao(null);
    setAcompanhante(null);

    try {
      if (
        !id ||
        !Number.isInteger(idSolicitacao) ||
        idSolicitacao <= 0
      ) {
        Alert.alert('Erro', 'Atendimento não identificado.');
        return;
      }

      // Buscar solicitação no Spring Boot

      const respostaSolicitacao = await fetch(
        `${API_URL}/solicitacoes/${idSolicitacao}`
      );

      if (!respostaSolicitacao.ok) {
        console.log(
          'ERRO SOLICITAÇÃO:',
          respostaSolicitacao.status
        );

        Alert.alert(
          'Erro',
          'Não foi possível carregar o atendimento.'
        );
        return;
      }

      const solicitacaoEncontrada: Solicitacao =
        await respostaSolicitacao.json();

      console.log(
        'SOLICITAÇÃO ENCONTRADA:',
        solicitacaoEncontrada
      );

      setSolicitacao(solicitacaoEncontrada);

      // Buscar acompanhante no Spring Boot

      const respostaAcompanhante = await fetch(
        `${API_URL}/acompanhantes/${solicitacaoEncontrada.acompanhanteId}`
      );

      if (!respostaAcompanhante.ok) {
        console.log(
          'ERRO ACOMPANHANTE:',
          respostaAcompanhante.status
        );
      } else {
        const acompanhanteEncontrado: Acompanhante =
          await respostaAcompanhante.json();

        console.log(
          'ACOMPANHANTE ENCONTRADO:',
          acompanhanteEncontrado
        );

        setAcompanhante(acompanhanteEncontrado);
      }
    } catch (error) {
      console.log('ERRO AO CARREGAR ATENDIMENTO:', error);

      Alert.alert(
        'Erro',
        'Ocorreu um erro ao carregar o atendimento.'
      );
    } finally {
      setCarregando(false);
    }
  }

  // ==========================================
  // ATUALIZAR STATUS
  // ==========================================

  async function atualizarStatus(novoStatus: string) {
    if (!solicitacao) {
      return false;
    }

    try {
      const usuarioSalvo = await AsyncStorage.getItem('@viva_usuario');

      if (!usuarioSalvo) {
        Alert.alert(
          'Erro',
          'Usuário não identificado. Faça login novamente.'
        );
        return false;
      }

      const usuario: Usuario = JSON.parse(usuarioSalvo);

      const resposta = await fetch(
        `${API_URL}/solicitacoes/${solicitacao.id}/status`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            status: novoStatus,
            tipoUsuario: usuario.tipo,
            usuarioId: String(usuario.id),
          }),
        }
      );

      const dados = await resposta.json().catch(() => null);

      console.log('RESPOSTA DO BACKEND:', dados);

      if (!resposta.ok) {
        console.log(
          'ERRO AO ATUALIZAR STATUS:',
          resposta.status,
          dados
        );

        Alert.alert(
          'Não foi possível atualizar',
          dados?.mensagem ||
            dados?.erro ||
            'Verifique se o atendimento ainda pode ser alterado.'
        );

        return false;
      }

      setSolicitacao(dados as Solicitacao);

      return true;
    } catch (error) {
      console.log('ERRO AO ATUALIZAR STATUS:', error);

      Alert.alert(
        'Erro',
        'Não foi possível comunicar com o servidor.'
      );

      return false;
    }
  }

  // ==========================================
  // STATUS
  // ==========================================

  function obterStatus() {
    if (solicitacao?.status === 'Pendente') {
      return '⏳ Aguardando resposta';
    }

    if (solicitacao?.status === 'Aceito') {
      return '✅ Atendimento confirmado';
    }

    if (solicitacao?.status === 'Concluído') {
      return '✅ Atendimento concluído';
    }

    if (solicitacao?.status === 'Recusado') {
      return '❌ Solicitação recusada';
    }

    if (solicitacao?.status === 'Cancelado') {
      return '🚫 Atendimento cancelado';
    }

    return `Status: ${solicitacao?.status ?? 'Indisponível'}`;
  }

  // ==========================================
  // CANCELAR ATENDIMENTO
  // ==========================================

  function cancelarAtendimento() {
    if (!solicitacao) return;

    Alert.alert(
      'Cancelar atendimento?',
      'Tem certeza que deseja cancelar esta solicitação?',
      [
        {
          text: 'Voltar',
          style: 'cancel',
        },
        {
          text: 'Cancelar atendimento',
          style: 'destructive',
          onPress: async () => {
            const sucesso = await atualizarStatus('Cancelado');

            if (sucesso) {
              Alert.alert(
                'Atendimento cancelado',
                'A solicitação foi cancelada.'
              );
            }
          },
        },
      ]
    );
  }

  // ==========================================
  // CARREGANDO
  // ==========================================

  if (carregando) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color="#111827" />

        <Text style={styles.loadingText}>
          Carregando atendimento...
        </Text>
      </View>
    );
  }

  // ==========================================
  // NÃO ENCONTROU
  // ==========================================

  if (!solicitacao) {
    return (
      <View style={styles.loading}>
        <Text style={styles.errorText}>
          Atendimento não encontrado.
        </Text>

        <TouchableOpacity
          style={styles.button}
          onPress={() => router.back()}
        >
          <Text style={styles.buttonText}>VOLTAR</Text>
        </TouchableOpacity>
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
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.back}>‹ Voltar</Text>
        </TouchableOpacity>

        <Text style={styles.title}>Meu atendimento</Text>

        <Text style={styles.subtitle}>
          Confira os detalhes da sua solicitação.
        </Text>

        <View style={styles.profileCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {acompanhante?.nome?.charAt(0) || '?'}
            </Text>
          </View>

          <View style={styles.profileInfo}>
            <Text style={styles.name}>
              {acompanhante?.nome || 'Acompanhante'}
            </Text>

            {acompanhante && (
              <>
                <Text style={styles.rating}>
                  ⭐ {acompanhante.avaliacao}
                </Text>

                <Text style={styles.experience}>
                  {acompanhante.experiencia}
                </Text>
              </>
            )}
          </View>
        </View>

        <View style={styles.statusCard}>
          <Text style={styles.statusTitle}>Status</Text>
          <Text style={styles.statusText}>{obterStatus()}</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>
            Detalhes do atendimento
          </Text>

          <Text style={styles.label}>📅 Data</Text>
          <Text style={styles.value}>{solicitacao.data}</Text>

          <Text style={styles.label}>🕐 Horário</Text>
          <Text style={styles.value}>{solicitacao.horario}</Text>

          <Text style={styles.label}>📍 Local</Text>
          <Text style={styles.value}>{solicitacao.local}</Text>

          {solicitacao.observacao ? (
            <>
              <Text style={styles.label}>📝 Observação</Text>
              <Text style={styles.value}>
                {solicitacao.observacao}
              </Text>
            </>
          ) : null}
        </View>

        {acompanhante && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Serviço</Text>

            <Text style={styles.label}>Serviço oferecido</Text>
            <Text style={styles.value}>
              {acompanhante.servico}
            </Text>

            <Text style={styles.label}>Valor por hora</Text>
            <Text style={styles.price}>
              R$ {acompanhante.valorHora}/h
            </Text>
          </View>
        )}

        {/* O botão aparece somente após a conclusão. */}

        {solicitacao.status === 'Concluído' && (
          <TouchableOpacity
            style={styles.reviewButton}
            onPress={() =>
              router.push({
                pathname: '/avaliar/[id]',
                params: { id: String(solicitacao.id) },
              })
            }
          >
            <Text style={styles.reviewButtonText}>
              ⭐ AVALIAR ACOMPANHANTE
            </Text>
          </TouchableOpacity>
        )}

        {/* Só permite cancelar solicitações pendentes ou aceitas. */}

        {['Pendente', 'Aceito'].includes(solicitacao.status) && (
          <TouchableOpacity
            style={styles.cancelButton}
            onPress={cancelarAtendimento}
          >
            <Text style={styles.cancelText}>
              CANCELAR ATENDIMENTO
            </Text>
          </TouchableOpacity>
        )}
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
    padding: 25,
    paddingTop: 55,
    paddingBottom: 40,
  },
  back: {
    fontSize: 16,
    marginBottom: 25,
    color: '#111111',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 8,
    color: '#111111',
  },
  subtitle: {
    fontSize: 15,
    marginBottom: 25,
    color: '#555555',
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#DDDDDD',
    borderRadius: 14,
    padding: 18,
    marginBottom: 15,
  },
  avatar: {
    width: 65,
    height: 65,
    borderRadius: 33,
    backgroundColor: '#EEEEEE',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
  },
  avatarText: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#111111',
  },
  profileInfo: {
    flex: 1,
  },
  name: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 5,
    color: '#111111',
  },
  rating: {
    fontSize: 15,
    marginBottom: 3,
    color: '#333333',
  },
  experience: {
    fontSize: 14,
    color: '#555555',
  },
  statusCard: {
    borderWidth: 1,
    borderColor: '#DDDDDD',
    borderRadius: 14,
    padding: 18,
    marginBottom: 15,
  },
  statusTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 8,
    color: '#333333',
  },
  statusText: {
    fontSize: 17,
    fontWeight: 'bold',
    color: '#111111',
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
    color: '#111111',
  },
  label: {
    fontSize: 14,
    fontWeight: 'bold',
    marginTop: 10,
    marginBottom: 4,
    color: '#333333',
  },
  value: {
    fontSize: 16,
    lineHeight: 22,
    color: '#111111',
  },
  price: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#111111',
  },
  reviewButton: {
    minHeight: 55,
    backgroundColor: '#111827',
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 5,
    marginBottom: 15,
    paddingHorizontal: 12,
  },
  reviewButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: 'bold',
  },
  cancelButton: {
    height: 55,
    borderWidth: 1,
    borderColor: '#000000',
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 5,
  },
  cancelText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#111111',
  },
  button: {
    height: 52,
    paddingHorizontal: 30,
    backgroundColor: '#000000',
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  buttonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  loading: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 30,
    backgroundColor: '#FFFFFF',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#111111',
  },
  errorText: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 20,
    color: '#111111',
  },
});
