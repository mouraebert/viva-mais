
package viva_backend;

import tools.jackson.databind.JsonNode;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.HttpServerErrorException;
import org.springframework.web.client.RestClient;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;

@Service
public class GeminiService {

    @Value("${gemini.api.key:}")
    private String apiKey;

    private final RestClient restClient = RestClient.create();

    private static final int MAX_TENTATIVAS = 4;
    private static final int MAX_OUTPUT_TOKENS = 2048;

    public String conversar(String mensagem) {

        if (apiKey == null || apiKey.isBlank()) {
            throw new ResponseStatusException(
                HttpStatus.SERVICE_UNAVAILABLE,
                "A inteligência artificial ainda não foi configurada."
            );
        }

        String url =
            "https://generativelanguage.googleapis.com/v1beta/models/"
            + "gemini-flash-lite-latest:generateContent";

        String instrucao = """
            Você é o assistente virtual do VIVA+, um aplicativo que
            conecta familiares a acompanhantes.

            Responda em português brasileiro, com educação, clareza
            e acolhimento.

            Ajude com dúvidas sobre acompanhamento e uso do aplicativo.

            Não invente dados sobre acompanhantes, preços, agendamentos
            ou solicitações.

            Não substitua orientações de profissionais de saúde.

            Produza respostas completas, com início, desenvolvimento
            e conclusão. Nunca interrompa uma frase no meio.
            Seja objetivo, mas não sacrifique informações importantes.
            """;

        Map<String, Object> corpo = Map.of(
            "system_instruction",
            Map.of("parts", List.of(Map.of("text", instrucao))),

            "contents",
            List.of(Map.of(
                "parts", List.of(Map.of("text", mensagem))
            )),

            "generationConfig",
            Map.of(
                "maxOutputTokens", MAX_OUTPUT_TOKENS,
                "temperature", 0.7
            )
        );

        for (int tentativa = 1; tentativa <= MAX_TENTATIVAS; tentativa++) {

            try {

                JsonNode resposta = restClient.post()
                    .uri(url)
                    .header("x-goog-api-key", apiKey)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(corpo)
                    .retrieve()
                    .body(JsonNode.class);

                JsonNode candidates = resposta == null
                    ? null
                    : resposta.path("candidates");

                if (candidates == null
                        || !candidates.isArray()
                        || candidates.isEmpty()) {

                    throw new ResponseStatusException(
                        HttpStatus.SERVICE_UNAVAILABLE,
                        "O Gemini não retornou uma resposta."
                    );
                }

                JsonNode candidato = candidates.get(0);

                String finishReason = candidato
                    .path("finishReason")
                    .asText();

                System.out.println(
                    "MOTIVO DO FIM DA RESPOSTA GEMINI: " + finishReason
                );

                if ("MAX_TOKENS".equals(finishReason)) {
                    System.out.println(
                        "AVISO: O Gemini atingiu o limite de tokens."
                    );
                }

                JsonNode partes = candidato
                    .path("content")
                    .path("parts");

                if (!partes.isArray()) {
                    throw new ResponseStatusException(
                        HttpStatus.SERVICE_UNAVAILABLE,
                        "A resposta do Gemini não contém texto."
                    );
                }

                StringBuilder textoCompleto = new StringBuilder();

                for (JsonNode parte : partes) {

                    String texto = parte.path("text").asText("");

                    if (!texto.isBlank()) {
                        textoCompleto.append(texto);
                     }
                }   

                if (textoCompleto.isEmpty()) {
                    throw new ResponseStatusException(
                        HttpStatus.SERVICE_UNAVAILABLE,
                        "O Gemini retornou uma resposta vazia."
                    );
                }

                return textoCompleto.toString();

            } catch (HttpServerErrorException.ServiceUnavailable erro) {

                if (tentativa == MAX_TENTATIVAS) {
                    throw new ResponseStatusException(
                        HttpStatus.SERVICE_UNAVAILABLE,
                        "Nosso assistente está temporariamente ocupado. Tente novamente em alguns instantes.",
                        erro
                    );
                }

                long espera = 1000L * (1L << (tentativa - 1));

                try {
                    Thread.sleep(espera);
                } catch (InterruptedException interrupcao) {
                    Thread.currentThread().interrupt();

                    throw new ResponseStatusException(
                        HttpStatus.SERVICE_UNAVAILABLE,
                        "A tentativa de conexão com o assistente foi interrompida.",
                        interrupcao
                    );
                }
            }
        }

        throw new ResponseStatusException(
            HttpStatus.SERVICE_UNAVAILABLE,
            "Não foi possível conectar ao assistente."
        );
    }
}
