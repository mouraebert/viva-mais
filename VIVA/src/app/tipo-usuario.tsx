
import { API_URL } from '@/constants/api';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import {
  Alert,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

export default function TipoUsuarioScreen() {

  async function escolherTipo(
    tipo: 'familiar' | 'acompanhante'
  ) {
    try {
      const usuarioSalvo = await AsyncStorage.getItem('@viva_usuario');

      if (!usuarioSalvo) {
        Alert.alert(
          'Erro',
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
        Alert.alert(
          'Erro',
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

      Alert.alert(
        'Perfil salvo!',
        `Seu perfil foi definido como ${
          tipo === 'familiar'
            ? 'Familiar / Responsável'
            : 'Acompanhante'
        }.`,
        [
          {
            text: 'Continuar',
            onPress: () => {
              if (tipo === 'familiar') {
                router.replace('/home-familiar');
              } else {
                router.replace('/home-acompanhante');
              }
            },
          },
        ]
      );

    } catch (error) {
      console.log('Erro ao escolher tipo:', error);

      Alert.alert(
        'Erro',
        'Não foi possível conectar ao servidor.'
      );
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
          style={styles.option}
          onPress={() => escolherTipo('familiar')}
        >
          <Text style={styles.optionTitle}>
            👨‍👩‍👦 Familiar / Responsável
          </Text>

          <Text style={styles.optionDescription}>
            Encontrar e solicitar acompanhantes.
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.option}
          onPress={() => escolherTipo('acompanhante')}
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
    fontSize: 26,
    fontWeight: 'bold',
    marginBottom: 10,
  },

  description: {
    fontSize: 16,
    marginBottom: 30,
  },

  option: {
    borderWidth: 1,
    borderColor: '#CCCCCC',
    borderRadius: 12,
    padding: 20,
    marginBottom: 15,
  },

  optionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 8,
  },

  optionDescription: {
    fontSize: 15,
  },

  backButton: {
    height: 55,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 10,
  },

  backButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
  },

});
