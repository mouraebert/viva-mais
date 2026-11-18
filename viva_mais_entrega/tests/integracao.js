import http from 'k6/http';
import { check } from 'k6';

export const options = { vus: 1, iterations: 1 };

export default function () {
  const res = http.get(__ENV.BASE_URL || 'http://127.0.0.1:8000/');
  check(res, {
    'HTML carrega': (r) => r.status === 200,
    'FAQ está integrado à página': (r) => r.body.includes('id="duvidas"') && r.body.includes('faq-question'),
    'formulário está integrado': (r) => r.body.includes('id="contactForm"') && r.body.includes('id="formMessage"'),
    'controles de acessibilidade estão integrados': (r) => r.body.includes('id="increaseText"') && r.body.includes('id="toggleContrast"'),
    'JavaScript das novas funções está presente': (r) => r.body.includes('NOV A FUNCIONALIDADE') || r.body.includes('NOVA FUNCIONALIDADE'),
  });
}
