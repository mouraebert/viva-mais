import { supabase } from '@/supabase/supabase';
import { router, useLocalSearchParams } from 'expo-router';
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

type Acompanhante = {
  id: number;
  nome: string;
  experiencia: string;
  avaliacao: number | null;
  totalAvaliacoes: number;
  servico: string;
  valor_hora: number;
};

export default function AcompanhantePerfilScreen() {
  const { id } = useLocalSearchParams();

  const [acompanhante, setAcompanhante] =
    useState<Acompanhante | null>(null);

  const [carregando, setCarregando] = useState(true);
  const [enviando, setEnviando] = useState(false);

  // Campos da solicitação
  const [data, setData] = useState('');
  const [horario, setHorario] = useState('');
  const [local, setLocal] = useState('');
  const [observacao, setObservacao] = useState('');

  useEffect(() => {
    carregarAcompanhante();
  }, [id]);

  async function carregarAcompanhante() {
    try {
      console.log('ID DO ACOMPANHANTE:', id);

      if (!id || Array.isArray(id)) {
        Alert.alert('Erro', 'Acompanhante não identificado.');
        return;
      }

      // Buscar os dados do acompanhante
      const { data, error } = await supabase
        .from('acompanhantes')
        .select('id, nome, experiencia, avaliacao, servico, valor_hora')
        .eq('id', Number(id))
        .maybeSingle();

      console.log('ACOMPANHANTE ENCONTRADO:', data);
      console.log('ERRO ACOMPANHANTE:', error);

      if (error) {
        Alert.alert('Erro', 'Não foi possível carregar o acompanhante.');
        return;
      }

      if (!data) {
        Alert.alert('Erro', 'Acompanhante não encontrado.');
        return;
      }

      // Buscar as avaliações reais desse acompanhante
      const {
        data: avaliacoesData,
        error: avaliacoesError,
      } = await supabase
        .from('avaliacoes')
        .select('nota')
        .eq('acompanhante_id', data.id);

      if (avaliacoesError) {
        console.log('ERRO AO BUSCAR AVALIAÇÕES:', avaliacoesError);
      }

      const avaliacoes = avaliacoesData ?? [];
      const media = avaliacoes.length > 0
        ? avaliacoes.reduce(
            (soma, item) => soma + Number(item.nota),
            0
          ) / avaliacoes.length
        : null;

      setAcompanhante({
        ...data,
        avaliacao: media,
        totalAvaliacoes: avaliacoes.length,
      });
    } catch (error) {
      console.log('ERRO AO CARREGAR ACOMPANHANTE:', error);
      Alert.alert('Erro', 'Ocorreu um erro ao carregar o perfil.');
    } finally {
      setCarregando(false);
    }
  }

  // ==========================================
  // CRIAR SOLICITAÇÃO
  // ==========================================

  async function solicitarAtendimento() {
    if (!acompanhante) {
      return;
    }

    // Verificar campos
    if (!data.trim()) {
      Alert.alert(
        'Atenção',
        'Informe a data do atendimento.'
      );
      return;
    }

    if (!horario.trim()) {
      Alert.alert(
        'Atenção',
        'Informe o horário do atendimento.'
      );
      return;
    }

    if (!local.trim()) {
      Alert.alert(
        'Atenção',
        'Informe o local do atendimento.'
      );
      return;
    }

    try {
      setEnviando(true);

      // ==========================================
      // PEGAR USUÁRIO AUTHENTICADO
      // ==========================================

      const {
        data: authData,
        error: authError,
      } = await supabase.auth.getUser();

      console.log(
        'AUTH DA SOLICITAÇÃO:',
        authData.user
      );

      console.log(
        'ERRO AUTH DA SOLICITAÇÃO:',
        authError
      );

      if (authError || !authData.user) {
        Alert.alert(
          'Erro',
          'Você precisa estar logado para solicitar um atendimento.'
        );
        return;
      }

      // ==========================================
      // BUSCAR USUÁRIO NA TABELA USUARIOS
      // ==========================================

      const {
        data: usuario,
        error: usuarioError,
      } = await supabase
        .from('usuarios')
        .select('id, nome, tipo, auth_id')
        .eq('auth_id', authData.user.id)
        .maybeSingle();

      console.log(
        'USUÁRIO DA SOLICITAÇÃO:',
        usuario
      );

      console.log(
        'ERRO USUÁRIO:',
        usuarioError
      );

      if (usuarioError || !usuario) {
        Alert.alert(
          'Erro',
          'Seu usuário não foi encontrado.'
        );
        return;
      }

      // Verificar se é familiar
      if (usuario.tipo !== 'familiar') {
        Alert.alert(
          'Erro',
          'Apenas usuários do tipo familiar podem solicitar atendimento.'
        );
        return;
      }

      // ==========================================
      // CRIAR SOLICITAÇÃO
      // ==========================================

      const partesData = data.trim().split('/');

if (partesData.length !== 3) {
  Alert.alert(
    'Atenção',
    'Digite a data no formato DD/MM/AAAA.'
  );
  return;
}

const [dia, mes, ano] = partesData;

const dataSupabase = `${ano}-${mes}-${dia}`;

const novaSolicitacao = {
  familiar_id: usuario.id,
  acompanhante_id: acompanhante.id,
  data: dataSupabase,
  horario: horario.trim(),
  local: local.trim(),
  observacao: observacao.trim(),
  status: 'Pendente',
};

      console.log(
        'NOVA SOLICITAÇÃO:',
        novaSolicitacao
      );

      const {
        data: solicitacaoCriada,
        error: solicitacaoError,
      } = await supabase
        .from('solicitacoes')
        .insert(novaSolicitacao)
        .select()
        .single();

      console.log(
        'SOLICITAÇÃO CRIADA:',
        solicitacaoCriada
      );

      console.log(
        'ERRO SOLICITAÇÃO:',
        solicitacaoError
      );

      if (solicitacaoError) {
        Alert.alert(
          'Erro',
          'Não foi possível criar a solicitação.'
        );
        return;
      }

      Alert.alert(
        'Solicitação enviada!',
        `Sua solicitação para ${acompanhante.nome} foi enviada com sucesso.`,
        [
          {
            text: 'Continuar',
            onPress: () => {
              router.replace('/home-familiar');
            },
          },
        ]
      );

      // Limpar campos
      setData('');
      setHorario('');
      setLocal('');
      setObservacao('');

    } catch (error) {
      console.log(
        'ERRO AO SOLICITAR ATENDIMENTO:',
        error
      );

      Alert.alert(
        'Erro',
        'Ocorreu um erro ao enviar a solicitação.'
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
      <View style={styles.loading}>
        <ActivityIndicator size="large" />

        <Text style={styles.loadingText}>
          Carregando perfil...
        </Text>
      </View>
    );
  }

  // ==========================================
  // ACOMPANHANTE NÃO ENCONTRADO
  // ==========================================

  if (!acompanhante) {
    return (
      <View style={styles.loading}>
        <Text style={styles.errorText}>
          Perfil não encontrado.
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

        {/* VOLTAR */}

        <TouchableOpacity
          onPress={() => router.back()}
        >
          <Text style={styles.back}>
            ‹ Voltar
          </Text>
        </TouchableOpacity>

        {/* AVATAR */}

        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {acompanhante.nome.charAt(0)}
          </Text>
        </View>

        {/* NOME */}

        <Text style={styles.name}>
          {acompanhante.nome}
        </Text>

        {/* AVALIAÇÃO */}

        <Text style={styles.rating}>
          {acompanhante.avaliacao !== null
            ? `⭐ ${acompanhante.avaliacao.toFixed(1)} · ${acompanhante.totalAvaliacoes} ${acompanhante.totalAvaliacoes === 1 ? 'avaliação' : 'avaliações'}`
            : '☆ Sem avaliações'}
        </Text>

        {/* EXPERIÊNCIA */}

        <View style={styles.card}>

          <Text style={styles.label}>
            Experiência
          </Text>

          <Text style={styles.value}>
            {acompanhante.experiencia}
          </Text>

        </View>

        {/* SERVIÇO */}

        <View style={styles.card}>

          <Text style={styles.label}>
            Serviço oferecido
          </Text>

          <Text style={styles.value}>
            {acompanhante.servico}
          </Text>

        </View>

        {/* VALOR */}

        <View style={styles.card}>

          <Text style={styles.label}>
            Valor por hora
          </Text>

          <Text style={styles.price}>
            R$ {acompanhante.valor_hora}/h
          </Text>

        </View>

        {/* ================================== */}
        {/* FORMULÁRIO */}
        {/* ================================== */}

        <Text style={styles.formTitle}>
          Solicitar atendimento
        </Text>

        <Text style={styles.formDescription}>
          Informe os dados do atendimento.
        </Text>

        {/* DATA */}

        <Text style={styles.inputLabel}>
          Data
        </Text>

        <TextInput
          style={styles.input}
          placeholder="Ex: 30/09/2026"
          value={data}
          onChangeText={setData}
        />

        {/* HORÁRIO */}

        <Text style={styles.inputLabel}>
          Horário
        </Text>

        <TextInput
          style={styles.input}
          placeholder="Ex: 14:00"
          value={horario}
          onChangeText={setHorario}
        />

        {/* LOCAL */}

        <Text style={styles.inputLabel}>
          Local
        </Text>

        <TextInput
          style={styles.input}
          placeholder="Ex: Hospital São Lucas"
          value={local}
          onChangeText={setLocal}
        />

        {/* OBSERVAÇÃO */}

        <Text style={styles.inputLabel}>
          Observação
        </Text>

        <TextInput
          style={[
            styles.input,
            styles.observacao,
          ]}
          placeholder="Alguma informação importante?"
          value={observacao}
          onChangeText={setObservacao}
          multiline
          textAlignVertical="top"
        />

        {/* BOTÃO */}

        <TouchableOpacity
          style={[
            styles.requestButton,
            enviando && styles.disabledButton,
          ]}
          onPress={solicitarAtendimento}
          disabled={enviando}
        >

          {enviando ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.requestButtonText}>
              ENVIAR SOLICITAÇÃO
            </Text>
          )}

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

  back: {
    fontSize: 16,
    marginBottom: 30,
  },

  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#EEEEEE',
    justifyContent: 'center',
    alignItems: 'center',
    alignSelf: 'center',
    marginBottom: 20,
  },

  avatarText: {
    fontSize: 40,
    fontWeight: 'bold',
  },

  name: {
    fontSize: 28,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 8,
  },

  rating: {
    fontSize: 17,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 30,
  },

  card: {
    borderWidth: 1,
    borderColor: '#DDDDDD',
    borderRadius: 12,
    padding: 18,
    marginBottom: 12,
  },

  label: {
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 6,
  },

  value: {
    fontSize: 16,
  },

  price: {
    fontSize: 20,
    fontWeight: 'bold',
  },

  formTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    marginTop: 25,
    marginBottom: 8,
  },

  formDescription: {
    fontSize: 15,
    marginBottom: 20,
  },

  inputLabel: {
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 6,
    marginTop: 10,
  },

  input: {
    height: 52,
    borderWidth: 1,
    borderColor: '#CCCCCC',
    borderRadius: 10,
    paddingHorizontal: 15,
    fontSize: 16,
    backgroundColor: '#FFFFFF',
  },

  observacao: {
    height: 100,
    paddingTop: 15,
    paddingBottom: 15,
  },

  requestButton: {
    height: 55,
    backgroundColor: '#000000',
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 25,
  },

  disabledButton: {
    opacity: 0.6,
  },

  requestButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: 'bold',
  },

  loading: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 30,
  },

  loadingText: {
    marginTop: 12,
    fontSize: 15,
  },

  errorText: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 20,
  },

  backButton: {
    height: 50,
    paddingHorizontal: 25,
    backgroundColor: '#000000',
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },

  backButtonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
});