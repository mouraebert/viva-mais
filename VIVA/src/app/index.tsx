
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  Image,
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

  // Animações de entrada
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const logoScale = useRef(new Animated.Value(0.8)).current;

  const sloganOpacity = useRef(new Animated.Value(0)).current;
  const sloganY = useRef(new Animated.Value(25)).current;

  const buttonsOpacity = useRef(new Animated.Value(0)).current;
  const buttonsY = useRef(new Animated.Value(25)).current;

  // Animações suaves do fundo
  const onda1 = useRef(new Animated.Value(0)).current;
  const onda2 = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    verificarSessao();
  }, []);

  useEffect(() => {
    if (verificando) return;

    const entrada = Animated.stagger(180, [
      Animated.parallel([
        Animated.timing(logoOpacity, {
          toValue: 1,
          duration: 850,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.spring(logoScale, {
          toValue: 1,
          friction: 7,
          tension: 45,
          useNativeDriver: true,
        }),
      ]),

      Animated.parallel([
        Animated.timing(sloganOpacity, {
          toValue: 1,
          duration: 750,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(sloganY, {
          toValue: 0,
          duration: 750,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }),
      ]),

      Animated.parallel([
        Animated.timing(buttonsOpacity, {
          toValue: 1,
          duration: 800,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(buttonsY, {
          toValue: 0,
          duration: 800,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    ]);

    entrada.start();

    // Movimento contínuo das ondas
    const movimentoOnda1 = Animated.loop(
      Animated.sequence([
        Animated.timing(onda1, {
          toValue: 1,
          duration: 5500,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(onda1, {
          toValue: 0,
          duration: 5500,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    );

    const movimentoOnda2 = Animated.loop(
      Animated.sequence([
        Animated.timing(onda2, {
          toValue: 1,
          duration: 7000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(onda2, {
          toValue: 0,
          duration: 7000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    );

    movimentoOnda1.start();
    movimentoOnda2.start();

    return () => {
      entrada.stop();
      movimentoOnda1.stop();
      movimentoOnda2.stop();
    };
  }, [verificando]);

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

  // Tela de carregamento
  if (verificando) {
    return (
      <LinearGradient
        colors={['#F9F6FF', '#F0EAFB', '#F1FAF3']}
        style={styles.loadingContainer}
      >
        <Image
          source={require('../../assets/images/viva-logo.png')}
          style={styles.loadingImage}
          resizeMode="contain"
        />

        <Text style={styles.loadingLogo}>
          VIVA+
        </Text>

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
      <View
        pointerEvents="none"
        style={styles.overlay}
      />

      {/* Ondas animadas */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.wave,
          styles.waveOne,
          {
            transform: [
              {
                translateX: onda1.interpolate({
                  inputRange: [0, 1],
                  outputRange: [-15, 18],
                }),
              },
              {
                translateY: onda1.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0, -18],
                }),
              },
            ],
          },
        ]}
      />

      <Animated.View
        pointerEvents="none"
        style={[
          styles.wave,
          styles.waveTwo,
          {
            transform: [
              {
                translateX: onda2.interpolate({
                  inputRange: [0, 1],
                  outputRange: [15, -20],
                }),
              },
              {
                translateY: onda2.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0, 20],
                }),
              },
            ],
          },
        ]}
      />

      {/* Conteúdo principal */}
      <View style={styles.content}>

        {/* Logo e nome VIVA+ */}
        <Animated.View
          style={[
            styles.logoContainer,
            {
              opacity: logoOpacity,
              transform: [{ scale: logoScale }],
            },
          ]}
        >
          <Image
            source={require('../../assets/images/viva-logo.png')}
            style={styles.logoImage}
            resizeMode="contain"
          />

          <Text style={styles.logoTitle}>
            VIVA+
          </Text>
        </Animated.View>

        {/* Slogan */}
        <Animated.View
          style={[
            styles.sloganContainer,
            {
              opacity: sloganOpacity,
              transform: [{ translateY: sloganY }],
            },
          ]}
        >
          <Text style={styles.slogan}>
            Mais autonomia.
          </Text>

          <Text style={styles.slogan}>
            Mais companhia.
          </Text>

          <Text style={styles.slogan}>
            Mais vida.
          </Text>
        </Animated.View>

        {/* Botões */}
        <Animated.View
          style={[
            styles.buttonsContainer,
            {
              opacity: buttonsOpacity,
              transform: [{ translateY: buttonsY }],
            },
          ]}
        >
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
        </Animated.View>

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

  // Elementos decorativos
  wave: {
    position: 'absolute',
    width: 280,
    height: 180,
    borderRadius: 120,
  },

  waveOne: {
    top: '12%',
    left: -110,
    backgroundColor: 'rgba(184, 160, 225, 0.12)',
  },

  waveTwo: {
    bottom: '12%',
    right: -110,
    backgroundColor: 'rgba(155, 210, 170, 0.16)',
  },

  content: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: espacamentos.telaHorizontal,
  },

  // Logo
  logoContainer: {
    alignItems: 'center',
    marginBottom: 27,
  },

  logoImage: {
    width: 180,
    height: 180,
  },

  logoTitle: {
    fontFamily: 'Nunito_900Black',
    fontSize: 38,
    color: '#8065B8',
    textAlign: 'center',
    letterSpacing: 1.5,
    marginTop: -5,
  },

  // Slogan
  sloganContainer: {
    marginBottom: 42,
  },

  slogan: {
    ...tipografia.titleSecao,
    fontSize: 24,
    color: '#40364F',
    textAlign: 'center',
    marginBottom: 5,
  },

  // Botões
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

  // Carregamento
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },

  loadingImage: {
    width: 150,
    height: 150,
  },

  loadingLogo: {
    fontFamily: 'Nunito_900Black',
    fontSize: 36,
    color: '#8065B8',
    marginTop: -5,
    marginBottom: 30,
  },

  loadingText: {
    ...tipografia.body,
    fontSize: 15,
    marginTop: 15,
  },
});
