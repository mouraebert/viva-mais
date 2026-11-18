
import { API_URL } from '@/constants/api';
import {
  colors,
  componentes,
  espacamentos,
  tipografia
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

export default function CadastroScreen() {
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [confirmarSenha, setConfirmarSenha] = useState('');
  const [carregando, setCarregando] = useState(false);

  async function criarConta() {
    if (!nome.trim() || !email.trim() || !senha || !confirmarSenha) {
      Alert.alert('Atenção', 'Preencha todos os campos.');
      return;
    }

    if (senha !== confirmarSenha) {
      Alert.alert('Atenção', 'As senhas não são iguais.');
      return;
    }

    if (senha.length < 8) {
      Alert.alert('Atenção', 'A senha deve ter pelo menos 8 caracteres.');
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
        Alert.alert(
          'Erro no cadastro',
          dados.erro || 'Não foi possível criar sua conta.'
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

      Alert.alert(
        'Conta criada!',
        'Agora escolha como você pretende utilizar o VIVA+.',
        [
          {
            text: 'Continuar',
            onPress: () => router.replace('/tipo-usuario'),
          },
        ]
      );

    } catch (error) {
      console.log('Erro ao criar conta:', error);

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
    marginBottom: 30,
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

  createButton: {
    ...componentes.BtnPrimario,
    height: 55,
    backgroundColor: '#333333',
    marginTop: 10,
  },

  buttonDisabled: {
    opacity: 0.5,
  },

  createButtonText: {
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