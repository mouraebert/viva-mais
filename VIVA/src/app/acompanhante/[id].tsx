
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
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

type Acompanhante = {
  id: number;
  nome: string;
  experiencia: string;
  avaliacao: number | null;
  servico: string;
  valorHora: number;
};

type Usuario = {
  id: number;
  nome: string;
  email: string;
  tipo: string;
};

export default function AcompanhantePerfilScreen() {
  const { id } = useLocalSearchParams();

  const [acompanhante, setAcompanhante] =
    useState<Acompanhante | null>(null);

  const [carregando, setCarregando] = useState(true);
  const [enviando, setEnviando] = useState(false);

  const [data, setData] = useState('');
  const [horario, setHorario] = useState('');
  const [local, setLocal] = useState('');
  const [observacao, setObservacao] = useState('');

  useEffect(() => {
    carregarAcompanhante();
  }, [id]);

  // ==========================================
  // CARREGAR ACOMPANHANTE PELO SPRING BOOT
  // ==========================================

  async function carregarAcompanhante() {
    try {
      if (!id || Array.isArray(id)) {
        Alert.alert('Erro', 'Acompanhante não identificado.');
        return;
      }

      const resposta = await fetch(
        `${API_URL}/acompanhantes/${id}`
      );

      if (!resposta.ok) {
        if (resposta.status === 404) {
          Alert.alert('Erro', 'Acompanhante não encontrado.');
        } else {
          Alert.alert(
            'Erro',
            'Não foi possível carregar o acompanhante.'
          );
        }
        return;
      }

      const dados = await resposta.json();

      setAcompanhante({
        id: Number(dados.id),
        nome: dados.nome,
        experiencia: dados.experiencia,
        avaliacao:
          dados.avaliacao !== null &&
          dados.avaliacao !== undefined
            ? Number(dados.avaliacao)
            : null,
        servico: dados.servico,
        valorHora: Number(dados.valorHora),
      });
    } catch (error) {
      console.log('ERRO AO CARREGAR ACOMPANHANTE:', error);

      Alert.alert(
        'Erro',
        'Não foi possível conectar ao servidor.'
      );
    } finally {
      setCarregando(false);
    }
  }

  // ==========================================
  // CONVERTER DATA
  // ==========================================

  function converterData(dataDigitada: string): string | null {
    const partes = dataDigitada.trim().split('/');

    if (partes.length !== 3) {
      return null;
    }

    const [dia, mes, ano] = partes;

    if (
      !/^\d{2}$/.test(dia) ||
      !/^\d{2}$/.test(mes) ||
      !/^\d{4}$/.test(ano)
    ) {
      return null;
    }

    const diaNumero = Number(dia);
    const mesNumero = Number(mes);
    const anoNumero = Number(ano);

    const dataTeste = new Date(
      anoNumero,
      mesNumero - 1,
      diaNumero
    );

    if (
      dataTeste.getFullYear() !== anoNumero ||
      dataTeste.getMonth() !== mesNumero - 1 ||
      dataTeste.getDate() !== diaNumero
    ) {
      return null;
    }

    return `${ano}-${mes}-${dia}`;
  }

  // ==========================================
  // CRIAR SOLICITAÇÃO PELO SPRING BOOT
  // ==========================================

  async function solicitarAtendimento() {
    if (!acompanhante) {
      return;
    }

    if (!data.trim()) {
      Alert.alert('Atenção', 'Informe a data do atendimento.');
      return;
    }

    if (!horario.trim()) {
      Alert.alert('Atenção', 'Informe o horário do atendimento.');
      return;
    }

    if (!local.trim()) {
      Alert.alert('Atenção', 'Informe o local do atendimento.');
      return;
    }

    const dataConvertida = converterData(data);

    if (!dataConvertida) {
      Alert.alert(
        'Atenção',
        'Digite uma data válida no formato DD/MM/AAAA.'
      );
      return;
    }

    try {
      setEnviando(true);

      // Recuperar usuário salvo no aplicativo
      const usuarioSalvo = await AsyncStorage.getItem(
        '@viva_usuario'
      );

      if (!usuarioSalvo) {
        Alert.alert(
          'Erro',
          'Você precisa estar logado para solicitar um atendimento.'
        );
        return;
      }

      const usuario: Usuario = JSON.parse(usuarioSalvo);

      if (!usuario.id) {
        Alert.alert(
          'Erro',
          'Não foi possível identificar seu usuário.'
        );
        return;
      }

      // Verificar se é familiar
      if (usuario.tipo?.toLowerCase() !== 'familiar') {
        Alert.alert(
          'Erro',
          'Apenas usuários do tipo familiar podem solicitar atendimento.'
        );
        return;
      }

      // Dados enviados ao Spring Boot
      const novaSolicitacao = {
        familiarId: usuario.id,
        acompanhanteId: acompanhante.id,
        data: dataConvertida,
        horario: horario.trim(),
        local: local.trim(),
        observacao: observacao.trim(),
      };

      console.log('NOVA SOLICITAÇÃO:', novaSolicitacao);

      const resposta = await fetch(
        `${API_URL}/solicitacoes`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(novaSolicitacao),
        }
      );

      const resultado = await resposta.json().catch(() => null);

      console.log('RESPOSTA DA SOLICITAÇÃO:', resultado);

      if (!resposta.ok) {
        const mensagem =
          resultado?.detail ||
          resultado?.message ||
          resultado?.error ||
          'Não foi possível criar a solicitação.';

        Alert.alert('Erro', mensagem);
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
        'Não foi possível conectar ao servidor. Verifique sua conexão.'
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
            ? `⭐ ${acompanhante.avaliacao.toFixed(1)}`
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
            R$ {acompanhante.valorHora.toFixed(2)}/h
          </Text>
        </View>

        {/* FORMULÁRIO */}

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
    marginBottom: 30,
  },

  avatar: {
    width: 100,
    height: 100,
    borderRadius: radius.full,
    backgroundColor: colors.destaque,
    justifyContent: 'center',
    alignItems: 'center',
    alignSelf: 'center',
    marginBottom: 20,
  },

  avatarText: {
    fontSize: 40,
    fontWeight: '700',
    color: colors.text,
  },

  name: {
    ...tipografia.title,
    fontSize: 28,
    textAlign: 'center',
    marginBottom: 8,
  },

  rating: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.badgeConfirmText,
    textAlign: 'center',
    marginBottom: 30,
  },

  card: {
    ...componentes.card,
    padding: 18,
    marginBottom: espacamentos.cardGap,
  },

  label: {
    ...tipografia.cardTitle,
    fontSize: 14,
    marginBottom: 6,
  },

  value: {
    ...tipografia.body,
    fontSize: 16,
    color: colors.text,
  },

  price: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.badgeConfirmText,
  },

  formTitle: {
    ...tipografia.titleSecao,
    fontSize: 22,
    marginTop: 25,
    marginBottom: 8,
  },

  formDescription: {
    ...tipografia.body,
    fontSize: 15,
    marginBottom: 20,
  },

  inputLabel: {
    ...tipografia.cardTitle,
    fontSize: 14,
    marginBottom: 6,
    marginTop: 10,
  },

  input: {
    height: 52,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    paddingHorizontal: 15,
    fontSize: 16,
    color: colors.text,
    backgroundColor: colors.fundoCard,
  },

  observacao: {
    height: 100,
    paddingTop: 15,
    paddingBottom: 15,
  },

  requestButton: {
    ...componentes.BtnPrimario,
    marginTop: 25,
    backgroundColor: colors.text,
  },

  disabledButton: {
    opacity: 0.6,
  },

  requestButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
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
    fontSize: 15,
  },

  errorText: {
    ...tipografia.titleSecao,
    fontSize: 18,
    marginBottom: 20,
  },

  backButton: {
    ...componentes.BtnPrimario,
    paddingHorizontal: 25,
    backgroundColor: colors.text,
  },

  backButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
});
