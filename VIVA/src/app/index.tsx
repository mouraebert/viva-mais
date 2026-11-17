
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

type Usuario = {
  id: number;
  nome: string;
  email: string;
  tipo: string | null;
};

export default function IndexScreen() {
  const [verificando, setVerificando] = useState(true);

  useEffect(() => {
    verificarSessao();
  }, []);

  async function verificarSessao() {
    try {
      const usuarioSalvo = await AsyncStorage.getItem('@viva_usuario');

      // Não existe usuário salvo: mostrar tela inicial
      if (!usuarioSalvo) {
        setVerificando(false);
        return;
      }

      const usuario: Usuario = JSON.parse(usuarioSalvo);

      console.log('USUÁRIO SALVO:', usuario);

      // Verificar se os dados básicos existem
      if (!usuario.id || !usuario.nome) {
        await AsyncStorage.removeItem('@viva_usuario');
        setVerificando(false);
        return;
      }

      // Direcionar conforme o tipo de usuário
      if (usuario.tipo === 'familiar') {
        router.replace('/home-familiar');
        return;
      }

      if (usuario.tipo === 'acompanhante') {
        router.replace('/home-acompanhante');
        return;
      }

      // Usuário ainda não escolheu o tipo
      router.replace('/tipo-usuario');

    } catch (error) {
      console.log('ERRO AO VERIFICAR USUÁRIO:', error);
      setVerificando(false);
    }
  }

  if (verificando) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.loadingLogo}>VIVA+</Text>

        <ActivityIndicator
          size="large"
          color="#000000"
        />

        <Text style={styles.loadingText}>
          Verificando sua conta...
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.content}>

        <Text style={styles.logo}>
          VIVA+
        </Text>

        <Text style={styles.slogan}>
          Mais autonomia.
        </Text>

        <Text style={styles.slogan}>
          Mais companhia.
        </Text>

        <Text style={styles.slogan}>
          Mais vida.
        </Text>

        <TouchableOpacity
          style={styles.loginButton}
          onPress={() => router.push('/login')}
        >
          <Text style={styles.loginButtonText}>
            ENTRAR
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.createButton}
          onPress={() => router.push('/cadastro')}
        >
          <Text style={styles.createButtonText}>
            CRIAR CONTA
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
    fontSize: 48,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 35,
  },

  slogan: {
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 5,
  },

  loginButton: {
    height: 55,
    borderRadius: 10,
    backgroundColor: '#000000',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 40,
  },

  loginButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },

  createButton: {
    height: 55,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#000000',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 12,
  },

  createButtonText: {
    color: '#000000',
    fontSize: 16,
    fontWeight: 'bold',
  },

  loadingContainer: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
  },

  loadingLogo: {
    fontSize: 42,
    fontWeight: 'bold',
    marginBottom: 30,
  },

  loadingText: {
    fontSize: 15,
    marginTop: 15,
    color: '#666666',
  },
});
