# RELATÓRIO DE TESTES — PROJETO VIVA+

Data: 17/11/2026
Ferramenta: Grafana k6
Ambiente: Desenvolvimento local
Backend: Spring Boot
Banco de dados: PostgreSQL

## 1. Objetivo

Avaliar o funcionamento da API do VIVA+ por meio de testes de carga,
estresse, regressão e integração.

Os testes foram executados contra o backend real, utilizando requisições
HTTP aos endpoints da aplicação.

## 2. Teste de carga

Arquivo: tests/carga-viva.js

Configuração:
- 10 usuários virtuais.
- Duração: 30 segundos.
- Endpoint: GET /api/acompanhantes.

Resultados:
- 300 requisições HTTP.
- 600 verificações.
- 100% das verificações aprovadas.
- 0% de falhas HTTP.
- Tempo médio: 4,77 ms.
- Percentil 95: 7,11 ms.
- Limites configurados foram aprovados.

Conclusão:
A API respondeu corretamente durante o cenário de carga executado.

## 3. Teste de estresse

Arquivo: tests/estresse-viva.js

Configuração:
- Aumento gradual de 5 até 30 usuários virtuais.
- Duração: 80 segundos.
- Endpoint: GET /api/acompanhantes.

Resultados:
- 1.087 requisições HTTP.
- 2.174 verificações.
- 100% das verificações aprovadas.
- 0% de falhas HTTP.
- Tempo médio: 2,45 ms.
- Percentil 95: 4,41 ms.
- Limites configurados foram aprovados.

Conclusão:
A API manteve respostas corretas no cenário de estresse executado,
com pico de 30 usuários virtuais.

## 4. Teste de regressão

Arquivo: tests/regressao-viva.js

Funcionalidades verificadas:
- Saúde do backend.
- Listagem de acompanhantes.
- Consulta de detalhes de acompanhante.
- Consulta de solicitação.
- Consulta de avaliações.

Resultados:
- 5 iterações.
- 25 requisições HTTP.
- 45 verificações.
- 100% das verificações aprovadas.
- 0% de falhas HTTP.
- Tempo médio: 2,08 ms.
- Percentil 95: 3,92 ms.

Conclusão:
Os endpoints testados continuaram funcionando corretamente.

## 5. Teste de integração

Arquivo: tests/integracao-viva.js

Fluxo verificado:
- Consulta da lista de acompanhantes.
- Identificação de um acompanhante retornado pela API.
- Consulta dos detalhes usando o ID recebido.
- Consulta das avaliações do mesmo acompanhante.

Resultados:
- 5 iterações.
- 15 requisições HTTP.
- 35 verificações.
- 100% das verificações aprovadas.
- 0% de falhas HTTP.
- Tempo médio: 2,12 ms.

Conclusão:
O fluxo de consulta entre API, controllers, repositories e PostgreSQL
funcionou corretamente no ambiente local.

## 6. Resumo geral

| Teste | Requisições | Verificações aprovadas |
| Carga | 300 | 600 |
| Estresse | 1.087 | 2.174 |
| Regressão | 25 | 45 |
| Integração | 15 | 35 |

Todos os quatro testes foram aprovados, sem falhas HTTP.

## 7. Considerações finais

Os resultados demonstram que os endpoints avaliados do VIVA+ funcionaram
corretamente nos cenários executados em ambiente local.

Os testes de carga e estresse não representam uma garantia de desempenho
em produção. Os resultados podem variar conforme servidor, rede,
hardware, quantidade de dados e número de usuários simultâneos.

Os testes de regressão e integração utilizados neste relatório realizaram
consultas de leitura, sem modificar os registros do banco de dados.

Ferramenta utilizada: Grafana k6.
