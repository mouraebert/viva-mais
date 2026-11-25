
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

export default function CadastroScreen() {
  const { mostrarNotificacao } = useNotificacoes();

  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [confirmarSenha, setConfirmarSenha] = useState('');

  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [mostrarConfirmacao, setMostrarConfirmacao] = useState(false);
  const [carregando, setCarregando] = useState(false);

  async function criarConta() {
    if (!nome.trim() || !email.trim() || !senha || !confirmarSenha) {
      mostrarNotificacao(
        'warning',
        'Preencha todos os campos antes de continuar.'
      );
      return;
    }

    if (senha !== confirmarSenha) {
      mostrarNotificacao(
        'warning',
        'As senhas informadas não são iguais.'
      );
      return;
    }

    if (senha.length < 8) {
      mostrarNotificacao(
        'warning',
        'A senha deve ter pelo menos 8 caracteres.'
      );
      return;
    }

    try {
      setCarregando(true);

      const resposta = await fetch(`${API_URL}/auth/cadastro`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          nome: nome.trim(),
          email: email.trim().toLowerCase(),
          senha,
          tipo: 'familiar',
        }),
      });

      const dados = await resposta.json();

      if (!resposta.ok) {
        mostrarNotificacao(
          'error',
          dados.erro || 'Não foi possível criar sua conta.',
          'Erro no cadastro'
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

      mostrarNotificacao(
        'success',
        'Sua conta foi criada. Vamos configurar seu acesso!',
        'Bem-vindo ao VIVA+'
      );

      router.replace('/tipo-usuario');

    } catch (error) {
      console.log('Erro ao criar conta:', error);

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

          {/* IDENTIDADE VISUAL */}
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
              Criar sua conta
            </Text>

            <Text style={styles.description}>
              Cadastre-se para começar a utilizar o VIVA+.
            </Text>
          </View>

          {/* FORMULÁRIO */}
          <View style={styles.form}>

            <Text style={styles.label}>Nome completo</Text>

            <TextInput
              style={styles.input}
              placeholder="Digite seu nome completo"
              placeholderTextColor="#AAA2B4"
              value={nome}
              onChangeText={setNome}
              autoCapitalize="words"
              autoCorrect={false}
              editable={!carregando}
            />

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
                placeholder="Crie uma senha"
                placeholderTextColor="#AAA2B4"
                value={senha}
                onChangeText={setSenha}
                secureTextEntry={!mostrarSenha}
                autoCapitalize="none"
                editable={!carregando}
              />

              <TouchableOpacity
                style={styles.showPasswordButton}
                onPress={() => setMostrarSenha(!mostrarSenha)}
                disabled={carregando}
              >
                <Text style={styles.showPasswordText}>
                  {mostrarSenha ? 'OCULTAR' : 'MOSTRAR'}
                </Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.passwordHint}>
              A senha deve ter pelo menos 8 caracteres.
            </Text>

            <Text style={styles.label}>Confirmar senha</Text>

            <View style={styles.passwordContainer}>
              <TextInput
                style={styles.passwordInput}
                placeholder="Digite novamente sua senha"
                placeholderTextColor="#AAA2B4"
                value={confirmarSenha}
                onChangeText={setConfirmarSenha}
                secureTextEntry={!mostrarConfirmacao}
                autoCapitalize="none"
                editable={!carregando}
              />

              <TouchableOpacity
                style={styles.showPasswordButton}
                onPress={() => setMostrarConfirmacao(!mostrarConfirmacao)}
                disabled={carregando}
              >
                <Text style={styles.showPasswordText}>
                  {mostrarConfirmacao ? 'OCULTAR' : 'MOSTRAR'}
                </Text>
              </TouchableOpacity>
            </View>

            {/* CRIAR CONTA */}
            <TouchableOpacity
              style={[
                styles.createButton,
                carregando && styles.buttonDisabled,
              ]}
              onPress={criarConta}
              disabled={carregando}
              activeOpacity={0.85}
            >
              {carregando ? (
                <View style={styles.loadingContent}>
                  <ActivityIndicator color="#FFFFFF" />
                  <Text style={styles.createButtonText}>
                    CRIANDO CONTA...
                  </Text>
                </View>
              ) : (
                <Text style={styles.createButtonText}>
                  CRIAR CONTA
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
    paddingVertical: 28,
  },

  brandContainer: {
    alignItems: 'center',
    marginBottom: 24,
  },

  logo: {
    width: 100,
    height: 100,
  },

  brandName: {
    fontFamily: 'Nunito_900Black',
    fontSize: 28,
    color: '#8065B8',
    letterSpacing: 1.5,
    marginTop: -5,
  },

  slogan: {
    fontFamily: 'Nunito_600SemiBold',
    fontSize: 11,
    color: '#8EAE9A',
    marginTop: 2,
    textAlign: 'center',
  },

  header: {
    alignItems: 'center',
    marginBottom: 25,
  },

  title: {
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 25,
    color: '#59347F',
    marginBottom: 5,
  },

  description: {
    fontFamily: 'Nunito_400Regular',
    fontSize: 14,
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
    marginBottom: 7,
    marginLeft: 4,
  },

  input: {
    height: 54,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5DDED',
    borderRadius: 16,
    paddingHorizontal: 17,
    fontFamily: 'Nunito_600SemiBold',
    fontSize: 15,
    color: colors.text,
    marginBottom: 16,
  },

  passwordContainer: {
    height: 54,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5DDED',
    borderRadius: 16,
    paddingLeft: 17,
    paddingRight: 14,
    marginBottom: 5,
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

  passwordHint: {
    fontFamily: 'Nunito_400Regular',
    fontSize: 11,
    color: '#8B8493',
    marginBottom: 16,
    marginLeft: 4,
  },

  createButton: {
    height: 56,
    backgroundColor: '#8065B8',
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
    elevation: 3,
    shadowColor: '#59347F',
    shadowOffset: {
      width: 0,
      height: 3,
    },
    shadowOpacity: 0.18,
    shadowRadius: 5,
  },

  buttonDisabled: {
    opacity: 0.6,
  },

  loadingContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },

  createButtonText: {
    color: '#FFFFFF',
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 15,
    letterSpacing: 0.6,
  },

  backButton: {
    alignSelf: 'center',
    padding: 15,
    marginTop: 12,
  },

  backButtonText: {
    color: '#8065B8',
    fontFamily: 'Nunito_700Bold',
    fontSize: 15,
  },
});
