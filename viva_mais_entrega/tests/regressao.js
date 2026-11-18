import http from 'k6/http';
import { check } from 'k6';

export const options = { vus: 1, iterations: 1 };

export default function () {
  const res = http.get(__ENV.BASE_URL || 'http://127.0.0.1:8000/');
  check(res, {
    'status HTTP 200': (r) => r.status === 200,
    'título original VIVA+ mantido': (r) => r.body.includes('VIVA+ | Mais autonomia. Mais companhia. Mais vida.'),
    'seção Sobre preservada': (r) => r.body.includes('id="sobre"'),
    'seção Equipe preservada': (r) => r.body.includes('id="equipe"'),
    'menu mobile preservado': (r) => r.body.includes('id="menuToggle"'),
  });
}
