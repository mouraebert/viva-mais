import { supabase } from '@/supabase/supabase';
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

export default function PerfilAcompanhanteScreen() {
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
      // Usuário autenticado
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        Alert.alert(
          'Erro',
          'Usuário não autenticado.'
        );
        return;
      }

      // Encontrar o usuário na tabela usuarios
      const { data: usuario, error: usuarioError } =
        await supabase
          .from('usuarios')
          .select('id, nome')
          .eq('auth_id', user.id)
          .maybeSingle();

      if (usuarioError || !usuario) {
        Alert.alert(
          'Erro',
          'Usuário não encontrado.'
        );
        return;
      }

      // Nome vem da tabela usuarios
      setNome(usuario.nome || '');

      // Procurar perfil de acompanhante
      const { data: acompanhante, error } =
        await supabase
          .from('acompanhantes')
          .select(
            'id, experiencia, servico, valor_hora'
          )
          .eq('usuario_id', usuario.id)
          .maybeSingle();

      if (error) {
        console.log(
          'ERRO AO BUSCAR ACOMPANHANTE:',
          error
        );
        return;
      }

      if (acompanhante) {
        setExperiencia(
          acompanhante.experiencia || ''
        );

        setServico(
          acompanhante.servico || ''
        );

        setValorHora(
          acompanhante.valor_hora
            ? String(acompanhante.valor_hora)
            : ''
        );
      }
    } catch (error) {
      console.log(
        'ERRO AO CARREGAR PERFIL:',
        error
      );
    } finally {
      setCarregando(false);
    }
  }

  async function salvarPerfil() {
    if (
      !experiencia.trim() ||
      !servico.trim() ||
      !valorHora.trim()
    ) {
      Alert.alert(
        'Atenção',
        'Preencha todos os campos.'
      );
      return;
    }

    const valor = Number(
      valorHora.replace(',', '.')
    );

    if (isNaN(valor) || valor <= 0) {
      Alert.alert(
        'Atenção',
        'Digite um valor por hora válido.'
      );
      return;
    }

    try {
      setSalvando(true);

      // Usuário autenticado
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        Alert.alert(
          'Erro',
          'Usuário não autenticado.'
        );
        return;
      }

      // Buscar ID da tabela usuarios
      const { data: usuario, error: usuarioError } =
        await supabase
          .from('usuarios')
          .select('id, nome')
          .eq('auth_id', user.id)
          .maybeSingle();

      if (usuarioError || !usuario) {
        Alert.alert(
          'Erro',
          'Seu usuário não foi encontrado.'
        );
        return;
      }

      // Verificar se já possui perfil
      const { data: perfilExistente } =
        await supabase
          .from('acompanhantes')
          .select('id')
          .eq('usuario_id', usuario.id)
          .maybeSingle();

      let error;

      if (perfilExistente) {
        // ATUALIZAR
        const resultado = await supabase
          .from('acompanhantes')
          .update({
            experiencia: experiencia.trim(),
            servico: servico.trim(),
            valor_hora: valor,
          })
          .eq('usuario_id', usuario.id);

        error = resultado.error;
      } else {
        // CRIAR
        const resultado = await supabase
          .from('acompanhantes')
          .insert({
            usuario_id: usuario.id,
            nome: usuario.nome,
            experiencia: experiencia.trim(),
            avaliacao: 5.0,
            servico: servico.trim(),
            valor_hora: valor,
          });

        error = resultado.error;
      }

      if (error) {
        console.log(
          'ERRO AO SALVAR PERFIL:',
          error
        );

        Alert.alert(
          'Erro',
          'Não foi possível salvar seu perfil.'
        );

        return;
      }

      Alert.alert(
        'Perfil salvo!',
        'Seu perfil de acompanhante foi atualizado.',
        [
          {
            text: 'Continuar',
            onPress: () =>
              router.replace('/home-acompanhante'),
          },
        ]
      );
    } catch (error) {
      console.log(
        'ERRO GERAL:',
        error
      );

      Alert.alert(
        'Erro',
        'Ocorreu um erro inesperado.'
      );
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
      <View style={styles.content}>

        <Text style={styles.logo}>
          VIVA+
        </Text>

        <Text style={styles.title}>
          Meu perfil
        </Text>

        <Text style={styles.description}>
          Preencha seus dados para que familiares
          possam conhecer seu perfil.
        </Text>

        <Text style={styles.label}>
          Nome
        </Text>

        <TextInput
          style={[
            styles.input,
            styles.inputDisabled,
          ]}
          value={nome}
          editable={false}
        />

        <Text style={styles.label}>
          Experiência
        </Text>

        <TextInput
          style={styles.input}
          placeholder="Ex.: 5 anos"
          value={experiencia}
          onChangeText={setExperiencia}
        />

        <Text style={styles.label}>
          Serviço oferecido
        </Text>

        <TextInput
          style={styles.input}
          placeholder="Ex.: Companhia e acompanhamento"
          value={servico}
          onChangeText={setServico}
        />

        <Text style={styles.label}>
          Valor por hora
        </Text>

        <TextInput
          style={styles.input}
          placeholder="Ex.: 25"
          value={valorHora}
          onChangeText={setValorHora}
          keyboardType="numeric"
        />

        <TouchableOpacity
          style={styles.button}
          onPress={salvarPerfil}
          disabled={salvando}
        >
          <Text style={styles.buttonText}>
            {salvando
              ? 'SALVANDO...'
              : 'SALVAR PERFIL'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Text style={styles.backButtonText}>
            VOLTAR
          </Text>
        </TouchableOpacity>

      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },

  content: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 30,
  },

  logo: {
    fontSize: 36,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 25,
  },

  title: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 10,
  },

  description: {
    fontSize: 15,
    lineHeight: 21,
    marginBottom: 20,
  },

  label: {
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 6,
  },

  input: {
    height: 52,
    borderWidth: 1,
    borderColor: '#CCCCCC',
    borderRadius: 10,
    paddingHorizontal: 15,
    fontSize: 16,
    marginBottom: 15,
  },

  inputDisabled: {
    backgroundColor: '#F2F2F2',
  },

  button: {
    height: 55,
    borderRadius: 10,
    backgroundColor: '#000000',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 10,
  },

  buttonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: 'bold',
  },

  backButton: {
    height: 50,
    justifyContent: 'center',
    alignItems: 'center',
  },

  backButtonText: {
    fontSize: 15,
    fontWeight: 'bold',
  },
});
