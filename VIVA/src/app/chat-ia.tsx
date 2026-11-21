
import { API_URL } from '@/constants/api';
import { router, Stack } from 'expo-router';
import { useState } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
    ActivityIndicator,
    FlatList,
    KeyboardAvoidingView,
    Platform,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';

type Mensagem = {
  id: string;
  texto: string;
  tipo: 'usuario' | 'ia';
};

export default function ChatIA() {
  const [mensagens, setMensagens] = useState<Mensagem[]>([
    {
      id: '1',
      tipo: 'ia',
      texto: 'Olá! 👋 Sou o assistente virtual do VIVA+. Como posso ajudar você hoje?',
    },
  ]);

  const [texto, setTexto] = useState('');
  const [carregando, setCarregando] = useState(false);

  // ENVIAR MENSAGEM PARA A IA

  async function enviarMensagem() {
    const mensagem = texto.trim();

    if (!mensagem || carregando) return;

    const novaMensagem: Mensagem = {
      id: Date.now().toString(),
      tipo: 'usuario',
      texto: mensagem,
    };

    setMensagens((anterior) => [...anterior, novaMensagem]);
    setTexto('');
    setCarregando(true);

    try {
      const resposta = await fetch(`${API_URL}/ia/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ mensagem }),
      });

      const dados = await resposta.json();

      // LOGS PARA IDENTIFICAR POSSÍVEIS ERROS

      console.log('STATUS DA API:', resposta.status);
      console.log('RESPOSTA DO BACKEND:', dados);

      if (!resposta.ok) {
        throw new Error(
          dados.message ||
          dados.error ||
          `Erro HTTP ${resposta.status}`
        );
      }

      if (!dados.resposta) {
        throw new Error('O backend não retornou uma resposta válida.');
      }

      // ADICIONAR RESPOSTA DA IA

      setMensagens((anterior) => [
        ...anterior,
        {
          id: (Date.now() + 1).toString(),
          tipo: 'ia',
          texto: dados.resposta,
        },
      ]);

    } catch (erro) {
      console.log('Erro no chat IA:', erro);

      setMensagens((anterior) => [
        ...anterior,
        {
          id: (Date.now() + 1).toString(),
          tipo: 'ia',
          texto: 'Não consegui responder agora. Verifique sua conexão e tente novamente.',
        },
      ]);

    } finally {
      setCarregando(false);
    }
  }

  // EXIBIR MENSAGENS

  function renderizarMensagem({ item }: { item: Mensagem }) {
    const usuario = item.tipo === 'usuario';

    return (
      <View
        style={[
          estilos.linhaMensagem,
          usuario ? estilos.linhaUsuario : estilos.linhaIA,
        ]}
      >
        <View
          style={[
            estilos.balao,
            usuario ? estilos.balaoUsuario : estilos.balaoIA,
          ]}
        >
          <Text
            style={[
              estilos.textoMensagem,
              usuario && estilos.textoUsuario,
            ]}
          >
            {item.texto}
          </Text>
        </View>
      </View>
    );
  }

  // TELA DO CHAT

  return (
    <>
      <Stack.Screen
        options={{
          headerShown: false,
        }}
      />

      <SafeAreaView
        style={estilos.container}
        edges={['top', 'bottom']}
      >
        <KeyboardAvoidingView
          style={estilos.teclado}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          keyboardVerticalOffset={0}
        >

          {/* CABEÇALHO */}

          <View style={estilos.cabecalho}>
            <TouchableOpacity onPress={() => router.back()}>
              <Text style={estilos.voltar}>‹</Text>
            </TouchableOpacity>

            <View style={estilos.tituloArea}>
              <Text style={estilos.titulo}>
                VIVA+ IA
              </Text>

              <Text style={estilos.status}>
                ● Assistente virtual
              </Text>
            </View>

            <Text style={estilos.icone}>
              🤖
            </Text>
          </View>

          {/* LISTA DE MENSAGENS */}

          <FlatList
            style={estilos.lista}
            data={mensagens}
            keyExtractor={(item) => item.id}
            renderItem={renderizarMensagem}
            contentContainerStyle={estilos.conteudoLista}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          />

          {/* CARREGAMENTO */}

          {carregando && (
            <View style={estilos.carregando}>
              <ActivityIndicator color="#159D49" />

              <Text style={estilos.textoCarregando}>
                O assistente está respondendo...
              </Text>
            </View>
          )}

          {/* CAMPO DE DIGITAÇÃO */}

          <View style={estilos.areaEntrada}>
            <TextInput
              style={estilos.campo}
              placeholder="Digite sua mensagem..."
              placeholderTextColor="#888888"
              value={texto}
              onChangeText={setTexto}
              multiline
              maxLength={4000}
            />

            <TouchableOpacity
              style={[
                estilos.botaoEnviar,
                (!texto.trim() || carregando) && estilos.botaoDesativado,
              ]}
              onPress={enviarMensagem}
              disabled={!texto.trim() || carregando}
            >
              <Text style={estilos.textoBotao}>
                ➤
              </Text>
            </TouchableOpacity>
          </View>

        </KeyboardAvoidingView>
      </SafeAreaView>
    </>
  );
}

// ESTILOS

const estilos = StyleSheet.create({

  container: {
    flex: 1,
    backgroundColor: '#F9F8F4',
  },

  teclado: {
    flex: 1,
  },

  cabecalho: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 18,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#EEEEEE',
  },

  voltar: {
    fontSize: 38,
    color: '#222222',
    marginRight: 15,
  },

  tituloArea: {
    flex: 1,
  },

  titulo: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#222222',
  },

  status: {
    fontSize: 12,
    color: '#159D49',
    marginTop: 3,
  },

  icone: {
    fontSize: 27,
  },

  lista: {
    flex: 1,
  },

  conteudoLista: {
    padding: 16,
    paddingBottom: 25,
  },

  linhaMensagem: {
    flexDirection: 'row',
    marginBottom: 14,
  },

  linhaUsuario: {
    justifyContent: 'flex-end',
  },

  linhaIA: {
    justifyContent: 'flex-start',
  },

  balao: {
    maxWidth: '85%',
    padding: 13,
    borderRadius: 15,
  },

  balaoUsuario: {
    backgroundColor: '#159D49',
    borderBottomRightRadius: 4,
  },

  balaoIA: {
    backgroundColor: '#E8F4E9',
    borderBottomLeftRadius: 4,
  },

  textoMensagem: {
    fontSize: 14,
    lineHeight: 21,
    color: '#222222',
  },

  textoUsuario: {
    color: '#FFFFFF',
  },

  carregando: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 18,
    paddingVertical: 10,
  },

  textoCarregando: {
    color: '#666666',
    fontSize: 12,
  },

  areaEntrada: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#EEEEEE',
    gap: 10,
  },

  campo: {
    flex: 1,
    backgroundColor: '#F5F5F5',
    borderRadius: 22,
    paddingHorizontal: 17,
    paddingVertical: 12,
    fontSize: 14,
    maxHeight: 110,
    color: '#222222',
  },

  botaoEnviar: {
    width: 45,
    height: 45,
    borderRadius: 25,
    backgroundColor: '#159D49',
    justifyContent: 'center',
    alignItems: 'center',
  },

  botaoDesativado: {
    opacity: 0.45,
  },

  textoBotao: {
    fontSize: 21,
    color: '#FFFFFF',
  },

});
