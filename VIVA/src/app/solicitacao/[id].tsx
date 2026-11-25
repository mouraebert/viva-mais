
import { useNotificacoes } from '@/components/Notificacoes';
import { API_URL } from '@/constants/api';
import {
  componentes,
  espacamentos,
  tipografia,
} from '@/constants/themes';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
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

  const { mostrarNotificacao, confirmar } = useNotificacoes();

  const [solicitacao, setSolicitacao] =
    useState<Solicitacao | null>(null);

  const [carregando, setCarregando] = useState(true);
  const [finalizando, setFinalizando] = useState(false);

  useEffect(() => {
    carregarSolicitacao();
  }, [idSolicitacao]);

  function formatarData(data: string) {
    const partes = data.split('-');

    if (partes.length !== 3) return data;

    return `${partes[2]}/${partes[1]}/${partes[0]}`;
  }

  // CARREGAR SOLICITAÇÃO
  async function carregarSolicitacao() {
    try {
      setCarregando(true);

      if (!idSolicitacao) {
        mostrarNotificacao(
          'error',
          'Solicitação não identificada.',
          'Erro'
        );
        setSolicitacao(null);
        return;
      }

      const resposta = await fetch(
        `${API_URL}/solicitacoes/${Number(idSolicitacao)}`
      );

      if (!resposta.ok) {
        console.log('ERRO AO BUSCAR SOLICITAÇÃO:', resposta.status);

        mostrarNotificacao(
          'error',
          'Não foi possível carregar a solicitação.',
          'Erro'
        );

        setSolicitacao(null);
        return;
      }

      const dados: Solicitacao = await resposta.json();

      console.log('SOLICITAÇÃO ENCONTRADA:', dados);
      setSolicitacao(dados);
    } catch (error) {
      console.log('ERRO GERAL AO CARREGAR:', error);

      mostrarNotificacao(
        'error',
        'Ocorreu um erro ao carregar a solicitação. Verifique sua conexão com o servidor.',
        'Erro'
      );

      setSolicitacao(null);
    } finally {
      setCarregando(false);
    }
  }

  // ATUALIZAR STATUS NO BACKEND
  async function atualizarStatus(novoStatus: string) {
    if (!solicitacao) return false;

    try {
      const usuarioSalvo = await AsyncStorage.getItem('@viva_usuario');

      if (!usuarioSalvo) {
        mostrarNotificacao(
          'error',
          'Não foi possível identificar o usuário conectado. Faça login novamente.',
          'Erro'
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

        mostrarNotificacao(
          'error',
          dados?.mensagem ||
            dados?.erro ||
            'Não foi possível atualizar a solicitação.',
          'Erro'
        );

        return false;
      }

      setSolicitacao(dados as Solicitacao);
      return true;
    } catch (error) {
      console.log('ERRO GERAL AO ATUALIZAR STATUS:', error);

      mostrarNotificacao(
        'error',
        'Não foi possível comunicar com o servidor.',
        'Erro'
      );

      return false;
    }
  }

  // ACEITAR SOLICITAÇÃO
  async function aceitarSolicitacao() {
    if (!solicitacao || solicitacao.status !== 'Pendente') return;

    const sucesso = await atualizarStatus('Aceito');

    if (sucesso) {
      mostrarNotificacao(
        'success',
        'O atendimento foi confirmado.',
        'Solicitação aceita!'
      );
    }
  }

  // RECUSAR SOLICITAÇÃO
  async function recusarSolicitacao() {
    if (!solicitacao || solicitacao.status !== 'Pendente') return;

    const confirmado = await confirmar({
      titulo: 'Recusar solicitação?',
      mensagem: 'Tem certeza que deseja recusar este atendimento?',
      textoConfirmar: 'Recusar',
      textoCancelar: 'Cancelar',
      destrutivo: true,
    });

    if (!confirmado) return;

    const sucesso = await atualizarStatus('Recusado');

    if (sucesso) {
      mostrarNotificacao(
        'success',
        'O atendimento foi recusado.',
        'Solicitação recusada'
      );
    }
  }

  // FINALIZAR ATENDIMENTO
  async function finalizarAtendimento() {
    if (!solicitacao || solicitacao.status !== 'Aceito') return;

    const confirmado = await confirmar({
      titulo: 'Finalizar atendimento?',
      mensagem: 'Confirma que o atendimento foi realizado?',
      textoConfirmar: 'Finalizar',
      textoCancelar: 'Voltar',
    });

    if (!confirmado) return;

    await confirmarFinalizacao();
  }

  async function confirmarFinalizacao() {
    if (!solicitacao || solicitacao.status !== 'Aceito') return;

    try {
      setFinalizando(true);

      const sucesso = await atualizarStatus('Concluído');

      if (sucesso) {
        mostrarNotificacao(
          'success',
          'O atendimento foi marcado como concluído. O familiar poderá avaliá-lo.',
          'Atendimento concluído!'
        );
      }
    } finally {
      setFinalizando(false);
    }
  }

  // STATUS
  function obterStatus() {
    switch (solicitacao?.status) {
      case 'Pendente':
        return 'Aguardando resposta';
      case 'Aceito':
        return 'Atendimento aceito';
      case 'Recusado':
        return 'Solicitação recusada';
      case 'Cancelado':
        return 'Atendimento cancelado';
      case 'Concluído':
        return 'Atendimento concluído';
      default:
        return solicitacao?.status ?? 'Status desconhecido';
    }
  }

  function obterEstiloStatus() {
    switch (solicitacao?.status) {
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

  function obterIconeStatus() {
    switch (solicitacao?.status) {
      case 'Aceito':
      case 'Concluído':
        return 'checkmark-circle';
      case 'Recusado':
      case 'Cancelado':
        return 'close-circle';
      default:
        return 'time-outline';
    }
  }

  // CARREGANDO
  if (carregando) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color="#8065B8" />
        <Text style={styles.loadingText}>
          Carregando solicitação...
        </Text>
      </View>
    );
  }

  // NÃO ENCONTROU
  if (!solicitacao) {
    return (
      <View style={styles.loading}>
        <View style={styles.notFoundIcon}>
          <Ionicons name="alert-circle-outline" size={32} color="#8065B8" />
        </View>

        <Text style={styles.notFoundTitle}>
          Solicitação não encontrada
        </Text>

        <Text style={styles.notFoundDescription}>
          Não foi possível localizar os detalhes deste atendimento.
        </Text>

        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Text style={styles.backButtonText}>VOLTAR</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* VOLTAR */}
        <TouchableOpacity
          style={styles.backContainer}
          onPress={() => router.back()}
          activeOpacity={0.7}
        >
          <Ionicons name="chevron-back" size={22} color="#8065B8" />
          <Text style={styles.back}>Voltar</Text>
        </TouchableOpacity>

        {/* CABEÇALHO */}
        <View style={styles.header}>
          <Text style={styles.logo}>VIVA+</Text>

          <Text style={styles.title}>
            Detalhes da solicitação
          </Text>

          <Text style={styles.subtitle}>
            Confira todas as informações deste atendimento.
          </Text>
        </View>

        {/* IDENTIFICAÇÃO */}
        <View style={styles.introCard}>
          <View style={styles.introIcon}>
            <Ionicons
              name="clipboard-outline"
              size={27}
              color="#8065B8"
            />
          </View>

          <View style={styles.introInfo}>
            <Text style={styles.introTitle}>
              Atendimento solicitado
            </Text>

            <Text style={styles.introSubtitle}>
              Solicitação #{solicitacao.id}
            </Text>
          </View>
        </View>

        {/* STATUS */}
        <View style={styles.statusCard}>
          <Text style={styles.statusLabel}>
            STATUS DO ATENDIMENTO
          </Text>

          <View style={styles.statusRow}>
            <Ionicons
              name={obterIconeStatus() as any}
              size={21}
              color={
                solicitacao.status === 'Aceito'
                  ? '#8065B8'
                  : solicitacao.status === 'Concluído'
                    ? '#45A86B'
                    : solicitacao.status === 'Recusado' ||
                        solicitacao.status === 'Cancelado'
                      ? '#D96B6B'
                      : '#D99B37'
              }
            />

            <Text style={styles.statusText}>
              {obterStatus()}
            </Text>
          </View>
        </View>

        {/* DETALHES */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>
            Informações do atendimento
          </Text>

          {/* DATA */}
          <View style={styles.infoItem}>
            <View style={styles.infoIcon}>
              <Ionicons
                name="calendar-outline"
                size={22}
                color="#8065B8"
              />
            </View>

            <View style={styles.infoContent}>
              <Text style={styles.label}>Data</Text>
              <Text style={styles.value}>
                {formatarData(solicitacao.data)}
              </Text>
            </View>
          </View>

          <View style={styles.separator} />

          {/* HORÁRIO */}
          <View style={styles.infoItem}>
            <View style={styles.infoIcon}>
              <Ionicons
                name="time-outline"
                size={22}
                color="#8065B8"
              />
            </View>

            <View style={styles.infoContent}>
              <Text style={styles.label}>Horário</Text>
              <Text style={styles.value}>
                {solicitacao.horario}
              </Text>
            </View>
          </View>

          <View style={styles.separator} />

          {/* LOCAL */}
          <View style={styles.infoItem}>
            <View style={styles.infoIcon}>
              <Ionicons
                name="location-outline"
                size={22}
                color="#8065B8"
              />
            </View>

            <View style={styles.infoContent}>
              <Text style={styles.label}>Local do atendimento</Text>
              <Text style={styles.value}>
                {solicitacao.local}
              </Text>
            </View>
          </View>

          {/* OBSERVAÇÃO */}
          {solicitacao.observacao ? (
            <>
              <View style={styles.separator} />

              <View style={styles.observationContainer}>
                <View style={styles.observationHeader}>
                  <Ionicons
                    name="chatbubble-ellipses-outline"
                    size={19}
                    color="#8065B8"
                  />

                  <Text style={styles.observationTitle}>
                    Observações da família
                  </Text>
                </View>

                <Text style={styles.observationText}>
                  {solicitacao.observacao}
                </Text>
              </View>
            </>
          ) : null}
        </View>

        {/* AÇÕES PENDENTES */}
        {solicitacao.status === 'Pendente' && (
          <View style={styles.actionsContainer}>
            <Text style={styles.actionsTitle}>
              O que deseja fazer?
            </Text>

            <Text style={styles.actionsDescription}>
              Analise as informações antes de responder à família.
            </Text>

            <TouchableOpacity
              style={styles.acceptButton}
              onPress={aceitarSolicitacao}
              activeOpacity={0.8}
            >
              <Text style={styles.acceptText}>
                ACEITAR SOLICITAÇÃO
              </Text>

              <Ionicons
                name="checkmark"
                size={20}
                color="#FFFFFF"
                style={styles.buttonIcon}
              />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.rejectButton}
              onPress={recusarSolicitacao}
              activeOpacity={0.8}
            >
              <Ionicons
                name="close-outline"
                size={19}
                color="#C45E5E"
              />

              <Text style={styles.rejectText}>
                RECUSAR SOLICITAÇÃO
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {/* FINALIZAR */}
        {solicitacao.status === 'Aceito' && (
          <View style={styles.actionsContainer}>
            <Text style={styles.actionsTitle}>
              Atendimento confirmado!
            </Text>

            <Text style={styles.actionsDescription}>
              Após realizar o serviço, você poderá finalizar o atendimento.
            </Text>

            <TouchableOpacity
              style={[
                styles.acceptButton,
                finalizando && styles.disabledButton,
              ]}
              onPress={finalizarAtendimento}
              disabled={finalizando}
              activeOpacity={0.8}
            >
              {finalizando ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <>
                  <Text style={styles.acceptText}>
                    FINALIZAR ATENDIMENTO
                  </Text>

                  <Ionicons
                    name="checkmark-circle-outline"
                    size={20}
                    color="#FFFFFF"
                    style={styles.buttonIcon}
                  />
                </>
              )}
            </TouchableOpacity>
          </View>
        )}

        {/* CONCLUÍDO */}
        {solicitacao.status === 'Concluído' && (
          <View style={styles.completedCard}>
            <View style={styles.completedIcon}>
              <Ionicons
                name="checkmark-circle"
                size={34}
                color="#45A86B"
              />
            </View>

            <Text style={styles.completedTitle}>
              Atendimento concluído!
            </Text>

            <Text style={styles.completedText}>
              Este atendimento já foi realizado. O familiar poderá avaliá-lo.
            </Text>
          </View>
        )}

        {/* RECUSADO */}
        {solicitacao.status === 'Recusado' && (
          <View style={styles.rejectedCard}>
            <View style={styles.rejectedHeader}>
              <Ionicons
                name="close-circle-outline"
                size={22}
                color="#C45E5E"
              />
              <Text style={styles.rejectedTitle}>
                Solicitação recusada
              </Text>
            </View>

            <Text style={styles.rejectedText}>
              Esta solicitação foi recusada e não possui ações pendentes.
            </Text>
          </View>
        )}

        {/* CANCELADO */}
        {solicitacao.status === 'Cancelado' && (
          <View style={styles.rejectedCard}>
            <View style={styles.rejectedHeader}>
              <Ionicons
                name="alert-circle-outline"
                size={22}
                color="#C45E5E"
              />
              <Text style={styles.rejectedTitle}>
                Atendimento cancelado
              </Text>
            </View>

            <Text style={styles.rejectedText}>
              Este atendimento foi cancelado.
            </Text>
          </View>
        )}

        {/* VOLTAR PARA HOME */}
        <TouchableOpacity
          style={styles.homeButton}
          onPress={() => router.replace('/home-acompanhante')}
          activeOpacity={0.8}
        >
          <Ionicons
            name="home-outline"
            size={18}
            color="#8065B8"
          />

          <Text style={styles.homeButtonText}>
            VOLTAR PARA O INÍCIO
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
    paddingTop: 45,
    paddingBottom: 35,
  },

  backContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 22,
  },

  back: {
    ...tipografia.link,
    fontSize: 15,
    color: '#8065B8',
    fontWeight: '700',
  },

  header: {
    marginBottom: 22,
  },

  logo: {
    ...tipografia.logo,
    fontSize: 31,
    color: '#8065B8',
    marginBottom: 20,
  },

  title: {
    ...tipografia.title,
    fontSize: 25,
    color: '#302443',
    marginBottom: 7,
  },

  subtitle: {
    ...tipografia.body,
    fontSize: 14,
    color: '#777080',
    lineHeight: 21,
  },

  introCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 17,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
    elevation: 2,
    shadowColor: '#8065B8',
    shadowOpacity: 0.05,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },

  introIcon: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: '#EDE5FA',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 13,
  },

  introInfo: {
    flex: 1,
  },

  introTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#302443',
  },

  introSubtitle: {
    fontSize: 12,
    color: '#9991A2',
    marginTop: 5,
  },

  statusCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 17,
    marginBottom: 15,
  },

  statusLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: '#9991A2',
    letterSpacing: 0.7,
    marginBottom: 12,
  },

  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },

  statusPendente: {
    backgroundColor: '#F4B85C',
  },

  statusAceito: {
    backgroundColor: '#8065B8',
  },

  statusConcluido: {
    backgroundColor: '#55B979',
  },

  statusRecusado: {
    backgroundColor: '#D96B6B',
  },

  statusCancelado: {
    backgroundColor: '#999999',
  },

  statusText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#302443',
  },

  card: {
    ...componentes.card,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 19,
    marginBottom: 20,
  },

  cardTitle: {
    ...tipografia.titleSecao,
    fontSize: 18,
    color: '#302443',
    marginBottom: 10,
  },

  infoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
  },

  infoIcon: {
    width: 43,
    height: 43,
    borderRadius: 14,
    backgroundColor: '#F1EAFB',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 13,
  },

  infoContent: {
    flex: 1,
  },

  label: {
    ...tipografia.cardTitle,
    fontSize: 12,
    color: '#9991A2',
    marginBottom: 4,
  },

  value: {
    ...tipografia.body,
    fontSize: 15,
    lineHeight: 22,
    color: '#302443',
    fontWeight: '600',
  },

  separator: {
    height: 1,
    backgroundColor: '#F0ECF5',
  },

  observationContainer: {
    paddingTop: 14,
  },

  observationHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },

  observationTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#8065B8',
  },

  observationText: {
    fontSize: 14,
    color: '#514B5B',
    lineHeight: 21,
  },

  actionsContainer: {
    marginBottom: 20,
  },

  actionsTitle: {
    ...tipografia.titleSecao,
    fontSize: 19,
    color: '#302443',
    marginBottom: 6,
  },

  actionsDescription: {
    ...tipografia.body,
    fontSize: 13,
    color: '#777080',
    lineHeight: 20,
    marginBottom: 15,
  },

  acceptButton: {
    ...componentes.BtnPrimario,
    minHeight: 54,
    height: 54,
    paddingHorizontal: 16,
    backgroundColor: '#8065B8',
    borderRadius: 14,
    marginBottom: 12,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },

  acceptText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.3,
  },

  buttonIcon: {
    marginLeft: 10,
  },

  rejectButton: {
    minHeight: 54,
    borderWidth: 1.3,
    borderColor: '#D97979',
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
    gap: 7,
    backgroundColor: '#FFFFFF',
  },

  rejectText: {
    color: '#C45E5E',
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.3,
  },

  disabledButton: {
    opacity: 0.6,
  },

  completedCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 19,
    padding: 22,
    alignItems: 'center',
    marginBottom: 20,
  },

  completedIcon: {
    width: 53,
    height: 53,
    borderRadius: 18,
    backgroundColor: '#E2F5E8',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 13,
  },

  completedTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#302443',
    marginBottom: 8,
  },

  completedText: {
    fontSize: 13,
    color: '#777080',
    lineHeight: 20,
    textAlign: 'center',
  },

  rejectedCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 19,
    marginBottom: 20,
  },

  rejectedHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 7,
  },

  rejectedTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#C45E5E',
  },

  rejectedText: {
    fontSize: 13,
    color: '#777080',
    lineHeight: 20,
  },

  homeButton: {
    height: 52,
    borderWidth: 1.2,
    borderColor: '#D7C8EA',
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
    backgroundColor: 'transparent',
    marginTop: 5,
  },

  homeButtonText: {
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

  notFoundIcon: {
    width: 60,
    height: 60,
    borderRadius: 20,
    backgroundColor: '#EDE5FA',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },

  notFoundTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#302443',
    textAlign: 'center',
  },

  notFoundDescription: {
    fontSize: 14,
    color: '#777080',
    textAlign: 'center',
    lineHeight: 21,
    marginTop: 8,
  },

  backButton: {
    ...componentes.BtnPrimario,
    paddingHorizontal: 35,
    backgroundColor: '#8065B8',
    marginTop: 20,
  },

  backButtonText: {
    color: '#FFFFFF',
    fontWeight: '800',
  },

  loading: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F5F0FC',
    paddingHorizontal: 30,
  },

  loadingText: {
    ...tipografia.body,
    fontSize: 15,
    color: '#8065B8',
    textAlign: 'center',
    marginTop: 12,
  },
});
