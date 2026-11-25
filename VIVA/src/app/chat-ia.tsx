
import { API_URL } from '@/constants/api';
import { router, Stack } from 'expo-router';
import { useState } from 'react';
import Markdown from 'react-native-markdown-display';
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

const estilosMarkdown = {
  body: {
    fontSize: 14,
    lineHeight: 21,
    color: '#222222',
  },
  heading1: {
    fontSize: 20,
    fontWeight: 'bold' as const,
    color: '#8065B8',
    marginTop: 8,
    marginBottom: 8,
  },
  heading2: {
    fontSize: 17,
    fontWeight: 'bold' as const,
    color: '#8065B8',
    marginTop: 8,
    marginBottom: 6,
  },
  strong: {
    fontWeight: 'bold' as const,
    color: '#222222',
  },
  em: {
    fontStyle: 'italic' as const,
  },
  bullet_list: {
    marginVertical: 5,
  },
  ordered_list: {
    marginVertical: 5,
  },
  list_item: {
    marginVertical: 3,
  },
  paragraph: {
    marginTop: 0,
    marginBottom: 9,
  },
  code_inline: {
    backgroundColor: '#DCEBDD',
    color: '#285C35',
    borderRadius: 4,
  },
};

export default function ChatIA() {
  const [mensagens, setMensagens] = useState<Mensagem[]>([
    {
      id: '1',
      texto:
        'Olá! Seja muito bem-vindo(a) ao **VIVA+**! 💚\n\nEu sou o assistente virtual do VIVA+. Estou aqui para ajudar você com dúvidas sobre o acompanhamento e o funcionamento do aplicativo.\n\nComo posso ajudar você hoje?',
      tipo: 'ia',
    },
  ]);

  const [texto, setTexto] = useState('');
  const [carregando, setCarregando] = useState(false);

  async function enviarMensagem() {
    const mensagemEnviada = texto.trim();

    if (!mensagemEnviada || carregando) {
      return;
    }

    const novaMensagem: Mensagem = {
      id: Date.now().toString(),
      texto: mensagemEnviada,
      tipo: 'usuario',
    };

    setMensagens((anteriores) => [...anteriores, novaMensagem]);
    setTexto('');
    setCarregando(true);

    try {
      const resposta = await fetch(`${API_URL}/ia/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          mensagem: mensagemEnviada,
        }),
      });

      console.log('STATUS DA API:', resposta.status);

      const dados = await resposta.json();

      console.log('RESPOSTA DO BACKEND:', dados);

      if (!resposta.ok) {
        throw new Error('Não foi possível obter uma resposta da IA.');
      }

      const mensagemIA: Mensagem = {
        id: (Date.now() + 1).toString(),
        texto:
          dados.resposta ||
          'Desculpe, não consegui gerar uma resposta neste momento.',
        tipo: 'ia',
      };

      setMensagens((anteriores) => [...anteriores, mensagemIA]);
    } catch (erro) {
      console.error('ERRO AO ENVIAR MENSAGEM:', erro);

      const mensagemErro: Mensagem = {
        id: (Date.now() + 2).toString(),
        texto:
          'Desculpe, ocorreu um erro ao conversar com o assistente. Verifique sua conexão e tente novamente.',
        tipo: 'ia',
      };

      setMensagens((anteriores) => [...anteriores, mensagemErro]);
    } finally {
      setCarregando(false);
    }
  }

  function renderizarMensagem({ item }: { item: Mensagem }) {
    const usuario = item.tipo === 'usuario';

    return (
      <View
        style={[
          estilos.balao,
          usuario ? estilos.balaoUsuario : estilos.balaoIA,
        ]}
      >
        {usuario ? (
          <Text style={[estilos.textoMensagem, estilos.textoUsuario]}>
            {item.texto}
          </Text>
        ) : (
          <Markdown style={estilosMarkdown}>
            {item.texto}
          </Markdown>
        )}
      </View>
    );
  }

  return (
    <>
      <Stack.Screen
        options={{
          headerShown: false,
        }}
      />

      <SafeAreaView style={estilos.container}>
        <KeyboardAvoidingView
          style={estilos.teclado}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          keyboardVerticalOffset={0}
        >
          {/* CABEÇALHO */}
          <View style={estilos.cabecalho}>
            <TouchableOpacity
              style={estilos.botaoVoltar}
              onPress={() => router.back()}
            >
              <Text style={estilos.textoVoltar}>‹</Text>
            </TouchableOpacity>

            <View style={estilos.infoCabecalho}>
              <Text style={estilos.titulo}>Assistente VIVA+</Text>
              <Text style={estilos.subtitulo}>
                Estamos aqui para ajudar 💚
              </Text>
            </View>
          </View>

          {/* CONVERSA */}
          <FlatList
            data={mensagens}
            keyExtractor={(item) => item.id}
            renderItem={renderizarMensagem}
            contentContainerStyle={estilos.listaMensagens}
            showsVerticalScrollIndicator={false}
          />

          {/* INDICADOR DE CARREGAMENTO */}
          {carregando && (
            <View style={estilos.carregando}>
              <ActivityIndicator size="small" color="#78A98A" />
              <Text style={estilos.textoCarregando}>
                O assistente está digitando...
              </Text>
            </View>
          )}

          {/* CAMPO DE MENSAGEM */}
          <View style={estilos.areaEnvio}>
            <TextInput
              style={estilos.campoTexto}
              placeholder="Digite sua mensagem..."
              placeholderTextColor="#999999"
              value={texto}
              onChangeText={setTexto}
              multiline
              maxLength={2000}
            />

            <TouchableOpacity
              style={[
                estilos.botaoEnviar,
                (!texto.trim() || carregando) && estilos.botaoDesativado,
              ]}
              onPress={enviarMensagem}
              disabled={!texto.trim() || carregando}
            >
              <Text style={estilos.textoEnviar}>➤</Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </>
  );
}

const estilos = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F7FB',
  },

  teclado: {
    flex: 1,
  },

  cabecalho: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 18,
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#EEEEF2',
  },

  botaoVoltar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#F0EBF8',
    justifyContent: 'center',
    alignItems: 'center',
  },

  textoVoltar: {
    fontSize: 32,
    color: '#8065B8',
    lineHeight: 36,
  },

  infoCabecalho: {
    marginLeft: 12,
  },

  titulo: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#8065B8',
  },

  subtitulo: {
    fontSize: 12,
    color: '#777777',
    marginTop: 3,
  },

  listaMensagens: {
    padding: 16,
    paddingBottom: 20,
  },

  balao: {
    maxWidth: '88%',
    padding: 13,
    borderRadius: 16,
    marginBottom: 12,
  },

  balaoUsuario: {
    alignSelf: 'flex-end',
    backgroundColor: '#8065B8',
    borderBottomRightRadius: 4,
  },

  balaoIA: {
    alignSelf: 'flex-start',
    backgroundColor: '#FFFFFF',
    borderBottomLeftRadius: 4,
    borderWidth: 1,
    borderColor: '#ECE8F2',
  },

  textoMensagem: {
    fontSize: 14,
    lineHeight: 21,
  },

  textoUsuario: {
    color: '#FFFFFF',
  },

  carregando: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 10,
  },

  textoCarregando: {
    marginLeft: 9,
    fontSize: 12,
    color: '#777777',
  },

  areaEnvio: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#EEEEF2',
  },

  campoTexto: {
    flex: 1,
    minHeight: 46,
    maxHeight: 110,
    backgroundColor: '#F5F3F8',
    borderRadius: 22,
    paddingHorizontal: 17,
    paddingVertical: 12,
    fontSize: 14,
    color: '#222222',
  },

  botaoEnviar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#8065B8',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 9,
  },

  botaoDesativado: {
    opacity: 0.45,
  },

  textoEnviar: {
    color: '#FFFFFF',
    fontSize: 20,
  },
});
