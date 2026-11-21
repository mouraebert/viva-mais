
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  ImageBackground,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import {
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

      if (!usuarioSalvo) {
        setVerificando(false);
        return;
      }

      const usuario: Usuario = JSON.parse(usuarioSalvo);

      console.log('USUÁRIO SALVO:', usuario);

      if (!usuario.id || !usuario.nome) {
        await AsyncStorage.removeItem('@viva_usuario');
        setVerificando(false);
        return;
      }

      if (usuario.tipo === 'familiar') {
        router.replace('/home-familiar');
        return;
      }

      if (usuario.tipo === 'acompanhante') {
        router.replace('/home-acompanhante');
        return;
      }

      router.replace('/tipo-usuario');

    } catch (error) {
      console.log('ERRO AO VERIFICAR USUÁRIO:', error);
      setVerificando(false);
    }
  }

  if (verificando) {
    return (
      <LinearGradient
        colors={['#F9F6FF', '#F0EAFB', '#F1FAF3']}
        style={styles.loadingContainer}
      >
        <Text style={styles.loadingLogo}>VIVA+</Text>

        <ActivityIndicator
          size="large"
          color="#9075C5"
        />

        <Text style={styles.loadingText}>
          Verificando sua conta...
        </Text>
      </LinearGradient>
    );
  }

  return (
    <ImageBackground
      source={require('../../assets/images/possivel fundo da tela de cadastro.jpg')}
      resizeMode="cover"
      style={styles.container}
    >
      {/* Camada para diminuir a intensidade do fundo */}
      <View
        pointerEvents="none"
        style={styles.overlay}
      />

      {/* Conteúdo principal */}
      <View style={styles.content}>

        <View style={styles.logoContainer}>
          <Text style={styles.logo}>
            VIVA+
          </Text>
        </View>

        <View style={styles.sloganContainer}>
          <Text style={styles.slogan}>
            Mais autonomia.
          </Text>

          <Text style={styles.slogan}>
            Mais companhia.
          </Text>

          <Text style={styles.slogan}>
            Mais vida.
          </Text>
        </View>

        <View style={styles.buttonsContainer}>
          <TouchableOpacity
            style={styles.loginButton}
            onPress={() => router.push('/login')}
            activeOpacity={0.85}
          >
            <Text style={styles.loginButtonText}>
              ENTRAR
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.createButton}
            onPress={() => router.push('/cadastro')}
            activeOpacity={0.85}
          >
            <Text style={styles.createButtonText}>
              CRIAR CONTA
            </Text>
          </TouchableOpacity>
        </View>

      </View>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F5FC',
  },

  overlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(255, 255, 255, 0.40)',
  },

  content: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: espacamentos.telaHorizontal,
  },

  logoContainer: {
    alignItems: 'center',
    marginBottom: 35,
  },

  logo: {
    ...tipografia.logo,
    fontSize: 48,
    color: '#8065B8',
    textAlign: 'center',
    fontWeight: '800',
  },

  sloganContainer: {
    marginBottom: 48,
  },

  slogan: {
    ...tipografia.titleSecao,
    fontSize: 24,
    color: '#40364F',
    textAlign: 'center',
    marginBottom: 5,
  },

  buttonsContainer: {
    gap: 13,
  },

  loginButton: {
    height: 58,
    backgroundColor: '#8065B8',
    borderRadius: 17,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 4,
    shadowColor: '#8065B8',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.22,
    shadowRadius: 7,
  },

  loginButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },

  createButton: {
    height: 58,
    backgroundColor: '#E2F1E5',
    borderWidth: 1,
    borderColor: '#B9DCC2',
    borderRadius: 17,
    justifyContent: 'center',
    alignItems: 'center',
  },

  createButtonText: {
    color: '#477B57',
    fontSize: 16,
    fontWeight: '700',
  },

  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },

  loadingLogo: {
    ...tipografia.logo,
    fontSize: 42,
    color: '#8065B8',
    marginBottom: 30,
  },

  loadingText: {
    ...tipografia.body,
    fontSize: 15,
    marginTop: 15,
  },
});
