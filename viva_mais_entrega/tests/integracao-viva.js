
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
  // 1. Buscar acompanhantes no banco
  const lista = http.get(`${BASE_URL}/api/acompanhantes`);

  const listaOk = check(lista, {
    'Listagem retorna HTTP 200': (r) => r.status === 200,
    'Listagem retorna um array': (r) => {
      try {
        return Array.isArray(r.json());
      } catch (e) {
        return false;
      }
    },
  });

  if (!listaOk) return;

  const acompanhantes = lista.json();

  check(acompanhantes, {
    'Existe pelo menos um acompanhante cadastrado': (r) => r.length > 0,
  });

  if (acompanhantes.length === 0) return;

  // 2. Utilizar o ID recebido na listagem
  const id = acompanhantes[0].id;

  // 3. Consultar os detalhes do mesmo acompanhante
  const detalhe = http.get(`${BASE_URL}/api/acompanhantes/${id}`);

  check(detalhe, {
    'Detalhes retornam HTTP 200': (r) => r.status === 200,
    'ID dos detalhes corresponde ao da listagem': (r) => {
      try {
        return Number(r.json().id) === Number(id);
      } catch (e) {
        return false;
      }
    },
  });

  // 4. Consultar avaliações desse acompanhante
  const avaliacoes = http.get(
    `${BASE_URL}/api/avaliacoes/acompanhante/${id}`
  );

  check(avaliacoes, {
    'Consulta de avaliações retorna HTTP 200': (r) => r.status === 200,
    'Avaliações retornam uma lista JSON': (r) => {
      try {
        return Array.isArray(r.json());
      } catch (e) {
        return false;
      }
    },
  });

  sleep(1);
}