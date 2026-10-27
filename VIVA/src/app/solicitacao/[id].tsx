
import { supabase } from '@/supabase/supabase';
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
  familiar_id: number;
  acompanhante_id: number;
  data: string;
  horario: string;
  local: string;
  observacao: string | null;
  status: string;
};

export default function SolicitacaoScreen() {
  const { id } = useLocalSearchParams();

  const [solicitacao, setSolicitacao] =
    useState<Solicitacao | null>(null);

  const [carregando, setCarregando] = useState(true);
  const [finalizando, setFinalizando] = useState(false);

  useEffect(() => {
    carregarSolicitacao();
  }, [id]);

  // ==========================================
  // CARREGAR SOLICITAÇÃO
  // ==========================================

  async function carregarSolicitacao() {
    try {
      setCarregando(true);

      if (!id) {
        Alert.alert('Erro', 'Solicitação não identificada.');
        return;
      }

      const { data, error } = await supabase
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
        .eq('id', Number(id))
        .maybeSingle();

      console.log('SOLICITAÇÃO ENCONTRADA:', data);
      console.log('ERRO AO BUSCAR:', error);

      if (error) {
        Alert.alert(
          'Erro',
          'Não foi possível carregar a solicitação.'
        );
        return;
      }

      if (!data) {
        Alert.alert('Erro', 'Solicitação não encontrada.');
        return;
      }

      setSolicitacao(data);
    } catch (error) {
      console.log('ERRO GERAL:', error);

      Alert.alert(
        'Erro',
        'Ocorreu um erro ao carregar a solicitação.'
      );
    } finally {
      setCarregando(false);
    }
  }

  // ==========================================
  // ACEITAR SOLICITAÇÃO
  // ==========================================

  async function aceitarSolicitacao() {
    if (!solicitacao || solicitacao.status !== 'Pendente') {
      return;
    }

    try {
      const { data, error } = await supabase
        .from('solicitacoes')
        .update({ status: 'Aceito' })
        .eq('id', solicitacao.id)
        .eq('status', 'Pendente')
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
        .maybeSingle();

      console.log('SOLICITAÇÃO ATUALIZADA:', data);
      console.log('ERRO AO ACEITAR:', error);

      if (error || !data) {
        Alert.alert(
          'Erro',
          'Não foi possível aceitar a solicitação. Verifique suas permissões.'
        );
        return;
      }

      setSolicitacao(data);

      Alert.alert(
        'Solicitação aceita!',
        'O atendimento foi confirmado.'
      );
    } catch (error) {
      console.log('ERRO GERAL AO ACEITAR:', error);

      Alert.alert(
        'Erro',
        'Ocorreu um erro ao aceitar a solicitação.'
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
            try {
              const { data, error } = await supabase
                .from('solicitacoes')
                .update({ status: 'Recusado' })
                .eq('id', solicitacao.id)
                .eq('status', 'Pendente')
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
                .maybeSingle();

              console.log('SOLICITAÇÃO RECUSADA:', data);
              console.log('ERRO AO RECUSAR:', error);

              if (error || !data) {
                Alert.alert(
                  'Erro',
                  'Não foi possível recusar a solicitação.'
                );
                return;
              }

              setSolicitacao(data);

              Alert.alert(
                'Solicitação recusada',
                'O atendimento foi recusado.'
              );
            } catch (error) {
              console.log('ERRO GERAL AO RECUSAR:', error);

              Alert.alert(
                'Erro',
                'Ocorreu um erro ao recusar a solicitação.'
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

      const { data, error } = await supabase
        .from('solicitacoes')
        .update({ status: 'Concluído' })
        .eq('id', solicitacao.id)
        .eq('status', 'Aceito')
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
        .maybeSingle();

      console.log('ATENDIMENTO FINALIZADO:', data);
      console.log('ERRO AO FINALIZAR:', error);

      if (error || !data) {
        Alert.alert(
          'Erro',
          'Não foi possível finalizar o atendimento. Verifique se você tem permissão para alterá-lo.'
        );
        return;
      }

      setSolicitacao(data);

      Alert.alert(
        'Atendimento concluído!',
        'O atendimento foi marcado como concluído. O familiar poderá avaliá-lo.'
      );
    } catch (error) {
      console.log('ERRO AO FINALIZAR:', error);

      Alert.alert(
        'Erro',
        'Ocorreu um erro ao finalizar o atendimento.'
      );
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
    color: '#000000',
  },

  title: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 8,
    color: '#000000',
  },

  subtitle: {
    fontSize: 15,
    marginBottom: 25,
    color: '#444444',
  },

  card: {
    borderWidth: 1,
    borderColor: '#DDDDDD',
    borderRadius: 14,
    padding: 20,
    marginBottom: 20,
  },

  cardTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 20,
    color: '#000000',
  },

  label: {
    fontSize: 14,
    fontWeight: 'bold',
    marginTop: 12,
    marginBottom: 4,
    color: '#333333',
  },

  value: {
    fontSize: 16,
    lineHeight: 22,
    color: '#000000',
  },

  status: {
    marginTop: 20,
    padding: 10,
    backgroundColor: '#F0F0F0',
    borderRadius: 8,
    alignSelf: 'flex-start',
  },

  statusText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#000000',
  },

  acceptButton: {
    minHeight: 55,
    paddingHorizontal: 15,
    backgroundColor: '#000000',
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },

  acceptText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: 'bold',
  },

  rejectButton: {
    height: 55,
    borderWidth: 1,
    borderColor: '#000000',
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },

  rejectText: {
    color: '#000000',
    fontSize: 14,
    fontWeight: 'bold',
  },

  disabledButton: {
    opacity: 0.6,
  },

  completedCard: {
    padding: 16,
    backgroundColor: '#F0F0F0',
    borderRadius: 10,
    marginTop: 5,
  },

  completedText: {
    fontSize: 15,
    fontWeight: 'bold',
    textAlign: 'center',
    color: '#000000',
  },

  loading: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 30,
  },

  loadingText: {
    fontSize: 16,
    textAlign: 'center',
    color: '#000000',
    marginTop: 12,
  },

  backButton: {
    height: 50,
    paddingHorizontal: 25,
    backgroundColor: '#000000',
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 20,
  },

  backButtonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
});
