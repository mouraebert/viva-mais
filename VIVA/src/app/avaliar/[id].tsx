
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
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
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
  status: string;
};

type Acompanhante = {
  id: number;
  nome: string;
};

export default function AvaliarAtendimento() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { mostrarNotificacao } = useNotificacoes();

  const [carregando, setCarregando] = useState(true);
  const [enviando, setEnviando] = useState(false);
  const [solicitacao, setSolicitacao] = useState<Solicitacao | null>(null);
  const [acompanhante, setAcompanhante] = useState<Acompanhante | null>(null);
  const [familiarId, setFamiliarId] = useState<number | null>(null);
  const [nota, setNota] = useState(0);
  const [comentario, setComentario] = useState('');

  useEffect(() => {
    carregarAtendimento();
  }, [id]);

  // ==========================================
  // CARREGAR ATENDIMENTO
  // ==========================================

  async function carregarAtendimento() {
    try {
      setCarregando(true);

      const usuarioSalvo = await AsyncStorage.getItem('@viva_usuario');

      if (!usuarioSalvo) {
        mostrarNotificacao(
          'warning',
          'Faça login para avaliar o acompanhante.',
          'Atenção'
        );
        router.replace('/login');
        return;
      }

      const usuario: UsuarioLogado = JSON.parse(usuarioSalvo);

      if (!usuario.id || usuario.tipo !== 'familiar') {
        mostrarNotificacao(
          'error',
          'Somente familiares podem avaliar um acompanhante.',
          'Acesso negado'
        );
        router.back();
        return;
      }

      setFamiliarId(Number(usuario.id));

      const numeroSolicitacao = Number(id);

      if (!numeroSolicitacao || !Number.isFinite(numeroSolicitacao)) {
        mostrarNotificacao(
          'error',
          'Identificação do atendimento inválida.',
          'Erro'
        );
        router.back();
        return;
      }

      // Busca o atendimento no backend

      const respostaAtendimento = await fetch(
        `${API_URL}/solicitacoes/${numeroSolicitacao}`,
      );

      if (!respostaAtendimento.ok) {
        mostrarNotificacao(
          'error',
          'Não foi possível encontrar esse atendimento.',
          'Erro'
        );
        router.back();
        return;
      }

      const atendimento: Solicitacao =
        await respostaAtendimento.json();

      // Confere se o atendimento pertence ao familiar conectado

      if (Number(atendimento.familiarId) !== Number(usuario.id)) {
        mostrarNotificacao(
          'error',
          'Este atendimento não pertence à sua conta.',
          'Acesso negado'
        );
        router.back();
        return;
      }

      if (atendimento.status !== 'Concluído') {
        mostrarNotificacao(
          'warning',
          'Você só pode avaliar um atendimento concluído.',
          'Atendimento não concluído'
        );
        router.back();
        return;
      }

      // Busca os dados do acompanhante

      const respostaAcompanhante = await fetch(
        `${API_URL}/acompanhantes/${atendimento.acompanhanteId}`,
      );

      if (!respostaAcompanhante.ok) {
        throw new Error('Não foi possível carregar o acompanhante.');
      }

      const dadosAcompanhante: Acompanhante =
        await respostaAcompanhante.json();

      setSolicitacao(atendimento);
      setAcompanhante(dadosAcompanhante);

    } catch (erro) {
      console.error('Erro ao carregar avaliação:', erro);

      mostrarNotificacao(
        'error',
        'Não foi possível carregar os dados. Verifique sua conexão e tente novamente.',
        'Erro'
      );
    } finally {
      setCarregando(false);
    }
  }

  // ==========================================
  // ENVIAR AVALIAÇÃO
  // ==========================================

  async function enviarAvaliacao() {
    if (!solicitacao || familiarId === null) {
      return;
    }

    if (nota < 1 || nota > 5) {
      mostrarNotificacao(
        'warning',
        'Selecione uma nota de 1 a 5 estrelas.',
        'Atenção'
      );
      return;
    }

    try {
      setEnviando(true);

      const resposta = await fetch(`${API_URL}/avaliacoes`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          solicitacaoId: solicitacao.id,
          familiarId: familiarId,
          nota: nota,
          comentario: comentario.trim() || null,
        }),
      });

      if (resposta.status === 409) {
        mostrarNotificacao(
          'warning',
          'Este atendimento já possui uma avaliação.',
          'Avaliação já realizada'
        );

        router.back();
        return;
      }

      if (!resposta.ok) {
        const erroServidor = await resposta.text();

        console.error('Erro retornado pelo backend:', erroServidor);

        throw new Error('Não foi possível enviar a avaliação.');
      }

      mostrarNotificacao(
        'success',
        'Obrigado por compartilhar sua experiência com o VIVA+.',
        'Avaliação enviada!'
      );

      router.back();

    } catch (erro) {
      console.error('Erro ao enviar avaliação:', erro);

      mostrarNotificacao(
        'error',
        'Não foi possível enviar sua avaliação. Verifique sua conexão e tente novamente.',
        'Erro'
      );
    } finally {
      setEnviando(false);
    }
  }

  // ==========================================
  // CARREGANDO
  // ==========================================

  if (carregando) {
    return (
      <View style={styles.centralizado}>
        <ActivityIndicator size="large" color="#168B72" />

        <Text style={styles.textoCarregando}>
          Carregando atendimento...
        </Text>
      </View>
    );
  }

  // ==========================================
  // ATENDIMENTO NÃO ENCONTRADO
  // ==========================================

  if (!solicitacao) {
    return (
      <View style={styles.centralizado}>
        <Text style={styles.titulo}>Atendimento não encontrado</Text>

        <TouchableOpacity
          style={styles.botaoVoltar}
          onPress={() => router.back()}
        >
          <Text style={styles.textoBotao}>Voltar</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // ==========================================
  // TELA
  // ==========================================

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerStyle={styles.conteudo}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <TouchableOpacity
          style={styles.botaoVoltar}
          onPress={() => router.back()}
        >
          <Text style={styles.textoBotao}>← Voltar</Text>
        </TouchableOpacity>

        <Text style={styles.titulo}>Avaliar acompanhante</Text>

        <Text style={styles.subtitulo}>
          Sua opinião ajuda a comunidade VIVA+ a oferecer um serviço cada vez
          melhor.
        </Text>

        <View style={styles.cartao}>
          <Text style={styles.rotulo}>Acompanhante</Text>

          <Text style={styles.nome}>
            {acompanhante?.nome ?? 'Acompanhante'}
          </Text>

          <Text style={styles.rotulo}>Atendimento</Text>

          <Text style={styles.valor}>#{solicitacao.id}</Text>

          <Text style={styles.status}>✓ Atendimento concluído</Text>
        </View>

        <View style={styles.cartao}>
          <Text style={styles.pergunta}>Como foi sua experiência?</Text>

          <Text style={styles.instrucao}>
            Selecione de 1 a 5 estrelas.
          </Text>

          <View style={styles.estrelas}>
            {[1, 2, 3, 4, 5].map((estrela) => (
              <TouchableOpacity
                key={estrela}
                onPress={() => setNota(estrela)}
                accessibilityRole="button"
                accessibilityLabel={`${estrela} ${
                  estrela === 1 ? 'estrela' : 'estrelas'
                }`}
                accessibilityState={{ selected: nota === estrela }}
                style={styles.botaoEstrela}
              >
                <Text
                  style={[
                    styles.estrela,
                    nota >= estrela && styles.estrelaSelecionada,
                  ]}
                >
                  {nota >= estrela ? '★' : '☆'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.notaTexto}>
            {nota === 0
              ? 'Nenhuma nota selecionada'
              : nota === 1
                ? '1 estrela — Muito ruim'
                : nota === 2
                  ? '2 estrelas — Ruim'
                  : nota === 3
                    ? '3 estrelas — Regular'
                    : nota === 4
                      ? '4 estrelas — Muito bom'
                      : '5 estrelas — Excelente'}
          </Text>
        </View>

        <View style={styles.cartao}>
          <Text style={styles.pergunta}>Deixe um comentário</Text>

          <Text style={styles.instrucao}>
            Opcional — até 500 caracteres.
          </Text>

          <TextInput
            style={styles.campoComentario}
            placeholder="Conte como foi sua experiência..."
            placeholderTextColor="#89939A"
            multiline
            maxLength={500}
            value={comentario}
            onChangeText={setComentario}
            textAlignVertical="top"
          />

          <Text style={styles.contador}>
            {comentario.length}/500 caracteres
          </Text>
        </View>

        <TouchableOpacity
          style={[
            styles.botaoEnviar,
            (enviando || nota === 0) && styles.botaoDesabilitado,
          ]}
          onPress={enviarAvaliacao}
          disabled={enviando || nota === 0}
        >
          {enviando ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.textoBotaoEnviar}>
              ENVIAR AVALIAÇÃO
            </Text>
          )}
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },

  conteudo: {
    padding: espacamentos.telaHorizontal,
    paddingBottom: 40,
    flexGrow: 1,
  },

  centralizado: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.background,
    padding: 24,
  },

  textoCarregando: {
    ...tipografia.body,
    marginTop: 12,
    fontSize: 15,
  },

  botaoVoltar: {
    alignSelf: 'flex-start',
    paddingVertical: 10,
    marginBottom: 12,
  },

  textoBotao: {
    ...tipografia.link,
    fontSize: 16,
  },

  titulo: {
    ...tipografia.title,
    fontSize: 27,
    marginBottom: 8,
  },

  subtitulo: {
    ...tipografia.body,
    fontSize: 15,
    lineHeight: 22,
    marginBottom: 22,
  },

  cartao: {
    ...componentes.card,
    borderRadius: radius.md,
    padding: 20,
    marginBottom: 16,
  },

  rotulo: {
    color: colors.textSec,
    fontSize: 13,
    marginBottom: 5,
  },

  nome: {
    ...tipografia.titleSecao,
    fontSize: 20,
    marginBottom: 18,
  },

  valor: {
    ...tipografia.body,
    color: colors.text,
    fontSize: 16,
    fontWeight: '600',
  },

  status: {
    color: colors.badgeConfirmText,
    fontSize: 14,
    marginTop: 10,
    fontWeight: '600',
  },

  pergunta: {
    ...tipografia.titleSecao,
    fontSize: 18,
    marginBottom: 7,
  },

  instrucao: {
    ...tipografia.body,
    fontSize: 14,
    lineHeight: 20,
  },

  estrelas: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 20,
    marginBottom: 12,
  },

  botaoEstrela: {
    paddingHorizontal: 5,
  },

  estrela: {
    fontSize: 43,
    color: '#C9D1CD',
  },

  estrelaSelecionada: {
    color: '#F4B740',
  },

  notaTexto: {
    color: colors.textSec,
    fontSize: 14,
    textAlign: 'center',
    marginTop: 4,
  },

  campoComentario: {
    minHeight: 125,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    padding: 14,
    marginTop: 15,
    fontSize: 15,
    color: colors.text,
    backgroundColor: colors.fundoCard,
  },

  contador: {
    color: colors.textInat,
    fontSize: 12,
    textAlign: 'right',
    marginTop: 8,
  },

  botaoEnviar: {
    ...componentes.BtnPrimario,
    backgroundColor: '#333333',
    paddingVertical: 17,
    borderRadius: radius.sm,
    height: 55,
    marginTop: 4,
  },

  botaoDesabilitado: {
    opacity: 0.5,
  },

  textoBotaoEnviar: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
});
