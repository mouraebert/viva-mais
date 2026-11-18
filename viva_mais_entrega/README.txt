VIVA+ — atividade de JavaScript e testes

CONTEÚDO
- index.html: cópia da landing page original com três novas funcionalidades:
  1. FAQ interativo;
  2. validação de formulário demonstrativo (não envia dados);
  3. controles de acessibilidade (tamanho do texto e alto contraste).
- tests/carga.js: teste de carga com k6.
- tests/estresse.js: teste de estresse com k6.
- tests/regressao.js: verificações HTTP de elementos originais.
- tests/integracao.js: verificações HTTP da presença integrada dos novos recursos.
- tests/browser/funcionalidades.spec.js: testes reais no navegador para FAQ, formulário, acessibilidade e menu mobile.
- playwright.config.js e package.json: configuração dos testes de navegador.

COMO EXECUTAR NO WINDOWS (PowerShell)
1. Abra esta pasta no terminal.
2. Inicie um servidor local:
   py -m http.server 8000
3. Abra http://127.0.0.1:8000 no navegador.
4. Para preparar os testes de navegador (uma vez), abra outro PowerShell nesta pasta e execute:
   npm install
   npx playwright install chromium
5. Execute os testes de navegador:
   npm run test:browser
6. Em outro PowerShell, execute os testes k6:
   k6 run tests/regressao.js
   k6 run tests/integracao.js
   k6 run tests/carga.js
   k6 run tests/estresse.js

Se o comando 'k6' não existir, instale o Grafana k6 para Windows seguindo a documentação oficial:
https://grafana.com/docs/k6/latest/set-up/install-k6/

IMPORTANTE
- BASE_URL pode ser alterada, por exemplo:
  $env:BASE_URL="http://127.0.0.1:8000/"
- Os scripts k6 verificam HTTP e conteúdo HTML. Eles não simulam cliques no navegador.
- O formulário é apenas demonstrativo: a validação ocorre no navegador e nenhum dado é enviado ou armazenado.
- Não altere o arquivo original recebido; esta pasta contém a cópia de trabalho.
