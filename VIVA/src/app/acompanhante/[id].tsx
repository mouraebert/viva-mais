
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
  KeyboardAvoidingView,
  Platform,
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
  const { mostrarNotificacao } = useNotificacoes();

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
    setCarregando(true);

    try {
      if (!id || Array.isArray(id)) {
        mostrarNotificacao(
          'error',
          'Acompanhante não identificado.',
          'Erro'
        );
        return;
      }

      const resposta = await fetch(
        `${API_URL}/acompanhantes/${id}`
      );

      if (!resposta.ok) {
        if (resposta.status === 404) {
          mostrarNotificacao(
            'warning',
            'Acompanhante não encontrado.',
            'Perfil indisponível'
          );
        } else {
          mostrarNotificacao(
            'error',
            'Não foi possível carregar o acompanhante.',
            'Erro'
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

      mostrarNotificacao(
        'error',
        'Não foi possível conectar ao servidor.',
        'Erro de conexão'
      );
    } finally {
      setCarregando(false);
    }
  }

  // ==========================================
  // FORMATAR DATA AUTOMATICAMENTE
  // ==========================================

  function formatarData(texto: string) {
    // Permite somente números e limita a 8 dígitos.
    const numeros = texto.replace(/\D/g, '').slice(0, 8);

    let dataFormatada = numeros;

    if (numeros.length > 4) {
      dataFormatada =
        `${numeros.slice(0, 2)}/${numeros.slice(2, 4)}/${numeros.slice(4)}`;
    } else if (numeros.length > 2) {
      dataFormatada =
        `${numeros.slice(0, 2)}/${numeros.slice(2)}`;
    } else if (numeros.length === 2) {
      dataFormatada = `${numeros}/`;
    }

    setData(dataFormatada);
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
      mostrarNotificacao(
        'warning',
        'Informe a data do atendimento.',
        'Campo obrigatório'
      );
      return;
    }

    if (!horario.trim()) {
      mostrarNotificacao(
        'warning',
        'Informe o horário do atendimento.',
        'Campo obrigatório'
      );
      return;
    }

    if (!local.trim()) {
      mostrarNotificacao(
        'warning',
        'Informe o local do atendimento.',
        'Campo obrigatório'
      );
      return;
    }

    const dataConvertida = converterData(data);

    if (!dataConvertida) {
      mostrarNotificacao(
        'warning',
        'Digite uma data válida no formato DD/MM/AAAA.',
        'Data inválida'
      );
      return;
    }

    try {
      setEnviando(true);

      const usuarioSalvo = await AsyncStorage.getItem(
        '@viva_usuario'
      );

      if (!usuarioSalvo) {
        mostrarNotificacao(
          'warning',
          'Você precisa estar logado para solicitar um atendimento.',
          'Sessão não encontrada'
        );
        return;
      }

      const usuario: Usuario = JSON.parse(usuarioSalvo);

      if (!usuario.id) {
        mostrarNotificacao(
          'error',
          'Não foi possível identificar seu usuário.',
          'Erro'
        );
        return;
      }

      if (usuario.tipo?.toLowerCase() !== 'familiar') {
        mostrarNotificacao(
          'error',
          'Apenas usuários do tipo familiar podem solicitar atendimento.',
          'Acesso negado'
        );
        return;
      }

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

        mostrarNotificacao(
          'error',
          mensagem,
          'Erro ao solicitar'
        );
        return;
      }

      setData('');
      setHorario('');
      setLocal('');
      setObservacao('');

      mostrarNotificacao(
        'success',
        `Sua solicitação para ${acompanhante.nome} foi enviada com sucesso.`,
        'Solicitação enviada!'
      );

      router.replace('/home-familiar');
    } catch (error) {
      console.log(
        'ERRO AO SOLICITAR ATENDIMENTO:',
        error
      );

      mostrarNotificacao(
        'error',
        'Não foi possível conectar ao servidor. Verifique sua conexão.',
        'Erro de conexão'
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
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 80 : 0}
    >
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        <TouchableOpacity
          onPress={() => router.back()}
        >
          <Text style={styles.back}>
            ‹ Voltar
          </Text>
        </TouchableOpacity>

        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {acompanhante.nome.charAt(0)}
          </Text>
        </View>

        <Text style={styles.name}>
          {acompanhante.nome}
        </Text>

        <Text style={styles.rating}>
          {acompanhante.avaliacao !== null
            ? `⭐ ${acompanhante.avaliacao.toFixed(1)}`
            : '☆ Sem avaliações'}
        </Text>

        <View style={styles.card}>
          <Text style={styles.label}>
            Experiência
          </Text>

          <Text style={styles.value}>
            {acompanhante.experiencia}
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.label}>
            Serviço oferecido
          </Text>

          <Text style={styles.value}>
            {acompanhante.servico}
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.label}>
            Valor por hora
          </Text>

          <Text style={styles.price}>
            R$ {acompanhante.valorHora.toFixed(2)}/h
          </Text>
        </View>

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
          placeholderTextColor="#999999"
          value={data}
          onChangeText={formatarData}
          keyboardType="numeric"
          maxLength={10}
          returnKeyType="next"
          blurOnSubmit={false}
        />

        {/* HORÁRIO */}

        <Text style={styles.inputLabel}>
          Horário
        </Text>

        <TextInput
          style={styles.input}
          placeholder="Ex: 14:00"
          placeholderTextColor="#999999"
          value={horario}
          onChangeText={setHorario}
          keyboardType="default"
          returnKeyType="next"
          blurOnSubmit={false}
        />

        {/* LOCAL */}

        <Text style={styles.inputLabel}>
          Local
        </Text>

        <TextInput
          style={styles.input}
          placeholder="Ex: Hospital São Lucas"
          placeholderTextColor="#999999"
          value={local}
          onChangeText={setLocal}
          returnKeyType="next"
          blurOnSubmit={false}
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
          placeholderTextColor="#999999"
          value={observacao}
          onChangeText={setObservacao}
          multiline
          textAlignVertical="top"
          returnKeyType="default"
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
    </KeyboardAvoidingView>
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
    flexGrow: 1,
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
    backgroundColor: '#8065B8',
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
