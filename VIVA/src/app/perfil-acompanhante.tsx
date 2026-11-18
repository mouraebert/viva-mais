
import { API_URL } from '@/constants/api';
import {
  colors,
  componentes,
  espacamentos,
  tipografia
} from '@/constants/themes';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  Alert,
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

export default function PerfilAcompanhanteScreen() {
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [nome, setNome] = useState('');
  const [experiencia, setExperiencia] = useState('');
  const [servico, setServico] = useState('');
  const [valorHora, setValorHora] = useState('');
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    carregarPerfil();
  }, []);

  async function carregarPerfil() {
    try {
      const dadosUsuario = await AsyncStorage.getItem('@viva_usuario');

      if (!dadosUsuario) {
        Alert.alert('Erro', 'Faça login novamente para continuar.');
        return;
      }

      const usuarioSalvo: Usuario = JSON.parse(dadosUsuario);

      if (!usuarioSalvo.id || usuarioSalvo.tipo?.toLowerCase() !== 'acompanhante') {
        Alert.alert('Erro', 'Usuário não autorizado para acessar este perfil.');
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
        setServico(perfil.servico || '');
        setValorHora(
          perfil.valorHora !== null && perfil.valorHora !== undefined
            ? String(perfil.valorHora)
            : ''
        );
      }
    } catch (erro) {
      console.error('Erro ao carregar perfil:', erro);
      Alert.alert('Erro', 'Não foi possível carregar seu perfil.');
    } finally {
      setCarregando(false);
    }
  }

  async function salvarPerfil() {
    if (!usuario) {
      Alert.alert('Erro', 'Usuário não autenticado.');
      return;
    }

    if (!experiencia.trim() || !servico.trim() || !valorHora.trim()) {
      Alert.alert('Atenção', 'Preencha todos os campos.');
      return;
    }

    const valorNumerico = Number(valorHora.replace(',', '.'));

    if (!Number.isFinite(valorNumerico) || valorNumerico <= 0) {
      Alert.alert('Atenção', 'Informe um valor por hora válido.');
      return;
    }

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
          servico: servico.trim(),
          valorHora: valorNumerico,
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

      Alert.alert('Sucesso', 'Seu perfil foi salvo!', [
        {
          text: 'OK',
          onPress: () => router.replace('/home-acompanhante'),
        },
      ]);
    } catch (erro: any) {
      console.error('Erro ao salvar perfil:', erro);
      Alert.alert('Erro', erro.message || 'Não foi possível salvar seu perfil.');
    } finally {
      setSalvando(false);
    }
  }

  if (carregando) {
    return (
      <View style={styles.container}>
        <Text>Carregando perfil...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.logo}>VIVA+</Text>
      <Text style={styles.titulo}>Meu perfil</Text>
      <Text style={styles.descricao}>
        Complete suas informações para que as famílias possam conhecer seus serviços.
      </Text>

      <Text style={styles.label}>Nome</Text>
      <TextInput
        style={[styles.input, styles.inputDesabilitado]}
        value={nome}
        editable={false}
      />

      <Text style={styles.label}>Experiência</Text>
      <TextInput
        style={styles.input}
        placeholder="Ex: 5 anos de experiência"
        value={experiencia}
        onChangeText={setExperiencia}
      />

      <Text style={styles.label}>Serviço oferecido</Text>
      <TextInput
        style={styles.input}
        placeholder="Ex: Companhia, compras..."
        value={servico}
        onChangeText={setServico}
      />

      <Text style={styles.label}>Valor por hora (R$)</Text>
      <TextInput
        style={styles.input}
        placeholder="Ex: 25,00"
        value={valorHora}
        onChangeText={setValorHora}
        keyboardType="decimal-pad"
      />

      <TouchableOpacity
        style={styles.botao}
        onPress={salvarPerfil}
        disabled={salvando}
      >
        <Text style={styles.textoBotao}>
          {salvando ? 'SALVANDO...' : 'SALVAR PERFIL'}
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.botaoVoltar}
        onPress={() => router.back()}
      >
        <Text style={styles.textoBotaoVoltar}>VOLTAR</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    paddingHorizontal: espacamentos.telaHorizontal,
    paddingVertical: 24,
    justifyContent: 'center',
  },

  logo: {
    ...tipografia.logo,
    fontSize: 32,
    textAlign: 'center',
    marginBottom: 12,
  },

  titulo: {
    ...tipografia.title,
    textAlign: 'center',
    marginBottom: 8,
  },

  descricao: {
    ...tipografia.body,
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 21,
  },

  label: {
    ...tipografia.cardTitle,
    fontSize: 14,
    marginBottom: 6,
  },

  input: {
    ...componentes.searchBar,
    height: 50,
    paddingHorizontal: 14,
    marginBottom: 16,
    fontSize: 15,
    color: colors.text,
  },

  inputDesabilitado: {
    backgroundColor: colors.destaque,
    color: colors.textInat,
  },

  botao: {
    ...componentes.BtnPrimario,
    height: 54,
    backgroundColor: '#333333',
    marginTop: 8,
  },

  textoBotao: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 15,
  },

  botaoVoltar: {
    ...componentes.BtnBorda,
    marginTop: 8,
  },

  textoBotaoVoltar: {
    color: colors.text,
    fontWeight: '700',
    fontSize: 14,
  },
});
