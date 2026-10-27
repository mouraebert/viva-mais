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

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [carregando, setCarregando] = useState(false);

  async function fazerLogin() {
    if (!email.trim() || !senha) {
      Alert.alert(
        'Atenção',
        'Preencha o e-mail e a senha.'
      );
      return;
    }

    try {
      setCarregando(true);

      const emailFormatado = email
        .trim()
        .toLowerCase();

      // LOGIN NO SUPABASE AUTH
      const {
        data: authData,
        error: authError,
      } = await supabase.auth.signInWithPassword({
        email: emailFormatado,
        password: senha,
      });

      console.log('AUTH DATA:', authData);
      console.log('AUTH ERROR:', authError);

      if (authError) {
        Alert.alert(
          'Erro no login',
          'E-mail ou senha incorretos.'
        );
        return;
      }

      if (!authData.user) {
        Alert.alert(
          'Erro',
          'Não foi possível identificar sua conta.'
        );
        return;
      }

      const authId = authData.user.id;

      console.log('AUTH ID:', authId);

      // BUSCAR PERFIL NA TABELA USUARIOS
      const {
        data: usuario,
        error: usuarioError,
      } = await supabase
        .from('usuarios')
        .select('id, nome, email, tipo, auth_id')
        .eq('auth_id', authId)
        .maybeSingle();

      console.log('USUARIO:', usuario);
      console.log('ERRO USUARIO:', usuarioError);

      if (usuarioError) {
        Alert.alert(
          'Erro',
          'Não foi possível carregar seu perfil.'
        );
        return;
      }

      if (!usuario) {
        Alert.alert(
          'Erro',
          'Seu perfil não foi encontrado no banco de dados.'
        );

        await supabase.auth.signOut();

        return;
      }

      console.log('TIPO DO USUARIO:', usuario.tipo);

      // VERIFICAR TIPO
      if (usuario.tipo === 'familiar') {
        router.replace('/home-familiar');
        return;
      }

      if (usuario.tipo === 'acompanhante') {
        router.replace('/home-acompanhante');
        return;
      }

      // CASO O TIPO AINDA NÃO TENHA SIDO ESCOLHIDO
      if (!usuario.tipo) {
        Alert.alert(
          'Perfil incompleto',
          'Escolha como você pretende utilizar o VIVA+.',
          [
            {
              text: 'Continuar',
              onPress: () => {
                router.replace('/tipo-usuario');
              },
            },
          ]
        );

        return;
      }

      Alert.alert(
        'Erro',
        'Tipo de usuário inválido.'
      );

    } catch (error) {
      console.log(
        'ERRO GERAL NO LOGIN:',
        error
      );

      Alert.alert(
        'Erro',
        'Ocorreu um erro inesperado ao fazer login.'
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
          Entrar
        </Text>

        <Text style={styles.description}>
          Entre na sua conta para continuar.
        </Text>

        <TextInput
          style={styles.input}
          placeholder="E-mail"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
        />

        <TextInput
          style={styles.input}
          placeholder="Senha"
          value={senha}
          onChangeText={setSenha}
          secureTextEntry
        />

        <TouchableOpacity
          style={[
            styles.loginButton,
            carregando && styles.loginButtonDisabled,
          ]}
          onPress={fazerLogin}
          disabled={carregando}
        >
          <Text style={styles.loginButtonText}>
            {carregando ? 'ENTRANDO...' : 'ENTRAR'}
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
    marginBottom: 35,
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

  loginButton: {
    height: 55,
    borderRadius: 10,
    backgroundColor: '#000000',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 10,
  },

  loginButtonDisabled: {
    opacity: 0.5,
  },

  loginButtonText: {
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