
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

import {
  colors,
  componentes,
  espacamentos,
  tipografia,
} from '@/constants/themes';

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
          color={colors.text}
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
    backgroundColor: colors.background,
  },

  content: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: espacamentos.telaHorizontal,
  },

  logo: {
    ...tipografia.logo,
    fontSize: 48,
    textAlign: 'center',
    marginBottom: 35,
  },

  slogan: {
    ...tipografia.titleSecao,
    fontSize: 24,
    textAlign: 'center',
    marginBottom: 5,
  },

  loginButton: {
    ...componentes.BtnPrimario,
    height: 55,
    backgroundColor: '#333333',
    marginTop: 40,
  },

  loginButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },

  createButton: {
    ...componentes.BtnBorda,
    height: 55,
    borderColor: colors.text,
    marginTop: 12,
  },

  createButtonText: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '700',
  },

  loadingContainer: {
    flex: 1,
    backgroundColor: colors.background,
    justifyContent: 'center',
    alignItems: 'center',
  },

  loadingLogo: {
    ...tipografia.logo,
    fontSize: 42,
    marginBottom: 30,
  },

  loadingText: {
    ...tipografia.body,
    fontSize: 15,
    marginTop: 15,
  },
});