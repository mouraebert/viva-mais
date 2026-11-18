
import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://127.0.0.1:8080';

export const options = {
  vus: 1,
  iterations: 5,
  thresholds: {
    checks: ['rate>0.99'],
    http_req_failed: ['rate<0.01'],
  },
};

export default function () {
  // 1. Verificar se o backend está funcionando
  const health = http.get(`${BASE_URL}/api/health`);

  check(health, {
    'Backend responde HTTP 200': (r) => r.status === 200,
  });

  // 2. Verificar listagem de acompanhantes
  const lista = http.get(`${BASE_URL}/api/acompanhantes`);

  check(lista, {
    'Lista de acompanhantes responde HTTP 200': (r) => r.status === 200,
    'Acompanhantes retornados em formato JSON': (r) => {
      try {
        return Array.isArray(r.json());
      } catch (e) {
        return false;
      }
    },
  });

  // 3. Consultar acompanhante existente
  const acompanhante = http.get(`${BASE_URL}/api/acompanhantes/1`);

  check(acompanhante, {
    'Detalhes do acompanhante respondem HTTP 200': (r) => r.status === 200,
    'Acompanhante possui ID 1': (r) => {
      try {
        return Number(r.json().id) === 1;
      } catch (e) {
        return false;
      }
    },
  });

  // 4. Consultar solicitação existente
  const solicitacao = http.get(`${BASE_URL}/api/solicitacoes/1`);

  check(solicitacao, {
    'Solicitação responde HTTP 200': (r) => r.status === 200,
    'Solicitação possui ID 1': (r) => {
      try {
        return Number(r.json().id) === 1;
      } catch (e) {
        return false;
      }
    },
  });

  // 5. Consultar avaliações do acompanhante
  const avaliacoes = http.get(
    `${BASE_URL}/api/avaliacoes/acompanhante/1`
  );

  check(avaliacoes, {
    'Avaliações respondem HTTP 200': (r) => r.status === 200,
    'Avaliações retornadas em formato JSON': (r) => {
      try {
        return Array.isArray(r.json());
      } catch (e) {
        return false;
      }
    },
  });

  sleep(1);
}
