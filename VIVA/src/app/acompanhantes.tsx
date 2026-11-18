
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { API_URL } from '../constants/api';
import {
  colors,
  componentes,
  espacamentos,
  radius,
  tipografia,
} from '../constants/themes';

type AcompanhanteAPI = {
  id: number;
  nome: string;
  experiencia: string | null;
  avaliacao: number | null;
  servico: string | null;
  valorHora: number | string | null;
  valor_hora?: number | string | null;
};

type AvaliacaoAPI = {
  nota: number;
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

      // Busca os acompanhantes pelo Spring Boot.
      const resposta = await fetch(`${API_URL}/acompanhantes`);

      if (!resposta.ok) {
        throw new Error(
          `Erro ao buscar acompanhantes: ${resposta.status}`
        );
      }

      const dadosApi: AcompanhanteAPI[] = await resposta.json();
      const dados = dadosApi ?? [];

      // Busca as avaliações de cada acompanhante pelo backend.
      const resultadosAvaliacoes = await Promise.all(
        dados.map(async (acompanhante) => {
          try {
            const respostaAvaliacoes = await fetch(
              `${API_URL}/avaliacoes/acompanhante/${acompanhante.id}`
            );

            if (!respostaAvaliacoes.ok) {
              throw new Error(
                `Erro ao buscar avaliações: ${respostaAvaliacoes.status}`
              );
            }

            const avaliacoes: AvaliacaoAPI[] =
              await respostaAvaliacoes.json();

            const notas = (avaliacoes ?? [])
              .map((item) => Number(item.nota))
              .filter((nota) => Number.isFinite(nota) && nota >= 1 && nota <= 5);

            const quantidade = notas.length;

            const media =
              quantidade > 0
                ? Number(
                    (
                      notas.reduce((soma, nota) => soma + nota, 0) /
                      quantidade
                    ).toFixed(1)
                  )
                : null;

            return {
              id: acompanhante.id,
              media,
              quantidade,
            };
          } catch (erro) {
            console.log(
              `Não foi possível buscar avaliações do acompanhante ${acompanhante.id}:`,
              erro
            );

            // Mantém o acompanhante na lista mesmo se as avaliações falharem.
            return {
              id: acompanhante.id,
              media: null,
              quantidade: 0,
            };
          }
        })
      );

      // Organiza as avaliações por acompanhante.
      const resumo: Record<
        number,
        { media: number | null; quantidade: number }
      > = {};

      for (const resultado of resultadosAvaliacoes) {
        resumo[resultado.id] = {
          media: resultado.media,
          quantidade: resultado.quantidade,
        };
      }

      // Converte os dados do Java para o formato utilizado pela tela.
      let lista: Acompanhante[] = dados.map((item) => {
        const resultado = resumo[item.id];

        return {
          id: Number(item.id),
          nome: item.nome,
          experiencia: String(item.experiencia ?? ''),
          avaliacao:
            resultado?.media ??
            (
              item.avaliacao != null &&
              Number.isFinite(Number(item.avaliacao))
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
            normalizarTexto(item.servico) === servicoNormalizado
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
    backgroundColor: colors.background,
  },

  header: {
    paddingTop: 55,
    paddingHorizontal: espacamentos.telaHorizontal,
    paddingBottom: 20,
  },

  back: {
    ...tipografia.link,
    fontSize: 16,
    marginBottom: 20,
  },

  title: {
    ...tipografia.title,
    fontSize: 28,
    marginBottom: 8,
  },

  subtitle: {
    ...tipografia.body,
    fontSize: 15,
    lineHeight: 21,
  },

  list: {
    paddingHorizontal: espacamentos.telaHorizontal,
    paddingBottom: 30,
  },

  card: {
    ...componentes.card,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: espacamentos.cardGap,
  },

  position: {
    width: 35,
    height: 35,
    borderRadius: radius.full,
    backgroundColor: colors.destaque,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },

  positionText: {
    ...tipografia.cardTitle,
    fontSize: 13,
  },

  avatar: {
    width: 60,
    height: 60,
    borderRadius: radius.full,
    backgroundColor: colors.destaque,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
  },

  avatarText: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.text,
  },

  info: {
    flex: 1,
  },

  name: {
    ...tipografia.cardTitle,
    fontSize: 18,
    marginBottom: 5,
  },

  service: {
    ...tipografia.body,
    fontSize: 14,
    marginBottom: 4,
  },

  experience: {
    ...tipografia.bodySmall,
    fontSize: 14,
    marginBottom: 4,
  },

  rating: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
  },

  price: {
    fontSize: 14,
    color: colors.badgeConfirmText,
    fontWeight: '700',
    marginTop: 5,
  },

  loading: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.background,
  },

  loadingText: {
    ...tipografia.body,
    marginTop: 12,
    fontSize: 15,
  },

  empty: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 30,
    backgroundColor: colors.background,
  },

  emptyTitle: {
    ...tipografia.titleSecao,
    fontSize: 20,
    marginBottom: 8,
    textAlign: 'center',
  },

  emptyText: {
    ...tipografia.body,
    fontSize: 15,
    textAlign: 'center',
  },
});
