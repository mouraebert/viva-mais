
import { API_URL } from '@/constants/api';
import {
  colors,
  componentes,
  espacamentos,
  radius,
  tipografia,
} from '@/constants/themes';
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

type Usuario = {
  id: number;
  nome: string;
  email: string;
  tipo: string;
};

export default function SolicitacaoScreen() {
  const { id } = useLocalSearchParams();

  const idSolicitacao = Array.isArray(id) ? id[0] : id;

  const [solicitacao, setSolicitacao] =
    useState<Solicitacao | null>(null);

  const [carregando, setCarregando] = useState(true);
  const [finalizando, setFinalizando] = useState(false);

  useEffect(() => {
    carregarSolicitacao();
  }, [idSolicitacao]);

  // ==========================================
  // CARREGAR SOLICITAÇÃO
  // ==========================================

  async function carregarSolicitacao() {
    try {
      setCarregando(true);

      if (!idSolicitacao) {
        Alert.alert('Erro', 'Solicitação não identificada.');
        setSolicitacao(null);
        return;
      }

      const resposta = await fetch(
        `${API_URL}/solicitacoes/${Number(idSolicitacao)}`
      );

      if (!resposta.ok) {
        console.log('ERRO AO BUSCAR SOLICITAÇÃO:', resposta.status);

        Alert.alert(
          'Erro',
          'Não foi possível carregar a solicitação.'
        );

        setSolicitacao(null);
        return;
      }

      const dados: Solicitacao = await resposta.json();

      console.log('SOLICITAÇÃO ENCONTRADA:', dados);

      setSolicitacao(dados);
    } catch (error) {
      console.log('ERRO GERAL AO CARREGAR:', error);

      Alert.alert(
        'Erro',
        'Ocorreu um erro ao carregar a solicitação. Verifique sua conexão com o servidor.'
      );

      setSolicitacao(null);
    } finally {
      setCarregando(false);
    }
  }

  // ==========================================
  // ATUALIZAR STATUS NO BACKEND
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
          'Não foi possível identificar o usuário conectado. Faça login novamente.'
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
        console.log('ERRO AO ATUALIZAR STATUS:', resposta.status, dados);

        Alert.alert(
          'Erro',
          dados?.mensagem ||
            dados?.erro ||
            'Não foi possível atualizar a solicitação.'
        );

        return false;
      }

      setSolicitacao(dados as Solicitacao);

      return true;
    } catch (error) {
      console.log('ERRO GERAL AO ATUALIZAR STATUS:', error);

      Alert.alert(
        'Erro',
        'Não foi possível comunicar com o servidor.'
      );

      return false;
    }
  }

  // ==========================================
  // ACEITAR SOLICITAÇÃO
  // ==========================================

  async function aceitarSolicitacao() {
    if (!solicitacao || solicitacao.status !== 'Pendente') {
      return;
    }

    const sucesso = await atualizarStatus('Aceito');

    if (sucesso) {
      Alert.alert(
        'Solicitação aceita!',
        'O atendimento foi confirmado.'
      );
    }
  }

  // ==========================================
  // RECUSAR SOLICITAÇÃO
  // ==========================================

  function recusarSolicitacao() {
    if (!solicitacao || solicitacao.status !== 'Pendente') {
      return;
    }

    Alert.alert(
      'Recusar solicitação?',
      'Tem certeza que deseja recusar este atendimento?',
      [
        {
          text: 'Cancelar',
          style: 'cancel',
        },
        {
          text: 'Recusar',
          style: 'destructive',
          onPress: async () => {
            const sucesso = await atualizarStatus('Recusado');

            if (sucesso) {
              Alert.alert(
                'Solicitação recusada',
                'O atendimento foi recusado.'
              );
            }
          },
        },
      ]
    );
  }

  // ==========================================
  // FINALIZAR ATENDIMENTO
  // ==========================================

  function finalizarAtendimento() {
    if (!solicitacao || solicitacao.status !== 'Aceito') {
      return;
    }

    Alert.alert(
      'Finalizar atendimento?',
      'Confirma que o atendimento foi realizado?',
      [
        {
          text: 'Voltar',
          style: 'cancel',
        },
        {
          text: 'Finalizar',
          onPress: confirmarFinalizacao,
        },
      ]
    );
  }

  async function confirmarFinalizacao() {
    if (!solicitacao || solicitacao.status !== 'Aceito') {
      return;
    }

    try {
      setFinalizando(true);

      const sucesso = await atualizarStatus('Concluído');

      if (sucesso) {
        Alert.alert(
          'Atendimento concluído!',
          'O atendimento foi marcado como concluído. O familiar poderá avaliá-lo.'
        );
      }
    } finally {
      setFinalizando(false);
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
      return '✅ Atendimento aceito';
    }

    if (solicitacao?.status === 'Recusado') {
      return '❌ Solicitação recusada';
    }

    if (solicitacao?.status === 'Cancelado') {
      return '🚫 Atendimento cancelado';
    }

    if (solicitacao?.status === 'Concluído') {
      return '✅ Atendimento concluído';
    }

    return solicitacao?.status ?? 'Status desconhecido';
  }

  // ==========================================
  // CARREGANDO
  // ==========================================

  if (carregando) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" />

        <Text style={styles.loadingText}>
          Carregando solicitação...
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
        <Text style={styles.loadingText}>
          Solicitação não encontrada.
        </Text>

        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Text style={styles.backButtonText}>
            VOLTAR
          </Text>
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

        <Text style={styles.title}>
          Solicitação
        </Text>

        <Text style={styles.subtitle}>
          Confira os detalhes do atendimento.
        </Text>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>
            Detalhes do atendimento
          </Text>

          <Text style={styles.label}>📅 Data</Text>
          <Text style={styles.value}>
            {solicitacao.data}
          </Text>

          <Text style={styles.label}>🕐 Horário</Text>
          <Text style={styles.value}>
            {solicitacao.horario}
          </Text>

          <Text style={styles.label}>📍 Local</Text>
          <Text style={styles.value}>
            {solicitacao.local}
          </Text>

          {solicitacao.observacao ? (
            <>
              <Text style={styles.label}>📝 Observação</Text>
              <Text style={styles.value}>
                {solicitacao.observacao}
              </Text>
            </>
          ) : null}

          <View style={styles.status}>
            <Text style={styles.statusText}>
              {obterStatus()}
            </Text>
          </View>
        </View>

        {/* ACEITAR E RECUSAR */}

        {solicitacao.status === 'Pendente' && (
          <>
            <TouchableOpacity
              style={styles.acceptButton}
              onPress={aceitarSolicitacao}
            >
              <Text style={styles.acceptText}>
                ACEITAR SOLICITAÇÃO
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.rejectButton}
              onPress={recusarSolicitacao}
            >
              <Text style={styles.rejectText}>
                RECUSAR SOLICITAÇÃO
              </Text>
            </TouchableOpacity>
          </>
        )}

        {/* FINALIZAR */}

        {solicitacao.status === 'Aceito' && (
          <TouchableOpacity
            style={[
              styles.acceptButton,
              finalizando && styles.disabledButton,
            ]}
            onPress={finalizarAtendimento}
            disabled={finalizando}
          >
            {finalizando ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.acceptText}>
                FINALIZAR ATENDIMENTO
              </Text>
            )}
          </TouchableOpacity>
        )}

        {solicitacao.status === 'Concluído' && (
          <View style={styles.completedCard}>
            <Text style={styles.completedText}>
              Este atendimento já foi concluído.
            </Text>
          </View>
        )}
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

  back: {
    ...tipografia.link,
    fontSize: 16,
    marginBottom: 25,
  },

  title: {
    ...tipografia.title,
    fontSize: 28,
    marginBottom: 8,
  },

  subtitle: {
    ...tipografia.body,
    fontSize: 15,
    marginBottom: 25,
  },

  card: {
    ...componentes.card,
    padding: 20,
    marginBottom: 20,
  },

  cardTitle: {
    ...tipografia.titleSecao,
    fontSize: 20,
    marginBottom: 20,
  },

  label: {
    ...tipografia.cardTitle,
    fontSize: 14,
    marginTop: 12,
    marginBottom: 4,
  },

  value: {
    ...tipografia.body,
    fontSize: 16,
    lineHeight: 22,
    color: colors.text,
  },

  status: {
    marginTop: 20,
    padding: 10,
    backgroundColor: colors.destaque,
    borderRadius: radius.sm,
    alignSelf: 'flex-start',
  },

  statusText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
  },

  acceptButton: {
    ...componentes.BtnPrimario,
    minHeight: 55,
    height: 55,
    paddingHorizontal: 15,
    backgroundColor: '#333333',
    marginBottom: 12,
  },

  acceptText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },

  rejectButton: {
    height: 55,
    borderWidth: 1,
    borderColor: colors.text,
    borderRadius: radius.sm,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'transparent',
  },

  rejectText: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '700',
  },

  disabledButton: {
    opacity: 0.6,
  },

  completedCard: {
    ...componentes.cardDestaque,
    padding: 16,
    marginTop: 5,
  },

  completedText: {
    ...tipografia.body,
    fontSize: 15,
    fontWeight: '700',
    textAlign: 'center',
    color: colors.text,
  },

  loading: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.background,
    paddingHorizontal: 30,
  },

  loadingText: {
    ...tipografia.body,
    fontSize: 16,
    textAlign: 'center',
    marginTop: 12,
  },

  backButton: {
    ...componentes.BtnPrimario,
    paddingHorizontal: 25,
    backgroundColor: '#333333',
    marginTop: 20,
  },

  backButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
});
