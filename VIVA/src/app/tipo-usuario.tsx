import { supabase } from '@/supabase/supabase';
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
      // ==========================================
      // 1. PEGAR USUÁRIO LOGADO
      // ==========================================

      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      console.log('==============================');
      console.log('USUÁRIO AUTH:', user);
      console.log('ERRO AUTH:', authError);

      if (authError || !user) {
        Alert.alert(
          'Erro',
          'Não foi possível identificar sua conta.'
        );
        return;
      }

      console.log('AUTH ID:', user.id);
      console.log('EMAIL AUTH:', user.email);

      // ==========================================
      // 2. BUSCAR USUÁRIO NA TABELA usuarios
      // ==========================================

      const {
        data: usuario,
        error: buscaError,
      } = await supabase
        .from('usuarios')
        .select('id, nome, email, tipo, auth_id')
        .eq('auth_id', user.id)
        .maybeSingle();

      console.log('USUÁRIO NA TABELA:', usuario);
      console.log('ERRO AO BUSCAR:', buscaError);

      // ==========================================
      // 3. VERIFICAR SE HOUVE ERRO NA BUSCA
      // ==========================================

      if (buscaError) {
        console.log(
          'ERRO DETALHADO:',
          buscaError.message
        );

        Alert.alert(
          'Erro',
          'Não foi possível consultar seu cadastro.'
        );

        return;
      }

      // ==========================================
      // 4. VERIFICAR SE USUÁRIO EXISTE
      // ==========================================

      if (!usuario) {
        console.log(
          'NENHUM USUÁRIO ENCONTRADO COM AUTH_ID:',
          user.id
        );

        Alert.alert(
          'Cadastro não encontrado',
          'Sua conta existe no Authentication, mas não foi encontrada na tabela usuarios.'
        );

        return;
      }

      // ==========================================
      // 5. ATUALIZAR TIPO
      // ==========================================

      console.log(
        'ATUALIZANDO TIPO PARA:',
        tipo
      );

      const {
        data: usuarioAtualizado,
        error: updateError,
      } = await supabase
        .from('usuarios')
        .update({
          tipo: tipo,
        })
        .eq('auth_id', user.id)
        .select('id, nome, email, tipo, auth_id')
        .single();

      console.log(
        'USUÁRIO ATUALIZADO:',
        usuarioAtualizado
      );

      console.log(
        'ERRO AO ATUALIZAR:',
        updateError
      );

      // ==========================================
      // 6. VERIFICAR ERRO NO UPDATE
      // ==========================================

      if (updateError) {
        console.log(
          'ERRO UPDATE DETALHADO:',
          updateError.message
        );

        Alert.alert(
          'Erro',
          'Não foi possível salvar o tipo de usuário.'
        );

        return;
      }

      // ==========================================
      // 7. SUCESSO
      // ==========================================

      console.log(
        'TIPO SALVO COM SUCESSO:',
        usuarioAtualizado?.tipo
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
      console.log(
        'ERRO GERAL AO ESCOLHER TIPO:',
        error
      );

      Alert.alert(
        'Erro',
        'Ocorreu um erro inesperado.'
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

        {/* FAMILIAR */}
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

        {/* ACOMPANHANTE */}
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

        {/* VOLTAR */}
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
