import { supabase } from '@/supabase/supabase';
import { router } from 'expo-router';
import { useState } from 'react';
import {
  Alert,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

export default function CadastroScreen() {
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [confirmarSenha, setConfirmarSenha] = useState('');
  const [carregando, setCarregando] = useState(false);

  async function criarConta() {
    if (!nome || !email || !senha || !confirmarSenha) {
      Alert.alert(
        'Atenção',
        'Preencha todos os campos.'
      );
      return;
    }

    if (senha !== confirmarSenha) {
      Alert.alert(
        'Atenção',
        'As senhas não são iguais.'
      );
      return;
    }

    if (senha.length < 6) {
      Alert.alert(
        'Atenção',
        'A senha deve ter pelo menos 6 caracteres.'
      );
      return;
    }

    try {
      setCarregando(true);

      const nomeFinal = nome.trim();
      const emailFinal = email.toLowerCase().trim();

      // 1. Criar usuário no Supabase Authentication
      const {
        data: authData,
        error: authError,
      } = await supabase.auth.signUp({
        email: emailFinal,
        password: senha,
      });

      if (authError) {
        Alert.alert(
          'Erro no cadastro',
          authError.message
        );
        return;
      }

      if (!authData.user) {
        Alert.alert(
          'Erro',
          'Não foi possível criar o usuário.'
        );
        return;
      }

      // 2. Salvar os dados do usuário na tabela usuarios
      const { error: usuarioError } = await supabase
        .from('usuarios')
        .insert({
          nome: nomeFinal,
          email: emailFinal,
          tipo: null,
          auth_id: authData.user.id,
        });

      if (usuarioError) {
        console.log(
          'Erro ao salvar usuário:',
          usuarioError
        );

        Alert.alert(
          'Erro',
          'A conta foi criada, mas não foi possível salvar os dados do perfil.'
        );

        return;
      }

      // 3. Cadastro concluído
      Alert.alert(
        'Conta criada!',
        'Agora escolha como você pretende utilizar o VIVA+.',
        [
          {
            text: 'Continuar',
            onPress: () => {
              router.replace('/tipo-usuario');
            },
          },
        ]
      );

    } catch (error) {
      console.log(
        'Erro ao criar conta:',
        error
      );

      Alert.alert(
        'Erro',
        'Não foi possível criar sua conta.'
      );

    } finally {
      setCarregando(false);
    }
  }

  return (
    <View style={styles.container}>
      <View style={styles.content}>

        <Text style={styles.logo}>
          VIVA+
        </Text>

        <Text style={styles.title}>
          Criar conta
        </Text>

        <Text style={styles.description}>
          Cadastre-se para começar a utilizar o VIVA+.
        </Text>

        <TextInput
          style={styles.input}
          placeholder="Nome completo"
          value={nome}
          onChangeText={setNome}
          editable={!carregando}
        />

        <TextInput
          style={styles.input}
          placeholder="E-mail"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          editable={!carregando}
        />

        <TextInput
          style={styles.input}
          placeholder="Senha"
          value={senha}
          onChangeText={setSenha}
          secureTextEntry
          editable={!carregando}
        />

        <TextInput
          style={styles.input}
          placeholder="Confirmar senha"
          value={confirmarSenha}
          onChangeText={setConfirmarSenha}
          secureTextEntry
          editable={!carregando}
        />

        <TouchableOpacity
          style={[
            styles.createButton,
            carregando && styles.buttonDisabled,
          ]}
          onPress={criarConta}
          disabled={carregando}
        >
          <Text style={styles.createButtonText}>
            {carregando ? 'CRIANDO...' : 'CRIAR CONTA'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
          disabled={carregando}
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
    marginBottom: 30,
  },

  title: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 10,
  },

  description: {
    fontSize: 16,
    marginBottom: 25,
  },

  input: {
    height: 55,
    borderWidth: 1,
    borderColor: '#CCCCCC',
    borderRadius: 10,
    paddingHorizontal: 15,
    fontSize: 16,
    marginBottom: 12,
  },

  createButton: {
    height: 55,
    borderRadius: 10,
    backgroundColor: '#000000',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 10,
  },

  buttonDisabled: {
    opacity: 0.5,
  },

  createButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },

  backButton: {
    height: 55,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 5,
  },

  backButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
});
