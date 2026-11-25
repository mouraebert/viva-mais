
import { useNotificacoes } from '@/components/Notificacoes';
import { API_URL } from '@/constants/api';
import {
  colors,
  componentes,
  espacamentos,
  tipografia,
} from '@/constants/themes';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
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

type Usuario = {
  id: number;
  nome: string;
  email: string;
  tipo: string;
};

const SERVICOS = [
  'Companhia',
  'Passeios',
  'Compras',
  'Consultas médicas',
  'Acompanhamento hospitalar',
  'Atividades domésticas leves',
];

const DIAS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];

type Disponibilidade = {
  dias: string[];
  horarioInicio: string;
  horarioFim: string;
};

export default function PerfilAcompanhanteScreen() {
  const { mostrarNotificacao } = useNotificacoes();

  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [nome, setNome] = useState('');
  const [apresentacao, setApresentacao] = useState('');
  const [experiencia, setExperiencia] = useState('');
  const [servicosSelecionados, setServicosSelecionados] = useState<string[]>([]);
  const [valorHora, setValorHora] = useState('');

  const [diasSelecionados, setDiasSelecionados] = useState<string[]>([]);
  const [horarioInicio, setHorarioInicio] = useState('08:00');
  const [horarioFim, setHorarioFim] = useState('17:00');

  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    carregarPerfil();
  }, []);

  async function carregarPerfil() {
    try {
      const dadosUsuario = await AsyncStorage.getItem('@viva_usuario');

      if (!dadosUsuario) {
        mostrarNotificacao(
          'warning',
          'Faça login novamente para continuar.',
          'Sessão não encontrada'
        );
        router.replace('/login');
        return;
      }

      const usuarioSalvo: Usuario = JSON.parse(dadosUsuario);

      if (
        !usuarioSalvo.id ||
        usuarioSalvo.tipo?.toLowerCase() !== 'acompanhante'
      ) {
        mostrarNotificacao(
          'error',
          'Usuário não autorizado para acessar este perfil.',
          'Acesso negado'
        );
        router.replace('/');
        return;
      }

      setUsuario(usuarioSalvo);
      setNome(usuarioSalvo.nome || '');

      const resposta = await fetch(`${API_URL}/acompanhantes`);

      if (!resposta.ok) {
        throw new Error('Não foi possível carregar os acompanhantes.');
      }

      const acompanhantes = await resposta.json();

      const perfil = acompanhantes.find(
        (item: any) => Number(item.usuarioId) === Number(usuarioSalvo.id)
      );

      if (perfil) {
        setExperiencia(perfil.experiencia || '');
        setApresentacao(perfil.apresentacao || '');

        setValorHora(
          perfil.valorHora !== null && perfil.valorHora !== undefined
            ? String(perfil.valorHora)
            : ''
        );

        if (perfil.servico) {
          const servicos = String(perfil.servico)
            .split(',')
            .map((item: string) => item.trim())
            .filter(Boolean);

          setServicosSelecionados(servicos);
        }

        if (perfil.disponibilidade) {
          try {
            const disponibilidade: Disponibilidade =
              JSON.parse(perfil.disponibilidade);

            if (Array.isArray(disponibilidade.dias)) {
              setDiasSelecionados(disponibilidade.dias);
            }

            if (disponibilidade.horarioInicio) {
              setHorarioInicio(disponibilidade.horarioInicio);
            }

            if (disponibilidade.horarioFim) {
              setHorarioFim(disponibilidade.horarioFim);
            }
          } catch {
            // Compatibilidade com disponibilidade antiga em texto simples.
          }
        }
      }
    } catch (erro) {
      console.error('Erro ao carregar perfil:', erro);
      mostrarNotificacao(
        'error',
        'Não foi possível carregar seu perfil.',
        'Erro'
      );
    } finally {
      setCarregando(false);
    }
  }

  function alternarServico(servico: string) {
    setServicosSelecionados((atual) =>
      atual.includes(servico)
        ? atual.filter((item) => item !== servico)
        : [...atual, servico]
    );
  }

  function alternarDia(dia: string) {
    setDiasSelecionados((atual) =>
      atual.includes(dia)
        ? atual.filter((item) => item !== dia)
        : [...atual, dia]
    );
  }

  async function salvarPerfil() {
    if (!usuario) {
      mostrarNotificacao(
        'error',
        'Usuário não autenticado.',
        'Erro'
      );
      return;
    }

    if (!experiencia.trim()) {
      mostrarNotificacao(
        'warning',
        'Informe sua experiência.',
        'Campo obrigatório'
      );
      return;
    }

    if (servicosSelecionados.length === 0) {
      mostrarNotificacao(
        'warning',
        'Selecione pelo menos um serviço.',
        'Campo obrigatório'
      );
      return;
    }

    if (!valorHora.trim()) {
      mostrarNotificacao(
        'warning',
        'Informe seu valor por hora.',
        'Campo obrigatório'
      );
      return;
    }

    const valorNumerico = Number(valorHora.replace(',', '.'));

    if (!Number.isFinite(valorNumerico) || valorNumerico <= 0) {
      mostrarNotificacao(
        'warning',
        'Informe um valor por hora válido.',
        'Valor inválido'
      );
      return;
    }

    if (diasSelecionados.length > 0) {
      const formatoHorario = /^([01]\d|2[0-3]):[0-5]\d$/;

      if (
        !formatoHorario.test(horarioInicio) ||
        !formatoHorario.test(horarioFim)
      ) {
        mostrarNotificacao(
          'warning',
          'Informe os horários no formato HH:MM.',
          'Horário inválido'
        );
        return;
      }

      if (horarioInicio >= horarioFim) {
        mostrarNotificacao(
          'warning',
          'O horário final deve ser posterior ao horário inicial.',
          'Horário inválido'
        );
        return;
      }
    }

    const disponibilidade: Disponibilidade = {
      dias: diasSelecionados,
      horarioInicio,
      horarioFim,
    };

    try {
      setSalvando(true);

      const resposta = await fetch(`${API_URL}/acompanhantes/perfil`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          usuarioId: usuario.id,
          experiencia: experiencia.trim(),
          servico: servicosSelecionados.join(', '),
          valorHora: valorNumerico,
          apresentacao: apresentacao.trim(),
          disponibilidade: JSON.stringify(disponibilidade),
        }),
      });

      const resultado = await resposta.json().catch(() => null);

      if (!resposta.ok) {
        throw new Error(
          resultado?.message ||
          resultado?.detail ||
          'Não foi possível salvar seu perfil.'
        );
      }

      mostrarNotificacao(
        'success',
        'Seu perfil profissional foi atualizado com sucesso!',
        'Perfil salvo!'
      );

      router.replace('/home-acompanhante');
    } catch (erro: any) {
      console.error('Erro ao salvar perfil:', erro);

      mostrarNotificacao(
        'error',
        erro.message || 'Não foi possível salvar seu perfil.',
        'Erro ao salvar'
      );
    } finally {
      setSalvando(false);
    }
  }

  if (carregando) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#8065B8" />
        <Text style={styles.loadingText}>Carregando perfil...</Text>
      </View>
    );
  }

  const servicosExibidos = [
    ...SERVICOS,
    ...servicosSelecionados.filter(
      (item) => !SERVICOS.includes(item)
    ),
  ];

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={0}
    >
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
      >
        <View style={styles.cabecalho}>
          <TouchableOpacity
            style={styles.botaoVoltarTopo}
            onPress={() => router.back()}
            activeOpacity={0.7}
          >
            <Ionicons name="arrow-back" size={22} color={colors.text} />
          </TouchableOpacity>

          <Text style={styles.titulo}>Meu perfil</Text>

          <Text style={styles.descricao}>
            Conte um pouco sobre você e seus serviços para que as famílias
            possam conhecer melhor seu trabalho.
          </Text>
        </View>

        {/* AVATAR */}
        <View style={styles.avatarContainer}>
          <View style={styles.avatar}>
            <Ionicons name="person" size={48} color="#8065B8" />
          </View>

          <View style={styles.cameraIcon}>
            <Ionicons name="camera" size={15} color="#FFFFFF" />
          </View>

          <Text style={styles.nomeAvatar}>{nome || 'Acompanhante'}</Text>
          <Text style={styles.textoAvatar}>Perfil profissional</Text>
        </View>

        {/* DADOS PESSOAIS */}
        <View style={styles.card}>
          <View style={styles.tituloSecao}>
            <View style={styles.iconeSecao}>
              <Ionicons name="person-outline" size={19} color="#8065B8" />
            </View>
            <Text style={styles.tituloCard}>Dados pessoais</Text>
          </View>

          <Text style={styles.label}>Nome completo</Text>
          <TextInput
            style={[styles.input, styles.inputDesabilitado]}
            value={nome}
            editable={false}
          />

          <Text style={styles.label}>Sobre mim</Text>
          <TextInput
            style={[styles.input, styles.inputMultiline]}
            placeholder="Conte um pouco sobre você, sua personalidade e como gosta de trabalhar..."
            placeholderTextColor={colors.textInat}
            value={apresentacao}
            onChangeText={setApresentacao}
            multiline
            textAlignVertical="top"
            maxLength={600}
            blurOnSubmit={false}
          />
          <Text style={styles.contador}>
            {apresentacao.length}/600 caracteres
          </Text>
        </View>

        {/* EXPERIÊNCIA */}
        <View style={styles.card}>
          <View style={styles.tituloSecao}>
            <View style={styles.iconeSecao}>
              <Ionicons name="ribbon-outline" size={19} color="#8065B8" />
            </View>
            <Text style={styles.tituloCard}>Experiência profissional</Text>
          </View>

          <Text style={styles.label}>Sua experiência</Text>
          <TextInput
            style={[styles.input, styles.inputMultiline]}
            placeholder="Ex: 5 anos de experiência acompanhando idosos..."
            placeholderTextColor={colors.textInat}
            value={experiencia}
            onChangeText={setExperiencia}
            multiline
            textAlignVertical="top"
            blurOnSubmit={false}
          />
        </View>

        {/* SERVIÇOS */}
        <View style={styles.card}>
          <View style={styles.tituloSecao}>
            <View style={styles.iconeSecao}>
              <Ionicons name="briefcase-outline" size={19} color="#8065B8" />
            </View>
            <Text style={styles.tituloCard}>Serviços oferecidos</Text>
          </View>

          <Text style={styles.textoAjuda}>
            Selecione todos os serviços que você oferece.
          </Text>

          <View style={styles.opcoesContainer}>
            {servicosExibidos.map((servicoItem) => {
              const selecionado = servicosSelecionados.includes(servicoItem);

              return (
                <TouchableOpacity
                  key={servicoItem}
                  style={[
                    styles.opcaoServico,
                    selecionado && styles.opcaoSelecionada,
                  ]}
                  onPress={() => alternarServico(servicoItem)}
                  activeOpacity={0.7}
                >
                  <Ionicons
                    name={selecionado ? 'checkmark-circle' : 'add-circle-outline'}
                    size={18}
                    color={selecionado ? '#FFFFFF' : '#8065B8'}
                  />
                  <Text
                    style={[
                      styles.textoOpcao,
                      selecionado && styles.textoOpcaoSelecionada,
                    ]}
                  >
                    {servicoItem}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* VALOR */}
        <View style={styles.card}>
          <View style={styles.tituloSecao}>
            <View style={styles.iconeSecao}>
              <Ionicons name="cash-outline" size={19} color="#8065B8" />
            </View>
            <Text style={styles.tituloCard}>Valor do atendimento</Text>
          </View>

          <Text style={styles.label}>Valor por hora</Text>

          <View style={styles.valorContainer}>
            <Text style={styles.prefixoValor}>R$</Text>
            <TextInput
              style={styles.inputValor}
              placeholder="25,00"
              placeholderTextColor={colors.textInat}
              value={valorHora}
              onChangeText={setValorHora}
              keyboardType="decimal-pad"
              returnKeyType="done"
            />
            <Text style={styles.sufixoValor}>/ hora</Text>
          </View>

          <Text style={styles.textoAjuda}>
            Defina quanto você cobra por hora de atendimento.
          </Text>
        </View>

        {/* DISPONIBILIDADE */}
        <View style={styles.card}>
          <View style={styles.tituloSecao}>
            <View style={styles.iconeSecao}>
              <Ionicons name="calendar-outline" size={19} color="#8065B8" />
            </View>
            <Text style={styles.tituloCard}>Disponibilidade</Text>
          </View>

          <Text style={styles.label}>Dias disponíveis</Text>
          <Text style={styles.textoAjuda}>
            Selecione os dias em que você pode atender.
          </Text>

          <View style={styles.diasContainer}>
            {DIAS.map((dia) => {
              const selecionado = diasSelecionados.includes(dia);

              return (
                <TouchableOpacity
                  key={dia}
                  style={[
                    styles.diaBotao,
                    selecionado && styles.diaSelecionado,
                  ]}
                  onPress={() => alternarDia(dia)}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[
                      styles.textoDia,
                      selecionado && styles.textoDiaSelecionado,
                    ]}
                  >
                    {dia}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <Text style={[styles.label, { marginTop: 20 }]}>
            Horário de atendimento
          </Text>

          <View style={styles.horariosContainer}>
            <View style={styles.horarioCampo}>
              <Text style={styles.labelHorario}>Início</Text>
              <View style={styles.horarioInputContainer}>
                <Ionicons name="time-outline" size={18} color="#8065B8" />
                <TextInput
                  style={styles.horarioInput}
                  value={horarioInicio}
                  onChangeText={setHorarioInicio}
                  placeholder="08:00"
                  keyboardType="numbers-and-punctuation"
                  maxLength={5}
                  returnKeyType="done"
                />
              </View>
            </View>

            <View style={styles.separadorHorario}>
              <Ionicons name="arrow-forward" size={18} color={colors.textInat} />
            </View>

            <View style={styles.horarioCampo}>
              <Text style={styles.labelHorario}>Fim</Text>
              <View style={styles.horarioInputContainer}>
                <Ionicons name="time-outline" size={18} color="#8065B8" />
                <TextInput
                  style={styles.horarioInput}
                  value={horarioFim}
                  onChangeText={setHorarioFim}
                  placeholder="17:00"
                  keyboardType="numbers-and-punctuation"
                  maxLength={5}
                  returnKeyType="done"
                />
              </View>
            </View>
          </View>

          <Text style={styles.textoAjuda}>
            A disponibilidade é opcional. Se não selecionar dias, você poderá
            preencher essa informação depois.
          </Text>
        </View>

        {/* BOTÕES */}
        <TouchableOpacity
          style={[styles.botaoSalvar, salvando && styles.botaoDesabilitado]}
          onPress={salvarPerfil}
          disabled={salvando}
          activeOpacity={0.8}
        >
          {salvando ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <>
              <Ionicons name="checkmark-circle-outline" size={20} color="#FFFFFF" />
              <Text style={styles.textoBotaoSalvar}>SALVAR PERFIL</Text>
            </>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.botaoCancelar}
          onPress={() => router.back()}
          activeOpacity={0.8}
        >
          <Text style={styles.textoBotaoCancelar}>VOLTAR</Text>
        </TouchableOpacity>

        <View style={styles.rodape}>
          <Ionicons name="shield-checkmark-outline" size={15} color={colors.textInat} />
          <Text style={styles.textoRodape}>
            Suas informações ajudam as famílias a conhecerem seu trabalho.
          </Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },

  scrollContent: {
    paddingHorizontal: espacamentos.telaHorizontal,
    paddingTop: 20,
    paddingBottom: 40,
    flexGrow: 1,
  },

  loadingContainer: {
    flex: 1,
    backgroundColor: colors.background,
    justifyContent: 'center',
    alignItems: 'center',
  },

  loadingText: {
    ...tipografia.body,
    color: '#8065B8',
    marginTop: 12,
    textAlign: 'center',
  },

  cabecalho: {
    marginBottom: 24,
  },

  botaoVoltarTopo: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: colors.destaque,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },

  titulo: {
    ...tipografia.title,
    fontSize: 27,
    textAlign: 'left',
    marginBottom: 8,
  },

  descricao: {
    ...tipografia.body,
    fontSize: 14,
    lineHeight: 21,
    color: colors.textInat,
  },

  avatarContainer: {
    alignItems: 'center',
    marginBottom: 28,
  },

  avatar: {
    width: 108,
    height: 108,
    borderRadius: 54,
    backgroundColor: '#F0EAF9',
    borderWidth: 3,
    borderColor: '#8065B8',
    justifyContent: 'center',
    alignItems: 'center',
  },

  cameraIcon: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#8065B8',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: colors.background,
    position: 'absolute',
    top: 78,
    marginLeft: 76,
  },

  nomeAvatar: {
    ...tipografia.cardTitle,
    fontSize: 17,
    marginTop: 14,
    color: colors.text,
  },

  textoAvatar: {
    ...tipografia.body,
    fontSize: 12,
    color: colors.textInat,
    marginTop: 3,
  },

  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 18,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#EEEAF4',
  },

  tituloSecao: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },

  iconeSecao: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: '#F0EAF9',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },

  tituloCard: {
    ...tipografia.cardTitle,
    fontSize: 16,
    color: colors.text,
  },

  label: {
    ...tipografia.cardTitle,
    fontSize: 13,
    color: colors.text,
    marginBottom: 8,
  },

  input: {
    ...componentes.searchBar,
    minHeight: 50,
    paddingHorizontal: 14,
    marginBottom: 18,
    fontSize: 14,
    color: colors.text,
    backgroundColor: '#FAF9FC',
  },

  inputDesabilitado: {
    backgroundColor: colors.destaque,
    color: colors.textInat,
  },

  inputMultiline: {
    minHeight: 110,
    paddingTop: 13,
    paddingBottom: 13,
  },

  contador: {
    ...tipografia.body,
    fontSize: 11,
    color: colors.textInat,
    textAlign: 'right',
    marginTop: -12,
    marginBottom: 8,
  },

  textoAjuda: {
    ...tipografia.body,
    fontSize: 12,
    lineHeight: 18,
    color: colors.textInat,
    marginBottom: 12,
  },

  opcoesContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 9,
  },

  opcaoServico: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E4DCEE',
    backgroundColor: '#FAF9FC',
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 12,
    gap: 6,
  },

  opcaoSelecionada: {
    backgroundColor: '#8065B8',
    borderColor: '#8065B8',
  },

  textoOpcao: {
    ...tipografia.body,
    fontSize: 12,
    color: colors.text,
  },

  textoOpcaoSelecionada: {
    color: '#FFFFFF',
    fontWeight: '600',
  },

  valorContainer: {
    height: 54,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FAF9FC',
    borderWidth: 1,
    borderColor: '#E4DCEE',
    borderRadius: 13,
    paddingHorizontal: 14,
    marginBottom: 10,
  },

  prefixoValor: {
    fontSize: 16,
    fontWeight: '700',
    color: '#8065B8',
    marginRight: 10,
  },

  inputValor: {
    flex: 1,
    fontSize: 17,
    color: colors.text,
    fontWeight: '600',
  },

  sufixoValor: {
    ...tipografia.body,
    fontSize: 12,
    color: colors.textInat,
  },

  diasContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 5,
  },

  diaBotao: {
    flex: 1,
    height: 42,
    borderRadius: 12,
    backgroundColor: '#FAF9FC',
    borderWidth: 1,
    borderColor: '#E4DCEE',
    alignItems: 'center',
    justifyContent: 'center',
  },

  diaSelecionado: {
    backgroundColor: '#8065B8',
    borderColor: '#8065B8',
  },

  textoDia: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.text,
  },

  textoDiaSelecionado: {
    color: '#FFFFFF',
  },

  horariosContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
  },

  horarioCampo: {
    flex: 1,
  },

  labelHorario: {
    ...tipografia.body,
    fontSize: 12,
    color: colors.textInat,
    marginBottom: 7,
  },

  horarioInputContainer: {
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FAF9FC',
    borderWidth: 1,
    borderColor: '#E4DCEE',
    borderRadius: 12,
    paddingHorizontal: 10,
  },

  horarioInput: {
    flex: 1,
    marginLeft: 6,
    fontSize: 14,
    color: colors.text,
  },

  separadorHorario: {
    height: 48,
    justifyContent: 'center',
    alignItems: 'center',
  },

  botaoSalvar: {
    ...componentes.BtnPrimario,
    height: 54,
    backgroundColor: '#8065B8',
    borderRadius: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    marginTop: 8,
  },

  botaoDesabilitado: {
    opacity: 0.65,
  },

  textoBotaoSalvar: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },

  botaoCancelar: {
    ...componentes.BtnBorda,
    marginTop: 10,
    height: 50,
    borderRadius: 15,
  },

  textoBotaoCancelar: {
    color: colors.text,
    fontWeight: '700',
    fontSize: 13,
  },

  rodape: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 22,
  },

  textoRodape: {
    ...tipografia.body,
    fontSize: 11,
    color: colors.textInat,
    flexShrink: 1,
    textAlign: 'center',
  },
});
