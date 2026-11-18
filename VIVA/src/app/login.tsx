
import { API_URL } from '@/constants/api';
import {
  colors,
  componentes,
  espacamentos,
  tipografia,
} from '@/constants/themes';
import AsyncStorage from '@react-native-async-storage/async-storage';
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

      const emailFormatado = email.trim().toLowerCase();

      const resposta = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: emailFormatado,
          senha,
        }),
      });

      const dados = await resposta.json();

      if (!resposta.ok) {
        Alert.alert(
          'Erro no login',
          dados.erro || 'E-mail ou senha incorretos.'
        );
        return;
      }

      await AsyncStorage.setItem(
        '@viva_usuario',
        JSON.stringify({
          id: dados.id,
          nome: dados.nome,
          email: dados.email,
          tipo: dados.tipo,
        })
      );

      console.log('USUÁRIO LOGADO:', dados);
      console.log('TIPO DO USUÁRIO:', dados.tipo);

      if (dados.tipo === 'familiar') {
        router.replace('/home-familiar');
        return;
      }

      if (dados.tipo === 'acompanhante') {
        router.replace('/home-acompanhante');
        return;
      }

      if (!dados.tipo) {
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
      console.log('ERRO GERAL NO LOGIN:', error);

      Alert.alert(
        'Erro',
        'Não foi possível conectar ao servidor. Verifique se o backend está funcionando.'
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
    backgroundColor: colors.background,
  },

  content: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: espacamentos.telaHorizontal,
  },

  logo: {
    ...tipografia.logo,
    fontSize: 36,
    textAlign: 'center',
    marginBottom: 35,
  },

  title: {
    ...tipografia.title,
    fontSize: 28,
    marginBottom: 10,
  },

  description: {
    ...tipografia.body,
    fontSize: 16,
    marginBottom: 25,
  },

  input: {
    ...componentes.searchBar,
    height: 55,
    paddingHorizontal: 15,
    fontSize: 16,
    marginBottom: 12,
    color: colors.text,
  },

  loginButton: {
    ...componentes.BtnPrimario,
    height: 55,
    backgroundColor: '#333333',
    marginTop: 10,
  },

  loginButtonDisabled: {
    opacity: 0.5,
  },

  loginButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },

  backButton: {
    ...componentes.BtnBorda,
    height: 55,
    borderColor: colors.text,
    marginTop: 5,
  },

  backButtonText: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '700',
  },
});