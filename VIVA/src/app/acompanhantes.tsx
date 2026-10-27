import { supabase } from '@/supabase/supabase';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList, StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import { API_URL } from '../constants/api';


type AcompanhanteAPI = {
  id: number;
  nome: string;
  experiencia: string | null;
  avaliacao: number | null;
  servico: string | null;
  valorHora: number | string | null;
  valor_hora?: number | string | null;
};

type Acompanhante = {
  id: number;
  nome: string;
  experiencia: string;
  avaliacao: number | null;
  totalAvaliacoes: number;
  servico: string;
  valor_hora: number;
};

export default function AcompanhantesScreen() {
  const { servico } = useLocalSearchParams<{
    servico?: string;
  }>();

  const [acompanhantes, setAcompanhantes] = useState<Acompanhante[]>([]);
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    carregarAcompanhantes();
  }, [servico]);

  function normalizarTexto(texto: string) {
    return texto
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();
  }

  function extrairExperiencia(experiencia: string) {
    const numero = parseFloat(
      String(experiencia).replace(',', '.')
    );

    return Number.isNaN(numero) ? 0 : numero;
  }

  async function carregarAcompanhantes() {
    try {
      setCarregando(true);

      // Busca os acompanhantes pela API Java Spring Boot.
      const resposta = await fetch(`${API_URL}/acompanhantes`);

      if (!resposta.ok) {
        throw new Error(
          `Erro ao buscar acompanhantes: ${resposta.status}`
        );
      }

      const dadosApi: AcompanhanteAPI[] = await resposta.json();
      const dados = dadosApi ?? [];

      // Busca as avaliações reais no Supabase.
      const ids = dados.map((item) => item.id);

      let avaliacoes: {
        acompanhante_id: number;
        nota: number;
      }[] = [];

      if (ids.length > 0) {
        const {
          data: dadosAvaliacoes,
          error: erroAvaliacoes,
        } = await supabase
          .from('avaliacoes')
          .select('acompanhante_id, nota')
          .in('acompanhante_id', ids);

        if (erroAvaliacoes) {
          // A falha das avaliações não deve ocultar os acompanhantes.
          console.log(
            'Erro ao buscar avaliações no Supabase; mantendo a listagem:',
            erroAvaliacoes
          );
        } else {
          avaliacoes = (dadosAvaliacoes ?? []).map((item) => ({
            acompanhante_id: Number(item.acompanhante_id),
            nota: Number(item.nota),
          }));
        }
      }

      // Calcula a média e a quantidade de avaliações.
      const resumo: Record<
        number,
        { soma: number; quantidade: number }
      > = {};

      for (const avaliacao of avaliacoes) {
        const id = avaliacao.acompanhante_id;

        if (!resumo[id]) {
          resumo[id] = { soma: 0, quantidade: 0 };
        }

        resumo[id].soma += avaliacao.nota;
        resumo[id].quantidade += 1;
      }

      // Converte o formato recebido do Java para o formato da tela.
      let lista: Acompanhante[] = dados.map((item) => {
        const resultado = resumo[item.id];

        const media =
          resultado && resultado.quantidade > 0
            ? Number(
                (
                  resultado.soma / resultado.quantidade
                ).toFixed(1)
              )
            : null;

        return {
          id: Number(item.id),
          nome: item.nome,
          experiencia: String(item.experiencia ?? ''),
          avaliacao: media ?? (
            item.avaliacao != null && Number.isFinite(Number(item.avaliacao))
              ? Number(item.avaliacao)
              : null
          ),
          totalAvaliacoes: resultado?.quantidade ?? 0,
          servico: String(item.servico ?? ''),
          valor_hora: Number(
            item.valorHora ?? item.valor_hora ?? 0
          ),
        };
      });

      // Filtra pelo serviço selecionado.
      const servicoSelecionado = Array.isArray(servico)
        ? servico[0]
        : servico;

      if (servicoSelecionado) {
        const servicoNormalizado =
          normalizarTexto(servicoSelecionado);

        lista = lista.filter(
          (item) =>
            normalizarTexto(item.servico) ===
            servicoNormalizado
        );
      }

      // Ordena por média, experiência e preço.
      lista.sort((a, b) => {
        if (a.avaliacao === null && b.avaliacao !== null) {
          return 1;
        }

        if (a.avaliacao !== null && b.avaliacao === null) {
          return -1;
        }

        if (
          a.avaliacao !== null &&
          b.avaliacao !== null &&
          a.avaliacao !== b.avaliacao
        ) {
          return b.avaliacao - a.avaliacao;
        }

        const experienciaA = extrairExperiencia(a.experiencia);
        const experienciaB = extrairExperiencia(b.experiencia);

        if (experienciaA !== experienciaB) {
          return experienciaB - experienciaA;
        }

        return a.valor_hora - b.valor_hora;
      });

      setAcompanhantes(lista);
    } catch (error) {
      console.log('Erro ao carregar acompanhantes:', error);
      setAcompanhantes([]);
    } finally {
      setCarregando(false);
    }
  }

  function abrirPerfil(id: number) {
    router.push({
      pathname: '/acompanhante/[id]',
      params: { id: String(id) },
    });
  }

  const servicoSelecionado = Array.isArray(servico)
    ? servico[0]
    : servico;

  const titulo = servicoSelecionado || 'Acompanhantes';

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.back}>‹ Voltar</Text>
        </TouchableOpacity>

        <Text style={styles.title}>{titulo}</Text>

        <Text style={styles.subtitle}>
          {servicoSelecionado
            ? 'Acompanhantes disponíveis para este serviço, ordenados pelas avaliações.'
            : 'Encontre um acompanhante para suas necessidades.'}
        </Text>
      </View>

      {carregando ? (
        <View style={styles.loading}>
          <ActivityIndicator size="large" color="#168B72" />
          <Text style={styles.loadingText}>
            Carregando acompanhantes...
          </Text>
        </View>
      ) : acompanhantes.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyTitle}>
            Nenhum acompanhante encontrado
          </Text>
          <Text style={styles.emptyText}>
            Ainda não existem acompanhantes disponíveis para este serviço.
          </Text>
        </View>
      ) : (
        <FlatList
          data={acompanhantes}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          renderItem={({ item, index }) => (
            <TouchableOpacity
              style={styles.card}
              onPress={() => abrirPerfil(item.id)}
            >
              {servicoSelecionado && (
                <View style={styles.position}>
                  <Text style={styles.positionText}>
                    {index + 1}º
                  </Text>
                </View>
              )}

              <View style={styles.avatar}>
                <Text style={styles.avatarText}>
                  {item.nome.charAt(0).toUpperCase()}
                </Text>
              </View>

              <View style={styles.info}>
                <Text style={styles.name}>{item.nome}</Text>

                <Text style={styles.service}>
                  {item.servico}
                </Text>

                <Text style={styles.experience}>
                  {item.experiencia}
                </Text>

                <Text style={styles.rating}>
                  {item.avaliacao !== null
                    ? `⭐ ${item.avaliacao.toFixed(1)} · ${
                        item.totalAvaliacoes
                      } ${
                        item.totalAvaliacoes === 1
                          ? 'avaliação'
                          : 'avaliações'
                      }`
                    : '☆ Sem avaliações'}
                </Text>

                <Text style={styles.price}>
                  R${' '}
                  {item.valor_hora
                    .toFixed(2)
                    .replace('.', ',')}
                  /h
                </Text>
              </View>
            </TouchableOpacity>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    paddingTop: 55,
    paddingHorizontal: 25,
    paddingBottom: 20,
  },
  back: {
    fontSize: 16,
    marginBottom: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 15,
    lineHeight: 21,
  },
  list: {
    paddingHorizontal: 25,
    paddingBottom: 30,
  },
  card: {
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: '#DDDDDD',
    borderRadius: 14,
    padding: 16,
    marginBottom: 15,
    alignItems: 'center',
  },
  position: {
    width: 35,
    height: 35,
    borderRadius: 18,
    backgroundColor: '#EEEEEE',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  positionText: {
    fontSize: 13,
    fontWeight: 'bold',
  },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#EEEEEE',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
  },
  avatarText: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  info: {
    flex: 1,
  },
  name: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 5,
  },
  service: {
    fontSize: 14,
    marginBottom: 4,
  },
  experience: {
    fontSize: 14,
    marginBottom: 4,
  },
  rating: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  price: {
    fontSize: 14,
    color: '#168B72',
    fontWeight: '600',
    marginTop: 5,
  },
  loading: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 15,
  },
  empty: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 30,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 8,
    textAlign: 'center',
  },
  emptyText: {
    fontSize: 15,
    textAlign: 'center',
  },
});