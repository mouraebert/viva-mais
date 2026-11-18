import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  stages: [
    { duration: '20s', target: 10 },
    { duration: '20s', target: 25 },
    { duration: '20s', target: 50 },
    { duration: '20s', target: 0 },
  ],
  thresholds: {
    http_req_failed: ['rate<0.05'],
    http_req_duration: ['p(95)<3000'],
  },
};

export default function () {
  const res = http.get(__ENV.BASE_URL || 'http://127.0.0.1:8000/');
  check(res, { 'servidor não retorna erro 5xx': (r) => r.status < 500 });
  sleep(0.5);
}
