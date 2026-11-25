
import { API_URL } from '@/constants/api';
import {
  colors,
  espacamentos,
} from '@/constants/themes';

import { useNotificacoes } from '@/components/Notificacoes';

import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import { useState } from 'react';

import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

export default function LoginScreen() {
  const { mostrarNotificacao } = useNotificacoes();

  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [carregando, setCarregando] = useState(false);

  async function fazerLogin() {
    if (!email.trim() || !senha) {
      mostrarNotificacao(
        'warning',
        'Preencha o e-mail e a senha para continuar.'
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
        mostrarNotificacao(
          'error',
          dados.erro || 'E-mail ou senha incorretos.',
          'Erro no login'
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
        mostrarNotificacao(
          'info',
          'Escolha como você pretende utilizar o VIVA+.',
          'Perfil incompleto'
        );

        router.replace('/tipo-usuario');
        return;
      }

      mostrarNotificacao(
        'error',
        'Não foi possível identificar seu tipo de usuário.',
        'Tipo de usuário inválido'
      );

    } catch (error) {
      console.log('ERRO GERAL NO LOGIN:', error);

      mostrarNotificacao(
        'error',
        'Não foi possível conectar ao servidor. Verifique se o backend está funcionando.'
      );

    } finally {
      setCarregando(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.content}>

          {/* LOGO */}
          <View style={styles.brandContainer}>
            <Image
              source={require('../../assets/images/viva-logo.png')}
              style={styles.logo}
              resizeMode="contain"
            />

            <Text style={styles.brandName}>VIVA+</Text>

            <Text style={styles.slogan}>
              Mais autonomia. Mais companhia. Mais vida.
            </Text>
          </View>

          {/* CABEÇALHO */}
          <View style={styles.header}>
            <Text style={styles.title}>
              Que bom ter você aqui!
            </Text>

            <Text style={styles.description}>
              Entre na sua conta para continuar.
            </Text>
          </View>

          {/* FORMULÁRIO */}
          <View style={styles.form}>

            <Text style={styles.label}>E-mail</Text>

            <TextInput
              style={styles.input}
              placeholder="Digite seu e-mail"
              placeholderTextColor="#AAA2B4"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              editable={!carregando}
            />

            <Text style={styles.label}>Senha</Text>

            <View style={styles.passwordContainer}>
              <TextInput
                style={styles.passwordInput}
                placeholder="Digite sua senha"
                placeholderTextColor="#AAA2B4"
                value={senha}
                onChangeText={setSenha}
                secureTextEntry={!mostrarSenha}
                autoCapitalize="none"
                autoComplete="current-password"
                editable={!carregando}
              />

              <TouchableOpacity
                onPress={() => setMostrarSenha(!mostrarSenha)}
                disabled={carregando}
                style={styles.showPasswordButton}
                activeOpacity={0.7}
              >
                <Text style={styles.showPasswordText}>
                  {mostrarSenha ? 'OCULTAR' : 'MOSTRAR'}
                </Text>
              </TouchableOpacity>
            </View>

            {/* BOTÃO ENTRAR */}
            <TouchableOpacity
              style={[
                styles.loginButton,
                carregando && styles.loginButtonDisabled,
              ]}
              onPress={fazerLogin}
              disabled={carregando}
              activeOpacity={0.85}
            >
              {carregando ? (
                <View style={styles.loadingContent}>
                  <ActivityIndicator color="#FFFFFF" />
                  <Text style={styles.loginButtonText}>
                    ENTRANDO...
                  </Text>
                </View>
              ) : (
                <Text style={styles.loginButtonText}>
                  ENTRAR
                </Text>
              )}
            </TouchableOpacity>

          </View>

          {/* VOLTAR */}
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
            disabled={carregando}
            activeOpacity={0.7}
          >
            <Text style={styles.backButtonText}>
              Voltar
            </Text>
          </TouchableOpacity>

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
    flexGrow: 1,
  },

  content: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: espacamentos.telaHorizontal,
    paddingVertical: 32,
  },

  brandContainer: {
    alignItems: 'center',
    marginBottom: 32,
  },

  logo: {
    width: 112,
    height: 112,
  },

  brandName: {
    fontFamily: 'Nunito_900Black',
    fontSize: 29,
    color: '#8065B8',
    letterSpacing: 1.5,
    marginTop: -5,
  },

  slogan: {
    fontFamily: 'Nunito_600SemiBold',
    fontSize: 12,
    color: '#8EAE9A',
    marginTop: 2,
    textAlign: 'center',
  },

  header: {
    alignItems: 'center',
    marginBottom: 30,
  },

  title: {
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 25,
    color: '#59347F',
    textAlign: 'center',
    marginBottom: 6,
  },

  description: {
    fontFamily: 'Nunito_400Regular',
    fontSize: 15,
    color: '#77717F',
    textAlign: 'center',
  },

  form: {
    width: '100%',
  },

  label: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 14,
    color: '#51475B',
    marginBottom: 8,
    marginLeft: 4,
  },

  input: {
    height: 56,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5DDED',
    borderRadius: 16,
    paddingHorizontal: 17,
    fontFamily: 'Nunito_600SemiBold',
    fontSize: 15,
    color: colors.text,
    marginBottom: 21,
  },

  passwordContainer: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5DDED',
    borderRadius: 16,
    paddingLeft: 17,
    paddingRight: 14,
    marginBottom: 24,
  },

  passwordInput: {
    flex: 1,
    height: '100%',
    fontFamily: 'Nunito_600SemiBold',
    fontSize: 15,
    color: colors.text,
  },

  showPasswordButton: {
    paddingVertical: 10,
    paddingLeft: 10,
  },

  showPasswordText: {
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 10,
    color: '#8065B8',
    letterSpacing: 0.4,
  },

  loginButton: {
    height: 56,
    backgroundColor: '#8065B8',
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 3,
    shadowColor: '#59347F',
    shadowOffset: {
      width: 0,
      height: 3,
    },
    shadowOpacity: 0.18,
    shadowRadius: 5,
  },

  loginButtonDisabled: {
    opacity: 0.6,
  },

  loadingContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },

  loginButtonText: {
    color: '#FFFFFF',
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 16,
    letterSpacing: 0.7,
  },

  backButton: {
    alignSelf: 'center',
    padding: 15,
    marginTop: 20,
  },

  backButtonText: {
    color: '#8065B8',
    fontFamily: 'Nunito_700Bold',
    fontSize: 15,
  },
});
