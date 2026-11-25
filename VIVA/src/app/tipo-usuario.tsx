
import { API_URL } from '@/constants/api';
import {
  colors,
  componentes,
  espacamentos,
  tipografia,
} from '@/constants/themes';

import { useNotificacoes } from '@/components/Notificacoes';

import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import { useState } from 'react';

import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

export default function TipoUsuarioScreen() {
  const { mostrarNotificacao } = useNotificacoes();

  const [carregando, setCarregando] = useState(false);

  async function escolherTipo(
    tipo: 'familiar' | 'acompanhante'
  ) {
    if (carregando) return;

    try {
      setCarregando(true);

      const usuarioSalvo = await AsyncStorage.getItem('@viva_usuario');

      if (!usuarioSalvo) {
        mostrarNotificacao(
          'error',
          'Não foi possível identificar sua conta. Faça o cadastro novamente.'
        );
        return;
      }

      const usuario = JSON.parse(usuarioSalvo);

      const resposta = await fetch(`${API_URL}/auth/tipo`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: usuario.email,
          tipo,
        }),
      });

      const dados = await resposta.json();

      if (!resposta.ok) {
        mostrarNotificacao(
          'error',
          dados.erro || 'Não foi possível salvar seu perfil.'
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
        `Seu perfil foi definido como ${
          tipo === 'familiar'
            ? 'Familiar / Responsável'
            : 'Acompanhante'
        }.`,
        'Perfil salvo!'
      );

      if (tipo === 'familiar') {
        router.replace('/home-familiar');
      } else {
        router.replace('/home-acompanhante');
      }

    } catch (error) {
      console.log('Erro ao escolher tipo:', error);

      mostrarNotificacao(
        'error',
        'Não foi possível conectar ao servidor.'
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
          Como você pretende utilizar o VIVA+?
        </Text>

        <Text style={styles.description}>
          Escolha o perfil que melhor representa você.
        </Text>

        <TouchableOpacity
          style={[
            styles.option,
            carregando && styles.optionDisabled,
          ]}
          onPress={() => escolherTipo('familiar')}
          disabled={carregando}
          activeOpacity={0.8}
        >
          <Text style={styles.optionTitle}>
            👨‍👩‍👦 Familiar / Responsável
          </Text>

          <Text style={styles.optionDescription}>
            Encontrar e solicitar acompanhantes.
          </Text>

          {carregando && (
            <ActivityIndicator
              color={colors.violeta}
              style={styles.loader}
            />
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.option,
            carregando && styles.optionDisabled,
          ]}
          onPress={() => escolherTipo('acompanhante')}
          disabled={carregando}
          activeOpacity={0.8}
        >
          <Text style={styles.optionTitle}>
            🤝 Acompanhante
          </Text>

          <Text style={styles.optionDescription}>
            Oferecer serviços e gerenciar atendimentos.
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
    fontSize: 26,
    marginBottom: 10,
  },

  description: {
    ...tipografia.body,
    fontSize: 16,
    marginBottom: 30,
  },

  option: {
    ...componentes.card,
    padding: 20,
    marginBottom: 15,
  },

  optionDisabled: {
    opacity: 0.65,
  },

  optionTitle: {
    ...tipografia.titleSecao,
    fontSize: 18,
    marginBottom: 8,
  },

  optionDescription: {
    ...tipografia.body,
    fontSize: 15,
  },

  loader: {
    marginTop: 12,
  },

  backButton: {
    ...componentes.BtnBorda,
    height: 55,
    marginTop: 10,
  },

  backButtonText: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '700',
  },
});
