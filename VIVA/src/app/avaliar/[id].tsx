import { supabase } from '@/supabase/supabase';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';

export default function AvaliarAtendimento() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();

  const [carregando, setCarregando] = useState(true);
  const [enviando, setEnviando] = useState(false);
  const [solicitacao, setSolicitacao] = useState<any>(null);
  const [familiarId, setFamiliarId] = useState<number | null>(null);
  const [nota, setNota] = useState(0);
  const [comentario, setComentario] = useState('');

  useEffect(() => {
    carregarAtendimento();
  }, [id]);

  async function carregarAtendimento() {
    try {
      setCarregando(true);

      const {
        data: { user },
        error: erroAuth,
      } = await supabase.auth.getUser();

      if (erroAuth || !user) {
        Alert.alert('Atenção', 'Faça login para avaliar o acompanhante.');
        router.replace('/login');
        return;
      }

      // Identifica o familiar que está conectado
      const { data: usuario, error: erroUsuario } = await supabase
        .from('usuarios')
        .select('id, tipo')
        .eq('auth_id', user.id)
        .single();

      if (erroUsuario || !usuario || usuario.tipo !== 'familiar') {
        Alert.alert(
          'Acesso negado',
          'Somente familiares podem avaliar um acompanhante.',
        );
        router.back();
        return;
      }

      setFamiliarId(usuario.id);

      // Busca a solicitação pertencente ao familiar
      const { data: atendimento, error: erroAtendimento } = await supabase
        .from('solicitacoes')
        .select(`
          id,
          familiar_id,
          acompanhante_id,
          status,
          acompanhantes (
            nome
          )
        `)
        .eq('id', Number(id))
        .eq('familiar_id', usuario.id)
        .single();

      if (erroAtendimento || !atendimento) {
        Alert.alert(
          'Erro',
          'Não foi possível encontrar esse atendimento.',
        );
        router.back();
        return;
      }

      if (atendimento.status !== 'Concluído') {
        Alert.alert(
          'Atendimento não concluído',
          'Você só pode avaliar um atendimento concluído.',
        );
        router.back();
        return;
      }

      // Impede uma segunda avaliação do mesmo atendimento
      const { data: avaliacaoExistente, error: erroAvaliacao } =
        await supabase
          .from('avaliacoes')
          .select('id')
          .eq('solicitacao_id', atendimento.id)
          .maybeSingle();

      if (erroAvaliacao) {
        throw erroAvaliacao;
      }

      if (avaliacaoExistente) {
        Alert.alert(
          'Avaliação já realizada',
          'Você já avaliou este atendimento.',
        );
        router.back();
        return;
      }

      setSolicitacao(atendimento);
    } catch (erro) {
      console.error('Erro ao carregar avaliação:', erro);
      Alert.alert(
        'Erro',
        'Não foi possível carregar os dados. Tente novamente.',
      );
    } finally {
      setCarregando(false);
    }
  }

  async function enviarAvaliacao() {
    if (!solicitacao || familiarId === null) {
      return;
    }

    if (nota < 1 || nota > 5) {
      Alert.alert('Atenção', 'Selecione uma nota de 1 a 5 estrelas.');
      return;
    }

    try {
      setEnviando(true);

      const { error } = await supabase.from('avaliacoes').insert({
        solicitacao_id: solicitacao.id,
        familiar_id: familiarId,
        acompanhante_id: solicitacao.acompanhante_id,
        nota,
        comentario: comentario.trim() || null,
      });

      if (error) {
        if (error.code === '23505') {
          Alert.alert(
            'Avaliação já realizada',
            'Este atendimento já possui uma avaliação.',
          );
          router.back();
          return;
        }

        throw error;
      }

      Alert.alert(
        'Avaliação enviada!',
        'Obrigado por compartilhar sua experiência com o VIVA+.',
        [
          {
            text: 'OK',
            onPress: () => router.back(),
          },
        ],
      );
    } catch (erro) {
      console.error('Erro ao enviar avaliação:', erro);
      Alert.alert(
        'Erro',
        'Não foi possível enviar sua avaliação. Verifique sua conexão e tente novamente.',
      );
    } finally {
      setEnviando(false);
    }
  }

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

  const acompanhante = Array.isArray(solicitacao.acompanhantes)
    ? solicitacao.acompanhantes[0]
    : solicitacao.acompanhantes;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.conteudo}
      keyboardShouldPersistTaps="handled"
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
        <Text style={styles.instrucao}>Opcional — até 500 caracteres.</Text>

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
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F4F7F6',
  },
  conteudo: {
    padding: 20,
    paddingBottom: 40,
  },
  centralizado: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F4F7F6',
    padding: 24,
  },
  textoCarregando: {
    marginTop: 12,
    color: '#5E6B66',
    fontSize: 15,
  },
  botaoVoltar: {
    alignSelf: 'flex-start',
    paddingVertical: 10,
    marginBottom: 12,
  },
  textoBotao: {
    color: '#168B72',
    fontSize: 16,
    fontWeight: '600',
  },
  titulo: {
    fontSize: 27,
    fontWeight: 'bold',
    color: '#173C32',
    marginBottom: 8,
  },
  subtitulo: {
    fontSize: 15,
    lineHeight: 22,
    color: '#68756F',
    marginBottom: 22,
  },
  cartao: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E5ECE8',
  },
  rotulo: {
    color: '#75817B',
    fontSize: 13,
    marginBottom: 5,
  },
  nome: {
    color: '#173C32',
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 18,
  },
  valor: {
    color: '#173C32',
    fontSize: 16,
    fontWeight: '600',
  },
  status: {
    color: '#168B72',
    fontSize: 14,
    marginTop: 10,
    fontWeight: '600',
  },
  pergunta: {
    color: '#173C32',
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 7,
  },
  instrucao: {
    color: '#75817B',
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
    color: '#52625A',
    fontSize: 14,
    textAlign: 'center',
    marginTop: 4,
  },
  campoComentario: {
    minHeight: 125,
    borderWidth: 1,
    borderColor: '#DCE5E0',
    borderRadius: 12,
    padding: 14,
    marginTop: 15,
    fontSize: 15,
    color: '#173C32',
    backgroundColor: '#FAFCFB',
  },
  contador: {
    color: '#89938D',
    fontSize: 12,
    textAlign: 'right',
    marginTop: 8,
  },
  botaoEnviar: {
    backgroundColor: '#168B72',
    paddingVertical: 17,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  botaoDesabilitado: {
    opacity: 0.5,
  },
  textoBotaoEnviar: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: 'bold',
    letterSpacing: 0.5,
  },
});

