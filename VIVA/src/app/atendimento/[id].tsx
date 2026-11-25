
import { useNotificacoes } from '@/components/Notificacoes';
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
  const { mostrarNotificacao, confirmar } = useNotificacoes();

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
        mostrarNotificacao(
          'error',
          'Atendimento não identificado.',
          'Erro'
        );
        return;
      }

      const respostaSolicitacao = await fetch(
        `${API_URL}/solicitacoes/${idSolicitacao}`
      );

      if (!respostaSolicitacao.ok) {
        console.log(
          'ERRO SOLICITAÇÃO:',
          respostaSolicitacao.status
        );

        mostrarNotificacao(
          'error',
          'Não foi possível carregar o atendimento.',
          'Erro'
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

      mostrarNotificacao(
        'error',
        'Ocorreu um erro ao carregar o atendimento.',
        'Erro'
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
        mostrarNotificacao(
          'warning',
          'Usuário não identificado. Faça login novamente.',
          'Sessão não encontrada'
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
            'Verifique se o atendimento ainda pode ser alterado.',
          'Não foi possível atualizar'
        );

        return false;
      }

      setSolicitacao(dados as Solicitacao);

      return true;
    } catch (error) {
      console.log('ERRO AO ATUALIZAR STATUS:', error);

      mostrarNotificacao(
        'error',
        'Não foi possível comunicar com o servidor.',
        'Erro de conexão'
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

  async function cancelarAtendimento() {
    if (!solicitacao) return;

    const confirmado = await confirmar({
      titulo: 'Cancelar atendimento?',
      mensagem:
        'Tem certeza que deseja cancelar esta solicitação?',
      textoConfirmar: 'Cancelar atendimento',
      textoCancelar: 'Voltar',
      destrutivo: true,
    });

    if (!confirmado) return;

    const sucesso = await atualizarStatus('Cancelado');

    if (sucesso) {
      mostrarNotificacao(
        'success',
        'A solicitação foi cancelada.',
        'Atendimento cancelado'
      );
    }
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

  profileCard: {
    ...componentes.card,
    flexDirection: 'row',
    alignItems: 'center',
    padding: 18,
    marginBottom: 15,
  },

  avatar: {
    width: 65,
    height: 65,
    borderRadius: radius.full,
    backgroundColor: colors.destaque,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
  },

  avatarText: {
    fontSize: 28,
    fontWeight: '700',
    color: colors.text,
  },

  profileInfo: {
    flex: 1,
  },

  name: {
    ...tipografia.titleSecao,
    fontSize: 20,
    marginBottom: 5,
  },

  rating: {
    fontSize: 15,
    marginBottom: 3,
    color: colors.badgeConfirmText,
  },

  experience: {
    ...tipografia.body,
    fontSize: 14,
  },

  statusCard: {
    ...componentes.cardDestaque,
    padding: 18,
    marginBottom: 15,
  },

  statusTitle: {
    ...tipografia.cardTitle,
    fontSize: 14,
    marginBottom: 8,
  },

  statusText: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.text,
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

  label: {
    ...tipografia.cardTitle,
    fontSize: 14,
    marginTop: 10,
    marginBottom: 4,
  },

  value: {
    ...tipografia.body,
    fontSize: 16,
    lineHeight: 22,
    color: colors.text,
  },

  price: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.badgeConfirmText,
  },

  reviewButton: {
    ...componentes.BtnPrimario,
    minHeight: 55,
    height: 55,
    backgroundColor: '#8065B8',
    marginTop: 5,
    marginBottom: 15,
    paddingHorizontal: 12,
  },

  reviewButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },

  cancelButton: {
    height: 55,
    borderWidth: 1,
    borderColor: colors.text,
    borderRadius: radius.sm,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 5,
    backgroundColor: 'transparent',
  },

  cancelText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
  },

  button: {
    ...componentes.BtnPrimario,
    paddingHorizontal: 30,
    backgroundColor: '#333333',
  },

  buttonText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },

  loading: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 30,
    backgroundColor: colors.background,
  },

  loadingText: {
    ...tipografia.body,
    marginTop: 12,
    fontSize: 16,
  },

  errorText: {
    ...tipografia.titleSecao,
    fontSize: 18,
    marginBottom: 20,
  },
});
